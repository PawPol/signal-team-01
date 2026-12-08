// The look picker ("skins"). Looks only: it sets data-skin on the page and remembers the pick in this browser.
// It loads before the page draws, so the page never flashes the wrong look.
// To add a skin: add a line below, then add its colors in public/skins.css.
(() => {
  const SKINS = [
    { id: 'spidey', name: 'Spidey', colors: ['#ff2f4b', '#2f6bff'] },
    { id: 'venom', name: 'Venom', colors: ['#0b0814', '#8f4dff'] },
    { id: 'miles', name: 'Miles', colors: ['#e3001b', '#00f0ff'] },
    { id: 'classic', name: 'Classic', colors: ['#1b1f38', '#8df3cf'] },
  ];
  const KEY = 'squishy-tracker-skin';
  const root = document.documentElement;
  let saved = null;
  try { saved = localStorage.getItem(KEY); } catch {}
  if (!SKINS.some((s) => s.id === saved)) saved = SKINS[0].id;
  root.dataset.skin = saved;

  document.addEventListener('DOMContentLoaded', () => {
    const box = document.getElementById('skin-picker');
    if (!box) return;
    const label = document.createElement('span');
    label.className = 'skin-label';
    label.textContent = 'Look';
    box.append(label);
    for (const skin of SKINS) {
      const pick = document.createElement('button');
      pick.type = 'button';
      pick.className = 'skin-choice';
      pick.dataset.pick = skin.id;
      pick.title = skin.name + ' look';
      pick.setAttribute('aria-label', skin.name + ' look');
      const dot = document.createElement('span');
      dot.className = 'skin-dot';
      dot.setAttribute('aria-hidden', 'true');
      dot.style.background = 'linear-gradient(135deg, ' + skin.colors.join(', ') + ')';
      const name = document.createElement('span');
      name.className = 'skin-name';
      name.textContent = skin.name;
      pick.append(dot, name);
      pick.addEventListener('click', () => {
        root.dataset.skin = skin.id;
        try { localStorage.setItem(KEY, skin.id); } catch {}
        sync();
      });
      box.append(pick);
    }
    function sync() {
      for (const pick of box.querySelectorAll('.skin-choice'))
        pick.setAttribute('aria-pressed', String(pick.dataset.pick === root.dataset.skin));
      const color = getComputedStyle(root).getPropertyValue('--skin-bar').trim();
      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta && color) meta.content = color;
    }
    sync();
  });
})();
