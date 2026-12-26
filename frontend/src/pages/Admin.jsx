import { useContext, useState } from "react";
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
  return (
    <section>
      <div className="page-heading">
        <div>
          <h1>가입 관리</h1>
          <p className="subtitle">인증번호를 나눠 주고, 가입을 신청한 사람을 확인해 승인하세요.</p>
        </div>
      </div>
      <div className="admin-layout">
        <PendingUsers />
        {/* 인증번호는 학교 관리자만 만들 수 있습니다. */}
        {user.role === "SUPER_ADMIN" && <SignupCodes />}
      </div>
    </section>
  );
}

function PendingUsers() {
  const users = useResource(() => service.pendingUsers());
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(null);
  const [rejecting, setRejecting] = useState(null);

  async function run(action, done) {
    setBusy(true);
    setError(null);
    setMessage("");
    try {
      await action();
      setMessage(done);
      setRejecting(null);
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
      users.reload();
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
                  onClick={() =>
                    // 서버는 한 번에 100명까지 받습니다.
                    run(
                      () => service.approveUsers(items.slice(0, 100).map(({ id }) => id)),
                      `${Math.min(items.length, 100)}명을 승인했어요.`,
                    )
                  }
                >
                  모두 승인
                </button>
              )}
            </div>
            <div role="status">{message && <p className="success">{message}</p>}</div>
            {error && !rejecting && <ErrorBox error={error} />}
            {items.length ? (
              <ul className="applicants">
                {items.map((person) => (
                  <li key={person.id}>
                    <div>
                      <h3>{person.name}</h3>
                      <p>
                        {person.role === "TEACHER"
                          ? "선생님"
                          : `${person.grade}학년 ${person.classNo}반 · 학번 ${person.studentNo}`}
                      </p>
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
                인증번호를 나눠 주면 가입 신청이 여기에 올라와요.
              </Notice>
            )}
          </>
        )}
      </Resource>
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
