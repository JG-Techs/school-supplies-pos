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
