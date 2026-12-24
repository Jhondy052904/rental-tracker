import { supabase } from '@/lib/supabase/client';
import type { Renter, RenterInsert } from '@/types/database';

function requireClient() {
  if (!supabase) {
    throw new Error('Supabase is not configured. Add your credentials to .env first.');
  }
  return supabase;
}

export async function fetchRenters(): Promise<Renter[]> {
  const client = requireClient();
  const { data, error } = await client
    .from('renters')
    .select('*')
    .order('full_name', { ascending: true });

  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function createRenter(payload: RenterInsert): Promise<Renter> {
  const client = requireClient();
  const { data, error } = await client
    .from('renters')
    .insert(payload)
    .select()
    .single();

  if (error) {
    if (error.code === '23505') {
      throw new Error('A renter with that email already exists.');
    }
    throw new Error(error.message);
  }
  return data;
}

export async function deleteRenter(renterId: string): Promise<void> {
  const client = requireClient();

  const { count, error: checkError } = await client
    .from('rentals')
    .select('id', { count: 'exact', head: true })
    .eq('renter_id', renterId)
    .in('status', ['reserved', 'active', 'overdue']);

  if (checkError) throw new Error(checkError.message);

  if ((count ?? 0) > 0) {
    throw new Error('Cannot delete renter while they have an ongoing rental.');
  }

  // Remove any past returned/cancelled rentals so FK ON DELETE RESTRICT does not block
  const { error: cleanupError } = await client
    .from('rentals')
    .delete()
    .eq('renter_id', renterId)
    .in('status', ['returned', 'cancelled']);

  if (cleanupError) throw new Error(cleanupError.message);

  const { error } = await client.from('renters').delete().eq('id', renterId);
  if (error) throw new Error(error.message);
}
