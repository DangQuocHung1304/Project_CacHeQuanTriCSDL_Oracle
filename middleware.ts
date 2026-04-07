import { NextRequest, NextResponse } from "next/server";

const SESSION_COOKIE_NAME = "attendance_session";

type AppRole = "ADMIN" | "EMPLOYEE" | "KIOSK";

function hasPathPrefix(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

function parseRoleFromCookie(rawCookie: string | undefined): AppRole | null {
  if (!rawCookie) return null;

  try {
    const normalized = rawCookie.replace(/-/g, "+").replace(/_/g, "/");
    const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "=");
    const binary = atob(padded);
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    const decoded = new TextDecoder("utf-8").decode(bytes);
    const parsed = JSON.parse(decoded) as { role?: string };
    const role = parsed.role?.toUpperCase();

    if (role === "ADMIN" || role === "ROLE_ADMIN") return "ADMIN";
    if (role === "EMPLOYEE" || role === "ROLE_EMPLOYEE") return "EMPLOYEE";
    if (role === "KIOSK" || role === "ROLE_KIOSK") return "KIOSK";

    return null;
  } catch {
    return null;
  }
}

export function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const role = parseRoleFromCookie(request.cookies.get(SESSION_COOKIE_NAME)?.value);

  const isFingerprintEnrollApi = hasPathPrefix(pathname, "/api/employees/fingerprint/enroll");
  const isKioskCheckInOutApi = hasPathPrefix(pathname, "/api/kiosk/check-in-out");
  const isAdminApi = hasPathPrefix(pathname, "/api/admin");

  if (isFingerprintEnrollApi && role !== "ADMIN") {
    return NextResponse.json(
      { success: false, message: "Bạn không có quyền gọi API này." },
      { status: 403 }
    );
  }

  if (isKioskCheckInOutApi && role !== "ADMIN" && role !== "KIOSK") {
    return NextResponse.json(
      { success: false, message: "API này chỉ cho KIOSK hoặc ADMIN." },
      { status: 403 }
    );
  }

  if (isAdminApi && role !== "ADMIN") {
    return NextResponse.json(
      { success: false, message: "Chỉ ADMIN mới được gọi API quản trị." },
      { status: 403 }
    );
  }

  if (hasPathPrefix(pathname, "/login") || hasPathPrefix(pathname, "/attendance")) {
    return NextResponse.next();
  }

  const isAdminArea = hasPathPrefix(pathname, "/dashboard") || hasPathPrefix(pathname, "/employees");
  const isEmployeeArea = hasPathPrefix(pathname, "/employee");

  if (isAdminArea && role !== "ADMIN") {
    const target = `${pathname}${search}`;
    return NextResponse.redirect(new URL(`/login?next=${encodeURIComponent(target)}`, request.url));
  }

  if (isEmployeeArea && role !== "EMPLOYEE") {
    const target = `${pathname}${search}`;
    return NextResponse.redirect(new URL(`/login?next=${encodeURIComponent(target)}`, request.url));
  }

  if (pathname === "/" && role === "ADMIN") {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  if (pathname === "/" && role === "EMPLOYEE") {
    return NextResponse.redirect(new URL("/employee", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/",
    "/login",
    "/attendance",
    "/dashboard/:path*",
    "/employees/:path*",
    "/employee/:path*",
    "/api/kiosk/check-in-out",
    "/api/employees/fingerprint/enroll",
    "/api/admin/:path*",
  ],
};
