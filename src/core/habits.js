// 습관: 날짜별 체크, 연속 기록, 습관 힘(지수이동평균).
import { addDays, daysBetween, isDateKey, weekStart } from './model.js';

/** 정렬되고 중복 없는 체크 날짜 목록. 미래 날짜는 버립니다. */
export function normalizeChecks(checks, today) {
  const set = new Set((checks || []).filter((c) => isDateKey(c) && (!today || c <= today)));
  return [...set].sort();
}

export function isChecked(habit, day) {
  return (habit.checks || []).includes(day);
}

/** 체크를 켜거나 끕니다. 새 습관 객체를 돌려줍니다. */
export function toggleCheck(habit, day) {
  const checks = new Set(habit.checks || []);
  if (checks.has(day)) checks.delete(day);
  else checks.add(day);
  return { ...habit, checks: [...checks].sort() };
}

/**
 * 매일 습관의 연속 일수. 오늘을 아직 체크하지 않았어도 어제까지 이어졌다면
 * 끊긴 것으로 보지 않습니다 (오늘 하루가 아직 남았으니까요).
 */
export function dailyStreak(checks, today) {
  const set = new Set(checks || []);
  let day = set.has(today) ? today : addDays(today, -1);
  let n = 0;
  while (set.has(day)) {
    n += 1;
    day = addDays(day, -1);
  }
  return n;
}

/** 지금까지 가장 길었던 연속 일수. */
export function bestStreak(checks) {
  const sorted = [...new Set(checks || [])].sort();
  let best = 0;
  let run = 0;
  let prev = null;
  for (const c of sorted) {
    run = prev && daysBetween(prev, c) === 1 ? run + 1 : 1;
    best = Math.max(best, run);
    prev = c;
  }
  return best;
}

/** 한 주(월~일)에 체크한 횟수. */
export function countInWeek(checks, anyDayInWeek) {
  const start = weekStart(anyDayInWeek);
  const end = addDays(start, 6);
  return (checks || []).filter((c) => c >= start && c <= end).length;
}

/**
 * 주 n회 습관의 연속 주 수. 이번 주는 목표를 채웠을 때만 셉니다.
 * 지난주부터 거꾸로, 목표를 채운 주가 이어지는 동안 셉니다.
 */
export function weeklyStreak(checks, target, today) {
  const t = Math.max(1, Math.min(7, target || 7));
  let n = countInWeek(checks, today) >= t ? 1 : 0;
  let wk = addDays(weekStart(today), -7);
  while (countInWeek(checks, wk) >= t) {
    n += 1;
    wk = addDays(wk, -7);
  }
  return n;
}

/**
 * 습관 힘 0~1. 하루하루 체크 여부를 지수이동평균으로 쌓습니다.
 * 목표 빈도가 낮을수록 한 번의 체크가 더 크게 반영됩니다.
 * (오픈소스 Loop Habit Tracker가 쓰는 점수 방식의 생각을 빌렸습니다.)
 */
export function habitStrength(habit, today) {
  const checks = new Set(habit.checks || []);
  const start = habit.createdAt && isDateKey(habit.createdAt) ? habit.createdAt : [...checks].sort()[0];
  if (!start || start > today) return 0;
  const freq = Math.max(1, Math.min(7, habit.targetPerWeek || 7)) / 7;
  const mult = 0.5 ** (Math.sqrt(freq) / 13);
  const target = Math.round(freq * 7);
  let score = 0;
  let weekCount = 0;
  const days = daysBetween(start, today);
  for (let i = 0; i <= days; i += 1) {
    const day = addDays(start, i);
    if (day === weekStart(day)) weekCount = 0;
    const checked = checks.has(day);
    if (checked) weekCount += 1;
    // 주 n회 습관은 그 주 목표를 이미 채웠다면 쉬는 날도 지킨 날로 봅니다
    const value = checked || (target < 7 && weekCount >= target) ? 1 : 0;
    score = score * mult + value * (1 - mult);
  }
  return Math.max(0, Math.min(1, score));
}

/** 어제 거르고 오늘도 아직 안 했나요? "두 번 연속 거르지 않기"를 돕습니다. */
export function atRiskOfDoubleMiss(habit, today) {
  if ((habit.targetPerWeek || 7) < 7) return false;
  const checks = habit.checks || [];
  if (!habit.createdAt || daysBetween(habit.createdAt, today) < 1) return false;
  return !checks.includes(addDays(today, -1)) && !checks.includes(today);
}
