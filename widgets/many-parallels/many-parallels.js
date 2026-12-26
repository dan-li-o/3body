// <ul-many-parallels>  Ch2 "Diskoland", in the margin beside "Third, triangles".
// Turn one line about a point: can it miss the black line? On a flat page, in one direction only. In
// Diskoland, in a whole range; every direction that works stays on the picture, so a fan builds up.
// Model: ./model.js and ../engines/disko.js (tests/widgets/many-parallels.test.mjs).
import { ULWidget, define, el, useStyles } from '../core/core.js';
import { createStage } from '../core/stage.js';
import { to } from '../engines/disko.js';
import { POINT, START, STEP, settle, wrap, missesFlat, missesThere } from './model.js';
import { RATIO, layout, handles, draw } from './draw.js';

useStyles(new URL('../one-ship/one-ship.css', import.meta.url));   // the margin figures share one stylesheet
export const WORDS = { page: 'on a flat page', there: 'in Diskoland', meets: 'meets the black line', off: 'meets it, off the page', never: 'never meets it', nor: 'never meets it, nor do these' };

class ManyParallels extends ULWidget {
  static strings = { en: { ...WORDS, hint: 'turn the line', turn: 'Turn the line. Left and right arrow keys turn it.',
    label: 'A black line, and a second straight line that turns about a point beside it. On a flat page it misses the black line in one direction only; in Diskoland, in a whole range of directions.' } };
  mount() {
    this.a = START; this.moved = false; this.found = [new Set(), new Set()]; const aspect = `1 / ${RATIO}`; this.classList.add('ul-margin-figure');
    this.stage = createStage(document.createDocumentFragment(), { aspect, phoneAspect: aspect, label: this.t('label') });
    this.grips = [0, 1].map((k) => this.grip(k)); this.said = el('span'); this.said.setAttribute('aria-live', 'polite'); this.said.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)';
    this.stage.box.append(...this.grips, this.said); this.replaceChildren(this.stage.box); this.c = this.colors();
  }
  grip(k) {
    const g = el('button', { type: 'button', className: 'os-ship' }); g.setAttribute('aria-label', this.t('turn'));
    const angle = (e) => { const r = this.stage.canvas.getBoundingClientRect(), G = this.G, x = e.clientX - r.left, y = e.clientY - r.top; if (!k) return Math.atan2(G.page.y - y, x - G.page.x); let z = [(x - G.disk.x) / G.R, (G.disk.y - y) / G.R]; const d = Math.hypot(...z); if (d > 0.97) z = z.map((v) => v / d * 0.97); const w = to(POINT, z); return Math.atan2(w[1], w[0]); };
    g.addEventListener('pointerdown', (e) => { g.setPointerCapture(e.pointerId); this.on = true; });
    g.addEventListener('pointermove', (e) => { if (this.on) this.turn(angle(e)); });
    const up = () => { this.on = false; this.say(); }; g.addEventListener('pointerup', up); g.addEventListener('pointercancel', up);
    g.addEventListener('keydown', (e) => { const d = { ArrowLeft: 1, ArrowRight: -1 }[e.key]; if (!d) return; e.preventDefault(); this.turn(this.a + d * STEP / 2); this.say(); });
    return g;
  }
  // `full` keeps the handle on the side the finger is on; what counts is the line, which has no front
  turn(full) {
    const s = settle(full), flip = Math.round((full - wrap(full)) / Math.PI) * Math.PI, was = this.a, now = s + flip; let d = now - was; d = Math.atan2(Math.sin(d), Math.cos(d));
    for (let i = 0; i <= 12; i++) { const n = Math.round((was + d * i / 12) / STEP) * STEP, t = +wrap(n).toFixed(6); if (Math.abs(was + d * i / 12 - n) < STEP / 2 && missesThere(t)) this.found[1].add(t); }
    if (missesFlat(now)) this.found[0].add(0); this.a = now; this.moved = true; this.draw();
  }
  say() { this.said.textContent = `${this.t('page')}: ${this.t(missesFlat(this.a) ? 'never' : 'meets')}. ${this.t('there')}: ${this.t(missesThere(this.a) ? 'never' : 'meets')}.`; }
  resize() { this.stage.fit(); this.draw(); }
  retune() { this.c = this.colors(); this.draw(); }
  draw() {
    if (!this.c || !this.stage.w) return; const { ctx, w } = this.stage, G = (this.G = layout(w)); this.stage.clear();
    draw(ctx, this.c, G, { a: this.a, found: this.found.map((s) => [...s]), hint: this.moved ? '' : this.t('hint'), words: Object.fromEntries(Object.keys(WORDS).map((k) => [k, this.t(k)])) });
    handles(G, this.a).forEach(([x, y], k) => { this.grips[k].style.left = `${x}px`; this.grips[k].style.top = `${y}px`; });
  }
}
define('ul-many-parallels', ManyParallels);
