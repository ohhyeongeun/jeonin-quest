// 주간 성장 보고서 (Markdown). 사용자가 내려받아 일기장이나 포트폴리오에 붙일 수 있습니다.
import { DOMAIN_IDS, VIRTUES, addDays } from './model.js';
import { computeStats } from './growth.js';
import { countInWeek, dailyStreak } from './habits.js';

export function weeklyReport(state, today, t) {
  const from = addDays(today, -6);
  const s = computeStats(state, { from, to: today });
  const all = computeStats(state);
  const out = [];
  out.push(`# ${t('report.title')} (${from} ~ ${today})`);
  out.push('');
  const mission = (state.profile.mission || '').trim();
  if (mission) out.push(`> ${mission}`, '');
  out.push(`- ${t('report.level')}: ${all.overall.level} (${t('report.totalXp')} ${all.totalXp}, ${t('report.thisWeek')} +${s.totalXp})`);
  out.push(`- ${t('report.balance')}: ${Math.round(s.balance * 100)} / 100`);
  out.push(`- ${t('report.counts', { q: s.questsDone, c: s.crossQuests, o: s.forOthers, h: s.habitChecks, r: s.reflections })}`);
  out.push('');
  out.push(`## ${t('report.domains')}`);
  out.push('');
  out.push(`| ${t('report.domain')} | ${t('report.thisWeek')} | ${t('report.level')} |`);
  out.push('|---|---:|---:|');
  for (const d of DOMAIN_IDS) out.push(`| ${t(`domain.${d}`)} | ${s.domainXp[d]} | ${all.domainLevels[d]} |`);
  out.push('');
  const virtues = VIRTUES.filter((v) => s.virtues[v] > 0);
  out.push(`## ${t('report.virtues')}`);
  out.push('');
  out.push(virtues.length ? virtues.map((v) => `${t(`virtue.${v}`)} ${s.virtues[v]}`).join(' · ') : t('report.none'));
  out.push('');
  const done = state.quests.filter((q) => q.completedAt && q.completedAt >= from && q.completedAt <= today);
  out.push(`## ${t('report.quests')}`);
  out.push('');
  if (!done.length) out.push(t('report.none'));
  for (const q of done) {
    out.push(`- ${q.completedAt} ${q.title}${q.learned ? ` — ${q.learned.replace(/\s+/g, ' ')}` : ''}`);
  }
  out.push('');
  out.push(`## ${t('report.habits')}`);
  out.push('');
  if (!state.habits.length) out.push(t('report.none'));
  for (const h of state.habits) {
    out.push(`- ${h.title}: ${t('report.habitLine', { n: countInWeek(h.checks, today), target: h.targetPerWeek, streak: dailyStreak(h.checks, today) })}`);
  }
  out.push('');
  const refl = state.reflections.filter((r) => r.date >= from && r.date <= today && r.learned);
  if (refl.length) {
    out.push(`## ${t('report.learned')}`);
    out.push('');
    for (const r of refl) out.push(`- ${r.date}: ${r.learned.replace(/\s+/g, ' ')}`);
    out.push('');
  }
  return out.join('\n');
}
