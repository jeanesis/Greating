/* =========================================================================
   search.js — 대화형 검색의 처리 단계 (docs/12_brand_renewal_proposal.md 4.5)

     ① 사용자 메시지
     ② 조건 추출      CONDITION_EXTRACTOR.extract()   ← 지금: 키워드 규칙(nlParser.js)
     ③ 조건 JSON      mergeConditions() + normalizeConditions()
     ④ 검색 엔진      searchProducts()                ← filters.js (05 문서 규칙 그대로)
     ⑤ 결과 반환      runSearchPipeline()의 돌려주는 값
     ⑥ 화면 표시      views.js renderChat()

   나중에 LLM(OpenAI·Claude API 등)을 붙일 때는 ② 추출기만 바꾼다.
   LLM은 '조건 JSON'만 만들고, 상품 판정(알레르기·식단·당류)은 언제나 ④의 규칙이 한다.
   API 키는 브라우저 코드에 넣지 않는다 (서버 함수를 따로 두어야 한다).
   ========================================================================= */

/**
 * 조건 추출기. 같은 모양의 객체를 하나 더 만들어 CONDITION_EXTRACTOR에 넣으면 바뀐다.
 *  id    : 'rule' | 'llm' …
 *  label : 화면에 보여줄 이름. 실제 AI 모델이 아니면 'AI'라고 쓰지 않는다.
 *  extract(message, products) → { conditions, understood, miss, hints }
 */
const RULE_EXTRACTOR = {
  id: 'rule',
  label: '규칙 기반',
  isLLM: false,
  extract(message, products) {
    return parseQuery(message, products);
  },
};

let CONDITION_EXTRACTOR = RULE_EXTRACTOR;

// "처음부터 다시" 같은 말: 이전 조건을 버리고 새로 해석한다
const CHAT_RESET_PATTERN = /처음부터|새로\s*찾|다시\s*찾|다\s*지우|모두\s*지우|전부\s*지우|초기화/;
// 조건을 빼 달라는 말: 이번 단계에서는 해석하지 않고 안내만 한다
const CHAT_REMOVE_PATTERN = /괜찮아|괜찮은|상관\s*없|빼지\s*마|빼지\s*말|다시\s*넣|포함해도/;

function cloneConditions(c) {
  return { ...c, sugar: [...c.sugar], exclude: [...c.exclude] };
}

/**
 * 이어서 묻기: 이전 조건 + 새로 읽은 조건 → 다음 조건 (12 문서 4.4)
 *  알레르기 제외·당류 : 더한다
 *  식단 유형·카테고리 : 바꾼다 (식단은 하나만, 카테고리를 바꿔도 다른 조건 유지)
 *  검색어·정렬        : 새로 말한 것이 있으면 바꾼다
 */
function mergeConditions(prev, parsed) {
  const next = cloneConditions(prev);
  next.exclude = ALLERGEN_KEYS.filter((k) => prev.exclude.includes(k) || parsed.exclude.includes(k));
  next.sugar = SUGAR_KEYS.filter((k) => prev.sugar.includes(k) || parsed.sugar.includes(k));
  if (parsed.diet) {
    next.diet = parsed.diet;
    next.dietConf = parsed.dietConf;
    next.pescoOk = false;
  }
  if (parsed.categoryGroup) {
    next.categoryGroup = parsed.categoryGroup;
    next.subcategory = parsed.subcategory;
  }
  if (parsed.keyword) next.keyword = parsed.keyword;
  if (parsed.sort && parsed.sort !== 'recommend') next.sort = parsed.sort;
  return normalizeConditions(next);
}

/** 조건 하나하나를 칩으로 보여줄 목록 (type·key는 지우기 버튼에 쓴다) */
function conditionItems(c) {
  const items = [];
  if (c.keyword) items.push({ type: 'keyword', key: '', label: `"${c.keyword}"` });
  if (c.categoryGroup) {
    items.push({
      type: c.subcategory ? 'subcategory' : 'category',
      key: '',
      label: c.subcategory ? `${categoryGroupLabel(c.categoryGroup)} › ${subcategoryLabel(c.subcategory)}` : categoryGroupLabel(c.categoryGroup),
    });
  }
  if (c.diet) items.push({ type: 'diet', key: c.diet, label: dietConditionLabel(c) });
  for (const key of c.sugar) items.push({ type: 'sugar', key, label: sugarLabel(key) });
  for (const key of c.exclude) items.push({ type: 'allergen', key, label: `${allergenLabel(key)} 제외` });
  if (c.sort && c.sort !== 'recommend') items.push({ type: 'sort', key: c.sort, label: SORTS[c.sort] });
  return items;
}

/** 조건 하나 빼기 (칩의 ×, "이 조건을 빼면" 제안) */
function removeCondition(c, type, key) {
  const next = cloneConditions(c);
  if (type === 'keyword') next.keyword = '';
  if (type === 'category') Object.assign(next, { categoryGroup: '', subcategory: '' });
  if (type === 'subcategory') next.subcategory = '';
  if (type === 'diet') Object.assign(next, { diet: '', dietConf: false, pescoOk: false, dietUnknown: false });
  if (type === 'sugar') next.sugar = next.sugar.filter((k) => k !== key);
  if (type === 'allergen') next.exclude = next.exclude.filter((k) => k !== key);
  if (type === 'sort') next.sort = 'recommend';
  return normalizeConditions(next);
}

/** 두 조건의 차이 → [{ kind: 'add'|'remove'|'change', label, from? }] */
function diffConditions(prev, next) {
  const before = new Map(conditionItems(prev).map((i) => [`${i.type === 'subcategory' ? 'category' : i.type}:${i.type === 'diet' || i.type === 'sort' ? '' : i.key}`, i]));
  const after = new Map(conditionItems(next).map((i) => [`${i.type === 'subcategory' ? 'category' : i.type}:${i.type === 'diet' || i.type === 'sort' ? '' : i.key}`, i]));
  const changes = [];
  for (const [id, item] of after) {
    const old = before.get(id);
    if (!old) changes.push({ kind: 'add', label: item.label });
    else if (old.label !== item.label) changes.push({ kind: 'change', label: item.label, from: old.label });
  }
  for (const [id, item] of before) if (!after.has(id)) changes.push({ kind: 'remove', label: item.label });
  return changes;
}

/** 결과가 없을 때: 조건 하나를 빼면 몇 개가 나오는지 (많은 순 최대 3개) */
function relaxSuggestions(c, products) {
  return conditionItems(c)
    .filter((i) => i.type !== 'sort')
    .map((i) => ({ ...i, count: searchProducts(products, removeCondition(c, i.type, i.key)).products.length }))
    .filter((i) => i.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, 3);
}

/**
 * 메시지 하나를 처리한다.
 * @param {string} message
 * @param {object|null} prev  이전 조건 (새 대화면 null, 내 기준이 있으면 그 조건)
 * @param {{fromProfile?: boolean}} opts  prev가 '내 기준'이면 true: 조건으로 못 읽은 말도 검색어로 쓴다
 * @param {object[]} products
 * @returns {{ extractor, understood, reset, conditions, changes, miss, hints, removeAsked, keptPrevious }}
 *   conditions 는 그대로 JSON으로 저장·전송할 수 있는 검색 조건이다.
 */
function runSearchPipeline(message, prev, products, { fromProfile = false } = {}) {
  const text = String(message || '').trim();
  const reset = Boolean(prev) && CHAT_RESET_PATTERN.test(text);
  const base = prev && !reset ? prev : null;
  const parsed = CONDITION_EXTRACTOR.extract(text.replace(CHAT_RESET_PATTERN, ' '), products);
  const removeAsked = Boolean(base) && CHAT_REMOVE_PATTERN.test(text);

  let conditions;
  let keptPrevious = false;
  if (!base) {
    conditions = normalizeConditions(cloneConditions(parsed.conditions));
  } else if (!parsed.understood && !fromProfile) {
    // 이어서 묻는데 조건으로 바꿀 말이 없으면 이전 조건을 그대로 둔다 ("고마워" → 검색어 "고마워"가 되지 않게)
    conditions = cloneConditions(base);
    keptPrevious = true;
  } else {
    conditions = mergeConditions(base, parsed.conditions);
  }
  const miss = keptPrevious
    ? parsed.miss.concat(parsed.conditions.keyword ? parsed.conditions.keyword.split(' ') : [])
    : parsed.miss;

  return {
    extractor: { id: CONDITION_EXTRACTOR.id, label: CONDITION_EXTRACTOR.label, isLLM: CONDITION_EXTRACTOR.isLLM },
    understood: parsed.understood,
    reset,
    conditions,
    changes: base ? diffConditions(base, conditions) : [],
    miss: [...new Set(miss)],
    hints: parsed.hints,
    removeAsked,
    keptPrevious,
  };
}
