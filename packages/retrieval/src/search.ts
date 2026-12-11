import type { CallerTeamSlug } from "@ska/core";
import type { DbPool } from "@ska/db";
import type { EmbeddingModel } from "@ska/embeddings";
import { teamFilterSql } from "./acl.js";
import { rerankCandidates, type RankCandidate } from "./rerank.js";

export interface SearchResult {
  doc_id: string;
  title: string;
  section_slug: string;
  section_title: string;
  version: string;
  snippet: string;
  score: number;
}

export interface SearchOptions {
  limit?: number;
  topK?: number;
}

function vectorLiteral(vec: number[]): string {
  return `[${vec.join(",")}]`;
}

export async function searchKnowledge(
  pool: DbPool,
  model: EmbeddingModel,
  callerTeam: CallerTeamSlug,
  query: string,
  options: SearchOptions = {},
): Promise<SearchResult[]> {
  const topK = options.topK ?? 20;
  const limit = options.limit ?? 5;
  const queryVec = await model.embedQuery(query);
  const { clause, params } = teamFilterSql(callerTeam, 2);

  const sql = `
    SELECT
      c.id,
      c.content,
      1 - (c.embedding <=> $1::vector) AS vector_score,
      d.doc_id,
      d.title,
      s.section_slug,
      s.section_title,
      dv.version
    FROM chunks c
    JOIN sections s ON s.id = c.section_id
    JOIN document_versions dv ON dv.id = s.version_id AND dv.status = 'current'
    JOIN documents d ON d.id = dv.document_id
    WHERE ${clause}
    ORDER BY c.embedding <=> $1::vector
    LIMIT ${topK}
  `;

  const res = await pool.query(sql, [vectorLiteral(queryVec), ...params]);

  const candidates: RankCandidate[] = res.rows.map((row) => ({
    id: row.id as string,
    content: row.content as string,
    vectorScore: Number(row.vector_score),
    doc_id: row.doc_id as string,
    title: row.title as string,
    section_slug: row.section_slug as string,
    section_title: row.section_title as string,
    version: row.version as string,
    snippet: truncate(row.content as string, 320),
  }));

  const ranked = rerankCandidates(query, candidates, limit);

  return ranked.map((c) => ({
    doc_id: c.doc_id,
    title: c.title,
    section_slug: c.section_slug,
    section_title: c.section_title,
    version: c.version,
    snippet: c.snippet,
    score: c.vectorScore,
  }));
}

function truncate(text: string, max: number): string {
  if (text.length <= max) {
    return text;
  }
  return `${text.slice(0, max - 3)}...`;
}