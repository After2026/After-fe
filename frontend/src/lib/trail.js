// 이 탭에서 지나온 화면의 주소와 스크롤 위치입니다. 새로고침해도 이어지도록 세션에 남깁니다.
const storageKey = "after.trail";

export const pathOf = (url) => url?.split("?")[0];

export function createTrail(saved) {
  let entries = saved?.entries ?? [];
  let index = saved?.index ?? -1;
  return {
    // 화면이 바뀔 때마다 부릅니다. 스크롤을 옮길 자리를 돌려주고, 그대로 둘 때는 null입니다.
    visit(type, key, url) {
      const current = entries[index];
      if (type === "POP") {
        const found = entries.findIndex((entry) => entry.key === key && entry.url === url);
        if (found < 0) {
          entries = [{ key, url, y: 0 }];
          index = 0;
        } else {
          index = found;
        }
        return entries[index].y;
      }
      if (current?.key === key) return null;
      if (type === "REPLACE" && current) {
        const samePage = pathOf(current.url) === pathOf(url);
        entries[index] = { key, url, y: samePage ? current.y : 0 };
        return samePage ? null : 0;
      }
      entries = [...entries.slice(0, index + 1), { key, url, y: 0 }];
      index = entries.length - 1;
      return 0;
    },
    remember(y) {
      if (entries[index]) entries[index].y = y;
    },
    // 뒤로 왔을 때 초점을 돌려줄 링크. 같은 주소의 링크가 여럿이면 몇 번째인지까지 봅니다.
    leaveBy(link) {
      if (entries[index]) entries[index].link = link;
    },
    link: () => entries[index]?.link ?? null,
    cameFrom: (url) => entries[index - 1]?.url === url,
    // 이 화면에 오기 전에 들른 주소를 가까운 것부터 돌려줍니다. 아직 visit 전인 새 화면이면 지금 화면부터입니다.
    before(key) {
      const at = entries.findIndex((entry) => entry.key === key);
      return entries.slice(0, at < 0 ? index + 1 : at).reverse().map(({ url }) => url);
    },
    save: () => ({ entries: entries.slice(-50), index: index - Math.max(0, entries.length - 50) }),
  };
}

function readSaved() {
  try {
    return JSON.parse(sessionStorage.getItem(storageKey));
  } catch {
    return null;
  }
}

export const trail = createTrail(typeof sessionStorage === "undefined" ? null : readSaved());

if (typeof window !== "undefined") {
  window.addEventListener("pagehide", () => {
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(trail.save()));
    } catch {
      // 저장할 수 없는 브라우저에서는 새로고침 뒤 맨 위에서 엽니다.
    }
  });
}
