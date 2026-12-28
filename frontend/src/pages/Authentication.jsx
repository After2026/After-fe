import { useState, useContext, useEffect, useRef } from "react";
import { Link, useLocation } from "react-router-dom";
import { service, demoMode } from "../lib/service";
import { stepNames } from "../lib/progress";
import { Auth, Logo, ErrorBox, Icon, useTitle } from "../ui";
import WeekTimetable from "../WeekTimetable";
import PosterWall from "../PosterWall";
import PixelIcon from "../PixelIcon";
import { DocumentButton } from "./Terms";

const stepDetails = [
  ["듣고 싶은 수업을 올리고 관심을 모아요.", "paper"],
  ["선생님이 제안을 맡고 투표를 열어요.", "check"],
  ["대상 학년이 가능한 시간에 투표해요.", "ballot"],
  ["선생님이 투표 결과를 보고 수업 시간을 정해요.", "calendar"],
  ["학교가 정한 신청일에 시간표에서 골라 신청해요.", "cursor"],
];

function AfterSteps({ pictured = false }) {
  return (
    <ol className={pictured ? "after-steps pictured" : "after-steps"}>
      {stepDetails.map(([description, icon], index) => (
        <li key={icon}>
          {pictured && <PixelIcon name={icon} />}
          <b>{stepNames[index]}</b>
          <span>{description}</span>
        </li>
      ))}
    </ol>
  );
}

// 체험판에서는 로그인할 수 없어서 체험을 앞에 둡니다. 로그인은 머리말에 있습니다.
function WelcomeActions() {
  const { switchDemo } = useContext(Auth);
  return (
    <div className="welcome-actions">
      {demoMode ? (
        <>
          <button type="button" className="button" onClick={() => switchDemo("STUDENT")}>학생으로 체험하기</button>
          <button type="button" className="quiet" onClick={() => switchDemo("TEACHER")}>선생님으로 체험하기</button>
        </>
      ) : (
        <>
          <Link className="button" to="/login">로그인하기</Link>
          <Link className="button quiet" to="/guide">이용 안내 보기</Link>
        </>
      )}
    </div>
  );
}

export function Welcome() {
  useTitle();
  return (
    <section className="welcome-page">
      <div className="welcome-hero">
        <div className="welcome-copy">
          <h1>
            듣고 싶은 방과후,
            <br />
            직접 제안해서 열어요
          </h1>
          <p>
            수업을 제안하고 친구들과 가능한 시간에 투표하세요. 개설된 수업은
            학교가 정한 신청일에 신청할 수 있어요.
          </p>
          <WelcomeActions />
        </div>
        <PosterWall />
      </div>
      <div className="welcome-flow">
        <section>
          <h2>제안이 수업이 되기까지</h2>
          <AfterSteps pictured />
        </section>
        <WeekTimetable />
      </div>
      <section className="welcome-end">
        <div>
          <h2>어떤 수업을 듣고 싶나요?</h2>
          <WelcomeActions />
        </div>
        <PixelIcon name="cursor" />
      </section>
    </section>
  );
}

export function Login() {
  useTitle("로그인");
  const { enter, expired, switchDemo } = useContext(Auth);
  const { state } = useLocation();
  const destination = state?.from || "/";
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [visible, setVisible] = useState(false);
  const [recovery, setRecovery] = useState(false);
  const [temporary, setTemporary] = useState(null);
  async function submit(e) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    setError(null);
    try {
      const account = {
        username: f.get("username"),
        password: f.get("password"),
        rememberMe: f.has("rememberMe"),
      };
      const result = await service.login(account);
      if (result?.mustChangePassword) {
        setTemporary(account);
        return;
      }
      enter(await service.me(), destination);
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="login-layout">
      <section className="login-story">
        <Logo />
        <div>
          <h1>
            듣고 싶은 수업,
            <br />
            이제 직접 열어요
          </h1>
          <AfterSteps />
        </div>
        <PosterWall count={3} />
      </section>
      <section className="login-form">
        {temporary ? (
          <NewPassword
            account={temporary}
            onDone={async () => enter(await service.me(), destination)}
          />
        ) : demoMode ? (
          <div className="demo-choice">
            <h2>가입 없이 둘러보기</h2>
            <p>
              {state?.from
                ? "역할을 고르면 보려던 화면으로 바로 가요."
                : "지금은 예시 데이터로 써 보는 체험판이에요."}
            </p>
            <button type="button" onClick={() => switchDemo("STUDENT")}>학생으로 체험하기</button>
            <button type="button" className="quiet" onClick={() => switchDemo("TEACHER")}>선생님으로 체험하기</button>
            <p className="muted">
              체험판에서는 로그인과 가입을 할 수 없어요. 학교에서 정식으로 열면 이 자리에서 로그인해요.
            </p>
          </div>
        ) : <div>
          <h2>로그인</h2>
          {expired && (
            <p className="warning" role="status">
              로그인이 풀렸어요. 다시 로그인하면 보던 화면으로 돌아가요.
            </p>
          )}
          <form className="stack" onSubmit={submit}>
            <label className="field">
              아이디
              <input
                name="username"
                autoComplete="username"
                autoCapitalize="none"
                defaultValue={state?.username}
                required
                placeholder="아이디 입력"
              />
            </label>
            <div className="field">
              <label htmlFor="login-password">비밀번호</label>
              <div className="password-input">
                <input
                  id="login-password"
                  name="password"
                  type={visible ? "text" : "password"}
                  autoComplete="current-password"
                  aria-invalid={error?.status === 401 || undefined}
                  autoFocus={Boolean(state?.username)}
                  required
                  placeholder="비밀번호 입력"
                />
                <button
                  type="button"
                  className="icon-button"
                  onClick={() => setVisible(!visible)}
                  aria-label={visible ? "비밀번호 숨기기" : "비밀번호 보기"}
                >
                  <Icon name={visible ? "eyeOff" : "eye"} size={20} />
                </button>
              </div>
            </div>
            {error && <ErrorBox error={error} />}
            <label className="choice">
              <input name="rememberMe" type="checkbox" />
              로그인 상태 유지
            </label>
            <button className="block" disabled={busy}>
              {busy ? "로그인 중…" : "로그인"}
            </button>
          </form>
          <div className="auth-links">
            <button
              type="button"
              className="link-button"
              aria-expanded={recovery}
              onClick={() => setRecovery(!recovery)}
            >
              비밀번호 찾기
            </button>
            <Link className="text-link" to="/signup">회원가입</Link>
          </div>
          <div role="status">
            {recovery && (
              <p className="muted">
                학교 관리자에게 말하면 임시 비밀번호를 받을 수 있어요.
              </p>
            )}
          </div>
        </div>}
      </section>
    </div>
  );
}

const signupSteps = {
  STUDENT: ["정보 입력 · 약관 동의", "바로 시작"],
  TEACHER: ["정보 입력 · 약관 동의", "학교 관리자 확인", "로그인"],
};

// 관리자가 준 임시 비밀번호로 로그인하면 새 비밀번호부터 정합니다.
function NewPassword({ account, onDone }) {
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  // 바꾸기에 성공한 비밀번호. 그 뒤 로그인만 실패하면 바꾸기는 다시 보내지 않고 로그인만 다시 합니다.
  const [changed, setChanged] = useState(null);
  async function signIn(password) {
    setBusy(true);
    setError(null);
    try {
      await service.login({ ...account, password });
      await onDone();
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  }
  async function submit(e) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const newPassword = f.get("password");
    if (newPassword !== f.get("confirm")) {
      setError(new Error("비밀번호가 서로 달라요. 다시 확인해 주세요."));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await service.changePassword({
        currentPassword: account.password,
        newPassword,
        passwordConfirm: newPassword,
      });
    } catch (e) {
      setError(e);
      setBusy(false);
      return;
    }
    setChanged(newPassword);
    await signIn(newPassword);
  }
  if (changed) {
    return (
      <div>
        <h2>비밀번호를 바꿨어요</h2>
        <div className="stack">
          <p role="status">
            {busy ? "새 비밀번호로 로그인하고 있어요." : "로그인만 하지 못했어요. 비밀번호를 다시 바꾸지 않아도 돼요."}
          </p>
          {error && <ErrorBox error={error} />}
          <button type="button" className="block" disabled={busy} onClick={() => signIn(changed)}>
            {busy ? "로그인 중…" : "새 비밀번호로 로그인"}
          </button>
        </div>
      </div>
    );
  }
  return (
    <div>
      <h2>새 비밀번호 정하기</h2>
      <form className="stack" onSubmit={submit}>
        <p className="muted">임시 비밀번호로 로그인했어요. 앞으로 쓸 비밀번호를 정해 주세요.</p>
        <p className="muted">영문, 숫자, 특수문자 중 두 가지 이상을 섞어 주세요. 1234, abcd처럼 이어지는 글자는 쓸 수 없어요.</p>
        <label className="field">
          새 비밀번호
          <input name="password" type="password" required minLength={8} autoFocus autoComplete="new-password" placeholder="8자 이상" />
        </label>
        <label className="field">
          새 비밀번호 확인
          <input name="confirm" type="password" required minLength={8} autoComplete="new-password" placeholder="한 번 더 입력" />
        </label>
        {error && <ErrorBox error={error} />}
        <button className="block" disabled={busy}>{busy ? "바꾸는 중…" : "바꾸고 시작하기"}</button>
      </form>
    </div>
  );
}

export function Signup() {
  useTitle("회원가입");
  const { enter } = useContext(Auth);
  const [error, setError] = useState(null);
  const [submitted, setSubmitted] = useState(false);
  const [joined, setJoined] = useState(false);
  const [busy, setBusy] = useState(false);
  const [terms, setTerms] = useState(false);
  const [privacy, setPrivacy] = useState(false);
  const [optional, setOptional] = useState(false);
  const [usernameCheck, setCheck] = useState(null);
  const [username, setUsername] = useState("");
  const [mismatch, setMismatch] = useState(false);
  // 확인을 여러 번 누르면 답이 뒤바뀌어 올 수 있습니다. 마지막으로 물은 것의 답만 씁니다.
  const lastCheck = useRef(0);
  async function check() {
    if (!username.trim()) return;
    const turn = ++lastCheck.current;
    try {
      const result = await service.usernameCheck(username);
      if (turn !== lastCheck.current) return;
      setCheck({ username, available: result.available });
      setError(null);
    } catch (e) {
      if (turn === lastCheck.current) setError(e);
    }
  }
  const [studentNumber, setStudentNumber] = useState("");
  const [grade, setGrade] = useState("1");
  const [classNumber, setClassNumber] = useState("1");
  // 학번은 학년 한 자리, 반 두 자리, 번호 두 자리입니다. 학년과 반을 맞춰 두고, 다르면 직접 고칩니다.
  function enterStudentNumber(value) {
    setStudentNumber(value);
    const [, studentGrade, studentClass] = value.match(/^([1-3])(\d{2})\d{2}$/) ?? [];
    if (!studentGrade) return;
    setGrade(studentGrade);
    if (Number(studentClass) >= 1 && Number(studentClass) <= 10) setClassNumber(String(Number(studentClass)));
  }
  const [code, setCode] = useState("");
  const [codeInfo, setCodeInfo] = useState(null);
  // 인증번호 여섯 자리를 다 넣으면 누구의 번호인지 물어, 선생님에게는 학번·학년·반을 묻지 않습니다.
  useEffect(() => {
    setCodeInfo(null);
    if (!/^\d{6}$/.test(code)) return undefined;
    let active = true;
    service.signupCode(code).then(
      (info) => active && setCodeInfo(info),
      (e) => active && setCodeInfo({ error: e.message }),
    );
    return () => {
      active = false;
    };
  }, [code]);
  const teacher = codeInfo?.targetRole === "TEACHER";
  const checked = usernameCheck?.username === username ? usernameCheck : null;
  async function submit(e) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setError(null);
    if (f.get("password") !== f.get("confirm")) {
      setMismatch(true);
      e.currentTarget.elements.confirm.focus();
      return;
    }
    if (!terms || !privacy) {
      setError(new Error("필수 약관에 동의해 주세요."));
      return;
    }
    setBusy(true);
    try {
      const created = await service.signup({
        signupCode: f.get("signupCode"),
        username: f.get("username"),
        password: f.get("password"),
        passwordConfirm: f.get("confirm"),
        name: f.get("name").trim(),
        ...(teacher
          ? {}
          : {
              studentNo: f.get("studentNumber"),
              grade: codeInfo?.targetGrade ?? Number(f.get("grade")),
              classNo: Number(f.get("classNumber")),
            }),
        email: f.get("email") || null,
        termsAgreed: terms,
        privacyAgreed: privacy,
        notifyAgreed: optional,
      });
      if (created.status === "ACTIVE") {
        // 가입은 이미 끝났습니다. 로그인만 막히면(접속이 몰릴 때) 실패로 보이지 않게 로그인 화면으로 안내합니다.
        try {
          await service.login({ username: f.get("username"), password: f.get("password"), rememberMe: false });
          enter(await service.me(), "/");
          return;
        } catch {
          setJoined(true);
        }
      }
      setSubmitted(true);
      window.scrollTo(0, 0);
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  }
  const step = submitted ? 1 : 0;
  return (
    <section className="signup-layout">
      <aside>
        <h1>회원가입</h1>
        <ol className="timeline">
          {signupSteps[teacher ? "TEACHER" : "STUDENT"].map((label, index) => (
            <li
              key={label}
              className={index < step ? "done" : undefined}
              aria-current={index === step ? "step" : undefined}
            >
              {label}
            </li>
          ))}
        </ol>
        <p className="muted">
          {teacher
            ? "선생님은 학교 관리자가 확인하면 로그인할 수 있어요."
            : "학생은 가입하면 바로 쓸 수 있어요. 학번 하나로 계정 하나만 만들 수 있으니 내 학번을 정확히 넣어 주세요."}
        </p>
      </aside>
      {submitted ? (
        <section className="panel stack" role="status">
          <h2>{joined ? "가입이 끝났어요" : "가입 신청을 보냈어요"}</h2>
          <p>
            {joined
              ? "지금 접속이 몰려 자동으로 로그인하지 못했어요. 잠시 뒤 로그인해 주세요."
              : "학교 관리자가 확인하면 로그인할 수 있어요."}
          </p>
          <div>
            <Link className="button" to="/login">로그인 화면으로</Link>
          </div>
        </section>
      ) : (
        <form onSubmit={submit}>
          {demoMode && (
            <p className="warning">
              체험 모드라서 가입 신청은 보내지 않아요. 화면만 둘러볼 수 있어요.
            </p>
          )}
          <section className="panel stack">
            <h2>가입 인증번호</h2>
            <label className="field">
              인증번호 <span className="required">*</span>
              <input
                name="signupCode"
                inputMode="numeric"
                autoComplete="off"
                required
                pattern="[0-9]{6}"
                maxLength={6}
                title="숫자 6자리"
                placeholder="학교에서 받은 숫자 6자리"
                aria-invalid={codeInfo?.error ? true : undefined}
                aria-describedby="signup-code-check"
                value={code}
                onChange={(e) => setCode(e.target.value.trim())}
              />
            </label>
            <div role="status" id="signup-code-check">
              {codeInfo && !demoMode && (
                <p className={codeInfo.error ? "field-invalid" : "field-valid"}>
                  {codeInfo.error ??
                    (teacher
                      ? "선생님 인증번호예요."
                      : `${codeInfo.targetGrade ? `${codeInfo.targetGrade}학년 ` : ""}학생 인증번호예요.`)}
                </p>
              )}
            </div>
          </section>
          <section className="panel stack">
            <h2>계정</h2>
            <div className="field">
              <label htmlFor="signup-username">
                아이디 <span className="required">*</span>
              </label>
              <div className="inline-input">
                <input
                  name="username"
                  id="signup-username"
                  autoComplete="username"
                  autoCapitalize="none"
                  aria-invalid={checked?.available === false || undefined}
                  aria-describedby="username-check"
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value);
                    setCheck(null);
                    lastCheck.current += 1;
                  }}
                  required
                  minLength={4}
                  maxLength={20}
                  pattern="[a-z0-9]{4,20}"
                  title="영문 소문자와 숫자 4~20자"
                  placeholder="영문 소문자·숫자 4~20자"
                />
                <button
                  className="quiet"
                  type="button"
                  onClick={check}
                  disabled={!/^[a-z0-9]{4,20}$/.test(username)}
                >
                  중복 확인
                </button>
              </div>
              <div role="status" id="username-check">
                {checked && (
                  <p className={checked.available ? "field-valid" : "field-invalid"}>
                    {checked.available ? "쓸 수 있는 아이디예요." : "이미 쓰고 있는 아이디예요."}
                  </p>
                )}
                {checked?.available === false && (
                  <p className="taken-help">
                    전에 직접 만든 아이디라면 다시 가입하지 않아도 돼요.{" "}
                    <Link to="/login" state={{ username }}>이 아이디로 로그인</Link>
                  </p>
                )}
              </div>
            </div>
            <div className="form-row">
              <label className="field">
                비밀번호 <span className="required">*</span>
                <input
                  name="password"
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  aria-describedby="password-rule"
                  placeholder="8자 이상"
                />
              </label>
              <label className="field">
                비밀번호 확인 <span className="required">*</span>
                <input
                  name="confirm"
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  placeholder="한 번 더 입력"
                  aria-invalid={mismatch || undefined}
                  aria-describedby={mismatch ? "confirm-error" : undefined}
                  onChange={() => setMismatch(false)}
                />
                {mismatch && <span className="field-invalid" id="confirm-error" role="alert">위에 쓴 비밀번호와 달라요.</span>}
              </label>
            </div>
            <p className="muted" id="password-rule">영문, 숫자, 특수문자 중 두 가지 이상을 섞어 주세요. 1234, abcd처럼 이어지는 글자는 쓸 수 없어요.</p>
          </section>
          <section className="panel stack">
            <h2>{teacher ? "선생님 정보" : "학생 정보"}</h2>
            <div className="form-row student-fields">
              <label className="field">
                이름 <span className="required">*</span>
                <input name="name" required minLength={2} maxLength={10} autoComplete="name" placeholder="홍길동" />
              </label>
              {!teacher && <>
              <label className="field">
                학번 <span className="required">*</span>
                <input name="studentNumber" value={studentNumber} onChange={(e) => enterStudentNumber(e.target.value)} inputMode="numeric" required pattern="[0-9]{5}" maxLength={5} title="숫자 5자리" placeholder="20301" />
              </label>
              <label className="field">
                학년
                <select name="grade" value={codeInfo?.targetGrade ?? grade} onChange={(e) => setGrade(e.target.value)}>
                  {(codeInfo?.targetGrade ? [codeInfo.targetGrade] : [1, 2, 3]).map((n) => (
                    <option key={n} value={n}>{n}학년</option>
                  ))}
                </select>
              </label>
              <label className="field">
                반
                <select name="classNumber" value={classNumber} onChange={(e) => setClassNumber(e.target.value)}>
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                    <option key={n} value={n}>{n}반</option>
                  ))}
                </select>
              </label>
              </>}
            </div>
            <label className="field">
              이메일 (선택)
              <input name="email" type="email" autoComplete="email" placeholder="비밀번호를 다시 설정할 때 써요" />
            </label>
          </section>
          <section className="panel terms">
            <h2>약관 동의</h2>
            <label className="choice">
              <input
                type="checkbox"
                checked={terms && privacy && optional}
                onChange={(e) => {
                  setTerms(e.target.checked);
                  setPrivacy(e.target.checked);
                  setOptional(e.target.checked);
                }}
              />
              모두 동의
            </label>
            {[
              ["이용약관 동의 (필수)", terms, setTerms, "terms"],
              ["개인정보 수집·이용 동의 (필수)", privacy, setPrivacy, "privacy"],
              ["알림 수신 동의 (선택)", optional, setOptional],
            ].map(([label, value, set, name]) => (
              <div className="term" key={label}>
                <label className="choice">
                  <input
                    type="checkbox"
                    required={Boolean(name)}
                    checked={value}
                    onChange={(e) => set(e.target.checked)}
                  />
                  {label}
                </label>
                {name && <DocumentButton name={name} />}
              </div>
            ))}
          </section>
          {error && <ErrorBox error={error} />}
          <div className="form-actions">
            <Link className="button quiet" to="/login">취소</Link>
            <button disabled={busy || demoMode}>
              {demoMode ? "체험 모드에서는 신청할 수 없어요" : busy ? "보내는 중…" : teacher ? "가입 신청하기" : "가입하고 시작하기"}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
