import pg from "pg";

const { Pool } = pg;

export type DbPool = pg.Pool;

export function createPool(connectionString: string): DbPool {
  return new Pool({ connectionString, max: 10 });
}

export async function checkDatabaseHealth(pool: DbPool): Promise<{
  ok: boolean;
  latencyMs: number;
  error?: string;
}> {
  const start = Date.now();
  try {
    await pool.query("SELECT 1");
    return { ok: true, latencyMs: Date.now() - start };
  } catch (err) {
    return {
      ok: false,
      latencyMs: Date.now() - start,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}