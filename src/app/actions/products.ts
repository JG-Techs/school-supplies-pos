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
        .insert(formData as any)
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
        .update(formData as any)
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
        .eq('is_active', true)
        .filter('stock', 'lte', 'min_stock');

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
    } as any);

    if (error) {
        return { error: error.message };
    }

    revalidatePath('/dashboard/products');
    revalidatePath('/dashboard/inventory');
    return { success: true };
}
