'use server';


import { createClient } from '@/lib/supabase/server';
import { ShiftLog } from '@/types/database.types';

export async function startShift() {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) return { error: 'Not authenticated' };

    // Check for open shift
    const { data: openShift } = await supabase
        .from('shift_logs')
        .select('*')
        .eq('cashier_id', user.id)
        .is('clock_out', null)
        .single();

    if (openShift) {
        return { data: openShift as ShiftLog };
    }

    // Create new shift
    const { data, error } = await supabase
        .from('shift_logs')
        .insert({
            cashier_id: user.id,
            clock_in: new Date().toISOString(),
        })
        .select()
        .single();

    if (error) return { error: error.message };
    return { data: data as ShiftLog };
}

export async function endShift(shiftId: string) {
    const supabase = await createClient();

    // Calculate totals for the shift
    // In a real app, we'd query sales between clock_in and now
    // For simplicity, we'll just close it with current timestamps
    // You can extend this to aggregation queries later if needed.

    const { error } = await supabase
        .from('shift_logs')
        .update({
            clock_out: new Date().toISOString(),
        })
        .eq('id', shiftId)
        .select()
        .single();

    if (error) return { error: error.message };

    // Logout the user (handled by calling auth logout on client)
    return { success: true };
}

export async function getActiveShift() {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) return null;

    const { data } = await supabase
        .from('shift_logs')
        .select('*')
        .eq('cashier_id', user.id)
        .is('clock_out', null)
        .single();

    return data as ShiftLog | null;
}
