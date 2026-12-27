// <ul-whose-line>  Ch2 "Diskoland", Widget 2.5. "Whose Straight Line?"
// Two roads to the disco: one bows (to us), one is straight (to us). Below, what each walker sees:
// the bowed road runs dead straight ahead of her; ours keeps bending away in front of him. Then they
// race, at the same pace by their rulers, and she is there first.
// Model: ../engines/disko.js (tests/engines/disko.test.mjs). Same world as Reach the Edge (2.4).
import { ULWidget, define, el, reducedMotion, useStyles } from '../core/core.js';
import { button, row, StatusLine } from '../core/controls.js';
import { createStage } from '../core/stage.js';
import { RULER, norm, back, theirs, ours, road, pacer, standing } from '../engines/disko.js';
import { HOME } from '../diskoland/scene.js';
import { layout, drawScene } from './draw.js';

useStyles(new URL('./whose-line.css', import.meta.url));
const START = [[-0.73, -0.6], [0.73, -0.58]], PACE = 0.85, BEAT = 0.52, FAR = 0.95, WIDE = 0.075, GAP = 2;

class WhoseLine extends ULWidget {
  static status = ['intro', 'going', 'first', 'done', 'same'];
  static buttons = ['go', 'again', 'reset'];
  static strings = { en: {
    invite: 'Two roads to the disco. Which one is straight?',
    label: 'A disk with two roads between the same two places: one bows towards the middle, one is straight to us. Below, what a walker on each road sees ahead.',
    intro: 'To us, his road is straight and hers bows. Look down each one, then race them.',
    going: 'Same pace. Hers runs straight ahead of her. His keeps bending away.',
    first: 'She is there, and dancing. He has {n} rulers to go.',
    done: 'Her road was {n} rulers shorter. In Diskoland, hers is the straight one.',
    same: 'Through the middle, the two roads are the same. Drag an end off to one side.',
    she: 'what she sees', he: 'what he sees', outside: 'from outside', left: '{n} rulers to go', there: 'there!',
    go: 'Race', again: 'Race again', reset: 'Reset', hint: 'drag either end', start: 'Where they start. Arrow keys move it.', end: 'The disco. Arrow keys move it.',
  } };
  mount() {
    const t = (k) => this.t(k);
    this.stage = createStage(document.createDocumentFragment(), { aspect: '16 / 9.6', phoneAspect: '1 / 1.3', label: t('label') });
    this.ends = [0, 1].map((k) => this.end(k)); this.stage.box.append(...this.ends);
    this.status = new StatusLine({ gap: 0, hold: 0 }); this.status.reserve(this.constructor.status.map((k) => t(k).replace('{n}', 88)));
    this.btn = button(t('go'), () => this.race(), { labels: [t('again')] });
    this.replaceChildren(el('p', { className: 'ul-invite', textContent: t('invite') }), this.stage.box, this.status.el, row(this.btn, button(t('reset'), () => { this.P = structuredClone(START); this.moved = false; this.lay(); }, { kind: 'quiet' })));
    this.P = structuredClone(START); this.moved = false; this.c = this.colors(); this.lay();
  }
  // ----- the roads, and both walkers at the start
  lay() {
    const [A, B] = this.P, H = theirs(A, B, 260), S = ours(A, B, 260); this.roads = [road(H, WIDE, GAP), road(S, WIDE, GAP)]; this.paths = [pacer(H), pacer(S)];
    const whole = (p) => Math.ceil(p.total / RULER - 1e-6); this.longer = whole(this.paths[1]) - whole(this.paths[0]);   // as the pictures count them this.gone = 0;
    const u = this.paths[0].at(this.paths[0].total).u, side = Math.sign(u[0] * B[1] - u[1] * B[0]) || 1;   // the mirror ball: just past the end of the road, on the middle's side
    this.disco = back(B, [u[0] * 0.085 + side * u[1] * 0.05, u[1] * 0.085 - side * u[0] * 0.05]);
    this.pause(); this.btn.label = this.t('go'); this.place(); this.tell(); this.draw();
  }
  place() {
    [this.her, this.him] = this.paths.map((p) => { const d = Math.min(this.gone, p.total), { p: z, u } = p.at(d), over = this.gone - p.total; return { w: standing(z, HOME), p: z, way: Math.atan2(u[1], u[0]), gone: d, left: p.total - d, dance: over > 0.15 && !reducedMotion() ? (over - 0.15) / PACE / BEAT : null }; });
  }
  race() { this.gone = 0; this.moved = true; this.btn.label = this.t('again'); this.place(); this.tell(); this.play(); }
  frame(dt) {
    this.gone += Math.max(0, dt) * PACE; this.place(); this.tell(); this.draw();
    if (this.gone > this.paths[1].total + (reducedMotion() ? 0.2 : 40)) this.pause();   // they dance for a while, and then it is late
  }
  tell() {
    const [h, s] = this.paths, n = Math.ceil((s.total - this.gone) / RULER), k = this.longer < 1 ? 'same' : !this.gone ? 'intro' : this.gone < h.total ? 'going' : n > 0 ? 'first' : 'done';
    this.status.set(this.t(k).replace('{n}', k === 'done' ? this.longer : n), 0);
  }
  // ----- dragging either end
  end(k) {
    const g = el('button', { type: 'button', className: 'wl-end' }); g.setAttribute('aria-label', this.t(k ? 'end' : 'start'));
    const at = (e) => { const r = this.stage.canvas.getBoundingClientRect(), D = this.G.disk; return [(e.clientX - r.left - D.x) / D.R, (D.y - (e.clientY - r.top)) / D.R]; };
    g.addEventListener('pointerdown', (e) => { g.setPointerCapture(e.pointerId); const z = at(e); this.held = k; this.off = [this.P[k][0] - z[0], this.P[k][1] - z[1]]; });
    g.addEventListener('pointermove', (e) => { if (!this.off) return; const z = at(e); this.move(k, [z[0] + this.off[0], z[1] + this.off[1]]); });
    const up = () => { this.off = null; this.held = -1; this.draw(); }; g.addEventListener('pointerup', up); g.addEventListener('pointercancel', up);
    g.addEventListener('keydown', (e) => { const d = { ArrowUp: [0, 1], ArrowDown: [0, -1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key]; if (!d) return; e.preventDefault(); this.move(k, this.P[k].map((v, i) => v + d[i] * 0.04)); });
    return g;
  }
  move(k, z) { const d = norm(z), q = d > FAR ? z.map((v) => v / d * FAR) : z, o = this.P[1 - k]; if (Math.hypot(q[0] - o[0], q[1] - o[1]) < 0.35) return; this.P[k] = q; this.moved = true; this.lay(); }
  resize() { this.stage.fit(); this.draw(); }
  retune() { this.c = this.colors(); this.draw(); }
  draw() {
    if (!this.c || !this.stage.w || !this.her) return; const { ctx, w, h } = this.stage, t = (k) => this.t(k), G = (this.G = layout(w, h)); this.stage.clear();
    drawScene(ctx, this.c, G, { A: this.P[0], B: this.P[1], roads: this.roads, her: this.her, him: this.him, disco: this.disco, same: this.longer < 1, held: this.held, hint: this.moved ? '' : t('hint'), dpr: Math.min(2, devicePixelRatio || 1), words: { she: t('she'), he: t('he'), outside: t('outside'), left: t('left'), there: t('there') } });
    this.ends.forEach((g, k) => { g.style.left = `${G.disk.x + this.P[k][0] * G.disk.R}px`; g.style.top = `${G.disk.y - this.P[k][1] * G.disk.R}px`; });
  }
}
define('ul-whose-line', WhoseLine);
