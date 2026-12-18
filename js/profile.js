/* =========================================================================
   profile.js — 내 식단 기준 (식단 유형 하나 + 피할 알레르기 성분)
   - 이 기기(브라우저)의 localStorage에만 저장한다. 서버로 보내지 않는다.
   - 홈 "내 기준", 새 대화의 시작 조건, 성분표 확인의 판정에 쓴다.
   ========================================================================= */

const PROFILE_STORAGE_KEY = 'greating.profile.v1';

// 식단 고르기 카드의 짧은 설명과 엄격한 정도(점 5개 중). 점은 "얼마나 많이 가리는지"를 뜻하고 좋고 나쁨이 아니다
const DIET_CARD = {
  fruitarian: { desc: '과일·견과·씨앗만 먹어요', level: 5, icon: 'leaf' },
  vegan: { desc: '동물성 원료를 전혀 먹지 않아요', level: 5, icon: 'leaf' },
  lacto_vegetarian: { desc: '유제품만 먹어요', level: 4, icon: 'sprout' },
  ovo_vegetarian: { desc: '달걀만 먹어요', level: 4, icon: 'sprout' },
  lacto_ovo_vegetarian: { desc: '유제품·달걀을 먹어요', level: 3, icon: 'sprout' },
  pesco_vegetarian: { desc: '생선·해산물까지 먹어요', level: 2, icon: 'sprout' },
  pollo_vegetarian: { desc: '닭 같은 가금류까지 먹어요', level: 2, icon: 'bowl' },
  flexitarian: { desc: '주로 식물성, 가끔 동물성도 먹어요', level: 1, icon: 'bowl' },
};

function emptyProfile() {
  return { diet: '', exclude: [] };
}

function cleanProfile(p) {
  const diet = p && DIET_KEYS.includes(p.diet) ? p.diet : '';
  const exclude = ALLERGEN_KEYS.filter((k) => p && Array.isArray(p.exclude) && p.exclude.includes(k));
  return { diet, exclude };
}

/** 저장된 기준. 없으면 null */
function loadProfile() {
  try {
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!raw) return null;
    const p = cleanProfile(JSON.parse(raw));
    return hasProfile(p) ? p : null;
  } catch (error) {
    return null;
  }
}

function saveProfile(p) {
  try {
    const clean = cleanProfile(p);
    if (hasProfile(clean)) localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(clean));
    else localStorage.removeItem(PROFILE_STORAGE_KEY);
  } catch (error) {
    // 저장이 막힌 브라우저: 이번 방문 동안만 쓴다
  }
}

function clearProfile() {
  try { localStorage.removeItem(PROFILE_STORAGE_KEY); } catch (error) { /* 무시 */ }
}

function hasProfile(p) {
  return Boolean(p && (p.diet || p.exclude.length));
}

/** 기준 → 검색 조건 */
function profileConditions(p) {
  return normalizeConditions({ ...emptyConditions(), diet: p ? p.diet : '', exclude: p ? [...p.exclude] : [] });
}

/** 기준을 칩으로 보여줄 이름표 */
function profileItems(p) {
  if (!p) return [];
  const items = [];
  if (p.diet) items.push({ type: 'diet', key: p.diet, label: dietShort(p.diet) });
  for (const key of p.exclude) items.push({ type: 'allergen', key, label: `${allergenLabel(key)} 없음` });
  return items;
}
