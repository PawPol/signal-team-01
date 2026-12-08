// The Spider-Man squishy tracker box. The browser only asks; the server does every lookup.
import { boot } from './classroom.mjs';
// Each card has its own file, so the two teammates never edit the same file.
import { renderPrice } from './price-card.mjs';
import { renderHype } from './hype-card.mjs';
import { burst, pop } from './fun.mjs';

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

// A little web-sling after each check, and a bigger one when the newest search jump is a new jump up.
let lastJump = null;
function celebrate(button, answers) {
  if (!answers?.price && !answers?.hype) return;
  burst(button, ['🕸️', '🕷️', '💥', '⭐']);
  pop(el('price-card'));
  pop(el('hype-card'));
  const newest = answers.hype?.jumps?.at(-1);
  const key = newest ? String(newest.at) : null;
  if (newest?.up && key !== lastJump) burst(el('hype-card'), ['🔥', '🚀', '📈', '💥'], { count: 26, spread: 260 });
  lastJump = key;
}

const api = boot({ render });

el('squishy-check').addEventListener('click', async () => {
  const button = el('squishy-check');
  button.disabled = true;
  setStatus('Checking…');
  try {
    const v = await api.act('squishyCheck', {});
    setStatus(v?.squishy?.note || 'Updated just now.');
    celebrate(button, v?.squishy?.answers);
  } catch (err) {
    setStatus(err.message || "Couldn't check right now. Try again in a few minutes.", true);
  } finally {
    button.disabled = false;
  }
});
document.addEventListener('classroom:signout', () => setStatus(''));
