import { bootstrapEnv, loadServerEnv } from "@ska/core";
import { createPool } from "@ska/db";
import { createEmbeddingModel } from "@ska/embeddings";
import { searchKnowledge } from "@ska/retrieval";

async function main(): Promise<void> {
  bootstrapEnv();
  const env = loadServerEnv();
  const model = await createEmbeddingModel();
  const pool = createPool(env.DATABASE_URL);

  try {
    const query = "How many days of annual leave do employees get?";
    const hr = await searchKnowledge(pool, model, "hr", query, { limit: 3 });
    const general = await searchKnowledge(pool, model, "general", query, {
      limit: 3,
    });

    console.log("--- HR results ---");
    for (const r of hr) {
      console.log(`[${r.title} / ${r.section_title}] ${r.snippet.slice(0, 120)}`);
    }

    const hrText = hr.map((r) => r.snippet).join(" ");
    const has24 = hrText.includes("24");
    const has20 = hrText.includes("20 days");
    console.log(`\nHR top results mention 24 days: ${has24}`);
    console.log(`HR top results mention old 20 days: ${has20}`);

    console.log("\n--- general results (expect no HR leave numbers) ---");
    console.log(`count: ${general.length}`);
    for (const r of general) {
      console.log(`[${r.title} / ${r.section_title}]`);
    }
    const generalHrLeak = general.some((r) => r.doc_id.startsWith("hr-"));
    console.log(`general results include hr doc_id: ${generalHrLeak}`);

    if (!has24 || has20 || generalHrLeak) {
      process.exitCode = 1;
      console.error("\nSmoke check FAILED");
    } else {
      console.log("\nSmoke check PASSED");
    }
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});