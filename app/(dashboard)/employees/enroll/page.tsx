"use client";

import { useState } from "react";
import {
  UserPlus,
  Mail,
  ShieldCheck,
  Fingerprint,
  Loader2,
  Building2,
  CheckCircle2,
} from "lucide-react";
import { toast } from "sonner";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { FingerprintEnrollCard } from "@/components/employee/fingerprint-enroll-card";

// ================================================================
// Phòng ban tạm thời (hardcoded)
// ================================================================

const DEPARTMENTS = [
  { id: 1, name: "IT" },
  { id: 2, name: "HR" },
  { id: 3, name: "Kế toán" },
  { id: 4, name: "Sản xuất" },
];

// ================================================================
// Trang Đăng ký Nhân viên Mới
// ================================================================

export default function EnrollPage() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [deptId, setDeptId] = useState("");
  const [pin, setPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");

  // Vân tay
  const [fingerData, setFingerData] = useState<string | null>(null);
  const [scanStep, setScanStep] = useState(0); // 0 = chưa, 1-3 = đang quét, 4 = xong
  const [scanning, setScanning] = useState(false);

  const [submitting, setSubmitting] = useState(false);

  // ---------- Mock quét vân tay 3 lần ----------
  const handleStartFingerprint = async () => {
    setFingerData(null);
    setScanStep(0);
    setScanning(true);

    for (let i = 1; i <= 3; i++) {
      setScanStep(i);
      await new Promise((r) => setTimeout(r, 1500));
    }

    // Tạo chuỗi Base64 ngẫu nhiên giả lập template vân tay
    const randomBytes = new Uint8Array(64);
    crypto.getRandomValues(randomBytes);
    const base64 = btoa(String.fromCharCode(...Array.from(randomBytes)));

    setFingerData(base64);
    setScanStep(4);
    setScanning(false);
    toast.success("Lấy mẫu vân tay thành công!");
  };

  // ---------- Submit form ----------
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validate
    if (!fullName.trim() || !email.trim() || !deptId || !pin) {
      toast.error("Vui lòng điền đầy đủ thông tin bắt buộc.");
      return;
    }

    if (pin.length < 4) {
      toast.error("Mã PIN phải có ít nhất 4 ký tự số.");
      return;
    }

    if (pin !== confirmPin) {
      toast.error("Mã PIN và Xác nhận PIN không khớp nhau.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/employees/enroll", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: fullName.trim(),
          email: email.trim(),
          department_id: parseInt(deptId, 10),
          pin_code: pin,
          finger_data: fingerData ?? undefined,
        }),
      });

      const data = await res.json();

      if (data.success) {
        toast.success(data.message || "Đăng ký nhân viên thành công!", {
          description: `Email: ${email}`,
        });
        // Reset form
        setFullName("");
        setEmail("");
        setDeptId("");
        setPin("");
        setConfirmPin("");
        setFingerData(null);
        setScanStep(0);
      } else {
        toast.error(data.message || "Đăng ký thất bại.");
      }
    } catch {
      toast.error("Không thể kết nối đến máy chủ.");
    } finally {
      setSubmitting(false);
    }
  };

  // ================================================================
  // RENDER
  // ================================================================

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Đăng Ký Nhân Viên Mới
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Điền thông tin và đăng ký vân tay cho nhân viên mới vào hệ thống
        </p>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* ===== CỘT TRÁI: Form thông tin (2/3) ===== */}
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <UserPlus className="size-5" />
                Thông tin nhân viên
              </CardTitle>
              <CardDescription>
                Các trường có dấu (*) là bắt buộc
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              {/* Họ và Tên */}
              <div className="space-y-2">
                <Label htmlFor="fullName">
                  Họ và Tên <span className="text-destructive">*</span>
                </Label>
                <div className="relative">
                  <UserPlus className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                  <Input
                    id="fullName"
                    placeholder="Nguyễn Văn A"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="pl-10"
                    required
                  />
                </div>
              </div>

              {/* Email */}
              <div className="space-y-2">
                <Label htmlFor="email">
                  Email <span className="text-destructive">*</span>
                </Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                  <Input
                    id="email"
                    type="email"
                    placeholder="a@company.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="pl-10"
                    required
                  />
                </div>
              </div>

              {/* Phòng ban */}
              <div className="space-y-2">
                <Label htmlFor="dept">
                  Phòng ban <span className="text-destructive">*</span>
                </Label>
                <div className="relative">
                  <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                  <select
                    id="dept"
                    value={deptId}
                    onChange={(e) => setDeptId(e.target.value)}
                    required
                    className="flex h-9 w-full rounded-md border border-input bg-transparent pl-10 pr-3 py-1 text-sm shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 appearance-none"
                  >
                    <option value="" disabled>
                      Chọn phòng ban
                    </option>
                    {DEPARTMENTS.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* PIN & Xác nhận */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="pin">
                    Mã PIN <span className="text-destructive">*</span>
                  </Label>
                  <div className="relative">
                    <ShieldCheck className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                    <Input
                      id="pin"
                      type="password"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      maxLength={6}
                      placeholder="••••••"
                      value={pin}
                      onChange={(e) => {
                        const v = e.target.value.replace(/\D/g, "");
                        setPin(v);
                      }}
                      className="pl-10 font-mono tracking-widest"
                      required
                    />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    4–6 chữ số
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="confirmPin">
                    Xác nhận PIN <span className="text-destructive">*</span>
                  </Label>
                  <div className="relative">
                    <ShieldCheck className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                    <Input
                      id="confirmPin"
                      type="password"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      maxLength={6}
                      placeholder="••••••"
                      value={confirmPin}
                      onChange={(e) => {
                        const v = e.target.value.replace(/\D/g, "");
                        setConfirmPin(v);
                      }}
                      className={`pl-10 font-mono tracking-widest ${
                        confirmPin && confirmPin !== pin
                          ? "border-destructive focus-visible:ring-destructive"
                          : ""
                      }`}
                      required
                    />
                  </div>
                  {confirmPin && confirmPin !== pin && (
                    <p className="text-xs text-destructive">
                      PIN không khớp
                    </p>
                  )}
                </div>
              </div>

              {/* Submit */}
              <button
                type="submit"
                disabled={submitting}
                className="w-full flex items-center justify-center gap-2 rounded-lg bg-primary text-primary-foreground py-2.5 text-sm font-semibold hover:bg-primary/90 active:scale-[0.99] transition-all disabled:opacity-50"
              >
                {submitting ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <UserPlus className="size-4" />
                )}
                Đăng ký nhân viên
              </button>
            </CardContent>
          </Card>

          {/* ===== CỘT PHẢI: Vân tay (1/3) ===== */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Fingerprint className="size-5" />
                Vân Tay
              </CardTitle>
              <CardDescription>
                Tùy chọn – Có thể đăng ký sau
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col items-center">
              {/* Vùng hiển thị vân tay */}
              <div className="relative mb-6">
                {scanning && (
                  <>
                    <span className="absolute inset-0 rounded-full border-2 border-primary/30 animate-ping" />
                    <span
                      className="absolute inset-[-10px] rounded-full border-2 border-primary/20 animate-ping"
                      style={{ animationDelay: "0.3s" }}
                    />
                    <span
                      className="absolute inset-[-20px] rounded-full border-2 border-primary/10 animate-ping"
                      style={{ animationDelay: "0.6s" }}
                    />
                  </>
                )}
                <div
                  className={`relative z-10 flex items-center justify-center size-32 rounded-full border-4 transition-all duration-300 ${
                    scanStep === 4
                      ? "border-emerald-500 bg-emerald-50 dark:bg-emerald-950/30"
                      : scanning
                        ? "border-primary bg-primary/10 scale-105"
                        : "border-border bg-muted/30"
                  }`}
                >
                  {scanning ? (
                    <Loader2 className="size-12 text-primary animate-spin" />
                  ) : scanStep === 4 ? (
                    <CheckCircle2 className="size-12 text-emerald-500" />
                  ) : (
                    <Fingerprint className="size-12 text-muted-foreground" />
                  )}
                </div>
              </div>

              {/* Trạng thái quét */}
              {scanning && (
                <p className="text-sm font-medium text-primary mb-1">
                  Lần chạm {scanStep}/3
                </p>
              )}
              <p className="text-xs text-muted-foreground text-center mb-4 max-w-[200px]">
                {scanStep === 4
                  ? "Mẫu vân tay đã được lấy thành công."
                  : scanning
                    ? "Vui lòng chạm vân tay lên cảm biến..."
                    : "Đặt ngón tay lên cảm biến để lấy mẫu sinh trắc học."}
              </p>

              {/* Progress dots */}
              <div className="flex items-center gap-2 mb-5">
                {[1, 2, 3].map((step) => (
                  <div
                    key={step}
                    className={`size-2.5 rounded-full transition-colors ${
                      scanStep >= step
                        ? scanStep === 4
                          ? "bg-emerald-500"
                          : "bg-primary"
                        : "bg-border"
                    }`}
                  />
                ))}
              </div>

              {/* Nút hành động */}
              {scanStep === 4 ? (
                <div className="flex flex-col items-center gap-2 w-full">
                  <Badge className="bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400 border-0">
                    <CheckCircle2 className="size-3 mr-1" />
                    Đã lấy mẫu
                  </Badge>
                  <button
                    type="button"
                    onClick={() => {
                      setFingerData(null);
                      setScanStep(0);
                    }}
                    className="text-xs text-muted-foreground hover:text-foreground underline underline-offset-4 transition-colors"
                  >
                    Lấy lại mẫu
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleStartFingerprint}
                  disabled={scanning}
                  className="w-full flex items-center justify-center gap-2 rounded-lg border border-border py-2.5 text-sm font-medium hover:bg-accent transition-colors disabled:opacity-50"
                >
                  {scanning ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Fingerprint className="size-4" />
                  )}
                  {scanning ? "Đang quét..." : "Bắt đầu lấy mẫu vân tay"}
                </button>
              )}
            </CardContent>
          </Card>
        </div>
      </form>

      <FingerprintEnrollCard />
    </div>
  );
}