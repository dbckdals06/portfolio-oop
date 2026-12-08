/* =========================================================
 * models.js — 콘텐츠와 조건을 책임지는 객체들 (화면을 모름)
 *   PortfolioItem  : 항목 하나의 정보 + 자기 자신에 대한 규칙
 *   ItemCollection : 여러 항목 보관, 목록 규칙, 조건에 맞는 목록 만들기
 *   ListQuery      : 사용자가 고른 조건(태그, 정렬)과 그 변경 규칙
 * ========================================================= */

/** 규칙 위반을 나타내는 예외. 어떤 규칙이 깨졌는지 메시지로 알려 준다. */
class ValidationError extends Error {
  constructor(message) {
    super(message);
    this.name = "ValidationError";
  }
}

/* ---------------------------------------------------------
 * PortfolioItem
 *   상태: 제목, 연도, 설명, 태그, 링크
 *   책임: 생성 시 스스로 규칙을 검사하고, 만들어진 뒤에는 바뀌지 않는다.
 * --------------------------------------------------------- */
class PortfolioItem {
  static MIN_YEAR = 2000;
  static MAX_YEAR = 2100;

  // # 은 private 필드: 객체 밖에서 직접 바꿀 수 없다 (캡슐화)
  #title;
  #year;
  #description;
  #tags;
  #link;

  constructor({ title, year = null, description = "", tags = [], link = null } = {}) {
    // 규칙 1. 제목은 비어 있으면 안 된다
    if (typeof title !== "string" || title.trim() === "") {
      throw new ValidationError("제목이 비어 있습니다.");
    }
    // 규칙 2. 연도는 없거나(null), 2000~2100 사이 정수여야 한다
    if (year !== null && !(Number.isInteger(year) && year >= PortfolioItem.MIN_YEAR && year <= PortfolioItem.MAX_YEAR)) {
      throw new ValidationError(`연도가 올바르지 않습니다: ${year}`);
    }
    // 규칙 3. 태그는 비어 있지 않은 문자열이어야 한다
    if (!Array.isArray(tags) || tags.some((t) => typeof t !== "string" || t.trim() === "")) {
      throw new ValidationError(`'${title}': 태그 형식이 올바르지 않습니다.`);
    }
    // 규칙 4. 링크는 없거나, http(s):// 로 시작해야 한다
    if (link !== null && !/^https?:\/\//.test(link)) {
      throw new ValidationError(`'${title}': 링크는 http:// 또는 https:// 로 시작해야 합니다.`);
    }

    this.#title = title.trim();
    this.#year = year;
    this.#description = String(description).trim();
    // 중복 태그 제거 + 동결: 밖에서 받은 배열을 고쳐도 이 객체는 영향받지 않는다
    this.#tags = Object.freeze([...new Set(tags.map((t) => t.trim()))]);
    this.#link = link;
  }

  get title() { return this.#title; }
  get year() { return this.#year; }
  get description() { return this.#description; }
  get tags() { return this.#tags; }
  get link() { return this.#link; }

  /** 이 항목이 해당 태그를 가지고 있는가? (대소문자 무시) */
  hasTag(tag) {
    const target = tag.toLowerCase();
    return this.#tags.some((t) => t.toLowerCase() === target);
  }
}

/* ---------------------------------------------------------
 * ListQuery
 *   상태: 선택된 태그(없으면 null), 정렬 방식
 *   책임: 조건 변경 요청이 유효한지 판단하고, 잘못된 요청은 거부한다.
 *         항목 하나가 조건에 맞는지 판단한다.
 * --------------------------------------------------------- */
class ListQuery {
  static ORDERS = Object.freeze(["registered", "newest", "oldest"]);

  #availableTags;
  #tag = null;
  #order = "registered";

  /** @param {string[]} availableTags 선택할 수 있는 태그 목록 */
  constructor(availableTags = []) {
    this.#availableTags = new Set(availableTags);
  }

  get tag() { return this.#tag; }
  get order() { return this.#order; }

  /**
   * 태그 선택. 없는 태그면 거부하고 기존 상태를 그대로 둔다.
   * @returns {boolean} 변경 성공 여부
   */
  selectTag(tag) {
    if (!this.#availableTags.has(tag)) return false;
    this.#tag = tag;
    return true;
  }

  /** 태그 조건 해제 → 전체 목록 */
  clearTag() {
    this.#tag = null;
  }

  /**
   * 정렬 변경. 정해진 방식이 아니면 거부하고 기존 상태를 그대로 둔다.
   * @returns {boolean} 변경 성공 여부
   */
  setOrder(order) {
    if (!ListQuery.ORDERS.includes(order)) return false;
    this.#order = order;
    return true;
  }

  /** 항목 하나가 현재 조건에 맞는가? */
  matches(item) {
    return this.#tag === null || item.hasTag(this.#tag);
  }
}

/* ---------------------------------------------------------
 * ItemCollection
 *   상태: 등록된 항목들(등록 순서 유지)
 *   책임: 목록 수준의 규칙(중복 제목 금지, 연도 필수 여부)을 지키며 항목을 등록한다.
 *         원본은 건드리지 않고, 조건에 맞는 "복사본" 목록을 만들어 준다.
 * --------------------------------------------------------- */
class ItemCollection {
  #items = [];
  #requireYear;

  /** @param {{requireYear?: boolean}} options requireYear: 모든 항목에 연도가 있어야 하는가 */
  constructor({ requireYear = false } = {}) {
    this.#requireYear = requireYear;
  }

  get size() { return this.#items.length; }

  /** 항목 하나 등록. 규칙에 어긋나면 예외를 던지고 목록은 그대로 둔다. */
  add(item) {
    if (!(item instanceof PortfolioItem)) {
      throw new ValidationError("PortfolioItem만 등록할 수 있습니다.");
    }
    if (this.#items.some((it) => it.title === item.title)) {
      throw new ValidationError(`'${item.title}': 같은 제목의 항목이 이미 있습니다.`);
    }
    if (this.#requireYear && item.year === null) {
      throw new ValidationError(`'${item.title}': 이 목록의 항목은 연도가 필요합니다.`);
    }
    this.#items.push(item);
    return this;
  }

  /**
   * 원시 데이터 배열을 한꺼번에 등록한다.
   * 잘못된 항목은 건너뛰고 이유를 모아서 돌려준다 → 나머지 항목은 정상 표시된다.
   */
  addAll(rawList) {
    const rejected = [];
    for (const raw of rawList) {
      try {
        this.add(new PortfolioItem(raw));
      } catch (e) {
        if (!(e instanceof ValidationError)) throw e;
        rejected.push({ data: raw, reason: e.message });
      }
    }
    return { added: this.size, rejected };
  }

  /** 전체 항목(등록 순서)의 복사본 */
  all() {
    return [...this.#items];
  }

  /** 모든 항목에 쓰인 태그(중복 없이, 처음 나온 순서) */
  tags() {
    return [...new Set(this.#items.flatMap((it) => it.tags))];
  }

  /**
   * 조건에 맞는 항목을 골라 정렬한 "새 배열"을 돌려준다. 원본 순서는 바뀌지 않는다.
   * 연도가 없는 항목은 최신순/오래된순 모두 맨 뒤에 둔다.
   */
  findAll(query) {
    const result = this.#items.filter((it) => query.matches(it));
    if (query.order === "registered") return result;

    const dir = query.order === "newest" ? -1 : 1;
    // 같은 연도끼리는 등록 순서를 유지 (Array.prototype.sort 는 안정 정렬)
    return result.sort((a, b) => {
      if (a.year === null && b.year === null) return 0;
      if (a.year === null) return 1;
      if (b.year === null) return -1;
      return (a.year - b.year) * dir;
    });
  }
}
