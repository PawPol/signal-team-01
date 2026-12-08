import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import {
  createFirecrawlLookup, createPaidLookupBudget, ENDPOINT, CACHE_MS, HOUR_MS, LIMIT_CODE,
  MAX_PAID_LOOKUPS_PER_HOUR,
} from '../src/firecrawl.mjs';

// A made-up Alexandria answer in the same shape Firecrawl returns. No test uses the internet.
const answer = { success: true, data: { alexandria: [{ data: { results: [{ price: { amount: 3.5 } }] } }] } };
const body = { alexandria: { provider: 'example-provider', capability: 'example/thing', options: { id: 'x' } } };
const spec = {
  name: 'Example lookup',
  body,
  read: (json) => ({ amount: json.data.alexandria[0].data.results[0].price.amount }),
  sample: () => ({ amount: 1 }),
};

function fakeFetch(reply = () => new Response(JSON.stringify(answer), { status: 200 })) {
  const calls = [];
  const fetch = async (url, init) => {
    calls.push({ url, init });
    return reply();
  };
  return { fetch, calls };
}

function setup({ key = 'test-key-not-real', reply, budget = createPaidLookupBudget() } = {}) {
  let now = Date.UTC(2026, 11, 9, 12);
  const { fetch, calls } = fakeFetch(reply);
  const lookup = createFirecrawlLookup(spec, {
    env: key ? { FIRECRAWL_API_KEY: key } : {}, fetch, clock: () => now, budget,
  });
  return { lookup, calls, later: (ms) => { now += ms; } };
}

test('without a key it returns practice numbers marked sample and never calls Firecrawl', async () => {
  const { lookup, calls } = setup({ key: '' });
  const result = await lookup();
  assert.equal(result.sample, true);
  assert.equal(result.amount, 1);
  assert.match(result.fetchedAt, /^2026-12-09T12/);
  assert.equal(calls.length, 0);
});

test('with a key it posts the Alexandria body to Firecrawl with the key in the header only', async () => {
  const { lookup, calls } = setup();
  const result = await lookup();
  assert.deepEqual({ amount: result.amount, sample: result.sample, cached: result.cached }, { amount: 3.5, sample: false, cached: false });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, ENDPOINT);
  assert.equal(calls[0].init.method, 'POST');
  assert.equal(calls[0].init.headers.Authorization, 'Bearer test-key-not-real');
  assert.deepEqual(JSON.parse(calls[0].init.body), body);
});

test('an answer is remembered for 15 minutes, and callers at the same moment share one call', async () => {
  const { lookup, calls, later } = setup();
  const [a, b] = await Promise.all([lookup(), lookup()]);
  assert.equal(a.amount, 3.5);
  assert.equal(b.amount, 3.5);
  assert.equal(calls.length, 1);
  later(CACHE_MS - 1000);
  assert.equal((await lookup()).cached, true);
  assert.equal(calls.length, 1);
  later(2000);
  assert.equal((await lookup()).cached, false);
  assert.equal(calls.length, 2);
});

test('all lookups share at most 20 paid calls an hour; remembered answers are free', async () => {
  const budget = createPaidLookupBudget();
  const many = Array.from({ length: MAX_PAID_LOOKUPS_PER_HOUR + 1 }, () => setup({ budget }));
  const paid = () => many.reduce((sum, one) => sum + one.calls.length, 0);
  for (const one of many.slice(0, -1)) {
    await one.lookup();
    await one.lookup(); // remembered, free
  }
  assert.equal(paid(), MAX_PAID_LOOKUPS_PER_HOUR);
  const last = many.at(-1);
  await assert.rejects(last.lookup(), (error) => error.code === LIMIT_CODE && /paused/.test(error.message));
  assert.equal(paid(), MAX_PAID_LOOKUPS_PER_HOUR);
  last.later(HOUR_MS);
  assert.equal((await last.lookup()).amount, 3.5);
});

test('a failed lookup says so without the key or the raw answer, and is not remembered', async () => {
  let status = 500;
  const { lookup, calls } = setup({ reply: () => new Response('secret details', { status }) });
  await assert.rejects(lookup(), (error) => {
    assert.match(error.message, /Example lookup failed with HTTP 500/);
    assert.ok(!error.message.includes('test-key-not-real') && !error.message.includes('secret details'));
    return true;
  });
  status = 200;
  await assert.rejects(lookup()); // the body is not valid JSON
  assert.equal(calls.length, 2);
});

test('no file the browser loads mentions the key or imports the server helpers', async () => {
  for (const name of await readdir(new URL('../public/', import.meta.url))) {
    const text = await readFile(new URL('../public/' + name, import.meta.url), 'utf8');
    assert.ok(!/FIRECRAWL_API_KEY|firecrawl\.mjs|squishy\.mjs|api\.firecrawl/i.test(text), name + ' must stay key-free.');
  }
});
