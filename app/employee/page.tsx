import { redirect } from "next/navigation";
import { cookies } from "next/headers";

import { executeQuery } from "@/lib/db";
import { parseSessionCookie, SESSION_COOKIE_NAME } from "@/lib/auth";
import { MobileScanPanel } from "@/components/employee/mobile-scan-panel";

interface EmployeeRow {
  EMPLOYEE_ID: number;
  FULL_NAME: string;
  EMAIL: string;
  ROLE: string | null;
  DEPARTMENT_NAME: string | null;
}

interface TodayShiftRow {
  SHIFT_ID: number;
  SHIFT_NAME: string;
  START_TIME: string;
  END_TIME: string;
}

interface FingerprintStatusRow {
  REGISTRATION_STATUS: string;
  LAST_UPDATE: string | null;
}

export default async function EmployeePortalPage() {
  const cookieStore = await cookies();
  const rawSession = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const session = parseSessionCookie(rawSession);

  if (!session || session.role !== "EMPLOYEE") {
    redirect("/login");
  }

  const [employeeResult, shiftResult, fingerprintResult] = await Promise.all([
    executeQuery<EmployeeRow>(
      `SELECT
         e.Employee_ID,
         e.Full_Name,
         e.Email,
         e.Role,
         d.Department_Name
       FROM Employees e
       LEFT JOIN Departments d ON d.Department_ID = e.Department_ID
       WHERE e.Employee_ID = :employee_id`,
      { employee_id: session.employeeId }
    ),
    executeQuery<TodayShiftRow>(
      `SELECT s.Shift_ID, s.Shift_Name, s.Start_Time, s.End_Time
       FROM Attendance a
       JOIN Shifts s ON s.Shift_ID = a.Shift_ID
       WHERE a.Employee_ID = :employee_id
         AND a.Work_Date = TRUNC(SYSDATE)
       FETCH FIRST 1 ROWS ONLY`,
      { employee_id: session.employeeId }
    ),
    executeQuery<FingerprintStatusRow>(
      `SELECT Registration_Status, Last_Update
       FROM VW_Fingerprint_Registration_Status
       WHERE Employee_ID = :employee_id`,
      { employee_id: session.employeeId }
    ),
  ]);

  const employee = employeeResult.rows?.[0];
  if (!employee) {
    redirect("/login");
  }

  const shift = shiftResult.rows?.[0] ?? null;
  const fingerprint = fingerprintResult.rows?.[0] ?? null;

  const fingerprintStatus = fingerprint?.REGISTRATION_STATUS || "Chưa đăng ký";

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-4 py-5 sm:px-6">
      <section className="rounded-2xl border bg-white p-5 shadow-sm">
        <h1 className="text-2xl font-bold">Cổng thông tin nhân viên</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Xin chào {employee.FULL_NAME}. Đây là cổng thông tin cá nhân trên mobile/web.
        </p>
      </section>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <article className="rounded-2xl border bg-white p-4 shadow-sm">
          <h2 className="text-base font-semibold">Thông tin cá nhân</h2>
          <dl className="mt-3 space-y-2 text-sm">
            <div className="flex justify-between gap-2">
              <dt className="text-muted-foreground">Employee ID</dt>
              <dd className="font-medium">{employee.EMPLOYEE_ID}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-muted-foreground">Email</dt>
              <dd className="font-medium">{employee.EMAIL}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-muted-foreground">Phòng ban</dt>
              <dd className="font-medium">{employee.DEPARTMENT_NAME || "Chưa cập nhật"}</dd>
            </div>
          </dl>
        </article>

        <article className="rounded-2xl border bg-white p-4 shadow-sm">
          <h2 className="text-base font-semibold">Ca làm hôm nay</h2>
          {shift ? (
            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between gap-2">
                <dt className="text-muted-foreground">Shift</dt>
                <dd className="font-medium">{shift.SHIFT_NAME}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-muted-foreground">Bắt đầu</dt>
                <dd className="font-medium">{new Date(shift.START_TIME).toLocaleTimeString("vi-VN")}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-muted-foreground">Kết thúc</dt>
                <dd className="font-medium">{new Date(shift.END_TIME).toLocaleTimeString("vi-VN")}</dd>
              </div>
            </dl>
          ) : (
            <p className="mt-3 text-sm text-muted-foreground">
              Chưa có dữ liệu ca làm trong hôm nay.
            </p>
          )}
        </article>
      </section>

      <MobileScanPanel employeeId={employee.EMPLOYEE_ID} currentStatus={fingerprintStatus} />
    </main>
  );
}
