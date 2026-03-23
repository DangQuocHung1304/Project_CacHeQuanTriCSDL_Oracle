import { NextRequest, NextResponse } from "next/server";
import { executeQuery, executeDML } from "@/lib/db";

// GET /api/employees — Danh sách nhân viên kèm trạng thái vân tay & phòng ban
interface EmployeeRow {
  EMPLOYEE_ID: number;
  FULL_NAME: string;
  EMAIL: string;
  DEPARTMENT_NAME: string | null;
  REGISTRATION_STATUS: string; // "Đã đăng ký" | "Chưa đăng ký"
}

export async function GET() {
  try {
    const result = await executeQuery<EmployeeRow>(
      `SELECT 
         v.Employee_ID,
         v.Full_Name,
         v.Email,
         d.Department_Name,
         v.Registration_Status
       FROM VW_Fingerprint_Registration_Status v
       LEFT JOIN Employees e ON v.Employee_ID = e.Employee_ID
       LEFT JOIN Departments d ON e.Department_ID = d.Department_ID
       ORDER BY v.Employee_ID DESC`
    );

    return NextResponse.json({ success: true, data: result.rows ?? [] });
  } catch (error) {
    console.error("[API /employees] GET error:", error);
    const msg = (error as { message?: string }).message;
    return NextResponse.json(
      { success: false, message: "Lỗi truy vấn danh sách nhân viên.", error: msg },
      { status: 500 }
    );
  }
}

// DELETE /api/employees?id=123 — Xóa nhân viên (CASCADE sẽ xóa Fingerprints)
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        { success: false, message: "Thiếu tham số id." },
        { status: 400 }
      );
    }

    const empId = parseInt(id, 10);
    if (isNaN(empId)) {
      return NextResponse.json(
        { success: false, message: "id không hợp lệ." },
        { status: 400 }
      );
    }

    // Xóa attendance trước (FK không có CASCADE), rồi xóa employee
    // Fingerprints sẽ tự xóa nhờ ON DELETE CASCADE
    await executeDML(
      `DELETE FROM Attendance WHERE Employee_ID = :emp_id`,
      { emp_id: empId }
    );

    const result = await executeDML(
      `DELETE FROM Employees WHERE Employee_ID = :emp_id`,
      { emp_id: empId }
    );

    if (result.rowsAffected === 0) {
      return NextResponse.json(
        { success: false, message: "Không tìm thấy nhân viên với ID: " + empId },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: `Đã xóa nhân viên #${empId} thành công.`,
    });
  } catch (error) {
    console.error("[API /employees] DELETE error:", error);
    const msg = (error as { message?: string }).message;
    return NextResponse.json(
      { success: false, message: "Lỗi khi xóa nhân viên.", error: msg },
      { status: 500 }
    );
  }
}
