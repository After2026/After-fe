import test from "node:test";
import assert from "node:assert/strict";
import { enrollmentLabel, isHeld, withMyCourses } from "../lib/enrollment.js";
import { groupByDay } from "../lib/enrollmentSchedule.js";

test("a waiting application is not shown as a confirmed seat", () => {
  assert.equal(enrollmentLabel({ status: "PENDING", courseStatus: "ENROLLING" }), "접수 대기");
  assert.equal(enrollmentLabel({ status: "CONFIRMED", courseStatus: "RUNNING" }), "수강 확정");
  assert.equal(enrollmentLabel({ status: "CONFIRMED", courseStatus: "CLOSED" }), "폐강");
  assert.equal(enrollmentLabel({ status: "REJECTED", courseStatus: "ENROLLING" }), "배정 안 됨");
});
test("cancelled, rejected and closed courses free their time", () => {
  assert.equal(isHeld({ status: "PENDING" }), true);
  assert.equal(isHeld({ status: "CONFIRMED", courseStatus: "RUNNING" }), true);
  for (const enrollment of [
    { status: "CANCELLED" }, { status: "REJECTED" }, { status: "CONFIRMED", courseStatus: "CLOSED" },
  ]) assert.equal(isHeld(enrollment), false);
});
test("a running Monday course stays on Monday after it leaves the open list", () => {
  const mine = { id: 9, proposalId: 4, status: "CONFIRMED", courseStatus: "RUNNING", title: "백엔드", courseTime: "월요일 8~10교시" };
  const days = groupByDay(withMyCourses([{ id: 5, courseTime: "수요일 8~10교시" }], [mine]));
  assert.deepEqual(days.map(({ day, items }) => [day, items.map(({ id }) => id)]), [["월", [4]], ["수", [5]]]);
});
