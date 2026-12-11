# System architecture

High-level view of the Secure Knowledge Assistant (C2 assessment).

## Component diagram

```mermaid
flowchart TB
  subgraph clients [Clients]
    UI[Next.js UI :3100]
    Claude[Claude Desktop / MCP]
    Curl[REST clients]
  end

  subgraph server [Node.js monorepo]
    API[Express API :4000]
    MCP[MCP stdio server]
    Auth[Auth: API key + JWT hook]
    Agent[LangGraph agent]
    Router[Model router]
    LLM[Groq / Gemini]
    Tools[@ska/mcp-tools]
    Retrieve[Vector search + rerank]
    Embed[MiniLM embeddings]
    Audit[Audit logs]
    Ingest[Ingestion CLI]
  end

  subgraph data [Data]
    PG[(PostgreSQL + pgvector)]
  end

  UI --> API
  Curl --> API
  Claude --> MCP
  API --> Auth
  MCP --> Auth
  Auth --> Agent
  Auth --> Tools
  Agent --> Tools
  Tools --> Retrieve
  Retrieve --> Embed
  Retrieve --> PG
  Agent --> Router
  Router --> LLM
  Ingest --> Embed
  Ingest --> PG
  API --> Audit
  MCP --> Audit
  Agent --> Audit
```

## Team-based document access

| Caller key team | Visible `documents.team` values |
|-----------------|----------------------------------|
| `general` | `all` only (5 docs) |
| `finance` | `finance`, `all` (8 docs) |
| `hr` | `hr`, `all` (8 docs) |

Vector search applies the team filter **in SQL** before ranking (see `packages/retrieval`).

## Package map

| Package | Role |
|---------|------|
| `apps/server` | HTTP API, MCP entrypoint |
| `apps/web` | Chat UI, sources sidebar |
| `packages/agent` | LangGraph `POST /ask` workflow |
| `packages/retrieval` | ACL, search, list sources, sections |
| `packages/mcp-tools` | Shared knowledge operations for REST/MCP/agent |
| `packages/ingestion` | Parse `sample_docs`, chunk, embed, store |
| `packages/auth` / `audit` | Keys, JWT, audit trail |

Workflow detail: [langgraph-workflow.md](./langgraph-workflow.md).