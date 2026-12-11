# Publishing this repository

The assessment asks for a **public Git repository** with README and workflow diagram. Everything is under `secure-knowledge-assistant/`.

## What to include

- All source (`apps/`, `packages/`, `scripts/`, `docker/`)
- `README.md` (architecture + LangGraph diagrams)
- `docs/architecture.png`, `docs/langgraph-workflow.png`, `docs/langgraph-workflow.md`
- `env.example` (not `.env`)
- Do **not** commit: `.env`, `node_modules/`, `test_questions_all.md`, or assessment answer keys beyond seeded demo keys documented in README

## GitHub remote (this project)

```text
https://github.com/arunkumar3-sketch/c2-project-mcp.git
```

Branch **`main`**. Push from your machine:

```bash
cd secure-knowledge-assistant
git remote set-url origin https://github.com/arunkumar3-sketch/c2-project-mcp.git
git push -u origin main
```

**HTTPS with GitHub PAT** ([create token](https://github.com/settings/tokens) — scope **`repo`**):

- Username: `arunkumar3-sketch`
- Password: paste the **PAT** (not your GitHub password)

**SSH:**

```bash
git remote set-url origin git@github.com:arunkumar3-sketch/c2-project-mcp.git
git push -u origin main
```

## Regenerate diagram PNGs

```bash
npm run docs:diagrams
```

Sources: `docs/diagrams/*.mmd`