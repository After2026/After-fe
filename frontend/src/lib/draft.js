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

function quietly(action) {
  try {
    return action();
  } catch {
    return null;
  }
}

export function createDrafts(storage) {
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

// 끝내기 전에 고르던 값(선생님의 후보 시간·마감·확정할 시간, 학생의 일정 투표). 제안마다 따로, 계정별로 이 탭에만 남깁니다.
const CHOICES = "after.choices.";

export function createChoices(storage) {
  const all = (userId) => quietly(() => JSON.parse(storage().getItem(CHOICES + userId))) ?? {};
  return {
    read: (userId, key) => all(userId)[key] ?? null,
    // 값이 없으면 지웁니다.
    write: (userId, key, value) =>
      quietly(() => {
        const { [key]: _, ...rest } = all(userId);
        const next = value ? { ...rest, [key]: value } : rest;
        if (Object.keys(next).length) storage().setItem(CHOICES + userId, JSON.stringify(next));
        else storage().removeItem(CHOICES + userId);
      }),
    clear: (userId) => quietly(() => storage().removeItem(CHOICES + userId)),
  };
}

export const choices = createChoices(() => window.sessionStorage);

// 고르던 투표 가운데 지금도 있는 시간의 것만 돌려줍니다. 이미 제출한 응답과 같으면 보관할 것이 없으므로 null입니다.
export function unsentAnswers(answers, sent, slots) {
  const kept = Object.fromEntries(
    slots.filter(({ id }) => answers?.[id]).map(({ id }) => [id, answers[id]]),
  );
  return Object.keys(kept).some((id) => kept[id] !== sent[id]) ? kept : null;
}
