// <ul-one-top>  Ch1 "Through the Looking-Glass", in the margin beside "Why would that settle anything?"
// A spinning top beside a mirror, sending more electrons out of its lower end. The image spins the other
// way and still sends them down. Turn the image over: now it spins like ours, and its electrons go up.
// Spec: ./spec.md. Model: ./model.js (tests/widgets/one-top.test.mjs).
import { ULWidget, define, el, reducedMotion, useStyles } from '../core/core.js';
import { createStage } from '../core/stage.js';
import { RATIO, layout, draw } from './draw.js';

useStyles(new URL('../core/margin-figure.css', import.meta.url));
const REST_S = 20, TURN_S = 0.9, ease = (p) => (p < 0.5 ? 2 * p * p : 1 - (2 - 2 * p) ** 2 / 2);

class OneTop extends ULWidget {
  static strings = { en: {
    label: 'A spinning top and its mirror image. Both send electrons out of the lower end, but they spin opposite ways.',
    labelOver: 'The mirror image has been turned over. It now spins the same way as our top, but its electrons fly up while ours fly down.',
    grip: 'Turn the image over', here: 'our top', there: 'its image', hint: 'turn it over', upright: 'other spin, same end', over: 'same spin, other end',
  } };
  mount() {
    this.classList.add('ul-margin-figure'); this.time = 0.6; this.idle = 0; this.turn = 0; this.goal = 0; this.moved = false;
    const aspect = `1 / ${RATIO}`;
    this.stage = createStage(document.createDocumentFragment(), { aspect, phoneAspect: aspect, label: this.t('label') });
    this.grip = el('button', { type: 'button', className: 'os-ship' }); this.grip.setAttribute('aria-label', this.t('grip')); this.grip.setAttribute('aria-pressed', 'false');
    Object.assign(this.grip.style, { width: '72px', height: '72px', margin: '-36px 0 0 -36px', cursor: 'pointer', touchAction: 'manipulation' });
    this.grip.addEventListener('click', () => this.flip());
    this.said = el('span', { className: 'mf-sr' }); this.said.setAttribute('aria-live', 'polite');
    this.stage.box.append(this.grip, this.said); this.replaceChildren(this.stage.box); this.c = this.colors();
    if (!reducedMotion()) this.play();
  }
  flip() {
    this.moved = true; this.goal = this.goal ? 0 : 1; this.from = this.turn; this.p = 0; this.idle = 0;
    const over = this.goal === 1; this.grip.setAttribute('aria-pressed', String(over)); this.said.textContent = this.t(over ? 'over' : 'upright');
    this.stage.canvas.setAttribute('aria-label', this.t(over ? 'labelOver' : 'label'));
    if (reducedMotion()) { this.turn = this.goal; this.p = 1; this.draw(); } else this.play();
  }
  frame(dt) {
    dt = Math.max(0, dt); this.time += dt; this.idle += dt;
    if (this.p < 1) { this.p = Math.min(1, this.p + dt / TURN_S); this.turn = this.from + (this.goal - this.from) * ease(this.p); }
    this.draw(); if (this.idle > REST_S) this.pause();
  }
  resize() { this.stage.fit(); this.draw(); }
  retune() { this.c = this.colors(); this.draw(); }
  draw() {
    if (!this.c || !this.stage.w) return; const { ctx, w } = this.stage, G = layout(w); this.stage.clear();
    const resting = this.turn === 0 || this.turn === 1;
    draw(ctx, this.c, G, { t: this.time, turn: this.turn * Math.PI, hint: this.moved ? '' : this.t('hint'), words: { here: this.t('here'), there: this.t('there'), line: resting ? this.t(this.turn ? 'over' : 'upright') : '' } });
    this.grip.style.left = `${G.x[1]}px`; this.grip.style.top = `${G.y}px`;
  }
}
define('ul-one-top', OneTop);
