/* =========================================================================
   data.js — 데이터 읽기와 코드 → 한글 이름 변환
   - 데이터를 읽는 곳은 이 파일의 loadData() 하나뿐이다 (01 문서 6.4).
   - 나중에 공식 API나 공공데이터로 바꿀 때는 DATA_URL과 loadData()만 고치고,
     받은 데이터를 docs/05_database_design.md 구조로 바꿔서 돌려주면 된다.
   ========================================================================= */

const DATA_URL = 'data/products.json';

// 필터 대상 알레르기 8개 (05 문서 3.4). 화면에 보여주는 순서도 이 순서를 따른다.
const ALLERGEN_KEYS = ['milk', 'egg', 'soy', 'wheat', 'peanut', 'tree_nuts', 'buckwheat', 'crustacean'];

// 영양정보 6개 항목과 단위 (05 문서 3.5)
//  dv     : 1일 영양성분 기준치 (식품 표시 기준의 성인 기준값) — 상세 화면 막대에 쓴다
//  better : 비교 화면에서 '좋은 쪽' 표시 — 'low' = 적을수록, 'high' = 많을수록, 없으면 표시 안 함
const NUTRIENTS = [
  { key: 'energyKcal', label: '열량', unit: 'kcal', dv: 2000, better: 'low' },
  { key: 'carbohydrateG', label: '탄수화물', unit: 'g', dv: 324 },
  { key: 'sugarsG', label: '당류', unit: 'g', indent: true, dv: 100, better: 'low' },
  { key: 'proteinG', label: '단백질', unit: 'g', dv: 55, better: 'high' },
  { key: 'fatG', label: '지방', unit: 'g', dv: 54 },
  { key: 'sodiumMg', label: '나트륨', unit: 'mg', dv: 2000, better: 'low' },
];

// loadData()가 읽어 온 코드표(products.json의 codes)를 보관한다.
let CODES = null;
// loadData()가 읽어 온 meta (당류 분류 기준 meta.sugarCriteria 등)
let META = null;

/**
 * 상품 데이터를 읽어 온다.
 * @returns {Promise<{meta:object, codes:object, products:object[]}>}
 */
async function loadData() {
  const response = await fetch(DATA_URL);
  if (!response.ok) {
    throw new Error(`데이터 파일을 읽지 못했어요 (${response.status})`);
  }
  const data = await response.json();
  CODES = data.codes;
  META = data.meta;
  return data;
}

/* ---------- 코드 → 화면용 한글 이름 ---------- */

/* ---------- 카테고리 (대분류 → 중분류, 05 문서 11장) ----------
   상품에는 중분류 ID(subcategory)만 있다. 대분류는 코드표의 group 값으로 찾는다.
   ID 문자열의 점(.)을 잘라 대분류를 알아내지 않는다. */

/** 대분류 ID 목록 (화면 순서) */
function categoryGroupKeys() {
  if (!CODES) return [];
  return Object.keys(CODES.categoryGroups).sort((a, b) => CODES.categoryGroups[a].order - CODES.categoryGroups[b].order);
}

/** 대분류에 속한 중분류 ID 목록 (화면 순서) */
function subcategoryKeys(group) {
  if (!CODES) return [];
  return Object.keys(CODES.subcategories)
    .filter((id) => CODES.subcategories[id].group === group)
    .sort((a, b) => CODES.subcategories[a].order - CODES.subcategories[b].order);
}

function isCategoryGroup(id) {
  return Boolean(CODES && id && Object.prototype.hasOwnProperty.call(CODES.categoryGroups, id));
}

function isSubcategory(id) {
  return Boolean(CODES && id && Object.prototype.hasOwnProperty.call(CODES.subcategories, id));
}

/** 중분류 ID → 대분류 ID */
function groupOfSub(subId) {
  return isSubcategory(subId) ? CODES.subcategories[subId].group : '';
}

/** 상품 → 대분류 ID */
function productGroup(product) {
  return groupOfSub(product.subcategory);
}

function categoryGroupLabel(id) {
  return isCategoryGroup(id) ? CODES.categoryGroups[id].name : id;
}

function subcategoryLabel(id) {
  return isSubcategory(id) ? CODES.subcategories[id].name : id;
}

/** 상품의 카테고리 경로 글 ("과자·간식 › 초콜릿") */
function productCategoryPath(product) {
  return `${categoryGroupLabel(productGroup(product))} › ${subcategoryLabel(product.subcategory)}`;
}

/**
 * 예전 카테고리 코드(스키마 1.2까지의 cat=snack 등) → 새 대분류·중분류.
 * 대응하는 것이 없으면 { group: '', sub: '' }.
 */
function legacyCategory(code) {
  const entry = CODES && CODES.legacyCategoryMap && Object.prototype.hasOwnProperty.call(CODES.legacyCategoryMap, code)
    ? CODES.legacyCategoryMap[code] : null;
  if (!entry) return { group: '', sub: '' };
  return { group: entry.group || '', sub: entry.sub || '' };
}

function allergenLabel(code) {
  return (CODES && CODES.allergens[code]) || code;
}

function sourceTypeLabel(code) {
  return (CODES && CODES.sourceType[code]) || code;
}

function veganBasisLabel(code) {
  return (CODES && CODES.veganBasis[code]) || code;
}

/* ---------- 숫자 표시 ---------- */

function formatPrice(won) {
  return `${won.toLocaleString('ko-KR')}원`;
}

function formatContent(netContent) {
  return `${netContent.amount.toLocaleString('ko-KR')}${netContent.unit}`;
}

/**
 * 100g(ml)당 값을 상품 1개 기준으로 환산한다. 참고용 값이다.
 * 열량·나트륨은 정수, 나머지(g)는 소수점 한 자리까지.
 */
function perPackage(value, unit, netContent) {
  if (value === null || value === undefined) return null;
  const raw = (value * netContent.amount) / 100;
  if (unit === 'kcal' || unit === 'mg') return Math.round(raw);
  return Math.round(raw * 10) / 10;
}

/** 다른 파일에서 HTML 문자열을 만들 때, 데이터 속 글자를 안전하게 넣기 위한 함수 */
function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
