// 서비스 흐름을 보여 주는 예시 시간표입니다. 실제 수업 데이터가 아닙니다.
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
            {["월", "화", "수", "목", "금"].map((day) => (
              <th scope="col" key={day}>{day}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">8교시</th>
            <td className="cat-CAREER voting" rowSpan={3}>
              <b>현직 개발자와 포트폴리오 리뷰</b>
              <small>일정 투표 중</small>
            </td>
            <td className="cat-IT">
              <b>백엔드 입문 과정</b>
              <small>개설 확정</small>
            </td>
            <td className="cat-IT" rowSpan={3}>
              <b>3D 프린팅으로 생활용품 만들기</b>
              <small>개설 확정</small>
            </td>
            <td className="cat-SUBJECT">
              <b>실험으로 배우는 화학 1</b>
              <small>개설 확정</small>
            </td>
            <td />
          </tr>
          {[9, 10].map((period) => (
            <tr key={period}>
              <th scope="row">{period}교시</th>
              <td />
              <td />
              <td />
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
