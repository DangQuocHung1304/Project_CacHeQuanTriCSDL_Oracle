"use client";

import { useState } from "react";
import { Fingerprint, Loader2, LogIn } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface AttendanceApiResponse {
  success: boolean;
  message?: string;
  data?: {
    action?: "CHECK_IN" | "CHECK_OUT";
    check_in?: string | null;
    check_out?: string | null;
  };
}

export function QuickAttendanceForm() {
  const [employeeId, setEmployeeId] = useState("");
  const [shiftId, setShiftId] = useState("1");
  const [authMethod, setAuthMethod] = useState<"PASSWORD" | "FINGERPRINT">("FINGERPRINT");
  const [submitting, setSubmitting] = useState(false);

  async function submitAttendance() {
    const emp = Number(employeeId);
    const shift = Number(shiftId);

    if (!Number.isInteger(emp) || emp <= 0 || !Number.isInteger(shift) || shift <= 0) {
      toast.error("Employee ID và Shift ID phải là số nguyên dương.");
      return;
    }

    setSubmitting(true);

    try {
      const response = await fetch("/api/kiosk/check-in-out", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          employee_id: emp,
          shift_id: shift,
          auth_method: authMethod,
        }),
      });

      const payload = (await response.json()) as AttendanceApiResponse;

      if (!response.ok || !payload.success) {
        throw new Error(payload.message || "Chấm công thất bại.");
      }

      const timestamp = payload.data?.check_out || payload.data?.check_in;
      const actionLabel = payload.data?.action === "CHECK_OUT" ? "Check-out" : "Check-in";
      const timeText = timestamp
        ? new Date(timestamp).toLocaleTimeString("vi-VN", {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
          })
        : "--:--:--";

      toast.success(`${actionLabel} thành công`, {
        description: `NV #${emp} · ${authMethod} · ${timeText}`,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Không thể kết nối đến API chấm công.";
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card className="border-emerald-200/70 bg-gradient-to-br from-white to-emerald-50/40 shadow-sm">
      <CardHeader>
        <CardTitle className="text-emerald-800">Chấm công nhanh</CardTitle>
        <CardDescription>
          Gọi trực tiếp SP_CheckIn_Out cho kiosk để check-in/check-out tức thời.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="quick-emp-id">Employee ID</Label>
            <Input
              id="quick-emp-id"
              inputMode="numeric"
              placeholder="Ví dụ: 1001"
              value={employeeId}
              onChange={(event) => setEmployeeId(event.target.value.replace(/\D/g, ""))}
              className="border-emerald-200 focus-visible:border-emerald-500 focus-visible:ring-emerald-500/30"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="quick-shift-id">Shift ID</Label>
            <Input
              id="quick-shift-id"
              inputMode="numeric"
              placeholder="Ví dụ: 1"
              value={shiftId}
              onChange={(event) => setShiftId(event.target.value.replace(/\D/g, ""))}
              className="border-emerald-200 focus-visible:border-emerald-500 focus-visible:ring-emerald-500/30"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="quick-auth-method">Phương thức xác thực</Label>
          <select
            id="quick-auth-method"
            value={authMethod}
            onChange={(event) => setAuthMethod(event.target.value as "PASSWORD" | "FINGERPRINT")}
            className="flex h-8 w-full rounded-lg border border-emerald-200 bg-white px-2.5 py-1 text-sm shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-emerald-500/30"
          >
            <option value="FINGERPRINT">FINGERPRINT</option>
            <option value="PASSWORD">PASSWORD</option>
          </select>
        </div>

        <Button
          type="button"
          onClick={submitAttendance}
          disabled={submitting}
          className="w-full bg-emerald-600 text-white hover:bg-emerald-700"
        >
          {submitting ? (
            <Loader2 className="size-4 animate-spin" />
          ) : authMethod === "FINGERPRINT" ? (
            <Fingerprint className="size-4" />
          ) : (
            <LogIn className="size-4" />
          )}
          Xác nhận chấm công
        </Button>
      </CardContent>
    </Card>
  );
}
