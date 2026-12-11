# Demo checklist (4–5 minutes)

1. Postgres + corpus: `npm run db:up`, `npm run db:migrate`, `npm run db:seed`, `npm run ingest` (or `docker compose up --build` after ingest)
2. `npm run dev:all` (or compose server + web)
3. Show **http://localhost:3100** — save `hr_key`, ask annual leave → **24 days** + citation
4. Switch to `general_key` — same leave question → **standard refusal**
5. `curl` **GET /sources** with `general_key` → **5** documents
6. Show **audit_logs** row (no API key material, no restricted bodies)
7. Optional: Claude MCP with `npm run mcp` and `SECURE_KA_API_KEY`
8. Mention **LangGraph** diagram: `docs/langgraph-workflow.md`
9. Point to **docs/evaluation-report.md** (`npm run eval`)