import { posterVariant } from "./lib/poster";

// 분류별 포스터 그래픽. 같은 분류라도 수업명에 따라 크기와 위치가 달라집니다.
// art-* 클래스는 style.css의 움직임에 쓰입니다.
const cursor = ["X", "XX", "XXX", "XXXX", "XXXXX", "XXXXXX", "XXXXXXX", "XXXXXXXX", "XXXXX", "XX.XX", "X..XX", "....XX", "....XX"];
function Cursor({ x, y, size, fill, className }) {
  const d = cursor
    .flatMap((row, r) =>
      [...row].map((cell, c) =>
        cell === "X"
          ? `M${x + c * size} ${y + r * size}h${size + 0.5}v${size + 0.5}h${-size - 0.5}z`
          : "",
      ),
    )
    .join("");
  return <path className={className} d={d} fill={fill} />;
}
const art = {
  IT: (
    <>
      <Cursor className="art-cursor art-cursor-back" x={44} y={66} size={8} fill="#7f9cf5" />
      <Cursor className="art-cursor" x={118} y={12} size={15} fill="#ffd84a" />
    </>
  ),
  SUBJECT: (
    <>
      <path className="art-page art-page-left" d="M130 72C98 46 50 44 -40 62v140h170z" fill="#f6f1e4" />
      <path className="art-page art-page-right" d="M130 72c32-26 80-28 170-10v140H130z" fill="#ffd84a" />
      <path className="art-line" pathLength="1" d="M28 88q40-10 78 8M28 114q40-10 78 8M28 140q40-10 78 8M28 166q40-10 78 8" fill="none" stroke="#0e6b4c" strokeWidth="6" />
      <path className="art-line art-line-right" pathLength="1" d="M154 96q38-18 78-8M154 122q38-18 78-8M154 148q38-18 78-8" fill="none" stroke="#0e6b4c" strokeWidth="6" />
    </>
  ),
  ARTS_PE: (
    <g className="art-rings" fill="none" strokeWidth="17">
      <circle cx="240" cy="200" r="36" stroke="#1b1c1e" />
      <circle cx="240" cy="200" r="70" stroke="#fff" />
      <circle cx="240" cy="200" r="104" stroke="#1b1c1e" />
      <circle cx="240" cy="200" r="138" stroke="#fff" />
      <circle cx="240" cy="200" r="172" stroke="#1b1c1e" />
    </g>
  ),
  CAREER: (
    <>
      <g className="art-stairs" fill="#1b1c1e">
        <path d="M20 200v-28h240v28z" />
        <path d="M68 200v-60h192v60z" />
        <path d="M116 200v-92h144v92z" />
        <path d="M164 200V76h96v124z" />
      </g>
      <path className="art-pole" d="M206 76V14" stroke="#1b1c1e" strokeWidth="6" />
      <path className="art-flag" d="M206 14h48l-14 15 14 15h-48z" fill="#d93a1f" />
    </>
  ),
  ETC: (
    <g className="art-star" fill="#2446c8">
      {[0, 60, 120].map((angle) => (
        <rect key={angle} x="152" y="30" width="36" height="190" transform={`rotate(${angle} 170 125)`} />
      ))}
    </g>
  ),
};
const crops = ["0 0 260 200", "30 6 230 194", "-40 -30 300 230"];

export default function CategoryArt({ category, title }) {
  return (
    <svg
      className="category-art"
      viewBox={crops[posterVariant(title, crops.length)]}
      preserveAspectRatio="xMaxYMax meet"
      aria-hidden="true"
    >
      {art[category] ?? art.ETC}
    </svg>
  );
}
