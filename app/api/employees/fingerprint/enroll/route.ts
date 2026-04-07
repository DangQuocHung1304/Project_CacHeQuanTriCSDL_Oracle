import { NextRequest, NextResponse } from "next/server";
import oracledb from "oracledb";

import { getRoleFromRequest, hasAllowedRole } from "@/lib/api-auth";
import { executeProcedure } from "@/lib/db";

interface FingerprintEnrollBody {
  emp_id?: number;
  raw_data?: string;
}

function decodeBase64ToBytes(base64Value: string): Uint8Array {
  const normalized = base64Value.replace(/\s/g, "");
  const binary = atob(normalized);
  const bytes = new Uint8Array(binary.length);

  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }

  return bytes;
}

function isPositiveInt(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value > 0;
}

export async function POST(request: NextRequest) {
  try {
    const role = getRoleFromRequest(request);
    if (!hasAllowedRole(role, ["ADMIN"])) {
      return NextResponse.json(
        { success: false, message: "Chỉ ADMIN mới được đăng ký vân tay." },
        { status: 403 }
      );
    }

    const body = (await request.json()) as FingerprintEnrollBody;
    const employeeId = Number(body.emp_id);

    if (!isPositiveInt(employeeId) || !body.raw_data) {
      return NextResponse.json(
        {
          success: false,
          message: "Thiếu dữ liệu bắt buộc: emp_id và raw_data (base64).",
        },
        { status: 400 }
      );
    }

    let fingerprintBuffer: Uint8Array;
    try {
      fingerprintBuffer = decodeBase64ToBytes(body.raw_data);
      if (!fingerprintBuffer.length) {
        throw new Error("empty");
      }
    } catch {
      return NextResponse.json(
        { success: false, message: "raw_data không phải base64 hợp lệ hoặc dữ liệu rỗng." },
        { status: 400 }
      );
    }

    await executeProcedure("SP_Secure_Enroll_Fingerprint", {
      p_emp_id: { val: employeeId, type: oracledb.NUMBER, dir: oracledb.BIND_IN },
      p_raw_data: { val: fingerprintBuffer, type: oracledb.BUFFER, dir: oracledb.BIND_IN },
    });

    return NextResponse.json(
      {
        success: true,
        message: `Đăng ký vân tay AES256 thành công cho nhân viên ${employeeId}.`,
        data: {
          emp_id: employeeId,
          blob_size: fingerprintBuffer.byteLength,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("[API /employees/fingerprint/enroll] Lỗi:", error);
    const oraError = error as { errorNum?: number; message?: string };

    if (oraError.errorNum === 2291) {
      return NextResponse.json(
        { success: false, message: "Không tìm thấy nhân viên cần đăng ký vân tay." },
        { status: 404 }
      );
    }

    if (oraError.errorNum === 1) {
      return NextResponse.json(
        { success: false, message: "Mẫu vân tay đã tồn tại hoặc vi phạm ràng buộc dữ liệu." },
        { status: 409 }
      );
    }

    return NextResponse.json(
      {
        success: false,
        message: "Lỗi hệ thống khi đăng ký vân tay.",
        error: oraError.message,
      },
      { status: 500 }
    );
  }
}
