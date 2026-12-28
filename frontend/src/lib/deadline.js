const dayInSeoul = (time) => Math.floor((time + 9 * 60 * 60 * 1000) / (24 * 60 * 60 * 1000));

// 마감이 사흘 안으로 남았을 때만 "D-3" … "오늘 마감". 한국 날짜로 셉니다.
export function dueLabel(deadline, now = Date.now()) {
  const end = new Date(deadline ?? NaN).getTime();
  if (!(end > now)) return null;
  const days = dayInSeoul(end) - dayInSeoul(now);
  if (days > 3) return null;
  return days ? `D-${days}` : "오늘 마감";
}
