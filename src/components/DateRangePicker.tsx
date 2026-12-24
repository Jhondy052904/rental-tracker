import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export interface BookedDateRange {
  start_date: string;
  end_date: string;
}

interface DateRangePickerProps {
  startDate: string;
  endDate: string;
  bookedRanges: BookedDateRange[];
  disabled?: boolean;
  onChange: (startDate: string, endDate: string) => void;
}

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

function toDateKey(year: number, monthZeroIndexed: number, day: number): string {
  const m = String(monthZeroIndexed + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${year}-${m}-${d}`;
}

function getNextMonth(year: number, monthZeroIndexed: number) {
  if (monthZeroIndexed === 11) {
    return { year: year + 1, month: 0 };
  }
  return { year, month: monthZeroIndexed + 1 };
}

export function DateRangePicker({
  startDate,
  endDate,
  bookedRanges,
  disabled = false,
  onChange,
}: DateRangePickerProps) {
  const initialRef = useMemo(() => {
    if (startDate) {
      const [y, m] = startDate.split('-').map(Number);
      if (y && m) return { year: y, month: m - 1 };
    }
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  }, [startDate]);

  const [viewYear, setViewYear] = useState(initialRef.year);
  const [viewMonth, setViewMonth] = useState(initialRef.month);

  const secondMonth = getNextMonth(viewYear, viewMonth);

  const isDateBooked = (dateKey: string): boolean => {
    return bookedRanges.some(
      (range) => dateKey >= range.start_date && dateKey <= range.end_date
    );
  };

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleDayClick = (dateKey: string) => {
    if (disabled || isDateBooked(dateKey)) return;

    if (!startDate || (startDate && endDate && startDate !== endDate)) {
      onChange(dateKey, dateKey);
      return;
    }

    if (dateKey < startDate) {
      onChange(dateKey, dateKey);
      return;
    }

    onChange(startDate, dateKey);
  };

  const renderMonthGrid = (year: number, month: number) => {
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const firstWeekday = new Date(year, month, 1).getDay();

    return (
      <div>
        <p className="mb-2 text-center text-xs font-semibold text-[#111827]">
          {MONTHS[month]} {year}
        </p>

        <div className="mb-1 grid grid-cols-7 text-center text-[11px] font-medium text-[#6B7280]">
          {WEEKDAYS.map((day) => (
            <div key={day} className="py-1">
              {day}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1 text-center text-xs">
          {Array.from({ length: firstWeekday }).map((_, idx) => (
            <div key={`empty-${idx}`} />
          ))}

          {Array.from({ length: daysInMonth }).map((_, idx) => {
            const day = idx + 1;
            const dateKey = toDateKey(year, month, day);
            const booked = isDateBooked(dateKey);
            const isStart = startDate === dateKey;
            const isEnd = endDate === dateKey;
            const inRange = Boolean(
              startDate && endDate && dateKey > startDate && dateKey < endDate
            );

            let cellClasses =
              'min-h-[44px] sm:min-h-[36px] w-full font-medium transition-all flex items-center justify-center ';

            if (booked) {
              cellClasses +=
                'cursor-not-allowed rounded-full bg-[#FEE2E2]/60 text-[#B91C1C]/50 line-through';
            } else if (isStart || isEnd) {
              cellClasses += 'rounded-full bg-[#3B82F6] text-white shadow-xs';
            } else if (inRange) {
              cellClasses += 'rounded-lg bg-[#DCEBFF] text-[#111827]';
            } else {
              cellClasses +=
                'rounded-full text-[#111827] hover:bg-white active:scale-95';
            }

            return (
              <button
                key={dateKey}
                type="button"
                disabled={disabled || booked}
                onClick={() => handleDayClick(dateKey)}
                title={booked ? 'Already booked' : dateKey}
                className={cellClasses}
              >
                {day}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="rounded-3xl border border-slate-200/80 bg-[#F5F8FC] p-4">
      <div className="mb-3 flex items-center justify-between">
        <button
          type="button"
          onClick={handlePrevMonth}
          disabled={disabled}
          className="flex h-11 w-11 min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-white text-[#6B7280] shadow-xs transition-colors hover:text-[#111827] active:scale-95 disabled:opacity-40"
          aria-label="Previous month"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        <span className="text-xs font-semibold text-[#6B7280]">
          Select Start &amp; End Dates
        </span>

        <button
          type="button"
          onClick={handleNextMonth}
          disabled={disabled}
          className="flex h-11 w-11 min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-white text-[#6B7280] shadow-xs transition-colors hover:text-[#111827] active:scale-95 disabled:opacity-40"
          aria-label="Next month"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      {/* 1-month on iPhone, 2-month side-by-side on iPad/Laptop */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <div>{renderMonthGrid(viewYear, viewMonth)}</div>
        <div className="hidden md:block">
          {renderMonthGrid(secondMonth.year, secondMonth.month)}
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/70 pt-2.5 text-[11px] text-[#6B7280]">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#3B82F6]" />
            Selected
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#FEE2E2]" />
            Booked (disabled)
          </span>
        </div>
        {startDate && (
          <button
            type="button"
            onClick={() => onChange('', '')}
            className="min-h-[44px] px-2 font-semibold text-[#3B82F6] hover:text-[#2563EB]"
          >
            Clear dates
          </button>
        )}
      </div>
    </div>
  );
}
