import type { ItemStatus, RentalStatus } from '@/types/database';

type BadgeStatus = ItemStatus | RentalStatus | 'upcoming_return';

const STATUS_STYLES: Record<BadgeStatus, string> = {
  available: 'bg-[#DCFCE7] text-[#15803D]',
  active: 'bg-[#DCFCE7] text-[#15803D]',
  returned: 'bg-[#DCFCE7] text-[#15803D]',
  reserved: 'bg-[#E0F2FE] text-[#0369A1]',
  maintenance: 'bg-[#F3E8FF] text-[#7E22CE]',
  upcoming_return: 'bg-[#F3E8FF] text-[#7E22CE]',
  overdue: 'bg-[#FEE2E2] text-[#B91C1C]',
  retired: 'bg-slate-100 text-[#6B7280]',
  cancelled: 'bg-slate-100 text-[#6B7280]',
};

const STATUS_LABELS: Partial<Record<BadgeStatus, string>> = {
  upcoming_return: 'Due Soon',
};

interface StatusBadgeProps {
  status: BadgeStatus;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold capitalize ${STATUS_STYLES[status]}`}
    >
      {STATUS_LABELS[status] ?? status}
    </span>
  );
}
