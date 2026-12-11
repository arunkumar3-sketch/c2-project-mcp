import { createHash, randomUUID } from "node:crypto";
import type { CallerTeamSlug } from "@ska/core";
import type { AuthMethod, TeamContext } from "@ska/core";
import type { DbPool } from "@ska/db";

export function hashApiKey(plaintext: string): string {
  return createHash("sha256").update(plaintext, "utf8").digest("hex");
}

export async function resolveApiKey(
  pool: DbPool,
  plaintextKey: string,
  correlationId?: string,
): Promise<TeamContext | null> {
  const keyHash = hashApiKey(plaintextKey);
  const res = await pool.query<{
    key_id: string;
    team_id: string;
    team_slug: CallerTeamSlug;
  }>(
    `SELECT k.id AS key_id, t.id AS team_id, t.slug AS team_slug
     FROM api_keys k
     JOIN teams t ON t.id = k.team_id
     WHERE k.key_hash = $1 AND k.revoked_at IS NULL`,
    [keyHash],
  );
  if (res.rowCount === 0) {
    return null;
  }
  const row = res.rows[0];
  return {
    teamId: row.team_id,
    teamSlug: row.team_slug,
    authMethod: "api_key" satisfies AuthMethod,
    keyId: row.key_id,
    correlationId: correlationId ?? randomUUID(),
  };
}