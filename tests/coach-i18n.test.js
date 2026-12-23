import test from 'node:test';
import assert from 'node:assert/strict';
import ko from '../src/i18n/ko.js';
import en from '../src/i18n/en.js';
import { makeT, pickLanguage } from '../src/i18n/index.js';
import { coachTips, weeklyCoachPrompt, studyBuddyPrompt } from '../src/core/coach.js';
import { weeklyReport } from '../src/core/report.js';
import { ACHIEVEMENTS } from '../src/core/achievements.js';
import { QUEST_LIBRARY } from '../src/data/library.js';
import { DOMAIN_IDS, VIRTUES } from '../src/core/model.js';
import * as S from '../src/core/state.js';
import { demoState } from '../src/data/demo.js';

const T = '2026-12-23';

test('한국어와 영어 사전의 키가 같다', () => {
  assert.deepEqual(Object.keys(en).sort(), Object.keys(ko).sort());
  for (const [k, v] of Object.entries(ko)) {
    const vars = (s) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
    assert.deepEqual(vars(en[k]), vars(v), `자리표시 다름: ${k}`);
  }
});

test('화면이 쓰는 키가 사전에 모두 있다', () => {
  const need = [
    ...DOMAIN_IDS.flatMap((d) => [`domain.${d}`, `domainDesc.${d}`]),
    ...VIRTUES.map((v) => `virtue.${v}`),
    ...ACHIEVEMENTS.flatMap((a) => [`ach.${a.id}.name`, `ach.${a.id}.desc`]),
  ];
  for (const k of need) assert.ok(k in ko, k);
});

test('퀘스트 도서관 항목은 두 언어를 모두 갖추고 단계 수가 같다', () => {
  const ids = new Set();
  for (const e of QUEST_LIBRARY) {
    assert.ok(!ids.has(e.id), e.id);
    ids.add(e.id);
    assert.ok(e.ko.title && e.en.title, e.id);
    assert.equal(e.ko.steps.length, e.en.steps.length, e.id);
    for (const d of e.domains) assert.ok(DOMAIN_IDS.includes(d));
    for (const v of e.virtues || []) assert.ok(VIRTUES.includes(v));
  }
  assert.ok(QUEST_LIBRARY.some((e) => e.domains.length >= 2), '통섭 퀘스트가 있어야 함');
  assert.ok(QUEST_LIBRARY.some((e) => e.forOthers), '이타 퀘스트가 있어야 함');
  for (const d of DOMAIN_IDS) assert.ok(QUEST_LIBRARY.some((e) => e.domains.includes(d)), `영역 ${d} 퀘스트가 있어야 함`);
});

test('언어 고르기와 자리표시 채우기', () => {
  assert.equal(pickLanguage('en'), 'en');
  assert.equal(pickLanguage(null, ['en-US']), 'en');
  assert.equal(pickLanguage(null, ['fr-FR']), 'ko');
  const t = makeT('ko');
  assert.equal(t('app.level', { level: 3 }), '레벨 3');
  assert.equal(t('no.such.key'), 'no.such.key');
});

test('처음 쓰는 사람에게 사명·성찰·작은 시작을 권한다', () => {
  const ids = coachTips(S.createState(), T).map((x) => x.id);
  assert.ok(ids.includes('write-mission'));
  assert.ok(ids.includes('reflect'));
  assert.ok(ids.includes('start-small'));
});

test('어제 거른 매일 습관은 두 번 거르지 않기를 권한다', () => {
  let s = S.addHabit(S.createState(), { id: 'h', title: '읽기', domain: 'mind' }, '2026-12-01');
  s = S.toggleHabit(s, 'h', '2026-12-21');
  const tip = coachTips(s, T).find((x) => x.id === 'never-miss-twice');
  assert.equal(tip?.vars.habit, '읽기');
});

test('AI 답에 기대는 퀘스트가 잦으면 튜터 방식을 권한다', () => {
  let s = S.createState();
  for (const id of ['a', 'b']) {
    s = S.addQuest(s, { id, title: id, domains: ['mind'], steps: [] }, T);
    s = S.completeQuest(s, id, T, { aiRole: 'answer' });
  }
  assert.ok(coachTips(s, T).some((x) => x.id === 'ai-tutor-not-answer'));
});

test('조언의 퀘스트 추천은 도서관에 있는 항목이다', () => {
  const s = S.sanitizeState(demoState(T, 'ko'));
  for (const tip of coachTips(s, T)) {
    if (tip.questTemplate) assert.ok(QUEST_LIBRARY.some((e) => e.id === tip.questTemplate));
    assert.ok(`coach.${tip.id}` in ko);
  }
});

test('주간 코칭 프롬프트: 배운 점은 사용자가 고를 때만 들어간다', () => {
  const s = S.sanitizeState(demoState(T, 'ko'));
  const t = makeT('ko');
  const plain = weeklyCoachPrompt(s, T, t);
  const withNotes = weeklyCoachPrompt(s, T, t, { includeNotes: true });
  assert.match(plain, /성장 코치/);
  assert.match(plain, /숙제나 과제를 대신 해 주지는 마세요/);
  assert.doesNotMatch(plain, /모르는 것을 모른다고/);
  assert.match(withNotes, /모르는 것을 모른다고/);
  assert.doesNotMatch(plain, /\{\w+\}/, '채워지지 않은 자리표시가 없어야 함');
});

test('공부 짝꿍 프롬프트는 답 대신 질문을 청한다', () => {
  const t = makeT('ko');
  const p = studyBuddyPrompt({ title: '미적분' }, 'tutor', t);
  assert.match(p, /미적분/);
  assert.match(p, /답을 바로 알려 주지 말고/);
  for (const role of ['tutor', 'quiz', 'connect']) assert.doesNotMatch(studyBuddyPrompt({ title: 'x' }, role, makeT('en')), /\{\w+\}/);
});

test('주간 보고서', () => {
  const s = S.sanitizeState(demoState(T, 'en'));
  const md = weeklyReport(s, T, makeT('en'));
  assert.match(md, /^# Whole Person Quest weekly report/);
  assert.match(md, /\| Mind \|/);
  assert.doesNotMatch(md, /\{\w+\}/);
});
