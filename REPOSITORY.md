# Publishing this repository

The assessment asks for a **public Git repository** with README and workflow diagram. Everything is under `secure-knowledge-assistant/`.

## What to include

- All source (`apps/`, `packages/`, `scripts/`, `docker/`)
- `README.md` (architecture + LangGraph diagrams)
- `docs/architecture.png`, `docs/langgraph-workflow.png`, `docs/langgraph-workflow.md`
- `env.example` (not `.env`)
- Do **not** commit: `.env`, `node_modules/`, `test_questions_all.md`, or assessment answer keys beyond seeded demo keys documented in README

## Create a public repo (GitHub example)

```bash
cd secure-knowledge-assistant
git add .
git commit -m "Secure Knowledge Assistant — C2 assessment submission"
gh repo create secure-knowledge-assistant --public --source=. --remote=origin --push
```

Replace with your org/name as required by the assessment.

## Regenerate diagram PNGs

```bash
npm run docs:diagrams
```

Sources: `docs/diagrams/*.mmd`