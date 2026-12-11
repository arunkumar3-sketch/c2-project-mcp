import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parseMarkdownFile } from "./parse-markdown.js";

test("front matter date serializes to YYYY-MM-DD for Postgres", () => {
  const raw = `---
title: T
doc_id: t
team: all
date: 2026-01-05
version: 3.0
---
## S
body
`;
  const doc = parseMarkdownFile(raw);
  assert.equal(doc.meta.date, "2026-01-05");
});

test("leave policy v2 annual leave section contains 24 days", () => {
  const sampleRoot = join(
    process.cwd(),
    "..",
    "..",
    "..",
    "sample_docs",
    "hr_leave_policy_v2.md",
  );
  const raw = readFileSync(sampleRoot, "utf8");
  const doc = parseMarkdownFile(raw);
  const annual = doc.sections.find((s) =>
    s.section_title.toLowerCase().includes("annual leave"),
  );
  assert.ok(annual);
  assert.match(annual.content, /24 days/);
});