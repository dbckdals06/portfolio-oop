/* =========================================================
 * app.js — 조립 담당. 데이터와 객체를 연결해서 각 섹션을 만든다.
 *   새 섹션을 추가할 때는 data.js 에 배열을, 여기 SECTION_CONFIG 에 한 줄을,
 *   index.html 에 빈 컨테이너를 추가하면 된다.
 * ========================================================= */

/** 데이터 배열 → ItemCollection. 거부된 항목은 콘솔에 이유를 남긴다. */
function buildCollection(name, rawList, options) {
  const collection = new ItemCollection(options);
  const { rejected } = collection.addAll(rawList);
  for (const r of rejected) console.warn(`[${name}] 항목 등록 거부: ${r.reason}`, r.data);
  return collection;
}

const SECTION_CONFIG = [
  {
    name: "activities",
    container: "#activities-list",
    collectionOptions: { requireYear: true },
    makeRenderer: (c) => new TimelineRenderer(c, { emptyMessage: "등록된 활동이 없습니다." }),
  },
  {
    name: "projects",
    container: "#projects-list",
    controls: "#projects-controls",
    makeRenderer: (c) => new CardRenderer(c, { emptyMessage: "조건에 맞는 프로젝트가 없습니다.", showYearTag: true }),
  },
  {
    name: "automotive",
    container: "#automotive-list",
    makeRenderer: (c) => new CardRenderer(c, { emptyMessage: "등록된 항목이 없습니다." }),
  },
];

function initPortfolio(data = PORTFOLIO_DATA) {
  const sections = {};
  for (const cfg of SECTION_CONFIG) {
    const container = document.querySelector(cfg.container);
    if (!container) continue;
    const section = new PortfolioSection({
      collection: buildCollection(cfg.name, data[cfg.name] ?? [], cfg.collectionOptions),
      renderer: cfg.makeRenderer(container),
      controlsContainer: cfg.controls ? document.querySelector(cfg.controls) : null,
    });
    section.refresh();
    sections[cfg.name] = section;
  }
  return sections;
}

// 브라우저 콘솔에서 portfolio.projects.selectTag("Web") 처럼 직접 확인할 수 있도록 노출
document.addEventListener("DOMContentLoaded", () => {
  window.portfolio = initPortfolio();
});
