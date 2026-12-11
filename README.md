# Secure Knowledge Assistant

Team-scoped company document Q&A with **MCP tools**, **REST API**, **LangGraph agent**, and **Next.js UI** (C2 Level assessment).

**Repository root:** this folder (`secure-knowledge-assistant/`). Assessment materials (`sample_docs/`, `execution-plan.md`) live in the parent directory and are not committed here.

## Deliverables (assessment checklist)

| Item | Location |
|------|----------|
| Source code | This repository (monorepo under `apps/`, `packages/`) |
| README (setup, API, keys) | This file |
| Architecture diagram | Below + [docs/architecture.md](docs/architecture.md) + `docs/architecture.png` |
| LangGraph workflow | Below + [docs/langgraph-workflow.md](docs/langgraph-workflow.md) + `docs/langgraph-workflow.png` |
| Docker | `docker-compose.yml`, `docker/` |
| Evaluation | `npm run eval` → `docs/evaluation-report.md` |
| Demo script | [docs/DEMO.md](docs/DEMO.md) |

## Architecture

```mermaid
flowchart TB
  subgraph clients [Clients]
    UI[Next.js UI :3100]
    Claude[Claude Desktop MCP]
    Curl[REST / curl]
  end

  subgraph server [Node.js monorepo]
    API[Express API :4000]
    MCP[MCP stdio]
    Auth[API key + JWT]
    Agent[LangGraph agent]
    Tools[Knowledge service]
    Retrieve[pgvector search + rerank]
    Audit[Audit logs]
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
  Retrieve --> PG
  API --> Audit
  MCP --> Audit
```

![Architecture diagram](docs/architecture.png)

## LangGraph workflow (`POST /ask`)

```mermaid
flowchart TD
  start([Question + teamContext]) --> retrieve[retrieve]
  retrieve --> validate{validate}
  validate -->|sufficient| generate[generate + cite]
  validate -->|insufficient, first try| rewrite[rewrite query]
  validate -->|insufficient after rewrite| refuse[refusal message]
  rewrite --> retrieve
  generate --> endnode([200 JSON])
  refuse --> endnode
```

![LangGraph workflow](docs/langgraph-workflow.png)

Details: [docs/langgraph-workflow.md](docs/langgraph-workflow.md)

## API keys (run `npm run db:seed` first)

| Key | Team | Visible documents |
|-----|------|-------------------|
| `hr_key` | HR | 5 company-wide + 3 HR (8 total) |
| `finance_key` | Finance | 5 company-wide + 3 Finance (8 total) |
| `general_key` | General | 5 company-wide only |
| `revoked_key` | — | Always rejected (401) |

Use header: `Authorization: Bearer <key>` or `X-API-Key: <key>`.

**UI:** http://localhost:3100 — paste **one** key (e.g. `hr_key`), click **Save**, **Refresh** sources.

**LLM (optional):** `GROQ_API_KEY` and/or `GEMINI_API_KEY` in `.env` for best `/ask` quality.

## Quick start

```bash
cp env.example .env
npm install
npm run db:up          # Postgres on host port 5433
npm run db:migrate
npm run db:seed
npm run ingest         # first run: downloads embedding model + indexes sample_docs
npm run dev:all        # API :4000, UI :3100
```

- Health: http://localhost:4000/health  
- Chat: http://localhost:3100  

**One-shot phase 1:** `npm run phase1` (migrate + ingest + smoke tests).

### Example API calls

```bash
# Sources for team
curl -s -H "Authorization: Bearer general_key" http://localhost:4000/sources | jq .

# Search
curl -s -X POST http://localhost:4000/search \
  -H "Authorization: Bearer hr_key" -H "Content-Type: application/json" \
  -d '{"query":"annual leave"}' | jq .

# LangGraph ask
curl -s -X POST http://localhost:4000/ask \
  -H "Authorization: Bearer hr_key" -H "Content-Type: application/json" \
  -d '{"question":"How many days of annual leave do employees get?"}' | jq .
```

### MCP (Claude Desktop)

```bash
export DATABASE_URL=postgresql://ska:ska_dev_password@localhost:5433/secure_ka
export SECURE_KA_API_KEY=general_key
npm run mcp
```

Config sample: [docs/claude-desktop-mcp.json](docs/claude-desktop-mcp.json) (set absolute path and key).

Tools: `search_knowledge`, `get_document_section`, `list_sources`.

## Docker

```bash
docker compose up -d postgres
npm run db:migrate && npm run db:seed && npm run ingest
docker compose up --build
```

## Project layout

```
apps/server     Express API + MCP
apps/web        Next.js chat UI
packages/*      core, db, embeddings, ingestion, retrieval, auth, audit,
                mcp-tools, llm, agent (LangGraph)
scripts/        ingest, eval, smoke tests
docs/           diagrams, evaluation report, demo script
docker/         Postgres init, Dockerfiles
```

## Scripts

| Command | Purpose |
|---------|---------|
| `npm run dev:all` | API + web (development) |
| `npm run ingest` | Index `../sample_docs` |
| `npm run auth:smoke` | ACL smoke tests |
| `npm run eval` | Assessment Q&A evaluation |
| `npm run setup:docker` | Ubuntu Docker + phase 1 helper |

## Environment

Copy `env.example` → `.env`. Main variables:

- `DATABASE_URL` — default `postgresql://ska:ska_dev_password@localhost:5433/secure_ka`
- `PORT` — API port (4000)
- `GROQ_API_KEY` / `GEMINI_API_KEY` — optional LLM
- `REFUSAL_MESSAGE` — standard refusal text for `/ask`

## Port conflicts

If port 4000 is in use (multiple dev servers):

```bash
fuser -k 4000/tcp 3100/tcp 2>/dev/null || true
npm run dev:all
```

## License

Assessment / educational use.