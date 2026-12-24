/* Motion helpers. Every effect answers something the user or the market did, runs on transform, opacity or
 * clip-path only, and is skipped when the system asks for reduced motion. */
const EASE_OUT = 'cubic-bezier(0.22, 1, 0.36, 1)';

// Replace a number and roll only the digits that changed, upwards for a rise and downwards for a fall.
function rollNumber(el, text, dir = 1) {
  if (!el || el.dataset.v === text) return false;
  const old = el.dataset.v || '';
  el.dataset.v = text;
  if (!old || old === '—' || text === '—' || reduceMotion() || document.hidden || !el.animate) { el.textContent = text; return true; }
  const visual = document.createElement('span');
  visual.className = 'roll'; visual.setAttribute('aria-hidden', 'true');
  const pad = text.length - old.length; // align from the right so units line up with units
  [...text].forEach((ch, i) => {
    const cell = document.createElement('span');
    cell.className = 'roll-cell'; cell.textContent = ch;
    const was = old[i - pad];
    if (/\d/.test(ch) && was !== ch) {
      const timing = { duration: 520, delay: (text.length - i) * 14, easing: EASE_OUT, fill: 'backwards' };
      if (/\d/.test(was || '')) {
        const ghost = document.createElement('span');
        ghost.className = 'roll-ghost'; ghost.textContent = was;
        cell.appendChild(ghost);
        // The ghost moves with its cell, so it starts at rest by offsetting the cell's own travel.
        ghost.style.transform = `translateY(${-100 * dir}%)`;
        ghost.animate([{ opacity: 1 }, { opacity: 0 }], { ...timing, fill: 'both' });
      }
      cell.animate([{ transform: `translateY(${100 * dir}%)` }, { transform: 'none' }], timing);
    }
    visual.appendChild(cell);
  });
  const sr = document.createElement('span');
  sr.className = 'sr-only'; sr.textContent = text;
  el.replaceChildren(sr, visual);
  clearTimeout(el._roll);
  el._roll = setTimeout(() => { el.textContent = el.dataset.v; }, 560 + text.length * 14);
  return true;
}

// Re-render a list and slide every item that survives from where it was to where it is now.
function flipRender(container, render) {
  if (reduceMotion() || !container.animate) { render(); return; }
  const inView = r => r.bottom > -200 && r.top < innerHeight + 200;
  const before = new Map();
  container.querySelectorAll('[data-commodity]').forEach(el => before.set(el.dataset.commodity, el.getBoundingClientRect()));
  render();
  let entering = 0;
  container.querySelectorAll('[data-commodity]').forEach(el => {
    const now = el.getBoundingClientRect();
    const was = before.get(el.dataset.commodity);
    if (!inView(now) && !(was && inView(was))) return;
    if (was && Math.abs(was.width - now.width) < 2) {
      const dx = was.left - now.left, dy = was.top - now.top;
      if (dx || dy) el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], { duration: 420, easing: EASE_OUT });
    } else {
      el.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 300, delay: Math.min(entering++, 10) * 18, easing: EASE_OUT, fill: 'backwards' });
    }
  });
}

// Grow the desktop chart window out of the card that opened it.
function expandFrom(sheet, origin) {
  if (reduceMotion() || !origin || !sheet.animate || matchMedia('(max-width: 768px)').matches) return;
  const a = origin.getBoundingClientRect(), b = sheet.getBoundingClientRect();
  if (!a.width || !b.width) return;
  const x = a.left + a.width / 2 - (b.left + b.width / 2), y = a.top + a.height / 2 - (b.top + b.height / 2);
  sheet.animate([{ transform: `translate(${x}px, ${y}px) scale(${Math.max(0.2, a.width / b.width)})`, opacity: 0.2 }, { transform: 'none', opacity: 1 }], { duration: 460, easing: EASE_OUT });
}

// Wipe the new theme in from the button that was pressed.
function revealTheme(button, apply) {
  if (!document.startViewTransition || reduceMotion() || !button) { apply(); return; }
  const r = button.getBoundingClientRect();
  const x = r.left + r.width / 2, y = r.top + r.height / 2;
  const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  const t = document.startViewTransition(apply);
  t.ready.then(() => document.documentElement.animate(
    { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
    { duration: 520, easing: 'cubic-bezier(0.4, 0, 0.2, 1)', pseudoElement: '::view-transition-new(root)' }
  )).catch(() => { /* skipped by the browser: the theme has still changed */ });
}

// Sparkline path. The viewBox stretches with the card; the end dot is placed separately so it stays round.
function sparkSvg(values, animate) {
  const lo = Math.min(...values), hi = Math.max(...values), span = hi - lo || 1;
  const pts = values.map((v, i) => [(i / (values.length - 1)) * 100, 36 - ((v - lo) / span) * 32]);
  const d = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(2)} ${y.toFixed(2)}`).join('');
  const end = pts[pts.length - 1];
  return `<svg viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true" class="${animate ? 'draw' : ''}">
    <path class="spark-fill" d="${d}L100 40L0 40Z"/><path class="spark-line" d="${d}" vector-effect="non-scaling-stroke"/></svg>
    <i class="spark-dot" style="top:${(end[1] / 40 * 100).toFixed(1)}%"></i>`;
}
