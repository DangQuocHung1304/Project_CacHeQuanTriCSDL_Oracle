import { NextRequest, NextResponse } from "next/server";
import oracledb from "oracledb";

import { getRoleFromRequest, hasAllowedRole } from "@/lib/api-auth";
import { executeProcedure, executeQuery } from "@/lib/db";

interface CheckInOutBody {
  employee_id?: number;
  shift_id?: number;
  auth_method?: "PASSWORD" | "FINGERPRINT";
}

interface AttendanceRow {
  ATTENDANCE_ID: number;
  CHECK_IN: string;
  CHECK_OUT: string | null;
  STATUS: string | null;
  AUTH_METHOD: string | null;
}

function isPositiveInt(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value > 0;
}

export async function POST(request: NextRequest) {
  try {
    const role = getRoleFromRequest(request);
    if (!hasAllowedRole(role, ["ADMIN", "KIOSK"])) {
      return NextResponse.json(
        { success: false, message: "API này chỉ cho KIOSK hoặc ADMIN." },
        { status: 403 }
      );
    }

    const body = (await request.json()) as CheckInOutBody;
    const employeeId = Number(body.employee_id);
    const shiftId = Number(body.shift_id);
    const authMethod = body.auth_method;

    if (!isPositiveInt(employeeId) || !isPositiveInt(shiftId) || !authMethod) {
      return NextResponse.json(
        {
          success: false,
          message: "Thiếu hoặc sai dữ liệu: employee_id, shift_id, auth_method.",
        },
        { status: 400 }
      );
    }

    if (!["PASSWORD", "FINGERPRINT"].includes(authMethod)) {
      return NextResponse.json(
        {
          success: false,
          message: "auth_method không hợp lệ. Chỉ chấp nhận PASSWORD hoặc FINGERPRINT.",
        },
        { status: 400 }
      );
    }

    await executeProcedure("SP_CheckIn_Out", {
      p_employee_id: { val: employeeId, type: oracledb.NUMBER, dir: oracledb.BIND_IN },
      p_shift_id: { val: shiftId, type: oracledb.NUMBER, dir: oracledb.BIND_IN },
      p_auth_method: { val: authMethod, type: oracledb.STRING, dir: oracledb.BIND_IN },
    });

    const attendanceResult = await executeQuery<AttendanceRow>(
      `SELECT Attendance_ID, Check_In, Check_Out, Status, Auth_Method
       FROM Attendance
       WHERE Employee_ID = :employee_id
         AND Work_Date = TRUNC(SYSDATE)
       ORDER BY Attendance_ID DESC
       FETCH FIRST 1 ROWS ONLY`,
      { employee_id: employeeId }
    );

    const record = attendanceResult.rows?.[0] ?? null;
    const action = record?.CHECK_OUT ? "CHECK_OUT" : "CHECK_IN";

    return NextResponse.json({
      success: true,
      message:
        action === "CHECK_IN"
          ? `Check-in thành công cho nhân viên ${employeeId}.`
          : `Check-out thành công cho nhân viên ${employeeId}.`,
      data: {
        action,
        attendance_id: record?.ATTENDANCE_ID ?? null,
        check_in: record?.CHECK_IN ?? null,
        check_out: record?.CHECK_OUT ?? null,
        status: record?.STATUS ?? null,
        auth_method: record?.AUTH_METHOD ?? authMethod,
      },
    });
  } catch (error) {
    console.error("[API /kiosk/check-in-out] Lỗi:", error);
    const oraError = error as { errorNum?: number; message?: string };

    if (oraError.errorNum === 1) {
      return NextResponse.json(
        { success: false, message: "Nhân viên đã chấm công đầy đủ trong ngày hôm nay." },
        { status: 409 }
      );
    }

    if (oraError.errorNum === 2291) {
      return NextResponse.json(
        { success: false, message: "Employee_ID hoặc Shift_ID không tồn tại trong hệ thống." },
        { status: 404 }
      );
    }

    return NextResponse.json(
      {
        success: false,
        message: "Lỗi hệ thống khi xử lý chấm công tại kiosk.",
        error: oraError.message,
      },
      { status: 500 }
    );
  }
}
