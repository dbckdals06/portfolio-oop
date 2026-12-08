/* =========================================================
 * views.js — 화면 표시를 책임지는 객체들 (규칙은 모름)
 *   CardRenderer     : 항목 목록 → 카드 그리드
 *   TimelineRenderer : 항목 목록 → 타임라인
 *   ControlBar       : 태그 버튼·정렬 선택을 그리고, 사용자 입력을 알려 준다
 *
 * 두 Renderer는 상속 관계가 아니지만 같은 메서드 render(items)를 가진다.
 * PortfolioSection은 이 약속만 알고 있으므로 어떤 Renderer든 바꿔 끼울 수 있다.
 * ========================================================= */

/** 작은 DOM 생성 도우미. 내용은 textContent로 넣어 HTML이 섞여 들어가지 않게 한다. */
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = text;
  return node;
}

/** 항목 목록을 카드 그리드로 그린다. */
class CardRenderer {
  #container;
  #emptyMessage;
  #showYearTag;

  /**
   * @param {HTMLElement} container 카드를 넣을 요소 (.cards)
   * @param {{emptyMessage?: string, showYearTag?: boolean}} options
   */
  constructor(container, { emptyMessage = "표시할 항목이 없습니다.", showYearTag = false } = {}) {
    this.#container = container;
    this.#emptyMessage = emptyMessage;
    this.#showYearTag = showYearTag;
  }

  render(items) {
    this.#container.replaceChildren();
    if (items.length === 0) {
      this.#container.append(el("p", "empty", this.#emptyMessage));
      return;
    }
    for (const item of items) this.#container.append(this.#createCard(item));
  }

  #createCard(item) {
    // 링크가 있으면 <a>, 없으면 <div> — 모양(.card)은 같다
    const card = el(item.link ? "a" : "div", "card");
    if (item.link) {
      card.href = item.link;
      card.target = "_blank";
      card.rel = "noopener";
    }
    card.append(el("h3", null, item.title), el("p", null, item.description));

    const tagNames = [...item.tags];
    if (this.#showYearTag && item.year !== null) tagNames.push(String(item.year));
    if (tagNames.length > 0) {
      const tags = el("div", "tags");
      for (const name of tagNames) tags.append(el("span", "tag", name));
      card.append(tags);
    }
    return card;
  }
}

/** 항목 목록을 타임라인(<ul class="timeline">)으로 그린다. */
class TimelineRenderer {
  #container;
  #emptyMessage;

  constructor(container, { emptyMessage = "표시할 항목이 없습니다." } = {}) {
    this.#container = container;
    this.#emptyMessage = emptyMessage;
  }

  render(items) {
    this.#container.replaceChildren();
    if (items.length === 0) {
      this.#container.append(el("li", "empty", this.#emptyMessage));
      return;
    }
    for (const item of items) {
      const li = el("li");
      li.append(
        el("div", "when", item.year ?? ""),
        el("strong", null, item.title),
        el("br"),
        el("span", "muted", item.description)
      );
      this.#container.append(li);
    }
  }
}

/**
 * 태그 필터 버튼과 정렬 선택 상자를 그린다.
 * 직접 상태를 바꾸지 않고, 사용자가 무엇을 눌렀는지만 콜백으로 알린다.
 */
class ControlBar {
  static ORDER_LABELS = { registered: "기본순", newest: "최신순", oldest: "오래된순" };

  #container;
  #buttons = new Map(); // 태그(null = 전체) → 버튼
  #select;

  /**
   * @param {HTMLElement} container
   * @param {string[]} tags 표시할 태그
   * @param {{onTag: (tag: string|null) => void, onOrder: (order: string) => void}} handlers
   */
  constructor(container, tags, { onTag, onOrder }) {
    this.#container = container;
    this.#container.replaceChildren();

    const group = el("div", "filter-tags");
    for (const tag of [null, ...tags]) {
      const btn = el("button", "tag filter-btn", tag ?? "전체");
      btn.type = "button";
      btn.dataset.tag = tag ?? "";
      btn.addEventListener("click", () => onTag(tag));
      this.#buttons.set(tag, btn);
      group.append(btn);
    }

    this.#select = el("select", "order-select");
    this.#select.setAttribute("aria-label", "정렬");
    for (const [value, label] of Object.entries(ControlBar.ORDER_LABELS)) {
      const opt = el("option", null, label);
      opt.value = value;
      this.#select.append(opt);
    }
    this.#select.addEventListener("change", () => onOrder(this.#select.value));

    this.#container.append(group, this.#select);
  }

  /** 현재 상태(ListQuery의 값)를 화면에 반영한다. */
  sync(tag, order) {
    for (const [key, btn] of this.#buttons) {
      btn.classList.toggle("active", key === tag);
      btn.setAttribute("aria-pressed", String(key === tag));
    }
    this.#select.value = order;
  }
}
