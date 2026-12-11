import type { DbPool } from "@ska/db";
import { checkDatabaseHealth } from "@ska/db";
import { Router } from "express";

export function createHealthRouter(pool: DbPool): Router {
  const router = Router();

  router.get("/health", async (_req, res) => {
    const db = await checkDatabaseHealth(pool);
    const status = db.ok ? 200 : 503;
    res.status(status).json({
      status: db.ok ? "ok" : "degraded",
      service: "secure-knowledge-assistant",
      database: db,
      timestamp: new Date().toISOString(),
    });
  });

  return router;
}