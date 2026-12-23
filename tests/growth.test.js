import test from 'node:test';
import assert from 'node:assert/strict';
import { questXpTotal, splitXp, balanceIndex, computeStats, growthEvents, reflectionStreak, daysSinceReflection, XP } from '../src/core/growth.js';
import * as S from '../src/core/state.js';
import { evaluateAchievements } from '../src/core/achievements.js';

const T = '2026-12-23';

test('퀘스트 XP: 난이도, 단계, 통섭·이타·성찰 보너스', () => {
  assert.equal(questXpTotal({ difficulty: 1, domains: ['mind'], steps: [] }), 30);
  assert.equal(questXpTotal({ difficulty: 2, domains: ['mind'], steps: [{}, {}] }), 80);
  // 두 영역: +25%
  assert.equal(questXpTotal({ difficulty: 1, domains: ['mind', 'art'], steps: [] }), Math.round(30 * 1.25));
  // 세 영역 + 이타 + 배운 점 20자 이상: 1 + 0.5 + 0.2 + 0.1
  const q = { difficulty: 3, domains: ['mind', 'art', 'world'], steps: [], forOthers: true, learned: '가'.repeat(20) };
  assert.equal(questXpTotal(q), Math.round(90 * 1.8));
  // 단계는 다섯 개까지만 센다
  assert.equal(questXpTotal({ difficulty: 1, domains: ['mind'], steps: Array(9).fill({}) }), 30 + 5 * XP.questStep);
});

test('XP 나누기는 합이 보존된다', () => {
  assert.deepEqual(splitXp(38, ['mind', 'art']), { mind: 19, art: 19 });
  const s = splitXp(100, ['mind', 'art', 'world']);
  assert.equal(Object.values(s).reduce((a, b) => a + b, 0), 100);
  assert.deepEqual(splitXp(10, ['nope']), {});
});

test('균형 지수: 고르면 1, 한쪽에 몰리면 0', () => {
  assert.equal(balanceIndex({}), 0);
  assert.equal(balanceIndex({ mind: 100 }), 0);
  const even = balanceIndex({ mind: 10, heart: 10, body: 10, craft: 10, art: 10, world: 10 });
  assert.ok(Math.abs(even - 1) < 1e-9);
  const uneven = balanceIndex({ mind: 50, heart: 10 });
  assert.ok(uneven > 0 && uneven < 1);
});

function sample() {
  let s = S.createState();
  s = S.addQuest(s, { id: 'q1', title: '통섭', domains: ['mind', 'art'], virtues: ['honesty'], difficulty: 1, forOthers: true, steps: [] }, '2026-12-20');
  s = S.completeQuest(s, 'q1', '2026-12-21', { learned: '짧음' });
  s = S.addQuest(s, { id: 'q2', title: '진행 중', domains: ['body'], steps: [] }, T);
  s = S.addHabit(s, { id: 'h1', title: '걷기', domain: 'body', virtue: 'responsibility', targetPerWeek: 7 }, '2026-12-15');
  for (const d of ['2026-12-21', '2026-12-22', T]) s = S.toggleHabit(s, 'h1', d);
  s = S.saveReflection(s, { date: '2026-12-22', gratitude: '친구', learned: '배움', virtues: ['consideration'] });
  s = S.saveReflection(s, { date: T, learned: '오늘' });
  return s;
}

test('전체 통계는 기록에서 다시 계산된다', () => {
  const s = sample();
  const st = computeStats(s);
  const questXp = Math.round(30 * (1 + 0.25 + 0.2));
  assert.equal(st.questsDone, 1);
  assert.equal(st.crossQuests, 1);
  assert.equal(st.forOthers, 1);
  assert.equal(st.habitChecks, 3);
  assert.equal(st.reflections, 2);
  assert.equal(st.domainXp.body, 30);
  assert.equal(st.domainXp.mind + st.domainXp.art, questXp);
  assert.equal(st.domainXp.heart, (15 + 10) + (15 + 5));
  assert.equal(st.totalXp, questXp + 30 + 45);
  assert.equal(st.virtues.honesty, 2);
  assert.equal(st.virtues.responsibility, 3);
  assert.equal(st.virtues.consideration, 1);
  assert.equal(st.activeDays, 3);
  // 체크를 지우면 XP도 빠진다
  const less = computeStats(S.toggleHabit(s, 'h1', T));
  assert.equal(less.totalXp, st.totalXp - 10);
  // 퀘스트를 다시 열면 XP가 빠진다
  assert.equal(computeStats(S.reopenQuest(s, 'q1')).questsDone, 0);
});

test('기간을 정해 셀 수 있다', () => {
  const st = computeStats(sample(), { from: T, to: T });
  assert.equal(st.habitChecks, 1);
  assert.equal(st.questsDone, 0);
  assert.equal(st.reflections, 1);
});

test('사건은 날짜순', () => {
  const ev = growthEvents(sample());
  const dates = ev.map((e) => e.date);
  assert.deepEqual(dates, [...dates].sort());
});

test('성찰 연속과 공백', () => {
  const s = sample();
  assert.equal(reflectionStreak(s, T), 2);
  assert.equal(daysSinceReflection(s, T), 0);
  assert.equal(daysSinceReflection(S.createState(), T), null);
});

test('업적', () => {
  const s = S.setProfile(sample(), { mission: '배워서 나눈다' });
  const ach = Object.fromEntries(evaluateAchievements(s, computeStats(s)).map((a) => [a.id, a.earned]));
  assert.equal(ach['first-quest'], true);
  assert.equal(ach['first-cross'], true);
  assert.equal(ach.mission, true);
  assert.equal(ach['habit-7'], false);
  assert.equal(ach['all-domains'], false);
});
