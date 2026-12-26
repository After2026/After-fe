import { createClient } from "./api";
import { createDemo } from "./demo";
import { enrollmentWindowFor } from "./enrollmentSchedule";
export const demoMode = import.meta.env.VITE_DATA_MODE !== "api";
export const enrollmentWindow = enrollmentWindowFor(
  import.meta.env.VITE_ENROLLMENT_DATE,
);
export const service = demoMode
  ? createDemo(undefined, undefined, { enrollmentWindow })
  : createClient(import.meta.env.VITE_API_BASE_URL || "/api/v1", undefined, {
      onSignedOut: () => window.dispatchEvent(new Event("after:signed-out")),
    });
export const categories = {
  SUBJECT: "교과",
  ARTS_PE: "예체능",
  CAREER: "진로",
  IT: "IT",
  ETC: "기타",
};
export const statuses = {
  DRAFT: "작성 중",
  SUBMITTED: "제출됨",
  REVIEWING: "심사 중",
  SURVEYING: "수요조사 중",
  VOTING: "일정 투표 중",
  CONFIRMED: "개설 확정",
  ENROLLING: "수강신청 중",
  RUNNING: "운영 중",
  CLOSED: "폐강",
  REJECTED: "반려",
  BELOW_THRESHOLD: "인원 미달",
  ON_HOLD: "보류",
  ARCHIVED: "보관",
};
