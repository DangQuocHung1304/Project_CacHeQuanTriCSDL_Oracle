export type AppRole = "ADMIN" | "EMPLOYEE" | "KIOSK";

export interface SessionPayload {
  employeeId: number;
  fullName: string;
  email: string;
  role: AppRole;
  issuedAt: number;
}

export const SESSION_COOKIE_NAME = "attendance_session";

function normalizeRole(input: string | null | undefined): AppRole | null {
  if (!input) return null;
  const value = input.toUpperCase();
  if (value === "ADMIN" || value === "ROLE_ADMIN") return "ADMIN";
  if (value === "EMPLOYEE" || value === "ROLE_EMPLOYEE") return "EMPLOYEE";
  if (value === "KIOSK" || value === "ROLE_KIOSK") return "KIOSK";
  return null;
}

export function toSessionRole(input: string | null | undefined): AppRole | null {
  return normalizeRole(input);
}

export function serializeSession(session: SessionPayload): string {
  return Buffer.from(JSON.stringify(session), "utf8").toString("base64url");
}

export function parseSessionCookie(cookieValue: string | undefined): SessionPayload | null {
  if (!cookieValue) return null;

  try {
    const decoded = Buffer.from(cookieValue, "base64url").toString("utf8");
    const parsed = JSON.parse(decoded) as Partial<SessionPayload>;

    if (
      typeof parsed.employeeId !== "number" ||
      typeof parsed.fullName !== "string" ||
      typeof parsed.email !== "string" ||
      typeof parsed.issuedAt !== "number"
    ) {
      return null;
    }

    const role = normalizeRole(parsed.role);
    if (!role) return null;

    return {
      employeeId: parsed.employeeId,
      fullName: parsed.fullName,
      email: parsed.email,
      role,
      issuedAt: parsed.issuedAt,
    };
  } catch {
    return null;
  }
}

export function makeSession(payload: {
  employeeId: number;
  fullName: string;
  email: string;
  role: AppRole;
}): SessionPayload {
  return {
    ...payload,
    issuedAt: Date.now(),
  };
}
