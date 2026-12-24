import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { AlertCircle, CheckCircle2, UserPlus, X } from 'lucide-react';
import { DateRangePicker } from '@/components/DateRangePicker';
import {
  checkItemAvailability,
  fetchBookedRangesForItem,
} from '@/lib/supabase/availability';
import { fetchItems } from '@/lib/supabase/items';
import { createRental, RentalConflictError } from '@/lib/supabase/rentals';
import { createRenter, fetchRenters } from '@/lib/supabase/renters';
import type { Item, Rental, RentalStatus, Renter } from '@/types/database';

interface LogRentalModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated: () => Promise<void> | void;
}

const ACCESSORY_OPTIONS = ['Charger', 'Strap', 'SD Card', 'Pouch', 'Extra Battery'];

function calculateDays(startDate: string, endDate: string): number {
  if (!startDate || !endDate) return 0;
  const start = new Date(`${startDate}T00:00:00`);
  const end = new Date(`${endDate}T00:00:00`);
  const diffMs = end.getTime() - start.getTime();
  if (Number.isNaN(diffMs) || diffMs < 0) return 0;
  return Math.floor(diffMs / (1000 * 60 * 60 * 24)) + 1;
}

export function LogRentalModal({ isOpen, onClose, onCreated }: LogRentalModalProps) {
  const [availableItems, setAvailableItems] = useState<Item[]>([]);
  const [renters, setRenters] = useState<Renter[]>([]);
  const [loadingOptions, setLoadingOptions] = useState(false);

  const [itemId, setItemId] = useState('');
  const [renterId, setRenterId] = useState('');
  const [creatingRenter, setCreatingRenter] = useState(false);

  // Quick-create renter fields
  const [newRenterName, setNewRenterName] = useState('');
  const [newRenterPhone, setNewRenterPhone] = useState('');
  const [newRenterContact, setNewRenterContact] = useState('');
  const [newRenterIdType, setNewRenterIdType] = useState('Driver License');

  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [status, setStatus] = useState<RentalStatus>('reserved');
  const [depositAmount, setDepositAmount] = useState('0');
  const [accessoriesChecked, setAccessoriesChecked] = useState<string[]>(['Charger', 'Pouch']);
  const [extraNotes, setExtraNotes] = useState('');

  const [bookedRanges, setBookedRanges] = useState<Rental[]>([]);
  const [conflicts, setConflicts] = useState<Rental[]>([]);
  const [checkingAvailability, setCheckingAvailability] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Load available items and renters when modal opens
  useEffect(() => {
    if (!isOpen) return;

    setError(null);
    setItemId('');
    setRenterId('');
    setCreatingRenter(false);
    setNewRenterName('');
    setNewRenterPhone('');
    setNewRenterContact('');
    setNewRenterIdType('Driver License');
    setStartDate('');
    setEndDate('');
    setStatus('reserved');
    setDepositAmount('0');
    setAccessoriesChecked(['Charger', 'Pouch']);
    setExtraNotes('');
    setBookedRanges([]);
    setConflicts([]);

    let active = true;
    setLoadingOptions(true);

    Promise.all([fetchItems(), fetchRenters()])
      .then(([allItems, allRenters]) => {
        if (!active) return;
        const available = allItems.filter((item) => item.status === 'available');
        setAvailableItems(available);
        setRenters(allRenters);
        if (available.length > 0) {
          setItemId(available[0].id);
          setDepositAmount(String(available[0].deposit_amount));
        }
        if (allRenters.length > 0) {
          setRenterId(allRenters[0].id);
        }
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Failed to load items and renters.');
      })
      .finally(() => {
        if (active) setLoadingOptions(false);
      });

    return () => {
      active = false;
    };
  }, [isOpen]);

  // Fetch booked date ranges whenever selected item changes
  useEffect(() => {
    if (!isOpen || !itemId) {
      setBookedRanges([]);
      return;
    }

    let active = true;
    fetchBookedRangesForItem(itemId)
      .then((ranges) => {
        if (active) setBookedRanges(ranges);
      })
      .catch(() => {
        if (active) setBookedRanges([]);
      });

    return () => {
      active = false;
    };
  }, [isOpen, itemId]);

  // Real-time overlap check when item or dates change
  useEffect(() => {
    if (!isOpen || !itemId || !startDate || !endDate || endDate < startDate) {
      setConflicts([]);
      setCheckingAvailability(false);
      return;
    }

    let active = true;
    setCheckingAvailability(true);

    checkItemAvailability(itemId, startDate, endDate)
      .then((result) => {
        if (active) {
          setConflicts(result.conflicts);
        }
      })
      .catch(() => {
        if (active) setConflicts([]);
      })
      .finally(() => {
        if (active) setCheckingAvailability(false);
      });

    return () => {
      active = false;
    };
  }, [isOpen, itemId, startDate, endDate]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, saving, onClose]);

  const selectedItem = useMemo(
    () => availableItems.find((i) => i.id === itemId) ?? null,
    [availableItems, itemId]
  );

  const rentalDays = useMemo(() => calculateDays(startDate, endDate), [startDate, endDate]);
  const totalPrice = useMemo(() => {
    if (!selectedItem || rentalDays <= 0) return 0;
    return Number((rentalDays * Number(selectedItem.daily_rate)).toFixed(2));
  }, [selectedItem, rentalDays]);

  if (!isOpen) return null;

  const handleItemChange = (nextId: string) => {
    setItemId(nextId);
    setStartDate('');
    setEndDate('');
    setConflicts([]);
    const nextItem = availableItems.find((i) => i.id === nextId);
    if (nextItem) {
      setDepositAmount(String(nextItem.deposit_amount));
    }
  };

  const toggleAccessory = (label: string) => {
    setAccessoriesChecked((prev) =>
      prev.includes(label) ? prev.filter((item) => item !== label) : [...prev, label]
    );
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!selectedItem) {
      setError('Please select an available item.');
      return;
    }

    if (!startDate || !endDate || endDate < startDate) {
      setError('Please select a valid start and end date.');
      return;
    }

    if (conflicts.length > 0) {
      const ranges = conflicts.map((c) => `${c.start_date} to ${c.end_date}`).join(', ');
      setError(`Cannot book: unit is already reserved/active for ${ranges}.`);
      return;
    }

    let resolvedRenterId = renterId;

    if (creatingRenter) {
      if (!newRenterName.trim() || !newRenterPhone.trim()) {
        setError('Please enter the new renter’s full name and contact number.');
        return;
      }
    } else if (!resolvedRenterId) {
      setError('Please select or create a renter.');
      return;
    }

    const parsedDeposit = depositAmount.trim() === '' ? 0 : Number(depositAmount);
    if (Number.isNaN(parsedDeposit) || parsedDeposit < 0) {
      setError('Enter a valid deposit amount (0 or greater).');
      return;
    }

    setSaving(true);
    try {
      if (creatingRenter) {
        const createdRenter = await createRenter({
          full_name: newRenterName.trim(),
          phone: newRenterPhone.trim(),
          email: newRenterContact.trim() || null,
          id_type: newRenterIdType.trim() || null,
        });
        resolvedRenterId = createdRenter.id;
      }

      const noteParts: string[] = [];
      if (accessoriesChecked.length > 0) {
        noteParts.push(`Accessories checked: ${accessoriesChecked.join(', ')}`);
      }
      if (extraNotes.trim()) {
        noteParts.push(extraNotes.trim());
      }

      // createRental also runs checkItemAvailability right before inserting
      await createRental({
        item_id: selectedItem.id,
        renter_id: resolvedRenterId,
        start_date: startDate,
        end_date: endDate,
        daily_rate: Number(selectedItem.daily_rate),
        total_amount: totalPrice,
        deposit_paid: Number(parsedDeposit.toFixed(2)),
        status,
        notes: noteParts.length > 0 ? noteParts.join(' | ') : null,
      });

      await onCreated();
      onClose();
    } catch (err) {
      if (err instanceof RentalConflictError) {
        setConflicts(err.conflicts);
      }
      setError(err instanceof Error ? err.message : 'Failed to log rental.');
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
      aria-labelledby="log-rental-title"
    >
      <div
        className="max-h-[90dvh] w-full overflow-y-auto rounded-t-3xl border border-white/80 bg-white pb-[env(safe-area-inset-bottom)] shadow-[0_20px_50px_rgba(59,130,246,0.18)] sm:max-w-2xl sm:rounded-3xl sm:pb-0"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white/95 px-5 py-4 backdrop-blur-md sm:px-6">
          <div>
            <h3 id="log-rental-title" className="text-lg font-bold text-[#111827]">
              Log New Rental
            </h3>
            <p className="text-xs text-[#6B7280]">
              Select an available unit, renter, and non-conflicting rental dates.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="flex h-11 w-11 min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-[#6B7280] transition-colors hover:bg-[#EEF3F9] hover:text-[#111827]"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 px-5 py-5 sm:px-6">
          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Unit Selection */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Select Unit (Available Only) <span className="text-rose-500">*</span>
              </label>
              <select
                value={itemId}
                disabled={loadingOptions}
                onChange={(e) => handleItemChange(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-base text-slate-900 focus:border-[#3B82F6] focus:ring-2 focus:ring-[#3B82F6]/20 focus:outline-none sm:text-sm"
              >
                {availableItems.length === 0 ? (
                  <option value="">No available units</option>
                ) : (
                  availableItems.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name} (${Number(item.daily_rate).toFixed(2)}/day)
                    </option>
                  ))
                )}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Initial Booking Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as RentalStatus)}
                className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-base text-slate-900 focus:border-[#3B82F6] focus:ring-2 focus:ring-[#3B82F6]/20 focus:outline-none sm:text-sm"
              >
                <option value="reserved">Reserved (Upcoming)</option>
                <option value="active">Active (Picked Up Now)</option>
              </select>
            </div>
          </div>

          {/* Renter Selection or Quick Create */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
            <div className="mb-2.5 flex items-center justify-between">
              <label className="text-xs font-medium text-slate-700">
                Renter <span className="text-rose-500">*</span>
              </label>
              <button
                type="button"
                onClick={() => setCreatingRenter((prev) => !prev)}
                className="inline-flex items-center gap-1 text-xs font-medium text-slate-700 hover:text-slate-900"
              >
                <UserPlus className="h-3.5 w-3.5" />
                {creatingRenter ? 'Select existing renter' : '+ Quick create renter'}
              </button>
            </div>

            {creatingRenter ? (
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  value={newRenterName}
                  onChange={(e) => setNewRenterName(e.target.value)}
                  placeholder="Full Name *"
                  className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-base text-slate-900 focus:border-[#3B82F6] focus:ring-2 focus:ring-[#3B82F6]/20 focus:outline-none sm:text-sm"
                />
                <input
                  type="text"
                  value={newRenterPhone}
                  onChange={(e) => setNewRenterPhone(e.target.value)}
                  placeholder="Contact Number *"
                  className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-base text-slate-900 focus:border-[#3B82F6] focus:ring-2 focus:ring-[#3B82F6]/20 focus:outline-none sm:text-sm"
                />
                <input
                  type="text"
                  value={newRenterContact}
                  onChange={(e) => setNewRenterContact(e.target.value)}
                  placeholder="Email or FB Handle"
                  className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-base text-slate-900 focus:border-[#3B82F6] focus:ring-2 focus:ring-[#3B82F6]/20 focus:outline-none sm:text-sm"
                />
                <select
                  value={newRenterIdType}
                  onChange={(e) => setNewRenterIdType(e.target.value)}
                  className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-base text-slate-900 focus:border-[#3B82F6] focus:ring-2 focus:ring-[#3B82F6]/20 focus:outline-none sm:text-sm"
                >
                  <option value="Driver License">Driver License</option>
                  <option value="Passport">Passport</option>
                  <option value="National ID">National ID</option>
                  <option value="Student ID">Student ID</option>
                </select>
              </div>
            ) : (
              <select
                value={renterId}
                disabled={loadingOptions}
                onChange={(e) => setRenterId(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-base text-slate-900 focus:border-[#3B82F6] focus:ring-2 focus:ring-[#3B82F6]/20 focus:outline-none sm:text-sm"
              >
                {renters.length === 0 ? (
                  <option value="">No renters yet — click "+ Quick create renter"</option>
                ) : (
                  renters.map((renter) => (
                    <option key={renter.id} value={renter.id}>
                      {renter.full_name} ({renter.phone})
                    </option>
                  ))
                )}
              </select>
            )}
          </div>

          {/* Date Picker + Availability Check */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-medium text-slate-700">
                Rental Dates <span className="text-rose-500">*</span>
              </label>
              <div className="flex items-center gap-2 text-xs text-slate-600">
                <span>
                  Start: <strong className="font-mono">{startDate || '—'}</strong>
                </span>
                <span>&rarr;</span>
                <span>
                  End: <strong className="font-mono">{endDate || '—'}</strong>
                </span>
              </div>
            </div>

            <DateRangePicker
              startDate={startDate}
              endDate={endDate}
              bookedRanges={bookedRanges}
              disabled={!itemId}
              onChange={(nextStart, nextEnd) => {
                setStartDate(nextStart);
                setEndDate(nextEnd);
              }}
            />

            {startDate && endDate && (
              <div className="text-xs">
                {checkingAvailability ? (
                  <p className="text-slate-500">Checking date availability...</p>
                ) : conflicts.length > 0 ? (
                  <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-rose-700">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <div>
                      <p className="font-medium">Selected range conflicts with existing booking(s):</p>
                      <ul className="mt-0.5 list-disc pl-4">
                        {conflicts.map((c) => (
                          <li key={c.id}>
                            {c.start_date} to {c.end_date} ({c.status})
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5 text-emerald-700">
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Unit is available for these dates ({rentalDays} day{rentalDays > 1 ? 's' : ''}).</span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Pricing & Accessories */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <p className="text-xs font-medium text-slate-500">Calculated Total Price</p>
              <p className="mt-1 text-2xl font-semibold text-slate-900">
                ${totalPrice.toFixed(2)}
              </p>
              <p className="mt-0.5 text-xs text-slate-500">
                {rentalDays > 0 && selectedItem
                  ? `${rentalDays} day${rentalDays > 1 ? 's' : ''} × $${Number(
                      selectedItem.daily_rate
                    ).toFixed(2)}/day`
                  : 'Select dates to calculate'}
              </p>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Deposit Amount ($)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={depositAmount}
                onChange={(e) => setDepositAmount(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3 py-2 text-base text-slate-900 focus:border-[#3B82F6] focus:ring-2 focus:ring-[#3B82F6]/20 focus:outline-none sm:text-sm"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-medium text-slate-700">
              Accessories Checked
            </label>
            <div className="flex flex-wrap gap-2">
              {ACCESSORY_OPTIONS.map((acc) => {
                const checked = accessoriesChecked.includes(acc);
                return (
                  <button
                    key={acc}
                    type="button"
                    onClick={() => toggleAccessory(acc)}
                    className={`min-h-[44px] rounded-full px-4 py-2 text-xs font-semibold transition-all active:scale-95 ${
                      checked
                        ? 'bg-[#3B82F6] text-white shadow-xs'
                        : 'bg-[#EEF3F9] text-[#6B7280] hover:bg-[#DCEBFF] hover:text-[#111827]'
                    }`}
                  >
                    {acc}
                  </button>
                );
              })}
            </div>
            <input
              type="text"
              value={extraNotes}
              onChange={(e) => setExtraNotes(e.target.value)}
              placeholder="Additional notes (optional)..."
              className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3 py-2 text-base text-slate-900 placeholder:text-slate-400 focus:border-[#3B82F6] focus:ring-2 focus:ring-[#3B82F6]/20 focus:outline-none sm:text-sm"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="min-h-[44px] rounded-full bg-[#EEF3F9] px-5 py-2.5 text-xs font-semibold text-[#6B7280] transition-colors hover:bg-[#DCEBFF] hover:text-[#111827]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || checkingAvailability || conflicts.length > 0 || !startDate || !endDate}
              className="min-h-[44px] rounded-full bg-gradient-to-r from-[#4F8EF7] to-[#3B82F6] px-6 py-2.5 text-xs font-semibold text-white shadow-sm transition-all hover:brightness-105 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? 'Logging Rental...' : 'Confirm Booking'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
