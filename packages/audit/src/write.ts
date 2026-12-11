import type { AuthMethod } from "@ska/core";
import type { DbPool } from "@ska/db";

const MAX_QUERY_LENGTH = 500;

export interface AuditEntry {
  teamSlug: string | null;
  authType: AuthMethod | "none";
  toolOrRoute: string;
  queryRedacted: string | null;
  outcome: string;
  meta?: Record<string, unknown>;
}

export function redactQuery(query: string | null | undefined): string | null {
  if (!query) {
    return null;
  }
  const trimmed = query.replace(/\s+/g, " ").trim();
  if (trimmed.length <= MAX_QUERY_LENGTH) {
    return trimmed;
  }
  return `${trimmed.slice(0, MAX_QUERY_LENGTH - 3)}...`;
}

export async function writeAudit(
  pool: DbPool,
  entry: AuditEntry,
): Promise<void> {
  await pool.query(
    `INSERT INTO audit_logs (team_slug, auth_type, tool_or_route, query_redacted, outcome, meta)
     VALUES ($1, $2, $3, $4, $5, $6::jsonb)`,
    [
      entry.teamSlug,
      entry.authType,
      entry.toolOrRoute,
      entry.queryRedacted,
      entry.outcome,
      JSON.stringify(entry.meta ?? {}),
    ],
  );
}