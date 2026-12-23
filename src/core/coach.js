// 코치: 기기 안에서 규칙으로 돌아가는 조언, 그리고 다른 AI에게 붙여 넣을 프롬프트 만들기.
// 이 파일은 바깥으로 아무것도 보내지 않습니다. 프롬프트는 사용자가 직접 복사해 씁니다.
import { DOMAIN_IDS, addDays } from './model.js';
import { computeStats, daysSinceReflection } from './growth.js';
import { atRiskOfDoubleMiss, dailyStreak } from './habits.js';
import { QUEST_LIBRARY } from '../data/library.js';

/**
 * 오늘의 조언 목록. 각 항목은 { id, vars, questTemplate? } 이고
 * 문장은 화면이 i18n 사전의 `coach.<id>`로 만듭니다.
 */
export function coachTips(state, today) {
  const tips = [];
  const week = computeStats(state, { from: addDays(today, -6), to: today });
  const all = computeStats(state);

  if (!(state.profile?.mission || '').trim()) tips.push({ id: 'write-mission', vars: {} });

  for (const h of state.habits || []) {
    if (atRiskOfDoubleMiss(h, today)) tips.push({ id: 'never-miss-twice', vars: { habit: h.title } });
  }
  for (const h of state.habits || []) {
    const s = dailyStreak(h.checks, today);
    if ([7, 21, 30, 66, 100].includes(s) && (h.checks || []).includes(today)) {
      tips.push({ id: 'streak-milestone', vars: { habit: h.title, days: s } });
    }
  }

  const gap = daysSinceReflection(state, today);
  if (gap === null || gap >= 3) tips.push({ id: 'reflect', vars: { days: gap ?? 0, never: gap === null } });

  // 이번 주 가장 덜 키운 영역에 맞는 퀘스트 하나를 권합니다
  if (all.totalXp > 0) {
    const weakest = [...DOMAIN_IDS].sort((a, b) => week.domainXp[a] - week.domainXp[b] || all.domainXp[a] - all.domainXp[b])[0];
    const template = QUEST_LIBRARY.find((q) => q.domains.includes(weakest));
    tips.push({ id: 'weakest-domain', vars: { domain: weakest }, questTemplate: template?.id });
  } else {
    tips.push({ id: 'start-small', vars: {}, questTemplate: QUEST_LIBRARY[0].id });
  }

  if (week.questsDone >= 2 && week.crossQuests === 0) {
    const t = QUEST_LIBRARY.find((q) => q.domains.length >= 2);
    tips.push({ id: 'try-cross', vars: {}, questTemplate: t?.id });
  }
  if (all.questsDone >= 3 && week.forOthers === 0) {
    const t = QUEST_LIBRARY.find((q) => q.forOthers);
    tips.push({ id: 'for-others', vars: {}, questTemplate: t?.id });
  }
  const aiQuests = (state.quests || []).filter((q) => q.completedAt && q.completedAt >= addDays(today, -6) && q.aiRole === 'answer');
  if (aiQuests.length >= 2) tips.push({ id: 'ai-tutor-not-answer', vars: { n: aiQuests.length } });

  return tips;
}

/** 주간 성찰 코칭용 프롬프트. 외부 AI(아무 것이나)에 붙여 넣어 쓰는 글입니다. */
export function weeklyCoachPrompt(state, today, t, { includeNotes = false } = {}) {
  const from = addDays(today, -6);
  const s = computeStats(state, { from, to: today });
  const lines = [];
  lines.push(t('prompt.coach.intro'));
  lines.push('');
  const mission = (state.profile?.mission || '').trim();
  if (mission) lines.push(`${t('prompt.mission')}: ${mission}`);
  lines.push(`${t('prompt.period')}: ${from} ~ ${today}`);
  lines.push(`${t('prompt.domainXp')}: ${DOMAIN_IDS.map((d) => `${t(`domain.${d}`)} ${s.domainXp[d]}`).join(', ')}`);
  lines.push(`${t('prompt.balance')}: ${s.balance.toFixed(2)}`);
  lines.push(`${t('prompt.counts')}: ${t('prompt.countsValue', { q: s.questsDone, c: s.crossQuests, h: s.habitChecks, r: s.reflections })}`);
  const done = (state.quests || []).filter((q) => q.completedAt && q.completedAt >= from && q.completedAt <= today);
  if (done.length) {
    lines.push(`${t('prompt.quests')}:`);
    for (const q of done) {
      lines.push(`- ${q.title}${includeNotes && q.learned ? ` (${t('quest.learned')}: ${q.learned})` : ''}`);
    }
  }
  if (includeNotes) {
    const refl = (state.reflections || []).filter((r) => r.date >= from && r.date <= today && r.learned);
    if (refl.length) {
      lines.push(`${t('prompt.learned')}:`);
      for (const r of refl) lines.push(`- ${r.date}: ${r.learned}`);
    }
  }
  lines.push('');
  lines.push(t('prompt.coach.asks'));
  return lines.join('\n');
}

/** 퀘스트 하나를 AI와 함께 공부할 때 쓰는 프롬프트. role: tutor | quiz | connect */
export function studyBuddyPrompt(quest, role, t) {
  return t(`prompt.buddy.${role}`, { title: quest.title });
}
