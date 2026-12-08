/* =========================================================
 * tests.js — 확인 사례. tests/test.html 을 브라우저로 열면 실행된다.
 * 각 사례는 [구분, 이름, 입력·요청, 예상 결과, 실제 결과를 만드는 함수]로 구성.
 * ========================================================= */

const CASES = [];
function check(category, name, input, expected, run) {
  CASES.push({ category, name, input, expected, run });
}

/* ---------- 테스트 도우미 ---------- */
const clone = (o) => JSON.parse(JSON.stringify(o));
const titles = (items) => items.map((i) => i.title).join(", ");
const sandbox = () => document.createElement("div");

/** 실제 data.js 데이터로 프로젝트 섹션을 새로 만든다 (사례끼리 영향 없도록 매번 새로) */
function makeProjects(raw = PORTFOLIO_DATA.projects) {
  const list = sandbox();
  const controls = sandbox();
  const collection = new ItemCollection();
  collection.addAll(clone(raw));
  const section = new PortfolioSection({
    collection,
    renderer: new CardRenderer(list, { emptyMessage: "조건에 맞는 프로젝트가 없습니다.", showYearTag: true }),
    controlsContainer: controls,
  });
  section.refresh();
  return { section, collection, list, controls };
}
const cardTitles = (list) => [...list.querySelectorAll(".card h3")].map((h) => h.textContent).join(", ");
const errorOf = (fn) => {
  try { fn(); return "등록됨"; } catch (e) { return `${e.name}: ${e.message}`; }
};

/* ---------- 정상 동작 ---------- */
check("정상", "N1 처음 표시", "페이지 로드", "Personal Portfolio, 오하아사 운세 웹사이트, Workout Log (계획 중)", () => {
  const { list } = makeProjects();
  return cardTitles(list);
});

check("정상", "N2 태그 필터", 'selectTag("Web")', "Personal Portfolio, 오하아사 운세 웹사이트", () => {
  const { section, list } = makeProjects();
  section.selectTag("Web");
  return cardTitles(list);
});

check("정상", "N3 오래된순 정렬", 'setOrder("oldest")', "오하아사 운세 웹사이트, Personal Portfolio, Workout Log (계획 중)", () => {
  const { section, list } = makeProjects();
  section.setOrder("oldest");
  return cardTitles(list); // 연도 없는 Workout Log 는 맨 뒤
});

check("정상", "N4 필터 + 정렬 조합", 'selectTag("Web") → setOrder("oldest")', "오하아사 운세 웹사이트, Personal Portfolio", () => {
  const { section, list } = makeProjects();
  section.selectTag("Web");
  section.setOrder("oldest");
  return cardTitles(list);
});

check("정상", "N5 필터 버튼 클릭(실제 DOM 이벤트)", '"Idea" 버튼 클릭', "Workout Log (계획 중) / 활성 버튼: Idea", () => {
  const { list, controls } = makeProjects();
  controls.querySelector('button[data-tag="Idea"]').click();
  const active = controls.querySelector("button.active").textContent;
  return `${cardTitles(list)} / 활성 버튼: ${active}`;
});

/* ---------- 경계·예외 ---------- */
check("경계·예외", "E1 제목 누락", '{ title: "  " }', "ValidationError: 제목이 비어 있습니다.", () =>
  errorOf(() => new PortfolioItem({ title: "  " }))
);

check("경계·예외", "E2 범위 밖 연도", '{ title: "A", year: 1999 }', "ValidationError: 연도가 올바르지 않습니다: 1999", () =>
  errorOf(() => new PortfolioItem({ title: "A", year: 1999 }))
);

check("경계·예외", "E3 잘못된 링크", '{ link: "javascript:alert(1)" }', "ValidationError: 'A': 링크는 http:// 또는 https:// 로 시작해야 합니다.", () =>
  errorOf(() => new PortfolioItem({ title: "A", link: "javascript:alert(1)" }))
);

check("경계·예외", "E4 중복 제목", '"Personal Portfolio" 한 번 더 add', "ValidationError: 'Personal Portfolio': 같은 제목의 항목이 이미 있습니다.", () => {
  const { collection } = makeProjects();
  return errorOf(() => collection.add(new PortfolioItem({ title: "Personal Portfolio" })));
});

check("경계·예외", "E5 활동에 연도 누락", "requireYear 목록에 year: null 항목", "ValidationError: '봉사활동': 이 목록의 항목은 연도가 필요합니다.", () => {
  const activities = new ItemCollection({ requireYear: true });
  return errorOf(() => activities.add(new PortfolioItem({ title: "봉사활동" })));
});

check("경계·예외", "E6 데이터 일부만 잘못됨", "정상 3개 + 제목 빈 항목 1개", "카드 3개 표시, 거부 1개(제목이 비어 있습니다.)", () => {
  const raw = [...clone(PORTFOLIO_DATA.projects), { title: "", tags: ["Web"] }];
  const collection = new ItemCollection();
  const { rejected } = collection.addAll(raw);
  const list = sandbox();
  new CardRenderer(list).render(collection.all());
  return `카드 ${list.querySelectorAll(".card").length}개 표시, 거부 ${rejected.length}개(${rejected[0].reason})`;
});

check("경계·예외", "E7 빈 목록", "프로젝트 데이터 []", "조건에 맞는 프로젝트가 없습니다.", () => {
  const { list } = makeProjects([]);
  return list.textContent;
});

check("경계·예외", "E8 HTML이 섞인 제목", '{ title: "<b>굵게</b>" }', "텍스트로 표시됨, <b> 요소 0개", () => {
  const list = sandbox();
  new CardRenderer(list).render([new PortfolioItem({ title: "<b>굵게</b>" })]);
  const shownAsText = list.querySelector("h3").textContent === "<b>굵게</b>";
  return `${shownAsText ? "텍스트로 표시됨" : "HTML로 해석됨"}, <b> 요소 ${list.querySelectorAll("b").length}개`;
});

/* ---------- 상태 유지 ---------- */
check("상태 유지", "S1 없는 태그 요청 거부", 'selectTag("Web") → selectTag("Java")', "false / tag=Web / Personal Portfolio, 오하아사 운세 웹사이트", () => {
  const { section, list } = makeProjects();
  section.selectTag("Web");
  const ok = section.selectTag("Java");
  return `${ok} / tag=${section.state.tag} / ${cardTitles(list)}`;
});

check("상태 유지", "S2 잘못된 정렬 요청 거부", 'setOrder("newest") → setOrder("random")', "false / order=newest", () => {
  const { section } = makeProjects();
  section.setOrder("newest");
  const ok = section.setOrder("random");
  return `${ok} / order=${section.state.order}`;
});

check("상태 유지", "S3 필터 해제 시 원래 목록", 'selectTag("Idea") → clearTag()', "Personal Portfolio, 오하아사 운세 웹사이트, Workout Log (계획 중)", () => {
  const { section, list } = makeProjects();
  section.selectTag("Idea");
  section.clearTag();
  return cardTitles(list);
});

check("상태 유지", "S4 조작 후 원본 순서 불변", "Web 필터 + 오래된순 후 collection.all()", "Personal Portfolio, 오하아사 운세 웹사이트, Workout Log (계획 중)", () => {
  const { section, collection } = makeProjects();
  section.selectTag("Web");
  section.setOrder("oldest");
  return titles(collection.all());
});

check("상태 유지", "S5 다른 섹션에 영향 없음", 'projects.selectTag("Idea")', "projects 1개 / automotive 3개", () => {
  const projects = makeProjects();
  const autoList = sandbox();
  const autoCol = new ItemCollection();
  autoCol.addAll(clone(PORTFOLIO_DATA.automotive));
  const automotive = new PortfolioSection({ collection: autoCol, renderer: new CardRenderer(autoList) });
  automotive.refresh();
  projects.section.selectTag("Idea");
  return `projects ${projects.list.querySelectorAll(".card").length}개 / automotive ${autoList.querySelectorAll(".card").length}개`;
});

check("상태 유지", "S6 항목은 밖에서 못 바꿈", "원본 tags 배열 수정, item.tags.push 시도", "tags=Web / push 차단됨", () => {
  const raw = ["Web"];
  const item = new PortfolioItem({ title: "A", tags: raw });
  raw.push("Hacked");
  let blocked = false;
  try { item.tags.push("X"); } catch { blocked = true; }
  return `tags=${item.tags.join(",")} / push ${blocked ? "차단됨" : "허용됨"}`;
});

/* ---------- 확장·변경 ---------- */
check("확장·변경", "X1 새 프로젝트 추가", 'data에 { title: "성적 관리 프로그램", year: 2026, tags: ["Java"] } 추가', "카드 4개 / Java 버튼 생성됨 / Java 필터 → 성적 관리 프로그램", () => {
  const raw = [...clone(PORTFOLIO_DATA.projects), { title: "성적 관리 프로그램", year: 2026, tags: ["Java"] }];
  const { section, list, controls } = makeProjects(raw);
  const count = list.querySelectorAll(".card").length;
  const hasBtn = !!controls.querySelector('button[data-tag="Java"]');
  section.selectTag("Java");
  return `카드 ${count}개 / Java 버튼 ${hasBtn ? "생성됨" : "없음"} / Java 필터 → ${cardTitles(list)}`;
});

check("확장·변경", "X2 기존 태그로 추가", 'data에 { title: "팀 프로젝트", year: 2026, tags: ["Web"] } 추가 → Web 필터 + 최신순', "Personal Portfolio, 팀 프로젝트, 오하아사 운세 웹사이트", () => {
  const raw = [...clone(PORTFOLIO_DATA.projects), { title: "팀 프로젝트", year: 2026, tags: ["Web"] }];
  const { section, list } = makeProjects(raw);
  section.selectTag("Web");
  section.setOrder("newest");
  return cardTitles(list); // 같은 2026년끼리는 등록 순서 유지
});

check("확장·변경", "X3 다른 표시 방식으로 교체", "같은 활동 데이터를 CardRenderer로 표시", "카드 2개: 컴퓨터공학부 학생회 집행부장, 컴퓨터공학부 학생회 · 과대표", () => {
  const col = new ItemCollection({ requireYear: true });
  col.addAll(clone(PORTFOLIO_DATA.activities));
  const list = sandbox();
  new PortfolioSection({ collection: col, renderer: new CardRenderer(list) }).refresh();
  return `카드 ${list.querySelectorAll(".card").length}개: ${cardTitles(list)}`;
});

/* ---------- 실행 ---------- */
function runAll() {
  return CASES.map((c) => {
    let actual;
    try { actual = String(c.run()); } catch (e) { actual = `오류: ${e.message}`; }
    return { ...c, actual, pass: actual === c.expected };
  });
}
