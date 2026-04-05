import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export interface DashboardAttendanceRow {
  EMPLOYEE_ID: number;
  FULL_NAME: string;
  CHECK_IN: string;
  CHECK_OUT: string | null;
  AUTH_METHOD: string | null;
  STATUS: string | null;
  WORK_STATUS: string;
}

interface AttendanceRealtimeTableProps {
  rows: DashboardAttendanceRow[];
  isLoading: boolean;
}

function formatTime(timestamp: string | null): string {
  if (!timestamp) {
    return "--:--";
  }

  const value = new Date(timestamp);
  if (Number.isNaN(value.getTime())) {
    return "--:--";
  }

  return value.toLocaleTimeString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
}

function getMethodLabel(authMethod: string | null): string {
  if (authMethod === "FINGERPRINT") return "Vân tay";
  if (authMethod === "PASSWORD") return "Mã PIN";
  return "-";
}

export function AttendanceRealtimeTable({ rows, isLoading }: AttendanceRealtimeTableProps) {
  return (
    <div className="rounded-xl border border-zinc-200/80">
      <Table>
        <TableHeader className="bg-zinc-50">
          <TableRow>
            <TableHead>ID</TableHead>
            <TableHead>Nhân viên</TableHead>
            <TableHead>Check In</TableHead>
            <TableHead>Thời gian cụ thể</TableHead>
            <TableHead>Phương thức</TableHead>
            <TableHead>Trạng thái</TableHead>
          </TableRow>
        </TableHeader>

        <TableBody>
          {isLoading ? (
            <TableRow>
              <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                Đang tải dữ liệu chấm công...
              </TableCell>
            </TableRow>
          ) : rows.length === 0 ? (
            <TableRow>
              <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                Không có dữ liệu cho ngày đã chọn.
              </TableCell>
            </TableRow>
          ) : (
            rows.map((row) => {
              const isLate = (row.STATUS ?? "").includes("muộn");

              return (
                <TableRow key={`${row.EMPLOYEE_ID}-${row.CHECK_IN}`}>
                  <TableCell className="font-medium">#{row.EMPLOYEE_ID}</TableCell>
                  <TableCell>{row.FULL_NAME}</TableCell>
                  <TableCell>{formatTime(row.CHECK_IN)}</TableCell>
                  <TableCell className="text-zinc-600">
                    {formatTime(row.CHECK_IN)} - {formatTime(row.CHECK_OUT)}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">{getMethodLabel(row.AUTH_METHOD)}</Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Badge
                        variant="outline"
                        className={
                          isLate
                            ? "border-rose-200 bg-rose-50 text-rose-700"
                            : "border-emerald-200 bg-emerald-50 text-emerald-700"
                        }
                      >
                        {row.STATUS ?? "Không xác định"}
                      </Badge>
                      <span className="text-xs text-zinc-500">{row.WORK_STATUS}</span>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })
          )}
        </TableBody>
      </Table>
    </div>
  );
}
