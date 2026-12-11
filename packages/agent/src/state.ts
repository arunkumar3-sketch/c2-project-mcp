import { Annotation } from "@langchain/langgraph";
import type { Citation, TeamContext } from "@ska/core";
import type { SearchResult } from "@ska/retrieval";

export const AgentStateAnnotation = Annotation.Root({
  question: Annotation<string>,
  teamContext: Annotation<TeamContext>,
  refusalMessage: Annotation<string>,
  rewriteCount: Annotation<number>({
    reducer: (_left, right) => right,
    default: () => 0,
  }),
  activeQuery: Annotation<string>,
  chunks: Annotation<SearchResult[]>({
    reducer: (_left, right) => right,
    default: () => [],
  }),
  sufficient: Annotation<boolean>({
    reducer: (_left, right) => right,
    default: () => false,
  }),
  answer: Annotation<string | undefined>({
    reducer: (_left, right) => right,
    default: () => undefined,
  }),
  citations: Annotation<Citation[]>({
    reducer: (_left, right) => right,
    default: () => [],
  }),
  refusal: Annotation<boolean>({
    reducer: (_left, right) => right,
    default: () => false,
  }),
});

export type AgentState = typeof AgentStateAnnotation.State;