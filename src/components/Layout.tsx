import { useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  Bell,
  CalendarClock,
  Camera,
  Check,
  LayoutDashboard,
  Plus,
  Users,
} from 'lucide-react';
import { PILL_TRANSITION } from '@/lib/motion';
import { isSupabaseConfigured } from '@/lib/supabase/client';
import type { Notification } from '@/types/database';

export type NavTab = 'dashboard' | 'inventory' | 'rentals' | 'renters';

interface LayoutProps {
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  onQuickLogRental: () => void;
  unreadNotifications: Notification[];
  onMarkNotificationRead: (id: string) => void;
  onMarkAllNotificationsRead: () => void;
  children: ReactNode;
}

const NAV_ITEMS: { id: NavTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'inventory', label: 'Inventory', icon: Camera },
  { id: 'rentals', label: 'Rentals', icon: CalendarClock },
  { id: 'renters', label: 'Renters', icon: Users },
];

export function Layout({
  activeTab,
  onTabChange,
  onQuickLogRental,
  unreadNotifications,
  onMarkNotificationRead,
  onMarkAllNotificationsRead,
  children,
}: LayoutProps) {
  const [bellOpen, setBellOpen] = useState(false);
  const unreadCount = unreadNotifications.length;

  return (
    <div className="min-h-[100dvh] overflow-x-hidden bg-[#EEF3F9] bg-[radial-gradient(ellipse_at_top,_#D9EAFF_0%,_#EEF3F9_45%,_#F5F8FC_100%)] text-[#111827]">
      {/* Adaptive Top Header (Safe-area aware) */}
      <header className="sticky top-0 z-30 pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 pt-4 pb-3 sm:px-6 lg:px-8">
          {/* Owner Avatar Pill */}
          <button
            type="button"
            onClick={() => onTabChange('dashboard')}
            className="flex min-h-[44px] items-center gap-3 rounded-full bg-white/80 py-1.5 pr-4 pl-1.5 shadow-[0_8px_30px_rgba(59,130,246,0.08)] backdrop-blur-md transition-all hover:scale-[1.01] hover:shadow-md active:scale-95"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-[#4F8EF7] to-[#3B82F6] text-xs font-bold tracking-wide text-white shadow-sm">
              SR
            </div>
            <div className="text-left">
              <p className="text-sm font-semibold leading-tight text-[#111827]">SnapRent</p>
              <p className="text-[11px] font-medium text-[#6B7280]">Gear Studio</p>
            </div>
          </button>

          {/* Desktop / iPad Landscape Top Glassmorphic Pill Nav (lg+) */}
          <nav
            aria-label="Desktop navigation"
            className="hidden items-center gap-1.5 rounded-full border border-white/80 bg-white/80 p-1.5 shadow-[0_8px_30px_rgba(59,130,246,0.12)] backdrop-blur-md lg:flex"
          >
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
              const isActive = activeTab === id;
              return (
                <motion.button
                  key={id}
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  onClick={() => onTabChange(id)}
                  className={`relative flex min-h-[44px] items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
                    isActive
                      ? 'text-[#3B82F6]'
                      : 'text-[#6B7280] hover:text-[#111827]'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="activeDesktopNavPill"
                      transition={PILL_TRANSITION}
                      className="absolute inset-0 rounded-full bg-[#E0F2FE] shadow-xs"
                    />
                  )}
                  <Icon className="relative z-10 h-4 w-4 shrink-0" />
                  <span className="relative z-10">{label}</span>
                </motion.button>
              );
            })}

            <div className="mx-1 h-6 w-px bg-slate-200/80" />

            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={onQuickLogRental}
              disabled={!isSupabaseConfigured}
              className="flex min-h-[44px] items-center gap-1.5 rounded-full bg-gradient-to-r from-[#4F8EF7] to-[#3B82F6] px-4 py-2 text-xs font-semibold text-white shadow-sm transition-all hover:scale-[1.01] hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Plus className="h-4 w-4 shrink-0" />
              <span>Log Rental</span>
            </motion.button>
          </nav>

          {/* Circular White Notification Bell */}
          <div className="relative">
            <motion.button
              type="button"
              whileTap={{ scale: 0.95 }}
              onClick={() => setBellOpen((prev) => !prev)}
              aria-label="Notifications"
              className="relative flex h-11 w-11 min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-white text-[#111827] shadow-[0_8px_30px_rgba(59,130,246,0.08)] transition-all hover:scale-105 hover:text-[#3B82F6] hover:shadow-md"
            >
              <Bell className="h-5 w-5" />
              {unreadCount > 0 && (
                <span className="absolute top-2.5 right-2.5 flex h-2.5 w-2.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#EF4444] opacity-75" />
                  <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#EF4444] ring-2 ring-white" />
                </span>
              )}
            </motion.button>

            <AnimatePresence>
              {bellOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 6, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.97 }}
                  transition={{ duration: 0.18 }}
                  className="absolute right-0 mt-3 w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-3xl border border-white/80 bg-white/95 shadow-[0_16px_45px_rgba(59,130,246,0.16)] backdrop-blur-md"
                >
                <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
                  <span className="text-xs font-semibold text-[#111827]">
                    Alerts ({unreadCount})
                  </span>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={onMarkAllNotificationsRead}
                      className="min-h-[44px] px-2 text-xs font-semibold text-[#3B82F6] hover:text-[#2563EB]"
                    >
                      Mark all read
                    </button>
                  )}
                </div>

                <div className="max-h-72 divide-y divide-slate-100 overflow-y-auto">
                  {unreadCount === 0 ? (
                    <p className="px-5 py-7 text-center text-xs text-[#6B7280]">
                      No unread return or overdue alerts.
                    </p>
                  ) : (
                    unreadNotifications.map((notif) => (
                      <div
                        key={notif.id}
                        className="flex items-start justify-between gap-3 px-5 py-3.5 text-xs"
                      >
                        <div className="space-y-1.5">
                          <span
                            className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase ${
                              notif.type === 'overdue'
                                ? 'bg-[#FEE2E2] text-[#B91C1C]'
                                : 'bg-[#F3E8FF] text-[#7E22CE]'
                            }`}
                          >
                            {notif.type === 'overdue' ? 'Overdue' : 'Due Soon'}
                          </span>
                          <p className="leading-relaxed text-[#111827]">{notif.message}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onMarkNotificationRead(notif.id)}
                          title="Mark as read"
                          className="flex h-11 w-11 min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full text-[#6B7280] transition-colors hover:bg-[#EEF3F9] hover:text-[#3B82F6]"
                        >
                          <Check className="h-4 w-4" />
                        </button>
                      </div>
                    ))
                  )}
                </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 pt-3 pb-28 sm:px-6 lg:px-8 lg:pb-10">
        {!isSupabaseConfigured && (
          <div className="mb-6 flex items-start gap-3 rounded-3xl border border-amber-200/80 bg-white/90 p-5 text-sm text-amber-900 shadow-[0_8px_30px_rgba(59,130,246,0.08)]">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-600">
              <AlertTriangle className="h-4 w-4" />
            </div>
            <div>
              <p className="font-semibold text-[#111827]">
                Supabase environment variables not configured
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#6B7280]">
                Add your <code className="rounded bg-[#EEF3F9] px-1.5 py-0.5">VITE_SUPABASE_URL</code>{' '}
                and <code className="rounded bg-[#EEF3F9] px-1.5 py-0.5">VITE_SUPABASE_ANON_KEY</code>{' '}
                to <code className="rounded bg-[#EEF3F9] px-1.5 py-0.5">.env</code>, then run{' '}
                <code className="rounded bg-[#EEF3F9] px-1.5 py-0.5">supabase/schema.sql</code>,{' '}
                <code className="rounded bg-[#EEF3F9] px-1.5 py-0.5">supabase/seed.sql</code>, and{' '}
                <code className="rounded bg-[#EEF3F9] px-1.5 py-0.5">
                  supabase/notifications_job.sql
                </code>
                .
              </p>
            </div>
          </div>
        )}

        {children}
      </main>

      {/* Mobile / Small Tablet Floating Bottom Pill Nav (< lg) with iOS Safe Area */}
      <div className="fixed right-4 bottom-4 left-4 z-30 mx-auto max-w-md pb-[env(safe-area-inset-bottom)] lg:hidden">
        <nav
          aria-label="Mobile navigation"
          className="flex items-center justify-between gap-1 rounded-full border border-white/80 bg-white/85 p-1.5 shadow-[0_12px_40px_rgba(59,130,246,0.18)] backdrop-blur-md"
        >
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const isActive = activeTab === id;
            return (
              <motion.button
                key={id}
                type="button"
                whileTap={{ scale: 0.95 }}
                onClick={() => onTabChange(id)}
                title={label}
                aria-label={label}
                className={`relative flex h-11 min-h-[44px] flex-1 items-center justify-center rounded-full transition-colors ${
                  isActive
                    ? 'text-[#3B82F6]'
                    : 'text-[#6B7280] hover:text-[#111827]'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="activeMobileNavPill"
                    transition={PILL_TRANSITION}
                    className="absolute inset-0 rounded-full bg-[#E0F2FE] shadow-xs"
                  />
                )}
                <Icon className="relative z-10 h-5 w-5" />
              </motion.button>
            );
          })}

          <motion.button
            type="button"
            whileTap={{ scale: 0.95 }}
            onClick={onQuickLogRental}
            disabled={!isSupabaseConfigured}
            title="Log Rental"
            aria-label="Log Rental"
            className="flex h-11 min-h-[44px] items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-[#4F8EF7] to-[#3B82F6] px-4 text-xs font-semibold text-white shadow-sm transition-all disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus className="h-4 w-4 shrink-0" />
            <span>Log</span>
          </motion.button>
        </nav>
      </div>
    </div>
  );
}
