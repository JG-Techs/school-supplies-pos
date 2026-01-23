'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { ProductFormData, Product } from '@/types/database.types';

export async function getProducts(): Promise<Product[]> {
    const supabase = await createClient();

    const { data, error } = await supabase
        .from('products')
        .select(`
      *,
      category:categories(*)
    `)
        .order('created_at', { ascending: false });

    if (error) throw error;
    return (data as unknown) as Product[];
}

export async function getActiveProducts(): Promise<Product[]> {
    const supabase = await createClient();

    const { data, error } = await supabase
        .from('products')
        .select(`
      *,
      category:categories(*)
    `)
        .eq('is_active', true)
        .gt('stock', 0)
        .order('name');

    if (error) throw error;
    return (data as unknown) as Product[];
}

export async function getProduct(id: string): Promise<Product | null> {
    const supabase = await createClient();

    const { data, error } = await supabase
        .from('products')
        .select(`
      *,
      category:categories(*)
    `)
        .eq('id', id)
        .single();

    if (error) throw error;
    return (data as unknown) as Product;
}

export async function createProduct(formData: ProductFormData) {
    const supabase = await createClient();

    const { data, error } = await supabase
        .from('products')
        .insert(formData)
        .select()
        .single();

    if (error) {
        return { error: error.message };
    }

    revalidatePath('/dashboard/products');
    revalidatePath('/dashboard/inventory');
    return { data };
}

export async function updateProduct(id: string, formData: Partial<ProductFormData>) {
    const supabase = await createClient();

    const { data, error } = await supabase
        .from('products')
        .update(formData)
        .eq('id', id)
        .select()
        .single();

    if (error) {
        return { error: error.message };
    }

    revalidatePath('/dashboard/products');
    revalidatePath('/dashboard/inventory');
    return { data };
}

export async function deleteProduct(id: string) {
    const supabase = await createClient();

    const { error } = await supabase
        .from('products')
        .delete()
        .eq('id', id);

    if (error) {
        return { error: error.message };
    }

    revalidatePath('/dashboard/products');
    revalidatePath('/dashboard/inventory');
    return { success: true };
}

export async function getLowStockProducts(): Promise<Product[]> {
    const supabase = await createClient();

    const { data, error } = await supabase
        .from('products')
        .select(`
      *,
      category:categories(*)
    `)
        .eq('is_active', true);

    if (error) throw error;

    const products = (data as unknown as Product[]) || [];
    return products.filter(p => p.stock <= p.min_stock);
}

export async function adjustInventory(productId: string, change: number, reason: 'restock' | 'adjustment') {
    const supabase = await createClient();

    const { error } = await supabase.rpc('adjust_inventory', {
        p_product_id: productId,
        p_change: change,
        p_reason: reason,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } as any);

    if (error) {
        return { error: error.message };
    }

    revalidatePath('/dashboard/inventory');
    return { success: true };
}

export async function getLastRestockDates(): Promise<Record<string, string>> {
    const supabase = await createClient();

    const { data, error } = await supabase
        .from('inventory_logs')
        .select('product_id, created_at')
        .eq('reason', 'restock')
        .order('created_at', { ascending: false });

    if (error) {
        console.error('Error fetching restock logs:', error);
        return {};
    }

    const restockMap: Record<string, string> = {};

    // Iterate and keep only the first (latest) occurrence
    if (data) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        data.forEach((log: any) => {
            if (!restockMap[log.product_id]) {
                restockMap[log.product_id] = log.created_at;
            }
        });
    }

    return restockMap;
}

export async function getRestockHistory(productId?: string): Promise<Array<{
    id: string;
    product_id: string;
    change: number;
    reason: string;
    created_at: string;
    product_name?: string;
    current_stock?: number;
}>> {
    const supabase = await createClient();

    let query = supabase
        .from('inventory_logs')
        .select(`
            id,
            product_id,
            change,
            reason,
            created_at,
            product:products(name, stock)
        `)
        .eq('reason', 'restock')
        .order('created_at', { ascending: false });

    if (productId) {
        query = query.eq('product_id', productId);
    }

    const { data, error } = await query;

    if (error) {
        console.error('Error fetching restock history:', error);
        return [];
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return (data as any[]).map(log => ({
        id: log.id,
        product_id: log.product_id,
        change: log.change,
        reason: log.reason,
        created_at: log.created_at,
        product_name: log.product?.name || 'Unknown Product',
        current_stock: log.product?.stock
    }));
}
