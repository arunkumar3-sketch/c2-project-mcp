# Publishing this repository

The assessment asks for a **public Git repository** with README and workflow diagram. Everything is under `secure-knowledge-assistant/`.

## What to include

- All source (`apps/`, `packages/`, `scripts/`, `docker/`)
- `README.md` (architecture + LangGraph diagrams)
- `docs/architecture.png`, `docs/langgraph-workflow.png`, `docs/langgraph-workflow.md`
- `env.example` (not `.env`)
- Do **not** commit: `.env`, `node_modules/`, `test_questions_all.md`, or assessment answer keys beyond seeded demo keys documented in README

## GitLab remote (this project)

```text
https://gitlab.com/arun.kumar311/c2-assessment.git
```

Initial commit is on branch **`main`**. Push from your machine (GitLab login or SSH key required):

```bash
cd secure-knowledge-assistant
git push -u origin main
```

**HTTPS with personal access token** (scope `write_repository`):

```bash
git remote set-url origin https://gitlab.com/arun.kumar311/c2-assessment.git
git push -u origin main
# Username: arun.kumar311
# Password: <your GitLab PAT>
```

**SSH:**

```bash
git remote set-url origin git@gitlab.com:arun.kumar311/c2-assessment.git
git push -u origin main
```

## Regenerate diagram PNGs

```bash
npm run docs:diagrams
```

Sources: `docs/diagrams/*.mmd`