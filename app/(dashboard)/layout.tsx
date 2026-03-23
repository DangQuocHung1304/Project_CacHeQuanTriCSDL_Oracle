"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  UserPlus,
  Users,
  Fingerprint,
  ExternalLink,
} from "lucide-react";
import { Toaster } from "@/components/ui/sonner";

const navItems = [
  { label: "Tổng quan", href: "/dashboard", icon: LayoutDashboard },
  { label: "Quản lý nhân viên", href: "/employees/list", icon: Users },
  { label: "Đăng ký nhân viên", href: "/employees/enroll", icon: UserPlus },
];

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  return (
    <div className="flex h-screen bg-background">
      {/* ── Sidebar ── */}
      <aside className="w-[250px] shrink-0 flex flex-col bg-zinc-950 text-zinc-300">
        {/* Logo */}
        <div className="flex items-center gap-2.5 px-5 py-5">
          <div className="flex items-center justify-center size-8 rounded-lg bg-primary">
            <Fingerprint className="size-4 text-primary-foreground" />
          </div>
          <span className="text-[15px] font-semibold tracking-tight text-white">
            Chấm công
          </span>
        </div>

        {/* Divider */}
        <div className="mx-4 border-t border-white/10" />

        {/* Navigation */}
        <nav className="flex-1 px-3 py-4 space-y-0.5">
          <p className="px-3 pb-2 text-[11px] font-medium uppercase tracking-wider text-zinc-500">
            Quản lý
          </p>

          {navItems.map((item) => {
            const isActive =
              pathname === item.href || pathname.startsWith(item.href + "/");
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-all duration-150 ${
                  isActive
                    ? "bg-white/10 text-white"
                    : "text-zinc-400 hover:bg-white/[0.06] hover:text-zinc-100"
                }`}
              >
                <item.icon
                  className={`size-[18px] transition-colors ${
                    isActive
                      ? "text-primary"
                      : "text-zinc-500 group-hover:text-zinc-300"
                  }`}
                />
                {item.label}
              </Link>
            );
          })}

          {/* Divider */}
          <div className="!my-3 mx-1 border-t border-white/10" />

          <p className="px-3 pb-2 text-[11px] font-medium uppercase tracking-wider text-zinc-500">
            Thiết bị
          </p>

          {/* Máy Chấm Công – mở tab mới */}
          <Link
            href="/attendance"
            target="_blank"
            className="group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-zinc-400 hover:bg-white/[0.06] hover:text-zinc-100 transition-all duration-150"
          >
            <Fingerprint className="size-[18px] text-zinc-500 group-hover:text-zinc-300 transition-colors" />
            Máy chấm công
            <ExternalLink className="size-3 ml-auto opacity-0 group-hover:opacity-60 transition-opacity" />
          </Link>
        </nav>

        {/* Footer */}
        <div className="px-5 py-4 border-t border-white/10">
          <p className="text-[11px] text-zinc-600">
            © 2026 Hệ thống chấm công
          </p>
        </div>
      </aside>

      {/* ── Main Content ── */}
      <main className="flex-1 overflow-y-auto p-6">{children}</main>

      {/* Toast */}
      <Toaster richColors position="bottom-right" />
    </div>
  );
}