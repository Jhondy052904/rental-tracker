import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Layout, type NavTab } from '@/components/Layout';
import { LogRentalModal } from '@/components/LogRentalModal';
import { useToast } from '@/components/ToastProvider';
import { PAGE_TRANSITION } from '@/lib/motion';
import { isSupabaseConfigured } from '@/lib/supabase/client';
import {
  markAllNotificationsAsRead,
  markNotificationAsRead,
  syncAndFetchUnreadNotifications,
} from '@/lib/supabase/notifications';
import { DashboardPage } from '@/pages/DashboardPage';
import { InventoryPage } from '@/pages/InventoryPage';
import { RentalsPage } from '@/pages/RentalsPage';
import { RentersPage } from '@/pages/RentersPage';
import type { Notification } from '@/types/database';

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [unreadNotifications, setUnreadNotifications] = useState<Notification[]>([]);
  const [quickRentalOpen, setQuickRentalOpen] = useState(false);
  const [refreshTick, setRefreshTick] = useState(0);
  const toast = useToast();

  const loadNotifications = useCallback(async () => {
    if (!isSupabaseConfigured) return;
    try {
      const data = await syncAndFetchUnreadNotifications();
      setUnreadNotifications(data);
    } catch {
      // Keep UI resilient if notifications table/RPC is not yet initialized
    }
  }, []);

  useEffect(() => {
    void loadNotifications();
  }, [loadNotifications]);

  const handleMarkNotificationRead = async (id: string) => {
    try {
      await markNotificationAsRead(id);
      setUnreadNotifications((prev) => prev.filter((n) => n.id !== id));
      toast.info('Alert marked as read.');
    } catch {
      toast.error('Failed to mark alert as read.');
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await markAllNotificationsAsRead();
      setUnreadNotifications([]);
      toast.success('All alerts marked as read.');
    } catch {
      toast.error('Failed to clear alerts.');
    }
  };

  const handleQuickRentalCreated = async () => {
    toast.success('Rental booking confirmed.');
    setRefreshTick((t) => t + 1);
    await loadNotifications();
  };

  return (
    <Layout
      activeTab={activeTab}
      onTabChange={setActiveTab}
      onQuickLogRental={() => setQuickRentalOpen(true)}
      unreadNotifications={unreadNotifications}
      onMarkNotificationRead={handleMarkNotificationRead}
      onMarkAllNotificationsRead={handleMarkAllRead}
    >
      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={PAGE_TRANSITION}
        >
          {activeTab === 'dashboard' && (
            <DashboardPage
              refreshKey={refreshTick}
              onNavigate={setActiveTab}
              onDataChanged={loadNotifications}
            />
          )}
          {activeTab === 'inventory' && <InventoryPage />}
          {activeTab === 'rentals' && <RentalsPage refreshKey={refreshTick} />}
          {activeTab === 'renters' && <RentersPage />}
        </motion.div>
      </AnimatePresence>

      <LogRentalModal
        isOpen={quickRentalOpen}
        onClose={() => setQuickRentalOpen(false)}
        onCreated={handleQuickRentalCreated}
      />
    </Layout>
  );
}
