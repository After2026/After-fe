// 선생님이 제안을 맡아 연 투표인지 구분합니다. 관심 인원을 채워 연 예전 투표와 안내가 다릅니다.
export function isTeacherVote(proposal) {
  return proposal.requiresInterest === false || proposal.responsibleTeacherId != null;
}

const pendingStatuses = ["SUBMITTED", "REVIEWING", "SURVEYING", "ON_HOLD", "VOTING"];

// 아직 개설될 수 있는 제안인지. 반려·폐강된 제안은 기다리는 목록에서 뺍니다.
export function isPending({ status }) {
  return pendingStatuses.includes(status);
}

export function isConfirmedCourse({ status }) {
  return ["CONFIRMED", "ENROLLING", "RUNNING"].includes(status);
}
