import { getSales } from '@/app/actions/sales';
import { formatCurrency, formatDate } from '@/lib/utils';

export default async function SalesPage() {
    const sales = await getSales();

    return (
        <div className="space-y-6">
            {/* Header */}
            <div>
                <h1 className="text-3xl font-bold text-white">Sales History</h1>
                <p className="text-slate-400 mt-1">View all transactions</p>
            </div>

            {/* Sales Table */}
            <div className="bg-slate-800/50 backdrop-blur-xl rounded-2xl border border-slate-700/50 overflow-hidden">
                <table className="w-full">
                    <thead>
                        <tr className="text-left text-slate-400 text-sm bg-slate-800/50">
                            <th className="px-6 py-4 font-medium">Date</th>
                            <th className="px-6 py-4 font-medium">Cashier</th>
                            <th className="px-6 py-4 font-medium">Items</th>
                            <th className="px-6 py-4 font-medium">Payment</th>
                            <th className="px-6 py-4 font-medium">Total</th>
                        </tr>
                    </thead>
                    <tbody className="text-white divide-y divide-slate-700/50">
                        {sales?.map((sale) => (
                            <tr key={sale.id} className="hover:bg-slate-700/20 transition-colors">
                                <td className="px-6 py-4 text-slate-300">
                                    {formatDate(sale.created_at)}
                                </td>
                                <td className="px-6 py-4">{sale.cashier?.full_name || '-'}</td>
                                <td className="px-6 py-4">
                                    <div className="text-sm">
                                        {sale.sale_items?.slice(0, 2).map((item, i) => (
                                            <div key={i} className="text-slate-400">
                                                {item.quantity}x {item.product?.name || 'Unknown'}
                                            </div>
                                        ))}
                                        {(sale.sale_items?.length || 0) > 2 && (
                                            <div className="text-slate-500">
                                                +{(sale.sale_items?.length || 0) - 2} more
                                            </div>
                                        )}
                                    </div>
                                </td>
                                <td className="px-6 py-4">
                                    <span className="px-2 py-1 bg-slate-700 rounded-full text-sm capitalize">
                                        {sale.payment_method}
                                    </span>
                                </td>
                                <td className="px-6 py-4 font-semibold text-green-400">
                                    {formatCurrency(sale.total_amount)}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                {(!sales || sales.length === 0) && (
                    <div className="text-center py-12 text-slate-400">
                        No sales yet
                    </div>
                )}
            </div>
        </div>
    );
}
