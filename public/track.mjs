// The Spider-Man squishy tracker box. The browser only asks; the server does every lookup.
import { boot } from './classroom.mjs';
// Each card has its own file, so the two teammates never edit the same file.
import { renderPrice } from './price-card.mjs';
import { renderHype } from './hype-card.mjs';

const el = (id) => document.getElementById(id);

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
