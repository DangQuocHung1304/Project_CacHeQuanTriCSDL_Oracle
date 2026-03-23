import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcrypt";

import { executeQuery } from "@/lib/db";
import {
  makeSession,
  SESSION_COOKIE_NAME,
  serializeSession,
  toSessionRole,
} from "@/lib/auth";

interface LoginBody {
  email?: string;
  password?: string;
}

interface EmployeeLoginRow {
  EMPLOYEE_ID: number;
  FULL_NAME: string;
  EMAIL: string;
  ROLE: string | null;
  PASSWORD_HASH: string | null;
}

async function verifyPassword(plainPassword: string, storedPasswordHash: string): Promise<boolean> {
  if (storedPasswordHash.startsWith("$2")) {
    return bcrypt.compare(plainPassword, storedPasswordHash);
  }

  // Compatibility path for seeded sample data where Password_Hash might be plain text.
  return plainPassword === storedPasswordHash;
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as LoginBody;
    const email = body.email?.trim().toLowerCase();
    const password = body.password?.trim();

    if (!email || !password) {
      return NextResponse.json(
        { success: false, message: "Email và mật khẩu là bắt buộc." },
        { status: 400 }
      );
    }

    const result = await executeQuery<EmployeeLoginRow>(
      `SELECT
         Employee_ID,
         Full_Name,
         Email,
         Role,
         Password_Hash
       FROM Employees
       WHERE LOWER(Email) = :email`,
      { email }
    );

    const row = result.rows?.[0];
    if (!row || !row.PASSWORD_HASH) {
      return NextResponse.json(
        { success: false, message: "Thông tin đăng nhập không hợp lệ." },
        { status: 401 }
      );
    }

    const validPassword = await verifyPassword(password, row.PASSWORD_HASH);
    if (!validPassword) {
      return NextResponse.json(
        { success: false, message: "Thông tin đăng nhập không hợp lệ." },
        { status: 401 }
      );
    }

    const role = toSessionRole(row.ROLE);
    if (!role || role === "KIOSK") {
      return NextResponse.json(
        { success: false, message: "Tài khoản này không được phép đăng nhập tại cổng này." },
        { status: 403 }
      );
    }

    const session = makeSession({
      employeeId: row.EMPLOYEE_ID,
      fullName: row.FULL_NAME,
      email: row.EMAIL,
      role,
    });

    const redirectPath = role === "ADMIN" ? "/dashboard" : "/employee";

    const response = NextResponse.json({
      success: true,
      message: "Đăng nhập thành công.",
      redirectPath,
      user: {
        employeeId: session.employeeId,
        fullName: session.fullName,
        email: session.email,
        role: session.role,
      },
    });

    response.cookies.set({
      name: SESSION_COOKIE_NAME,
      value: serializeSession(session),
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 8,
    });

    return response;
  } catch (error) {
    console.error("[API /login] Error:", error);
    return NextResponse.json(
      { success: false, message: "Lỗi hệ thống khi đăng nhập." },
      { status: 500 }
    );
  }
}
