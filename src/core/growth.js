// 성장 계산: 퀘스트·습관·성찰에서 XP와 덕목 점수를 뽑고, 영역별 레벨과 균형을 구합니다.
// 모든 값은 저장된 기록에서 매번 다시 계산하므로, 체크를 지우면 XP도 같이 빠집니다.
import { DOMAIN_IDS, VIRTUES, isDomain, isVirtue, levelFromXp, addDays, daysBetween } from './model.js';

export const XP = Object.freeze({
  questBase: 30,          // 난이도 1당
  questStep: 10,          // 단계 하나당 (최대 5단계까지)
  maxSteps: 5,
  crossDomainBonus: 0.25, // 영역이 하나 늘 때마다 +25% (통섭 보너스)
  forOthersBonus: 0.2,    // 남과 세상을 위한 퀘스트 +20%
  reflectionBonus: 0.1,   // 배운 점을 20자 넘게 적으면 +10%
  habitCheck: 10,
  reflectionBase: 15,
  reflectionField: 5,
});

const REFLECTION_FIELDS = ['gratitude', 'learned', 'kindness', 'tomorrow'];

function emptyDomainMap() {
  return Object.fromEntries(DOMAIN_IDS.map((d) => [d, 0]));
}
function emptyVirtueMap() {
  return Object.fromEntries(VIRTUES.map((v) => [v, 0]));
}

/** 퀘스트를 끝냈을 때 받는 XP 총량 (영역에 나누기 전). */
export function questXpTotal(quest) {
  const difficulty = Math.max(1, Math.min(3, Math.round(quest.difficulty || 1)));
  const steps = Math.min(XP.maxSteps, (quest.steps || []).length);
  const domains = (quest.domains || []).filter(isDomain);
  let xp = XP.questBase * difficulty + XP.questStep * steps;
  let mult = 1;
  if (domains.length > 1) mult += XP.crossDomainBonus * (domains.length - 1);
  if (quest.forOthers) mult += XP.forOthersBonus;
  if ((quest.learned || '').trim().length >= 20) mult += XP.reflectionBonus;
  xp *= mult;
  return Math.round(xp);
}

/** XP를 영역에 고르게 나눕니다. 나머지는 앞 영역부터 1씩 더합니다. */
export function splitXp(total, domains) {
  const ds = [...new Set((domains || []).filter(isDomain))];
  const out = {};
  if (!ds.length) return out;
  const base = Math.floor(total / ds.length);
  let rest = total - base * ds.length;
  for (const d of ds) {
    out[d] = base + (rest > 0 ? 1 : 0);
    rest -= 1;
  }
  return out;
}

export function isCrossDomain(quest) {
  return new Set((quest.domains || []).filter(isDomain)).size >= 2;
}

/** 저장된 상태에서 XP가 생긴 일들을 날짜와 함께 늘어놓습니다. */
export function growthEvents(state) {
  const events = [];
  for (const q of state.quests || []) {
    if (!q.completedAt) continue;
    events.push({
      kind: 'quest', ref: q.id, date: q.completedAt,
      xp: splitXp(questXpTotal(q), q.domains),
      virtues: virtuePoints(q.virtues, 2),
      forOthers: !!q.forOthers, cross: isCrossDomain(q),
    });
  }
  for (const h of state.habits || []) {
    if (!isDomain(h.domain)) continue;
    for (const day of h.checks || []) {
      events.push({
        kind: 'habit', ref: h.id, date: day,
        xp: { [h.domain]: XP.habitCheck },
        virtues: virtuePoints(h.virtue ? [h.virtue] : [], 1),
      });
    }
  }
  for (const r of state.reflections || []) {
    const filled = REFLECTION_FIELDS.filter((f) => (r[f] || '').trim()).length;
    if (!filled) continue;
    const xp = { heart: XP.reflectionBase + XP.reflectionField * filled };
    events.push({ kind: 'reflection', ref: r.date, date: r.date, xp, virtues: virtuePoints(r.virtues, 1) });
  }
  return events.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}

function virtuePoints(list, each) {
  const out = {};
  for (const v of new Set((list || []).filter(isVirtue))) out[v] = each;
  return out;
}

/**
 * 영역별 XP의 고른 정도 0~1 (정규화한 섀넌 엔트로피).
 * 모든 영역이 같으면 1, 한 영역에만 몰리면 0입니다.
 */
export function balanceIndex(domainXp) {
  const vals = DOMAIN_IDS.map((d) => Math.max(0, domainXp[d] || 0));
  const total = vals.reduce((a, b) => a + b, 0);
  if (total <= 0) return 0;
  let h = 0;
  for (const v of vals) {
    if (v > 0) {
      const p = v / total;
      h -= p * Math.log(p);
    }
  }
  return h / Math.log(vals.length);
}

/** 화면과 코치가 쓰는 요약 수치. from/to를 주면 그 기간만 셉니다. */
export function computeStats(state, { from = null, to = null } = {}) {
  const events = growthEvents(state).filter((e) => (!from || e.date >= from) && (!to || e.date <= to));
  const domainXp = emptyDomainMap();
  const virtues = emptyVirtueMap();
  let questsDone = 0;
  let crossQuests = 0;
  let forOthers = 0;
  let habitChecks = 0;
  let reflections = 0;
  for (const e of events) {
    for (const [d, x] of Object.entries(e.xp)) domainXp[d] += x;
    for (const [v, n] of Object.entries(e.virtues)) virtues[v] += n;
    if (e.kind === 'quest') {
      questsDone += 1;
      if (e.cross) crossQuests += 1;
      if (e.forOthers) forOthers += 1;
    } else if (e.kind === 'habit') habitChecks += 1;
    else reflections += 1;
  }
  const totalXp = Object.values(domainXp).reduce((a, b) => a + b, 0);
  const domainLevels = Object.fromEntries(DOMAIN_IDS.map((d) => [d, levelFromXp(domainXp[d]).level]));
  return {
    totalXp, overall: levelFromXp(totalXp), domainXp, domainLevels, virtues,
    balance: balanceIndex(domainXp),
    questsDone, crossQuests, forOthers, habitChecks, reflections,
    activeDays: new Set(events.map((e) => e.date)).size,
    events,
  };
}

/** 성찰을 며칠 연속 썼는지 (오늘이 비었으면 어제부터). */
export function reflectionStreak(state, today) {
  const days = new Set((state.reflections || [])
    .filter((r) => REFLECTION_FIELDS.some((f) => (r[f] || '').trim()))
    .map((r) => r.date));
  let day = days.has(today) ? today : addDays(today, -1);
  let n = 0;
  while (days.has(day)) {
    n += 1;
    day = addDays(day, -1);
  }
  return n;
}

/** 마지막 성찰이 며칠 전인지. 한 번도 없으면 null. */
export function daysSinceReflection(state, today) {
  const dates = (state.reflections || []).map((r) => r.date).filter((d) => d <= today).sort();
  if (!dates.length) return null;
  return daysBetween(dates[dates.length - 1], today);
}
