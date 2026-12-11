import { randomUUID } from "node:crypto";
import type { TeamContext } from "@ska/core";
import type { DbPool } from "@ska/db";
import { resolveApiKey } from "./api-key.js";
import { type JwtAuthConfig, resolveJwt } from "./jwt.js";

export interface AuthServices {
  pool: DbPool;
  jwt?: JwtAuthConfig;
}

export async function resolveAuthToken(
  services: AuthServices,
  token: string,
): Promise<TeamContext | null> {
  const correlationId = randomUUID();

  const fromKey = await resolveApiKey(services.pool, token, correlationId);
  if (fromKey) {
    return fromKey;
  }

  if (services.jwt?.secret && token.includes(".")) {
    return resolveJwt(token, services.jwt, correlationId);
  }

  return null;
}