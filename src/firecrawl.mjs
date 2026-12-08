// SERVER ONLY. The shared helper every squishy lookup uses to ask Firecrawl's Alexandria
// data library for live numbers. Never import this file from public/: it reads
// FIRECRAWL_API_KEY, which must stay on the server. Set it as a Vercel environment variable
// (or export it in your Terminal). Never write a key into the repo, browser code or screenshots.
//
// What it does for you:
// - No key (like on our laptops): returns made-up practice numbers, marked sample: true.
// - Remembers each answer for 15 minutes, so repeat clicks are free.
// - At most 20 paid lookups per hour for the whole app (all lookups share this limit).
//
// Make a lookup like this (see test/firecrawl.test.mjs for a full example):
//   export const getThing = createFirecrawlLookup({
//     name: 'Thing lookup',
//     body: { alexandria: { provider: '...', capability: '...', options: { ... } } },
//     read: (json) => ({ ...numbers from json.data.alexandria[0].data... }),
//     sample: (now) => ({ ...made-up numbers with the same shape... }),
//   });
//   const answer = await getThing(); // { ...your numbers, sample, cached, fetchedAt }

export const ENDPOINT = 'https://api.firecrawl.dev/v2/scrape';
export const CACHE_MS = 15 * 60 * 1000;
export const MAX_PAID_LOOKUPS_PER_HOUR = 20;
export const HOUR_MS = 60 * 60 * 1000;
export const LIMIT_CODE = 'FIRECRAWL_LOOKUP_LIMIT';
export const LIMIT_MESSAGE =
  'Live numbers are paused for now: the app used its 20 lookups for this hour. Please try again later.';
const TIMEOUT_MS = 20_000;

export class LookupLimitError extends Error {
  constructor(message = LIMIT_MESSAGE) {
    super(message);
    this.name = 'LookupLimitError';
    this.code = LIMIT_CODE;
  }
}

// One hourly budget of paid calls. Only real network calls count: remembered answers,
// shared in-flight requests and practice numbers are free.
export function createPaidLookupBudget(maxPerHour = MAX_PAID_LOOKUPS_PER_HOUR) {
  const paidCallTimes = [];
  return {
    // Records one paid call at `now`, or returns false when the hourly limit is reached.
    take(now) {
      while (paidCallTimes.length && now - paidCallTimes[0] >= HOUR_MS) paidCallTimes.shift();
      if (paidCallTimes.length >= maxPerHour) return false;
      paidCallTimes.push(now);
      return true;
    },
  };
}

// The one budget every lookup in the running app shares.
export const sharedBudget = createPaidLookupBudget();

// Builds one lookup. `options` lets tests swap in a fake fetch, env, clock or budget.
export function createFirecrawlLookup({ name = 'Lookup', body, read, sample }, options = {}) {
  if (!body || typeof read !== 'function' || typeof sample !== 'function')
    throw new Error('A Firecrawl lookup needs a body, a read function and a sample function.');
  const env = options.env ?? process.env;
  const fetchFn = options.fetch ?? ((...args) => globalThis.fetch(...args));
  const clock = options.clock ?? Date.now;
  const budget = options.budget ?? sharedBudget;
  let cached = null; // { at, value }
  let pending = null; // one paid request shared by everyone who asks at the same moment

  async function fetchLive(key) {
    const response = await fetchFn(ENDPOINT, {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    // Error messages never include the key or the raw answer.
    if (!response.ok) throw new Error(name + ' failed with HTTP ' + response.status + '.');
    return { ...read(await response.json()), sample: false };
  }

  return async function lookup() {
    const key = typeof env.FIRECRAWL_API_KEY === 'string' ? env.FIRECRAWL_API_KEY.trim() : '';
    const now = clock();
    if (!key) return { ...sample(now), sample: true, cached: false, fetchedAt: new Date(now).toISOString() };
    if (cached && now - cached.at < CACHE_MS) return { ...cached.value, cached: true };
    if (!pending) {
      // Count the call when it is sent: a failed request may still use credits.
      if (!budget.take(now)) throw new LookupLimitError();
      pending = fetchLive(key)
        .then((value) => {
          const at = clock();
          cached = { at, value: { ...value, fetchedAt: new Date(at).toISOString() } };
          return cached.value;
        })
        .finally(() => {
          pending = null;
        });
    }
    return { ...(await pending), cached: false };
  };
}
