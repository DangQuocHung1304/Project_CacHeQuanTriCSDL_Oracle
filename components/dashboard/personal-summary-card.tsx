"use client";

import { useMemo, useState } from "react";
import { CalendarRange, Loader2, UserRound } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SkeletonCard } from "@/components/dashboard/skeleton-card";

interface SummaryApiResponse {
  success: boolean;
  message?: string;
  data?: {
    totalHours: number;
    daysWorked: number;
  };
}

function currentMonthAndYear() {
  const now = new Date();
  return {
    month: String(now.getMonth() + 1),
    year: String(now.getFullYear()),
  };
}

export function PersonalSummaryCard() {
  const now = useMemo(() => currentMonthAndYear(), []);

  const [employeeId, setEmployeeId] = useState("");
  const [month, setMonth] = useState(now.month);
  const [year, setYear] = useState(now.year);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ totalHours: number; daysWorked: number } | null>(null);

  async function fetchSummary() {
    const emp = Number(employeeId);
    const m = Number(month);
    const y = Number(year);

    if (!Number.isInteger(emp) || emp <= 0) {
      toast.error("Employee ID phải là số nguyên dương.");
      return;
    }

    if (!Number.isInteger(m) || m < 1 || m > 12) {
      toast.error("Tháng phải trong khoảng 1 đến 12.");
      return;
    }

    if (!Number.isInteger(y) || y < 2000 || y > 2100) {
      toast.error("Năm không hợp lệ.");
      return;
    }

    setLoading(true);
    setResult(null);

    try {
      const response = await fetch(`/api/dashboard/personal-summary?emp_id=${emp}&month=${m}&year=${y}`, {
        cache: "no-store",
      });
      const payload = (await response.json()) as SummaryApiResponse;

      if (!response.ok || !payload.success || !payload.data) {
        throw new Error(payload.message || "Không lấy được thống kê cá nhân.");
      }

      setResult({
        totalHours: Number(payload.data.totalHours ?? 0),
        daysWorked: Number(payload.data.daysWorked ?? 0),
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Không thể kết nối đến API summary.";
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return <SkeletonCard />;
  }

  return (
    <Card className="border-emerald-200/70 bg-gradient-to-br from-white via-emerald-50/30 to-emerald-100/40 shadow-sm">
      <CardHeader>
        <CardTitle className="text-emerald-800">Thống kê cá nhân</CardTitle>
        <CardDescription>
          Dữ liệu từ SP_Monthly_Salary_Summary gồm tổng giờ công và số ngày làm việc.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="space-y-1.5 sm:col-span-1">
            <Label htmlFor="summary-emp-id">Employee ID</Label>
            <div className="relative">
              <UserRound className="pointer-events-none absolute left-2 top-1/2 size-4 -translate-y-1/2 text-emerald-700" />
              <Input
                id="summary-emp-id"
                inputMode="numeric"
                value={employeeId}
                onChange={(event) => setEmployeeId(event.target.value.replace(/\D/g, ""))}
                className="border-emerald-200 pl-8 focus-visible:border-emerald-500 focus-visible:ring-emerald-500/30"
                placeholder="1001"
              />
            </div>
          </div>

          <div className="space-y-1.5 sm:col-span-1">
            <Label htmlFor="summary-month">Tháng</Label>
            <Input
              id="summary-month"
              inputMode="numeric"
              value={month}
              onChange={(event) => setMonth(event.target.value.replace(/\D/g, ""))}
              className="border-emerald-200 focus-visible:border-emerald-500 focus-visible:ring-emerald-500/30"
              placeholder="1-12"
            />
          </div>

          <div className="space-y-1.5 sm:col-span-1">
            <Label htmlFor="summary-year">Năm</Label>
            <Input
              id="summary-year"
              inputMode="numeric"
              value={year}
              onChange={(event) => setYear(event.target.value.replace(/\D/g, ""))}
              className="border-emerald-200 focus-visible:border-emerald-500 focus-visible:ring-emerald-500/30"
              placeholder="2026"
            />
          </div>
        </div>

        <Button type="button" onClick={fetchSummary} disabled={loading} className="w-full bg-emerald-600 text-white hover:bg-emerald-700">
          {loading ? <Loader2 className="size-4 animate-spin" /> : <CalendarRange className="size-4" />}
          Lấy thống kê công tháng
        </Button>

        {result ? (
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-emerald-200 bg-white/90 p-3 text-center">
              <p className="text-xs uppercase tracking-wide text-emerald-700">Tổng giờ công</p>
              <p className="mt-1 text-2xl font-semibold text-emerald-900">{result.totalHours}</p>
            </div>
            <div className="rounded-xl border border-emerald-200 bg-white/90 p-3 text-center">
              <p className="text-xs uppercase tracking-wide text-emerald-700">Số ngày làm</p>
              <p className="mt-1 text-2xl font-semibold text-emerald-900">{result.daysWorked}</p>
            </div>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
