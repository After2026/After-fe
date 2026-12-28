export const listingStatuses = ["SURVEYING", "VOTING"];
export const proposalSorts = [
  ["latest", "최신순"],
  ["deadline", "마감 임박순"],
  ["interest", "관심 인원순"],
];

// 목록의 검색 조건은 주소에 둬서 상세에 다녀와도 유지됩니다.
export function readListing(params, categories) {
  const category = params.get("category") ?? "";
  const sort = params.get("sort");
  return {
    q: params.get("q") ?? "",
    category: Object.hasOwn(categories, category) ? category : "",
    statuses: listingStatuses.filter((key) => params.getAll("status").includes(key)),
    grades: [1, 2, 3].filter((grade) => params.getAll("grade").includes(String(grade))),
    sort: proposalSorts.some(([key]) => key === sort) ? sort : "latest",
  };
}

export function writeListing({ q, category, statuses, grades, sort }) {
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (category) params.set("category", category);
  statuses.forEach((status) => params.append("status", status));
  grades.forEach((grade) => params.append("grade", grade));
  if (sort !== "latest") params.set("sort", sort);
  return params;
}

const answerNames = { AVAILABLE: "가능", ADJUSTABLE: "조정 가능", UNAVAILABLE: "불가능" };

// "월 가능, 수 불가능"
export const answersLabel = (answers) =>
  answers.map(({ day, availability }) => `${day?.[0] ?? ""} ${answerNames[availability]}`.trim()).join(", ");

export function hasVoted({ slots = [], responses = [] }) {
  return slots.length > 0 &&
    slots.every(({ id }) => responses.some(({ slotId }) => slotId === id));
}
