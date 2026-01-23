import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getActiveProducts } from '@/app/actions/products';
import POSClient from './pos-client';

export default async function POSPage() {
    const supabase = await createClient();

    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
        redirect('/login');
    }

    const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();

    if (!profile) {
        redirect('/login');
    }

    const products = await getActiveProducts();

    return (
        <POSClient
            products={products || []}
            cashierName={profile.full_name}
            role={profile.role}
        />
    );
}
