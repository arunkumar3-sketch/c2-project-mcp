import type { SearchResult } from "@ska/retrieval";

function normalize(text: string): string {
  return text.toLowerCase().replace(/,/g, "").replace(/\s+/g, " ").trim();
}

/** USD / currency amounts stated in the model answer must appear in retrieved text. */
export function extractUsdAmounts(answer: string): string[] {
  const amounts = new Set<string>();
  const patterns = [
    /\d[\d,]*(?:\.\d+)?\s*usd/gi,
    /usd\s*\d[\d,]*(?:\.\d+)?/gi,
    /\$\s*[\d,]+(?:\.\d+)?/g,
  ];
  for (const re of patterns) {
    for (const match of answer.match(re) ?? []) {
      const digits = match.match(/\d[\d,]*(?:\.\d+)?/)?.[0];
      if (digits) {
        amounts.add(digits.replace(/,/g, ""));
      }
    }
  }
  return [...amounts];
}

export function chunkText(chunks: SearchResult[]): string {
  return normalize(chunks.map((c) => c.snippet).join(" "));
}

export function answerGroundedInChunks(
  answer: string,
  chunks: SearchResult[],
): boolean {
  const amounts = extractUsdAmounts(answer);
  if (amounts.length === 0) {
    return true;
  }
  const corpus = chunkText(chunks);
  return amounts.every((amount) => {
    const withUsd = `${amount} usd`;
    return corpus.includes(amount) && corpus.includes(withUsd);
  });
}

function questionNeedsFigure(question: string): boolean {
  return /\b(allowance|meal|salary range|reimburse|per night|purchase|usd|\$)\b/i.test(
    question,
  );
}

function questionNeedsDayCount(question: string): boolean {
  return /\bhow many\b.*\bday/i.test(question);
}

function excerptsSupportMealAllowance(
  question: string,
  chunks: SearchResult[],
): boolean {
  const travelMeal = /travel|international|domestic|expense policy/i.test(question);
  return chunks.some((c) => {
    const text = normalize(c.snippet);
    if (text.includes("meal allowance")) {
      return true;
    }
    if (!text.includes("meal") || !text.includes("usd")) {
      return false;
    }
    if (travelMeal) {
      return /travel|international|domestic|expense/.test(text);
    }
    return true;
  });
}

/** Retrieved excerpts must actually contain figures the question asks for. */
export function excerptsSupportQuestion(
  question: string,
  chunks: SearchResult[],
): boolean {
  if (chunks.length === 0) {
    return false;
  }
  if (/\bmeal\b/i.test(question)) {
    return excerptsSupportMealAllowance(question, chunks);
  }
  const corpus = chunkText(chunks);
  if (questionNeedsFigure(question)) {
    return extractUsdAmounts(corpus).length > 0;
  }
  if (questionNeedsDayCount(question)) {
    return /\b\d+\s*day/.test(corpus);
  }
  return true;
}