import { supabase } from '@/lib/supabase/client';
import type { Rental } from '@/types/database';

export interface AvailabilityResult {
  isAvailable: boolean;
  conflicts: Rental[];
}

function requireClient() {
  if (!supabase) {
    throw new Error('Supabase is not configured. Add your credentials to .env first.');
  }
  return supabase;
}

/**
 * Checks if an item has any overlapping 'reserved' or 'active' rentals
 * using: existing_start_date <= new_end_date AND existing_end_date >= new_start_date.
 */
export async function checkItemAvailability(
  itemId: string,
  startDate: string,
  endDate: string,
  excludeRentalId?: string
): Promise<AvailabilityResult> {
  const client = requireClient();

  let query = client
    .from('rentals')
    .select('*')
    .eq('item_id', itemId)
    .in('status', ['reserved', 'active'])
    .lte('start_date', endDate)
    .gte('end_date', startDate)
    .order('start_date', { ascending: true });

  if (excludeRentalId) {
    query = query.neq('id', excludeRentalId);
  }

  const { data, error } = await query;
  if (error) {
    throw new Error(error.message);
  }

  const conflicts = data ?? [];
  return {
    isAvailable: conflicts.length === 0,
    conflicts,
  };
}

/**
 * Fetches all 'reserved' and 'active' rentals for an item so the date picker
 * can visually disable already booked dates.
 */
export async function fetchBookedRangesForItem(itemId: string): Promise<Rental[]> {
  const client = requireClient();

  const { data, error } = await client
    .from('rentals')
    .select('*')
    .eq('item_id', itemId)
    .in('status', ['reserved', 'active'])
    .order('start_date', { ascending: true });

  if (error) {
    throw new Error(error.message);
  }

  return data ?? [];
}
