import { loadServerEnv, type ServerEnv } from "@ska/core";
import type { DbPool } from "@ska/db";
import { createPool } from "@ska/db";
import type { EmbeddingModel } from "@ska/embeddings";
import { createEmbeddingModel } from "@ska/embeddings";
import type { AuthServices } from "@ska/auth";

export interface AppContext {
  env: ServerEnv;
  pool: DbPool;
  auth: AuthServices;
  getEmbeddingModel: () => Promise<EmbeddingModel>;
}

let embeddingModelPromise: Promise<EmbeddingModel> | null = null;

export function createAppContext(): AppContext {
  const env = loadServerEnv();
  const pool = createPool(env.DATABASE_URL);
  const auth: AuthServices = {
    pool,
    jwt: env.JWT_SECRET
      ? {
          secret: env.JWT_SECRET,
          issuer: env.JWT_ISSUER,
          audience: env.JWT_AUDIENCE,
        }
      : undefined,
  };

  return {
    env,
    pool,
    auth,
    getEmbeddingModel: () => {
      if (!embeddingModelPromise) {
        embeddingModelPromise = createEmbeddingModel();
      }
      return embeddingModelPromise;
    },
  };
}