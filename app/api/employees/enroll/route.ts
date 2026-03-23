import { NextRequest, NextResponse } from "next/server";
import oracledb from "oracledb";
import bcrypt from "bcrypt";
import { executeProcedure } from "@/lib/db";

interface EnrollRequest {
  full_name: string;
  email: string;
  department_id: number;
  pin_code: string;
  finger_data?: string; // Base64 encoded
}

export async function POST(request: NextRequest) {
  try {
    const body: EnrollRequest = await request.json();
    const { full_name, email, department_id, pin_code, finger_data } = body;

    // --- Validate trường bắt buộc ---
    if (!full_name || !email || !department_id || !pin_code) {
      return NextResponse.json(
        { success: false, message: "Thiếu thông tin bắt buộc: full_name, email, department_id, pin_code." },
        { status: 400 }
      );
    }

    // Bước 1: Băm mật khẩu PIN bằng bcrypt
    const pinHash = await bcrypt.hash(pin_code, 10);

    // Bước 2: Chuyển finger_data từ Base64 sang Buffer (BLOB)
    // SP_Enroll_Employee_Full cho phép p_finger_data = NULL
    const fingerBuffer = finger_data ? Buffer.from(finger_data, "base64") : null;

    // Bước 3: Gọi SP_Enroll_Employee_Full
    // Procedure tự xử lý transaction (SAVEPOINT + ROLLBACK nếu lỗi)
    // và gọi SP_Secure_Enroll_Fingerprint bên trong nếu có finger_data
    await executeProcedure("SP_Enroll_Employee_Full", {
      p_full_name:   { val: full_name,     type: oracledb.STRING, dir: oracledb.BIND_IN },
      p_email:       { val: email,          type: oracledb.STRING, dir: oracledb.BIND_IN },
      p_dept_id:     { val: department_id,  type: oracledb.NUMBER, dir: oracledb.BIND_IN },
      p_pin_hash:    { val: pinHash,        type: oracledb.STRING, dir: oracledb.BIND_IN },
      p_finger_data: { val: fingerBuffer,   type: oracledb.BUFFER, dir: oracledb.BIND_IN },
    });

    // Bước 4: Trả về kết quả thành công
    return NextResponse.json(
      {
        success: true,
        message: `Đăng ký nhân viên "${full_name}" thành công.`,
        data: {
          email,
          department_id,
          has_fingerprint: !!finger_data,
        },
      },
      { status: 201 }
    );

  } catch (error) {
    console.error("[API /employees/enroll] Lỗi:", error);

    const oraError = error as { errorNum?: number; message?: string };

    // ORA-00001: unique constraint → email đã tồn tại
    if (oraError.errorNum === 1) {
      return NextResponse.json(
        { success: false, message: "Email đã tồn tại trong hệ thống." },
        { status: 409 }
      );
    }

    // ORA-02291: FK không tồn tại → department_id sai
    if (oraError.errorNum === 2291) {
      return NextResponse.json(
        { success: false, message: "Phòng ban (department_id) không tồn tại." },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { success: false, message: "Lỗi hệ thống khi đăng ký nhân viên.", error: oraError.message },
      { status: 500 }
    );
  }
}
