import { NextRequest, NextResponse } from "next/server";
import { executeQuery } from "@/lib/db";

interface AttendanceRow {
  EMPLOYEE_ID: number;
  FULL_NAME: string;
  CHECK_IN: string;
  CHECK_OUT: string | null;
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
  TOTAL_HOURS_MONTH: number;
  TOTAL_LATE_DAYS: number;
}

async function getMonthlySummaryRows(targetDate: string): Promise<MonthlySummaryRow[]> {
  try {
    const result = await executeQuery<MonthlySummaryRow>(
      `SELECT
         Employee_ID,
         Full_Name,
         Total_Days_Worked,
         Total_Hours_Month,
         Total_Late_Days
       FROM VW_Monthly_Work_Summary
       WHERE Work_Month = TO_CHAR(TO_DATE(:target_date, 'YYYY-MM-DD'), 'MM-YYYY')
       ORDER BY Total_Days_Worked DESC, Employee_ID ASC
       FETCH FIRST 12 ROWS ONLY`,
      { target_date: targetDate }
    );

    return result.rows ?? [];
  } catch (error) {
    console.warn("[API /dashboard/attendance] Fallback monthly query:", error);

    const fallbackResult = await executeQuery<MonthlySummaryRow>(
      `SELECT
         Employee_ID,
         Full_Name,
         Total_Days_Worked,
         0 AS Total_Hours_Month,
         0 AS Total_Late_Days
       FROM VW_Monthly_Work_Summary
       WHERE Work_Month = TO_CHAR(TO_DATE(:target_date, 'YYYY-MM-DD'), 'MM-YYYY')
       ORDER BY Total_Days_Worked DESC, Employee_ID ASC
       FETCH FIRST 12 ROWS ONLY`,
      { target_date: targetDate }
    );

    return fallbackResult.rows ?? [];
  }
}

function getTodayInVietnam(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function isValidDate(date: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(date);
}

export async function GET(request: NextRequest) {
  try {
    const url = new URL(request.url);
    const rawDate = url.searchParams.get("date")?.trim() ?? "";

    const today = getTodayInVietnam();
    const selectedDate = rawDate || today;

    if (!isValidDate(selectedDate)) {
      return NextResponse.json(
        { success: false, message: "Tham số date không hợp lệ. Định dạng đúng: YYYY-MM-DD." },
        { status: 400 }
      );
    }

    const isToday = selectedDate === today;

    const dailyPromise = isToday
      ? executeQuery<AttendanceRow>(
          `SELECT
             v.Employee_ID,
             v.Full_Name,
             v.Check_In,
             a.Check_Out,
             v.Auth_Method,
             v.Status,
             v.Work_Status
           FROM VW_Daily_Attendance_Dashboard v
           LEFT JOIN Attendance a
             ON a.Employee_ID = v.Employee_ID
            AND TRUNC(a.Work_Date) = TRUNC(SYSDATE)
           ORDER BY v.Check_In DESC`
        )
      : executeQuery<AttendanceRow>(
          `SELECT
             a.Employee_ID,
             e.Full_Name,
             a.Check_In,
             a.Check_Out,
             a.Auth_Method,
             a.Status,
             CASE WHEN a.Check_Out IS NULL THEN 'Đang ở công ty' ELSE 'Đã về' END AS Work_Status
           FROM Attendance a
           JOIN Employees e ON e.Employee_ID = a.Employee_ID
           WHERE TRUNC(a.Work_Date) = TO_DATE(:target_date, 'YYYY-MM-DD')
           ORDER BY a.Check_In DESC`,
          { target_date: selectedDate }
        );

    const [dailyResult, fingerprintResult, monthlyRows] = await Promise.all([
      dailyPromise,
      executeQuery<FingerprintStatusRow>(
        `SELECT Registration_Status, COUNT(*) AS Total
         FROM VW_Fingerprint_Registration_Status
         GROUP BY Registration_Status`
      ),
      getMonthlySummaryRows(selectedDate),
    ]);

    const dailyRows: AttendanceRow[] = dailyResult.rows ?? [];
    const fingerprintRows: FingerprintStatusRow[] = fingerprintResult.rows ?? [];

    const totalPresent = dailyRows.length;
    const totalStillIn = dailyRows.filter((r) => r.WORK_STATUS === "Đang ở công ty").length;
    const totalLeft = dailyRows.filter((r) => r.WORK_STATUS === "Đã về").length;
    const totalLate = dailyRows.filter((r) => (r.STATUS ?? "").includes("muộn")).length;
    const totalOnTime = totalPresent - totalLate;
    const totalFingerprint = dailyRows.filter((r) => r.AUTH_METHOD === "FINGERPRINT").length;
    const totalPassword = dailyRows.filter((r) => r.AUTH_METHOD === "PASSWORD").length;

    const [year, month] = selectedDate.split("-");

    return NextResponse.json({
      success: true,
      selected_date: selectedDate,
      is_today: isToday,
      monthly_label: `${month}/${year}`,
      summary: {
        total_present: totalPresent,
        total_still_in: totalStillIn,
        total_left: totalLeft,
        total_late: totalLate,
        total_on_time: totalOnTime,
        auth_methods: {
          fingerprint: totalFingerprint,
          password: totalPassword,
        },
      },
      charts: {
        fingerprint_status: fingerprintRows.map((row) => ({
          name: row.REGISTRATION_STATUS,
          value: Number(row.TOTAL ?? 0),
        })),
        monthly_summary: monthlyRows.map((row) => ({
          employee_id: row.EMPLOYEE_ID,
          full_name: row.FULL_NAME,
          total_days_worked: Number(row.TOTAL_DAYS_WORKED ?? 0),
          total_hours_month: Number(row.TOTAL_HOURS_MONTH ?? 0),
          total_late_days: Number(row.TOTAL_LATE_DAYS ?? 0),
        })),
      },
      data: dailyRows,
    });
  } catch (error) {
    console.error("[API /dashboard/attendance] Lỗi:", error);
    const oraError = error as { message?: string };

    return NextResponse.json(
      { success: false, message: "Lỗi truy vấn dashboard.", error: oraError.message },
      { status: 500 }
    );
  }
}
