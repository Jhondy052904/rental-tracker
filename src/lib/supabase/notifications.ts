import { supabase } from '@/lib/supabase/client';
import type { Notification } from '@/types/database';

function requireClient() {
  if (!supabase) {
    throw new Error('Supabase is not configured. Add your credentials to .env first.');
  }
  return supabase;
}

/**
 * Triggers the SQL notification processor if deployed, then fetches unread alerts.
 */
export async function syncAndFetchUnreadNotifications(): Promise<Notification[]> {
  const client = requireClient();

  // Best-effort RPC call; if notifications_job.sql hasn't been run yet, continue gracefully
  await client.rpc('process_rental_notifications');

  const { data, error } = await client
    .from('notifications')
    .select('*')
    .in('type', ['upcoming_return', 'overdue'])
    .eq('is_read', false)
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function markNotificationAsRead(id: string): Promise<void> {
  const client = requireClient();
  const { error } = await client
    .from('notifications')
    .update({ is_read: true })
    .eq('id', id);

  if (error) throw new Error(error.message);
}

export async function markAllNotificationsAsRead(): Promise<void> {
  const client = requireClient();
  const { error } = await client
    .from('notifications')
    .update({ is_read: true })
    .eq('is_read', false);

  if (error) throw new Error(error.message);
}
