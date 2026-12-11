import { test } from "node:test";
import assert from "node:assert/strict";
import { visibleDocumentTeams } from "@ska/core";

test("general team only sees all documents", () => {
  assert.deepEqual(visibleDocumentTeams("general"), ["all"]);
});

test("hr team sees hr and all", () => {
  assert.deepEqual(visibleDocumentTeams("hr"), ["hr", "all"]);
});