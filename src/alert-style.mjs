// SERVER ONLY. Your alert style changes what the tracker points out to YOU.
// The style is the one you saved last on your Student workshop card (Balanced until you save one).
//   Tell me fast      → small moves get marked on the chart, any cent counts on the price
//   Balanced          → the usual marks, 50 cents or more on the price
//   Only big changes  → only the biggest move, $1 or more on the price
// Two accounts looking at the same numbers can see different marks.
import { detect } from './change-detector.mjs';

export const STYLES = {
  quick: { label: 'Tell me fast', jump: { width: 1, threshold: 8 }, priceStep: 0.01 },
  balanced: { label: 'Balanced', jump: { width: 3, threshold: 15 }, priceStep: 0.5 },
  steady: { label: 'Only big changes', jump: { width: 3, threshold: 25 }, priceStep: 1 },
};
export const DEFAULT_STYLE = 'balanced';

// The style id this account saved last on a workshop card ('balanced' when none is saved).
export function alertStyleOf(state) {
  const student = state?.student;
  const choice = student?.cards?.[student?.lastSaved]?.choice;
  return Object.hasOwn(STYLES, choice ?? '') ? choice : DEFAULT_STYLE;
}

export const styleLabel = (styleId) => (STYLES[styleId] ?? STYLES[DEFAULT_STYLE]).label;

const DAY_MS = 24 * 60 * 60 * 1000;

// The shared jump finder. `days` is a list of { at, value }, oldest first (`at` = that day in ms).
// It only compares days in a row, so a gap never counts as a jump.
// Returns a list of { at, up } where `at` is the first day after the jump.
export function findJumps(days, styleId = DEFAULT_STYLE) {
  if (!Array.isArray(days)) return [];
  const settings = (STYLES[styleId] ?? STYLES[DEFAULT_STYLE]).jump;
  const jumps = [];
  let start = 0;
  for (let i = 1; i <= days.length; i++) {
    if (i < days.length && days[i].at - days[i - 1].at === DAY_MS) continue;
    const run = days.slice(start, i);
    for (const alarm of detect(run.map((day) => Number(day.value) || 0), settings))
      jumps.push({ at: run[alarm.at].at, up: alarm.direction > 0 });
    start = i;
  }
  return jumps;
}

// One line about the price since this account's first check, for this account's style.
export function priceNote(first, now, styleId = DEFAULT_STYLE) {
  if (!Number.isFinite(first) || !Number.isFinite(now)) return '';
  const cents = Math.round((now - first) * 100);
  if (cents === 0) return 'No change since your first check.';
  const step = Math.round((STYLES[styleId] ?? STYLES[DEFAULT_STYLE]).priceStep * 100);
  if (Math.abs(cents) < step) return 'No big change since your first check.';
  return (cents > 0 ? 'Up $' : 'Down $') + (Math.abs(cents) / 100).toFixed(2) + ' since your first check.';
}

// Practice search numbers for the hype card when there is no key (like on our laptops):
// 30 days ending yesterday, with two skipped days, small wiggles, one jump and one big jump.
// With these, Tell me fast marks 7 jumps, Balanced 2 and Only big changes 1.
const PRACTICE = [22, 24, 21, 32, 28, 27, 25, 36, 27, 26, null, null,
  30, 28, 27, 46, 50, 47, 49, 40, 48, 45, 42, 80, 84, 90, 86, 82, 88, 85];
export function practiceDays(now = Date.now()) {
  const today = Math.floor(now / DAY_MS) * DAY_MS;
  return PRACTICE.map((value, k) => ({ at: today - (PRACTICE.length - k) * DAY_MS, value }))
    .filter((day) => day.value !== null);
}
