import { CartItem, PaymentMethod } from '@/types/database.types';
import { formatCurrency } from '@/lib/utils';

interface ReceiptProps {
    saleId: string;
    items: CartItem[];
    total: number;
    paymentMethod: PaymentMethod;
    cashierName: string;
    date: Date;
}

export default function Receipt({
    saleId,
    items,
    total,
    paymentMethod,
    cashierName,
    date,
}: ReceiptProps) {
    return (
        <div className="font-mono text-sm text-slate-800">
            {/* Header */}
            <div className="text-center border-b border-dashed border-slate-300 pb-4 mb-4">
                <h2 className="text-xl font-bold">SCHOOL SUPPLIES STORE</h2>
                <p className="text-slate-500">Official Receipt</p>
            </div>

            {/* Sale Info */}
            <div className="border-b border-dashed border-slate-300 pb-4 mb-4">
                <div className="flex justify-between">
                    <span className="text-slate-500">Receipt #:</span>
                    <span>{saleId.slice(0, 8).toUpperCase()}</span>
                </div>
                <div className="flex justify-between">
                    <span className="text-slate-500">Date:</span>
                    <span>{date.toLocaleDateString()}</span>
                </div>
                <div className="flex justify-between">
                    <span className="text-slate-500">Time:</span>
                    <span>{date.toLocaleTimeString()}</span>
                </div>
                <div className="flex justify-between">
                    <span className="text-slate-500">Cashier:</span>
                    <span>{cashierName}</span>
                </div>
            </div>

            {/* Items */}
            <div className="border-b border-dashed border-slate-300 pb-4 mb-4">
                <table className="w-full">
                    <thead>
                        <tr className="text-left text-slate-500">
                            <th className="pb-2">Item</th>
                            <th className="text-center pb-2">Qty</th>
                            <th className="text-right pb-2">Amount</th>
                        </tr>
                    </thead>
                    <tbody>
                        {items.map((item) => (
                            <tr key={item.product.id}>
                                <td className="py-1">
                                    <div className="line-clamp-1">{item.product.name}</div>
                                    <div className="text-xs text-slate-500">
                                        @ {formatCurrency(item.product.price)}
                                    </div>
                                </td>
                                <td className="text-center py-1">{item.quantity}</td>
                                <td className="text-right py-1">
                                    {formatCurrency(item.product.price * item.quantity)}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {/* Total */}
            <div className="border-b border-dashed border-slate-300 pb-4 mb-4">
                <div className="flex justify-between text-lg font-bold">
                    <span>TOTAL</span>
                    <span>{formatCurrency(total)}</span>
                </div>
                <div className="flex justify-between text-slate-500 mt-2">
                    <span>Payment Method:</span>
                    <span className="uppercase">{paymentMethod}</span>
                </div>
            </div>

            {/* Footer */}
            <div className="text-center text-slate-500">
                <p>Thank you for shopping with us!</p>
                <p className="text-xs mt-2">Please keep this receipt for your records</p>
            </div>
        </div>
    );
}
