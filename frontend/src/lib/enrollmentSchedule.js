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

export function enrollmentPhase(schedule, now = Date.now()) {
  if (!schedule) return "undecided";
  return now < schedule.startsAt ? "before" : now < schedule.endsAt ? "open" : "closed";
}

const monthDay = ({ date }) => {
  const [, month, day] = date.split("-").map(Number);
  return `${month}월 ${day}일`;
};

// 개설이 확정됐다고 바로 신청할 수 있는 것은 아니어서, 신청일을 따로 알립니다.
export function enrollmentDayLabel(schedule, now) {
  return {
    undecided: () => "신청일 미정",
    before: () => `${monthDay(schedule)} 신청`,
    open: () => "오늘 신청",
    closed: () => "신청 마감",
  }[enrollmentPhase(schedule, now)]();
}

export function enrollmentNotice(schedule, now) {
  return {
    undecided: () => "수강신청일은 아직 정해지지 않았어요.",
    before: () => `${monthDay(schedule)} 하루 동안 신청할 수 있어요.`,
    open: () => "오늘 하루만 신청할 수 있어요.",
    closed: () => "이번 수강신청은 끝났어요.",
  }[enrollmentPhase(schedule, now)]();
}

// 방과후가 열리는 요일
const courseDays = ["월", "수"];

// 수업을 요일별로 묶습니다. 월·수는 수업이 없어도 보여 주고,
// 서버가 다른 요일이나 요일 없는 수업을 주면 숨기지 않고 뒤에 붙입니다.
// 월요일부터. 시간이 아직 없는 수업은 맨 뒤입니다.
export function byWeekday(a, b) {
  const order = ({ courseTime }) => "월화수목금토일".indexOf(timeLabel(courseTime)?.[0] || "-") + 1 || 8;
  return order(a) - order(b);
}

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
