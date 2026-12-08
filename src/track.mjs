// The app's own actions. The squishy tracker lives in src/squishy.mjs.
import { prepareCheck, applyCheck, squishyView } from './squishy.mjs';

// Keeps saved accounts and rooms working: the database rows are filed under this name.
export const trackId = 'signals';

export function initialState() {
  return { squishy: {} };
}

export function view(state) {
  return { squishy: squishyView(state) };
}

// Runs on the server before apply(). For the squishy check it ignores whatever the browser
// sent and does the lookups itself.
export async function prepare(action, input = {}) {
  return action === 'squishyCheck' ? prepareCheck() : input;
}

export function apply(state, action, input = {}) {
  if (action === 'squishyCheck') return applyCheck(state, input);
  throw new Error('Unknown squishy tracker action.');
}

// Student workshop: the alert styles each workshop card can suggest, save and rate.
// Keep the IDs: the workshop cards in src/features/ pick from them by ID.
const alertStyles = [
  { id: 'balanced', label: 'Balanced', prior: 0.42 },
  { id: 'quick', label: 'Tell me fast', prior: 0.12 },
  { id: 'steady', label: 'Only big changes', prior: 0.12 },
];

export function studentCandidates() {
  return alertStyles.map((style, i) => ({
    ...style,
    // A shared feature plus one of its own, so a rating teaches the card about this style.
    features: [1, ...alertStyles.map((_, j) => (i === j ? 1 : 0))],
  }));
}
