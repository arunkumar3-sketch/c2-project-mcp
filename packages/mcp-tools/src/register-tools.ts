import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { TeamContext } from "@ska/core";
import { z } from "zod";
import {
  type KnowledgeServiceDeps,
  runGetDocumentSection,
  runListSources,
  runSearchKnowledge,
} from "./knowledge-service.js";

function jsonText(payload: unknown): { content: { type: "text"; text: string }[] } {
  return {
    content: [{ type: "text", text: JSON.stringify(payload, null, 2) }],
  };
}

export function registerKnowledgeMcpTools(
  server: McpServer,
  deps: KnowledgeServiceDeps,
  getTeam: () => TeamContext,
): void {
  server.registerTool(
    "search_knowledge",
    {
      description:
        "Search company documents visible to the caller's team. Team is from the API key, not the query.",
      inputSchema: {
        query: z.string().min(1),
        limit: z.number().int().min(1).max(20).optional(),
      },
    },
    async ({ query, limit }) => {
      const payload = await runSearchKnowledge(
        deps,
        getTeam(),
        query,
        limit ?? 10,
      );
      return jsonText(payload);
    },
  );

  server.registerTool(
    "get_document_section",
    {
      description:
        "Fetch a document section by doc_id and section_slug. Returns generic not_found if missing or not permitted.",
      inputSchema: {
        doc_id: z.string().min(1),
        section_slug: z.string().min(1),
      },
    },
    async ({ doc_id, section_slug }) => {
      const payload = await runGetDocumentSection(
        deps,
        getTeam(),
        doc_id,
        section_slug,
      );
      return jsonText(payload);
    },
  );

  server.registerTool(
    "list_sources",
    {
      description:
        "List document metadata visible to the caller's team (no section bodies).",
      inputSchema: {},
    },
    async () => {
      const payload = await runListSources(deps, getTeam());
      return jsonText(payload);
    },
  );
}