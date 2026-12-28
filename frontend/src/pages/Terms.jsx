import { useState } from "react";
import { Link } from "react-router-dom";
import { Dialog, useTitle } from "../ui";

// 서버가 실제로 저장하고 지우는 것만 적습니다. 저장 항목이 바뀌면 여기도 함께 고칩니다.
const unconfirmed = "학교 확인 전 초안이에요. 시행일, 문의처, 계정 보관 기간은 학교가 정하면 여기에 적어요.";

export const documents = {
  terms: {
    title: "이용약관",
    path: "/terms",
    sections: [
      ["무엇을 하는 서비스인가요", ["학생이 방과후 수업을 제안하고, 관심 표시와 일정 투표를 거쳐 개설된 수업을 신청하는 서비스예요."]],
      ["계정", [
        "학교에서 받은 인증번호로 가입하고, 학번 하나로 계정 하나만 만들 수 있어요.",
        "내 이름과 학번으로 가입해야 해요. 다른 사람의 정보로 가입하면 학교 관리자가 계정을 정지할 수 있어요.",
        "선생님 계정은 학교 관리자가 승인한 뒤에 쓸 수 있어요.",
      ]],
      ["제안과 투표", [
        "올린 제안은 로그인한 학생과 선생님이 볼 수 있어요. 다른 학생에게 제안자는 학년, 반, 성만 보여요.",
        "일정 투표가 열리기 전까지 내 제안을 고치거나 지울 수 있어요.",
      ]],
      ["수강신청", [
        "신청은 정해진 기간에만 할 수 있고, 그 기간 안에 취소할 수 있어요.",
        "접수 대기는 아직 확정이 아니에요. 정원이 차면 배정되지 않을 수 있어요.",
        "신청 인원이 모자라면 수업이 폐강될 수 있어요.",
      ]],
    ],
  },
  privacy: {
    title: "개인정보 수집·이용 안내",
    path: "/privacy",
    sections: [
      ["모으는 정보", [
        "가입할 때: 아이디, 비밀번호(알아볼 수 없게 바꿔 저장), 이름. 학생은 학번, 학년, 반도 받아요. 이메일은 적은 사람만 저장해요.",
        "쓰는 동안: 제안, 관심 표시와 의견, 일정 투표 응답, 수강신청 기록",
        "로그인할 때: 접속 시각, IP 주소, 브라우저 종류",
      ]],
      ["쓰는 곳", [
        "우리 학교 학생과 선생님인지 확인하고 대상 학년에 맞는 수업을 보여 줄 때",
        "수업 개설을 정하고 수강신청을 처리할 때",
        "수업 소식을 알리고, 비밀번호를 다시 정하고, 부정한 로그인을 막을 때",
      ]],
      ["보관 기간", [
        "관심 표시와 일정 투표 응답은 학기가 끝나면 지우고 통계만 남겨요.",
        "계정과 수강신청 기록의 보관 기간은 학교가 정해요.",
      ]],
      ["동의하지 않을 때", ["동의하지 않을 수 있어요. 다만 필요한 정보라서 동의하지 않으면 가입할 수 없어요."]],
      ["고치거나 지우고 싶을 때", ["학교 관리자에게 말해 주세요."]],
    ],
  },
};

function Sections({ sections, heading: Heading }) {
  return (
    <div className="document">
      <p className="warning">{unconfirmed}</p>
      {sections.map(([title, lines]) => (
        <section key={title}>
          <Heading>{title}</Heading>
          <ul>{lines.map((line) => <li key={line}>{line}</li>)}</ul>
        </section>
      ))}
    </div>
  );
}

export function DocumentPage({ name }) {
  const { title, sections } = documents[name];
  useTitle(title);
  return (
    <section className="document-page">
      <div className="page-heading"><h1>{title}</h1></div>
      <div className="panel"><Sections sections={sections} heading="h2" /></div>
      <Link className="text-link" to="/signup">회원가입으로</Link>
    </section>
  );
}

// 가입 화면에서는 쓰던 내용이 남도록 창으로 엽니다.
export function DocumentButton({ name }) {
  const [open, setOpen] = useState(false);
  const { title, sections } = documents[name];
  return (
    <>
      <button type="button" className="link-button" aria-label={`${title} 내용 보기`} onClick={() => setOpen(true)}>
        내용 보기
      </button>
      <Dialog open={open} onClose={() => setOpen(false)} title={title}>
        <Sections sections={sections} heading="h3" />
        <div className="form-actions">
          <button type="button" onClick={() => setOpen(false)}>닫기</button>
        </div>
      </Dialog>
    </>
  );
}
