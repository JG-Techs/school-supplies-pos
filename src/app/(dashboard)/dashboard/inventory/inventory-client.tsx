'use client';

import { useState } from 'react';
import { Product } from '@/types/database.types';
import { adjustInventory } from '@/app/actions/products';
import { formatCurrency } from '@/lib/utils';

import { formatDate } from '@/lib/utils';

interface InventoryClientProps {
    initialProducts: Product[];
    restockDates: Record<string, string>;
}

export default function InventoryClient({ initialProducts, restockDates }: InventoryClientProps) {
    const [products, setProducts] = useState(initialProducts);
    const [showModal, setShowModal] = useState(false);
    const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
    const [loading, setLoading] = useState(false);
    const [filter, setFilter] = useState<'all' | 'low'>('all');

    const filteredProducts = products.filter((p) => {
        if (filter === 'low') return p.stock <= p.min_stock;
        return true;
    });

    async function handleAdjust(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        if (!selectedProduct) return;

        setLoading(true);

        const formData = new FormData(e.currentTarget);
        const change = parseInt(formData.get('change') as string);
        const reason = formData.get('reason') as 'restock' | 'adjustment';

        const result = await adjustInventory(selectedProduct.id, change, reason);

        if (result.error) {
            alert(result.error);
            setLoading(false);
            return;
        }

        // Update local state
        setProducts(products.map(p =>
            p.id === selectedProduct.id
                ? { ...p, stock: p.stock + change }
                : p
        ));

        setShowModal(false);
        setLoading(false);
    }

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-white">Inventory</h1>
                    <p className="text-slate-400 mt-1">Monitor and manage stock levels</p>
                </div>
                <div className="flex gap-2">
                    <button
                        onClick={() => setFilter('all')}
                        className={`px-4 py-2 rounded-xl transition-colors ${filter === 'all'
                            ? 'bg-blue-500 text-white'
                            : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                            }`}
                    >
                        All Products
                    </button>
                    <button
                        onClick={() => setFilter('low')}
                        className={`px-4 py-2 rounded-xl transition-colors ${filter === 'low'
                            ? 'bg-amber-500 text-white'
                            : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                            }`}
                    >
                        Low Stock Only
                    </button>
                </div>
            </div>

            {/* Inventory Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredProducts.map((product) => (
                    <div
                        key={product.id}
                        className={`bg-slate-800/50 backdrop-blur-xl rounded-2xl border p-6 ${product.stock <= product.min_stock
                            ? 'border-amber-500/50'
                            : 'border-slate-700/50'
                            }`}
                    >
                        <div className="flex items-start justify-between">
                            <div>
                                <h3 className="text-lg font-semibold text-white">{product.name}</h3>
                                <p className="text-sm text-slate-400">{product.sku}</p>
                            </div>
                            {product.stock <= product.min_stock && (
                                <span className="px-2 py-1 bg-amber-500/10 text-amber-400 text-xs rounded-full">
                                    Low Stock
                                </span>
                            )}
                        </div>

                        <div className="mt-4 grid grid-cols-2 gap-4">
                            <div>
                                <p className="text-sm text-slate-400">Current Stock</p>
                                <p className={`text-2xl font-bold ${product.stock <= product.min_stock ? 'text-amber-400' : 'text-white'
                                    }`}>
                                    {product.stock}
                                </p>
                            </div>
                            <div>
                                <p className="text-sm text-slate-400">Min. Stock</p>
                                <p className="text-2xl font-bold text-slate-300">{product.min_stock}</p>
                                <p className="text-2xl font-bold text-slate-300">{product.min_stock}</p>
                            </div>
                        </div>

                        <div className="mt-4 pt-4 border-t border-slate-700/50">
                            <div className="flex justify-between items-center text-xs text-slate-400 mb-3">
                                <span>Last Restock:</span>
                                <span>{restockDates[product.id] ? formatDate(restockDates[product.id]) : 'Never'}</span>
                            </div>
                            <div className="flex items-center justify-between">
                                <span className="text-slate-400">{formatCurrency(product.price)}</span>
                                <button
                                    onClick={() => {
                                        setSelectedProduct(product);
                                        setShowModal(true);
                                    }}
                                    className="px-4 py-2 bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 rounded-lg transition-colors"
                                >
                                    Adjust Stock
                                </button>
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {filteredProducts.length === 0 && (
                <div className="text-center py-12 text-slate-400">
                    {filter === 'low' ? 'No low stock items' : 'No products found'}
                </div>
            )}

            {/* Adjust Modal */}
            {showModal && selectedProduct && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">
                    <div className="bg-slate-800 rounded-2xl border border-slate-700 p-6 w-full max-w-md">
                        <h2 className="text-xl font-bold text-white mb-2">Adjust Stock</h2>
                        <p className="text-slate-400 mb-6">{selectedProduct.name}</p>

                        <form onSubmit={handleAdjust} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-slate-300 mb-2">
                                    Current Stock: {selectedProduct.stock}
                                </label>
                                <input
                                    name="change"
                                    type="number"
                                    required
                                    placeholder="Enter change (positive to add, negative to remove)"
                                    className="w-full px-4 py-3 bg-slate-900/50 border border-slate-700 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-slate-300 mb-2">Reason</label>
                                <select
                                    name="reason"
                                    required
                                    className="w-full px-4 py-3 bg-slate-900/50 border border-slate-700 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                                >
                                    <option value="restock">Restock</option>
                                    <option value="adjustment">Adjustment</option>
                                </select>
                            </div>

                            <div className="flex gap-3 pt-4">
                                <button
                                    type="button"
                                    onClick={() => setShowModal(false)}
                                    className="flex-1 px-4 py-3 bg-slate-700 hover:bg-slate-600 text-white rounded-xl transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={loading}
                                    className="flex-1 px-4 py-3 bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white rounded-xl shadow-lg transition-all disabled:opacity-50"
                                >
                                    {loading ? 'Saving...' : 'Save'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
