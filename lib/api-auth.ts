import { NextRequest } from "next/server";

import { parseSessionCookie, SESSION_COOKIE_NAME, type AppRole } from "@/lib/auth";

export function getRoleFromRequest(request: NextRequest): AppRole | null {
  const session = parseSessionCookie(request.cookies.get(SESSION_COOKIE_NAME)?.value);
  return session?.role ?? null;
}

export function hasAllowedRole(role: AppRole | null, allowedRoles: AppRole[]): boolean {
  return !!role && allowedRoles.includes(role);
}
