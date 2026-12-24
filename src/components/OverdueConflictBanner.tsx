import { AlertTriangle } from 'lucide-react';
import type { OverdueReservationConflict } from '@/lib/supabase/rentals';

interface OverdueConflictBannerProps {
  conflicts: OverdueReservationConflict[];
}

export function OverdueConflictBanner({ conflicts }: OverdueConflictBannerProps) {
  if (conflicts.length === 0) return null;

  return (
    <div className="rounded-3xl border border-rose-200/80 bg-[#FEE2E2] p-5 text-sm text-[#B91C1C] shadow-[0_8px_30px_rgba(239,68,68,0.08)]">
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
        <div className="space-y-1.5">
          <p className="font-semibold">
            Overdue Return Impacting Upcoming Reservation{conflicts.length > 1 ? 's' : ''}
          </p>
          <ul className="space-y-1 text-xs text-rose-800">
            {conflicts.map(({ overdueRental, upcomingRental }) => (
              <li key={`${overdueRental.id}-${upcomingRental.id}`}>
                <strong>{overdueRental.items?.name ?? 'Unit'}</strong> is overdue from{' '}
                <strong>{overdueRental.renters?.full_name ?? 'current renter'}</strong> (due{' '}
                <span className="font-mono">{overdueRental.end_date}</span>) — impacting upcoming
                renter <strong>{upcomingRental.renters?.full_name ?? 'upcoming renter'}</strong> (
                {upcomingRental.renters?.phone ?? 'no phone'}) starting{' '}
                <span className="font-mono">{upcomingRental.start_date}</span>.
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
