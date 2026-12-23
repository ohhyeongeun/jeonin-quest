import test from 'node:test';
import assert from 'node:assert/strict';
import { xpForLevel, levelFromXp, addDays, daysBetween, weekStart, isDateKey, lastNDays, DOMAIN_IDS, VIRTUES } from '../src/core/model.js';

test('레벨 곡선: 0, 100, 300, 600 XP에서 레벨이 오른다', () => {
  assert.deepEqual([1, 2, 3, 4, 5].map(xpForLevel), [0, 100, 300, 600, 1000]);
  assert.equal(levelFromXp(0).level, 1);
  assert.equal(levelFromXp(99).level, 1);
  assert.equal(levelFromXp(100).level, 2);
  assert.equal(levelFromXp(299).level, 2);
  assert.equal(levelFromXp(300).level, 3);
  assert.equal(levelFromXp(-5).level, 1);
  const l = levelFromXp(150);
  assert.equal(l.floor, 100);
  assert.equal(l.next, 300);
  assert.equal(l.progress, 0.25);
});

test('큰 XP에서도 레벨 계산이 정확하다', () => {
  for (let lv = 1; lv < 200; lv += 7) {
    assert.equal(levelFromXp(xpForLevel(lv)).level, lv);
    assert.equal(levelFromXp(xpForLevel(lv) - 1).level, Math.max(1, lv - 1));
  }
});

test('날짜 도우미', () => {
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addDays('2024-03-01', -1), '2024-02-29');
  assert.equal(daysBetween('2026-12-01', '2026-12-23'), 22);
  assert.equal(weekStart('2026-12-23'), '2026-12-21'); // 수요일 → 월요일
  assert.equal(weekStart('2026-12-27'), '2026-12-21'); // 일요일 → 그 주 월요일
  assert.ok(isDateKey('2026-02-28'));
  assert.ok(!isDateKey('2026-02-30'));
  assert.ok(!isDateKey('2026/02/01'));
  assert.deepEqual(lastNDays('2026-12-03', 3), ['2026-12-01', '2026-12-02', '2026-12-03']);
});

test('영역은 6개, 덕목은 인성교육진흥법의 8개', () => {
  assert.equal(DOMAIN_IDS.length, 6);
  assert.equal(VIRTUES.length, 8);
});
