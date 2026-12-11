import { readdir } from "node:fs/promises";
import { extname, join } from "node:path";
import type { DbPool } from "@ska/db";
import type { EmbeddingModel } from "@ska/embeddings";
import { loadDocumentFile } from "./load-file.js";
import { storeParsedDocument } from "./store.js";

const SUPPORTED = new Set([".md", ".markdown", ".pdf", ".docx"]);

export async function ingestDirectory(
  pool: DbPool,
  model: EmbeddingModel,
  directory: string,
): Promise<{ files: number }> {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = entries
    .filter((e) => e.isFile())
    .map((e) => e.name)
    .filter((name) => SUPPORTED.has(extname(name).toLowerCase()))
    .sort();

  for (const name of files) {
    const path = join(directory, name);
    console.log(`ingest ${name}`);
    const parsed = await loadDocumentFile(path);
    await storeParsedDocument(pool, model, parsed);
  }

  return { files: files.length };
}