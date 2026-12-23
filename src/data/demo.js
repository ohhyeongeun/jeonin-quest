// 예시 기록: 가상의 학습자 한 사람의 2주. 실제 사람의 정보는 넣지 않습니다.
import { addDays } from '../core/model.js';
import { QUEST_LIBRARY, questFromTemplate } from './library.js';

export function demoState(today, lang = 'ko') {
  let n = 0;
  const id = (p) => `${p}_demo${(n += 1)}`;
  const ko = lang === 'ko';
  const quests = QUEST_LIBRARY.slice(0, 6).map((entry, i) => {
    const q = questFromTemplate(entry, lang, id);
    q.createdAt = addDays(today, -13 + i);
    if (i < 4) {
      q.completedAt = addDays(today, -10 + i * 3);
      q.steps = q.steps.map((s) => ({ ...s, done: true }));
      q.aiRole = i === 1 ? 'tutor' : 'none';
      q.learned = ko ? '쉬운 말로 설명하려니 내가 모르는 부분이 또렷하게 보였다.' : 'Explaining it simply showed me exactly what I did not understand.';
    }
    return q;
  });
  const pattern = [1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 1, 0, 1, 1];
  const checks = pattern.map((v, i) => (v ? addDays(today, -13 + i) : null)).filter(Boolean);
  const habits = [
    { id: id('h'), title: ko ? '책 두 쪽 읽기' : 'Read two pages', domain: 'mind', virtue: 'responsibility', targetPerWeek: 7, cue: ko ? '잠자리에 들기 전' : 'Before bed', createdAt: addDays(today, -13), checks },
    { id: id('h'), title: ko ? '스트레칭 5분' : 'Stretch for 5 minutes', domain: 'body', virtue: null, targetPerWeek: 4, cue: ko ? '점심 먹은 뒤' : 'After lunch', createdAt: addDays(today, -13), checks: checks.filter((_, i) => i % 2 === 0) },
  ];
  const reflections = [-6, -4, -2, -1].map((d) => ({
    date: addDays(today, d),
    gratitude: ko ? '모르는 것을 물었을 때 친절히 알려 준 친구' : 'A friend who kindly answered my question',
    learned: ko ? '모르는 것을 모른다고 말하는 것이 배움의 시작이었다.' : 'Admitting what I don’t know is where learning starts.',
    kindness: ko ? '동생 숙제를 답 대신 질문으로 도와줬다.' : 'Helped my sibling with homework by asking questions, not giving answers.',
    tomorrow: ko ? '휴대폰을 다른 방에 두고 공부하기' : 'Study with my phone in another room',
    virtues: ['honesty', 'consideration'],
  }));
  return {
    version: 1,
    profile: { name: '', mission: ko ? '배운 것을 나누어 누군가의 내일을 조금 더 낫게 만든다.' : 'Share what I learn to make someone’s tomorrow a little better.', lang },
    quests, habits, reflections,
  };
}
