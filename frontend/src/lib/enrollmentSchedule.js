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

// 방과후가 열리는 요일
const courseDays = ["월", "수"];

// 수업을 요일별로 묶습니다. 월·수는 수업이 없어도 보여 주고,
// 서버가 다른 요일이나 요일 없는 수업을 주면 숨기지 않고 뒤에 붙입니다.
export function groupByDay(courses) {
  const groups = courseDays.map((day) => ({ day, items: [] }));
  for (const course of courses) {
    const day = course.courseTime?.match(/([월화수목금토일])요일/)?.[1] ?? null;
    let group = groups.find((entry) => entry.day === day);
    if (!group) groups.push((group = { day, items: [] }));
    group.items.push(course);
  }
  return groups;
}

// "매주 월요일 8교시~10교시" → "월요일 8~10교시"
export function timeLabel(time) {
  return (time ?? "")
    .replace(/^매주\s*/, "")
    .replace(/(\d+)교시\s*~\s*(\d+)교시/, "$1~$2교시")
    .trim();
}

export function slotLabel({ day, period, endPeriod, label }) {
  if (day && endPeriod > period) return `${day} ${period}~${endPeriod}교시`;
  return timeLabel(label ?? day);
}

export function clockTime(courseTime) {
  return timeLabel(courseTime).replace(/^[월화수목금토일]요일\s*/, "");
}
