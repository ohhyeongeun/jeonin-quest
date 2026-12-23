// 브라우저 저장소. 기록은 이 기기의 localStorage에만 남습니다.
import { createState, sanitizeState } from './core/state.js';

export const STORAGE_KEY = 'jeonin-quest:v1';

export function load(storage = globalThis.localStorage) {
  try {
    const raw = storage?.getItem(STORAGE_KEY);
    return raw ? sanitizeState(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

export function save(state, storage = globalThis.localStorage) {
  try {
    storage?.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function clear(storage = globalThis.localStorage) {
  try { storage?.removeItem(STORAGE_KEY); } catch { /* 저장소를 쓸 수 없는 환경 */ }
  return createState();
}

/** 백업 파일 내용(문자열)을 상태로 바꿉니다. 실패하면 오류를 던집니다. */
export function parseBackup(text) {
  const data = JSON.parse(text);
  return sanitizeState(data && data.app === 'jeonin-quest' ? data.state : data);
}

export function makeBackup(state, now = new Date()) {
  return JSON.stringify({ app: 'jeonin-quest', exportedAt: now.toISOString(), state }, null, 2);
}
