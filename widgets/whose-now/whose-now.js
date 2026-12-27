// <ul-whose-now>  Ch2 "What Now? Whose Now?", Widget 2.6. "Whose Now?"
// A lamp flashes in the middle of a moving train car. In the car the light reaches both ends at the
// same moment, at every speed. From the platform it reaches the back first; the faster the train,
// the wider the gap. Model: ../engines/train.js (tests/engines/train.test.mjs).
import { ULWidget, define, el, reducedMotion } from '../core/core.js';
import { button, row, slider, StatusLine } from '../core/controls.js';
import { createStage } from '../core/stage.js';
import { arrivals } from '../engines/train.js';
import { layout, drawScene } from './draw.js';

const SECONDS = 1.15, HOLD = 0.35;   // seconds for one unit of time (lamp to wall, in the car); a breath at the end

class WhoseNow extends ULWidget {
  static status = ['intro', 'flying', 'still', 'done', 'moved', 'shorter'];
  static buttons = ['flash', 'again', 'reset'];
  static strings = { en: {
    invite: 'A lamp flashes in a moving train. Which end does its light reach first?',
    label: 'The same flash of light seen twice: from inside a train car, and from the platform. Under each view a line of time marks when the light reaches the back and the front of the car.',
    intro: 'Set the train’s speed, then press Flash.',
    flying: 'The light goes at one speed for both of you.',
    still: 'Standing still, you agree: both ends at the same moment. Now let it move.',
    done: 'For her, the same moment. For you, the back first. Neither of you is wrong.',
    moved: 'A new speed. Flash again: what changes for her, and what for you?',
    shorter: 'To you, a moving car really is shorter. To her, it is not. Now press Flash.',
    car: 'in the car, with her', platform: 'from the platform, with you', you: 'you', hers: 'her clocks', yours: 'your clocks',
    back: 'back', front: 'front', both: 'back and front', backFront: 'back, front', speed: 'Speed', of: '{n}% of light', flash: 'Flash', again: 'Flash again', reset: 'Reset',
  } };
  mount() {
    const t = (k) => this.t(k);
    this.stage = createStage(document.createDocumentFragment(), { aspect: '16 / 10.4', phoneAspect: '1 / 1.12', label: t('label') });
    this.status = new StatusLine({ gap: 0, hold: 0 }); this.status.reserve(this.constructor.status.map(t));
    this.v = 0.6; this.time = null; this.run = false;
    const s = slider({ label: t('speed'), min: 0, max: 75, step: 1, value: 60, format: (n) => t('of').replace('{n}', n), onInput: (n) => { this.v = n / 100; const had = this.time !== null; this.time = null; this.run = false; this.pause(); this.btn.label = t('flash'); this.status.set(t(this.v >= 0.3 ? 'shorter' : had || this.seen ? 'moved' : 'intro'), 0); this.draw(); } });
    this.btn = button(t('flash'), () => this.flash(), { labels: [t('again')] });
    const r1 = el('div', { className: 'ul-controls' }), r2 = el('div', { className: 'ul-controls' }); r1.append(s);
    const range = s.querySelector('input'), reset = button(t('reset'), () => { this.seen = false; range.value = 60; range.dispatchEvent(new Event('input')); this.status.set(t('intro'), 0); }, { kind: 'quiet' });
    r2.append(...row(this.btn, reset).childNodes);
    this.replaceChildren(el('p', { className: 'ul-invite', textContent: t('invite') }), this.stage.box, this.status.el, r1, r2);
    this.c = this.colors(); this.status.set(t('intro'), 0);
  }
  get end() { return arrivals(this.v).yours.front; }
  flash() { this.seen = true; this.btn.label = this.t('again'); if (reducedMotion()) { this.time = this.end; this.finish(); return; } this.time = 0; this.run = true; this.status.set(this.t('flying'), 0); this.play(); }
  finish() { this.run = false; this.pause(); this.status.set(this.t(this.v < 0.005 ? 'still' : 'done'), 0); this.draw(); }
  frame(dt) { if (!this.run) return; this.time += Math.max(0, dt) / SECONDS; const stop = Math.max(1, this.end); if (this.time >= stop + HOLD) { this.time = stop + HOLD; this.finish(); return; } this.draw(); }
  resize() { this.stage.fit(); this.draw(); }
  retune() { this.c = this.colors(); this.draw(); }
  draw() {
    if (!this.c || !this.stage.w) return; const { ctx, w, h } = this.stage, t = (k) => this.t(k); this.stage.clear();
    // the picture stops when the last wall is reached; the clocks' lines then stay as they are
    drawScene(ctx, this.c, layout(w, h), { v: this.v, t: this.time === null ? null : Math.min(this.time, Math.max(1, this.end)), words: Object.fromEntries(['car', 'platform', 'you', 'hers', 'yours', 'back', 'front', 'both', 'backFront'].map((k) => [k, t(k)])) });
  }
}
define('ul-whose-now', WhoseNow);
