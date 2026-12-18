/* =========================================================================
   label.js — 성분표(원재료명) 글을 규칙으로 읽기 (규칙 기반 시연판)
   - 사진 속 글자를 자동으로 읽는 기능(OCR·AI 비전)은 아직 없다.
     사용자가 사진을 보며 옮겨 적은 원재료명 글을 아래 단어표로 확인한다.
   - 단어표에 없는 원재료는 판단하지 않는다. "걸리는 단어 없음"은 "안전함"이 아니다.
   ========================================================================= */

// [단어, 알레르기 코드 또는 '', 식품군(05 문서 10.2) 또는 '']. 긴 단어부터 찾는다
const LABEL_WORDS = [
  // 유제품 (우유)
  ['카제인나트륨', 'milk', 'dairy'], ['카제인', 'milk', 'dairy'], ['우유단백', 'milk', 'dairy'],
  ['전지분유', 'milk', 'dairy'], ['탈지분유', 'milk', 'dairy'], ['혼합분유', 'milk', 'dairy'], ['분유', 'milk', 'dairy'],
  ['유청단백', 'milk', 'dairy'], ['유청분말', 'milk', 'dairy'], ['유청', 'milk', 'dairy'], ['유당', 'milk', 'dairy'],
  ['유크림', 'milk', 'dairy'], ['생크림', 'milk', 'dairy'], ['연유', 'milk', 'dairy'], ['버터', 'milk', 'dairy'],
  ['치즈', 'milk', 'dairy'], ['요구르트', 'milk', 'dairy'], ['요거트', 'milk', 'dairy'], ['발효유', 'milk', 'dairy'],
  ['우유', 'milk', 'dairy'], ['유제품', 'milk', 'dairy'],
  // 달걀
  ['전란액', 'egg', 'egg'], ['전란', 'egg', 'egg'], ['난백', 'egg', 'egg'], ['난황', 'egg', 'egg'],
  ['계란', 'egg', 'egg'], ['달걀', 'egg', 'egg'], ['난류', 'egg', 'egg'], ['마요네즈', 'egg', 'egg'],
  // 대두
  ['분리대두단백', 'soy', ''], ['대두레시틴', 'soy', ''], ['대두유', 'soy', ''], ['대두', 'soy', ''],
  ['간장', 'soy', ''], ['된장', 'soy', ''], ['두부', 'soy', ''], ['두유', 'soy', ''], ['콩', 'soy', ''],
  // 밀
  ['밀가루', 'wheat', ''], ['소맥분', 'wheat', ''], ['밀전분', 'wheat', ''], ['글루텐', 'wheat', ''], ['밀', 'wheat', ''],
  // 땅콩·견과류
  ['땅콩버터', 'peanut', ''], ['피넛버터', 'peanut', ''], ['땅콩', 'peanut', ''], ['피넛', 'peanut', ''],
  ['아몬드', 'tree_nuts', ''], ['호두', 'tree_nuts', ''], ['캐슈넛', 'tree_nuts', ''], ['헤이즐넛', 'tree_nuts', ''],
  ['피칸', 'tree_nuts', ''], ['마카다미아', 'tree_nuts', ''], ['피스타치오', 'tree_nuts', ''], ['잣', 'tree_nuts', ''],
  ['견과류', 'tree_nuts', ''],
  // 메밀
  ['메밀', 'buckwheat', ''],
  // 갑각류
  ['갑각류', 'crustacean', 'fish_seafood'], ['새우', 'crustacean', 'fish_seafood'], ['꽃게', 'crustacean', 'fish_seafood'],
  ['게살', 'crustacean', 'fish_seafood'], ['크랩', 'crustacean', 'fish_seafood'], ['랍스터', 'crustacean', 'fish_seafood'],
  ['게', 'crustacean', 'fish_seafood'],
  // 알레르기 8종은 아니지만 식단 판정에 쓰는 동물성 원료
  ['어간장', '', 'fish_seafood'], ['멸치', '', 'fish_seafood'], ['참치', '', 'fish_seafood'], ['연어', '', 'fish_seafood'],
  ['어육', '', 'fish_seafood'], ['생선', '', 'fish_seafood'], ['오징어', '', 'fish_seafood'], ['굴소스', '', 'fish_seafood'],
  ['닭고기', '', 'poultry'], ['계육', '', 'poultry'], ['치킨', '', 'poultry'], ['닭', '', 'poultry'],
  ['돼지고기', '', 'red_meat'], ['돈육', '', 'red_meat'], ['쇠고기', '', 'red_meat'], ['소고기', '', 'red_meat'],
  ['우육', '', 'red_meat'], ['라드', '', 'red_meat'], ['우지', '', 'red_meat'], ['베이컨', '', 'red_meat'],
  ['벌꿀', '', 'honey'], ['꿀', '', 'honey'],
  ['젤라틴', '', 'animal_other'], ['코치닐', '', 'animal_other'], ['카민', '', 'animal_other'],
  // 이름에 다른 단어가 들어 있지만 해당하지 않는 것 (먼저 찾아서 비워 둔다)
  ['코코아버터', '', ''], ['카카오버터', '', ''], ['시어버터', '', ''], ['코코넛밀크', '', ''], ['아이스크림', '', ''],
];

// 같은 제조시설 안내 문장 (혼입 가능)
const LABEL_CROSS_CUE = /(같은|동일한?|함께)\s*(제조)?\s*(시설|공정|라인)|혼입/;

const LABEL_SAMPLE = '원재료명: 밀가루(밀), 설탕, 쇼트닝, 전지분유, 코코아분말, 정제소금, 바닐라향\n땅콩 사용 제품과 같은 제조시설에서 제조하고 있습니다.';

const isHangul = (ch) => /[가-힣]/.test(ch || '');

/**
 * 원재료명 글 → 찾은 단어와 판정
 * @returns {{ hits, allergens: {key: 'contains'|'cross'}, groups: string[], text }}
 *   hits: [{ start, end, word, allergen, group, kind: 'contains'|'cross'|'none' }]
 */
function analyzeLabel(text) {
  const src = String(text || '');
  const taken = new Array(src.length).fill(false);
  const hits = [];
  // 문장(줄·마침표)마다 혼입 안내 문장인지 표시
  const crossAt = new Array(src.length).fill(false);
  const sentence = /[^\n.。]+/g;
  let m;
  while ((m = sentence.exec(src))) {
    if (LABEL_CROSS_CUE.test(m[0])) for (let i = m.index; i < m.index + m[0].length; i += 1) crossAt[i] = true;
  }
  const words = [...LABEL_WORDS].sort((a, b) => b[0].length - a[0].length);
  for (const [word, allergen, group] of words) {
    let from = 0;
    while (true) {
      const at = src.indexOf(word, from);
      if (at < 0) break;
      from = at + 1;
      const end = at + word.length;
      if (taken.slice(at, end).some(Boolean)) continue;
      // 한 글자 단어(밀·콩·게·닭·꿀·잣)는 앞뒤가 한글이 아닐 때만 (예: "(밀)", "꿀 2%")
      if (word.length === 1 && (isHangul(src[at - 1]) || isHangul(src[end]))) continue;
      for (let i = at; i < end; i += 1) taken[i] = true;
      if (!allergen && !group) continue; // 예외 단어
      hits.push({ start: at, end, word, allergen, group, kind: crossAt[at] ? 'cross' : 'contains' });
    }
  }
  hits.sort((a, b) => a.start - b.start);

  const allergens = {};
  for (const h of hits) {
    if (!h.allergen) continue;
    if (h.kind === 'contains' || !allergens[h.allergen]) allergens[h.allergen] = h.kind;
  }
  const groups = [...new Set(hits.filter((h) => h.kind === 'contains' && h.group).map((h) => h.group))];
  return { text: src, hits, allergens, groups };
}

/** 식단 유형 하나에 대한 판정: 'ok' | 'bad' | 'unsure' + 걸린 식품군 */
function labelDietVerdict(result, type) {
  if (type === 'flexitarian') return { verdict: 'ok', groups: [] };
  if (type === 'fruitarian') return { verdict: 'unsure', groups: [] }; // 과일·견과 외 재료를 단어표로 가릴 수 없다
  const bad = result.groups.filter((g) => dietExcludes(type).includes(g));
  return { verdict: bad.length ? 'bad' : 'ok', groups: bad };
}

/**
 * 내 기준과 견주기 → { items: [{ label, state: 'ok'|'bad'|'warn'|'unsure', note }], okCount, total, verdict }
 *  verdict: 'mismatch'(하나라도 걸림) | 'caution'(혼입·판단 어려움) | 'match'(찾은 단어 중 걸리는 것 없음)
 */
function labelProfileCheck(result, profile) {
  const items = [];
  if (profile && profile.diet) {
    const d = labelDietVerdict(result, profile.diet);
    items.push({
      label: dietShort(profile.diet),
      state: d.verdict === 'bad' ? 'bad' : d.verdict === 'unsure' ? 'unsure' : 'ok',
      note: d.verdict === 'bad' ? `${d.groups.map((g) => FOOD_GROUP_LABEL[g]).join('·')} 들어 있음`
        : d.verdict === 'unsure' ? '단어표로 판단하기 어려워요' : '걸리는 단어 없음',
    });
  }
  for (const key of profile ? profile.exclude : []) {
    const s = result.allergens[key];
    items.push({
      label: `${allergenLabel(key)} 없음`,
      state: s === 'contains' ? 'bad' : s === 'cross' ? 'warn' : 'ok',
      note: s === 'contains' ? '들어 있음' : s === 'cross' ? '같은 시설 제조 (혼입 가능)' : '걸리는 단어 없음',
    });
  }
  const okCount = items.filter((i) => i.state === 'ok').length;
  const verdict = items.some((i) => i.state === 'bad') ? 'mismatch'
    : items.some((i) => i.state !== 'ok') ? 'caution' : 'match';
  return { items, okCount, total: items.length, verdict };
}
