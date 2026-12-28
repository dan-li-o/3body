// <ul-pressure-gauge>  Ch1 "The Lawful Coin", in the margin beside the box of gas.
// Slide from 3 molecules to 10,000: the piston jerks, then only trembles. Its knocks become a hum.
// (Until 2026-12-27 this was a numbered widget with its own strip chart, a twin of The Lawful Coin.)
// Spec: ./spec.md. Model: ./model.js, ../engines/gas.js (tests/widgets/pressure-gauge.test.mjs, tests/engines/gas.test.mjs).
import { ULWidget, define, el, rng, reducedMotion, useStyles } from '../core/core.js';
import { createStage } from '../core/stage.js';
import { Gauge, countAt } from './model.js';
import { RATIO, drawGauge } from './draw.js';

useStyles(new URL('../core/margin-figure.css', import.meta.url));
const REST_S = 20;        // seconds after the last touch the gas goes still (nothing moves beside the text for long)

class PressureGauge extends ULWidget {
  static strings = { en: {
    label: 'A box of gas. Molecules fly inside and knock on its right wall, a piston held by a spring. A shade marks where the piston has been in the last few seconds.',
    slider: 'How many molecules', molecules: 'molecules', few: '3', many: '10,000',
  } };
  mount() {
    this.classList.add('ul-margin-figure');
    this.m = new Gauge(rng(this.num('seed', Date.now() % 1e9))); this.idle = 0;
    const aspect = `1 / ${RATIO}`;
    this.stage = createStage(document.createDocumentFragment(), { aspect, phoneAspect: aspect, label: this.t('label') });
    const ends = el('div', { className: 'mf-ends' });
    ends.append(this.t('few'));
    this.input = el('input', { type: 'range', min: 0, max: 100, step: 1, value: 0, className: 'ul-range' }, ends);
    ends.append(this.t('many')); this.input.setAttribute('aria-label', this.t('slider')); this.speak();
    this.input.addEventListener('input', () => { this.m.set(countAt(+this.input.value)); this.speak(); this.wake(); });
    this.stage.canvas.addEventListener('click', () => this.wake());
    this.replaceChildren(this.stage.box, ends); this.c = this.colors();
    if (reducedMotion()) this.settle(); else this.play();
  }
  speak() { this.input.setAttribute('aria-valuetext', `${this.m.N.toLocaleString('en')} ${this.t('molecules')}`); }
  settle() { for (let i = 0; i < 240; i++) this.m.advance(1 / 60); this.draw(); }   // no motion: four seconds at once
  wake() { this.idle = 0; if (reducedMotion()) this.settle(); else this.play(); this.draw(); }
  frame(dt) { this.idle += dt; if (dt > 0) this.m.advance(dt); this.draw(); if (this.idle > REST_S) this.pause(); }
  resize() { this.stage.fit(); this.draw(); }
  retune() { this.c = this.colors(); this.draw(); }
  draw() {
    if (!this.c || !this.stage.w) return; const { ctx, w, h } = this.stage; this.stage.clear();
    drawGauge(ctx, this.c, w, h, { g: this.m.g, N: this.m.N, f: this.m.f, range: this.m.range(), words: { molecules: this.t('molecules') } });
  }
}
define('ul-pressure-gauge', PressureGauge);
