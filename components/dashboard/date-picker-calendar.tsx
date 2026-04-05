"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface DatePickerCalendarProps {
  value: string;
  max?: string;
  disabled?: boolean;
  className?: string;
  onChange: (nextDate: string) => void;
}

type CalendarCell = {
  date: Date;
  inCurrentMonth: boolean;
};

const WEEK_DAYS = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];

function parseDateString(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return null;
  }

  const [yearText, monthText, dayText] = value.split("-");
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);

  const parsed = new Date(year, month - 1, day);

  if (
    Number.isNaN(parsed.getTime()) ||
    parsed.getFullYear() !== year ||
    parsed.getMonth() !== month - 1 ||
    parsed.getDate() !== day
  ) {
    return null;
  }

  return parsed;
}

function toDateString(date: Date): string {
  const year = String(date.getFullYear());
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function normalizeDate(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function formatDateLabel(dateValue: string): string {
  const parsed = parseDateString(dateValue);
  if (!parsed) {
    return "Chọn ngày";
  }

  return parsed.toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function buildCalendarCells(monthDate: Date): CalendarCell[] {
  const year = monthDate.getFullYear();
  const month = monthDate.getMonth();

  const firstDay = new Date(year, month, 1);
  const firstWeekday = (firstDay.getDay() + 6) % 7;
  const daysInCurrentMonth = new Date(year, month + 1, 0).getDate();
  const daysInPrevMonth = new Date(year, month, 0).getDate();

  const cells: CalendarCell[] = [];

  for (let i = firstWeekday; i > 0; i -= 1) {
    cells.push({
      date: new Date(year, month - 1, daysInPrevMonth - i + 1),
      inCurrentMonth: false,
    });
  }

  for (let day = 1; day <= daysInCurrentMonth; day += 1) {
    cells.push({
      date: new Date(year, month, day),
      inCurrentMonth: true,
    });
  }

  let nextMonthDay = 1;
  while (cells.length % 7 !== 0 || cells.length < 42) {
    cells.push({
      date: new Date(year, month + 1, nextMonthDay),
      inCurrentMonth: false,
    });
    nextMonthDay += 1;
  }

  return cells;
}

function isAfterDate(date: Date, maxDate: Date | null): boolean {
  if (!maxDate) {
    return false;
  }

  return normalizeDate(date).getTime() > normalizeDate(maxDate).getTime();
}

export function DatePickerCalendar({ value, max, disabled, className, onChange }: DatePickerCalendarProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  const selectedDate = useMemo(() => {
    const parsed = parseDateString(value);
    return parsed ?? normalizeDate(new Date());
  }, [value]);

  const maxDate = useMemo(() => {
    if (!max) {
      return null;
    }

    return parseDateString(max);
  }, [max]);

  const [isOpen, setIsOpen] = useState(false);
  const [displayMonth, setDisplayMonth] = useState(
    new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1)
  );

  useEffect(() => {
    setDisplayMonth(new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1));
  }, [selectedDate]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const handleClickOutside = (event: MouseEvent) => {
      if (!containerRef.current) {
        return;
      }

      if (!containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  const monthLabel = displayMonth.toLocaleDateString("vi-VN", {
    month: "long",
    year: "numeric",
  });

  const cells = useMemo(() => buildCalendarCells(displayMonth), [displayMonth]);

  const prevMonth = () => {
    setDisplayMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
  };

  const nextMonthStart = new Date(displayMonth.getFullYear(), displayMonth.getMonth() + 1, 1);
  const maxMonthStart = maxDate
    ? new Date(maxDate.getFullYear(), maxDate.getMonth(), 1)
    : null;
  const canGoNext = !maxMonthStart || nextMonthStart.getTime() <= maxMonthStart.getTime();

  const nextMonth = () => {
    if (!canGoNext) {
      return;
    }

    setDisplayMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
  };

  const handleSelectDate = (date: Date) => {
    if (isAfterDate(date, maxDate)) {
      return;
    }

    onChange(toDateString(date));
    setIsOpen(false);
  };

  return (
    <div ref={containerRef} className={cn("relative w-full sm:w-auto", className)}>
      <Button
        type="button"
        variant="outline"
        disabled={disabled}
        onClick={() => setIsOpen((prev) => !prev)}
        className="w-full min-w-[220px] justify-start border-zinc-600 bg-zinc-900 text-zinc-100 hover:bg-zinc-800"
      >
        <CalendarDays className="mr-2 size-4" />
        {formatDateLabel(value)}
      </Button>

      {isOpen ? (
        <div className="absolute left-0 z-50 mt-2 w-[280px] rounded-xl border border-zinc-700 bg-zinc-950 p-3 shadow-2xl">
          <div className="mb-3 flex items-center justify-between">
            <Button
              type="button"
              size="icon-sm"
              variant="ghost"
              onClick={prevMonth}
              className="text-zinc-200 hover:bg-zinc-800 hover:text-white"
            >
              <ChevronLeft className="size-4" />
            </Button>

            <p className="text-sm font-medium capitalize text-zinc-100">{monthLabel}</p>

            <Button
              type="button"
              size="icon-sm"
              variant="ghost"
              onClick={nextMonth}
              disabled={!canGoNext}
              className="text-zinc-200 hover:bg-zinc-800 hover:text-white"
            >
              <ChevronRight className="size-4" />
            </Button>
          </div>

          <div className="grid grid-cols-7 gap-1">
            {WEEK_DAYS.map((weekDay) => (
              <div key={weekDay} className="py-1 text-center text-xs font-medium text-zinc-400">
                {weekDay}
              </div>
            ))}
          </div>

          <div className="mt-1 grid grid-cols-7 gap-1">
            {cells.map((cell) => {
              const dateText = toDateString(cell.date);
              const isSelected = dateText === value;
              const isDisabledDate = isAfterDate(cell.date, maxDate);

              return (
                <button
                  key={dateText}
                  type="button"
                  onClick={() => handleSelectDate(cell.date)}
                  disabled={isDisabledDate}
                  className={cn(
                    "h-8 rounded-md text-sm transition",
                    cell.inCurrentMonth
                      ? "text-zinc-200 hover:bg-zinc-800"
                      : "text-zinc-500 hover:bg-zinc-900",
                    isSelected && "bg-emerald-500 text-white hover:bg-emerald-500",
                    isDisabledDate && "cursor-not-allowed text-zinc-600 hover:bg-transparent"
                  )}
                >
                  {cell.date.getDate()}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}
