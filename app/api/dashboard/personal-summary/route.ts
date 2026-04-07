import { NextRequest, NextResponse } from "next/server";
import oracledb from "oracledb";

import { executeProcedure } from "@/lib/db";

interface SalarySummaryOutBinds {
  p_total_hrs?: number | null;
  p_days_worked?: number | null;
}

function isPositiveInt(value: number): boolean {
  return Number.isInteger(value) && value > 0;
}

export async function GET(request: NextRequest) {
  try {
    const url = new URL(request.url);
    const employeeId = Number(url.searchParams.get("emp_id"));
    const month = Number(url.searchParams.get("month"));
    const year = Number(url.searchParams.get("year"));

    if (!isPositiveInt(employeeId) || !isPositiveInt(month) || !isPositiveInt(year)) {
      return NextResponse.json(
        {
          success: false,
          message: "Thiếu hoặc sai tham số: emp_id, month, year (số nguyên dương).",
        },
        { status: 400 }
      );
    }

    if (month < 1 || month > 12) {
      return NextResponse.json(
        { success: false, message: "month phải nằm trong khoảng 1-12." },
        { status: 400 }
      );
    }

    if (year < 2000 || year > 2100) {
      return NextResponse.json(
        { success: false, message: "year không hợp lệ." },
        { status: 400 }
      );
    }

    const result = await executeProcedure("SP_Monthly_Salary_Summary", {
      p_emp_id: { val: employeeId, type: oracledb.NUMBER, dir: oracledb.BIND_IN },
      p_month: { val: month, type: oracledb.NUMBER, dir: oracledb.BIND_IN },
      p_year: { val: year, type: oracledb.NUMBER, dir: oracledb.BIND_IN },
      p_total_hrs: { type: oracledb.NUMBER, dir: oracledb.BIND_OUT },
      p_days_worked: { type: oracledb.NUMBER, dir: oracledb.BIND_OUT },
    });

    const outBinds = (result.outBinds ?? {}) as SalarySummaryOutBinds;
    const totalHours = Number(outBinds.p_total_hrs ?? 0);
    const daysWorked = Number(outBinds.p_days_worked ?? 0);

    return NextResponse.json({
      success: true,
      message: "Lấy thống kê công tháng thành công.",
      data: {
        emp_id: employeeId,
        month,
        year,
        totalHours,
        daysWorked,
      },
    });
  } catch (error) {
    console.error("[API /dashboard/personal-summary] Lỗi:", error);
    const oraError = error as { errorNum?: number; message?: string };

    if (oraError.errorNum === 2291) {
      return NextResponse.json(
        { success: false, message: "Không tìm thấy nhân viên cần tổng hợp công tháng." },
        { status: 404 }
      );
    }

    return NextResponse.json(
      {
        success: false,
        message: "Lỗi hệ thống khi tổng hợp công tháng.",
        error: oraError.message,
      },
      { status: 500 }
    );
  }
}
