import { NextRequest, NextResponse } from "next/server";
import oracledb from "oracledb";

import { getRoleFromRequest, hasAllowedRole } from "@/lib/api-auth";
import { executeProcedure } from "@/lib/db";

interface YearEndBody {
  year?: number;
}

function isValidYear(value: number): boolean {
  return Number.isInteger(value) && value >= 2000 && value <= 2100;
}

export async function POST(request: NextRequest) {
  try {
    const role = getRoleFromRequest(request);
    if (!hasAllowedRole(role, ["ADMIN"])) {
      return NextResponse.json(
        { success: false, message: "Chỉ ADMIN mới được thực hiện quyết toán năm." },
        { status: 403 }
      );
    }

    const body = (await request.json()) as YearEndBody;
    const year = Number(body.year);

    if (!isValidYear(year)) {
      return NextResponse.json(
        { success: false, message: "Tham số year không hợp lệ (2000-2100)." },
        { status: 400 }
      );
    }

    await executeProcedure("SP_Calculate_Monthly_Payroll", {
      p_month: { val: 12, type: oracledb.NUMBER, dir: oracledb.BIND_IN },
      p_year: { val: year, type: oracledb.NUMBER, dir: oracledb.BIND_IN },
    });

    return NextResponse.json({
      success: true,
      message:
        "Đã quyết toán quỹ lương tháng 12 và khởi tạo hạn mức phép năm mới thành công",
      data: {
        year,
        month: 12,
      },
    });
  } catch (error) {
    console.error("[API /admin/year-end-closing] Lỗi:", error);
    const oraError = error as { errorNum?: number; message?: string };

    if (oraError.errorNum === 1) {
      return NextResponse.json(
        {
          success: false,
          message: "Dữ liệu quyết toán năm đã tồn tại hoặc vi phạm ràng buộc.",
        },
        { status: 409 }
      );
    }

    return NextResponse.json(
      {
        success: false,
        message: "Lỗi hệ thống khi thực hiện quyết toán năm.",
        error: oraError.message,
      },
      { status: 500 }
    );
  }
}
