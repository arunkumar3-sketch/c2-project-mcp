import assert from "node:assert/strict";
import { test } from "node:test";
import type { SearchResult } from "@ska/retrieval";
import {
  answerGroundedInChunks,
  excerptsSupportQuestion,
} from "./grounding.js";

function chunk(
  snippet: string,
  partial: Partial<SearchResult> = {},
): SearchResult {
  return {
    doc_id: "all-employee-handbook",
    title: "Employee Handbook 2026",
    section_slug: "expenses",
    section_title: "21.6 Expenses While Travelling",
    version: "2026.1",
    snippet,
    score: 0.5,
    ...partial,
  };
}

test("rejects finance figures when only handbook pointer is retrieved", () => {
  const chunks = [
    chunk(
      "The detailed rules about allowances are in the Travel and Expense Policy maintained by Finance.",
    ),
  ];
  assert.equal(
    answerGroundedInChunks(
      "The daily meal allowance is 60 USD for international travel.",
      chunks,
    ),
    false,
  );
});

test("accepts amounts present in excerpts", () => {
  const chunks = [
    chunk(
      "The daily meal allowance is 40 USD for domestic travel and 60 USD for international travel.",
      {
        doc_id: "finance-expense-policy",
        title: "Travel and Expense Policy",
        section_title: "Meal Allowance",
      },
    ),
  ];
  assert.equal(
    answerGroundedInChunks(
      "International travel meal allowance is 60 USD per day.",
      chunks,
    ),
    true,
  );
});

test("excerpt support rejects finance-only meal question for HR handbook pointer", () => {
  const chunks = [
    chunk(
      "The detailed rules about allowances are in the Travel and Expense Policy maintained by Finance.",
    ),
  ];
  assert.equal(
    excerptsSupportQuestion(
      "What is the daily meal allowance for international travel?",
      chunks,
    ),
    false,
  );
});

test("ignores unrelated meal voucher amounts when asked about travel meal allowance", () => {
  const chunks = [
    chunk(
      "The Singapore office has no cafeteria, so employees receive a monthly meal voucher of 200 USD.",
    ),
  ];
  assert.equal(
    excerptsSupportQuestion(
      "According to the expense policy, what is the daily meal allowance for international travel?",
      chunks,
    ),
    false,
  );
});

test("does not treat bare 60 in days context as USD grounding", () => {
  const chunks = [chunk("Compensatory time must be taken within 60 days.")];
  assert.equal(
    answerGroundedInChunks(
      "The daily meal allowance is 60 USD for international travel.",
      chunks,
    ),
    false,
  );
});