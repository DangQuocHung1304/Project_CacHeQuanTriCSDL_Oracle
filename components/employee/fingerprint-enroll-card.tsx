"use client";

import { useState } from "react";
import { Fingerprint, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface FingerprintApiResponse {
  success: boolean;
  message?: string;
}

function createMockFingerprintBase64(): string {
  const randomBytes = new Uint8Array(128);
  crypto.getRandomValues(randomBytes);
  return btoa(String.fromCharCode(...Array.from(randomBytes)));
}

export function FingerprintEnrollCard() {
  const [employeeId, setEmployeeId] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleEnrollFingerprint() {
    const emp = Number(employeeId);

    if (!Number.isInteger(emp) || emp <= 0) {
      toast.error("Employee ID phải là số nguyên dương.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/employees/fingerprint/enroll", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          emp_id: emp,
          raw_data: createMockFingerprintBase64(),
        }),
      });

      const payload = (await response.json()) as FingerprintApiResponse;

      if (!response.ok || !payload.success) {
        throw new Error(payload.message || "Đăng ký vân tay thất bại.");
      }

      toast.success(payload.message || "Đăng ký vân tay thành công.");
      setEmployeeId("");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Không thể kết nối API đăng ký vân tay.";
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card className="border-emerald-200/70 bg-gradient-to-br from-white to-emerald-50/50">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-emerald-800">
          <Fingerprint className="size-5" />
          Đăng ký vân tay AES256
        </CardTitle>
        <CardDescription>
          Gọi SP_Secure_Enroll_Fingerprint với dữ liệu BLOB (base64 -&gt; Buffer).
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-3">
        <div className="space-y-1.5">
          <Label htmlFor="finger-emp-id">Employee ID</Label>
          <Input
            id="finger-emp-id"
            value={employeeId}
            onChange={(event) => setEmployeeId(event.target.value.replace(/\D/g, ""))}
            inputMode="numeric"
            placeholder="Ví dụ: 1001"
            className="border-emerald-200 focus-visible:border-emerald-500 focus-visible:ring-emerald-500/30"
          />
        </div>

        <Button
          type="button"
          onClick={handleEnrollFingerprint}
          disabled={submitting}
          className="w-full bg-emerald-600 text-white hover:bg-emerald-700"
        >
          {submitting ? <Loader2 className="size-4 animate-spin" /> : <Fingerprint className="size-4" />}
          Gửi mẫu vân tay
        </Button>
      </CardContent>
    </Card>
  );
}
