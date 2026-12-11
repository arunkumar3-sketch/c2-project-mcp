export interface Citation {
  doc_id: string;
  title: string;
  section: string;
  version: string;
}

export interface AskResponse {
  answer: string;
  citations: Citation[];
  refusal: boolean;
  correlation_id: string;
}

export interface SourceDocument {
  doc_id: string;
  title: string;
  team: string;
  version: string;
  date: string | null;
}

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ??
  "http://localhost:4000";

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

async function apiFetch<T>(
  path: string,
  apiKey: string,
  init?: RequestInit,
): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
      ...(init?.headers ?? {}),
    },
  });
  if (!res.ok) {
    const body = await res.text();
    throw new ApiError(body || res.statusText, res.status);
  }
  return res.json() as Promise<T>;
}

export function askQuestion(
  apiKey: string,
  question: string,
): Promise<AskResponse> {
  return apiFetch<AskResponse>("/ask", apiKey, {
    method: "POST",
    body: JSON.stringify({ question }),
  });
}

export function listSources(apiKey: string): Promise<{ sources: SourceDocument[] }> {
  return apiFetch<{ sources: SourceDocument[] }>("/sources", apiKey);
}

export { API_BASE };