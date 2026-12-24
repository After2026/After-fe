import test from "node:test";
import assert from "node:assert/strict";
import { createDemo, seed } from "../lib/demo.js";
import { clockTime, enrollmentWindowFor, groupByDay } from "../lib/enrollmentSchedule.js";

test("Monday and Wednesday always show and unexpected days are not hidden", () => {
  const shape = (courses) => groupByDay(courses).map(({ day, items }) => [day, items.map(({ id }) => id)]);
  assert.deepEqual(shape([]), [["월", []], ["수", []]]);
  assert.deepEqual(
    shape([{ id: 1, courseTime: "매주 수요일 8교시~10교시" }, { id: 2, courseTime: "금요일 8교시" }, { id: 3 }]),
    [["월", []], ["수", [1]], ["금", [2]], [null, [3]]],
  );
});

function demoAt(state) {
  const values = new Map(state ? [["after.voting.v1", JSON.stringify(state)]] : []);
  const storage = {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: (key) => values.delete(key),
  };
  const enrollmentWindow = enrollmentWindowFor("2026-12-24");
  return createDemo(storage, storage, { enrollmentWindow, now: () => enrollmentWindow.startsAt });
}

test("sample courses run only on Monday and Wednesday, also in old saved data", async () => {
  const old = seed();
  old.proposals.find(({ id }) => id === 4).courseTime = "매주 화요일 16:00–17:00";
  old.proposals.find(({ id }) => id === 6).courseTime = "매주 목요일 16:00–17:00";
  for (const state of [null, old]) {
    const { items } = await demoAt(state).courses();
    assert.ok(items.every(({ courseTime }) => /^매주 [월수]요일 8교시~10교시$/.test(courseTime)));
  }
});

test("only one course can be taken in the same time slot", async () => {
  const api = demoAt();
  await api.startDemo();
  await api.enroll(4);
  await assert.rejects(api.enroll(6), /같은 시간/);
  await api.enroll(5);
  assert.equal((await api.enrollments()).items.length, 2);
});

test("clock time drops the weekday already shown in the column", () => {
  assert.equal(clockTime("매주 수요일 8교시~10교시"), "8교시~10교시");
  assert.equal(clockTime("월요일 8교시~10교시"), "8교시~10교시");
  assert.equal(clockTime(), "");
});
