declare module "oracledb" {
  interface PoolAttributes {
    poolAlias?: string;
    poolMin?: number;
    poolMax?: number;
    poolIncrement?: number;
    poolTimeout?: number;
    queueTimeout?: number;
    user?: string;
    password?: string;
    connectString?: string;
  }

  interface ExecuteOptions {
    autoCommit?: boolean;
    outFormat?: number;
  }

  interface Result<T = unknown> {
    rows?: T[];
    outBinds?: Record<string, unknown>;
    rowsAffected?: number;
    metaData?: Array<{ name: string }>;
  }

  interface Connection {
    execute<T = unknown>(
      sql: string,
      binds?: BindParameters | Record<string, unknown>,
      options?: ExecuteOptions
    ): Promise<Result<T>>;
    close(): Promise<void>;
  }

  type BindParameters = Record<string, unknown>;

  const BLOB: number;
  const CLOB: number;
  const NUMBER: number;
  const STRING: number;
  const BUFFER: number;
  const BIND_IN: number;
  const BIND_OUT: number;
  const BIND_INOUT: number;
  const OUT_FORMAT_OBJECT: number;
  const OUT_FORMAT_ARRAY: number;

  let fetchAsBuffer: number[];
  let fetchAsString: number[];
  let outFormat: number;

  interface Pool {
    close(drainTime?: number): Promise<void>;
  }

  function createPool(attrs: PoolAttributes): Promise<void>;
  function getConnection(poolAlias?: string): Promise<Connection>;
  function getPool(poolAlias?: string): Pool;

  export {
    Connection,
    BindParameters,
    Result,
    Pool,
    BLOB,
    CLOB,
    NUMBER,
    STRING,
    BUFFER,
    BIND_IN,
    BIND_OUT,
    BIND_INOUT,
    OUT_FORMAT_OBJECT,
    OUT_FORMAT_ARRAY,
    fetchAsBuffer,
    fetchAsString,
    outFormat,
    createPool,
    getConnection,
    getPool,
  };
}
