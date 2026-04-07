"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Fingerprint, Loader2, ShieldCheck } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

interface AuditLogItem {
  LOG_ID: number;
  ACTION_TYPE: string | null;
  TABLE_NAME: string | null;
  RECORD_ID: number | null;
  OLD_VALUE: string | null;
  NEW_VALUE: string | null;
  CHANGED_BY: string | null;
  CHANGED_AT: string | null;
}

interface AuditLogApiResponse {
  success: boolean;
  data: AuditLogItem[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
  message?: string;
}

const ACTION_FILTERS = ["ALL", "INSERT", "UPDATE", "DELETE", "ENROLL"] as const;
type ActionFilter = (typeof ACTION_FILTERS)[number];

function shortText(value: string | null, limit = 90): string {
  if (!value) return "-";
  if (value.length <= limit) return value;
  return `${value.slice(0, limit)}...`;
}

export function AuditLogTable() {
  const [rows, setRows] = useState<AuditLogItem[]>([]);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [tableName, setTableName] = useState("");
  const [actionType, setActionType] = useState<ActionFilter>("ALL");
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const query = new URLSearchParams({
        page: String(page),
        pageSize: String(pageSize),
      });

      if (tableName.trim()) {
        query.set("tableName", tableName.trim().toUpperCase());
      }

      if (actionType !== "ALL") {
        query.set("actionType", actionType);
      }

      const response = await fetch(`/api/admin/audit-logs?${query.toString()}`, {
        cache: "no-store",
      });

      const payload = (await response.json()) as AuditLogApiResponse;
      if (!response.ok || !payload.success) {
        throw new Error(payload.message || "Không tải được Audit Logs.");
      }

      setRows(payload.data ?? []);
      setTotalPages(payload.pagination?.totalPages || 1);
      setTotal(payload.pagination?.total || 0);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Không thể tải dữ liệu nhật ký.";
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, [actionType, page, pageSize, tableName]);

  const exportCsv = async () => {
    try {
      const query = new URLSearchParams({ format: "csv" });

      if (tableName.trim()) {
        query.set("tableName", tableName.trim().toUpperCase());
      }

      if (actionType !== "ALL") {
        query.set("actionType", actionType);
      }

      const response = await fetch(`/api/admin/audit-logs?${query.toString()}`);
      if (!response.ok) {
        throw new Error("Không thể xuất báo cáo CSV.");
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `audit_logs_${Date.now()}.csv`;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      URL.revokeObjectURL(url);
      toast.success("Đã xuất báo cáo CSV thành công.");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Không thể xuất CSV.";
      toast.error(message);
    }
  };

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const fingerprintHighlights = useMemo(
    () =>
      rows.filter((row: AuditLogItem) => {
        const table = (row.TABLE_NAME || "").toUpperCase();
        const action = (row.ACTION_TYPE || "").toUpperCase();
        return table.includes("FINGER") && (action === "ENROLL" || action === "UPDATE");
      }).length,
    [rows]
  );

  return (
    <Card className="border-emerald-200/80 bg-gradient-to-br from-white to-emerald-50/40 shadow-sm">
      <CardHeader>
        <CardTitle className="text-emerald-900">Audit Logs</CardTitle>
        <CardDescription>
          Theo dõi thay đổi dữ liệu (INSERT/UPDATE/DELETE) và log bảo mật vân tay.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
          <div className="md:col-span-2">
            <Label htmlFor="audit-table-filter">Lọc theo Table_Name</Label>
            <Input
              id="audit-table-filter"
              value={tableName}
              onChange={(event: { target: { value: string } }) => {
                setTableName(event.target.value);
                setPage(1);
              }}
              placeholder="Ví dụ: ATTENDANCE hoặc FINGERPRINTS"
              className="border-emerald-200 focus-visible:border-emerald-500 focus-visible:ring-emerald-500/30"
            />
          </div>

          <div className="rounded-lg border border-emerald-200 bg-white/80 p-3 text-sm text-emerald-900 md:col-span-2">
            <p>
              Tổng log: <span className="font-semibold">{total}</span>
            </p>
            <p className="mt-1 flex items-center gap-1">
              <Fingerprint className="size-4 text-emerald-700" />
              ENROLL/UPDATE vân tay trong trang hiện tại: <span className="font-semibold">{fingerprintHighlights}</span>
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap gap-2">
            {ACTION_FILTERS.map((filterAction) => (
              <Button
                key={filterAction}
                type="button"
                size="sm"
                variant={actionType === filterAction ? "default" : "outline"}
                className={actionType === filterAction ? "bg-emerald-600 text-white hover:bg-emerald-700" : "border-emerald-200"}
                onClick={() => {
                  setActionType(filterAction);
                  setPage(1);
                }}
              >
                {filterAction}
              </Button>
            ))}
          </div>

          <Button type="button" onClick={exportCsv} className="bg-emerald-600 text-white hover:bg-emerald-700">
            Xuất báo cáo CSV
          </Button>
        </div>

        {loading ? (
          <div className="space-y-2">
            {Array.from({ length: 8 }).map((_, index) => (
              <Skeleton key={index} className="h-8 w-full" />
            ))}
          </div>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-emerald-100 bg-white">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>ID</TableHead>
                  <TableHead>Action</TableHead>
                  <TableHead>Table</TableHead>
                  <TableHead>Changed By</TableHead>
                  <TableHead>Changed At</TableHead>
                  <TableHead>Giá trị cũ</TableHead>
                  <TableHead>Giá trị mới</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center text-muted-foreground">
                      Không có dữ liệu log phù hợp bộ lọc.
                    </TableCell>
                  </TableRow>
                ) : (
                  rows.map((row: AuditLogItem) => {
                    const action = (row.ACTION_TYPE || "-").toUpperCase();
                    const isFingerprintSecurity =
                      (row.TABLE_NAME || "").toUpperCase().includes("FINGER") &&
                      (action === "ENROLL" || action === "UPDATE");

                    return (
                      <TableRow key={row.LOG_ID} className={action === "DELETE" ? "bg-rose-50/80 hover:bg-rose-100/70" : ""}>
                        <TableCell className="font-mono text-xs">{row.LOG_ID}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className="border-emerald-200 text-emerald-800">
                            {action}
                          </Badge>
                        </TableCell>
                        <TableCell className="font-medium">{row.TABLE_NAME || "-"}</TableCell>
                        <TableCell>{row.CHANGED_BY || "-"}</TableCell>
                        <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                          {row.CHANGED_AT || "-"}
                        </TableCell>
                        <TableCell className="max-w-[260px] align-top text-xs text-zinc-600">
                          <pre className="whitespace-pre-wrap break-words">{shortText(row.OLD_VALUE)}</pre>
                        </TableCell>
                        <TableCell className="max-w-[260px] align-top text-xs text-zinc-600">
                          <div className="space-y-1">
                            <pre className="whitespace-pre-wrap break-words">{shortText(row.NEW_VALUE)}</pre>
                            {isFingerprintSecurity ? (
                              <Badge className="border-0 bg-emerald-100 text-emerald-700">
                                <ShieldCheck className="mr-1 size-3" />
                                Log bảo mật vân tay
                              </Badge>
                            ) : null}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>
        )}

        <div className="flex items-center justify-end gap-2">
          <Button type="button" variant="outline" onClick={() => setPage((prev: number) => Math.max(1, prev - 1))} disabled={page <= 1 || loading}>
            Trang trước
          </Button>
          <span className="text-sm text-muted-foreground">
            Trang {page}/{totalPages}
          </span>
          <Button type="button" variant="outline" onClick={() => setPage((prev: number) => Math.min(totalPages, prev + 1))} disabled={page >= totalPages || loading}>
            Trang sau
          </Button>
          {loading ? <Loader2 className="size-4 animate-spin text-emerald-700" /> : null}
        </div>
      </CardContent>
    </Card>
  );
}
