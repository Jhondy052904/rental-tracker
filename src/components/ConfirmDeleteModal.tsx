import { useEffect } from 'react';
import { AlertTriangle, Trash2, X } from 'lucide-react';

interface ConfirmDeleteModalProps {
  isOpen: boolean;
  entityLabel: 'item' | 'renter';
  targetName: string;
  deleting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ConfirmDeleteModal({
  isOpen,
  entityLabel,
  targetName,
  deleting,
  onCancel,
  onConfirm,
}: ConfirmDeleteModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !deleting) {
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, deleting, onCancel]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#111827]/40 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={() => !deleting && onCancel()}
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-delete-title"
    >
      <div
        className="w-full rounded-t-3xl border border-white/80 bg-white p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] shadow-[0_20px_50px_rgba(59,130,246,0.18)] sm:max-w-md sm:rounded-3xl sm:pb-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#FEE2E2] text-[#B91C1C]">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={deleting}
            className="flex h-11 w-11 min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-[#6B7280] transition-colors hover:bg-[#EEF3F9] hover:text-[#111827] disabled:opacity-50"
            aria-label="Close confirmation dialog"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <h3 id="confirm-delete-title" className="mt-4 text-lg font-bold text-[#111827]">
          Delete {entityLabel}?
        </h3>
        <p className="mt-1.5 text-sm leading-relaxed text-[#6B7280]">
          Are you sure you want to permanently delete{' '}
          <strong className="font-semibold text-[#111827]">{targetName}</strong>? This action
          cannot be undone.
        </p>

        <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onCancel}
            disabled={deleting}
            className="min-h-[44px] rounded-full bg-[#EEF3F9] px-5 py-2.5 text-xs font-semibold text-[#6B7280] transition-colors hover:bg-[#DCEBFF] hover:text-[#111827] disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={deleting}
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full bg-[#DC2626] px-5 py-2.5 text-xs font-semibold text-white shadow-sm transition-all hover:bg-[#B91C1C] active:scale-95 disabled:opacity-50"
          >
            <Trash2 className="h-4 w-4" />
            {deleting ? 'Deleting...' : `Delete ${entityLabel}`}
          </button>
        </div>
      </div>
    </div>
  );
}
