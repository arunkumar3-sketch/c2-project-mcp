import type { AskResponse, TeamContext } from "@ska/core";
import type { ModelRouter } from "@ska/llm";
import type { KnowledgeServiceDeps } from "@ska/mcp-tools";
import { buildAgentGraph } from "./graph.js";

export interface AgentRunDeps {
  knowledge: KnowledgeServiceDeps;
  llm: ModelRouter;
  refusalMessage: string;
}

export async function runAskAgent(
  deps: AgentRunDeps,
  teamContext: TeamContext,
  question: string,
): Promise<AskResponse> {
  const graph = buildAgentGraph({
    knowledge: deps.knowledge,
    llm: deps.llm,
  });

  const final = await graph.invoke({
    question: question.trim(),
    teamContext,
    refusalMessage: deps.refusalMessage,
    rewriteCount: 0,
    activeQuery: question.trim(),
    chunks: [],
    sufficient: false,
    refusal: false,
    citations: [],
  });

  return {
    answer: final.answer ?? deps.refusalMessage,
    citations: final.citations ?? [],
    refusal: Boolean(final.refusal),
    correlation_id: teamContext.correlationId,
  };
}