// "use client";

// import { useState, useCallback } from "react";
// import { Fingerprint, Delete, LogIn, Loader2, Clock } from "lucide-react";
// import { toast } from "sonner";

// // ================================================================
// // MÁY CHẤM CÔNG – KIOSK MODE
// // Giao diện 2 cột: Nhập PIN (trái) | Quét Vân Tay (phải)
// // Kết nối: POST /api/attendance
// // ================================================================

// export default function AttendancePage() {
//   const [employeeId, setEmployeeId] = useState("");
//   const [pin, setPin] = useState("");
//   const [activeField, setActiveField] = useState<"id" | "pin">("id");
//   const [loading, setLoading] = useState(false);
//   const [scanning, setScanning] = useState(false);
//   const [lastAction, setLastAction] = useState<string | null>(null);

//   // ---------- Numpad handler ----------
//   const handleNumPress = useCallback(
//     (num: string) => {
//       if (activeField === "id") {
//         setEmployeeId((prev) => (prev.length < 6 ? prev + num : prev));
//       } else {
//         setPin((prev) => (prev.length < 6 ? prev + num : prev));
//       }
//     },
//     [activeField]
//   );

//   const handleDelete = useCallback(() => {
//     if (activeField === "id") {
//       setEmployeeId((prev) => prev.slice(0, -1));
//     } else {
//       setPin((prev) => prev.slice(0, -1));
//     }
//   }, [activeField]);

//   const handleClear = useCallback(() => {
//     setEmployeeId("");
//     setPin("");
//     setActiveField("id");
//     setLastAction(null);
//   }, []);

//   // ---------- Gọi API chấm công ----------
//   const submitAttendance = async (
//     authMethod: "PASSWORD" | "FINGERPRINT",
//     fingerData?: string
//   ) => {
//     const empId = parseInt(employeeId, 10);
//     if (!empId) {
//       toast.error("Vui lòng nhập Mã Nhân Viên.");
//       return;
//     }

//     if (authMethod === "PASSWORD" && pin.length < 4) {
//       toast.error("Mã PIN phải có ít nhất 4 ký tự.");
//       return;
//     }

//     setLoading(true);
//     try {
//       const res = await fetch("/api/attendance", {
//         method: "POST",
//         headers: { "Content-Type": "application/json" },
//         body: JSON.stringify({
//           employee_id: empId,
//           shift_id: 1, // Ca mặc định
//           auth_method: authMethod,
//           pin_code: authMethod === "PASSWORD" ? pin : undefined,
//           finger_data: authMethod === "FINGERPRINT" ? fingerData : undefined,
//         }),
//       });

//       const data = await res.json();

//       if (data.success) {
//         const time = data.data?.check_out || data.data?.check_in;
//         const formattedTime = time
//           ? new Date(time).toLocaleTimeString("vi-VN", {
//               hour: "2-digit",
//               minute: "2-digit",
//             })
//           : "";
//         const actionLabel =
//           data.data?.action === "CHECK_IN" ? "Check-in" : "Check-out";

//         toast.success(`${actionLabel} thành công lúc ${formattedTime}`, {
//           description: `NV #${empId} · ${authMethod === "PASSWORD" ? "Mã PIN" : "Vân tay"}`,
//         });
//         setLastAction(`${actionLabel} · ${formattedTime}`);
//         setPin("");
//       } else {
//         toast.error(data.message || "Chấm công thất bại.");
//       }
//     } catch {
//       toast.error("Không thể kết nối đến máy chủ.");
//     } finally {
//       setLoading(false);
//     }
//   };

//   // ---------- Giả lập quét vân tay ----------
//   const handleFingerprint = async () => {
//     const empId = parseInt(employeeId, 10);
//     if (!empId) {
//       toast.error("Vui lòng nhập Mã Nhân Viên trước khi quét.");
//       return;
//     }

//     setScanning(true);
//     // Mô phỏng quá trình quét 2 giây
//     await new Promise((resolve) => setTimeout(resolve, 2000));
//     setScanning(false);

//     // Gửi chuỗi finger_data mẫu (Base64)
//     await submitAttendance("FINGERPRINT", btoa(`fingerprint_${empId}_${Date.now()}`));
//   };

//   // ---------- Numpad keys ----------
//   const numKeys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "⌫"];

//   return (
//     <div className="h-full flex flex-col">
//       {/* Header */}
//       <div className="flex items-center justify-between mb-6">
//         <div>
//           <h1 className="text-2xl font-bold tracking-tight">Máy Chấm Công</h1>
//           <p className="text-sm text-muted-foreground mt-1">
//             Nhập mã PIN hoặc quét vân tay để chấm công
//           </p>
//         </div>
//         <div className="flex items-center gap-2 text-sm text-muted-foreground">
//           <Clock className="size-4" />
//           <TimeDisplay />
//         </div>
//       </div>

//       {/* Main – 2 cột */}
//       <div className="flex-1 grid grid-cols-1 lg:grid-cols-2 gap-6">
//         {/* ===== CỘT TRÁI: Nhập PIN ===== */}
//         <div className="flex flex-col rounded-2xl border border-border bg-card p-6">
//           <h2 className="text-lg font-semibold mb-4">Nhập Mã PIN</h2>

//           {/* Ô hiển thị Employee ID */}
//           <label className="text-xs font-medium text-muted-foreground mb-1.5">
//             Mã Nhân Viên
//           </label>
//           <div
//             onClick={() => setActiveField("id")}
//             className={`rounded-lg border-2 px-4 py-3 mb-3 text-center text-2xl font-mono tracking-[0.3em] cursor-pointer transition-colors ${
//               activeField === "id"
//                 ? "border-primary bg-primary/5"
//                 : "border-border bg-muted/50"
//             }`}
//           >
//             {employeeId || (
//               <span className="text-muted-foreground/50">- - -</span>
//             )}
//           </div>

//           {/* Ô hiển thị PIN */}
//           <label className="text-xs font-medium text-muted-foreground mb-1.5">
//             Mã PIN
//           </label>
//           <div
//             onClick={() => setActiveField("pin")}
//             className={`rounded-lg border-2 px-4 py-3 mb-4 text-center text-2xl font-mono tracking-[0.5em] cursor-pointer transition-colors ${
//               activeField === "pin"
//                 ? "border-primary bg-primary/5"
//                 : "border-border bg-muted/50"
//             }`}
//           >
//             {pin ? "●".repeat(pin.length) : (
//               <span className="text-muted-foreground/50">· · · ·</span>
//             )}
//           </div>

//           {/* Numpad */}
//           <div className="grid grid-cols-3 gap-2 flex-1">
//             {numKeys.map((key, i) => {
//               if (key === "") return <div key={i} />;
//               if (key === "⌫") {
//                 return (
//                   <button
//                     key={i}
//                     onClick={handleDelete}
//                     className="flex items-center justify-center rounded-xl border border-border bg-muted/50 text-muted-foreground hover:bg-destructive/10 hover:text-destructive active:scale-95 transition-all text-lg font-medium"
//                   >
//                     <Delete className="size-5" />
//                   </button>
//                 );
//               }
//               return (
//                 <button
//                   key={i}
//                   onClick={() => handleNumPress(key)}
//                   className="flex items-center justify-center rounded-xl border border-border bg-background hover:bg-accent active:scale-95 transition-all text-xl font-semibold min-h-[3.5rem]"
//                 >
//                   {key}
//                 </button>
//               );
//             })}
//           </div>

//           {/* Nút Chấm Công */}
//           <div className="flex gap-2 mt-4">
//             <button
//               onClick={handleClear}
//               className="flex-1 rounded-xl border border-border py-3 text-sm font-medium text-muted-foreground hover:bg-muted transition-colors"
//             >
//               Xóa
//             </button>
//             <button
//               onClick={() => submitAttendance("PASSWORD")}
//               disabled={loading}
//               className="flex-[2] flex items-center justify-center gap-2 rounded-xl bg-primary text-primary-foreground py-3 text-sm font-semibold hover:bg-primary/90 active:scale-[0.98] transition-all disabled:opacity-50"
//             >
//               {loading ? (
//                 <Loader2 className="size-4 animate-spin" />
//               ) : (
//                 <LogIn className="size-4" />
//               )}
//               Chấm Công
//             </button>
//           </div>
//         </div>

//         {/* ===== CỘT PHẢI: Quét Vân Tay ===== */}
//         <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-card p-6">
//           <h2 className="text-lg font-semibold mb-6">Quét Vân Tay</h2>

//           {/* Vùng quét vân tay với hiệu ứng ripple */}
//           <div className="relative mb-8">
//             {/* Ripple rings */}
//             {scanning && (
//               <>
//                 <span className="absolute inset-0 rounded-full border-2 border-primary/30 animate-ping" />
//                 <span
//                   className="absolute inset-[-12px] rounded-full border-2 border-primary/20 animate-ping"
//                   style={{ animationDelay: "0.3s" }}
//                 />
//                 <span
//                   className="absolute inset-[-24px] rounded-full border-2 border-primary/10 animate-ping"
//                   style={{ animationDelay: "0.6s" }}
//                 />
//               </>
//             )}

//             <button
//               onClick={handleFingerprint}
//               disabled={loading || scanning}
//               className={`relative z-10 flex items-center justify-center size-40 rounded-full border-4 transition-all duration-300 ${
//                 scanning
//                   ? "border-primary bg-primary/10 scale-105"
//                   : "border-border bg-muted/30 hover:border-primary/50 hover:bg-primary/5 active:scale-95"
//               } disabled:cursor-not-allowed`}
//             >
//               {scanning ? (
//                 <Loader2 className="size-16 text-primary animate-spin" />
//               ) : (
//                 <Fingerprint className="size-16 text-muted-foreground transition-colors group-hover:text-primary" />
//               )}
//             </button>
//           </div>

//           <p className="text-sm text-muted-foreground text-center max-w-[240px]">
//             {scanning
//               ? "Đang quét vân tay... Vui lòng giữ ngón tay."
//               : "Đặt ngón tay lên cảm biến để chấm công nhanh."}
//           </p>

//           {/* Trạng thái lần chấm công gần nhất */}
//           {lastAction && (
//             <div className="mt-6 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 px-4 py-2.5 text-sm font-medium text-emerald-700 dark:text-emerald-400">
//               ✓ {lastAction}
//             </div>
//           )}
//         </div>
//       </div>
//     </div>
//   );
// }

// // ================================================================
// // Component hiển thị giờ realtime
// // ================================================================
// function TimeDisplay() {
//   const [time, setTime] = useState(new Date());

//   useState(() => {
//     const interval = setInterval(() => setTime(new Date()), 1000);
//     return () => clearInterval(interval);
//   });

//   return (
//     <span className="font-mono tabular-nums">
//       {time.toLocaleTimeString("vi-VN", {
//         hour: "2-digit",
//         minute: "2-digit",
//         second: "2-digit",
//       })}
//     </span>
//   );
// }



"use client";

import { useState, useEffect } from "react";
import { Fingerprint, LogIn, Loader2, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export default function AttendancePage() {
  const [employeeId, setEmployeeId] = useState("");
  const [pin, setPin] = useState("");
  const [activeField, setActiveField] = useState<"id" | "pin">("id");
  const [loading, setLoading] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [showSuccess, setShowSuccess] = useState<{ show: boolean; name: string; action: string }>({
    show: false,
    name: "",
    action: "",
  });

  // Tự động chuyển field khi ID đủ dài (VD: 4 ký tự)
  useEffect(() => {
    if (employeeId.length >= 4 && activeField === "id") {
      setActiveField("pin");
    }
  }, [employeeId, activeField]);

  // ---------- Xử lý Numpad ----------
  const handleNumPress = (num: string) => {
    if (activeField === "id") {
      setEmployeeId(prev => (prev.length < 6 ? prev + num : prev));
    } else {
      setPin(prev => (prev.length < 6 ? prev + num : prev));
    }
  };

  const handleDelete = () => {
    if (activeField === "id") setEmployeeId(prev => prev.slice(0, -1));
    else setPin(prev => prev.slice(0, -1));
  };

  // ---------- Gửi API Chấm Công ----------
  const submitAttendance = async (authMethod: "PASSWORD" | "FINGERPRINT", fingerData?: string) => {
    if (!employeeId) return toast.error("Vui lòng nhập Mã Nhân Viên.");
    if (authMethod === "PASSWORD" && pin.length < 4) return toast.error("Mã PIN không hợp lệ.");

    setLoading(true);
    try {
      const res = await fetch("/api/kiosk/check-in-out", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          employee_id: parseInt(employeeId),
          shift_id: 1,
          auth_method: authMethod,
          pin_code: authMethod === "PASSWORD" ? pin : undefined,
          finger_data: authMethod === "FINGERPRINT" ? fingerData : undefined,
        }),
      });

      const result = await res.json();

      if (result.success) {
        // Hiện Overlay thành công trong 3 giây
        setShowSuccess({
          show: true,
          name: result.data.action === "CHECK_IN" ? "XÁC NHẬN VÀO" : "XÁC NHẬN RA",
          action: `Nhân viên #${employeeId}`,
        });
        
        setTimeout(() => {
          setShowSuccess({ show: false, name: "", action: "" });
          setEmployeeId("");
          setPin("");
          setActiveField("id");
        }, 3000);
      } else {
        toast.error(result.message || "Xác thực thất bại.");
      }
    } catch (err) {
      toast.error("Lỗi kết nối máy chủ Oracle.");
    } finally {
      setLoading(false);
    }
  };

  const handleFingerprint = async () => {
    if (!employeeId) return toast.error("Nhập Mã NV trước khi quét.");
    setScanning(true);
    await new Promise(r => setTimeout(r, 2000));
    setScanning(false);
    await submitAttendance("FINGERPRINT", "dummy_finger_data");
  };

  return (
    <div className="relative min-h-[calc(100vh-120px)] flex flex-col p-4 md:p-8">
      {/* SUCCESS OVERLAY - LINH HỒN CỦA KIOSK */}
      {showSuccess.show && (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-emerald-500 text-white animate-in fade-in zoom-in duration-300 rounded-2xl">
          <CheckCircle2 className="size-32 mb-6 animate-bounce" />
          <h2 className="text-5xl font-black mb-2">{showSuccess.name}</h2>
          <p className="text-2xl opacity-90">{showSuccess.action}</p>
          <p className="mt-8 text-lg font-mono">Hệ thống sẽ tự động quay lại sau 3 giây...</p>
        </div>
      )}

      {/* Header */}
      <div className="flex justify-between items-end mb-8">
        <div>
          <h1 className="text-3xl font-black tracking-tight uppercase">Trạm Chấm Công</h1>
          <p className="text-muted-foreground">Vui lòng xác thực danh tính để ghi nhận giờ làm việc.</p>
        </div>
        <div className="text-right font-mono text-2xl font-bold text-primary">
          <TimeDisplay />
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-8 flex-1">
        {/* Cột 1: Numpad & PIN */}
        <div className="bg-card border-2 rounded-3xl p-8 shadow-sm flex flex-col justify-between">
          <div className="space-y-6">
            <div className="space-y-2">
              <label className="text-sm font-bold uppercase text-muted-foreground">Mã Nhân Viên</label>
              <div 
                onClick={() => setActiveField("id")}
                className={cn(
                  "h-16 flex items-center justify-center text-3xl font-mono tracking-widest rounded-2xl border-2 transition-all cursor-pointer",
                  activeField === "id" ? "border-primary bg-primary/5 ring-4 ring-primary/10" : "bg-muted/30"
                )}
              >
                {employeeId || <span className="opacity-20">000000</span>}
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-bold uppercase text-muted-foreground">Mã PIN Bảo Mật</label>
              <div 
                onClick={() => setActiveField("pin")}
                className={cn(
                  "h-16 flex items-center justify-center text-3xl tracking-[0.5em] rounded-2xl border-2 transition-all cursor-pointer",
                  activeField === "pin" ? "border-primary bg-primary/5 ring-4 ring-primary/10" : "bg-muted/30"
                )}
              >
                {pin ? "●".repeat(pin.length) : <span className="opacity-20 text-xl tracking-normal">Nhập PIN</span>}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 mt-8">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, "C", 0, "⌫"].map((k) => (
              <button
                key={k}
                onClick={() => {
                  if (k === "C") { setEmployeeId(""); setPin(""); setActiveField("id"); }
                  else if (k === "⌫") handleDelete();
                  else handleNumPress(k.toString());
                }}
                className="h-16 md:h-20 rounded-2xl border-2 text-2xl font-bold hover:bg-accent active:scale-95 transition-all shadow-sm"
              >
                {k}
              </button>
            ))}
          </div>

          <button
            onClick={() => submitAttendance("PASSWORD")}
            disabled={loading}
            className="w-full mt-6 h-16 bg-primary text-primary-foreground rounded-2xl text-xl font-black uppercase flex items-center justify-center gap-3 hover:opacity-90 transition-all"
          >
            {loading ? <Loader2 className="animate-spin" /> : <LogIn />}
            Xác nhận Chấm công
          </button>
        </div>

        {/* Cột 2: Vân tay */}
        <div className="bg-card border-2 rounded-3xl p-8 shadow-sm flex flex-col items-center justify-center text-center">
          <h2 className="text-2xl font-black mb-2 uppercase italic text-primary">Quét sinh trắc học</h2>
          <p className="text-muted-foreground mb-12">Sử dụng vân tay để thực hiện nhanh</p>

          <div className="relative group">
            {scanning && (
              <div className="absolute -inset-8 border-4 border-primary/20 rounded-full animate-ping" />
            )}
            <button
              onClick={handleFingerprint}
              disabled={scanning || loading}
              className={cn(
                "relative size-56 rounded-full border-8 flex items-center justify-center transition-all duration-500",
                scanning ? "border-primary bg-primary/10 scale-110 shadow-[0_0_50px_rgba(var(--primary),0.3)]" : "border-muted bg-muted/20 hover:border-primary/50"
              )}
            >
              <Fingerprint className={cn("size-24 transition-colors", scanning ? "text-primary" : "text-muted-foreground")} />
              {scanning && <div className="absolute inset-0 bg-gradient-to-t from-primary/20 to-transparent animate-pulse rounded-full" />}
            </button>
          </div>

          <div className="mt-12 space-y-2">
            <p className="text-lg font-bold">{scanning ? "ĐANG PHÂN TÍCH..." : "SẴN SÀNG QUÉT"}</p>
            <p className="text-sm text-muted-foreground px-12">
              Vui lòng đặt ngón tay đã đăng ký vào vùng cảm biến
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function TimeDisplay() {
  const [time, setTime] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  return <span>{time.toLocaleTimeString("vi-VN")}</span>;
}