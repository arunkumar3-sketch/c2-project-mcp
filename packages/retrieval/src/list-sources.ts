import type { CallerTeamSlug } from "@ska/core";
import type { DbPool } from "@ska/db";
import { teamFilterSql } from "./acl.js";

export interface SourceDocument {
  doc_id: string;
  title: string;
  team: string;
  version: string;
  date: string | null;
}

export async function listSources(
  pool: DbPool,
  callerTeam: CallerTeamSlug,
): Promise<SourceDocument[]> {
  const { clause, params } = teamFilterSql(callerTeam, 1);
  const sql = `
    SELECT DISTINCT ON (d.doc_id)
      d.doc_id,
      d.title,
      d.team,
      dv.version,
      dv.doc_date
    FROM documents d
    JOIN document_versions dv ON dv.document_id = d.id AND dv.status = 'current'
    WHERE ${clause}
    ORDER BY d.doc_id, dv.indexed_at DESC
  `;

  const res = await pool.query(sql, params);
  return res.rows.map((row) => ({
    doc_id: row.doc_id as string,
    title: row.title as string,
    team: row.team as string,
    version: row.version as string,
    date: row.doc_date ? String(row.doc_date).slice(0, 10) : null,
  }));
}