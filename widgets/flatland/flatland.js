// <ul-flatland>  Ch2 "The Shooter's Edge", Widget 2.1. "What Passed Through?"
// A guessing game played from inside a flat sheet. A hidden solid passes through; a slider moves
// time. The reader walks north, south, east and west round a hidden patch, sees only a line, and
// names the solid. Only then can the view be lowered and turned: the reader has an up.
// Model: ../engines/flatland.js (tests/engines/flatland.test.mjs).
import { ULWidget, define, el, reducedMotion, useStyles } from '../core/core.js';
import { button, slider, row, StatusLine } from '../core/controls.js';
import { createStage } from '../core/stage.js';
import { SOLIDS, POSES, pose, cut, look } from '../engines/flatland.js';
import { layout, drawEye, camera, drawGround, drawPatch, drawSolid, drawHint } from './draw.js';

useStyles(new URL('./flatland.css', import.meta.url));
const HALF = 0.9, NEAR = 1.95, PACE = 3.2, SECONDS = 10;
const ROUNDS = [{ of: ['ball', 'cube', 'cone'], how: 'upright' }, { of: ['cube', 'can', 'ring'], how: 'tilted' }, { of: ['cone', 'can', 'pyramid'], how: 'tilted' }];
const ease = (t) => 1 - (1 - t) ** 3;

class Flatland extends ULWidget {
  static status = ['intro', 'nothing', 'here'];
  static buttons = ['next', 'again', 'ball', 'cube', 'can', 'cone', 'pyramid', 'ring'];
  static strings = { en: {
    invite: 'Something is about to pass through Flatland. What is it?',
    label: 'Above, the line a Flatlander sees. Below, the ground: a walker, and a hidden patch. Arrow keys walk north, south, east and west.',
    intro: 'Nothing here yet. Slide time forward.', nothing: 'Nothing here now.',
    here: 'Something is here. Stop time and walk around it. Boldest is nearest.',
    end: 'You can turn it. A Flatlander cannot: there is no up to look from.',
    see: 'what a Flatlander sees', walkHint: 'press to walk', turnHint: 'drag to turn', time: 'Time',
    round: '{i} of 3', right: 'right: <b>{n}</b>', next: 'Next →', again: 'Play again', yes: 'Yes, ', no: 'No, ',
    ball: 'Ball', cube: 'Cube', can: 'Can', cone: 'Cone', pyramid: 'Pyramid', ring: 'Ring',
    upright_ball: 'a ball: a dot that grows into a circle, then shrinks away.',
    upright_cube: 'a cube: a square out of nowhere, and just as suddenly gone.',
    upright_cone: 'a cone: a circle that only grows, and then is gone.',
    tilted_cube: 'a cube, corner first: three sides, then six, then three.',
    tilted_can: 'a can, tilted: in the middle, its circle is an oval.',
    tilted_ring: 'a ring, nearly upright: one piece, then two, then one again.',
    tilted_cone: 'a cone, tilted: tip first, with a curved side.',
    tilted_pyramid: 'a pyramid, tilted: straight sides, and never a curve.',
  } };

  mount() {
    const t = (k) => this.t(k);
    const invite = el('p', { className: 'ul-invite', textContent: t('invite') });
    this.head = el('div', { className: 'fl-head ul-readout' });
    this.roundEl = el('span', {}, this.head); this.tally = el('span', {}, this.head);
    this.stage = createStage(document.createDocumentFragment(), { aspect: '16 / 10', phoneAspect: '1 / 1', label: t('label'), focusable: true });
    this.status = new StatusLine({ gap: 0, hold: 0 });
    const names = [...new Set(ROUNDS.flatMap((r) => r.of))];
    this.status.reserve([...['intro', 'nothing', 'here'].map(t),
      ...ROUNDS.flatMap((r) => r.of.map((n) => t('yes') + t(this.fact(n, r))))]);
    this.guesses = [0, 1, 2].map((i) => button(t(names[i]), () => this.guess(i), { labels: [0, 1, 2].map((r) => t(ROUNDS[r].of[i])) }));
    this.next = button(t('next'), () => (this.ri < 2 ? this.start(this.ri + 1) : this.restart()), { hidden: true, labels: [t('again')] });
    this.time = slider({ label: t('time'), min: 0, max: SECONDS, step: 0.05, value: 0, format: (v) => `${v.toFixed(1)} s`, onInput: (v) => this.setTime(v) });
    const timeRow = el('div', { className: 'ul-controls' }); timeRow.append(this.time);
    this.closing = el('p', { className: 'ul-closing', textContent: t('end'), hidden: true });
    this.replaceChildren(invite, this.head, this.stage.box, this.status.el, timeRow, row(...this.guesses, this.next), this.closing);
    this.input(this.stage.canvas);
    this.c = this.colors();
    this.restart();
  }

  // ----- rounds
  fact(n, r) { return `${r.how}_${n}`; }
  restart() {
    let last = '';   // one hidden thing per round, never the same twice running
    this.answers = ROUNDS.map((r) => { const o = r.of.filter((n) => n !== last); return (last = o[Math.floor(Math.random() * o.length)]); });
    this.score = 0; this.walked = false; this.start(0);
  }
  start(i) {
    this.ri = i; const r = ROUNDS[i], n = this.answers[i];
    this.eye = [0.5, 3.1]; this.trail = []; this.target = null; this.open = 0; this.opening = false; this.yaw = 0; this.el = Math.PI / 2; this.turned = false;
    this.solid = pose(SOLIDS[n], POSES[r.how][n]); this.slide(0);
    this.guesses.forEach((b, k) => { b.label = this.t(r.of[k]); b.hidden = false; }); this.next.hidden = true; this.closing.hidden = true;
    this.roundEl.textContent = this.t('round').replace('{i}', i + 1); this.score_();
    this.say(this.t('intro')); this.view_(); this.draw();
  }
  score_() { this.tally.innerHTML = this.t('right').replace('{n}', this.score); }
  guess(k) {
    const r = ROUNDS[this.ri], n = this.answers[this.ri], ok = r.of[k] === n;
    if (ok) this.score++;
    this.score_(); this.say(this.t(ok ? 'yes' : 'no') + this.t(this.fact(n, r)));
    this.guesses.forEach((b) => { b.hidden = true; }); this.next.hidden = false; this.closing.hidden = this.ri < 2; this.next.label = this.t(this.ri < 2 ? 'next' : 'again');
    this.target = null; this.opening = true;
    if (!this.loops.length) this.slide(SECONDS / 2);   // guessed with nothing there: bring it back to show it
    if (reducedMotion()) { this.open = 1; this.lower(1); this.opening = false; this.draw(); } else this.play();
  }
  lower(e) { this.el = Math.PI / 2 - e * 1.13; this.yaw = e * 0.45; }

  // ----- time (pass): the solid moves straight down or up through the sheet at a steady pace
  slide(v) { const i = this.time.querySelector('input'); i.value = v; i.dispatchEvent(new Event('input')); }
  setTime(v) {
    const s = this.solid, m = 0.35, z = s.lo - m + (s.hi - s.lo + 2 * m) * (v / SECONDS);
    this.dz = -z; this.loops = cut(s, this.dz);
    if (this.next.hidden) this.say(this.t(this.loops.length ? 'here' : v < SECONDS / 2 ? 'intro' : 'nothing'));
    if (this.stage.w && this.eye) { this.view_(); this.draw(); }
  }

  // ----- hooks
  resize() { this.stage.fit(); this.draw(); }
  retune() { this.c = this.colors(); this.draw(); }
  frame(dt) {
    if (this.opening) {
      this.open = Math.min(1, this.open + dt / 1.1); this.lower(ease(Math.max(0, this.open * 1.3 - 0.3)));
      if (this.open >= 1) this.opening = false;
    }
    if (this.target) this.walk(Math.max(0, dt) * PACE);
    this.draw();
    if (!this.opening && !this.target) this.pause();
  }

  // ----- walking: straight towards the finger, and round the patch when it is in the way
  walk(step) {
    const [tx, ty] = this.target, dx = tx - this.eye[0], dy = ty - this.eye[1], d = Math.hypot(dx, dy);
    if (d < 0.03) { if (!this.down) this.target = null; return; }
    const k = Math.min(step, d) / d, was = this.eye;
    this.put([was[0] + dx * k, was[1] + dy * k], step);
    if (!this.down && Math.hypot(this.eye[0] - was[0], this.eye[1] - was[1]) < step * 0.02) this.target = null;
  }
  put([x, y], step = 0.25) {
    const G = this.G ?? { w: 1, U: 0.1 }, X = Math.max(2.6, Math.min(5, G.w / 2 / G.U - 0.7)), Y = 3.55;
    x = Math.max(-X, Math.min(X, x)); y = Math.max(-Y, Math.min(Y, y));
    const r = Math.hypot(x, y);
    if (r < NEAR) {   // blocked: go round, on the shorter side, at the same pace
      const a0 = Math.atan2(this.eye[1], this.eye[0]), to = this.target ?? [x, y], a1 = Math.atan2(to[1], to[0]);
      let da = a1 - a0; da = Math.atan2(Math.sin(da), Math.cos(da));
      const a = a0 + Math.sign(da || 1) * Math.min(Math.abs(da), step / NEAR);
      x = NEAR * Math.cos(a); y = NEAR * Math.sin(a);
    }
    this.eye = [x, y];
    const l = this.trail[this.trail.length - 1];
    if (!l || Math.hypot(l[0] - x, l[1] - y) > 0.22) { this.trail.push([x, y]); if (this.trail.length > 160) this.trail.shift(); }
    this.view_();
  }
  view_() { this.view = look(this.eye, this.loops, { n: 240, half: HALF }); }

  input(cv) {
    const at = (e) => { const r = cv.getBoundingClientRect(), G = this.G; return [(e.clientX - r.left - G.cx) / G.U, (e.clientY - r.top - G.cy) / G.U]; };
    cv.addEventListener('pointerdown', (e) => {
      if (!this.G) return;
      e.preventDefault(); cv.setPointerCapture(e.pointerId); this.down = true;
      if (!this.next.hidden) { this.last = [e.clientX, e.clientY]; return; }
      this.walked = true; this.target = at(e); this.play();
    });
    cv.addEventListener('pointermove', (e) => {
      if (!this.down) return;
      if (this.next.hidden) { this.target = at(e); this.play(); return; }
      if (this.opening || !this.last) return;
      this.turned = true;
      this.yaw += (e.clientX - this.last[0]) * -0.01; this.el = Math.max(0.12, Math.min(Math.PI / 2, this.el + (e.clientY - this.last[1]) * 0.01));
      this.last = [e.clientX, e.clientY]; this.draw();
    });
    const up = () => { this.down = false; this.last = null; };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('keydown', (e) => {
      const d = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key];
      if (!d) return;
      e.preventDefault();
      if (!this.next.hidden) { this.turned = true; this.yaw -= d[0] * 0.12; this.el = Math.max(0.12, Math.min(Math.PI / 2, this.el + d[1] * 0.12)); }
      else { this.walked = true; this.target = null; this.put([this.eye[0] + d[0] * 0.25, this.eye[1] + d[1] * 0.25]); }
      this.draw();
    });
  }
  say(msg) { this.status.set(msg, 0); }

  draw() {
    if (!this.c || !this.stage.w || !this.view) return;
    const { ctx, w, h } = this.stage, c = this.c, G = (this.G = layout(w, h));
    this.stage.clear();
    const cam = camera(G, this.yaw, this.el, 1 + 0.25 * ease(this.open)), shut = Math.max(0, 1 - this.open * 2.2), flat = Math.max(0, 1 - this.open * 2);
    ctx.save(); ctx.beginPath(); ctx.rect(0, G.top, w, G.gh); ctx.clip();
    const ground = () => drawGround(ctx, c, G, cam, { eye: this.eye, trail: this.trail, half: HALF, flat });
    if (this.open > 0) {
      const above = drawSolid(ctx, c, cam, this.solid, this.dz, this.loops, Math.min(1, this.open * 2.2));
      const behind = cam.deep([...this.eye, 0]) < 0;   // a walker behind the solid is drawn first
      if (behind) ground(); above(); if (!behind) ground();
    } else ground();
    drawPatch(ctx, c, G, shut);
    if (!this.walked && this.open === 0) { const [x, y] = cam.at(this.eye); drawHint(ctx, c, G, this.t('walkHint'), x + 16, y); }
    if (this.open >= 1 && !this.turned) drawHint(ctx, c, G, this.t('turnHint'), w - 2, h - 14, 'right');
    ctx.restore();
    drawEye(ctx, c, G, this.view, this.t('see'));
  }
}
define('ul-flatland', Flatland);
