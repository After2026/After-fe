import test from "node:test";
import assert from "node:assert/strict";
import { blankDraft, createChoices, createDrafts, unsentAnswers } from "../lib/draft.js";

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

test("a teacher's unfinished choices are kept per account and per proposal", () => {
  const saved = new Map();
  const choices = createChoices(() => ({
    getItem: (key) => saved.get(key) ?? null,
    setItem: (key, value) => saved.set(key, value),
    removeItem: (key) => saved.delete(key),
  }));
  choices.write(1, "accept-8", { timeSlotIds: [2] });
  choices.write(1, "accept-9", { timeSlotIds: [1] });
  assert.deepEqual(choices.read(1, "accept-8"), { timeSlotIds: [2] });
  assert.equal(choices.read(2, "accept-8"), null);
  choices.write(1, "accept-8", null);
  assert.equal(choices.read(1, "accept-8"), null);
  assert.deepEqual(choices.read(1, "accept-9"), { timeSlotIds: [1] });
  choices.clear(1);
  assert.equal(saved.size, 0);
  const blocked = createChoices(() => {
    throw new Error("blocked");
  });
  blocked.write(1, "accept-8", { timeSlotIds: [2] });
  assert.equal(blocked.read(1, "accept-8"), null);
});

test("only votes that differ from the submitted ones are kept", () => {
  const slots = [{ id: 1 }, { id: 2 }];
  assert.deepEqual(unsentAnswers({ 1: "AVAILABLE" }, {}, slots), { 1: "AVAILABLE" });
  assert.deepEqual(unsentAnswers({ 1: "AVAILABLE", 9: "AVAILABLE" }, {}, slots), { 1: "AVAILABLE" });
  assert.equal(unsentAnswers({ 9: "AVAILABLE" }, {}, slots), null);
  assert.equal(unsentAnswers({ 1: "AVAILABLE" }, { 1: "AVAILABLE", 2: "UNAVAILABLE" }, slots), null);
  assert.deepEqual(
    unsentAnswers({ 1: "ADJUSTABLE", 2: "UNAVAILABLE" }, { 1: "AVAILABLE", 2: "UNAVAILABLE" }, slots),
    { 1: "ADJUSTABLE", 2: "UNAVAILABLE" },
  );
  assert.equal(unsentAnswers(null, {}, slots), null);
});
