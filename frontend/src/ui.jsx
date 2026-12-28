import { useState, useEffect, useRef, useId, createContext } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { statuses, categories, enrollmentWindow } from "./lib/service";
import { pathOf, trail } from "./lib/trail";
import { posterArt } from "./lib/poster";
import { dueLabel } from "./lib/deadline";
import { isTeacherVote } from "./lib/proposal";
import { isEnrollmentOpen, slotLabel } from "./lib/enrollmentSchedule";
import PosterArt from "./PosterArt";

export const Auth = createContext(null);

const icons = {
  back: <path d="m14.5 5-7 7 7 7" />,
  bell: <path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15zM10 21.5h4" />,
  calendar: <path d="M5.5 5h13A1.5 1.5 0 0 1 20 6.5v12a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18.5v-12A1.5 1.5 0 0 1 5.5 5ZM8 3v4m8-4v4M4 10.5h16M12 10.5V20" />,
  check: <path d="M9 4.5H6.5A1.5 1.5 0 0 0 5 6v13.5A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5V6a1.5 1.5 0 0 0-1.5-1.5H15M9 3h6v3.5H9zM8.5 13.5 11 16l4.5-5" />,
  done: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  eye: <path d="M2.5 12S6 6 12 6s9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6ZM12 9.2a2.8 2.8 0 1 0 0 5.6 2.8 2.8 0 1 0 0-5.6Z" />,
  eyeOff: <path d="M2.5 12S6 6 12 6s9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6ZM12 9.2a2.8 2.8 0 1 0 0 5.6 2.8 2.8 0 1 0 0-5.6ZM4.5 19.5l15-15" />,
  close: <path d="m6 6 12 12M18 6 6 18" />,
  minus: <path d="M5 12h14" />,
  plus: <path d="M12 5v14M5 12h14" />,
  poster: <path d="M5.5 3.5h8A1.5 1.5 0 0 1 15 5v11a1.5 1.5 0 0 1-1.5 1.5h-8A1.5 1.5 0 0 1 4 16V5a1.5 1.5 0 0 1 1.5-1.5ZM7 7h5M18.5 7A1.5 1.5 0 0 1 20 8.5V19a1.5 1.5 0 0 1-1.5 1.5H9.5" />,
  search: <path d="M10.5 4.5a6 6 0 1 0 0 12 6 6 0 1 0 0-12ZM15 15l5 5" />,
  user: <path d="M12 4a4 4 0 1 0 0 8 4 4 0 1 0 0-8ZM4.5 20.5c.6-3.8 3.6-6 7.5-6s6.9 2.2 7.5 6" />,
};

export function Icon({ name, size = 18 }) {
  return (
    <svg
      className="icon"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {icons[name]}
    </svg>
  );
}

// 일정 투표에 쓰는 ○ △ × 표
const marks = {
  AVAILABLE: <circle cx="12" cy="12" r="8" />,
  ADJUSTABLE: <path d="m12 4 9 15.5H3z" />,
  UNAVAILABLE: <path d="m5 5 14 14M19 5 5 19" />,
};
export function Mark({ value, size = 32 }) {
  return (
    <svg
      className="mark"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="3.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {marks[value]}
    </svg>
  );
}

export function Logo() {
  return (
    <Link className="brand" to="/">
      {/* 앱 아이콘과 포스터에 쓰는 커서 그림 */}
      <svg viewBox="0 0 8 13" aria-hidden="true">
        <path d="M0 0h1v1h1v1h1v1h1v1h1v1h1v1h1v1h1v1h-3v3h1v2h-2v-2h-1v-2h-1v1h-1v1h-1z" />
      </svg>
      <strong>After</strong>
      <span>우리가 만드는 방과후</span>
    </Link>
  );
}

// 상세로 들어가는 화면들. 돌아가기 링크와 메뉴 강조에 씁니다.
export const places = {
  "/": "수업 제안",
  "/courses": "개설 확정 수업",
  "/enrollments": "수강신청",
  "/my": "내 활동",
  "/notifications": "알림함",
  "/teacher": "제안 접수 · 일정 확정",
};

// 바로 앞에서 보던 화면으로 돌아갑니다. 주소로 바로 들어왔을 때만 to로 갑니다.
// also는 이 화면에서만 돌아갈 곳으로 치는 주소와 이름입니다.
export function BackToPrevious({ to, also, children }) {
  const [previous] = trail.before(useLocation().key);
  const place = places[pathOf(previous)] ?? also?.[pathOf(previous)];
  return place ? <Back to={previous}>{place}</Back> : <Back to={to}>{children}</Back>;
}

export function Back({ to, children }) {
  const navigate = useNavigate();
  function goBack(event) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    // 바로 앞에서 보던 화면이면 정말로 뒤로 갑니다. 그래야 보던 자리가 그대로 남습니다.
    if (!trail.cameFrom(to)) return;
    event.preventDefault();
    navigate(-1);
  }
  return (
    <Link className="back" to={to} onClick={goBack}>
      <Icon name="back" size={16} />
      {children}
    </Link>
  );
}

export function useTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} · After` : "After · 우리가 만드는 방과후";
  }, [title]);
}

// [1, 2, 3] → "1~3학년", [1, 3] → "1·3학년"
export function gradeLabel(grades = []) {
  const sorted = [...grades].sort((a, b) => a - b);
  const consecutive =
    sorted.length > 2 && sorted.at(-1) - sorted[0] === sorted.length - 1;
  return `${consecutive ? `${sorted[0]}~${sorted.at(-1)}` : sorted.join("·")}학년`;
}

export function date(v, dayOnly = false) {
  return v
    ? new Date(v).toLocaleString("ko-KR", {
        timeZone: "Asia/Seoul",
        month: "long",
        day: "numeric",
        ...(!dayOnly && { hour: "numeric", minute: "2-digit" }),
      })
    : "미정";
}

export function useResource(loader, deps = []) {
  const [state, set] = useState({ loading: true, data: null, error: null });
  const [revision, setRevision] = useState(0);
  const loadedRevision = useRef(0);
  useEffect(() => {
    let active = true;
    // reload()로 다시 받을 때는 보던 내용을 그대로 두고, 대상이 바뀌었을 때만 비웁니다.
    const refreshing = loadedRevision.current !== revision;
    loadedRevision.current = revision;
    set((previous) =>
      refreshing && previous.data != null
        ? previous
        : { loading: true, data: null, error: null },
    );
    Promise.resolve()
      .then(loader)
      .then((data) => {
        if (active) set({ loading: false, data, error: null });
      })
      .catch((error) => {
        if (active) set((previous) => ({ loading: false, data: previous.data, error }));
      });
    return () => {
      active = false;
    };
  }, [...deps, revision]);
  return { ...state, reload: () => setRevision((value) => value + 1) };
}

export function ErrorBox({ error, retry }) {
  return (
    <div className="error" role="alert">
      {error?.message || error}
      {retry && (
        <button type="button" className="quiet" onClick={retry}>
          다시 시도
        </button>
      )}
    </div>
  );
}

// 보여 줄 내용이 없을 때 쓰는 안내. 빈 포스터 한 장과 다음에 할 일을 둡니다.
export function Notice({ title, as: Heading = "h1", art = "lens", category = "ETC", actions, children }) {
  return (
    <section className="notice">
      <div className={`poster cat-${category}`} aria-hidden="true">
        <PosterArt name={art} />
      </div>
      <div>
        <Heading>{title}</Heading>
        {children && <p>{children}</p>}
        {actions && <div className="notice-actions">{actions}</div>}
      </div>
    </section>
  );
}

export function NotFound({ title = "수업을 찾을 수 없어요" }) {
  useTitle(title);
  return (
    <Notice
      title={title}
      actions={<Link className="button" to="/">처음 화면으로</Link>}
    >
      주소가 바뀌었거나 삭제된 것 같아요.
    </Notice>
  );
}

export function Resource({ resource: r, children }) {
  if (r.data != null) {
    return (
      <>
        {r.error && <ErrorBox error={r.error} retry={r.reload} />}
        {children(r.data)}
      </>
    );
  }
  if (r.loading) return <p role="status" className="loading">불러오는 중…</p>;
  if (r.error?.status === 404) return <NotFound />;
  return <ErrorBox error={r.error} retry={r.reload} />;
}

export function Dialog({ open, onClose, title, children }) {
  const ref = useRef(null);
  const titleId = useId();
  useEffect(() => {
    if (open && !ref.current.open) ref.current.showModal();
    if (!open && ref.current.open) ref.current.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      className="dialog"
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(event) => {
        // 안쪽 div 밖, 곧 어두운 배경을 눌렀을 때 닫습니다.
        if (event.target === ref.current) onClose();
      }}
    >
      <div>
        <h2 id={titleId}>{title}</h2>
        {open && children}
      </div>
    </dialog>
  );
}

// 되돌릴 수 없는 일을 하기 전에 한 번 더 묻는 버튼
export function ConfirmButton({ label, title, text, confirmLabel, cancelLabel = "취소", busyLabel, onConfirm, className = "danger", ...button }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  async function confirm() {
    setBusy(true);
    setError(null);
    try {
      await onConfirm();
      setOpen(false);
    } catch (error) {
      setError(error);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button type="button" className={className} {...button} onClick={() => setOpen(true)}>
        {label}
      </button>
      <Dialog open={open} onClose={() => setOpen(false)} title={title}>
        <p>{text}</p>
        {error && <ErrorBox error={error} />}
        <div className="form-actions">
          <button type="button" className="quiet" onClick={() => setOpen(false)}>
            {cancelLabel}
          </button>
          <button type="button" className="danger solid" disabled={busy} onClick={confirm}>
            {busy ? busyLabel : confirmLabel}
          </button>
        </div>
      </Dialog>
    </>
  );
}

export function Tag({ p }) {
  // 신청일이 아닌데 "수강신청 중"이라고 하지 않습니다.
  const status =
    p.status === "ENROLLING" && !isEnrollmentOpen(enrollmentWindow) ? "CONFIRMED" : p.status;
  const label =
    status === "REVIEWING" && isTeacherVote(p) ? "시간 확정 대기" : (statuses[status] ?? status);
  return <span className={`tag ${status}`}>{label}</span>;
}

// 마감이 가까울 때만 나옵니다.
export function Due({ at }) {
  const label = dueLabel(at);
  return label && <><b className="due">{label}</b> </>;
}

export function Progress({ value, max = 20 }) {
  return (
    <div className="progress">
      <span
        style={{
          transform: `scaleX(${Math.max(0, Math.min(1, value / (max || 1)))})`,
        }}
      />
    </div>
  );
}

export function Thumb({ p }) {
  return (
    <span className={`thumb cat-${p.category ?? "ETC"}`}>
      <PosterArt category={p.category} title={p.title} />
    </span>
  );
}

export function posterMeta({ category, targetGrades }) {
  return [categories[category], targetGrades?.length > 0 && gradeLabel(targetGrades)]
    .filter(Boolean)
    .join(" · ");
}

// sample은 실제로 올라온 제안이 아니라 소개용으로 만든 포스터입니다.
export function Poster({ p, placeholder, sample = false, art = posterArt(p.category, p.title) }) {
  return (
    <div className={`poster cat-${p.category ?? "ETC"}`}>
      <p className="poster-meta">{sample && "예시 · "}{posterMeta(p)}</p>
      <h3 className={!p.title ? "poster-placeholder" : p.title.length > 18 ? "long" : undefined}>
        {p.title || placeholder}
      </h3>
      <PosterArt key={`${p.category}-${art}`} name={art} />
    </div>
  );
}

// 투표와 결과 화면 위쪽에 두는 수업 이름표
export function CourseHeading({ p, children }) {
  return (
    <header className="page-heading course-heading">
      <Thumb p={p} />
      <div>
        <h1>{p.title}</h1>
        <p className="subtitle">{children}</p>
      </div>
    </header>
  );
}

// vote는 내가 참여할 수 있는 투표일 때만 있습니다.
function VoteDeadline({ vote, deadline }) {
  const state = vote?.voted === false ? <b className="todo">아직 투표하지 않았어요</b>
    : vote?.voted ? <b>투표했어요</b>
    : vote?.error ? "내 투표를 확인하지 못했어요" : null;
  return <>{state && <span className="card-vote">{state}</span>}<Due at={deadline} />{date(deadline)} 마감</>;
}

export function Card({ p, interested = false, ownProposal = false, vote }) {
  const voting = p.status === "VOTING";
  const showGoal = p.threshold > 0 && !p.awaitingTeacher && !isTeacherVote(p);
  return (
    <Link className="proposal-card" to={`/proposals/${p.id}`}>
      <Poster p={p} />
      <div className="card-body">
        <p className="card-meta">
          <Tag p={p} />
          {ownProposal ? <em>내 제안</em> : interested && <em>관심함</em>}
        </p>
        {/* 상태가 달라도 막대, 인원, 마감이 한 줄에서 같은 높이에 옵니다. */}
        {voting ? <div className="progress none" /> : <Progress value={p.interestCount} max={showGoal ? p.threshold : p.capacity} />}
        <p className="card-meter">
          관심 <b>{p.interestCount}</b>명
          {!voting && showGoal && <><span className="dot"> · </span><span>개설 목표 {p.threshold}명</span></>}
        </p>
        {voting ? (
          <small><VoteDeadline vote={vote} deadline={p.voteDeadline} /></small>
        ) : (
          <small>
            <Due at={p.surveyDeadline} />
            {p.surveyDeadline && <span>{date(p.surveyDeadline, true)} 마감</span>}
            <span className={p.surveyDeadline ? "wide-only" : undefined}>{p.surveyDeadline && " · "}{p.proposerName} 제안</span>
          </small>
        )}
      </div>
    </Link>
  );
}

// 후보 시간 하나의 응답을 막대와 숫자로 보여 줍니다.
// mine은 내가 고른 답(AVAILABLE 등)입니다.
export function SlotResult({ slot, total, most = false, mine }) {
  const counts = [
    ["AVAILABLE", "가능", slot.availableCount],
    ["ADJUSTABLE", "조정 가능", slot.adjustableCount],
    ["UNAVAILABLE", "불가능", slot.unavailableCount],
  ];
  return (
    <div className="slot-result">
      <p className="slot-result-heading">
        <b>{slotLabel(slot)}</b>
        {most && <em>가능 응답 최다</em>}
      </p>
      {total > 0 && (
        <div className="stacked-bar" aria-hidden="true">
          {counts.map(([value, , count]) =>
            count > 0 ? <span className={value} style={{ flexGrow: count / total }} key={value} /> : null,
          )}
        </div>
      )}
      <ul>
        {counts.map(([value, label, count]) => (
          <li key={value} className={value === mine ? "mine" : undefined}>
            <Mark value={value} size={14} />
            {label} <b>{count}명</b>
            {/* 응답이 적을 때의 비율은 실제보다 커 보여서 쓰지 않습니다. */}
            {total >= fewVotes && <span>{Math.round((count / total) * 100)}%</span>}
            {value === mine && <em>내 응답</em>}
          </li>
        ))}
      </ul>
    </div>
  );
}

export const fewVotes = 5;

// 가능하다고 답한 사람이 가장 많은 후보. 동률이거나 아무도 없으면 고르지 않습니다.
export function mostAvailable(slots) {
  const sorted = [...slots].sort((a, b) => b.availableCount - a.availableCount);
  if (!sorted[0]?.availableCount) return null;
  return sorted[0].availableCount === sorted[1]?.availableCount ? null : sorted[0].id;
}
