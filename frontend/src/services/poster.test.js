import test from "node:test";
import assert from "node:assert/strict";
import { posterVariant } from "../lib/poster.js";

test("poster layout depends only on the trimmed title", () => {
  assert.equal(posterVariant(" 보드게임 확률 "), posterVariant("보드게임 확률"));
  assert.equal(posterVariant(undefined), 0);
  const variants = new Set(["가", "나", "다", "라", "마", "바"].map((title) => posterVariant(title)));
  assert.deepEqual([...variants].sort(), [0, 1, 2]);
});
