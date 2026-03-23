import oracledb, { Connection, BindParameters, Result } from "oracledb";

// =============================================================
// CẤU HÌNH GLOBAL CHO ORACLEDB
// Dựa trên kiểu dữ liệu trong Project_Info.md mục 3
// =============================================================

// BLOB (Fingerprint_Template) → tự động trả về Buffer khi SELECT
oracledb.fetchAsBuffer = [oracledb.BLOB];

// CLOB (Audit_Logs: Old_Value, New_Value) → tự động trả về string
oracledb.fetchAsString = [oracledb.CLOB];

// Trả kết quả dạng object { Column_Name: value } thay vì array
oracledb.outFormat = oracledb.OUT_FORMAT_OBJECT;

// =============================================================
// CẤU HÌNH KẾT NỐI (Environment Variables)
// User: ATTENDANCE_ADMIN | SID: xe | Host: localhost | Port: 1521
// =============================================================

const dbConfig = {
  user: process.env.DB_USER || "ATTENDANCE_ADMIN",
  password: process.env.DB_PASSWORD || "1",
  connectString: `${process.env.DB_HOST || "localhost"}:${process.env.DB_PORT || "1521"}/${
    process.env.DB_SERVICE_NAME || process.env.DB_SID || "xepdb1"
  }`,
};

// =============================================================
// CONNECTION POOL (Singleton)
// =============================================================

let poolCreated = false;

async function initializePool(): Promise<void> {
  if (poolCreated) return;

  try {
    await oracledb.createPool({
      ...dbConfig,
      poolAlias: "default",
      poolMin: 2,
      poolMax: 10,
      poolIncrement: 1,
      poolTimeout: 60,
      queueTimeout: 60000,
    });
    poolCreated = true;
    console.log("[DB] Connection pool khởi tạo thành công.");
  } catch (err) {
    console.error("[DB] Lỗi khởi tạo pool:", err);
    throw err;
  }
}

async function getConnection(): Promise<Connection> {
  await initializePool();
  return oracledb.getConnection("default");
}

// =============================================================
// executeQuery – Dùng cho SELECT & Views
// VD: VW_Daily_Attendance_Dashboard, VW_Monthly_Work_Summary
// =============================================================

async function executeQuery<T = Record<string, unknown>>(
  sql: string,
  binds: BindParameters = {}
): Promise<Result<T>> {
  let connection: Connection | undefined;
  try {
    connection = await getConnection();
    return await connection.execute<T>(sql, binds);
  } catch (err) {
    console.error("[DB] Query error:", err);
    throw err;
  } finally {
    if (connection) await connection.close();
  }
}

// =============================================================
// executeDML – Dùng cho INSERT / UPDATE / DELETE
// =============================================================

async function executeDML(
  sql: string,
  binds: BindParameters = {}
): Promise<Result<unknown>> {
  let connection: Connection | undefined;
  try {
    connection = await getConnection();
    return await connection.execute(sql, binds, { autoCommit: true });
  } catch (err) {
    console.error("[DB] DML error:", err);
    throw err;
  } finally {
    if (connection) await connection.close();
  }
}

// =============================================================
// executeProcedure – Gọi Stored Procedures an toàn
//
// Hỗ trợ tất cả SP trong ScriptKhoiTaoHeThong.sql:
//   SP_CheckIn_Out(p_employee_id, p_shift_id, p_auth_method)
//   SP_Secure_Enroll_Fingerprint(p_emp_id, p_raw_data)
//   SP_Monthly_Salary_Summary(p_emp_id, p_month, p_year, OUT p_total_hrs, OUT p_days_worked)
//   SP_Enroll_Employee_Full(p_full_name, p_email, p_dept_id, p_pin_hash, p_finger_data)
//
// Ví dụ sử dụng:
//
//   // Check-in nhân viên
//   await executeProcedure('SP_CheckIn_Out', {
//     p_employee_id: { val: 1,             type: oracledb.NUMBER, dir: oracledb.BIND_IN },
//     p_shift_id:    { val: 1,             type: oracledb.NUMBER, dir: oracledb.BIND_IN },
//     p_auth_method: { val: 'FINGERPRINT', type: oracledb.STRING, dir: oracledb.BIND_IN },
//   });
//
//   // Tổng hợp công tháng (có tham số OUT)
//   const res = await executeProcedure('SP_Monthly_Salary_Summary', {
//     p_emp_id:      { val: 1, type: oracledb.NUMBER, dir: oracledb.BIND_IN },
//     p_month:       { val: 3, type: oracledb.NUMBER, dir: oracledb.BIND_IN },
//     p_year:        { val: 2026, type: oracledb.NUMBER, dir: oracledb.BIND_IN },
//     p_total_hrs:   { type: oracledb.NUMBER, dir: oracledb.BIND_OUT },
//     p_days_worked: { type: oracledb.NUMBER, dir: oracledb.BIND_OUT },
//   });
//   console.log(res.outBinds); // { p_total_hrs: 160, p_days_worked: 22 }
// =============================================================

async function executeProcedure(
  procedureName: string,
  binds: Record<string, { val?: unknown; type: number; dir: number; maxSize?: number }>
): Promise<Result<unknown>> {
  let connection: Connection | undefined;

  const paramList = Object.keys(binds)
    .map((name) => `:${name}`)
    .join(", ");
  const plsql = `BEGIN ${procedureName}(${paramList}); END;`;

  try {
    connection = await getConnection();
    const result = await connection.execute(plsql, binds, { autoCommit: true });
    console.log(`[DB] ${procedureName} thực thi thành công.`);
    return result;
  } catch (err) {
    console.error(`[DB] Lỗi procedure '${procedureName}':`, err);
    throw err;
  } finally {
    if (connection) await connection.close();
  }
}

// =============================================================
// closePool – Gọi khi shutdown ứng dụng
// =============================================================

async function closePool(): Promise<void> {
  try {
    await oracledb.getPool("default").close(10);
    poolCreated = false;
    console.log("[DB] Pool đã đóng.");
  } catch (err) {
    console.error("[DB] Lỗi đóng pool:", err);
  }
}

// =============================================================
// EXPORTS
// =============================================================

export { getConnection, executeQuery, executeDML, executeProcedure, closePool, initializePool };
