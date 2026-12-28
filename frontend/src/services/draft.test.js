import test from "node:test";
import assert from "node:assert/strict";
import { blankDraft, createDrafts } from "../lib/draft.js";

test("a draft is kept per account and an empty form leaves nothing", () => {
  const saved = new Map();
  const drafts = createDrafts(() => ({
    getItem: (key) => saved.get(key) ?? null,
    setItem: (key, value) => saved.set(key, value),
    removeItem: (key) => saved.delete(key),
  }));
  drafts.write(1, { title: "보드게임", category: "ETC" });
  assert.equal(drafts.read(1).title, "보드게임");
  assert.equal(drafts.read(2), null);
  drafts.write(1, { title: " " });
  assert.equal(saved.size, 0);
});
test("blocked storage does not break the form", () => {
  const drafts = createDrafts(() => {
    throw new Error("blocked");
  });
  assert.equal(drafts.read(1), null);
  drafts.write(1, { title: "보드게임" });
  drafts.clear(1);
});
test("a draft without a title keeps every changed field", () => {
  const saved = new Map();
  const drafts = createDrafts(() => ({
    getItem: (key) => saved.get(key) ?? null,
    setItem: (key, value) => saved.set(key, value),
    removeItem: (key) => saved.delete(key),
  }));
  for (const change of [
    { referenceUrl: "https://example.com" }, { category: "ETC" }, { targetGrades: [3] },
    { capacity: "12" }, { instructorType: "EXTERNAL" }, { instructorName: "정보 선생님" },
  ]) {
    drafts.write(1, { ...blankDraft, ...change });
    assert.deepEqual(drafts.read(1), { ...blankDraft, ...change });
  }
  drafts.write(1, { ...blankDraft, targetGrades: [2, 1] });
  assert.equal(drafts.read(1), null);
});
