"use client";

import { listSources, type SourceDocument } from "@/lib/api";
import { useCallback, useEffect, useState } from "react";

export function SourcesPanel({ apiKey }: { apiKey: string }) {
  const [sources, setSources] = useState<SourceDocument[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    if (!apiKey.trim()) {
      setSources([]);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await listSources(apiKey.trim());
      setSources(data.sources);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load sources");
      setSources([]);
    } finally {
      setLoading(false);
    }
  }, [apiKey]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <aside className="sources-panel">
      <div className="sources-header">
        <h2>Your sources</h2>
        <button type="button" className="btn-ghost" onClick={() => void load()}>
          Refresh
        </button>
      </div>
      {loading && <p className="muted">Loading…</p>}
      {error && <p className="error-text">{error}</p>}
      {!loading && !error && (
        <ul className="sources-list">
          {sources.map((s) => (
            <li key={s.doc_id}>
              <strong>{s.title}</strong>
              <span className="source-meta">
                {s.team} · v{s.version}
                {s.date ? ` · ${s.date}` : ""}
              </span>
            </li>
          ))}
        </ul>
      )}
      <p className="sources-hint muted">
        List reflects your API key&apos;s team — not your question text.
      </p>
    </aside>
  );
}