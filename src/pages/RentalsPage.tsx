import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Calendar,
  CalendarPlus,
  Camera,
  CheckCircle2,
  Phone,
  PlayCircle,
  Smartphone,
  XCircle,
} from 'lucide-react';
import { LogRentalModal } from '@/components/LogRentalModal';
import { OverdueConflictBanner } from '@/components/OverdueConflictBanner';
import { StatusBadge } from '@/components/StatusBadge';
import { useToast } from '@/components/ToastProvider';
import { cardStagger, PILL_TRANSITION } from '@/lib/motion';
import { isSupabaseConfigured } from '@/lib/supabase/client';
import {
  fetchRentals,
  findOverdueReservationConflicts,
  updateRentalStatus,
  type RentalWithDetails,
} from '@/lib/supabase/rentals';
import type { RentalStatus } from '@/types/database';

type RentalTab = 'all' | RentalStatus;

const TABS: { value: RentalTab; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'reserved', label: 'Reserved' },
  { value: 'active', label: 'Active' },
  { value: 'overdue', label: 'Overdue' },
  { value: 'returned', label: 'Returned' },
  { value: 'cancelled', label: 'Cancelled' },
];

function getTodayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function RentalsPage({ refreshKey = 0 }: { refreshKey?: number }) {
  const [rentals, setRentals] = useState<RentalWithDetails[]>([]);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<RentalTab>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const toast = useToast();
  const today = getTodayDateString();

  const loadRentals = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const data = await fetchRentals();
      setRentals(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load rentals.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRentals();
  }, [loadRentals, refreshKey]);

  const counts = useMemo(() => {
    const map: Record<RentalTab, number> = {
      all: rentals.length,
      reserved: 0,
      active: 0,
      overdue: 0,
      returned: 0,
      cancelled: 0,
    };
    for (const r of rentals) {
      map[r.status] += 1;
    }
    return map;
  }, [rentals]);

  const filteredRentals = useMemo(() => {
    if (activeTab === 'all') return rentals;
    return rentals.filter((r) => r.status === activeTab);
  }, [rentals, activeTab]);

  const overdueConflicts = useMemo(
    () => findOverdueReservationConflicts(rentals, today),
    [rentals, today]
  );

  const handleTransition = async (rentalId: string, nextStatus: RentalStatus) => {
    setUpdatingId(rentalId);
    setError(null);
    try {
      const actualReturnDate = nextStatus === 'returned' ? today : undefined;
      const updated = await updateRentalStatus(rentalId, nextStatus, actualReturnDate);
      setRentals((prev) =>
        prev.map((r) => (r.id === rentalId ? { ...r, ...updated } : r))
      );
      const label =
        nextStatus === 'active'
          ? 'Rental marked as picked up / active.'
          : nextStatus === 'returned'
            ? 'Rental marked as returned.'
            : 'Rental cancelled.';
      toast.success(label);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to update rental status.';
      setError(msg);
      toast.error(msg);
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#3B82F6]">
            Bookings &amp; Schedule
          </p>
          <h2 className="mt-1 text-3xl font-light tracking-tight text-[#111827]">Rentals</h2>
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          disabled={!isSupabaseConfigured}
          className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#4F8EF7] to-[#3B82F6] px-5 py-2.5 text-xs font-semibold text-white shadow-[0_8px_20px_rgba(59,130,246,0.28)] transition-all hover:scale-[1.01] hover:brightness-105 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
        >
          <CalendarPlus className="h-4 w-4" />
          Log Rental
        </button>
      </div>

      {/* Horizontal Scrollable Pastel Tabs (wraps on lg+) */}
      <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1 lg:flex-wrap lg:overflow-visible">
        {TABS.map(({ value, label }) => {
          const isActive = activeTab === value;
          return (
            <motion.button
              key={value}
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={() => setActiveTab(value)}
              className={`relative inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
                isActive
                  ? 'text-white'
                  : 'bg-white text-[#6B7280] shadow-[0_4px_20px_rgba(59,130,246,0.06)] hover:scale-[1.01] hover:text-[#111827] hover:shadow-md'
              }`}
            >
              {isActive && (
                <motion.span
                  layoutId="activeRentalTabPill"
                  transition={PILL_TRANSITION}
                  className="absolute inset-0 rounded-full bg-[#111827] shadow-sm"
                />
              )}
              <span className="relative z-10">{label}</span>
              <span
                className={`relative z-10 rounded-full px-2 py-0.5 text-[11px] ${
                  isActive ? 'bg-white/20 text-white' : 'bg-[#EEF3F9] text-[#6B7280]'
                }`}
              >
                {counts[value]}
              </span>
            </motion.button>
          );
        })}
      </div>

      {error && (
        <div className="rounded-3xl border border-rose-200 bg-[#FEE2E2] px-5 py-3.5 text-sm font-medium text-[#B91C1C]">
          {error}
        </div>
      )}

      <OverdueConflictBanner conflicts={overdueConflicts} />

      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-52 animate-pulse rounded-3xl bg-white/80 p-5 shadow-[0_8px_30px_rgba(59,130,246,0.06)]"
            />
          ))}
        </div>
      ) : filteredRentals.length === 0 ? (
        <div className="rounded-3xl bg-white p-10 text-center text-sm text-[#6B7280] shadow-[0_8px_30px_rgba(59,130,246,0.08)]">
          {rentals.length === 0
            ? 'No rentals recorded yet. Click "Log Rental" to create your first booking.'
            : `No ${activeTab} rentals found.`}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filteredRentals.map((rental, index) => {
            const isUpdating = updatingId === rental.id;
            const isDigicam = rental.items?.category === 'digicam';

            return (
              <motion.div
                key={rental.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={cardStagger(index)}
                className="flex w-full max-w-full flex-col justify-between rounded-3xl bg-white p-5 shadow-[0_8px_30px_rgba(59,130,246,0.08)] transition-shadow hover:shadow-md"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={`flex h-9 w-9 items-center justify-center rounded-full ${
                          isDigicam
                            ? 'bg-[#DCFCE7] text-[#15803D]'
                            : 'bg-[#E0F2FE] text-[#0369A1]'
                        }`}
                      >
                        {isDigicam ? (
                          <Camera className="h-4 w-4" />
                        ) : (
                          <Smartphone className="h-4 w-4" />
                        )}
                      </span>
                      <StatusBadge status={rental.status} />
                    </div>

                    <div className="text-right">
                      <p className="text-lg font-bold text-[#111827]">
                        ${Number(rental.total_amount).toFixed(2)}
                      </p>
                      <p className="text-[11px] font-medium text-[#6B7280]">
                        Deposit ${Number(rental.deposit_paid).toFixed(2)}
                      </p>
                    </div>
                  </div>

                  <h3 className="mt-3.5 text-base font-bold text-[#111827]">
                    {rental.items?.name ?? 'Unknown Unit'}
                  </h3>
                  <p className="mt-0.5 text-xs text-[#6B7280]">
                    Renter:{' '}
                    <strong className="font-semibold text-[#111827]">
                      {rental.renters?.full_name ?? 'Unknown Renter'}
                    </strong>
                  </p>

                  <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-[#6B7280]">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EEF3F9] px-3 py-1 font-medium text-[#111827]">
                      <Calendar className="h-3.5 w-3.5 text-[#3B82F6]" />
                      {rental.start_date} &rarr; {rental.end_date}
                    </span>
                    {rental.actual_return_date && (
                      <span className="text-xs font-medium text-[#15803D]">
                        Returned {rental.actual_return_date}
                      </span>
                    )}
                  </div>

                  {rental.notes && (
                    <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-[#6B7280]">
                      {rental.notes}
                    </p>
                  )}
                </div>

                {/* Action Row */}
                <div className="mt-5 flex items-center gap-2 border-t border-slate-100 pt-4">
                  {rental.status === 'reserved' && (
                    <>
                      <button
                        type="button"
                        disabled={isUpdating}
                        onClick={() => handleTransition(rental.id, 'active')}
                        className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-full bg-[#3B82F6] px-4 py-2.5 text-xs font-semibold text-white transition-all hover:bg-[#2563EB] active:scale-95 disabled:opacity-50"
                      >
                        <PlayCircle className="h-3.5 w-3.5" />
                        Mark as Picked Up / Active
                      </button>
                      <button
                        type="button"
                        disabled={isUpdating}
                        onClick={() => handleTransition(rental.id, 'cancelled')}
                        title="Cancel booking"
                        className="flex h-11 w-11 min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full bg-[#FEE2E2] text-[#B91C1C] transition-colors hover:bg-rose-200 active:scale-95 disabled:opacity-50"
                      >
                        <XCircle className="h-4 w-4" />
                      </button>
                    </>
                  )}

                  {(rental.status === 'active' || rental.status === 'overdue') && (
                    <button
                      type="button"
                      disabled={isUpdating}
                      onClick={() => handleTransition(rental.id, 'returned')}
                      className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-full bg-[#3B82F6] px-4 py-2.5 text-xs font-semibold text-white transition-all hover:bg-[#2563EB] active:scale-95 disabled:opacity-50"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Mark as Returned
                    </button>
                  )}

                  {rental.renters?.phone && (
                    <a
                      href={`tel:${rental.renters.phone}`}
                      title={`Call ${rental.renters.full_name}`}
                      className="flex h-11 w-11 min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full bg-[#EEF3F9] text-[#3B82F6] transition-colors hover:bg-[#DCEBFF] active:scale-95"
                    >
                      <Phone className="h-4 w-4" />
                    </a>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      <LogRentalModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onCreated={async () => {
          toast.success('Rental booking confirmed.');
          await loadRentals();
        }}
      />
    </div>
  );
}
