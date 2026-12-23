// 전인 퀘스트의 기본 모형: 통섭 6영역과 인성 8덕목, 레벨 곡선, 날짜 도우미.
// 화면과 상관없는 순수 함수만 둡니다. 브라우저와 Node 양쪽에서 그대로 돌아갑니다.

/** 통섭 6영역. 한 사람을 이루는 여러 면을 고루 키우자는 뜻으로 나눴습니다. */
export const DOMAINS = Object.freeze([
  { id: 'mind', hanja: '知', color: '#3b6fd8' },   // 배움·독학
  { id: 'heart', hanja: '德', color: '#c2417a' },  // 인성·관계
  { id: 'body', hanja: '體', color: '#2f9b5b' },   // 몸·건강
  { id: 'craft', hanja: '技', color: '#c27a1c' },  // 기술·실무
  { id: 'art', hanja: '藝', color: '#8a4fd1' },    // 예술·창작
  { id: 'world', hanja: '公', color: '#1f8a99' },  // 공동체·인류 기여
]);
export const DOMAIN_IDS = Object.freeze(DOMAINS.map((d) => d.id));

/**
 * 인성 8덕목. 「인성교육진흥법」 제2조 제2호가 정한 핵심 가치·덕목
 * (예, 효, 정직, 책임, 존중, 배려, 소통, 협동)을 그대로 따릅니다.
 */
export const VIRTUES = Object.freeze([
  'courtesy', 'filial', 'honesty', 'responsibility',
  'respect', 'consideration', 'communication', 'cooperation',
]);

export const isDomain = (x) => DOMAIN_IDS.includes(x);
export const isVirtue = (x) => VIRTUES.includes(x);

/** 레벨 L에 닿는 데 필요한 누적 XP: 0, 100, 300, 600, 1000, ... */
export function xpForLevel(level) {
  const l = Math.max(1, Math.floor(level));
  return 50 * l * (l - 1);
}

/** 누적 XP로 레벨과 다음 레벨까지의 진행을 구합니다. */
export function levelFromXp(xp) {
  const x = Math.max(0, Number(xp) || 0);
  // 50 L (L-1) <= x 를 만족하는 가장 큰 L
  let level = Math.floor((1 + Math.sqrt(1 + (4 * x) / 50)) / 2);
  while (xpForLevel(level + 1) <= x) level += 1;
  while (level > 1 && xpForLevel(level) > x) level -= 1;
  const floor = xpForLevel(level);
  const next = xpForLevel(level + 1);
  return { level, xp: x, floor, next, progress: (x - floor) / (next - floor) };
}

// ---------- 날짜 (기기 시간대의 달력 날짜, YYYY-MM-DD) ----------

const pad = (n) => String(n).padStart(2, '0');

export function dateKey(d = new Date()) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function isDateKey(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = parseDateKey(s);
  return dateKey(d) === s;
}

export function parseDateKey(s) {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d, 12); // 정오로 두어 서머타임 경계를 피합니다
}

export function addDays(key, n) {
  const d = parseDateKey(key);
  d.setDate(d.getDate() + n);
  return dateKey(d);
}

/** a에서 b까지 며칠인지 (b - a). */
export function daysBetween(a, b) {
  return Math.round((parseDateKey(b) - parseDateKey(a)) / 86400000);
}

/** 그 날짜가 속한 주의 월요일. */
export function weekStart(key) {
  const d = parseDateKey(key);
  const dow = (d.getDay() + 6) % 7; // 월=0
  return addDays(key, -dow);
}

export function lastNDays(today, n) {
  const out = [];
  for (let i = n - 1; i >= 0; i -= 1) out.push(addDays(today, -i));
  return out;
}

export function uid(prefix = 'id') {
  const rnd = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now().toString(36)}${rnd}`;
}
