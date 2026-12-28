import { useContext, useEffect, useState } from "react";
import { service } from "../lib/service";
import { Auth, Dialog, ErrorBox, Notice, Resource, date, useResource, useTitle } from "../ui";

const targets = [
  ["STUDENT", "학생 전체"],
  ["STUDENT-1", "1학년"],
  ["STUDENT-2", "2학년"],
  ["STUDENT-3", "3학년"],
  ["TEACHER", "선생님"],
];

export function Admin() {
  useTitle("가입 관리");
  const { user } = useContext(Auth);
  // 승인하면 대기 목록과 계정 목록이 함께 바뀝니다.
  const [changes, setChanges] = useState(0);
  return (
    <section>
      <div className="page-heading">
        <div>
          <h1>가입 관리</h1>
          <p className="subtitle">학생은 인증번호로 바로 가입하고, 선생님은 승인하면 로그인할 수 있어요.</p>
        </div>
      </div>
      <div className="admin-layout">
        <div className="admin-main">
          <PendingUsers onChange={() => setChanges((count) => count + 1)} />
          <Accounts changes={changes} />
        </div>
        {/* 인증번호는 학교 관리자만 만들 수 있습니다. */}
        {user.role === "SUPER_ADMIN" && <SignupCodes />}
      </div>
    </section>
  );
}

// 서버가 한 번에 승인하는 최대 인원
const batchSize = 100;

function PendingUsers({ onChange }) {
  const users = useResource(() => service.pendingUsers());
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(null);
  const [rejecting, setRejecting] = useState(null);
  const [approving, setApproving] = useState(null);

  async function run(action, done) {
    setBusy(true);
    setError(null);
    setMessage("");
    try {
      await action();
      setMessage(done);
      setRejecting(null);
      setApproving(null);
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
      users.reload();
      onChange();
    }
  }

  return (
    <section className="panel">
      <Resource resource={users}>
        {({ items }) => (
          <>
            <div className="admin-heading">
              <h2>승인 대기 <small>{items.length}명</small></h2>
              <button type="button" className="quiet small" onClick={users.reload}>새로고침</button>
              {items.length > 1 && (
                <button
                  type="button"
                  className="small"
                  disabled={busy}
                  onClick={() => {
                    setError(null);
                    setApproving({ people: items.slice(0, batchSize), left: Math.max(0, items.length - batchSize) });
                  }}
                >
                  {items.length > batchSize ? `${batchSize}명 승인` : "모두 승인"}
                </button>
              )}
            </div>
            <div role="status">{message && <p className="success">{message}</p>}</div>
            {error && !rejecting && !approving && <ErrorBox error={error} />}
            {items.length ? (
              <ul className="applicants">
                {items.map((person) => (
                  <li key={person.id}>
                    <div>
                      <h3>{person.name}</h3>
                      <p>{describe(person)}</p>
                      <small>아이디 {person.username} · {date(person.createdAt)} 신청</small>
                    </div>
                    <button
                      type="button"
                      className="quiet small"
                      aria-label={`${person.name} 거절`}
                      disabled={busy}
                      onClick={() => {
                        setError(null);
                        setRejecting(person);
                      }}
                    >
                      거절
                    </button>
                    <button
                      type="button"
                      className="small"
                      aria-label={`${person.name} 승인`}
                      disabled={busy}
                      onClick={() =>
                        run(() => service.approveUsers([person.id]), `${person.name}님을 승인했어요. 이제 로그인할 수 있어요.`)
                      }
                    >
                      승인
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <Notice as="h3" art="stamp" category="ETC" title="기다리는 신청이 없어요">
                선생님이 가입을 신청하면 여기에 올라와요.
              </Notice>
            )}
          </>
        )}
      </Resource>
      <Dialog
        open={approving !== null}
        onClose={() => setApproving(null)}
        title={`${approving?.people.length ?? 0}명의 가입을 승인할까요?`}
      >
        <p>
          {approving?.left > 0
            ? `한 번에 ${batchSize}명까지 승인할 수 있어요. 대기 중인 ${approving.people.length + approving.left}명 중 먼저 신청한 ${approving.people.length}명을 승인하고, ${approving.left}명은 대기 목록에 남아요.`
            : "승인하면 바로 로그인할 수 있어요. 모르는 사람이 없는지 확인해 주세요."}
        </p>
        <ul className="approval-list" tabIndex={0} aria-label="승인할 사람">
          {approving?.people.map((person) => (
            <li key={person.id}><b>{person.name}</b> {describe(person)} · {person.username}</li>
          ))}
        </ul>
        {error && <ErrorBox error={error} />}
        <div className="form-actions">
          <button type="button" className="quiet" onClick={() => setApproving(null)}>취소</button>
          <button
            type="button"
            disabled={busy}
            onClick={() =>
              run(
                () => service.approveUsers(approving.people.map(({ id }) => id)),
                `${approving.people.length}명을 승인했어요.${approving.left ? ` ${approving.left}명이 남았어요.` : ""}`,
              )
            }
          >
            {busy ? "승인 중…" : `${approving?.people.length ?? 0}명 승인하기`}
          </button>
        </div>
      </Dialog>
      <Dialog
        open={rejecting !== null}
        onClose={() => setRejecting(null)}
        title={`${rejecting?.name ?? ""}님의 가입을 거절할까요?`}
      >
        <form
          className="stack"
          onSubmit={(event) => {
            event.preventDefault();
            const reason = new FormData(event.currentTarget).get("reason").trim();
            run(() => service.rejectUser(rejecting.id, reason), `${rejecting.name}님의 신청을 거절했어요.`);
          }}
        >
          <label className="field">
            거절 사유
            <input name="reason" required maxLength={200} pattern=".*\S.*" placeholder="예: 학번이 명부와 달라요" />
          </label>
          <p className="muted">신청한 사람이 로그인하려고 할 때 이 사유가 보여요.</p>
          {error && <ErrorBox error={error} />}
          <div className="form-actions">
            <button type="button" className="quiet" onClick={() => setRejecting(null)}>취소</button>
            <button className="danger solid" disabled={busy}>거절하기</button>
          </div>
        </form>
      </Dialog>
    </section>
  );
}

function countAccounts(items) {
  const stopped = items.filter(({ status }) => status === "SUSPENDED").length;
  return `이용 중 ${items.length - stopped}명${stopped ? ` · 정지 ${stopped}명` : ""}`;
}

function Accounts({ changes }) {
  const [query, setQuery] = useState("");
  const accounts = useResource(() => service.accounts(query), [query]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(null);
  const [stopping, setStopping] = useState(null);
  useEffect(() => {
    if (changes) accounts.reload();
  }, [changes]);
  const [temporary, setTemporary] = useState(null);

  async function run(action, done) {
    setBusy(true);
    setError(null);
    setMessage("");
    try {
      await action();
      setMessage(done);
      setStopping(null);
      accounts.reload();
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="panel">
      <div className="admin-heading">
        <h2>계정 {accounts.data && <small>{countAccounts(accounts.data.items)}</small>}</h2>
        <form
          className="inline-input"
          role="search"
          onSubmit={(event) => {
            event.preventDefault();
            setQuery(new FormData(event.currentTarget).get("q").trim());
          }}
        >
          <input name="q" type="search" aria-label="계정 찾기" placeholder="이름, 아이디, 학번" />
          <button className="quiet">찾기</button>
        </form>
      </div>
      <div role="status">{message && <p className="success">{message}</p>}</div>
      {error && !stopping && <ErrorBox error={error} />}
      <Resource resource={accounts}>
        {({ items }) => items.length ? (
          <ul className="applicants">
            {items.map((person) => {
              const stopped = person.status === "SUSPENDED";
              return (
                <li key={person.id}>
                  <div>
                    <h3>{person.name}{stopped && <span className="stopped">정지됨</span>}</h3>
                    <p>{describe(person)}</p>
                    <small>아이디 {person.username} · {date(person.createdAt, true)} 가입</small>
                  </div>
                  <button
                    type="button"
                    className="quiet small"
                    aria-label={`${person.name} 비밀번호 재설정`}
                    disabled={busy}
                    onClick={() => {
                      setMessage("");
                      setTemporary({ person });
                    }}
                  >
                    비밀번호 재설정
                  </button>
                  <button
                    type="button"
                    className={stopped ? "quiet small" : "danger small"}
                    aria-label={`${person.name} ${stopped ? "정지 풀기" : "정지"}`}
                    disabled={busy}
                    onClick={() => {
                      if (stopped) {
                        run(() => service.setUserStatus(person.id, "ACTIVE", "정지 해제"), `${person.name}님의 정지를 풀었어요.`);
                      } else {
                        setError(null);
                        setStopping(person);
                      }
                    }}
                  >
                    {stopped ? "정지 풀기" : "정지"}
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="panel-empty">{query ? "찾는 계정이 없어요." : "아직 가입한 사람이 없어요."}</p>
        )}
      </Resource>
      <Dialog
        open={stopping !== null}
        onClose={() => setStopping(null)}
        title={`${stopping?.name ?? ""}님의 계정을 정지할까요?`}
      >
        <form
          className="stack"
          onSubmit={(event) => {
            event.preventDefault();
            const reason = new FormData(event.currentTarget).get("reason").trim();
            run(() => service.setUserStatus(stopping.id, "SUSPENDED", reason), `${stopping.name}님의 계정을 정지했어요.`);
          }}
        >
          <label className="field">
            정지 사유
            <input name="reason" required maxLength={200} pattern=".*\S.*" placeholder="예: 다른 학생의 학번으로 가입함" />
          </label>
          <p className="muted">바로 로그아웃되고 다시 로그인할 수 없어요. 나중에 풀 수 있어요.</p>
          {error && <ErrorBox error={error} />}
          <div className="form-actions">
            <button type="button" className="quiet" onClick={() => setStopping(null)}>취소</button>
            <button className="danger solid" disabled={busy}>정지하기</button>
          </div>
        </form>
      </Dialog>
      <PasswordDialog target={temporary?.person} onClose={() => setTemporary(null)} />
    </section>
  );
}

function PasswordDialog({ target, onClose }) {
  const [password, setPassword] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  function close() {
    setPassword(null);
    setError(null);
    onClose();
  }
  async function reset() {
    setBusy(true);
    setError(null);
    try {
      setPassword((await service.resetPassword(target.id)).temporaryPassword);
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dialog open={Boolean(target)} onClose={close} title={`${target?.name ?? ""}님의 비밀번호 재설정`}>
      {password ? (
        <>
          <p>이 임시 비밀번호를 본인에게만 알려 주세요. 창을 닫으면 다시 볼 수 없어요.</p>
          <p className="temporary-password">{password}</p>
        </>
      ) : (
        <p>지금 비밀번호는 못 쓰게 되고 임시 비밀번호가 나와요. 본인이 로그인하면 새 비밀번호를 정해요.</p>
      )}
      {error && <ErrorBox error={error} />}
      <div className="form-actions">
        <button type="button" className="quiet" onClick={close}>{password ? "닫기" : "취소"}</button>
        {!password && (
          <button type="button" disabled={busy} onClick={reset}>임시 비밀번호 만들기</button>
        )}
      </div>
    </Dialog>
  );
}

function describe(person) {
  return person.role === "TEACHER"
    ? "선생님"
    : `${person.grade}학년 ${person.classNo}반 · 학번 ${person.studentNo}`;
}

function codeTarget({ targetRole, targetGrade }) {
  return targetRole === "TEACHER" ? "선생님" : targetGrade ? `${targetGrade}학년` : "학생 전체";
}

function SignupCodes() {
  const codes = useResource(() => service.signupCodes());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  async function run(action) {
    setBusy(true);
    setError(null);
    try {
      await action();
      codes.reload();
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  }
  function create(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const [targetRole, grade] = form.get("target").split("-");
    run(() =>
      service.createSignupCode({
        targetRole,
        targetGrade: grade ? Number(grade) : null,
        maxUses: Number(form.get("maxUses")),
        expiresAt: new Date(Date.now() + Number(form.get("days")) * 86_400_000).toISOString(),
      }),
    );
  }

  return (
    <aside className="panel stack">
      <h2>가입 인증번호</h2>
      <form className="stack" onSubmit={create}>
        <label className="field">
          받을 사람
          <select name="target">
            {targets.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <div className="code-options">
          <label className="field">
            인원
            <input name="maxUses" type="number" required min={1} max={10000} defaultValue={30} />
          </label>
          <label className="field">
            기간
            <select name="days" defaultValue="7">
              <option value="1">1일</option>
              <option value="7">7일</option>
              <option value="30">30일</option>
            </select>
          </label>
        </div>
        <button className="block" disabled={busy}>인증번호 만들기</button>
      </form>
      {error && <ErrorBox error={error} />}
      <Resource resource={codes}>
        {({ items }) => {
          const usable = items.filter(
            (code) =>
              code.isActive && code.usedCount < code.maxUses && new Date(code.expiresAt) > new Date(),
          );
          return usable.length ? (
            <ul className="signup-codes">
              {usable.map((code) => (
                <li key={code.id} className={code.targetRole === "TEACHER" ? "cat-SUBJECT" : "cat-IT"}>
                  <span>{codeTarget(code)}</span>
                  <b>{code.code}</b>
                  <small>{code.usedCount}/{code.maxUses}명 가입 · {date(code.expiresAt)}까지</small>
                  <button
                    type="button"
                    aria-label={`${codeTarget(code)} 인증번호 ${code.code} 그만 쓰기`}
                    disabled={busy}
                    onClick={() => run(() => service.revokeSignupCode(code.id))}
                  >
                    그만 쓰기
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="panel-empty">쓸 수 있는 인증번호가 없어요.</p>
          );
        }}
      </Resource>
    </aside>
  );
}
