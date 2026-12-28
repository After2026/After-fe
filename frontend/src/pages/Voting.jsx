import { useState, useEffect, useContext } from "react";
import { Link, useParams } from "react-router-dom";
import { service, enrollmentWindow } from "../lib/service";
import { isEnrollmentOpen, slotLabel, timeLabel } from "../lib/enrollmentSchedule";
import { choices, unsentAnswers } from "../lib/draft";
import { hasVoted } from "../lib/listing";
import { isTeacherVote } from "../lib/proposal";
import {
  Auth,
  BackToPrevious,
  CourseHeading,
  ErrorBox,
  Icon,
  Mark,
  Notice,
  Resource,
  SlotResult,
  date,
  fewVotes,
  mostAvailable,
  useResource,
  useTitle,
} from "../ui";

const options = [
  ["AVAILABLE", "가능"],
  ["ADJUSTABLE", "조정 가능"],
  ["UNAVAILABLE", "불가능"],
];

export function Vote() {
  const { id } = useParams();
  const r = useResource(
    () => Promise.all([service.detail(id), service.vote(id)]),
    [id],
  );
  useTitle(r.data ? `일정 투표 · ${r.data[0].title}` : "일정 투표");
  return (
    <Resource resource={r}>
      {([p, v]) =>
        v.slots.length ? (
          <VoteForm key={id} p={p} v={v} reload={r.reload} />
        ) : (
          <Notice
            art="marks"
            category="ARTS_PE"
            title="아직 일정 투표가 열리지 않았어요"
            actions={<Link className="button" to={`/proposals/${id}`}>제안 상세로</Link>}
          >
            선생님이 제안을 맡으면 투표가 시작돼요.
          </Notice>
        )
      }
    </Resource>
  );
}

function VoteForm({ p, v, reload }) {
  const { user } = useContext(Auth);
  const choiceKey = `vote-${p.id}`;
  const [sent, setSent] = useState(() =>
    Object.fromEntries((v.responses || []).map((r) => [r.slotId, r.availability])),
  );
  // 결과를 보고 돌아와도 고르던 선택을 이어서 씁니다. 제출한 응답으로 보이지 않게 따로 알립니다.
  const [kept] = useState(() => unsentAnswers(choices.read(user.id, choiceKey), sent, v.slots));
  const [picked, setPicked] = useState({ ...sent, ...kept });
  const [error, setError] = useState(null);
  const [saved, setSaved] = useState(false);
  const [submitted, setSubmitted] = useState(hasVoted(v));
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const closed = !v.deadline || new Date(v.deadline) <= now;
  const allowed = v.canVote && !closed;
  const requiresInterest = v.requiresInterest ?? p.requiresInterest ?? (p.responsibleTeacherId == null);
  // 투표가 끝났으면 제출하지 못한 선택은 내 응답이 아닙니다.
  const answers = allowed ? picked : sent;
  const unsent = kept && allowed && unsentAnswers(picked, sent, v.slots);
  const changed = v.slots.some(({ id }) => answers[id] !== sent[id]);
  const answered = v.slots.filter((s) => answers[s.id]).length;
  const complete = answered === v.slots.length;

  function answer(next) {
    const updated = { ...picked, ...next };
    setPicked(updated);
    choices.write(user.id, choiceKey, unsentAnswers(updated, sent, v.slots));
    setSaved(false);
  }

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setSaved(false);
    try {
      await service.submitVote(p.id, {
        responses: v.slots.map((s) => ({
          slotId: s.id,
          availability: answers[s.id],
        })),
      });
      choices.write(user.id, choiceKey, null);
      setSent(answers);
      setSaved(true);
      setSubmitted(true);
      setError(null);
    } catch (e) {
      if (["VOTE_CLOSED", "INVALID_STATE"].includes(e.code)) reload();
      else setError(e);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section>
      <BackToPrevious to={`/proposals/${p.id}`}>제안 상세</BackToPrevious>
      <CourseHeading p={p}>
        {closed ? "일정 투표가 끝났어요" : `일정 투표 · ${date(v.deadline)} 마감`}
      </CourseHeading>
      <form className="vote-layout" onSubmit={submit}>
        <div className="panel">
          <div className="mini-heading">
            <h2>요일마다 하나씩 골라 주세요</h2>
            {v.slots.length > 1 && (
              <button
                type="button"
                className="quiet small"
                disabled={!allowed || busy}
                onClick={() => answer(Object.fromEntries(v.slots.map((slot) => [slot.id, "AVAILABLE"])))}
              >
                모두 가능
              </button>
            )}
          </div>
          {!allowed && (
            <p className="warning">
              {closed
                ? "투표가 끝나서 더는 응답을 바꿀 수 없어요."
                : requiresInterest
                  ? "수요조사에서 듣고 싶다고 답한 대상 학년 학생만 투표할 수 있어요."
                  : "수업 대상 학년 학생만 투표할 수 있어요."}
            </p>
          )}
          <p className="vote-hint"><b>조정 가능</b>: 일정을 옮기면 참여할 수 있어요</p>
          <div className="vote-days">
            {v.slots.map((slot) => (
              <div className="vote-day" role="radiogroup" aria-labelledby={`slot-${slot.id}`} key={slot.id}>
                <h3 id={`slot-${slot.id}`}>{slotLabel(slot)}</h3>
                {options.map(([value, label]) => (
                  <label className={`vote-option ${value}`} key={value}>
                    <input
                      type="radio"
                      name={`slot-${slot.id}`}
                      checked={answers[slot.id] === value}
                      disabled={!allowed || busy}
                      onChange={() => answer({ [slot.id]: value })}
                    />
                    <Mark value={value} />
                    <Icon name="done" size={20} />
                    <span>
                      <b>{label}</b>
                    </span>
                  </label>
                ))}
              </div>
            ))}
          </div>
        </div>
        <aside className="panel stack">
          <div className="mini-heading">
            <h2>내 응답</h2>
            <b>{answered}/{v.slots.length}</b>
          </div>
          {unsent
            ? <p className="unsent">이전에 선택한 내용을 불러왔어요. 아직 제출하지 않았어요.</p>
            : submitted && !saved && !changed && (
              <p className="saved-label"><Icon name="done" /><span>제출한 응답이에요{!closed && <small>마감 전까지 바꿀 수 있어요</small>}</span></p>
            )}
          <div>
            <button className="block" disabled={!allowed || busy || saved || !complete || (submitted && !changed)}>
              {busy
                ? "저장 중…"
                : closed
                  ? "투표 마감"
                  : saved || (submitted && !changed)
                    ? "제출 완료"
                    : !complete
                      ? `${v.slots.length - answered}개 요일이 남았어요`
                      : submitted ? "수정한 응답 저장하기" : "투표 제출하기"}
            </button>
            <div role="status">
              {saved && <p className="success">응답을 제출했어요. 마감 전까지 바꿀 수 있어요.</p>}
            </div>
            {error && <ErrorBox error={error} />}
          </div>
          <p className="muted">
            투표가 끝나면 {requiresInterest ? "학교에서" : "담당 선생님이"} 결과를 보고 수업 시간을 확정해요.
          </p>
          <Link className={saved ? "button quiet block" : "text-link"} to={`/proposals/${p.id}/result`}>투표 결과 보기</Link>
        </aside>
      </form>
    </section>
  );
}

export function Results() {
  const { user } = useContext(Auth);
  const { id } = useParams();
  const r = useResource(
    () => Promise.all([
      service.detail(id),
      service.result(id),
      // 투표를 했는지에 따라 안내가 달라집니다. 이 값을 못 받아도 결과는 보여 줍니다.
      user.role === "STUDENT" ? service.vote(id).catch(() => null) : null,
    ]),
    [id],
  );
  useTitle(r.data ? `투표 결과 · ${r.data[0].title}` : "투표 결과");
  return (
    <Resource resource={r}>
      {([p, result, vote]) => {
        if (!result.slots.length) {
          return (
            <Notice
              art="marks"
              category="ARTS_PE"
              title="아직 투표 결과가 없어요"
              actions={<Link className="button" to={`/proposals/${id}`}>제안 상세로</Link>}
            >
              선생님이 제안을 맡으면 투표가 시작돼요.
            </Notice>
          );
        }
        const confirmedSlot = result.slots.find((slot) => slot.id === (result.confirmedSlotId ?? p.timeSlotId));
        const confirmedTime = timeLabel(p.courseTime) || (confirmedSlot && slotLabel(confirmedSlot));
        const open = p.status === "VOTING" && new Date(p.voteDeadline).getTime() > Date.now();
        const canVote = open && user.role === "STUDENT" &&
          p.targetGrades?.includes(user.grade) && vote?.canVote !== false;
        const voted = vote && hasVoted(vote);
        const most = mostAvailable(result.slots);
        return (
          <section>
            <BackToPrevious to={`/proposals/${id}`} also={{ [`/proposals/${id}/vote`]: "일정 투표" }}>제안 상세</BackToPrevious>
            <CourseHeading p={p}>일정 투표 결과 · {result.totalRespondents}명 응답</CourseHeading>
            <div className="results-layout">
              <section className="panel" aria-label="후보 시간별 결과">
                {result.totalRespondents ? (
                  <>
                    {result.slots.map((slot) => (
                      <SlotResult
                        key={slot.id}
                        slot={slot}
                        total={result.totalRespondents}
                        most={slot.id === most}
                        mine={vote?.responses.find(({ slotId }) => slotId === slot.id)?.availability}
                      />
                    ))}
                    {open && result.totalRespondents < fewVotes && (
                      <p className="few-votes">아직 {result.totalRespondents}명만 응답했어요. 결과가 많이 바뀔 수 있어요.</p>
                    )}
                  </>
                ) : (
                  <div className="results-empty">
                    <h2>아직 응답한 사람이 없어요</h2>
                    <p>후보 시간: {result.slots.map(slotLabel).join(", ")}</p>
                  </div>
                )}
              </section>
              <aside className="panel stack">
                {confirmedTime ? (
                  <div>
                    <h2>확정된 수업 시간</h2>
                    <p className="course-time">{confirmedTime}</p>
                  </div>
                ) : (
                  <div>
                    <h2>{open ? "투표 진행 중" : "시간 확정 대기"}</h2>
                    <p className="muted">
                      {open && `${date(p.voteDeadline)}에 끝나요. `}
                      투표가 끝나면 {isTeacherVote(p) ? "담당 선생님이" : "학교에서"} 수업 시간을 확정해요.
                    </p>
                  </div>
                )}
                {canVote && (
                  <Link className={`button block ${voted ? "quiet" : ""}`} to={`/proposals/${id}/vote`}>
                    {voted ? "내 응답 수정하기" : "일정 투표하기"}
                  </Link>
                )}
                {user.role === "TEACHER" ? (
                  <Link className="button block" to={`/teacher?id=${id}`}>제안 접수 화면으로</Link>
                ) : confirmedTime && (
                  <Link className="button block" to="/enrollments">
                    {isEnrollmentOpen(enrollmentWindow) ? "수강신청하기" : "수강신청 안내 보기"}
                  </Link>
                )}
                {!confirmedTime && (
                  <button type="button" className="link-button refresh" onClick={r.reload}>결과 새로고침</button>
                )}
              </aside>
            </div>
          </section>
        );
      }}
    </Resource>
  );
}
