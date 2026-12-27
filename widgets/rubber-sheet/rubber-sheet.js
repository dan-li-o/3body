// <ul-rubber-sheet>  Ch2 "Out of Nothing", Widget 2.3. "The Rubber Sheet."
// One sheet, three geometries. A slider stretches it from a saddle, through flat, to a ball; the
// triangle on it keeps its corners and its sides stay straight (the shortest way on the sheet).
// The angles and their sum are live. Drag a corner to move it, anywhere else to turn the sheet.
// Model: ../engines/sheet.js (tests/engines/sheet.test.mjs).
import { ULWidget, define, el, useStyles } from '../core/core.js';
import { button, slider, StatusLine } from '../core/controls.js';
import { createStage } from '../core/stage.js';
import { EDGE, kind, place, triangle, verdict } from '../engines/sheet.js';
import { layout, drawScale, camera, pick, drawSheet } from './draw.js';

useStyles(new URL('./rubber-sheet.css', import.meta.url));
const START = [[-0.95, 0.6], [0.85, 0.75], [0.05, -1]], YAW = 0.42, TILT = 0.88, SNAP = 0.05;

class RubberSheet extends ULWidget {
  static status = ['intro', 'flat', 'ball', 'saddle', 'small', 'square'];
  static buttons = ['reset'];
  static strings = { en: {
    invite: 'Three straight lines on a sheet of rubber. Stretch it, and watch the angles.',
    label: 'Above, the sum of the triangle’s angles on a scale. Below, a sheet with a triangle on it. Arrow keys turn the sheet; hold 1, 2 or 3 to pick a corner, then arrows move it.',
    intro: 'Slide to stretch the sheet. Drag a corner to move it.',
    flat: 'Flat: 180 degrees, whatever triangle you draw.',
    ball: 'Over a ball: more than 180. The bigger the triangle, the more.',
    saddle: 'Over a saddle: less than 180. The bigger the triangle, the less.',
    small: 'The sheet is curved, but this triangle is too small or too thin to tell.',
    square: 'Three square corners, near enough. This is the walker’s triangle: 270.',
    dare: 'Can you make a triangle with three square corners?',
    sum: 'sum of the angles', stretch: 'Stretch the sheet', reset: 'Reset', cornerHint: 'drag a corner', turnHint: 'or drag the sheet to turn it',
    flatName: 'flat', ballName: 'ball', saddleName: 'saddle',
  } };

  mount() {
    const t = (k) => this.t(k);
    this.stage = createStage(document.createDocumentFragment(), { aspect: '16 / 10', phoneAspect: '1 / 1', label: t('label'), focusable: true });
    this.status = new StatusLine({ gap: 0, hold: 0 });
    this.status.reserve(this.constructor.status.map(t));
    this.slide = slider({ label: t('saddleName'), min: -1, max: 1, step: 0.01, value: 0, format: () => t('ballName'), onInput: (v) => { this.touched = true; this.bend = this.snap(v); this.name(); this.update(); } });
    // the house slider, with its two ends named (saddle, ball) and flat marked in the middle
    this.range = this.slide.querySelector('input'); this.range.setAttribute('aria-label', t('stretch'));
    const track = el('div', { className: 'rs-track' }); this.range.replaceWith(track); track.append(this.range);
    el('span', { textContent: t('flatName') }, track).setAttribute('aria-hidden', 'true');
    const r = el('div', { className: 'ul-controls' }); r.append(this.slide, button(t('reset'), () => this.reset(), { kind: 'quiet' }));
    this.replaceChildren(el('p', { className: 'ul-invite', textContent: t('invite') }), this.stage.box, this.status.el, r, el('p', { className: 'ul-closing', textContent: t('dare') }));
    this.input(this.stage.canvas);
    this.c = this.colors(); this.reset();
  }
  name() { this.range.setAttribute('aria-valuetext', this.t(`${kind(this.bend)}Name`)); }
  snap(v) { return Math.abs(v) < SNAP ? 0 : v; }   // flat is easy to find again
  reset() {
    this.P = START.map((p) => [...p]); this.yaw = YAW; this.tilt = TILT; this.held = -1; this.moved = false; this.turned = false; this.bend = 0;
    this.range.value = 0; this.range.dispatchEvent(new Event('input')); this.touched = false; this.update();
  }
  update() {
    this.tri = triangle(this.bend, this.P);
    this.status.set(this.t(this.touched || this.moved ? verdict(this.bend, this.tri) : 'intro'), 0);
    this.draw();
  }

  resize() { this.stage.fit(); this.draw(); }
  retune() { this.c = this.colors(); this.draw(); }

  // ----- one finger: a corner if it is near one, otherwise the whole sheet
  move(k, p) {   // corners keep apart, so that there is always a triangle
    const d = Math.max(1, Math.hypot(...p) / EDGE), q = p.map((v) => v / d);
    if (this.P.some((o, i) => i !== k && Math.hypot(o[0] - q[0], o[1] - q[1]) < 0.12)) return;
    this.P[k] = q; this.moved = true; this.update();
  }
  turn(dx, dy) { this.turned = true; this.yaw += dx; this.tilt = Math.max(0.12, Math.min(Math.PI / 2, this.tilt + dy)); this.draw(); }
  input(cv) {
    const at = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    cv.addEventListener('pointerdown', (e) => {
      if (!this.G) return;
      e.preventDefault(); cv.setPointerCapture(e.pointerId);
      const p = at(e), V = this.P.map((q) => this.cam.at(place(this.bend, q))), d = V.map((v) => Math.hypot(v[0] - p[0], v[1] - p[1])), k = d.indexOf(Math.min(...d));
      this.last = p; this.held = d[k] < 30 ? k : -1; this.off = this.held < 0 ? null : [V[k][0] - p[0], V[k][1] - p[1]]; this.draw();
    });
    cv.addEventListener('pointermove', (e) => {
      if (!this.last) return;
      const p = at(e);
      if (this.held < 0) this.turn((p[0] - this.last[0]) * -0.01, (p[1] - this.last[1]) * 0.01);
      else this.move(this.held, pick(this.cam, this.bend, [p[0] + this.off[0], p[1] + this.off[1]]));
      this.last = p;
    });
    const up = () => { this.last = null; this.held = -1; this.draw(); };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('keydown', (e) => {
      if ('123'.includes(e.key)) { this.held = +e.key - 1; this.draw(); return; }
      const d = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key]; if (!d) return;
      e.preventDefault();
      if (this.held >= 0) { const p = this.P[this.held]; this.move(this.held, [p[0] + d[0] * 0.05, p[1] + d[1] * 0.05]); } else this.turn(d[0] * -0.1, d[1] * 0.1);
    });
    cv.addEventListener('keyup', (e) => { if ('123'.includes(e.key)) up(); });
  }

  draw() {
    if (!this.c || !this.stage.w || !this.tri) return;
    const { ctx, w, h } = this.stage, G = (this.G = layout(w, h)); this.stage.clear();
    this.cam = camera(G, this.bend, this.yaw, this.tilt);
    drawSheet(ctx, this.c, G, this.cam, this.bend, this.tri, { held: this.held, hint: this.moved ? '' : this.t('cornerHint'), turn: this.turned || !this.moved ? '' : this.t('turnHint') });
    drawScale(ctx, this.c, G, this.tri.sum, { sum: this.t('sum') });
  }
}
define('ul-rubber-sheet', RubberSheet);
