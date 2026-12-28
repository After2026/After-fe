// 쓰다 만 새 제안. 이 탭에만, 계정별로 남깁니다. 저장소를 못 쓰는 브라우저에서는 조용히 건너뜁니다.
const PREFIX = "after.draft.";

// 새 제안을 처음 열었을 때의 값. 하나라도 여기서 달라지면 쓰던 내용으로 봅니다.
export const blankDraft = {
  title: "",
  description: "",
  activityPlan: "",
  instructorName: "",
  referenceUrl: "",
  category: "IT",
  targetGrades: [1, 2],
  capacity: "20",
  instructorType: "ANY",
};

const comparable = (value) => (Array.isArray(value) ? [...value].sort().join() : String(value ?? "").trim());

function isWritten(draft) {
  return Object.entries(blankDraft).some(
    ([name, blank]) => name in draft && comparable(draft[name]) !== comparable(blank),
  );
}

export function createDrafts(storage) {
  const quietly = (action) => {
    try {
      return action();
    } catch {
      return null;
    }
  };
  return {
    read: (userId) => quietly(() => JSON.parse(storage().getItem(PREFIX + userId))),
    write: (userId, draft) =>
      quietly(() => {
        if (isWritten(draft)) storage().setItem(PREFIX + userId, JSON.stringify(draft));
        else storage().removeItem(PREFIX + userId);
      }),
    clear: (userId) => quietly(() => storage().removeItem(PREFIX + userId)),
  };
}

export const drafts = createDrafts(() => window.sessionStorage);
