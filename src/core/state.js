// 상태 모양과 바꾸기. 모든 함수는 새 상태를 돌려주고 원래 상태는 건드리지 않습니다.
import { isDomain, isVirtue, isDateKey, uid } from './model.js';
import { normalizeChecks, toggleCheck } from './habits.js';

export const SCHEMA_VERSION = 1;
export const MAX_TEXT = 2000;

export function createState() {
  return {
    version: SCHEMA_VERSION,
    profile: { name: '', mission: '', lang: 'ko' },
    quests: [],
    habits: [],
    reflections: [],
  };
}

const text = (v, max = MAX_TEXT) => (typeof v === 'string' ? v.slice(0, max) : '');
const bool = (v) => v === true;
const dateOrNull = (v) => (isDateKey(v) ? v : null);
const ids = new Set();
function safeId(v, prefix) {
  return typeof v === 'string' && /^[\w-]{1,64}$/.test(v) ? v : uid(prefix);
}

function sanitizeQuest(q) {
  const domains = [...new Set((Array.isArray(q.domains) ? q.domains : []).filter(isDomain))].slice(0, 3);
  return {
    id: safeId(q.id, 'q'),
    title: text(q.title, 200) || '?',
    domains: domains.length ? domains : ['mind'],
    virtues: [...new Set((Array.isArray(q.virtues) ? q.virtues : []).filter(isVirtue))],
    difficulty: [1, 2, 3].includes(q.difficulty) ? q.difficulty : 1,
    forOthers: bool(q.forOthers),
    steps: (Array.isArray(q.steps) ? q.steps : []).slice(0, 20).map((s) => ({ text: text(s?.text, 300), done: bool(s?.done) })),
    template: typeof q.template === 'string' ? q.template.slice(0, 64) : null,
    aiRole: ['none', 'tutor', 'answer'].includes(q.aiRole) ? q.aiRole : 'none',
    learned: text(q.learned),
    createdAt: dateOrNull(q.createdAt),
    completedAt: dateOrNull(q.completedAt),
  };
}

function sanitizeHabit(h) {
  return {
    id: safeId(h.id, 'h'),
    title: text(h.title, 200) || '?',
    domain: isDomain(h.domain) ? h.domain : 'body',
    virtue: isVirtue(h.virtue) ? h.virtue : null,
    targetPerWeek: Number.isInteger(h.targetPerWeek) && h.targetPerWeek >= 1 && h.targetPerWeek <= 7 ? h.targetPerWeek : 7,
    cue: text(h.cue, 200),
    createdAt: dateOrNull(h.createdAt),
    checks: normalizeChecks(Array.isArray(h.checks) ? h.checks : []),
  };
}

function sanitizeReflection(r) {
  return {
    date: r.date,
    gratitude: text(r.gratitude),
    learned: text(r.learned),
    kindness: text(r.kindness),
    tomorrow: text(r.tomorrow),
    virtues: [...new Set((Array.isArray(r.virtues) ? r.virtues : []).filter(isVirtue))],
  };
}

/**
 * 저장소나 백업 파일에서 읽은 값을 믿을 수 있는 상태로 다듬습니다.
 * 모르는 필드는 버리고, 잘못된 값은 기본값으로 바꿉니다. 고칠 수 없으면 오류를 던집니다.
 */
export function sanitizeState(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('invalid-state');
  if (typeof raw.version === 'number' && raw.version > SCHEMA_VERSION) throw new Error('newer-version');
  ids.clear();
  const base = createState();
  const p = raw.profile && typeof raw.profile === 'object' ? raw.profile : {};
  const dedupe = (list) => list.filter((x) => (ids.has(x.id) ? false : (ids.add(x.id), true)));
  const reflections = new Map();
  for (const r of Array.isArray(raw.reflections) ? raw.reflections : []) {
    if (r && isDateKey(r.date)) reflections.set(r.date, sanitizeReflection(r));
  }
  return {
    version: SCHEMA_VERSION,
    profile: {
      name: text(p.name, 60),
      mission: text(p.mission, 500),
      lang: typeof p.lang === 'string' && /^[a-z]{2}$/.test(p.lang) ? p.lang : base.profile.lang,
    },
    quests: dedupe((Array.isArray(raw.quests) ? raw.quests : []).filter((q) => q && typeof q === 'object').map(sanitizeQuest)),
    habits: dedupe((Array.isArray(raw.habits) ? raw.habits : []).filter((h) => h && typeof h === 'object').map(sanitizeHabit)),
    reflections: [...reflections.values()].sort((a, b) => (a.date < b.date ? -1 : 1)),
  };
}

// ---------- 바꾸기 ----------

export function setProfile(state, patch) {
  return { ...state, profile: { ...state.profile, ...patch } };
}

export function addQuest(state, quest, today) {
  const q = sanitizeQuest({ ...quest, createdAt: quest.createdAt || today, completedAt: null });
  return { ...state, quests: [...state.quests, q] };
}

export function updateQuest(state, id, patch) {
  return { ...state, quests: state.quests.map((q) => (q.id === id ? sanitizeQuest({ ...q, ...patch, id }) : q)) };
}

export function completeQuest(state, id, today, { learned = '', aiRole } = {}) {
  return updateQuest(state, id, {
    completedAt: today, learned,
    ...(aiRole ? { aiRole } : {}),
  });
}

export function reopenQuest(state, id) {
  return updateQuest(state, id, { completedAt: null });
}

export function toggleStep(state, id, index) {
  const q = state.quests.find((x) => x.id === id);
  if (!q || !q.steps[index]) return state;
  const steps = q.steps.map((s, i) => (i === index ? { ...s, done: !s.done } : s));
  return updateQuest(state, id, { steps });
}

export function deleteQuest(state, id) {
  return { ...state, quests: state.quests.filter((q) => q.id !== id) };
}

export function addHabit(state, habit, today) {
  const h = sanitizeHabit({ ...habit, createdAt: habit.createdAt || today, checks: [] });
  return { ...state, habits: [...state.habits, h] };
}

export function toggleHabit(state, id, day) {
  return { ...state, habits: state.habits.map((h) => (h.id === id ? toggleCheck(h, day) : h)) };
}

export function deleteHabit(state, id) {
  return { ...state, habits: state.habits.filter((h) => h.id !== id) };
}

export function saveReflection(state, reflection) {
  if (!isDateKey(reflection.date)) throw new Error('invalid-date');
  const r = sanitizeReflection(reflection);
  const rest = state.reflections.filter((x) => x.date !== r.date);
  return { ...state, reflections: [...rest, r].sort((a, b) => (a.date < b.date ? -1 : 1)) };
}

export function reflectionFor(state, day) {
  return state.reflections.find((r) => r.date === day) || null;
}
