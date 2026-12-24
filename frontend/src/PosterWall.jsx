import { Poster } from "./ui";

// 첫 화면과 로그인에 쓰는 예시 포스터입니다. 실제 제안 데이터가 아닙니다.
const samples = [
  { id: 1, category: "IT", targetGrades: [1, 2, 3], title: "파이썬으로 디스코드 봇 만들기" },
  { id: 3, category: "ARTS_PE", targetGrades: [1, 2], title: "아카펠라 발성 앙상블" },
  { id: 6, category: "SUBJECT", targetGrades: [2, 3], title: "실험으로 배우는 화학 1" },
  { id: 9, category: "CAREER", targetGrades: [1, 2, 3], title: "현직 개발자와 포트폴리오 리뷰" },
];

export default function PosterWall({ count = samples.length }) {
  return (
    <div className="poster-wall" aria-hidden="true">
      {samples.slice(0, count).map((sample) => (
        <Poster key={sample.id} p={sample} />
      ))}
    </div>
  );
}
