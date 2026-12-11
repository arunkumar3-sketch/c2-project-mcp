import { LlmProviderError, type CompleteParams, type CompleteResult } from "../types.js";

function toGeminiContents(messages: CompleteParams["messages"]) {
  const system = messages.find((m) => m.role === "system")?.content ?? "";
  const rest = messages.filter((m) => m.role !== "system");
  return {
    systemInstruction: system ? { parts: [{ text: system }] } : undefined,
    contents: rest.map((m) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content }],
    })),
  };
}

export async function geminiComplete(
  apiKey: string,
  model: string,
  params: CompleteParams,
  timeoutMs: number,
): Promise<CompleteResult> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  const { systemInstruction, contents } = toGeminiContents(params.messages);
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction,
        contents,
        generationConfig: {
          temperature: params.temperature ?? 0.1,
          maxOutputTokens: params.maxTokens ?? 1024,
        },
      }),
      signal: controller.signal,
    });

    if (!res.ok) {
      const body = await res.text();
      const retryable = res.status === 429 || res.status >= 500;
      throw new LlmProviderError(
        `Gemini HTTP ${res.status}: ${body.slice(0, 200)}`,
        "gemini",
        retryable,
      );
    }

    const json = (await res.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    const text =
      json.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ??
      "";
    return { text: text.trim(), provider: "gemini" };
  } catch (err) {
    if (err instanceof LlmProviderError) {
      throw err;
    }
    const msg = err instanceof Error ? err.message : String(err);
    throw new LlmProviderError(msg, "gemini", true);
  } finally {
    clearTimeout(timer);
  }
}