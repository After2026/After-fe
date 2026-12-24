import { Link } from "react-router-dom";
import { useState, useContext, useEffect, useRef } from "react";
import { service, demoMode, categories, enrollmentWindow } from "../lib/service";
import CategoryArt from "../CategoryArt";
import { clockTime, groupByDay, isEnrollmentOpen } from "../lib/enrollmentSchedule";
import {
  Resource,
  useResource,
  ErrorBox,
  Logo,
  Auth,
  Tag,
  Thumb,
  Poster,
  date,
  gradeLabel,
} from "../ui";

export function ConfirmedCourses() {
  const { user } = useContext(Auth);
  const teacher = user?.role === "TEACHER";
  const courses = useResource(async () => {
    if (!teacher) return service.courses();
    const proposals = await loadTeacherQueue();
    return {
      items: proposals.filter(isConfirmedCourse),
    };
  }, [teacher]);
  const now = useEnrollmentClock();
  const status = isEnrollmentOpen(enrollmentWindow, now) ? "ENROLLING" : "CONFIRMED";
  return (
    <section className="enrollments-page course-catalog">
      <div className="page-heading course-catalog-heading">
        <div>
          <h1>개설 확정 수업</h1>
          <p className="subtitle">
            {teacher ? "내가 담당하는 방과후 수업을 모아 볼 수 있어요." : "방과후 수업의 내용과 운영 시간을 확인하세요."}
          </p>
        </div>
        {teacher ? (
          <Link className="button quiet" to="/teacher">선생님 화면으로</Link>
        ) : (
          <Link className={`button${status === "ENROLLING" ? "" : " quiet"}`} to="/enrollments">
            {status === "ENROLLING" ? "수강신청하기" : "수강신청 안내"}
          </Link>
        )}
      </div>
      <Resource resource={courses}>
        {({ items }) => (
          <div className="course-catalog-body">
            <div className="course-catalog-summary">
              <p>전체 <b>{items.length}</b>개</p>
              <Tag status={status} />
            </div>
            {items.length ? (
              <ul className="course-catalog-list" role="list" aria-label="개설 확정 수업 목록">
                {items.map((course) => (
                  <li className="course-catalog-row" key={course.id}>
                    <div className={`course-thumb cat-${course.category}`}>
                      <CategoryArt category={course.category} title={course.title} />
                    </div>
                    <div className="course-catalog-description">
                      <p className="course-catalog-category">
                        {categories[course.category]}
                        {course.targetGrades?.length > 0 && ` · ${gradeLabel(course.targetGrades)}`}
                      </p>
                      <h2><Link to={`/proposals/${course.id}`}>{course.title}</Link></h2>
                      <p>{course.description?.trim() || "등록된 수업 설명이 없습니다."}</p>
                    </div>
                    <dl className="course-catalog-facts">
                      <div>
                        <dt>운영 시간</dt>
                        <dd>{course.courseTime?.trim() || "미정"}</dd>
                      </div>
                      <div>
                        <dt>담당 선생님</dt>
                        <dd>{course.instructorName?.trim() || (teacher ? user.name : "미정")}</dd>
                      </div>
                    </dl>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="empty course-catalog-empty">아직 개설이 확정된 수업이 없습니다.</p>
            )}
          </div>
        )}
      </Resource>
    </section>
  );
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
      <div className="calendar-leaf" aria-hidden="true">
        <span>{month ? `${month}월` : "신청일"}</span>
        <b>{day ?? "?"}</b>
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
                : "신청일이 아직 정해지지 않았어요"}
        </p>
      </div>
      {open && (
        <p className="enroll-left">
          마감까지
          <b>
            {minutesLeft >= 60 && `${Math.floor(minutesLeft / 60)}시간 `}
            {minutesLeft % 60}분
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

function EnrollmentTicket({ course, enrolled, interested, open, full, overlaps, busy, onAct }) {
  const seats = Math.max(0, course.capacity - (course.enrollmentCount || 0));
  const unavailable = course.canEnroll === false || full || overlaps;
  return (
    <article className="enroll-ticket">
      <Link to={`/proposals/${course.id}`}>
        <Poster p={course} />
        {enrolled && <span className="enroll-stamp">신청<br />완료</span>}
      </Link>
      <p className="enroll-time">{clockTime(course.courseTime) || "시간 미정"}</p>
      <p className="muted">
        {course.instructorName ? `${course.instructorName} 선생님` : "담당 선생님 미정"}
        {interested && <em>관심 표시함</em>}
      </p>
      {open && (
        <>
          <p className="enroll-seats">
            <b>{seats}</b>자리 남음 <small>/ {course.capacity}명</small>
          </p>
          <button
            className={`block ${enrolled ? "quiet" : ""}`}
            aria-label={`${course.title} ${enrolled ? "신청 취소" : "신청"}`}
            disabled={busy !== null || (!enrolled && unavailable)}
            onClick={() => onAct(course, enrolled)}
          >
            {busy === course.id
              ? "처리 중…"
              : enrolled
                ? "신청 취소"
                : overlaps
                  ? "같은 시간 신청함"
                  : full
                  ? "2개 모두 신청함"
                  : unavailable
                    ? "신청 불가"
                    : "신청"}
          </button>
        </>
      )}
    </article>
  );
}

export function Enrollments() {
  const now = useEnrollmentClock();
  const open = isEnrollmentOpen(enrollmentWindow, now);
  const r = useResource(() =>
      Promise.all([
        service.courses(),
        service.enrollments(),
        service.myInterests(),
      ]),
    ),
    [busy, setBusy] = useState(null),
    [message, setMessage] = useState(""),
    [error, setError] = useState(null);
  // 신청할 때마다 목록이 사라졌다 나타나지 않도록 새로 받는 동안 이전 내용을 보여 줍니다.
  const previous = useRef(null);
  if (r.data) previous.current = r.data;
  const resource = r.loading && previous.current
    ? { ...r, loading: false, data: previous.current }
    : r;

  async function act(course, enrollment) {
    if (!isEnrollmentOpen(enrollmentWindow)) {
      setError("수강신청 기간에만 신청하거나 취소할 수 있습니다.");
      return;
    }
    setBusy(course.id);
    setError(null);
    setMessage("");
    try {
      if (enrollment) await service.cancelEnrollment(enrollment.id);
      else await service.enroll(course.id);
      setMessage(
        enrollment ? "수강신청을 취소했습니다." : "수강신청이 완료되었습니다.",
      );
      r.reload();
    } catch (e) {
      setError(e);
    } finally {
      setBusy(null);
    }
  }

  return (
    <section className="enrollments-page">
      <EnrollmentBanner now={now} />
      <Resource resource={resource}>
        {([courses, enrollments, interests]) => {
          const days = groupByDay(courses.items);
          const waiting = interests.items.filter(
            (p) => !courses.items.some((c) => c.id === p.id),
          );
          return (
            <>
              <div className="enroll-summary">
                <h2>{open ? "시간표에서 골라 신청하세요" : "이번 학기 시간표"}</h2>
                {(open || enrollments.items.length > 0) && (
                  <p>
                    내 신청 <b>{enrollments.items.length}{demoMode ? "/2" : "개"}</b>
                  </p>
                )}
              </div>
              {message && <p className="success" role="status">{message}</p>}
              {error && <ErrorBox error={error} />}
              {courses.items.length ? (
                <div className="enroll-week">
                  {days.map(({ day, items }) => {
                    const chosen = items.some((c) =>
                      enrollments.items.some((e) => e.proposalId === c.id),
                    );
                    return (
                      <section
                        className={`enroll-day ${chosen ? "chosen" : ""}`}
                        key={day ?? "undecided"}
                      >
                        <h3>{day ? <>{day}<span>요일</span></> : "요일 미정"}</h3>
                        <div>
                          {!items.length && <p className="muted">열리는 수업이 없어요</p>}
                          {items.map((c) => (
                            <EnrollmentTicket
                              key={c.id}
                              course={c}
                              enrolled={enrollments.items.find((e) => e.proposalId === c.id)}
                              interested={interests.items.some((p) => p.id === c.id)}
                              open={open}
                              full={demoMode && enrollments.items.length >= 2}
                              overlaps={courses.items.some(
                                (other) =>
                                  other.id !== c.id &&
                                  other.courseTime &&
                                  other.courseTime === c.courseTime &&
                                  enrollments.items.some((e) => e.proposalId === other.id),
                              )}
                              busy={busy}
                              onAct={act}
                            />
                          ))}
                        </div>
                      </section>
                    );
                  })}
                </div>
              ) : (
                <p className="empty">아직 개설이 확정된 수업이 없습니다.</p>
              )}
              <p className="enroll-note">
                같은 시간에 열리는 수업은 하나만 신청할 수 있어요. 신청한 수업은 신청일 안에 취소할 수 있어요.
              </p>
              {waiting.length > 0 && (
                <section className="enroll-waiting">
                  <h2>관심 수업 중 아직 개설 전이에요</h2>
                  {waiting.map((p) => (
                    <Link className="activity-row" to={`/proposals/${p.id}`} key={p.id}>
                      <Thumb p={p} />
                      <div>
                        <h3>{p.title}</h3>
                        <small>개설되면 알림함으로 알려드려요</small>
                      </div>
                      <Tag status={p.status} />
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
function isConfirmedCourse({ status }) {
  return ["CONFIRMED", "ENROLLING", "RUNNING"].includes(status);
}

function teacherStage(proposal, now) {
  if (proposal.status === "SUBMITTED" || proposal.awaitingTeacher) return "접수 대기";
  if (isConfirmedCourse(proposal)) return "개설 확정";
  if (["REVIEWING", "VOTE_CLOSED"].includes(proposal.status)) return "일정 확정 대기";
  const deadline = proposal.voteDeadline ?? proposal.voteEndAt;
  return deadline && new Date(deadline).getTime() <= now
    ? "일정 확정 대기"
    : "투표 진행 중";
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
  const { user, logout, switchDemo } = useContext(Auth);
  const queue = useResource(loadTeacherQueue);
  const [selected, setSelected] = useState(null);
  const [message, setMessage] = useState("");
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  return (
    <div className="admin-layout teacher-layout">
      <aside className="admin-sidebar">
        <Logo compact />
        <h2>선생님 화면</h2>
        <p className="muted">{user.name}</p>
        <Link className="admin-selected" to="/teacher" aria-current="page">
          제안 접수 · 일정 확정
        </Link>
        <Link to="/courses">개설 확정 수업</Link>
        {demoMode && (
          <button className="quiet" onClick={() => switchDemo("STUDENT")}>
            학생 화면 체험
          </button>
        )}
        <button className="quiet" onClick={logout}>로그아웃</button>
        {demoMode && <p>체험 모드 · 변경 사항은 이 브라우저에 저장됩니다.</p>}
      </aside>
      <section className="admin-content">
        <div className="page-heading">
          <div>
            <h1>제안 접수 및 일정 확정</h1>
            <p className="subtitle">
              학생 제안을 맡아 일정 투표를 열고, 투표가 끝나면 수업 시간을 확정하세요.
            </p>
          </div>
        </div>
        {message && <p role="status" className="success">{message}</p>}
        <Resource resource={queue}>
          {(items) => {
            const current = items.find((proposal) => proposal.id === selected) ?? items[0];
            if (!current) {
              return <p className="empty">받을 수 있는 제안과 담당 중인 제안이 없습니다.</p>;
            }
            return (
              <div className="review-layout">
                <section className="review-queue" aria-label="제안 목록">
                  {items.map((proposal) => (
                    <button
                      type="button"
                      className={`review-item ${proposal.id === current.id ? "selected" : ""}`}
                      aria-pressed={proposal.id === current.id}
                      onClick={() => {
                        setSelected(proposal.id);
                        setMessage("");
                      }}
                      key={proposal.id}
                    >
                      <small>
                        {gradeLabel(proposal.targetGrades)} · {categories[proposal.category]}
                      </small>
                      <strong>{proposal.title}</strong>
                      <span>{teacherStage(proposal, now)}</span>
                    </button>
                  ))}
                </section>
                <TeacherProposal
                  key={current.id}
                  proposal={current}
                  now={now}
                  onSaved={(updated, text) => {
                    setSelected(updated.id);
                    setMessage(text);
                    queue.reload();
                  }}
                />
              </div>
            );
          }}
        </Resource>
      </section>
    </div>
  );
}

function TeacherProposal({ proposal, now, onSaved }) {
  const deadline = proposal.voteDeadline ?? proposal.voteEndAt;
  const stage = teacherStage(proposal, now);
  return (
    <div className="teacher-proposal">
      <article className="panel">
        <span className={`tag ${proposal.status}`}>{stage}</span>
        <h2 className="review-title">{proposal.title}</h2>
        <p className="muted">
          제안자 {proposal.proposerName} · {gradeLabel(proposal.targetGrades)} ·
          희망 정원 {proposal.capacity ?? 20}명
        </p>
        <h3>제안 사유</h3>
        <p className="preline">{proposal.description}</p>
        {proposal.activityPlan && (
          <>
            <h3>활동 계획</h3>
            <p className="preline">{proposal.activityPlan}</p>
          </>
        )}
        <Link className="text-link" to={`/proposals/${proposal.id}`}>제안 상세 보기</Link>
      </article>
      {stage === "접수 대기" && <AcceptProposal proposal={proposal} onSaved={onSaved} />}
      {stage === "투표 진행 중" && (
        <section className="panel">
          <h2>일정 투표 진행 중</h2>
          <p>마감 {date(deadline)} (한국 시간)</p>
          <p className="muted">투표 마감 후 후보 시간 중 하나를 확정할 수 있습니다.</p>
          <CloseProposalVote proposal={proposal} onSaved={onSaved} />
        </section>
      )}
      {stage === "일정 확정 대기" && <ConfirmProposal proposal={proposal} onSaved={onSaved} />}
      {stage === "개설 확정" && (
        <section className="panel">
          <h2>확정된 수업 시간</h2>
          <p>{proposal.courseTime ?? proposal.schedule?.label ?? "미정"}</p>
          <Link className="text-link" to="/courses">개설 확정 수업 보기</Link>
        </section>
      )}
    </div>
  );
}

function CloseProposalVote({ proposal, onSaved }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  async function close() {
    if (!window.confirm("지금 투표를 마감할까요? 이미 제출된 응답은 유지됩니다.")) return;
    setBusy(true);
    setError(null);
    try {
      const updated = await service.closeProposalVote(proposal.id);
      onSaved(updated, "투표를 마감했습니다. 결과를 보고 운영 시간을 확정하세요.");
    } catch (error) {
      setError(error);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="teacher-vote-actions">
        <Link className="button quiet" to={`/proposals/${proposal.id}/result`}>
          투표 응답 보기
        </Link>
        <button className="danger-outline" type="button" disabled={busy} onClick={close}>
          {busy ? "마감 중…" : "투표 마감"}
        </button>
      </div>
      {error && <ErrorBox error={error} />}
    </>
  );
}

function AcceptProposal({ proposal, onSaved }) {
  const slots = useResource(() => service.timeSlots());
  const [timeSlotIds, setTimeSlotIds] = useState([]);
  const [deadline, setDeadline] = useState("");
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault();
    const voteEndAt = new Date(`${deadline}+09:00`);
    if (!Number.isFinite(voteEndAt.getTime()) || voteEndAt.getTime() <= Date.now()) {
      setError("현재 시각보다 늦은 마감 일시를 선택해 주세요.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const updated = await service.acceptProposal(proposal.id, {
        timeSlotIds,
        voteEndAt: voteEndAt.toISOString(),
      });
      onSaved(updated, "제안을 접수하고 대상 학년의 일정 투표를 열었습니다.");
    } catch (error) {
      setError(error);
      setBusy(false);
    }
  }
  return (
    <section className="panel">
      <h2>제안 접수</h2>
      <p>제안을 맡으면 {gradeLabel(proposal.targetGrades)} 학생의 일정 투표가 바로 시작됩니다.</p>
      <Resource resource={slots}>
        {({ items }) => items.length ? (
          <form className="teacher-form" onSubmit={submit}>
            <fieldset disabled={busy}>
              <legend>투표 후보 시간</legend>
              <div className="teacher-slot-options">
                {items.map((slot) => {
                  const id = slot.timeSlotId ?? slot.id;
                  const selected = timeSlotIds.includes(id);
                  const label = slot.day && slot.endPeriod > slot.period
                    ? `${slot.day} ${slot.period}교시~${slot.endPeriod}교시`
                    : slot.label ?? slot.day;
                  return (
                    <label className="teacher-slot" key={id}>
                      <input
                        type="checkbox"
                        checked={selected}
                        onChange={() => setTimeSlotIds((previous) => selected
                          ? previous.filter((value) => value !== id)
                          : [...previous, id])}
                      />
                      {label}
                    </label>
                  );
                })}
              </div>
            </fieldset>
            <label className="field">
              투표 마감 일시 (한국 시간)
              <input
                type="datetime-local"
                required
                disabled={busy}
                value={deadline}
                onChange={(event) => setDeadline(event.target.value)}
              />
            </label>
            <button disabled={busy || !timeSlotIds.length || !deadline}>
              {busy ? "접수 중…" : "제안 맡고 투표 열기"}
            </button>
            {error && <ErrorBox error={error} />}
          </form>
        ) : <p className="empty">선택할 수 있는 후보 시간이 없습니다.</p>}
      </Resource>
    </section>
  );
}

function ConfirmProposal({ proposal, onSaved }) {
  const result = useResource(() => service.result(proposal.id), [proposal.id]);
  const [timeSlotId, setTimeSlotId] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const updated = await service.confirmProposal(proposal.id, { timeSlotId });
      onSaved(updated, "수업 시간과 개설을 확정했습니다.");
    } catch (error) {
      setError(error);
      setBusy(false);
    }
  }
  return (
    <section className="panel">
      <h2>투표 결과 및 일정 확정</h2>
      <Resource resource={result}>
        {({ slots, totalRespondents }) => slots.some((slot) => slot.isActive !== false) ? (
          <form className="teacher-form" onSubmit={submit}>
            <p className="muted">총 {totalRespondents}명 응답 · 확정할 수업 시간을 선택하세요.</p>
            <fieldset disabled={busy}>
              <legend>후보별 응답</legend>
              <div className="teacher-slot-options">
                {slots.map((slot) => {
                  const id = slot.timeSlotId ?? slot.id;
                  return (
                    <label className="teacher-slot" key={id}>
                      <input
                        required
                        disabled={slot.isActive === false}
                        name="confirmed-slot"
                        type="radio"
                        checked={timeSlotId === id}
                        onChange={() => setTimeSlotId(id)}
                      />
                      <span>
                        <b>{slot.label ?? slot.day}</b>
                        <small>
                          가능 {slot.availableCount}명 · 조정 가능 {slot.adjustableCount}명 ·
                          불가능 {slot.unavailableCount}명
                        </small>
                        {slot.isActive === false && <small>현재 선택할 수 없는 시간</small>}
                      </span>
                    </label>
                  );
                })}
              </div>
            </fieldset>
            <button disabled={busy || timeSlotId == null}>
              {busy ? "확정 중…" : "일정 및 개설 확정"}
            </button>
            {error && <ErrorBox error={error} />}
          </form>
        ) : <p className="empty">현재 확정할 수 있는 후보 시간이 없습니다.</p>}
      </Resource>
    </section>
  );
}
