import {
  runGetDocumentSection,
  runListSources,
  runSearchKnowledge,
} from "@ska/mcp-tools";
import { Router } from "express";
import type { AppContext } from "../app-context.js";
import {
  createAuthMiddleware,
  type AuthenticatedRequest,
} from "../middleware/auth.js";

export function createKnowledgeRouter(ctx: AppContext): Router {
  const router = Router();
  const requireAuth = createAuthMiddleware(ctx.auth);
  const deps = {
    pool: ctx.pool,
    getEmbeddingModel: () => ctx.getEmbeddingModel(),
  };

  router.get("/sources", requireAuth, async (req: AuthenticatedRequest, res) => {
    const team = req.teamContext!;
    try {
      const payload = await runListSources(deps, team);
      res.json(payload);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "internal_error" });
    }
  });

  router.post(
    "/search",
    requireAuth,
    async (req: AuthenticatedRequest, res) => {
      const team = req.teamContext!;
      const query = typeof req.body?.query === "string" ? req.body.query : "";
      if (!query.trim()) {
        res.status(400).json({ error: "invalid_request" });
        return;
      }
      try {
        const payload = await runSearchKnowledge(deps, team, query, 10);
        res.json(payload);
      } catch (err) {
        console.error(err);
        res.status(500).json({ error: "internal_error" });
      }
    },
  );

  router.get(
    "/documents/:docId/sections/:sectionSlug",
    requireAuth,
    async (req: AuthenticatedRequest, res) => {
      const team = req.teamContext!;
      const docId = String(req.params.docId);
      const sectionSlug = String(req.params.sectionSlug);
      try {
        const payload = await runGetDocumentSection(
          deps,
          team,
          docId,
          sectionSlug,
        );
        if ("error" in payload && payload.error === "not_found") {
          res.status(404).json(payload);
          return;
        }
        res.json(payload);
      } catch (err) {
        console.error(err);
        res.status(500).json({ error: "internal_error" });
      }
    },
  );

  return router;
}