import { redactQuery, writeAudit } from "@ska/audit";
import type { TeamContext } from "@ska/core";
import type { DbPool } from "@ska/db";
import type { EmbeddingModel } from "@ska/embeddings";
import {
  getDocumentSection,
  listSources,
  searchKnowledge,
} from "@ska/retrieval";

export interface KnowledgeServiceDeps {
  pool: DbPool;
  getEmbeddingModel: () => Promise<EmbeddingModel>;
}

export interface SearchOptions {
  limit?: number;
  audit?: boolean;
}

export async function runSearchKnowledge(
  deps: KnowledgeServiceDeps,
  team: TeamContext,
  query: string,
  limitOrOptions: number | SearchOptions = 10,
) {
  const limit =
    typeof limitOrOptions === "number" ? limitOrOptions : (limitOrOptions.limit ?? 10);
  const audit =
    typeof limitOrOptions === "number" ? true : (limitOrOptions.audit ?? true);

  const model = await deps.getEmbeddingModel();
  const results = await searchKnowledge(
    deps.pool,
    model,
    team.teamSlug,
    query,
    { limit },
  );
  if (audit) {
    await writeAudit(deps.pool, {
      teamSlug: team.teamSlug,
      authType: team.authMethod,
      toolOrRoute: "search_knowledge",
      queryRedacted: redactQuery(query),
      outcome: results.length > 0 ? "success" : "empty",
      meta: { correlation_id: team.correlationId, result_count: results.length },
    });
  }
  return { results };
}

export async function runGetDocumentSection(
  deps: KnowledgeServiceDeps,
  team: TeamContext,
  docId: string,
  sectionSlug: string,
) {
  const result = await getDocumentSection(
    deps.pool,
    team.teamSlug,
    docId,
    sectionSlug,
  );
  if (!result.ok) {
    await writeAudit(deps.pool, {
      teamSlug: team.teamSlug,
      authType: team.authMethod,
      toolOrRoute: "get_document_section",
      queryRedacted: redactQuery(`${docId}/${sectionSlug}`),
      outcome: "not_found",
      meta: { correlation_id: team.correlationId },
    });
    return result.notFound;
  }
  await writeAudit(deps.pool, {
    teamSlug: team.teamSlug,
    authType: team.authMethod,
    toolOrRoute: "get_document_section",
    queryRedacted: redactQuery(`${docId}/${sectionSlug}`),
    outcome: "success",
    meta: { correlation_id: team.correlationId },
  });
  return result.section;
}

export async function runListSources(
  deps: KnowledgeServiceDeps,
  team: TeamContext,
) {
  const sources = await listSources(deps.pool, team.teamSlug);
  await writeAudit(deps.pool, {
    teamSlug: team.teamSlug,
    authType: team.authMethod,
    toolOrRoute: "list_sources",
    queryRedacted: null,
    outcome: "success",
    meta: { correlation_id: team.correlationId, count: sources.length },
  });
  return { sources };
}