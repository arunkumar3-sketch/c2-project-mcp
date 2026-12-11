import { bootstrapEnv, loadServerEnv } from "@ska/core";
import { createPool } from "@ska/db";
import { hashApiKey } from "@ska/auth";

const TEAMS = [
  { slug: "hr", name: "Human Resources" },
  { slug: "finance", name: "Finance" },
  { slug: "general", name: "General Staff" },
] as const;

const KEYS = [
  { label: "hr assessment key", team: "hr", plaintext: "hr_key" },
  { label: "finance assessment key", team: "finance", plaintext: "finance_key" },
  { label: "general assessment key", team: "general", plaintext: "general_key" },
  { label: "revoked test key", team: "general", plaintext: "revoked_key", revoked: true },
] as const;

async function main(): Promise<void> {
  bootstrapEnv();
  const env = loadServerEnv();
  const pool = createPool(env.DATABASE_URL);

  try {
    for (const team of TEAMS) {
      await pool.query(
        `INSERT INTO teams (slug, name) VALUES ($1, $2)
         ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name`,
        [team.slug, team.name],
      );
    }

    for (const key of KEYS) {
      const teamRes = await pool.query<{ id: string }>(
        `SELECT id FROM teams WHERE slug = $1`,
        [key.team],
      );
      const teamId = teamRes.rows[0]?.id;
      if (!teamId) {
        throw new Error(`Team not found: ${key.team}`);
      }
      const keyHash = hashApiKey(key.plaintext);
      const revoked = "revoked" in key && key.revoked ? new Date() : null;
      await pool.query(
        `INSERT INTO api_keys (team_id, key_hash, label, revoked_at)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (key_hash) DO UPDATE
           SET team_id = EXCLUDED.team_id,
               label = EXCLUDED.label,
               revoked_at = EXCLUDED.revoked_at`,
        [teamId, keyHash, key.label, revoked],
      );
    }

    console.log("Seeded teams and API keys (plaintext keys documented in README only).");
    console.log("Assessment keys: hr_key, finance_key, general_key");
    console.log("Revoked key for tests: revoked_key");
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});