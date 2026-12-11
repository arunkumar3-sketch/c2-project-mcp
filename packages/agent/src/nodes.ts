import type { Citation } from "@ska/core";
import type { ModelRouter } from "@ska/llm";
import {
  runSearchKnowledge,
  type KnowledgeServiceDeps,
} from "@ska/mcp-tools";
import type { SearchResult } from "@ska/retrieval";
import { extractJsonObject } from "./json.js";
import {
  answerGroundedInChunks,
  excerptsSupportQuestion,
} from "./grounding.js";
import { ANSWER_SYSTEM, REWRITE_SYSTEM, VALIDATION_SYSTEM } from "./prompts.js";
import type { AgentState } from "./state.js";

export interface AgentDeps {
  knowledge: KnowledgeServiceDeps;
  llm: ModelRouter;
}

function formatContext(chunks: SearchResult[]): string {
  return chunks
    .map(
      (c, i) =>
        `[${i + 1}] doc_id=${c.doc_id} title=${c.title} section=${c.section_title} version=${c.version}\n${c.snippet}`,
    )
    .join("\n\n");
}

function allowedCitationKeys(chunks: SearchResult[]): Set<string> {
  return new Set(
    chunks.map((c) => `${c.doc_id}|${c.section_title}|${c.version}`),
  );
}

function filterCitations(
  citations: Citation[],
  chunks: SearchResult[],
): Citation[] {
  const allowed = allowedCitationKeys(chunks);
  return citations
    .filter((c) => allowed.has(`${c.doc_id}|${c.section}|${c.version}`))
    .map((c) => {
      const source = chunks.find(
        (ch) =>
          ch.doc_id === c.doc_id &&
          ch.section_title === c.section &&
          ch.version === c.version,
      );
      if (!source) {
        return c;
      }
      return {
        doc_id: source.doc_id,
        title: source.title,
        section: source.section_title,
        version: source.version,
      };
    });
}

export function createAgentNodes(deps: AgentDeps) {
  const retrieve = async (state: AgentState): Promise<Partial<AgentState>> => {
    const { results } = await runSearchKnowledge(
      deps.knowledge,
      state.teamContext,
      state.activeQuery,
      { limit: 8, audit: false },
    );
    return { chunks: results };
  };

  const validate = async (state: AgentState): Promise<Partial<AgentState>> => {
    if (state.chunks.length === 0) {
      return { sufficient: false };
    }
    if (!deps.llm.hasAnyProvider()) {
      const top = state.chunks[0];
      if (!top) {
        return { sufficient: false };
      }
      const ok =
        top.score > 0.25 &&
        excerptsSupportQuestion(state.activeQuery, state.chunks);
      return { sufficient: ok };
    }
    const res = await deps.llm.complete("retrieval_validation", {
      messages: [
        { role: "system", content: VALIDATION_SYSTEM },
        {
          role: "user",
          content: `Question: ${state.activeQuery}\n\nExcerpts:\n${formatContext(state.chunks)}`,
        },
      ],
      maxTokens: 256,
    });
    const parsed = extractJsonObject(res.text) as { sufficient?: boolean };
    return { sufficient: Boolean(parsed.sufficient) };
  };

  const rewrite = async (state: AgentState): Promise<Partial<AgentState>> => {
    if (!deps.llm.hasAnyProvider()) {
      return { rewriteCount: state.rewriteCount + 1 };
    }
    const res = await deps.llm.complete("query_rewrite", {
      messages: [
        { role: "system", content: REWRITE_SYSTEM },
        { role: "user", content: state.question },
      ],
      maxTokens: 128,
    });
    const parsed = extractJsonObject(res.text) as { query?: string };
    const q = parsed.query?.trim() || state.question;
    return { activeQuery: q, rewriteCount: state.rewriteCount + 1 };
  };

  const generate = async (state: AgentState): Promise<Partial<AgentState>> => {
    if (!deps.llm.hasAnyProvider()) {
      const top = state.chunks[0];
      if (!top) {
        return {
          refusal: true,
          answer: state.refusalMessage,
          citations: [],
        };
      }
      const answer = top.snippet;
      if (
        !excerptsSupportQuestion(state.question, state.chunks) ||
        !answerGroundedInChunks(answer, state.chunks)
      ) {
        return {
          refusal: true,
          answer: state.refusalMessage,
          citations: [],
        };
      }
      return {
        refusal: false,
        answer,
        citations: [
          {
            doc_id: top.doc_id,
            title: top.title,
            section: top.section_title,
            version: top.version,
          },
        ],
      };
    }

    const res = await deps.llm.complete("answer_generation", {
      messages: [
        { role: "system", content: ANSWER_SYSTEM },
        {
          role: "user",
          content: `Question: ${state.question}\n\nExcerpts:\n${formatContext(state.chunks)}`,
        },
      ],
      maxTokens: 1024,
    });
    const parsed = extractJsonObject(res.text) as {
      refusal?: boolean;
      answer?: string;
      citations?: Citation[];
    };
    if (parsed.refusal) {
      return {
        refusal: true,
        answer: state.refusalMessage,
        citations: [],
      };
    }
    const answer = parsed.answer?.trim() ?? "";
    const citations = filterCitations(parsed.citations ?? [], state.chunks);
    if (
      !answer ||
      citations.length === 0 ||
      !excerptsSupportQuestion(state.question, state.chunks) ||
      !answerGroundedInChunks(answer, state.chunks)
    ) {
      return {
        refusal: true,
        answer: state.refusalMessage,
        citations: [],
      };
    }
    return {
      refusal: false,
      answer,
      citations,
    };
  };

  const refuse = async (state: AgentState): Promise<Partial<AgentState>> => ({
    refusal: true,
    answer: state.refusalMessage,
    citations: [],
  });

  return { retrieve, validate, rewrite, generate, refuse };
}