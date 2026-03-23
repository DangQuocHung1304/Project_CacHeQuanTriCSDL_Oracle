import { createHash } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import oracledb from "oracledb";

import { executeProcedure, executeQuery } from "@/lib/db";
import { parseSessionCookie, SESSION_COOKIE_NAME } from "@/lib/auth";

interface ScanBody {
  employee_id?: number;
  pin?: string;
  id_hash?: string;
  action?: "ENROLL" | "CHECK_IN_OUT";
  fingerprint_data?: string;
}

interface ShiftRow {
  SHIFT_ID: number;
}

function makeExpectedHash(employeeId: number, pin: string): string {
  const salt = process.env.EMPLOYEE_SCAN_SALT || "scan-secret";
  return createHash("sha256").update(`${employeeId}:${pin}:${salt}`).digest("hex");
}

async function resolveShiftId(employeeId: number): Promise<number> {
  const todayShift = await executeQuery<ShiftRow>(
    `SELECT Shift_ID
     FROM Attendance
     WHERE Employee_ID = :employee_id
       AND Work_Date = TRUNC(SYSDATE)
     FETCH FIRST 1 ROWS ONLY`,
    { employee_id: employeeId }
  );

  if (todayShift.rows?.[0]?.SHIFT_ID) {
    return Number(todayShift.rows[0].SHIFT_ID);
  }

  const fallbackShift = await executeQuery<ShiftRow>(
    `SELECT Shift_ID FROM Shifts ORDER BY Shift_ID FETCH FIRST 1 ROWS ONLY`
  );

  return Number(fallbackShift.rows?.[0]?.SHIFT_ID ?? 1);
}

export async function POST(request: NextRequest) {
  try {
    const session = parseSessionCookie(request.cookies.get(SESSION_COOKIE_NAME)?.value);
    if (!session || session.role !== "EMPLOYEE") {
      return NextResponse.json(
        { success: false, message: "Phien dang nhap khong hop le." },
        { status: 401 }
      );
    }

    const body = (await request.json()) as ScanBody;
    const employeeId = Number(body.employee_id);

    if (!employeeId || employeeId !== session.employeeId) {
      return NextResponse.json(
        { success: false, message: "Employee ID khong hop le voi tai khoan hien tai." },
        { status: 403 }
      );
    }

    if (!body.pin || !body.id_hash || !body.action) {
      return NextResponse.json(
        { success: false, message: "Thieu thong tin xac thuc mo phong." },
        { status: 400 }
      );
    }

    const expectedHash = makeExpectedHash(employeeId, body.pin);
    if (expectedHash !== body.id_hash) {
      return NextResponse.json(
        { success: false, message: "Xac thuc mo phong that bai (PIN + ID hash)." },
        { status: 401 }
      );
    }

    const fingerprintData = body.fingerprint_data
      ? Buffer.from(body.fingerprint_data, "base64")
      : Buffer.from(`fingerprint_mobile_${employeeId}_${Date.now()}`);

    if (body.action === "ENROLL") {
      await executeProcedure("SP_Secure_Enroll_Fingerprint", {
        p_emp_id: { val: employeeId, type: oracledb.NUMBER, dir: oracledb.BIND_IN },
        p_raw_data: { val: fingerprintData, type: oracledb.BUFFER, dir: oracledb.BIND_IN },
      });

      return NextResponse.json({
        success: true,
        message: "Dang ky van tay thanh cong (simulation).",
      });
    }

    const shiftId = await resolveShiftId(employeeId);

    await executeProcedure("SP_CheckIn_Out", {
      p_employee_id: { val: employeeId, type: oracledb.NUMBER, dir: oracledb.BIND_IN },
      p_shift_id: { val: shiftId, type: oracledb.NUMBER, dir: oracledb.BIND_IN },
      p_auth_method: { val: "FINGERPRINT", type: oracledb.STRING, dir: oracledb.BIND_IN },
    });

    return NextResponse.json({
      success: true,
      message: "Gui quet van tay dien thoai thanh cong. Da xu ly check-in/out.",
    });
  } catch (error) {
    console.error("[API /employee/scan] Error:", error);
    return NextResponse.json(
      { success: false, message: "Loi he thong khi xu ly scan." },
      { status: 500 }
    );
  }
}
