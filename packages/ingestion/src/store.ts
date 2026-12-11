import type { DbPool } from "@ska/db";
import type { EmbeddingModel } from "@ska/embeddings";
import type { ParsedMarkdownDocument } from "./parse-markdown.js";

function vectorLiteral(vec: number[]): string {
  return `[${vec.join(",")}]`;
}

export async function storeParsedDocument(
  pool: DbPool,
  model: EmbeddingModel,
  doc: ParsedMarkdownDocument,
): Promise<void> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const docRow = await client.query<{ id: string }>(
      `INSERT INTO documents (doc_id, team, title)
       VALUES ($1, $2, $3)
       ON CONFLICT (doc_id) DO UPDATE SET team = EXCLUDED.team, title = EXCLUDED.title
       RETURNING id`,
      [doc.meta.doc_id, doc.meta.team, doc.meta.title],
    );
    const documentId = docRow.rows[0].id;

    const versionRow = await client.query<{ id: string }>(
      `INSERT INTO document_versions (document_id, version, doc_date, status)
       VALUES ($1, $2, $3::date, $4)
       ON CONFLICT (document_id, version) DO UPDATE
         SET doc_date = EXCLUDED.doc_date, status = EXCLUDED.status, indexed_at = now()
       RETURNING id`,
      [documentId, doc.meta.version, doc.meta.date, doc.meta.status],
    );
    const versionId = versionRow.rows[0].id;

    if (doc.meta.status === "current") {
      await client.query(
        `UPDATE document_versions
         SET status = 'superseded'
         WHERE document_id = $1 AND id <> $2 AND status = 'current'`,
        [documentId, versionId],
      );
      await client.query(
        `UPDATE document_versions SET status = 'current' WHERE id = $1`,
        [versionId],
      );
    }

    await client.query(`DELETE FROM sections WHERE version_id = $1`, [versionId]);

    const texts = doc.sections.map((s) => s.content);
    const embeddings =
      texts.length > 0 ? await model.embed(texts) : [];

    const sectionIdBySlug = new Map<string, string>();

    for (let i = 0; i < doc.sections.length; i++) {
      const section = doc.sections[i];
      const parentId = section.parent_slug
        ? sectionIdBySlug.get(section.parent_slug)
        : null;

      const secRes = await client.query<{ id: string }>(
        `INSERT INTO sections
           (version_id, section_slug, section_title, level, parent_section_id, order_index)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING id`,
        [
          versionId,
          section.section_slug,
          section.section_title,
          section.level,
          parentId ?? null,
          section.order_index,
        ],
      );
      const sectionId = secRes.rows[0].id;
      sectionIdBySlug.set(section.section_slug, sectionId);

      const embedding = embeddings[i];
      const metadata = {
        doc_id: doc.meta.doc_id,
        team: doc.meta.team,
        version: doc.meta.version,
        title: doc.meta.title,
        section_title: section.section_title,
        section_slug: section.section_slug,
      };

      await client.query(
        `INSERT INTO chunks (section_id, content, embedding, metadata)
         VALUES ($1, $2, $3::vector, $4::jsonb)`,
        [
          sectionId,
          section.content,
          vectorLiteral(embedding),
          JSON.stringify(metadata),
        ],
      );
    }

    await client.query("COMMIT");
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  } finally {
    client.release();
  }
}