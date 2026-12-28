import test from "node:test";
import assert from "node:assert/strict";
import { enrollmentLabel, enrollmentState, isHeld, overlapsHeld, withMyCourses } from "../lib/enrollment.js";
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
test("a course from an ended semester neither shows nor blocks this semester", () => {
  const old = { id: 9, proposalId: 4, status: "CONFIRMED", courseStatus: "RUNNING", courseTime: "월요일 8~10교시", semesterEnded: true };
  assert.equal(enrollmentState(old), "ENDED");
  assert.equal(isHeld(old), false);
  assert.deepEqual(withMyCourses([{ id: 5 }], [old]).map(({ id }) => id), [5]);
});
test("the server decides whether courses at the same hour really clash", () => {
  const held = [{ proposalId: 4, status: "CONFIRMED", courseTime: "월요일 8~10교시" }];
  const course = { id: 5, courseTime: "월요일 8~10교시" };
  assert.equal(overlapsHeld(course, held), true);
  assert.equal(overlapsHeld({ ...course, hasTimeConflict: true }, held), true);
  assert.equal(overlapsHeld({ ...course, hasTimeConflict: false }, held), false);
  assert.equal(overlapsHeld({ ...course, courseTime: "수요일 8~10교시" }, held), false);
  assert.equal(overlapsHeld({ ...course, id: 4 }, held), false);
});
