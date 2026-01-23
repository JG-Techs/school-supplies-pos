'use client';

import { useState, useEffect } from 'react';
import { getFinancialStats, getDailyFinancialReports, getWeeklyFinancialReports, getMonthlyFinancialReports } from '@/app/actions/sales';
import { formatCurrency } from '@/lib/utils';

type ReportPeriod = 'all-time' | 'daily' | 'weekly' | 'monthly';
type ReportData = {
    revenue: number;
    expenses: number;
    profit: number;
    transactionCount?: number;
    date?: string;
    week?: string;
    month?: string;
};

export default function FinancialsClient() {
    const [period, setPeriod] = useState<ReportPeriod>('all-time');
    const [reportData, setReportData] = useState<ReportData[]>([]);
    const [loading, setLoading] = useState(true);
    useEffect(() => {
        async function loadReportData() {
            setLoading(true);
            try {
                let data: ReportData[];

                switch (period) {
                    case 'daily':
                        data = await getDailyFinancialReports(30);
                        break;
                    case 'weekly':
                        data = await getWeeklyFinancialReports(12);
                        break;
                    case 'monthly':
                        data = await getMonthlyFinancialReports(12);
                        break;
                    default:
                        const allTimeStats = await getFinancialStats();
                        data = [allTimeStats];
                        break;
                }

                setReportData(data);
            } catch (error) {
                console.error('Error loading report data:', error);
            } finally {
                setLoading(false);
            }
        }
        loadReportData();
    }, [period]);

    const getPeriodLabel = () => {
        switch (period) {
            case 'daily': return 'Daily (Last 30 Days)';
            case 'weekly': return 'Weekly (Last 12 Weeks)';
            case 'monthly': return 'Monthly (Last 12 Months)';
            default: return 'All Time';
        }
    };

    const getDateLabel = (item: ReportData) => {
        if (period === 'daily' && item.date) {
            return new Date(item.date).toLocaleDateString();
        }
        if (period === 'weekly' && item.week) {
            const weekStart = new Date(item.week);
            const weekEnd = new Date(weekStart);
            weekEnd.setDate(weekStart.getDate() + 6);
            return `${weekStart.toLocaleDateString()} - ${weekEnd.toLocaleDateString()}`;
        }
        if (period === 'monthly' && item.month) {
            const [year, month] = item.month.split('-');
            const date = new Date(parseInt(year), parseInt(month) - 1);
            return date.toLocaleDateString('en-US', { year: 'numeric', month: 'long' });
        }
        return 'All Time';
    };

    const totalRevenue = reportData.reduce((sum, item) => sum + item.revenue, 0);
    const totalExpenses = reportData.reduce((sum, item) => sum + item.expenses, 0);
    const totalProfit = reportData.reduce((sum, item) => sum + item.profit, 0);
    const totalTransactions = reportData.reduce((sum, item) => sum + (item.transactionCount || 0), 0);

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-white">Financials</h1>
                    <p className="text-slate-400 mt-1">Overview of your business performance</p>
                </div>

                {/* Period Selector */}
                <div className="flex gap-2">
                    {(['all-time', 'daily', 'weekly', 'monthly'] as ReportPeriod[]).map((periodOption) => (
                        <button
                            key={periodOption}
                            onClick={() => setPeriod(periodOption)}
                            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${period === periodOption
                                    ? 'bg-blue-600 text-white'
                                    : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                                }`}
                        >
                            {periodOption === 'all-time' ? 'All Time' :
                                periodOption.charAt(0).toUpperCase() + periodOption.slice(1)}
                        </button>
                    ))}
                </div>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                {/* Revenue */}
                <div className="bg-slate-800/50 backdrop-blur-xl border border-slate-700/50 p-6 rounded-2xl">
                    <div className="flex items-center gap-4 mb-4">
                        <div className="p-3 bg-blue-500/10 rounded-xl text-blue-500">
                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                        </div>
                        <div>
                            <h3 className="text-lg font-medium text-slate-300">Total Revenue</h3>
                            <p className="text-sm text-slate-500">{getPeriodLabel()}</p>
                        </div>
                    </div>
                    <p className="text-3xl font-bold text-white">{formatCurrency(totalRevenue)}</p>
                    <p className="text-sm text-slate-500 mt-2">Gross Sales</p>
                </div>

                {/* Expenses (COGS) */}
                <div className="bg-slate-800/50 backdrop-blur-xl border border-slate-700/50 p-6 rounded-2xl">
                    <div className="flex items-center gap-4 mb-4">
                        <div className="p-3 bg-red-500/10 rounded-xl text-red-500">
                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 17h8m0 0V9m0 8l-8-8-4 4-6-6" />
                            </svg>
                        </div>
                        <div>
                            <h3 className="text-lg font-medium text-slate-300">Total Expenses</h3>
                            <p className="text-sm text-slate-500">{getPeriodLabel()}</p>
                        </div>
                    </div>
                    <p className="text-3xl font-bold text-white">{formatCurrency(totalExpenses)}</p>
                    <p className="text-sm text-slate-500 mt-2">Cost of Goods Sold</p>
                </div>

                {/* Profit */}
                <div className="bg-slate-800/50 backdrop-blur-xl border border-slate-700/50 p-6 rounded-2xl">
                    <div className="flex items-center gap-4 mb-4">
                        <div className={`p-3 rounded-xl ${totalProfit >= 0 ? 'bg-green-500/10 text-green-500' : 'bg-red-500/10 text-red-500'}`}>
                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                            </svg>
                        </div>
                        <div>
                            <h3 className="text-lg font-medium text-slate-300">Net Profit</h3>
                            <p className="text-sm text-slate-500">{getPeriodLabel()}</p>
                        </div>
                    </div>
                    <p className={`text-3xl font-bold ${totalProfit >= 0 ? 'text-green-500' : 'text-red-500'}`}>{formatCurrency(totalProfit)}</p>
                    <p className="text-sm text-slate-500 mt-2">Revenue - Expenses</p>
                </div>

                {/* Transactions */}
                <div className="bg-slate-800/50 backdrop-blur-xl border border-slate-700/50 p-6 rounded-2xl">
                    <div className="flex items-center gap-4 mb-4">
                        <div className="p-3 bg-purple-500/10 rounded-xl text-purple-500">
                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                            </svg>
                        </div>
                        <div>
                            <h3 className="text-lg font-medium text-slate-300">Transactions</h3>
                            <p className="text-sm text-slate-500">{getPeriodLabel()}</p>
                        </div>
                    </div>
                    <p className="text-3xl font-bold text-white">{totalTransactions.toLocaleString()}</p>
                    <p className="text-sm text-slate-500 mt-2">Total Sales Count</p>
                </div>
            </div>

            {/* Detailed Report Table */}
            {period !== 'all-time' && (
                <div className="bg-slate-800/50 backdrop-blur-xl rounded-2xl border border-slate-700/50 overflow-hidden">
                    <div className="p-6 border-b border-slate-700/50">
                        <h2 className="text-xl font-semibold text-white">Detailed {period.charAt(0).toUpperCase() + period.slice(1)} Report</h2>
                        <p className="text-slate-400 mt-1">Breakdown by {period === 'daily' ? 'day' : period === 'weekly' ? 'week' : 'month'}</p>
                    </div>

                    {loading ? (
                        <div className="p-8 text-center">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto"></div>
                            <p className="text-slate-400 mt-2">Loading report data...</p>
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead>
                                    <tr className="text-left text-slate-400 text-sm border-b border-slate-700/50">
                                        <th className="pb-3 pl-6 font-medium">Period</th>
                                        <th className="pb-3 font-medium">Revenue</th>
                                        <th className="pb-3 font-medium">Expenses</th>
                                        <th className="pb-3 font-medium">Profit</th>
                                        <th className="pb-3 pr-6 font-medium">Transactions</th>
                                    </tr>
                                </thead>
                                <tbody className="text-white">
                                    {reportData.map((item, index) => (
                                        <tr key={index} className="border-b border-slate-700/50 hover:bg-slate-700/20">
                                            <td className="py-4 pl-6">{getDateLabel(item)}</td>
                                            <td className="py-4 text-green-400">{formatCurrency(item.revenue)}</td>
                                            <td className="py-4 text-red-400">{formatCurrency(item.expenses)}</td>
                                            <td className={`py-4 ${item.profit >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                                                {formatCurrency(item.profit)}
                                            </td>
                                            <td className="py-4 pr-6">{item.transactionCount || 0}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}