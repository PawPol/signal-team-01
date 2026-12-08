// SERVER ONLY. The "Check the squishy" button: one click asks the server to run every
// lookup listed below, saves the answers in this learner's account and shows them in the
// Spider-Man squishy tracker box.
import { LIMIT_CODE } from './firecrawl.mjs';
import { getSquishyPrice } from './squishy-price.mjs';
import { getSquishyHype } from './squishy-hype.mjs';
import { alertStyleOf, styleLabel, findJumps, priceNote } from './alert-style.mjs';

// One lookup per card. Each teammate builds theirs in its own file:
//   price → src/squishy-price.mjs → the "Price of one ball" card
//   hype  → src/squishy-hype.mjs  → the "How much people search for it" card
// A lookup that is still null (coming soon) is skipped.
let lookups = Object.fromEntries(
  Object.entries({ price: getSquishyPrice, hype: getSquishyHype }).filter(([, fn]) => typeof fn === 'function'),
);

// Tests swap in fake lookups so they never use the internet. Returns the previous ones.
export function setLookups(next) {
  const before = lookups;
  lookups = next;
  return before;
}

export const NOTHING_YET = 'Nothing to look up yet. The price and the hype are coming soon.';
export const TRY_LATER = "Couldn't check the squishy right now. Try again in a few minutes.";
const cardNames = { price: 'the price', hype: 'the hype' };

// Runs on the server before apply(). The browser never sends the numbers: it only asks.
// If one lookup fails the others still count; if every lookup fails, the click shows an error.
export async function prepareCheck(now = Date.now()) {
  const names = Object.keys(lookups);
  const settled = await Promise.allSettled(names.map((name) => lookups[name]()));
  const answers = {};
  const failed = [];
  settled.forEach((result, i) => {
    const value = result.value;
    if (result.status === 'fulfilled' && value && typeof value === 'object' && !Array.isArray(value)) {
      const { cached, ...saved } = value; // "remembered or not" is not worth saving
      answers[names[i]] = saved;
      return;
    }
    failed.push(names[i]);
    if (result.reason?.code !== LIMIT_CODE)
      console.error('Squishy ' + names[i] + ' lookup failed: ' + (result.reason?.message || 'no answer'));
  });
  if (names.length && !Object.keys(answers).length) {
    const limited = settled.find((result) => result.reason?.code === LIMIT_CODE);
    throw new Error(limited ? limited.reason.message : TRY_LATER);
  }
  return { answers, failed, at: now };
}

// Saves what prepareCheck found. Each new answer replaces the old one for that card.
export function applyCheck(state, input = {}) {
  const box = (state.squishy ??= {});
  box.answers ??= {};
  const answers = input.answers ?? {};
  for (const [name, answer] of Object.entries(answers)) box.answers[name] = answer;
  // Remember this account's first price, so the price card can say what changed since then.
  if (!Number.isFinite(box.firstPrice) && Number.isFinite(answers.price?.price)) box.firstPrice = answers.price.price;
  const notes = (input.failed ?? []).map((name) => "Couldn't get " + (cardNames[name] ?? name) + ' this time.');
  if (!Object.keys(answers).length && !notes.length) notes.push(NOTHING_YET);
  box.note = notes.join(' ');
  box.checkedAt = Number.isFinite(input.at) ? input.at : null;
  return { activity: 'Checked the squishy' };
}

// What the browser gets to show in the tracker box. Each card's answer also gets this
// account's alert style (see src/alert-style.mjs):
//   hype.jumps  → the big jumps to mark on the chart, found with your style
//   price.change → one line about the price since your first check, for your style
//   .style      → the style's name, for the line "Your alert style: …"
export function squishyView(state) {
  const box = state?.squishy ?? {};
  const styleId = alertStyleOf(state);
  const style = styleLabel(styleId);
  const answers = { ...(box.answers ?? {}) };
  if (answers.hype && typeof answers.hype === 'object')
    answers.hype = { ...answers.hype, jumps: findJumps(answers.hype.days, styleId), style };
  if (answers.price && typeof answers.price === 'object')
    answers.price = { ...answers.price, change: priceNote(box.firstPrice, answers.price.price, styleId), style };
  return {
    answers,
    note: box.note ?? '',
    checkedAt: box.checkedAt ?? null,
    style,
  };
}
