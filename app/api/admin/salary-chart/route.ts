import { NextRequest, NextResponse } from "next/server";

import { getRoleFromRequest, hasAllowedRole } from "@/lib/api-auth";
import { executeQuery } from "@/lib/db";

interface SalaryChartRow {
  DEPARTMENT_NAME: string;
  TOTAL_EXPECTED: number;
  TOTAL_ACTUAL: number;
  TOTAL_SAVED_FROM_LEAVE: number;
}

function normalizeInt(value: string | null, fallback: number): number {
  const parsed = Number(value);
  if (!Number.isInteger(parsed)) {
    return fallback;
  }
  return parsed;
}

export async function GET(request: NextRequest) {
  try {
    const role = getRoleFromRequest(request);
    if (!hasAllowedRole(role, ["ADMIN"])) {
      return NextResponse.json(
        { success: false, message: "Chỉ ADMIN mới được xem biểu đồ quỹ lương." },
        { status: 403 }
      );
    }

    const now = new Date();
    const { searchParams } = new URL(request.url);
    const month = normalizeInt(searchParams.get("month"), now.getMonth() + 1);
    const year = normalizeInt(searchParams.get("year"), now.getFullYear());

    if (month < 1 || month > 12) {
      return NextResponse.json(
        { success: false, message: "month phải nằm trong khoảng 1-12." },
        { status: 400 }
      );
    }

    if (year < 2000 || year > 2100) {
      return NextResponse.json(
        { success: false, message: "year không hợp lệ (2000-2100)." },
        { status: 400 }
      );
    }

    const result = await executeQuery<SalaryChartRow>(
      `SELECT
         d.Department_Name,
         NVL(SUM(p.Base_Salary), 0) AS TOTAL_EXPECTED,
         NVL(SUM(p.Final_Salary), 0) AS TOTAL_ACTUAL,
         NVL(SUM(p.Deductions), 0) AS TOTAL_SAVED_FROM_LEAVE
       FROM Departments d
       JOIN Employees e ON d.Department_ID = e.Department_ID
       JOIN Payroll p ON e.Employee_ID = p.Employee_ID
       WHERE p.Month = :month
         AND p.Year = :year
       GROUP BY d.Department_Name
       ORDER BY d.Department_Name`,
      {
        month,
        year,
      }
    );

    return NextResponse.json({
      success: true,
      month,
      year,
      data: (result.rows ?? []).map((row) => ({
        departmentName: row.DEPARTMENT_NAME,
        expected: Number(row.TOTAL_EXPECTED ?? 0),
        actual: Number(row.TOTAL_ACTUAL ?? 0),
        savedFromLeave: Number(row.TOTAL_SAVED_FROM_LEAVE ?? 0),
      })),
    });
  } catch (error) {
    console.error("[API /admin/salary-chart] Lỗi:", error);
    const oraError = error as { message?: string };

    return NextResponse.json(
      {
        success: false,
        message: "Lỗi hệ thống khi truy vấn biểu đồ quỹ lương.",
        error: oraError.message,
      },
      { status: 500 }
    );
  }
}
