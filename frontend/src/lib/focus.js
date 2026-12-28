// 초점이 갈 곳을 잃었는지. 본문 전체에 있거나, 화면에서 사라진 요소에 남아 있으면 그렇습니다.
export function focusIsLost() {
  const focused = document.activeElement;
  return !focused || focused === document.body || focused.id === "main" || !focused.getClientRects().length;
}

// 목록의 항목으로 초점을 돌려줍니다. 처리한 제안처럼 자리가 바뀐 항목은, 보던 위치를 되살린 다음 그 항목까지 옮깁니다.
export function returnFocusTo(link) {
  link.focus({ preventScroll: true });
  requestAnimationFrame(() => requestAnimationFrame(() => {
    const { top, bottom } = link.getBoundingClientRect();
    const hidden = top < 0 || bottom > window.innerHeight - 64;
    if (hidden && document.activeElement === link) link.scrollIntoView({ block: "center" });
  }));
}
