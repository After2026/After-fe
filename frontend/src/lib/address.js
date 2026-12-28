// "…/login에서 로그인하세요"처럼 메신저가 링크 뒤의 조사나 문장부호까지 주소로 묶을 때가 있습니다.
// 이 앱의 주소는 영문·숫자·빗금만 쓰므로 뒤에 붙은 다른 글자를 떼어 냅니다. 뗄 것이 없으면 null입니다.
export function cleanAddress(pathname) {
  let path = pathname;
  try {
    path = decodeURIComponent(pathname);
  } catch {
    // 잘린 %표기는 아래에서 함께 뗍니다.
  }
  const kept = path.match(/^[A-Za-z0-9/_-]*/)[0];
  // 뒤에 영문이나 숫자가 또 있으면("/proposals/2.5") 붙은 글자가 아니라 잘못된 주소입니다.
  if (/[A-Za-z0-9]/.test(path.slice(kept.length).replace(/%[0-9A-Fa-f]{0,2}/g, ""))) return null;
  const clean = kept.replace(/(.)\/+$/, "$1") || "/";
  return clean === path ? null : clean;
}

// 서버의 번호는 1부터 시작하는 32비트 정수입니다. 벗어나면 물어볼 필요 없이 없는 제안입니다.
export function isProposalNumber(id) {
  return /^[1-9]\d{0,9}$/.test(id ?? "") && Number(id) <= 2147483647;
}

const studentOnly = /^\/(my|enrollments|proposals\/new|proposals\/\d+\/(edit|vote))$/;

// 체험을 고르면 열 화면. 공유받은 주소로 왔으면 그 화면을, 고른 역할로 볼 수 없는 화면이면 첫 화면을 엽니다.
export function demoDestination(role, from) {
  const home = role === "TEACHER" ? "/teacher" : "/";
  if (!from) return home;
  const { pathname, search = "" } = from;
  const closed = role === "TEACHER"
    ? pathname === "/" || studentOnly.test(pathname)
    : pathname === "/teacher";
  return closed ? home : pathname + search;
}
