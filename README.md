# 포트폴리오 객체지향 개선 (2차 과제)

- 실행 페이지: https://dbckdals06.github.io/portfolio-oop/
- 확인 사례 페이지: https://dbckdals06.github.io/portfolio-oop/tests/test.html
- 개선 전 페이지(보관본): https://dbckdals06.github.io/portfolio-oop/before/
- 비교 자료: `before/index.html`(개선 전 원본 보관본) ↔ 현재 `index.html`, Commits 탭의 `개선 전: 기존 포트폴리오 원본` 커밋 이후 변경 내역

## 1. 무엇을, 왜 개선했나

**대상:** Activities(학생회 활동), Projects(프로젝트), Automotive(자동차 관심 분야) 세 섹션

**이전 방식:** 항목마다 `<li>`, `<a class="card">` 마크업을 HTML에 직접 복사해 붙여 넣었다. 프로젝트 하나를 추가하려면 카드 구조 전체(제목, 설명, 태그 `<span>`)를 복사해서 고쳐야 했고, 제목을 빠뜨리거나 태그를 잘못 써도 아무도 알려 주지 않았다. 검색이나 필터 기능도 없었다.

**변경한 방식:** 콘텐츠는 `js/data.js`에 데이터로만 적고, 객체들이 이를 검증·관리·표시한다. Projects에는 태그 필터와 정렬 기능을 새로 추가했다. Activities와 Automotive는 화면이 이전과 같고 내부 구조만 바뀌었다.

![개선 전(왼쪽)과 후(오른쪽)](docs/before-after.png)

## 2. 주요 객체와 협력

| 객체 | 상태 | 책임 |
|---|---|---|
| `PortfolioItem` | 제목, 연도, 설명, 태그, 링크 | 생성할 때 스스로 규칙을 검사. 만들어진 뒤에는 바뀌지 않음 |
| `ItemCollection` | 등록된 항목 목록 | 목록 규칙(중복 제목 금지, 연도 필수 여부) 유지. 원본은 그대로 두고 조건에 맞는 **복사본** 반환 |
| `ListQuery` | 선택된 태그, 정렬 방식 | 조건 변경 요청이 유효한지 판단하고 잘못된 요청은 거부. 항목이 조건에 맞는지 판단 |
| `CardRenderer` / `TimelineRenderer` | 그릴 위치, 빈 목록 문구 | 받은 목록을 카드/타임라인으로 그리기만 함 (규칙은 모름) |
| `ControlBar` | 버튼, 정렬 선택 상자 | 사용자 입력을 알리고, 현재 조건을 버튼 모양에 반영 |
| `PortfolioSection` | 위 객체들 | 요청을 받아 다른 객체에 순서대로 일을 맡김 |

**"Web 태그 버튼 클릭" 한 번의 흐름**

```mermaid
sequenceDiagram
  participant U as 사용자
  participant B as ControlBar
  participant S as PortfolioSection
  participant Q as ListQuery
  participant C as ItemCollection
  participant R as CardRenderer
  U->>B: "Web" 버튼 클릭
  B->>S: onTag("Web")
  S->>Q: selectTag("Web")
  Q-->>S: true (있는 태그라서 허용)
  S->>C: findAll(query)
  C->>Q: matches(item) 항목마다 확인
  C-->>S: 조건에 맞는 항목의 새 배열
  S->>R: render(목록)
  S->>B: sync("Web", "registered") → 버튼 강조
```

없는 태그가 요청되면 `ListQuery.selectTag`가 `false`를 돌려주고, `PortfolioSection`은 다시 그리지 않는다. 그래서 기존 조건과 화면이 그대로 유지된다.

## 3. 지키는 규칙

1. 제목이 비어 있으면 항목 생성 거부
2. 연도는 없거나 2000~2100 사이 정수. Activities는 연도 필수
3. 링크는 `http://` 또는 `https://`로 시작해야 함
4. 같은 목록에 같은 제목의 항목은 등록 불가
5. 데이터 중 일부가 잘못돼도 그 항목만 건너뛰고(콘솔에 이유 출력) 나머지는 정상 표시
6. 없는 태그나 정해지지 않은 정렬 방식을 요청하면 거부하고 기존 상태 유지
7. 필터를 해제하면 원래 목록이 원래 순서로 다시 표시됨. 필터·정렬은 원본 목록을 바꾸지 않음
8. 섹션마다 조건을 따로 가지므로 한 섹션의 조작이 다른 섹션에 영향 없음

## 4. 중요한 설계 결정과 적용한 객체지향 개념

**결정 1. 규칙은 항목 객체가, 표시는 Renderer가 맡는다**
`PortfolioItem`이 생성될 때 스스로 규칙을 검사하고, Renderer는 이미 검증된 항목만 받아서 그린다. 규칙이 한곳에 있어서 데이터를 어디에 추가하든 같은 검사를 거치고, 화면 없이 규칙만 테스트할 수 있다(확인 사례 E1~E5). Renderer가 그릴 때마다 검사하는 방식은 카드와 타임라인 두 곳에 같은 코드가 중복되어 택하지 않았다.

**결정 2. 상속 대신 조합을 쓴다**
세 섹션의 항목은 필드와 규칙이 거의 같고, 차이는 연도 필수 여부와 표시 방식뿐이다. 그래서 하위 클래스를 만들지 않고 `ItemCollection`의 옵션(`requireYear`)과 Renderer 교체로 차이를 표현했다(확인 사례 X3). 하위 클래스를 만들면 파일과 클래스만 늘고 달라지는 동작이 없다.

**적용한 객체지향 개념**
- **캡슐화:** 모든 상태를 private 필드(`#title`, `#tag` 등)로 두고, 상태를 바꾸는 방법은 검사를 거치는 메서드(`selectTag`, `add`)로만 열어 두었다. 태그 배열은 복사한 뒤 `Object.freeze`를 적용해서, 밖에서 받은 배열을 고치거나 `item.tags.push()`를 해도 항목이 바뀌지 않는다(확인 사례 S6).
- **책임 분리:** "무엇을 보여줄지"(Collection, Query)와 "어떻게 보여줄지"(Renderer)를 나눴다. `models.js`는 DOM을 전혀 모른다.
- **다형성(상속 없이):** `CardRenderer`와 `TimelineRenderer`는 같은 메서드 `render(items)`를 가진다. `PortfolioSection`은 이 약속만 알기 때문에 어떤 Renderer든 끼울 수 있다.
## 5. 확인 사례

`tests/test.html`을 브라우저로 열면 실제 페이지와 같은 JS 파일로 22개 사례를 실행하고 결과를 표로 보여 준다. 현재 **22 / 22 통과**. 아래는 주요 사례다.

| 구분 | 입력·요청 | 예상 결과 | 실제 |
|---|---|---|---|
| 정상 | `selectTag("Web")` | Personal Portfolio, 오하아사 운세 웹사이트 | 통과 |
| 정상 | `setOrder("oldest")` | 오하아사(2025) → Portfolio(2026) → Workout Log(연도 없음, 맨 뒤) | 통과 |
| 정상 | "Idea" 버튼 실제 클릭 | Workout Log만 표시, Idea 버튼 강조 | 통과 |
| 경계·예외 | `{ title: "  " }` | `ValidationError: 제목이 비어 있습니다.` | 통과 |
| 경계·예외 | 정상 3개 + 제목 빈 항목 1개 | 카드 3개 표시, 1개 거부 | 통과 |
| 경계·예외 | 프로젝트 데이터 `[]` | "조건에 맞는 프로젝트가 없습니다." | 통과 |
| 상태 유지 | Web 선택 후 `selectTag("Java")` | `false`, 조건 Web 유지, 카드 2개 유지 | 통과 |
| 상태 유지 | Idea 선택 후 `clearTag()` | 원래 3개가 원래 순서로 표시 | 통과 |
| 상태 유지 | Projects에서 Idea 필터 | Automotive 카드 3개 그대로 | 통과 |
| 확장 | data에 `tags: ["Java"]` 프로젝트 추가 | 카드 4개, Java 버튼 자동 생성, 필터 동작 | 통과 |

![확인 사례 실행 결과](docs/test-result.png)

**리팩터링 전후 유지 확인 (수동 절차):** `before/index.html`과 `index.html`을 각각 열어 Activities, Automotive 섹션의 글자를 비교했고 완전히 같았다. Projects는 필터 바가 추가되고, Portfolio 카드 설명이 이번 개선 내용으로 바뀌었으며, 연도가 태그로 표시되는 것만 다르다. 브라우저 콘솔에서 `portfolio.projects.selectTag("Web")`처럼 직접 호출해 볼 수도 있다.

## 6. 이점, 비용, 한계

- **이점:** 새 항목 추가가 `data.js`에 객체 하나 추가로 끝난다(필터 버튼도 자동 생성). 잘못된 데이터는 화면에 나가기 전에 걸러진다. 규칙과 화면이 분리돼 있어 HTML 없이도 규칙을 테스트할 수 있다.
- **비용:** 파일이 1개에서 6개(HTML + JS 5개)로 늘었다. 콘텐츠 몇 개만 있는 지금 규모에서는 HTML을 직접 고치는 것보다 처음 이해하는 데 시간이 더 든다.
- **한계:** JavaScript가 꺼져 있으면 세 섹션이 비어 보인다(`<noscript>` 안내만 표시). 검색엔진이 JS로 생성된 내용을 읽지 못할 수 있다. 이 문제는 Python 등으로 HTML을 미리 생성하는 방식(과제의 두 번째 방식)으로 해결할 수 있지만, 이번에는 필터·정렬처럼 브라우저에서 상태가 바뀌는 기능이 목적이라 JavaScript 방식을 택했다.

## 7. 실행 및 수정 방법

- **바로 보기:** `index.html`을 더블클릭하거나 위 GitHub Pages 주소로 접속 (빌드 과정 없음)
- **확인 사례 실행:** `tests/test.html`을 브라우저로 열기
- **새 항목 추가:** `js/data.js`의 해당 배열에 `{ title, year, description, tags, link }` 객체 추가
- **새 섹션 추가:** `data.js`에 배열 추가 → `app.js`의 `SECTION_CONFIG`에 한 줄 추가 → `index.html`에 빈 컨테이너 추가

```
index.html        페이지 (세 섹션은 빈 컨테이너만 있음)
js/models.js      PortfolioItem, ItemCollection, ListQuery, ValidationError
js/views.js       CardRenderer, TimelineRenderer, ControlBar
js/section.js     PortfolioSection
js/data.js        콘텐츠 데이터
js/app.js         객체 조립
tests/            확인 사례 (test.html, tests.js)
before/           개선 전 원본
```

## 참고

- 외부 라이브러리 없이 순수 JavaScript로 작성했다. 글꼴은 Pretendard(CDN)를 사용했다.
- 설계와 코드 작성에 AI(Claude)의 도움을 받았으며, 모든 설계와 동작을 직접 확인하고 설명할 수 있도록 검토했다.
