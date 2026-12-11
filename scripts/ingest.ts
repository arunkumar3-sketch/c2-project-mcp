import { join } from "node:path";
import { bootstrapEnv, loadServerEnv } from "@ska/core";
import { createPool } from "@ska/db";
import { createEmbeddingModel } from "@ska/embeddings";
import { ingestDirectory } from "@ska/ingestion";

async function main(): Promise<void> {
  bootstrapEnv();
  const env = loadServerEnv();
  const defaultDocs = join(process.cwd(), "..", "sample_docs");
  const docsDir = process.env.SAMPLE_DOCS_PATH ?? defaultDocs;

  console.log(`Loading embedding model (first run downloads ~25MB)...`);
  const model = await createEmbeddingModel();
  const pool = createPool(env.DATABASE_URL);

  try {
    const { files } = await ingestDirectory(pool, model, docsDir);
    console.log(`Ingested ${files} files from ${docsDir}`);
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});