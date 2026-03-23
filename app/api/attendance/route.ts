import { NextRequest, NextResponse } from "next/server";
import oracledb from "oracledb";
import bcrypt from "bcrypt";
import { executeQuery, executeProcedure } from "@/lib/db";

interface AttendanceRequest {
  employee_id: number;
  pin_code?: string;
  finger_data?: string;
  shift_id: number;
  auth_method: "PASSWORD" | "FINGERPRINT";
}

interface EmployeeRow {
  PIN_HASH: string | null;
}

export async function POST(request: NextRequest) {
  try {
    const body: AttendanceRequest = await request.json();
    const { employee_id, pin_code, finger_data, shift_id, auth_method } = body;

    if (!employee_id || !shift_id || !auth_method) {
      return NextResponse.json(
        { success: false, message: "Thiếu thông tin bắt buộc: employee_id, shift_id, auth_method." },
        { status: 400 }
      );
    }

    if (!["PASSWORD", "FINGERPRINT"].includes(auth_method)) {
      return NextResponse.json(
        { success: false, message: "auth_method không hợp lệ. Chỉ chấp nhận: PASSWORD hoặc FINGERPRINT." },
        { status: 400 }
      );
    }

    if (auth_method === "PASSWORD") {
      if (!pin_code) {
        return NextResponse.json(
          { success: false, message: "Phương thức PASSWORD yêu cầu trường pin_code." },
          { status: 400 }
        );
      }

      const result = await executeQuery<EmployeeRow>(
        `SELECT PIN_Hash FROM Employees WHERE Employee_ID = :emp_id`,
        { emp_id: employee_id }
      );

      const rows = result.rows;
      if (!rows || rows.length === 0) {
        return NextResponse.json(
          { success: false, message: "Không tìm thấy nhân viên với ID: " + employee_id },
          { status: 404 }
        );
      }

      const pinHash = rows[0].PIN_HASH;
      if (!pinHash) {
        return NextResponse.json(
          { success: false, message: "Nhân viên chưa thiết lập mã PIN." },
          { status: 403 }
        );
      }

      const isMatch = await bcrypt.compare(pin_code, pinHash);
      if (!isMatch) {
        return NextResponse.json(
          { success: false, message: "Mã PIN không chính xác." },
          { status: 401 }
        );
      }
    } else if (auth_method === "FINGERPRINT") {
      if (!finger_data) {
        return NextResponse.json(
          { success: false, message: "Phương thức FINGERPRINT yêu cầu trường finger_data." },
          { status: 400 }
        );
      }
    }

    await executeProcedure("SP_CheckIn_Out", {
      p_employee_id: { val: employee_id, type: oracledb.NUMBER, dir: oracledb.BIND_IN },
      p_shift_id:    { val: shift_id,    type: oracledb.NUMBER, dir: oracledb.BIND_IN },
      p_auth_method: { val: auth_method, type: oracledb.STRING, dir: oracledb.BIND_IN },
    });

    const attendanceResult = await executeQuery<{
      ATTENDANCE_ID: number;
      CHECK_IN: string;
      CHECK_OUT: string | null;
      STATUS: string | null;
      AUTH_METHOD: string;
    }>(
      `SELECT Attendance_ID, Check_In, Check_Out, Status, Auth_Method
       FROM Attendance
       WHERE Employee_ID = :emp_id AND Work_Date = TRUNC(SYSDATE)`,
      { emp_id: employee_id }
    );

    const record = attendanceResult.rows?.[0];
    const action = record?.CHECK_OUT ? "CHECK_OUT" : "CHECK_IN";

    return NextResponse.json({
      success: true,
      message: action === "CHECK_IN"
        ? `Check-in thành công cho nhân viên ${employee_id}.`
        : `Check-out thành công cho nhân viên ${employee_id}.`,
      data: {
        action,
        attendance_id: record?.ATTENDANCE_ID,
        check_in: record?.CHECK_IN,
        check_out: record?.CHECK_OUT,
        status: record?.STATUS,
        auth_method: record?.AUTH_METHOD,
      },
    });
  } catch (error) {
    console.error("[API /attendance] Lỗi:", error);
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
      { success: false, message: "Lỗi hệ thống khi xử lý chấm công.", error: oraError.message },
      { status: 500 }
    );
  }
}
