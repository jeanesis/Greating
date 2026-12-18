/* =========================================================================
   app.js — 앱의 상태, 화면 이동(주소 #), 클릭 처리
   화면 주소
     #/                     홈 (대화 입력창 · 예시 문장 · 식단 바로가기 · 카테고리)
     #/chat                 대화로 찾기 (대화 기록은 sessionStorage, chat.js)
     #/profile?step=1|2     내 식단 기준 (식단 유형 → 알레르기). localStorage, profile.js
     #/scan                 성분표 확인 (라벨 사진 + 원재료명 글을 규칙으로 확인, label.js)
     #/category?...&open=g  카테고리 (대분류 아코디언, 지금 조건 유지)
     #/search?...           검색 결과 (조건이 주소에 들어 있어 새로고침·뒤로 가기에도 유지)
     #/product/P006         상품 상세
     #/compare?ids=P010,..  상품 비교
     #/guide                표시 안내
   ========================================================================= */

const MAX_COMPARE = 3;

// 앱 전체에서 쓰는 상태를 한곳에 모은다
const state = {
  meta: null,
  products: [],
  byId: {},
  compareIds: [],           // 비교함 (최대 3개)
  compareBasis: 'per100',   // 비교 화면 영양 기준: 'per100' | 'pack'
  lastSearchHash: null,     // 상세·비교에서 "검색 결과로" 돌아갈 주소
  lastConditions: null,     // 상세 "내 조건 확인", 비교 "내 조건"에 쓰는 마지막 검색 조건
  draft: null,              // 필터 시트에서 고르는 중인 조건 (적용 전)
  sheetOpen: false,         // 필터 시트가 열려 있는지
  sheetUi: { groups: ['diet'], info: null }, // 필터 시트: 펼친 그룹, 열린 ⓘ 설명
  catSheet: { open: false, group: '' }, // 결과 화면의 카테고리 시트: 열림, 펼친 대분류
  openSheetAfterNav: false, // 카테고리 화면 [수정] → 결과 화면으로 가서 필터 시트 열기
  homeQuick: { diet: '', sugar: [], exclude: [] }, // 홈의 "자주 찾는 조건"
  scrollByHash: {},         // 검색 결과로 돌아왔을 때 스크롤 위치 복원용
  currentHash: null,
  chat: null,               // 대화 (chat.js). 시작할 때 sessionStorage에서 불러온다
  scrollChatTo: null,       // 대화 화면을 그린 뒤 이 메시지 위치로 스크롤
  profile: null,            // 내 식단 기준 (profile.js). 없으면 null
  profileDraft: null,       // 기준 화면에서 고르는 중인 값 (저장 전)
  scan: { text: '', result: null, photo: null }, // 성분표 확인: 적은 글, 분석 결과, 사진(이 기기 안에서만 미리보기)
  scrollToResult: false,
};

const APP_NAME = 'Greating';

/* ---------- 주소 해석 ---------- */

function parseRoute() {
  const hash = location.hash || '#/';
  const [path, query = ''] = hash.slice(1).split('?');
  const params = new URLSearchParams(query);
  if (path === '/search') return { name: 'search', params };
  if (path === '/category') return { name: 'category', params };
  const match = path.match(/^\/product\/([A-Za-z0-9_-]+)$/);
  if (match) return { name: 'product', id: match[1], params };
  if (path === '/compare') return { name: 'compare', params };
  if (path === '/guide') return { name: 'guide', params };
  if (path === '/chat') return { name: 'chat', params };
  if (path === '/profile') return { name: 'profile', params };
  if (path === '/scan') return { name: 'scan', params };
  return { name: 'home', params };
}

function compareHash() {
  return state.compareIds.length ? `#/compare?ids=${state.compareIds.join(',')}` : '#/compare';
}

/** 새 화면으로 이동 (뒤로 가기 기록이 남는다) */
function navigate(hash) {
  if (location.hash === hash) render();
  else location.hash = hash;
}

/** 같은 화면에서 조건만 바꿀 때 (뒤로 가기 기록을 늘리지 않는다: 뒤로 가기는 한 단계씩) */
function replaceRoute(hash) {
  history.replaceState(null, '', hash);
  render({ keepScroll: true });
}

function currentConditions() {
  return conditionsFromParams(parseRoute().params);
}

/* ---------- 화면 그리기 ---------- */

function render({ keepScroll = false } = {}) {
  const route = parseRoute();
  const main = document.getElementById('main');
  const isNewPage = state.currentHash !== location.hash && !keepScroll;
  state.currentHash = location.hash;
  document.body.dataset.page = route.name;

  const bar = { routeName: route.name, title: '', backHref: '#/', searchValue: '', right: '' };
  let title = `${APP_NAME} · AI와 함께 찾는 식품 성분 검색 (규칙 기반 시연)`;

  if (route.name === 'home') {
    const quickConditions = {
      ...emptyConditions(),
      diet: state.homeQuick.diet,
      sugar: SUGAR_KEYS.filter((k) => state.homeQuick.sugar.includes(k)),
      exclude: ALLERGEN_KEYS.filter((k) => state.homeQuick.exclude.includes(k)),
    };
    main.innerHTML = renderHome({
      products: state.products,
      quick: state.homeQuick,
      quickCount: searchProducts(state.products, quickConditions).products.length,
      quickHref: searchHash(quickConditions),
      chatCount: state.chat.messages.length,
      profile: state.profile,
    });
  }

  if (route.name === 'profile') {
    const step = route.params.get('step') === '2' ? 2 : 1;
    if (!state.profileDraft) state.profileDraft = structuredClone(state.profile || emptyProfile());
    bar.title = '내 식단 기준';
    bar.backHref = step === 2 ? '#/profile' : '#/';
    bar.right = '<a class="btn-text appbar__skip" href="#/">건너뛰기</a>';
    title = `내 식단 기준 · ${APP_NAME}`;
    main.innerHTML = renderProfile({ draft: state.profileDraft, step, saved: hasProfile(state.profile) });
  }

  if (route.name === 'scan') {
    bar.title = '성분표 확인';
    bar.backHref = '#/';
    title = `성분표 확인 · ${APP_NAME}`;
    main.innerHTML = renderScan({ scan: state.scan, profile: state.profile });
  }

  if (route.name === 'chat') {
    bar.chatStarted = state.chat.messages.length > 0;
    title = `대화로 찾기 · ${APP_NAME}`;
    if (state.chat.conditions) state.lastConditions = state.chat.conditions;
    main.innerHTML = renderChat({ chat: state.chat, products: state.products, compareIds: state.compareIds, profile: state.profile });
  }

  if (route.name === 'category') {
    const c = conditionsFromParams(route.params);
    const open = route.params.get('open') || '';
    bar.title = '카테고리';
    title = `카테고리 · ${APP_NAME}`;
    main.innerHTML = renderCategory({
      products: state.products,
      conditions: c,
      openGroup: isCategoryGroup(open) ? open : '',
    });
  }

  if (route.name === 'search') {
    const c = conditionsFromParams(route.params);
    const said = route.params.get('said') || '';
    const miss = (route.params.get('miss') || '').split(' ').filter(Boolean);
    state.lastSearchHash = location.hash;
    state.lastConditions = c;
    if (!state.sheetOpen || !state.draft) state.draft = structuredClone(c);
    bar.searchValue = said || c.keyword;
    title = `${describeConditions(c)} 검색 결과 · ${APP_NAME}`;
    main.innerHTML = renderSearch({
      conditions: c,
      said,
      miss,
      hints: said ? parseQuery(said, state.products).hints : [],
      result: searchProducts(state.products, c),
      draft: state.draft,
      sheetOpen: state.sheetOpen,
      sheetUi: state.sheetUi,
      draftCount: searchProducts(state.products, state.draft).products.length,
      compareIds: state.compareIds,
      catSheet: state.catSheet,
      allProducts: state.products,
    });
  }

  if (route.name === 'product') {
    const product = state.byId[route.id];
    bar.backHref = state.lastSearchHash || '#/search';
    bar.title = '상품 정보';
    if (!product) {
      main.innerHTML = `<div class="empty-state page-pad"><h2>상품을 찾을 수 없어요</h2>
        <a class="btn btn-primary" href="#/search">전체 상품 보기</a></div>`;
    } else {
      title = `${product.name} · ${APP_NAME}`;
      main.innerHTML = renderProduct({
        product,
        lastConditions: state.lastConditions,
        inCompare: state.compareIds.includes(product.id),
        compareCount: state.compareIds.length,
        compareHref: compareHash(),
      });
    }
  }

  if (route.name === 'compare') {
    // 주소에 ids가 있으면 그것을 비교함으로 쓴다 (새로고침·링크 공유 대비)
    if (route.params.has('ids')) {
      state.compareIds = route.params.get('ids').split(',')
        .filter((id) => state.byId[id])
        .filter((id, i, list) => list.indexOf(id) === i)
        .slice(0, MAX_COMPARE);
    }
    bar.backHref = state.lastSearchHash || '#/';
    bar.title = `상품 비교${state.compareIds.length ? ` (${state.compareIds.length}/3)` : ''}`;
    title = `상품 비교 · ${APP_NAME}`;
    main.innerHTML = renderCompare({
      products: state.compareIds.map((id) => state.byId[id]),
      basis: state.compareBasis,
      lastConditions: state.lastConditions,
      addHref: state.lastSearchHash || '#/search',
    });
  }

  if (route.name === 'guide') {
    bar.title = '표시 안내';
    title = `표시 안내 · ${APP_NAME}`;
    main.innerHTML = renderGuide({ meta: state.meta, productCount: state.products.length });
  }

  document.title = title;
  document.getElementById('appbar').innerHTML = renderAppBar(bar);
  document.getElementById('tabbar').innerHTML = renderTabBar({
    routeName: route.name,
    compareCount: state.compareIds.length,
    compareHref: compareHash(),
    chatCount: state.chat.messages.length,
    categoryHref: route.name === 'category' ? location.hash
      : categoryHash(state.lastConditions || emptyConditions(), state.lastConditions ? state.lastConditions.categoryGroup : ''),
  });
  updateCompareBar(route.name);
  document.body.classList.toggle('sheet-open', route.name === 'search' && (state.sheetOpen || state.catSheet.open));

  if (isNewPage) {
    const saved = route.name === 'search' ? state.scrollByHash[location.hash] : undefined;
    window.scrollTo(0, saved || 0);
    main.focus({ preventScroll: true });
    playPageTransition(route.name);
  }
  if (route.name === 'chat') afterChatRender(isNewPage);
  if (route.name === 'scan' && state.scrollToResult) {
    state.scrollToResult = false;
    const box = document.getElementById('label-result');
    if (box) { box.scrollIntoView({ block: 'start' }); box.focus({ preventScroll: true }); }
  }
}

/* ---------- 성분표 확인 ---------- */

function checkLabel(text) {
  state.scan.text = text;
  state.scan.result = text.trim() ? analyzeLabel(text) : null;
  state.scrollToResult = Boolean(state.scan.result);
  render({ keepScroll: true });
}

/* ---------- 화면 전환 (08 문서 13장: 탭은 흐려졌다 나타남, 상품 상세는 옆에서 밀려옴) ---------- */

function playPageTransition(routeName) {
  const main = document.getElementById('main');
  main.classList.remove('page-enter', 'page-enter--slide');
  void main.offsetWidth; // 같은 클래스를 다시 붙여도 움직이도록
  main.classList.add(routeName === 'product' ? 'page-enter--slide' : 'page-enter');
}

/* ---------- 대화 ---------- */

/** 대화 화면을 그린 뒤: 방금 보낸 질문이 보이도록 스크롤, 입력창 높이 맞춤 */
function afterChatRender(isNewPage) {
  const input = document.getElementById('chat-input');
  if (input) autosize(input);
  if (state.scrollChatTo) {
    const el = document.querySelector(`.msg--user[data-msg="${state.scrollChatTo}"]`);
    state.scrollChatTo = null;
    if (el) {
      const top = el.getBoundingClientRect().top + window.scrollY - 64 - 8;
      window.scrollTo(0, Math.max(0, top));
    }
    if (input) input.focus({ preventScroll: true });
  } else if (isNewPage && state.chat.messages.length) {
    window.scrollTo(0, document.body.scrollHeight);
  }
}

/** 질문 보내기 (메인 입력창·예시 문장·대화 입력창 공통) */
function sendChat(text) {
  const said = String(text || '').trim();
  if (!said) return;
  chatSend(state.chat, said, state.products, state.profile);
  const lastUser = [...state.chat.messages].reverse().find((m) => m.role === 'user');
  state.scrollChatTo = lastUser ? lastUser.id : null;
  if (parseRoute().name === 'chat') render({ keepScroll: true });
  else navigate('#/chat');
}

/** 입력창 높이를 글 줄 수에 맞춘다 (최대 6줄 정도) */
function autosize(el) {
  el.style.height = 'auto';
  el.style.height = `${Math.min(el.scrollHeight + 2, 160)}px`;
  // 아래 고정 입력창의 높이만큼 본문 아래 여백을 둔다 (마지막 답변이 가려지지 않게)
  const dock = el.closest('.chat-dock');
  if (dock) document.body.style.setProperty('--dock-h', `${dock.offsetHeight}px`);
}

/** 비교함 바: 홈·검색 결과에서 1개 이상 담았을 때만 */
function updateCompareBar(routeName) {
  const bar = document.getElementById('compare-bar');
  const show = state.compareIds.length > 0 && (routeName === 'home' || routeName === 'search');
  bar.hidden = !show;
  document.body.classList.toggle('has-compare-bar', show);
  if (show) bar.innerHTML = renderCompareBar(state.compareIds.map((id) => state.byId[id]), compareHash());
}

/* ---------- 토스트 ---------- */

let toastTimer = null;
let toastUndo = null;

function showToast(message, undo) {
  const toast = document.getElementById('toast');
  toastUndo = undo || null;
  toast.innerHTML = `<span>${escapeHtml(message)}</span>${undo ? '<button type="button" class="btn-text" data-action="toast-undo">되돌리기</button>' : ''}`;
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.hidden = true; }, 4000);
}

/* ---------- 비교함 ---------- */

function afterCompareChange() {
  if (parseRoute().name === 'compare') replaceRoute(compareHash());
  else render({ keepScroll: true });
}

function toggleCompare(id) {
  const name = state.byId[id].name;
  if (state.compareIds.includes(id)) {
    state.compareIds = state.compareIds.filter((x) => x !== id);
    afterCompareChange();
    showToast(`비교함에서 뺐어요: ${name}`, () => addToCompare(id));
    return;
  }
  if (state.compareIds.length >= MAX_COMPARE) {
    showToast('최대 3개까지 비교할 수 있어요. 비교함에서 하나를 빼 주세요.');
    return;
  }
  addToCompare(id);
  showToast(`비교함에 담았어요 (${state.compareIds.length}/${MAX_COMPARE})`, () => {
    state.compareIds = state.compareIds.filter((x) => x !== id);
    afterCompareChange();
  });
}

function addToCompare(id) {
  if (!state.compareIds.includes(id) && state.compareIds.length < MAX_COMPARE) state.compareIds.push(id);
  afterCompareChange();
}

/* ---------- 검색 ---------- */

/** 검색창·예시 문장 → 문장 해석 → 검색 결과 화면 */
function runSearchText(text) {
  const { conditions, understood, miss } = parseQuery(text, state.products);
  state.sheetOpen = false;
  navigate(searchHash(conditions, understood ? { said: text.trim(), miss } : {}));
}

/** 필터 시트에서 바꿨을 때: [n개 결과 보기]를 누를 때 적용 */
function onDraftChanged() {
  normalizeConditions(state.draft);
  if (state.sheetOpen) render({ keepScroll: true });
  else replaceRoute(searchHash(state.draft));
}

/** 결과 화면 위쪽 빠른 필터·정렬: 바로 적용 */
function applyQuick(change) {
  const c = currentConditions();
  change(c);
  normalizeConditions(c);
  replaceRoute(searchHash(c));
}

/** 필터 시트 열기. only = 그 그룹만 펼침 ([식단 ▾]·[당류 ▾]) */
function openFilterSheet(only) {
  const c = currentConditions();
  state.sheetOpen = true;
  state.catSheet = { open: false, group: '' };
  state.draft = structuredClone(c);
  // [식단 ▾]·[당류 ▾]로 열면 그 그룹만, [필터]로 열면 첫 그룹 + 선택이 있는 그룹을 펼친다 (08 문서 12.2)
  const groups = only ? [only] : ['diet'];
  if (!only) {
    if (c.sugar.length) groups.push('sugar');
    if (c.exclude.length) groups.push('allergen');
    if (c.categoryGroup) groups.push('category');
  }
  state.sheetUi = { groups, info: c.diet && (!only || only === 'diet') ? c.diet : null };
  render({ keepScroll: true });
}

/* ---------- 클릭 처리 (data-action) ---------- */

const actions = {
  // 주소(#)를 바꾸면 화면 이동으로 처리되므로, 주소는 그대로 두고 초점만 본문으로 옮긴다
  'skip-to-main': () => document.getElementById('main').focus(),
  'example': (el) => runSearchText(el.dataset.text),

  // 내 식단 기준
  'profile-diet': (el) => { state.profileDraft.diet = el.dataset.value; render({ keepScroll: true }); },
  'profile-allergen': (el) => {
    const key = el.dataset.value;
    const list = state.profileDraft.exclude;
    state.profileDraft.exclude = ALLERGEN_KEYS.filter((k) => (k === key ? !list.includes(k) : list.includes(k)));
    render({ keepScroll: true });
    const again = document.querySelector(`[data-action="profile-allergen"][data-value="${key}"]`);
    if (again) again.focus();
  },
  'profile-next': () => navigate('#/profile?step=2'),
  'profile-back': () => navigate('#/profile'),
  'profile-save': () => {
    const p = cleanProfile(state.profileDraft);
    saveProfile(p);
    state.profile = hasProfile(p) ? p : null;
    state.profileDraft = null;
    navigate('#/');
    showToast(state.profile ? '내 기준을 저장했어요' : '고른 기준이 없어서 저장하지 않았어요');
  },
  'profile-clear': () => {
    clearProfile();
    state.profile = null;
    state.profileDraft = emptyProfile();
    render({ keepScroll: true });
    showToast('저장한 기준을 지웠어요');
  },

  // 성분표 확인
  'label-sample': () => checkLabel(LABEL_SAMPLE),

  // 대화
  'chat-example': (el) => sendChat(el.dataset.text),
  'chat-new': () => {
    state.chat = emptyChat();
    saveChat(state.chat);
    render({ keepScroll: true });
    window.scrollTo(0, 0);
    const input = document.getElementById('chat-input');
    if (input) input.focus();
    showToast('새 대화를 시작했어요');
  },
  'chat-remove-cond': (el) => {
    chatRemoveCondition(state.chat, el.dataset.type, el.dataset.key);
    state.scrollChatTo = null;
    render({ keepScroll: true });
    window.scrollTo(0, document.body.scrollHeight);
  },

  // 홈: 자주 찾는 조건
  'quick-toggle': (el) => {
    const q = state.homeQuick;
    if (el.dataset.kind === 'diet') q.diet = q.diet === el.dataset.key ? '' : el.dataset.key; // 식단은 하나만
    else if (el.dataset.kind === 'sugar') {
      q.sugar = q.sugar.includes(el.dataset.key) ? q.sugar.filter((k) => k !== el.dataset.key) : [...q.sugar, el.dataset.key];
    } else {
      const key = el.dataset.key;
      const list = state.homeQuick.exclude;
      state.homeQuick.exclude = list.includes(key) ? list.filter((k) => k !== key) : [...list, key];
    }
    render({ keepScroll: true });
  },
  'quick-clear': () => { state.homeQuick = { diet: '', sugar: [], exclude: [] }; render({ keepScroll: true }); },

  // 검색 결과: 빠른 필터 (바로 적용)
  'quick-allergen': (el) => applyQuick((c) => {
    const key = el.dataset.value;
    c.exclude = ALLERGEN_KEYS.filter((k) => (k === key ? !c.exclude.includes(k) : c.exclude.includes(k)));
  }),

  // 카테고리: 고르기·바꾸기. 다른 조건(검색어·식단·당류·알레르기)은 그대로 둔다 (01 문서 11장)
  //   data-value = 대분류 ID, 중분류 ID, '' (카테고리 해제)
  'cat-pick': (el) => {
    const v = el.dataset.value;
    const next = isSubcategory(v) ? [groupOfSub(v), v] : [isCategoryGroup(v) ? v : '', ''];
    state.catSheet = { open: false, group: '' };
    if (parseRoute().name === 'search') {
      const c = currentConditions();
      replaceRoute(searchHash(withCategory(c, ...next)));
      window.scrollTo(0, 0);
    } else navigate(el.getAttribute('href') || searchHash(withCategory(currentConditions(), ...next)));
  },
  'cat-toggle': (el) => {
    const g = el.dataset.value;
    if (state.catSheet.open) {
      state.catSheet.group = state.catSheet.group === g ? '' : g; // 한 번에 하나만 펼친다
      render({ keepScroll: true });
      return;
    }
    const route = parseRoute();
    const open = route.params.get('open') === g ? '' : g;
    replaceRoute(categoryHash(conditionsFromParams(route.params), open));
    const head = document.querySelector(`.cat-group__head[data-value="${g}"]`);
    if (head) head.focus();
  },
  'open-cat-sheet': () => {
    const c = currentConditions();
    state.sheetOpen = false;
    state.catSheet = { open: true, group: c.categoryGroup };
    render({ keepScroll: true });
  },
  'close-cat-sheet': () => { state.catSheet = { open: false, group: '' }; render({ keepScroll: true }); },
  'edit-kept': () => {
    state.openSheetAfterNav = true;
    navigate(searchHash(withCategory(currentConditions(), '', '')));
  },

  // 검색 결과: 필터 시트
  'filter-cat': (el) => {
    const v = el.dataset.value;
    if (isSubcategory(v)) Object.assign(state.draft, { categoryGroup: groupOfSub(v), subcategory: v });
    else Object.assign(state.draft, { categoryGroup: isCategoryGroup(v) ? v : '', subcategory: '' }); // 대분류를 바꾸면 중분류는 [전체]로
    onDraftChanged();
  },
  'filter-diet': (el) => {
    state.draft.diet = el.dataset.value;
    state.sheetUi.info = el.dataset.value || null; // 고른 유형의 설명을 바로 보여준다
    onDraftChanged();
  },
  'filter-sugar': (el) => {
    const key = el.dataset.value;
    const list = state.draft.sugar;
    state.draft.sugar = list.includes(key) ? list.filter((k) => k !== key) : [...list, key];
    onDraftChanged();
  },
  'diet-info': (el) => { state.sheetUi.info = state.sheetUi.info === el.dataset.value ? null : el.dataset.value; render({ keepScroll: true }); },
  'sugar-info': (el) => { state.sheetUi.info = state.sheetUi.info === el.dataset.value ? null : el.dataset.value; render({ keepScroll: true }); },
  'acc-toggle': (el) => {
    const id = el.dataset.value;
    const g = state.sheetUi.groups;
    state.sheetUi.groups = g.includes(id) ? g.filter((x) => x !== id) : [...g, id];
    render({ keepScroll: true });
  },
  'filter-allergen': (el) => {
    const key = el.dataset.value;
    const list = state.draft.exclude;
    state.draft.exclude = ALLERGEN_KEYS.filter((k) => (k === key ? !list.includes(k) : list.includes(k)));
    onDraftChanged();
  },
  'filter-reset': () => {
    // 식단·당류·알레르기만 지우고 카테고리는 남긴다 (11 문서 결정 항목 9)
    const d = state.draft;
    state.draft = { ...emptyConditions(), keyword: d.keyword, sort: d.sort, categoryGroup: d.categoryGroup, subcategory: d.subcategory };
    onDraftChanged();
  },
  'open-filter': (el) => openFilterSheet(el.dataset.group),
  'close-filter': () => { state.sheetOpen = false; state.draft = null; render({ keepScroll: true }); },
  'apply-filter': () => {
    state.sheetOpen = false;
    replaceRoute(searchHash(state.draft));
    window.scrollTo(0, 0);
  },
  'toggle-help': (el) => {
    const help = document.getElementById(el.getAttribute('aria-controls'));
    help.hidden = !help.hidden;
    el.setAttribute('aria-expanded', String(!help.hidden));
  },

  // 검색 결과: 적용 조건 칩
  'remove-cond': (el) => {
    const c = currentConditions();
    if (el.dataset.type === 'keyword') c.keyword = '';
    if (el.dataset.type === 'category') Object.assign(c, { categoryGroup: '', subcategory: '' });
    if (el.dataset.type === 'subcategory') c.subcategory = ''; // 한 단계 위(대분류)로
    if (el.dataset.type === 'diet') Object.assign(c, { diet: '', dietConf: false, pescoOk: false, dietUnknown: false });
    if (el.dataset.type === 'sugar') c.sugar = c.sugar.filter((k) => k !== el.dataset.key);
    if (el.dataset.type === 'allergen') c.exclude = c.exclude.filter((k) => k !== el.dataset.key);
    replaceRoute(searchHash(c)); // 직접 고치면 "이렇게 이해했어요" 문구는 없앤다
  },
  'clear-all': () => replaceRoute('#/search'),
  'show-unknown': () => replaceRoute(searchHash(normalizeConditions({
    ...currentConditions(), showUnknown: true, dietUnknown: true, sugarUnknown: true,
  }))),
  'hide-unknown': () => replaceRoute(searchHash({
    ...currentConditions(), showUnknown: false, dietUnknown: false, sugarUnknown: false,
  })),

  // 비교함
  'compare-toggle': (el) => toggleCompare(el.dataset.id),
  'compare-remove': (el) => toggleCompare(el.dataset.id),
  'compare-basis': (el) => { state.compareBasis = el.dataset.value; render({ keepScroll: true }); },
  'compare-clear': () => {
    const before = [...state.compareIds];
    state.compareIds = [];
    afterCompareChange();
    showToast('비교함을 비웠어요', () => { state.compareIds = before; afterCompareChange(); });
  },
  'toast-undo': () => {
    const undo = toastUndo;
    document.getElementById('toast').hidden = true;
    if (undo) undo();
  },
};

document.addEventListener('click', (event) => {
  const el = event.target.closest('[data-action]');
  if (!el || el.tagName === 'INPUT' || el.tagName === 'SELECT') return;
  const action = actions[el.dataset.action];
  if (action) {
    event.preventDefault();
    action(el);
  }
});

document.addEventListener('input', (event) => {
  if (event.target.classList && event.target.classList.contains('composer__input')) autosize(event.target);
});

document.addEventListener('change', (event) => {
  // 성분표 확인: 사진 고르기·찍기. 사진은 이 기기 안에서 미리보기만 하고 어디에도 보내지 않는다
  if (event.target.dataset.action === 'scan-photo' && event.target.files && event.target.files[0]) {
    if (state.scan.photo) URL.revokeObjectURL(state.scan.photo);
    state.scan.photo = URL.createObjectURL(event.target.files[0]);
    render({ keepScroll: true });
    return;
  }
  // 스위치: "정보 확인 불가 제품도 보기"
  if (event.target.dataset.action === 'filter-unknown') {
    state.draft.showUnknown = event.target.checked;
    onDraftChanged();
  }
  // 식단: 확인된 정보만 / 폴로 생선 허용
  if (event.target.dataset.action === 'filter-diet-conf') {
    state.draft.dietConf = event.target.checked;
    onDraftChanged();
  }
  if (event.target.dataset.action === 'filter-pesco') {
    state.draft.pescoOk = event.target.checked;
    onDraftChanged();
  }
  // 정렬
  if (event.target.dataset.action === 'sort') {
    applyQuick((c) => { c.sort = event.target.value; });
  }
});

// 검색창 제출 (홈·상단 바 공통) / 대화 입력창 제출
document.addEventListener('submit', (event) => {
  if (event.target.dataset.form === 'chat') {
    event.preventDefault();
    const input = event.target.elements.q;
    const text = input.value;
    if (!text.trim()) { input.focus(); return; }
    input.value = '';
    sendChat(text);
    return;
  }
  if (event.target.dataset.form === 'label') {
    event.preventDefault();
    checkLabel(event.target.elements.t.value);
    return;
  }
  if (event.target.dataset.form !== 'search') return;
  event.preventDefault();
  const text = event.target.elements.q.value;
  if (text.trim()) runSearchText(text);
  else navigate('#/search');
});

// Esc로 필터 시트 닫기 / 식단 라디오 칩은 화살표 키로 이동 (radiogroup 규칙)
document.addEventListener('keydown', (event) => {
  // 대화 입력창: Enter 보내기, Shift+Enter 줄바꿈. 한글 조합 중(isComposing)의 Enter는 글자 확정이므로 보내지 않는다
  if (event.target.classList && event.target.classList.contains('composer__input') && event.key === 'Enter'
    && !event.shiftKey && !event.isComposing && event.keyCode !== 229) {
    event.preventDefault();
    event.target.form.requestSubmit();
    return;
  }
  if (event.key === 'Escape' && state.sheetOpen) actions['close-filter']();
  if (event.key === 'Escape' && state.catSheet.open) actions['close-cat-sheet']();
  const radio = event.target.closest && event.target.closest('[role="radio"]');
  const keys = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
  if (radio && keys[event.key]) {
    const group = radio.closest('[role="radiogroup"]');
    const radios = [...group.querySelectorAll('[role="radio"]')];
    const next = radios[(radios.indexOf(radio) + keys[event.key] + radios.length) % radios.length];
    event.preventDefault();
    const { value, action } = next.dataset;
    if (actions[action]) actions[action](next);
    const again = document.querySelector(`[role="radio"][data-action="${action}"][data-value="${CSS.escape(value)}"]`);
    if (again) again.focus();
  }
});

// 화면 이동: 떠나는 검색 결과 화면의 스크롤 위치를 기억해 두었다가 돌아오면 복원
window.addEventListener('hashchange', () => {
  if (state.currentHash && state.currentHash.startsWith('#/search')) {
    state.scrollByHash[state.currentHash] = window.scrollY;
  }
  state.sheetOpen = false;
  state.catSheet = { open: false, group: '' };
  if (parseRoute().name !== 'profile') state.profileDraft = null; // 기준 화면을 떠나면 저장 안 한 선택은 버린다
  if (state.openSheetAfterNav && parseRoute().name === 'search') {
    state.openSheetAfterNav = false;
    openFilterSheet('');
    return;
  }
  state.openSheetAfterNav = false;
  render();
});

/* ---------- 시작 ---------- */

async function start() {
  const main = document.getElementById('main');
  try {
    const data = await loadData();
    state.meta = data.meta;
    state.products = data.products;
    state.byId = Object.fromEntries(data.products.map((p) => [p.id, p]));
    CATEGORY_TOTALS = {};
    for (const p of data.products) CATEGORY_TOTALS[p.subcategory] = (CATEGORY_TOTALS[p.subcategory] || 0) + 1;
    state.chat = loadChat(); // 조건 정리에 코드표가 필요하므로 데이터를 읽은 뒤에 불러온다
    state.profile = loadProfile();
    render();
  } catch (error) {
    console.error(error);
    main.innerHTML = `
      <div class="page-pad"><div class="error-box">
        <h2>데이터를 불러오지 못했어요</h2>
        <p style="margin-top:8px">index.html 파일을 더블클릭해서 열면 브라우저 보안 규칙 때문에 데이터 파일을 읽을 수 없어요.
        프로젝트 폴더에서 아래 명령을 실행한 뒤, 브라우저에서 <code>http://localhost:8000</code> 을 열어 주세요.</p>
        <p style="margin-top:8px"><code>python3 -m http.server 8000</code></p>
        <p class="caption" style="margin-top:8px">자세한 오류: ${escapeHtml(error.message)}</p>
      </div></div>`;
  }
}

start();
