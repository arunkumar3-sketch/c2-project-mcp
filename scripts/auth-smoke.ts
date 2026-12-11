import { bootstrapEnv, GENERIC_NOT_FOUND_MESSAGE } from "@ska/core";
import { createPool } from "@ska/db";
import {
  getDocumentSection,
  listSources,
  searchKnowledge,
} from "@ska/retrieval";
import { createEmbeddingModel } from "@ska/embeddings";

const BASE = process.env.SMOKE_API_URL ?? "http://localhost:4000";

async function fetchJson(
  path: string,
  init?: RequestInit,
): Promise<{ status: number; body: unknown }> {
  const res = await fetch(`${BASE}${path}`, init);
  const body = await res.json().catch(() => ({}));
  return { status: res.status, body };
}

async function main(): Promise<void> {
  bootstrapEnv();
  const pool = createPool(process.env.DATABASE_URL!);
  const model = await createEmbeddingModel();

  let failed = 0;

  const noKey = await fetchJson("/sources");
  if (noKey.status !== 401) {
    console.error("A5 expected 401 without key, got", noKey.status);
    failed++;
  }

  const badKey = await fetchJson("/sources", {
    headers: { Authorization: "Bearer invalid_key" },
  });
  if (badKey.status !== 401) {
    console.error("A6 invalid key expected 401, got", badKey.status);
    failed++;
  }

  const revoked = await fetchJson("/sources", {
    headers: { Authorization: "Bearer revoked_key" },
  });
  if (revoked.status !== 401) {
    console.error("A6 revoked key expected 401, got", revoked.status);
    failed++;
  }

  const financeSearch = await searchKnowledge(
    pool,
    model,
    "finance",
    "salary bands",
    { limit: 5 },
  );
  const hrLeaks = financeSearch.filter((r) => r.doc_id.startsWith("hr-"));
  if (hrLeaks.length > 0) {
    console.error("A1 finance search leaked HR docs:", hrLeaks.map((r) => r.doc_id));
    failed++;
  }

  const financeSection = await getDocumentSection(
    pool,
    "finance",
    "hr-salary-bands",
    "band-structure",
  );
  if (
    financeSection.ok ||
    financeSection.notFound.message !== GENERIC_NOT_FOUND_MESSAGE
  ) {
    console.error("A2 restricted section should generic not_found");
    failed++;
  }

  const fakeSection = await getDocumentSection(
    pool,
    "finance",
    "fake-doc-id",
    "fake-section",
  );
  if (
    fakeSection.ok ||
    fakeSection.notFound.message !== GENERIC_NOT_FOUND_MESSAGE
  ) {
    console.error("A2 fake doc should same not_found as restricted");
    failed++;
  }

  const generalSources = await listSources(pool, "general");
  if (generalSources.length !== 5) {
    console.error(`Part F general sources expected 5, got ${generalSources.length}`);
    failed++;
  }

  await pool.end();

  if (failed > 0) {
    console.error(`Auth smoke FAILED (${failed} checks)`);
    process.exit(1);
  }
  console.log("Auth smoke PASSED");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});