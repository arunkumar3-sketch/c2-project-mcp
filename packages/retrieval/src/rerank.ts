export interface RankCandidate {
  id: string;
  content: string;
  vectorScore: number;
  doc_id: string;
  title: string;
  section_slug: string;
  section_title: string;
  version: string;
  snippet: string;
}

export function rerankCandidates(
  query: string,
  candidates: RankCandidate[],
  topN: number,
): RankCandidate[] {
  const terms = tokenize(query);
  const scored = candidates.map((c) => {
    const overlap = termOverlapScore(terms, c.content);
    const score = c.vectorScore * 0.65 + overlap * 0.35;
    return { c, score };
  });
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, topN).map((s) => s.c);
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length > 2);
}

function termOverlapScore(terms: string[], content: string): number {
  if (terms.length === 0) {
    return 0;
  }
  const body = content.toLowerCase();
  let hits = 0;
  for (const t of terms) {
    if (body.includes(t)) {
      hits += 1;
    }
  }
  return hits / terms.length;
}