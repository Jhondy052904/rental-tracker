import { useEffect, useState, type FormEvent } from 'react';
import { Trash2, X } from 'lucide-react';
import type { Item, ItemCategory, ItemInsert, ItemStatus, ItemUpdate } from '@/types/database';

interface AddEditItemModalProps {
  isOpen: boolean;
  initialItem: Item | null;
  existingItems: Item[];
  onClose: () => void;
  onSave: (payload: ItemInsert | ItemUpdate, itemId?: string) => Promise<void>;
  onRequestDelete?: (item: Item) => void;
}

interface FormState {
  name: string;
  category: ItemCategory;
  brand: string;
  model: string;
  serial_number: string;
  daily_rate: string;
  deposit_amount: string;
  status: ItemStatus;
  notes: string;
}

type FormErrors = Partial<Record<keyof FormState | 'submit', string>>;

function buildInitialState(item: Item | null): FormState {
  if (!item) {
    return {
      name: '',
      category: 'digicam',
      brand: '',
      model: '',
      serial_number: '',
      daily_rate: '',
      deposit_amount: '0',
      status: 'available',
      notes: '',
    };
  }

  return {
    name: item.name,
    category: item.category,
    brand: item.brand,
    model: item.model,
    serial_number: item.serial_number ?? '',
    daily_rate: String(item.daily_rate),
    deposit_amount: String(item.deposit_amount),
    status: item.status,
    notes: item.notes ?? '',
  };
}

export function AddEditItemModal({
  isOpen,
  initialItem,
  existingItems,
  onClose,
  onSave,
  onRequestDelete,
}: AddEditItemModalProps) {
  const [form, setForm] = useState<FormState>(() => buildInitialState(initialItem));
  const [errors, setErrors] = useState<FormErrors>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setForm(buildInitialState(initialItem));
      setErrors({});
      setSaving(false);
    }
  }, [isOpen, initialItem]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, saving, onClose]);

  if (!isOpen) return null;

  const isEditing = Boolean(initialItem);

  const validate = (): FormErrors => {
    const nextErrors: FormErrors = {};
    if (!form.name.trim()) nextErrors.name = 'Item name is required.';
    if (!form.brand.trim()) nextErrors.brand = 'Brand is required.';
    if (!form.model.trim()) nextErrors.model = 'Model is required.';

    const parsedRate = Number(form.daily_rate);
    if (form.daily_rate.trim() === '' || Number.isNaN(parsedRate) || parsedRate < 0) {
      nextErrors.daily_rate = 'Enter a valid daily rate (0 or greater).';
    }

    const parsedDeposit = form.deposit_amount.trim() === '' ? 0 : Number(form.deposit_amount);
    if (Number.isNaN(parsedDeposit) || parsedDeposit < 0) {
      nextErrors.deposit_amount = 'Enter a valid deposit amount (0 or greater).';
    }

    const normalizedSerial = form.serial_number.trim().toLowerCase();
    if (normalizedSerial) {
      const duplicate = existingItems.find(
        (item) =>
          item.id !== initialItem?.id &&
          item.serial_number?.trim().toLowerCase() === normalizedSerial
      );
      if (duplicate) {
        nextErrors.serial_number = `Serial number already assigned to "${duplicate.name}".`;
      }
    }

    return nextErrors;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setSaving(true);
    setErrors({});

    const payload: ItemInsert = {
      name: form.name.trim(),
      category: form.category,
      brand: form.brand.trim(),
      model: form.model.trim(),
      serial_number: form.serial_number.trim() || null,
      daily_rate: Number(Number(form.daily_rate).toFixed(2)),
      deposit_amount: Number(
        (form.deposit_amount.trim() === '' ? 0 : Number(form.deposit_amount)).toFixed(2)
      ),
      status: form.status,
      notes: form.notes.trim() || null,
    };

    try {
      await onSave(payload, initialItem?.id);
      onClose();
    } catch (err) {
      setErrors({
        submit: err instanceof Error ? err.message : 'Failed to save item.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#111827]/40 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={() => !saving && onClose()}
      role="dialog"
      aria-modal="true"
      aria-labelledby="item-modal-title"
    >
      <div
        className="max-h-[90dvh] w-full overflow-y-auto rounded-t-3xl border border-white/80 bg-white pb-[env(safe-area-inset-bottom)] shadow-[0_20px_50px_rgba(59,130,246,0.18)] sm:max-w-xl sm:rounded-3xl sm:pb-0"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white/95 px-5 py-4 backdrop-blur-md sm:px-6">
          <div>
            <h3 id="item-modal-title" className="text-lg font-bold text-[#111827]">
              {isEditing ? 'Edit Unit' : 'Add New Unit'}
            </h3>
            <p className="text-xs text-[#6B7280]">
              {isEditing
                ? 'Update unit details, pricing, or availability status.'
                : 'Register a physical digicam or phone into your rental fleet.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="flex h-11 w-11 min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-[#6B7280] transition-colors hover:bg-[#EEF3F9] hover:text-[#111827] disabled:opacity-50"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-5 py-5 sm:px-6">
          {errors.submit && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
              {errors.submit}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Display Name <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Canon PowerShot G7X Mark II"
                className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3 py-2 text-base text-slate-900 placeholder:text-slate-400 focus:border-[#3B82F6] focus:ring-2 focus:ring-[#3B82F6]/20 focus:outline-none sm:text-sm"
              />
              {errors.name && <p className="mt-1 text-xs text-rose-600">{errors.name}</p>}
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Category <span className="text-rose-500">*</span>
              </label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value as ItemCategory })}
                className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-base text-slate-900 focus:border-[#3B82F6] focus:ring-2 focus:ring-[#3B82F6]/20 focus:outline-none sm:text-sm"
              >
                <option value="digicam">Digicam</option>
                <option value="phone">Phone</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Status <span className="text-rose-500">*</span>
              </label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as ItemStatus })}
                className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-base text-slate-900 focus:border-[#3B82F6] focus:ring-2 focus:ring-[#3B82F6]/20 focus:outline-none sm:text-sm"
              >
                <option value="available">Available</option>
                <option value="maintenance">Maintenance</option>
                <option value="retired">Retired</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Brand <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={form.brand}
                onChange={(e) => setForm({ ...form, brand: e.target.value })}
                placeholder="e.g. Canon, Apple"
                className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3 py-2 text-base text-slate-900 placeholder:text-slate-400 focus:border-[#3B82F6] focus:ring-2 focus:ring-[#3B82F6]/20 focus:outline-none sm:text-sm"
              />
              {errors.brand && <p className="mt-1 text-xs text-rose-600">{errors.brand}</p>}
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Model <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={form.model}
                onChange={(e) => setForm({ ...form, model: e.target.value })}
                placeholder="e.g. G7X Mark II, iPhone 15 Pro"
                className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3 py-2 text-base text-slate-900 placeholder:text-slate-400 focus:border-[#3B82F6] focus:ring-2 focus:ring-[#3B82F6]/20 focus:outline-none sm:text-sm"
              />
              {errors.model && <p className="mt-1 text-xs text-rose-600">{errors.model}</p>}
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Serial Number <span className="font-normal text-slate-400">(optional, unique)</span>
              </label>
              <input
                type="text"
                value={form.serial_number}
                onChange={(e) => setForm({ ...form, serial_number: e.target.value })}
                placeholder="e.g. CN-G7XM2-001"
                className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3 py-2 font-mono text-base text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:border-[#3B82F6] focus:ring-2 focus:ring-[#3B82F6]/20 focus:outline-none sm:text-sm"
              />
              {errors.serial_number && (
                <p className="mt-1 text-xs text-rose-600">{errors.serial_number}</p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Daily Rate ($) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={form.daily_rate}
                  onChange={(e) => setForm({ ...form, daily_rate: e.target.value })}
                  placeholder="35.00"
                  className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3 py-2 text-base text-slate-900 placeholder:text-slate-400 focus:border-[#3B82F6] focus:ring-2 focus:ring-[#3B82F6]/20 focus:outline-none sm:text-sm"
                />
                {errors.daily_rate && (
                  <p className="mt-1 text-xs text-rose-600">{errors.daily_rate}</p>
                )}
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Deposit ($)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={form.deposit_amount}
                  onChange={(e) => setForm({ ...form, deposit_amount: e.target.value })}
                  placeholder="150.00"
                  className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3 py-2 text-base text-slate-900 placeholder:text-slate-400 focus:border-[#3B82F6] focus:ring-2 focus:ring-[#3B82F6]/20 focus:outline-none sm:text-sm"
                />
                {errors.deposit_amount && (
                  <p className="mt-1 text-xs text-rose-600">{errors.deposit_amount}</p>
                )}
              </div>
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Notes &amp; Included Accessories
              </label>
              <textarea
                rows={3}
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="e.g. Includes 2 batteries, 64GB SD card, charger, and wrist strap."
                className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3 py-2 text-base text-slate-900 placeholder:text-slate-400 focus:border-[#3B82F6] focus:ring-2 focus:ring-[#3B82F6]/20 focus:outline-none sm:text-sm"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-slate-100 pt-4">
            <div>
              {initialItem && onRequestDelete && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => onRequestDelete(initialItem)}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[#FEE2E2] px-4 py-2.5 text-xs font-semibold text-[#B91C1C] transition-colors hover:bg-rose-200 active:scale-95 disabled:opacity-50"
                >
                  <Trash2 className="h-4 w-4" />
                  Delete
                </button>
              )}
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                disabled={saving}
                className="min-h-[44px] rounded-full bg-[#EEF3F9] px-5 py-2.5 text-xs font-semibold text-[#6B7280] transition-colors hover:bg-[#DCEBFF] hover:text-[#111827] disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="min-h-[44px] rounded-full bg-gradient-to-r from-[#4F8EF7] to-[#3B82F6] px-6 py-2.5 text-xs font-semibold text-white shadow-sm transition-all hover:brightness-105 active:scale-95 disabled:opacity-50"
              >
                {saving ? 'Saving...' : isEditing ? 'Save Changes' : 'Add Unit'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
