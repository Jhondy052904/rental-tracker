import { supabase } from '@/lib/supabase/client';
import type { Item, ItemInsert, ItemStatus, ItemUpdate } from '@/types/database';

function formatItemError(error: { code?: string; message: string }): Error {
  if (error.code === '23505') {
    return new Error('An item with that serial number already exists.');
  }
  return new Error(error.message);
}

function requireClient() {
  if (!supabase) {
    throw new Error('Supabase is not configured. Add your credentials to .env first.');
  }
  return supabase;
}

export async function fetchItems(): Promise<Item[]> {
  const client = requireClient();
  const { data, error } = await client
    .from('items')
    .select('*')
    .order('category', { ascending: true })
    .order('name', { ascending: true });

  if (error) throw formatItemError(error);
  return data ?? [];
}

export async function createItem(payload: ItemInsert): Promise<Item> {
  const client = requireClient();
  const { data, error } = await client
    .from('items')
    .insert(payload)
    .select()
    .single();

  if (error) throw formatItemError(error);
  return data;
}

export async function updateItem(id: string, payload: ItemUpdate): Promise<Item> {
  const client = requireClient();
  const { data, error } = await client
    .from('items')
    .update(payload)
    .eq('id', id)
    .select()
    .single();

  if (error) throw formatItemError(error);
  return data;
}

export async function updateItemStatus(id: string, status: ItemStatus): Promise<Item> {
  return updateItem(id, { status });
}

export async function deleteItem(itemId: string): Promise<void> {
  const client = requireClient();

  const { count, error: checkError } = await client
    .from('rentals')
    .select('id', { count: 'exact', head: true })
    .eq('item_id', itemId)
    .in('status', ['reserved', 'active', 'overdue']);

  if (checkError) throw new Error(checkError.message);

  if ((count ?? 0) > 0) {
    throw new Error('Cannot delete item while it is currently reserved, active, or overdue.');
  }

  // Remove any past returned/cancelled rentals so FK ON DELETE RESTRICT does not block
  const { error: cleanupError } = await client
    .from('rentals')
    .delete()
    .eq('item_id', itemId)
    .in('status', ['returned', 'cancelled']);

  if (cleanupError) throw new Error(cleanupError.message);

  const { error } = await client.from('items').delete().eq('id', itemId);
  if (error) throw new Error(error.message);
}
