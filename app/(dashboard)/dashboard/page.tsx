import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { executeQuery } from "@/lib/db";
import {
  FingerprintStatusChart,
  MonthlySummaryBarChart,
} from "@/components/dashboard/charts";

interface DailyAttendanceRow {
  EMPLOYEE_ID: number;
  FULL_NAME: string;
  CHECK_IN: string;
  AUTH_METHOD: string | null;
  STATUS: string | null;
  WORK_STATUS: string;
}

interface FingerprintStatusRow {
  REGISTRATION_STATUS: string;
  TOTAL: number;
}

interface MonthlySummaryRow {
  EMPLOYEE_ID: number;
  FULL_NAME: string;
  TOTAL_DAYS_WORKED: number;
}

export default async function DashboardPage() {
  const currentMonth = new Date().toLocaleString("en-US", {
    month: "2-digit",
    year: "numeric",
    timeZone: "Asia/Ho_Chi_Minh",
  });

  const currentWorkMonth = currentMonth.replace("/", "-");

  const [dailyResult, fingerprintResult, monthlyResult] = await Promise.all([
    executeQuery<DailyAttendanceRow>(
      `SELECT
         Employee_ID,
         Full_Name,
         Check_In,
         Auth_Method,
         Status,
         Work_Status
       FROM VW_Daily_Attendance_Dashboard
       ORDER BY Check_In DESC`
    ),
    executeQuery<FingerprintStatusRow>(
      `SELECT Registration_Status, COUNT(*) AS Total
       FROM VW_Fingerprint_Registration_Status
       GROUP BY Registration_Status`
    ),
    executeQuery<MonthlySummaryRow>(
      `SELECT Employee_ID, Full_Name, Total_Days_Worked
       FROM VW_Monthly_Work_Summary
       WHERE Work_Month = :work_month
       ORDER BY Total_Days_Worked DESC, Employee_ID ASC`,
      { work_month: currentWorkMonth }
    ),
  ]);

  const dailyRows = dailyResult.rows ?? [];
  const fingerprintRows = fingerprintResult.rows ?? [];
  const monthlyRows = monthlyResult.rows ?? [];

  const presentCount = dailyRows.length;
  const lateCount = dailyRows.filter((row) => row.STATUS === "Đi muộn").length;
  const stillInCount = dailyRows.filter((row) => row.WORK_STATUS === "Đang ở công ty").length;

  const fingerprintStatusData = fingerprintRows.map((row) => ({
    name: row.REGISTRATION_STATUS,
    value: Number(row.TOTAL),
  }));

  const monthlySummaryData = monthlyRows.map((row) => ({
    employeeId: row.EMPLOYEE_ID,
    fullName: row.FULL_NAME,
    totalDaysWorked: Number(row.TOTAL_DAYS_WORKED),
  }));

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight">Tổng quan Dashboard</h1>
        <p className="text-sm text-muted-foreground">
          Tổng quan dữ liệu chấm công và vân tay theo thời gian thực trong ngày.
        </p>
      </header>

      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Nhân viên đã chấm công hôm nay</CardDescription>
            <CardTitle className="text-3xl">{presentCount}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Đang ở công ty</CardDescription>
            <CardTitle className="text-3xl text-amber-600">{stillInCount}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Đi muộn</CardDescription>
            <CardTitle className="text-3xl text-red-600">{lateCount}</CardTitle>
          </CardHeader>
        </Card>
      </section>

      <section className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Dữ liệu thời gian thực</CardTitle>
            <CardDescription>Dữ liệu từ VW_Daily_Attendance_Dashboard</CardDescription>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b text-left">
                  <th className="px-2 py-2">ID</th>
                  <th className="px-2 py-2">Nhân viên</th>
                  <th className="px-2 py-2">Check In</th>
                  <th className="px-2 py-2">Phương thức</th>
                  <th className="px-2 py-2">Trạng thái</th>
                </tr>
              </thead>
              <tbody>
                {dailyRows.length === 0 ? (
                  <tr>
                    <td className="px-2 py-3 text-muted-foreground" colSpan={5}>
                      Chưa có dữ liệu hôm nay.
                    </td>
                  </tr>
                ) : (
                  dailyRows.slice(0, 10).map((row) => (
                    <tr key={`${row.EMPLOYEE_ID}-${row.CHECK_IN}`} className="border-b">
                      <td className="px-2 py-2">{row.EMPLOYEE_ID}</td>
                      <td className="px-2 py-2">{row.FULL_NAME}</td>
                      <td className="px-2 py-2">
                        {new Date(row.CHECK_IN).toLocaleTimeString("vi-VN", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </td>
                      <td className="px-2 py-2">{row.AUTH_METHOD || "-"}</td>
                      <td className="px-2 py-2">{row.WORK_STATUS}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Biểu đồ trạng thái vân tay</CardTitle>
            <CardDescription>VW_Fingerprint_Registration_Status</CardDescription>
          </CardHeader>
          <CardContent>
            <FingerprintStatusChart data={fingerprintStatusData} />
          </CardContent>
        </Card>
      </section>

      <Card>
        <CardHeader>
          <CardTitle>Tổng kết tháng</CardTitle>
          <CardDescription>
            Tổng số ngày làm theo nhân viên ({currentWorkMonth}) từ VW_Monthly_Work_Summary
          </CardDescription>
        </CardHeader>
        <CardContent>
          <MonthlySummaryBarChart data={monthlySummaryData} />
        </CardContent>
      </Card>
    </div>
  );
}
