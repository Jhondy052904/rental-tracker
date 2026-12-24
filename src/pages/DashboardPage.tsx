import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowRight,
  BellRing,
  Calendar,
  CalendarClock,
  CalendarPlus,
  Camera,
  CheckCircle2,
  Clock,
  PackageCheck,
  Phone,
  Plus,
  Search,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  X,
} from 'lucide-react';
import { AddEditItemModal } from '@/components/AddEditItemModal';
import type { NavTab } from '@/components/Layout';
import { LogRentalModal } from '@/components/LogRentalModal';
import { OverdueConflictBanner } from '@/components/OverdueConflictBanner';
import { useToast } from '@/components/ToastProvider';
import { cardStagger, PILL_TRANSITION } from '@/lib/motion';
import { isSupabaseConfigured } from '@/lib/supabase/client';
import { createItem, fetchItems } from '@/lib/supabase/items';
import {
  fetchRentals,
  findOverdueReservationConflicts,
  updateRentalStatus,
  type RentalWithDetails,
} from '@/lib/supabase/rentals';
import type { Item, ItemInsert, ItemUpdate } from '@/types/database';

interface DashboardPageProps {
  refreshKey?: number;
  onNavigate?: (tab: NavTab) => void;
  onDataChanged?: () => void;
}

type QuickFilter = 'all' | 'digicam' | 'phone' | 'overdue';

function formatDateOffset(offsetDays: number): string {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getDueLabel(endDate: string, today: string): string {
  const start = new Date(`${today}T00:00:00`).getTime();
  const end = new Date(`${endDate}T00:00:00`).getTime();
  const diffDays = Math.round((end - start) / (1000 * 60 * 60 * 24));
  if (diffDays < 0) {
    const abs = Math.abs(diffDays);
    return `Overdue by ${abs} day${abs === 1 ? '' : 's'}`;
  }
  if (diffDays === 0) return 'Due today';
  if (diffDays === 1) return 'Due in 1 day';
  return `Due in ${diffDays} days`;
}

export function DashboardPage({
  refreshKey = 0,
  onNavigate,
  onDataChanged,
}: DashboardPageProps) {
  const [items, setItems] = useState<Item[]>([]);
  const [rentals, setRentals] = useState<RentalWithDetails[]>([]);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [error, setError] = useState<string | null>(null);
  const [returningId, setReturningId] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [quickFilter, setQuickFilter] = useState<QuickFilter>('all');

  const [rentalModalOpen, setRentalModalOpen] = useState(false);
  const [itemModalOpen, setItemModalOpen] = useState(false);
  const toast = useToast();

  const today = formatDateOffset(0);
  const tomorrow = formatDateOffset(1);

  const loadDashboard = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const [allItems, allRentals] = await Promise.all([fetchItems(), fetchRentals()]);
      setItems(allItems);
      setRentals(allRentals);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load dashboard data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard, refreshKey]);

  const metrics = useMemo(() => {
    const currentlyRentedOut = rentals.filter(
      (r) => r.status === 'active' || r.status === 'overdue'
    );

    const overdueRentals = rentals.filter(
      (r) => r.status === 'overdue' || (r.status === 'active' && r.end_date < today)
    );

    const dueNext24Hours = rentals.filter(
      (r) => r.status === 'active' && (r.end_date === today || r.end_date === tomorrow)
    );

    const unavailableItemIdsToday = new Set(
      rentals
        .filter(
          (r) =>
            r.status === 'overdue' ||
            ((r.status === 'active' || r.status === 'reserved') &&
              r.start_date <= today &&
              r.end_date >= today)
        )
        .map((r) => r.item_id)
    );

    const availableTodayCount = items.filter(
      (item) => item.status === 'available' && !unavailableItemIdsToday.has(item.id)
    ).length;

    return {
      currentlyRentedOutCount: currentlyRentedOut.length,
      dueNext24HoursCount: dueNext24Hours.length,
      overdueCount: overdueRentals.length,
      availableTodayCount,
      overdueRentals,
      dueNext24Hours,
    };
  }, [items, rentals, today, tomorrow]);

  const alertRentals = useMemo(() => {
    const overdueIds = new Set(metrics.overdueRentals.map((r) => r.id));
    const combined = [
      ...metrics.overdueRentals,
      ...metrics.dueNext24Hours.filter((r) => !overdueIds.has(r.id)),
    ].sort((a, b) => a.end_date.localeCompare(b.end_date));

    const q = searchQuery.trim().toLowerCase();
    return combined.filter((rental) => {
      const isOverdue = rental.status === 'overdue' || rental.end_date < today;
      if (quickFilter === 'overdue' && !isOverdue) return false;
      if (quickFilter === 'digicam' && rental.items?.category !== 'digicam') return false;
      if (quickFilter === 'phone' && rental.items?.category !== 'phone') return false;

      if (!q) return true;
      return (
        (rental.items?.name.toLowerCase().includes(q) ?? false) ||
        (rental.renters?.full_name.toLowerCase().includes(q) ?? false) ||
        (rental.renters?.phone.toLowerCase().includes(q) ?? false)
      );
    });
  }, [metrics, quickFilter, searchQuery, today]);

  const featuredRental = useMemo(() => {
    const activeAndOverdue = rentals
      .filter((r) => r.status === 'active' || r.status === 'overdue')
      .sort((a, b) => a.end_date.localeCompare(b.end_date));
    return activeAndOverdue[0] ?? null;
  }, [rentals]);

  const overdueConflicts = useMemo(
    () => findOverdueReservationConflicts(rentals, today),
    [rentals, today]
  );

  const handleMarkReturned = async (rentalId: string) => {
    setReturningId(rentalId);
    setError(null);
    try {
      await updateRentalStatus(rentalId, 'returned', today);
      toast.success('Rental marked as returned.');
      await loadDashboard();
      onDataChanged?.();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to mark rental as returned.';
      setError(msg);
      toast.error(msg);
    } finally {
      setReturningId(null);
    }
  };

  const handleSaveNewItem = async (payload: ItemInsert | ItemUpdate) => {
    await createItem(payload as ItemInsert);
    toast.success('Unit added to inventory.');
    await loadDashboard();
    onDataChanged?.();
  };

  const handleRentalCreated = async () => {
    toast.success('Rental booking confirmed.');
    await loadDashboard();
    onDataChanged?.();
  };

  const attentionCount = metrics.dueNext24HoursCount + metrics.overdueCount;

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
      {/* Left Column (~65% on Desktop): Greeting, Search, KPIs, Featured, Upcoming Returns */}
      <div className="space-y-6 xl:col-span-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#3B82F6]">
              Owner Overview
            </p>
            <h2 className="mt-1 text-3xl font-light tracking-tight text-[#111827]">
              Welcome Back
            </h2>
          </div>

          {/* Mobile/Tablet Quick Action Buttons (hidden on xl where right column shows them) */}
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center xl:hidden">
            <button
              type="button"
              onClick={() => setItemModalOpen(true)}
              disabled={!isSupabaseConfigured}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-full bg-white px-5 py-2.5 text-xs font-semibold text-[#111827] shadow-[0_8px_30px_rgba(59,130,246,0.08)] transition-all hover:scale-[1.01] hover:shadow-md active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
            >
              <Plus className="h-4 w-4 text-[#3B82F6]" />
              Add Item
            </button>

            <button
              type="button"
              onClick={() => setRentalModalOpen(true)}
              disabled={!isSupabaseConfigured}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-[#4F8EF7] to-[#3B82F6] px-5 py-2.5 text-xs font-semibold text-white shadow-[0_8px_20px_rgba(59,130,246,0.28)] transition-all hover:scale-[1.01] hover:brightness-105 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
            >
              <CalendarPlus className="h-4 w-4" />
              Log Rental
            </button>
          </div>
        </div>

        {/* Pill-Shaped Search Bar (text-base on mobile prevents iOS zoom) */}
        <div className="relative flex min-h-[48px] items-center rounded-full bg-white px-4 py-2 shadow-[0_8px_30px_rgba(59,130,246,0.08)]">
          <Search className="h-4 w-4 shrink-0 text-[#6B7280]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search active returns by unit, renter, or phone..."
            className="min-h-[44px] w-full bg-transparent px-3 text-base text-[#111827] placeholder:text-[#6B7280] focus:outline-none sm:text-sm"
          />
          {searchQuery ? (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="flex h-11 w-11 min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full text-[#6B7280] hover:bg-[#EEF3F9] hover:text-[#111827]"
              aria-label="Clear search"
            >
              <X className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onNavigate?.('rentals')}
              className="flex h-11 w-11 min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full bg-[#EEF3F9] text-[#3B82F6] transition-colors hover:bg-[#DCEBFF]"
              title="View all rentals"
              aria-label="Filter rentals"
            >
              <SlidersHorizontal className="h-4 w-4" />
            </button>
          )}
        </div>

        {error && (
          <div className="rounded-3xl border border-rose-200 bg-[#FEE2E2] px-5 py-3.5 text-sm font-medium text-[#B91C1C]">
            {error}
          </div>
        )}

        {/* Mobile/Tablet Highlight Banner & Conflict Banner (xl renders these in right rail) */}
        <div className="space-y-4 xl:hidden">
          <button
            type="button"
            onClick={() => onNavigate?.('rentals')}
            className="flex min-h-[44px] w-full items-center justify-between gap-4 rounded-3xl bg-gradient-to-r from-[#DCEBFF] to-[#B6D4FE] p-4 text-left shadow-[0_8px_30px_rgba(59,130,246,0.12)] transition-all hover:scale-[1.01] hover:shadow-md active:scale-95"
          >
            <div className="flex items-center gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#3B82F6] text-white shadow-sm">
                <BellRing className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-[#111827]">
                  {attentionCount > 0
                    ? `You have ${attentionCount} return${attentionCount === 1 ? '' : 's'} needing attention`
                    : 'All active rentals are on schedule'}
                </p>
                <p className="text-xs text-[#1E3A8A]/75">
                  {metrics.overdueCount > 0
                    ? `${metrics.overdueCount} overdue · ${metrics.dueNext24HoursCount} due in next 24h`
                    : `${metrics.currentlyRentedOutCount} unit${metrics.currentlyRentedOutCount === 1 ? '' : 's'} currently out`}
                </p>
              </div>
            </div>
            <div className="flex h-11 w-11 min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full bg-white/80 text-[#3B82F6]">
              <ArrowRight className="h-4 w-4" />
            </div>
          </button>

          <OverdueConflictBanner conflicts={overdueConflicts} />
        </div>

        {/* 4 KPI Summary Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-2">
          <div className="w-full max-w-full rounded-3xl bg-white p-5 shadow-[0_8px_30px_rgba(59,130,246,0.08)]">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#6B7280]">Currently Rented Out</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#DCFCE7] text-[#15803D]">
                <Camera className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-3 text-3xl font-bold tracking-tight text-[#111827]">
              {loading ? '—' : metrics.currentlyRentedOutCount}
            </p>
            <p className="mt-1 text-xs text-[#6B7280]">Active &amp; overdue units</p>
          </div>

          <div className="w-full max-w-full rounded-3xl bg-white p-5 shadow-[0_8px_30px_rgba(59,130,246,0.08)]">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#6B7280]">Due in Next 24h</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F3E8FF] text-[#7E22CE]">
                <Clock className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-3 text-3xl font-bold tracking-tight text-[#111827]">
              {loading ? '—' : metrics.dueNext24HoursCount}
            </p>
            <p className="mt-1 text-xs text-[#6B7280]">Today &amp; tomorrow</p>
          </div>

          <div className="w-full max-w-full rounded-3xl bg-white p-5 shadow-[0_8px_30px_rgba(59,130,246,0.08)]">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#6B7280]">Overdue</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#FEE2E2] text-[#B91C1C]">
                <AlertTriangle className="h-4 w-4" />
              </span>
            </div>
            <p
              className={`mt-3 text-3xl font-bold tracking-tight ${
                metrics.overdueCount > 0 ? 'text-[#B91C1C]' : 'text-[#111827]'
              }`}
            >
              {loading ? '—' : metrics.overdueCount}
            </p>
            <p className="mt-1 text-xs text-[#6B7280]">Needs follow-up</p>
          </div>

          <div className="w-full max-w-full rounded-3xl bg-white p-5 shadow-[0_8px_30px_rgba(59,130,246,0.08)]">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#6B7280]">Available Today</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#E0F2FE] text-[#0369A1]">
                <PackageCheck className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-3 text-3xl font-bold tracking-tight text-[#111827]">
              {loading ? '—' : metrics.availableTodayCount}
            </p>
            <p className="mt-1 text-xs text-[#6B7280]">Ready for pickup</p>
          </div>
        </div>

        {/* Featured Next Due Return Card */}
        {featuredRental && (
          <div className="w-full max-w-full rounded-3xl bg-white p-6 shadow-[0_8px_30px_rgba(59,130,246,0.08)]">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#F3E8FF] px-3 py-1 text-xs font-semibold text-[#7E22CE]">
                    <Sparkles className="h-3 w-3" />
                    Next Return
                  </span>
                  <span
                    className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${
                      featuredRental.status === 'overdue' || featuredRental.end_date < today
                        ? 'bg-[#FEE2E2] text-[#B91C1C]'
                        : 'bg-[#E0F2FE] text-[#0369A1]'
                    }`}
                  >
                    {getDueLabel(featuredRental.end_date, today)}
                  </span>
                </div>
                <h3 className="text-xl font-bold text-[#111827]">
                  {featuredRental.items?.name ?? 'Rented Unit'}
                </h3>
                <p className="text-xs text-[#6B7280]">
                  Rented by{' '}
                  <strong className="text-[#111827]">
                    {featuredRental.renters?.full_name ?? '—'}
                  </strong>{' '}
                  &middot; Due <span className="font-medium">{featuredRental.end_date}</span>
                </p>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
                <div className="text-left sm:text-right">
                  <p className="text-xs font-medium text-[#6B7280]">Rental Value</p>
                  <p className="text-2xl font-bold text-[#111827]">
                    ${Number(featuredRental.total_amount).toFixed(2)}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={returningId === featuredRental.id}
                  onClick={() => handleMarkReturned(featuredRental.id)}
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-[#3B82F6] px-5 py-3 text-xs font-semibold text-white shadow-sm transition-all hover:scale-[1.01] hover:bg-[#2563EB] hover:shadow-md active:scale-95 disabled:opacity-50 sm:w-auto"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {returningId === featuredRental.id ? 'Updating...' : 'Mark Returned'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Quick Category Pills (scrollable on mobile, wrapped on lg+) */}
        <div className="no-scrollbar flex items-center gap-2.5 overflow-x-auto pb-1 lg:flex-wrap lg:overflow-visible">
          {(
            [
              {
                value: 'all',
                label: 'All Alerts',
                icon: CalendarClock,
                dotClass: 'bg-[#3B82F6] text-white',
              },
              {
                value: 'digicam',
                label: 'Digicams',
                icon: Camera,
                dotClass: 'bg-[#DCFCE7] text-[#15803D]',
              },
              {
                value: 'phone',
                label: 'Phones',
                icon: Smartphone,
                dotClass: 'bg-[#E0F2FE] text-[#0369A1]',
              },
              {
                value: 'overdue',
                label: 'Overdue',
                icon: AlertTriangle,
                dotClass: 'bg-[#FEE2E2] text-[#B91C1C]',
              },
            ] as const
          ).map(({ value, label, icon: Icon, dotClass }) => {
            const active = quickFilter === value;
            return (
              <motion.button
                key={value}
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={() => setQuickFilter(value)}
                className={`relative inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
                  active
                    ? 'text-white'
                    : 'bg-white text-[#6B7280] shadow-[0_4px_20px_rgba(59,130,246,0.06)] hover:scale-[1.01] hover:text-[#111827] hover:shadow-md'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="activeDashboardFilterPill"
                    transition={PILL_TRANSITION}
                    className="absolute inset-0 rounded-full bg-[#111827] shadow-sm"
                  />
                )}
                <span
                  className={`relative z-10 flex h-6 w-6 items-center justify-center rounded-full ${dotClass}`}
                >
                  <Icon className="h-3.5 w-3.5" />
                </span>
                <span className="relative z-10">{label}</span>
              </motion.button>
            );
          })}
        </div>

        {/* Upcoming Returns & Alerts Grid */}
        <section className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <h3 className="text-sm font-semibold text-[#111827]">Alerts &amp; Returns</h3>
            <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-[#6B7280] shadow-xs">
              {alertRentals.length} item{alertRentals.length === 1 ? '' : 's'}
            </span>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {[1, 2].map((n) => (
                <div
                  key={n}
                  className="h-44 animate-pulse rounded-3xl bg-white/80 p-5 shadow-[0_8px_30px_rgba(59,130,246,0.06)]"
                />
              ))}
            </div>
          ) : alertRentals.length === 0 ? (
            <div className="rounded-3xl bg-white p-10 text-center text-sm text-[#6B7280] shadow-[0_8px_30px_rgba(59,130,246,0.08)]">
              All caught up! No overdue units or returns due in the next 24 hours.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {alertRentals.map((rental, index) => {
                const isOverdue = rental.status === 'overdue' || rental.end_date < today;
                const isDueToday = !isOverdue && rental.end_date === today;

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
                        <span
                          className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${
                            isOverdue
                              ? 'bg-[#FEE2E2] text-[#B91C1C]'
                              : isDueToday
                                ? 'bg-[#F3E8FF] text-[#7E22CE]'
                                : 'bg-[#E0F2FE] text-[#0369A1]'
                          }`}
                        >
                          {isOverdue ? 'Overdue' : isDueToday ? 'Due Today' : 'Due Tomorrow'}
                        </span>
                        <span className="text-sm font-bold text-[#111827]">
                          ${Number(rental.total_amount).toFixed(2)}
                        </span>
                      </div>

                      <h4 className="mt-3 text-base font-bold text-[#111827]">
                        {rental.items?.name ?? 'Unknown Unit'}
                      </h4>
                      <p className="mt-0.5 text-xs text-[#6B7280]">
                        Renter:{' '}
                        <strong className="font-semibold text-[#111827]">
                          {rental.renters?.full_name ?? '—'}
                        </strong>
                      </p>

                      <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-[#6B7280]">
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5 text-[#3B82F6]" />
                          Due {rental.end_date}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Phone className="h-3.5 w-3.5 text-[#3B82F6]" />
                          {rental.renters?.phone ?? '—'}
                        </span>
                      </div>
                    </div>

                    <div className="mt-5 flex items-center gap-2">
                      <button
                        type="button"
                        disabled={returningId === rental.id}
                        onClick={() => handleMarkReturned(rental.id)}
                        className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-full bg-[#3B82F6] px-4 py-2.5 text-xs font-semibold text-white transition-all hover:bg-[#2563EB] active:scale-95 disabled:opacity-50"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        {returningId === rental.id ? 'Updating...' : 'Mark as Returned'}
                      </button>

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
        </section>
      </div>

      {/* Right Column (~35% on Desktop xl+): Quick Log Actions & Alert Feed */}
      <aside className="hidden space-y-5 xl:col-span-4 xl:block">
        <div className="rounded-3xl bg-white p-6 shadow-[0_8px_30px_rgba(59,130,246,0.08)]">
          <h3 className="text-sm font-bold text-[#111827]">Quick Actions</h3>
          <p className="mt-1 text-xs text-[#6B7280]">
            Log a new booking or add a camera/phone to your catalog.
          </p>

          <div className="mt-4 space-y-2.5">
            <button
              type="button"
              onClick={() => setRentalModalOpen(true)}
              disabled={!isSupabaseConfigured}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#4F8EF7] to-[#3B82F6] px-5 py-3 text-xs font-semibold text-white shadow-[0_8px_20px_rgba(59,130,246,0.28)] transition-all hover:scale-[1.01] hover:brightness-105 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <CalendarPlus className="h-4 w-4" />
              Log New Rental
            </button>

            <button
              type="button"
              onClick={() => setItemModalOpen(true)}
              disabled={!isSupabaseConfigured}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-[#EEF3F9] px-5 py-3 text-xs font-semibold text-[#111827] transition-all hover:scale-[1.01] hover:bg-[#DCEBFF] active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Plus className="h-4 w-4 text-[#3B82F6]" />
              Add New Unit
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigate?.('rentals')}
          className="flex min-h-[44px] w-full items-center justify-between gap-3 rounded-3xl bg-gradient-to-r from-[#DCEBFF] to-[#B6D4FE] p-5 text-left shadow-[0_8px_30px_rgba(59,130,246,0.12)] transition-all hover:scale-[1.01] hover:shadow-md active:scale-95"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#3B82F6] text-white shadow-sm">
              <BellRing className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-[#111827]">
                {attentionCount > 0
                  ? `${attentionCount} Return${attentionCount === 1 ? '' : 's'} Due`
                  : 'On Schedule'}
              </p>
              <p className="text-xs text-[#1E3A8A]/75">
                {metrics.overdueCount} overdue · {metrics.dueNext24HoursCount} due in 24h
              </p>
            </div>
          </div>
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/80 text-[#3B82F6]">
            <ArrowRight className="h-4 w-4" />
          </div>
        </button>

        <OverdueConflictBanner conflicts={overdueConflicts} />
      </aside>

      <LogRentalModal
        isOpen={rentalModalOpen}
        onClose={() => setRentalModalOpen(false)}
        onCreated={handleRentalCreated}
      />

      <AddEditItemModal
        isOpen={itemModalOpen}
        initialItem={null}
        existingItems={items}
        onClose={() => setItemModalOpen(false)}
        onSave={handleSaveNewItem}
      />
    </div>
  );
}
