import { runAskAgent } from "@ska/agent";
import { redactQuery, writeAudit } from "@ska/audit";
import { ModelRouter } from "@ska/llm";
import { Router } from "express";
import type { AppContext } from "../app-context.js";
import {
  createAuthMiddleware,
  type AuthenticatedRequest,
} from "../middleware/auth.js";

export function createAskRouter(ctx: AppContext): Router {
  const router = Router();
  const requireAuth = createAuthMiddleware(ctx.auth);
  const llm = new ModelRouter({ env: ctx.env });
  const agentDeps = {
    knowledge: {
      pool: ctx.pool,
      getEmbeddingModel: () => ctx.getEmbeddingModel(),
    },
    llm,
    refusalMessage: ctx.env.REFUSAL_MESSAGE,
  };

  router.post("/ask", requireAuth, async (req: AuthenticatedRequest, res) => {
    const team = req.teamContext!;
    const question =
      typeof req.body?.question === "string" ? req.body.question.trim() : "";
    if (!question) {
      res.status(400).json({ error: "invalid_request" });
      return;
    }

    try {
      const response = await runAskAgent(agentDeps, team, question);
      await writeAudit(ctx.pool, {
        teamSlug: team.teamSlug,
        authType: team.authMethod,
        toolOrRoute: "POST /ask",
        queryRedacted: redactQuery(question),
        outcome: response.refusal
          ? "refused"
          : "success",
        meta: {
          correlation_id: response.correlation_id,
          citation_count: response.citations.length,
          refusal: response.refusal,
        },
      });
      res.status(200).json(response);
    } catch (err) {
      console.error(err);
      await writeAudit(ctx.pool, {
        teamSlug: team.teamSlug,
        authType: team.authMethod,
        toolOrRoute: "POST /ask",
        queryRedacted: redactQuery(question),
        outcome: "error",
        meta: { correlation_id: team.correlationId },
      });
      res.status(500).json({ error: "internal_error" });
    }
  });

  return router;
}