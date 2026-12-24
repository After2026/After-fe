// 서비스 흐름을 보여 주는 예시 시간표입니다. 실제 수업 데이터가 아닙니다.
// 방과후는 월·수 8~10교시에 열립니다. 앞의 둘이 월요일, 뒤의 둘이 수요일입니다.
const samples = [
  { title: "백엔드 입문 과정", category: "IT", status: "개설 확정" },
  { title: "실험으로 배우는 화학 1", category: "SUBJECT", status: "개설 확정" },
  { title: "현직 개발자와 포트폴리오 리뷰", category: "CAREER", status: "일정 투표 중" },
  { title: "3D 프린팅으로 생활용품 만들기", category: "IT", status: "개설 확정" },
];

export default function WeekTimetable() {
  return (
    <div className="week">
      <table>
        <caption>
          방과후 시간표 <span>예시</span>
        </caption>
        <thead>
          <tr>
            <th scope="col" aria-label="교시" />
            {["월요일", "수요일"].map((day) => (
              <th scope="colgroup" colSpan={2} key={day}>{day}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">8교시</th>
            {samples.map(({ title, category, status }) => (
              <td className={`cat-${category}`} rowSpan={3} key={title}>
                <b>{title}</b>
                <small>{status}</small>
              </td>
            ))}
          </tr>
          {[9, 10].map((period) => (
            <tr key={period}>
              <th scope="row">{period}교시</th>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
