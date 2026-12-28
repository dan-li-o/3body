// What leaves the figure: the pretend error boxes, and the number that hangs over the page.
// Harmless by design: page elements only (no real alerts, nothing opens, downloads or asks for anything), an invented
// old computer, words no real system would say, and Escape ends the boxes at once.
import { el } from '../core/core.js';

export const MESSAGES = [
  ['ball.exe', 'The ball has performed an illegal operation.', ['OK']],
  ['physics.dll', 'The law you are looking for could not be found.', ['Retry', 'Cancel']],
  ['ball.exe', 'Energy is not conserved. Conserve it now?', ['Yes', 'No']],
  ['symmetry.sys', 'Symmetry is broken. Who broke it?', ['The rabbit', 'Me']],
  ['cause.exe', 'Effect has started before cause.', ['OK']],
  ['ball.exe', 'This ball is already in another universe.', ['OK']],
  ['space.sys', 'Here is no longer the same as there.', ['Ignore']],
  ['physics.dll', 'Yesterday’s data no longer applies.', ['Retry', 'Cancel']],
  ['table.exe', 'The table is not responding. The table is responding too much.', ['OK']],
  ['ball.exe', 'Not enough physics to complete this operation.', ['OK']],
];
const MAX = 18, GIVE_UP = 5, LAST = 13000;
const ICON = '<svg width="36" height="36" viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="16" fill="#d40000" stroke="#600"/><path d="M12 12l12 12M24 12L12 24" stroke="#fff" stroke-width="4" stroke-linecap="round"/></svg>';

// near: the table's rectangle, where the first box appears. done(): called once, when all of them are gone.
export function boxes(near, { still = false, label = '', done }) {
  const root = el('div', { className: 'ul-demon-boxes' }, document.body); root.setAttribute('role', 'group'); root.setAttribute('aria-label', label);
  const timers = new Set(), later = (f, ms) => { const t = setTimeout(() => { timers.delete(t); f(); }, ms); timers.add(t); }; let n = 0, closed = 0, over = false, px = 0, py = 0, vx = 46, vy = 58;
  const box = () => {
    if (over || root.childElementCount >= MAX) return;
    const [title, msg, acts] = MESSAGES[n % MESSAGES.length], b = el('div', { className: 'ul-demon-box' }), bar = el('div', { className: 'ul-demon-bar' }, b);
    el('span', { textContent: title }, bar); const x = el('button', { type: 'button', textContent: '×' }, bar); x.setAttribute('aria-label', 'Close');
    const m = el('div', { className: 'ul-demon-msg', innerHTML: ICON }, b); el('span', { textContent: msg }, m);
    const a = el('div', { className: 'ul-demon-acts' }, b); for (const t of acts) el('button', { type: 'button', textContent: t }, a).addEventListener('click', shut); x.addEventListener('click', shut);
    root.append(b); const w = b.offsetWidth, h = b.offsetHeight, W = innerWidth, H = innerHeight;
    if (!n) { px = near.left + near.width / 2 - w / 2; py = near.top + near.height / 2 - h / 2; }
    else { px += vx; py += vy; if (px < 4 || px > W - w - 4) { vx = -vx; px += 2 * vx; } if (py < 4 || py > H - h - 4) { vy = -vy; py += 2 * vy; } if (n % 7 === 6) { px = Math.random() * (W - w); py = Math.random() * (H - h); } }
    px = Math.max(4, Math.min(W - w - 4, px)); py = Math.max(4, Math.min(H - h - 4, py)); b.style.left = px + 'px'; b.style.top = py + 'px'; n++;
    function shut() { b.remove(); closed++; if (still) { if (!root.childElementCount) end(); return; } if (closed >= GIVE_UP) return end(); later(box, 90); later(box, 260); }
    bar.addEventListener('pointerdown', (e) => { if (e.target === x) return; root.append(b); b.style.animation = 'none'; bar.setPointerCapture(e.pointerId); const ox = e.clientX - b.offsetLeft, oy = e.clientY - b.offsetTop; const mv = (q) => { b.style.left = q.clientX - ox + 'px'; b.style.top = q.clientY - oy + 'px'; }; bar.addEventListener('pointermove', mv); bar.addEventListener('pointerup', () => bar.removeEventListener('pointermove', mv), { once: true }); });
  };
  const key = (e) => { if (e.key === 'Escape') end(); }; addEventListener('keydown', key);
  // they stop, and go out one by one
  function end() {
    if (over) return; over = true; for (const t of timers) clearTimeout(t); timers.clear(); removeEventListener('keydown', key); root.classList.add('frozen');
    const all = [...root.children]; if (still) { root.remove(); done(); return; } all.forEach((b, i) => later(() => b.remove(), 550 + i * 60)); later(() => { root.remove(); done(); }, 600 + all.length * 60);
  }
  box(); if (still) { box(); box(); } else { later(box, 1300); later(box, 2100); for (let i = 0; i < 9; i++) later(box, 2700 + i * (260 - 12 * i)); later(end, LAST); }
  return { end, kill() { over = true; for (const t of timers) clearTimeout(t); removeEventListener('keydown', key); root.remove(); } };
}

// The number. One per page. It counts seconds, never reaches zero, and only `lift()` removes it.
let count = null;
export const counting = () => !!count;
export function hang(from, { still = false } = {}) {
  if (count) return; const dim = el('div', { className: 'ul-demon-dim' }), box = el('div', { className: 'ul-demon-count' }); box.setAttribute('aria-hidden', 'true');
  let n = from; const show = () => { const s = el('span', { className: 'on', textContent: String(n).padStart(4, '0') }); for (const o of box.querySelectorAll('.on')) { o.className = 'off'; setTimeout(() => o.remove(), 850); } box.append(s); };
  document.body.append(dim, box); show(); if (still) box.classList.add('ghost'); else { dim.offsetWidth; dim.style.opacity = 1; }
  const t = [setInterval(() => { if (n > 1) { n--; show(); } }, 1000), setTimeout(() => { dim.style.transitionDuration = '5s'; dim.style.opacity = 0; box.classList.add('ghost'); }, 5200), setTimeout(() => dim.remove(), 10600)];
  count = { stop() { clearInterval(t[0]); clearTimeout(t[1]); clearTimeout(t[2]); dim.remove(); box.remove(); count = null; } };
}
export function lift() { count?.stop(); }
