import { posterArt } from "./lib/poster";

/* 포스터 그림 모음입니다. 260×200 안에 그리고 오른쪽 아래로 흘러넘치게 둡니다.
   색은 분류(.cat-*)가 정하는 --art-1·2·3을 쓰고, 파인 자리는 바탕색(--bg)으로 그립니다.
   lens·bell·lock은 수업 포스터가 아니라 빈 화면과 안내 화면에 씁니다.
   art-* 클래스는 움직임 이름입니다(style.css). 위치를 잡는 transform과 같은 요소에 쓰지 않습니다. */
const a = "var(--art-1)", b = "var(--art-2)", c = "var(--art-3)", bg = "var(--bg)";
const after = (ms) => ({ "--d": `${ms}ms` });
const line = { fill: "none", strokeLinecap: "round", strokeLinejoin: "round" };

function Pixels({ rows, x, y, size, fill, ...props }) {
  const d = rows
    .flatMap((row, r) =>
      [...row].map((cell, i) =>
        cell === "X" ? `M${x + i * size} ${y + r * size}h${size + 0.5}v${size + 0.5}h${-size - 0.5}z` : "",
      ),
    )
    .join("");
  return <path d={d} fill={fill} {...props} />;
}
const cursor = ["X", "XX", "XXX", "XXXX", "XXXXX", "XXXXXX", "XXXXXXX", "XXXXXXXX", "XXXXX", "XX.XX", "X..XX", "....XX", "....XX"];
const chevron = ["XX...", ".XX..", "..XX.", "...XX", "..XX.", ".XX..", "XX..."];

// 3D 프린터가 쌓는 한 층
function Layer({ y, delay }) {
  return (
    <g className="art-rise" style={after(delay)}>
      <path d={`M92 ${y}l78 42v26l-78-42z`} fill={b} />
      <path d={`M248 ${y}l-78 42v26l78-42z`} fill={c} />
      <path d={`M170 ${y - 42}l78 42-78 42-78-42z`} fill={a} />
    </g>
  );
}

const drawings = {
  cursor: (
    <>
      <Pixels className="art-step" style={after(320)} rows={cursor} x={44} y={66} size={8} fill={b} />
      <Pixels className="art-step" rows={cursor} x={118} y={12} size={15} fill={a} />
    </>
  ),
  prompt: (
    <>
      <Pixels className="art-step" rows={chevron} x={40} y={46} size={20} fill={a} />
      <path className="art-step" style={after(360)} d="M156 166h104v22H156z" fill={b} />
    </>
  ),
  server: [b, a, b].map((fill, i) => (
    <g className="art-rise" style={after(400 - i * 120)} key={i}>
      <rect x="64" y={20 + i * 62} width="230" height="54" rx="6" fill={fill} />
      <circle cx="92" cy={47 + i * 62} r="9" fill={bg} />
      <path d={`M120 ${40 + i * 62}h44m-44 14h26M200 ${40 + i * 62}h80m-80 14h80`} stroke={bg} strokeWidth="6" fill="none" />
    </g>
  )),
  bars: [1, 3, 2, 4, 5].map((height, column) => (
    <g className="art-rise" style={after(160 + column * 70)} fill={column === 4 ? a : b} key={column}>
      {Array.from({ length: height }, (_, i) => (
        <rect x={56 + column * 39} y={170 - i * 36} width="33" height={i ? 30 : 40} key={i} />
      ))}
    </g>
  )),
  cube: (
    <>
      <Layer y={146} delay={160} />
      <Layer y={114} delay={280} />
      <Layer y={82} delay={400} />
      <path className="art-drop" style={after(560)} d="M148-2h44v34l-14 18v14h-16V50l-14-18z" fill={b} />
    </>
  ),
  book: (
    <>
      <path className="art-open" d="M130 72C98 46 50 44-40 62L-90 74V212h220z" fill={b} />
      <path className="art-open art-open-right" d="M129 72c32-26 81-28 171-10v150H129z" fill={a} />
      <path className="art-draw" style={after(560)} pathLength="1" d="M28 88q40-10 78 8M28 114q40-10 78 8M28 140q40-10 78 8M28 166q40-10 78 8" fill="none" stroke={bg} strokeWidth="6" />
      <path className="art-draw" style={after(760)} pathLength="1" d="M154 96q38-18 78-8M154 122q38-18 78-8M154 148q38-18 78-8" fill="none" stroke={bg} strokeWidth="6" />
    </>
  ),
  flask: (
    <>
      <g className="art-rise">
        <path d="M26 92h50v12h-6v110H32V104h-6z" fill={b} />
        <path d="M38 146h26v70H38z" fill={c} />
      </g>
      <g className="art-rise" style={after(260)}>
        <path d="M130 40h76v14h-10v42l66 114H74l66-114V54h-10z" fill={b} />
        <path d="M121 146q23-12 47 0t47 0l36 62H85z" fill={a} />
      </g>
      <g className="art-pop" style={after(620)} fill={bg}>
        <circle cx="136" cy="182" r="9" />
        <circle cx="172" cy="172" r="6" />
        <circle cx="206" cy="186" r="11" />
      </g>
      <g className="art-pop" style={after(760)} fill={a}>
        <circle cx="156" cy="22" r="7" />
        <circle cx="180" cy="12" r="10" />
      </g>
    </>
  ),
  geometry: (
    <>
      <path className="art-rise" fillRule="evenodd" d="M34 210 266 210V28zM136 178h98v-78z" fill={a} />
      <path className="art-draw" style={after(520)} pathLength="1" d="M92 203v-15m24 15v-10m24 10v-15m24 15v-10m24 10v-15m24 15v-10" stroke={bg} strokeWidth="5" fill="none" />
      <circle className="art-pop" style={after(320)} cx="88" cy="76" r="48" fill="none" stroke={b} strokeWidth="18" />
    </>
  ),
  globe: (
    <g transform="translate(-6)">
      <path className="art-draw" style={after(420)} pathLength="1" d="M210 30A108 108 0 0 1 64 188" stroke={a} strokeWidth="14" {...line} />
      <g className="art-pop">
        <circle cx="138" cy="112" r="84" fill={b} />
        <path d="M138 28v168M54 112h168M66 70h144M66 154h144" stroke={bg} strokeWidth="6" fill="none" />
        <ellipse cx="138" cy="112" rx="40" ry="84" stroke={bg} strokeWidth="6" fill="none" />
      </g>
    </g>
  ),
  rings: [36, 70, 104, 138, 172].map((r, i) => (
    <circle className="art-pop" style={after(160 + i * 80)} cx="240" cy="200" r={r} fill="none" stroke={i % 2 ? b : a} strokeWidth="17" key={r} />
  )),
  ball: (
    <g className="art-roll">
      <circle cx="170" cy="126" r="108" fill={b} />
      <path transform="rotate(-20 170 126)" d="M170 18v216M62 126h216M92 50q54 76 0 152M248 50q-54 76 0 152" stroke={bg} strokeWidth="9" fill="none" />
    </g>
  ),
  brush: (
    <>
      <path className="art-draw" pathLength="1" d="M-20 150c36-44 66-38 84-4s52 44 78 8 26-46 40-54" stroke={b} strokeWidth="40" {...line} />
      <g className="art-pop" style={after(520)}>
        <g transform="rotate(42 186 92)">
          <path d="M171 60h30v-76a15 15 0 0 0-30 0z" fill={a} />
          <path d="M169 56h34v26h-34z" fill={c} />
          <path d="M169 82h34c5 24-5 40-17 54-12-14-22-30-17-54z" fill={a} />
        </g>
      </g>
    </>
  ),
  keys: (
    <g transform="rotate(-8 260 200)">
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <path className="art-rise" style={after(160 + i * 50)} d={`M${-2 + i * 47} 78h43v170h-43z`} fill={b} key={i} />
      ))}
      {[0, 1, 3, 4].map((i) => (
        <path className="art-rise" style={after(380 + i * 50)} d={`M${30 + i * 47} 78h27v82h-27z`} fill={bg} key={i} />
      ))}
    </g>
  ),
  film: (
    <>
      <g className="art-rise">
        <path d="M52 92h230v130H52z" fill={a} />
        <path d="M76 120h80m-80 26h52m60-26h72m-72 26h72" stroke={bg} strokeWidth="7" fill="none" />
      </g>
      <g className="art-clap" style={after(420)}>
        <g transform="rotate(-13 52 86)">
          <path d="M52 54h240v32H52z" fill={b} />
          <path d="M72 54h32l-20 32H52zM136 54h32l-20 32h-32zM200 54h32l-20 32h-32zM264 54h28v20l-8 12h-40z" fill={a} />
        </g>
      </g>
    </>
  ),
  stairs: (
    <>
      <path className="art-rise" d="M20 210v-38h260v38z" fill={a} />
      <path className="art-rise" style={after(240)} d="M68 210v-70h212v70z" fill={a} />
      <path className="art-rise" style={after(320)} d="M116 210V108h164v102z" fill={a} />
      <path className="art-rise" style={after(400)} d="M164 210V76h116v134z" fill={a} />
      <path className="art-grow" style={after(760)} d="M190 77V14h6v63z" fill={a} />
      <path className="art-wave" style={after(980)} d="M196 14h46l-14 15 14 15h-46z" fill={b} />
    </>
  ),
  sheets: (
    <g transform="translate(-12)">
      <g className="art-rise"><path transform="rotate(-14 150 210)" d="M84 34h124v210H84z" fill={a} /></g>
      <g className="art-rise" style={after(260)}><path transform="rotate(-4 160 210)" d="M98 38h124v210H98z" fill={b} /></g>
      <g className="art-rise" style={after(360)}>
        <g transform="rotate(7 176 210)">
          <path d="M112 44h126v210H112z" fill={c} />
          <path d="M132 72h50m-50 24h84m-84 20h84m-84 20h58" stroke={bg} strokeWidth="7" fill="none" />
        </g>
      </g>
      <path className="art-draw" style={after(700)} pathLength="1" d="m170 174 18 18 38-46" stroke={b} strokeWidth="13" {...line} />
    </g>
  ),
  star: (
    <g className="art-turn">
      {[0, 60, 120].map((angle) => (
        <rect key={angle} x="156" y="2" width="44" height="244" transform={`rotate(${angle} 178 124)`} fill={a} />
      ))}
    </g>
  ),
  tiles: (
    <>
      <path className="art-pop" d="M20 210V130a80 80 0 0 1 80 80z" fill={b} />
      <path className="art-pop" style={after(240)} d="M108 210a80 80 0 0 1 80-80v80z" fill={a} />
      <circle className="art-pop" style={after(320)} cx="228" cy="170" r="32" fill={c} />
      <path className="art-pop" style={after(400)} d="M108 42h80v80a80 80 0 0 1-80-80z" fill={b} />
      <path className="art-pop" style={after(480)} d="M196 122V42a80 80 0 0 1 80 80z" fill={a} />
    </>
  ),
  ribbon: (
    <g transform="translate(-6 0)">
      <path className="art-draw" pathLength="1" d="M20 214C40 90 120 220 150 110S230 60 290 90" stroke={a} strokeWidth="30" {...line} />
      <path className="art-draw" style={after(300)} pathLength="1" d="M92 236c20-80 90-20 112-80s50-30 86-20" stroke={b} strokeWidth="30" {...line} />
      <circle className="art-pop" style={after(700)} cx="88" cy="64" r="24" fill={c} />
    </g>
  ),
  dice: (
    <>
      <g className="art-turn" style={after(320)}>
        <g transform="rotate(17 68 150) translate(-16)">
          <rect x="36" y="108" width="84" height="84" rx="16" fill={b} />
          <path d="M58 130h.1M78 150h.1M98 170h.1" stroke={a} strokeWidth="16" {...line} />
        </g>
      </g>
      <g className="art-turn">
        <g transform="rotate(-13 178 116) translate(-18)">
          <rect x="124" y="50" width="132" height="132" rx="24" fill={a} />
          <path d="M158 84h.1M222 84h.1M190 116h.1M158 148h.1M222 148h.1" stroke={b} strokeWidth="24" {...line} />
        </g>
      </g>
    </>
  ),
  pot: (
    <g transform="translate(-34)">
      <path className="art-draw" style={after(560)} pathLength="1" d="M124 76c-16-18 16-26 0-46M164 76c-16-18 16-26 0-46M204 76c-16-18 16-26 0-46" stroke={b} strokeWidth="11" {...line} />
      <path className="art-rise" d="M40 132h248v18H40zM76 124h176v52a40 40 0 0 1-40 40h-96a40 40 0 0 1-40-40z" fill={a} />
      <path className="art-rise" style={after(300)} d="M64 100h200v18H64zM146 86h36v14h-36z" fill={b} />
    </g>
  ),
  sprout: (
    <g transform="translate(-14)">
      <path className="art-grow" d="M144 216v-94h13v94z" fill={b} />
      <path className="art-pop" style={after(480)} d="M150 128c0-58 38-92 104-94 0 62-38 94-104 94z" fill={a} />
      <path className="art-pop" style={after(360)} d="M150 162c0-46-32-76-94-78 0 52 32 78 94 78z" fill={b} />
    </g>
  ),
  stamp: (
    <g className="art-pop">
      <circle cx="130" cy="98" r="80" fill="none" stroke={a} strokeWidth="16" />
      <path transform="rotate(-8 130 98)" d="m88 100 30 30 56-64" stroke={a} strokeWidth="22" {...line} />
    </g>
  ),
  marks: (
    <g transform="translate(-2 -5)">
      <circle className="art-pop" cx="62" cy="136" r="42" fill="none" stroke={b} strokeWidth="19" />
      <path className="art-pop" style={after(260)} d="m150 34 46 80h-92z" fill="none" stroke={a} strokeWidth="19" strokeLinejoin="round" />
      <path className="art-pop" style={after(380)} d="m182 124 62 62m0-62-62 62" fill="none" stroke={c} strokeWidth="19" strokeLinecap="round" />
    </g>
  ),
  calendar: (
    <>
      <g className="art-rise">
        <path d="M40 40h200v184H40z" fill={b} />
        <path d="M40 40h200v38H40z" fill={a} />
        <path d="M88 24v32m104-32v32" stroke={b} strokeWidth="12" {...line} />
      </g>
      <g className="art-pop" style={after(320)} fill={bg}>
        <path d="M58 96h76v44H58zM146 96h76v44h-76zM58 152h76v60H58z" />
      </g>
      <path className="art-pop" style={after(480)} d="M146 152h76v60h-76z" fill={c} />
      <path className="art-draw" style={after(680)} pathLength="1" d="m168 174 13 13 24-28" stroke={b} strokeWidth="10" {...line} />
    </>
  ),
  bell: (
    <>
      <path className="art-draw" style={after(520)} pathLength="1" d="M14 92c0-34 12-58 34-76" stroke={c} strokeWidth="13" {...line} />
      <path className="art-draw" style={after(520)} pathLength="1" d="M246 92c0-34-12-58-34-76" stroke={c} strokeWidth="13" {...line} />
      <g className="art-turn">
        <circle cx="130" cy="176" r="25" fill={b} />
        <rect x="117" y="4" width="26" height="40" rx="13" fill={a} />
        <path d="M42 162c20-16 26-38 26-70 0-40 26-66 62-66s62 26 62 66c0 32 6 54 26 70z" fill={a} />
        <rect x="28" y="152" width="204" height="24" rx="12" fill={a} />
      </g>
    </>
  ),
  lens: (
    <g className="art-turn">
      <path d="m176 134 84 84" stroke={a} strokeWidth="36" {...line} />
      <circle cx="126" cy="84" r="66" fill={b} stroke={a} strokeWidth="24" />
      <path d="M92 84a34 34 0 0 1 34-34" stroke={c} strokeWidth="13" {...line} />
    </g>
  ),
  lock: (
    <>
      <path className="art-rise" style={after(320)} d="M82 116V76a48 48 0 0 1 96 0v40" stroke={b} strokeWidth="25" fill="none" />
      <g className="art-rise">
        <rect x="34" y="98" width="192" height="130" rx="12" fill={a} />
        <path d="M130 122a20 20 0 0 1 10 37l7 33h-34l7-33a20 20 0 0 1 10-37z" fill={bg} />
      </g>
    </>
  ),
};

export default function PosterArt({ category, title, name = posterArt(category, title) }) {
  return (
    <svg className="poster-art" viewBox="0 0 260 200" preserveAspectRatio="xMaxYMax meet" aria-hidden="true">
      {drawings[name]}
    </svg>
  );
}
