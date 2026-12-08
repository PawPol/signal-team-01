import { test } from 'node:test';
import assert from 'node:assert/strict';
import { alertStyleOf, findJumps, priceNote, practiceDays, styleLabel } from '../src/alert-style.mjs';
import { initialState, apply, view } from '../src/track.mjs';
import { applyStudent } from '../src/student-feature.mjs';

const DAY = 24 * 60 * 60 * 1000;
const days = (values, start = Date.UTC(2026, 10, 24)) =>
  values.map((value, i) => ({ at: start + i * DAY, value }));
// The recorded search numbers (Nov 24 – Dec 7, every day in a row).
const recorded = days([37, 26, 31, 58, 50, 52, 45, 43, 44, 55, 52, 49, 52, 46]);

test('the three styles mark clearly different numbers of jumps', () => {
  const practice = practiceDays(Date.UTC(2026, 11, 8));
  assert.equal(practice.length, 28);
  assert.equal(practice.at(-1).at, Date.UTC(2026, 11, 7), 'practice days end yesterday');
  assert.deepEqual(['quick', 'balanced', 'steady'].map((s) => findJumps(practice, s).length), [7, 2, 1]);
  assert.deepEqual(['quick', 'balanced', 'steady'].map((s) => findJumps(recorded, s).length), [4, 1, 0]);
  assert.deepEqual(findJumps(recorded, 'balanced'), [{ at: Date.UTC(2026, 10, 27), up: true }]);
  assert.deepEqual(findJumps(recorded), findJumps(recorded, 'balanced'), 'Balanced is the default');
});

test('a gap between days never counts as a jump', () => {
  const gap = [...days([10, 10, 10]), ...days([90, 90, 90], Date.UTC(2026, 10, 30))];
  assert.deepEqual(findJumps(gap, 'quick'), []);
  assert.deepEqual(findJumps(null, 'quick'), []);
});

test('the price line depends on the style', () => {
  assert.equal(priceNote(14.99, 14.99, 'quick'), 'No change since your first check.');
  assert.equal(priceNote(9.99, 10.29, 'quick'), 'Up $0.30 since your first check.');
  assert.equal(priceNote(9.99, 10.29, 'balanced'), 'No big change since your first check.');
  assert.equal(priceNote(9.99, 10.79, 'balanced'), 'Up $0.80 since your first check.');
  assert.equal(priceNote(9.99, 10.79, 'steady'), 'No big change since your first check.');
  assert.equal(priceNote(10.99, 9.99, 'steady'), 'Down $1.00 since your first check.');
  assert.equal(priceNote(undefined, 9.99, 'quick'), '');
});

test('your style is the choice you saved last on a workshop card', () => {
  assert.equal(alertStyleOf(initialState()), 'balanced');
  const cards = { 'first-choice': { choice: 'quick' }, 'early-alert': { choice: 'steady' } };
  assert.equal(alertStyleOf({ student: { cards, lastSaved: 'early-alert' } }), 'steady');
  assert.equal(alertStyleOf({ student: { cards, lastSaved: 'first-choice' } }), 'quick');
  assert.equal(alertStyleOf({ student: { cards: { 'first-choice': { choice: '' } }, lastSaved: 'first-choice' } }), 'balanced');
  assert.equal(alertStyleOf({ student: { cards: { x: { choice: '__proto__' } }, lastSaved: 'x' } }), 'balanced');
  assert.equal(styleLabel('steady'), 'Only big changes');
  // Before Tuesday's exercise Save my choice fails and the style stays Balanced; after it, it follows the save.
  const state = initialState();
  let saved = true;
  try { applyStudent(state, 'student.save', { feature: 'first-choice', choice: 'steady' }); } catch { saved = false; }
  assert.equal(alertStyleOf(state), saved ? 'steady' : 'balanced');
});

test('two accounts see different marks and price lines for the same numbers', () => {
  const answers = { hype: { days: recorded, sample: false }, price: { price: 14.99, sample: false } };
  const maya = initialState();
  const sam = initialState();
  for (const state of [maya, sam]) apply(state, 'squishyCheck', { answers, failed: [], at: 1 });
  maya.student = { cards: { 'first-choice': { choice: 'quick' } }, lastSaved: 'first-choice' };
  sam.student = { cards: { 'early-alert': { choice: 'steady' } }, lastSaved: 'early-alert' };
  const a = view(JSON.parse(JSON.stringify(maya))).squishy;
  const b = view(JSON.parse(JSON.stringify(sam))).squishy;
  assert.equal(a.answers.hype.jumps.length, 4);
  assert.equal(b.answers.hype.jumps.length, 0);
  assert.equal(a.answers.hype.style, 'Tell me fast');
  assert.equal(b.answers.price.style, 'Only big changes');
  assert.equal(a.style, 'Tell me fast');
  // A later, different price is compared with this account's first price.
  apply(sam, 'squishyCheck', { answers: { price: { price: 16.49, sample: false } }, failed: [], at: 2 });
  assert.equal(view(sam).squishy.answers.price.change, 'Up $1.50 since your first check.');
});
