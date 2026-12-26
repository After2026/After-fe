// "…/login에서 로그인하세요"처럼 메신저가 링크 뒤의 조사나 문장부호까지 주소로 묶을 때가 있습니다.
// 이 앱의 주소는 영문·숫자·빗금만 쓰므로 뒤에 붙은 다른 글자를 떼어 냅니다. 뗄 것이 없으면 null입니다.
export function cleanAddress(pathname) {
  let path = pathname;
  try {
    path = decodeURIComponent(pathname);
  } catch {
    // 잘린 %표기는 그대로 두고 아래에서 함께 뗍니다.
  }
  const clean = path.match(/^[A-Za-z0-9/_-]*/)[0].replace(/(.)\/+$/, "$1") || "/";
  return clean === path ? null : clean;
}
