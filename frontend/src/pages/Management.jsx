import { Link, useNavigate, useNavigationType, useSearchParams } from "react-router-dom";
import { useState, useContext, useEffect, useRef } from "react";
import { service, demoMode, enrollmentWindow } from "../lib/service";
import PosterArt from "../PosterArt";
import {
  clockTime,
  enrollmentDayLabel,
  enrollmentNotice,
  groupByDay,
  isEnrollmentOpen,
  slotLabel,
  timeLabel,
} from "../lib/enrollmentSchedule";
import { choices } from "../lib/draft";
import { focusIsLost, returnFocusTo } from "../lib/focus";
import { isConfirmedCourse, isPending } from "../lib/proposal";
import { enrollmentLabel, enrollmentState, isHeld, overlapsHeld, withMyCourses } from "../lib/enrollment";
import {
  Back,
  Icon,
  Resource,
  useResource,
  useTitle,
  ConfirmButton,
  Dialog,
  Due,
  ErrorBox,
  Auth,
  Notice,
  SlotResult,
  Tag,
  Thumb,
  Poster,
  date,
  gradeLabel,
  mostAvailable,
  posterMeta,
} from "../ui";

export function ConfirmedCourses() {
  useTitle("개설 확정 수업");
  const { user } = useContext(Auth);
  const teacher = user.role === "TEACHER";
  const courses = useResource(async () => {
    if (!teacher) {
      // 신청 기록을 못 받아도 수업은 보여 줍니다.
      const [{ items }, enrollments] = await Promise.all([
        service.courses(),
        service.enrollments().catch(() => ({ items: [] })),
      ]);
      return { items, held: enrollments.items.filter(isHeld) };
    }
    const proposals = await loadTeacherQueue();
    return { items: proposals.filter(isConfirmedCourse) };
  }, [teacher]);
  const now = useEnrollmentClock();
  const enrollmentOpen = isEnrollmentOpen(enrollmentWindow, now);
  return (
    <section>
      <div className="page-heading">
        <div>
          <h1>개설 확정 수업{courses.data && <span className="count">{courses.data.items.length}</span>}</h1>
          <p className="subtitle">
            {teacher ? "내가 담당하는 방과후 수업이에요." : `시간까지 정해진 수업이에요. ${enrollmentNotice(enrollmentWindow, now)}`}
          </p>
        </div>
        {!teacher && (
          <Link className={`button ${enrollmentOpen ? "" : "quiet"}`} to="/enrollments">
            {enrollmentOpen ? "수강신청하기" : "수강신청 시간표 보기"}
          </Link>
        )}
      </div>
      <Resource resource={courses}>
        {({ items, held = [] }) => items.length ? (
          <ul className="course-list">
            {items.map((course) => (
              <li key={course.id}>
                <article className="course-row">
                  <div className={`course-thumb cat-${course.category}`}>
                    <PosterArt category={course.category} title={course.title} />
                  </div>
                  <div className="course-description">
                    <small>{posterMeta(course)}</small>
                    <h2><Link to={`/proposals/${course.id}`}>{course.title}</Link></h2>
                    {course.description?.trim() && <p>{course.description}</p>}
                  </div>
                  <dl>
                    <div>
                      <dt>운영 시간</dt>
                      <dd>{timeLabel(course.courseTime) || "미정"}</dd>
                    </div>
                    <div>
                      <dt>담당 선생님</dt>
                      <dd>{course.instructorName?.trim() || (teacher ? user.name : "미정")}</dd>
                    </div>
                    <div>
                      <dt>수강신청</dt>
                      <dd>
                        <CourseEnrollment course={course} held={held} teacher={teacher} now={now} />
                      </dd>
                    </div>
                  </dl>
                </article>
              </li>
            ))}
          </ul>
        ) : (
          <Notice
            as="h2"
            art="calendar"
            category="SUBJECT"
            title="아직 개설이 확정된 수업이 없어요"
            actions={
              teacher
                ? <Link className="button" to="/teacher">제안 접수 화면으로</Link>
                : <Link className="button" to="/">수업 제안 둘러보기</Link>
            }
          >
            {teacher
              ? "제안을 맡아 투표를 열고 시간을 확정하면 여기에 모여요."
              : "일정 투표가 끝나고 시간이 확정되면 여기에 올라와요."}
          </Notice>
        )}
      </Resource>
    </section>
  );
}

// 개설이 확정된 것과 지금 신청할 수 있는 것은 다릅니다. 수업마다 신청 상태를 따로 적습니다.
function CourseEnrollment({ course, held, teacher, now }) {
  const { user } = useContext(Auth);
  if (course.status === "RUNNING") return "운영 중";
  const mine = held.find(({ proposalId }) => proposalId === course.id);
  if (mine) return <span className={`enroll-state ${enrollmentState(mine)}`}>{enrollmentLabel(mine)}</span>;
  if (teacher || !isEnrollmentOpen(enrollmentWindow, now)) return enrollmentDayLabel(enrollmentWindow, now);
  return blockReason(course, user, held)
    ?? <Link className="text-link" to={`/enrollments?course=${course.id}`} aria-label={`${course.title} 신청하러 가기`}>신청하러 가기</Link>;
}

const seatsLeft = (course) => Math.max(0, course.capacity - (course.enrollmentCount || 0));

// 신청할 수 없는 이유. 실제로 되는지는 서버가 canEnroll로 알려 줍니다.
function blockReason(course, user, held) {
  const closed = course.canEnroll === false;
  const otherGrade =
    user.grade && course.targetGrades?.length > 0 && !course.targetGrades.includes(user.grade);
  if (closed && otherGrade) return `${gradeLabel(course.targetGrades)}만 신청`;
  if (overlapsHeld(course, held)) return "같은 시간 신청함";
  if (demoMode && held.length >= 2) return "2개 모두 신청함";
  if (seatsLeft(course) === 0) return "정원 마감";
  return closed ? "신청 불가" : null;
}

function useEnrollmentClock() {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (!enrollmentWindow) return;
    const refresh = () => setNow(Date.now());
    const next =
      now < enrollmentWindow.startsAt
        ? enrollmentWindow.startsAt
        : enrollmentWindow.endsAt;
    const delay = next > now ? Math.min(next - now, 60_000) : 60_000;
    const timer = window.setTimeout(refresh, delay);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [now]);
  return now;
}

function EnrollmentBanner({ now }) {
  const open = isEnrollmentOpen(enrollmentWindow, now);
  const closed = enrollmentWindow && now >= enrollmentWindow.endsAt;
  const [, month, day] = enrollmentWindow?.date.split("-").map(Number) ?? [];
  const minutesLeft = open ? Math.ceil((enrollmentWindow.endsAt - now) / 60_000) : 0;
  const daysLeft = enrollmentWindow ? Math.ceil((enrollmentWindow.startsAt - now) / 86_400_000) : 0;
  return (
    <header className={`enroll-banner ${open ? "open" : ""}`}>
      <div className={`calendar-leaf ${day ? "" : "undecided"}`} aria-hidden="true">
        <span>{month ? `${month}월` : "신청일"}</span>
        <b>{day ?? "미정"}</b>
      </div>
      <div>
        <h1>수강신청</h1>
        <p>
          {open
            ? "오늘 하루만 신청할 수 있어요"
            : closed
              ? "수강신청이 마감됐어요"
              : enrollmentWindow
                ? `${month}월 ${day}일 하루 동안 열려요`
                : "신청일이 정해지면 하루 동안 열려요"}
        </p>
      </div>
      {open && (
        <p className="enroll-left">
          마감까지
          <b>
            {[
              minutesLeft >= 60 && `${Math.floor(minutesLeft / 60)}시간`,
              minutesLeft % 60 > 0 && `${minutesLeft % 60}분`,
            ].filter(Boolean).join(" ")}
          </b>
        </p>
      )}
      {!open && !closed && enrollmentWindow && (
        <p className="enroll-left">
          신청일까지
          <b>{daysLeft}일</b>
        </p>
      )}
    </header>
  );
}

// 신청 목록에서 빠진 내 수업(이미 시작한 수업)의 분류와 선생님은 상세에서 가져옵니다. 못 받아도 시간표는 보여 줍니다.
export async function loadMyCourses(courses, enrollments) {
  const missing = enrollments.filter(
    (enrollment) => isHeld(enrollment) && !courses.some(({ id }) => id === enrollment.proposalId),
  );
  const details = await Promise.all(
    missing.map(({ proposalId }) => service.detail(proposalId).catch(() => null)),
  );
  return withMyCourses(courses, enrollments, details);
}

const stamps = { PENDING: ["접수", "대기"], CONFIRMED: ["수강", "확정"] };

function EnrollmentTicket({ course, enrollment, interested, picked, open, held, busy, message, onEnroll, onCancel }) {
  const { user } = useContext(Auth);
  const ref = useRef(null);
  const returning = useNavigationType() === "POP";
  // 상세에서 넘어왔으면 그 수업부터 보여 줍니다. 뒤로 왔을 때는 보던 자리를 지킵니다.
  useEffect(() => {
    if (!picked || returning) return;
    ref.current.scrollIntoView({ block: "center" });
    ref.current.querySelector("a").focus({ preventScroll: true });
  }, [picked]);
  const enrolled = enrollment && isHeld(enrollment) ? enrollment : null;
  const state = enrollment && enrollmentState(enrollment);
  const seats = seatsLeft(course);
  // 신청할 수 없으면 버튼에 이유를 적습니다.
  const blocked = blockReason(course, user, held);
  // 신청과 취소 버튼이 서로 바뀌면서 사라진 초점을 이 수업에 돌려줍니다.
  useEffect(() => {
    if (message && focusIsLost()) ref.current.querySelector("button:not(:disabled), a").focus({ preventScroll: true });
  }, [message, Boolean(enrolled)]);
  return (
    <article className={`enroll-ticket ${picked ? "picked" : ""}`} ref={ref}>
      <Link to={`/proposals/${course.id}`}>
        <Poster p={course} />
        {enrolled && (
          <span className={`enroll-stamp ${state}`}>{stamps[state][0]}<br />{stamps[state][1]}</span>
        )}
      </Link>
      <p className="enroll-time">{picked && <em>보고 온 수업</em>}{clockTime(course.courseTime) || "시간 미정"}</p>
      <p className="muted">
        {course.instructorName ? `${course.instructorName} 선생님` : "담당 선생님 미정"}
        {interested && <><span className="dot"> · </span><em>관심 표시함</em></>}
      </p>
      {state === "PENDING" && <p className="muted">자리가 정해지면 수강 확정으로 바뀌어요.</p>}
      {state === "REJECTED" && <p className="enroll-rejected">지난 신청은 배정되지 않았어요.</p>}
      {course.listed === false && <p className="muted">이미 시작한 수업이라 취소할 수 없어요.</p>}
      {open && course.listed !== false && (
        <>
          <p className="enroll-seats">
            <b>{seats}</b>자리 남음 <small>/ {course.capacity}명</small>
          </p>
          {enrolled ? (
            <ConfirmButton
              className="block quiet"
              aria-label={`${course.title} 신청 취소`}
              disabled={busy !== null}
              label="신청 취소"
              title="수강신청을 취소할까요?"
              text={<><b>{course.title}</b><br />{timeLabel(course.courseTime) || "시간 미정"}<br />취소하면 자리가 바로 풀려요. 다시 신청할 때 남은 자리가 없을 수 있어요.</>}
              confirmLabel="신청 취소하기"
              cancelLabel="그대로 두기"
              busyLabel="취소 중…"
              onConfirm={() => onCancel(course, enrolled)}
            />
          ) : (
            <button
              type="button"
              className="block"
              aria-label={`${course.title} ${blocked ?? "신청"}`}
              disabled={busy !== null || Boolean(blocked)}
              onClick={() => onEnroll(course)}
            >
              {busy === course.id ? "처리 중…" : blocked ?? "신청"}
            </button>
          )}
        </>
      )}
      <div role="status" className="enroll-message">
        {message?.text && <p className="success">{message.text}</p>}
      </div>
      {message?.error && <ErrorBox error={message.error} />}
    </article>
  );
}

export function Enrollments() {
  useTitle("수강신청");
  const picked = useSearchParams()[0].get("course");
  const now = useEnrollmentClock();
  const open = isEnrollmentOpen(enrollmentWindow, now);
  const r = useResource(() =>
    Promise.all([
      service.courses(),
      service.enrollments(),
      service.myInterests(),
    ]).then(async ([courses, enrollments, interests]) => [
      { items: await loadMyCourses(courses.items, enrollments.items) },
      enrollments,
      interests,
    ]),
  );
  const [busy, setBusy] = useState(null);
  // 결과는 누른 수업 바로 아래에 알립니다.
  const [message, setMessage] = useState(null);

  async function enroll(course) {
    setBusy(course.id);
    setMessage(null);
    try {
      if (!isEnrollmentOpen(enrollmentWindow)) throw new Error("수강신청 기간에만 신청할 수 있어요.");
      const created = await service.enroll(course.id);
      setMessage({
        id: course.id,
        text: created?.status === "PENDING" ? "신청을 접수했어요. 아직 확정은 아니에요." : "수강이 확정됐어요.",
      });
    } catch (error) {
      setMessage({ id: course.id, error });
    } finally {
      // 실패했을 때도 남은 자리를 다시 받습니다.
      r.reload();
      setBusy(null);
    }
  }
  // 실패하면 확인 창 안에서 알립니다.
  async function cancel(course, enrollment) {
    setMessage(null);
    if (!isEnrollmentOpen(enrollmentWindow)) throw new Error("수강신청 기간에만 취소할 수 있어요.");
    await service.cancelEnrollment(enrollment.id);
    setMessage({ id: course.id, text: "신청을 취소했어요." });
    r.reload();
  }

  return (
    <section>
      <EnrollmentBanner now={now} />
      <Resource resource={r}>
        {([courses, enrollments, interests]) => {
          const days = groupByDay(courses.items);
          const held = enrollments.items.filter(isHeld);
          const pendingCount = held.filter((e) => enrollmentState(e) === "PENDING").length;
          const waiting = interests.items.filter(isPending);
          return (
            <>
              <div className="enroll-summary">
                <h2>{open ? "시간표에서 골라 신청하세요" : "이번 학기 시간표"}</h2>
                {(open || held.length > 0) && (
                  <p>
                    수강 확정 <b>{held.length - pendingCount}{demoMode ? "/2" : "개"}</b>
                    {pendingCount > 0 && <> · 접수 대기 <b>{pendingCount}개</b></>}
                  </p>
                )}
              </div>
              {picked && !courses.items.some((c) => String(c.id) === picked) && (
                <p className="warning">보고 온 수업은 지금 신청할 수 있는 시간표에 없어요.</p>
              )}
              {courses.items.length ? (
                <div className="enroll-week">
                  {days.map(({ day, items }) => {
                    const chosen = items.some((c) =>
                      held.some((e) => e.proposalId === c.id),
                    );
                    return (
                      <section
                        className={`enroll-day ${chosen ? "chosen" : ""}`}
                        key={day ?? "undecided"}
                      >
                        <h3>{day ? `${day}요일` : "요일 미정"}</h3>
                        <div>
                          {!items.length && <p className="muted">열리는 수업이 없어요</p>}
                          {items.map((c) => (
                            <EnrollmentTicket
                              key={c.id}
                              course={c}
                              enrollment={enrollments.items.find((e) => e.proposalId === c.id)}
                              interested={interests.items.some((p) => p.id === c.id)}
                              picked={String(c.id) === picked}
                              open={open}
                              held={held}
                              busy={busy}
                              message={message?.id === c.id ? message : null}
                              onEnroll={enroll}
                              onCancel={cancel}
                            />
                          ))}
                        </div>
                      </section>
                    );
                  })}
                </div>
              ) : (
                <Notice
                  as="h2"
                  art="calendar"
                  category="SUBJECT"
                  title="아직 시간표가 비어 있어요"
                  actions={<Link className="button" to="/">수업 제안 둘러보기</Link>}
                >
                  개설이 확정된 수업이 여기에 요일별로 올라와요.
                </Notice>
              )}
              <p className="enroll-note">
                같은 시간에 열리는 수업은 하나만 신청할 수 있어요. 신청한 수업은 신청일 안에 취소할 수 있어요.
              </p>
              {waiting.length > 0 && (
                <section className="enroll-waiting">
                  <h2>개설을 기다리는 관심 수업</h2>
                  {waiting.map((p) => (
                    <Link className="activity-row" to={`/proposals/${p.id}`} key={p.id}>
                      <Thumb p={p} />
                      <div>
                        <h3>{p.title}</h3>
                        <small>개설되면 알림함으로 알려드려요</small>
                      </div>
                      <Tag p={p} />
                    </Link>
                  ))}
                </section>
              )}
            </>
          );
        }}
      </Resource>
    </section>
  );
}

// 선생님이 먼저 할 일이 위로 오도록 놓은 순서
const teacherStages = ["시간 확정 대기", "접수 대기", "투표 진행 중", "개설 확정"];

const teacherTodo = teacherStages.slice(0, 2);

function teacherStage(proposal, now) {
  if (proposal.status === "SUBMITTED" || proposal.awaitingTeacher) return "접수 대기";
  if (isConfirmedCourse(proposal)) return "개설 확정";
  if (["REVIEWING", "VOTE_CLOSED"].includes(proposal.status)) return "시간 확정 대기";
  const deadline = proposal.voteDeadline ?? proposal.voteEndAt;
  return deadline && new Date(deadline).getTime() <= now
    ? "시간 확정 대기"
    : "투표 진행 중";
}

// 투표 중인 제안은 먼저 끝나는 것부터 보여 줍니다.
function inStage(items, stage, now) {
  const found = items.filter((proposal) => teacherStage(proposal, now) === stage);
  if (stage !== "투표 진행 중") return found;
  const end = (proposal) => Date.parse(proposal.voteDeadline ?? proposal.voteEndAt);
  return found.sort((a, b) => end(a) - end(b));
}

async function loadTeacherQueue() {
  const items = [];
  let cursor;
  do {
    const page = await service.teacherProposals({ cursor });
    items.push(...page.items);
    cursor = page.nextCursor;
  } while (cursor);
  return items.filter((proposal) =>
    proposal.status === "SUBMITTED" || proposal.awaitingTeacher ||
    isConfirmedCourse(proposal) ||
    (proposal.requiresInterest === false &&
      ["VOTING", "REVIEWING", "VOTE_CLOSED"].includes(proposal.status)),
  );
}

export function Teacher() {
  useTitle("제안 접수 · 일정 확정");
  const queue = useResource(loadTeacherQueue);
  const [params] = useSearchParams();
  const navigate = useNavigate();
  // 고른 제안은 주소에 둡니다. 좁은 화면에서는 고르기 전에 목록만, 고른 뒤에 상세만 보입니다.
  const selected = params.get("id");
  const chosen = queue.data?.find((proposal) => String(proposal.id) === selected);
  const [message, setMessage] = useState("");
  // 링크로 바로 연 제안에서 목록으로 나오면 되돌아갈 기록이 없습니다. 보던 제안에 초점을 둡니다.
  const page = useRef(null);
  const last = useRef(selected);
  useEffect(() => {
    const left = last.current;
    last.current = selected;
    if (selected !== null || left === null || !focusIsLost()) return;
    const item = page.current.querySelector(`.review-item[href$="?id=${CSS.escape(left)}"]`);
    if (item) returnFocusTo(item);
  }, [selected]);
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  return (
    <section className={selected !== null ? "teacher-page chosen" : "teacher-page"} ref={page}>
      <div className="page-heading">
        <div>
          <h1>제안 접수 및 일정 확정</h1>
          <p className="subtitle">
            학생 제안을 맡아 일정 투표를 열고, 투표가 끝나면 수업 시간을 확정하세요.
          </p>
        </div>
      </div>
      <Resource resource={queue}>
        {(items) => {
          const groups = teacherStages
            .map((stage) => [stage, inStage(items, stage, now)])
            .filter(([, proposals]) => proposals.length);
          // 주소의 제안이 내 목록에 없으면 다른 제안을 대신 보여 주지 않습니다. 엉뚱한 수업을 맡게 됩니다.
          const missing = selected !== null && !chosen;
          const current = missing ? null : (chosen ?? groups[0]?.[1][0]);
          if (!current && !missing) {
            return (
              <Notice as="h2" title="지금은 처리할 제안이 없어요" art="stamp">
                학생이 새 수업을 제안하면 여기에 올라와요.
              </Notice>
            );
          }
          return (
            <div className="review-layout">
              {groups.length > 0 && <nav aria-label="제안 목록">
                {groups.map(([stage, proposals]) => (
                  <section key={stage}>
                    <h2>{stage} <small className={teacherTodo.includes(stage) ? "count" : undefined}>{proposals.length}</small></h2>
                    {proposals.map((proposal) => (
                      <Link
                        className="review-item"
                        to={`?id=${proposal.id}`}
                        aria-current={proposal.id === current?.id || undefined}
                        onClick={() => setMessage("")}
                        key={proposal.id}
                      >
                        <Thumb p={proposal} />
                        <span>
                          <strong>{proposal.title}</strong>
                          <small>
                            {stage === "투표 진행 중"
                              ? <><Due at={proposal.voteDeadline ?? proposal.voteEndAt} />{date(proposal.voteDeadline ?? proposal.voteEndAt)} 마감</>
                              : posterMeta(proposal)}
                          </small>
                        </span>
                        <Icon name="back" size={16} />
                      </Link>
                    ))}
                  </section>
                ))}
              </nav>}
              {missing ? <MissingProposal /> : <TeacherProposal
                key={current.id}
                proposal={current}
                stage={teacherStage(current, now)}
                chosen={Boolean(chosen)}
                message={message}
                onSaved={(updated, text) => {
                  navigate(`?id=${updated.id}`, { replace: true });
                  setMessage(text);
                  queue.reload();
                }}
              />}
            </div>
          );
        }}
      </Resource>
    </section>
  );
}

function MissingProposal() {
  return (
    <div className="review-detail" role="alert">
      <Notice
        as="h2"
        title="이 제안을 찾을 수 없어요"
        actions={<Link className="button" to="/teacher">제안 목록 보기</Link>}
      >
        주소가 잘못됐거나, 삭제됐거나, 다른 선생님이 맡은 제안이에요.
      </Notice>
    </div>
  );
}

function TeacherProposal({ proposal, stage, chosen, message, onSaved }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!chosen) return;
    const item = ref.current.previousElementSibling.querySelector("[aria-current]");
    const listed = Boolean(item?.offsetParent);
    if (listed) item.scrollIntoView({ block: "nearest" });
    // 목록이 숨는 좁은 화면이거나 방금 누른 버튼이 사라졌으면 초점을 상세로 옮깁니다.
    if (!listed || message) ref.current.focus({ preventScroll: true });
  }, [chosen, stage]);
  return (
    <div className="review-detail" ref={ref} tabIndex={-1}>
      <Back to="/teacher">제안 목록</Back>
      <header className="panel teacher-heading">
        <Thumb p={proposal} />
        <div>
          <h2>{proposal.title}</h2>
          <p>
            {[
              posterMeta(proposal),
              `희망 정원 ${proposal.capacity ?? 20}명`,
              `관심 ${proposal.interestCount ?? 0}명`,
              `제안자 ${proposal.proposerName}`,
            ].map((fact, index) => <span key={index}>{fact}</span>)}
          </p>
        </div>
      </header>
      <div role="status">
        {message && <p className="success">{message}</p>}
      </div>
      <ProposalContent proposal={proposal} picksTime={teacherTodo.includes(stage)} />
      {stage === "접수 대기" && <AcceptProposal proposal={proposal} onSaved={onSaved} />}
      {stage === "투표 진행 중" && <CloseProposalVote proposal={proposal} onSaved={onSaved} />}
      {stage === "시간 확정 대기" && <ConfirmProposal proposal={proposal} onSaved={onSaved} />}
      {stage === "개설 확정" && (
        <section className="panel">
          <h2>확정된 수업 시간</h2>
          <p className="course-time">{timeLabel(proposal.courseTime ?? proposal.schedule?.label) || "미정"}</p>
          <p className="muted">학생에게 알림을 보냈어요. {enrollmentNotice(enrollmentWindow)}</p>
          <Link className="text-link" to="/courses">개설 확정 수업 보기</Link>
        </section>
      )}
    </div>
  );
}

// 맡기 전에 먼저 읽을 내용. 좁은 화면에서는 긴 내용을 접어, 바로 아래 할 일이 밀려나지 않게 합니다.
function ProposalContent({ proposal, picksTime }) {
  const ref = useRef(null);
  const [open, setOpen] = useState(false);
  const [clipped, setClipped] = useState(false);
  useEffect(() => {
    const text = ref.current;
    const observer = new ResizeObserver(() => {
      if (!open) setClipped([...text.querySelectorAll("p")].some((p) => p.scrollHeight > p.clientHeight + 1));
    });
    observer.observe(text);
    return () => observer.disconnect();
  }, [open]);
  function goToTimes() {
    const panel = ref.current.closest("article").nextElementSibling;
    panel.scrollIntoView({ block: "start" });
    panel.querySelector("input:not(:disabled)")?.focus({ preventScroll: true });
  }
  return (
    <article className="panel teacher-proposal">
      <h2 className="visually-hidden">제안 내용</h2>
      <div className={open ? "proposal-text open" : "proposal-text"} id="proposal-text" ref={ref}>
        <h3>제안 사유</h3>
        <p className="preline">{proposal.description}</p>
        {proposal.activityPlan && (
          <>
            <h3>활동 계획</h3>
            <p className="preline">{proposal.activityPlan}</p>
          </>
        )}
      </div>
      <div className="proposal-links">
        {(clipped || open) && (
          <button type="button" className="link-button" aria-expanded={open} aria-controls="proposal-text" onClick={() => setOpen(!open)}>
            {open ? "접기" : "모두 보기"}
          </button>
        )}
        <Link className="text-link" to={`/proposals/${proposal.id}`}>제안 상세 보기</Link>
        {picksTime && <button type="button" className="link-button to-times" onClick={goToTimes}>시간 고르기</button>}
      </div>
    </article>
  );
}

function CloseProposalVote({ proposal, onSaved }) {
  return (
    <section className="panel stack">
      <h2>일정 투표 진행 중</h2>
      <p>
        {date(proposal.voteDeadline ?? proposal.voteEndAt)}에 마감돼요. 마감되면 후보 중 하나로 수업 시간을 확정할 수 있어요.
      </p>
      <div className="button-row">
        <Link className="button quiet" to={`/proposals/${proposal.id}/result`}>
          지금까지 응답 보기
        </Link>
        <ConfirmButton
          label="투표 마감하기"
          title="지금 투표를 마감할까요?"
          text="이미 제출된 응답은 그대로 남아요. 마감한 투표는 다시 열 수 없어요."
          confirmLabel="마감하기"
          busyLabel="마감 중…"
          onConfirm={async () => {
            const updated = await service.closeProposalVote(proposal.id);
            onSaved(updated, "투표를 마감했어요. 결과를 보고 수업 시간을 확정하세요.");
          }}
        />
      </div>
    </section>
  );
}

// 일주일 뒤 오후 6시(한국 시간). datetime-local 입력칸에 넣는 모양입니다.
function suggestedDeadline() {
  const seoul = new Date(Date.now() + (7 * 24 + 9) * 60 * 60 * 1000);
  return `${seoul.toISOString().slice(0, 10)}T18:00`;
}

const isLater = (deadline) => new Date(`${deadline}+09:00`).getTime() > Date.now();

function AcceptProposal({ proposal, onSaved }) {
  const { user } = useContext(Auth);
  const choiceKey = `accept-${proposal.id}`;
  // 상세나 다른 제안을 보고 돌아와도 고르던 값을 이어서 씁니다. 지운 마감일도 지운 그대로 둡니다.
  const [kept] = useState(() => choices.read(user.id, choiceKey));
  const slots = useResource(() => service.timeSlots());
  const [picked, setPicked] = useState(kept?.timeSlotIds ?? []);
  const [deadline, setDeadline] = useState(() => kept ? kept.deadline : suggestedDeadline());
  // 그사이 없어진 후보는 고른 것으로 치지 않습니다.
  const timeSlotIds = picked.filter((id) => slots.data?.items.some((slot) => (slot.timeSlotId ?? slot.id) === id));
  function keep(nextIds, nextDeadline) {
    setPicked(nextIds);
    setDeadline(nextDeadline);
    const changed = nextIds.length > 0 || nextDeadline !== suggestedDeadline();
    choices.write(user.id, choiceKey, changed ? { timeSlotIds: nextIds, deadline: nextDeadline } : null);
  }
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault();
    const voteEndAt = new Date(`${deadline}+09:00`);
    if (!isLater(deadline)) {
      setError("지금보다 늦은 마감 일시를 골라 주세요.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const updated = await service.acceptProposal(proposal.id, {
        timeSlotIds,
        voteEndAt: voteEndAt.toISOString(),
      });
      choices.write(user.id, choiceKey, null);
      onSaved(updated, `제안을 맡았어요. ${gradeLabel(proposal.targetGrades)} 학생의 일정 투표가 시작됐어요.`);
    } catch (error) {
      setError(error);
      setBusy(false);
    }
  }
  return (
    <section className="panel">
      <h2>제안 맡기</h2>
      <Resource resource={slots}>
        {({ items }) => items.length ? (
          <form className="stack" onSubmit={submit}>
            <fieldset className="field" disabled={busy}>
              <legend>투표 후보 시간</legend>
              <div className="options columns">
                {items.map((slot) => {
                  const id = slot.timeSlotId ?? slot.id;
                  const selected = timeSlotIds.includes(id);
                  return (
                    <label className="option" key={id}>
                      <input
                        type="checkbox"
                        checked={selected}
                        onChange={() => keep(
                          selected ? timeSlotIds.filter((value) => value !== id) : [...timeSlotIds, id],
                          deadline,
                        )}
                      />
                      {slotLabel(slot)}
                    </label>
                  );
                })}
              </div>
            </fieldset>
            <label className="field deadline-field">
              투표 마감 일시 (한국 시간)
              <input
                type="datetime-local"
                required
                disabled={busy}
                value={deadline}
                onChange={(event) => keep(timeSlotIds, event.target.value)}
              />
            </label>
            {error && <ErrorBox error={error} />}
            <button disabled={busy || !timeSlotIds.length || !isLater(deadline)}>
              {busy
                ? "맡는 중…"
                : !timeSlotIds.length ? "후보 시간을 골라 주세요" : !deadline ? "마감 일시를 정해 주세요" : !isLater(deadline) ? "지금보다 늦은 마감으로 정해 주세요" : "제안 맡고 투표 열기"}
            </button>
            <p className="under-button">맡으면 {gradeLabel(proposal.targetGrades)} 학생의 일정 투표가 바로 시작돼요.</p>
          </form>
        ) : <p className="muted">선택할 수 있는 후보 시간이 없어요.</p>}
      </Resource>
    </section>
  );
}

function ConfirmProposal({ proposal, onSaved }) {
  const { user } = useContext(Auth);
  const choiceKey = `confirm-${proposal.id}`;
  const result = useResource(() => service.result(proposal.id), [proposal.id]);
  const [picked, setPicked] = useState(() => choices.read(user.id, choiceKey)?.timeSlotId ?? null);
  const timeSlotId = result.data?.slots.some(
    (slot) => slot.isActive !== false && (slot.timeSlotId ?? slot.id) === picked,
  ) ? picked : null;
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [asking, setAsking] = useState(false);
  const chosen = result.data?.slots.find((slot) => (slot.timeSlotId ?? slot.id) === timeSlotId);
  async function confirm() {
    setBusy(true);
    setError(null);
    try {
      const updated = await service.confirmProposal(proposal.id, { timeSlotId });
      choices.write(user.id, choiceKey, null);
      onSaved(updated, "수업 시간을 확정하고 개설했어요.");
    } catch (error) {
      setError(error);
      setBusy(false);
    }
  }
  return (
    <section className="panel">
      <h2>수업 시간 확정하기</h2>
      <Resource resource={result}>
        {({ slots, totalRespondents }) => slots.some((slot) => slot.isActive !== false) ? (
          <form
            className="stack"
            onSubmit={(event) => {
              event.preventDefault();
              setError(null);
              setAsking(true);
            }}
          >
            <p>
              {totalRespondents
                ? `${totalRespondents}명이 응답했어요. 확정할 시간을 골라 주세요.`
                : "응답한 학생이 없어요. 그래도 후보 중 하나로 확정할 수 있어요."}
            </p>
            <fieldset className="options" disabled={busy} aria-label="확정할 시간">
              {slots.map((slot) => {
                const id = slot.timeSlotId ?? slot.id;
                return (
                  <label className="option" key={id}>
                    <input
                      required
                      disabled={slot.isActive === false}
                      name="confirmed-slot"
                      type="radio"
                      checked={timeSlotId === id}
                      onChange={() => {
                        setPicked(id);
                        choices.write(user.id, choiceKey, { timeSlotId: id });
                      }}
                    />
                    <div>
                      <SlotResult slot={slot} total={totalRespondents} most={slot.id === mostAvailable(slots)} />
                      {slot.isActive === false && <small>지금은 고를 수 없는 시간이에요</small>}
                    </div>
                  </label>
                );
              })}
            </fieldset>
            <button disabled={!chosen}>
              {chosen ? `${slotLabel(chosen)}로 개설 확정` : "확정할 시간을 골라 주세요"}
            </button>
            <Dialog open={asking} onClose={() => setAsking(false)} title="이대로 개설을 확정할까요?">
              {chosen && (
                <dl className="confirm-facts">
                  {[
                    ["수업", proposal.title],
                    ["담당", `${user.name} 선생님`],
                    ["시간", slotLabel(chosen)],
                    ["응답", totalRespondents
                      ? `가능 ${chosen.availableCount}명, 조정 가능 ${chosen.adjustableCount}명, 불가능 ${chosen.unavailableCount}명`
                      : "응답한 학생 없음"],
                  ].map(([term, value]) => <div key={term}><dt>{term}</dt><dd>{value}</dd></div>)}
                </dl>
              )}
              <p>확정하면 학생들에게 알림이 가고, 시간을 다시 바꿀 수 없어요.</p>
              {error && <ErrorBox error={error} />}
              <div className="form-actions">
                <button type="button" className="quiet" onClick={() => setAsking(false)}>다시 고르기</button>
                <button type="button" disabled={busy} onClick={confirm}>{busy ? "확정 중…" : "개설 확정하기"}</button>
              </div>
            </Dialog>
          </form>
        ) : <p className="muted">지금 확정할 수 있는 후보 시간이 없어요.</p>}
      </Resource>
    </section>
  );
}
