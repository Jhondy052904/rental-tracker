import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Camera,
  CheckCircle2,
  Pencil,
  Plus,
  Search,
  SlidersHorizontal,
  Smartphone,
  Trash2,
  Wrench,
  X,
} from 'lucide-react';
import { AddEditItemModal } from '@/components/AddEditItemModal';
import { ConfirmDeleteModal } from '@/components/ConfirmDeleteModal';
import { StatusBadge } from '@/components/StatusBadge';
import { useToast } from '@/components/ToastProvider';
import { cardStagger, PILL_TRANSITION } from '@/lib/motion';
import { isSupabaseConfigured } from '@/lib/supabase/client';
import {
  createItem,
  deleteItem,
  fetchItems,
  updateItem,
  updateItemStatus,
} from '@/lib/supabase/items';
import type { Item, ItemCategory, ItemInsert, ItemStatus, ItemUpdate } from '@/types/database';

type CategoryFilter = 'all' | ItemCategory;
type StatusFilter = 'all' | ItemStatus;

const CATEGORY_OPTIONS: {
  value: CategoryFilter;
  label: string;
  icon: typeof Camera;
  dotClass: string;
}[] = [
  { value: 'all', label: 'All Units', icon: SlidersHorizontal, dotClass: 'bg-[#3B82F6] text-white' },
  { value: 'digicam', label: 'Digicams', icon: Camera, dotClass: 'bg-[#DCFCE7] text-[#15803D]' },
  { value: 'phone', label: 'Phones', icon: Smartphone, dotClass: 'bg-[#E0F2FE] text-[#0369A1]' },
];

const STATUS_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: 'all', label: 'All Status' },
  { value: 'available', label: 'Available' },
  { value: 'maintenance', label: 'Maintenance' },
  { value: 'retired', label: 'Retired' },
];

export function InventoryPage() {
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [error, setError] = useState<string | null>(null);

  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<Item | null>(null);
  const [updatingStatusId, setUpdatingStatusId] = useState<string | null>(null);
  const [itemToDelete, setItemToDelete] = useState<Item | null>(null);
  const [deleting, setDeleting] = useState(false);
  const toast = useToast();

  const loadItems = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const data = await fetchItems();
      setItems(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load inventory.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadItems();
  }, [loadItems]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (!q) return true;

      return (
        item.name.toLowerCase().includes(q) ||
        item.brand.toLowerCase().includes(q) ||
        item.model.toLowerCase().includes(q) ||
        (item.serial_number?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [items, categoryFilter, statusFilter, searchQuery]);

  const handleOpenCreate = () => {
    setEditingItem(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (item: Item) => {
    setEditingItem(item);
    setModalOpen(true);
  };

  const handleSaveItem = async (payload: ItemInsert | ItemUpdate, itemId?: string) => {
    if (itemId) {
      const updated = await updateItem(itemId, payload as ItemUpdate);
      setItems((prev) => prev.map((item) => (item.id === itemId ? updated : item)));
      toast.success(`Updated "${updated.name}".`);
    } else {
      const created = await createItem(payload as ItemInsert);
      setItems((prev) => [...prev, created]);
      toast.success(`Added "${created.name}" to inventory.`);
    }
  };

  const handleStatusChange = async (itemId: string, nextStatus: ItemStatus) => {
    setUpdatingStatusId(itemId);
    setError(null);
    try {
      const updated = await updateItemStatus(itemId, nextStatus);
      setItems((prev) => prev.map((item) => (item.id === itemId ? updated : item)));
      toast.success(`Status set to ${nextStatus}.`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to update unit status.';
      setError(msg);
      toast.error(msg);
    } finally {
      setUpdatingStatusId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!itemToDelete) return;
    setDeleting(true);
    try {
      await deleteItem(itemToDelete.id);
      setItems((prev) => prev.filter((item) => item.id !== itemToDelete.id));
      toast.success(`Deleted "${itemToDelete.name}".`);
      setItemToDelete(null);
      setModalOpen(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to delete item.';
      toast.error(msg);
      setItemToDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#3B82F6]">
            Fleet Catalog
          </p>
          <h2 className="mt-1 text-3xl font-light tracking-tight text-[#111827]">
            Inventory{' '}
            <span className="text-base font-medium text-[#6B7280]">
              ({filteredItems.length}/{items.length})
            </span>
          </h2>
        </div>

        <button
          type="button"
          onClick={handleOpenCreate}
          disabled={!isSupabaseConfigured}
          className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#4F8EF7] to-[#3B82F6] px-5 py-2.5 text-xs font-semibold text-white shadow-[0_8px_20px_rgba(59,130,246,0.28)] transition-all hover:scale-[1.01] hover:brightness-105 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
        >
          <Plus className="h-4 w-4" />
          Add Unit
        </button>
      </div>

      {/* Pill-Shaped Search Bar */}
      <div className="relative flex min-h-[48px] items-center rounded-full bg-white px-4 py-2 shadow-[0_8px_30px_rgba(59,130,246,0.08)]">
        <Search className="h-4 w-4 shrink-0 text-[#6B7280]" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search name, brand, model, or serial number..."
          className="min-h-[44px] w-full bg-transparent px-3 text-base text-[#111827] placeholder:text-[#6B7280] focus:outline-none sm:text-sm"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            className="flex h-11 w-11 min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full text-[#6B7280] hover:bg-[#EEF3F9] hover:text-[#111827]"
            aria-label="Clear search"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Horizontal Scrollable Pastel Filter Pills (wraps on lg+) */}
      <div className="space-y-2.5">
        <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1 lg:flex-wrap lg:overflow-visible">
          {CATEGORY_OPTIONS.map(({ value, label, icon: Icon, dotClass }) => {
            const active = categoryFilter === value;
            return (
              <motion.button
                key={value}
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={() => setCategoryFilter(value)}
                className={`relative inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-full px-3.5 py-2 text-xs font-semibold transition-colors ${
                  active
                    ? 'text-white'
                    : 'bg-white text-[#6B7280] shadow-[0_4px_20px_rgba(59,130,246,0.06)] hover:scale-[1.01] hover:text-[#111827] hover:shadow-md'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="activeInventoryCategoryPill"
                    transition={PILL_TRANSITION}
                    className="absolute inset-0 rounded-full bg-[#111827] shadow-sm"
                  />
                )}
                <span
                  className={`relative z-10 flex h-5 w-5 items-center justify-center rounded-full ${dotClass}`}
                >
                  <Icon className="h-3 w-3" />
                </span>
                <span className="relative z-10">{label}</span>
              </motion.button>
            );
          })}

          <div className="mx-1 h-5 w-px shrink-0 bg-slate-200" />

          {STATUS_OPTIONS.map(({ value, label }) => {
            const active = statusFilter === value;
            return (
              <motion.button
                key={value}
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={() => setStatusFilter(value)}
                className={`relative min-h-[44px] shrink-0 rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
                  active
                    ? 'text-white'
                    : 'bg-white text-[#6B7280] shadow-[0_4px_20px_rgba(59,130,246,0.06)] hover:scale-[1.01] hover:text-[#111827] hover:shadow-md'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="activeFilterPill"
                    transition={PILL_TRANSITION}
                    className="absolute inset-0 rounded-full bg-[#3B82F6] shadow-xs"
                  />
                )}
                <span className="relative z-10">{label}</span>
              </motion.button>
            );
          })}
        </div>
      </div>

      {error && (
        <div className="rounded-3xl border border-rose-200 bg-[#FEE2E2] px-5 py-3.5 text-sm font-medium text-[#B91C1C]">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-72 animate-pulse rounded-3xl bg-white/80 p-5 shadow-[0_8px_30px_rgba(59,130,246,0.06)]"
            />
          ))}
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="rounded-3xl bg-white p-10 text-center text-sm text-[#6B7280] shadow-[0_8px_30px_rgba(59,130,246,0.08)]">
          {items.length === 0
            ? 'No units in inventory yet. Click "Add Unit" or run supabase/seed.sql to get started.'
            : 'No units match the selected filters.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filteredItems.map((item, index) => {
            const isDigicam = item.category === 'digicam';
            const quickToggleTarget: ItemStatus =
              item.status === 'available' ? 'maintenance' : 'available';

            return (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={cardStagger(index)}
                className="flex w-full max-w-full flex-col justify-between rounded-3xl bg-white p-4 shadow-[0_8px_30px_rgba(59,130,246,0.08)] transition-shadow hover:shadow-md"
              >
                <div>
                  {/* Rounded Visual Placeholder Header */}
                  <div
                    className={`relative flex h-28 items-center justify-center rounded-2xl ${
                      isDigicam
                        ? 'bg-gradient-to-br from-[#EEF3F9] to-[#DCFCE7]/70'
                        : 'bg-gradient-to-br from-[#EEF3F9] to-[#DCEBFF]'
                    }`}
                  >
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/90 text-[#3B82F6] shadow-xs">
                      {isDigicam ? (
                        <Camera className="h-6 w-6 text-[#15803D]" />
                      ) : (
                        <Smartphone className="h-6 w-6 text-[#0369A1]" />
                      )}
                    </div>
                    <div className="absolute top-3 left-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                          isDigicam
                            ? 'bg-[#DCFCE7] text-[#15803D]'
                            : 'bg-[#E0F2FE] text-[#0369A1]'
                        }`}
                      >
                        {item.category}
                      </span>
                    </div>
                    <div className="absolute top-3 right-3">
                      <StatusBadge status={item.status} />
                    </div>
                  </div>

                  <div className="mt-4 px-1">
                    <h3 className="text-base font-bold text-[#111827]">{item.name}</h3>
                    <p className="mt-0.5 text-xs text-[#6B7280]">
                      {item.brand} &middot; {item.model}
                    </p>

                    {item.serial_number && (
                      <span className="mt-2.5 inline-block rounded-full bg-[#EEF3F9] px-3 py-1 font-mono text-[11px] font-medium text-[#6B7280]">
                        S/N: {item.serial_number}
                      </span>
                    )}

                    {item.notes && (
                      <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-[#6B7280]">
                        {item.notes}
                      </p>
                    )}
                  </div>
                </div>

                <div className="mt-4 space-y-3 border-t border-slate-100 px-1 pt-3.5">
                  <div className="flex items-baseline justify-between">
                    <span className="text-lg font-bold text-[#111827]">
                      ${Number(item.daily_rate).toFixed(2)}
                      <span className="text-xs font-medium text-[#6B7280]">/day</span>
                    </span>
                    <span className="text-xs font-medium text-[#6B7280]">
                      Deposit ${Number(item.deposit_amount).toFixed(2)}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleOpenEdit(item)}
                      className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-full bg-[#3B82F6] px-4 py-2.5 text-xs font-semibold text-white transition-all hover:bg-[#2563EB] active:scale-95"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Edit Unit
                    </button>

                    <button
                      type="button"
                      disabled={updatingStatusId === item.id}
                      onClick={() => handleStatusChange(item.id, quickToggleTarget)}
                      title={
                        item.status === 'available'
                          ? 'Move to Maintenance'
                          : 'Mark as Available'
                      }
                      className="flex h-11 w-11 min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full bg-[#EEF3F9] text-[#3B82F6] transition-colors hover:bg-[#DCEBFF] active:scale-95 disabled:opacity-50"
                    >
                      {item.status === 'available' ? (
                        <Wrench className="h-4 w-4" />
                      ) : (
                        <CheckCircle2 className="h-4 w-4 text-[#15803D]" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => setItemToDelete(item)}
                      title={`Delete ${item.name}`}
                      aria-label={`Delete ${item.name}`}
                      className="flex h-11 w-11 min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full bg-[#FEE2E2] text-[#B91C1C] transition-colors hover:bg-rose-200 active:scale-95"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      <AddEditItemModal
        isOpen={modalOpen}
        initialItem={editingItem}
        existingItems={items}
        onClose={() => setModalOpen(false)}
        onSave={handleSaveItem}
        onRequestDelete={(item) => setItemToDelete(item)}
      />

      <ConfirmDeleteModal
        isOpen={Boolean(itemToDelete)}
        entityLabel="item"
        targetName={itemToDelete?.name ?? ''}
        deleting={deleting}
        onCancel={() => setItemToDelete(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
