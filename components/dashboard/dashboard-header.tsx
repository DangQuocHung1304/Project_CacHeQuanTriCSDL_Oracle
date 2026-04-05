"use client";

import { CalendarDays, RotateCcw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DatePickerCalendar } from "@/components/dashboard/date-picker-calendar";

interface DashboardHeaderProps {
  selectedDate: string;
  todayDate: string;
  showDateFilter: boolean;
  onToggleDateFilter: () => void;
  onDateChange: (nextDate: string) => void;
  onResetToday: () => void;
  isLoading: boolean;
}

function formatDateLabel(dateValue: string): string {
  const parsed = new Date(`${dateValue}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) {
    return dateValue;
  }

  return parsed.toLocaleDateString("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    weekday: "long",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

export function DashboardHeader({
  selectedDate,
  todayDate,
  showDateFilter,
  onToggleDateFilter,
  onDateChange,
  onResetToday,
  isLoading,
}: DashboardHeaderProps) {
  const isHistoryMode = selectedDate !== todayDate;

  return (
    <section className="rounded-2xl border bg-gradient-to-r from-zinc-950 via-zinc-900 to-zinc-800 p-5 text-zinc-100 shadow-lg">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Dashboard chấm công</h1>
          <p className="mt-1 text-sm text-zinc-300">
            Theo dõi trạng thái nhân sự theo thời gian thực và truy vấn dữ liệu lịch sử.
          </p>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Badge className="bg-emerald-500/20 text-emerald-200 hover:bg-emerald-500/20">
              {isHistoryMode ? "Đang xem lịch sử" : "Dữ liệu hôm nay"}
            </Badge>
            <Badge variant="outline" className="border-zinc-600 text-zinc-200">
              {formatDateLabel(selectedDate)}
            </Badge>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            onClick={onToggleDateFilter}
            disabled={isLoading}
            className="bg-zinc-100 text-zinc-900 hover:bg-white"
          >
            <CalendarDays className="size-4" />
            Truy vấn ngày trước
          </Button>

          {isHistoryMode ? (
            <Button type="button" variant="outline" onClick={onResetToday} disabled={isLoading}>
              <RotateCcw className="size-4" />
              Về hôm nay
            </Button>
          ) : null}
        </div>
      </div>

      {showDateFilter ? (
        <div className="mt-4 rounded-xl border border-zinc-700/80 bg-zinc-950/60 p-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="w-full sm:w-auto">
              <p className="mb-1 text-xs font-medium text-zinc-300">
                Chọn ngày cần truy vấn
              </p>
              <DatePickerCalendar
                value={selectedDate}
                max={todayDate}
                disabled={isLoading}
                onChange={onDateChange}
              />
            </div>

            <p className="text-xs text-zinc-400 sm:mt-5">
              Chọn một ngày bất kỳ để cập nhật thẻ thống kê và bảng dữ liệu ngay lập tức.
            </p>
          </div>
        </div>
      ) : null}
    </section>
  );
}
