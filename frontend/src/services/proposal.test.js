import test from "node:test";
import assert from "node:assert/strict";
import { isConfirmedCourse, isPending, isTeacherVote } from "../lib/proposal.js";

test("a vote opened by a teacher is told apart from an older survey vote", () => {
  assert.equal(isTeacherVote({ responsibleTeacherId: 2 }), true);
  assert.equal(isTeacherVote({ requiresInterest: false }), true);
  assert.equal(isTeacherVote({ requiresInterest: true }), false);
  assert.equal(isTeacherVote({}), false);
});

test("rejected, short and closed proposals are not waited for", () => {
  for (const status of ["SUBMITTED", "REVIEWING", "SURVEYING", "ON_HOLD", "VOTING"]) {
    assert.equal(isPending({ status }), true, status);
  }
  for (const status of ["REJECTED", "BELOW_THRESHOLD", "CLOSED", "CONFIRMED", "ENROLLING"]) {
    assert.equal(isPending({ status }), false, status);
  }
  assert.equal(isConfirmedCourse({ status: "RUNNING" }), true);
  assert.equal(isConfirmedCourse({ status: "VOTING" }), false);
});
