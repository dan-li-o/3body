// <ul-reach-the-edge>  Ch2 "Diskoland", Widget 2.4. "Reach the Edge."
// One walk, two pictures in step. From outside she shrinks towards a rim she never reaches. On the
// ground she sees a plain without end: worked out exactly, with light running as Poincaré says it
// does. Press on either picture and she walks that way. Left alone, she dances: it is Diskoland (Ryan).
// Model: ../engines/disko.js (tests/engines/disko.test.mjs).
import { ULWidget, define, el, reducedMotion, useStyles } from '../core/core.js';
import { button, row, StatusLine } from '../core/controls.js';
import { createStage } from '../core/stage.js';
import { RULER, norm, to, seen, town, scatter, walker, walk, outside } from '../engines/disko.js';
import { layout, drawScene } from './draw.js';

useStyles(new URL('./reach-the-edge.css', import.meta.url));
const PACE = 0.7, TURN = 4;   // units a second; how quickly the eye swings round behind her
const BEAT = 0.52, WAIT = 0.9;  // seconds: a beat of the dance; how long she stands before she starts
const HOME = [0.2, -0.17];   // she starts in the open, not on a doorstep
let FAR, NEAR;    // the town, worked out once per page

class ReachTheEdge extends ULWidget {
  static status = ['intro', 'going', 'smaller', 'almost', 'never'];
  static buttons = ['walk', 'stop', 'reset'];
  static strings = { en: {
    invite: 'She wants to see the edge of her world. Can you walk her there?',
    label: 'The same walk twice: a small figure in the whole disk, seen from outside, and the open plain she sees ahead of her. Up arrow walks; left and right arrows turn.',
    intro: 'Press on either picture, and she walks that way.',
    going: 'Every step is one ruler long. Keep going.',
    smaller: 'From outside, her steps are getting smaller. To her, they are all the same.',
    almost: 'From outside, she is almost there. To her, the horizon is as far as ever.',
    never: 'She can walk for ever. There is always as much ahead of her as before.',
    outside: 'from outside', beside: 'what she sees', way: '{p} of the way', steps: '{n} rulers walked',
    walk: 'Keep walking', stop: 'Stop', reset: 'Start again', hint: 'press to walk',
  } };
  mount() {
    const t = (k) => this.t(k); if (!FAR) {
      const T = town(5.8), slid = (L) => L.map((z) => to(HOME, z)), N = town(5), few = N.tiles.slice(0, 24);
      FAR = { houses: slid(T.houses), trees: slid(T.trees) };
      NEAR = { houses: N.houses, trees: [...N.trees, ...scatter([0.17, 0.06], N.tiles.slice(0, 260), 4.4)], tufts: [[0.07, 0.02], [0.11, -0.05], [0.16, 0.1], [0.2, -0.02], [0.24, 0.05], [0.13, 0.03], [0.26, -0.08]].flatMap((z) => scatter(z, few, 1.9)) };
    }
    this.stage = createStage(document.createDocumentFragment(), { aspect: '16 / 8.4', phoneAspect: '1 / 1.3', label: t('label'), focusable: true });
    this.status = new StatusLine({ gap: 0, hold: 0 }); this.status.reserve(this.constructor.status.map(t));
    this.auto = button(t('walk'), () => { this.on = !this.on; if (this.on) { this.begun = true; this.play(); } this.sync(); }, { labels: [t('stop')] });
    this.replaceChildren(el('p', { className: 'ul-invite', textContent: t('invite') }), this.stage.box, this.status.el, row(this.auto, button(t('reset'), () => this.reset(), { kind: 'quiet' })));
    this.input(this.stage.canvas); this.c = this.colors(); this.reset();
  }
  reset() { this.w = walker(HOME); this.w.path = []; this.way = [Math.cos(0.45), Math.sin(0.45)]; this.look = 0.45; this.idle = 0; this.on = false; this.press = null; this.begun = false; this.owed = 0; this.autoplay(); this.sync(); this.tell(); this.draw(); }
  sync() { this.auto.label = this.t(this.on ? 'stop' : 'walk'); }
  frame(dt) {
    dt = Math.max(0, dt); if (this.press) this.aim();
    const busy = this.on || this.press || this.owed > 0; this.idle = busy ? 0 : this.idle + dt;
    if (busy) this.stride(dt * PACE);
    const a = Math.atan2(this.way[1], this.way[0]) - this.look, d = Math.atan2(Math.sin(a), Math.cos(a)); this.look += d * Math.min(1, dt * TURN);
    if (!busy && Math.abs(d) < 0.002 && reducedMotion()) this.pause();   // no dancing for readers who asked for less motion
    this.draw();
  }
  stride(d) {
    const { w } = this, before = Math.floor(w.units / 0.06); if (!this.on && !this.press) { d = Math.min(d, this.owed); } this.owed = Math.max(0, this.owed - d);
    if (d > 0) walk(w, this.way, d);
    if (Math.floor(w.units / 0.06) !== before) { w.trail.push([0, 0]); const o = outside(w); if (o.gap > 0.002) w.path.push(o.at); }
    this.tell();
  }
  tell() { const u = outside(this.w).units; this.status.set(this.t(!this.begun ? 'intro' : u > 12 ? 'never' : u > 4.5 ? 'almost' : u > 1.6 ? 'smaller' : 'going'), 0); }
  // which way: towards the finger, as she would have to walk
  aim() {
    const { k, z } = this.press; let v = z;
    if (k === 1) { const a = this.look - Math.atan(z[0]) * 0.9; this.way = [Math.cos(a), Math.sin(a)]; return; }   // on the ground: left or right of straight ahead
    if (k === 0) { const far = norm(z), q = far > 0.995 ? z.map((a) => a / far * 0.995) : z, o = outside(this.w); v = o.gap > 1e-6 ? seen(this.w.disk, q) : null; if (v && norm(to(o.at, q)) < 0.02) v = null; }
    if (v && norm(v) > 0.03) this.way = v.map((a) => a / norm(v));
  }
  input(cv) {
    const at = (e, lock) => { const r = cv.getBoundingClientRect(), G = this.G, x = e.clientX - r.left, y = e.clientY - r.top, k = lock ?? (G.side ? +(y > G.view.y) : +(x > G.view.x)); return { k, z: k ? [(x - G.view.cx) / G.view.F, 0] : [(x - G.disk.x) / G.R, (G.disk.y - y) / G.R] }; };
    cv.addEventListener('pointerdown', (e) => { if (!this.G) return; e.preventDefault(); cv.setPointerCapture(e.pointerId); this.press = at(e); this.begun = true; this.owed = RULER * 2; this.aim(); this.play(); });
    cv.addEventListener('pointermove', (e) => { if (this.press) this.press = at(e, this.press.k); });
    const up = () => { this.press = null; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('keydown', (e) => { const turn = { ArrowUp: 0, ArrowLeft: 0.26, ArrowRight: -0.26 }[e.key]; if (turn === undefined) return; e.preventDefault(); const a = Math.atan2(this.way[1], this.way[0]) + turn; this.way = [Math.cos(a), Math.sin(a)]; this.begun = true; if (!turn) this.owed = RULER * 2; this.play(); });
  }
  resize() { this.stage.fit(); this.draw(); }
  retune() { this.c = this.colors(); this.draw(); }
  draw() {
    if (!this.c || !this.stage.w || !this.w) return;
    const { ctx, w, h } = this.stage, t = (k) => this.t(k); this.G = layout(w, h); this.stage.clear();
    drawScene(ctx, this.c, this.G, { w: this.w, near: NEAR, far: FAR, way: this.look, dpr: Math.min(2, devicePixelRatio || 1), dance: this.idle > WAIT ? (this.idle - WAIT) / BEAT : null, hint: this.begun ? '' : t('hint'), words: { outside: t('outside'), beside: t('beside'), way: t('way'), steps: t('steps') } });
  }
}
define('ul-reach-the-edge', ReachTheEdge);
