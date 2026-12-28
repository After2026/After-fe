import { timeLabel } from "./enrollmentSchedule.js";

// 신청 기록의 상태. 접수 대기는 아직 자리가 정해지지 않은 신청이라 확정과 나눠 보여 줍니다.
const labels = {
  PENDING: "접수 대기",
  CONFIRMED: "수강 확정",
  REJECTED: "배정 안 됨",
  CLOSED: "폐강",
};
const heldCourses = ["CONFIRMED", "ENROLLING", "RUNNING"];

// 서버는 끝난 학기의 수업도 계속 "운영 중"으로 두므로, 학기가 끝났는지를 먼저 봅니다.
export function enrollmentState({ status, courseStatus, semesterEnded }) {
  if (semesterEnded) return "ENDED";
  if (["REJECTED", "CANCELLED"].includes(status)) return status;
  if (courseStatus && !heldCourses.includes(courseStatus)) return courseStatus === "CLOSED" ? "CLOSED" : "ENDED";
  return status === "PENDING" ? "PENDING" : "CONFIRMED";
}

export const enrollmentLabel = (enrollment) => labels[enrollmentState(enrollment)];

// 자리나 시간을 차지하는 신청인지. 취소·거절된 신청과 폐강된 수업은 같은 시간에 다시 신청할 수 있습니다.
export const isHeld = (enrollment) => ["PENDING", "CONFIRMED"].includes(enrollmentState(enrollment));

// 신청할 수 있는 수업 목록에는 이미 시작한 수업이 없습니다. 내 신청 기록에 있는 수업은 기록의 시간으로 채웁니다.
export function withMyCourses(courses, enrollments, details = []) {
  const missing = enrollments.filter(
    (enrollment) => isHeld(enrollment) && !courses.some(({ id }) => id === enrollment.proposalId),
  );
  return [
    ...courses,
    ...missing.map((enrollment) => {
      const detail = details.find((course) => course?.id === enrollment.proposalId);
      return {
        ...detail,
        id: enrollment.proposalId,
        title: enrollment.title ?? detail?.title,
        courseTime: enrollment.courseTime ?? detail?.courseTime,
        status: enrollment.courseStatus ?? detail?.status,
        listed: false,
      };
    }),
  ];
}

// 같은 시간에 이미 신청한 수업이 있는지. 서버는 같은 학기끼리만 겹친다고 보므로, 서버가 아니라고 하면 막지 않습니다.
export function overlapsHeld(course, held) {
  return course.hasTimeConflict !== false && held.some(
    (enrollment) =>
      enrollment.proposalId !== course.id &&
      enrollment.courseTime &&
      timeLabel(enrollment.courseTime) === timeLabel(course.courseTime),
  );
}
