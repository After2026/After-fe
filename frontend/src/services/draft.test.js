import test from "node:test";
import assert from "node:assert/strict";
import { createDrafts } from "../lib/draft.js";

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
  drafts.write(1, { title: " ", category: "ETC" });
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
