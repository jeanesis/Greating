/* =========================================================================
   chat.js — 대화 상태 (메시지 기록, 지금 조건)
   - 새로고침해도 대화가 남도록 sessionStorage에 저장한다 (탭을 닫으면 지워진다).
   - 서버로 보내는 것은 없다. 개인정보를 저장하지 않는다.
   ========================================================================= */

const CHAT_STORAGE_KEY = 'greating.chat.v1';
const CHAT_MAX_MESSAGES = 60;

/**
 * 대화 하나의 모양
 *  messages   : [{ id, role: 'user', text } | { id, role: 'assistant', kind, conditions, changes, miss, hints, ... }]
 *  conditions : 지금 조건 (검색 조건 객체) 또는 null
 */
function emptyChat() {
  return { messages: [], conditions: null, seq: 0 };
}

function loadChat() {
  try {
    const raw = sessionStorage.getItem(CHAT_STORAGE_KEY);
    if (!raw) return emptyChat();
    const saved = JSON.parse(raw);
    if (!Array.isArray(saved.messages)) return emptyChat();
    // 저장된 조건도 지금 코드표 기준으로 다시 정리한다 (데이터가 바뀌었을 수 있다)
    const fix = (c) => (c ? normalizeConditions({ ...emptyConditions(), ...c }) : null);
    saved.messages.forEach((m) => { if (m.conditions) m.conditions = fix(m.conditions); });
    return { messages: saved.messages, conditions: fix(saved.conditions), seq: saved.seq || saved.messages.length };
  } catch (error) {
    return emptyChat();
  }
}

function saveChat(chat) {
  try {
    sessionStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(chat));
  } catch (error) {
    // 저장 공간이 없거나 막혀 있어도 대화는 계속된다 (새로고침하면 사라질 뿐)
  }
}

function pushMessage(chat, message) {
  chat.seq += 1;
  chat.messages.push({ id: chat.seq, ...message });
  if (chat.messages.length > CHAT_MAX_MESSAGES) chat.messages = chat.messages.slice(-CHAT_MAX_MESSAGES);
}

/** 사용자 메시지 → 검색 처리 → 도우미 응답을 대화에 더한다 */
function chatSend(chat, text, products, profile = null) {
  const said = String(text || '').trim();
  if (!said) return chat;
  pushMessage(chat, { role: 'user', text: said });
  // 새 대화의 첫 질문: 내 기준(profile.js)이 있으면 그 조건에서 시작한다
  const fromProfile = !chat.conditions && hasProfile(profile);
  const prev = chat.conditions || (fromProfile ? profileConditions(profile) : null);
  const out = runSearchPipeline(said, prev, products, { fromProfile });
  chat.conditions = out.conditions;
  pushMessage(chat, {
    role: 'assistant',
    kind: 'search',
    extractor: out.extractor,
    understood: out.understood,
    followUp: chat.messages.filter((m) => m.role === 'assistant').length > 0,
    fromProfile,
    reset: out.reset,
    keptPrevious: out.keptPrevious,
    removeAsked: out.removeAsked,
    conditions: out.conditions,
    changes: out.changes,
    miss: out.miss,
    hints: out.hints,
  });
  saveChat(chat);
  return chat;
}

/** 조건 칩의 × 또는 "이 조건을 빼면" 제안 → 조건을 하나 빼고 다시 찾는다 */
function chatRemoveCondition(chat, type, key) {
  if (!chat.conditions) return chat;
  const before = chat.conditions;
  const after = removeCondition(before, type, key);
  chat.conditions = after;
  pushMessage(chat, {
    role: 'assistant',
    kind: 'edit',
    extractor: { id: CONDITION_EXTRACTOR.id, label: CONDITION_EXTRACTOR.label, isLLM: CONDITION_EXTRACTOR.isLLM },
    conditions: after,
    changes: diffConditions(before, after),
    miss: [],
    hints: [],
  });
  saveChat(chat);
  return chat;
}

/** 도우미 응답의 첫 문장 (무엇을 이해했고 무엇이 바뀌었는지) */
function assistantLead(msg) {
  const quote = (label) => `[${label}]`;
  if (msg.kind === 'edit') {
    const removed = msg.changes.filter((ch) => ch.kind === 'remove').map((ch) => quote(ch.label));
    return removed.length ? `${removed.join(', ')} 조건을 빼고 다시 찾았어요.` : '조건을 바꿨어요.';
  }
  if (msg.keptPrevious) return '조건으로 바꿀 말을 찾지 못해서, 지금 조건을 그대로 두었어요.';
  if (msg.reset) return '조건을 처음부터 다시 정해서 찾았어요.';
  if (!msg.followUp && msg.fromProfile) {
    const added = msg.changes.filter((ch) => ch.kind === 'add').map((ch) => quote(ch.label));
    return `내 기준을 함께 적용했어요.${added.length ? ` 여기에 ${added.join(', ')} 조건을 더해 찾아봤어요.` : ''}`;
  }
  if (!msg.followUp) {
    if (!msg.understood) return msg.conditions.keyword ? `조건으로 바꿀 말은 없어서, 검색어 "${msg.conditions.keyword}"를 상품명·브랜드·원재료에서 찾았어요.` : '조건 없이 전체 상품을 보여 드려요.';
    return '이렇게 이해하고 찾아봤어요.';
  }
  const parts = [];
  const added = msg.changes.filter((ch) => ch.kind === 'add').map((ch) => quote(ch.label));
  const changed = msg.changes.filter((ch) => ch.kind === 'change');
  if (added.length) parts.push(`기존 조건에 ${added.join(', ')} 조건을 더했어요.`);
  for (const ch of changed) parts.push(`조건을 바꿨어요: ${quote(ch.from)} → ${quote(ch.label)}`);
  if (!parts.length) parts.push('바뀐 조건은 없어요. 지금 조건으로 다시 보여 드려요.');
  return parts.join(' ');
}
