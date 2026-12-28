import test from "node:test";
import assert from "node:assert/strict";
import { dueLabel } from "../lib/deadline.js";

test("deadlines within three days are counted in Korean calendar days", () => {
  const now = Date.parse("2026-12-28T23:30:00+09:00");
  assert.equal(dueLabel("2026-12-28T23:59:00+09:00", now), "오늘 마감");
  assert.equal(dueLabel("2026-12-29T00:10:00+09:00", now), "D-1");
  assert.equal(dueLabel("2026-12-31T18:00:00+09:00", now), "D-3");
  assert.equal(dueLabel("2027-01-01T18:00:00+09:00", now), null);
});

test("a missing, invalid or past deadline has no label", () => {
  const now = Date.parse("2026-12-28T12:00:00+09:00");
  for (const value of [null, undefined, "", "언젠가", "2026-12-28T11:00:00+09:00"]) {
    assert.equal(dueLabel(value, now), null);
  }
});
