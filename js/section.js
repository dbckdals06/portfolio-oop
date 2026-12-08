/* =========================================================
 * section.js — 섹션 하나의 요청 처리 흐름을 책임지는 객체
 *
 *   사용자 요청 → PortfolioSection
 *                   ├─ ListQuery 에게 "조건 바꿔 줘"     (유효한지는 Query가 판단)
 *                   ├─ ItemCollection 에게 "맞는 항목 줘" (원본은 그대로, 복사본 반환)
 *                   ├─ Renderer 에게 "이 목록 그려 줘"
 *                   └─ ControlBar 에게 "버튼 상태 맞춰 줘"
 *
 * 섹션마다 자기 Query를 따로 가지므로 한 섹션의 조작이 다른 섹션에 영향을 주지 않는다.
 * ========================================================= */
class PortfolioSection {
  #collection;
  #renderer;
  #query;
  #controls = null;

  /**
   * @param {{collection: ItemCollection, renderer: {render(items): void}, controlsContainer?: HTMLElement}} parts
   *   controlsContainer 를 주면 태그 필터·정렬 기능이 켜진다.
   */
  constructor({ collection, renderer, controlsContainer = null }) {
    this.#collection = collection;
    this.#renderer = renderer;
    this.#query = new ListQuery(collection.tags());

    if (controlsContainer) {
      this.#controls = new ControlBar(controlsContainer, collection.tags(), {
        onTag: (tag) => (tag === null ? this.clearTag() : this.selectTag(tag)),
        onOrder: (order) => this.setOrder(order),
      });
    }
  }

  /** 현재 상태 확인용 (테스트·디버깅) */
  get state() {
    return { tag: this.#query.tag, order: this.#query.order };
  }

  /** 지금 화면에 보여야 할 항목들 */
  visibleItems() {
    return this.#collection.findAll(this.#query);
  }

  /** 태그 선택 요청. 거부되면 화면도 상태도 그대로 둔다. */
  selectTag(tag) {
    const ok = this.#query.selectTag(tag);
    if (ok) this.refresh();
    return ok;
  }

  clearTag() {
    this.#query.clearTag();
    this.refresh();
  }

  /** 정렬 변경 요청. 거부되면 화면도 상태도 그대로 둔다. */
  setOrder(order) {
    const ok = this.#query.setOrder(order);
    if (ok) this.refresh();
    else this.#controls?.sync(this.#query.tag, this.#query.order); // 선택 상자를 원래 값으로 되돌림
    return ok;
  }

  /** 현재 조건으로 다시 그린다. */
  refresh() {
    this.#renderer.render(this.visibleItems());
    this.#controls?.sync(this.#query.tag, this.#query.order);
  }
}
