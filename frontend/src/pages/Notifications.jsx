import { useState, useEffect, useContext } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { service } from "../lib/service";
import { isPending } from "../lib/proposal";
import { Auth, Icon, Notice, Resource, Tag, Thumb, useResource, useTitle, ErrorBox, date } from "../ui";

export function NotificationsBell() {
  const { user } = useContext(Auth);
  const location = useLocation();
  const [count, setCount] = useState(0);
  const [error, setError] = useState(false);
  useEffect(() => {
    let active = true;
    let pending = false;
    async function refresh() {
      if (pending) return;
      pending = true;
      try {
        const data = await service.unreadCount();
        if (active) {
          setCount(data.count);
          setError(false);
        }
      } catch {
        if (active) setError(true);
      } finally {
        pending = false;
      }
    }
    if (!user) return;
    refresh();
    const timer = setInterval(refresh, 30000);
    window.addEventListener("focus", refresh);
    window.addEventListener("storage", refresh);
    window.addEventListener("after:data-change", refresh);
    window.addEventListener("after:notifications-read", refresh);
    return () => {
      active = false;
      clearInterval(timer);
      window.removeEventListener("focus", refresh);
      window.removeEventListener("storage", refresh);
      window.removeEventListener("after:data-change", refresh);
      window.removeEventListener("after:notifications-read", refresh);
    };
  }, [user?.id, location.pathname]);
  return (
    <NavLink
      to="/notifications"
      className="notification-bell"
      aria-label={
        error
          ? "알림함 (새 알림 수 확인 실패)"
          : `알림함${count ? ` · 읽지 않은 알림 ${count}개` : ""}`
      }
    >
      <Icon name="bell" size={20} />
      {count > 0 && <span>{count > 99 ? "99+" : count}</span>}
    </NavLink>
  );
}

export function Notifications() {
  useTitle("알림함");
  const { user } = useContext(Auth);
  const student = user.role === "STUDENT";
  const [cursor, setCursor] = useState(null);
  const [history, setHistory] = useState([]);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const r = useResource(() => service.notifications({ cursor }), [cursor]);
  useEffect(() => {
    const refresh = () => r.reload();
    const timer = setInterval(refresh, 30000);
    window.addEventListener("focus", refresh);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", refresh);
    };
  }, [cursor]);
  async function read(id) {
    setBusy(true);
    try {
      if (id === undefined) await service.readAllNotifications();
      else await service.readNotification(id);
      setError(null);
      window.dispatchEvent(new Event("after:notifications-read"));
      r.reload();
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  }
  const feed = (
    <Resource resource={r}>
      {(data) => (
        <>
          {data.items.length ? (
            <ul className="notification-list">
              {data.items.map((n) => (
                <li className={n.read ? undefined : "unread"} key={n.id}>
                  <div>
                    <h2>
                      {n.title}
                      {!n.read && <span>새 알림</span>}
                    </h2>
                    <p>{n.message}</p>
                    <small>{date(n.createdAt)}</small>
                  </div>
                  <div className="notification-actions">
                    {n.proposalId && (
                      <Link className="button small" to={`/proposals/${n.proposalId}`}>수업 보기</Link>
                    )}
                    {!n.read && (
                      <button
                        type="button"
                        className="quiet small"
                        onClick={() => read(n.id)}
                        disabled={busy}
                      >
                        읽음 처리
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <Notice
              as="h2"
              art="bell"
              category="CAREER"
              title="아직 알림이 없어요"
              actions={student && <Link className="button" to="/">수업 제안 둘러보기</Link>}
            >
              {student && "수업에 관심을 표시해 두면 개설됐을 때 알려드려요."}
            </Notice>
          )}
          {(history.length > 0 || data.nextCursor) && (
            <div className="form-actions">
              {history.length > 0 && (
                <button
                  type="button"
                  className="quiet"
                  onClick={() => {
                    setCursor(history.at(-1));
                    setHistory((v) => v.slice(0, -1));
                  }}
                >
                  이전
                </button>
              )}
              {data.nextCursor && (
                <button
                  type="button"
                  className="quiet"
                  onClick={() => {
                    setHistory((v) => [...v, cursor]);
                    setCursor(data.nextCursor);
                  }}
                >
                  다음
                </button>
              )}
            </div>
          )}
        </>
      )}
    </Resource>
  );
  return (
    <section>
      <div className="page-heading short-heading">
        <h1>알림함</h1>
        {r.data?.items.some((n) => !n.read) && (
          <button type="button" className="quiet" onClick={() => read()} disabled={busy}>
            모두 읽음
          </button>
        )}
      </div>
      {error && <ErrorBox error={error} />}
      {student ? (
        <div className="notifications-layout">
          <div>{feed}</div>
          <WaitingCourses />
        </div>
      ) : feed}
    </section>
  );
}

function WaitingCourses() {
  const interests = useResource(() => service.myInterests());
  return (
    <aside className="panel">
      <h2>기다리는 수업</h2>
      <Resource resource={interests}>
        {({ items }) => {
          const waiting = items.filter(isPending);
          return waiting.length ? (
            waiting.map((p) => (
              <Link className="activity-row" to={`/proposals/${p.id}`} key={p.id}>
                <Thumb p={p} />
                <div>
                  <h3>{p.title}</h3>
                  <Tag p={p} />
                </div>
              </Link>
            ))
          ) : (
            <p className="panel-empty">기다리는 수업이 없어요.</p>
          );
        }}
      </Resource>
    </aside>
  );
}
