// 필터 규칙과 문장 해석기 시험. 실행: node tests/unit.test.js (설치할 것 없음)
const path = require('path');
const ROOT = path.join(__dirname, '..');
const fs = require('fs'), vm = require('vm');
const ctx = { console, URLSearchParams }; vm.createContext(ctx);
for (const f of ['data.js','diet.js','filters.js','nlParser.js']) vm.runInContext(fs.readFileSync(path.join(ROOT,'js',f),'utf8'), ctx);
const data = JSON.parse(fs.readFileSync(path.join(ROOT,'data','products.json'),'utf8'));
vm.runInContext('CODES = data.codes; META = data.meta', Object.assign(ctx,{data}));
const P = data.products; let fail = 0;
const ids = (r) => r.products.map(p=>p.id).join(',');
function eq(name, got, want){ const ok = JSON.stringify(got)===JSON.stringify(want); if(!ok) fail++; console.log((ok?'PASS ':'FAIL ')+name+(ok?'':`\n   got  ${JSON.stringify(got)}\n   want ${JSON.stringify(want)}`)); }
const C = (o)=>Object.assign(ctx.emptyConditions(), o);
// 카테고리 개편(스키마 1.3) 전의 '과자'(snack)·'음료·우유'(beverage) 상품. 예전 기대 결과를 그대로 확인하는 데 쓴다:
// 새 대분류로 검색한 결과에서 예전 상품만 남기면 예전 결과와 같아야 한다 (필터 규칙은 카테고리와 독립)
const OLD_SNACK = new Set('P001 P002 P003 P004 P005 P006 P007 P008 P009 P028 P029 P030 P031 P032'.split(' '));
const OLD_BEV = new Set('P022 P023 P024 P043 P044 P045 P046'.split(' '));
const only = (set) => (r) => ({ ...r, products: r.products.filter(p=>set.has(p.id)) });
const snack = (o) => only(OLD_SNACK)(ctx.searchProducts(P, C({categoryGroup:'snack_treat', ...o})));
// 예전 '과자' 14개 = 새 중분류 스낵·감자칩 + 비스킷·크래커 + 쌀과자·전통과자. 숨긴 개수는 이 세 중분류의 합으로 본다
const OLD_SNACK_SUBS = ['snack_treat.chips','snack_treat.biscuit','snack_treat.rice_traditional'];
const hiddenInOldSnack = (o, key) => OLD_SNACK_SUBS.map(sub => ctx.searchProducts(P, C({categoryGroup:'snack_treat', subcategory:sub, ...o})))
  .reduce((n, r) => n + (key ? r.hidden[key] : r.hiddenCount), 0);
const bev = (o) => only(OLD_BEV)(ctx.searchProducts(P, C(o)));
// 05 문서 7.3 기대 결과
eq('S1 비건 과자', ids(snack({diet:'vegan'})), 'P001,P002,P006,P007,P028,P031,P032');
eq('S1 확인된 비건 과자', ids(snack({diet:'vegan',dietConf:true})), 'P001,P002,P028,P031');
const s2 = snack({exclude:['milk','peanut']});
eq('S2 기본', [ids(s2), hiddenInOldSnack({exclude:['milk','peanut']})], ['P001,P002,P005,P006,P028,P031,P032', 2]);
eq('S2 미확인 보기', ids(snack({exclude:['milk','peanut'],showUnknown:true})), 'P001,P002,P005,P006,P028,P031,P032,P007,P008');
eq('S3 기본', ids(snack({diet:'vegan',exclude:['milk','peanut']})), 'P001,P002,P006,P028,P031,P032');
eq('부분 미확인 P023: 밀 제외 시 숨김', ctx.searchProducts(P,C({subcategory:'dairy_alt.plant_milk',categoryGroup:'dairy_alt',exclude:['wheat']})).hiddenCount, 1);
eq('P023: 우유 제외는 표시', ids(bev({exclude:['milk']})), 'P022,P023,P043,P044,P045');
eq('전체 88개', ctx.searchProducts(P,C({})).products.length, 88);
// 문장 해석
const veg = (c)=> c.diet==='vegan' ? (c.dietConf ? 'confirmed' : 'vegan') : (c.diet || 'all');
const parse = (t)=>{ const r = ctx.parseQuery(t,P); const c=r.conditions; return {kw:c.keyword,cat:c.subcategory||c.categoryGroup,vegan:veg(c),ex:c.exclude,miss:r.miss,u:r.understood}; };
eq('우유랑 땅콩 없는 비건 과자 찾아줘', parse('우유랑 땅콩 없는 비건 과자 찾아줘'), {kw:'',cat:'snack_treat',vegan:'vegan',ex:['milk','peanut'],miss:[],u:true});
eq('비건 초콜릿', parse('비건 초콜릿'), {kw:'',cat:'snack_treat.chocolate',vegan:'vegan',ex:[],miss:[],u:true});
eq('우유 빼고 라면', parse('우유 빼고 라면'), {kw:'',cat:'noodle_bunsik',vegan:'all',ex:['milk'],miss:[],u:true});
eq('인증된 비건 간식 (간식 = 과자·간식)', parse('인증된 비건 간식'), {kw:'',cat:'snack_treat',vegan:'confirmed',ex:[],miss:[],u:true});
eq('글루텐프리 과자', parse('글루텐프리 과자'), {kw:'',cat:'snack_treat',vegan:'all',ex:['wheat'],miss:[],u:true});
eq('밀크초콜릿 (밀 오인 없음)', parse('밀크초콜릿'), {kw:'밀크',cat:'snack_treat.chocolate',vegan:'all',ex:[],miss:[],u:true});
eq('메밀 (밀 오인 없음)', parse('메밀 없는 면'), {kw:'면',cat:'',vegan:'all',ex:['buckwheat'],miss:[],u:true});
eq('땅콩 과자 (제외 아님)', parse('땅콩 과자'), {kw:'땅콩',cat:'snack_treat',vegan:'all',ex:[],miss:[],u:true});
eq('감자칩', parse('감자칩'), {kw:'감자',cat:'snack_treat.chips',vegan:'all',ex:[],miss:[],u:true});
eq('맛있는 비건 과자', parse('맛있는 비건 과자'), {kw:'',cat:'snack_treat',vegan:'vegan',ex:[],miss:['맛있는'],u:true});
eq('카페라떼 (일반 검색)', parse('카페라떼'), {kw:'카페라떼',cat:'',vegan:'all',ex:[],miss:[],u:false});
eq('계란이랑 견과류 알레르기 있어요', parse('계란이랑 견과류 알레르기 있어요'), {kw:'',cat:'',vegan:'all',ex:['egg','tree_nuts'],miss:[],u:true});
eq('새우 없는 과자', parse('새우 없는 과자'), {kw:'',cat:'snack_treat',vegan:'all',ex:['crustacean'],miss:[],u:true});
eq('포도 젤리 (조사 오인 없음)', parse('포도 젤리'), {kw:'포도',cat:'snack_treat.jelly',vegan:'all',ex:[],miss:[],u:true});
// 정렬
const firstSorted = (sort) => snack({sort}).products;
eq('낮은 가격순', firstSorted('price').map(p=>p.priceKrw).every((v,i,a)=>!i||a[i-1]<=v), true);
eq('100g당 가격순', firstSorted('unit').map(ctx.unitPrice).every((v,i,a)=>!i||a[i-1]<=v), true);
eq('열량 낮은순: 영양정보 없는 상품은 맨 뒤', firstSorted('kcal').slice(-1)[0].id, 'P008');
eq('단백질 높은순', firstSorted('protein')[0].id, 'P032');
// 새 카테고리 문장 해석
eq('우유 없는 아이스크림', parse('우유 없는 아이스크림'), {kw:'',cat:'bakery_dessert.ice_cream',vegan:'all',ex:['milk'],miss:[],u:true});
eq('비건 만두', parse('비건 만두'), {kw:'',cat:'ready_meal.dumpling',vegan:'vegan',ex:[],miss:[],u:true});
eq('계란 없는 마요네즈', parse('계란 없는 마요네즈'), {kw:'',cat:'sauce_seasoning.ketchup_mayo',vegan:'all',ex:['egg'],miss:[],u:true});
eq('치즈 크래커 (치즈는 카테고리 아님)', parse('치즈 크래커'), {kw:'치즈',cat:'snack_treat.biscuit',vegan:'all',ex:[],miss:[],u:true});
// 주소 왕복
const c0 = C({keyword:'감자',categoryGroup:'snack_treat',subcategory:'snack_treat.chips',diet:'vegan',dietConf:true,exclude:['peanut','milk'],showUnknown:true,sort:'unit'});
const h = ctx.searchHash(c0); const back = ctx.conditionsFromParams(new URLSearchParams(h.split('?')[1]));
eq('주소 왕복', back, Object.assign({}, c0, {exclude:['milk','peanut']}));

// ---------- 식단 유형·당류 (05 문서 10장, 10.9 결정) ----------
const D = (id,t,pesco=false)=>{ const r=ctx.dietResult(byId[id],t,pesco); return r.status+'/'+r.verification; };
const S = (id)=>ctx.sugarResult(byId[id]);
const byId = Object.fromEntries(P.map(p=>[p.id,p]));
const want = {vegan:'suitable',not_vegan:'not_suitable',unknown:'unknown'};
eq('비건 계산 결과 = 기존 vegan 필드 (88개 전부)', P.filter(p=>{const r=ctx.dietResult(p,'vegan');return r.status!==want[p.vegan.status]||r.verification!==p.vegan.verification;}).map(p=>p.id), []);
eq('ingredientDetails 개수·이름 = ingredients', P.filter(p=>p.ingredients&&(p.ingredientDetails.length!==p.ingredients.length||p.ingredientDetails.some((d,i)=>d.name!==p.ingredients[i]))).map(p=>p.id), []);
eq('유제품 원재료 ↔ 우유 포함', P.filter(p=>(p.ingredientDetails||[]).some(d=>d.group==='dairy')&&p.allergens.milk!=='contains').map(p=>p.id), []);
eq('달걀 원재료 ↔ 달걀 포함', P.filter(p=>(p.ingredientDetails||[]).some(d=>d.group==='egg')&&p.allergens.egg!=='contains').map(p=>p.id), []);
eq('감미료에는 종류가 있음', P.filter(p=>(p.ingredientDetails||[]).some(d=>d.sugarRole==='sweetener'&&!d.sweetenerKind)).map(p=>p.id), []);
eq('P004 버터 쿠키: 락토 오보 추정, 락토·오보 아님', [D('P004','lacto_ovo_vegetarian'),D('P004','lacto_vegetarian'),D('P004','ovo_vegetarian')], ['suitable/estimated','not_suitable/confirmed','not_suitable/confirmed']);
eq('P022 비건 표기 → 락토 오보 확인 (더 엄격한 유형에서 도출)', [D('P022','lacto_ovo_vegetarian'), ctx.dietResult(byId.P022,'lacto_ovo_vegetarian').basis], ['suitable/confirmed','derived_from_stricter']);
eq('프루테리언: 원재료 전부 과일·견과만 (P074 아몬드, P076 망고)', P.filter(p=>ctx.dietResult(p,'fruitarian').status==='suitable').map(p=>p.id), ['P074','P076']);
eq('프루테리언: 과일맛 캔디 P015·과일 젤리 P017은 아님', [D('P015','fruitarian'),D('P017','fruitarian')], ['not_suitable/confirmed','not_suitable/confirmed']);
eq('프루테리언은 비건 인증으로 도출하지 않음 (P048)', D('P048','fruitarian'), 'not_suitable/confirmed');
eq('꿀: 비건 아님, 락토 오보는 추정 (P027)', [D('P027','vegan'),D('P027','lacto_ovo_vegetarian')], ['not_suitable/confirmed','suitable/estimated']);
eq('폴로: 닭가슴살 해당, 생선은 기본 제외', [D('P087','pollo_vegetarian'),D('P087','pesco_vegetarian'),D('P021','pollo_vegetarian')], ['suitable/estimated','not_suitable/confirmed','not_suitable/confirmed']);
eq('폴로 + 생선 허용 옵션: 멸치 비빔면 해당', D('P021','pollo_vegetarian',true), 'suitable/estimated');
eq('유래 불명 원료 → 판단 불가 (P018 젤화제)', D('P018','lacto_ovo_vegetarian'), 'unknown/unknown');
eq('원재료 없음 → 판단 불가 (P008)', D('P008','pesco_vegetarian'), 'unknown/unknown');
eq('플렉시테리언 식물성 정도', ['P001','P004','P005','P087','P020','P008'].map(id=>ctx.plantLevel(byId[id])), ['plant_only','vegetarian','with_fish','with_poultry','with_meat','unknown']);
const sug = (id)=>{const r=S(id);return ['low','no_added','zero','sweetener_only'].map(k=>r[k].status[0]).join('')+' '+r.sweetenerProfile;};
eq('P022 무가당 두유: 저당·무가당, 제로 슈거 아님 (0.5는 미만 아님)', sug('P022'), 'ssnn none');
eq('P022 무가당 판정은 포장 표기가 아니라 원재료 추정', [S('P022').no_added.verification, S('P022').labelClaims[0].verificationStatus], ['estimated','unverified']);
eq('P046 흰우유: 무가당이어도 당류 5g', [sug('P046'), S('P046').value], ['nsnn none', 5]);
eq('P036 곤약젤리: 제로 슈거지만 무가당·100% 대체당 아님 (혼합)', sug('P036'), 'snsn mixed');
eq('P086 프로틴: 100% 대체당이어도 제로 슈거 아님', sug('P086'), 'ssns sweetener_only');
eq('P085 쉐이크: 감미료가 있어도 무가당 (별도 구분)', sug('P085'), 'ssns sweetener_only');
eq('P035 민트캔디: 네 가지 모두', sug('P035'), 'ssss sweetener_only');
eq('P018 레몬 젤리스틱: 과당+스테비아 = 혼합', S('P018').sweetenerProfile, 'mixed');
eq('P019 간장(하위 원재료 없음) → 무가당 판단 불가', S('P019').no_added.status, 'unknown');
eq('저당 기준은 meta에서 읽음 (ml 2.5)', S('P023').low.threshold, 2.5);
// 검색
const r1 = snack({diet:'lacto_ovo_vegetarian'});
eq('과자 + 락토 오보', [ids(r1), hiddenInOldSnack({diet:'lacto_ovo_vegetarian'}, 'diet')], ['P001,P002,P003,P004,P006,P007,P009,P028,P029,P031,P032', 1]);
eq('과자 + 락토 오보 + 판단 불가 보기 → 맨 뒤', ids(snack({diet:'lacto_ovo_vegetarian',dietUnknown:true})).split(',').slice(-1)[0], 'P008');
eq('확인된 정보만: 표기·인증과 도출만', ids(bev({diet:'lacto_ovo_vegetarian',dietConf:true})), 'P022,P043,P044');
eq('당류 AND: 무가당 + 제로 슈거 음료', ids(bev({sugar:['no_added','zero']})), 'P043,P044,P045');
eq('100% 대체당 전체', ids(ctx.searchProducts(P,C({sugar:['sweetener_only']}))), 'P035,P085,P086');
const r2 = ctx.searchProducts(P,C({sugar:['no_added']}));
eq('무가당: 판단 불가 숨김 개수', r2.hidden.sugar, P.filter(p=>ctx.sugarResult(p).no_added.status==='unknown').length);
const flexAll = ctx.searchProducts(P,C({diet:'flexitarian'})).products.map(p=>ctx.plantLevel(p));
eq('플렉시테리언: 제외 없이 식물성 먼저', [flexAll.length, flexAll[0], flexAll.slice(-1)[0]], [88, 'plant_only', 'unknown']);
// 주소
const q = (s)=>ctx.conditionsFromParams(new URLSearchParams(s));
eq('예전 주소 vegan=confirmed → diet=vegan + 확인만', [q('vegan=confirmed').diet, q('vegan=confirmed').dietConf], ['vegan', true]);
eq('예전 주소 vegan=vegan → diet=vegan', [q('vegan=vegan').diet, q('vegan=vegan').dietConf], ['vegan', false]);
eq('폴로가 아니면 생선 허용 무시', q('diet=vegan&pescoOk=1').pescoOk, false);
const c1 = C({diet:'pollo_vegetarian',pescoOk:true,dietConf:true,dietUnknown:true,sugar:['zero','low'],sugarUnknown:true});
eq('새 조건 주소 왕복', ctx.conditionsFromParams(new URLSearchParams(ctx.searchHash(c1).split('?')[1])), Object.assign({}, c1, {sugar:['low','zero']}));
// 문장
const pd = (t)=>{ const r = ctx.parseQuery(t,P); const c=r.conditions; return {kw:c.keyword,cat:c.subcategory||c.categoryGroup,diet:c.diet,sugar:c.sugar,hint:r.hints.length,miss:r.miss}; };
eq('락토 오보 아이스크림', pd('락토 오보 아이스크림'), {kw:'',cat:'bakery_dessert.ice_cream',diet:'lacto_ovo_vegetarian',sugar:[],hint:0,miss:[]});
eq('오보 마요네즈', pd('오보 마요네즈'), {kw:'',cat:'sauce_seasoning.ketchup_mayo',diet:'ovo_vegetarian',sugar:[],hint:0,miss:[]});
eq('페스코 라면', pd('페스코 라면'), {kw:'',cat:'noodle_bunsik',diet:'pesco_vegetarian',sugar:[],hint:0,miss:[]});
eq('무가당 음료', pd('무가당 음료'), {kw:'',cat:'drink',diet:'',sugar:['no_added'],hint:0,miss:[]});
eq('제로 슈거 저당 음료', pd('제로 슈거 저당 음료'), {kw:'',cat:'drink',diet:'',sugar:['low','zero'],hint:0,miss:[]});
eq('채식 과자 → 비건 + 안내', pd('채식 과자'), {kw:'',cat:'snack_treat',diet:'vegan',sugar:[],hint:1,miss:[]});
eq('무설탕 캔디 → 조건 아님, 안내 + 검색어', pd('무설탕 캔디'), {kw:'무설탕',cat:'snack_treat.candy',diet:'',sugar:[],hint:1,miss:[]});
eq('에리스리톨 (감미료 이름은 검색어)', pd('에리스리톨'), {kw:'에리스리톨',cat:'',diet:'',sugar:[],hint:0,miss:[]});
// ---------- 카테고리 (05 문서 11장) ----------
const G = Object.keys(data.codes.categoryGroups), SUBS = data.codes.subcategories;
eq('대분류 10개 · 중분류 70개', [G.length, Object.keys(SUBS).length], [10, 70]);
eq('모든 상품이 있는 중분류 하나에 연결', P.every(p => SUBS[p.subcategory] && !('category' in p)), true);
eq('중분류의 대분류가 모두 존재', Object.values(SUBS).every(s => G.includes(s.group)), true);
eq('대분류별 상품 수 (11 문서 3.11)', ctx.categoryGroupKeys().map(g => P.filter(p => ctx.productGroup(p) === g).length), [9,10,7,38,11,4,3,1,5,0]);
eq('상품이 있는 중분류 40개', new Set(P.map(p => p.subcategory)).size, 40);
eq('처음 27개 매핑 (05 문서 11.4)', ['P022','P023','P024','P025','P026','P027','P019','P021'].map(id => byId[id].subcategory),
  ['dairy_alt.soy_milk','dairy_alt.plant_milk','drink.coffee','snack_treat.protein_bar','bakery_dessert.bread','bakery_dessert.cereal_bar','noodle_bunsik.bag_ramen','noodle_bunsik.cold_noodle']);
eq('대분류 검색 = 중분류 합', ctx.searchProducts(P,C({categoryGroup:'snack_treat'})).products.length,
  ctx.subcategoryKeys('snack_treat').reduce((n, sub) => n + ctx.searchProducts(P,C({categoryGroup:'snack_treat',subcategory:sub})).products.length, 0));
// 요청 예: 과자·간식 > 초콜릿 + 비건 + 저당 + 우유 제외 + 땅콩 제외 (모두 AND)
const ex = C({categoryGroup:'snack_treat',subcategory:'snack_treat.chocolate',diet:'vegan',sugar:['low'],exclude:['milk','peanut']});
const exIds = ctx.searchProducts(P, ex).products.map(p => p.id);
eq('조합 검색: 결과는 모두 초콜릿이고 조건을 모두 만족',
  exIds.every(id => byId[id].subcategory === 'snack_treat.chocolate' && ctx.dietCheck(byId[id], ex) === 'ok' && ctx.sugarCheck(byId[id], ex) === 'ok' && ctx.allergenCheck(byId[id], ex.exclude) === 'ok'), true);
eq('조합 검색: 지금 데이터에는 저당 비건 초콜릿이 없음 (0개 = 빈 결과 안내)', exIds.length, 0);
const exNoSugar = { ...ex, sugar: [] };
eq('조합 검색: 저당을 빼면 비건·우유·땅콩 제외 초콜릿 3개', ctx.searchProducts(P, exNoSugar).products.map(p => p.id).join(','), 'P010,P013,P033');
// 카테고리만 바꾸면 다른 조건은 그대로
const moved = ctx.withCategory(ex, 'snack_treat', 'snack_treat.jelly');
eq('카테고리 바꾸기: 다른 조건 유지', [moved.subcategory, moved.diet, moved.sugar, moved.exclude], ['snack_treat.jelly', 'vegan', ['low'], ['milk','peanut']]);
eq('카테고리 바꾸기: 원래 조건은 그대로 (복사)', [ex.subcategory, ex.exclude === moved.exclude], ['snack_treat.chocolate', false]);
eq('대분류와 맞지 않는 중분류는 버림', [ctx.withCategory(ex, 'drink', 'snack_treat.jelly').categoryGroup, ctx.withCategory(ex, 'drink', 'snack_treat.jelly').subcategory], ['drink', '']);
// 주소
eq('주소: cat + sub', [q('cat=snack_treat&sub=snack_treat.chocolate').categoryGroup, q('cat=snack_treat&sub=snack_treat.chocolate').subcategory], ['snack_treat', 'snack_treat.chocolate']);
eq('주소: sub만 있으면 대분류를 채움', q('sub=drink.coffee').categoryGroup, 'drink');
eq('주소: 맞지 않는 sub는 버림', q('cat=drink&sub=snack_treat.jelly').subcategory, '');
eq('주소: 없는 코드는 무시', [q('cat=meat&sub=x').categoryGroup, q('cat=meat&sub=x').subcategory], ['', '']);
eq('예전 주소: cat=snack → 과자·간식', q('cat=snack').categoryGroup, 'snack_treat');
eq('예전 주소: cat=ice_cream → 아이스크림·빙과', [q('cat=ice_cream').categoryGroup, q('cat=ice_cream').subcategory], ['bakery_dessert', 'bakery_dessert.ice_cream']);
eq('예전 주소: cat=protein → 카테고리 없음', q('cat=protein').categoryGroup, '');
eq('예전 주소 + 다른 조건 유지', [q('cat=beverage&diet=vegan&ex=milk').categoryGroup, q('cat=beverage&diet=vegan&ex=milk').diet, q('cat=beverage&diet=vegan&ex=milk').exclude], ['drink', 'vegan', ['milk']]);
// 문장
eq('과자 중 초콜릿 → 중분류로 좁힘', pd('과자 중에 비건 초콜릿').cat, 'snack_treat.chocolate');
eq('다른 대분류 두 개 → 앞의 것, 뒤는 못 알아들은 말', [pd('라면 초콜릿').cat, pd('라면 초콜릿').miss], ['noodle_bunsik', ['초콜릿']]);
eq('쌀과자 (과자보다 긴 단어 먼저)', pd('쌀과자').cat, 'snack_treat.rice_traditional');
eq('두유 → 유제품·대체유 > 두유', pd('무가당 두유').cat, 'dairy_alt.soy_milk');
eq('우유는 계속 알레르기 단어', pd('우유 없는 간식').cat, 'snack_treat');


// ---------- Greating 4단계: 예시 문장 · 대화형 검색 (12 문서 4.4·4.5) ----------
{
  // search.js·chat.js를 불러온다. 조건 이름표 함수(dietConditionLabel)는 views.js에서 그 함수만 가져온다
  const viewsSrc = fs.readFileSync(path.join(ROOT,'js','views.js'),'utf8');
  vm.runInContext(viewsSrc.match(/function dietConditionLabel\(c\) \{[\s\S]*?\n\}/)[0], ctx);
  const store = new Map();
  ctx.sessionStorage = { getItem: (k) => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)) };
  for (const f of ['search.js','chat.js','profile.js']) vm.runInContext(fs.readFileSync(path.join(ROOT,'js',f),'utf8'), ctx);
  const pc = (t) => { const r = ctx.parseQuery(t, P); const c = r.conditions;
    return { cat: c.subcategory || c.categoryGroup, diet: c.diet, sugar: c.sugar, ex: c.exclude, sort: c.sort, kw: c.keyword, hints: r.hints.length, miss: r.miss }; };
  eq('예시1 비건이면서 당류가 낮은 초콜릿', pc('비건이면서 당류가 낮은 초콜릿을 찾아줘.'),
    { cat:'snack_treat.chocolate', diet:'vegan', sugar:['low'], ex:[], sort:'recommend', kw:'', hints:0, miss:[] });
  eq('예시2 우유와 땅콩이 들어가지 않은 간식', pc('우유와 땅콩이 들어가지 않은 간식을 추천해줘.'),
    { cat:'snack_treat', diet:'', sugar:[], ex:['milk','peanut'], sort:'recommend', kw:'', hints:0, miss:[] });
  eq('예시3 락토 오보 고단백 간식 (단백질순 + 안내)', pc('락토 오보 식단에 맞는 고단백 간식을 찾아줘.'),
    { cat:'snack_treat', diet:'lacto_ovo_vegetarian', sugar:[], ex:[], sort:'protein', kw:'', hints:1, miss:[] });
  eq('예시4 설탕 대신 대체당 디저트', pc('설탕 대신 대체당을 사용한 디저트를 찾아줘.'),
    { cat:'bakery_dessert', diet:'', sugar:['sweetener_only'], ex:[], sort:'recommend', kw:'', hints:0, miss:[] });
  eq('예시2 결과에 우유·땅콩 포함 상품 없음', ctx.searchProducts(P, ctx.parseQuery('우유와 땅콩이 들어가지 않은 간식을 추천해줘.', P).conditions).products
    .some((p) => p.allergens.milk === 'contains' || p.allergens.peanut === 'contains'), false);
  eq('혼입 가능성 → 우유 제외 + 안내(거르지 않음)', [pc('우유 혼입 가능성도 없는 제품으로 보여줘.').ex, pc('우유 혼입 가능성도 없는 제품으로 보여줘.').hints], [['milk'], 1]);
  eq('우유 안 들어간 과자 → 제외', pc('우유 안 들어간 과자').ex, ['milk']);

  // 이어서 묻기
  const first = ctx.runSearchPipeline('우유와 땅콩이 들어가지 않은 간식을 추천해줘.', null, P);
  const more = ctx.runSearchPipeline('비건으로 보여줘', first.conditions, P);
  eq('이어서: 식단 더하기, 기존 조건 유지', [more.conditions.categoryGroup, more.conditions.exclude, more.conditions.diet], ['snack_treat', ['milk','peanut'], 'vegan']);
  eq('이어서: 바뀐 점 = 비건 추가', more.changes, [{ kind:'add', label:'비건' }]);
  const swap = ctx.runSearchPipeline('락토 오보로 바꿔줘', more.conditions, P);
  eq('이어서: 식단은 바꾼다', [swap.conditions.diet, swap.changes], ['lacto_ovo_vegetarian', [{ kind:'change', label:'락토 오보', from:'비건' }]]);
  const egg = ctx.runSearchPipeline('계란도 빼줘', swap.conditions, P);
  eq('이어서: 알레르기는 더한다', egg.conditions.exclude, ['milk','egg','peanut']);
  const thanks = ctx.runSearchPipeline('고마워', egg.conditions, P);
  eq('이어서: 못 알아들으면 이전 조건 유지', [thanks.keptPrevious, thanks.conditions.exclude, thanks.conditions.keyword], [true, ['milk','egg','peanut'], '']);
  const reset = ctx.runSearchPipeline('처음부터 다시 비건 초콜릿', egg.conditions, P);
  eq('처음부터: 이전 조건 버림', [reset.reset, reset.conditions.exclude, reset.conditions.subcategory], [true, [], 'snack_treat.chocolate']);
  eq('추출기는 규칙 기반 (LLM 아님)', [first.extractor.id, first.extractor.isLLM, first.extractor.label], ['rule', false, '규칙 기반']);

  // 조건 빼기 · 완화 제안
  const ex1 = ctx.parseQuery('비건이면서 당류가 낮은 초콜릿을 찾아줘.', P).conditions;
  const relax = ctx.relaxSuggestions(ex1, P);
  eq('예시1은 지금 데이터로 0개 → 완화 제안 1개 이상, 모두 결과 있음', [ctx.searchProducts(P, ex1).products.length, relax.length > 0, relax.every((r) => r.count > 0)], [0, true, true]);
  eq('조건 빼기: 중분류 × → 대분류로', [ctx.removeCondition(ex1, 'subcategory', '').categoryGroup, ctx.removeCondition(ex1, 'subcategory', '').subcategory], ['snack_treat', '']);

  // 대화 기록 (sessionStorage)
  const chat = ctx.emptyChat();
  ctx.chatSend(chat, '우유와 땅콩이 들어가지 않은 간식을 추천해줘.', P);
  ctx.chatSend(chat, '우유 혼입 가능성도 없는 제품으로 보여줘.', P);
  const last = chat.messages[chat.messages.length - 1];
  eq('대화: 메시지 4개, 마지막 응답에 혼입 안내', [chat.messages.length, last.hints.length, last.followUp], [4, 1, true]);
  const loaded = ctx.loadChat();
  eq('대화: 저장 후 다시 불러오기', [loaded.messages.length, loaded.conditions.exclude], [4, ['milk','peanut']]);
  ctx.chatRemoveCondition(chat, 'allergen', 'peanut');
  eq('대화: 조건 칩 × → 빼고 다시 찾기', [chat.conditions.exclude, ctx.assistantLead(chat.messages[chat.messages.length - 1])], [['milk'], '[땅콩 제외] 조건을 빼고 다시 찾았어요.']);
}


// ---------- 내 식단 기준 · 성분표 확인 (규칙 기반) ----------
{
  const ls = new Map();
  ctx.localStorage = { getItem: (k) => ls.has(k) ? ls.get(k) : null, setItem: (k, v) => ls.set(k, String(v)), removeItem: (k) => ls.delete(k) };
  for (const f of ['label.js']) vm.runInContext(fs.readFileSync(path.join(ROOT,'js',f),'utf8'), ctx);
  const prof = { diet: 'vegan', exclude: ['tree_nuts', 'crustacean'] };
  ctx.saveProfile(prof);
  eq('기준 저장·불러오기', ctx.loadProfile(), { diet: 'vegan', exclude: ['tree_nuts', 'crustacean'] });
  ctx.clearProfile();
  eq('기준 지우기', ctx.loadProfile(), null);
  eq('이상한 값은 버림', ctx.cleanProfile({ diet: 'x', exclude: ['milk', 'zzz'] }), { diet: '', exclude: ['milk'] });

  const r = ctx.analyzeLabel(vm.runInContext('LABEL_SAMPLE', ctx)); // const는 ctx 속성이 아니라서 직접 읽는다
  eq('예시 라벨: 밀·우유 함유, 땅콩 교차', r.allergens, { wheat: 'contains', milk: 'contains', peanut: 'cross' });
  eq('예시 라벨: 찾은 단어', r.hits.map((h) => h.word), ['밀가루', '밀', '전지분유', '땅콩']);
  const chk = ctx.labelProfileCheck(r, prof);
  eq('내 기준(비건+견과류+갑각류) → 불일치 2/3', [chk.verdict, chk.okCount, chk.total], ['mismatch', 2, 3]);
  eq('땅콩 제외 기준 → 교차는 주의', ctx.labelProfileCheck(r, { diet: '', exclude: ['peanut'] }).verdict, 'caution');
  eq('락토는 유제품 괜찮음', ctx.labelDietVerdict(r, 'lacto_vegetarian').verdict, 'ok');
  eq('프루테리언은 단어표로 판단 어려움 (일치로 올리지 않음)', ctx.labelDietVerdict(r, 'fruitarian').verdict, 'unsure');
  eq('메밀국수: 밀로 잘못 읽지 않음', Object.keys(ctx.analyzeLabel('메밀, 소금').allergens), ['buckwheat']);
  eq('코코아버터는 유제품 아님', ctx.analyzeLabel('설탕, 코코아버터').groups, []);
  eq('벌꿀 → 비건 아님, 락토 오보 괜찮음', [ctx.labelDietVerdict(ctx.analyzeLabel('벌꿀(국산)'), 'vegan').verdict, ctx.labelDietVerdict(ctx.analyzeLabel('벌꿀(국산)'), 'lacto_ovo_vegetarian').verdict], ['bad', 'ok']);
  eq('카제인나트륨 → 유제품', ctx.analyzeLabel('카제인나트륨').allergens, { milk: 'contains' });

  // 새 대화는 내 기준에서 시작
  const chat = ctx.emptyChat();
  ctx.chatSend(chat, '초콜릿', P, { diet: 'vegan', exclude: ['milk'] });
  eq('내 기준 적용: 비건 + 우유 제외 + 초콜릿', [chat.conditions.diet, chat.conditions.exclude, chat.conditions.subcategory], ['vegan', ['milk'], 'snack_treat.chocolate']);
  eq('내 기준 적용 안내 문장', ctx.assistantLead(chat.messages[1]).startsWith('내 기준을 함께 적용했어요'), true);
}

console.log(fail ? `\n${fail}개 실패` : '\n모두 통과');
process.exit(fail?1:0);
