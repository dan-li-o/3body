// <ul-walk-straight>  Ch2 "The Ground Under Their Feet", Widget 2.2. "Walk Straight."
// Is this world flat, or a ball? The reader walks one leg at a time and turns square corners, seeing
// only the ground nearby. A map records the walk as if the ground were flat. Where map and ground
// disagree about home, the ground is not flat. After the guess, the view pulls back.
// Model: ../engines/walk.js (tests/engines/walk.test.mjs).
import { ULWidget, define, el, reducedMotion, useStyles } from '../core/core.js';
import { button, row, StatusLine } from '../core/controls.js';
import { createStage } from '../core/stage.js';
import { world, check } from '../engines/walk.js';
import { layout, pebbles, drawMap, drawGround } from './draw.js';

useStyles(new URL('./walk-straight.css', import.meta.url));
const LEG = 1.5, TURN = 0.45, PULL = 1.5, PRINTS = 22;   // seconds, seconds, seconds; footprints per leg
const ease = (t) => t * t * (3 - 2 * t);
const FLAT = world(0);

class WalkStraight extends ULWidget {
  static status = ['intro', 'first', 'homeBoth', 'homeGround', 'homeMap', 'straight', 'away'];
  static buttons = ['left', 'flat', 'ball', 'next', 'again'];
  static strings = { en: {
    invite: 'Is this world flat, or a ball? Find out on foot.',
    label: 'Above, the map you draw as you walk. Below, the ground near you. Up arrow walks one leg; left arrow turns a square corner.',
    intro: 'Press on the ground to walk one leg, straight ahead.',
    first: 'One leg. Walk on, or turn left. Every turn is a square corner.',
    away: 'Leg {n}. Not home, and your map agrees.',
    homeBoth: 'Home after {n} legs, just as your map says.',
    homeGround: 'You are home! But your map says you are not.',
    homeMap: 'Your map says you are home. Look around: you are not.',
    straight: 'You are home, and you never turned. Your map has no way to show it.',
    map: 'your map', start: 'start', walkHint: 'press to walk', turnHint: 'drag to turn',
    round: '{i} of 3', right: 'right: <b>{n}</b>',
    left: 'Turn left', flat: 'Flat', ball: 'Ball', next: 'Next →', again: 'Play again', yes: 'Yes, ', no: 'No, ',
    is0: 'flat: four legs make a square, and the map is always right.',
    is4: 'a ball: three legs, three square corners, and you are home.',
    is8: 'a bigger ball: short walks look flat, long ones do not.',
    end: 'The ground gave itself away, and you never left it.',
  } };

  mount() {
    const t = (k) => this.t(k);
    this.head = el('div', { className: 'fl-head ul-readout' });
    this.roundEl = el('span', {}, this.head); this.tally = el('span', {}, this.head);
    this.stage = createStage(document.createDocumentFragment(), { aspect: '16 / 10', phoneAspect: '1 / 1', label: t('label'), focusable: true });
    this.status = new StatusLine({ gap: 0, hold: 0 });
    this.status.reserve([...this.constructor.status.map((k) => t(k).replace('{n}', 12)), ...['is0', 'is4', 'is8'].map((k) => t('yes') + t(k))]);
    this.btn = {
      left: button(t('left'), () => this.ask('left')),
      flat: button(t('flat'), () => this.guess(false)), ball: button(t('ball'), () => this.guess(true)),
      next: button(t('next'), () => (this.ri < 2 ? this.start(this.ri + 1) : this.restart()), { hidden: true, labels: [t('again')] }),
    };
    this.closing = el('p', { className: 'ul-closing', textContent: t('end'), hidden: true });
    const b = this.btn;
    this.replaceChildren(el('p', { className: 'ul-invite', textContent: t('invite') }), this.head, this.stage.box, this.status.el, row(b.left, b.flat, b.ball, b.next), this.closing);
    this.input(this.stage.canvas);
    this.c = this.colors();
    this.restart();
  }

  // ----- rounds: two small worlds, then flat or a bigger ball; never all flat, never all round
  restart() {
    const flip = () => Math.random() < 0.5, a = [flip() ? 4 : 0, flip() ? 4 : 0];
    a.push(a[0] + a[1] === 0 ? 8 : a[0] && a[1] ? 0 : flip() ? 8 : 0);
    this.answers = a; this.score = 0; this.walked = false; this.start(0);
  }
  start(i) {
    this.ri = i; this.w = world(this.answers[i]); this.stones = pebbles(this.w);
    this.me = this.w.start(); this.map = FLAT.start(); this.trail = []; this.stops = []; this.corners = [];
    this.legs = 0; this.turns = 0; this.queue = []; this.act = null; this.held = false; this.out = 0; this.turn = [0, 0]; this.turned = false; this.done = false;
    const b = this.btn; b.left.hidden = b.flat.hidden = b.ball.hidden = false; b.flat.disabled = b.ball.disabled = true; b.next.hidden = true; this.closing.hidden = true;
    this.roundEl.textContent = this.t('round').replace('{i}', i + 1); this.score_();
    this.say(this.t('intro')); this.pause(); this.draw();
  }
  score_() { this.tally.innerHTML = this.t('right').replace('{n}', this.score); }
  guess(ball) {
    if (this.done) return;
    this.finish();   // if she is in mid-stride, let her arrive
    const ok = ball === this.w.around > 0; if (ok) this.score++;
    this.done = true; this.score_(); this.say(this.t(ok ? 'yes' : 'no') + this.t(`is${this.w.around}`));
    const b = this.btn; b.left.hidden = b.flat.hidden = b.ball.hidden = true; b.next.hidden = false; b.next.label = this.t(this.ri < 2 ? 'next' : 'again');
    this.closing.hidden = this.ri < 2;
    if (reducedMotion()) { this.out = 1; this.draw(); } else this.play();
  }

  // ----- walking: one leg or one square turn at a time; a press in mid-stride waits its turn
  ask(what) { if (this.done || this.queue.length > 2) return; this.queue.push(what); this.play(); }
  begin(what) { this.act = { what, t: 0, me: this.me, map: this.map, prints: 0 }; if (what === 'walk') this.walked = true; }
  step(t) {
    const a = this.act; a.t = Math.min(1, t);
    if (a.what === 'left') { const q = ease(a.t) * Math.PI / 2; this.me = this.w.left(a.me, q); this.map = FLAT.left(a.map, q); return; }
    this.me = this.w.ahead(a.me, a.t); this.map = FLAT.ahead(a.map, a.t);
    while (a.prints < a.t * PRINTS - 0.5) { this.trail.push(this.w.ahead(a.me, (a.prints + 0.5) / PRINTS).p); a.prints++; }
  }
  arrive() {
    const what = this.act.what; this.step(1); this.act = null;
    if (what === 'left') { this.turns++; return; }
    this.legs++; this.stops.push(this.me.p); this.corners.push(this.map.p);
    this.btn.flat.disabled = this.btn.ball.disabled = false;
    const h = check(this.w, this.me, this.map);
    const k = h.ground ? (h.map ? 'homeBoth' : this.turns ? 'homeGround' : 'straight') : h.map ? 'homeMap' : this.legs === 1 ? 'first' : 'away';
    this.say(this.t(k).replace('{n}', this.legs));
  }
  finish() { this.queue = []; this.held = false; if (this.act) this.arrive(); }
  frame(dt) {
    dt = Math.max(0, dt);
    if (this.done) { this.out = Math.min(1, this.out + dt / PULL); if (this.out >= 1) this.pause(); this.draw(); return; }
    if (!this.act) { const n = this.queue.shift() ?? (this.held ? 'walk' : null); if (n) this.begin(n); }
    if (this.act) { const a = this.act, d = reducedMotion() ? 0.01 : a.what === 'left' ? TURN : LEG; this.step(a.t + dt / d); if (a.t >= 1) this.arrive(); }
    if (!this.act && !this.queue.length && !this.held) this.pause();
    this.draw();
  }

  // ----- hooks and input: tap = one leg, hold = keep walking; after the guess, drag turns the ball
  resize() { this.stage.fit(); this.draw(); }
  retune() { this.c = this.colors(); this.draw(); }
  input(cv) {
    cv.addEventListener('pointerdown', (e) => {
      e.preventDefault(); cv.setPointerCapture(e.pointerId);
      if (this.done) { this.last = [e.clientX, e.clientY]; return; }
      this.ask('walk'); clearTimeout(this.ht); this.ht = setTimeout(() => { this.held = !this.done; }, 350);
    });
    cv.addEventListener('pointermove', (e) => {
      if (!this.last || !this.w.around || this.out < 1) return;
      this.turned = true; this.turn = [this.turn[0] - (e.clientX - this.last[0]) * 0.01, this.turn[1] - (e.clientY - this.last[1]) * 0.01];
      this.last = [e.clientX, e.clientY]; this.draw();
    });
    const up = () => { clearTimeout(this.ht); this.held = false; this.last = null; };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('keydown', (e) => {
      const d = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key]; if (!d) return;
      e.preventDefault();
      if (this.done) { if (this.w.around && this.out >= 1) { this.turned = true; this.turn = [this.turn[0] + d[0] * 0.12, this.turn[1] + d[1] * 0.12]; this.draw(); } }
      else if (!e.repeat) { if (e.key === 'ArrowUp') this.ask('walk'); if (e.key === 'ArrowLeft') this.ask('left'); }
    });
  }
  say(msg) { this.status.set(msg, 0); }

  draw() {
    if (!this.c || !this.stage.w || !this.w) return;
    const { ctx, w, h } = this.stage, G = layout(w, h); this.stage.clear();
    drawGround(ctx, this.c, G, this.w, { me: this.me, trail: this.trail, stops: this.stops, stones: this.stones, e: ease(this.out), turn: this.turn,
      words: { start: this.t('start'), walk: !this.walked && this.t('walkHint'), turn: this.w.around && this.out >= 1 && !this.turned && this.t('turnHint') } });
    drawMap(ctx, this.c, G, this.corners, this.map, this.t('map'));
  }
}
define('ul-walk-straight', WalkStraight);
