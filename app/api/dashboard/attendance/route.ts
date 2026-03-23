import { NextResponse } from "next/server";
import { executeQuery } from "@/lib/db";

// Kiểu dữ liệu khớp với View VW_Daily_Attendance_Dashboard
interface AttendanceRow {
  EMPLOYEE_ID: number;
  FULL_NAME: string;
  CHECK_IN: string;
  AUTH_METHOD: string | null;
  STATUS: string | null;       // "Đúng giờ" | "Đi muộn"
  WORK_STATUS: string;          // "Đang ở công ty" | "Đã về"
}

export async function GET() {
  try {
    // View đã lọc sẵn WHERE Work_Date = TRUNC(SYSDATE)
    const result = await executeQuery<AttendanceRow>(
      `SELECT * FROM VW_Daily_Attendance_Dashboard ORDER BY Check_In DESC`
    );

    const rows: AttendanceRow[] = result.rows ?? [];

    // Tính toán số liệu tổng hợp cho Frontend
    const totalPresent = rows.length;
    const totalStillIn = rows.filter((r) => r.WORK_STATUS === "Đang ở công ty").length;
    const totalLeft = rows.filter((r) => r.WORK_STATUS === "Đã về").length;
    const totalLate = rows.filter((r) => r.STATUS === "Đi muộn").length;
    const totalOnTime = rows.filter((r) => r.STATUS === "Đúng giờ").length;
    const totalFingerprint = rows.filter((r) => r.AUTH_METHOD === "FINGERPRINT").length;
    const totalPassword = rows.filter((r) => r.AUTH_METHOD === "PASSWORD").length;

    return NextResponse.json({
      success: true,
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
      data: rows,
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
