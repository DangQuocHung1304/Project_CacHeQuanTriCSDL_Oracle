import { NextRequest, NextResponse } from "next/server";

import { getRoleFromRequest, hasAllowedRole } from "@/lib/api-auth";
import { executeQuery } from "@/lib/db";

interface AuditLogRow {
  LOG_ID: number;
  ACTION_TYPE: string | null;
  TABLE_NAME: string | null;
  RECORD_ID: number | null;
  OLD_VALUE: string | null;
  NEW_VALUE: string | null;
  CHANGED_BY: string | null;
  CHANGED_AT: string | null;
}

interface CountRow {
  TOTAL: number;
}

const ALLOWED_ACTIONS = ["INSERT", "UPDATE", "DELETE", "ENROLL"];

function sanitizePage(value: string | null, fallback: number): number {
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    return fallback;
  }
  return parsed;
}

export async function GET(request: NextRequest) {
  try {
    const role = getRoleFromRequest(request);
    if (!hasAllowedRole(role, ["ADMIN"])) {
      return NextResponse.json(
        { success: false, message: "Chỉ ADMIN mới được xem nhật ký thay đổi." },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const page = sanitizePage(searchParams.get("page"), 1);
    const pageSizeRaw = sanitizePage(searchParams.get("pageSize"), 10);
    const pageSize = Math.min(pageSizeRaw, 100);

    const tableNameFilterRaw = searchParams.get("tableName")?.trim() ?? "";
    const tableNameFilter = tableNameFilterRaw.toUpperCase();
    const hasTableFilter = tableNameFilter.length > 0;

    const actionTypeFilterRaw = searchParams.get("actionType")?.trim() ?? "";
    const actionTypeFilter = actionTypeFilterRaw.toUpperCase();
    const hasActionFilter = actionTypeFilter.length > 0;

    if (hasActionFilter && !ALLOWED_ACTIONS.includes(actionTypeFilter)) {
      return NextResponse.json(
        { success: false, message: "actionType không hợp lệ." },
        { status: 400 }
      );
    }

    const format = (searchParams.get("format") || "json").toLowerCase();
    const isCsv = format === "csv";

    const offset = (page - 1) * pageSize;

    const whereClauses: string[] = [];
    const baseBinds: Record<string, string> = {};

    if (hasTableFilter) {
      whereClauses.push("UPPER(Table_Name) = :table_name");
      baseBinds.table_name = tableNameFilter;
    }

    if (hasActionFilter) {
      whereClauses.push("UPPER(Action_Type) = :action_type");
      baseBinds.action_type = actionTypeFilter;
    }

    const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(" AND ")}` : "";

    const countSql = `SELECT COUNT(*) AS TOTAL FROM Audit_Logs ${whereSql}`;

    const dataSelectSql = `SELECT
         Log_ID,
         Action_Type,
         Table_Name,
         Record_ID,
         Old_Value,
         New_Value,
         Changed_By,
         TO_CHAR(Changed_At, 'YYYY-MM-DD HH24:MI:SS') AS Changed_At
       FROM Audit_Logs
       ${whereSql}
       ORDER BY Changed_At DESC`;

    const dataSql = isCsv
      ? dataSelectSql
      : `${dataSelectSql}
       OFFSET :offset_rows ROWS FETCH NEXT :page_size ROWS ONLY`;

    const countResult = await executeQuery<CountRow>(countSql, baseBinds);

    const rowsResult = await executeQuery<AuditLogRow>(
      dataSql,
      isCsv
        ? baseBinds
        : {
            ...baseBinds,
            offset_rows: offset,
            page_size: pageSize,
          }
    );

    const rows = rowsResult.rows ?? [];
    const total = Number(countResult.rows?.[0]?.TOTAL ?? 0);
    const totalPages = Math.max(1, Math.ceil(total / pageSize));

    if (isCsv) {
      const escapeCsv = (value: string | number | null): string => {
        if (value === null || value === undefined) {
          return "";
        }

        const str = String(value).replace(/"/g, '""');
        return `"${str}"`;
      };

      const header = [
        "Log_ID",
        "Action_Type",
        "Table_Name",
        "Record_ID",
        "Old_Value",
        "New_Value",
        "Changed_By",
        "Changed_At",
      ].join(",");

      const lines = rows.map((row) =>
        [
          row.LOG_ID,
          row.ACTION_TYPE,
          row.TABLE_NAME,
          row.RECORD_ID,
          row.OLD_VALUE,
          row.NEW_VALUE,
          row.CHANGED_BY,
          row.CHANGED_AT,
        ]
          .map((col) => escapeCsv(col ?? null))
          .join(",")
      );

      const csvContent = [header, ...lines].join("\n");
      const fileName = `audit_logs_${Date.now()}.csv`;

      return new NextResponse(csvContent, {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="${fileName}"`,
        },
      });
    }

    return NextResponse.json({
      success: true,
      data: rows,
      pagination: {
        page,
        pageSize,
        total,
        totalPages,
      },
      filters: {
        tableName: tableNameFilter || null,
        actionType: actionTypeFilter || null,
      },
    });
  } catch (error) {
    console.error("[API /admin/audit-logs] Lỗi:", error);
    const oraError = error as { message?: string };

    return NextResponse.json(
      {
        success: false,
        message: "Lỗi hệ thống khi truy vấn Audit Logs.",
        error: oraError.message,
      },
      { status: 500 }
    );
  }
}
