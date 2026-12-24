import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { IdCard, Mail, Phone, Trash2, User } from 'lucide-react';
import { ConfirmDeleteModal } from '@/components/ConfirmDeleteModal';
import { useToast } from '@/components/ToastProvider';
import { cardStagger } from '@/lib/motion';
import { isSupabaseConfigured } from '@/lib/supabase/client';
import { deleteRenter, fetchRenters } from '@/lib/supabase/renters';
import type { Renter } from '@/types/database';

export function RentersPage() {
  const [renters, setRenters] = useState<Renter[]>([]);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [error, setError] = useState<string | null>(null);
  const [renterToDelete, setRenterToDelete] = useState<Renter | null>(null);
  const [deleting, setDeleting] = useState(false);
  const toast = useToast();

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }

    let active = true;
    fetchRenters()
      .then((data) => {
        if (active) setRenters(data);
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Failed to load renters.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleConfirmDelete = async () => {
    if (!renterToDelete) return;
    setDeleting(true);
    try {
      await deleteRenter(renterToDelete.id);
      setRenters((prev) => prev.filter((r) => r.id !== renterToDelete.id));
      toast.success(`Deleted "${renterToDelete.full_name}".`);
      setRenterToDelete(null);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to delete renter.';
      toast.error(msg);
      setRenterToDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-[#3B82F6]">
          Customer Directory
        </p>
        <h2 className="mt-1 text-3xl font-light tracking-tight text-[#111827]">
          Renters{' '}
          <span className="text-base font-medium text-[#6B7280]">({renters.length})</span>
        </h2>
      </div>

      {error && (
        <div className="rounded-3xl border border-rose-200 bg-[#FEE2E2] px-5 py-3.5 text-sm font-medium text-[#B91C1C]">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-44 animate-pulse rounded-3xl bg-white/80 p-5 shadow-[0_8px_30px_rgba(59,130,246,0.06)]"
            />
          ))}
        </div>
      ) : renters.length === 0 ? (
        <div className="rounded-3xl bg-white p-10 text-center text-sm text-[#6B7280] shadow-[0_8px_30px_rgba(59,130,246,0.08)]">
          No renters loaded yet. Connect Supabase and run <code className="font-mono">seed.sql</code>.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {renters.map((renter, index) => (
            <motion.div
              key={renter.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={cardStagger(index)}
              className="flex w-full max-w-full flex-col justify-between rounded-3xl bg-white p-5 shadow-[0_8px_30px_rgba(59,130,246,0.08)] transition-shadow hover:shadow-md"
            >
              <div>
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#E0F2FE] text-[#0369A1]">
                    <User className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-[#111827]">{renter.full_name}</h3>
                    {renter.id_type && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#EEF3F9] px-2.5 py-0.5 text-[11px] font-semibold text-[#6B7280]">
                        <IdCard className="h-3 w-3 text-[#3B82F6]" />
                        {renter.id_type}
                        {renter.id_number ? `: ${renter.id_number}` : ''}
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-4 space-y-2 text-xs text-[#6B7280]">
                  <p className="flex items-center gap-2">
                    <Phone className="h-3.5 w-3.5 text-[#3B82F6]" />
                    <span className="font-medium text-[#111827]">{renter.phone}</span>
                  </p>
                  {renter.email && (
                    <p className="flex items-center gap-2 truncate">
                      <Mail className="h-3.5 w-3.5 text-[#3B82F6]" />
                      <span className="truncate">{renter.email}</span>
                    </p>
                  )}
                </div>

                {renter.notes && (
                  <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-[#6B7280]">
                    {renter.notes}
                  </p>
                )}
              </div>

              <div className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-3">
                <a
                  href={`tel:${renter.phone}`}
                  className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-full bg-[#EEF3F9] px-4 py-2 text-xs font-semibold text-[#3B82F6] transition-colors hover:bg-[#DCEBFF] active:scale-95"
                >
                  <Phone className="h-3.5 w-3.5" />
                  Call Renter
                </a>
                <button
                  type="button"
                  onClick={() => setRenterToDelete(renter)}
                  title={`Delete ${renter.full_name}`}
                  aria-label={`Delete ${renter.full_name}`}
                  className="flex h-11 w-11 min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full bg-[#FEE2E2] text-[#B91C1C] transition-colors hover:bg-rose-200 active:scale-95"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      <ConfirmDeleteModal
        isOpen={Boolean(renterToDelete)}
        entityLabel="renter"
        targetName={renterToDelete?.full_name ?? ''}
        deleting={deleting}
        onCancel={() => setRenterToDelete(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
