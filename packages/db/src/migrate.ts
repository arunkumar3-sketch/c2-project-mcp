import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { config as loadDotenv } from "dotenv";
import pg from "pg";

function loadEnvFiles(): void {
  const roots = [
    process.cwd(),
    join(process.cwd(), "../.."),
    join(process.cwd(), "../../.."),
  ];
  for (const root of roots) {
    const envPath = join(root, ".env");
    if (existsSync(envPath)) {
      loadDotenv({ path: envPath });
      return;
    }
  }
}

loadEnvFiles();

const { Pool } = pg;

const __dirname = dirname(fileURLToPath(import.meta.url));
const sqlDir = join(__dirname, "..", "sql");

async function main(): Promise<void> {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    console.error("DATABASE_URL is required");
    process.exit(1);
  }

  const pool = new Pool({ connectionString: databaseUrl });

  await pool.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id SERIAL PRIMARY KEY,
      filename TEXT NOT NULL UNIQUE,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
  `);

  const applied = await pool.query<{ filename: string }>(
    "SELECT filename FROM schema_migrations ORDER BY filename",
  );
  const appliedSet = new Set(applied.rows.map((r) => r.filename));

  const files = readdirSync(sqlDir)
    .filter((f) => f.endsWith(".sql"))
  .sort();

  for (const file of files) {
    if (appliedSet.has(file)) {
      console.log(`skip ${file}`);
      continue;
    }
    const sql = readFileSync(join(sqlDir, file), "utf8");
    console.log(`apply ${file}`);
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      await client.query(sql);
      await client.query(
        "INSERT INTO schema_migrations (filename) VALUES ($1)",
        [file],
      );
      await client.query("COMMIT");
    } catch (err) {
      await client.query("ROLLBACK");
      throw err;
    } finally {
      client.release();
    }
  }

  await pool.end();
  console.log("migrations complete");
}

main().catch((err) => {
  const pgErr = err as { code?: string };
  if (pgErr.code === "28P01") {
    console.error(
      "Postgres authentication failed. Either start the project database:\n" +
        "  docker compose up -d postgres\n" +
        "or set DATABASE_URL in .env to your local Postgres user/password.",
    );
  } else {
    console.error(err);
  }
  process.exit(1);
});