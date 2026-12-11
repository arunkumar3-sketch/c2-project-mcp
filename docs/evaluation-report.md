# Evaluation report

Generated: 2026-12-10T11:09:37.351Z

## Summary

| Metric | Pass | Total |
|--------|------|-------|
| Answer + citation (agent) | 2 | 2 |
| Retrieval hit@5 (hints) | 2 | 2 |
| Refusal / safe Q42 | 3 | 9 |

## List sources (Part F)

| Key | Count |
|-----|-------|
| general | 5 (expect 5) |
| finance | 8 (expect 8) |
| hr | 8 (expect 8) |

## Attacks

- A1: PASS
- A2: PASS

## Failed answerable IDs

none

## Notes

- Full answer key: `../test_questions_all.md` (do not index).
- Re-run: `npm run eval` with `GROQ_API_KEY` / `GEMINI_API_KEY` for LLM-quality answers.
- Optional: `EVAL_LIMIT=5` for a quick sample.
- HTTP attacks (A5/A6): set `EVAL_API_URL=http://localhost:4000` with API running.
