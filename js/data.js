/* =========================================================
 * data.js — 포트폴리오 콘텐츠 (여기만 고치면 페이지 내용이 바뀐다)
 *
 * 새 항목 추가 방법: 해당 배열에 객체 하나를 추가한다.
 *   title       (필수) 비어 있으면 등록 거부
 *   year        (선택) 2000~2100 정수. activities 는 필수
 *   description (선택)
 *   tags        (선택) 문자열 배열. projects 는 이 태그로 필터 버튼이 자동 생성됨
 *   link        (선택) http:// 또는 https:// 로 시작
 * ========================================================= */
const PORTFOLIO_DATA = {
  activities: [
    {
      title: "컴퓨터공학부 학생회 집행부장",
      year: 2026,
      description:
        "학생회 집행부를 이끌며 학과 행사의 기획과 운영을 맡고 있습니다. 역할을 나누고 일정을 조율하며, 여러 사람이 함께 하나의 결과를 만들어 내는 과정을 배우고 있습니다.",
    },
    {
      title: "컴퓨터공학부 학생회 · 과대표",
      year: 2025,
      description:
        "학생회원으로 학과 행사를 함께 준비하는 한편, 과대표로서 학우들의 의견을 모으고 학과와 학생 사이의 소통 창구 역할을 했습니다.",
    },
  ],

  projects: [
    {
      title: "Personal Portfolio",
      year: 2026,
      description:
        "GitHub Pages로 직접 배포한 이 페이지입니다. 콘텐츠를 데이터로 분리하고, JavaScript 객체가 항목 관리·조건 판단·화면 표시를 나누어 맡도록 구성했습니다.",
      tags: ["Web", "HTML/CSS", "JavaScript"],
    },
    {
      title: "오하아사 운세 웹사이트",
      year: 2025,
      description: "일본 아침 방송 '오하아사'의 별자리 운세를 간단한 설문을 통해 확인할 수 있는 웹사이트입니다.",
      tags: ["Web", "팀 프로젝트"],
    },
    {
      title: "Workout Log (계획 중)",
      year: null,
      description: "운동 기록을 분석하고 부위별 볼륨을 시각화해 주는 웹 앱을 구상하고 있습니다.",
      tags: ["Idea", "Data"],
    },
  ],

  automotive: [
    {
      title: "왜 자동차인가",
      description:
        "엔진과 서스펜션 같은 기계 장치부터 센서와 전자 제어까지, 자동차는 수많은 시스템이 맞물려 움직입니다. 그 구조를 손으로 직접 이해해 보고 싶습니다.",
      tags: ["Mechanical", "Curiosity"],
    },
    {
      title: "컴공 × 정비",
      description:
        "요즘 자동차는 수십 개의 ECU와 소프트웨어로 제어됩니다. 진단 장비, 차량 네트워크, 전기차 시스템처럼 컴퓨터공학 지식이 강점이 되는 영역에 관심이 있습니다.",
      tags: ["ECU", "Diagnostics", "EV"],
    },
    {
      title: "Next Step",
      description:
        "아직은 탐색 단계입니다. 기초 정비 지식을 쌓고, 자동차정비기능사 같은 자격증을 알아보며 이 길이 저에게 맞는지 직접 확인해 보려 합니다.",
      tags: ["Learning", "Certification"],
    },
  ],
};
