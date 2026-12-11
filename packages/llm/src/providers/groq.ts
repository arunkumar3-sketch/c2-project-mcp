import { LlmProviderError, type CompleteParams, type CompleteResult } from "../types.js";

export async function groqComplete(
  apiKey: string,
  model: string,
  params: CompleteParams,
  timeoutMs: number,
): Promise<CompleteResult> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        messages: params.messages,
        temperature: params.temperature ?? 0.1,
        max_tokens: params.maxTokens ?? 1024,
      }),
      signal: controller.signal,
    });

    if (!res.ok) {
      const body = await res.text();
      const retryable = res.status === 429 || res.status >= 500;
      throw new LlmProviderError(
        `Groq HTTP ${res.status}: ${body.slice(0, 200)}`,
        "groq",
        retryable,
      );
    }

    const json = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const text = json.choices?.[0]?.message?.content?.trim() ?? "";
    return { text, provider: "groq" };
  } catch (err) {
    if (err instanceof LlmProviderError) {
      throw err;
    }
    const msg = err instanceof Error ? err.message : String(err);
    throw new LlmProviderError(msg, "groq", true);
  } finally {
    clearTimeout(timer);
  }
}