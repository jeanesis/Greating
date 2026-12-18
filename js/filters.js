/* =========================================================================
   filters.js — 검색 조건과 필터 규칙
   - 규칙은 docs/05_database_design.md 5장을 그대로 따른다.
   - 화면(HTML)과 상관없는 순수한 계산만 둔다. 그래서 따로 시험하기 쉽다.
   ========================================================================= */

/**
 * 검색 조건 하나의 모양
 *  keyword     : 상품명·브랜드·원재료에서 찾을 글자 (띄어쓰기로 여러 개)
 *  categoryGroup : 대분류 ID, '' = 전체 (05 문서 11장)
 *  subcategory   : 중분류 ID, '' = 대분류 전체. 있으면 반드시 categoryGroup의 중분류다
 *  diet        : 식단 유형 코드 (diet.js DIET_KEYS), '' = 전체. 하나만 고른다 (05 문서 10.6)
 *  dietConf    : 식단 유형이 '확인'(인증·표기)인 상품만
 *  pescoOk     : 폴로를 골랐을 때 생선·해산물도 허용
 *  sugar       : 당류·감미료 분류 코드 목록 (low, no_added, zero, sweetener_only). 모두 만족 (AND)
 *  exclude     : 제외할 알레르기 코드 목록
 *  showUnknown : 선택한 성분의 정보가 '확인 불가'인 제품도 보기
 *  dietUnknown : 식단 '판단 불가' 제품도 보기
 *  sugarUnknown: 당류 '판단 불가' 제품도 보기
 */
function emptyConditions() {
  return {
    keyword: '',
    categoryGroup: '',
    subcategory: '',
    diet: '',
    dietConf: false,
    pescoOk: false,
    sugar: [],
    exclude: [],
    showUnknown: false,
    dietUnknown: false,
    sugarUnknown: false,
    sort: 'recommend',
  };
}

/** 정렬 방법 (value 값 → 화면 이름). 영양정보가 없는 상품은 영양 정렬에서 맨 뒤로 간다. */
const SORTS = {
  recommend: '추천순',
  price: '낮은 가격순',
  unit: '100g·ml당 가격순',
  kcal: '열량 낮은순',
  sugar: '당류 낮은순',
  sodium: '나트륨 낮은순',
  protein: '단백질 높은순',
};

/** 100g(또는 100ml)당 가격. 크기가 다른 상품의 가격을 비교할 때 쓴다. */
function unitPrice(product) {
  return Math.round((product.priceKrw / product.netContent.amount) * 100);
}

function sortProducts(list, sort) {
  const nutri = (key, dir) => (a, b) => {
    const va = a.nutrition.values[key];
    const vb = b.nutrition.values[key];
    if (va === null && vb === null) return 0;
    if (va === null) return 1;
    if (vb === null) return -1;
    return dir * (va - vb);
  };
  const compare = {
    price: (a, b) => a.priceKrw - b.priceKrw,
    unit: (a, b) => unitPrice(a) - unitPrice(b),
    kcal: nutri('energyKcal', 1),
    sugar: nutri('sugarsG', 1),
    sodium: nutri('sodiumMg', 1),
    protein: nutri('proteinG', -1),
  }[sort];
  return compare ? [...list].sort(compare) : list; // sort()는 같은 값이면 원래 순서를 지킨다
}

/** 플렉시테리언 추천순: 식물성 정도가 높은 상품을 먼저 (05 문서 10.3.4) */
function sortByPlantLevel(list) {
  return [...list].sort((a, b) => PLANT_LEVELS[plantLevel(a)].rank - PLANT_LEVELS[plantLevel(b)].rank);
}

/** 서로 맞지 않는 선택을 정리한다 (예: 폴로가 아닌데 생선 허용, 성분을 안 골랐는데 미확인 보기) */
function normalizeConditions(c) {
  normalizeCategory(c);
  if (!DIET_KEYS.includes(c.diet)) c.diet = '';
  if (!c.diet || c.diet === 'flexitarian') { c.dietConf = false; c.dietUnknown = false; }
  if (c.diet !== 'pollo_vegetarian') c.pescoOk = false;
  c.sugar = SUGAR_KEYS.filter((k) => c.sugar.includes(k));
  if (!c.sugar.length) c.sugarUnknown = false;
  if (!c.exclude.length) c.showUnknown = false;
  return c;
}

/**
 * 카테고리 조건 정리: 중분류만 있으면 대분류를 채우고, 대분류와 맞지 않는 중분류는 버린다.
 * 다른 조건(식단·당류·알레르기)은 건드리지 않는다.
 */
function normalizeCategory(c) {
  if (!isSubcategory(c.subcategory)) c.subcategory = '';
  if (!isCategoryGroup(c.categoryGroup)) c.categoryGroup = '';
  if (c.subcategory && !c.categoryGroup) c.categoryGroup = groupOfSub(c.subcategory);
  if (c.subcategory && groupOfSub(c.subcategory) !== c.categoryGroup) c.subcategory = '';
  return c;
}

/** 지금 조건에서 카테고리만 바꾼 새 조건 (나머지 조건은 그대로 둔다, 01 문서 11장 F4 보충) */
function withCategory(c, group, sub = '') {
  return normalizeCategory({ ...c, exclude: [...c.exclude], sugar: [...c.sugar], categoryGroup: group || '', subcategory: sub || '' });
}

/** 상품이 카테고리 조건에 맞는가 */
function matchesCategory(product, c) {
  if (c.subcategory) return product.subcategory === c.subcategory;
  if (c.categoryGroup) return productGroup(product) === c.categoryGroup;
  return true;
}

function hasAnyFilter(c) {
  return Boolean(c.keyword || c.categoryGroup || c.diet || c.sugar.length || c.exclude.length);
}

/* ---------- 조건 ↔ 주소(#/search?...) 변환 ---------- */

/** 주소의 ? 뒷부분 → 검색 조건 */
function conditionsFromParams(params) {
  const c = emptyConditions();
  c.keyword = (params.get('q') || '').trim();
  // 카테고리: cat=대분류, sub=중분류. 예전 코드(cat=snack 등)는 새 분류로 바꿔 읽는다
  const cat = params.get('cat') || '';
  const sub = params.get('sub') || '';
  if (isCategoryGroup(cat)) {
    c.categoryGroup = cat;
    c.subcategory = sub;
  } else if (cat) {
    const legacy = legacyCategory(cat);
    c.categoryGroup = legacy.group;
    c.subcategory = legacy.sub;
  } else {
    c.subcategory = sub;
  }
  normalizeCategory(c);
  const diet = params.get('diet');
  if (DIET_KEYS.includes(diet)) c.diet = diet;
  // 예전 주소 호환: vegan=vegan → diet=vegan, vegan=confirmed → diet=vegan&dietConf=1
  const vegan = params.get('vegan');
  if (!c.diet && (vegan === 'vegan' || vegan === 'confirmed')) c.diet = 'vegan';
  c.dietConf = Boolean(c.diet) && c.diet !== 'flexitarian' && (params.get('dietConf') === '1' || vegan === 'confirmed');
  c.pescoOk = c.diet === 'pollo_vegetarian' && params.get('pescoOk') === '1';
  c.dietUnknown = Boolean(c.diet) && c.diet !== 'flexitarian' && params.get('dietUnknown') === '1';
  const sugar = (params.get('sugar') || '').split(',');
  c.sugar = SUGAR_KEYS.filter((key) => sugar.includes(key));
  c.sugarUnknown = c.sugar.length > 0 && params.get('sugarUnknown') === '1';
  c.exclude = (params.get('ex') || '')
    .split(',')
    .filter((key) => ALLERGEN_KEYS.includes(key));
  // 순서를 ALLERGEN_KEYS 순서로 맞춘다 (같은 조건이면 같은 주소가 되도록)
  c.exclude = ALLERGEN_KEYS.filter((key) => c.exclude.includes(key));
  c.showUnknown = params.get('unknown') === '1' && c.exclude.length > 0;
  const sort = params.get('sort');
  c.sort = SORTS[sort] ? sort : 'recommend';
  return c;
}

/**
 * 검색 조건 → 주소 문자열 (#/search?...)
 * extra.said : 문장 검색의 원래 문장, extra.miss : 이해하지 못한 말
 */
function searchHash(c, extra = {}) {
  const params = new URLSearchParams();
  if (c.keyword) params.set('q', c.keyword);
  if (c.categoryGroup) params.set('cat', c.categoryGroup);
  if (c.categoryGroup && c.subcategory) params.set('sub', c.subcategory);
  if (c.diet) params.set('diet', c.diet);
  if (c.diet && c.dietConf && c.diet !== 'flexitarian') params.set('dietConf', '1');
  if (c.diet === 'pollo_vegetarian' && c.pescoOk) params.set('pescoOk', '1');
  if (c.diet && c.dietUnknown && c.diet !== 'flexitarian') params.set('dietUnknown', '1');
  if (c.sugar.length) params.set('sugar', SUGAR_KEYS.filter((k) => c.sugar.includes(k)).join(','));
  if (c.sugar.length && c.sugarUnknown) params.set('sugarUnknown', '1');
  if (c.exclude.length) params.set('ex', c.exclude.join(','));
  if (c.showUnknown && c.exclude.length) params.set('unknown', '1');
  if (c.sort && c.sort !== 'recommend') params.set('sort', c.sort);
  if (extra.said) params.set('said', extra.said);
  if (extra.miss && extra.miss.length) params.set('miss', extra.miss.join(' '));
  const query = params.toString();
  return query ? `#/search?${query}` : '#/search';
}

/* ---------- 상품 하나가 조건에 맞는지 ---------- */

function normalize(text) {
  return String(text).replace(/\s+/g, '').toLowerCase();
}

/** 키워드: 상품명·브랜드·원재료(05 문서 5.4). 여러 단어면 모든 단어가 어딘가에 있어야 한다. */
function matchesKeyword(product, keyword) {
  if (!keyword) return true;
  const fields = [product.name, product.brand, ...(product.ingredients || [])].map(normalize);
  return keyword
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => fields.some((field) => field.includes(normalize(word))));
}

/**
 * 식단 유형 필터 (05 문서 10.6)
 * @returns 'ok' | 'excluded' | 'unknown'(판단 불가 → 기본으로 숨김)
 */
function dietCheck(product, c) {
  if (!c.diet || c.diet === 'flexitarian') return 'ok';
  const r = dietResult(product, c.diet, c.pescoOk);
  if (r.status === 'not_suitable') return 'excluded';
  if (r.status === 'unknown') return 'unknown';
  if (c.dietConf && r.verification !== 'confirmed') return 'excluded';
  return 'ok';
}

/**
 * 당류·감미료 필터 (05 문서 10.6). 고른 분류를 모두 만족해야 한다.
 * @returns 'ok' | 'excluded' | 'unknown'
 */
function sugarCheck(product, c) {
  if (!c.sugar.length) return 'ok';
  const r = sugarResult(product);
  let unknown = false;
  for (const key of c.sugar) {
    if (r[key].status === 'not_suitable') return 'excluded';
    if (r[key].status === 'unknown') unknown = true;
  }
  return unknown ? 'unknown' : 'ok';
}

/**
 * 알레르기 제외 필터 (05 문서 5.1)
 * @returns 'excluded' — 하나라도 '포함' → 항상 제외
 *          'unknown'  — '포함'은 없고 하나라도 '정보 확인 불가' → 기본으로 숨김
 *          'ok'       — 고른 성분이 모두 '미포함 (확인)'
 */
function allergenCheck(product, exclude) {
  let hasUnknown = false;
  for (const key of exclude) {
    const status = product.allergens[key];
    if (status === 'contains') return 'excluded';
    if (status === 'unknown') hasUnknown = true;
  }
  return hasUnknown ? 'unknown' : 'ok';
}

/** 고른 성분 중 '같은 시설 제조(혼입 가능)' 안내가 있는 성분 → 경고와 함께 표시 (확정 규칙) */
function crossContactHits(product, exclude) {
  return exclude.filter((key) => product.crossContact.includes(key));
}

/* ---------- 검색 ---------- */

/**
 * 조건에 맞는 상품을 찾는다. 조건은 모두 AND로 묶는다 (05 문서 5.3, 10.6).
 * 정보가 없어 판단할 수 없는 상품은 이유별로 기본 숨김 → 보기를 켜면 맨 뒤에 붙인다.
 * @returns {{ products: object[], unknownCount: number, hiddenCount: number,
 *            hidden: {allergen:number, diet:number, sugar:number}, unknown: {allergen:number, diet:number, sugar:number} }}
 *   unknownCount : 알레르기 정보가 확인 불가인 상품 수 (예전과 같은 뜻)
 *   hiddenCount  : 지금 실제로 숨긴 상품 수 (이유가 여러 개여도 한 번만 센다)
 *   hidden       : 지금 숨긴 상품을 이유별로 센 수 (한 상품이 두 이유에 모두 들어갈 수 있다)
 *   unknown      : 이유별로 판단 불가인 상품 수 (보기를 켰어도 센다)
 */
function searchProducts(allProducts, c) {
  const confirmed = [];
  const shownUnknown = [];
  const hidden = { allergen: 0, diet: 0, sugar: 0 };
  const unknownBy = { allergen: 0, diet: 0, sugar: 0 };
  let hiddenCount = 0;

  for (const product of allProducts) {
    if (!matchesKeyword(product, c.keyword)) continue;
    if (!matchesCategory(product, c)) continue;
    const checks = {
      allergen: allergenCheck(product, c.exclude),
      diet: dietCheck(product, c),
      sugar: sugarCheck(product, c),
    };
    if (Object.values(checks).includes('excluded')) continue;

    const show = { allergen: c.showUnknown, diet: c.dietUnknown, sugar: c.sugarUnknown };
    const reasons = Object.keys(checks).filter((k) => checks[k] === 'unknown');
    if (!reasons.length) {
      confirmed.push(product);
      continue;
    }
    reasons.forEach((k) => { unknownBy[k] += 1; });
    const blocking = reasons.filter((k) => !show[k]);
    if (blocking.length) {
      blocking.forEach((k) => { hidden[k] += 1; });
      hiddenCount += 1;
    } else {
      shownUnknown.push(product);
    }
  }

  const order = (list) => {
    if (c.diet === 'flexitarian' && c.sort === 'recommend') return sortByPlantLevel(list);
    return sortProducts(list, c.sort);
  };
  return {
    products: order(confirmed).concat(order(shownUnknown)),
    unknownCount: unknownBy.allergen,
    hiddenCount,
    hidden,
    unknown: unknownBy,
  };
}

/* ---------- 상세·비교 화면에서 쓰는 판단 ---------- */

function allAllergensUnknown(product) {
  return ALLERGEN_KEYS.every((key) => product.allergens[key] === 'unknown');
}

function someAllergensUnknown(product) {
  return ALLERGEN_KEYS.some((key) => product.allergens[key] === 'unknown');
}

/**
 * 혼입 가능·기타 알레르기 목록이 비어 있을 때, '없음'이라고 말해도 되는지.
 * 8개 성분 중 하나라도 확인 불가면 표시 정보 자체가 불완전하므로 '확인 불가'로 본다.
 * (09 문서 S4 비교 표 규칙)
 */
function canSayNone(product) {
  return !someAllergensUnknown(product);
}

/** 검증 상태의 이유를 한 문장으로 (09 문서 S3 ⑧) */
function verificationReason(product) {
  if (product.verificationStatus === 'verified') {
    return '원재료·알레르기·영양정보·비건 여부가 모두 확인된 상품이에요.';
  }
  if (product.verificationStatus === 'unverified') {
    return '원재료·알레르기·영양정보를 모두 확인하지 못했어요.';
  }
  const reasons = [];
  if (product.ingredients === null) reasons.push('원재료 정보가 없어요');
  if (allAllergensUnknown(product)) reasons.push('알레르기 정보가 없어요');
  else if (someAllergensUnknown(product)) reasons.push('일부 알레르기 정보가 없어요');
  if (product.nutrition.status === 'unknown') reasons.push('영양정보가 없어요');
  if (product.vegan.verification === 'estimated') reasons.push('비건 여부가 추정이에요');
  if (product.vegan.verification === 'unknown') reasons.push('비건 여부를 확인할 수 없어요');
  return `${reasons.join(', ')}. 그래서 '일부 확인'이에요.`;
}
