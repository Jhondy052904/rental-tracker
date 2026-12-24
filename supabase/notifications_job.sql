-- ==========================================
-- Unique constraint to prevent duplicate alerts per rental & type
-- ==========================================
CREATE UNIQUE INDEX IF NOT EXISTS idx_notifications_rental_type_unique
  ON notifications (rental_id, type);

-- ==========================================
-- Function: process_rental_notifications()
-- 1. Marks active rentals past end_date as 'overdue'
-- 2. Inserts 'upcoming_return' alerts for active rentals due today or tomorrow
-- 3. Inserts 'overdue' alerts for overdue rentals
-- ==========================================
CREATE OR REPLACE FUNCTION process_rental_notifications()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- 1. Transition active rentals past their end_date to 'overdue'
  UPDATE rentals
  SET status = 'overdue'
  WHERE status = 'active'
    AND end_date < CURRENT_DATE;

  -- 2. Insert upcoming_return notifications for active rentals due today or tomorrow
  INSERT INTO notifications (rental_id, type, message)
  SELECT
    r.id,
    'upcoming_return'::notification_type,
    format(
      '%s rented by %s is due on %s.',
      i.name,
      ren.full_name,
      to_char(r.end_date, 'Mon DD, YYYY')
    )
  FROM rentals r
  JOIN items i ON i.id = r.item_id
  JOIN renters ren ON ren.id = r.renter_id
  WHERE r.status = 'active'
    AND r.end_date >= CURRENT_DATE
    AND r.end_date <= CURRENT_DATE + INTERVAL '1 day'
  ON CONFLICT (rental_id, type) DO NOTHING;

  -- 3. Insert overdue notifications for overdue rentals
  INSERT INTO notifications (rental_id, type, message)
  SELECT
    r.id,
    'overdue'::notification_type,
    format(
      '%s rented by %s is overdue (was due %s).',
      i.name,
      ren.full_name,
      to_char(r.end_date, 'Mon DD, YYYY')
    )
  FROM rentals r
  JOIN items i ON i.id = r.item_id
  JOIN renters ren ON ren.id = r.renter_id
  WHERE r.status = 'overdue'
  ON CONFLICT (rental_id, type) DO NOTHING;
END;
$$;

-- ==========================================
-- Optional: Schedule daily at 8:00 AM UTC via pg_cron (enable pg_cron in Supabase Dashboard)
-- ==========================================
-- SELECT cron.schedule(
--   'daily-rental-notifications',
--   '0 8 * * *',
--   $$SELECT process_rental_notifications();$$
-- );
