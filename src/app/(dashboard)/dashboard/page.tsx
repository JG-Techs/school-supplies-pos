import { getProducts, getLowStockProducts } from '@/app/actions/products';
import { getTodaySalesTotal, getTodaySalesCount } from '@/app/actions/sales';
import { formatCurrency } from '@/lib/utils';

export default async function DashboardPage() {
    const [products, lowStockProducts, todaySales, todayCount] = await Promise.all([
        getProducts(),
        getLowStockProducts(),
        getTodaySalesTotal(),
        getTodaySalesCount(),
    ]);

    const stats = [
        {
            title: "Today's Sales",
            value: formatCurrency(todaySales),
            icon: 'M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z',
            color: 'from-green-500 to-emerald-600',
            bgColor: 'bg-green-500/10',
        },
        {
            title: 'Transactions Today',
            value: todayCount.toString(),
            icon: 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2',
            color: 'from-blue-500 to-indigo-600',
            bgColor: 'bg-blue-500/10',
        },
        {
            title: 'Total Products',
            value: products?.length.toString() || '0',
            icon: 'M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4',
            color: 'from-purple-500 to-pink-600',
            bgColor: 'bg-purple-500/10',
        },
        {
            title: 'Low Stock Alerts',
            value: lowStockProducts.length.toString(),
            icon: 'M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z',
            color: 'from-amber-500 to-orange-600',
            bgColor: 'bg-amber-500/10',
        },
    ];

    return (
        <div className="space-y-8">
            {/* Header */}
            <div>
                <h1 className="text-3xl font-bold text-white">Dashboard</h1>
                <p className="text-slate-400 mt-1">Welcome back! Here&apos;s an overview of your store.</p>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {stats.map((stat) => (
                    <div
                        key={stat.title}
                        className="bg-slate-800/50 backdrop-blur-xl rounded-2xl border border-slate-700/50 p-6"
                    >
                        <div className="flex items-start justify-between">
                            <div>
                                <p className="text-slate-400 text-sm">{stat.title}</p>
                                <p className="text-2xl font-bold text-white mt-2">{stat.value}</p>
                            </div>
                            <div className={`p-3 rounded-xl ${stat.bgColor}`}>
                                <svg className={`w-6 h-6 bg-gradient-to-br ${stat.color} bg-clip-text text-transparent`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={stat.icon} />
                                </svg>
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {/* Low Stock Alerts */}
            {lowStockProducts.length > 0 && (
                <div className="bg-slate-800/50 backdrop-blur-xl rounded-2xl border border-slate-700/50 p-6">
                    <div className="flex items-center gap-3 mb-4">
                        <div className="p-2 rounded-lg bg-amber-500/10">
                            <svg className="w-5 h-5 text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                            </svg>
                        </div>
                        <h2 className="text-lg font-semibold text-white">Low Stock Alerts</h2>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead>
                                <tr className="text-left text-slate-400 text-sm">
                                    <th className="pb-3 font-medium">Product</th>
                                    <th className="pb-3 font-medium">SKU</th>
                                    <th className="pb-3 font-medium">Current Stock</th>
                                    <th className="pb-3 font-medium">Min. Stock</th>
                                </tr>
                            </thead>
                            <tbody className="text-white">
                                {lowStockProducts.slice(0, 5).map((product) => (
                                    <tr key={product.id} className="border-t border-slate-700/50">
                                        <td className="py-3">{product.name}</td>
                                        <td className="py-3 text-slate-400">{product.sku}</td>
                                        <td className="py-3">
                                            <span className="px-2 py-1 rounded-full bg-red-500/10 text-red-400 text-sm">
                                                {product.stock}
                                            </span>
                                        </td>
                                        <td className="py-3 text-slate-400">{product.min_stock}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    );
}
