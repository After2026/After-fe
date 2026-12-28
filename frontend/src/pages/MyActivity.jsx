import { useContext, useState } from "react";
import { Link } from "react-router-dom";
import { service, enrollmentWindow } from "../lib/service";
import { sortActivity } from "../lib/activity";
import { answersLabel, hasVoted } from "../lib/listing";
import { isConfirmedCourse } from "../lib/proposal";
import { enrollmentLabel, enrollmentState, isHeld, overlapsHeld } from "../lib/enrollment";
import { byWeekday, enrollmentDayLabel, enrollmentNotice, isEnrollmentOpen, timeLabel } from "../lib/enrollmentSchedule";
import { loadMyCourses } from "./Management";
import { Auth, Due, ErrorBox, Resource, Tag, Thumb, date, posterMeta, useResource, useTitle } from "../ui";

export async function loadVotableProposals() {
  const items = [];
  let cursor;
  do {
    const page = await service.votableProposals({ cursor });
    items.push(...page.items);
    cursor = page.nextCursor;
  } while (cursor);
  items.sort((a, b) => Date.parse(a.voteDeadline) - Date.parse(b.voteDeadline));
  // 투표 하나의 응답을 못 받아도 나머지는 보여 줍니다. 못 받은 투표는 했다고도 안 했다고도 하지 않습니다.
  return Promise.all(items.map(async (proposal) => ({ proposal, ...(await loadVoted(proposal.id)) })));
}

function loadVoted(id) {
  return service.vote(id).then(
    (vote) => ({ voted: hasVoted(vote), error: null }),
    (error) => ({ voted: null, error }),
  );
}

// 요일은 신청 기록의 시간으로 정합니다. 수업 목록은 그림을 고를 분류를 얻는 데만 씁니다.
async function loadMyTimetable() {
  const [enrollments, open] = await Promise.all([
    service.enrollments(),
    service.courses().catch(() => ({ items: [] })),
  ]);
  const mine = enrollments.items.filter((enrollment) => enrollmentState(enrollment) !== "ENDED");
  const courses = await loadMyCourses(open.items, mine);
  return mine
    .map((enrollment) => {
      const course = courses.find(({ id }) => id === enrollment.proposalId);
      return { ...course, ...enrollment, courseTime: enrollment.courseTime ?? course?.courseTime };
    })
    .sort(byWeekday);
}

// 하나를 못 받아도 나머지는 보여 줍니다. 자리가 뒤바뀌지 않도록 모두 답한 뒤에 그립니다.
async function loadActivity() {
  const settle = (load) => load().then((data) => ({ data }), (error) => ({ error }));
  const [votes, interests, proposals, voted, timetable] = await Promise.all(
    [loadVotableProposals, service.myInterests, service.myProposals, service.myVotes, loadMyTimetable].map(settle),
  );
  return {
    votes: votes.data ?? [],
    interests: interests.data?.items ?? [],
    proposals: proposals.data?.items ?? [],
    voted: voted.data?.items ?? [],
    timetable: timetable.data,
    error: [votes, interests, proposals, voted, timetable].find(({ error }) => error)?.error,
  };
}

export function My() {
  useTitle("내 활동");
  const r = useResource(loadActivity);
  return (
    <section>
      <Resource resource={r}>
        {(data) => <Activity data={data} reload={r.reload} />}
      </Resource>
    </section>
  );
}

function Activity({ data, reload }) {
  const { user } = useContext(Auth);
  const [retried, setRetried] = useState({});
  const [busy, setBusy] = useState(null);
  const open = isEnrollmentOpen(enrollmentWindow);
  const enrollments = data.timetable ?? [];
  const held = enrollments.filter(isHeld);
  const isMine = (p) => held.some(({ proposalId }) => proposalId === p.id);
  const activity = sortActivity({
    ...data,
    votes: data.votes.map((row) => (row.error && retried[row.proposal.id]) || row),
    needsEnrollment: (p) =>
      open && p.status !== "RUNNING" && !isMine(p) && p.targetGrades?.includes(user.grade) && !overlapsHeld(p, held),
  });
  const { failed, toVote, toEnroll, own, joined, ended } = activity;

  async function retry(proposal) {
    setBusy(proposal.id);
    const result = await loadVoted(proposal.id);
    setRetried((previous) => ({ ...previous, [proposal.id]: { proposal, ...result } }));
    setBusy(null);
  }

  const timetable = data.timetable && (
    <aside key="timetable">
      <Timetable enrollments={enrollments} held={held.length > 0} open={open} />
    </aside>
  );
  const records = (
    <div className="activity-records" key="records">
      <section className="panel">
        <h2>관심 · 투표한 수업 <small>{joined.length}개</small></h2>
        {joined.map((row) => <ActivityRow key={row.proposal.id} row={row} enrolled={isMine(row.proposal)} />)}
        {!joined.length && (
          <p className="panel-empty">
            듣고 싶은 수업에 관심을 표시하면 여기에 모여요. <Link className="text-link" to="/">수업 제안 보기</Link>
          </p>
        )}
      </section>
      <section className="panel">
        <h2>내 제안 <small>{own.length}개</small></h2>
        {own.map((row) => <ActivityRow key={row.proposal.id} row={row} enrolled={isMine(row.proposal)} />)}
        {!own.length && (
          <p className="panel-empty">
            {data.proposals.length ? "지금 진행 중인 다른 제안은 없어요." : "배우고 싶은 수업이 있나요?"}{" "}
            <Link className="text-link" to="/proposals/new">{data.proposals.length ? "새 수업 제안하기" : "첫 수업을 제안해 보세요"}</Link>
          </p>
        )}
      </section>
      {ended.length > 0 && (
        <details className="panel ended">
          <summary>끝난 수업 {ended.length}개</summary>
          {ended.map((row) => <ActivityRow key={row.proposal.id} row={row} />)}
        </details>
      )}
    </div>
  );
  const todo = toVote.length + toEnroll.length + failed.length > 0;
  return (
    <>
      <div className="page-heading">
        <div>
          <h1>내 활동</h1>
          <p className="subtitle">
            {todo
              ? [
                toVote.length > 0 && `투표할 수업 ${toVote.length}개`,
                toEnroll.length > 0 && `신청할 수업 ${toEnroll.length}개`,
                failed.length > 0 && `확인하지 못한 투표 ${failed.length}개`,
              ].filter(Boolean).join(" · ")
              : "지금 할 일은 모두 마쳤어요"}
          </p>
        </div>
      </div>
      {data.error && <ErrorBox error={data.error} retry={reload} />}
      <div className="activity-layout">
        {todo && (
          <div className="activity-todo">
            {toVote.length + failed.length > 0 && (
              <section className="panel">
                <h2>투표할 수업</h2>
                {toVote.map(({ proposal, own }) => (
                  <Row key={proposal.id} proposal={proposal} action={<Link className="button" to={`/proposals/${proposal.id}/vote`}>투표하기</Link>}>
                    <small><Due at={proposal.voteDeadline} />{own && "내 제안 · "}{date(proposal.voteDeadline)} 마감</small>
                  </Row>
                ))}
                {failed.map(({ proposal, error }) => (
                  <Row
                    key={proposal.id}
                    proposal={proposal}
                    action={
                      <button
                        type="button"
                        className="quiet"
                        aria-label={`${proposal.title} 다시 시도`}
                        disabled={busy !== null}
                        onClick={() => retry(proposal)}
                      >
                        {busy === proposal.id ? "확인 중…" : "다시 시도"}
                      </button>
                    }
                  >
                    <small className="row-error" role="alert">내 응답을 불러오지 못했어요. {error.message}</small>
                  </Row>
                ))}
              </section>
            )}
            {toEnroll.length > 0 && (
              <section className="panel">
                <h2>신청할 수업</h2>
                {toEnroll.map(({ proposal }) => (
                  <Row key={proposal.id} proposal={proposal} action={<Link className="button" to={`/enrollments?course=${proposal.id}`}>신청하러 가기</Link>}>
                    <small>{timeLabel(proposal.courseTime) || "시간 미정"} · 오늘까지</small>
                  </Row>
                ))}
              </section>
            )}
          </div>
        )}
        {/* 좁은 화면에서는 차례대로 쌓입니다. 신청한 수업이 있거나 신청일이면 시간표가 기록보다 먼저입니다. */}
        {held.length > 0 || open ? [timetable, records] : [records, timetable]}
      </div>
    </>
  );
}

function Row({ proposal, action, children }) {
  return (
    <div className="activity-row">
      <Thumb p={proposal} />
      <div>
        <h3><Link to={`/proposals/${proposal.id}`}>{proposal.title}</Link></h3>
        {children}
      </div>
      {action}
    </div>
  );
}

function ActivityRow({ row, enrolled }) {
  const { proposal, interested, voted, open, answers } = row;
  const facts = [interested && "관심 표시함", voted && (answers?.length ? `투표: ${answersLabel(answers)}` : "투표함")].filter(Boolean);
  return (
    <Row
      proposal={proposal}
      action={voted && open
        ? <Link className="button quiet" to={`/proposals/${proposal.id}/vote`}>응답 수정</Link>
        : <Tag p={proposal} />}
    >
      <small>{facts.join(" · ") || posterMeta(proposal)}</small>
      {voted && open && <small>{date(proposal.voteDeadline)}까지 바꿀 수 있어요</small>}
      {isConfirmedCourse(proposal) && (
        <small>
          {timeLabel(proposal.courseTime) || "시간 미정"}
          {" · "}{enrolled ? "신청함" : proposal.status === "RUNNING" ? "신청 마감" : enrollmentDayLabel(enrollmentWindow)}
        </small>
      )}
    </Row>
  );
}

function Timetable({ enrollments, held, open }) {
  return (
    <section className="panel">
      <h2>{held ? "내 시간표" : "신청한 수업"}</h2>
      {enrollments.length ? (
        <dl className="my-days">
          {enrollments.map((course) => (
            <div key={course.id}>
              <dt>{timeLabel(course.courseTime) || "시간 미정"}</dt>
              <dd>
                <Link to={`/proposals/${course.proposalId}`}>
                  <Thumb p={course} />
                  <span>
                    {course.title}
                    <small className={`enroll-state ${enrollmentState(course)}`}>{enrollmentLabel(course)}</small>
                  </span>
                </Link>
              </dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className="panel-empty">아직 신청한 수업이 없어요. {enrollmentNotice(enrollmentWindow)}</p>
      )}
      <Link className={`button block ${open && !held ? "" : "quiet"}`} to="/enrollments">
        {open ? "수강신청하기" : "수강신청 시간표 보기"}
      </Link>
    </section>
  );
}
