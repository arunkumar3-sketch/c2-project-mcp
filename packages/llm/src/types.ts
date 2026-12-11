export type LlmRole = "system" | "user" | "assistant";

export interface LlmMessage {
  role: LlmRole;
  content: string;
}

export interface CompleteParams {
  messages: LlmMessage[];
  temperature?: number;
  maxTokens?: number;
}

export interface CompleteResult {
  text: string;
  provider: string;
}

export type LlmTask =
  | "classification"
  | "query_rewrite"
  | "retrieval_validation"
  | "answer_generation";

export class LlmProviderError extends Error {
  constructor(
    message: string,
    readonly provider: string,
    readonly retryable: boolean,
  ) {
    super(message);
    this.name = "LlmProviderError";
  }
}