import { ACADEMY } from './pathway.js';
// 퀘스트 도서관: 누구나 바로 시작할 수 있는 작은 퀘스트 모음.
// 새 퀘스트를 더할 때는 ko와 en을 함께 적고, 개인을 특정하는 내용은 넣지 마세요.
// 순서가 의미 있습니다: 첫 항목은 처음 쓰는 사람에게 권하는 가장 쉬운 퀘스트입니다.

export const QUEST_LIBRARY = Object.freeze([
  {
    id: 'feynman-one-concept', domains: ['mind'], virtues: ['honesty'], difficulty: 1,
    ko: { title: '개념 하나를 열두 살에게 설명하듯 써 보기 (파인만 기법)', steps: ['오늘 배운 개념 하나 고르기', '쉬운 말로 다섯 줄 쓰기', '막힌 곳을 찾아 다시 공부하기'] },
    en: { title: 'Explain one concept as if to a 12-year-old (Feynman technique)', steps: ['Pick one concept you learned today', 'Write five lines in plain words', 'Find where you got stuck and study it again'] },
  },
  {
    id: 'two-fields-bridge', domains: ['mind', 'art'], virtues: ['communication'], difficulty: 2,
    ko: { title: '전혀 다른 두 분야를 잇는 생각 하나 적기 (통섭)', steps: ['내 공부 분야 하나와 낯선 분야 하나 고르기', '낯선 분야의 글 한 편 읽기', '둘이 닮은 점이나 서로 빌릴 생각을 세 줄로 쓰기'] },
    en: { title: 'Write one idea that bridges two unrelated fields', steps: ['Pick your field and one unfamiliar field', 'Read one article from the unfamiliar field', 'Write three lines on what they share or could borrow'] },
  },
  {
    id: 'thank-someone', domains: ['heart'], virtues: ['courtesy', 'filial', 'consideration'], difficulty: 1, forOthers: true,
    ko: { title: '고마운 사람에게 구체적인 감사 인사 전하기', steps: ['고마웠던 일 하나 떠올리기', '무엇이 왜 고마웠는지 적어 전하기'] },
    en: { title: 'Thank someone for something specific', steps: ['Recall one thing you are grateful for', 'Tell them what it was and why it mattered'] },
  },
  {
    id: 'walk-20', domains: ['body'], virtues: ['responsibility'], difficulty: 1,
    ko: { title: '휴대폰 없이 20분 걷기', steps: ['걷는 동안 떠오른 생각 하나 기억하기'] },
    en: { title: 'Walk for 20 minutes without your phone', steps: ['Remember one thought that came up'] },
  },
  {
    id: 'build-tiny-tool', domains: ['craft', 'mind'], virtues: ['responsibility'], difficulty: 2,
    ko: { title: '내 생활의 작은 불편 하나를 도구로 풀어 보기', steps: ['불편한 일 하나 적기', '가장 작은 해결책 만들기 (표, 스크립트, 메모 양식 무엇이든)', '일주일 써 보고 고칠 점 적기'] },
    en: { title: 'Solve one small annoyance in your life with a tool', steps: ['Write down one annoyance', 'Make the smallest fix (a sheet, script or template)', 'Use it for a week and note what to improve'] },
  },
  {
    id: 'open-source-read', domains: ['craft', 'world'], virtues: ['cooperation', 'respect'], difficulty: 2, forOthers: true,
    ko: { title: '오픈소스 프로젝트의 이슈 하나 읽고 도울 방법 찾기', steps: ['관심 있는 프로젝트 고르기', '"good first issue" 이슈 하나 끝까지 읽기', '내가 보탤 수 있는 것 (번역, 문서, 재현 방법) 적기'] },
    en: { title: 'Read one open-source issue and find a way to help', steps: ['Pick a project you care about', 'Read one "good first issue" end to end', 'Note what you could add (translation, docs, a repro)'] },
  },
  {
    id: 'make-something', domains: ['art'], virtues: ['honesty'], difficulty: 1,
    ko: { title: '15분 동안 무언가 만들기 (그림, 시, 노래, 사진)', steps: ['잘하려 하지 말고 끝까지 하기', '만든 것에 제목 붙이기'] },
    en: { title: 'Make something in 15 minutes (drawing, poem, song, photo)', steps: ['Finish it without trying to be good', 'Give it a title'] },
  },
  {
    id: 'listen-fully', domains: ['heart'], virtues: ['respect', 'communication'], difficulty: 1, forOthers: true,
    ko: { title: '누군가의 이야기를 끊지 않고 끝까지 듣기', steps: ['대화 하나에서 내 말보다 질문을 먼저 하기', '들은 내용을 한 문장으로 되짚어 주기'] },
    en: { title: 'Listen to someone fully without interrupting', steps: ['Ask before you tell in one conversation', 'Sum up what you heard in one sentence'] },
  },
  {
    id: 'teach-a-friend', domains: ['mind', 'world'], virtues: ['cooperation', 'consideration'], difficulty: 2, forOthers: true,
    ko: { title: '내가 아는 것 하나를 다른 사람에게 가르쳐 주기', steps: ['상대가 궁금해하는 것 묻기', '10분 안에 가르치기', '상대가 다시 설명할 수 있는지 확인하기'] },
    en: { title: 'Teach someone one thing you know', steps: ['Ask what they want to learn', 'Teach it in 10 minutes', 'Check they can explain it back'] },
  },
  {
    id: 'keep-a-promise', domains: ['heart'], virtues: ['responsibility', 'honesty'], difficulty: 1,
    ko: { title: '미뤄 둔 약속 하나 지키기', steps: ['미룬 약속 하나 찾기', '오늘 끝내거나, 못 하면 솔직히 말하고 새 날짜 정하기'] },
    en: { title: 'Keep one promise you put off', steps: ['Find one postponed promise', 'Do it today, or say so honestly and set a new date'] },
  },
  {
    id: 'classic-page', domains: ['mind', 'heart'], virtues: ['courtesy'], difficulty: 1,
    ko: { title: '고전이나 좋은 책 한 쪽 읽고 오늘 내 삶에 비춰 보기', steps: ['한 쪽 읽기', '마음에 남은 문장을 내 말로 바꿔 쓰기', '오늘 해 볼 행동 하나 정하기'] },
    en: { title: 'Read one page of a classic and apply it to today', steps: ['Read one page', 'Rewrite the line that stayed with you in your own words', 'Choose one action for today'] },
  },
  {
    id: 'neighborhood-good', domains: ['world', 'body'], virtues: ['consideration', 'cooperation'], difficulty: 2, forOthers: true,
    ko: { title: '동네나 학교, 일터를 위한 작은 선행 하나', steps: ['도움이 필요한 곳 하나 찾기 (쓰레기 줍기, 안내, 정리)', '30분 해 보기'] },
    en: { title: 'One small good deed for your neighborhood, school or workplace', steps: ['Find one place that needs help', 'Spend 30 minutes on it'] },
  },
  ...ACADEMY,
]);

export function libraryEntry(id) {
  return QUEST_LIBRARY.find((q) => q.id === id) || null;
}

/** 도서관 항목을 사용자가 고칠 수 있는 퀘스트로 만듭니다. */
export function questFromTemplate(entry, lang, makeId) {
  const text = entry[lang] || entry.ko;
  return {
    id: makeId('q'),
    title: text.title,
    domains: [...entry.domains],
    virtues: [...(entry.virtues || [])],
    difficulty: entry.difficulty || 1,
    forOthers: !!entry.forOthers,
    steps: text.steps.map((s) => ({ text: s, done: false })),
    template: entry.id,
    aiRole: 'none',
    learned: '',
    createdAt: null,
    completedAt: null,
  };
}
