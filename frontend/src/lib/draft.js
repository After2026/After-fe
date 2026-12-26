// 쓰다 만 새 제안. 이 탭에만, 계정별로 남깁니다. 저장소를 못 쓰는 브라우저에서는 조용히 건너뜁니다.
const PREFIX = "after.draft.";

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
        const written = [draft.title, draft.description, draft.activityPlan].some((text) => text?.trim());
        if (written) storage().setItem(PREFIX + userId, JSON.stringify(draft));
        else storage().removeItem(PREFIX + userId);
      }),
    clear: (userId) => quietly(() => storage().removeItem(PREFIX + userId)),
  };
}

export const drafts = createDrafts(() => window.sessionStorage);
