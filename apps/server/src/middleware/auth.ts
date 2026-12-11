import type { TeamContext } from "@ska/core";
import type { AuthServices } from "@ska/auth";
import { extractBearerToken, resolveAuthToken } from "@ska/auth";
import type { NextFunction, Request, Response } from "express";

export type AuthenticatedRequest = Request & {
  teamContext?: TeamContext;
};

export function createAuthMiddleware(services: AuthServices) {
  return async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    const token = extractBearerToken(
      req.header("authorization"),
      req.header("x-api-key"),
    );
    if (!token) {
      res.status(401).json({ error: "unauthorized" });
      return;
    }

    const teamContext = await resolveAuthToken(services, token);
    if (!teamContext) {
      res.status(401).json({ error: "unauthorized" });
      return;
    }

    req.teamContext = teamContext;
    next();
  };
}