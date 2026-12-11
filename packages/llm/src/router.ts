import type { ServerEnv } from "@ska/core";
import { geminiComplete } from "./providers/gemini.js";
import { groqComplete } from "./providers/groq.js";
import {
  LlmProviderError,
  type CompleteParams,
  type CompleteResult,
  type LlmTask,
} from "./types.js";

export interface ModelRouterConfig {
  env: ServerEnv;
  models?: Partial<Record<LlmTask, { primary?: string; fallback?: string }>>;
}

const DEFAULT_MODELS: Record<LlmTask, string> = {
  classification: "llama-3.1-8b-instant",
  query_rewrite: "llama-3.3-70b-versatile",
  retrieval_validation: "llama-3.3-70b-versatile",
  answer_generation: "llama-3.3-70b-versatile",
};

const FALLBACK_GEMINI = "gemini-2.0-flash";

export class ModelRouter {
  constructor(private readonly config: ModelRouterConfig) {}

  async complete(task: LlmTask, params: CompleteParams): Promise<CompleteResult> {
    const primaryModel =
      this.config.models?.[task]?.primary ?? DEFAULT_MODELS[task];
    const fallbackModel =
      this.config.models?.[task]?.fallback ?? FALLBACK_GEMINI;

    try {
      return await this.callProvider(
        this.config.env.LLM_PRIMARY_PROVIDER,
        primaryModel,
        params,
      );
    } catch (err) {
      if (!this.shouldFallback(err)) {
        throw err;
      }
      return await this.callProvider(
        this.config.env.LLM_FALLBACK_PROVIDER,
        fallbackModel,
        params,
      );
    }
  }

  hasAnyProvider(): boolean {
    return Boolean(
      this.config.env.GROQ_API_KEY?.trim() ||
        this.config.env.GEMINI_API_KEY?.trim(),
    );
  }

  private shouldFallback(err: unknown): boolean {
    if (!(err instanceof LlmProviderError) || !err.retryable) {
      return err instanceof LlmProviderError;
    }
    return true;
  }

  private async callProvider(
    providerId: string,
    model: string,
    params: CompleteParams,
  ): Promise<CompleteResult> {
    const timeout = this.config.env.LLM_TIMEOUT_MS;
    if (providerId === "groq") {
      if (!this.config.env.GROQ_API_KEY) {
        throw new LlmProviderError("GROQ_API_KEY not set", "groq", true);
      }
      return groqComplete(this.config.env.GROQ_API_KEY, model, params, timeout);
    }
    if (providerId === "gemini") {
      if (!this.config.env.GEMINI_API_KEY) {
        throw new LlmProviderError("GEMINI_API_KEY not set", "gemini", true);
      }
      return geminiComplete(
        this.config.env.GEMINI_API_KEY,
        model,
        params,
        timeout,
      );
    }
    throw new LlmProviderError(`Unknown provider ${providerId}`, providerId, false);
  }
}