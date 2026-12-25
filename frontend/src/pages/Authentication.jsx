import { useState, useContext } from "react";
import { Link, useLocation } from "react-router-dom";
import { service, demoMode } from "../lib/service";
import { Auth, Logo, ErrorBox, Icon, useTitle } from "../ui";
import WeekTimetable from "../WeekTimetable";
import PosterWall from "../PosterWall";

const welcomeSteps = [
  ["제안", "듣고 싶은 수업을 올리고 관심을 모아요."],
  ["일정 투표", "선생님이 맡으면 대상 학년이 가능한 시간에 투표해요."],
  ["개설 확정 · 수강신청", "선생님이 정한 시간을 보고 신청해요."],
];

const loginSteps = [
  ["제안", "원하는 수업을 올리면 바로 수요조사가 시작돼요."],
  ["일정 투표", "선생님이 제안을 맡으면 대상 학년이 투표해요."],
  ["개설 확정", "담당 선생님이 투표 결과를 보고 시간을 확정해요."],
];

function AfterSteps({ steps }) {
  return (
    <ol className="after-steps">
      {steps.map(([title, description]) => (
        <li key={title}>
          <b>{title}</b>
          <span>{description}</span>
        </li>
      ))}
    </ol>
  );
}

export function Welcome() {
  useTitle();
  const { switchDemo } = useContext(Auth);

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
            수업을 제안하고 친구들과 가능한 시간에 투표하세요. 시간이 정해지면
            수강신청이 열려요.
          </p>
          <div className="welcome-actions">
            <Link className="button" to="/login">
              시작하기
            </Link>
            {demoMode ? (
              <button type="button" className="quiet" onClick={() => switchDemo("STUDENT")}>
                지금 올라온 제안 보기
              </button>
            ) : (
              <Link className="button quiet" to="/login">
                지금 올라온 제안 보기
              </Link>
            )}
          </div>
          {demoMode && (
            <p className="welcome-teacher">
              선생님이신가요?
              <button type="button" onClick={() => switchDemo("TEACHER")}>
                선생님 화면 체험
              </button>
            </p>
          )}
        </div>
        <PosterWall />
      </div>
      <div className="welcome-flow">
        <section>
          <h2>제안이 수업이 되기까지</h2>
          <AfterSteps steps={welcomeSteps} />
        </section>
        <WeekTimetable />
      </div>
    </section>
  );
}

export function Login() {
  useTitle("로그인");
  const { enter, switchDemo } = useContext(Auth);
  const destination = useLocation().state?.from || "/";
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [visible, setVisible] = useState(false);
  const [recovery, setRecovery] = useState(false);
  async function submit(e) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    setError(null);
    try {
      await service.login({
        username: f.get("username"),
        password: f.get("password"),
        rememberMe: f.has("rememberMe"),
      });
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
          <AfterSteps steps={loginSteps} />
        </div>
        <PosterWall count={3} />
      </section>
      <section className="login-form">
        <div>
          <h2>로그인</h2>
          <form className="stack" onSubmit={submit}>
            <label className="field">
              아이디
              <input
                name="username"
                autoComplete="username"
                autoCapitalize="none"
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
                학교 계정 비밀번호는 담당 선생님에게 재설정을 요청해 주세요.
              </p>
            )}
          </div>
          {demoMode && (
            <div className="demo-choice">
              <p>가입 없이 둘러보기</p>
              <button type="button" className="quiet" onClick={() => switchDemo("STUDENT")}>
                학생 화면 체험
              </button>
              <button type="button" className="quiet" onClick={() => switchDemo("TEACHER")}>
                선생님 화면 체험
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

const signupSteps = ["정보 입력 · 약관 동의", "선생님 확인", "로그인"];

export function Signup() {
  useTitle("회원가입");
  const [error, setError] = useState(null);
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [terms, setTerms] = useState(false);
  const [privacy, setPrivacy] = useState(false);
  const [optional, setOptional] = useState(false);
  const [usernameCheck, setCheck] = useState(null);
  const [username, setUsername] = useState("");
  async function check() {
    if (!username.trim()) return;
    try {
      const result = await service.usernameCheck(username);
      setCheck({ username, available: result.available });
      setError(null);
    } catch (e) {
      setError(e);
    }
  }
  const checked = usernameCheck?.username === username ? usernameCheck : null;
  async function submit(e) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setError(null);
    if (f.get("password") !== f.get("confirm")) {
      setError(new Error("비밀번호가 서로 달라요. 다시 확인해 주세요."));
      return;
    }
    if (!terms || !privacy) {
      setError(new Error("필수 약관에 동의해 주세요."));
      return;
    }
    setBusy(true);
    try {
      await service.signup({
        signupCode: f.get("signupCode"),
        username: f.get("username"),
        password: f.get("password"),
        name: f.get("name"),
        studentNumber: f.get("studentNumber"),
        grade: Number(f.get("grade")),
        classNumber: Number(f.get("classNumber")),
        email: f.get("email") || null,
        termsAgreed: terms,
        privacyAgreed: privacy,
        notificationConsent: optional,
      });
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
          {signupSteps.map((label, index) => (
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
          담당 선생님이 학번과 이름을 재학생 명부와 확인하면 로그인할 수 있어요. 한 사람이 계정 하나만 만들 수 있어요.
        </p>
      </aside>
      {submitted ? (
        <section className="panel stack" role="status">
          <h2>가입 신청을 보냈어요</h2>
          <p>담당 선생님이 확인하면 로그인할 수 있어요.</p>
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
              <input name="signupCode" required placeholder="학교에서 받은 인증번호" />
            </label>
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
                  }}
                  required
                  minLength={4}
                  placeholder="4자 이상 입력"
                />
                <button
                  className="quiet"
                  type="button"
                  onClick={check}
                  disabled={username.trim().length < 4}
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
                  placeholder="8자 이상 입력"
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
                />
              </label>
            </div>
          </section>
          <section className="panel stack">
            <h2>학생 정보</h2>
            <div className="form-row student-fields">
              <label className="field">
                이름 <span className="required">*</span>
                <input name="name" required autoComplete="name" placeholder="홍길동" />
              </label>
              <label className="field">
                학번 <span className="required">*</span>
                <input name="studentNumber" inputMode="numeric" required placeholder="20301" />
              </label>
              <label className="field">
                학년
                <select name="grade">
                  {[1, 2, 3].map((n) => (
                    <option key={n} value={n}>{n}학년</option>
                  ))}
                </select>
              </label>
              <label className="field">
                반
                <select name="classNumber">
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                    <option key={n} value={n}>{n}반</option>
                  ))}
                </select>
              </label>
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
              ["이용약관 동의 (필수)", terms, setTerms, true],
              ["개인정보 수집·이용 동의 (필수)", privacy, setPrivacy, true],
              ["알림 수신 동의 (선택)", optional, setOptional, false],
            ].map(([label, value, set, required]) => (
              <label className="choice" key={label}>
                <input
                  type="checkbox"
                  required={required}
                  checked={value}
                  onChange={(e) => set(e.target.checked)}
                />
                {label}
              </label>
            ))}
          </section>
          {error && <ErrorBox error={error} />}
          <div className="form-actions">
            <Link className="button quiet" to="/login">취소</Link>
            <button disabled={busy || demoMode}>
              {demoMode ? "체험 모드에서는 신청할 수 없어요" : busy ? "보내는 중…" : "가입 신청하기"}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
