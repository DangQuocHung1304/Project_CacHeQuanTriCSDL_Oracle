"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, Loader2, ShieldCheck } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface YearEndApiResponse {
  success: boolean;
  message?: string;
}

export function YearEndClosingPanel() {
  const defaultYear = useMemo(() => new Date().getFullYear(), []);
  const [year, setYear] = useState<number>(defaultYear);
  const [submitting, setSubmitting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  async function submitYearEndClosing() {
    setSubmitting(true);

    try {
      const response = await fetch("/api/admin/year-end-closing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ year }),
      });

      const payload = (await response.json()) as YearEndApiResponse;

      if (!response.ok || !payload.success) {
        throw new Error(payload.message || "Quyết toán năm thất bại.");
      }

      toast.success(
        "Đã quyết toán quỹ lương tháng 12 và khởi tạo hạn mức phép năm mới thành công"
      );
      setConfirmOpen(false);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Không thể kết nối API quyết toán năm.";
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <Card className="border-emerald-200/80 bg-gradient-to-br from-emerald-50/60 via-white to-emerald-100/50 shadow-sm">
        <CardHeader>
          <CardTitle className="text-emerald-900">Quyết toán năm</CardTitle>
          <CardDescription>
            Tính lương tháng 12, thưởng phép dư và khởi tạo hạn mức phép năm mới cho năm tiếp theo.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="rounded-lg border border-emerald-200 bg-white/80 p-3 text-sm text-emerald-900">
            Năm quyết toán: <span className="font-semibold">{year}</span>
          </div>

          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setYear((prev) => Math.max(2000, prev - 1))}
              disabled={submitting}
            >
              Năm trước
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => setYear((prev) => Math.min(2100, prev + 1))}
              disabled={submitting}
            >
              Năm sau
            </Button>
          </div>

          <Button
            type="button"
            onClick={() => setConfirmOpen(true)}
            disabled={submitting}
            className="h-12 w-full bg-emerald-600 text-base font-semibold text-white hover:bg-emerald-700"
          >
            <ShieldCheck className="size-5" />
            Thực hiện quyết toán & Reset năm mới
          </Button>
        </CardContent>
      </Card>

      {confirmOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 p-4">
          <div className="w-full max-w-md rounded-2xl border border-emerald-200 bg-white p-5 shadow-xl">
            <div className="flex items-start gap-3">
              <div className="rounded-full bg-emerald-100 p-2">
                <AlertTriangle className="size-5 text-emerald-700" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-zinc-900">Xác nhận quyết toán năm {year}</h3>
                <p className="mt-1 text-sm text-zinc-600">
                  Hành động này sẽ chạy quyết toán lương tháng 12 và reset phép năm mới. Bạn có chắc chắn muốn tiếp tục?
                </p>
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setConfirmOpen(false)} disabled={submitting}>
                Hủy
              </Button>
              <Button
                type="button"
                onClick={submitYearEndClosing}
                disabled={submitting}
                className="bg-emerald-600 text-white hover:bg-emerald-700"
              >
                {submitting ? <Loader2 className="size-4 animate-spin" /> : <ShieldCheck className="size-4" />}
                Xác nhận chạy quyết toán
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
