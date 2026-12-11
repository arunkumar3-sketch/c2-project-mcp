# LangGraph workflow (`POST /ask`)

Implemented in `packages/agent` — one retrieval rewrite at most, then answer or standard refusal.

## State diagram

```mermaid
flowchart TD
  start([Question + teamContext]) --> retrieve[retrieve: team-scoped search]
  retrieve --> validate{validate excerpts}
  validate -->|sufficient| generate[generate: grounded answer + citations]
  validate -->|insufficient, rewriteCount = 0| rewrite[rewrite query once]
  validate -->|insufficient, rewriteCount = 1| refuse[refuse: REFUSAL_MESSAGE]
  rewrite --> retrieve
  generate --> done([JSON response])
  refuse --> done
```

## Graph state (summary)

| Field | Purpose |
|-------|---------|
| `question` | Original user text |
| `teamContext` | From API key / JWT only (immutable) |
| `activeQuery` | Search query (may change after rewrite) |
| `rewriteCount` | `0` or `1` |
| `chunks` | Team-filtered retrieval results |
| `sufficient` | Validation outcome |
| `answer` / `citations` / `refusal` | Response |

## Safety rules

- Citations must match retrieved chunks (`doc_id`, `section`, `version`).
- USD amounts in answers must appear in retrieved text (anti-hallucination).
- Finance-only figures are refused for `hr_key` / `general_key` when excerpts lack travel meal allowance text.

**Refusal text:** `REFUSAL_MESSAGE` in `.env` (default: *I don't know based on the company documents available to you.*)

## Export

- PNG (for README / PDF): [langgraph-workflow.png](./langgraph-workflow.png)
- Regenerate: `npm run docs:diagrams` from repo root (sources in `docs/diagrams/`)