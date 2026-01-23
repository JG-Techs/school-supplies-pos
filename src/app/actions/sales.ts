'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { PaymentMethod, Sale } from '@/types/database.types';

interface SaleItemInput {
    product_id: string;
    quantity: number;
}

export async function createSale(items: SaleItemInput[], paymentMethod: PaymentMethod) {
    const supabase = await createClient();

    // Get current user
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
        return { error: 'Not authenticated' };
    }

    // Call the database function
    const { data, error } = await supabase.rpc('create_sale', {
        p_cashier_id: user.id,
        p_payment_method: paymentMethod,
        p_items: items,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } as any);

    if (error) {
        return { error: error.message };
    }

    revalidatePath('/dashboard/sales');
    revalidatePath('/dashboard/inventory');
    revalidatePath('/pos');

    return { saleId: data };
}

export async function getSales(): Promise<Sale[]> {
    const supabase = await createClient();

    const { data, error } = await supabase
        .from('sales')
        .select(`
      *,
      cashier:profiles(full_name),
      sale_items(
        *,
        product:products(name, sku)
      )
    `)
        .order('created_at', { ascending: false });

    if (error) throw error;
    return data as unknown as Sale[];
}

export async function getSale(id: string): Promise<Sale | null> {
    const supabase = await createClient();

    const { data, error } = await supabase
        .from('sales')
        .select(`
      *,
      cashier:profiles(full_name),
      sale_items(
        *,
        product:products(name, sku)
      )
    `)
        .eq('id', id)
        .single();

    if (error) throw error;
    return data as unknown as Sale;
}

export async function getTodaySalesTotal() {
    const supabase = await createClient();

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const { data, error } = await supabase
        .from('sales')
        .select('total_amount')
        .gte('created_at', today.toISOString());

    if (error) throw error;

    const sales = data as unknown as { total_amount: number }[];
    return sales?.reduce((sum, sale) => sum + Number(sale.total_amount), 0) || 0;
}

export async function getTodaySalesCount() {
    const supabase = await createClient();

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const { count, error } = await supabase
        .from('sales')
        .select('*', { count: 'exact', head: true })
        .gte('created_at', today.toISOString());

    if (error) throw error;

    return count || 0;
}

export async function getFinancialStats(startDate?: Date, endDate?: Date) {
    const supabase = await createClient();

    let query = supabase
        .from('sales')
        .select(`
            id,
            total_amount,
            created_at,
            sale_items (
                quantity,
                product:products (
                    cost
                )
            )
        `);

    if (startDate) {
        query = query.gte('created_at', startDate.toISOString());
    }
    if (endDate) {
        query = query.lte('created_at', endDate.toISOString());
    }

    const { data, error } = await query;

    if (error) throw error;

    let revenue = 0;
    let expenses = 0;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const sales = data as any[];

    sales.forEach(sale => {
        revenue += sale.total_amount;
        sale.sale_items.forEach((item: { quantity: number; product: { cost: number } | null }) => {
            if (item.product && item.product.cost) {
                expenses += item.product.cost * item.quantity;
            }
        });
    });

    return {
        revenue,
        expenses,
        profit: revenue - expenses
    };
}

export async function getDailyFinancialReports(days: number = 30) {
    const supabase = await createClient();
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const { data, error } = await supabase
        .from('sales')
        .select(`
            id,
            total_amount,
            created_at,
            sale_items (
                quantity,
                product:products (
                    cost
                )
            )
        `)
        .gte('created_at', startDate.toISOString())
        .lte('created_at', endDate.toISOString())
        .order('created_at', { ascending: false });

    if (error) throw error;

    // Group by date
    const dailyReports: Record<string, { revenue: number; expenses: number; profit: number; transactionCount: number }> = {};

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const sales = data as any[];

    sales.forEach(sale => {
        const date = new Date(sale.created_at).toISOString().split('T')[0];

        if (!dailyReports[date]) {
            dailyReports[date] = { revenue: 0, expenses: 0, profit: 0, transactionCount: 0 };
        }

        dailyReports[date].revenue += sale.total_amount;
        dailyReports[date].transactionCount += 1;

        sale.sale_items.forEach((item: { quantity: number; product: { cost: number } | null }) => {
            if (item.product && item.product.cost) {
                dailyReports[date].expenses += item.product.cost * item.quantity;
            }
        });

        dailyReports[date].profit = dailyReports[date].revenue - dailyReports[date].expenses;
    });

    return Object.entries(dailyReports)
        .map(([date, data]) => ({
            date,
            ...data
        }))
        .sort((a, b) => b.date.localeCompare(a.date));
}

export async function getWeeklyFinancialReports(weeks: number = 12) {
    const supabase = await createClient();
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - (weeks * 7));

    const { data, error } = await supabase
        .from('sales')
        .select(`
            id,
            total_amount,
            created_at,
            sale_items (
                quantity,
                product:products (
                    cost
                )
            )
        `)
        .gte('created_at', startDate.toISOString())
        .lte('created_at', endDate.toISOString())
        .order('created_at', { ascending: false });

    if (error) throw error;

    // Group by week
    const weeklyReports: Record<string, { revenue: number; expenses: number; profit: number; transactionCount: number; weekStart: string }> = {};

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const sales = data as any[];

    sales.forEach(sale => {
        const saleDate = new Date(sale.created_at);
        const weekStart = new Date(saleDate);
        weekStart.setDate(saleDate.getDate() - saleDate.getDay()); // Start of week (Sunday)
        const weekKey = weekStart.toISOString().split('T')[0];

        if (!weeklyReports[weekKey]) {
            weeklyReports[weekKey] = {
                revenue: 0,
                expenses: 0,
                profit: 0,
                transactionCount: 0,
                weekStart: weekKey
            };
        }

        weeklyReports[weekKey].revenue += sale.total_amount;
        weeklyReports[weekKey].transactionCount += 1;

        sale.sale_items.forEach((item: { quantity: number; product: { cost: number } | null }) => {
            if (item.product && item.product.cost) {
                weeklyReports[weekKey].expenses += item.product.cost * item.quantity;
            }
        });

        weeklyReports[weekKey].profit = weeklyReports[weekKey].revenue - weeklyReports[weekKey].expenses;
    });

    return Object.entries(weeklyReports)
        .map(([weekKey, data]) => ({
            week: weekKey,
            ...data
        }))
        .sort((a, b) => b.week.localeCompare(a.week));
}

export async function getMonthlyFinancialReports(months: number = 12) {
    const supabase = await createClient();
    const endDate = new Date();
    const startDate = new Date();
    startDate.setMonth(startDate.getMonth() - months);

    const { data, error } = await supabase
        .from('sales')
        .select(`
            id,
            total_amount,
            created_at,
            sale_items (
                quantity,
                product:products (
                    cost
                )
            )
        `)
        .gte('created_at', startDate.toISOString())
        .lte('created_at', endDate.toISOString())
        .order('created_at', { ascending: false });

    if (error) throw error;

    // Group by month
    const monthlyReports: Record<string, { revenue: number; expenses: number; profit: number; transactionCount: number; month: string }> = {};

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const sales = data as any[];

    sales.forEach(sale => {
        const saleDate = new Date(sale.created_at);
        const monthKey = `${saleDate.getFullYear()}-${String(saleDate.getMonth() + 1).padStart(2, '0')}`;

        if (!monthlyReports[monthKey]) {
            monthlyReports[monthKey] = {
                revenue: 0,
                expenses: 0,
                profit: 0,
                transactionCount: 0,
                month: monthKey
            };
        }

        monthlyReports[monthKey].revenue += sale.total_amount;
        monthlyReports[monthKey].transactionCount += 1;

        sale.sale_items.forEach((item: { quantity: number; product: { cost: number } | null }) => {
            if (item.product && item.product.cost) {
                monthlyReports[monthKey].expenses += item.product.cost * item.quantity;
            }
        });

        monthlyReports[monthKey].profit = monthlyReports[monthKey].revenue - monthlyReports[monthKey].expenses;
    });

    return Object.values(monthlyReports)
        .sort((a, b) => b.month.localeCompare(a.month));
}
