const weekdays = ["월요일", "화요일", "수요일", "목요일", "금요일", "토요일", "일요일"];

function normalizeSlot(slot) {
  return {
    ...slot,
    id: slot.timeSlotId ?? slot.id,
    day: slot.day ?? weekdays[slot.dayOfWeek - 1] ?? slot.label,
  };
}

// 서버의 "월 8~10교시"를 화면이 쓰는 "월요일 8~10교시"로 맞춥니다.
const fullDay = (time) => time?.replace(/^([월화수목금토일]) /, "$1요일 ");

function normalizeProposal(proposal) {
  return {
    ...proposal,
    description: proposal.description ?? proposal.reason,
    activityPlan: proposal.activityPlan ?? proposal.content,
    capacity: proposal.capacity ?? proposal.desiredCapacity,
    proposerId: proposal.proposerId ?? proposal.proposer?.id,
    proposerName: proposal.proposerName ?? proposal.proposer?.displayName,
    recommendedTeacher: proposal.recommendedTeacher ?? proposal.instructorName,
    instructorName: proposal.instructorName ?? proposal.confirmation?.instructorName ?? proposal.advisor?.name,
    referenceUrl: proposal.referenceUrl ?? proposal.referenceLinks?.[0],
    courseTime: fullDay(proposal.courseTime ?? proposal.schedule?.label),
    voteDeadline: proposal.voteDeadline ?? proposal.voteEndAt,
    surveyDeadline: proposal.surveyDeadline ?? proposal.surveyEndAt,
    requiresInterest: proposal.requiresInterest ??
      !(proposal.advisorId != null && proposal.voteStartAt && !proposal.surveyEndAt),
  };
}

// 서버 알림의 종류는 eventKey 앞부분("vote-ended:12")에 들어 있습니다. 제목이 영어인 알림은 우리말로 바꿉니다.
const notificationTitles = {
  "survey-ended": "수요조사가 끝났어요",
  "survey-d1": "수요조사가 내일 끝나요",
  "vote-ended": "일정 투표 결과가 나왔어요",
  "vote-d1": "일정 투표가 내일 끝나요",
  "priority-open": "우선 수강신청이 열렸어요",
  confirmed: "수업 개설이 확정됐어요",
  closed: "수업이 폐강됐어요",
  allocation: "수강신청 결과가 나왔어요",
};

function normalizeNotification(notification) {
  const [kind, proposalId] = (notification.eventKey ?? "").split(":");
  const english = !hangul.test(notification.title);
  return {
    ...notification,
    kind,
    title: english ? notificationTitles[kind] ?? "수업 소식이 있어요" : notification.title,
    message: (notification.message ?? notification.body)
      ?.replace(/; time slot \d+$/, "")
      .replace(/: CONFIRMED$/, " · 신청이 확정됐어요")
      .replace(/: Minimum enrollment not met: (\d+)\/(\d+)$/, " · 신청 인원이 모자라요 ($1/$2명)")
      .replace(/: REJECTED$/, " · 정원이 차서 배정되지 않았어요"),
    read: notification.read ?? Boolean(notification.readAt),
    proposalId: notification.proposalId ??
      (kind !== "allocation" && Number(proposalId) ? Number(proposalId) : undefined),
  };
}

const hangul = /[가-힣]/;
const messagesByCode = {
  ACCOUNT_PENDING: "아직 가입 승인 전이에요. 학교 관리자가 확인하면 로그인할 수 있어요.",
  ACCOUNT_REJECTED: "가입 신청이 거절됐어요. 학교 관리자에게 문의해 주세요.",
  PASSWORD_CHANGE_REQUIRED: "새 비밀번호를 먼저 정해 주세요.",
  ACCOUNT_SUSPENDED: "이용이 정지된 계정이에요. 학교 관리자에게 문의해 주세요.",
  INVALID_SIGNUP_CODE: "인증번호가 맞지 않거나 기간이 지났어요.",
  CAPACITY_FULL: "정원이 다 찼어요.",
  TIME_CONFLICT: "같은 시간에 이미 신청한 수업이 있어요.",
  CONFLICT: "이미 처리된 요청이에요. 새로고침해서 확인해 주세요.",
  INVALID_STATE: "지금은 할 수 없어요. 새로고침해서 상태를 확인해 주세요.",
  FORBIDDEN: "이 계정으로는 할 수 없어요.",
};

// 가입 관련 코드는 언제나, 나머지는 서버 문구가 우리말이 아닐 때만 우리 문구로 바꿉니다.
const messagesByText = {
  "아이디 또는 비밀번호가 올바르지 않습니다": "아이디나 비밀번호가 달라요. 다시 확인해 주세요.",
  "연속 문자가 포함된 비밀번호입니다": "비밀번호에 1234, abcd처럼 이어지는 글자는 쓸 수 없어요.",
  "흔히 사용되는 비밀번호입니다": "너무 쉬운 비밀번호예요. 다른 비밀번호를 정해 주세요.",
};
const fieldNames = {
  title: "수업명", reason: "제안 사유", content: "활동 계획", targetGrades: "대상 학년",
  desiredCapacity: "희망 정원", recommendedTeacher: "추천하는 선생님", referenceLinks: "참고 링크",
  username: "아이디", password: "비밀번호", name: "이름", studentNo: "학번", email: "이메일",
  signupCode: "인증번호", comment: "의견",
};

function errorMessage(error, status) {
  if (messagesByText[error?.message]) return messagesByText[error.message];
  // 서버는 틀린 칸을 "body.title"처럼 알려 줍니다. 어느 칸인지 이름으로 보여 줍니다.
  const fields = Array.isArray(error?.details?.fields) ? error.details.fields : [];
  const names = [...new Set(fields.map(({ field }) => fieldNames[field?.split(".")[1]]).filter(Boolean))];
  if (names.length) return `다시 확인해 주세요: ${names.join(", ")}`;
  if (status >= 500 && !hangul.test(error?.message ?? "")) {
    return "서버에 문제가 생겼어요. 잠시 뒤 다시 시도해 주세요.";
  }
  const ours = messagesByCode[error?.code];
  if (/^ACCOUNT_|^INVALID_SIGNUP_CODE$/.test(error?.code ?? "") && ours) {
    const reason = error.code === "ACCOUNT_REJECTED" && error.details?.reason;
    return reason ? `가입 신청이 거절됐어요. 사유: ${reason}` : ours;
  }
  if (error?.message && (hangul.test(error.message) || !ours)) return error.message;
  return ours || `요청을 처리하지 못했습니다 (${status}).`;
}

function normalizePage(page) {
  return { ...page, items: page.items.map(normalizeProposal) };
}

function proposalBody(proposal, semesterId) {
  const reference = proposal.referenceUrl.trim();
  return {
    semesterId,
    title: proposal.title,
    category: proposal.category,
    reason: proposal.description,
    content: proposal.activityPlan.trim(),
    targetGrades: proposal.targetGrades,
    desiredCapacity: proposal.capacity,
    instructorType: proposal.instructorType,
    recommendedTeacher: proposal.instructorName.trim() || null,
    equipment: proposal.equipment,
    referenceLinks: [...(reference ? [reference] : []), ...(proposal.referenceLinks?.slice(1) ?? [])],
  };
}

export function createClient(baseUrl = "/api/v1", fetcher = fetch, { onSignedOut } = {}) {
  // 갱신 토큰은 한 번만 쓸 수 있어, 여러 요청이 함께 만료돼도 갱신은 한 번만 보냅니다.
  let refreshing = null;
  function refreshSession() {
    refreshing ??= request("/auth/refresh", { method: "POST" }, false).finally(() => {
      refreshing = null;
    });
    return refreshing;
  }
  // 갱신이 거절됐을 때만 로그인이 풀린 것입니다. 서버 장애나 연결 끊김은 그대로 알려 다시 시도하게 합니다.
  const isSignedOut = ({ status, code }) => status === 401 || code === "PASSWORD_CHANGE_REQUIRED";
  // 목록 끝까지 받습니다. 시간표처럼 한 화면에 모두 보여야 하는 곳에 씁니다.
  async function requestAll(path) {
    const items = [];
    let cursor;
    do {
      const query = new URLSearchParams({ limit: 50, ...(cursor ? { cursor } : {}) });
      const page = await request(`${path}${path.includes("?") ? "&" : "?"}${query}`);
      items.push(...page.items);
      cursor = page.nextCursor;
    } while (cursor);
    return { items };
  }
  async function request(path, { method = "GET", body } = {}, retry = true) {
    let response;
    try {
      response = await fetcher(`${baseUrl.replace(/\/$/, "")}${path}`, {
        method,
        credentials: "include",
        headers:
          body === undefined
            ? { Accept: "application/json" }
            : {
                Accept: "application/json",
                "Content-Type": "application/json",
              },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      });
    } catch {
      throw new Error("서버에 연결하지 못했습니다. 연결 상태를 확인해 주세요.");
    }
    const data =
      response.status === 204 ? null : await response.json().catch(() => null);
    // 접속 쿠키는 30분 뒤 브라우저가 지웁니다. 그때 서버는 만료가 아니라 미로그인으로 답하므로 함께 갱신해 봅니다.
    const signedOut = ["TOKEN_EXPIRED", "UNAUTHORIZED"].includes(data?.error?.code);
    if (response.status === 401 && signedOut && retry && !path.startsWith("/auth/")) {
      const failure = await refreshSession().then(() => null, (error) => error);
      if (!failure) return request(path, { method, body }, false);
      if (!isSignedOut(failure)) throw failure;
      if (path !== "/users/me") onSignedOut?.();
    }
    if (!response.ok) {
      const error = new Error(errorMessage(data?.error, response.status));
      error.code = data?.error?.code;
      error.status = response.status;
      error.details = data?.error?.details;
      throw error;
    }
    return data;
  }
  return {
    notifications: ({ cursor } = {}) =>
      request(
        `/notifications?${new URLSearchParams({ limit: 20, ...(cursor ? { cursor } : {}) })}`,
      ).then((page) => ({ ...page, items: page.items.map(normalizeNotification) })),
    unreadCount: () => request("/notifications/unread-count"),
    readNotification: (id) =>
      request(`/notifications/${encodeURIComponent(id)}/read`, {
        method: "PATCH",
      }),
    readAllNotifications: () =>
      request("/notifications/read-all", { method: "POST" }),
    usernameCheck: (username) =>
      request(`/auth/username-check?${new URLSearchParams({ username })}`),
    signupCode: (code) => request(`/auth/signup-codes/${encodeURIComponent(code)}`),
    courses: () => requestAll("/enrollments/courses").then(normalizePage),
    // 취소한 신청은 뺍니다. 시간은 신청 기록에 있는 것을 써서, 수업이 시작돼 목록에서 빠져도 요일을 압니다.
    enrollments: async () => {
      const { items } = await requestAll("/users/me/enrollments");
      return {
        items: items
          .filter(({ status }) => status !== "CANCELLED")
          .map((item) => ({
            ...item,
            title: item.title ?? item.courseTitle,
            courseTime: fullDay(item.courseTime ?? item.schedule?.label),
          })),
      };
    },
    enroll: (proposalId) =>
      request("/enrollments", { method: "POST", body: { proposalId } }),
    cancelEnrollment: (id) =>
      request(`/enrollments/${id}`, { method: "DELETE" }),
    similar: (body) =>
      request("/proposals/similar-check", { method: "POST", body }),
    me: async () => {
      const user = await request("/users/me");
      return { ...user, classNumber: user.classNumber ?? user.classNo };
    },
    login: (body) => request("/auth/login", { method: "POST", body }),
    signup: (body) => request("/auth/signup", { method: "POST", body }),
    pendingUsers: () => requestAll("/admin/users?status=PENDING"),
    approveUsers: (userIds) =>
      request("/admin/users/bulk-approve", { method: "POST", body: { userIds } }),
    // 승인 대기가 아닌 학생·선생님 계정. 이름, 아이디, 학번으로 찾습니다.
    accounts: async (q) => {
      const { items } = await requestAll(`/admin/users?${new URLSearchParams(q ? { q } : {})}`);
      return {
        items: items.filter(
          ({ role, status }) =>
            ["STUDENT", "TEACHER"].includes(role) && ["ACTIVE", "SUSPENDED"].includes(status),
        ),
      };
    },
    setUserStatus: (id, status, reason) =>
      request(`/admin/users/${id}/status`, { method: "PATCH", body: { status, reason } }),
    resetPassword: (id) => request(`/admin/users/${id}/password-reset`, { method: "POST" }),
    changePassword: (body) => request("/users/me/password", { method: "PATCH", body }),
    rejectUser: (id, reason) =>
      request(`/admin/users/${id}/reject`, { method: "POST", body: { reason } }),
    signupCodes: () => requestAll("/admin/signup-codes"),
    createSignupCode: (body) => request("/admin/signup-codes", { method: "POST", body }),
    revokeSignupCode: (id) =>
      request(`/admin/signup-codes/${id}/revoke`, { method: "POST" }),
    logout: () => request("/auth/logout", { method: "POST" }),
    list: ({ cursor, ...filters } = {}) =>
      request(
        `/proposals?${new URLSearchParams(Object.entries({ ...filters, limit: 20, ...(cursor ? { cursor } : {}) }).filter(([, v]) => v !== "" && v != null))}`,
      ).then(normalizePage),
    detail: (id) => request(`/proposals/${id}`).then(normalizeProposal),
    create: async (draft) => {
      const semester = await request("/semesters/current");
      return request("/proposals", {
        method: "POST",
        body: {
          ...proposalBody(draft, semester.id),
          ...(draft.publishForSurvey ? { publishForSurvey: true } : {}),
          ...(draft.continueNew ? { continueNew: true } : {}),
        },
      }).then(normalizeProposal);
    },
    updateProposal: (id, proposal) =>
      request(`/proposals/${id}`, {
        method: "PUT",
        body: proposalBody(proposal, proposal.semesterId),
      }).then(normalizeProposal),
    deleteProposal: (id) => request(`/proposals/${id}`, { method: "DELETE" }),
    submitProposal: (id) =>
      request(`/proposals/${id}/submit`, { method: "POST" }).then(normalizeProposal),
    teacherProposals: ({ cursor } = {}) =>
      request(
        `/teacher/proposals?${new URLSearchParams({ limit: 20, ...(cursor ? { cursor } : {}) })}`,
      ).then(normalizePage),
    timeSlots: async () => {
      const { items } = await request("/time-slots");
      return { items: items.map(normalizeSlot) };
    },
    acceptProposal: (id, body) =>
      request(`/teacher/proposals/${id}/accept`, { method: "POST", body }).then(normalizeProposal),
    closeProposalVote: (id) =>
      request(`/teacher/proposals/${id}/close-vote`, { method: "POST" }).then(normalizeProposal),
    confirmProposal: (id, body) =>
      request(`/teacher/proposals/${id}/confirm`, { method: "POST", body }).then(normalizeProposal),
    interest: (id, body) =>
      request(`/proposals/${id}/interest`, { method: "PUT", body }),
    cancelInterest: (id) =>
      request(`/proposals/${id}/interest`, { method: "DELETE" }),
    votableProposals: ({ cursor } = {}) =>
      request(
        `/proposals/votable${cursor ? `?${new URLSearchParams({ cursor })}` : ""}`,
      ).then(normalizePage),
    vote: async (id) => {
      const vote = await request(`/proposals/${id}/vote`);
      return {
        ...vote,
        deadline: vote.voteEndAt ?? vote.deadline,
        slots: (vote.items ?? vote.slots).map(normalizeSlot),
        responses: (vote.myResponses ?? vote.responses ?? []).map((response) => ({
          slotId: response.timeSlotId ?? response.slotId,
          availability: response.availability,
        })),
      };
    },
    submitVote: (id, body) =>
      request(`/proposals/${id}/vote`, {
        method: "PUT",
        body: {
          responses: body.responses.map(({ slotId, timeSlotId, availability }) => ({
            timeSlotId: timeSlotId ?? slotId,
            availability,
          })),
        },
      }),
    result: async (id) => {
      const result = await request(`/proposals/${id}/vote/result`);
      const slots = (result.items ?? result.slots).map(normalizeSlot);
      return {
        ...result,
        slots,
        totalRespondents: result.totalRespondents ?? slots[0]?.totalVoters ?? 0,
      };
    },
    myInterests: async () => {
      const page = await requestAll("/users/me/interests");
      return {
        ...page,
        items: page.items.map((item) => normalizeProposal(
          item.proposal ? { ...item.proposal, myInterest: item.interest } : item,
        )),
      };
    },
    // 투표가 끝난 뒤에도 남는 내 투표 기록
    myVotes: async () => {
      const page = await requestAll("/users/me/votes");
      return {
        ...page,
        items: page.items.map(({ responses, ...item }) => ({
          ...normalizeProposal(item),
          answers: responses.map(({ dayOfWeek, availability }) => ({ day: weekdays[dayOfWeek - 1], availability })),
        })),
      };
    },
    myProposals: () => requestAll("/users/me/proposals").then(normalizePage),
  };
}
