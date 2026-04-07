"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";

interface SalaryPoint {
  departmentName: string;
  expected: number;
  actual: number;
  savedFromLeave: number;
}

interface SalaryApiResponse {
  success: boolean;
  month: number;
  year: number;
  data: SalaryPoint[];
  message?: string;
}

function getCurrentMonthYear() {
  const now = new Date();
  return {
    month: String(now.getMonth() + 1),
    year: String(now.getFullYear()),
  };
}

function formatCurrency(value: number): string {
  return `${new Intl.NumberFormat("vi-VN", {
    maximumFractionDigits: 0,
  }).format(value)}đ`;
}

export function SalaryComparisonChart() {
  const init = useMemo(() => getCurrentMonthYear(), []);
  const [month, setMonth] = useState(init.month);
  const [year, setYear] = useState(init.year);
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<SalaryPoint[]>([]);

  const kpis = useMemo(() => {
    const totalExpected = data.reduce((sum: number, item: SalaryPoint) => sum + item.expected, 0);
    const totalActual = data.reduce((sum: number, item: SalaryPoint) => sum + item.actual, 0);
    const savingRate = totalExpected > 0 ? (1 - totalActual / totalExpected) * 100 : 0;

    return {
      totalExpected,
      totalActual,
      savingRate,
    };
  }, [data]);

  const loadData = useCallback(async () => {
    const m = Number(month);
    const y = Number(year);

    if (!Number.isInteger(m) || m < 1 || m > 12) {
      toast.error("Tháng phải trong khoảng 1-12.");
      return;
    }

    if (!Number.isInteger(y) || y < 2000 || y > 2100) {
      toast.error("Năm không hợp lệ (2000-2100).");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(`/api/admin/salary-chart?month=${m}&year=${y}`, {
        cache: "no-store",
      });
      const payload = (await response.json()) as SalaryApiResponse;

      if (!response.ok || !payload.success) {
        throw new Error(payload.message || "Không tải được dữ liệu quỹ lương.");
      }

      setData(payload.data ?? []);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Lỗi kết nối API salary chart.";
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, [month, year]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  return (
    <Card className="border-emerald-200/80 bg-gradient-to-br from-white to-emerald-50/40 shadow-sm">
      <CardHeader>
        <CardTitle className="text-emerald-900">Biểu đồ Quỹ lương theo phòng ban</CardTitle>
        <CardDescription>
          So sánh Lương dự kiến (Expected), Lương thực tế (Actual) và tiền tiết kiệm từ nghỉ không lương.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-emerald-200 bg-white/90 p-3">
            <p className="text-xs uppercase tracking-wide text-emerald-700">Tổng lương dự kiến</p>
            <p className="mt-1 text-lg font-semibold text-emerald-900">{formatCurrency(kpis.totalExpected)}</p>
          </div>
          <div className="rounded-xl border border-emerald-200 bg-white/90 p-3">
            <p className="text-xs uppercase tracking-wide text-emerald-700">Tổng lương thực trả</p>
            <p className="mt-1 text-lg font-semibold text-emerald-900">{formatCurrency(kpis.totalActual)}</p>
          </div>
          <div className="rounded-xl border border-emerald-200 bg-white/90 p-3">
            <p className="text-xs uppercase tracking-wide text-emerald-700">Tỷ lệ tiết kiệm</p>
            <p className="mt-1 text-lg font-semibold text-emerald-900">{kpis.savingRate.toFixed(2)}%</p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
          <div className="space-y-1.5">
            <Label htmlFor="salary-month">Tháng</Label>
            <Input
              id="salary-month"
              value={month}
              inputMode="numeric"
              onChange={(event: { target: { value: string } }) =>
                setMonth(event.target.value.replace(/\D/g, ""))
              }
              className="border-emerald-200 focus-visible:border-emerald-500 focus-visible:ring-emerald-500/30"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="salary-year">Năm</Label>
            <Input
              id="salary-year"
              value={year}
              inputMode="numeric"
              onChange={(event: { target: { value: string } }) =>
                setYear(event.target.value.replace(/\D/g, ""))
              }
              className="border-emerald-200 focus-visible:border-emerald-500 focus-visible:ring-emerald-500/30"
            />
          </div>

          <div className="flex items-end md:col-span-2">
            <Button type="button" onClick={loadData} disabled={loading} className="w-full bg-emerald-600 text-white hover:bg-emerald-700">
              Tải dữ liệu biểu đồ quỹ lương
            </Button>
          </div>
        </div>

        {loading ? (
          <Skeleton className="h-[360px] w-full" />
        ) : data.length === 0 ? (
          <div className="rounded-lg border border-dashed border-emerald-200 bg-white/70 py-12 text-center text-sm text-muted-foreground">
            Chưa có dữ liệu payroll cho kỳ đã chọn.
          </div>
        ) : (
          <div className="h-[360px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 24 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="departmentName" angle={-18} textAnchor="end" height={60} interval={0} />
                <YAxis tickFormatter={(value: unknown) => `${Math.round(Number(value) / 1000000)}M`} />
                <Tooltip
                  formatter={(value: unknown, name: unknown) => [formatCurrency(Number(value)), String(name)]}
                  labelFormatter={(label) => `Phòng ban: ${String(label)}`}
                  contentStyle={{ borderRadius: 10, borderColor: "#a7f3d0" }}
                />
                <Legend />
                <Bar name="Expected" dataKey="expected" stackId="salary" fill="#34d399" radius={[4, 4, 0, 0]} />
                <Bar name="Actual" dataKey="actual" stackId="salary" fill="#059669" radius={[4, 4, 0, 0]} />
                <Bar name="Saved from Leave" dataKey="savedFromLeave" stackId="salary" fill="#99f6e4" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
