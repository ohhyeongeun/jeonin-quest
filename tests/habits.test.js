import test from 'node:test';
import assert from 'node:assert/strict';
import { dailyStreak, bestStreak, weeklyStreak, countInWeek, habitStrength, toggleCheck, atRiskOfDoubleMiss, normalizeChecks } from '../src/core/habits.js';
import { addDays, lastNDays } from '../src/core/model.js';

const T = '2026-12-23'; // 수요일

test('연속 일수: 오늘을 아직 안 했어도 어제까지 이어졌으면 유지', () => {
  assert.equal(dailyStreak([], T), 0);
  assert.equal(dailyStreak(['2026-12-21', '2026-12-22'], T), 2);
  assert.equal(dailyStreak(['2026-12-21', '2026-12-22', T], T), 3);
  assert.equal(dailyStreak(['2026-12-20', '2026-12-22', T], T), 2);
  assert.equal(dailyStreak(['2026-12-20', '2026-12-21'], T), 0);
});

test('최고 연속 일수', () => {
  assert.equal(bestStreak([]), 0);
  assert.equal(bestStreak(['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-10', '2026-12-11']), 3);
  assert.equal(bestStreak(['2026-12-31', '2027-01-01']), 2);
});

test('주 n회 습관의 연속 주', () => {
  // 지난 두 주에 3회씩, 이번 주 1회
  const checks = ['2026-12-07', '2026-12-09', '2026-12-11', '2026-12-14', '2026-12-16', '2026-12-18', '2026-12-22'];
  assert.equal(countInWeek(checks, T), 1);
  assert.equal(weeklyStreak(checks, 3, T), 2);
  assert.equal(weeklyStreak([...checks, '2026-12-23', '2026-12-21'], 3, T), 3);
});

test('체크 켜기·끄기는 원래 객체를 바꾸지 않는다', () => {
  const h = { id: 'h', checks: ['2026-12-22'] };
  const on = toggleCheck(h, T);
  assert.deepEqual(on.checks, ['2026-12-22', T]);
  assert.deepEqual(h.checks, ['2026-12-22']);
  assert.deepEqual(toggleCheck(on, T).checks, ['2026-12-22']);
});

test('습관 힘: 꾸준할수록 높고, 0~1 사이', () => {
  const start = addDays(T, -59);
  const all = lastNDays(T, 60);
  const half = all.filter((_, i) => i % 2 === 0);
  const sAll = habitStrength({ createdAt: start, targetPerWeek: 7, checks: all }, T);
  const sHalf = habitStrength({ createdAt: start, targetPerWeek: 7, checks: half }, T);
  const sNone = habitStrength({ createdAt: start, targetPerWeek: 7, checks: [] }, T);
  assert.ok(sAll > sHalf && sHalf > sNone);
  assert.ok(sAll <= 1 && sNone === 0);
  // 주 3회 목표를 꼬박 채우면 매일 습관의 절반 체크보다 힘이 세다
  const weekly3 = all.filter((d) => [1, 3, 5].includes(new Date(`${d}T12:00`).getDay()));
  const s3 = habitStrength({ createdAt: start, targetPerWeek: 3, checks: weekly3 }, T);
  assert.ok(s3 > sHalf, `${s3} > ${sHalf}`);
});

test('두 번 연속 거르기 경고', () => {
  const base = { createdAt: '2026-12-01', targetPerWeek: 7 };
  assert.equal(atRiskOfDoubleMiss({ ...base, checks: ['2026-12-21'] }, T), true);
  assert.equal(atRiskOfDoubleMiss({ ...base, checks: ['2026-12-22'] }, T), false);
  assert.equal(atRiskOfDoubleMiss({ ...base, checks: [T] }, T), false);
  assert.equal(atRiskOfDoubleMiss({ ...base, createdAt: T, checks: [] }, T), false);
  assert.equal(atRiskOfDoubleMiss({ ...base, targetPerWeek: 3, checks: [] }, T), false);
});

test('미래 날짜와 잘못된 날짜는 버린다', () => {
  assert.deepEqual(normalizeChecks(['2026-12-24', 'x', '2026-12-01', '2026-12-01'], T), ['2026-12-01']);
});
