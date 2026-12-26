// <ul-reach-the-edge>  Ch2 "Diskoland", Widget 2.4. "Reach the Edge."
// One walk, two pictures in step. From outside she shrinks towards a rim she never reaches; beside
// her every step is the same and the town goes on. Press on either picture and she walks that way.
// Model: ../engines/disko.js (tests/engines/disko.test.mjs).
import { ULWidget, define, el, useStyles } from '../core/core.js';
import { button, row, StatusLine } from '../core/controls.js';
import { createStage } from '../core/stage.js';
import { RULER, norm, to, seen, town, walker, walk, outside } from '../engines/disko.js';
import { layout, drawScene } from './draw.js';

useStyles(new URL('./reach-the-edge.css', import.meta.url));
const PACE = 5;   // rulers a second
const HOME = [0.2, -0.17];   // she starts in the open, not on a doorstep
let FAR, NEAR;    // the town, worked out once per page

class ReachTheEdge extends ULWidget {
  static status = ['intro', 'going', 'smaller', 'almost', 'never'];
  static buttons = ['walk', 'stop', 'reset'];
  static strings = { en: {
    invite: 'She wants to see the edge of her world. Can you walk her there?',
    label: 'The same walker twice: in the whole disk, seen from outside, and in the middle of the town around her. Arrow keys choose a way and walk.',
    intro: 'Press on either picture, and she walks that way.',
    going: 'Every step is one ruler long. Keep going.',
    smaller: 'From outside, her steps are getting smaller. To her, they are all the same.',
    almost: 'From outside, she is almost there. By her own ruler, she is no closer.',
    never: 'She can walk for ever. There is always as much ahead of her as before.',
    outside: 'from outside', beside: 'beside her', way: '{p} of the way', steps: '{n} rulers walked',
    walk: 'Keep walking', stop: 'Stop', reset: 'Start again', hint: 'press to walk',
  } };
  mount() {
    const t = (k) => this.t(k); if (!FAR) { const T = town(5.8), slid = (L) => L.map((z) => to(HOME, z)); FAR = { houses: slid(T.houses), trees: slid(T.trees) }; } NEAR ??= town(4.2);
    this.stage = createStage(document.createDocumentFragment(), { aspect: '16 / 9', phoneAspect: '1 / 1.36', label: t('label'), focusable: true });
    this.status = new StatusLine({ gap: 0, hold: 0 }); this.status.reserve(this.constructor.status.map(t));
    this.auto = button(t('walk'), () => { this.on = !this.on; if (this.on) { this.begun = true; this.play(); } this.sync(); }, { labels: [t('stop')] });
    this.replaceChildren(el('p', { className: 'ul-invite', textContent: t('invite') }), this.stage.box, this.status.el, row(this.auto, button(t('reset'), () => this.reset(), { kind: 'quiet' })));
    this.input(this.stage.canvas); this.c = this.colors(); this.reset();
  }
  reset() { this.w = walker(HOME); this.w.path = []; this.way = [Math.cos(0.45), Math.sin(0.45)]; this.on = false; this.press = null; this.begun = false; this.owed = 0; this.pause(); this.sync(); this.tell(); this.draw(); }
  sync() { this.auto.label = this.t(this.on ? 'stop' : 'walk'); }
  frame(dt) {
    dt = Math.max(0, dt); if (this.press) this.aim();
    if (this.on || this.press || this.owed > 0) this.stride(dt * PACE * RULER); else { this.pause(); }
    this.draw();
  }
  stride(d) {
    const { w } = this, before = Math.floor(w.units / RULER * 2); if (!this.on && !this.press) { d = Math.min(d, this.owed); } this.owed = Math.max(0, this.owed - d);
    if (d > 0) walk(w, this.way, d);
    if (Math.floor(w.units / RULER * 2) !== before) { w.trail.push([0, 0]); const o = outside(w); if (o.gap > 0.002) w.path.push(o.at); }
    this.tell();
  }
  tell() { const u = outside(this.w).units; this.status.set(this.t(!this.begun ? 'intro' : u > 12 ? 'never' : u > 4.5 ? 'almost' : u > 1.6 ? 'smaller' : 'going'), 0); }
  // which way: towards the finger, as she would have to walk
  aim() {
    const { k, z } = this.press; let v = z;
    if (k === 0) { const far = norm(z), q = far > 0.995 ? z.map((a) => a / far * 0.995) : z, o = outside(this.w); v = o.gap > 1e-6 ? seen(this.w.disk, q) : null; if (v && norm(to(o.at, q)) < 0.02) v = null; }
    if (v && norm(v) > 0.03) this.way = v.map((a) => a / norm(v));
  }
  input(cv) {
    const at = (e, lock) => { const r = cv.getBoundingClientRect(), G = this.G, x = e.clientX - r.left, y = e.clientY - r.top, d = G.views.map((V) => Math.hypot(x - V.x, y - V.y)), k = lock ?? (d[0] < d[1] ? 0 : 1), V = G.views[k]; return { k, z: [(x - V.x) / G.R, (V.y - y) / G.R] }; };
    cv.addEventListener('pointerdown', (e) => { if (!this.G) return; e.preventDefault(); cv.setPointerCapture(e.pointerId); this.press = at(e); this.begun = true; this.owed = RULER; this.aim(); this.play(); });
    cv.addEventListener('pointermove', (e) => { if (this.press) this.press = at(e, this.press.k); });
    const up = () => { this.press = null; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('keydown', (e) => { const d = { ArrowUp: [0, 1], ArrowDown: [0, -1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key]; if (!d) return; e.preventDefault(); this.way = d; this.begun = true; this.owed = RULER; this.play(); });
  }
  resize() { this.stage.fit(); this.draw(); }
  retune() { this.c = this.colors(); this.draw(); }
  draw() {
    if (!this.c || !this.stage.w || !this.w) return;
    const { ctx, w, h } = this.stage, t = (k) => this.t(k); this.G = layout(w, h); this.stage.clear();
    drawScene(ctx, this.c, this.G, { w: this.w, near: NEAR, far: FAR, dir: this.way, hint: this.begun ? '' : t('hint'), words: { outside: t('outside'), beside: t('beside'), way: t('way'), steps: t('steps') } });
  }
}
define('ul-reach-the-edge', ReachTheEdge);
