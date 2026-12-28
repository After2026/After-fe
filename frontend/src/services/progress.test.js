import test from "node:test";
import assert from "node:assert/strict";
import { progressSteps } from "../lib/progress.js";

const at = (p) => progressSteps(p).find(({ state }) => state === "current")?.label;

test("a survey is the current step, not the teacher's turn", () => {
  const steps = progressSteps({ status: "SURVEYING" });
  assert.equal(at({ status: "SURVEYING" }), "수요조사");
  assert.equal(steps.find(({ label }) => label === "선생님 접수").state, "next");
});

test("proposals taken directly by a teacher have no separate survey step", () => {
  const waiting = { status: "SURVEYING", awaitingTeacher: true };
  assert.equal(at(waiting), "선생님 접수");
  assert.ok(!progressSteps(waiting).some(({ label }) => label === "수요조사"));
  assert.equal(at({ status: "SUBMITTED" }), "선생님 접수");
  assert.equal(at({ status: "REVIEWING", responsibleTeacherId: 3 }), "일정 투표");
});

test("every active status has one current step and ended ones have none", () => {
  for (const status of ["DRAFT", "SUBMITTED", "SURVEYING", "REVIEWING", "ON_HOLD", "VOTING", "CONFIRMED", "ENROLLING", "RUNNING"]) {
    for (const extra of [{}, { awaitingTeacher: true }, { responsibleTeacherId: 1 }]) {
      assert.equal(progressSteps({ status, ...extra }).filter(({ state }) => state === "current").length, 1, status);
    }
  }
  assert.deepEqual(progressSteps({ status: "REJECTED" }), []);
});

test("a confirmed course still has enrollment ahead of it", () => {
  const steps = progressSteps({ status: "CONFIRMED", responsibleTeacherId: 1 }, "신청일 미정");
  assert.equal(steps.find(({ label }) => label === "개설 확정").state, "done");
  assert.deepEqual(steps.at(-1), { label: "수강신청", state: "current", note: "신청일 미정" });
});
