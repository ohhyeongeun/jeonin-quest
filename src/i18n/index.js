// 번역 도우미. 새 언어는 사전 파일을 만들고 아래 LANGUAGES에 더하면 됩니다.
import ko from './ko.js';
import en from './en.js';

export const DICTIONARIES = { ko, en };
export const LANGUAGES = [
  { id: 'ko', label: '한국어' },
  { id: 'en', label: 'English' },
];

export function pickLanguage(preferred, browserLangs = []) {
  if (preferred && DICTIONARIES[preferred]) return preferred;
  for (const l of browserLangs) {
    const short = String(l).slice(0, 2).toLowerCase();
    if (DICTIONARIES[short]) return short;
  }
  return 'ko';
}

/** t(key, vars): 사전에 없으면 한국어, 그것도 없으면 키를 그대로 돌려줍니다. */
export function makeT(lang) {
  const dict = DICTIONARIES[lang] || ko;
  return (key, vars = {}) => {
    const s = dict[key] ?? ko[key] ?? key;
    return s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
  };
}
