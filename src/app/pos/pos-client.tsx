'use client';

import { useState, useRef } from 'react';
import { Product, CartItem, PaymentMethod } from '@/types/database.types';
import { createSale } from '@/app/actions/sales';
import { formatCurrency } from '@/lib/utils';
import Receipt from '@/components/pos/receipt';

interface POSClientProps {
    products: Product[];
    cashierName: string;
}

export default function POSClient({ products, cashierName }: POSClientProps) {
    const [cart, setCart] = useState<CartItem[]>([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [showPayment, setShowPayment] = useState(false);
    const [showReceipt, setShowReceipt] = useState(false);
    const [loading, setLoading] = useState(false);
    const [lastSale, setLastSale] = useState<{
        id: string;
        items: CartItem[];
        total: number;
        paymentMethod: PaymentMethod;
        date: Date;
    } | null>(null);
    const receiptRef = useRef<HTMLDivElement>(null);

    const filteredProducts = products.filter(
        (p) =>
            p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            p.sku.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const total = cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0);

    function addToCart(product: Product) {
        const existing = cart.find((item) => item.product.id === product.id);
        if (existing) {
            if (existing.quantity >= product.stock) {
                alert('Not enough stock!');
                return;
            }
            setCart(
                cart.map((item) =>
                    item.product.id === product.id
                        ? { ...item, quantity: item.quantity + 1 }
                        : item
                )
            );
        } else {
            setCart([...cart, { product, quantity: 1 }]);
        }
    }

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
    }

    async function handlePayment(paymentMethod: PaymentMethod) {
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
            total,
            paymentMethod,
            date: new Date(),
        });

        setCart([]);
        setShowPayment(false);
        setShowReceipt(true);
        setLoading(false);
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
                            <p className="text-slate-400 text-sm">Logged in as {cashierName}</p>
                        </div>
                        <a
                            href="/dashboard"
                            className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-xl transition-colors"
                        >
                            Back to Dashboard
                        </a>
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
                            placeholder="Search products by name or SKU..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full pl-12 pr-4 py-4 bg-slate-800/50 border border-slate-700 rounded-2xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 text-lg"
                            autoFocus
                        />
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
                                <p className="text-sm">Tap products to add</p>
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
                        <p className="text-slate-400 mb-6">Total: {formatCurrency(total)}</p>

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
                                    disabled={loading}
                                    className="flex flex-col items-center justify-center gap-2 p-6 bg-slate-700 hover:bg-slate-600 rounded-2xl transition-all disabled:opacity-50"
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
