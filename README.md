# SnapRent — Digicam & Phone Rental Tracker

Full-stack rental tracker for a digicam and phone rental business, built with **React (Vite + TypeScript + Tailwind CSS)** and **PostgreSQL (Supabase)**.

## Features
- **Owner Dashboard**: 4 live KPIs (*Currently Rented Out*, *Due in Next 24 Hours*, *Overdue*, *Available Today*), Alerts & Returns Panel with one-click *Mark as Returned*, and quick *+ Log Rental* / *+ Add Item* actions.
- **Inventory Management**: Filter by category (`Digicam`, `Phone`), status (`Available`, `Maintenance`, `Retired`), and search by name, brand, model, or serial number.
- **Rental Logging & Availability Engine**: Interactive calendar disabling already booked dates, real-time overlap checks, automatic total price calculation, inline renter creation, and DB-level `btree_gist` exclusion constraint to prevent simultaneous double-bookings.
- **Overdue Conflict Detection**: Automatically highlights upcoming `reserved` bookings impacted by an `overdue` return on the same unit.

## 1. Setup Steps

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure environment variables**:
   Copy `.env.example` to `.env` and fill in your Supabase project credentials:
   ```env
   VITE_SUPABASE_URL=https://your-project-id.supabase.co
   VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
   ```

3. **Initialize the Supabase database**:
   Run the SQL files in your Supabase **SQL Editor** in this order:
   1. `supabase/schema.sql` — creates enums, tables, indexes, `updated_at` triggers, and the `btree_gist` `EXCLUDE USING gist` concurrency constraint.
   2. `supabase/seed.sql` — inserts 6 sample units (3 digicams, 3 phones) and 3 sample renters.
   3. `supabase/notifications_job.sql` — creates `process_rental_notifications()` and the unique notification index.

4. **Start local development**:
   ```bash
   npm run dev
   ```

## 2. Daily Notification Job (Supabase `pg_cron`)

`supabase/notifications_job.sql` defines `process_rental_notifications()`, which:
- Marks `active` rentals with `end_date < CURRENT_DATE` as `overdue`.
- Inserts deduplicated `upcoming_return` alerts for `active` rentals due today or tomorrow.
- Inserts deduplicated `overdue` alerts for `overdue` rentals.

To run it automatically every day:
1. Enable the **`pg_cron`** extension in your Supabase Dashboard (**Database → Extensions**).
2. Run in the SQL Editor:
   ```sql
   SELECT cron.schedule(
     'daily-rental-notifications',
     '0 8 * * *',
     $$SELECT process_rental_notifications();$$
   );
   ```
*(The frontend also invokes `process_rental_notifications()` via RPC on load as a fallback.)*

## 3. Deployment (Vercel / Netlify)

1. Push this repository to GitHub/GitLab.
2. Create a new project in **Vercel** or **Netlify**:
   - **Build command**: `npm run build`
   - **Output directory**: `dist`
3. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in the platform's **Environment Variables** settings and deploy.
