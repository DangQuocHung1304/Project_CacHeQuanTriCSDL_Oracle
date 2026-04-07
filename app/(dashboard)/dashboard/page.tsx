"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { DashboardHeader } from "@/components/dashboard/dashboard-header";
import { StatsCards } from "@/components/dashboard/stats-cards";
import { QuickAttendanceForm } from "@/components/dashboard/quick-attendance-form";
import { PersonalSummaryCard } from "@/components/dashboard/personal-summary-card";
import {
  AttendanceRealtimeTable,
  type DashboardAttendanceRow,
} from "@/components/dashboard/attendance-realtime-table";
import {
  FingerprintStatusChart,
  MonthlySummaryBarChart,
  type FingerprintStatusDataPoint,
  type MonthlySummaryDataPoint,
} from "@/components/dashboard/charts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

interface DashboardApiResponse {
  success: boolean;
  selected_date: string;
  is_today: boolean;
  monthly_label: string;
  summary: {
    total_present: number;
    total_still_in: number;
    total_left: number;
    total_late: number;
    total_on_time: number;
    auth_methods: {
      fingerprint: number;
      password: number;
    };
  };
  charts: {
    fingerprint_status: FingerprintStatusDataPoint[];
    monthly_summary: Array<{
      employee_id: number;
      full_name: string;
      total_days_worked: number;
      total_hours_month: number;
      total_late_days: number;
    }>;
  };
  data: DashboardAttendanceRow[];
  message?: string;
}

function getTodayInVietnam(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function emptySummary() {
  return {
    total_present: 0,
    total_still_in: 0,
    total_left: 0,
    total_late: 0,
    total_on_time: 0,
    auth_methods: {
      fingerprint: 0,
      password: 0,
    },
  };
}

export default function DashboardPage() {
  const todayDate = useMemo(() => getTodayInVietnam(), []);
  const [selectedDate, setSelectedDate] = useState<string>(todayDate);
  const [showDateFilter, setShowDateFilter] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [dashboardData, setDashboardData] = useState<DashboardApiResponse | null>(null);

  const fetchDashboardData = useCallback(async (date: string, silent = false) => {
    if (!silent) {
      setIsLoading(true);
    }

    try {
      const response = await fetch(`/api/dashboard/attendance?date=${date}`, {
        method: "GET",
        cache: "no-store",
      });

      const payload = (await response.json()) as DashboardApiResponse;

      if (!response.ok || !payload.success) {
        throw new Error(payload.message || "Không thể tải dữ liệu dashboard.");
      }

      setDashboardData(payload);
      setErrorMessage(null);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Đã có lỗi xảy ra khi truy vấn dữ liệu dashboard.";

      setErrorMessage(message);
      if (!silent) {
        toast.error(message);
      }
    } finally {
      if (!silent) {
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    void fetchDashboardData(selectedDate);
  }, [fetchDashboardData, selectedDate]);

  useEffect(() => {
    if (selectedDate !== todayDate) {
      return;
    }

    const intervalId = setInterval(() => {
      void fetchDashboardData(selectedDate, true);
    }, 30000);

    return () => {
      clearInterval(intervalId);
    };
  }, [fetchDashboardData, selectedDate, todayDate]);

  const summary = dashboardData?.summary ?? emptySummary();

  const fingerprintData = dashboardData?.charts.fingerprint_status ?? [];

  const monthlyData: MonthlySummaryDataPoint[] =
    dashboardData?.charts.monthly_summary.map((item) => ({
      employee_id: item.employee_id,
      fullName: item.full_name,
      totalDaysWorked: item.total_days_worked,
      totalLateDays: item.total_late_days,
    })) ?? [];

  const attendanceRows = dashboardData?.data ?? [];

  const handleDateChange = (nextDate: string) => {
    if (!nextDate) {
      return;
    }

    // YYYY-MM-DD cho phép so sánh chuỗi trực tiếp.
    setSelectedDate(nextDate > todayDate ? todayDate : nextDate);
  };

  return (
    <div className="space-y-6">
      <DashboardHeader
        selectedDate={selectedDate}
        todayDate={todayDate}
        showDateFilter={showDateFilter}
        onToggleDateFilter={() => setShowDateFilter((prev) => !prev)}
        onDateChange={handleDateChange}
        onResetToday={() => setSelectedDate(todayDate)}
        isLoading={isLoading}
      />

      <StatsCards summary={summary} />

      <section className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <QuickAttendanceForm />
        <PersonalSummaryCard />
      </section>

      <section className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Card className="min-w-0 xl:col-span-2">
          <CardHeader>
            <CardTitle>Dữ liệu thời gian thực</CardTitle>
            <CardDescription>
              Dữ liệu lấy từ VW_Daily_Attendance_Dashboard (hôm nay) hoặc bảng Attendance theo ngày truy vấn.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <AttendanceRealtimeTable rows={attendanceRows} isLoading={isLoading} />
            {!isLoading && !dashboardData && errorMessage ? (
              <p className="mt-3 text-sm text-rose-600">Không tải được dữ liệu: {errorMessage}</p>
            ) : null}
          </CardContent>
        </Card>

        <Card className="min-w-0">
          <CardHeader>
            <CardTitle>Trạng thái vân tay</CardTitle>
            <CardDescription>VW_Fingerprint_Registration_Status</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading && !dashboardData ? (
              <Skeleton className="h-72 w-full" />
            ) : !dashboardData ? (
              <div className="flex h-72 items-center justify-center rounded-lg border border-dashed text-sm text-muted-foreground">
                Chưa có dữ liệu biểu đồ.
              </div>
            ) : (
              <FingerprintStatusChart data={fingerprintData} />
            )}
          </CardContent>
        </Card>
      </section>

      <Card className="min-w-0">
        <CardHeader>
          <CardTitle>Tổng kết tháng</CardTitle>
          <CardDescription>
            VW_Monthly_Work_Summary cho tháng {dashboardData?.monthly_label ?? "--/----"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading && !dashboardData ? (
            <Skeleton className="h-80 w-full" />
          ) : !dashboardData ? (
            <div className="flex h-80 items-center justify-center rounded-lg border border-dashed text-sm text-muted-foreground">
              Chưa có dữ liệu biểu đồ.
            </div>
          ) : (
            <MonthlySummaryBarChart data={monthlyData} />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
