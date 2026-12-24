const dayMs = 24 * 60 * 60 * 1000;
const seoulOffsetMs = 9 * 60 * 60 * 1000;

export function enrollmentWindowFor(date) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const midnight = Date.parse(`${date}T00:00:00Z`);
  if (
    !Number.isFinite(midnight) ||
    new Date(midnight).toISOString().slice(0, 10) !== date
  ) {
    return null;
  }
  const startsAt = midnight - seoulOffsetMs;
  return { date, startsAt, endsAt: startsAt + dayMs };
}

export function isEnrollmentOpen(schedule, now = Date.now()) {
  return Boolean(schedule && now >= schedule.startsAt && now < schedule.endsAt);
}

// 수업 시간 문구("매주 화요일 16:00–17:00")를 요일별로 묶습니다. 평일은 수업이 없어도 남깁니다.
export function groupByDay(courses) {
  const days = ["월", "화", "수", "목", "금", "토", "일"].map((day) => ({ day, items: [] }));
  const undecided = { day: null, items: [] };
  for (const course of courses) {
    const day = course.courseTime?.match(/([월화수목금토일])요일/)?.[1];
    (days.find((group) => group.day === day) ?? undecided).items.push(course);
  }
  return [...days, undecided].filter(
    ({ items }, index) => items.length || (index < 5 && undecided.items.length < courses.length),
  );
}

export function clockTime(courseTime = "") {
  return courseTime.replace(/^매주\s*/, "").replace(/^[월화수목금토일]요일\s*/, "").trim();
}
