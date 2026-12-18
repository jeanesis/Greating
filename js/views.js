/* =========================================================================
   views.js — 화면 그리기 (모바일 앱 화면)
   - 각 함수는 HTML 문자열만 만들어 돌려준다. 클릭 처리는 app.js가 한다.
   - 버튼의 data-action 값으로 app.js가 어떤 동작인지 알아낸다.
   - 화면 구성은 docs/10_mobile_app_update.md, 모양 규칙은 docs/08_design_system.md를 따른다.
   ========================================================================= */

const esc = escapeHtml; // data.js

// 상태 아이콘: 이모지가 아닌 글자 기호 (기기마다 모양이 바뀌지 않게, 08 문서 1.3)
const ICON = {
  check: '✓',
  contains: '●',
  unknown: '?',
  cross: '⚠\uFE0E', // \uFE0E = 이모지가 아닌 글자 모양으로 표시
  estimate: '~',
  partial: '<svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true"><circle cx="8" cy="8" r="6.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M8 1.5a6.5 6.5 0 0 1 0 13z" fill="currentColor"/></svg>',
  remove: '✕',
};

// 선 아이콘 (24×24)
const svgIcon = (body, size = 24) =>
  `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
const UI_ICON = {
  search: svgIcon('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>'),
  home: svgIcon('<path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/>'),
  compare: svgIcon('<rect x="3" y="5" width="7" height="14" rx="1.5"/><rect x="14" y="5" width="7" height="14" rx="1.5"/>'),
  info: svgIcon('<circle cx="12" cy="12" r="9"/><path d="M12 11v6"/><path d="M12 7.5v.01"/>'),
  back: svgIcon('<path d="m15 5-7 7 7 7"/>'),
  filter: svgIcon('<path d="M4 6h16"/><path d="M7 12h10"/><path d="M10 18h4"/>', 18),
  plus: svgIcon('<path d="M12 5v14"/><path d="M5 12h14"/>', 18),
  check: svgIcon('<path d="m5 12 5 5 9-10"/>', 18),
  close: svgIcon('<path d="M6 6l12 12"/><path d="M18 6 6 18"/>', 18),
  category: svgIcon('<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>'),
  chevronDown: svgIcon('<path d="m6 9 6 6 6-6"/>', 20),
  chevronUp: svgIcon('<path d="m6 15 6-6 6 6"/>', 20),
  chevronRight: svgIcon('<path d="m9 6 6 6-6 6"/>', 18),
  chat: svgIcon('<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9.5h8M8 12.5h5"/>'),
  send: svgIcon('<path d="M12 19V5"/><path d="m6 11 6-6 6 6"/>', 20),
  newChat: svgIcon('<path d="M12 5v14"/><path d="M5 12h14"/>', 20),
  explore: svgIcon('<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>'),
  camera: svgIcon('<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>', 22),
  leaf: svgIcon('<path d="M5 19c0-8 5-14 14-14 0 9-6 14-14 14z"/><path d="m5 19 8-8"/>'),
  sprout: svgIcon('<path d="M12 20v-8"/><path d="M12 12c0-4-3-6-7-6 0 4 3 6 7 6z"/><path d="M12 10c0-3 2.5-5 6-5 0 3-2.5 5-6 5z"/>'),
  bowl: svgIcon('<path d="M3 12h18c0 4-4 7-9 7s-9-3-9-7z"/><path d="M8 8.5c0-1.2 1-1.3 1-2.5M12 8.5c0-1.2 1-1.3 1-2.5M16 8.5c0-1.2 1-1.3 1-2.5"/>'),
  none: svgIcon('<circle cx="12" cy="12" r="8"/><path d="M8 12h8"/>'),
  user: svgIcon('<circle cx="12" cy="8" r="4"/><path d="M4 20c1-4 4-6 8-6s7 2 8 6"/>'),
};

// 알레르기 8종 선 아이콘 (식단 기준 화면의 고르기 칸)
const ALLERGEN_ICON = {
  milk: '<path d="M8 3h8v3l2 3v12H6V9l2-3z"/><path d="M6 9h12"/>',
  egg: '<ellipse cx="12" cy="13" rx="6" ry="8"/>',
  soy: '<path d="M7 17c-2-2-2-6 1-8s5-1 6-3 5-1 5 3-4 6-6 7-4 3-6 1z"/>',
  wheat: '<path d="M12 21V7"/><path d="M12 12c-2-1-3-3-3-5 2 1 3 3 3 5zM12 12c2-1 3-3 3-5-2 1-3 3-3 5zM12 17c-2-1-3-3-3-5 2 1 3 3 3 5zM12 17c2-1 3-3 3-5-2 1-3 3-3 5z"/>',
  peanut: '<path d="M9 4a4 4 0 0 1 6 3c0 2-1 3-1 5s1 3 1 5a4 4 0 0 1-6 3 4 4 0 0 1-1-5c1-1 1-3 0-4a4 4 0 0 1 1-7z"/>',
  tree_nuts: '<path d="M5 10h14c0-3-3-5-7-5s-7 2-7 5z"/><path d="M6 10c0 5 3 9 6 10 3-1 6-5 6-10"/><path d="M12 5V3"/>',
  buckwheat: '<path d="M12 3 19 19H5z"/><path d="M12 9v6"/>',
  crustacean: '<path d="M18 6c-6 0-12 4-12 9a4 4 0 0 0 4 4c3 0 4-2 6-2"/><path d="M18 6c1 3-1 6-4 7"/><path d="m10 19-2 2M13 17l-1 3"/>',
};
const allergenIcon = (key, size = 24) => svgIcon(ALLERGEN_ICON[key] || ALLERGEN_ICON.milk, size);

/* -------------------------------------------------------------------------
   브로리: 설명이 필요한 곳에 나오는 브로콜리 캐릭터 (2026-12-18 사용자 요청, 08 문서 13.7)
   표정은 mascot() 설명 참고
   ------------------------------------------------------------------------- */
const MASCOT_FLORETS = [[18, 25, 10], [27, 15, 11], [39, 15, 11], [47, 25, 10], [32, 25, 12]];
/**
 * 임시 그림: 원본 assets/mascot/brori-*.svg를 받으면 이 함수만 그 파일을 쓰도록 바꾼다 (디자인 명세 v2 6장).
 * mood (명세 6장): 'hi' 인사·온보딩 | 'think' 생각 중 | 'happy' 모두 일치·추천 | 'warn' 주의·불일치 | 'sorry' 모름·오류
 * 주의·불일치에는 웃는 표정을 쓰지 않는다. 오른쪽 위 파란 반짝이 = 도우미 표시.
 */
function mascot(size = 48, mood = 'hi') {
  const ink = '#16201b';
  const circles = (extra) => MASCOT_FLORETS.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" ${extra}/>`).join('');
  const line = (d, w = 1.8) => `<path d="${d}" fill="none" stroke="${ink}" stroke-width="${w}" stroke-linecap="round"/>`;
  const faces = {
    hi: line('M28.5 47q3.5 3.4 7 0'),
    happy: line('M27.5 46.2q4.5 5 9 0') + '<path d="M28.6 47.2q3.4 3 6.8 0z" fill="#c2564f"/>',
    think: line('M29.5 48.5h5'),
    warn: line('M28.5 49.5q3.5-2.6 7 0') + line('M24.5 37.6l3.6 1.2M39.5 37.6l-3.6 1.2', 1.6),
    sorry: line('M28.5 49.8q3.5-2.2 7 0') + line('M24.8 38.8l3.4-1M39.2 38.8l-3.4-1', 1.6),
  };
  const eyes = mood === 'happy'
    ? line('M24.8 42.5q2.2-2.4 4.4 0M34.8 42.5q2.2-2.4 4.4 0', 1.9)
    : `<circle cx="27" cy="42" r="2.5" fill="${ink}"/><circle cx="37" cy="42" r="2.5" fill="${ink}"/>
       <circle cx="27.8" cy="41.2" r=".8" fill="#fff"/><circle cx="37.8" cy="41.2" r=".8" fill="#fff"/>`;
  return `<svg class="mascot mascot--${mood}" viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true" focusable="false">
    <rect x="19" y="26" width="26" height="35" rx="13" fill="#d7ecc1" stroke="#3d7f42" stroke-width="1.6"/>
    ${circles('fill="#5aa65c" stroke="#3d7f42" stroke-width="3.2"')}
    ${circles('fill="#5aa65c"')}
    <circle cx="23" cy="13" r="3.2" fill="#7cc07a"/><circle cx="37" cy="10" r="3.2" fill="#7cc07a"/><circle cx="46" cy="21" r="2.6" fill="#7cc07a"/><circle cx="31" cy="22" r="2.4" fill="#7cc07a"/>
    ${eyes}
    <ellipse cx="23" cy="47" rx="2.8" ry="1.8" fill="#f4a3a0"/><ellipse cx="41" cy="47" rx="2.8" ry="1.8" fill="#f4a3a0"/>
    ${faces[mood] || faces.hi}
    <path d="M57 3.5l1.3 3.4 3.4 1.3-3.4 1.3L57 12.9l-1.3-3.4-3.4-1.3 3.4-1.3z" fill="#2449c4"/>
  </svg>`;
}

/* ---------- 판정 배지 · 조건 칩 (디자인 명세 v2 1장 3·4·5번) ---------- */

// 판정 아이콘: 일치 = 원 안의 체크, 주의 = 삼각형 !, 불일치 = 팔각형 ×
const STATUS_ICON = {
  ok: svgIcon('<circle cx="12" cy="12" r="9"/><path d="m8 12.3 2.7 2.7L16 9.5"/>', 16),
  warn: svgIcon('<path d="M12 3.5 21.5 20h-19z"/><path d="M12 10v4.5M12 17.3v.01"/>', 16),
  no: svgIcon('<path d="M8.3 3h7.4L21 8.3v7.4L15.7 21H8.3L3 15.7V8.3z"/><path d="m9.2 9.2 5.6 5.6M14.8 9.2l-5.6 5.6"/>', 16),
};
/** state: 'ok' | 'warn' | 'no'. text 예: "조건 3/3 일치", "주의 · 2/3", "불일치 · 1/3" */
function statusBadge(state, text) {
  return `<span class="me-badge me-badge--${state}">${STATUS_ICON[state]}<span>${esc(text)}</span></span>`;
}
function verdictText(state, ok, total) {
  if (state === 'ok') return `조건 ${ok}/${total} 일치`;
  if (state === 'warn') return `주의 · ${ok}/${total}`;
  return `불일치 · ${ok}/${total}`;
}

/** 알레르기 아이콘 위 사선 (제외 조건) */
function slashedIcon(key, size = 16) {
  return `<span class="slashed">${allergenIcon(key, size)}</span>`;
}
/** 포함 조건 칩 (식단): 초록 tint + 잎/새싹 아이콘 */
function includeChip(dietKey, { selected = false } = {}) {
  const icon = DIET_CARD[dietKey] && DIET_CARD[dietKey].icon === 'leaf' ? UI_ICON.leaf : UI_ICON.sprout;
  return `<span class="me-chip me-chip--diet ${selected ? 'is-selected' : ''}">${icon}<span>${esc(dietShort(dietKey))}</span></span>`;
}
/** 제외 조건 칩 (알레르기): 성분 tint + 사선 아이콘 + "○○ 없음" */
function excludeChip(key, { selected = false } = {}) {
  return `<span class="me-chip me-chip--al ${selected ? 'is-selected' : ''}" data-al="${key}">${slashedIcon(key)}<span>${esc(allergenLabel(key))} 없음</span></span>`;
}
/** 복합 조건: 칩 사이에 "+" (AND) */
function chipsWithPlus(chips) {
  return chips.join('<span class="me-plus" aria-label="그리고">+</span>');
}
function profileChips(p) {
  if (!p) return '';
  return chipsWithPlus([...(p.diet ? [includeChip(p.diet)] : []), ...p.exclude.map((k) => excludeChip(k))]);
}

/** 브로리 + 말풍선 (html은 이미 이스케이프된 문자열) */
function mascotSay(html, { mood = 'hi', size = 48, className = '' } = {}) {
  return `<div class="mascot-say ${className}">${mascot(size, mood)}<div class="mascot-say__bubble">${html}</div></div>`;
}

// 대분류 선 아이콘 (codes.categoryGroups[].icon). 사진·이모지는 쓰지 않는다 (11 문서 1.2)
const CATEGORY_ICON = {
  bread: '<path d="M6 11.5A3.5 3.5 0 0 1 7.5 5h9A3.5 3.5 0 0 1 18 11.5V19H6z"/><path d="M10 9v2M14 9v2"/>',
  meal: '<path d="M3 12h18c0 4-4 7-9 7s-9-3-9-7z"/><path d="M9 8c0-1.2 1-1.3 1-2.5M14 8c0-1.2 1-1.3 1-2.5"/>',
  noodle: '<path d="M3 13h18c0 4-4 7-9 7s-9-3-9-7z"/><path d="m8 13 6-10M12 13l6-9"/>',
  cookie: '<circle cx="12" cy="12" r="9"/><path d="M9 9h.01M14.5 8.5h.01M15 14h.01M9 15h.01M12 12h.01"/>',
  milk: '<path d="M8 3h8v3l2 3v12H6V9l2-3z"/><path d="M6 9h12"/>',
  cup: '<path d="M6 8h12l-1.5 13h-9z"/><path d="m12 8 2-6h3"/>',
  jar: '<path d="M7 3h10v3H7z"/><path d="M8 6a5 5 0 0 0-3 4.5V19a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-8.5A5 5 0 0 0 16 6"/><path d="M5 13h14"/>',
  salad: '<path d="M3 12h18c0 4-4 7-9 7s-9-3-9-7z"/><path d="M12 12c0-4 2-7 6-8 0 4-2 7-6 8z"/><path d="M8 12c0-2 1-4 3-5"/>',
  sauce: '<path d="M10 2h4v3h-4z"/><path d="M8 5h8l1 4v11a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V9z"/><path d="M7 12h10"/>',
  baby: '<path d="M10 2h4v3h-4z"/><path d="M9 5h6v2l1 2v11a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2V9l1-2z"/><path d="M8 13h3M8 17h3"/>',
};
function categoryIcon(group, size = 24) {
  const name = isCategoryGroup(group) ? CODES.categoryGroups[group].icon : '';
  return svgIcon(CATEGORY_ICON[name] || CATEGORY_ICON.cookie, size);
}

// 유아식 안내 (11 문서 3.10): 이 서비스는 월령·섭취 적합성을 판단하지 않는다
const BABY_FOOD_NOTE = '월령·섭취 기준은 포장 표기를 확인하세요. 이 서비스는 아기에게 먹여도 되는지 판단하지 않아요.';

// 메인·대화 화면의 예시 문장 (12 문서 4.2). 모두 규칙 기반 해석기로 조건을 읽을 수 있는 문장이다
const EXAMPLE_SENTENCES = [
  '비건이면서 당류가 낮은 초콜릿을 찾아줘.',
  '우유와 땅콩이 들어가지 않은 간식을 추천해줘.',
  '락토 오보 식단에 맞는 고단백 간식을 찾아줘.',
  '설탕 대신 대체당을 사용한 디저트를 찾아줘.',
];
// 홈에서 보여줄 예시 (2개로 줄임, 2026-12-18 사용자 요청: 홈은 카테고리 중심). 지금 데이터로 결과가 나오는 문장
const HOME_EXAMPLES = [EXAMPLE_SENTENCES[1], EXAMPLE_SENTENCES[2]];
// 대화 화면에서 이어서 물어볼 만한 말 (조건을 더하는 예시)
const FOLLOW_UP_SENTENCES = ['우유 혼입 가능성도 없는 제품으로 보여줘.', '가격 낮은 순으로 보여줘.', '처음부터 다시 찾기'];

const QUICK_ALLERGENS = ['milk', 'egg', 'peanut', 'wheat', 'soy', 'tree_nuts', 'crustacean'];

// 비교 화면에서 상품을 구별하는 색과 글자 (데이터 시각화 기본 팔레트 1~3번, 3개까지 색각 이상 검사 통과)
const COMPARE_MARK = [
  { letter: 'A', color: '#257de0' },
  { letter: 'B', color: '#f47230' },
  { letter: 'C', color: '#00b894' },
];

/* =========================================================================
   1. 작은 부품
   ========================================================================= */

function badge(kind, icon, text) {
  const iconHtml = icon ? `<span class="icon" aria-hidden="true">${icon}</span>` : '';
  return `<span class="badge badge--${kind}">${iconHtml}${esc(text)}</span>`;
}

/** 비건 배지 (08 문서 8.2: 데이터 조합과 1:1 대응) */
function veganBadge(product, { short = false } = {}) {
  const { status, verification, basis } = product.vegan;
  if (status === 'vegan' && basis === 'certified') return badge('vegan-cert', ICON.check, '비건 · 인증');
  if (status === 'vegan' && verification === 'confirmed') return badge('vegan-claim', ICON.check, short ? '비건 · 표기' : '비건 · 제조사 표기');
  if (status === 'vegan') return badge('vegan-est', ICON.estimate, '비건 추정');
  if (status === 'not_vegan') return badge('not-vegan', '', '비건 아님');
  return badge('vegan-unknown', ICON.unknown, short ? '비건 확인 불가' : '비건 정보 확인 불가');
}

/**
 * 식단 유형 배지 (08 문서 12.5). 판정은 diet.js가 계산한다.
 * 인증 = 초록 채움, 제조사 표기·도출 = 초록 실선, 추정 = 초록 점선, 해당 안 됨 = 회색 채움, 판단 불가 = 회색 점선
 */
function dietBadge(product, type, { short = false, pescoOk = false } = {}) {
  const name = dietShort(type);
  const r = dietResult(product, type, pescoOk);
  if (type === 'flexitarian') {
    return badge(r.level === 'unknown' ? 'plant-unknown' : 'plant', '', PLANT_LEVELS[r.level].label);
  }
  if (r.status === 'suitable' && r.verification === 'confirmed') {
    if (r.basis === 'derived_from_stricter') {
      const how = r.claimBasis === 'certified' ? '인증' : '표기';
      return badge('vegan-claim', ICON.check, `${name} · ${dietShort(r.claimType)} ${how} 기준`);
    }
    if (r.basis === 'certified') return badge('vegan-cert', ICON.check, `${name} · 인증`);
    return badge('vegan-claim', ICON.check, short ? `${name} · 표기` : `${name} · 제조사 표기`);
  }
  if (r.status === 'suitable') return badge('vegan-est', ICON.estimate, `${name} 추정`);
  if (r.status === 'not_suitable') return badge('not-vegan', '', `${name} 아님`);
  return badge('vegan-unknown', ICON.unknown, `${name} 판단 불가`);
}

/** 판정 이유를 짧게 (상세 표의 괄호 안) */
function dietShortReason(r) {
  if (r.basis === 'plant_level') return '';
  if (r.status === 'not_suitable') return r.foundGroups ? r.foundGroups.join('·') : '';
  if (r.basis === 'ambiguous_ingredient') return `유래 불명: ${r.found.join(', ')}`;
  if (r.basis === 'insufficient_info') return '원재료 정보 없음';
  return '';
}

/**
 * 당류 분류 배지 (08 문서 12.6). 초록을 쓰지 않고, 항상 수치와 짝으로 쓴다.
 * 확인 = 회색 실선, 추정 = 회색 점선, 판단 불가 = 회색 점선 + ?
 */
function sugarBadge(product, key, { withValue = true } = {}) {
  const r = sugarResult(product)[key];
  const value = sugarValueText(product);
  const label = sugarLabel(key);
  if (r.status === 'unknown') return badge('sugar-unknown', ICON.unknown, `${label} 판단 불가`);
  if (r.status === 'not_suitable') return badge('sugar-no', '', `${label} 아님`);
  const text = `${label}${withValue && value ? ` · ${value}` : ''}`;
  if (r.verification === 'estimated') return badge('sugar-est', ICON.estimate, `${text} (추정)`);
  return badge('sugar', ICON.check, text);
}

/** 당류 수치만 (당류순 정렬일 때 카드에) */
function sugarValueBadge(product) {
  const value = sugarValueText(product);
  return value ? badge('sugar', '', value) : badge('sugar-unknown', ICON.unknown, '당류 정보 없음');
}

/** 포장 표기 배지: 문구를 그대로, 검증 상태를 따로 (10.9 결정 10) */
function labelClaimBadge(claim) {
  const where = claim.foundIn === 'product_name' ? '상품명 표기' : '포장 표기';
  if (claim.verificationStatus === 'verified') return badge('claim', '', `"${claim.text}" ${where}`);
  return badge('claim-unverified', '', `"${claim.text}" ${where} · 미확인`);
}

function sweetenerChip(sw) {
  return `<span class="sweet-chip">${esc(sw.name)}${sw.kindLabel ? ` · ${esc(sw.kindLabel)}` : ''}</span>`;
}

/** 검증 상태 배지 (08 문서 8.4) */
function verificationBadge(product) {
  if (product.verificationStatus === 'verified') return badge('verified', ICON.check, '검증 완료');
  if (product.verificationStatus === 'partial') return badge('partial', ICON.partial, '일부 확인');
  return badge('unverified', ICON.unknown, '미검증');
}

/** 알레르기 성분 하나의 상태 배지 (08 문서 8.3) */
function allergenBadge(product, key) {
  const name = allergenLabel(key);
  const status = product.allergens[key];
  if (status === 'contains') return badge('contains', ICON.contains, `${name} 포함`);
  if (status === 'free') return badge('free', ICON.check, `${name} 미포함`);
  return badge('unknown', ICON.unknown, `${name} 확인 불가`);
}

function crossBadge(key) {
  return badge('cross', ICON.cross, `${allergenLabel(key)} 혼입 가능`);
}

function formatUnitPrice(product) {
  return `${product.netContent.unit === 'ml' ? '100ml' : '100g'}당 ${formatPrice(unitPrice(product))}`;
}

/** 색 밝기를 보고 그 위에 쓸 글자색(흰색/진한색)을 고른다 */
function inkOn(hex) {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return lum > 0.4 ? '#1F2421' : '#FFFFFF';
}

/** 색을 흰색과 섞어 옅은 배경색을 만든다 (amount 0~1 = 흰색 비율) */
function tint(hex, amount) {
  const n = parseInt(hex.slice(1), 16);
  const mix = (v) => Math.round(v + (255 - v) * amount);
  return `rgb(${mix((n >> 16) & 255)}, ${mix((n >> 8) & 255)}, ${mix(n & 255)})`;
}

/* ---------- 상품 그림 ----------
   실제 사진이 없으므로 카테고리별 포장 모양 + 상품 색 + 짧은 이름으로 그린다.
   데이터에 imageUrl이 있으면 그림 대신 사진을 쓴다. */

// 포장 모양: 중분류에 따로 정한 것이 있으면 그것, 없으면 대분류 기본값
const PACKAGE_SHAPE_GROUP = {
  snack_treat: 'bag', bakery_dessert: 'bar', noodle_bunsik: 'cup', ready_meal: 'bowl', dairy_alt: 'tub',
  drink: 'bottle', kimchi_side: 'tray', deli_salad: 'box', sauce_seasoning: 'squeeze', baby_food: 'pouch',
};
const PACKAGE_SHAPE_SUB = {
  'snack_treat.chocolate': 'bar', 'snack_treat.candy': 'bar', 'snack_treat.protein_bar': 'bar',
  'snack_treat.jelly': 'pouch', 'snack_treat.nuts': 'pouch', 'snack_treat.dried_fruit': 'pouch', 'snack_treat.cereal': 'box',
  'bakery_dessert.ice_cream': 'tub', 'ready_meal.dumpling': 'box', 'ready_meal.pizza_snack': 'box', 'ready_meal.fried': 'box',
  'drink.protein': 'box',
};

function packageShape(p) {
  if (p.netContent.unit === 'ml') {
    if (p.subcategory === 'bakery_dessert.ice_cream') return 'tub';
    return p.netContent.amount >= 900 ? 'carton' : 'bottle';
  }
  return PACKAGE_SHAPE_SUB[p.subcategory] || PACKAGE_SHAPE_GROUP[productGroup(p)] || 'box';
}

function productArt(p, { className = '' } = {}) {
  if (p.imageUrl) {
    return `<div class="art ${className}"><img src="${esc(p.imageUrl)}" alt="" loading="lazy"></div>`;
  }
  const c = p.packageColor || '#80868B';
  const ink = inkOn(c);
  const label = esc(p.packageLabel || p.name.slice(0, 4));
  const brand = esc(p.brand);
  const fs = (p.packageLabel || '').length > 4 ? 9.5 : 11.5;
  // 각 모양: [포장 몸체 path, 글자 띠 y 위치]
  const shapes = {
    bag: ['M22 16 l4 -4 l4 4 l4 -4 l4 4 l4 -4 l4 4 l4 -4 l4 4 l4 -4 l4 4 l4 -4 l4 4 L78 16 Q82 50 78 84 l-4 4 l-4 -4 l-4 4 l-4 -4 l-4 4 l-4 -4 l-4 4 l-4 -4 l-4 4 l-4 -4 l-4 4 l-4 -4 L22 84 Q18 50 22 16 Z', 52],
    pouch: ['M26 18 H74 Q78 18 78 22 V82 Q78 88 72 88 H28 Q22 88 22 82 V22 Q22 18 26 18 Z M26 26 H74', 54],
    bar: ['M10 34 l3 -3 l3 3 l3 -3 V69 l-3 3 l-3 -3 l-3 3 Z M19 31 H81 V72 H19 Z M81 34 l3 -3 l3 3 l3 -3 V69 l-3 3 l-3 -3 l-3 3 Z', 54],
    cup: ['M22 26 H78 L72 86 Q71 90 67 90 H33 Q29 90 28 86 Z M18 20 H82 V27 H18 Z', 58],
    bowl: ['M14 40 H86 Q86 82 50 84 Q14 82 14 40 Z M12 34 H88 V41 H12 Z', 60],
    tub: ['M18 30 H82 L78 84 Q77 88 72 88 H28 Q23 88 22 84 Z M14 22 H86 V31 H14 Z', 58],
    box: ['M24 14 H76 V88 H24 Z M24 14 L30 8 H82 L76 14 M76 14 L82 8 V82 L76 88', 54],
    carton: ['M28 30 L36 14 H64 L72 30 V90 H28 Z M28 30 H72 M36 14 L42 30 M64 14 L58 30', 60],
    bottle: ['M42 8 H58 V18 Q70 24 70 36 V86 Q70 90 66 90 H34 Q30 90 30 86 V36 Q30 24 42 18 Z', 58],
    squeeze: ['M44 6 H56 V14 H60 V20 Q72 26 72 40 V84 Q72 90 66 90 H34 Q28 90 28 84 V40 Q28 26 40 20 V14 H44 Z', 60],
    tray: ['M10 36 H90 L84 76 Q83 80 79 80 H21 Q17 80 16 76 Z M8 30 H92 V37 H8 Z', 58],
  };
  const [path, labelY] = shapes[packageShape(p)];
  return `
    <div class="art ${className}" style="--art-bg:${tint(c, 0.82)}">
      <svg viewBox="0 0 100 100" role="img" aria-label="${esc(p.name)} 포장 그림 (시연용)">
        <path d="${path}" fill="${c}" stroke="rgba(0,0,0,.18)" stroke-width="1.2" stroke-linejoin="round"/>
        <rect x="27" y="${labelY - 10}" width="46" height="17" rx="3" fill="rgba(255,255,255,.92)"/>
        <text x="50" y="${labelY + 2.5}" text-anchor="middle" font-size="${fs}" font-weight="700" fill="#1F2421">${label}</text>
        <text x="50" y="${labelY - 15}" text-anchor="middle" font-size="7" font-weight="500" fill="${ink}" opacity=".9">${brand}</text>
      </svg>
    </div>`;
}

/** 카테고리 조건 이름: 중분류가 있으면 중분류, 없으면 대분류 */
function categoryConditionLabel(c) {
  if (c.subcategory) return subcategoryLabel(c.subcategory);
  return c.categoryGroup ? categoryGroupLabel(c.categoryGroup) : '';
}

/** 카테고리 화면 주소 (#/category?...지금 조건...&open=대분류) */
function categoryHash(c, open = '') {
  const base = searchHash(withCategory(c, '', '')).slice('#/search'.length);
  const params = new URLSearchParams(base.startsWith('?') ? base.slice(1) : '');
  if (open) params.set('open', open);
  const q = params.toString();
  return `#/category${q ? `?${q}` : ''}`;
}

/** 검색 조건을 짧은 글로 ("과자 · 비건만 · 우유·땅콩 제외") */
function describeConditions(c) {
  const parts = [];
  if (c.keyword) parts.push(`"${c.keyword}"`);
  if (c.categoryGroup) parts.push(categoryConditionLabel(c));
  if (c.diet) parts.push(dietConditionLabel(c));
  if (c.sugar.length) parts.push(c.sugar.map(sugarLabel).join('·'));
  if (c.exclude.length) parts.push(`${c.exclude.map(allergenLabel).join('·')} 제외`);
  return parts.length ? parts.join(' · ') : '전체 상품';
}

/** 식단 조건 이름. 예: "락토 오보", "폴로 (생선 포함)", "비건 · 확인만" */
function dietConditionLabel(c) {
  let label = dietShort(c.diet);
  if (c.diet === 'pollo_vegetarian' && c.pescoOk) label += ' (생선 포함)';
  if (c.dietConf && c.diet !== 'flexitarian') label += ' · 확인만';
  return label;
}

/** 범례: 배지 뜻 안내 (참고자료 원칙 22, 08 문서 8.5) */
function legendHtml() {
  return `
    <div class="legend">
      <div class="legend-row">
        <strong>알레르기</strong>
        <div class="badges">
          ${badge('contains', ICON.contains, '포함')}
          ${badge('free', ICON.check, '미포함 (확인)')}
          ${badge('unknown', ICON.unknown, '정보 확인 불가')}
          ${badge('cross', ICON.cross, '혼입 가능 (같은 시설 제조)')}
        </div>
      </div>
      <div class="legend-row">
        <strong>비건</strong>
        <div class="badges">
          ${badge('vegan-cert', ICON.check, '비건 · 인증')}
          ${badge('vegan-claim', ICON.check, '비건 · 제조사 표기')}
          ${badge('vegan-est', ICON.estimate, '비건 추정')}
          ${badge('not-vegan', '', '비건 아님')}
          ${badge('vegan-unknown', ICON.unknown, '비건 정보 확인 불가')}
        </div>
      </div>
      <div class="legend-row">
        <strong>식단 유형 (예: 락토 오보)</strong>
        <div class="badges">
          ${badge('vegan-cert', ICON.check, '락토 오보 · 인증')}
          ${badge('vegan-claim', ICON.check, '락토 오보 · 비건 표기 기준')}
          ${badge('vegan-est', ICON.estimate, '락토 오보 추정')}
          ${badge('not-vegan', '', '락토 오보 아님')}
          ${badge('vegan-unknown', ICON.unknown, '락토 오보 판단 불가')}
          ${badge('plant', '', '식물성만')}
        </div>
      </div>
      <div class="legend-row">
        <strong>당류 (서비스 분류)</strong>
        <div class="badges">
          ${badge('sugar', ICON.check, '저당 · 당류 1g/100g')}
          ${badge('sugar-est', ICON.estimate, '무가당 (추정)')}
          ${badge('sugar-unknown', ICON.unknown, '무가당 판단 불가')}
          ${badge('claim-unverified', '', '"무가당" 상품명 표기 · 미확인')}
        </div>
      </div>
      <div class="legend-row">
        <strong>검증</strong>
        <div class="badges">
          ${badge('verified', ICON.check, '검증 완료')}
          ${badge('partial', ICON.partial, '일부 확인')}
          ${badge('unverified', ICON.unknown, '미검증')}
        </div>
      </div>
      <p class="legend-note">실선 테두리는 확인된 정보, <strong>점선 테두리</strong>는 추정하거나 확인하지 못한 정보예요.
      '정보 확인 불가'는 "없음"이 아니라 정보가 없다는 뜻이에요. '검증 완료'는 정보가 모두 갖춰졌다는 뜻이지, 안전하다는 뜻은 아니에요.
      당류 분류는 좋고 나쁨이 아니라 기준에 해당하는지를 알려주므로 색을 쓰지 않아요.</p>
    </div>`;
}

/* =========================================================================
   2. 앱 틀: 상단 바 · 하단 탭 · 비교함 바
   ========================================================================= */

function searchForm({ value = '', id = 'search', placeholder = '상품명 또는 "우유 없는 과자"' } = {}) {
  return `
    <form class="search-form" role="search" data-form="search">
      <label class="visually-hidden" for="${id}">상품 검색</label>
      <div class="search-field">
        ${UI_ICON.search}
        <input class="search-input" id="${id}" name="q" type="search" autocomplete="off" enterkeyhint="search"
          value="${esc(value)}" placeholder="${esc(placeholder)}">
      </div>
      <button class="btn btn-primary search-submit" type="submit">검색</button>
    </form>`;
}

/** 로고 (12 문서 2장 B안 '실루엣 바이트'). 그림 파일이 없을 때도 글자로 보이도록 alt를 둔다 */
function brandLogo({ href = '#/', size = 'md' } = {}) {
  return `<a class="logo logo--${size}" href="${href}" aria-label="Greating 처음 화면">
    <img class="logo__img" src="assets/logo/greating-wordmark.svg" alt="Greating" width="107" height="26">
  </a>`;
}

/** 상단 바. 홈은 로고, 대화는 로고 + [새 대화] + [탐색], 나머지는 [뒤로] + 제목 (또는 검색창) */
function renderAppBar({ routeName, title, backHref, searchValue, right = '', chatStarted = false }) {
  if (routeName === 'home') {
    return `
      <div class="appbar__inner">
        ${brandLogo()}
        <span class="demo-tag">규칙 기반 시연판</span>
        <a class="icon-btn" href="#/guide" aria-label="표시 안내">${UI_ICON.info}</a>
      </div>`;
  }
  if (routeName === 'chat') {
    return `
      <div class="appbar__inner">
        ${brandLogo()}
        <button type="button" class="btn btn-chip-outline" data-action="chat-new" ${chatStarted ? '' : 'disabled'}>
          ${UI_ICON.newChat}<span>새 대화</span></button>
        <a class="icon-btn" href="#/category" aria-label="카테고리로 탐색">${UI_ICON.category}</a>
      </div>`;
  }
  const back = `<a class="icon-btn" href="${backHref}" aria-label="뒤로">${UI_ICON.back}</a>`;
  if (routeName === 'search') {
    return `<div class="appbar__inner">${back}<div class="appbar__search">${searchForm({ value: searchValue, id: 'bar-search', placeholder: '상품명, 원재료, 문장으로 검색' })}</div></div>`;
  }
  return `<div class="appbar__inner">${back}<h1 class="appbar__title">${esc(title)}</h1>${right}</div>`;
}

/** 하단 탭: 홈(AI 검색) · 탐색(카테고리·목록) · 대화 · 비교 · 안내 (12 문서 결정 4) */
function renderTabBar({ routeName, compareCount, compareHref, categoryHref = '#/category', chatCount = 0 }) {
  const current = routeName === 'search' ? 'category' : routeName; // 검색 결과 목록은 '탐색' 탭에 속한다
  const tab = (name, href, icon, label, extra = '') => `
    <a class="tab" href="${href}" ${current === name ? 'aria-current="page"' : ''}>
      <span class="tab__icon">${icon}${extra}</span><span class="tab__label">${label}</span>
    </a>`;
  const countBadge = compareCount ? `<span class="tab__count" aria-label="${compareCount}개 담김">${compareCount}</span>` : '';
  const chatDot = chatCount && routeName !== 'chat' ? '<span class="tab__dot" aria-label="이어서 대화하기"></span>' : '';
  return `
    <nav class="tabbar__inner" aria-label="주요 메뉴">
      ${tab('home', '#/', UI_ICON.home, '홈')}
      ${tab('category', categoryHref, UI_ICON.explore, '탐색')}
      ${tab('chat', '#/chat', UI_ICON.chat, '대화', chatDot)}
      ${tab('compare', compareHref, UI_ICON.compare, '비교', countBadge)}
      ${tab('guide', '#/guide', UI_ICON.info, '안내')}
    </nav>`;
}

function renderCompareBar(compareProducts, compareHref) {
  const thumbs = compareProducts.map((p) => productArt(p, { className: 'art--mini' })).join('');
  return `
    <div class="compare-bar__inner">
      <div class="compare-bar__thumbs" aria-hidden="true">${thumbs}</div>
      <p class="compare-bar__text"><strong>비교함 ${compareProducts.length}/3</strong></p>
      <button type="button" class="btn-text" data-action="compare-clear">비우기</button>
      <a class="btn btn-primary" href="${compareHref}">비교하기</a>
    </div>`;
}

/* =========================================================================
   3. 메인
   ========================================================================= */

/** 가로로 넘겨 보는 작은 상품 카드 */
function miniCard(p) {
  return `
    <a class="mini-card" href="#/product/${p.id}">
      ${productArt(p)}
      <span class="mini-card__name">${esc(p.name)}</span>
      <span class="mini-card__price">${formatPrice(p.priceKrw)}</span>
      <span class="badges">${veganBadge(p, { short: true })}</span>
    </a>`;
}

function shelf(id, title, desc, products, moreHref) {
  if (!products.length) return '';
  return `
    <section class="home-section" aria-labelledby="${id}">
      <div class="section-head">
        <div><h2 id="${id}">${esc(title)}</h2><p class="small sub">${esc(desc)}</p></div>
        <a class="more-link" href="${moreHref}">전체보기</a>
      </div>
      <div class="shelf">${products.map(miniCard).join('')}</div>
    </section>`;
}

/** 대화 입력창. Enter 보내기, Shift+Enter 줄바꿈 (app.js keydown) */
function chatComposer({ id, variant = 'hero', value = '' }) {
  return `
    <form class="composer composer--${variant}" data-form="chat">
      <a class="composer__cam" href="#/scan" aria-label="성분표 사진으로 확인하기" title="성분표 확인">${UI_ICON.camera}</a>
      <label class="visually-hidden" for="${id}">찾는 음식과 조건을 문장으로 적기</label>
      <textarea class="composer__input" id="${id}" name="q" rows="${variant === 'hero' ? 2 : 1}" autocomplete="off"
        enterkeyhint="send" placeholder="어떤 음식을 찾고 있나요?" aria-describedby="${id}-hint">${esc(value)}</textarea>
      <button class="composer__send" type="submit" aria-label="보내기">${UI_ICON.send}</button>
    </form>
    <p class="composer__hint" id="${id}-hint"><span class="rule-badge">규칙 기반</span>
      <span>정해진 낱말 규칙으로 조건을 읽어요 · Enter 보내기 · Shift+Enter 줄바꿈</span></p>`;
}

function exampleList(action = 'chat-example', list = EXAMPLE_SENTENCES) {
  return list.map((text) => `
    <button type="button" class="suggestion" data-action="${action}" data-text="${esc(text)}">
      <span>${esc(text)}</span>${UI_ICON.chevronRight}
    </button>`).join('');
}

/** 홈의 '내 기준' 상자 (없으면 브로리가 정하자고 권한다) */
function myStandardBox(profile, products) {
  if (!hasProfile(profile)) {
    return mascotSay(`브로리에게 <strong>내 식단 기준</strong>을 알려 주세요. 대화와 성분표 확인에 함께 써요.
      <a class="mascot-say__link" href="#/profile">기준 정하기 ›</a>`, { size: 44, className: 'mascot-say--home', mood: 'hi' });
  }
  const c = profileConditions(profile);
  const count = searchProducts(products, c).products.length;
  return `
    <div class="my-std">
      <div class="my-std__head"><strong>내 기준 ${profileItems(profile).length}개 · ${count}개</strong><a class="more-link" href="#/profile">수정</a></div>
      <div class="my-std__chips">${profileChips(profile)}</div>
      <a class="btn btn-primary btn-block" href="${searchHash(c)}"><span>내 기준으로 찾기 (<span class="count">${count}</span>개)</span></a>
    </div>`;
}

function renderHome({ products, quick, quickCount, quickHref, chatCount = 0, profile = null }) {
  const counts = {};
  const subCounts = {};
  for (const p of products) {
    counts[productGroup(p)] = (counts[productGroup(p)] || 0) + 1;
    subCounts[p.subcategory] = (subCounts[p.subcategory] || 0) + 1;
  }
  // '인기' 자료가 없으므로 상품이 많은 중분류를 보여준다 (12 문서 4.2)
  const bigSubs = Object.keys(subCounts).sort((a, b) => subCounts[b] - subCounts[a]).slice(0, 6);

  const quickSelected = quick.sugar.length > 0 || quick.exclude.length > 0;
  const quickChips = [
    ...['low', 'no_added'].map((key) => {
      const on = quick.sugar.includes(key);
      return `<button type="button" class="chip" data-action="quick-toggle" data-kind="sugar" data-key="${key}" aria-pressed="${on}">
       <span aria-hidden="true">${ICON.check}</span> ${esc(sugarLabel(key))}</button>`;
    }),
    ...QUICK_ALLERGENS.map((key) => {
      const on = quick.exclude.includes(key);
      return `<button type="button" class="chip" data-action="quick-toggle" data-kind="allergen" data-key="${key}" aria-pressed="${on}">
         <span aria-hidden="true">${ICON.remove}</span> ${esc(allergenLabel(key))} 제외</button>`;
    }),
  ].join('');

  const certified = products.filter((p) => p.vegan.basis === 'certified');
  const allFree = products.filter((p) => p.verificationStatus === 'verified'
    && ALLERGEN_KEYS.every((k) => p.allergens[k] === 'free') && !p.crossContact.length);
  const lowSugar = sortProducts(products.filter((p) => p.nutrition.status === 'confirmed' && p.netContent.unit === 'g'
    && ['snack_treat', 'bakery_dessert'].includes(productGroup(p))), 'sugar');

  return `
    <section class="hero hero--compact" aria-labelledby="hero-title">
      <h1 id="hero-title">내 몸과 식단에 맞는 음식, AI와 함께 찾아요</h1>
      <p class="lead small">원하는 식단과 성분 조건을 자유롭게 이야기해 보세요.</p>
      ${chatComposer({ id: 'home-chat', variant: 'compact' })}
      <div class="hero-examples" aria-label="예시 문장">
        ${chatCount ? '<a class="chip chip--link" href="#/chat">이어서 대화하기 ›</a>' : ''}
        ${HOME_EXAMPLES.map((text) => `<button type="button" class="chip" data-action="chat-example" data-text="${esc(text)}">${esc(text)}</button>`).join('')}
      </div>
      ${myStandardBox(profile, products)}
    </section>

    <section class="home-section home-section--cats" aria-labelledby="cat-title">
      <div class="section-head"><h2 id="cat-title">카테고리</h2><a class="more-link" href="#/category">전체 ${products.length}개</a></div>
      <div class="category-grid">
        ${categoryGroupKeys().map((g) => `
          <a class="category-tile" href="${categoryHash(emptyConditions(), g)}">
            <span class="category-tile__icon" data-cat="${g}">${categoryIcon(g, 28)}</span>
            <span class="category-tile__name">${esc(categoryGroupLabel(g))}</span>
            <span class="category-tile__count ${counts[g] ? '' : 'is-empty'}">${counts[g] || 0}</span>
          </a>`).join('')}
      </div>
      <h3 class="mini-title">상품이 많은 분류</h3>
      <div class="chip-row chip-row--scroll">
        ${bigSubs.map((sub) => `<a class="chip chip--link" href="${searchHash(withCategory(emptyConditions(), groupOfSub(sub), sub))}"><span class="cat-dot" data-cat="${groupOfSub(sub)}">${categoryIcon(groupOfSub(sub), 14)}</span>${esc(subcategoryLabel(sub))} <span class="chip__count">${subCounts[sub]}</span></a>`).join('')}
      </div>
    </section>

    <section class="home-section" aria-labelledby="diet-title">
      <div class="section-head"><h2 id="diet-title">식단 바로가기</h2><a class="more-link" href="#/guide">식단 유형 설명</a></div>
      <div class="chip-row chip-row--scroll">
        ${DIET_KEYS.map((key) => `<a class="chip chip--link" href="${searchHash({ ...emptyConditions(), diet: key })}">${esc(dietShort(key))}</a>`).join('')}
      </div>
    </section>

    <section class="home-section" aria-labelledby="quick-title">
      <h2 id="quick-title">자주 찾는 조건</h2>
      <div class="chip-row chip-row--scroll">${quickChips}</div>
      ${quickSelected ? `
        <div class="quick-actions">
          <a class="btn btn-primary btn-block" href="${quickHref}"><span>이 조건으로 찾기 (<span class="count">${quickCount}</span>개)</span></a>
          <button type="button" class="btn-text" data-action="quick-clear">선택 지우기</button>
        </div>` : '<p class="small sub" style="margin-top:8px">여러 개를 함께 고를 수 있어요.</p>'}
    </section>

    <section class="home-section" aria-labelledby="explore-title">
      <h2 id="explore-title">둘러보기</h2>
      <nav class="explore-menu" aria-label="둘러보기">
        <a href="#/scan">${UI_ICON.camera}<span><strong>성분표 확인</strong><small>라벨 사진을 보며 원재료명 확인</small></span>${UI_ICON.chevronRight}</a>
        <a href="#/profile">${UI_ICON.user}<span><strong>내 식단 기준</strong><small>식단 유형 · 피할 알레르기</small></span>${UI_ICON.chevronRight}</a>
        <a href="#/category">${UI_ICON.category}<span><strong>카테고리로 찾기</strong><small>10개 대분류 · 중분류</small></span>${UI_ICON.chevronRight}</a>
        <a href="#/search">${UI_ICON.search}<span><strong>전체 상품 목록</strong><small>필터·정렬로 직접 고르기</small></span>${UI_ICON.chevronRight}</a>
        <a href="#/compare">${UI_ICON.compare}<span><strong>상품 비교</strong><small>최대 3개 나란히 보기</small></span>${UI_ICON.chevronRight}</a>
        <a href="#/guide">${UI_ICON.info}<span><strong>표시 안내</strong><small>배지·식단 유형·당류 기준</small></span>${UI_ICON.chevronRight}</a>
      </nav>
    </section>

    ${shelf('shelf-cert', '비건 인증 상품', '시연용 가상 인증 정보가 있는 상품', certified, searchHash({ ...emptyConditions(), diet: 'vegan', dietConf: true }))}
    ${shelf('shelf-free', '주요 알레르기 8종 미포함', '포함·혼입 표시가 모두 없는 검증 완료 상품', allFree, searchHash({ ...emptyConditions(), exclude: [...ALLERGEN_KEYS] }))}
    ${shelf('shelf-sugar', '당류 적은 간식', '100g당 당류가 적은 순서', lowSugar.slice(0, 10), searchHash({ ...emptyConditions(), sort: 'sugar' }))}

    <p class="disclaimer">ⓘ 시연용 가상 데이터입니다. 실제 제품·제조사·인증기관과 관계없으며, 의료적 판단을 대신하지 않습니다.</p>`;
}

/* =========================================================================
   3-1. 대화 화면 (12 문서 4.3): 질문 → 이해한 조건 → 상품 카드. 아래에 고정 입력창
   ========================================================================= */

const CHAT_CARD_LIMIT = 6;

function chatConditionBox(msg, { editable }) {
  const items = conditionItems(msg.conditions);
  const added = new Set((msg.changes || []).filter((ch) => ch.kind !== 'remove').map((ch) => ch.label));
  if (!items.length) return '<div class="cond-box"><p class="cond-box__title">지금 조건</p><p class="small sub">조건 없음 · 전체 상품</p></div>';
  const chip = (i) => {
    const isNew = added.has(i.label);
    const label = `${esc(i.label)}${isNew ? '<span class="cond-new">새로</span>' : ''}`;
    if (!editable || i.type === 'sort') return `<span class="cond-chip ${isNew ? 'is-new' : ''}">${label}</span>`;
    return `<button type="button" class="cond-chip ${isNew ? 'is-new' : ''}" data-action="chat-remove-cond" data-type="${i.type}" data-key="${esc(i.key)}"
      aria-label="${esc(i.label)} 조건 빼기">${label}<span class="chip-x" aria-hidden="true">×</span></button>`;
  };
  return `
    <div class="cond-box">
      <p class="cond-box__title">지금 조건${editable ? ' <span class="caption">× 를 누르면 빼고 다시 찾아요</span>' : ''}</p>
      <div class="cond-box__chips">${items.map(chip).join('')}</div>
    </div>`;
}

function chatAssistantMessage(msg, { latest, products, compareIds }) {
  const result = searchProducts(products, msg.conditions);
  const shown = result.products.slice(0, CHAT_CARD_LIMIT);
  const total = result.products.length;
  const listHref = searchHash(msg.conditions);
  const hiddenParts = [];
  if (result.hidden.allergen) hiddenParts.push(`알레르기 정보 없음 ${result.hidden.allergen}개`);
  if (result.hidden.diet) hiddenParts.push(`식단 판단 불가 ${result.hidden.diet}개`);
  if (result.hidden.sugar) hiddenParts.push(`당류 판단 불가 ${result.hidden.sugar}개`);

  let body = '';
  if (latest) {
    if (total) {
      body = `
        <p class="chat-count"><strong>${total}개</strong>를 찾았어요${total > CHAT_CARD_LIMIT ? ` · 앞의 ${CHAT_CARD_LIMIT}개를 보여 드려요` : ''}.</p>
        <div class="chat-cards">${shown.map((p) => productCard(p, { conditions: msg.conditions, compareIds })).join('')}</div>
        <a class="btn btn-outline btn-block" href="${listHref}">목록으로 모두 보기 (${total}개) · 필터로 다듬기</a>`;
    } else {
      const relax = relaxSuggestions(msg.conditions, products);
      body = `
        <p class="chat-count">이 조건에 맞는 상품을 찾지 못했어요.</p>
        ${relax.length ? `<p class="small sub">조건을 하나 빼면 이만큼 나와요.</p>
        <div class="relax-list">${relax.map((r) => `
          <button type="button" class="relax-btn" data-action="chat-remove-cond" data-type="${r.type}" data-key="${esc(r.key)}">
            [${esc(r.label)}] 빼고 찾기 <span class="num">(${r.count}개)</span></button>`).join('')}</div>` : ''}`;
    }
    if (hiddenParts.length) {
      body += `<p class="hidden-note"><span aria-hidden="true">${ICON.unknown}</span>
        <span>${esc(hiddenParts.join(' · '))}는 판단할 수 없어 뺐어요.</span>
        <a class="btn-text" href="${searchHash({ ...msg.conditions, showUnknown: true, dietUnknown: true, sugarUnknown: true })}">목록에서 보기</a></p>`;
    }
  } else {
    body = `<p class="small sub">${total}개를 찾았어요. <a href="${listHref}">이 조건의 목록 보기</a></p>`;
  }

  const notes = [];
  for (const h of msg.hints || []) notes.push(`<li>${esc(h)}</li>`);
  if (msg.miss && msg.miss.length) notes.push(`<li>조건으로 읽지 못한 말: ${msg.miss.map((w) => `<q>${esc(w)}</q>`).join(', ')}</li>`);
  if (msg.removeAsked) notes.push('<li>조건을 빼는 말은 아직 문장으로 알아듣지 못해요. 위 조건의 × 를 눌러 빼 주세요.</li>');

  return `
    <article class="msg msg--assistant" aria-label="검색 도우미 답변">
      <header class="msg__head">
        <span class="msg__avatar">${mascot(34, latest && !total ? 'sorry' : 'hi')}</span>
        <strong>브로리</strong><span class="caption">검색 도우미</span>
        <span class="rule-badge" title="실제 AI 모델이 아니라 정해진 낱말 규칙으로 조건을 읽었어요">${esc(msg.extractor ? msg.extractor.label : '규칙 기반')}</span>
      </header>
      <p class="msg__lead">${esc(assistantLead(msg))}</p>
      ${chatConditionBox(msg, { editable: latest })}
      ${notes.length ? `<ul class="msg__notes">${notes.join('')}</ul>` : ''}
      ${body}
    </article>`;
}

function renderChat({ chat, products, compareIds, profile = null }) {
  const lastAssistant = [...chat.messages].reverse().find((m) => m.role === 'assistant');
  const messages = chat.messages.map((m) => (m.role === 'user'
    ? `<div class="msg msg--user" data-msg="${m.id}"><p>${esc(m.text)}</p></div>`
    : chatAssistantMessage(m, { latest: m === lastAssistant, products, compareIds }))).join('');

  const empty = `
    <div class="chat-empty">
      ${mascot(76)}
      <h1>어떤 음식을 찾고 있나요?</h1>
      <p class="sub">원하는 식단과 성분 조건을 자유롭게 이야기해 보세요.</p>
      ${hasProfile(profile) ? `<p class="small chat-empty__std">내 기준(${esc(profileItems(profile).map((i) => i.label).join(' · '))})을 함께 적용해요 · <a href="#/profile">편집</a></p>` : ''}
      <div class="suggestions">${exampleList()}</div>
    </div>`;

  const followUps = chat.messages.length
    ? `<div class="follow-ups" aria-label="이어서 물어보기">${FOLLOW_UP_SENTENCES.map((t) => `<button type="button" class="chip chip--example" data-action="chat-example" data-text="${esc(t)}">${esc(t)}</button>`).join('')}</div>`
    : '';

  return `
    <h1 class="visually-hidden">대화로 찾기</h1>
    <div class="chat-log" aria-live="polite">${chat.messages.length ? messages : empty}</div>
    <div class="chat-dock">
      ${followUps}
      ${chatComposer({ id: 'chat-input', variant: 'dock' })}
    </div>`;
}

/* =========================================================================
   4-1. 카테고리: 아코디언 · 경로 줄 · 카테고리 시트 · 카테고리 화면 (09 문서 10장)
   카테고리를 바꾸는 모든 링크는 withCategory()로 만든다: 다른 조건은 그대로 둔다.
   ========================================================================= */

/**
 * 중분류별 상품 수.
 *  total   : 전체 상품 수 (0이면 "상품 준비 중")
 *  matched : 지금 조건(카테고리 제외)을 적용했을 때의 상품 수
 */
function categoryCounts(products, c) {
  const total = {};
  const matched = {};
  const groupTotal = {};
  const groupMatched = {};
  for (const p of products) {
    total[p.subcategory] = (total[p.subcategory] || 0) + 1;
    groupTotal[productGroup(p)] = (groupTotal[productGroup(p)] || 0) + 1;
  }
  for (const p of searchProducts(products, withCategory(c, '', '')).products) {
    matched[p.subcategory] = (matched[p.subcategory] || 0) + 1;
    groupMatched[productGroup(p)] = (groupMatched[productGroup(p)] || 0) + 1;
  }
  return { total, matched, groupTotal, groupMatched };
}

/** 카테고리를 바꿔도 유지되는 조건이 있는가 (검색어·식단·당류·알레르기) */
function hasKeptConditions(c) {
  return Boolean(c.keyword || c.diet || c.sugar.length || c.exclude.length);
}

/** "유지되는 조건" 상자: 조건을 "+"로 이어 보여준다 (시안 화면 2) */
function keptConditionsBox(c) {
  if (!hasKeptConditions(c)) return '';
  const items = [];
  if (c.keyword) items.push(`"${c.keyword}"`);
  if (c.diet) items.push(dietConditionLabel(c));
  for (const key of c.sugar) items.push(sugarLabel(key));
  for (const key of c.exclude) items.push(`${allergenLabel(key)} 제외`);
  const chips = items.map((t) => `<span class="kept__chip">${esc(t)}</span>`).join('<span class="kept__plus" aria-hidden="true">+</span>');
  return `
    <div class="kept" role="group" aria-label="유지되는 조건">
      <div class="kept__head"><span class="kept__title">유지되는 조건</span>
        <button type="button" class="btn-text" data-action="edit-kept">수정</button></div>
      <div class="kept__chips">${chips}</div>
      <p class="caption">카테고리를 바꿔도 이 조건은 그대로예요</p>
    </div>`;
}

/**
 * 대분류 아코디언. mode 'page' = 카테고리 화면 (링크로 이동), 'sheet' = 결과 화면의 카테고리 시트 (바로 적용)
 */
function categoryAccordion({ c, counts, openGroup, mode }) {
  const filtered = hasKeptConditions(c);
  const countText = (matched, total) => {
    if (!total) return '<span class="cat-count is-empty">상품 준비 중</span>';
    if (filtered && !matched) return '<span class="cat-count is-none">없음</span>';
    return `<span class="cat-count num">${filtered ? matched : total}</span>`;
  };
  const pick = (value) => (mode === 'sheet' ? `data-action="cat-pick" data-value="${esc(value)}"` : '');
  return categoryGroupKeys().map((g) => {
    const open = openGroup === g;
    const isCurrentGroup = c.categoryGroup === g;
    const gTotal = counts.groupTotal[g] || 0;
    const rows = [];
    if (gTotal) {
      const current = isCurrentGroup && !c.subcategory;
      rows.push(`<li><a class="cat-row cat-row--all" href="${searchHash(withCategory(c, g, ''))}" ${pick(g)}
        ${current ? 'aria-current="true"' : ''}><span class="cat-row__name">${current ? '<span aria-hidden="true">● </span>' : ''}전체 보기</span>
        ${countText(counts.groupMatched[g] || 0, gTotal)}<span class="cat-row__chev">${UI_ICON.chevronRight}</span></a></li>`);
    }
    for (const id of subcategoryKeys(g)) {
      const total = counts.total[id] || 0;
      const name = esc(subcategoryLabel(id));
      if (!total) {
        rows.push(`<li><span class="cat-row is-empty" aria-disabled="true"><span class="cat-row__name">${name}</span>${countText(0, 0)}</span></li>`);
        continue;
      }
      const current = c.subcategory === id;
      rows.push(`<li><a class="cat-row" href="${searchHash(withCategory(c, g, id))}" ${pick(id)} ${current ? 'aria-current="true"' : ''}>
        <span class="cat-row__name">${current ? '<span aria-hidden="true">● </span>' : ''}${name}</span>
        ${countText(counts.matched[id] || 0, total)}<span class="cat-row__chev">${UI_ICON.chevronRight}</span></a></li>`);
    }
    return `
      <section class="cat-group ${open ? 'is-open' : ''}">
        <h2 class="cat-group__title">
          <button type="button" class="cat-group__head" data-action="cat-toggle" data-value="${g}"
            aria-expanded="${open}" aria-controls="cat-${mode}-${g}">
            <span class="cat-group__icon" data-cat="${g}">${categoryIcon(g)}</span>
            <span class="cat-group__name">${esc(categoryGroupLabel(g))}</span>
            ${countText(counts.groupMatched[g] || 0, gTotal)}
            <span class="cat-group__chev">${open ? UI_ICON.chevronUp : UI_ICON.chevronDown}</span>
          </button>
        </h2>
        <div id="cat-${mode}-${g}" ${open ? '' : 'hidden'}>
          ${g === 'baby_food' ? `<p class="cat-note caption">${esc(BABY_FOOD_NOTE)}</p>` : ''}
          <ul class="cat-list" role="list">${rows.join('')}</ul>
        </div>
      </section>`;
  }).join('');
}

/** 결과 화면 맨 위: 카테고리 경로 줄 + 같은 대분류의 중분류 칩 줄 */
function categoryPathBar(c) {
  const radio = (value, label, selected) => `<button type="button" class="chip chip--choice" role="radio" aria-checked="${selected}"
      data-action="cat-pick" data-value="${esc(value)}">${selected ? '<span aria-hidden="true">●</span> ' : ''}${esc(label)}</button>`;
  let crumbs;
  let chips;
  if (!c.categoryGroup) {
    crumbs = '<li aria-current="page">전체 카테고리</li>';
    chips = [radio('', '전체', true)].concat(categoryGroupKeys().map((g) => radio(g, categoryGroupLabel(g), false)));
  } else {
    const groupLabel = esc(categoryGroupLabel(c.categoryGroup));
    crumbs = `<li><button type="button" class="crumb-btn" data-action="cat-pick" data-value="">전체</button></li>`
      + (c.subcategory
        ? `<li><button type="button" class="crumb-btn" data-action="cat-pick" data-value="${c.categoryGroup}">${groupLabel}</button></li>
           <li aria-current="page">${esc(subcategoryLabel(c.subcategory))}</li>`
        : `<li aria-current="page">${groupLabel}</li>`);
    // 상품이 아예 없는 중분류는 칩 줄에서 뺀다 (카테고리 화면·시트에서는 "상품 준비 중"으로 보인다)
    const subs = subcategoryKeys(c.categoryGroup).filter((id) => CATEGORY_TOTALS[id]);
    chips = [radio(c.categoryGroup, '전체', !c.subcategory)]
      .concat(subs.map((id) => radio(id, subcategoryLabel(id), c.subcategory === id)));
  }
  return `
    <div class="cat-path">
      <nav class="cat-path__crumbs" aria-label="카테고리 경로"><ol>${crumbs}</ol></nav>
      <button type="button" class="btn-text cat-path__change" data-action="open-cat-sheet" aria-haspopup="dialog">${c.categoryGroup ? '변경' : '고르기'}</button>
    </div>
    <div class="quick-filters chip-row--scroll chip-row--cats" role="radiogroup" aria-label="${c.categoryGroup ? '중분류' : '대분류'}">
      ${chips.join('')}
    </div>`;
}

// 중분류별 전체 상품 수 (app.js가 데이터를 읽은 뒤 채운다)
let CATEGORY_TOTALS = {};

/** 카테고리 바꾸기 시트 ([변경]) */
function categorySheet({ c, counts, openGroup, resultCount }) {
  const keep = hasKeptConditions(c) ? `<p class="caption sheet__keep">조건 유지: ${esc(describeConditions(withCategory(c, '', '')))}</p>` : '';
  return `
    <div class="sheet-backdrop" data-action="close-cat-sheet"></div>
    <aside class="sheet" aria-label="카테고리 바꾸기" role="dialog" aria-modal="true">
      <div class="sheet__grip" aria-hidden="true"></div>
      <div class="sheet__head">
        <h2>카테고리 바꾸기</h2>
        <button type="button" class="icon-btn" data-action="close-cat-sheet" aria-label="닫기">${UI_ICON.close}</button>
      </div>
      <div class="sheet__body cat-acc">${categoryAccordion({ c, counts, openGroup, mode: 'sheet' })}</div>
      ${keep}
      <div class="sheet__foot">
        <button type="button" class="btn btn-outline" data-action="cat-pick" data-value="" ${c.categoryGroup ? '' : 'disabled'}>카테고리 해제</button>
        <button type="button" class="btn btn-primary" data-action="close-cat-sheet"><span><span class="count">${resultCount}</span>개 상품 보기</span></button>
      </div>
    </aside>`;
}

/** 카테고리 화면 (#/category, 하단 탭 "카테고리") */
function renderCategory({ products, conditions: c, openGroup }) {
  const counts = categoryCounts(products, c);
  return `
    <h1 class="visually-hidden">카테고리</h1>
    <div class="page-pad cat-page">
      ${keptConditionsBox(c)}
      <p class="caption cat-page__note">가공식품만 다뤄요. 생고기·생선·계란·채소·과일 같은 원물은 없어요.</p>
      <div class="cat-acc">${categoryAccordion({ c, counts, openGroup, mode: 'page' })}</div>
      <a class="btn btn-outline btn-block cat-page__all" href="${searchHash(withCategory(c, '', ''))}">카테고리 없이 ${hasKeptConditions(c) ? '조건에 맞는' : '전체'} 상품 보기</a>
    </div>`;
}

/* =========================================================================
   4. 검색 결과
   ========================================================================= */

/** 카드의 알레르기 요약 (08 문서 6장 규칙). 좁은 카드라 최대 3개만 보인다. */
function cardAllergenSummary(product, exclude) {
  if (exclude.length) {
    const status = exclude.map((key) => product.allergens[key]);
    const crossHits = crossContactHits(product, exclude);
    let html = '';
    if (status.every((s) => s === 'free')) {
      html += badge('free', ICON.check, exclude.length === 1 ? `${allergenLabel(exclude[0])} 미포함` : `${exclude.length}개 성분 미포함`);
    } else {
      html += exclude.map((key) => allergenBadge(product, key)).join('');
    }
    return html + crossHits.map(crossBadge).join('');
  }
  if (allAllergensUnknown(product)) return badge('unknown', ICON.unknown, '알레르기 확인 불가');

  const contains = ALLERGEN_KEYS.filter((key) => product.allergens[key] === 'contains');
  const unknownCount = ALLERGEN_KEYS.filter((key) => product.allergens[key] === 'unknown').length;
  let html = contains.slice(0, 2).map((key) => allergenBadge(product, key)).join('');
  if (contains.length > 2) html += `<span class="badge badge--other">+${contains.length - 2}</span>`;
  if (unknownCount) html += badge('unknown', ICON.unknown, `${unknownCount}개 확인 불가`);
  if (!contains.length && !unknownCount) html += badge('free', ICON.check, '주요 8종 미포함');
  return html;
}

function productCard(product, { conditions, compareIds }) {
  const isUnknown = conditions.exclude.length && allergenCheck(product, conditions.exclude) === 'unknown';
  const hasCross = crossContactHits(product, conditions.exclude).length > 0;
  const inCompare = compareIds.includes(product.id);
  const classes = ['card'];
  if (isUnknown) classes.push('card--unknown');
  else if (hasCross) classes.push('card--cross');
  if (inCompare) classes.push('is-in-compare');

  // 식단 배지: 고른 유형 하나 (없으면 비건). 당류 배지: 당류 조건이나 당류순 정렬일 때만 (09 문서 9.1)
  const dietHtml = conditions.diet
    ? dietBadge(product, conditions.diet, { short: true, pescoOk: conditions.pescoOk })
    : veganBadge(product, { short: true });
  let sugarHtml = '';
  if (conditions.sugar.length) sugarHtml = conditions.sugar.map((key) => sugarBadge(product, key)).join('');
  else if (conditions.sort === 'sugar') sugarHtml = sugarValueBadge(product);

  return `
    <article class="${classes.join(' ')}">
      <a class="card__link" href="#/product/${product.id}">
        ${productArt(product)}
        <span class="card__brand">${esc(product.brand)}</span>
        <h3 class="card__title">${esc(product.name)}</h3>
        <span class="card__price">${formatPrice(product.priceKrw)}</span>
        <span class="card__unit">${formatContent(product.netContent)} · ${formatUnitPrice(product)}</span>
      </a>
      ${isUnknown ? `<div class="badges">${badge('unknown', ICON.unknown, '선택 성분 확인 불가')}</div>` : ''}
      <div class="badges">${dietHtml}${sugarHtml}${cardAllergenSummary(product, conditions.exclude)}</div>
      <button type="button" class="card__compare ${inCompare ? 'is-on' : ''}"
        data-action="compare-toggle" data-id="${product.id}" aria-pressed="${inCompare}"
        aria-label="${esc(product.name)} ${inCompare ? '비교에서 빼기' : '비교 담기'}">
        ${inCompare ? UI_ICON.check : UI_ICON.plus}<span>${inCompare ? '담김' : '비교'}</span>
      </button>
    </article>`;
}

function filterChip(action, value, label, selected, extraAttr = '') {
  return `<button type="button" class="chip" data-action="${action}" data-value="${value}" ${extraAttr}
    aria-pressed="${selected}">${label}</button>`;
}

/** 라디오 칩 (식단 유형: 하나만) / 체크 칩 (당류: 여러 개) + ⓘ 설명 버튼 (08 문서 12.3) */
function choiceChip({ role, action, value, label, selected, infoAction, infoKey, infoOpen, infoLabel }) {
  const mark = selected ? `<span aria-hidden="true">${role === 'radio' ? '●' : ICON.check}</span> ` : '';
  const info = infoAction
    ? `<button type="button" class="info-btn" data-action="${infoAction}" data-value="${infoKey}"
         aria-expanded="${infoOpen}" aria-controls="info-${infoKey}" aria-label="${esc(infoLabel)} 설명">ⓘ</button>`
    : '';
  return `<span class="chip-wrap">
      <button type="button" class="chip chip--choice" role="${role}" aria-checked="${selected}"
        data-action="${action}" data-value="${value}">${mark}${esc(label)}</button>${info}
    </span>`;
}

/** "먹어요 / 안 먹어요" 설명 패널 (08 문서 12.4). 상태 색을 쓰지 않는다. */
function dietInfoPanel(type) {
  const info = DIET_INFO[type];
  const list = (items, icon) => items.map((x) => `<li><span aria-hidden="true">${icon}</span> ${esc(x)}</li>`).join('');
  return `
    <div class="info-panel" id="info-${type}">
      <p class="info-panel__title">${mascot(30)}<span>${esc(dietLabel(type))}</span></p>
      <p>${esc(info.summary)}</p>
      <dl class="eat-list">
        <dt>먹어요</dt><dd><ul>${list(info.eats, ICON.check)}</ul></dd>
        ${info.avoids.length ? `<dt>안 먹어요</dt><dd><ul>${list(info.avoids, ICON.remove)}</ul></dd>` : ''}
      </dl>
      ${info.note ? `<p class="caption">${esc(info.note)}</p>` : ''}
      ${type === 'flexitarian' ? '' : '<p class="caption">판정 방법: 원재료로 판단해요. 원재료가 없거나 유래가 불분명한 재료가 있으면 "판단 불가"로 표시해요.</p>'}
    </div>`;
}

function sugarInfoPanel(key) {
  const info = SUGAR_INFO[key];
  const threshold = sugarThresholdText(key);
  return `
    <div class="info-panel" id="info-${key}">
      <p class="info-panel__title">${mascot(30)}<span>${esc(info.label)} <span class="caption">· 기준: ${esc(info.looksAt)}</span></span></p>
      <p>${esc(info.summary)}</p>
      ${threshold ? `<p class="small">기준: 당류 ${esc(threshold)}</p>` : ''}
      ${info.note ? `<p class="caption">${esc(info.note)}</p>` : ''}
      <p class="caption">서비스 분류예요. 법적 표시 기준 충족 여부가 아니에요.</p>
    </div>`;
}

/** 접고 펼치는 필터 그룹 (08 문서 12.2) */
function accordionGroup(id, title, summary, open, body) {
  return `
    <section class="acc">
      <h3 class="acc__title">
        <button type="button" class="acc__head" data-action="acc-toggle" data-value="${id}"
          aria-expanded="${open}" aria-controls="acc-${id}">
          <span class="acc__name">${esc(title)}</span>
          <span class="acc__summary ${summary ? 'is-on' : ''}">${esc(summary || '전체')}</span>
          <span class="acc__chev" aria-hidden="true">${open ? '⌃' : '⌄'}</span>
        </button>
      </h3>
      <div class="acc__body" id="acc-${id}" ${open ? '' : 'hidden'}>${body}</div>
    </section>`;
}

/** 필터 패널: 아래에서 올라오는 시트 (09 문서 9.2) */
function filterSheet(draft, { draftCount, ui }) {
  const open = (id) => ui.groups.includes(id);

  // ① 채식 및 식단 유형
  const dietSub = DIET_GROUPS.map((g) => {
    const types = DIET_TYPES.filter((t) => t.group === g.key);
    const chips = types.map((t) => choiceChip({
      role: 'radio', action: 'filter-diet', value: t.key, label: t.short, selected: draft.diet === t.key,
      infoAction: 'diet-info', infoKey: t.key, infoOpen: ui.info === t.key, infoLabel: dietLabel(t.key),
    })).join('');
    const panel = types.some((t) => t.key === ui.info) ? dietInfoPanel(ui.info) : '';
    return `
      <div class="subgroup">
        <h4>${esc(g.label)}</h4>
        ${g.note ? `<p class="subgroup__note">${esc(g.note)}</p>` : ''}
        <div class="chip-row">${chips}</div>
        ${panel}
      </div>`;
  }).join('');
  const dietOptions = [];
  if (draft.diet === 'pollo_vegetarian') {
    dietOptions.push(`
      <label class="check-row"><input type="checkbox" data-action="filter-pesco" ${draft.pescoOk ? 'checked' : ''}>
        <span>생선·해산물도 먹어요</span></label>`);
  }
  if (draft.diet === 'flexitarian') {
    dietOptions.push('<p class="subgroup__note">빠지는 상품은 없고, 식물성 상품을 먼저 보여줘요.</p>');
  }
  const confDisabled = !draft.diet || draft.diet === 'flexitarian';
  dietOptions.push(`
    <label class="switch ${confDisabled ? 'is-disabled' : ''}">
      <input type="checkbox" role="switch" data-action="filter-diet-conf"
        ${draft.dietConf && !confDisabled ? 'checked' : ''} ${confDisabled ? 'disabled' : ''}>
      <span>확인된 정보만 (인증·제조사 표기)${confDisabled ? '<br><span class="caption">식단 유형을 고르면 쓸 수 있어요</span>' : ''}</span>
    </label>`);
  const dietBody = `
    <div role="radiogroup" aria-label="채식 및 식단 유형 (하나만 선택)">
      <div class="chip-row">${choiceChip({ role: 'radio', action: 'filter-diet', value: '', label: '전체', selected: !draft.diet })}</div>
      ${dietSub}
    </div>
    ${dietOptions.join('')}`;

  // ② 당류 및 감미료
  const sugarChips = SUGAR_KEYS.map((key) => choiceChip({
    role: 'checkbox', action: 'filter-sugar', value: key, label: sugarLabel(key), selected: draft.sugar.includes(key),
    infoAction: 'sugar-info', infoKey: key, infoOpen: ui.info === key, infoLabel: sugarLabel(key),
  })).join('');
  const sugarBody = `
    <div class="chip-row" role="group" aria-label="당류 및 감미료 (여러 개 선택)">${sugarChips}</div>
    ${SUGAR_KEYS.includes(ui.info) ? sugarInfoPanel(ui.info) : ''}
    <p class="filter-help" style="margin-top:8px">고른 조건을 모두 만족하는 상품만 보여요.<br>
      저당: 당류 ${esc(sugarThresholdText('low'))} · 제로 슈거: ${esc(sugarThresholdText('zero'))}<br>
      <span class="caption">서비스 분류예요. 법적 표시 기준 충족 여부가 아니에요.</span></p>`;

  // ③ 알레르기
  const allergenChips = ALLERGEN_KEYS.map((key) => {
    const on = draft.exclude.includes(key);
    const label = on
      ? `<span aria-hidden="true">${ICON.remove}</span> ${esc(allergenLabel(key))} 제외`
      : esc(allergenLabel(key));
    return filterChip('filter-allergen', key, label, on, `aria-label="${esc(allergenLabel(key))} 제외"`);
  }).join('');
  const noExclude = draft.exclude.length === 0;
  const allergenBody = `
    <p class="filter-help">선택한 성분이 들어 있거나, 그 성분의 정보가 없는 제품은 결과에서 빠져요.
      같은 시설에서 만드는 제품(혼입 가능)은 경고와 함께 보여요.</p>
    <div class="chip-row">${allergenChips}</div>
    <label class="switch ${noExclude ? 'is-disabled' : ''}" style="margin-top:12px">
      <input type="checkbox" role="switch" data-action="filter-unknown"
        ${draft.showUnknown ? 'checked' : ''} ${noExclude ? 'disabled' : ''}>
      <span>정보 확인 불가 제품도 보기${noExclude ? '<br><span class="caption">알레르기 성분을 고르면 쓸 수 있어요</span>' : ''}</span>
    </label>`;

  // ④ 카테고리
  const radio = (value, label, selected, disabled = false) => `<button type="button" class="chip chip--choice" role="radio"
      aria-checked="${selected}" data-action="filter-cat" data-value="${esc(value)}" ${disabled ? 'aria-disabled="true"' : ''}>${selected ? '<span aria-hidden="true">●</span> ' : ''}${esc(label)}</button>`;
  const groupChips = [radio('', '전체', !draft.categoryGroup)]
    .concat(categoryGroupKeys().map((g) => radio(g, categoryGroupLabel(g), draft.categoryGroup === g))).join('');
  const subChips = draft.categoryGroup
    ? [radio(draft.categoryGroup, '전체', !draft.subcategory)]
      .concat(subcategoryKeys(draft.categoryGroup).map((id) => radio(id, subcategoryLabel(id), draft.subcategory === id))).join('')
    : '';
  const categoryBody = `
    <div class="subgroup"><h4>대분류</h4><div class="chip-row" role="radiogroup" aria-label="대분류">${groupChips}</div></div>
    ${draft.categoryGroup ? `<div class="subgroup"><h4>중분류</h4><div class="chip-row" role="radiogroup" aria-label="중분류">${subChips}</div></div>` : ''}
    ${draft.categoryGroup === 'baby_food' ? `<p class="filter-help">${esc(BABY_FOOD_NOTE)}</p>` : ''}`;
  const categorySummary = draft.categoryGroup
    ? `${categoryGroupLabel(draft.categoryGroup)}${draft.subcategory ? ` › ${subcategoryLabel(draft.subcategory)}` : ''}` : '';

  const sugarSummary = draft.sugar.length
    ? (draft.sugar.length === 1 ? sugarLabel(draft.sugar[0]) : `${sugarLabel(draft.sugar[0])} 외 ${draft.sugar.length - 1}`)
    : '';
  const allergenSummary = draft.exclude.length ? `${draft.exclude.length}개 제외` : '';

  return `
    <div class="sheet-backdrop" data-action="close-filter"></div>
    <aside class="sheet" aria-label="필터" role="dialog" aria-modal="true">
      <div class="sheet__grip" aria-hidden="true"></div>
      <div class="sheet__head">
        <h2>필터</h2>
        <button type="button" class="icon-btn" data-action="close-filter" aria-label="닫기">${UI_ICON.close}</button>
      </div>
      <div class="sheet__body">
        ${accordionGroup('diet', '채식 및 식단 유형', draft.diet ? dietConditionLabel(draft) : '', open('diet'), dietBody)}
        ${accordionGroup('sugar', '당류 및 감미료', sugarSummary, open('sugar'), sugarBody)}
        ${accordionGroup('allergen', '알레르기 제외', allergenSummary, open('allergen'), allergenBody)}
        ${accordionGroup('category', '카테고리', categorySummary, open('category'), categoryBody)}
      </div>
      ${draft.categoryGroup ? '<p class="sheet__keep caption">[초기화]를 눌러도 카테고리는 유지돼요</p>' : ''}
      <div class="sheet__foot">
        <button type="button" class="btn btn-outline" data-action="filter-reset">초기화</button>
        <button type="button" class="btn btn-primary" data-action="apply-filter"><span><span class="count">${draftCount}</span>개 결과 보기</span></button>
      </div>
    </aside>`;
}

function conditionChip(type, key, label) {
  return `<button type="button" class="chip is-selected" data-action="remove-cond" data-type="${type}" data-key="${esc(key)}"
    aria-label="${esc(label)} 조건 지우기">${esc(label)} <span class="chip-x" aria-hidden="true">×</span></button>`;
}

function conditionChips(c) {
  const chips = [];
  if (c.keyword) chips.push(conditionChip('keyword', '', `검색어: ${c.keyword}`));
  // 대분류 × = 카테고리 전체 해제, 중분류 × = 대분류로 한 단계 올라감 (09 문서 10.3)
  if (c.categoryGroup) chips.push(conditionChip('category', '', categoryGroupLabel(c.categoryGroup)));
  if (c.subcategory) chips.push(conditionChip('subcategory', '', subcategoryLabel(c.subcategory)));
  if (c.diet) chips.push(conditionChip('diet', '', dietConditionLabel(c)));
  for (const key of c.sugar) chips.push(conditionChip('sugar', key, sugarLabel(key)));
  for (const key of c.exclude) chips.push(conditionChip('allergen', key, `${allergenLabel(key)} 제외`));
  return chips.join('');
}

/** 숨긴 '판단 불가' 상품 안내: 이유별 개수 + [보기] (09 문서 9.1) */
function hiddenNoteHtml(c, result) {
  const showing = (c.showUnknown && result.unknown.allergen) || (c.dietUnknown && result.unknown.diet)
    || (c.sugarUnknown && result.unknown.sugar);
  const parts = [];
  if (result.hidden.allergen) parts.push(`알레르기 정보 없음 ${result.hidden.allergen}개`);
  if (result.hidden.diet) parts.push(`식단 판단 불가 ${result.hidden.diet}개`);
  if (result.hidden.sugar) parts.push(`당류 판단 불가 ${result.hidden.sugar}개`);
  let html = '';
  if (parts.length) {
    html += `<p class="hidden-note"><span aria-hidden="true">${ICON.unknown}</span>
      <span>${esc(parts.join(' · '))}를 숨겼어요</span>
      <button type="button" class="btn-text" data-action="show-unknown">보기</button></p>`;
  }
  if (showing) {
    html += `<p class="hidden-note"><span aria-hidden="true">${ICON.unknown}</span>
      <span>판단할 수 없는 상품도 함께 보고 있어요 (목록 뒤쪽)</span>
      <button type="button" class="btn-text" data-action="hide-unknown">숨기기</button></p>`;
  }
  return html;
}

function renderSearch({ conditions: c, said, miss, hints = [], result, draft, sheetOpen, sheetUi, draftCount, compareIds, catSheet = null, allProducts = [] }) {
  const filterCount = (c.categoryGroup ? 1 : 0) + (c.diet ? 1 : 0) + c.sugar.length + c.exclude.length;

  // 빠른 필터 줄: [필터] [식단 ▾] [당류 ▾] + 자주 쓰는 알레르기 (09 문서 9.1)
  const quickRow = `
    <div class="quick-filters chip-row--scroll" aria-label="빠른 필터">
      <button type="button" class="chip chip--filter ${filterCount ? 'is-active' : ''}" data-action="open-filter">
        ${UI_ICON.filter} 필터${filterCount ? ` ${filterCount}` : ''}</button>
      <button type="button" class="chip ${c.diet ? 'is-selected' : ''}" data-action="open-filter" data-group="diet"
        aria-haspopup="dialog">식단${c.diet ? `: ${esc(dietConditionLabel(c))}` : ''} <span aria-hidden="true">▾</span></button>
      <button type="button" class="chip ${c.sugar.length ? 'is-selected' : ''}" data-action="open-filter" data-group="sugar"
        aria-haspopup="dialog">당류${c.sugar.length ? ` ${c.sugar.length}` : ''} <span aria-hidden="true">▾</span></button>
      ${QUICK_ALLERGENS.map((key) => filterChip('quick-allergen', key,
        `<span aria-hidden="true">${ICON.remove}</span> ${esc(allergenLabel(key))} 제외`, c.exclude.includes(key))).join('')}
    </div>
    ${categoryPathBar(c)}`;

  // 적용 조건: 문장 검색이면 "이렇게 이해했어요", 아니면 "적용 조건" (조건이 있으면 항상 보임)
  const hintHtml = hints.map((h) => `<p class="nl-note nl-note--hint"><span aria-hidden="true">ⓘ</span> ${esc(h)}</p>`).join('');
  let conditionArea = '';
  if (said) {
    conditionArea = `
      <div class="nl-box">
        <p class="nl-note"><q>${esc(said)}</q>를 이렇게 이해했어요</p>
        <div class="condition-bar">${conditionChips(c)}
          <button type="button" class="btn-text" data-action="clear-all">모두 지우기</button></div>
        ${miss.length ? `<p class="nl-note">이해하지 못한 말: <strong>${esc(miss.join(', '))}</strong> (검색에 쓰지 않았어요)</p>` : ''}
        ${hintHtml}
      </div>`;
  } else if (hasAnyFilter(c)) {
    conditionArea = `
      <div class="applied">
        <div class="applied__head"><span class="small sub">적용 조건</span>
          <button type="button" class="btn-text" data-action="clear-all">모두 지우기</button></div>
        <div class="condition-bar">${conditionChips(c)}</div>
      </div>`;
  }

  const hiddenNote = hiddenNoteHtml(c, result);
  const countLabel = c.categoryGroup ? categoryConditionLabel(c) : '전체';
  const babyNote = c.categoryGroup === 'baby_food' ? `<p class="hidden-note"><span aria-hidden="true">ⓘ</span><span>${esc(BABY_FOOD_NOTE)}</span></p>` : '';
  const cards = result.products.map((p) => productCard(p, { conditions: c, compareIds })).join('');
  const flexNote = c.diet === 'flexitarian' && c.sort === 'recommend'
    ? '<p class="caption">플렉시테리언: 식물성 정도가 높은 상품부터 보여줘요.</p>' : '';

  const body = result.products.length
    ? `<div class="card-grid">${cards}</div>`
    : `<div class="empty-state">
         ${mascot(72, 'sorry')}
         <p class="result-count">조건에 맞는 제품이 없어요</p>
         ${hiddenNote}
         <button type="button" class="btn btn-outline" data-action="clear-all">조건 초기화</button>
       </div>`;

  return `
    <h1 class="visually-hidden">검색 결과: ${esc(describeConditions(c))}</h1>
    ${quickRow}
    <section class="page-pad" aria-labelledby="result-title">
      ${conditionArea}
      <div class="results-toolbar">
        <h2 class="result-count" id="result-title" aria-live="polite">${esc(countLabel)} <strong>${result.products.length}</strong>개</h2>
        <label class="sort-select">
          <span class="visually-hidden">정렬</span>
          <select data-action="sort">
            ${Object.entries(SORTS).map(([value, label]) => `<option value="${value}" ${c.sort === value ? 'selected' : ''}>${label}</option>`).join('')}
          </select>
        </label>
      </div>
      ${babyNote}
      ${result.products.length ? hiddenNote : ''}
      ${flexNote}
      ${body}
    </section>
    ${sheetOpen ? filterSheet(draft, { draftCount, ui: sheetUi }) : ''}
    ${catSheet && catSheet.open ? categorySheet({ c, counts: categoryCounts(allProducts, c), openGroup: catSheet.group, resultCount: result.products.length }) : ''}`;
}

/* =========================================================================
   5. 상품 상세
   ========================================================================= */

/** "내 조건 확인": 마지막 검색 조건과 이 상품을 줄마다 대조 */
function myConditionsBlock(product, c) {
  if (!c || (!c.exclude.length && !c.diet && !c.sugar.length)) return '';
  const rows = [];
  for (const key of c.exclude) {
    const name = allergenLabel(key);
    const status = product.allergens[key];
    let line;
    if (status === 'contains') line = `${badge('contains', ICON.contains, '포함')} 원재료에 ${esc(name)} 들어 있음`;
    else if (status === 'free') line = `${badge('free', ICON.check, '미포함 (확인)')} 원재료에 ${esc(name)} 없음`;
    else line = `${badge('unknown', ICON.unknown, '정보 확인 불가')} ${esc(name)} 포함 여부를 확인할 수 없어요`;
    if (product.crossContact.includes(key)) {
      line += `<br>${badge('cross', ICON.cross, '혼입 가능')} 같은 시설에서 ${esc(name)} 제품을 만들어요`;
    }
    rows.push(`<li><span class="cond">${esc(name)} 제외</span><div>${line}</div></li>`);
  }
  if (c.diet) {
    const r = dietResult(product, c.diet, c.pescoOk);
    rows.push(`<li><span class="cond">${esc(dietConditionLabel(c))}</span><div>${dietBadge(product, c.diet, { pescoOk: c.pescoOk })}
      <p class="small" style="margin-top:4px">${esc(r.reason)}</p></div></li>`);
  }
  for (const key of c.sugar) {
    rows.push(`<li><span class="cond">${esc(sugarLabel(key))}</span><div>${sugarBadge(product, key)}</div></li>`);
  }
  return `
    <section class="my-conditions" aria-labelledby="mc-title">
      <h2 id="mc-title">내 조건 확인</h2>
      <ul>${rows.join('')}</ul>
    </section>`;
}

/** 영양 막대: 1개(포장) 기준 값이 1일 기준치의 몇 %인지 */
function nutritionBars(p) {
  return NUTRIENTS.map((n) => {
    const value = p.nutrition.values[n.key];
    const pack = perPackage(value, n.unit, p.netContent);
    const pct = Math.round((pack / n.dv) * 100);
    const width = Math.min(100, (pack / n.dv) * 100);
    return `
      <div class="dv-row ${n.indent ? 'is-indent' : ''}">
        <span class="dv-row__label">${n.indent ? '└ ' : ''}${n.label}</span>
        <span class="dv-row__bar" aria-hidden="true"><span style="width:${width}%"></span></span>
        <span class="dv-row__value num"><strong>${pack.toLocaleString('ko-KR')}${n.unit}</strong> ${pct}%</span>
      </div>`;
  }).join('');
}

/** 상세: 식단 유형 영역 (09 문서 9.3) */
function dietSection(p, c) {
  const selected = c && c.diet ? c.diet : '';
  const pescoOk = Boolean(c && c.pescoOk);
  let groupsLine;
  if (!p.ingredientDetails) groupsLine = '원재료 정보가 없어 식품군을 알 수 없어요.';
  else {
    const animals = animalGroupsIn(p);
    groupsLine = animals.length
      ? animals.map((a) => `${a.label}(${a.names.join(', ')})`).join(' · ')
      : '동물성 원재료가 보이지 않아요.';
    const unclear = p.ingredientDetails.filter((d) => d.group === 'ambiguous').map((d) => d.name);
    if (unclear.length) groupsLine += ` / 유래 불명: ${unclear.join(', ')}`;
  }
  const rows = DIET_TYPES.map((t) => {
    const r = dietResult(p, t.key, t.key === 'pollo_vegetarian' && pescoOk);
    const why = dietShortReason(r);
    const name = t.key === 'pollo_vegetarian' && pescoOk ? '폴로 (생선 포함)' : t.short;
    return `<tr class="${t.key === selected ? 'is-selected' : ''}">
        <th scope="row">${esc(name)}</th>
        <td><div class="badges">${dietBadge(p, t.key, { pescoOk: t.key === 'pollo_vegetarian' && pescoOk })}</div>
          ${why ? `<span class="caption">${esc(why)}</span>` : ''}</td>
      </tr>`;
  }).join('');
  const selectedReason = selected ? dietResult(p, selected, pescoOk).reason : '';
  return `
    <section class="detail-section page-pad" aria-labelledby="sec-diet">
      <h2 id="sec-diet">식단 유형</h2>
      <dl class="info-list"><dt>동물성 식품군</dt><dd>${esc(groupsLine)}</dd></dl>
      ${selectedReason ? `<p class="small">${esc(selectedReason)}</p>` : ''}
      <table class="diet-table">
        <caption class="visually-hidden">식단 유형 8가지 판정</caption>
        <tbody>${rows}</tbody>
      </table>
      <p class="caption">원재료로 계산한 결과예요. 향료처럼 원료가 표시되지 않은 재료가 있으면 '추정'까지만 돼요.
        '비건 표기 기준'은 비건 표기·인증이 있어 더 넓은 채식 유형에도 해당한다는 뜻이에요. 같은 시설 제조(혼입 가능)는 식단 판정에 쓰지 않아요.</p>
    </section>`;
}

/** 상세: 당류·감미료 영역 (09 문서 9.3). 서비스 분류와 포장 표기를 나눠 보여준다. */
function sugarSection(p) {
  const r = sugarResult(p);
  const unit = p.nutrition.basis.unit;
  const valueHtml = r.value === null || r.value === undefined
    ? badge('sugar-unknown', ICON.unknown, '당류 정보 없음')
    : `<strong class="num">${r.value}g</strong> / 100${unit}
       <span class="sub small">(전체 ${formatContent(p.netContent)}: ${perPackage(r.value, 'g', p.netContent)}g)</span>`;

  const statusWord = (x) => {
    if (x.status === 'unknown') return `<span class="sw sw--unknown">${ICON.unknown} 판단 불가</span>`;
    if (x.status === 'not_suitable') return `<span class="sw">${ICON.remove} 해당 안 됨</span>`;
    if (x.verification === 'estimated') return `<span class="sw sw--est">${ICON.estimate} 해당 (추정)</span>`;
    return `<span class="sw">${ICON.check} 해당</span>`;
  };
  const why = {
    low: r.low.status === 'unknown' ? '당류 정보가 없어요' : `기준: 100${unit}당 ${r.low.threshold}g 미만`,
    zero: r.zero.status === 'unknown' ? '당류 정보가 없어요' : `기준: 100${unit}당 ${r.zero.threshold}g 미만`,
    no_added: r.no_added.status === 'not_suitable' ? `${r.no_added.found.join(', ')} 사용`
      : r.no_added.status === 'unknown'
        ? (r.no_added.found.length ? `${r.no_added.found.join(', ')}의 하위 원재료가 표시되지 않았어요` : '원재료 정보가 없어요')
        : '원재료에 당류·당류 대체 원재료·농축 원료가 보이지 않아요',
    sweetener_only: SWEETENER_PROFILE_LABEL[r.sweetenerProfile],
  };
  const rows = SUGAR_KEYS.map((key) => `<tr>
      <th scope="row">${esc(sugarLabel(key))}</th>
      <td>${statusWord(r[key])}<br><span class="caption">${esc(why[key])}</span></td>
    </tr>`).join('');

  const claims = r.labelClaims.length
    ? `<div class="badges">${r.labelClaims.map(labelClaimBadge).join('')}</div>`
    : '<span>없음</span>';
  let sweet;
  if (!p.ingredientDetails) sweet = '<span>원재료 정보가 없어 알 수 없어요</span>';
  else if (r.sweeteners.length) sweet = `<div class="sweet-list">${r.sweeteners.map(sweetenerChip).join('')}</div>`;
  else sweet = '<span>없음</span>';
  if (r.sweetenerProfile === 'mixed') sweet += `<div class="badges" style="margin-top:4px">${badge('sugar', '', '설탕·대체당 혼합')}</div>`;
  const sw = p.sweetness;

  return `
    <section class="detail-section page-pad" aria-labelledby="sec-sugar">
      <h2 id="sec-sugar">당류·감미료</h2>
      <dl class="info-list">
        <dt>당류</dt><dd>${valueHtml}</dd>
        <dt>포장 표기</dt><dd>${claims}</dd>
        <dt>감미료</dt><dd>${sweet}</dd>
        ${r.sugarIngredients.length ? `<dt>당류 원료</dt><dd>${esc(r.sugarIngredients.join(', '))}</dd>` : ''}
      </dl>
      <table class="sugar-table">
        <caption class="cap-left small sub">서비스 분류 <span class="caption">(법적 표시 기준 충족 여부가 아니에요)</span></caption>
        <tbody>${rows}</tbody>
      </table>
      <div class="neutral-box">
        <p><span aria-hidden="true">ⓘ</span> 무가당이어도 원재료에 원래 들어 있는 당류가 있을 수 있어요.</p>
        <p><span aria-hidden="true">ⓘ</span> 대체당을 썼다고 당류가 0인 것은 아니에요. 감미료는 무가당 판정과 따로 보여줘요.</p>
      </div>
      ${r.labelClaims.some((x) => x.verificationStatus !== 'verified')
        ? '<p class="caption">포장 표기 중 \'미확인\'은 상품명에만 있고 포장 문구로 확인하지 못한 표현이에요. 서비스 분류는 표기와 상관없이 수치와 원재료로 계산해요.</p>' : ''}
      ${sw ? `<p class="caption">출처: ${sw.sources.map((x) => esc(x.name)).join(', ')} · 확인 ${esc(sw.checkedAt)}</p>` : ''}
    </section>`;
}

function renderProduct({ product: p, lastConditions, inCompare, compareCount, compareHref }) {
  const allergenTiles = ALLERGEN_KEYS.map((key) => {
    const status = p.allergens[key];
    const word = status === 'contains' ? '포함' : status === 'free' ? '없음' : '확인 불가';
    const icon = status === 'contains' ? ICON.contains : status === 'free' ? ICON.check : ICON.unknown;
    return `<div class="a-tile a-tile--${status}"><span class="a-tile__icon" aria-hidden="true">${icon}</span>
      <span class="a-tile__name">${esc(allergenLabel(key))}</span><span class="a-tile__word">${word}</span></div>`;
  }).join('');

  let crossHtml;
  if (p.crossContact.length) crossHtml = `<div class="badges">${p.crossContact.map(crossBadge).join('')}</div>`;
  else if (canSayNone(p)) crossHtml = '<span>없음</span>';
  else crossHtml = badge('unknown', ICON.unknown, '확인 불가');

  let otherHtml;
  if (p.otherAllergens.length) {
    otherHtml = `<div class="badges">${p.otherAllergens.map((name) => badge('other', '', name)).join('')}</div>
      <p class="caption" style="margin-top:4px">필터 대상 8개 성분 밖의 표시 성분이에요.</p>`;
  } else {
    otherHtml = canSayNone(p) ? '<span>없음</span>' : badge('unknown', ICON.unknown, '확인 불가');
  }

  const v = p.vegan;
  const veganExtra = [];
  if (v.certification) veganExtra.push(`<dt>인증</dt><dd>${esc(v.certification.name)} (${esc(v.certification.certificateNo)})</dd>`);
  if (v.animalIngredients) veganExtra.push(`<dt>동물성 원료</dt><dd>${esc(v.animalIngredients.join(', '))}</dd>`);

  const ingredientsHtml = p.ingredients
    ? `<ol class="ingredients">${p.ingredients.map((i) => `<li>${esc(i)}</li>`).join('')}</ol>`
    : `<div class="unknown-box"><span aria-hidden="true">${ICON.unknown}</span> 원재료 정보 확인 불가 — 판매 페이지에 기재되지 않았어요.</div>`;

  const basisUnit = p.nutrition.basis.unit;
  let nutritionHtml;
  if (p.nutrition.status === 'confirmed') {
    const rows = NUTRIENTS.map((n) => `<tr>
        <th scope="row">${n.indent ? '└ ' : ''}${n.label}</th>
        <td class="num">${p.nutrition.values[n.key].toLocaleString('ko-KR')} ${n.unit}</td>
        <td class="num">${perPackage(p.nutrition.values[n.key], n.unit, p.netContent).toLocaleString('ko-KR')} ${n.unit}</td>
      </tr>`).join('');
    nutritionHtml = `
      <p class="small sub">전체 ${formatContent(p.netContent)}를 먹었을 때 · 1일 기준치 대비</p>
      <div class="dv-list">${nutritionBars(p)}</div>
      <details class="more-details">
        <summary>표로 보기 (100${basisUnit}당 · 전체 환산)</summary>
        <table class="nutri-table">
          <thead><tr><th scope="col">항목</th><th scope="col" class="num">100${basisUnit}당</th>
            <th scope="col" class="num">전체 ${formatContent(p.netContent)}</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </details>
      <p class="caption">환산값은 100${basisUnit}당 값으로 계산한 참고값이에요. 1일 기준치는 성인 기준이에요.</p>`;
  } else {
    nutritionHtml = `<div class="unknown-box"><span aria-hidden="true">${ICON.unknown}</span> 영양정보 확인 불가 — 0이 아니라 정보가 없다는 뜻이에요.</div>`;
  }

  return `
    <article class="detail">
      ${productArt(p, { className: 'art--hero' })}
      <header class="detail-head page-pad">
        <nav class="crumbs small" aria-label="카테고리 경로"><ol>
          <li><a href="${categoryHash(emptyConditions(), productGroup(p))}">${esc(categoryGroupLabel(productGroup(p)))}</a></li>
          <li><a href="${searchHash(withCategory(emptyConditions(), productGroup(p), p.subcategory))}">${esc(subcategoryLabel(p.subcategory))}</a></li>
        </ol><span class="sub crumbs__brand">· ${esc(p.brand)}</span></nav>
        <h2 class="detail-name">${esc(p.name)}</h2>
        <p class="detail-price"><strong>${formatPrice(p.priceKrw)}</strong>
          <span class="sub small">${formatContent(p.netContent)} · ${formatUnitPrice(p)}</span></p>
        <div class="badges">${veganBadge(p)}${verificationBadge(p)}<span class="small sub" style="align-self:center">확인일 ${esc(p.checkedAt)}</span></div>
      </header>

      <div class="page-pad">${myConditionsBlock(p, lastConditions)}</div>

      <section class="detail-section page-pad" aria-labelledby="sec-allergen">
        <h2 id="sec-allergen">알레르기 정보</h2>
        <div class="a-grid">${allergenTiles}</div>
        <dl class="info-list">
          <dt>혼입 가능</dt><dd>${crossHtml}</dd>
          <dt>기타 표시</dt><dd>${otherHtml}</dd>
        </dl>
        ${p.allergenNote ? `<p class="note-quote">${esc(p.allergenNote)}</p>` : ''}
      </section>

      ${dietSection(p, lastConditions)}

      ${sugarSection(p)}

      <section class="detail-section page-pad" aria-labelledby="sec-nutrition">
        <h2 id="sec-nutrition">영양정보</h2>
        ${nutritionHtml}
      </section>

      <section class="detail-section page-pad" aria-labelledby="sec-vegan">
        <h2 id="sec-vegan">비건 판정</h2>
        <div class="badges">${veganBadge(p)}<span class="small sub" style="align-self:center">근거: ${esc(veganBasisLabel(v.basis))}</span></div>
        <p>${esc(v.reason)}</p>
        ${veganExtra.length ? `<dl class="info-list">${veganExtra.join('')}</dl>` : ''}
      </section>

      <section class="detail-section page-pad" aria-labelledby="sec-ingredients">
        <h2 id="sec-ingredients">원재료${p.ingredients ? ` <span class="small sub">(${p.ingredients.length}개, 포장 표기 순서)</span>` : ''}</h2>
        ${ingredientsHtml}
      </section>

      <section class="detail-section page-pad" aria-labelledby="sec-source">
        <h2 id="sec-source">출처와 검증</h2>
        <dl class="info-list">
          <dt>출처</dt><dd>${p.sources.map((s) => esc(s.name)).join('<br>')}</dd>
          <dt>확인 날짜</dt><dd>${esc(p.checkedAt)}</dd>
          <dt>검증 상태</dt><dd><div class="badges">${verificationBadge(p)}</div>
            <p class="small" style="margin-top:4px">${esc(verificationReason(p))}</p></dd>
        </dl>
        <p class="caption">ⓘ 시연용 가상 데이터입니다. 구매 전 실제 포장 표기를 확인하세요.</p>
      </section>
    </article>

    <div class="action-bar">
      <button type="button" class="btn ${inCompare ? 'btn-outline' : 'btn-secondary'}"
        data-action="compare-toggle" data-id="${p.id}" aria-pressed="${inCompare}">${inCompare ? '비교에서 빼기' : '비교 담기'}</button>
      ${compareCount ? `<a class="btn btn-primary" href="${compareHref}">비교하기 (${compareCount})</a>`
        : '<span class="action-bar__hint small sub">2개 이상 담으면 비교할 수 있어요</span>'}
    </div>`;
}

/* =========================================================================
   6. 상품 비교 — 한눈에 보이도록 막대와 색 표로
   ========================================================================= */

function marker(i) {
  const m = COMPARE_MARK[i];
  return `<span class="mark" style="--mark:${m.color}"><span class="mark__dot" aria-hidden="true"></span>${m.letter}</span>`;
}

/**
 * 막대 그래프 한 묶음. items = [{ i, value, text }]
 * 상품마다 고정 색(A·B·C)을 쓰고, 값은 막대 끝에 글자로 적는다.
 * best = 'low' | 'high' 이면 가장 좋은 쪽에 '가장 적음/많음' 표시를 붙인다.
 */
function barGroup(title, items, { best, unitNote = '' } = {}) {
  const known = items.filter((it) => it.value !== null && it.value !== undefined);
  const max = Math.max(...known.map((it) => it.value), 0);
  let bestIndex = -1;
  if (best && known.length >= 2) {
    const values = known.map((it) => it.value);
    const target = best === 'low' ? Math.min(...values) : Math.max(...values);
    const winners = known.filter((it) => it.value === target);
    if (winners.length === 1) bestIndex = winners[0].i;
  }
  const rows = items.map((it) => {
    if (it.value === null || it.value === undefined) {
      return `<div class="bar-row">${marker(it.i)}<span class="bar-row__unknown">${badge('unknown', ICON.unknown, '확인 불가')}</span></div>`;
    }
    const width = max ? Math.max(1.5, (it.value / max) * 100) : 0;
    const tag = it.i === bestIndex ? `<span class="best-tag">${best === 'low' ? '가장 적음' : '가장 많음'}</span>` : '';
    return `
      <div class="bar-row" title="${esc(`${COMPARE_MARK[it.i].letter}: ${it.text}`)}">
        ${marker(it.i)}
        <span class="bar-row__track"><span class="bar-row__bar" style="width:${it.value ? width : 0}%;--mark:${COMPARE_MARK[it.i].color}"></span></span>
        <span class="bar-row__value num">${esc(it.text)}${tag}</span>
      </div>`;
  }).join('');
  return `<div class="bar-group"><h3>${title}${unitNote ? ` <span class="caption">${unitNote}</span>` : ''}</h3>${rows}</div>`;
}

/** 한 상품이 마지막 검색 조건에 맞는지: 'ok' | 'no' | 'check' */
function fitsConditions(p, c) {
  const checks = [allergenCheck(p, c.exclude), dietCheck(p, c), sugarCheck(p, c)];
  if (checks.includes('excluded')) return 'no';
  if (checks.includes('unknown') || crossContactHits(p, c.exclude).length) return 'check';
  return 'ok';
}

function renderCompare({ products, basis, lastConditions, addHref }) {
  if (!products.length) {
    return `
      <div class="empty-state page-pad">
        <div class="empty-art" aria-hidden="true">${UI_ICON.compare}</div>
        <h2>비교함이 비어 있어요</h2>
        <p class="sub">상품 카드의 [+ 비교]를 누르면 최대 3개까지 나란히 비교할 수 있어요.</p>
        <a class="btn btn-primary" href="${addHref}">상품 담으러 가기</a>
      </div>`;
  }

  const cols = products.length;
  const units = new Set(products.map((p) => p.nutrition.basis.unit));
  const mixedUnits = units.size > 1;
  const unitWord = mixedUnits ? '100g·ml' : `100${[...units][0]}`;

  // ① 상품 머리: 그림 + A/B/C 표시 + 이름 + 가격
  const head = products.map((p, i) => `
    <div class="cmp-col" style="--mark:${COMPARE_MARK[i].color}">
      <button type="button" class="cmp-col__remove" data-action="compare-remove" data-id="${p.id}" aria-label="${esc(p.name)} 비교에서 빼기">${UI_ICON.close}</button>
      <a href="#/product/${p.id}" class="cmp-col__link">
        ${productArt(p, { className: 'art--cmp' })}
        ${marker(i)}
        <span class="cmp-col__name">${esc(p.name)}</span>
        <span class="cmp-col__cat caption">${esc(subcategoryLabel(p.subcategory))}</span>
      </a>
      <span class="cmp-col__price num">${formatPrice(p.priceKrw)}</span>
    </div>`).join('') + (cols < 3 ? `
    <a class="cmp-col cmp-col--add" href="${addHref}"><span class="cmp-add-icon">${UI_ICON.plus}</span><span>상품 추가</span></a>` : '');

  // ② 한눈에 요약: 항목별 1등
  const wins = [];
  const pick = (label, valueFn, dir, fmt) => {
    const list = products.map((p, i) => ({ p, i, v: valueFn(p) })).filter((x) => x.v !== null && x.v !== undefined);
    if (list.length < 2) return;
    const target = dir === 'low' ? Math.min(...list.map((x) => x.v)) : Math.max(...list.map((x) => x.v));
    const top = list.filter((x) => x.v === target);
    if (top.length !== 1) return; // 같으면 표시하지 않는다
    wins.push(`<li>${marker(top[0].i)}<span class="win__label">${label}</span><span class="win__name">${esc(top[0].p.name)}</span><span class="win__value num">${fmt(top[0].v)}</span></li>`);
  };
  if (cols >= 2) {
    const nut = (key) => (p) => (p.nutrition.status === 'confirmed' ? p.nutrition.values[key] : null);
    pick(`${unitWord}당 가장 저렴`, unitPrice, 'low', formatPrice);
    pick('열량 가장 낮음', nut('energyKcal'), 'low', (v) => `${v}kcal`);
    pick('당류 가장 적음', nut('sugarsG'), 'low', (v) => `${v}g`);
    pick('나트륨 가장 적음', nut('sodiumMg'), 'low', (v) => `${v}mg`);
    pick('단백질 가장 많음', nut('proteinG'), 'high', (v) => `${v}g`);
  }

  // ③ 내 조건에 맞는지
  let fitHtml = '';
  if (lastConditions && (lastConditions.exclude.length || lastConditions.diet || lastConditions.sugar.length)) {
    const label = { ok: '조건에 맞음', no: '조건에 안 맞음', check: '확인 필요' };
    const icon = { ok: ICON.check, no: ICON.remove, check: ICON.unknown };
    fitHtml = `
      <section class="cmp-section" aria-labelledby="cmp-fit">
        <h2 id="cmp-fit">내 조건 <span class="caption">${esc(describeConditions({ ...lastConditions, keyword: '', categoryGroup: '', subcategory: '' }))}</span></h2>
        <div class="fit-grid" style="--cols:${cols}">
          ${products.map((p, i) => {
            const fit = fitsConditions(p, lastConditions);
            return `<div class="fit fit--${fit}">${marker(i)}<span class="fit__icon" aria-hidden="true">${icon[fit]}</span><span>${label[fit]}</span></div>`;
          }).join('')}
        </div>
      </section>`;
  }

  // ④ 가격 막대
  const priceBars = barGroup(`${unitWord}당 가격`, products.map((p, i) => ({ i, value: unitPrice(p), text: formatPrice(unitPrice(p)) })), { best: 'low' })
    + barGroup('1개 가격', products.map((p, i) => ({ i, value: p.priceKrw, text: `${formatPrice(p.priceKrw)} · ${formatContent(p.netContent)}` })));

  // ⑤ 영양 막대
  const nutriBars = NUTRIENTS.map((n) => barGroup(n.label, products.map((p, i) => {
    if (p.nutrition.status !== 'confirmed') return { i, value: null };
    const raw = p.nutrition.values[n.key];
    const value = basis === 'pack' ? perPackage(raw, n.unit, p.netContent) : raw;
    return { i, value, text: `${value.toLocaleString('ko-KR')}${n.unit}` };
  }), { best: n.better })).join('');

  // ⑥ 알레르기 색 표
  const cell = (p, key) => {
    const s = p.allergens[key];
    const word = s === 'contains' ? '포함' : s === 'free' ? '없음' : '확인 불가';
    const icon = s === 'contains' ? ICON.contains : s === 'free' ? ICON.check : ICON.unknown;
    const cross = s === 'free' && p.crossContact.includes(key);
    return `<td class="m-cell m-cell--${cross ? 'cross' : s}"><span aria-hidden="true">${cross ? ICON.cross : icon}</span> ${cross ? '혼입 가능' : word}</td>`;
  };
  const matrix = `
    <table class="matrix">
      <caption class="visually-hidden">알레르기 성분별 포함 여부. 상품은 열, 성분은 행입니다.</caption>
      <thead><tr><th scope="col"><span class="visually-hidden">성분</span></th>${products.map((p, i) => `<th scope="col">${marker(i)}</th>`).join('')}</tr></thead>
      <tbody>${ALLERGEN_KEYS.map((key) => `<tr><th scope="row">${esc(allergenLabel(key))}</th>${products.map((p) => cell(p, key)).join('')}</tr>`).join('')}</tbody>
    </table>`;

  const cmpDiet = lastConditions && lastConditions.diet && lastConditions.diet !== 'flexitarian' ? lastConditions.diet : '';
  const cmpPesco = Boolean(lastConditions && lastConditions.pescoOk);
  const rowOf = (label, fn) => `<div class="cmp-row"><h3>${label}</h3><div class="cmp-row__cells" style="--cols:${cols}">${products.map((p, i) => `<div>${marker(i)}${fn(p)}</div>`).join('')}</div></div>`;

  return `
    <div class="cmp-head" style="--cols:${cols < 3 ? cols + 1 : 3}">${head}</div>

    ${mixedUnits ? `<p class="warn-note page-pad"><span aria-hidden="true">${ICON.cross}</span> 음료는 100ml당, 나머지는 100g당 기준이라 영양값을 바로 비교하기 어려워요.</p>` : ''}

    ${cols === 1 ? '<p class="hidden-note page-pad-m">상품을 하나 더 담으면 나란히 비교할 수 있어요.</p>' : ''}

    ${wins.length ? `
      <section class="cmp-section" aria-labelledby="cmp-wins">
        <h2 id="cmp-wins">한눈에 보기</h2>
        <ul class="wins">${wins.join('')}</ul>
      </section>` : ''}

    ${fitHtml}

    <section class="cmp-section" aria-labelledby="cmp-price">
      <h2 id="cmp-price">가격</h2>
      ${priceBars}
    </section>

    <section class="cmp-section" aria-labelledby="cmp-nutri">
      <div class="section-head">
        <h2 id="cmp-nutri">영양</h2>
        <div class="seg" role="group" aria-label="영양 기준">
          <button type="button" data-action="compare-basis" data-value="per100" aria-pressed="${basis !== 'pack'}">${unitWord}당</button>
          <button type="button" data-action="compare-basis" data-value="pack" aria-pressed="${basis === 'pack'}">1개 전체</button>
        </div>
      </div>
      <p class="caption">막대가 짧을수록 적어요. ‘가장 적음/많음’은 열량·당류·나트륨·단백질에만 붙여요.</p>
      ${nutriBars}
    </section>

    <section class="cmp-section" aria-labelledby="cmp-allergen">
      <h2 id="cmp-allergen">알레르기</h2>
      ${matrix}
      <p class="caption" style="margin-top:8px">‘혼입 가능’은 원재료에는 없지만 같은 시설에서 그 성분을 쓰는 제품을 만든다는 뜻이에요.</p>
    </section>

    <section class="cmp-section" aria-labelledby="cmp-more">
      <h2 id="cmp-more">식단 · 당류 · 검증</h2>
      ${rowOf(`식단: ${esc(cmpDiet ? dietShort(cmpDiet) : '비건')}`, (p) => (cmpDiet ? dietBadge(p, cmpDiet, { short: true, pescoOk: cmpPesco }) : veganBadge(p, { short: true })))}
      ${rowOf('식물성 정도', (p) => dietBadge(p, 'flexitarian'))}
      ${rowOf('당류 서비스 분류', (p) => {
        const r = sugarResult(p);
        const hits = SUGAR_KEYS.filter((k) => r[k].status === 'suitable');
        const unknown = SUGAR_KEYS.filter((k) => r[k].status === 'unknown');
        return `<div class="badges">${hits.map((k) => sugarBadge(p, k, { withValue: false })).join('')}
          ${unknown.length ? badge('sugar-unknown', ICON.unknown, `${unknown.map(sugarLabel).join('·')} 판단 불가`) : ''}
          ${!hits.length && !unknown.length ? '<span class="small sub">해당 없음</span>' : ''}</div>`;
      })}
      ${rowOf('감미료', (p) => {
        const r = sugarResult(p);
        if (!p.ingredientDetails) return '<span class="small sub">정보 없음</span>';
        const chips = r.sweeteners.map(sweetenerChip).join('');
        return `<div class="sweet-list">${chips || '<span class="small">없음</span>'}${r.sweetenerProfile === 'mixed' ? `<span class="small sub">설탕과 혼합</span>` : ''}</div>`;
      })}
      ${rowOf('검증 상태', (p) => verificationBadge(p))}
      ${rowOf('확인 날짜', (p) => `<span class="small">${esc(p.checkedAt)}</span>`)}
      <details class="more-details">
        <summary>원재료 펼쳐 보기</summary>
        ${products.map((p, i) => `<p class="small" style="margin-top:8px">${marker(i)} ${p.ingredients ? esc(p.ingredients.join(', ')) : '원재료 정보 확인 불가'}</p>`).join('')}
      </details>
      <p class="caption" style="margin-top:12px">모든 출처는 시연용 가상 정보입니다.</p>
    </section>

    <div class="page-pad" style="margin:8px 0 24px"><button type="button" class="btn btn-outline btn-block" data-action="compare-clear">비교함 비우기</button></div>`;
}

/* =========================================================================
   7. 안내
   ========================================================================= */

/** 식단 유형 × 식품군 표 (색 없이 기호와 글자) */
function dietGuideTable() {
  const cols = [
    ['fruit', '과일'], ['nut_seed', '견과·씨앗'], ['plant_other', '채소·곡물'], ['dairy', '유제품'], ['egg', '달걀'],
    ['fish_seafood', '생선'], ['poultry', '가금류'], ['red_meat', '육류'], ['honey', '꿀'],
  ];
  const mark = (type, g) => {
    if (type === 'flexitarian') return '✓';
    if (type === 'pollo_vegetarian' && g === 'fish_seafood') return '△';
    return DIET_EXCLUDES[type].includes(g) ? '✕' : '✓';
  };
  return `
    <div class="table-scroll">
      <table class="guide-table guide-table--diet">
        <thead><tr><th scope="col">유형</th>${cols.map(([, l]) => `<th scope="col">${l}</th>`).join('')}</tr></thead>
        <tbody>${DIET_GROUPS.map((g) => `
          <tr class="group-row"><th colspan="${cols.length + 1}" scope="rowgroup">${esc(g.label)}</th></tr>
          ${DIET_TYPES.filter((t) => t.group === g.key).map((t) => `<tr><th scope="row">${esc(t.short)}</th>
            ${cols.map(([key]) => { const m = mark(t.key, key); return `<td class="dm dm--${m === '✓' ? 'yes' : m === '✕' ? 'no' : 'opt'}"><span aria-hidden="true">${m}</span><span class="visually-hidden">${m === '✓' ? '먹음' : m === '✕' ? '안 먹음' : '선택'}</span></td>`; }).join('')}</tr>`).join('')}`).join('')}
        </tbody>
      </table>
    </div>`;
}

function renderGuide({ meta, productCount }) {
  return `
    <div class="page-pad guide">
      ${mascotSay('안녕하세요, <strong>브로리</strong>예요! 화면의 표시가 무슨 뜻인지, 상품을 어떤 규칙으로 판정하는지 알려 드릴게요.', { className: 'guide__hello' })}
      <section class="detail-section">
        <h2>정보 표시 방법</h2>
        ${legendHtml()}
      </section>
      <section class="detail-section">
        <h2>알레르기 제외 필터 규칙</h2>
        <ul class="plain-list">
          <li>고른 성분이 <strong>들어 있는</strong> 제품은 결과에서 빠져요.</li>
          <li>그 성분의 <strong>정보가 없는</strong> 제품은 기본으로 숨기고, [보기]를 누르면 함께 보여요.</li>
          <li>같은 시설에서 만드는 제품(<strong>혼입 가능</strong>)은 경고와 함께 보여요.</li>
        </ul>
      </section>
      <section class="detail-section">
        <h2>식단 유형 한눈에 보기</h2>
        ${dietGuideTable()}
        <p class="small">✓ 먹어요 · ✕ 먹지 않아요 · △ 사람마다 달라요(선택) · 　플렉시테리언은 모두 먹되 식물성 위주예요.</p>
        <ul class="plain-list">
          <li><strong>프루테리언</strong>은 과일이 <strong>들어간</strong> 식품이 아니라, 원재료가 모두 과일·견과·씨앗인 식품만 해당해요.</li>
          <li><strong>폴로·플렉시테리언</strong>은 육류(가금류 포함)를 먹는 식단이라 일반적인 채식과 달라요.</li>
          <li>원재료가 없거나 유래가 불분명한 재료(예: 젤화제)가 있으면 <strong>판단 불가</strong>로 표시하고 기본으로 숨겨요.</li>
          <li>비건 표기·인증이 있으면 락토·오보 같은 더 넓은 유형에도 '확인'으로 표시해요.</li>
        </ul>
      </section>
      <section class="detail-section">
        <h2>당류 분류 기준</h2>
        <table class="guide-table">
          <thead><tr><th scope="col">분류</th><th scope="col">무엇을 보나</th><th scope="col">기준</th></tr></thead>
          <tbody>${SUGAR_KEYS.map((key) => `<tr><th scope="row">${esc(sugarLabel(key))}</th><td>${esc(SUGAR_INFO[key].looksAt)}</td>
            <td>${esc(sugarThresholdText(key) ? `당류 ${sugarThresholdText(key)}` : SUGAR_INFO[key].summary)}</td></tr>`).join('')}</tbody>
        </table>
        <ul class="plain-list">
          <li>네 가지는 서로 다른 기준이라, 한 상품이 여러 개에 해당할 수도 있고 하나에만 해당할 수도 있어요.</li>
          <li>무가당이어도 당류가 있을 수 있고, 대체당을 써도 당류가 0이 아닐 수 있어요. 그래서 <strong>당류 수치를 항상 함께</strong> 보여줘요.</li>
          <li>수치는 식품의약품안전처 「식품등의 표시기준」의 당류 '저'·'무' 강조표시 수치를 참고했어요. 현행 고시 원문과 대조하지 못해 <strong>서비스 분류</strong>로 표시하며, 상품이 그 표현을 법적으로 쓸 수 있다는 뜻은 아니에요.</li>
          <li>포장에 적힌 "무가당" 같은 표현은 '포장 표기'로 따로 보여주고, 확인했는지(검증 상태)도 따로 적어요.</li>
          <li>이 서비스는 질환별 식단 지도를 하지 않아요.</li>
        </ul>
      </section>
      <section class="detail-section">
        <h2>데이터에 대해</h2>
        <p>${esc(meta.disclaimer)}</p>
        <p class="small sub" style="margin-top:8px">상품 ${productCount}개 · ${esc(meta.nutritionBasisRule)}</p>
      </section>
    </div>`;
}


/* =========================================================================
   9. 내 식단 기준 (#/profile) — 1단계 식단 유형, 2단계 피할 알레르기 (09 문서 12장)
   ========================================================================= */

function levelDots(n) {
  return `<span class="dots" aria-label="가리는 정도 5단계 중 ${n}">${'<i class="on"></i>'.repeat(n)}${'<i></i>'.repeat(5 - n)}</span>`;
}

function renderProfile({ draft, step, saved }) {
  const progress = `<div class="onb__progress" role="progressbar" aria-label="진행" aria-valuemin="1" aria-valuemax="2" aria-valuenow="${step}"><span style="width:${step === 1 ? 50 : 100}%"></span></div>`;
  const note = `<p class="caption onb__note">고른 기준은 <strong>이 기기(브라우저)에만</strong> 저장돼요. 서버로 보내지 않아요.
    ${saved ? '<button type="button" class="btn-text" data-action="profile-clear">저장한 기준 지우기</button>' : ''}</p>`;
  if (step === 1) {
    const card = (key, name, desc, icon, level) => {
      const on = draft.diet === key;
      return `
        <button type="button" class="diet-card ${on ? 'is-on' : ''}" role="radio" aria-checked="${on}" data-action="profile-diet" data-value="${key}">
          <span class="diet-card__icon">${UI_ICON[icon]}</span>
          <span class="diet-card__text"><strong>${esc(name)}</strong><small>${esc(desc)}</small></span>
          ${level === null ? '' : levelDots(level)}
        </button>`;
    };
    return `
      <div class="onb">
        ${progress}
        ${mascotSay('안녕하세요, <strong>브로리</strong>예요!<br>평소 어떤 기준으로 드세요?', { size: 72 })}
        <p class="caption onb__legend">점은 <strong>가리는 음식이 얼마나 많은지</strong>를 뜻해요. 좋고 나쁨이 아니에요.</p>
        <div class="diet-cards" role="radiogroup" aria-label="식단 기준 (하나 선택)">
          ${DIET_KEYS.map((key) => card(key, dietShort(key), DIET_CARD[key].desc, DIET_CARD[key].icon, DIET_CARD[key].level)).join('')}
          ${card('', '특별한 기준 없어요', '식단은 고르지 않고 알레르기만 정해요', 'none', null)}
        </div>
        <a class="small more-link" href="#/guide">식단 유형 자세히 보기 ›</a>
        ${note}
      </div>
      <div class="action-bar"><button type="button" class="btn btn-primary" data-action="profile-next">다음 · 알레르기 고르기</button></div>`;
  }
  return `
    <div class="onb">
      ${progress}
      ${mascotSay('피해야 하는 <strong>알레르기 성분</strong>이 있나요?<br>여러 개 고를 수 있어요. 없으면 그냥 저장하세요.')}
      <div class="allergen-tiles">
        ${ALLERGEN_KEYS.map((key) => {
          const on = draft.exclude.includes(key);
          return `<button type="button" class="allergen-tile ${on ? 'is-on' : ''}" data-al="${key}" aria-pressed="${on}" data-action="profile-allergen" data-value="${key}">
            <span class="allergen-tile__icon">${on ? slashedIcon(key, 28) : allergenIcon(key, 28)}</span>
            <strong>${esc(allergenLabel(key))}</strong>
            <small>${on ? `${ICON.check} 제외 중` : '탭해서 제외'}</small>
          </button>`;
        }).join('')}
      </div>
      <div class="onb__summary">
        <p class="small onb__summary-title"><strong>적용될 조건 ${profileItems(draft).length}개</strong></p>
        <div class="my-std__chips">${profileItems(draft).length ? profileChips(draft) : '<span class="small sub">아직 고른 것이 없어요</span>'}</div>
      </div>
      ${note}
    </div>
    <div class="action-bar">
      <button type="button" class="btn btn-outline" data-action="profile-back">이전</button>
      <button type="button" class="btn btn-primary" data-action="profile-save">저장하기</button>
    </div>`;
}

/* =========================================================================
   10. 성분표 확인 (#/scan) — 라벨 사진 + 원재료명 글을 규칙으로 확인 (09 문서 12장)
   사진 속 글자를 자동으로 읽지 않는다 (OCR 없음). 화면에 그렇게 밝힌다.
   ========================================================================= */

function highlightLabel(result) {
  let html = '';
  let at = 0;
  for (const h of result.hits) {
    html += esc(result.text.slice(at, h.start));
    const what = h.allergen ? allergenLabel(h.allergen) : FOOD_GROUP_LABEL[h.group];
    const kind = h.kind === 'cross' ? 'cross' : h.allergen ? 'contains' : 'animal';
    html += `<mark class="lmark lmark--${kind}" ${h.allergen ? `data-al="${h.allergen}"` : ''} title="${esc(what)}${h.kind === 'cross' ? ' (같은 시설 · 혼입 가능)' : ''}">${esc(h.word)}</mark>`;
    at = h.end;
  }
  return html + esc(result.text.slice(at));
}

function labelResultHtml(result, profile) {
  const words = [...new Set(result.hits.map((h) => h.word))];
  const check = hasProfile(profile) ? labelProfileCheck(result, profile) : null;
  const state = check ? { match: 'ok', caution: 'warn', mismatch: 'no' }[check.verdict] : null;
  const mood = !check ? (words.length ? 'warn' : 'think') : state === 'ok' ? 'happy' : 'warn';
  const chips = [
    ...Object.entries(result.allergens).map(([key, kind]) => (kind === 'contains'
      ? `<span class="me-chip me-chip--al is-selected" data-al="${key}">${allergenIcon(key, 16)}<span>${esc(allergenLabel(key))} 함유</span></span>`
      : `<span class="me-chip me-chip--al" data-al="${key}">${STATUS_ICON.warn}<span>${esc(allergenLabel(key))} 교차</span></span>`)),
    ...result.groups.filter((g) => !['dairy', 'egg'].includes(g) && !(g === 'fish_seafood' && result.allergens.crustacean))
      .map((g) => `<span class="me-chip me-chip--animal">${STATUS_ICON.no}<span>${esc(FOOD_GROUP_LABEL[g])} 들어 있음</span></span>`),
  ].join('');
  const rowState = { ok: 'ok', bad: 'no', warn: 'warn', unsure: 'warn' };
  const rowText = { ok: '표기상 괜찮아요', no: '맞지 않아요', warn: '확인이 필요해요' };
  const row = (labelHtml, st, note) => `<li class="vrow">${labelHtml}<span class="vrow__state vrow__state--${st}">${STATUS_ICON[st]}<span>${rowText[st]}${note ? ` <small>${esc(note)}</small>` : ''}</span></span></li>`;
  const dietRows = DIET_KEYS.map((key) => {
    const d = labelDietVerdict(result, key);
    const st = rowState[d.verdict];
    const note = d.verdict === 'bad' ? d.groups.map((g) => FOOD_GROUP_LABEL[g]).join('·') : d.verdict === 'unsure' ? '단어표로 가릴 수 없음' : '';
    return row(includeChip(key), st, note);
  }).join('');
  const myRows = check ? check.items.map((i, n) => {
    const chip = profile.diet && n === 0 ? includeChip(profile.diet) : excludeChip(profile.exclude[profile.diet ? n - 1 : n]);
    return row(chip, rowState[i.state], i.state === 'ok' ? '' : i.note);
  }).join('') : '';
  const altConditions = hasProfile(profile) ? profileConditions(profile)
    : normalizeConditions({ ...emptyConditions(), exclude: ALLERGEN_KEYS.filter((k) => result.allergens[k] === 'contains') });
  const today = new Date();

  return `
    <section class="label-result me-sheet" aria-labelledby="label-result-title" id="label-result" tabindex="-1">
      <div class="me-sheet__grip" aria-hidden="true"></div>
      <div class="label-result__head">
        ${mascot(44, mood)}
        <div><h2 id="label-result-title">${words.length ? `성분 ${words.length}개를 찾았어요` : '단어표에서 걸리는 성분을 찾지 못했어요'}</h2>
        <p class="caption">근거: 입력한 원재료명 · ${today.getMonth() + 1}/${today.getDate()} 확인 · <span class="rule-badge">규칙 기반</span></p></div>
      </div>
      ${check ? statusBadge(state, verdictText(state, check.okCount, check.total)) : ''}
      ${chips ? `<div class="lchips">${chips}</div>` : ''}
      <p class="label-text">${highlightLabel(result)}</p>
      ${check ? `<h3 class="mini-title">내 기준으로 보면</h3><ul class="vlist">${myRows}</ul>`
        : `<p class="small sub">내 기준을 정하면 조건마다 맞는지 보여 드려요. <a href="#/profile">기준 정하기 ›</a></p>`}
      <h3 class="mini-title">식단 기준별로 보면</h3>
      <ul class="vlist">${dietRows}</ul>
      <p class="caption">단어표에 있는 원재료만 확인해요. 같은 시설 제조·표기 누락은 "주의"로 보여요. 결과는 표기 기준이며, 최종 확인은 포장 라벨에서 해 주세요.</p>
      <a class="btn btn-primary btn-block" href="${searchHash(altConditions)}">조건 맞는 대안 보기</a>
    </section>`;
}

function renderScan({ scan, profile }) {
  const corners = ['tl', 'tr', 'bl', 'br'].map((c) => `<span class="scan-cam__corner scan-cam__corner--${c}" aria-hidden="true"></span>`).join('');
  return `
    <h1 class="visually-hidden">성분표 확인</h1>
    <div class="scan-cam">
      ${scan.photo ? `<img class="scan-cam__photo" src="${esc(scan.photo)}" alt="고른 라벨 사진">` : ''}
      ${corners}
      ${scan.photo ? '' : '<p class="scan-cam__hint">라벨의 <strong>원재료명</strong> 부분이<br>네모 안에 들어오게 찍어 주세요</p>'}
      <label class="scan-cam__btn">${UI_ICON.camera}<span>${scan.photo ? '다시 찍기' : '사진 찍기 · 고르기'}</span>
        <input type="file" accept="image/*" capture="environment" class="visually-hidden" data-action="scan-photo">
      </label>
    </div>
    <div class="page-pad scan-body">
      ${mascotSay(`사진 속 글자를 자동으로 읽는 기능은 <strong>아직 준비 중</strong>이에요.
        사진을 보면서 <strong>원재료명을 아래에 적어</strong> 주시면, 정해진 단어 규칙으로 성분을 찾아 드려요.
        <span class="rule-badge">규칙 기반</span>`, { size: 44, mood: 'think' })}
      <form class="label-form" data-form="label">
        <label class="label-form__label" for="label-text">원재료명</label>
        <textarea id="label-text" name="t" rows="4" placeholder="예: 밀가루(밀), 설탕, 전지분유, 땅콩 사용 제품과 같은 제조시설에서 제조">${esc(scan.text)}</textarea>
        <div class="label-form__actions">
          <button type="button" class="btn btn-outline" data-action="label-sample">예시 라벨 넣기</button>
          <button type="submit" class="btn btn-primary">성분 확인</button>
        </div>
      </form>
      ${scan.result ? labelResultHtml(scan.result, profile) : ''}
    </div>`;
}
