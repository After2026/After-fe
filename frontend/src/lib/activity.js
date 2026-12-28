import { isConfirmedCourse } from "./proposal.js";

const ended = ["REJECTED", "BELOW_THRESHOLD", "CLOSED", "ARCHIVED"];

// 내 활동에 보여 줄 수업을 나눕니다. 한 수업은 한 곳에만 나옵니다.
// 할 일(투표·신청)이 있으면 할 일에, 내가 올렸으면 내 제안에, 나머지는 참여한 수업에 둡니다.
export function sortActivity({ votes = [], interests = [], proposals = [], voted = [], needsEnrollment = () => false }) {
  const rows = new Map();
  const add = (proposal, facts) => {
    const key = String(proposal.id);
    rows.set(key, { ...rows.get(key), ...facts, proposal: { ...rows.get(key)?.proposal, ...proposal } });
  };
  for (const p of proposals) add(p, { own: true });
  for (const p of interests) add(p, { interested: true });
  for (const { answers, ...p } of voted) add(p, { voted: true, answers });
  for (const { proposal, voted: done, error } of votes) add(proposal, { open: true, voted: done, error });

  const result = { failed: [], toVote: [], toEnroll: [], own: [], joined: [], ended: [] };
  for (const row of rows.values()) {
    const place = row.error ? "failed"
      : row.open && row.voted === false ? "toVote"
      : isConfirmedCourse(row.proposal) && needsEnrollment(row.proposal) ? "toEnroll"
      : ended.includes(row.proposal.status) ? "ended"
      : row.own ? "own" : "joined";
    result[place].push(row);
  }
  result.toVote.sort((a, b) => Date.parse(a.proposal.voteDeadline) - Date.parse(b.proposal.voteDeadline));
  return result;
}
