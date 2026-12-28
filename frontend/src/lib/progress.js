import { isTeacherVote } from "./proposal.js";

// 더 나아가지 않는 상태. 진행 단계를 보여 주지 않습니다.
const ended = ["REJECTED", "BELOW_THRESHOLD", "CLOSED"];

// 화면마다 같은 이름을 쓰는 단계. 개설이 확정돼도 신청일은 따로 있습니다.
export const stepNames = ["제안", "선생님 접수", "일정 투표", "개설 확정", "수강신청"];

// 지금 단계에서 누가 무엇을 하고 있는지. 학생이 할 일은 단계가 아니라 상태 칸에 있습니다.
function current(p, enrollmentNote) {
  if (p.status === "DRAFT") return ["수업 제안", "아직 제출하지 않았어요"];
  if (p.status === "SURVEYING" && !p.awaitingTeacher) return ["수요조사", "듣고 싶은 학생을 모으고 있어요"];
  if (p.status === "SURVEYING") return ["선생님 접수", "관심을 모으면서 맡을 선생님을 기다려요"];
  if (p.status === "SUBMITTED") return ["선생님 접수", "맡을 선생님을 기다려요"];
  if (p.status === "REVIEWING" && isTeacherVote(p)) return ["일정 투표", "투표가 끝나 선생님이 시간을 정해요"];
  if (p.status === "REVIEWING") return ["선생님 접수", "학교에서 검토하고 있어요"];
  if (p.status === "ON_HOLD") return ["선생님 접수", "학교에서 검토를 잠시 미뤘어요"];
  if (p.status === "VOTING") return ["일정 투표", "학생들이 가능한 시간을 고르고 있어요"];
  if (p.status === "RUNNING") return ["수강신청", "신청이 끝나 수업을 하고 있어요"];
  return ["수강신청", enrollmentNote];
}

export function progressSteps(p, enrollmentNote = null) {
  if (ended.includes(p.status)) return [];
  const [label, note] = current(p, enrollmentNote);
  // 선생님이 바로 맡는 제안에는 따로 거치는 수요조사가 없습니다.
  const surveyed = label === "수요조사" ||
    (!p.awaitingTeacher && !isTeacherVote(p) && !["DRAFT", "SUBMITTED"].includes(p.status));
  const labels = ["수업 제안", surveyed && "수요조사", "선생님 접수", "일정 투표", "개설 확정", "수강신청"].filter(Boolean);
  const at = labels.indexOf(label);
  return labels.map((name, index) => ({
    label: name,
    state: index < at ? "done" : index === at ? "current" : "next",
    note: index === at ? note : null,
  }));
}
