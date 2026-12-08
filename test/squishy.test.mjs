import { test } from 'node:test';
import assert from 'node:assert/strict';
import { initialState, prepare, apply, view } from '../src/track.mjs';
import { setLookups, NOTHING_YET, TRY_LATER } from '../src/squishy.mjs';
import { LookupLimitError } from '../src/firecrawl.mjs';
import { detect } from '../src/change-detector.mjs';

// One click on "Check the squishy", the way the server runs it.
async function click(state, browserInput = {}) {
  const input = await prepare('squishyCheck', browserInput);
  return apply(state, 'squishyCheck', input);
}

test('with no lookups yet, a click shows a friendly coming-soon note', async () => {
  const before = setLookups({});
  try {
    const state = initialState();
    assert.deepEqual(view(state).squishy, { answers: {}, note: '', checkedAt: null, style: 'Balanced' });
    assert.deepEqual(await click(state), { activity: 'Checked the squishy' });
    assert.equal(view(state).squishy.note, NOTHING_YET);
    assert.ok(Number.isFinite(view(state).squishy.checkedAt));
  } finally {
    setLookups(before);
  }
});

test('one click runs every lookup on the server and each answer replaces the last one', async () => {
  let n = 0;
  const before = setLookups({
    price: async () => ({ price: 10 + n, sample: false, cached: false }),
    hype: async () => ({ days: [n], sample: true, cached: true }),
  });
  try {
    const state = initialState();
    // Whatever the browser sends is ignored: the server does the lookups itself.
    await click(state, { answers: { price: { price: 0.01 } } });
    n = 1;
    await click(state);
    const box = view(JSON.parse(JSON.stringify(state))).squishy;
    assert.deepEqual(box.answers, {
      price: { price: 11, sample: false, change: 'Up $1.00 since your first check.', style: 'Balanced' },
      hype: { days: [1], sample: true, jumps: [], style: 'Balanced' },
    });
    assert.equal(box.note, '');
  } finally {
    setLookups(before);
  }
});

test('if one lookup fails the other still shows, with a short note', async () => {
  const before = setLookups({
    price: async () => { throw new Error('HTTP 500'); },
    hype: async () => ({ days: [5], sample: false }),
  });
  const quiet = console.error;
  console.error = () => {};
  try {
    const state = initialState();
    await click(state);
    assert.deepEqual(view(state).squishy.answers, { hype: { days: [5], sample: false, jumps: [], style: 'Balanced' } });
    assert.equal(view(state).squishy.note, "Couldn't get the price this time.");
  } finally {
    setLookups(before);
    console.error = quiet;
  }
});

test('if every lookup fails the click shows one friendly error, or the hourly-limit message', async () => {
  const quiet = console.error;
  console.error = () => {};
  const before = setLookups({ price: async () => { throw new Error('timeout'); } });
  try {
    await assert.rejects(prepare('squishyCheck', {}), new RegExp(TRY_LATER.slice(0, 20)));
    setLookups({ price: async () => { throw new LookupLimitError(); } });
    await assert.rejects(prepare('squishyCheck', {}), /paused/);
  } finally {
    setLookups(before);
    console.error = quiet;
  }
});

test('other actions are refused, and old saved accounts still open', () => {
  assert.throws(() => apply(initialState(), 'brief', {}), /Unknown/);
  assert.deepEqual(view({ active: 'trend', studies: {} }).squishy.answers, {});
});

test('the change detector marks one big jump between two flat stretches', () => {
  const values = [10, 12, 11, 10, 11, 45, 47, 46, 45, 44];
  const jumps = detect(values, { width: 3, threshold: 15 });
  assert.equal(jumps.length, 1);
  assert.equal(jumps[0].direction, 1);
  assert.ok(jumps[0].at >= 3 && jumps[0].at <= 5, 'the jump is marked around the change');
  assert.deepEqual(detect([20, 22, 19, 21, 23, 20, 22], { width: 3, threshold: 15 }), []);
  assert.equal(detect([50, 50, 50, 10, 10, 10], { width: 3, threshold: 15, direction: 'up' }).length, 0);
  assert.throws(() => detect([1, 2], { width: 0, threshold: 15 }), /settings/);
});
