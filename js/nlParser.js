/* =========================================================================
   nlParser.js — 문장 검색 해석기 (키워드 규칙 기반, LLM 사용 안 함)
   예) "우유랑 땅콩 없는 비건 과자 찾아줘"
        → 카테고리: 과자 / 비건만 / 제외: 우유, 땅콩

   해석 순서
   0. 식단 유형 단어 ("락토 오보", "페스코", "폴로" …), 당류 단어 ("저당", "무가당", "제로", "대체당")
      - "무설탕"은 무가당·제로 슈거 중 어느 뜻인지 알 수 없어 해석하지 않고 안내만 한다 (09 문서 9.7)
   1. 비건 단어      ("비건", "채식", "인증된 비건" …)
   2. 알레르기 단어  ("우유", "땅콩", "글루텐" …)
      - 문장에 "없는/빼고/제외/프리" 같은 말이 있으면 → 그 성분을 제외 조건으로
      - 그런 말이 없으면 → 그냥 검색어로 ("땅콩 과자" = 땅콩이 들어간 과자)
   3. 카테고리 단어  ("과자", "초콜릿", "라면" …) — 하나만 쓴다
   4. 남은 단어      → 상품명·브랜드·원재료에 있으면 검색어, 없으면 '이해하지 못한 말'

   단어를 추가하려면 아래 표에 [단어, 코드] 한 줄을 넣으면 된다.
   ========================================================================= */

// 알레르기 단어 → 코드 (긴 단어부터 검사하므로 순서는 상관없다)
const NL_ALLERGEN_WORDS = [
  ['우유', 'milk'], ['유제품', 'milk'], ['유당', 'milk'],
  ['달걀', 'egg'], ['계란', 'egg'], ['난류', 'egg'],
  ['대두', 'soy'], ['콩', 'soy'],
  ['밀가루', 'wheat'], ['글루텐', 'wheat'], ['밀', 'wheat'],
  ['땅콩', 'peanut'], ['피넛', 'peanut'],
  ['견과류', 'tree_nuts'], ['견과', 'tree_nuts'], ['호두', 'tree_nuts'], ['아몬드', 'tree_nuts'],
  ['메밀', 'buckwheat'],
  ['갑각류', 'crustacean'], ['새우', 'crustacean'], ['꽃게', 'crustacean'], ['게살', 'crustacean'],
];

// 카테고리 단어 → 대분류 ID 또는 중분류 ID (05 문서 11장, 11 문서 결정 항목 6: "과자"는 대분류 과자·간식)
const NL_CATEGORY_WORDS = [
  ['과자', 'snack_treat'], ['간식', 'snack_treat'],
  ['스낵', 'snack_treat.chips'], ['칩', 'snack_treat.chips'], ['프레첼', 'snack_treat.chips'],
  ['크래커', 'snack_treat.biscuit'], ['비스킷', 'snack_treat.biscuit'],
  ['쌀과자', 'snack_treat.rice_traditional'], ['뻥튀기', 'snack_treat.rice_traditional'],
  ['초콜릿', 'snack_treat.chocolate'], ['초코', 'snack_treat.chocolate'],
  ['캔디', 'snack_treat.candy'], ['사탕', 'snack_treat.candy'],
  ['젤리', 'snack_treat.jelly'], ['구미', 'snack_treat.jelly'],
  ['견과믹스', 'snack_treat.nuts'], ['건과일', 'snack_treat.dried_fruit'],
  ['프로틴바', 'snack_treat.protein_bar'],
  ['시리얼', 'snack_treat.cereal'], ['그래놀라', 'snack_treat.cereal'], ['콘플레이크', 'snack_treat.cereal'],
  ['베이커리', 'bakery_dessert'], ['디저트', 'bakery_dessert'], ['빵', 'bakery_dessert'],
  ['식빵', 'bakery_dessert.bread'], ['단팥빵', 'bakery_dessert.sweet_bun'],
  ['시리얼바', 'bakery_dessert.cereal_bar'], ['그래놀라바', 'bakery_dessert.cereal_bar'],
  ['아이스크림', 'bakery_dessert.ice_cream'], ['아이스바', 'bakery_dessert.ice_cream'],
  ['샤베트', 'bakery_dessert.ice_cream'], ['빙과', 'bakery_dessert.ice_cream'],
  ['라면', 'noodle_bunsik'], ['국수', 'noodle_bunsik'], ['분식', 'noodle_bunsik'], ['짬뽕', 'noodle_bunsik'], ['짜장', 'noodle_bunsik'],
  ['컵라면', 'noodle_bunsik.cup_ramen'], ['비빔면', 'noodle_bunsik.cold_noodle'], ['냉면', 'noodle_bunsik.cold_noodle'],
  ['쌀국수', 'noodle_bunsik.udon_pho'], ['우동', 'noodle_bunsik.udon_pho'], ['파스타', 'noodle_bunsik.pasta'],
  ['간편식', 'ready_meal'], ['냉동식품', 'ready_meal'], ['밀키트', 'ready_meal.meal_kit'],
  ['즉석밥', 'ready_meal.rice'], ['컵밥', 'ready_meal.rice_bowl'], ['볶음밥', 'ready_meal.rice_bowl'], ['덮밥', 'ready_meal.rice_bowl'],
  ['카레', 'ready_meal.curry'], ['만두', 'ready_meal.dumpling'], ['피자', 'ready_meal.pizza_snack'], ['너겟', 'ready_meal.fried'],
  ['반찬', 'kimchi_side'], ['조미김', 'kimchi_side.laver'],
  ['샐러드', 'deli_salad'], ['닭가슴살', 'deli_salad.chicken_breast'],
  ['소스', 'sauce_seasoning'], ['양념', 'sauce_seasoning'],
  ['마요네즈', 'sauce_seasoning.ketchup_mayo'], ['케첩', 'sauce_seasoning.ketchup_mayo'], ['고추장', 'sauce_seasoning.jang'],
  ['음료', 'drink'], ['음료수', 'drink'], ['드링크', 'drink'],
  ['탄산수', 'drink.soda'], ['쉐이크', 'drink.protein'],
  ['대체유', 'dairy_alt'], ['두유', 'dairy_alt.soy_milk'], ['오트음료', 'dairy_alt.plant_milk'], ['아몬드음료', 'dairy_alt.plant_milk'],
  ['요거트', 'dairy_alt.yogurt'], ['요구르트', 'dairy_alt.yogurt'],
  ['유아식', 'baby_food'], ['이유식', 'baby_food.puree'],
];

/** 카테고리 단어의 코드 → { group, sub } */
function nlCategoryTarget(code) {
  if (isSubcategory(code)) return { group: groupOfSub(code), sub: code };
  return { group: code, sub: '' };
}

// 식단 유형 단어 → 코드 (긴 단어부터 검사)
const NL_DIET_WORDS = [
  ['프루테리언', 'fruitarian'], ['과일식', 'fruitarian'],
  ['완전 채식', 'vegan'], ['완전채식', 'vegan'],
  ['락토 오보', 'lacto_ovo_vegetarian'], ['락토오보', 'lacto_ovo_vegetarian'],
  ['락토', 'lacto_vegetarian'], ['오보', 'ovo_vegetarian'],
  ['페스코', 'pesco_vegetarian'], ['폴로', 'pollo_vegetarian'],
  ['플렉시테리언', 'flexitarian'], ['플렉시', 'flexitarian'],
];

// 당류 단어 → 분류 코드
const NL_SUGAR_WORDS = [
  ['저당', 'low'],
  ['당류가 낮은', 'low'], ['당류 낮은', 'low'], ['당이 낮은', 'low'], ['당 낮은', 'low'],
  ['당류가 적은', 'low'], ['당류 적은', 'low'], ['당이 적은', 'low'], ['당 적은', 'low'],
  ['무가당', 'no_added'], ['제로 슈거', 'zero'], ['제로슈거', 'zero'], ['제로', 'zero'],
  ['100% 대체당', 'sweetener_only'], ['대체당', 'sweetener_only'],
];

// 정렬로 읽는 말 (조건이 아니라 순서만 바꾼다, 12 문서 결정 항목 6)
const NL_SORT_WORDS = [
  ['고단백', 'protein'], ['단백질이 많은', 'protein'], ['단백질 많은', 'protein'], ['단백질이 높은', 'protein'], ['단백질 높은', 'protein'],
  ['저칼로리', 'kcal'], ['칼로리가 낮은', 'kcal'], ['칼로리 낮은', 'kcal'],
  ['저나트륨', 'sodium'], ['나트륨이 적은', 'sodium'], ['나트륨 적은', 'sodium'],
];
const NL_SORT_HINT = {
  protein: '"고단백"은 기준이 정해진 조건이 아니라서, 거르지 않고 단백질 높은순으로 정렬했어요.',
  kcal: '열량은 조건이 아니라 열량 낮은순으로 정렬했어요.',
  sodium: '나트륨은 조건이 아니라 나트륨 낮은순으로 정렬했어요.',
};

// "혼입 가능성 없는": 혼입 가능 제품을 거르는 조건은 아직 없다 → 안내만 (01 문서 5.2: 경고와 함께 보여준다)
const NL_CROSS_CONTACT = /혼입\s*(가능성|가능)?\s*(도|이|은|는)?|교차\s*오염(도|이)?/g;

// 당류 조건을 찾았을 때 함께 지우는 말 ("설탕 대신 대체당")
const NL_SUGAR_DROP = /설탕\s*대신|대신/g;

// 뜻이 둘 이상이라 해석하지 않고 안내만 하는 말
const NL_AMBIGUOUS_SUGAR = /무설탕|슈가\s*프리|슈거\s*프리|sugar\s*free/gi;

// "확인된 비건만" 으로 해석할 표현, 그냥 "비건만" 으로 해석할 표현
const NL_VEGAN_CONFIRMED = /(확인된|인증된|인증\s*받은|공식)\s*비건|비건\s*인증/g;
const NL_VEGAN = /비건|채식주의|채식|식물성|vegan/gi;
const NL_VEGETARIAN_WORD = /채식/;

// 이 말이 문장에 있으면 알레르기 단어를 '제외' 조건으로 본다
const NL_EXCLUDE_CUE = /없|빼|빠진|제외|안\s*들|안\s*든|않|프리|free|피하|피해|알레르기|알러지|못\s*먹|무첨가/i;

// 단어 끝에 붙는 조사 (떼어 낸 뒤 2글자 이상 남을 때만 뗀다: "포도"의 "도"는 안 뗌)
const NL_PARTICLES = ['이랑', '랑', '하고', '이나', '에서', '으로', '로', '은', '는', '이', '가', '을', '를', '과', '와', '도', '만', '의', '들'];

// 검색에 의미가 없는 말
const NL_FILLERS = new Set([
  '찾아줘', '찾아', '찾아주세요', '찾기', '추천', '추천해줘', '추천해주세요', '보여줘', '보여주세요',
  '알려줘', '알려주세요', '검색', '제품', '상품', '식품', '먹거리', '것', '거', '것들', '좀',
  '주세요', '해줘', '그리고', '및', '랑', '하고', '있는', '된', '인증', '확인된', '인증된', '받은', '공식',
  '만', '뭐', '어떤', '있어', '있나요', '있어요', '원해', '원해요', '싶어', '싶어요', '먹을', '수',
  '성분', '들어간', '들어가지', '않은', '안', '함유', '포함', '종류', '같은', '중에', '중', '용',
  '이면서', '면서', '이고', '이며', '식단', '식단에', '식단으로', '맞는', '맞게', '사용한', '사용', '쓴', '넣은',
  '들어있지', '않는', '가능성', '없는', '제품으로', '상품으로', '것으로', '걸로', '위주로', '중심으로',
]);

function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** 단어를 찾는 정규식. "밀"은 "밀크"에 걸리지 않게 한다. */
function wordPattern(word) {
  if (word === '밀') return /밀(?!크)/g;
  return new RegExp(escapeRegExp(word), 'g');
}

function byLongestFirst(list) {
  return [...list].sort((a, b) => b[0].length - a[0].length);
}

function stripParticle(token) {
  for (const particle of NL_PARTICLES) {
    if (token.endsWith(particle) && token.length - particle.length >= 2) {
      return token.slice(0, -particle.length);
    }
  }
  return token;
}

function isFiller(token) {
  if (NL_FILLERS.has(token)) return true;
  if (NL_PARTICLES.includes(token)) return true;            // 단어를 지우고 조사만 남은 경우 ("우유랑" → "랑")
  if (NL_EXCLUDE_CUE.test(token)) return true;              // "없는", "빼고", "제외한" …
  if (/(줘|줘요|주세요|해요|할래|나요|까요)$/.test(token)) return true; // 부탁하는 말
  return false;
}

/**
 * 검색창에 입력한 글을 검색 조건으로 바꾼다.
 * @param {string} text        입력한 글
 * @param {object[]} products  전체 상품 (남은 단어가 실제로 있는 말인지 확인할 때 사용)
 * @returns {{ conditions: object, understood: boolean, miss: string[] }}
 *   understood : 카테고리·비건·알레르기 조건을 하나라도 찾았는지 (화면에 "이렇게 이해했어요" 표시)
 *   miss       : 이해하지 못해 검색에 쓰지 않은 말
 *   hints      : 화면에 함께 보여줄 안내 문장
 */
function parseQuery(text, products) {
  const conditions = emptyConditions();
  const miss = [];
  const hints = [];
  const said = String(text || '').trim();
  if (!said) return { conditions, understood: false, miss, hints };

  let rest = ` ${said} `;
  const keywordWords = [];

  // 0-1. 뜻이 모호한 당류 표현: 조건으로 바꾸지 않고 안내만 (글자 그대로는 검색어로 남는다)
  if (NL_AMBIGUOUS_SUGAR.test(rest)) {
    hints.push('"무설탕"은 무가당과 제로 슈거 중 어느 뜻인지 알 수 없어 조건으로 바꾸지 않았어요. 당류 필터에서 골라 주세요.');
  }
  NL_AMBIGUOUS_SUGAR.lastIndex = 0;

  // 0-2. 당류 분류
  for (const [word, code] of byLongestFirst(NL_SUGAR_WORDS)) {
    if (rest.includes(word)) {
      if (!conditions.sugar.includes(code)) conditions.sugar.push(code);
      rest = rest.split(word).join(' ');
    }
  }
  conditions.sugar = SUGAR_KEYS.filter((k) => conditions.sugar.includes(k));
  if (conditions.sugar.length) rest = rest.replace(NL_SUGAR_DROP, ' ');

  // 0-2b. 정렬로 읽는 말 ("고단백" → 단백질 높은순)
  for (const [word, sort] of byLongestFirst(NL_SORT_WORDS)) {
    if (rest.includes(word)) {
      if (conditions.sort === 'recommend') {
        conditions.sort = sort;
        hints.push(NL_SORT_HINT[sort]);
      }
      rest = rest.split(word).join(' ');
    }
  }

  // 0-2c. 혼입 가능성: 아직 거를 수 없다고 안내만
  if (NL_CROSS_CONTACT.test(rest)) {
    hints.push('혼입 가능 제품을 따로 거르는 조건은 아직 없어요. 결과에서 "⚠ 혼입 가능" 표시로 알려 드려요.');
    rest = rest.replace(NL_CROSS_CONTACT, ' ');
  }
  NL_CROSS_CONTACT.lastIndex = 0;

  // 0-3. 식단 유형 (하나만 고를 수 있다: 문장에서 먼저 나온 것)
  const dietHits = [];
  for (const [word, code] of byLongestFirst(NL_DIET_WORDS)) {
    const index = rest.indexOf(word);
    if (index >= 0) {
      dietHits.push({ index, word, code });
      rest = rest.split(word).join(' ');
    }
  }
  dietHits.sort((a, b) => a.index - b.index);
  if (dietHits.length) {
    conditions.diet = dietHits[0].code;
    for (const hit of dietHits.slice(1)) {
      if (hit.code !== conditions.diet) miss.push(hit.word);
    }
  }

  // 1. 비건 ("채식"은 지금처럼 비건으로 읽고 다른 유형도 있다고 안내)
  if (NL_VEGAN_CONFIRMED.test(rest)) {
    if (!conditions.diet) conditions.diet = 'vegan';
    if (conditions.diet === 'vegan') conditions.dietConf = true;
    rest = rest.replace(NL_VEGAN_CONFIRMED, ' ');
  }
  NL_VEGAN_CONFIRMED.lastIndex = 0;
  if (NL_VEGAN.test(rest)) {
    if (!conditions.diet) {
      conditions.diet = 'vegan';
      if (NL_VEGETARIAN_WORD.test(rest)) hints.push('"채식"은 비건으로 찾았어요. 락토·오보 같은 다른 채식 유형도 필터에서 고를 수 있어요.');
    }
    rest = rest.replace(NL_VEGAN, ' ');
  }
  NL_VEGAN.lastIndex = 0;

  // 2. 알레르기 (긴 단어부터: "땅콩"을 먼저 지워야 "콩"이 잘못 걸리지 않는다)
  const foundAllergens = [];
  const foundAllergenWords = [];
  for (const [word, code] of byLongestFirst(NL_ALLERGEN_WORDS)) {
    const pattern = wordPattern(word);
    if (pattern.test(rest)) {
      if (!foundAllergens.includes(code)) foundAllergens.push(code);
      foundAllergenWords.push(word);
      rest = rest.replace(wordPattern(word), ' ');
    }
  }
  if (foundAllergens.length) {
    if (NL_EXCLUDE_CUE.test(said)) {
      conditions.exclude = ALLERGEN_KEYS.filter((key) => foundAllergens.includes(key));
    } else {
      keywordWords.push(...foundAllergenWords); // "땅콩 과자" → 땅콩이 들어간 과자
    }
  }

  // 3. 카테고리 (문장에서 먼저 나온 하나만 사용)
  const categoryHits = [];
  for (const [word, code] of byLongestFirst(NL_CATEGORY_WORDS)) {
    const index = rest.indexOf(word);
    if (index >= 0) {
      categoryHits.push({ index, word, code });
      rest = rest.split(word).join(' ');
    }
  }
  categoryHits.sort((a, b) => a.index - b.index);
  if (categoryHits.length) {
    // 카테고리는 하나만 고른다: 먼저 나온 것. 단, 같은 대분류의 중분류가 함께 나오면 중분류로 좁힌다 ("과자 중 초콜릿")
    const first = nlCategoryTarget(categoryHits[0].code);
    conditions.categoryGroup = first.group;
    conditions.subcategory = first.sub;
    for (const hit of categoryHits.slice(1)) {
      const t = nlCategoryTarget(hit.code);
      if (t.group === conditions.categoryGroup && t.sub === conditions.subcategory) continue;
      if (t.group === conditions.categoryGroup && t.sub && !conditions.subcategory) conditions.subcategory = t.sub;
      else miss.push(hit.word);
    }
  }

  // 4. 남은 단어
  // original = 사용자가 쓴 그대로 (안내용), word = 조사를 뗀 말 (검색용)
  const leftovers = rest
    .split(/[\s,.!?·/~]+/)
    .map((token) => ({ original: token.trim(), word: stripParticle(token.trim()) }))
    .filter(({ original, word }) => word && !isFiller(original) && !isFiller(word));

  const understood = Boolean(
    conditions.categoryGroup || conditions.diet || conditions.sugar.length || conditions.exclude.length
      || conditions.sort !== 'recommend',
  );

  if (understood) {
    // 조건을 찾았다면: 실제 상품에 있는 말만 검색어로 쓰고, 나머지는 '이해하지 못한 말'
    for (const { original, word } of leftovers) {
      if (products.some((product) => matchesKeyword(product, word))) keywordWords.push(word);
      else miss.push(original);
    }
  } else {
    // 조건이 하나도 없다면: 평범한 키워드 검색
    keywordWords.push(...leftovers.map(({ word }) => word));
  }

  conditions.keyword = [...new Set(keywordWords)].join(' ');
  return { conditions, understood, miss, hints };
}
