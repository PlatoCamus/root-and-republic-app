import { Pool, type QueryResult, type QueryResultRow } from "pg";

declare global {
  var __rrPool: Pool | undefined;
}

function sslConfig(connectionString: string) {
  if (process.env.PGSSLMODE === "disable") return false;
  if (
    connectionString.includes("localhost") ||
    connectionString.includes("127.0.0.1")
  ) {
    return false;
  }
  return { rejectUnauthorized: false };
}

export function getPool(): Pool {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is required.");
  }

  if (!global.__rrPool) {
    global.__rrPool = new Pool({
      connectionString,
      ssl: sslConfig(connectionString),
    });
  }

  return global.__rrPool;
}

export async function query<T extends QueryResultRow>(
  text: string,
  params: unknown[] = [],
): Promise<QueryResult<T>> {
  return getPool().query<T>(text, params);
}
