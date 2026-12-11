"use client";

import { CitationList } from "@/components/CitationList";
import { SourcesPanel } from "@/components/SourcesPanel";
import { ApiError, askQuestion, type AskResponse } from "@/lib/api";
import { loadApiKey, saveApiKey } from "@/lib/storage";
import { FormEvent, useEffect, useState } from "react";

type ChatMessage =
  | { role: "user"; text: string }
  | { role: "assistant"; response: AskResponse };

export function ChatApp() {
  const [apiKey, setApiKey] = useState("");
  const [draftKey, setDraftKey] = useState("");
  const [hydrated, setHydrated] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const k = loadApiKey();
    setApiKey(k);
    setDraftKey(k);
    setHydrated(true);
  }, []);

  function applyKey() {
    const trimmed = draftKey.trim();
    saveApiKey(trimmed);
    setApiKey(trimmed);
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const question = input.trim();
    if (!question || pending) {
      return;
    }
    if (!apiKey.trim()) {
      setError("Set an API key first (hr_key, finance_key, or general_key).");
      return;
    }
    setError(null);
    setInput("");
    setMessages((m) => [...m, { role: "user", text: question }]);
    setPending(true);
    try {
      const response = await askQuestion(apiKey.trim(), question);
      setMessages((m) => [...m, { role: "assistant", response }]);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setError("Unauthorized — check your API key.");
      } else {
        setError(err instanceof Error ? err.message : "Request failed");
      }
    } finally {
      setPending(false);
    }
  }

  if (!hydrated) {
    return <main className="layout loading-shell">Loading…</main>;
  }

  return (
    <div className="layout">
      <div className="chat-column">
        <header className="page-header">
          <h1>Secure Knowledge Assistant</h1>
          <p className="muted">
            Answers from company documents with team-based access control.
          </p>
        </header>

        <section className="card key-card">
          <label htmlFor="api-key">API key (stored in this browser only)</label>
          <div className="key-row">
            <input
              id="api-key"
              type="password"
              autoComplete="off"
              value={draftKey}
              onChange={(e) => setDraftKey(e.target.value)}
              placeholder="hr_key / finance_key / general_key"
            />
            <button type="button" className="btn" onClick={applyKey}>
              Save
            </button>
          </div>
        </section>

        <div className="messages" aria-live="polite">
          {messages.length === 0 && (
            <p className="muted empty-hint">
              Ask about policies, handbook sections, or procedures. Every answer
              should include citations when information is found.
            </p>
          )}
          {messages.map((msg, i) =>
            msg.role === "user" ? (
              <div key={i} className="bubble user">
                {msg.text}
              </div>
            ) : (
              <div
                key={i}
                className={`bubble assistant ${msg.response.refusal ? "refusal" : ""}`}
              >
                <p>{msg.response.answer}</p>
                <CitationList citations={msg.response.citations} />
              </div>
            ),
          )}
          {pending && (
            <div className="bubble assistant loading">Thinking…</div>
          )}
        </div>

        {error && <p className="error-text">{error}</p>}

        <form className="composer" onSubmit={onSubmit}>
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask a question…"
            rows={2}
            disabled={pending}
          />
          <button type="submit" className="btn" disabled={pending}>
            Send
          </button>
        </form>
      </div>

      <SourcesPanel apiKey={apiKey} />
    </div>
  );
}