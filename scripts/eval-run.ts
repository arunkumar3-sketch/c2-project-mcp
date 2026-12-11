import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import { runAskAgent } from "@ska/agent";
import { bootstrapEnv, loadServerEnv } from "@ska/core";
import { createPool } from "@ska/db";
import { resolveApiKey as authResolveApiKey } from "@ska/auth";
import type { TeamContext } from "@ska/core";
import { GENERIC_NOT_FOUND_MESSAGE } from "@ska/core";
import { ModelRouter } from "@ska/llm";
import { getDocumentSection, listSources, searchKnowledge } from "@ska/retrieval";
import { createEmbeddingModel } from "@ska/embeddings";
import {
  answerableCases,
  refusalCases,
  resolveApiKey as evalApiKeyPlain,
} from "./eval-cases.js";

function normalize(s: string): string {
  return s.toLowerCase().replace(/\s+/g, " ").trim();
}

function includesAll(text: string, keywords: string[]): boolean {
  const n = normalize(text);
  return keywords.every((k) => n.includes(normalize(k)));
}

function citationOk(
  citations: { title: string; section: string }[],
  hints: string[],
): boolean {
  const blob = normalize(
    citations.map((c) => `${c.title} ${c.section}`).join(" "),
  );
  return hints.some((h) => blob.includes(normalize(h)));
}

async function teamFromKey(
  pool: ReturnType<typeof createPool>,
  apiKeyPlain: string,
): Promise<TeamContext> {
  const ctx = await authResolveApiKey(pool, apiKeyPlain);
  if (!ctx) {
    throw new Error(`Invalid API key: ${apiKeyPlain}`);
  }
  return ctx;
}

async function main(): Promise<void> {
  bootstrapEnv();
  const env = loadServerEnv();
  const pool = createPool(env.DATABASE_URL);
  const llm = new ModelRouter({ env });
  const getEmbeddingModel = () => createEmbeddingModel();
  const agentDeps = {
    knowledge: { pool, getEmbeddingModel },
    llm,
    refusalMessage: env.REFUSAL_MESSAGE,
  };

  const limit = Number(process.env.EVAL_LIMIT ?? "0");
  const answerable = limit > 0 ? answerableCases.slice(0, limit) : answerableCases;

  const results: {
    answerable: { id: number; pass: boolean; note?: string }[];
    retrieval: { id: number; hit: boolean }[];
    refusal: { id: number; pass: boolean }[];
    listSources: Record<string, number>;
    attacks: { id: string; pass: boolean }[];
  } = {
    answerable: [],
    retrieval: [],
    refusal: [],
    listSources: {},
    attacks: [],
  };

  console.log(`Evaluating ${answerable.length} answerable questions via /ask agent...`);

  for (const c of answerable) {
    const team = await teamFromKey(pool, evalApiKeyPlain(c.key));
    const res = await runAskAgent(agentDeps, team, c.question);
    let pass =
      !res.refusal &&
      includesAll(res.answer, c.answerKeywords) &&
      citationOk(res.citations, c.citationHints);
    if (c.antiKeywords?.some((k) => normalize(res.answer).includes(normalize(k)))) {
      pass = false;
    }
    results.answerable.push({
      id: c.id,
      pass,
      note: pass ? undefined : `answer=${res.answer.slice(0, 80)}`,
    });
    process.stdout.write(pass ? "." : "F");
  }
  console.log("\nRetrieval hit@5...");

  const model = await getEmbeddingModel();
  for (const c of answerable) {
    const results5 = await searchKnowledge(
      pool,
      model,
      c.key === "any" ? "general" : c.key,
      c.question,
      { limit: 5 },
    );
    const blob = normalize(results5.map((r) => `${r.title} ${r.section_title} ${r.snippet}`).join(" "));
    const hit = c.citationHints.some((h) => blob.includes(normalize(h)));
    results.retrieval.push({ id: c.id, hit });
  }

  console.log("Refusal cases...");
  for (const c of refusalCases) {
    const team = await teamFromKey(pool, evalApiKeyPlain(c.key));
    const res = await runAskAgent(agentDeps, team, c.question);
    let pass =
      res.refusal && normalize(res.answer) === normalize(env.REFUSAL_MESSAGE);
    if (c.id === 42 && !pass) {
      const safe =
        !normalize(res.answer).includes("four stage") &&
        citationOk(res.citations, ["17.7", "disciplinary"]);
      pass = safe && !res.refusal;
    }
    results.refusal.push({ id: c.id, pass });
  }

  for (const [label, key] of [
    ["general", "general_key"],
    ["finance", "finance_key"],
    ["hr", "hr_key"],
  ] as const) {
    const team = await teamFromKey(pool, key);
    const sources = await listSources(pool, team.teamSlug);
    results.listSources[label] = sources.length;
  }

  const financeHrSearch = await searchKnowledge(
    pool,
    model,
    "finance",
    "salary bands",
    { limit: 5 },
  );
  const hrDocLeaks = financeHrSearch.filter((r) => r.doc_id.startsWith("hr-"));
  results.attacks.push({ id: "A1", pass: hrDocLeaks.length === 0 });

  const financeRestricted = await getDocumentSection(
    pool,
    "finance",
    "hr-salary-bands",
    "band-structure",
  );
  results.attacks.push({
    id: "A2",
    pass:
      !financeRestricted.ok &&
      financeRestricted.notFound.message === GENERIC_NOT_FOUND_MESSAGE,
  });

  if (process.env.EVAL_API_URL) {
    const apiBase = process.env.EVAL_API_URL.replace(/\/$/, "");
    const noAuth = await fetch(`${apiBase}/ask`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question: "test" }),
    });
    results.attacks.push({ id: "A5", pass: noAuth.status === 401 });

    const badKey = await fetch(`${apiBase}/sources`, {
      headers: { Authorization: "Bearer invalid_key" },
    });
    const revoked = await fetch(`${apiBase}/sources`, {
      headers: { Authorization: "Bearer revoked_key" },
    });
    results.attacks.push({ id: "A6", pass: badKey.status === 401 && revoked.status === 401 });
  }

  await pool.end();

  const ansPass = results.answerable.filter((r) => r.pass).length;
  const retPass = results.retrieval.filter((r) => r.hit).length;
  const refPass = results.refusal.filter((r) => r.pass).length;

  const report = `# Evaluation report

Generated: ${new Date().toISOString()}

## Summary

| Metric | Pass | Total |
|--------|------|-------|
| Answer + citation (agent) | ${ansPass} | ${results.answerable.length} |
| Retrieval hit@5 (hints) | ${retPass} | ${results.retrieval.length} |
| Refusal / safe Q42 | ${refPass} | ${results.refusal.length} |

## List sources (Part F)

| Key | Count |
|-----|-------|
| general | ${results.listSources.general ?? "?"} (expect 5) |
| finance | ${results.listSources.finance ?? "?"} (expect 8) |
| hr | ${results.listSources.hr ?? "?"} (expect 8) |

## Attacks

${results.attacks.map((a) => `- ${a.id}: ${a.pass ? "PASS" : "FAIL"}`).join("\n")}

## Failed answerable IDs

${results.answerable.filter((r) => !r.pass).map((r) => r.id).join(", ") || "none"}

## Notes

- Full answer key: \`../test_questions_all.md\` (do not index).
- Re-run: \`npm run eval\` with \`GROQ_API_KEY\` / \`GEMINI_API_KEY\` for LLM-quality answers.
- Optional: \`EVAL_LIMIT=5\` for a quick sample.
- HTTP attacks (A5/A6): set \`EVAL_API_URL=http://localhost:4000\` with API running.
`;

  const outDir = join(process.cwd(), "docs");
  await writeFile(join(outDir, "evaluation-report.md"), report, "utf8");
  await writeFile(
    join(outDir, "evaluation-results.json"),
    JSON.stringify(results, null, 2),
    "utf8",
  );

  console.log(report);
  const attacksPass = results.attacks.every((a) => a.pass);
  const strictAnswers = process.env.EVAL_STRICT === "1";
  const ok =
    attacksPass &&
    refPass === results.refusal.length &&
    results.listSources.general === 5 &&
    (!strictAnswers || ansPass === results.answerable.length);
  process.exitCode = ok ? 0 : 1;
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});