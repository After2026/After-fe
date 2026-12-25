import test from "node:test";
import assert from "node:assert/strict";
import { createDemo, seed } from "../lib/demo.js";
import { clockTime, enrollmentWindowFor, groupByDay, slotLabel, timeLabel } from "../lib/enrollmentSchedule.js";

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

test("only students in the target grades can enroll", async () => {
  const state = seed();
  state.proposals.find(({ id }) => id === 6).targetGrades = [2, 3];
  const api = demoAt(state);
  await api.startDemo();
  const { items } = await api.courses();
  assert.deepEqual(items.map(({ canEnroll }) => canEnroll), [true, true, false]);
  await assert.rejects(api.enroll(6), /대상 학년/);
  assert.equal((await api.enrollments()).items.length, 0);
});

test("clock time drops the weekday already shown in the column", () => {
  assert.equal(clockTime("매주 수요일 8교시~10교시"), "8~10교시");
  assert.equal(clockTime("월요일 8교시~10교시"), "8~10교시");
  assert.equal(clockTime("수요일 16:00–17:00"), "16:00–17:00");
  assert.equal(clockTime(), "");
  assert.equal(clockTime(null), "");
});

test("times are written the same way wherever they come from", () => {
  assert.equal(timeLabel("매주 월요일 8교시~10교시"), "월요일 8~10교시");
  assert.equal(slotLabel({ day: "수요일", period: 8, endPeriod: 10, label: "수요일 8교시" }), "수요일 8~10교시");
  assert.equal(slotLabel({ day: "월요일", period: 8, label: "월요일 8교시" }), "월요일 8교시");
  assert.equal(slotLabel({ day: "월요일" }), "월요일");
});

test("saved sample data gets the missing slot times and activity plans", async () => {
  const old = seed();
  for (const proposal of old.proposals) delete proposal.activityPlan;
  old.proposals.find(({ id }) => id === 2).slots = [
    { id: 1, day: "월요일", period: 8 },
    { id: 2, day: "수요일", period: 8 },
  ];
  const api = demoAt(old);
  assert.deepEqual((await api.vote(2)).slots.map(slotLabel), ["월요일 8~10교시", "수요일 8~10교시"]);
  assert.match((await api.detail(1)).activityPlan, /1~3주차/);
});

test("enrollment ids stay unique when the clock does not move", async () => {
  const api = demoAt();
  await api.startDemo();
  const first = await api.enroll(4), second = await api.enroll(5);
  assert.notEqual(first.id, second.id);
  await api.cancelEnrollment(first.id);
  assert.deepEqual((await api.enrollments()).items.map(({ proposalId }) => proposalId), [5]);
});
