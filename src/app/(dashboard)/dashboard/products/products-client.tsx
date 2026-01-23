'use client';

import { useState } from 'react';
import { Product, Category, ProductFormData } from '@/types/database.types';
import { createProduct, updateProduct, deleteProduct, getRestockHistory } from '@/app/actions/products';
import { createCategory } from '@/app/actions/categories';
import { formatCurrency, generateSKU } from '@/lib/utils';

interface ProductsClientProps {
    initialProducts: Product[];
    categories: Category[];
}

export default function ProductsClient({ initialProducts, categories }: ProductsClientProps) {
    const [products, setProducts] = useState(initialProducts);
    const [showModal, setShowModal] = useState(false);
    const [showCategoryModal, setShowCategoryModal] = useState(false);
    const [editingProduct, setEditingProduct] = useState<Product | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [showRestockHistory, setShowRestockHistory] = useState(false);
    const [selectedProductForHistory, setSelectedProductForHistory] = useState<Product | null>(null);
    const [restockHistory, setRestockHistory] = useState<Array<{
        id: string;
        product_id: string;
        change: number;
        reason: string;
        created_at: string;
        product_name?: string;
        current_stock?: number;
    }>>([]);
    const [loadingHistory, setLoadingHistory] = useState(false);

    const filteredProducts = products.filter(
        (p) =>
            p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            p.sku.toLowerCase().includes(searchQuery.toLowerCase())
    );

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        setLoading(true);
        setError(null);

        const formData = new FormData(e.currentTarget);
        const data: ProductFormData = {
            name: formData.get('name') as string,
            sku: formData.get('sku') as string,
            category_id: formData.get('category_id') as string || null,
            price: parseFloat(formData.get('price') as string),
            cost: parseFloat(formData.get('cost') as string),
            stock: parseInt(formData.get('stock') as string),
            min_stock: parseInt(formData.get('min_stock') as string),
            is_active: formData.get('is_active') === 'on',
            is_vat: formData.get('is_vat') === 'on',
        };

        let result;
        if (editingProduct) {
            result = await updateProduct(editingProduct.id, data);
        } else {
            result = await createProduct(data);
        }

        if (result.error) {
            setError(result.error);
            setLoading(false);
            return;
        }

        // Refresh the page to get updated data
        window.location.reload();
    }

    async function handleDelete(id: string) {
        if (!confirm('Are you sure you want to delete this product?')) return;

        const result = await deleteProduct(id);
        if (result.error) {
            alert(result.error);
            return;
        }

        setProducts(products.filter((p) => p.id !== id));
    }

    async function handleAddCategory(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        setLoading(true);

        const formData = new FormData(e.currentTarget);
        const name = formData.get('name') as string;

        const result = await createCategory(name);
        if (result.error) {
            alert(result.error);
            setLoading(false);
            return;
        }

        window.location.reload();
    }

    async function handleShowRestockHistory(product: Product) {
        setSelectedProductForHistory(product);
        setLoadingHistory(true);
        setShowRestockHistory(true);

        try {
            const history = await getRestockHistory(product.id);
            setRestockHistory(history);
        } catch (error) {
            console.error('Error fetching restock history:', error);
            setRestockHistory([]);
        } finally {
            setLoadingHistory(false);
        }
    }

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-white">Products</h1>
                    <p className="text-slate-400 mt-1">Manage your product catalog</p>
                </div>
                <div className="flex gap-3">
                    <button
                        onClick={() => setShowCategoryModal(true)}
                        className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-xl transition-colors"
                    >
                        Add Category
                    </button>
                    <button
                        onClick={() => {
                            setEditingProduct(null);
                            setShowModal(true);
                        }}
                        className="px-4 py-2 bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white rounded-xl shadow-lg shadow-blue-500/25 transition-all"
                    >
                        Add Product
                    </button>
                </div>
            </div>

            {/* Search */}
            <div className="relative">
                <svg className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
                <input
                    type="text"
                    placeholder="Search products..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-12 pr-4 py-3 bg-slate-800/50 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
            </div>

            {/* Products Table */}
            <div className="bg-slate-800/50 backdrop-blur-xl rounded-2xl border border-slate-700/50 overflow-hidden">
                <table className="w-full">
                    <thead>
                        <tr className="text-left text-slate-400 text-sm bg-slate-800/50">
                            <th className="px-6 py-4 font-medium">Product</th>
                            <th className="px-6 py-4 font-medium">SKU</th>
                            <th className="px-6 py-4 font-medium">Category</th>
                            <th className="px-6 py-4 font-medium">Price</th>
                            <th className="px-6 py-4 font-medium">Stock</th>
                            <th className="px-6 py-4 font-medium">Status</th>
                            <th className="px-6 py-4 font-medium">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="text-white divide-y divide-slate-700/50">
                        {filteredProducts.map((product) => (
                            <tr key={product.id} className="hover:bg-slate-700/20 transition-colors">
                                <td className="px-6 py-4 font-medium">{product.name}</td>
                                <td className="px-6 py-4 text-slate-400">{product.sku}</td>
                                <td className="px-6 py-4 text-slate-400">{product.category?.name || '-'}</td>
                                <td className="px-6 py-4">{formatCurrency(product.price)}</td>
                                <td className="px-6 py-4">
                                    <span className={`px-2 py-1 rounded-full text-sm ${product.stock <= product.min_stock
                                        ? 'bg-red-500/10 text-red-400'
                                        : 'bg-green-500/10 text-green-400'
                                        }`}>
                                        {product.stock}
                                    </span>
                                </td>
                                <td className="px-6 py-4">
                                    <span className={`px-2 py-1 rounded-full text-sm ${product.is_active
                                        ? 'bg-green-500/10 text-green-400'
                                        : 'bg-slate-500/10 text-slate-400'
                                        }`}>
                                        {product.is_active ? 'Active' : 'Inactive'}
                                    </span>
                                </td>
                                <td className="px-6 py-4">
                                    <div className="flex gap-2">
                                        <button
                                            onClick={() => {
                                                setEditingProduct(product);
                                                setShowModal(true);
                                            }}
                                            className="p-2 text-slate-400 hover:text-blue-400 hover:bg-blue-500/10 rounded-lg transition-colors"
                                            title="Edit Product"
                                        >
                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                            </svg>
                                        </button>
                                        <button
                                            onClick={() => handleShowRestockHistory(product)}
                                            className="p-2 text-slate-400 hover:text-green-400 hover:bg-green-500/10 rounded-lg transition-colors"
                                            title="View Restock History"
                                        >
                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                                            </svg>
                                        </button>
                                        <button
                                            onClick={() => handleDelete(product.id)}
                                            className="p-2 text-slate-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
                                            title="Delete Product"
                                        >
                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                            </svg>
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                {filteredProducts.length === 0 && (
                    <div className="text-center py-12 text-slate-400">
                        No products found
                    </div>
                )}
            </div>

            {/* Product Modal */}
            {showModal && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">
                    <div className="bg-slate-800 rounded-2xl border border-slate-700 p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto">
                        <h2 className="text-xl font-bold text-white mb-6">
                            {editingProduct ? 'Edit Product' : 'Add Product'}
                        </h2>

                        {error && (
                            <div className="bg-red-500/10 border border-red-500/50 rounded-lg p-4 text-red-400 text-sm mb-4">
                                {error}
                            </div>
                        )}

                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-slate-300 mb-2">Name</label>
                                <input
                                    name="name"
                                    type="text"
                                    required
                                    defaultValue={editingProduct?.name}
                                    className="w-full px-4 py-3 bg-slate-900/50 border border-slate-700 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-slate-300 mb-2">SKU</label>
                                <div className="flex gap-2">
                                    <input
                                        name="sku"
                                        type="text"
                                        required
                                        defaultValue={editingProduct?.sku || generateSKU()}
                                        className="flex-1 px-4 py-3 bg-slate-900/50 border border-slate-700 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-slate-300 mb-2">Category</label>
                                <select
                                    name="category_id"
                                    defaultValue={editingProduct?.category_id || ''}
                                    className="w-full px-4 py-3 bg-slate-900/50 border border-slate-700 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                                >
                                    <option value="">No Category</option>
                                    {categories.map((cat) => (
                                        <option key={cat.id} value={cat.id}>{cat.name}</option>
                                    ))}
                                </select>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-slate-300 mb-2">Price</label>
                                    <input
                                        name="price"
                                        type="number"
                                        step="0.01"
                                        min="0"
                                        required
                                        defaultValue={editingProduct?.price}
                                        className="w-full px-4 py-3 bg-slate-900/50 border border-slate-700 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-300 mb-2">Cost</label>
                                    <input
                                        name="cost"
                                        type="number"
                                        step="0.01"
                                        min="0"
                                        required
                                        defaultValue={editingProduct?.cost}
                                        className="w-full px-4 py-3 bg-slate-900/50 border border-slate-700 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-slate-300 mb-2">Stock</label>
                                    <input
                                        name="stock"
                                        type="number"
                                        min="0"
                                        required
                                        defaultValue={editingProduct?.stock || 0}
                                        className="w-full px-4 py-3 bg-slate-900/50 border border-slate-700 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-300 mb-2">Min. Stock</label>
                                    <input
                                        name="min_stock"
                                        type="number"
                                        min="0"
                                        required
                                        defaultValue={editingProduct?.min_stock || 0}
                                        className="w-full px-4 py-3 bg-slate-900/50 border border-slate-700 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    />
                                </div>
                            </div>

                            <div className="flex items-center gap-6">
                                <div className="flex items-center gap-3">
                                    <input
                                        name="is_active"
                                        type="checkbox"
                                        defaultChecked={editingProduct?.is_active ?? true}
                                        className="w-5 h-5 rounded border-slate-700 bg-slate-900 text-blue-500 focus:ring-blue-500"
                                    />
                                    <label className="text-sm font-medium text-slate-300">Active</label>
                                </div>
                                <div className="flex items-center gap-3">
                                    <input
                                        name="is_vat"
                                        type="checkbox"
                                        defaultChecked={editingProduct?.is_vat ?? false}
                                        className="w-5 h-5 rounded border-slate-700 bg-slate-900 text-blue-500 focus:ring-blue-500"
                                    />
                                    <label className="text-sm font-medium text-slate-300">VAT Applicable</label>
                                </div>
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

            {/* Category Modal */}
            {showCategoryModal && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">
                    <div className="bg-slate-800 rounded-2xl border border-slate-700 p-6 w-full max-w-md">
                        <h2 className="text-xl font-bold text-white mb-6">Add Category</h2>

                        <form onSubmit={handleAddCategory} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-slate-300 mb-2">Name</label>
                                <input
                                    name="name"
                                    type="text"
                                    required
                                    className="w-full px-4 py-3 bg-slate-900/50 border border-slate-700 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                                />
                            </div>

                            <div className="flex gap-3 pt-4">
                                <button
                                    type="button"
                                    onClick={() => setShowCategoryModal(false)}
                                    className="flex-1 px-4 py-3 bg-slate-700 hover:bg-slate-600 text-white rounded-xl transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={loading}
                                    className="flex-1 px-4 py-3 bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white rounded-xl shadow-lg transition-all disabled:opacity-50"
                                >
                                    {loading ? 'Creating...' : 'Create'}
                                </button>
                            </div>
                        </form>

                        {/* Existing Categories */}
                        <div className="mt-6 pt-6 border-t border-slate-700">
                            <h3 className="text-sm font-medium text-slate-400 mb-3">Existing Categories</h3>
                            <div className="flex flex-wrap gap-2">
                                {categories.map((cat) => (
                                    <span key={cat.id} className="px-3 py-1 bg-slate-700 rounded-full text-sm text-white">
                                        {cat.name}
                                    </span>
                                ))}
                                {categories.length === 0 && (
                                    <span className="text-slate-500 text-sm">No categories yet</span>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Restock History Modal */}
            {showRestockHistory && selectedProductForHistory && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">
                    <div className="bg-slate-800 rounded-2xl border border-slate-700 p-6 w-full max-w-4xl max-h-[90vh] overflow-y-auto">
                        <div className="flex items-center justify-between mb-6">
                            <h2 className="text-xl font-bold text-white">
                                Restock History - {selectedProductForHistory.name}
                            </h2>
                            <button
                                onClick={() => setShowRestockHistory(false)}
                                className="p-2 text-slate-400 hover:text-white hover:bg-slate-700 rounded-lg transition-colors"
                            >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>

                        {loadingHistory ? (
                            <div className="flex items-center justify-center py-12">
                                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
                                <span className="ml-3 text-slate-400">Loading restock history...</span>
                            </div>
                        ) : restockHistory.length === 0 ? (
                            <div className="text-center py-12">
                                <svg className="w-12 h-12 text-slate-500 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                                </svg>
                                <p className="text-slate-400">No restock history found for this product.</p>
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full">
                                    <thead>
                                        <tr className="text-left text-slate-400 text-sm border-b border-slate-700">
                                            <th className="pb-3 pl-4 font-medium">Date & Time</th>
                                            <th className="pb-3 font-medium">Quantity Added</th>
                                            <th className="pb-3 font-medium">Current Stock</th>
                                            <th className="pb-3 pr-4 font-medium">Restock By</th>
                                        </tr>
                                    </thead>
                                    <tbody className="text-white">
                                        {restockHistory.map((entry) => (
                                            <tr key={entry.id} className="border-b border-slate-700/50 hover:bg-slate-700/20">
                                                <td className="py-4 pl-4">
                                                    <div className="text-white font-medium">
                                                        {new Date(entry.created_at).toLocaleDateString()}
                                                    </div>
                                                    <div className="text-slate-400 text-sm">
                                                        {new Date(entry.created_at).toLocaleTimeString()}
                                                    </div>
                                                </td>
                                                <td className="py-4">
                                                    <span className="px-3 py-1 bg-green-500/10 text-green-400 rounded-full text-sm font-medium">
                                                        +{entry.change}
                                                    </span>
                                                </td>
                                                <td className="py-4">
                                                    <span className={`px-2 py-1 rounded-full text-sm ${(entry.current_stock || 0) <= (selectedProductForHistory?.min_stock || 0)
                                                        ? 'bg-red-500/10 text-red-400'
                                                        : 'bg-green-500/10 text-green-400'
                                                        }`}>
                                                        {entry.current_stock || 'N/A'}
                                                    </span>
                                                </td>
                                                <td className="py-4 pr-4 text-slate-400">
                                                    <span className="text-slate-500">Admin</span>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}

                        <div className="mt-6 pt-4 border-t border-slate-700">
                            <div className="flex items-center justify-between text-sm">
                                <span className="text-slate-400">
                                    Total restocks: <span className="text-white font-medium">{restockHistory.length}</span>
                                </span>
                                <span className="text-slate-400">
                                    Total quantity added: <span className="text-green-400 font-medium">
                                        +{restockHistory.reduce((sum, entry) => sum + entry.change, 0)}
                                    </span>
                                </span>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
