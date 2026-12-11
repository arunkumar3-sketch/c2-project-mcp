import { END, StateGraph } from "@langchain/langgraph";
import type { AgentDeps } from "./nodes.js";
import { createAgentNodes } from "./nodes.js";
import { AgentStateAnnotation, type AgentState } from "./state.js";

function afterValidate(state: AgentState): string {
  if (state.sufficient) {
    return "generate";
  }
  if (state.rewriteCount < 1) {
    return "rewrite";
  }
  return "refuse";
}

export function buildAgentGraph(deps: AgentDeps) {
  const nodes = createAgentNodes(deps);

  const graph = new StateGraph(AgentStateAnnotation)
    .addNode("retrieve", nodes.retrieve)
    .addNode("validate", nodes.validate)
    .addNode("rewrite", nodes.rewrite)
    .addNode("generate", nodes.generate)
    .addNode("refuse", nodes.refuse)
    .addEdge("__start__", "retrieve")
    .addEdge("retrieve", "validate")
    .addConditionalEdges("validate", afterValidate, {
      generate: "generate",
      rewrite: "rewrite",
      refuse: "refuse",
    })
    .addEdge("rewrite", "retrieve")
    .addEdge("generate", END)
    .addEdge("refuse", END);

  return graph.compile();
}