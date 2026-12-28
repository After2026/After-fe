import { useState, useEffect, useLayoutEffect, useContext, startTransition } from "react";
import { Link, Routes, Route, useLocation, useNavigate, useNavigationType, useParams, Navigate } from "react-router-dom";
import { service, demoMode } from "./lib/service";
import { pathOf, trail } from "./lib/trail";
import { cleanAddress, isProposalNumber, demoDestination } from "./lib/address";
import { returnFocusTo } from "./lib/focus";
import { choices, drafts } from "./lib/draft";
import { Auth, ErrorBox, Logo, Icon, NotFound, Notice, places, useTitle } from "./ui";
import { Home, Detail, NewProposal, EditProposal, Guide } from "./pages/Proposals";
import { My } from "./pages/MyActivity";
import { Vote, Results } from "./pages/Voting";
import { Login, Signup, Welcome } from "./pages/Authentication";
import { Notifications, NotificationsBell } from "./pages/Notifications";
import { ConfirmedCourses, Enrollments, Teacher } from "./pages/Management";
import { Admin } from "./pages/Admin";
import { DocumentPage } from "./pages/Terms";

const adminMenu = [{ path: "/admin", icon: "user", label: "가입 관리" }];
// 학생이 아닌 사람이 로그인하면 처음 보는 화면
const homes = { TEACHER: "/teacher", ADMIN: "/admin", SUPER_ADMIN: "/admin" };

const menus = {
  ADMIN: adminMenu,
  SUPER_ADMIN: adminMenu,
  STUDENT: [
    { path: "/", icon: "poster", label: "수업 제안", mobileLabel: "제안" },
    { path: "/courses", icon: "calendar", label: "개설 확정 수업", mobileLabel: "개설 수업" },
    { path: "/enrollments", icon: "check", label: "수강신청" },
    { path: "/my", icon: "user", label: "내 활동" },
  ],
  TEACHER: [
    { path: "/teacher", icon: "check", label: "제안 접수 · 일정 확정", mobileLabel: "제안 접수" },
    { path: "/courses", icon: "calendar", label: "개설 확정 수업", mobileLabel: "개설 수업" },
  ],
};

function MainNav({ role, mobile = false }) {
  const { pathname, key } = useLocation();
  const menu = menus[role] ?? menus.STUDENT;
  // 제안 상세와 투표 화면은 들어오기 전에 있던 메뉴에 속합니다. 주소로 바로 열었으면 첫 메뉴입니다.
  const section = !pathname.startsWith("/proposals/")
    ? pathname
    : ((pathname !== "/proposals/new" && trail.before(key).map(pathOf).find((path) => path in places)) ||
      menu[0].path);
  return (
    <nav
      className={mobile ? "bottom-nav" : undefined}
      aria-label={mobile ? "모바일 메뉴" : "주 메뉴"}
    >
      {menu.map(({ path, icon, label, mobileLabel }) => {
        const current = pathname === path;
        const active = section === path;
        return (
          <Link
            key={path}
            to={path}
            className={active ? "active" : undefined}
            aria-current={current ? "page" : active ? "location" : undefined}
          >
            <Icon name={icon} size={mobile ? 22 : 18} />
            <span>{mobile ? (mobileLabel ?? label) : label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

// 체험 모드에서만 쓰는 역할 전환기. 실제 서버에 연결한 앱에는 나오지 않습니다.
function DemoBar({ role, onSwitch }) {
  return (
    <div className="demo-bar">
      <div>
        <p>체험 모드<span> · 예시 데이터로 둘러보는 중이에요</span></p>
        <div className="role-switch" role="group" aria-label="체험할 역할">
          {[["STUDENT", "학생 체험"], ["TEACHER", "선생님 체험"]].map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={role === value}
              onClick={() => role !== value && onSwitch(value)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

const wrongRole = {
  TEACHER: ["선생님만 볼 수 있는 화면이에요", "선생님은 제안을 맡아 일정 투표를 열고 수업 시간을 확정할 수 있어요."],
  STUDENT: ["학생만 볼 수 있는 화면이에요", "학생은 수업을 제안하고, 관심을 표시하고, 일정에 투표할 수 있어요."],
  ADMIN: ["관리자만 볼 수 있는 화면이에요", "관리자는 가입 신청을 확인하고 인증번호를 만들 수 있어요."],
};

function WrongRole({ role }) {
  useTitle("볼 수 없는 화면");
  const [title, text] = wrongRole[role];
  return (
    <Notice
      art="lock"
      category="IT"
      title={title}
      actions={<Link className="button" to="/">내 화면으로</Link>}
    >
      {text}
    </Notice>
  );
}

// 서버가 잠깐 답하지 않은 것뿐이면 로그인 화면으로 보내지 않고 이 자리에서 다시 확인합니다.
function Unverified({ error, retry }) {
  useTitle("연결 확인");
  return (
    <Notice
      art="lens"
      category="ETC"
      title="지금은 서버에 연결할 수 없어요"
      actions={<button type="button" onClick={retry}>다시 시도</button>}
    >
      {error.message} 다시 연결되면 보던 화면이 열려요.
    </Notice>
  );
}

function Protected({ children, role }) {
  const { user, loading, unverified, retry } = useContext(Auth);
  const location = useLocation();
  if (loading) return <p className="loading" role="status">불러오는 중…</p>;
  if (unverified) return <Unverified error={unverified} retry={retry} />;
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />;
  const mine = user.role === "SUPER_ADMIN" ? "ADMIN" : user.role;
  if (role && mine !== role) return <WrongRole role={role} />;
  return children;
}

// 새 화면은 맨 위에서 열고, 뒤로 가기나 새로고침은 보던 자리에서 엽니다.
function useScrollPosition() {
  const { key, pathname, search } = useLocation();
  const type = useNavigationType();
  useLayoutEffect(() => {
    window.history.scrollRestoration = "manual";
    const target = trail.visit(type, key, pathname + search);
    const remember = () => trail.remember(window.scrollY);
    const stopRestoring = target === null ? null : scrollTo(target);
    window.addEventListener("scroll", remember, { passive: true });
    return () => {
      window.removeEventListener("scroll", remember);
      stopRestoring?.();
    };
  }, [key]);
}

// 목록을 다시 받는 동안에는 화면이 짧습니다. 내용이 자라는 대로 다시 맞추고, 그사이 손을 대면 그만둡니다.
function scrollTo(target) {
  window.scrollTo(0, target);
  if (!target) return undefined;
  const touches = ["wheel", "touchstart", "pointerdown", "keydown"];
  const observer = new ResizeObserver(() => {
    window.scrollTo(0, target);
    if (Math.abs(window.scrollY - target) < 2) stop();
  });
  const timer = window.setTimeout(stop, 4000);
  function stop() {
    observer.disconnect();
    window.clearTimeout(timer);
    touches.forEach((name) => window.removeEventListener(name, stop));
  }
  touches.forEach((name) => window.addEventListener(name, stop, { passive: true }));
  observer.observe(document.body);
  return stop;
}

// 목록에서 연 링크를 기억해 두고, 뒤로 오면 그 링크에 다시 초점을 둡니다.
// 목록은 다시 받는 동안 비어 있으므로 링크가 나타날 때까지 잠깐 기다립니다.
function useReturnFocus() {
  const { key } = useLocation();
  const type = useNavigationType();
  useEffect(() => {
    const main = document.getElementById("main");
    const links = (href) => [...main.querySelectorAll("a[href]")].filter((link) => link.getAttribute("href") === href);
    const leave = (event) => {
      const link = event.target.closest?.("a[href]");
      if (!link || !main.contains(link)) return;
      const href = link.getAttribute("href");
      trail.leaveBy({ href, nth: links(href).indexOf(link) });
    };
    document.addEventListener("click", leave, true);
    const target = type === "POP" ? trail.link() : null;
    let stop;
    if (target) {
      const restore = () => {
        const free = [document.body, main, null].includes(document.activeElement);
        const link = links(target.href)[target.nth];
        if (free && !link) return;
        if (free) returnFocusTo(link);
        stop();
      };
      const observer = new MutationObserver(restore);
      const timer = window.setTimeout(() => stop(), 4000);
      const touches = ["pointerdown", "keydown"];
      stop = () => {
        observer.disconnect();
        window.clearTimeout(timer);
        touches.forEach((name) => window.removeEventListener(name, stop));
      };
      touches.forEach((name) => window.addEventListener(name, stop));
      observer.observe(main, { childList: true, subtree: true });
      restore();
    }
    return () => {
      document.removeEventListener("click", leave, true);
      stop?.();
    };
  }, [key]);
}

function Missing({ title = "페이지를 찾을 수 없어요" }) {
  const { pathname, search } = useLocation();
  const address = cleanAddress(pathname);
  if (address) return <Navigate to={address + search} replace />;
  return <NotFound title={title} />;
}

// 제안 번호 자리에 숫자가 아닌 것이 오면 서버에 묻지 않고 없는 화면으로 봅니다.
function Numbered({ children }) {
  return isProposalNumber(useParams().id) ? children : <Missing title="수업을 찾을 수 없어요" />;
}

// 이미 로그인한 사람이 로그인·가입 화면을 열면 하던 곳으로 보냅니다.
function SignedOutOnly({ children }) {
  const { user } = useContext(Auth);
  const from = useLocation().state?.from;
  return user ? <Navigate to={from || "/"} replace /> : children;
}

export default function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [expired, setExpired] = useState(false);
  const [unverified, setUnverified] = useState(null);
  const location = useLocation();
  const { pathname } = location;
  const navigate = useNavigate();
  const welcomePage = pathname === "/" && !loading && !user && !expired && !unverified;
  const loginPage = pathname === "/login";
  const authPage = welcomePage || loginPage || pathname === "/signup";

  async function reload() {
    setLoading(true);
    try {
      setUser(await service.me());
      setUnverified(null);
    } catch (e) {
      setUser(null);
      // 임시 비밀번호로 들어와 아직 바꾸지 않았으면 로그인부터 다시 합니다.
      setUnverified(e.status === 401 || e.code === "PASSWORD_CHANGE_REQUIRED" ? null : e);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    reload();
  }, []);
  // 쓰던 중에 로그인이 풀리면 로그인 화면으로 보냅니다. 다시 로그인하면 보던 화면으로 돌아옵니다.
  useEffect(() => {
    const signOut = () => {
      setExpired(true);
      setUser(null);
    };
    window.addEventListener("after:signed-out", signOut);
    return () => window.removeEventListener("after:signed-out", signOut);
  }, []);
  useScrollPosition();
  useReturnFocus();

  // 사용자와 화면을 한 번에 바꿉니다. 따로 바꾸면 로그인 화면이나 권한 안내가 잠깐 스칩니다.
  function enter(nextUser, to) {
    navigate(to, { replace: true });
    startTransition(() => {
      setUser(nextUser);
      setError(null);
      setUnverified(null);
      setExpired(false);
    });
  }
  async function logout() {
    try {
      await service.logout();
      drafts.clear(user.id);
      choices.clear(user.id);
      enter(null, "/");
    } catch (e) {
      // 이미 풀린 로그인이면 로그아웃된 것과 같습니다.
      if (e.status === 401) enter(null, "/");
      else setError(e);
    }
  }
  async function switchDemo(role) {
    if (!demoMode) return;
    try {
      // 처음 들어온 사람은 받은 링크로 보내고, 보던 중에 역할만 바꾸면 그 역할의 첫 화면을 엽니다.
      const from = user ? null : location.state?.from ?? (welcomePage ? location : null);
      const started = role === "TEACHER" ? await service.startTeacherDemo() : await service.startDemo();
      enter(started, demoDestination(role, from));
    } catch (e) {
      setError(e);
    }
  }

  return (
    <Auth.Provider value={{ user, loading, expired, unverified, retry: reload, enter, switchDemo }}>
      <div className={`app-shell ${welcomePage ? "welcome-shell" : ""}`}>
        <a
          className="skip-link"
          href="#main"
          onClick={(event) => {
            event.preventDefault();
            document.getElementById("main").focus();
          }}
        >
          본문으로 건너뛰기
        </a>
        {demoMode && user && !authPage && <DemoBar role={user.role} onSwitch={switchDemo} />}
        {!loginPage && (
          <header className="site-header">
            <div className="header-inner">
              <Logo />
              {!authPage && user && <MainNav role={user.role} />}
              <div className="account">
                {!authPage && user ? (
                  <>
                    <NotificationsBell />
                    <Link className="profile" to={homes[user.role] ?? "/my"}>
                      <small>
                        {user.role === "STUDENT"
                          ? [user.grade && `${user.grade}학년`, user.classNumber && `${user.classNumber}반`].filter(Boolean).join(" ")
                          : user.role === "TEACHER" ? "선생님" : "관리자"}
                      </small>
                      <b>{user.name}</b>
                    </Link>
                    <button type="button" className="quiet" onClick={logout}>
                      로그아웃
                    </button>
                  </>
                ) : (
                  !loading && !unverified && (
                    <>
                      {/* 체험판에서는 로그인과 가입을 할 수 없어 체험으로만 보냅니다. */}
                      {demoMode ? <Link className="button" to="/login">체험하기</Link> : <Link to="/login">로그인</Link>}
                      {!demoMode && pathname !== "/signup" && (
                        <Link className="button" to="/signup">회원가입</Link>
                      )}
                    </>
                  )
                )}
              </div>
            </div>
          </header>
        )}
        <main id="main" tabIndex={-1} className={loginPage ? "login-main" : undefined}>
          {error && <ErrorBox error={error} />}
          <Routes>
            <Route
              path="/"
              element={
                welcomePage ? (
                  <Welcome />
                ) : (
                  <Protected>
                    {homes[user?.role] ? <Navigate to={homes[user.role]} replace /> : <Home />}
                  </Protected>
                )
              }
            />
            <Route path="/login" element={<SignedOutOnly><Login /></SignedOutOnly>} />
            <Route path="/signup" element={<SignedOutOnly><Signup /></SignedOutOnly>} />
            <Route path="/guide" element={<Guide />} />
            <Route path="/terms" element={<DocumentPage name="terms" />} />
            <Route path="/privacy" element={<DocumentPage name="privacy" />} />
            <Route path="/notifications" element={<Protected><Notifications /></Protected>} />
            <Route path="/my" element={<Protected role="STUDENT"><My /></Protected>} />
            <Route path="/votes" element={<Navigate to="/my" replace />} />
            <Route path="/courses" element={<Protected><ConfirmedCourses /></Protected>} />
            <Route path="/enrollments" element={<Protected role="STUDENT"><Enrollments /></Protected>} />
            <Route path="/teacher" element={<Protected role="TEACHER"><Teacher /></Protected>} />
            <Route path="/admin" element={demoMode ? <Navigate to="/teacher" replace /> : <Protected role="ADMIN"><Admin /></Protected>} />
            <Route path="/proposals/new" element={<Protected role="STUDENT"><NewProposal /></Protected>} />
            <Route path="/proposals/:id" element={<Numbered><Protected><Detail /></Protected></Numbered>} />
            <Route path="/proposals/:id/edit" element={<Numbered><Protected role="STUDENT"><EditProposal /></Protected></Numbered>} />
            <Route path="/proposals/:id/vote" element={<Numbered><Protected role="STUDENT"><Vote /></Protected></Numbered>} />
            <Route path="/proposals/:id/result" element={<Numbered><Protected><Results /></Protected></Numbered>} />
            <Route path="*" element={<Missing />} />
          </Routes>
        </main>
        {!authPage && user && <MainNav role={user.role} mobile />}
        {!loginPage && !loading && (
          <footer>
            <span>
              {demoMode && user
                ? "체험 모드 · 응답은 이 브라우저에만 저장돼요"
                : "After · 우리가 만드는 방과후"}
            </span>
            <Link to="/guide">이용 안내</Link>
            <Link to="/terms">이용약관</Link>
            <Link to="/privacy">개인정보</Link>
          </footer>
        )}
      </div>
    </Auth.Provider>
  );
}
