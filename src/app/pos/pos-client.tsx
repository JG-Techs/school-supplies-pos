'use client';

import { useState, useRef, useEffect, useCallback } from 'react';

import { Product, CartItem, PaymentMethod } from '@/types/database.types';
import { createSale } from '@/app/actions/sales';
import { startShift, endShift, getActiveShift } from '@/app/actions/shift';
import { logout } from '@/app/actions/auth';
import { formatCurrency } from '@/lib/utils';
import Receipt from '@/components/pos/receipt';
import { Html5QrcodeScanner } from 'html5-qrcode';

interface POSClientProps {
    products: Product[];
    cashierName: string;
    role: string;
}

export default function POSClient({ products, cashierName, role }: POSClientProps) {

    const [cart, setCart] = useState<CartItem[]>([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [showPayment, setShowPayment] = useState(false);
    const [showReceipt, setShowReceipt] = useState(false);
    const [showScanner, setShowScanner] = useState(false);
    const [loading, setLoading] = useState(false);
    const [amountPaid, setAmountPaid] = useState<number>(0);
    const [discount, setDiscount] = useState<number>(0);

    const [shiftId, setShiftId] = useState<string | null>(null);
    const [lastSale, setLastSale] = useState<{
        id: string;
        items: CartItem[];
        total: number;
        paymentMethod: PaymentMethod;
        amountPaid: number;
        change: number;
        discount: number;
        vatAmount: number;
        date: Date;
    } | null>(null);
    const receiptRef = useRef<HTMLDivElement>(null);
    const barcodeBuffer = useRef<string>('');
    const lastKeyTime = useRef<number>(0);

    // Filter products
    const filteredProducts = products.filter(
        (p) =>
            p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            p.sku.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const total = cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0);

    // VAT is 12% of the price for VAT-able items.
    // Price displayed includes VAT. So VAT = Price * 12/112 if inclusive, or Price * 0.12 if exclusive.
    // Usually retail is inclusive. But let's assume exclusive addition for simplicty or inclusive extraction? 
    // "if there's a vat for an Item if being added on the product(vat or no vat)" 
    // Let's assume the price in DB is the base price, and VAT is added? Or Price is final?
    // Retail usually Price is Final. Tax is extracted.
    // VAT Amount = Total VATable Sales / 1.12 * 0.12
    const vatableSales = cart.reduce((sum, item) => {
        return item.product.is_vat ? sum + (item.product.price * item.quantity) : sum;
    }, 0);

    const vatAmount = (vatableSales / 1.12) * 0.12;

    const totalWithDiscount = total * (1 - discount / 100);

    // Initialize Shift
    useEffect(() => {
        async function initShift() {
            const active = await getActiveShift();
            if (active) {
                setShiftId(active.id);
            } else {
                const newShift = await startShift();
                if (newShift.data) {
                    setShiftId(newShift.data.id);
                }
            }
        }
        initShift();
    }, []);

    const addToCart = useCallback((product: Product) => {
        // Use functional state update to ensure we have the latest cart
        setCart(currentCart => {
            const existing = currentCart.find((item) => item.product.id === product.id);
            if (existing) {
                if (existing.quantity >= product.stock) {
                    alert('Not enough stock!');
                    return currentCart;
                }
                return currentCart.map((item) =>
                    item.product.id === product.id
                        ? { ...item, quantity: item.quantity + 1 }
                        : item
                );
            } else {
                return [...currentCart, { product, quantity: 1 }];
            }
        });
    }, []);

    // Barcode Listener
    const handleBarcodeScan = useCallback((barcode: string) => {
        const product = products.find(p => p.sku === barcode);
        if (product) {
            addToCart(product);
            // Optional: Play a beep sound
        } else {
            console.warn('Product not found for barcode:', barcode);
        }
    }, [products, addToCart]);

    useEffect(() => {
        if (showScanner) {
            const scanner = new Html5QrcodeScanner(
                'reader',
                { fps: 10, qrbox: { width: 250, height: 250 } },
                /* verbose= */ false
            );

            scanner.render(
                (decodedText) => {
                    handleBarcodeScan(decodedText);
                    scanner.clear();
                    setShowScanner(false);
                },
                (error) => {
                    console.warn(error);
                }
            );

            return () => {
                scanner.clear().catch(console.error);
            };
        }
    }, [showScanner, handleBarcodeScan]);

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            // Ignore if focus is on an input (unless we want to override it, but safest is to let input handle it)
            // However, user specifically asked for "automatic add". 
            // Scanners act as keyboard.
            // Logic: If inputs are very fast (<50ms), it's a scanner.

            const currentTime = Date.now();
            if (currentTime - lastKeyTime.current > 100) {
                barcodeBuffer.current = ''; // Reset buffer if too slow (manual typing)
            }
            lastKeyTime.current = currentTime;

            if (e.key === 'Enter') {
                if (barcodeBuffer.current.length > 0) {
                    handleBarcodeScan(barcodeBuffer.current);
                    barcodeBuffer.current = '';
                }
            } else if (e.key.length === 1) { // Printable chars
                barcodeBuffer.current += e.key;
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [handleBarcodeScan]);



    function updateQuantity(productId: string, quantity: number) {
        if (quantity <= 0) {
            removeFromCart(productId);
            return;
        }
        const item = cart.find((i) => i.product.id === productId);
        if (item && quantity > item.product.stock) {
            alert('Not enough stock!');
            return;
        }
        setCart(
            cart.map((item) =>
                item.product.id === productId ? { ...item, quantity } : item
            )
        );
    }

    function removeFromCart(productId: string) {
        setCart(cart.filter((item) => item.product.id !== productId));
    }

    function clearCart() {
        setCart([]);
        setShowPayment(false);
        setAmountPaid(0);
        setDiscount(0);
    }

    async function handlePayment(paymentMethod: PaymentMethod) {
        if (amountPaid < totalWithDiscount && paymentMethod === 'cash') {
            alert('Insufficient amount paid');
            return;
        }
        setLoading(true);

        const items = cart.map((item) => ({
            product_id: item.product.id,
            quantity: item.quantity,
        }));

        const result = await createSale(items, paymentMethod);

        if (result.error) {
            alert(result.error);
            setLoading(false);
            return;
        }

        // Store the sale info for receipt
        setLastSale({
            id: result.saleId!,
            items: [...cart],
            total: totalWithDiscount,
            paymentMethod,
            amountPaid,
            change: amountPaid - totalWithDiscount,
            discount,
            vatAmount,
            date: new Date(),
        });

        setCart([]);
        setShowPayment(false);
        setShowReceipt(true);
        setLoading(false);
    }

    async function handleLogout() {
        if (shiftId) {
            await endShift(shiftId);
        }
        await logout();
    }

    function handlePrint() {
        window.print();
    }

    return (
        <div className="min-h-screen bg-slate-900">
            {/* Main POS Layout */}
            <div className="flex h-screen">
                {/* Left: Product Grid */}
                <div className="flex-1 flex flex-col p-4 overflow-hidden">
                    {/* Header */}
                    <div className="flex items-center justify-between mb-4">
                        <div>
                            <h1 className="text-2xl font-bold text-white">POS Terminal</h1>
                            <div className="flex items-center gap-2">
                                <span className="text-slate-400 text-sm">Logged in as {cashierName}</span>
                                {shiftId && <span className="text-green-500 text-xs px-2 py-0.5 bg-green-500/10 rounded-full">Shift Active</span>}
                            </div>
                        </div>
                        <button
                            onClick={handleLogout}
                            className="px-4 py-2 bg-red-600/20 hover:bg-red-600/30 text-red-500 border border-red-600/30 rounded-xl transition-colors flex items-center gap-2"
                        >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                            </svg>
                            End Shift & Logout
                        </button>
                    </div>

                    {/* Search */}
                    <div className="relative mb-4">
                        <svg
                            className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                            />
                        </svg>
                        <input
                            type="text"
                            placeholder="Search products by name or SKU... (or scan barcode)"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full pl-12 pr-12 py-4 bg-slate-800/50 border border-slate-700 rounded-2xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 text-lg"
                            autoFocus
                        />
                        <button
                            onClick={() => setShowScanner(true)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 p-2 text-slate-400 hover:text-white bg-slate-700/50 rounded-lg transition-colors"
                        >
                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                            </svg>
                        </button>
                    </div>

                    {/* Products Grid */}
                    <div className="flex-1 overflow-y-auto">
                        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
                            {filteredProducts.map((product) => (
                                <button
                                    key={product.id}
                                    onClick={() => addToCart(product)}
                                    disabled={product.stock <= 0}
                                    className={`p-4 rounded-2xl text-left transition-all ${product.stock <= 0
                                        ? 'bg-slate-800/30 opacity-50 cursor-not-allowed'
                                        : 'bg-slate-800/50 hover:bg-slate-700/50 hover:scale-[1.02] active:scale-[0.98] border border-slate-700/50 hover:border-blue-500/50'
                                        }`}
                                >
                                    <div className="text-white font-medium text-sm line-clamp-2 mb-2">
                                        {product.name}
                                    </div>
                                    <div className="text-blue-400 font-bold text-lg">
                                        {formatCurrency(product.price)}
                                    </div>
                                    <div className="text-slate-400 text-xs mt-1">
                                        Stock: {product.stock}
                                    </div>
                                </button>
                            ))}
                        </div>
                        {filteredProducts.length === 0 && (
                            <div className="text-center py-12 text-slate-400">
                                No products found
                            </div>
                        )}
                    </div>
                </div>

                {/* Right: Cart */}
                <div className="w-96 bg-slate-800/50 border-l border-slate-700 flex flex-col">
                    <div className="p-4 border-b border-slate-700">
                        <h2 className="text-lg font-semibold text-white">Current Order</h2>
                        <p className="text-slate-400 text-sm">{cart.length} items</p>
                    </div>

                    {/* Cart Items */}
                    <div className="flex-1 overflow-y-auto p-4">
                        {cart.length === 0 ? (
                            <div className="text-center py-8 text-slate-400">
                                <svg
                                    className="w-12 h-12 mx-auto mb-3 opacity-50"
                                    fill="none"
                                    stroke="currentColor"
                                    viewBox="0 0 24 24"
                                >
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={2}
                                        d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"
                                    />
                                </svg>
                                <p>Cart is empty</p>
                                <p className="text-sm">Tap products or scan barcode</p>
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {cart.map((item) => (
                                    <div
                                        key={item.product.id}
                                        className="bg-slate-700/50 rounded-xl p-3"
                                    >
                                        <div className="flex items-start justify-between mb-2">
                                            <div className="flex-1">
                                                <p className="text-white font-medium text-sm line-clamp-1">
                                                    {item.product.name}
                                                </p>
                                                <p className="text-slate-400 text-xs">
                                                    {formatCurrency(item.product.price)} each
                                                </p>
                                            </div>
                                            <button
                                                onClick={() => removeFromCart(item.product.id)}
                                                className="text-slate-400 hover:text-red-400 p-1"
                                            >
                                                <svg
                                                    className="w-4 h-4"
                                                    fill="none"
                                                    stroke="currentColor"
                                                    viewBox="0 0 24 24"
                                                >
                                                    <path
                                                        strokeLinecap="round"
                                                        strokeLinejoin="round"
                                                        strokeWidth={2}
                                                        d="M6 18L18 6M6 6l12 12"
                                                    />
                                                </svg>
                                            </button>
                                        </div>
                                        <div className="flex items-center justify-between">
                                            <div className="flex items-center gap-2">
                                                <button
                                                    onClick={() =>
                                                        updateQuantity(item.product.id, item.quantity - 1)
                                                    }
                                                    className="w-8 h-8 flex items-center justify-center bg-slate-600 hover:bg-slate-500 text-white rounded-lg transition-colors"
                                                >
                                                    -
                                                </button>
                                                <span className="text-white w-8 text-center">
                                                    {item.quantity}
                                                </span>
                                                <button
                                                    onClick={() =>
                                                        updateQuantity(item.product.id, item.quantity + 1)
                                                    }
                                                    className="w-8 h-8 flex items-center justify-center bg-slate-600 hover:bg-slate-500 text-white rounded-lg transition-colors"
                                                >
                                                    +
                                                </button>
                                            </div>
                                            <span className="text-blue-400 font-semibold">
                                                {formatCurrency(item.product.price * item.quantity)}
                                            </span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Cart Footer */}
                    <div className="p-4 border-t border-slate-700 space-y-4">
                        <div className="flex items-center justify-between">
                            <span className="text-slate-400">Total</span>
                            <span className="text-2xl font-bold text-white">
                                {formatCurrency(total)}
                            </span>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <button
                                onClick={clearCart}
                                disabled={cart.length === 0}
                                className="px-4 py-3 bg-slate-700 hover:bg-slate-600 text-white rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                Clear
                            </button>
                            <button
                                onClick={() => setShowPayment(true)}
                                disabled={cart.length === 0}
                                className="px-4 py-3 bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white font-semibold rounded-xl shadow-lg shadow-green-500/25 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                Charge
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* Payment Modal */}
            {showPayment && (
                <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
                    <div className="bg-slate-800 rounded-2xl border border-slate-700 p-6 w-full max-w-md">
                        <h2 className="text-2xl font-bold text-white mb-2">Payment</h2>

                        <div className="space-y-4 mb-6">
                            <div className="flex justify-between text-slate-400">
                                <span>Subtotal:</span>
                                <span>{formatCurrency(total)}</span>
                            </div>

                            {/* VAT Display */}
                            <div className="flex justify-between text-slate-400 text-sm">
                                <span>VAT (12%):</span>
                                <span>{formatCurrency(vatAmount)}</span>
                            </div>

                            {/* Discount Input (Admin Only) */}
                            {role === 'admin' && (
                                <div className="flex items-center justify-between gap-4">
                                    <span className="text-slate-400">Discount (%):</span>
                                    <input
                                        type="number"
                                        min="0"
                                        max="100"
                                        value={discount}
                                        onChange={(e) => {
                                            const val = parseFloat(e.target.value);
                                            setDiscount(isNaN(val) ? 0 : val);
                                        }}
                                        className="w-24 px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white text-right"
                                    />
                                </div>
                            )}

                            <div className="flex justify-between text-xl font-bold text-white border-t border-slate-700 pt-2">
                                <span>Total to Pay:</span>
                                <span>{formatCurrency(totalWithDiscount)}</span>
                            </div>

                            <div className="space-y-2">
                                <label className="text-slate-400 block">Amount Paid</label>
                                <input
                                    type="number"
                                    value={amountPaid || ''}
                                    onChange={(e) => {
                                        const val = parseFloat(e.target.value);
                                        setAmountPaid(isNaN(val) ? 0 : val);
                                    }}
                                    className="w-full px-4 py-3 bg-slate-900 border border-slate-700 rounded-xl text-white text-2xl font-bold"
                                    placeholder="0.00"
                                />
                            </div>

                            <div className="flex justify-between text-slate-300">
                                <span>Change:</span>
                                <span className={amountPaid >= totalWithDiscount ? 'text-green-400' : 'text-slate-500'}>
                                    {formatCurrency(Math.max(0, amountPaid - totalWithDiscount))}
                                </span>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            {[
                                { method: 'cash' as PaymentMethod, label: 'Cash', icon: '💵' },
                                { method: 'card' as PaymentMethod, label: 'Card', icon: '💳' },
                                { method: 'gcash' as PaymentMethod, label: 'GCash', icon: '📱' },
                                { method: 'maya' as PaymentMethod, label: 'Maya', icon: '📲' },
                            ].map((option) => (
                                <button
                                    key={option.method}
                                    onClick={() => handlePayment(option.method)}
                                    disabled={loading || (option.method === 'cash' && amountPaid < totalWithDiscount)}
                                    className="flex flex-col items-center justify-center gap-2 p-6 bg-slate-700 hover:bg-slate-600 rounded-2xl transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    <span className="text-3xl">{option.icon}</span>
                                    <span className="text-white font-medium">{option.label}</span>
                                </button>
                            ))}
                        </div>

                        <button
                            onClick={() => setShowPayment(false)}
                            className="w-full mt-4 px-4 py-3 bg-slate-700 hover:bg-slate-600 text-white rounded-xl transition-colors"
                        >
                            Cancel
                        </button>
                    </div>
                </div>
            )}

            {/* Scanner Modal */}
            {showScanner && (
                <div className="fixed inset-0 bg-black/90 z-50 flex flex-col items-center justify-center p-4">
                    <div id="reader" className="w-full max-w-sm bg-white rounded-xl overflow-hidden"></div>
                    <button
                        onClick={() => setShowScanner(false)}
                        className="mt-4 px-6 py-3 bg-slate-700 text-white rounded-xl hover:bg-slate-600"
                    >
                        Close Scanner
                    </button>
                </div>
            )}

            {/* Receipt Modal */}
            {showReceipt && lastSale && (
                <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-2xl p-6 w-full max-w-md">
                        <div ref={receiptRef}>
                            <Receipt
                                saleId={lastSale.id}
                                items={lastSale.items}
                                total={lastSale.total}
                                paymentMethod={lastSale.paymentMethod}
                                amountPaid={lastSale.amountPaid}
                                change={lastSale.change}
                                discount={lastSale.discount}
                                vatAmount={lastSale.vatAmount}
                                cashierName={cashierName}
                                date={lastSale.date}
                            />
                        </div>

                        <div className="flex gap-3 mt-6 print:hidden">
                            <button
                                onClick={() => setShowReceipt(false)}
                                className="flex-1 px-4 py-3 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-xl transition-colors"
                            >
                                New Sale
                            </button>
                            <button
                                onClick={handlePrint}
                                className="flex-1 px-4 py-3 bg-blue-500 hover:bg-blue-600 text-white rounded-xl transition-colors"
                            >
                                Print Receipt
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
