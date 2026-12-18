# Greating

**내 몸과 식단에 맞는 음식을 AI와 함께 찾는다.**

Greating은 가공식품의 **채식 유형(비건·락토·오보 등 8가지)**, **당류·감미료**, **알레르기 성분**, **원재료**와 **영양정보**를 출처와 함께 찾고 비교하는 웹 앱 프로토타입입니다. 메인 화면의 입력창에 문장으로 적으면, 대화 화면에서 이해한 조건과 맞는 상품을 보여 줍니다. 이어서 물으면 지금 조건에 더하거나 바꿉니다.

> **규칙 기반 시연판입니다.** 지금은 실제 AI 모델(LLM)이 연결되어 있지 않습니다. 문장 속 낱말을 정해진 규칙(`js/nlParser.js`)으로 읽어 조건으로 바꾸고, 상품 판정은 `js/filters.js`·`js/diet.js`의 규칙으로 합니다. 화면의 입력창과 모든 답변에도 "규칙 기반"이라고 표시합니다.
>
> 모든 상품 데이터는 **시연용 가상 데이터**입니다. 실제 제품·제조사·인증기관과 관계없으며, 의료적 판단을 대신하지 않습니다.

(이 프로젝트의 예전 이름은 Mindful Eating입니다. 2026-12-18에 Greating으로 바꿨습니다. 과정은 [docs/12_brand_renewal_proposal.md](docs/12_brand_renewal_proposal.md)에 있습니다.)

## 실행 방법

HTML·CSS·JavaScript만 씁니다. 프레임워크, 빌드, 설치가 필요 없습니다. 다만 `index.html`을 **더블클릭해서 열면 안 됩니다.** 브라우저 보안 규칙 때문에 `data/products.json`을 읽지 못합니다. 아래 둘 중 하나로 여세요.

### VS Code Live Server (권장)

1. VS Code에서 이 폴더(`index.html`이 있는 곳)를 엽니다. (파일 → 폴더 열기)
2. 왼쪽 확장(Extensions)에서 **Live Server**(Ritwick Dey)를 찾아 설치합니다.
3. `index.html`을 연 상태에서 아래쪽 상태 표시줄의 **Go Live**를 누르거나, `index.html`에서 오른쪽 클릭 → **Open with Live Server**를 누릅니다.
4. 브라우저가 `http://127.0.0.1:5500/` 같은 주소로 열립니다. 파일을 저장하면 화면이 저절로 새로 고쳐집니다.
5. 끝낼 때는 상태 표시줄의 **Port: 5500** 을 누릅니다.

### 터미널 (Python 3)

```bash
python3 -m http.server 8000
```

브라우저에서 `http://localhost:8000` 을 엽니다. 끝낼 때는 터미널에서 `Ctrl + C`. Windows에서 `python3`가 안 되면 `python -m http.server 8000` 또는 `py -m http.server 8000`.

인터넷 연결 없이도 동작합니다. 폰트와 로고도 프로젝트 안에 들어 있습니다.

**휴대폰에서 보기** — 같은 와이파이의 휴대폰에서 `http://<컴퓨터 IP>:8000` (Live Server는 `:5500`)을 엽니다. 앱 설치나 앱 스토어는 필요 없습니다.

## 화면

| 주소 | 화면 |
|-----|-----|
| `#/` | 홈: 한 줄 대화 입력창("어떤 음식을 찾고 있나요?")과 예시 2개, **카테고리(대분류 10개, 색 아이콘)**, 상품이 많은 분류, 식단 바로가기, 자주 찾는 조건, 둘러보기 메뉴, 상품 묶음 |
| `#/chat` | 대화로 찾기: 질문 → 도우미 답변(이해한 조건 · 바뀐 조건 · 안내) → 상품 카드 → [목록으로 모두 보기]. 아래 고정 입력창 (Enter 보내기, Shift+Enter 줄바꿈), 상단 [새 대화]·[탐색] |
| `#/profile` | 내 식단 기준: ① 식단 유형(단계 점) ② 피할 알레르기(타일) → 이 기기에만 저장. 홈·대화·성분표 확인에 적용 |
| `#/scan` | 성분표 확인: 입력창 왼쪽 아래 📷 버튼. 라벨 사진 미리보기 + 원재료명 글을 규칙으로 확인 → 함유·교차 하이라이트, 내 기준 판정(일치·주의·불일치) |
| `#/category?...` | 카테고리: 대분류 10개 → 중분류 70개 |
| `#/search?...` | 상품 목록: 필터 시트, 카테고리 경로, 적용 조건 칩, 정렬, 2열 상품 카드 |
| `#/product/P006` | 상품 상세: 내 조건 확인, 알레르기, 식단 유형 8가지, 당류·감미료, 영양, 원재료, 출처 |
| `#/compare?ids=...` | 상품 비교 (최대 3개) |
| `#/guide` | 표시 안내: 배지 뜻, 필터 규칙, 식단 유형 표, 당류 기준 |

아래쪽 탭: **홈 · 탐색 · 대화 · 비교 · 안내**. 설명이 필요한 곳에는 브로콜리 캐릭터 **브로리**가 나옵니다 (지금 그림은 임시, 원본 SVG를 받으면 `js/views.js`의 `mascot()`만 바꿉니다).

**성분표 확인은 사진 속 글자를 자동으로 읽지 않습니다.** 사진을 보며 원재료명을 적으면 `js/label.js`의 단어표로 확인합니다. 단어표에 없는 재료는 판단하지 않습니다. 대화 기록은 브라우저 탭의 `sessionStorage`에 저장되어 새로고침해도 남고, 탭을 닫으면 지워집니다. 서버로 보내는 정보는 없습니다.

### 대화에서 알아듣는 것 (규칙 기반)

| 말 | 조건 |
|---|---|
| 비건, 락토 오보, 페스코 … | 식단 유형 (이어서 말하면 **바꿈**) |
| 우유·땅콩 등 + 없는 / 빼고 / 들어가지 않은 / 안 들어간 | 알레르기 제외 (이어서 말하면 **더함**) |
| 저당, 당류가 낮은, 무가당, 제로 슈거, 대체당 | 당류 조건 (**더함**) |
| 초콜릿, 간식, 디저트, 라면 … | 카테고리 (**바꿈**) |
| 고단백, 저칼로리, 저나트륨 | 조건이 아니라 **정렬**(단백질 높은순 등)로 처리하고 안내 |
| 혼입 가능성 없는 | 아직 거를 수 없어 **안내만** (결과의 ⚠ 표시로 알려 줌) |
| 처음부터 다시 | 이전 조건을 버리고 새로 찾음 |

조건 칩의 ×를 누르면 그 조건을 빼고 다시 찾습니다. 결과가 0개면 "[조건] 빼고 찾기 (n개)" 제안이 나옵니다.

## 폴더 구조

```text
index.html            앱의 뼈대 (상단 바, 본문, 비교함 바, 하단 탭, PC 소개)
css/tokens.css        디자인 명세 v2 토큰 (--me- 이름)
css/style.css         모든 모양. 맨 위 :root 의 색·크기 변수 (docs/08 13장)
js/data.js            데이터 읽기(loadData), 코드 → 한글 이름
js/diet.js            식단 유형 8가지·당류 4가지 판정
js/filters.js         검색·필터 규칙 (docs/05 5장)
js/nlParser.js        문장 → 조건 (키워드 규칙, AI 사용 안 함)
js/search.js          대화형 검색 처리 단계: 조건 추출 → 이어서 합치기 → 검색 (LLM 연결 자리)
js/chat.js            대화 상태: 메시지 기록, 지금 조건, sessionStorage 저장
js/profile.js         내 식단 기준 (localStorage, 이 기기에만)
js/label.js           성분표(원재료명 글) 단어표 확인
js/views.js           화면을 HTML로 그리는 함수들
js/app.js             상태, 화면 이동(#주소), 클릭·키보드 처리
data/products.json    상품 데이터 (가상 88개, 스키마 1.3)
assets/logo/          Greating 워드마크(초록·흰색), 심볼(옆얼굴 e)
assets/icons/         파비콘 (SVG, 32px PNG), 홈 화면 아이콘 (180px)
assets/fonts/         Pretendard 폰트 (SIL OFL, Pretendard-LICENSE.txt)
assets/images/        (비어 있음) 나중에 상품 사진 등
tests/unit.test.js    필터·문장 해석·대화 처리 시험
docs/                 기획·데이터·디자인 문서, docs/brand/ 브랜드 시안
```

스크립트 순서: `data.js → diet.js → filters.js → nlParser.js → search.js → chat.js → profile.js → label.js → views.js → app.js`. 뒤 파일이 앞 파일의 함수를 씁니다. 모든 경로는 상대 경로입니다.

## 나중에 실제 LLM을 붙이려면

처리 단계는 `js/search.js` 맨 위 주석에 있습니다: **메시지 → 조건 추출 → 조건 JSON → 검색 엔진 → 결과 → 화면.**

- 바꿀 곳은 **조건 추출기 하나**(`CONDITION_EXTRACTOR`)입니다. LLM은 `emptyConditions()` 모양의 조건 JSON만 만들고, 알레르기·식단·당류 판정은 지금처럼 규칙이 합니다.
- **API 키를 브라우저 코드나 Git에 넣지 마세요.** Netlify Functions 같은 서버 함수를 따로 두고, 키는 그 서비스의 환경 변수에 넣습니다. `.env` 파일은 `.gitignore`에 들어 있습니다.
- 붙인 뒤에도 실제 모델이 동작할 때만 "AI"라고 표시하고, 추출기의 `label`을 바꿉니다.

## 배포 (GitHub Pages · Netlify)

빌드 과정이 없으므로 폴더를 그대로 올리면 됩니다.

- **GitHub Pages**: 저장소 Settings → Pages → Source를 `main` 브랜치의 `/ (root)`로. 주소는 `https://<사용자>.github.io/<저장소>/`. 상대 경로만 쓰므로 하위 폴더 주소에서도 동작합니다.
- **Netlify**: 사이트 추가 → 저장소 연결(또는 폴더 끌어다 놓기). Build command는 비워 두고 Publish directory는 `.`.

## 자주 하는 수정

**상품 추가·수정** — `data/products.json`. 규칙은 [docs/05_database_design.md](docs/05_database_design.md) 8장 체크리스트를 따르세요. 모르는 정보는 `"unknown"`·`null`로 적고, `allergens`에는 8개 성분을 모두 적습니다. 카테고리 기준은 [docs/11_category_taxonomy.md](docs/11_category_taxonomy.md).

**문장에서 알아듣는 단어 추가** — `js/nlParser.js` 맨 위 표(`NL_ALLERGEN_WORDS`, `NL_CATEGORY_WORDS`, `NL_DIET_WORDS`, `NL_SUGAR_WORDS`, `NL_SORT_WORDS`)에 `['단어', '코드']` 한 줄.

**예시 문장 바꾸기** — `js/views.js`의 `EXAMPLE_SENTENCES`. 바꾼 문장이 조건으로 읽히는지 `node tests/unit.test.js`로 확인하세요.

**색·글자 크기** — `css/style.css` 맨 위 `:root`. 근거는 [docs/08_design_system.md](docs/08_design_system.md) 13장.

**당류 분류 기준 수치** — `data/products.json`의 `meta.sugarCriteria`.

## 시험

Node.js만 있으면 됩니다.

```bash
node tests/unit.test.js
```

## 문서

| 문서 | 내용 |
|-----|-----|
| [01_product_requirements.md](docs/01_product_requirements.md) | 제품 요구사항 (12장: Greating 브랜드·대화 검색) |
| [02_user_scenarios.md](docs/02_user_scenarios.md) | 사용자 시나리오 |
| [03_mvp_scope.md](docs/03_mvp_scope.md) | MVP 범위 |
| [05_database_design.md](docs/05_database_design.md) | 데이터 구조, 필터 규칙 |
| [07_ui_ux_analysis.md](docs/07_ui_ux_analysis.md) | UI/UX 참고자료 분석 |
| [08_design_system.md](docs/08_design_system.md) | 디자인 시스템 (13장: Greating 브랜드) |
| [09_wireframes.md](docs/09_wireframes.md) | 화면 설계 (11장: 홈·대화 화면) |
| [10_mobile_app_update.md](docs/10_mobile_app_update.md) | 모바일 앱 화면 전환 |
| [11_category_taxonomy.md](docs/11_category_taxonomy.md) | 카테고리 체계 |
| [12_brand_renewal_proposal.md](docs/12_brand_renewal_proposal.md) | Greating 브랜드 리뉴얼 시안·결정·구현 기록 |

## 라이선스 메모

Pretendard 폰트는 SIL Open Font License 1.1을 따릅니다 (`assets/fonts/Pretendard-LICENSE.txt`). 로고(`assets/logo/`)는 프로젝트 담당자가 정한 로고 그림을 벡터로 옮긴 것입니다.
