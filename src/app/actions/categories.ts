'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';

export async function getCategories() {
    const supabase = await createClient();

    const { data, error } = await supabase
        .from('categories')
        .select('*')
        .order('name');

    if (error) throw error;
    return data;
}

export async function createCategory(name: string) {
    const supabase = await createClient();

    const { data, error } = await supabase
        .from('categories')
        .insert({ name })
        .select()
        .single();

    if (error) {
        return { error: error.message };
    }

    revalidatePath('/dashboard/products');
    return { data };
}

export async function updateCategory(id: string, name: string) {
    const supabase = await createClient();

    const { data, error } = await supabase
        .from('categories')
        .update({ name })
        .eq('id', id)
        .select()
        .single();

    if (error) {
        return { error: error.message };
    }

    revalidatePath('/dashboard/products');
    return { data };
}

export async function deleteCategory(id: string) {
    const supabase = await createClient();

    const { error } = await supabase
        .from('categories')
        .delete()
        .eq('id', id);

    if (error) {
        return { error: error.message };
    }

    revalidatePath('/dashboard/products');
    return { success: true };
}
