import assert from "node:assert/strict";
import test from "node:test";

import "../src/casting-stock-ui.js";

const hasUnsavedNoteEdits = globalThis.CastingStockUI.hasUnsavedNoteEdits;

test("casting stock remark unload predicate ignores untouched, reverted, and saved notes", () => {
  const saved = new Map([
    ["part-a/raw", "saved remark"],
    ["part-b/raw", "second saved remark"],
  ]);
  const savedNoteFor = (id) => saved.get(id) ?? "";

  assert.equal(hasUnsavedNoteEdits(new Map(), savedNoteFor), false);
  assert.equal(hasUnsavedNoteEdits(new Map([
    ["part-a/raw", { value: "saved remark" }],
    ["part-b/raw", { value: "second saved remark" }],
  ]), savedNoteFor), false);
  assert.equal(hasUnsavedNoteEdits(new Map([
    ["part-a/raw", { value: "temporary" }],
    ["part-b/raw", { value: "second saved remark" }],
  ]), savedNoteFor), true);
  assert.equal(hasUnsavedNoteEdits(new Map([
    ["part-a/raw", { value: "   " }],
  ]), () => ""), false);
});
