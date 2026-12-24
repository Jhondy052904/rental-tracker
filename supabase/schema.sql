-- Enable extensions
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "btree_gist";

-- ==========================================
-- Enums
-- ==========================================
CREATE TYPE item_category AS ENUM ('digicam', 'phone');
CREATE TYPE item_status AS ENUM ('available', 'maintenance', 'retired');
CREATE TYPE rental_status AS ENUM ('reserved', 'active', 'returned', 'overdue', 'cancelled');
CREATE TYPE notification_type AS ENUM ('upcoming_return', 'overdue');

-- ==========================================
-- Helper: updated_at trigger
-- ==========================================
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ==========================================
-- Tables
-- ==========================================
CREATE TABLE items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  brand TEXT NOT NULL,
  model TEXT NOT NULL,
  category item_category NOT NULL,
  serial_number TEXT UNIQUE,
  daily_rate NUMERIC(10, 2) NOT NULL CHECK (daily_rate >= 0),
  deposit_amount NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (deposit_amount >= 0),
  status item_status NOT NULL DEFAULT 'available',
  image_url TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE renters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name TEXT NOT NULL,
  email TEXT UNIQUE,
  phone TEXT NOT NULL,
  address TEXT,
  id_type TEXT,
  id_number TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE rentals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  item_id UUID NOT NULL REFERENCES items(id) ON DELETE RESTRICT,
  renter_id UUID NOT NULL REFERENCES renters(id) ON DELETE RESTRICT,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  actual_return_date DATE,
  daily_rate NUMERIC(10, 2) NOT NULL CHECK (daily_rate >= 0),
  total_amount NUMERIC(10, 2) NOT NULL CHECK (total_amount >= 0),
  deposit_paid NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (deposit_paid >= 0),
  status rental_status NOT NULL DEFAULT 'reserved',
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT rentals_date_range_check CHECK (end_date >= start_date),
  CONSTRAINT rentals_no_overlapping_bookings EXCLUDE USING gist (
    item_id WITH =,
    daterange(start_date, end_date, '[]') WITH &&
  ) WHERE (status IN ('reserved', 'active'))
);

CREATE TABLE notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  rental_id UUID NOT NULL REFERENCES rentals(id) ON DELETE CASCADE,
  type notification_type NOT NULL,
  message TEXT NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  sent_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ==========================================
-- Indexes
-- ==========================================
-- Partial index for fast availability & overlap checks on active/reserved rentals
CREATE INDEX idx_rentals_active_dates
  ON rentals (item_id, start_date, end_date)
  WHERE status IN ('reserved', 'active');

CREATE INDEX idx_rentals_renter_id ON rentals (renter_id);
CREATE INDEX idx_rentals_status ON rentals (status);
CREATE INDEX idx_notifications_rental_id ON notifications (rental_id);
CREATE INDEX idx_notifications_unread ON notifications (is_read) WHERE is_read = FALSE;

-- ==========================================
-- Triggers
-- ==========================================
CREATE TRIGGER trg_items_updated_at
  BEFORE UPDATE ON items
  FOR EACH ROW
  EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_renters_updated_at
  BEFORE UPDATE ON renters
  FOR EACH ROW
  EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_rentals_updated_at
  BEFORE UPDATE ON rentals
  FOR EACH ROW
  EXECUTE FUNCTION set_updated_at();
