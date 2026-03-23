"use client";

import { useMemo, useState } from "react";
import { Fingerprint, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface MobileScanPanelProps {
  employeeId: number;
  currentStatus: string;
}

interface ScanResponse {
  success: boolean;
  message?: string;
}

function normalizeText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

async function sha256Hex(value: string): Promise<string> {
  const encoder = new TextEncoder();
  const bytes = encoder.encode(value);
  const hashBuffer = await crypto.subtle.digest("SHA-256", bytes);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

export function MobileScanPanel({ employeeId, currentStatus }: MobileScanPanelProps) {
  const [pin, setPin] = useState("");
  const [busyAction, setBusyAction] = useState<"ENROLL" | "CHECK_IN_OUT" | null>(null);
  const [result, setResult] = useState<string | null>(null);

  const isRegistered = useMemo(
    () => normalizeText(currentStatus).includes("da dang ky"),
    [currentStatus]
  );

  async function submitScan(action: "ENROLL" | "CHECK_IN_OUT") {
    if (pin.trim().length < 4) {
      setResult("PIN mô phỏng phải có ít nhất 4 ký tự.");
      return;
    }

    const scanSalt = process.env.NEXT_PUBLIC_SCAN_SALT || "scan-secret";
    const idHash = await sha256Hex(`${employeeId}:${pin}:${scanSalt}`);
    const fingerprintData = btoa(`fingerprint_mobile_${employeeId}_${Date.now()}`);

    setBusyAction(action);
    setResult(null);

    try {
      const response = await fetch("/api/employee/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          employee_id: employeeId,
          pin,
          id_hash: idHash,
          action,
          fingerprint_data: fingerprintData,
        }),
      });

      const data = (await response.json()) as ScanResponse;
      setResult(data.message || (data.success ? "Thành công" : "Thất bại"));
    } catch {
      setResult("Không thể kết nối đến máy chủ.");
    } finally {
      setBusyAction(null);
    }
  }

  return (
    <div className="space-y-4 rounded-2xl border bg-white p-4 shadow-sm">
      <div>
        <h3 className="text-lg font-semibold">Tình trạng đăng ký vân tay</h3>
        <p className="text-sm text-muted-foreground">
          Trạng thái hiện tại: <span className="font-medium">{currentStatus}</span>
        </p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="scan-pin">PIN xác thực mô phỏng</Label>
        <Input
          id="scan-pin"
          type="password"
          value={pin}
          onChange={(event) => setPin(event.target.value)}
          placeholder="Nhập PIN để xác thực"
        />
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <Button
          onClick={() => submitScan("ENROLL")}
          disabled={busyAction !== null || isRegistered}
          variant={isRegistered ? "secondary" : "default"}
        >
          {busyAction === "ENROLL" ? <Loader2 className="mr-2 size-4 animate-spin" /> : null}
          {isRegistered ? "Đã đăng ký" : "Đăng ký"}
        </Button>

        <Button
          onClick={() => submitScan("CHECK_IN_OUT")}
          disabled={busyAction !== null}
          variant="outline"
        >
          {busyAction === "CHECK_IN_OUT" ? (
            <Loader2 className="mr-2 size-4 animate-spin" />
          ) : (
            <Fingerprint className="mr-2 size-4" />
          )}
          Quét vân tay trên điện thoại
        </Button>
      </div>

      {result ? (
        <p className="rounded-md border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-700">
          {result}
        </p>
      ) : null}
    </div>
  );
}
