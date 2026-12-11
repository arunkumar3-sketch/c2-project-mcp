import { randomUUID } from "node:crypto";
import * as jose from "jose";
import type { CallerTeamSlug } from "@ska/core";
import type { TeamContext } from "@ska/core";

const TEAM_SLUGS = new Set<string>(["hr", "finance", "general"]);

export interface JwtAuthConfig {
  secret: string;
  issuer: string;
  audience: string;
}

export async function resolveJwt(
  token: string,
  config: JwtAuthConfig,
  correlationId?: string,
): Promise<TeamContext | null> {
  try {
    const secret = new TextEncoder().encode(config.secret);
    const { payload } = await jose.jwtVerify(token, secret, {
      issuer: config.issuer,
      audience: config.audience,
    });
    const teamSlug = payload.team_slug;
    if (typeof teamSlug !== "string" || !TEAM_SLUGS.has(teamSlug)) {
      return null;
    }
    return {
      teamId: typeof payload.sub === "string" ? payload.sub : teamSlug,
      teamSlug: teamSlug as CallerTeamSlug,
      authMethod: "jwt",
      correlationId: correlationId ?? randomUUID(),
    };
  } catch {
    return null;
  }
}