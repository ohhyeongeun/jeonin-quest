// 업적(배지). 이름과 설명은 i18n 사전의 `ach.<id>.name`, `ach.<id>.desc`에 있습니다.
import { DOMAIN_IDS, VIRTUES } from './model.js';
import { bestStreak } from './habits.js';

export const ACHIEVEMENTS = Object.freeze([
  { id: 'first-quest', icon: '🌱', test: (s) => s.questsDone >= 1 },
  { id: 'first-cross', icon: '🔗', test: (s) => s.crossQuests >= 1 },
  { id: 'polymath', icon: '🧭', test: (s) => s.crossQuests >= 10 },
  { id: 'habit-7', icon: '🔥', test: (s, ctx) => ctx.bestHabitStreak >= 7 },
  { id: 'habit-30', icon: '🏔️', test: (s, ctx) => ctx.bestHabitStreak >= 30 },
  { id: 'reflect-7', icon: '📓', test: (s) => s.reflections >= 7 },
  { id: 'all-domains', icon: '🌈', test: (s) => DOMAIN_IDS.every((d) => s.domainXp[d] > 0) },
  { id: 'all-virtues', icon: '💠', test: (s) => VIRTUES.every((v) => s.virtues[v] > 0) },
  { id: 'for-others-5', icon: '🤝', test: (s) => s.forOthers >= 5 },
  { id: 'level-5', icon: '⭐', test: (s) => s.overall.level >= 5 },
  { id: 'level-10', icon: '🌟', test: (s) => s.overall.level >= 10 },
  { id: 'balanced', icon: '⚖️', test: (s) => s.totalXp >= 300 && s.balance >= 0.8 },
  { id: 'mission', icon: '🕯️', test: (s, ctx) => ctx.hasMission },
]);

export function evaluateAchievements(state, stats) {
  const ctx = {
    bestHabitStreak: Math.max(0, ...(state.habits || []).map((h) => bestStreak(h.checks))),
    hasMission: ((state.profile && state.profile.mission) || '').trim().length > 0,
  };
  return ACHIEVEMENTS.map((a) => ({ id: a.id, icon: a.icon, earned: !!a.test(stats, ctx) }));
}
