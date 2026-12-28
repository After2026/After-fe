import { useState, useEffect, useContext, useRef, useId } from "react";
import { Link, useParams, useNavigate, useNavigationType, useSearchParams } from "react-router-dom";
import { service, categories, statuses, demoMode, enrollmentWindow } from "../lib/service";
import { hasVoted, listingStatuses, proposalSorts, readListing, writeListing } from "../lib/listing";
import { groupByDay, isEnrollmentOpen, timeLabel } from "../lib/enrollmentSchedule";
import { isConfirmedCourse, isTeacherVote } from "../lib/proposal";
import { posterArt } from "../lib/poster";
import { progressSteps } from "../lib/progress";
import { blankDraft, drafts } from "../lib/draft";
import { enrollmentLabel, enrollmentState } from "../lib/enrollment";
import { loadMyCourses } from "./Management";
import PosterArt from "../PosterArt";
import {
  Auth,
  BackToPrevious,
  Resource,
  useResource,
  useTitle,
  ConfirmButton,
  Dialog,
  ErrorBox,
  Notice,
  Tag,
  Due,
  Card,
  Thumb,
  Poster,
  posterMeta,
  Icon,
  Progress,
  date,
  gradeLabel,
} from "../ui";

// 상세의 뒤로 링크가 돌아갈 목록 주소
let lastListing = "/";

const noFilters = { q: "", category: "", statuses: [], grades: [] };

export function Home() {
  useTitle("수업 제안");
  const { user } = useContext(Auth);
  const summary = useResource(() =>
    Promise.all([service.myInterests(), service.myProposals()]),
  );
  const student = user?.role === "STUDENT";
  const votes = useResource(async () => (student ? loadVotableProposals() : []));
  const ready = useSettledOrLate(!votes.loading);
  const [params, setParams] = useSearchParams();
  const [listing, setListing] = useState(() => readListing(params, categories));
  const { q: query, category, statuses: selectedStatuses, grades: selectedGrades } = listing;
  const [q, setQ] = useState(query);
  // 조건이 걸린 채로 열리면 무엇이 걸렸는지 보이게 펼쳐 둡니다.
  const [filtersOpen, setFiltersOpen] = useState(selectedStatuses.length + selectedGrades.length > 0);
  const writtenParams = useRef(params.toString());
  const [interests, proposals] = summary.data ?? [];
  const extraCount = selectedStatuses.length + selectedGrades.length;

  function change(next) {
    const updated = { ...listing, ...next };
    const updatedParams = writeListing(updated);
    writtenParams.current = updatedParams.toString();
    setListing(updated);
    setParams(updatedParams, { replace: true });
  }
  function search(value) {
    if (value !== query) change({ q: value });
  }

  useEffect(() => {
    const address = new URLSearchParams(window.location.search);
    lastListing = address.size ? `/?${address}` : "/";
    // 메뉴 이동처럼 바깥에서 주소가 바뀐 경우에만 화면을 주소에 맞춥니다.
    if (address.toString() === writtenParams.current) return;
    writtenParams.current = address.toString();
    const next = readListing(address, categories);
    setListing(next);
    setQ(next.q);
  }, [params]);

  useEffect(() => {
    const timer = setTimeout(() => search(q.trim()), 250);
    return () => clearTimeout(timer);
  }, [q, listing]);

  return (
    <section>
      <div className="page-heading listing-heading">
        <div>
          <h1>수업 제안</h1>
          <p className="subtitle">
            {demoMode && "2026학년도 2학기 · "}듣고 싶은 수업에 관심을 표시하세요
          </p>
        </div>
        <div className="listing-actions">
          <Link className="button" to="/proposals/new">
            <Icon name="plus" />
            <span><span className="wide-only">새 수업 </span>제안하기</span>
          </Link>
        </div>
      </div>
      {!ready ? <p role="status" className="loading">불러오는 중…</p> : <>
      {student && <NextVote votes={votes} />}
      <div className="filters" role="group" aria-label="수업 찾기">
        <form
          className="search"
          role="search"
          onSubmit={(event) => {
            event.preventDefault();
            search(q.trim());
          }}
        >
          <Icon name="search" />
          <input
            value={q}
            onChange={(event) => {
              setQ(event.target.value);
              if (!event.target.value) search("");
            }}
            aria-label="수업 검색"
            type="search"
            placeholder="수업명·내용 검색"
          />
        </form>
        <button
          type="button"
          className="quiet filter-toggle"
          aria-expanded={filtersOpen}
          aria-controls="more-filters"
          onClick={() => setFiltersOpen(!filtersOpen)}
        >
          필터{extraCount > 0 && ` ${extraCount}`}
        </button>
        <CategoryChips
          label="분류"
          options={[["", "전체"], ...Object.entries(categories)]}
          value={category}
          onChange={(key) => change({ category: key })}
        />
        <div id="more-filters" className={`more-filters ${filtersOpen ? "open" : ""}`}>
          <CheckGroup
            label="상태"
            options={listingStatuses.map((key) => [key, statuses[key]])}
            values={selectedStatuses}
            onChange={(values) => change({ statuses: values })}
          />
          <CheckGroup
            label="대상 학년"
            options={[1, 2, 3].map((year) => [
              year,
              `${year}학년${year === user?.grade ? " (내 학년)" : ""}`,
            ])}
            values={selectedGrades}
            onChange={(values) => change({ grades: values })}
          />
        </div>
      </div>
      <ProposalList
        key={JSON.stringify([query, category, selectedStatuses, selectedGrades])}
        filters={listing}
        filtered={Boolean(query || category || extraCount)}
        interests={interests?.items ?? []}
        votes={votes.data ?? []}
        activity={summary.data && (
          <Link className="listing-activity" to="/my">
            관심 표시 <b>{interests.items.length}</b>건 · 내 제안 <b>{proposals.items.length}</b>건
          </Link>
        )}
        setSort={(value) => change({ sort: value })}
        clear={() => {
          setQ("");
          change(noFilters);
        }}
      />
      </>}
    </section>
  );
}

// 투표 안내를 넣을지 정한 뒤에 화면을 그립니다. 늦으면 기다리지 않고, 안내 자리를 잡아 둔 채 보여 줍니다.
function useSettledOrLate(settled, limit = 300) {
  const [ready, setReady] = useState(settled);
  useEffect(() => {
    if (ready) return;
    if (settled) return setReady(true);
    const timer = setTimeout(() => setReady(true), limit);
    return () => clearTimeout(timer);
  }, [ready, settled]);
  return ready || settled;
}

// 아직 응답하지 않은 투표 가운데 가장 먼저 끝나는 것 한 줄.
// 한번 자리를 차지하면 할 투표가 없어도 접지 않습니다. 보고 있던 목록이 움직이기 때문입니다.
function NextVote({ votes }) {
  const [reserved] = useState(!votes.data);
  const waiting = (votes.data ?? []).filter(({ voted }) => voted === false).map(({ proposal }) => proposal);
  const unknown = (votes.data ?? []).filter(({ error }) => error).length;
  const [next] = waiting;
  if (!next && !reserved && !unknown) return null;
  return (
    <section className={`next-vote ${next ? "" : "idle"}`} aria-label="아직 하지 않은 일정 투표">
      {next ? (
        <>
          <h2>{next.title}</h2>
          <p><Due at={next.voteDeadline} /><b className="todo">내 투표 전</b> <span>{date(next.voteDeadline)}까지</span></p>
          {waiting.length > 1 && <Link className="text-link" to="/my">다른 투표 {waiting.length - 1}건</Link>}
          <Link className="button small" to={`/proposals/${next.id}/vote`}>투표하기</Link>
        </>
      ) : (
        <>
          <p role="status">
            {votes.error
              ? "내 투표를 확인하지 못했어요"
              : !votes.data
                ? "내 투표를 확인하는 중…"
                : unknown ? `확인하지 못한 투표가 ${unknown}건 있어요` : "지금 할 투표는 없어요"}
          </p>
          {votes.error && <button type="button" className="quiet small" onClick={votes.reload}>다시 시도</button>}
          {unknown > 0 && <Link className="button quiet small" to="/my">내 활동에서 보기</Link>}
        </>
      )}
    </section>
  );
}

// 분류 고르기. 칩의 색이 포스터 색과 같습니다.
function CategoryChips({ label, options, value, onChange, labelledBy }) {
  return (
    <div className="chips" role="group" aria-label={label} aria-labelledby={labelledBy}>
      {options.map(([key, name]) => (
        <button
          key={key}
          type="button"
          className={`chip ${key ? `cat-${key}` : ""}`}
          aria-pressed={value === key}
          onClick={() => onChange(key)}
        >
          {name}
        </button>
      ))}
    </div>
  );
}

function CheckGroup({ label, options, values, onChange }) {
  const id = useId();
  return (
    <div className="check-group" role="group" aria-labelledby={id}>
      <b id={id}>{label}</b>
      {options.map(([key, name]) => (
        <label className="choice" key={key}>
          <input
            type="checkbox"
            checked={values.includes(key)}
            onChange={() =>
              onChange(
                values.includes(key)
                  ? values.filter((value) => value !== key)
                  : [...values, key],
              )
            }
          />
          {name}
        </label>
      ))}
    </div>
  );
}

async function loadProposalPage({ statuses, grades, ...filters }, cursor) {
  const seenCursors = new Set();
  while (true) {
    seenCursors.add(cursor);
    const result = await service.list({
      ...filters,
      status: statuses.length === 1 ? statuses[0] : "",
      grade: grades.length === 1 ? grades[0] : "",
      cursor,
    });
    const items = result.items.filter(
      (proposal) =>
        listingStatuses.includes(proposal.status) &&
        (!statuses.length || statuses.includes(proposal.status)) &&
        (!grades.length ||
          proposal.targetGrades?.some((grade) => grades.includes(grade))),
    );
    const nextCursor = seenCursors.has(result.nextCursor)
      ? null
      : result.nextCursor;
    if (items.length || !nextCursor) return { items, nextCursor };
    cursor = nextCursor;
  }
}

// 조건마다 "더 보기"로 펼친 쪽수. 상세를 보고 돌아오면 보던 만큼 다시 펼칩니다.
const openedPages = new Map();

async function loadOpenedPages(filters, count) {
  let { items, nextCursor } = await loadProposalPage(filters);
  for (let opened = 1; opened < count && nextCursor; opened += 1) {
    const next = await loadProposalPage(filters, nextCursor);
    items = [...items, ...next.items];
    nextCursor = next.nextCursor;
  }
  return { items, nextCursor };
}

function ProposalList({ filters, filtered, interests, votes, activity, setSort, clear }) {
  const { user } = useContext(Auth);
  const returning = useNavigationType() === "POP";
  const listing = JSON.stringify(filters);
  const r = useResource(() => {
    if (!returning) openedPages.delete(listing);
    return loadOpenedPages(filters, openedPages.get(listing));
  }, [filters.sort]);
  const [page, setPage] = useState(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(null);
  const nextCursor = page ? page.nextCursor : r.data?.nextCursor;
  const interestedIds = new Set(interests.map(({ id }) => String(id)));
  const loaded = [...(r.data?.items ?? []), ...(page?.items ?? [])];

  function sort(value) {
    if (value === filters.sort) return;
    setPage(null);
    setError(null);
    setSort(value);
  }

  async function more() {
    setLoadingMore(true);
    setError(null);
    try {
      const result = await loadProposalPage(filters, nextCursor);
      setPage((previous) => ({
        items: [...(previous?.items ?? []), ...result.items],
        nextCursor: result.nextCursor,
      }));
      openedPages.set(listing, (openedPages.get(listing) ?? 1) + 1);
    } catch (error) {
      setError(error);
    } finally {
      setLoadingMore(false);
    }
  }

  return (
    <section aria-labelledby="proposal-list">
      <h2 id="proposal-list" className="visually-hidden">제안 목록</h2>
      <div className="list-toolbar">
        <p role="status">
          {r.data && <>제안 <b>{loaded.length}</b>건{nextCursor && " 이상"}</>}
        </p>
        {activity}
        <div className="listing-sort" role="group" aria-label="정렬">
          {proposalSorts.map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={filters.sort === value}
              disabled={loadingMore}
              onClick={() => sort(value)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <Resource resource={r}>
        {() =>
          loaded.length ? (
            <>
              <div className="cards">
                {loaded.map((p) => (
                  <Card
                    key={p.id}
                    p={p}
                    ownProposal={isProposalOwner(p, user)}
                    interested={interestedIds.has(String(p.id))}
                    vote={votes.find(({ proposal }) => String(proposal.id) === String(p.id))}
                  />
                ))}
              </div>
              {nextCursor && (
                <button
                  type="button"
                  disabled={loadingMore}
                  className="quiet load-more"
                  onClick={more}
                >
                  {loadingMore ? "불러오는 중…" : "더 보기"}
                </button>
              )}
              {error && <ErrorBox error={error} />}
            </>
          ) : (
            <Notice
              as="h2"
              {...(filtered ? {} : { art: "sheets", category: "CAREER" })}
              title={filtered ? "조건에 맞는 제안이 없어요" : "아직 올라온 제안이 없어요"}
              actions={
                <>
                  {filtered && (
                    <button type="button" className="quiet" onClick={clear}>
                      조건 지우기
                    </button>
                  )}
                  <Link className="button" to="/proposals/new">새 수업 제안하기</Link>
                </>
              }
            >
              찾는 수업이 없다면 직접 제안해 보세요.
            </Notice>
          )
        }
      </Resource>
    </section>
  );
}

function proposalReference(value) {
  try {
    const url = new URL(value);
    if (url.protocol === "https:" || url.protocol === "http:") return url.href;
  } catch {
    return null;
  }
  return null;
}

function isProposalOwner(proposal, user) {
  if (user?.role !== "STUDENT") return false;
  return proposal.proposerId == null
    ? demoMode && proposal.proposerName === user.name
    : proposal.proposerId === user.id;
}

function canEditProposal(proposal, user) {
  return isProposalOwner(proposal, user) && (
    proposal.canEdit ?? (
      ["DRAFT", "SUBMITTED", "SURVEYING"].includes(proposal.status) &&
      !proposal.voteStartAt && !proposal.voteDeadline
    )
  );
}

function ProposalOwnerActions({ proposal, user }) {
  const navigate = useNavigate();
  const canEdit = canEditProposal(proposal, user);
  const canDelete = isProposalOwner(proposal, user) && (
    proposal.canDelete ?? (canEdit || (proposal.status === "REJECTED" && !proposal.voteDeadline))
  );
  if (!canEdit && !canDelete) return null;
  return (
    <div className="owner-actions">
      {canEdit && (
        <Link className="button quiet" to={`/proposals/${proposal.id}/edit`}>수정하기</Link>
      )}
      {canDelete && (
        <ConfirmButton
          label="삭제하기"
          title="이 제안을 삭제할까요?"
          text="삭제하면 목록에서 사라지고 되돌릴 수 없어요."
          confirmLabel="삭제하기"
          busyLabel="삭제 중…"
          onConfirm={async () => {
            await service.deleteProposal(proposal.id);
            navigate("/my", { replace: true });
          }}
        />
      )}
    </div>
  );
}

export function Detail() {
  const { id } = useParams();
  const { user } = useContext(Auth);
  const r = useResource(() => service.detail(id), [id]);
  useTitle(r.data?.title ?? "수업 제안");
  return (
    <Resource resource={r}>
      {(p) => {
        const reference = proposalReference(p.referenceUrl);
        const recommendedTeacher = p.recommendedTeacher ?? (p.status === "DRAFT" ? p.instructorName : null);
        const steps = progressSteps(p);
        return (
          <section>
            <BackFromDetail p={p} teacher={user.role === "TEACHER"} />
            <div className="detail-layout">
              <header className={`detail-banner cat-${p.category}`}>
                <p className="poster-meta">{posterMeta(p)}</p>
                <h1>{p.title}</h1>
                <p>제안자 {p.proposerName}</p>
                <PosterArt category={p.category} title={p.title} />
              </header>
              <aside className="detail-aside">
                <StatusPanel p={p} user={user} reload={r.reload} />
                {steps.length > 0 && (
                  <section className="panel timeline-panel">
                    <h2>진행 단계</h2>
                    <ol className="timeline">
                      {steps.map(({ label, state, note }) => (
                        <li
                          key={label}
                          className={state === "done" ? "done" : undefined}
                          aria-current={state === "current" ? "step" : undefined}
                        >
                          {label}
                          {state === "done" && <span className="visually-hidden"> 완료</span>}
                          {note && <small>{note}</small>}
                        </li>
                      ))}
                    </ol>
                  </section>
                )}
              </aside>
              <article className="panel detail-main">
                <dl className="facts">
                  {[
                    ["수업 대상", gradeLabel(p.targetGrades)],
                    ["희망 정원", `${p.capacity || 20}명`],
                    ["희망 강사", instructorTypeLabel[p.instructorType] ?? "미정"],
                    ["수업 시기", "학기 중 방과후"],
                  ].map(([term, value]) => (
                    <div key={term}>
                      <dt>{term}</dt>
                      <dd>{value}</dd>
                    </div>
                  ))}
                </dl>
                <h2>제안 사유</h2>
                <p className="preline">{p.description}</p>
                {p.activityPlan && (
                  <>
                    <h2>활동 계획</h2>
                    <p className="preline">{p.activityPlan}</p>
                  </>
                )}
                {recommendedTeacher && (
                  <>
                    <h2>추천하는 선생님</h2>
                    <p>{recommendedTeacher}</p>
                  </>
                )}
                {reference && (
                  <>
                    <h2>참고 링크</h2>
                    <a className="text-link" href={reference} target="_blank" rel="noopener noreferrer">
                      {new URL(reference).host} 새 창으로 열기
                    </a>
                  </>
                )}
              </article>
            </div>
          </section>
        );
      }}
    </Resource>
  );
}

// 주소로 바로 열었을 때, 개설된 수업은 제안 목록에 없으므로 개설 수업 목록으로 돌아갑니다.
function BackFromDetail({ p, teacher }) {
  if (isConfirmedCourse(p)) return <BackToPrevious to="/courses">개설 확정 수업</BackToPrevious>;
  if (teacher) return <BackToPrevious to={`/teacher?id=${p.id}`}>제안 접수 · 일정 확정</BackToPrevious>;
  return <BackToPrevious to={lastListing}>수업 제안</BackToPrevious>;
}

const instructorTypeLabel = { INTERNAL: "교내 교사", EXTERNAL: "외부 강사", ANY: "무관" };

const closedMessages = {
  REVIEWING: "학교에서 제안을 검토하고 있어요.",
  REJECTED: "이번에는 열리지 않아요.",
  BELOW_THRESHOLD: "관심 인원이 모자라 열리지 않았어요.",
  ON_HOLD: "학교에서 검토를 잠시 미뤘어요.",
  CLOSED: "폐강된 수업이에요.",
};

// 상세 오른쪽 위. 지금 상태와 그 상태에서 할 수 있는 일을 보여 줍니다.
function StatusPanel({ p, user, reload }) {
  const student = user.role === "STUDENT";
  const own = isProposalOwner(p, user);
  const teacherVote = isTeacherVote(p);
  const inGrade = p.targetGrades?.includes(user.grade);
  const voting = p.status === "VOTING" || (p.status === "REVIEWING" && teacherVote);
  const voteOpen = p.status === "VOTING" && Date.parse(p.voteDeadline) > Date.now();
  const awaitingAccept = p.status === "SUBMITTED" || p.awaitingTeacher;
  const confirmed = isConfirmedCourse(p);
  const enrollmentOpen = isEnrollmentOpen(enrollmentWindow);
  const goal = !p.awaitingTeacher && p.threshold > 0 ? p.threshold : null;
  return (
    <section className="panel stack status-panel">
      <div className="mini-heading">
        <h2><Tag p={p} /></h2>
        {own && <span className="own-label">내 제안</span>}
      </div>

      {p.status === "SURVEYING" && (
        <div>
          <p className="demand">
            <strong>{p.interestCount}</strong>명이 관심 있어요
          </p>
          {goal && <p className="demand-goal">개설 목표 {goal}명</p>}
          {goal && <Progress value={p.interestCount} max={goal} />}
          {!p.awaitingTeacher && p.surveyDeadline && (
            <p className="muted">{date(p.surveyDeadline)} 마감</p>
          )}
        </div>
      )}
      {awaitingAccept && (
        <p>선생님이 제안을 맡으면 대상 학년의 일정 투표가 시작돼요.</p>
      )}
      {p.status === "SURVEYING" && student && !own && (
        <Interest p={p} user={user} reload={reload} />
      )}
      {awaitingAccept && !student && (
        <Link className="button block" to={`/teacher?id=${p.id}`}>제안 접수 화면에서 맡기</Link>
      )}

      {voting && (
        <>
          <p>
            {voteOpen
              ? `${date(p.voteDeadline)}까지 투표할 수 있어요.`
              : `투표가 끝났어요. ${teacherVote ? "담당 선생님이" : "학교에서"} 수업 시간을 확정해요.`}
          </p>
          {student && voteOpen && (
            inGrade ? (
              <VoteLink id={p.id} teacherVote={teacherVote} />
            ) : (
              <p className="muted">{gradeLabel(p.targetGrades)} 학생만 투표할 수 있어요.</p>
            )
          )}
        </>
      )}

      {confirmed && (
        <>
          <div>
            <p className="course-time">{timeLabel(p.courseTime) || "시간 미정"}</p>
            {p.instructorName && <p className="muted">{p.instructorName} 선생님</p>}
          </div>
          {student && (
            <Link className={`button block ${enrollmentOpen ? "" : "quiet"}`} to={`/enrollments?course=${p.id}`}>
              {enrollmentOpen ? "시간표에서 신청하기" : "시간표에서 이 수업 보기"}
            </Link>
          )}
        </>
      )}
      {(voting || (confirmed && teacherVote)) && (
        <Link className="text-link" to={`/proposals/${p.id}/result`}>투표 결과 보기</Link>
      )}

      {p.status === "DRAFT" && (
        own ? <SubmitProposal proposal={p} reload={reload} /> : <p>아직 제출하지 않은 제안이에요.</p>
      )}
      {!voting && closedMessages[p.status] && (
        <div>
          <p>{closedMessages[p.status]}</p>
          {p.reviewReason && <p className="muted">{p.reviewReason}</p>}
        </div>
      )}
      <ProposalOwnerActions proposal={p} user={user} />
    </section>
  );
}

function VoteLink({ id, teacherVote }) {
  const vote = useResource(() => service.vote(id), [id]);
  if (!vote.data && !vote.error) return null;
  if (vote.data?.canVote === false) {
    return (
      <p className="muted">
        {teacherVote
          ? "지금은 투표에 참여할 수 없어요."
          : "수요조사에서 신청하겠다고 답한 학생만 투표할 수 있어요."}
      </p>
    );
  }
  const voted = vote.data && hasVoted(vote.data);
  return (
    <>
      {voted && <SavedLabel>일정 투표에 응답했어요</SavedLabel>}
      <Link className={`button block ${voted ? "quiet" : ""}`} to={`/proposals/${id}/vote`}>
        {voted ? "응답 수정하기" : "일정 투표하기"}
      </Link>
    </>
  );
}

function SavedLabel({ children }) {
  return (
    <p className="saved-label">
      <Icon name="done" />
      <span>{children}</span>
    </p>
  );
}

function SubmitProposal({ proposal, reload }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      await service.submitProposal(proposal.id);
      reload();
    } catch (error) {
      setError(error);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <button type="button" className="block" disabled={busy} onClick={submit}>
        {busy ? "제출 중…" : "선생님에게 제출하기"}
      </button>
      {error && <ErrorBox error={error} />}
    </div>
  );
}

const intents = [
  [1, "개설되면 반드시 신청"],
  [2, "시간이 맞으면 신청"],
  [3, "관심만 있어요"],
];

function Interest({ p, user, reload }) {
  const [open, setOpen] = useState(false);
  if (!p.targetGrades.includes(user.grade)) {
    return <p className="muted">{gradeLabel(p.targetGrades)} 학생만 관심을 표시할 수 있어요.</p>;
  }
  if (!p.awaitingTeacher && !(Date.parse(p.surveyDeadline) > Date.now())) {
    return <p className="muted">수요조사가 끝났어요.</p>;
  }
  const intent = intents.find(([level]) => level === p.myInterest?.intentLevel)?.[1];
  return (
    <>
      <div role="status">
        {p.myInterest && <SavedLabel>관심을 표시했어요{intent && <small>{intent}</small>}</SavedLabel>}
      </div>
      <div>
        <button
          type="button"
          className={`block ${p.myInterest ? "quiet" : ""}`}
          onClick={() => setOpen(true)}
        >
          {p.myInterest ? "관심 표시 수정하기" : "관심 표시하기"}
        </button>
        <p className="under-button">
          {p.awaitingTeacher ? "일정 투표가 열리기 전까지" : "마감 전까지"} 바꿀 수 있어요.
        </p>
      </div>
      <Dialog open={open} onClose={() => setOpen(false)} title="얼마나 듣고 싶나요?">
        <InterestForm
          p={p}
          close={() => setOpen(false)}
          onSaved={() => {
            setOpen(false);
            reload();
          }}
        />
      </Dialog>
    </>
  );
}

function InterestForm({ p, close, onSaved }) {
  const [intent, setIntent] = useState(p.myInterest?.intentLevel || 0);
  const [comment, setComment] = useState(p.myInterest?.comment || "");
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  async function act(request) {
    setBusy(true);
    setError(null);
    try {
      await request();
      onSaved();
    } catch (error) {
      setError(error);
      setBusy(false);
    }
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        act(() => service.interest(p.id, { intentLevel: intent, comment }));
      }}
    >
      <fieldset className="stack" disabled={busy}>
        <div className="options" role="radiogroup" aria-label="참여 의향">
          {intents.map(([level, label]) => (
            <label className="option" key={level}>
              <input
                required
                type="radio"
                name="intent"
                checked={intent === level}
                onChange={() => setIntent(level)}
              />
              {label}
            </label>
          ))}
        </div>
        <label className="field">
          의견 (선택)
          <textarea
            maxLength={1000}
            value={comment}
            onChange={(event) => setComment(event.target.value)}
            placeholder="바라는 점이 있다면 적어 주세요"
          />
        </label>
        {error && <ErrorBox error={error} />}
        <div className="form-actions">
          {p.myInterest && (
            <button
              type="button"
              className="danger"
              onClick={() => act(() => service.cancelInterest(p.id))}
            >
              관심 취소
            </button>
          )}
          <button type="button" className="quiet" onClick={close}>닫기</button>
          <button disabled={!intent}>{busy ? "저장 중…" : "저장하기"}</button>
        </div>
      </fieldset>
    </form>
  );
}

export function NewProposal() {
  useTitle("새 수업 제안");
  const [round, setRound] = useState(0);
  return <ProposalForm key={round} restarted={round > 0} onRestart={() => setRound(round + 1)} />;
}

export function EditProposal() {
  useTitle("수업 제안 수정");
  const { id } = useParams();
  const { user } = useContext(Auth);
  const proposal = useResource(() => service.detail(id), [id]);
  return (
    <Resource resource={proposal}>
      {(p) => canEditProposal(p, user) ? (
        <ProposalForm key={p.id} proposal={p} />
      ) : (
        <Notice
          art="lock"
          category="IT"
          title="지금은 수정할 수 없어요"
          actions={<Link className="button" to={`/proposals/${id}`}>제안 상세로</Link>}
        >
          제안한 학생이 일정 투표가 열리기 전까지만 수정할 수 있어요.
        </Notice>
      )}
    </Resource>
  );
}

const capacityRange = [5, 40];

function CapacityField({ value, onChange }) {
  const id = useId();
  const [min, max] = capacityRange;
  function step(amount) {
    onChange(String(Math.min(max, Math.max(min, (Number(value) || 20) + amount))));
  }
  return (
    <div className="field">
      <label htmlFor={id}>
        희망 정원 <span className="muted">({min}~{max}명)</span>
      </label>
      <div className="stepper">
        <button
          type="button"
          className="icon-button"
          aria-label="정원 줄이기"
          disabled={Number(value) <= min}
          onClick={() => step(-1)}
        >
          <Icon name="minus" />
        </button>
        <input
          id={id}
          type="number"
          required
          min={min}
          max={max}
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
        <button
          type="button"
          className="icon-button"
          aria-label="정원 늘리기"
          disabled={Number(value) >= max}
          onClick={() => step(1)}
        >
          <Icon name="plus" />
        </button>
      </div>
    </div>
  );
}

// 글자를 칠 때마다 그림이 바뀌지 않도록, 잠깐 멈췄을 때의 수업명으로 고릅니다.
function useSettled(value, delay = 400) {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return settled;
}

// 최소 글자 수를 채웠는지 쓰는 동안 보여 줍니다. 앞뒤 빈칸은 서버에서도 빼고 셉니다.
function LongText({ label, min, max, defaultValue, ...props }) {
  const [length, setLength] = useState((defaultValue ?? "").trim().length);
  return (
    <label className="field">
      {label}
      <textarea
        {...props}
        defaultValue={defaultValue}
        minLength={min || undefined}
        maxLength={max}
        onChange={(event) => {
          setLength(event.target.value.trim().length);
          event.target.setCustomValidity("");
        }}
      />
      <span className={length > 0 && length < min ? "text-length short" : "text-length"}>
        {length < min ? `${min}자 이상 써 주세요 · ${length}/${min}자` : `${length}/${max}자`}
      </span>
    </label>
  );
}

function ProposalForm({ proposal, restarted, onRestart }) {
  const navigate = useNavigate();
  const { user } = useContext(Auth);
  const form = useRef(null);
  const [draft] = useState(() => (proposal ? null : drafts.read(user.id)));
  const initial = proposal ?? { ...blankDraft, ...draft };
  const categoryLabel = useId();
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [title, setTitle] = useState(initial?.title ?? "");
  const [category, setCategory] = useState(initial?.category ?? "IT");
  const [grades, setGrades] = useState(initial?.targetGrades ?? [1, 2]);
  const [capacity, setCapacity] = useState(String(initial?.capacity ?? 20));
  const [instructorType, setInstructor] = useState(initial?.instructorType ?? "INTERNAL");
  const [similar, setSimilar] = useState(null);
  const [continueNew, setContinueNew] = useState(false);
  const settledTitle = useSettled(title.trim());

  function saveDraft() {
    if (proposal || !form.current) return;
    const f = new FormData(form.current);
    drafts.write(user.id, {
      ...Object.fromEntries(
        ["title", "description", "activityPlan", "instructorName", "referenceUrl"].map((name) => [name, f.get(name)]),
      ),
      category,
      targetGrades: grades,
      capacity,
      instructorType,
    });
  }
  useEffect(saveDraft, [category, grades, capacity, instructorType]);

  async function submit(e) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    if (!grades.length) {
      setError(new Error("대상 학년을 하나 이상 선택해 주세요."));
      return;
    }
    // 빈칸으로 채운 글은 브라우저가 거르지 못합니다.
    for (const name of ["description", "activityPlan"]) {
      const area = e.currentTarget.elements[name];
      const min = Math.max(area.minLength, 0);
      if (area.value.trim().length < min) {
        area.setCustomValidity(`${min}자 이상 써 주세요.`);
        area.reportValidity();
        return;
      }
    }
    setBusy(true);
    setError(null);
    try {
      const fields = {
        title: f.get("title").trim(),
        description: f.get("description").trim(),
        activityPlan: f.get("activityPlan").trim(),
        category,
        targetGrades: grades,
        capacity: Number(capacity),
        instructorType,
        instructorName: f.get("instructorName"),
        referenceUrl: f.get("referenceUrl"),
      };
      const p = proposal
        ? await service.updateProposal(proposal.id, {
            ...fields,
            semesterId: proposal.semesterId,
            equipment: proposal.equipment,
            referenceLinks: proposal.referenceLinks,
          })
        : await service.create({ ...fields, publishForSurvey: true, continueNew });
      if (!proposal) drafts.clear(user.id);
      navigate(`/proposals/${p.id}`);
    } catch (e) {
      // 비슷한 제안이 있으면 서버가 한 번 멈춥니다. 목록을 보여 주고 그래도 올릴지 묻습니다.
      if (e.code === "SIMILAR_PROPOSALS_FOUND") {
        setSimilar(e.details);
        setContinueNew(true);
        setError(new Error("비슷한 제안이 있어요. 수업명 아래에서 확인하고, 그래도 다르면 한 번 더 눌러 주세요."));
      } else setError(e);
    } finally {
      setBusy(false);
    }
  }
  async function check(e) {
    const title = e.target.value.trim();
    if (title.length < 2) {
      setSimilar(null);
      return;
    }
    try {
      setSimilar(await service.similar({ title }));
    } catch (e) {
      setError(e);
    }
  }
  return (
    <section className="proposal-editor">
      <div className="page-heading">
        <div>
          <h1>{proposal ? "수업 제안 수정" : "새 수업 제안"}</h1>
          <p className="subtitle">
            {proposal ? "일정 투표가 열리기 전까지 수정할 수 있어요." : "제안을 올리면 바로 수요조사가 시작돼요."}
          </p>
        </div>
      </div>
      {draft && (
        <div className="success draft-note">
          <span role="status">쓰던 내용을 불러왔어요.</span>
          <ConfirmButton
            className="link-button"
            label="지우고 새로 쓰기"
            title="쓰던 내용을 지울까요?"
            text="지금까지 쓴 내용이 모두 사라지고 되돌릴 수 없어요."
            confirmLabel="지우기"
            busyLabel="지우는 중…"
            onConfirm={() => {
              drafts.clear(user.id);
              onRestart();
            }}
          />
        </div>
      )}
      <form className="editor-layout" ref={form} onSubmit={submit} onInput={saveDraft}>
        <div className="editor-main">
          <section className="panel stack">
            <h2>기본 정보</h2>
            <label className="field">
              수업명 <span className="required">*</span>
              <input
                aria-label="수업명"
                name="title"
                autoFocus={restarted}
                required
                minLength={2}
                maxLength={30}
                placeholder="예: 디스코드 봇 만들기 실습"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  setContinueNew(false);
                }}
                onBlur={proposal ? undefined : check}
              />
            </label>
            {similar?.items?.length > 0 && (
              <div className="warning" role="status">
                <b>비슷한 제안이 이미 있어요</b>
                <ul>
                  {similar.items.map((p) => (
                    <li key={p.id}>
                      <Link className="text-link" to={`/proposals/${p.id}`}>{p.title}</Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <div className="field">
              <span id={categoryLabel}>분류</span>
              <CategoryChips
                labelledBy={categoryLabel}
                options={Object.entries(categories)}
                value={category}
                onChange={setCategory}
              />
            </div>
            <div className="form-row">
              <fieldset className="field">
                <legend>
                  대상 학년 <span className="required">*</span>
                </legend>
                <div className="grade-options">
                  {[1, 2, 3].map((n) => (
                    <label className="choice" key={n}>
                      <input
                        type="checkbox"
                        checked={grades.includes(n)}
                        onChange={(e) =>
                          setGrades(
                            e.target.checked
                              ? [...grades, n]
                              : grades.filter((v) => v !== n),
                          )
                        }
                      />
                      {n}학년
                    </label>
                  ))}
                </div>
              </fieldset>
              <CapacityField value={capacity} onChange={setCapacity} />
            </div>
          </section>
          <section className="panel stack">
            <h2>수업 내용</h2>
            <LongText
              label={<>제안 사유 <span className="required">*</span></>}
              aria-label="제안 사유"
              name="description"
              defaultValue={initial?.description}
              required
              min={demoMode ? 10 : 30}
              max={500}
              placeholder="배우고 싶은 내용과 이유를 적어 주세요"
            />
            <LongText
              label={<>활동 계획 {demoMode ? "(선택)" : <span className="required">*</span>}</>}
              aria-label="활동 계획"
              name="activityPlan"
              defaultValue={initial?.activityPlan}
              required={!demoMode}
              min={demoMode ? 0 : 30}
              max={1000}
              placeholder="예: 1~3주차 기초 문법, 4~6주차 미니 프로젝트"
            />
          </section>
          <section className="panel stack">
            <h2>강사 추천</h2>
            <fieldset className="field">
              <legend>희망 강사 유형</legend>
              <div className="segmented">
                {[
                  ["INTERNAL", "교내 교사"],
                  ["EXTERNAL", "외부 강사"],
                  ["ANY", "무관"],
                ].map(([v, t]) => (
                  <label key={v}>
                    <input
                      type="radio"
                      name="instructorType"
                      checked={instructorType === v}
                      onChange={() => setInstructor(v)}
                    />
                    {t}
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="form-row">
              <label className="field">
                추천하는 선생님 (선택)
                <input
                  name="instructorName"
                  defaultValue={initial?.recommendedTeacher ?? initial?.instructorName}
                  maxLength={100}
                  placeholder="예: 정보 교과 선생님"
                />
              </label>
              <label className="field">
                참고 링크 (선택)
                <input name="referenceUrl" type="url" defaultValue={initial?.referenceUrl} placeholder="https://" />
              </label>
            </div>
          </section>
        </div>
        <aside>
          <section className="poster-preview" aria-label="포스터 미리보기">
            <Poster
              p={{ title: title.trim(), category, targetGrades: grades }}
              art={posterArt(category, settledTitle)}
              placeholder="수업명을 적으면 여기에 나와요"
            />
            <p>이 포스터로 목록에 올라가요. 색은 분류, 그림은 수업명에 맞춰 정해져요.</p>
          </section>
          <section className="editor-actions">
            {error && <ErrorBox error={error} />}
            <button className="block" disabled={busy}>
              {proposal ? (busy ? "저장 중…" : "변경사항 저장하기") : (busy ? "올리는 중…" : continueNew ? "그래도 새로 올리기" : "제안 올리기")}
            </button>
            <Link className="button quiet block" to={proposal ? `/proposals/${proposal.id}` : lastListing}>
              {proposal ? "취소" : "나가기"}
            </Link>
          </section>
        </aside>
      </form>
    </section>
  );
}

async function loadVotableProposals() {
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

function Votes({ votes }) {
  const [retried, setRetried] = useState({});
  const [busy, setBusy] = useState(null);
  const rows = votes.map((row) => (row.error && retried[row.proposal.id]) || row);
  const pending = rows.filter(({ voted }) => voted === false);
  const answered = rows.filter(({ voted }) => voted);
  const failed = rows.filter(({ error }) => error);

  async function retry(proposal) {
    setBusy(proposal.id);
    const result = await loadVoted(proposal.id);
    setRetried((previous) => ({ ...previous, [proposal.id]: { proposal, ...result } }));
    setBusy(null);
  }
  return (
    <>
      <section className="panel">
        <h2>일정 투표할 수업 <small>{pending.length}건</small></h2>
        {pending.map(({ proposal }) => <VoteRow key={proposal.id} proposal={proposal} />)}
        {!pending.length && !failed.length && (
          <p className="panel-empty">
            {answered.length
              ? "진행 중인 투표에 모두 응답했어요."
              : "지금 진행 중인 일정 투표가 없어요."}
          </p>
        )}
        {failed.map(({ proposal, error }) => (
          <div className="activity-row" key={proposal.id}>
            <Thumb p={proposal} />
            <div>
              <h3><Link to={`/proposals/${proposal.id}`}>{proposal.title}</Link></h3>
              <small className="row-error" role="alert">내 응답을 불러오지 못했어요. {error.message}</small>
            </div>
            <button
              type="button"
              className="quiet"
              aria-label={`${proposal.title} 다시 시도`}
              disabled={busy !== null}
              onClick={() => retry(proposal)}
            >
              {busy === proposal.id ? "확인 중…" : "다시 시도"}
            </button>
          </div>
        ))}
      </section>
      {answered.length > 0 && (
        <section className="panel">
          <h2>응답한 투표 <small>{answered.length}건</small></h2>
          {answered.map(({ proposal }) => <VoteRow key={proposal.id} proposal={proposal} voted />)}
        </section>
      )}
    </>
  );
}

function VoteRow({ proposal, voted = false }) {
  return (
    <div className="activity-row">
      <Thumb p={proposal} />
      <div>
        <h3><Link to={`/proposals/${proposal.id}`}>{proposal.title}</Link></h3>
        {proposal.voteDeadline && (
          <small>
            {date(proposal.voteDeadline)}{voted ? "까지 수정할 수 있어요" : " 마감"}
          </small>
        )}
      </div>
      <Link className={`button ${voted ? "quiet" : ""}`} to={`/proposals/${proposal.id}/vote`}>
        {voted ? "응답 수정" : "투표하기"}
      </Link>
    </div>
  );
}

function ActivityGroup({ title, items, empty }) {
  return (
    <section className="panel">
      <h2>{title} <small>{items.length}건</small></h2>
      {items.length ? (
        items.map((p) => (
          <Link className="activity-row" to={`/proposals/${p.id}`} key={p.id}>
            <Thumb p={p} />
            <div>
              <h3>{p.title}</h3>
              <small>{posterMeta(p)}</small>
            </div>
            <Tag p={p} />
          </Link>
        ))
      ) : (
        <p className="panel-empty">{empty}</p>
      )}
    </section>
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
  return groupByDay(
    mine.map((enrollment) => {
      const course = courses.find(({ id }) => id === enrollment.proposalId);
      return {
        ...course,
        ...enrollment,
        courseTime: enrollment.courseTime ?? course?.courseTime,
        stateLabel: enrollmentLabel(enrollment),
        state: enrollmentState(enrollment),
      };
    }),
  );
}

export function My() {
  useTitle("내 활동");
  const { user } = useContext(Auth);
  const votes = useResource(loadVotableProposals);
  const r = useResource(() =>
    Promise.all([service.myInterests(), service.myProposals()]),
  );
  const timetable = useResource(loadMyTimetable);
  return (
    <section>
      <div className="page-heading">
        <div>
          <h1>내 활동</h1>
          <p className="subtitle">
            {user.name}
            {user.grade && ` · ${user.grade}학년${user.classNumber ? ` ${user.classNumber}반` : ""}`}
          </p>
        </div>
      </div>
      <div className="activity-layout">
        <div>
          <Resource resource={votes}>
            {(items) => <Votes votes={items} />}
          </Resource>
          <Resource resource={r}>
            {([interests, proposals]) => (
              <>
                <ActivityGroup
                  title="관심 표시한 수업"
                  items={interests.items}
                  empty="목록에서 듣고 싶은 수업에 관심을 표시해 보세요."
                />
                <ActivityGroup
                  title="내 제안"
                  items={proposals.items}
                  empty="아직 제안한 수업이 없어요."
                />
              </>
            )}
          </Resource>
        </div>
        <aside>
          <section className="panel">
            <h2>신청한 수업</h2>
            <Resource resource={timetable}>
              {(days) => (
                <dl className="my-days">
                  {days.map(({ day, items }) => (
                    <div key={day ?? "undecided"}>
                      <dt>{day ? `${day}요일` : "요일 미정"}</dt>
                      <dd>
                        {items.length ? (
                          items.map((course) => (
                            <Link to={`/proposals/${course.proposalId}`} key={course.id}>
                              <Thumb p={course} />
                              <span>
                                {course.title}
                                <small className={`enroll-state ${course.state}`}>{course.stateLabel}</small>
                              </span>
                            </Link>
                          ))
                        ) : (
                          <span className="muted">비어 있어요</span>
                        )}
                      </dd>
                    </div>
                  ))}
                </dl>
              )}
            </Resource>
            <Link className="button quiet block" to="/enrollments">수강신청 시간표 보기</Link>
          </section>
        </aside>
      </div>
    </section>
  );
}

const guideSteps = [
  ["제안", "배우고 싶은 수업을 올리면 바로 수요조사가 시작돼요. 듣고 싶은 친구들이 관심을 표시해요.", "CAREER", "sheets"],
  ["선생님 접수", "학교 선생님이 제안을 맡고 투표할 요일과 마감 시각을 정해요.", "ETC", "stamp"],
  ["일정 투표", "대상 학년 학생이 후보 시간마다 가능, 조정 가능, 불가능 중 하나로 답해요.", "ARTS_PE", "marks"],
  ["개설\u00a0확정\u00a0· 수강신청", "투표가 끝나면 담당 선생님이 시간을 확정해요. 개설된 수업을 시간표에서 골라 신청해요.", "SUBJECT", "calendar"],
];

export function Guide() {
  useTitle("이용 안내");
  return (
    <section className="guide">
      <div className="page-heading">
        <div>
          <h1>이용 안내</h1>
          <p className="subtitle">제안 하나가 방과후 수업이 되기까지 네 단계를 거쳐요.</p>
        </div>
      </div>
      <ol>
        {guideSteps.map(([title, text, category, art], index) => (
          <li key={title}>
            <div className={`poster cat-${category}`}>
              <h2>{index + 1}. {title}</h2>
              <PosterArt name={art} />
            </div>
            <p>{text}</p>
          </li>
        ))}
      </ol>
      <Link className="button" to="/">수업 제안 둘러보기</Link>
    </section>
  );
}
