// <ul-demons-table>  Ch1, The Demon's Table. The same shot, over and over, never the same result; then the
// ball begins to write numbers, each one less than the last, and no longer needs to be struck.
// Its own Reset does not stop it. The one that does is outside the widget: any element with the class
// .demon-reset (in the margin note). Spec: ./spec.md.
import { ULWidget, define, reducedMotion, el, rng } from '../core/core.js';
import { button, row, StatusLine } from '../core/controls.js';
import { createStage } from '../core/stage.js';
import { WHITE, BLACK, R, POCKETS, FIRST, HAND, RUN, createDemon, nextShot, along, glyph, digits, tick } from './model.js';
import { layout, drawScene, RATIO } from './draw.js';

const CUE = 0.35, ROLL = 0.28;       // seconds: the cue draws back and strikes; the white ball rolls to the black
const TURN = 3.2;                    // seconds in which the other lines fade
const TICK = 1.15, WHOLE = 3.6;      // seconds to write one number less; to write a whole number
const ALONE = 5;                     // seconds after Reset before the ball starts by itself
const KEY = 'ul-demons-table';
const store = { get() { try { return +localStorage.getItem(KEY) || 0; } catch { return 0; } },
  set(n) { try { n ? localStorage.setItem(KEY, n) : localStorage.removeItem(KEY); } catch { /* private window: it forgets */ } } };
const clamp = (v) => Math.min(1, Math.max(0, v)), ease = (u) => 1 - (1 - clamp(u)) ** 1.7;

class DemonsTable extends ULWidget {
  static status = ['start', 'pocket', 'away', 'ceiling', 'sparrow', 'light', 'rabbit', 'split', 'ghost', 'early', 'moved', 'cube', 'fish', 'grow', 'run'];
  static buttons = ['strike', 'runBtn', 'reset'];
  static strings = { en: {
    invite: 'The same balls, the same aim, the same force. Every time.',
    label: 'A pool table with a white ball, a black ball and a cue.',
    number: 'The black ball is writing on the felt: {n}.',
    start: 'Strike the white ball. The black ball should go into the far corner.',
    pocket: 'The white ball drove the black ball into the pocket. As expected.',
    away: 'The same shot. The black ball bounced away.',
    ceiling: 'The same shot. The black ball is on the ceiling.',
    sparrow: 'The same shot. The black ball flew off. Check your pockets.',
    light: 'The black ball went through the cushion and the wall. It is still going.',
    rabbit: 'The same shot. The black ball is a rabbit.',
    split: 'The same shot. There are more black balls than before.',
    ghost: 'The white ball went straight through the black one.',
    early: 'The black ball left before it was hit.',
    moved: 'A perfect shot. The pocket moved.',
    cube: 'The same shot. The black ball is a cube.',
    fish: 'The same shot. The black ball swam away.',
    grow: 'The same shot. The black ball grew.',
    run: 'The same shot. The same shot. The same shot.',
    strike: 'Strike', runBtn: 'Run', reset: 'Reset',
  } };

  mount() {
    const frag = document.createDocumentFragment();
    this.stage = createStage(frag, { aspect: `1 / ${RATIO}`, phoneAspect: `1 / ${RATIO}`, label: this.t('label') });
    this.status = new StatusLine({ gap: 0 });
    this.status.reserve(this.constructor.status.map((k) => this.t(k)));
    const b = this.btn = { strike: button(this.t('strike'), () => this.strike()), run: button(this.t('runBtn'), () => this.run()), reset: button(this.t('reset'), () => this.reset(), { kind: 'quiet' }) };
    this.replaceChildren(el('p', { className: 'ul-invite', textContent: this.t('invite') }), this.stage.box, this.status.el, row(b.strike, b.run, b.reset));
    this.c = this.colors();
    this.n = store.get();
    this.n ? this.clean('waiting') : this.begin();
  }
  resize() { this.stage.fit(); this.L = layout(this.stage.w, this.stage.h); this.draw(); }
  retune() { this.c = this.colors(); this.draw(); }

  // ----- states: idle (between shots) · shot · turn (the scribble becomes the number) · count · waiting (after Reset)
  clean(phase) {
    Object.assign(this, { phase, clk: 0, shot: null, marks: [], breaks: [], running: 0, idle: 0, extra: -1, alone: false, w: null });
    this.say('start'); this.pause(); this.draw();
  }
  // From the very beginning. Only the margin's reset comes here once the numbers have started.
  begin() { this.n = 0; store.set(0); this.D = createDemon(rng((Math.random() * 2 ** 32) >>> 0)); this.clean('idle'); }
  // The Reset on the table: everything goes back, except the count.
  reset() {
    if (!this.n) return this.begin();
    this.clean('waiting'); this.alone = true; if (!reducedMotion()) this.play();
  }
  say(key) { this.status.set(key ? this.t(key) : '', 0); }

  strike() {
    if (this.phase === 'turn') return;
    if (this.phase === 'count') { if (reducedMotion()) this.step(); else if (this.extra < 0) this.extra = 0; return; }
    if (this.phase === 'waiting') return this.write(true);
    if (this.running) return;
    if (this.phase === 'shot') this.land();
    if (this.phase === 'turn') return;
    this.fire(Math.max(0, HAND - 1 - this.D.struck), 2.7);
  }
  run() {
    if (this.phase === 'waiting' || this.phase === 'count') return this.strike();
    if (this.phase === 'turn' || this.running) return;
    if (this.phase === 'shot') this.land();
    if (this.phase === 'turn') return;
    this.running = Math.max(6, RUN - this.D.struck); this.runs = this.running;
    if (reducedMotion()) { while (this.running) this.fire(--this.running, 1); return; }
    this.runNext();
  }
  runNext() { const k = 1 - this.running / this.runs; this.running--; this.fire(this.running, 1.25 - 0.9 * Math.sqrt(k)); }
  fire(after, T) {
    this.after = after; this.shot = { ...nextShot(this.D, after), T, q: T > 2 ? 1 : 0.35 }; this.clk = 0; this.phase = 'shot';
    if (this.runs && T < 1.6) this.say('run');
    if (reducedMotion()) { this.land(); this.draw(); } else this.play();
  }
  // The shot is over: its whole track is in the felt.
  land() {
    const s = this.shot; this.clk = 99; this.track(s, 1, this.marks);
    if (s.kind === 'light') this.breaks.push(exit(s.pts));
    if (!this.runs) this.say(s.kind);
    this.phase = 'idle'; this.idle = 0;
    if (!this.after) { this.phase = 'turn'; this.clk = 0; this.runs = 0; if (reducedMotion()) { this.say(''); this.counting(); } }
  }
  counting() { this.n = FIRST; store.set(this.n); this.phase = 'count'; this.marks = []; this.breaks = []; this.shot = null; this.next(); }
  next() { this.job = { ...tick(this.n), from: this.n, T: TICK, t: 0 }; if (this.job.changed.length > 1) this.job.T *= 1.25; }
  step() { this.n = tick(this.n).to; store.set(this.n); this.next(); this.draw(); }
  // After Reset: one less than it was, written whole.
  write(struck) {
    this.phase = 'count'; this.say(''); const { to } = tick(this.n); this.alone = false;
    if (reducedMotion()) { this.n = to; store.set(to); this.next(); return this.draw(); }
    this.job = { to, from: null, changed: [0, 1, 2, 3], T: WHOLE, t: struck ? -CUE - ROLL : -0.4, struck }; this.play();
  }

  frame(dt) {
    this.clk += dt;
    if (this.phase === 'shot') {
      const s = this.shot, pre = (CUE + ROLL) * s.q;
      if (!this.runs && this.clk > pre + s.T * 0.3) this.say(s.kind);
      if (this.clk >= pre + s.T + 0.55 * s.q) { this.land(); if (this.running) this.runNext(); else if (this.phase === 'idle') this.pause(); }
    } else if (this.phase === 'turn') {
      if (this.clk > 0.5) this.say('');
      if (this.clk > TURN + 1.2) this.counting();
    } else if (this.phase === 'count') {
      this.job.t += dt; if (this.extra >= 0) { this.extra += dt; if (this.extra > 2.4) this.extra = -1; }
      if (this.job.t >= this.job.T) { this.n = this.job.to; store.set(this.n); this.next(); }
    } else if (this.phase === 'waiting' && this.alone && this.clk > ALONE) this.write(false);
    this.draw();
  }

  // The part of a shot's track laid down by fraction u.
  track(s, u, out) {
    const dash = s.kind === 'rabbit', tip = along(s.pts, u);
    for (let i = 0; i <= tip.leg; i++) out.push({ p: s.pts[i], q: i < tip.leg ? s.pts[i + 1] : [tip.x, tip.y], key: s.keys[i] && (i < tip.leg || u >= 1), dash });
    for (const a of s.aside) { const v = along(a, u); for (let i = 0; i <= v.leg; i++) out.push({ p: a[i], q: i < v.leg ? a[i + 1] : [v.x, v.y] }); }
    return out;
  }

  draw() {
    if (!this.L || !this.c || !this.phase) return;
    const S = { L: this.L, marks: this.marks, fade: 0, balls: [], cue: null, breaks: this.breaks, number: [], hint: '' };
    if (this.phase === 'shot' || (this.phase === 'idle' && this.shot)) this.drawShot(S);
    else if (this.phase === 'turn') { S.fade = clamp((this.clk - 0.6) / (TURN - 0.6)); S.balls.push({ x: WHITE[0], y: WHITE[1], white: true, a: S.fade }); if (S.fade >= 1) S.breaks = []; }
    else if (this.phase === 'count') this.drawCount(S);
    else { S.cue = 0; S.balls.push({ x: BLACK[0], y: BLACK[1] }, { x: WHITE[0], y: WHITE[1], white: true }); }
    this.stage.clear(); drawScene(this.stage.ctx, this.c, S);
    this.stage.canvas.setAttribute('aria-label', this.phase === 'count' ? this.t('number').replace('{n}', this.n) : this.t('label'));
  }

  drawShot(S) {
    const s = this.shot, t = this.clk, q = s.q, u0 = (t - (CUE + ROLL) * q) / s.T, u = ease(s.kind === 'early' ? (t - 0.05) / s.T : u0), done = this.phase === 'idle';
    const e = done ? 1 : clamp((t - (CUE + ROLL) * q - s.T) / (0.5 * q));
    const hit = BLACK[0] - 2 * R, wx = WHITE[0] + (hit - WHITE[0]) * clamp((t / q - CUE) / ROLL);
    if (t < CUE * q) S.cue = 0.07 * Math.sin(Math.PI * clamp(t / (CUE * q))); else if (t < CUE * q + 0.3) S.cue = 0;
    if (!done && u > 0) S.marks = this.track(s, u, [...this.marks]);
    const p = along(s.pts, u), beat = Math.sin(t * 16), mv = { x: p.x, y: p.y, dir: p.dx < 0 ? -1 : 1, size: 1, beat: done ? 0 : beat };
    if (u > 0 && s.spec.shape) { mv.shape = s.spec.shape; mv.size = 1.7; }
    const out = s.spec.out;
    if (mv.shape === 'rabbit') { mv.y -= 0.07 * Math.abs(Math.sin(t * 8)); mv.beat = Math.abs(Math.sin(t * 8)); }
    if (mv.shape === 'bird') { mv.beat = Math.sin(t * 34); mv.size = 1.6 + 1.6 * clamp((u - 0.8) / 0.2); }
    if (mv.shape === 'fish') { mv.y += 0.02 * beat; mv.turn = 0.12 * beat; }
    if (mv.shape === 'cube') { mv.turn = u * 14; mv.size = 1.3; }
    if (s.kind === 'grow') mv.size = 1 + 6 * u * u;
    if (out === 'pocket') { mv.size = u > 0.97 ? 1 - e : 1; if (done) mv.a = 0; }
    if (out === 'ceiling') { mv.high = e; mv.size = 1 + 1.6 * e; }
    if (out === 'through') { const x = exit(s.pts); if (p.leg === s.pts.length - 2 && (p.y < 0 || p.y > 1)) S.breaks = [...S.breaks, x]; }
    if (['leave', 'through', 'you'].includes(out) && u >= 1) mv.a = 0;
    if (s.kind === 'moved') S.pockets = POCKETS.map((k) => k[0] === 2 && k[1] === 1 ? [2, 1 - 0.45 * clamp(u / 0.12)] : k);
    if (s.spec.mover === 'white') { S.balls.push({ x: BLACK[0], y: BLACK[1] }); S.balls.push(u0 > 0 ? { ...mv, white: true } : { x: WHITE[0] + (BLACK[0] - WHITE[0]) * 0, y: WHITE[1], white: true }); }
    else {
      S.balls.push({ x: wx + 0.05 * clamp(u0 * 4), y: WHITE[1], white: true });
      for (const a of s.aside) if (u > 0) { const v = along(a, u); S.balls.push({ x: v.x, y: v.y }); }
      S.balls.push(mv);
    }
  }

  drawCount(S) {
    const j = this.job, now = digits(j.to), was = j.from == null ? null : digits(j.from), still = reducedMotion();
    const f = j.t < 0 ? 0 : j.t / j.T, k = j.changed.length;
    let ball = null;
    for (let i = 0; i < 4; i++) {
      const at = j.changed.indexOf(i);
      if (at < 0 || still) { S.number.push({ pts: glyph((was ?? now)[i], i), upto: 1, a: 1 }); continue; }
      // each changing place: the ball rolls to it (first fifth), wipes the old digit, writes the new one
      const u = f * k - at, w = clamp((u - 0.2) / 0.72), pts = glyph(now[i], i);
      if (was) S.number.push({ pts: glyph(was[i], i), upto: 1, a: 1 - clamp(u / 0.3) });
      if (w > 0) S.number.push({ pts, upto: w, a: 1 });
      if (u >= 0 && u < 1 || (at === 0 && u < 0)) {
        const prev = this.tip ?? BLACK, r = clamp(u / 0.2), tip = along(pts, w);
        ball = w > 0 ? tip : { x: prev[0] + (pts[0][0] - prev[0]) * r, y: prev[1] + (pts[0][1] - prev[1]) * r };
        if (u > 0.95) this.tip = pts[pts.length - 1];
      }
    }
    if (still) { const g = glyph((was ?? now)[3], 3); ball = { x: g[g.length - 1][0], y: g[g.length - 1][1] }; }
    // the white ball: struck again, it rolls through the number and back, and changes nothing
    let x = WHITE[0]; if (this.extra >= 0) { const v = this.extra / 2.4; x += (2 - R - x) * Math.sin(Math.PI * v) ** 0.8; S.cue = v < 0.1 ? 0 : null; }
    if (j.struck) { if (j.t < 0) { const t = j.t + CUE + ROLL; S.cue = t < CUE ? 0.07 * Math.sin(Math.PI * t / CUE) : 0; x += (BLACK[0] - 2 * R - x) * clamp((t - CUE) / ROLL); } else x += (BLACK[0] - 2 * R - x) * (1 - clamp(j.t / 1.4)); }
    S.balls.push({ x, y: WHITE[1], white: true });
    if (ball) S.balls.push({ x: ball.x, y: ball.y });
  }
}

// Where a path that leaves the table crosses the cushion.
function exit(pts) { const [a, b] = pts.slice(-2), y = b[1] > 1 ? 1 : 0, f = (y - a[1]) / (b[1] - a[1]); return [a[0] + (b[0] - a[0]) * f, y]; }

// The reset that works lives outside the table, in the margin.
const outside = (e) => {
  const a = e.target.closest?.('.demon-reset'); if (!a || (e.type === 'keydown' && e.key !== 'Enter' && e.key !== ' ')) return;
  e.preventDefault(); store.set(0); document.querySelectorAll('ul-demons-table').forEach((w) => w._mounted && w.begin());
  a.classList.add('done');
};
document.addEventListener('click', outside); document.addEventListener('keydown', outside);
for (const a of document.querySelectorAll('.demon-reset')) { a.tabIndex = 0; a.setAttribute('role', 'button'); a.style.cssText = 'cursor:pointer;text-decoration:underline;text-underline-offset:.2em'; }

define('ul-demons-table', DemonsTable);
