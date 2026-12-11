import {
  genericNotFoundPayload,
  type GenericNotFoundPayload,
} from "@ska/core";
import type { CallerTeamSlug } from "@ska/core";
import type { DbPool } from "@ska/db";
import { teamFilterSql } from "./acl.js";

export interface DocumentSection {
  doc_id: string;
  title: string;
  section_title: string;
  version: string;
  content: string;
}

export type DocumentSectionResult =
  | { ok: true; section: DocumentSection }
  | { ok: false; notFound: GenericNotFoundPayload };

export async function getDocumentSection(
  pool: DbPool,
  callerTeam: CallerTeamSlug,
  docId: string,
  sectionSlug: string,
): Promise<DocumentSectionResult> {
  const { clause, params } = teamFilterSql(callerTeam, 3);
  const sql = `
    SELECT
      d.doc_id,
      d.title,
      s.section_title,
      dv.version,
      c.content
    FROM chunks c
    JOIN sections s ON s.id = c.section_id
    JOIN document_versions dv ON dv.id = s.version_id AND dv.status = 'current'
    JOIN documents d ON d.id = dv.document_id
    WHERE d.doc_id = $1
      AND s.section_slug = $2
      AND ${clause}
    LIMIT 1
  `;

  const res = await pool.query(sql, [docId, sectionSlug, ...params]);
  if (res.rowCount === 0) {
    return { ok: false, notFound: genericNotFoundPayload() };
  }

  const row = res.rows[0];
  return {
    ok: true,
    section: {
      doc_id: row.doc_id as string,
      title: row.title as string,
      section_title: row.section_title as string,
      version: row.version as string,
      content: row.content as string,
    },
  };
}