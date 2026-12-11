import { z } from "zod";
import { bootstrapEnv } from "./bootstrap-env.js";
import { DEFAULT_REFUSAL_MESSAGE } from "./constants.js";

export const serverEnvSchema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  PORT: z.coerce.number().int().positive().default(4000),
  DATABASE_URL: z.string().min(1),
  JWT_SECRET: z.string().min(16).optional(),
  JWT_ISSUER: z.string().default("secure-ka"),
  JWT_AUDIENCE: z.string().default("secure-ka-api"),
  REFUSAL_MESSAGE: z.string().min(1).default(DEFAULT_REFUSAL_MESSAGE),
  EMBEDDING_DIMENSION: z.coerce.number().int().positive().default(384),
  LLM_PRIMARY_PROVIDER: z.string().default("groq"),
  LLM_FALLBACK_PROVIDER: z.string().default("gemini"),
  GROQ_API_KEY: z.string().optional(),
  GEMINI_API_KEY: z.string().optional(),
  LLM_TIMEOUT_MS: z.coerce.number().int().positive().default(30000),
  LLM_MAX_RETRIES: z.coerce.number().int().min(0).default(2),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

export function loadServerEnv(
  source: NodeJS.ProcessEnv = process.env,
): ServerEnv {
  bootstrapEnv();
  return serverEnvSchema.parse(source);
}