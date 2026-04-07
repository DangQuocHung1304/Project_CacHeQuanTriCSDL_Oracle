"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import Link from "next/link";
import {
  Users,
  UserPlus,
  Search,
  Trash2,
  RefreshCw,
  Fingerprint,
  ShieldOff,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { YearEndClosingPanel } from "@/components/dashboard/year-end-closing-panel";
import { AuditLogTable } from "@/components/dashboard/audit-log-table";
import { SalaryComparisonChart } from "@/components/dashboard/salary-comparison-chart";

// ================================================================
// Types – khớp API GET /api/employees
// ================================================================

interface EmployeeRow {
  EMPLOYEE_ID: number;
  FULL_NAME: string;
  EMAIL: string;
  DEPARTMENT_NAME: string | null;
  REGISTRATION_STATUS: string;
}

// ================================================================
// Page
// ================================================================

export default function EmployeeListPage() {
  const [rows, setRows] = useState<EmployeeRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState("");
  const [deletingId, setDeletingId] = useState<number | null>(null);

  // ── Fetch ──
  const fetchData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);

    try {
      const res = await fetch("/api/employees");
      const json = await res.json();
      if (json.success) {
        setRows(json.data);
        if (isRefresh) toast.success("Danh sách đã được cập nhật.");
      } else {
        toast.error(json.message || "Không thể tải danh sách.");
      }
    } catch {
      toast.error("Lỗi kết nối đến máy chủ.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // ── Delete ──
  const handleDelete = async (emp: EmployeeRow) => {
    if (!confirm(`Bạn có chắc muốn xóa nhân viên "${emp.FULL_NAME}" (ID: ${emp.EMPLOYEE_ID})?`)) return;

    setDeletingId(emp.EMPLOYEE_ID);
    try {
      const res = await fetch(`/api/employees?id=${emp.EMPLOYEE_ID}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (data.success) {
        toast.success(data.message);
        setRows((prev) => prev.filter((r) => r.EMPLOYEE_ID !== emp.EMPLOYEE_ID));
      } else {
        toast.error(data.message || "Xóa thất bại.");
      }
    } catch {
      toast.error("Lỗi kết nối đến máy chủ.");
    } finally {
      setDeletingId(null);
    }
  };

  // ── Filter ──
  const filtered = useMemo(() => {
    if (!search.trim()) return rows;
    const q = search.toLowerCase();
    return rows.filter(
      (r) =>
        r.FULL_NAME.toLowerCase().includes(q) ||
        r.EMAIL.toLowerCase().includes(q) ||
        String(r.EMPLOYEE_ID).includes(q)
    );
  }, [rows, search]);

  // ── Stats ──
  const totalFingerprint = rows.filter(
    (r) => r.REGISTRATION_STATUS === "Đã đăng ký"
  ).length;

  // ================================================================
  // RENDER
  // ================================================================

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Quản Lý Nhân Sự
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {rows.length} nhân viên · {totalFingerprint} đã đăng ký vân tay
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => fetchData(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-2 text-sm font-medium hover:bg-accent transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`size-4 ${refreshing ? "animate-spin" : ""}`} />
            Làm mới
          </button>
          <Link
            href="/employees/enroll"
            className="inline-flex items-center gap-2 rounded-lg bg-primary text-primary-foreground px-4 py-2 text-sm font-semibold hover:bg-primary/90 transition-colors"
          >
            <UserPlus className="size-4" />
            Đăng ký mới
          </Link>
        </div>
      </div>

      <YearEndClosingPanel />

      <SalaryComparisonChart />

      <AuditLogTable />

      {/* Table Card */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div>
              <CardTitle>Danh sách nhân viên</CardTitle>
              <CardDescription>
                Truy vấn từ VW_Fingerprint_Registration_Status · Oracle
              </CardDescription>
            </div>
            {/* Search */}
            <div className="relative w-full sm:w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
              <Input
                placeholder="Tìm theo tên, email, ID..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>
          </div>
        </CardHeader>

        <CardContent>
          {loading ? (
            <div className="space-y-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="flex items-center gap-4">
                  <Skeleton className="h-4 w-8" />
                  <Skeleton className="h-4 w-36" />
                  <Skeleton className="h-4 w-44" />
                  <Skeleton className="h-4 w-20" />
                  <Skeleton className="h-5 w-24 rounded-full" />
                  <Skeleton className="h-8 w-8 rounded-md" />
                </div>
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
              <Users className="size-10 mb-3 opacity-40" />
              <p className="text-sm">
                {search
                  ? "Không tìm thấy nhân viên phù hợp."
                  : "Chưa có nhân viên trong hệ thống."}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-16">ID</TableHead>
                    <TableHead>Họ tên</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Phòng ban</TableHead>
                    <TableHead>Vân tay</TableHead>
                    <TableHead className="w-20">Thao tác</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((row) => (
                    <TableRow key={row.EMPLOYEE_ID}>
                      <TableCell className="font-mono text-muted-foreground">
                        {row.EMPLOYEE_ID}
                      </TableCell>
                      <TableCell className="font-medium">
                        {row.FULL_NAME}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {row.EMAIL}
                      </TableCell>
                      <TableCell>
                        {row.DEPARTMENT_NAME ? (
                          <Badge variant="secondary">{row.DEPARTMENT_NAME}</Badge>
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {row.REGISTRATION_STATUS === "Đã đăng ký" ? (
                          <Badge className="bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400 border-0">
                            <Fingerprint className="size-3 mr-1" />
                            Đã đăng ký
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="text-muted-foreground">
                            <ShieldOff className="size-3 mr-1" />
                            Chưa đăng ký
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        <button
                          onClick={() => handleDelete(row)}
                          disabled={deletingId === row.EMPLOYEE_ID}
                          className="inline-flex items-center justify-center size-8 rounded-md text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors disabled:opacity-50"
                          title={`Xóa ${row.FULL_NAME}`}
                        >
                          {deletingId === row.EMPLOYEE_ID ? (
                            <Loader2 className="size-4 animate-spin" />
                          ) : (
                            <Trash2 className="size-4" />
                          )}
                        </button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
  
}
