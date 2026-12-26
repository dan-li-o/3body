// <ul-whose-line>  Ch2 "Diskoland", Widget 2.5. "Whose Straight Line?"
// Three points that never move by themselves, and two rulers: ours stays the same everywhere, theirs
// shrinks with the cold. Each ruler has its own shortest paths, so its own straight lines, triangles
// and parallels. Ticks show the ruler laid end to end; the dashed path is the other ruler's choice.
// Model: ../engines/disko.js (tests/engines/disko.test.mjs).
import { ULWidget, define, el, reducedMotion, useStyles } from '../core/core.js';
import { button, row, StatusLine } from '../core/controls.js';
import { createStage } from '../core/stage.js';
import { norm, ours, theirs, measure, angles } from '../engines/disko.js';
import { layout, drawDisk } from './draw.js';

useStyles(new URL('./whose-line.css', import.meta.url));
const START = { triangle: [[-0.74, -0.34], [0.8, -0.3], [0.08, 0.8]], parallels: [[-0.55, -0.42], [0.5, -0.5], [0.05, 0.22]] }, FAR = 0.94;

class WhoseLine extends ULWidget {
  static status = ['ours', 'theirs', 'small', 'oursP', 'theirsP'];
  static buttons = ['our', 'their', 'parallels', 'triangle'];
  static strings = { en: {
    invite: 'One world, two rulers. Change the ruler, and see what counts as straight.',
    label: 'A disk with three points. With our ruler the lines between them are plain straight lines; with the Diskolanders’ ruler they bow towards the middle. Hold 1, 2 or 3 to pick a point, then arrow keys move it.',
    ours: 'Our ruler never shrinks. The straight way is the shortest, and the sum is 180.',
    theirs: 'Theirs shrinks near the edge. Now the bowed way is the shortest: it is straight.',
    small: 'Small, and in the middle: even with their ruler, it is almost 180.',
    oursP: 'Our ruler: one line misses the black one. The rest all meet it, here or outside.',
    theirsP: 'With theirs, all of these are straight, and not one ever meets the black line.',
    our: 'Our ruler', their: 'Their ruler', parallels: 'Parallels', triangle: 'Triangle', hint: 'drag a point',
    read: 'all the way round: <b>{a}</b> rulers · dashed, {b}', readSum: ' · angles <b>{s}°</b>',
  } };
  mount() {
    const t = (k) => this.t(k);
    this.stage = createStage(document.createDocumentFragment(), { aspect: '16 / 10', phoneAspect: '1 / 1', label: t('label'), focusable: true });
    this.read = el('p', { className: 'ul-readout wl-read' });
    this.status = new StatusLine({ gap: 0, hold: 0 }); this.status.reserve(this.constructor.status.map(t));
    this.btn = { our: button(t('our'), () => this.use(0)), their: button(t('their'), () => this.use(1)), mode: button(t('parallels'), () => this.swap(), { kind: 'quiet', labels: [t('triangle')] }) };
    this.replaceChildren(el('p', { className: 'ul-invite', textContent: t('invite') }), this.stage.box, this.read, this.status.el, row(this.btn.our, this.btn.their, this.btn.mode));
    this.sets = structuredClone(START); this.mode = 'triangle'; this.goal = this.at = 0; this.held = -1; this.moved = false;
    this.input(this.stage.canvas); this.c = this.colors(); this.update();
  }
  get P() { return this.sets[this.mode]; }
  use(k) { this.goal = k; if (reducedMotion()) this.at = k; else this.play(); this.update(); }
  swap() { this.mode = this.mode === 'triangle' ? 'parallels' : 'triangle'; this.update(); }
  frame(dt) { const s = Math.sign(this.goal - this.at) * Math.max(0, dt) / 0.7; this.at = Math.abs(this.goal - this.at) <= Math.abs(s) ? this.goal : this.at + s; if (this.at === this.goal) this.pause(); this.draw(); }
  update() {
    const t = (k) => this.t(k), whose = this.goal ? 'theirs' : 'ours', b = this.btn, tri = this.mode === 'triangle';
    b.our.setAttribute('aria-pressed', !this.goal); b.their.setAttribute('aria-pressed', !!this.goal); b.mode.label = t(tri ? 'parallels' : 'triangle');
    if (tri) {
      const round = (f) => [0, 1, 2].reduce((s, i) => s + measure(f(this.P[i], this.P[(i + 1) % 3], 200), whose), 0), A = round(this.goal ? theirs : ours), B = round(this.goal ? ours : theirs), sum = angles(this.P, whose).reduce((x, y) => x + y, 0);
      this.read.innerHTML = t('read').replace('{a}', A.toFixed(1)).replace('{b}', B.toFixed(1)) + t('readSum').replace('{s}', Math.round(sum));
      this.status.set(t(!this.goal ? 'ours' : sum > 176 ? 'small' : 'theirs'), 0);
    } else { this.read.innerHTML = '&nbsp;'; this.status.set(t(this.goal ? 'theirsP' : 'oursP'), 0); }
    this.draw();
  }
  move(k, z) {
    const d = norm(z), q = d > FAR ? z.map((v) => v / d * FAR) : z, P = this.P;
    if (P.some((o, i) => i !== k && Math.hypot(o[0] - q[0], o[1] - q[1]) < 0.1)) return;
    if (this.mode === 'parallels') { const N = P.map((o, i) => (i === k ? q : o)), [a, b, p] = N, l = Math.hypot(b[0] - a[0], b[1] - a[1]), off = Math.abs((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) / l, L = theirs(a, b, 40); if (off < 0.08 || Math.min(...L.map((z) => Math.hypot(z[0] - p[0], z[1] - p[1]))) < 0.08) return; }
    P[k] = q; this.moved = true; this.update();
  }
  input(cv) {
    const at = (e) => { const r = cv.getBoundingClientRect(), G = this.G; return [(e.clientX - r.left - G.x) / G.R, (G.y - (e.clientY - r.top)) / G.R]; };
    cv.addEventListener('pointerdown', (e) => { if (!this.G) return; const z = at(e), d = this.P.map((p) => Math.hypot(p[0] - z[0], p[1] - z[1]) * this.G.R), k = d.indexOf(Math.min(...d)); if (d[k] > 34) return; e.preventDefault(); cv.setPointerCapture(e.pointerId); this.held = k; this.off = [this.P[k][0] - z[0], this.P[k][1] - z[1]]; this.draw(); });
    cv.addEventListener('pointermove', (e) => { if (this.held < 0 || !this.off) return; const z = at(e); this.move(this.held, [z[0] + this.off[0], z[1] + this.off[1]]); });
    const up = () => { this.held = -1; this.off = null; this.draw(); }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('keydown', (e) => { if ('123'.includes(e.key)) { this.held = +e.key - 1; this.draw(); return; } const d = { ArrowUp: [0, 1], ArrowDown: [0, -1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key]; if (!d || this.held < 0) return; e.preventDefault(); const p = this.P[this.held]; this.move(this.held, [p[0] + d[0] * 0.03, p[1] + d[1] * 0.03]); });
    cv.addEventListener('keyup', (e) => { if ('123'.includes(e.key)) up(); });
  }
  resize() { this.stage.fit(); this.draw(); }
  retune() { this.c = this.colors(); this.draw(); }
  draw() {
    if (!this.c || !this.stage.w) return; const { ctx, w, h } = this.stage; this.G = layout(w, h); this.stage.clear();
    const s = this.at, t = s * s * (3 - 2 * s);
    drawDisk(ctx, this.c, this.G, { P: this.P, t, mode: this.mode, held: this.held, hint: this.moved ? '' : this.t('hint') });
  }
}
define('ul-whose-line', WhoseLine);
