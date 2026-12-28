import { Poster } from "./ui";

// 첫 화면의 예시 시간표입니다. 실제 수업 데이터가 아닙니다.
// 방과후는 월요일과 수요일 8~10교시에만 열립니다.
const days = [
  ["월요일", [
    { category: "IT", targetGrades: [1, 2, 3], title: "백엔드 입문 과정" },
    { category: "SUBJECT", targetGrades: [1, 2, 3], title: "실험으로 배우는 화학 1" },
  ]],
  ["수요일", [
    { category: "IT", targetGrades: [1, 2], title: "3D 프린팅으로 생활용품 만들기" },
    { category: "ETC", targetGrades: [1, 2], title: "보드게임으로 배우는 확률" },
  ]],
];

export default function WeekTimetable() {
  return (
    <section className="week">
      <h2>개설되면 시간표에 올라가요 <small>예시 시간표</small></h2>
      <div className="week-days">
        {days.map(([day, courses]) => (
          <div className="week-day" key={day}>
            <h3>{day} <span>8~10교시</span></h3>
            <div aria-hidden="true">
              {courses.map((course) => <Poster p={course} sample key={course.title} />)}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
