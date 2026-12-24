// 포스터 구도를 수업명으로 정합니다. 작성 중 미리보기와 올린 뒤 포스터가 같아집니다.
export function posterVariant(title = "", count = 3) {
  let hash = 2166136261;
  for (const char of title.trim()) {
    hash = Math.imul(hash ^ char.codePointAt(0), 16777619);
    hash ^= hash >>> 13;
  }
  return title.trim() ? (hash >>> 0) % count : 0;
}
