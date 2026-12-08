// The Spider-Man squishy tracker box. The browser only asks; the server does every lookup.
import { boot } from './classroom.mjs';

const el = (id) => document.getElementById(id);

// "Price of one ball" card: coming soon. The price teammate fills this in from `price`,
// the answer of the server's "price" lookup (null until the first check finds one).
function renderPrice(price) {}

// "How much people search for it" card: coming soon. The hype teammate fills this in from
// `hype`, the answer of the server's "hype" lookup (null until the first check finds one).
function renderHype(hype) {}

function render(v) {
  const answers = v?.squishy?.answers ?? {};
  renderPrice(answers.price ?? null);
  renderHype(answers.hype ?? null);
}

function setStatus(text, error = false) {
  el('squishy-status').textContent = text;
  el('squishy-status').dataset.error = error ? 'yes' : 'no';
}

const api = boot({ render });

el('squishy-check').addEventListener('click', async () => {
  const button = el('squishy-check');
  button.disabled = true;
  setStatus('Checking…');
  try {
    const v = await api.act('squishyCheck', {});
    setStatus(v?.squishy?.note || 'Updated just now.');
  } catch (err) {
    setStatus(err.message || "Couldn't check right now. Try again in a few minutes.", true);
  } finally {
    button.disabled = false;
  }
});
document.addEventListener('classroom:signout', () => setStatus(''));
