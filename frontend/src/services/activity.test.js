import test from "node:test";
import assert from "node:assert/strict";
import { sortActivity } from "../lib/activity.js";

const p = (id, status, extra = {}) => ({ id, status, ...extra });
const ids = (rows) => rows.map(({ proposal }) => proposal.id);

test("a course shows up once, in the place where something has to be done", () => {
  const voting = p(1, "VOTING", { voteDeadline: "2026-12-30T09:00:00Z" });
  const sooner = p(2, "VOTING", { voteDeadline: "2026-12-29T09:00:00Z" });
  const result = sortActivity({
    votes: [{ proposal: voting, voted: false }, { proposal: sooner, voted: false }],
    interests: [voting, p(3, "SURVEYING")],
    proposals: [sooner],
  });
  assert.deepEqual(ids(result.toVote), [2, 1]);
  assert.deepEqual(ids(result.joined), [3]);
  assert.deepEqual(ids(result.own), []);
});

test("a vote without interest stays after the course is confirmed", () => {
  const answers = [{ day: "월요일", availability: "AVAILABLE" }];
  const { joined } = sortActivity({ voted: [p(1, "CONFIRMED", { answers })] });
  assert.equal(joined[0].voted, true);
  assert.deepEqual(joined[0].answers, answers);
});

test("answered votes keep their interest and answers on one row", () => {
  const voting = p(1, "VOTING");
  const { joined, toVote } = sortActivity({
    votes: [{ proposal: voting, voted: true }],
    interests: [voting],
    voted: [{ ...voting, answers: [] }],
  });
  assert.equal(toVote.length, 0);
  assert.equal(joined.length, 1);
  assert.ok(joined[0].interested && joined[0].voted && joined[0].open);
});

test("an unknown vote is neither done nor to do, and closed courses are set aside", () => {
  const result = sortActivity({
    votes: [{ proposal: p(1, "VOTING"), voted: null, error: new Error("x") }],
    interests: [p(2, "BELOW_THRESHOLD"), p(3, "CONFIRMED")],
    proposals: [p(4, "REJECTED")],
    needsEnrollment: ({ id }) => id === 3,
  });
  assert.deepEqual(ids(result.failed), [1]);
  assert.deepEqual(ids(result.toEnroll), [3]);
  assert.deepEqual(ids(result.ended).sort(), [2, 4]);
});
