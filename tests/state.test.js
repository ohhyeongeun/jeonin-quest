import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../src/core/state.js';
import { parseBackup, makeBackup, load, save, STORAGE_KEY } from '../src/store.js';
import { demoState } from '../src/data/demo.js';
import { computeStats } from '../src/core/growth.js';

test('잘못된 값은 다듬고, 모르는 필드는 버린다', () => {
  const s = S.sanitizeState({
    version: 1,
    profile: { name: 'x'.repeat(100), mission: '사명', lang: 'zzz', evil: true },
    quests: [
      { id: 'a', title: '<b>t</b>', domains: ['mind', 'nope', 'mind', 'art', 'body', 'world'], difficulty: 9, steps: [{ text: 's', done: 'yes' }], completedAt: '2026-13-01' },
      { id: 'a', title: '중복 id' },
      null,
    ],
    habits: [{ title: 'h', domain: 'zzz', targetPerWeek: 10, checks: ['2026-12-01', 'bad', '2026-12-01'] }],
    reflections: [{ date: '2026-12-01', learned: 'a' }, { date: 'bad' }, { date: '2026-12-01', learned: 'b' }],
    extra: 1,
  });
  assert.equal(s.profile.name.length, 60);
  assert.equal(s.profile.lang, 'ko');
  assert.equal('evil' in s.profile, false);
  assert.equal('extra' in s, false);
  assert.equal(s.quests.length, 1);
  assert.deepEqual(s.quests[0].domains, ['mind', 'art', 'body']);
  assert.equal(s.quests[0].difficulty, 1);
  assert.equal(s.quests[0].steps[0].done, false);
  assert.equal(s.quests[0].completedAt, null);
  assert.equal(s.quests[0].title, '<b>t</b>'); // 글은 그대로 두고, 화면에서 이스케이프한다
  assert.equal(s.habits[0].domain, 'body');
  assert.equal(s.habits[0].targetPerWeek, 7);
  assert.deepEqual(s.habits[0].checks, ['2026-12-01']);
  assert.equal(s.reflections.length, 1);
  assert.equal(s.reflections[0].learned, 'b');
});

test('상태가 아니면 오류', () => {
  assert.throws(() => S.sanitizeState(null));
  assert.throws(() => S.sanitizeState([]));
  assert.throws(() => S.sanitizeState({ version: 99 }), /newer-version/);
});

test('백업을 내보내고 다시 불러오면 같다', () => {
  const s = S.sanitizeState(demoState('2026-12-23', 'ko'));
  const back = parseBackup(makeBackup(s, new Date('2026-12-23T00:00:00Z')));
  assert.deepEqual(back, s);
  // 상태만 담긴 옛 형식도 읽는다
  assert.deepEqual(parseBackup(JSON.stringify(s)), s);
  assert.throws(() => parseBackup('not json'));
});

test('저장소 읽기·쓰기 (메모리 저장소로)', () => {
  const mem = new Map();
  const storage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v), removeItem: (k) => mem.delete(k) };
  assert.equal(load(storage), null);
  const s = S.setProfile(S.createState(), { mission: 'm' });
  assert.equal(save(s, storage), true);
  assert.ok(mem.has(STORAGE_KEY));
  assert.deepEqual(load(storage), s);
  mem.set(STORAGE_KEY, '{broken');
  assert.equal(load(storage), null);
});

test('바꾸기 함수는 원래 상태를 건드리지 않는다', () => {
  const s0 = S.createState();
  const s1 = S.addQuest(s0, { id: 'q', title: 't', domains: ['mind'], steps: [{ text: 'a', done: false }] }, '2026-12-23');
  assert.equal(s0.quests.length, 0);
  const s2 = S.toggleStep(s1, 'q', 0);
  assert.equal(s1.quests[0].steps[0].done, false);
  assert.equal(s2.quests[0].steps[0].done, true);
  assert.equal(S.toggleStep(s1, 'nope', 0), s1);
  assert.equal(S.deleteQuest(s2, 'q').quests.length, 0);
  assert.throws(() => S.saveReflection(s0, { date: 'x' }));
});

test('예시 기록에는 개인 정보가 없고 계산이 된다', () => {
  for (const lang of ['ko', 'en']) {
    const s = S.sanitizeState(demoState('2026-12-23', lang));
    assert.equal(s.profile.name, '');
    const st = computeStats(s);
    assert.ok(st.totalXp > 0);
    assert.ok(st.questsDone >= 1);
    assert.doesNotMatch(JSON.stringify(s), /@|\d{6,}/); // 메일 주소나 긴 번호가 없다
  }
});
