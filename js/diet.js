/* =========================================================================
   diet.js — 식단 유형 8가지와 당류·감미료 4가지 판정
   - 규칙은 docs/05_database_design.md 10장(10.3, 10.4)과 10.9 결정을 따른다.
   - 데이터에는 근거(원재료별 식품군·당 역할, 표기)만 있고, 결과는 여기서 계산한다.
   - 화면과 상관없는 순수한 계산만 둔다.
   ========================================================================= */

/** 식단 유형 순서와 묶음 (화면 순서) */
const DIET_TYPES = [
  { key: 'fruitarian', short: '프루테리언', group: 'strict' },
  { key: 'vegan', short: '비건', group: 'strict' },
  { key: 'lacto_vegetarian', short: '락토', group: 'vegetarian' },
  { key: 'ovo_vegetarian', short: '오보', group: 'vegetarian' },
  { key: 'lacto_ovo_vegetarian', short: '락토 오보', group: 'vegetarian' },
  { key: 'pesco_vegetarian', short: '페스코', group: 'vegetarian' },
  { key: 'pollo_vegetarian', short: '폴로', group: 'semi' },
  { key: 'flexitarian', short: '플렉시테리언', group: 'semi' },
];
const DIET_KEYS = DIET_TYPES.map((t) => t.key);
const DIET_GROUPS = [
  { key: 'strict', label: '엄격한 채식' },
  { key: 'vegetarian', label: '베지테리언' },
  { key: 'semi', label: '준채식·유연한 식단', note: '육류(가금류 포함)를 먹는 식단이에요. 일반적인 채식과 달라요.' },
];

/** 식품군 (05 문서 10.2). 화면 설명에 쓰는 짧은 이름 */
const FOOD_GROUP_LABEL = {
  fruit: '과일',
  nut_seed: '견과·씨앗',
  plant_other: '채소·곡물 등 식물성',
  non_animal: '물·소금 등',
  dairy: '유제품',
  egg: '달걀',
  fish_seafood: '생선·해산물',
  poultry: '가금류',
  red_meat: '육류',
  honey: '꿀',
  animal_other: '기타 동물 유래',
  ambiguous: '유래 불명',
  flavoring: '향료',
};
const ANIMAL_GROUPS = ['dairy', 'egg', 'fish_seafood', 'poultry', 'red_meat', 'honey', 'animal_other'];

/**
 * 유형별 제외 식품군 (05 문서 10.3.1, 10.9 결정 1~3)
 *  - 프루테리언: 견과·씨앗 허용 (결정 1), 꿀 제외 (결정 3)
 *  - 폴로: 생선·해산물은 기본 제외, 옵션으로 허용 (결정 2)
 *  - 플렉시테리언: 제외 없음 → 판정 대신 식물성 정도 (결정 6)
 */
const DIET_EXCLUDES = {
  fruitarian: ['plant_other', 'dairy', 'egg', 'fish_seafood', 'poultry', 'red_meat', 'honey', 'animal_other'],
  vegan: ['dairy', 'egg', 'fish_seafood', 'poultry', 'red_meat', 'honey', 'animal_other'],
  lacto_vegetarian: ['egg', 'fish_seafood', 'poultry', 'red_meat', 'animal_other'],
  ovo_vegetarian: ['dairy', 'fish_seafood', 'poultry', 'red_meat', 'animal_other'],
  lacto_ovo_vegetarian: ['fish_seafood', 'poultry', 'red_meat', 'animal_other'],
  pesco_vegetarian: ['poultry', 'red_meat', 'animal_other'],
  pollo_vegetarian: ['fish_seafood', 'red_meat', 'animal_other'],
  flexitarian: [],
};

/** 설명 패널에 쓰는 문장과 "먹어요 / 안 먹어요" 목록 */
const DIET_INFO = {
  fruitarian: {
    summary: '과일과 견과·씨앗만 먹어요. 원재료가 모두 과일·견과·씨앗(과 물)인 상품만 해당해요.',
    eats: ['과일', '견과·씨앗'],
    avoids: ['채소·곡물 등 그 밖의 식물성', '유제품', '달걀', '생선·해산물', '가금류', '육류', '꿀'],
    note: '과일이 들어갔거나 과일맛인 상품은 해당하지 않아요.',
  },
  vegan: {
    summary: '동물에서 온 식품을 먹지 않아요.',
    eats: ['과일', '채소·곡물', '견과·씨앗', '콩'],
    avoids: ['유제품', '달걀', '생선·해산물', '가금류', '육류', '꿀'],
  },
  lacto_vegetarian: {
    summary: '고기·생선·달걀은 먹지 않고, 유제품은 먹어요.',
    eats: ['식물성 식품', '유제품', '꿀'],
    avoids: ['달걀', '생선·해산물', '가금류', '육류'],
  },
  ovo_vegetarian: {
    summary: '고기·생선·유제품은 먹지 않고, 달걀은 먹어요.',
    eats: ['식물성 식품', '달걀', '꿀'],
    avoids: ['유제품', '생선·해산물', '가금류', '육류'],
  },
  lacto_ovo_vegetarian: {
    summary: '고기와 생선은 먹지 않고, 유제품과 달걀은 먹어요.',
    eats: ['식물성 식품', '유제품', '달걀', '꿀'],
    avoids: ['생선·해산물', '가금류', '육류'],
  },
  pesco_vegetarian: {
    summary: '고기는 먹지 않고, 생선·해산물과 유제품·달걀은 먹어요.',
    eats: ['식물성 식품', '유제품', '달걀', '생선·해산물', '꿀'],
    avoids: ['가금류', '육류'],
  },
  pollo_vegetarian: {
    summary: '붉은 고기는 먹지 않고, 닭 같은 가금류는 먹어요. 생선은 사람마다 달라서 따로 고를 수 있어요.',
    eats: ['식물성 식품', '유제품', '달걀', '가금류', '꿀'],
    avoids: ['육류(소·돼지 등)', '생선·해산물 (선택하면 허용)'],
  },
  flexitarian: {
    summary: '주로 식물성으로 먹고, 동물성 식품도 가끔 먹어요.',
    eats: ['모든 식품 (식물성 위주)'],
    avoids: [],
    note: '빠지는 상품은 없어요. 대신 상품마다 식물성 정도를 보여주고, 식물성 상품을 먼저 보여줘요.',
  },
};

/** 유형 A가 유형 B보다 엄격하다 = A의 제외 식품군이 B의 제외 식품군을 모두 포함 (프루테리언은 도출에 쓰지 않음) */
function isStricterOrSame(a, b, pescoOk) {
  if (a === 'fruitarian') return a === b;
  const exA = dietExcludes(a, pescoOk);
  return dietExcludes(b, pescoOk).every((g) => exA.includes(g));
}

function dietExcludes(type, pescoOk) {
  const ex = DIET_EXCLUDES[type] || [];
  if (type === 'pollo_vegetarian' && pescoOk) return ex.filter((g) => g !== 'fish_seafood');
  return ex;
}

function dietShort(type) {
  const t = DIET_TYPES.find((x) => x.key === type);
  return t ? t.short : type;
}

function dietLabel(type) {
  return (CODES && CODES.dietTypes && CODES.dietTypes[type]) || dietShort(type);
}

const NOT_FRUITARIAN_OK = ['정제수'];

/**
 * 상품 하나 × 식단 유형 하나의 판정 (05 문서 10.3.2, 10.3.3)
 * @returns {{status:'suitable'|'not_suitable'|'unknown', verification:'confirmed'|'estimated'|'unknown',
 *            basis:string, found:string[], reason:string, claimType?:string}}
 */
function dietResult(product, type, pescoOk = false) {
  if (type === 'flexitarian') return flexitarianResult(product);

  const details = product.ingredientDetails;
  const label = dietLabel(type);

  // 새 필드가 없는 상품: 비건은 기존 vegan 필드, 나머지는 판단 불가 (05 문서 10.5.1)
  if (details === undefined) {
    if (type === 'vegan') return veganFromField(product);
    return unknownResult('insufficient_info', `${label} 판정에 필요한 원재료 분류가 없어요.`);
  }

  // 1. 제외 식품군이 있으면 해당 안 됨 (확인)
  const excludes = dietExcludes(type, pescoOk);
  if (details) {
    const found = details.filter((d) => excludes.includes(d.group));
    if (found.length) {
      const groups = [...new Set(found.map((d) => FOOD_GROUP_LABEL[d.group]))];
      return {
        status: 'not_suitable',
        verification: 'confirmed',
        basis: 'excluded_ingredient_found',
        found: found.map((d) => d.name),
        foundGroups: groups,
        reason: `원재료에 들어 있는 ${groups.map((g) => `${g}(${found.filter((d) => FOOD_GROUP_LABEL[d.group] === g).map((d) => d.name).join(', ')})`).join(', ')} 때문에 ${label}에 해당하지 않아요.`,
      };
    }
  }

  // 2. 그 유형 또는 더 엄격한 유형의 인증·제조사 표기
  const claim = (product.dietClaims || []).find((c) => isStricterOrSame(c.type, type, pescoOk));
  if (claim) {
    const derived = claim.type !== type;
    const basis = derived ? 'derived_from_stricter' : claim.basis;
    const how = claim.basis === 'certified' ? '인증' : '제조사 표기';
    return {
      status: 'suitable',
      verification: 'confirmed',
      basis,
      claimType: claim.type,
      claimBasis: claim.basis,
      found: [],
      reason: derived
        ? `${dietLabel(claim.type)} ${how}가 있어 ${label}에도 해당해요.`
        : `${label} ${how}가 있어요 (가상).`,
    };
  }

  // 3. 원재료 정보가 없음
  if (!details) return unknownResult('insufficient_info', '원재료 정보가 없어 판단할 수 없어요.');

  // 4. 유래 불명 원료
  const ambiguous = details.filter((d) => d.group === 'ambiguous');
  if (ambiguous.length) {
    return unknownResult(
      'ambiguous_ingredient',
      `${ambiguous.map((d) => d.name).join(', ')}의 유래(동물성·식물성)를 알 수 없어 판단할 수 없어요.`,
      ambiguous.map((d) => d.name),
    );
  }

  // 프루테리언 추가 규칙: 원재료 전부가 과일·견과·씨앗(과 물)
  if (type === 'fruitarian') {
    const others = details.filter(
      (d) => !['fruit', 'nut_seed'].includes(d.group) && !NOT_FRUITARIAN_OK.includes(d.name),
    );
    if (others.length) {
      return {
        status: 'not_suitable',
        verification: 'confirmed',
        basis: 'excluded_ingredient_found',
        found: others.map((d) => d.name),
        foundGroups: [...new Set(others.map((d) => FOOD_GROUP_LABEL[d.group]))],
        reason: `과일·견과·씨앗이 아닌 원재료(${others.map((d) => d.name).join(', ')})가 있어 프루테리언에 해당하지 않아요.`,
      };
    }
  }

  // 5. 추정
  const typical = details.some((d) => d.groupBasis === 'typical');
  const flavor = details.some((d) => d.group === 'flavoring');
  const extra = [];
  if (flavor) extra.push('향료의 원료가 표시되지 않았어요');
  if (typical) extra.push('일부 복합원재료는 일반적인 구성으로 판단했어요');
  return {
    status: 'suitable',
    verification: 'estimated',
    basis: 'ingredient_inference',
    found: [],
    reason: `원재료에 이 식단에서 먹지 않는 식품이 보이지 않아 해당한다고 추정해요.${extra.length ? ` (${extra.join(', ')})` : ''}`,
  };
}

function unknownResult(basis, reason, found = []) {
  return { status: 'unknown', verification: 'unknown', basis, found, reason };
}

function veganFromField(product) {
  const v = product.vegan;
  const status = v.status === 'vegan' ? 'suitable' : v.status === 'not_vegan' ? 'not_suitable' : 'unknown';
  const basis = v.basis === 'animal_ingredient_found' ? 'excluded_ingredient_found' : v.basis;
  return { status, verification: v.verification, basis, found: [], reason: v.reason };
}

/** 식물성 정도 (05 문서 10.3.4) — 숫자가 작을수록 식물성 */
const PLANT_LEVELS = {
  plant_only: { label: '식물성만', rank: 0 },
  vegetarian: { label: '유제품·달걀·꿀 포함', rank: 1 },
  with_fish: { label: '생선·해산물 포함', rank: 2 },
  with_poultry: { label: '가금류 포함', rank: 3 },
  with_meat: { label: '육류 포함', rank: 4 },
  unknown: { label: '식물성 정도 판단 불가', rank: 5 },
};

function plantLevel(product) {
  const details = product.ingredientDetails;
  const groups = new Set((details || []).map((d) => d.group));
  if (groups.has('red_meat')) return 'with_meat';
  if (groups.has('poultry')) return 'with_poultry';
  if (dietResult(product, 'vegan').status === 'suitable') return 'plant_only';
  if (dietResult(product, 'lacto_ovo_vegetarian').status === 'suitable') return 'vegetarian';
  if (dietResult(product, 'pesco_vegetarian').status === 'suitable') return 'with_fish';
  return 'unknown';
}

function flexitarianResult(product) {
  const level = plantLevel(product);
  return {
    status: 'suitable',
    verification: level === 'unknown' ? 'unknown' : 'estimated',
    basis: 'plant_level',
    level,
    found: [],
    reason: `플렉시테리언은 빠지는 상품이 없어요. 이 상품은 '${PLANT_LEVELS[level].label}'이에요.`,
  };
}

/** 원재료에 들어 있는 동물성 식품군 (상세 화면 "들어 있는 식품군" 줄) */
function animalGroupsIn(product) {
  const details = product.ingredientDetails || [];
  return ANIMAL_GROUPS.filter((g) => details.some((d) => d.group === g)).map((g) => ({
    group: g,
    label: FOOD_GROUP_LABEL[g],
    names: details.filter((d) => d.group === g).map((d) => d.name),
  }));
}

/* ---------- 당류·감미료 (05 문서 10.4) ---------- */

const SUGAR_KEYS = ['low', 'no_added', 'zero', 'sweetener_only'];
const SUGAR_INFO = {
  low: {
    label: '저당',
    looksAt: '당류 함량',
    summary: '당류가 100g당 5g 미만, 100ml당 2.5g 미만인 상품이에요.',
  },
  no_added: {
    label: '무가당',
    looksAt: '만드는 방법',
    summary: '설탕·물엿 같은 당류, 꿀·올리고당 같은 당류 대체 원재료, 농축·건조 과일 원료를 넣지 않은 상품이에요.',
    note: '원재료에 원래 들어 있는 당류는 있을 수 있어요. 감미료(대체당) 사용 여부는 따로 보여줘요.',
  },
  zero: {
    label: '제로 슈거',
    looksAt: '당류 함량',
    summary: '당류가 100g(또는 100ml)당 0.5g 미만인 상품이에요.',
    note: '0g이라는 뜻은 아니에요. 실제 수치를 함께 보여줘요.',
  },
  sweetener_only: {
    label: '100% 대체당',
    looksAt: '단맛을 내는 원료',
    summary: '감미료(대체당)로만 단맛을 내고, 당류·당류 대체 원재료·농축 원료를 넣지 않은 상품이에요.',
    note: '설탕과 대체당을 섞은 상품은 해당하지 않아요. 대체당을 썼다고 당류가 0인 것은 아니에요.',
  },
};

const SWEETENER_KIND_LABEL = {
  sugar_alcohol: '당알코올',
  rare_sugar: '희소당',
  high_intensity_natural: '고감미(천연 유래)',
  high_intensity_synthetic: '고감미(합성)',
};

const DEFAULT_SUGAR_CRITERIA = {
  lowSugar: { g: 5, ml: 2.5 },
  zeroSugar: { g: 0.5, ml: 0.5 },
};

function sugarCriteria() {
  return (typeof META !== 'undefined' && META && META.sugarCriteria) || DEFAULT_SUGAR_CRITERIA;
}

function sugarLabel(key) {
  return SUGAR_INFO[key] ? SUGAR_INFO[key].label : key;
}

/** 기준 문구. 예: "100g당 5g 미만, 100ml당 2.5g 미만" */
function sugarThresholdText(key) {
  const c = sugarCriteria();
  const t = key === 'low' ? c.lowSugar : key === 'zero' ? c.zeroSugar : null;
  if (!t) return '';
  if (t.g === t.ml) return `100g 또는 100ml당 ${t.g}g 미만`;
  return `100g당 ${t.g}g 미만, 100ml당 ${t.ml}g 미만`;
}

/**
 * 상품 하나의 당류·감미료 판정 (05 문서 10.5.2의 sugarResult 모양)
 * 포장 표기(labelClaims)는 판정에 쓰지 않는다 (10.9 결정 10).
 * 감미료 유무는 무가당 판정에 넣지 않는다 (10.9 결정 9).
 */
function sugarResult(product) {
  const crit = sugarCriteria();
  const value = product.nutrition.values.sugarsG;
  const unit = product.nutrition.basis.unit;
  const byValue = (t) => {
    if (value === null || value === undefined) {
      return { status: 'unknown', verification: 'unknown', basis: 'insufficient_info', value: null, unit };
    }
    const threshold = t[unit];
    return {
      status: value < threshold ? 'suitable' : 'not_suitable',
      verification: 'confirmed',
      basis: 'nutrition_value',
      value,
      unit,
      threshold,
    };
  };

  const details = product.ingredientDetails;
  const sweeteners = (details || [])
    .filter((d) => d.sugarRole === 'sweetener')
    .map((d) => ({ name: d.name, kind: d.sweetenerKind, kindLabel: SWEETENER_KIND_LABEL[d.sweetenerKind] || '' }));
  const sugarIngredients = (details || []).filter((d) =>
    ['added_sugar', 'sugar_substitute_ingredient', 'sugar_raising'].includes(d.sugarRole),
  );
  const unknownIngredients = (details || []).filter((d) => d.sugarRole === 'unknown');

  let noAdded;
  if (!details) {
    noAdded = { status: 'unknown', verification: 'unknown', basis: 'insufficient_info', found: [] };
  } else if (sugarIngredients.length) {
    noAdded = {
      status: 'not_suitable',
      verification: 'confirmed',
      basis: 'sugar_ingredient_found',
      found: sugarIngredients.map((d) => d.name),
    };
  } else if (unknownIngredients.length) {
    noAdded = {
      status: 'unknown',
      verification: 'unknown',
      basis: 'composite_ingredient',
      found: unknownIngredients.map((d) => d.name),
    };
  } else {
    noAdded = { status: 'suitable', verification: 'estimated', basis: 'ingredient_inference', found: [] };
  }

  let profile;
  if (!details) profile = 'unknown';
  else if (sweeteners.length && sugarIngredients.length) profile = 'mixed';
  else if (sugarIngredients.length) profile = 'sugar_only';
  else if (unknownIngredients.length) profile = 'unknown';
  else if (sweeteners.length) profile = 'sweetener_only';
  else profile = 'none';

  const sweetenerOnly = {
    status: profile === 'sweetener_only' ? 'suitable' : profile === 'unknown' ? 'unknown' : 'not_suitable',
    verification: profile === 'unknown' ? 'unknown' : profile === 'sweetener_only' ? 'estimated' : 'confirmed',
    basis: profile === 'unknown' ? (details ? 'composite_ingredient' : 'insufficient_info') : 'ingredient_inference',
  };

  return {
    low: byValue(crit.lowSugar),
    zero: byValue(crit.zeroSugar),
    no_added: noAdded,
    sweetener_only: sweetenerOnly,
    sweeteners,
    sweetenerProfile: profile,
    sugarIngredients: sugarIngredients.map((d) => d.name),
    unknownIngredients: unknownIngredients.map((d) => d.name),
    value,
    unit,
    labelClaims: (product.sweetness && product.sweetness.labelClaims) || [],
  };
}

const SWEETENER_PROFILE_LABEL = {
  none: '단맛 원료 없음',
  sugar_only: '당류 사용',
  sweetener_only: '대체당만 사용',
  mixed: '설탕·대체당 혼합',
  unknown: '단맛 원료 판단 불가',
};

/** 당류 수치 문구. 예: "당류 0.5g/100ml", 없으면 null */
function sugarValueText(product) {
  const v = product.nutrition.values.sugarsG;
  if (v === null || v === undefined) return null;
  return `당류 ${v}g/100${product.nutrition.basis.unit}`;
}
