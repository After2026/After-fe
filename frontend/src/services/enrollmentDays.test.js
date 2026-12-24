import test from "node:test";
import assert from "node:assert/strict";
import { clockTime, groupByDay } from "../lib/enrollmentSchedule.js";

test("courses are grouped by weekday and undated courses stay visible", () => {
  const groups = groupByDay([
    { id: 1, courseTime: "매주 화요일 16:00–17:00" },
    { id: 2, courseTime: "토요일 1교시" },
    { id: 3 },
  ]);
  assert.deepEqual(
    groups.map(({ day, items }) => [day, items.map(({ id }) => id)]),
    [["월", []], ["화", [1]], ["수", []], ["목", []], ["금", []], ["토", [2]], [null, [3]]],
  );
  assert.deepEqual(groupByDay([{ id: 3 }]).map(({ day }) => day), [null]);
});

test("clock time drops the weekday already shown in the column", () => {
  assert.equal(clockTime("매주 화요일 16:00–17:00"), "16:00–17:00");
  assert.equal(clockTime("월요일 8교시~10교시"), "8교시~10교시");
  assert.equal(clockTime(), "");
});
