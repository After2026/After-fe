// 포스터의 색은 분류가, 그림은 수업명이 정합니다.
// 위에서부터 처음 맞는 낱말을 씁니다. 뜻이 좁은 낱말을 앞에 둡니다.
const subjects = [
  ["prompt", /워게임|해킹|보안/],
  ["dice", /게임|퍼즐|마술|바둑|체스/],
  ["sheets", /포트폴리오|면접|자기소개|자소서|이력서|수능|모의고사|기출|자격증/],
  ["stairs", /클라이밍|등산|진로|직업|창업|진학/],
  ["cube", /3D|프린팅|프린터|모델링|메이커|목공|건축|로봇/i],
  ["bars", /데이터|통계|엑셀|주식|경제|금융/],
  ["server", /백엔드|서버|데이터베이스|네트워크|클라우드|리눅스/],
  ["film", /영상|영화|사진|촬영|유튜브|방송|애니메이션|미디어/],
  ["keys", /피아노|기타(?= |$)|밴드|작곡|악기|연주|오케스트라|미디(?!어)/],
  ["ball", /농구|축구|배구|풋살|야구|핸드볼|탁구|배드민턴|테니스|피구|족구|체육|스포츠/],
  ["brush", /미술|그림|그리는|그리기|수채화|드로잉|디자인|공예|손글씨|캘리|서예|일러스트|웹툰|만화/],
  ["pot", /요리|베이킹|제과|제빵|쿠킹|커피|디저트/],
  ["sprout", /식물|원예|텃밭|생태|환경|숲/],
  ["rings", /아카펠라|합창|노래|보컬|발성|댄스|춤|연극|뮤지컬|음악/],
  ["cursor", /파이썬|디스코드|봇|앱/],
  ["prompt", /코딩|프로그래밍|알고리즘|웹|자바|C언어/],
  ["book", /원서|독서|문학|소설|글쓰기|논술|국어|영어|한문|책|신문|토론/],
  ["globe", /세계|지리|여행|외교|국제|일본어|중국어|스페인어|프랑스어|독일어|역사|한국사|사회|문화/],
  ["geometry", /수학|기하|미적분|확률|함수|제도/],
  ["flask", /화학|실험|과학|생명|생물|물리|지구/],
];
// 맞는 낱말이 없을 때 쓰는 그림. 어느 수업에 붙어도 어색하지 않은 것만 둡니다.
const fallback = {
  IT: ["cursor", "prompt"],
  SUBJECT: ["book", "tiles"],
  ARTS_PE: ["rings", "ribbon"],
  CAREER: ["stairs", "sheets"],
  ETC: ["star", "tiles"],
};

export function posterArt(category, title = "") {
  const name = title.trim();
  const match = subjects.find(([, words]) => words.test(name));
  if (match) return match[0];
  const choices = fallback[category] ?? fallback.ETC;
  // 같은 수업은 언제나 같은 그림이 나오도록 수업명으로 고릅니다.
  let sum = 0;
  for (const char of name) sum += char.codePointAt(0);
  return choices[sum % choices.length];
}
