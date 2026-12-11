import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { bootstrapEnv } from "@ska/core";
import { resolveApiKey } from "@ska/auth";
import { registerKnowledgeMcpTools } from "@ska/mcp-tools";
import { createAppContext } from "./app-context.js";

async function main(): Promise<void> {
  bootstrapEnv();
  const ctx = createAppContext();

  const apiKey = process.env.SECURE_KA_API_KEY;
  if (!apiKey) {
    console.error(
      "SECURE_KA_API_KEY is required for MCP (maps to team — never use question text).",
    );
    process.exit(1);
  }

  const teamContext = await resolveApiKey(ctx.pool, apiKey);
  if (!teamContext) {
    console.error("Invalid or revoked SECURE_KA_API_KEY.");
    process.exit(1);
  }

  const server = new McpServer({
    name: "secure-knowledge-assistant",
    version: "0.1.0",
  });

  registerKnowledgeMcpTools(
    server,
    {
      pool: ctx.pool,
      getEmbeddingModel: () => ctx.getEmbeddingModel(),
    },
    () => teamContext,
  );

  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error(
    `MCP ready (team=${teamContext.teamSlug}, correlation=${teamContext.correlationId})`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});