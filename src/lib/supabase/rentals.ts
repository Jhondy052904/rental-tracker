import { checkItemAvailability } from '@/lib/supabase/availability';
import { supabase } from '@/lib/supabase/client';
import type { Item, Rental, RentalInsert, RentalStatus, Renter } from '@/types/database';

export type RentalWithDetails = Rental & {
  items: Pick<Item, 'id' | 'name' | 'brand' | 'model' | 'category'> | null;
  renters: Pick<Renter, 'id' | 'full_name' | 'phone' | 'email'> | null;
};

export class RentalConflictError extends Error {
  conflicts: Rental[];

  constructor(conflicts: Rental[]) {
    const ranges = conflicts.map((c) => `${c.start_date} to ${c.end_date}`).join(', ');
    super(`Date conflict detected with existing booking(s): ${ranges}`);
    this.name = 'RentalConflictError';
    this.conflicts = conflicts;
  }
}

function requireClient() {
  if (!supabase) {
    throw new Error('Supabase is not configured. Add your credentials to .env first.');
  }
  return supabase;
}

export async function fetchRentals(): Promise<RentalWithDetails[]> {
  const client = requireClient();
  const { data, error } = await client
    .from('rentals')
    .select(
      `
      *,
      items ( id, name, brand, model, category ),
      renters ( id, full_name, phone, email )
    `
    )
    .order('start_date', { ascending: false });

  if (error) throw new Error(error.message);
  return (data ?? []) as RentalWithDetails[];
}

export async function createRental(payload: RentalInsert): Promise<Rental> {
  const client = requireClient();

  // Final server-side overlap guard right before inserting
  const { isAvailable, conflicts } = await checkItemAvailability(
    payload.item_id,
    payload.start_date,
    payload.end_date
  );

  if (!isAvailable) {
    throw new RentalConflictError(conflicts);
  }

  const { data, error } = await client
    .from('rentals')
    .insert(payload)
    .select()
    .single();

  if (error) {
    throw new Error(error.message);
  }
  return data;
}

export async function updateRentalStatus(
  id: string,
  status: RentalStatus,
  actualReturnDate?: string | null
): Promise<Rental> {
  const client = requireClient();

  const updatePayload: { status: RentalStatus; actual_return_date?: string | null } = { status };
  if (actualReturnDate !== undefined) {
    updatePayload.actual_return_date = actualReturnDate;
  }

  const { data, error } = await client
    .from('rentals')
    .update(updatePayload)
    .eq('id', id)
    .select()
    .single();

  if (error) {
    throw new Error(error.message);
  }
  return data;
}

export interface OverdueReservationConflict {
  overdueRental: RentalWithDetails;
  upcomingRental: RentalWithDetails;
}

function addDays(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  date.setDate(date.getDate() + days);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
    date.getDate()
  ).padStart(2, '0')}`;
}

/**
 * Finds overdue rentals whose item also has a 'reserved' booking starting within 2 days.
 */
export function findOverdueReservationConflicts(
  rentals: RentalWithDetails[],
  today: string
): OverdueReservationConflict[] {
  const twoDaysOut = addDays(today, 2);
  const overdueList = rentals.filter(
    (r) => r.status === 'overdue' || (r.status === 'active' && r.end_date < today)
  );
  const upcomingReserved = rentals.filter(
    (r) =>
      r.status === 'reserved' && r.start_date >= today && r.start_date <= twoDaysOut
  );

  const conflicts: OverdueReservationConflict[] = [];
  for (const overdueRental of overdueList) {
    for (const upcomingRental of upcomingReserved) {
      if (overdueRental.item_id === upcomingRental.item_id) {
        conflicts.push({ overdueRental, upcomingRental });
      }
    }
  }
  return conflicts;
}
