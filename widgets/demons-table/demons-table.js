// <ul-demons-table>  Ch1, The Demon's Table. The same shot, seven times. Each strike breaks something larger:
// nothing · the number of balls · space · the kind of thing · the page · the computer · the reader's own sight.
// It begins as Widget 1.1 and leaves the house look on purpose. Spec: ./spec.md.
import { ULWidget, define, reducedMotion, el, useStyles } from '../core/core.js';
import { button, row } from '../core/controls.js';
import { createStage } from '../core/stage.js';
import { createTable, addBall, push, step } from '../engines/pool-table.js';
import * as nb from '../engines/nbody.js';
import { TABLE, RATIO, layout, at, drawFrame, drawTrack, drawBall } from './draw.js';
import { createRabbit, stepRabbit, drawLeaping, told } from './rabbit.js';
import { createSpace } from './space.js';
import { boxes, hang, lift, counting } from './haunt.js';

useStyles(new URL('./demons-table.css', import.meta.url));

export const START = [0.45, 0.66], SHOT = [1.55, -0.62], FELT = 0.5;   // the same ball, aim and force, every time
export const TURN = 0.55;            // seconds of ordinary rolling before anything goes wrong
export const FIRST = 1199;           // where the number starts
const LEAP = 0.45;                   // how far above the table the rabbit may jump, in table heights
const EIGHT = { x: 1.12, y: 0.5, k: 0.52, speed: 1.4 };                 // the three suns of the Welcome page, on the table
const clamp = (v) => Math.min(1, Math.max(0, v)), ease = (u) => 1 - (1 - clamp(u)) ** 3, back = (u) => { u = clamp(u) - 1; return 1 + 2.4 * u * u * u + 1.4 * u * u; };
const STEPS = ['plain', 'three', 'hole', 'rabbit', 'tear', 'boxes', 'quiet'];

class DemonsTable extends ULWidget {
  static buttons = ['strike', 'reset'];
  static strings = { en: {
    invite: 'The same ball, the same aim, the same force. Strike it as often as you like.',
    label: 'A table with one black ball, like the one in “Try to Break the Law”.',
    plain: 'The ball rolls, bounces and stops.', three: 'The ball splits into three. They orbit one another like three suns.',
    hole: 'The three fall together into a black hole. The lines of the table bend around it.',
    rabbit: 'The ball is now the White Rabbit from Alice, as a cartoon. He leaps about the table, looks at his pocket watch, whose hands run backwards, and says: I’m late! Oops! I just broke temporal symmetry! And there goes my energy…',
    tear: 'The ball goes through the page. Behind the torn paper there are stars.',
    boxes: 'Pretend error messages fill the page. They are part of the figure. Press Escape to end them.',
    quiet: 'The messages are gone. A number hangs over the whole page: 1199. It is counting down. The reset in the margin note removes it.',
    stuck: 'Nothing happens.', strike: 'Strike', reset: 'Reset',
  } };

  mount() {
    this.stage = createStage(document.createDocumentFragment(), { aspect: `1 / ${RATIO}`, phoneAspect: `1 / ${RATIO}`, label: this.t('label') });
    this.leap = el('canvas', { className: 'ul-demon-leap' }, this.stage.box); this.leap.style.setProperty('--leap', `${100 * (1 + LEAP / (TABLE.H * 1.2))}%`); this.leap.setAttribute('aria-hidden', 'true');
    this.said = el('p', { className: 'ul-demon-sr' }); this.said.setAttribute('aria-live', 'polite');
    const b = this.btn = { strike: button(this.t('strike'), () => this.strike()), reset: button(this.t('reset'), () => this.tableReset(), { kind: 'quiet' }) };
    this.replaceChildren(el('p', { className: 'ul-invite', textContent: this.t('invite') }), this.stage.box, this.said, row(b.strike, b.reset));
    this.base = document.createElement('canvas'); this.c = this.colors(); this.reset();
  }
  resize() {
    this.stage.fit(); this.L = layout(this.stage.w, this.stage.h);
    const dpr = Math.min(devicePixelRatio || 1, 2), r = this.leap.getBoundingClientRect(); this.leap.width = Math.round(r.width * dpr); this.leap.height = Math.round(r.height * dpr); this.leapH = r.height; this.dpr = dpr;
    this.draw();
  }
  retune() { this.c = this.colors(); this.draw(); }
  disconnectedCallback() { super.disconnectedCallback(); this.pop?.kill(); }

  // ----- strikes
  // The Reset under the table works while things can still be undone. From the black hole on, it does nothing.
  tableReset() { if (this.n >= 3 || this.scene === 'quiet' || counting()) { this.said.textContent = ''; this.said.textContent = this.t('stuck'); return; } this.reset(); }
  // The reset that always works (the margin note): everything, from the first strike.
  reset() { clearTimeout(this.later); this.pop?.kill(); this.pop = null; this.hold = 0; this.was = null; this.exit = 0; this.n = 0; this.scene = 'ready'; this.clk = 0; this.wipe(); this.pause(); this.draw(); }
  wipe() { this.track = []; this.old = null; this.sys = null; this.rab = null; this.stars = null; this.seen = 0; }
  tee() { this.T = createTable(TABLE.W, TABLE.H, TABLE.R); this.T.mu = FELT; this.ball = addBall(this.T, ...START); push(this.T, this.ball, ...SHOT); this.track = [...START]; }
  // Strike waits until the last result has been seen: the ball has stopped, the orbit has gone round, the rabbit has said its lines.
  busy() {
    const t = this.clk, S = this.scene; if (S === 'boxes' || S === 'quiet' || performance.now() < this.hold) return true;
    if (S === 'ready' || reducedMotion()) return false; if (t < TURN) return true;
    return S === 'plain' ? !!(this.ball.vx || this.ball.vy) : S === 'three' ? t < 5.2 : S === 'hole' ? t < 4 : S === 'rabbit' ? !this.rab || !told(this.rab) : t < 3.4;
  }
  strike() {
    if (this.busy()) return;
    // once the number hangs over the page, the table is perfectly well behaved
    const next = counting() ? 'plain' : STEPS[Math.min(this.n, 5)]; this.n = counting() ? 0 : this.n + 1;
    // how the last result leaves before the ball is back in its place
    this.exit = this.scene === 'hole' ? 0.7 : this.scene === 'rabbit' ? 1.15 : 0; this.was = this.scene;
    if (this.scene === 'rabbit' && this.rab) this.rab.leave = this.rab.leave || true;
    if (next !== 'hole') { this.sys = null; if (this.scene !== 'tear') this.stars = null; }
    this.scene = next; this.clk = -this.exit; this.burst = false; this.tee(); this.said.textContent = this.t(next);
    if (reducedMotion()) this.settle(); else this.play();
  }
  // Reduced motion: each result as a still.
  settle() {
    this.exit = 0; this.rab = null; this.clk = 0; const until = { plain: 6, three: 3.2, hole: 3.6, rabbit: 5.4, tear: 2.4, boxes: TURN }[this.scene];
    for (let t = 0; t < until; t += 1 / 60) this.advance(1 / 60); this.draw();
    if (this.scene === 'boxes') this.crash();
  }
  crash() {
    this.pop = boxes(this.stage.box.getBoundingClientRect(), { still: reducedMotion(), label: this.t('boxes'), done: () => {
      this.pop = null; this.scene = 'quiet'; this.clk = 0; this.wipe(); this.draw();
      const go = () => { if (this.scene !== 'quiet') return; this.hold = performance.now() + (reducedMotion() ? 0 : 7000); this.said.textContent = this.t('quiet'); hang(FIRST, { still: reducedMotion() }); this.scene = 'ready'; this.n = 0; this.draw(); this.later = setTimeout(() => this.draw(), 7050); };
      reducedMotion() ? go() : (this.later = setTimeout(go, 1300));
    } });
  }

  frame(dt) { this.advance(dt); this.draw(); }
  advance(dt) {
    this.clk += dt; const t = this.clk, S = this.scene; if (this.rab) { stepRabbit(this.rab, t < 0 ? dt * 1.5 : dt); if (this.rab.gone || (t >= 0 && this.was === 'rabbit' && this.rab.leave)) this.rab = null; }
    if (t < 0) return;
    if (S === 'three' && this.seen++ === 0) this.wild = null;
    const free = S === 'plain' || t < TURN;
    if (S !== 'hole' && free && this.ball) { step(this.T, dt); this.track.push(this.ball.x, this.ball.y); if (S === 'plain' && !this.ball.vx && !this.ball.vy) this.pause(); }
    if (S === 'three' && t >= TURN) { if (!this.sys) { this.sys = nb.figureEight(); this.trails = [[], [], []]; } nb.advance(this.sys, dt * EIGHT.speed, { eps: 0 }); this.places(clamp((t - TURN) / 0.8)); }
    if (S === 'hole') { if (!this.sys) { this.sys = nb.figureEight(); this.trails = [[], [], []]; } const fall = clamp(t / 1.7); if (fall < 1) { nb.advance(this.sys, dt * EIGHT.speed * (1 + 5 * fall * fall), { eps: 0 }); this.places(1, 1 - fall ** 2.2); } else this.trails = [[], [], []]; }
    if (S === 'rabbit' && t >= TURN && !this.rab) { this.rab = createRabbit(this.ball.x, this.ball.y + 0.12); this.born = t; }
    if (S === 'tear' && t >= TURN) { const u = (t - TURN) / 0.22; if (u < 1) { const p = this.ball; this.fly ??= [p.x, p.y]; p.x = this.fly[0] + (1.5 - this.fly[0]) * u; p.y = this.fly[1] + (0.5 - this.fly[1]) * u; this.track.push(p.x, p.y); } else if (!this.stars) { this.stars = t; this.fly = null; } }
    if (S === 'boxes' && t >= TURN + 0.9 && !this.pop && !reducedMotion()) this.crash();
  }
  // the three bodies: from the one ball's place out to their orbit; `shrink` pulls them in
  places(out, shrink = 1) {
    this.three = [0, 1, 2].map((i) => { const u = ease(out), x = EIGHT.x + this.sys.s[4 * i] * EIGHT.k * shrink, y = EIGHT.y - this.sys.s[4 * i + 1] * EIGHT.k * shrink; return [this.ball.x + (x - this.ball.x) * u, this.ball.y + (y - this.ball.y) * u]; });
    if (this.scene === 'hole') this.three = [0, 1, 2].map((i) => [EIGHT.x + this.sys.s[4 * i] * EIGHT.k * shrink, EIGHT.y - this.sys.s[4 * i + 1] * EIGHT.k * shrink]);
    this.trails.forEach((tr, i) => { tr.push(...this.three[i]); if (tr.length > 360) tr.splice(0, 2); });
  }

  // ----- drawing
  sky(which, k, time, x, y) {
    if (this.space === undefined) { try { this.space = createSpace(); } catch (e) { console.warn(e); this.space = null; } }
    const { ctx, w, h } = this.stage, L = this.L, B = this.base, q = this.dpr, W = Math.round(w * q), H = Math.round(h * q); if (B.width !== W || B.height !== H) { B.width = W; B.height = H; }
    const g = B.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); g.setTransform(q, 0, 0, q, 0, 0); this.lines(g);
    const [cx, cy] = at(L, x, y), p = this.c.paper.replace('#', ''), rgb = [0, 2, 4].map((i) => parseInt(p.slice(i, i + 2), 16) / 255);
    if (!this.space) { ctx.drawImage(B, 0, 0, w, h); ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(cx, cy, k * h * (which === 'hole' ? 0.2 : 0.34), 0, 7); ctx.fill(); return; }
    // the graphics card draws at most ~700 points across: plenty for these, and quick on a phone
    const f = Math.min(1, 1000 / W), gw = Math.round(W * f), gh = Math.round(H * f);
    ctx.drawImage(this.space.draw(which, B, gw, gh, { k, time, x: cx / w, y: cy / h, paper: rgb, dark: this.dark }), 0, 0, w, h);
  }
  lines(g) { drawFrame(g, this.c, this.L); if (this.track.length > 2) drawTrack(g, this.c, this.L, this.track); }
  draw() {
    if (!this.L || !this.c) return; this.btn.strike.setAttribute('aria-disabled', String(this.busy()));
    const { ctx } = this.stage, L = this.L, c = this.c, S = this.scene, t = this.clk, G = this.leap.getContext('2d');
    this.stage.clear(); G.setTransform(1, 0, 0, 1, 0, 0); G.clearRect(0, 0, this.leap.width, this.leap.height); G.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.stage.box.style.transform = '';
    if (S === 'ready' || S === 'quiet') { drawFrame(ctx, c, L); if (S === 'ready') drawBall(ctx, c, L, ...START); return; }
    const leaving = t < 0, track = this.track; if (leaving) this.track = [];
    if (leaving && this.was === 'hole') { this.sky('hole', 1 - ease(1 + t / this.exit), t + 40, EIGHT.x, EIGHT.y); }
    else if (S === 'hole' && t > 1.55) this.sky('hole', back((t - 1.55) / 1.3), t, EIGHT.x, EIGHT.y);
    else if (this.stars) { const age = S === 'tear' ? t - this.stars : 9 + t; if (S === 'tear' && age < 0.4) { const a = 7 * (1 - age / 0.4); this.stage.box.style.transform = `translate(${a * Math.sin(age * 90)}px,${a * Math.cos(age * 77)}px)`; } const kept = this.track; if (S !== 'tear') this.track = []; this.sky('tear', S === 'tear' ? back(age / 0.3) : 1, age, 1.5, 0.5); this.track = kept; if (S === 'tear') drawBall(ctx, { ...c, ink: '#000' }, L, 1.5 + 0.05 * age, 0.5 - 0.04 * age, 1.1 / (1 + 2.2 * age) - 0.12); if (S !== 'tear') drawTrack(ctx, c, L, this.track); }
    else this.lines(ctx);
    this.track = track;
    if (leaving) { if (this.was !== 'rabbit' || !this.rab) drawBall(ctx, c, L, ...START, ease(1 + t / 0.3)); }
    else if ((S === 'three' && t >= TURN) || (S === 'hole' && t < 1.7)) { this.trails.forEach((tr) => drawTrack(ctx, c, L, tr, { life: 150, a: 0.75, col: c.grey })); if (this.three) for (const p of this.three) drawBall(ctx, c, L, ...p); }
    else if (S !== 'hole' && !(S === 'rabbit' && this.rab) && !(S === 'tear' && this.stars)) drawBall(ctx, c, L, this.ball.x, this.ball.y);
    if (this.rab) { const top = this.leapH - L.h; drawLeaping(G, this.rab, L.s, (x, y) => { const [a, b] = at(L, x, y); return [a, b + top]; }, S === 'rabbit' && t >= 0 ? back((t - this.born) / 0.35) : 1, L.w); }
    if (S === 'boxes' && t > TURN) this.glitch(ctx, t);
  }
  // The picture itself fails: rows slip sideways.
  glitch(ctx, t) {
    const cv = this.stage.canvas, q = cv.width / this.L.w, beat = Math.floor(t * 9); if (reducedMotion()) return;
    for (let i = 0; i < 9; i++) { const r = (k) => { const v = Math.sin(beat * 12.9 + i * 78.2 + k * 37.7) * 43758.5; return v - Math.floor(v); }; if (r(0) < 0.45) continue; const y = r(1) * this.L.h, h = 3 + r(2) * 26, dx = (r(3) - 0.5) * 70; ctx.clearRect(0, y, this.L.w, h); ctx.drawImage(cv, 0, y * q, cv.width, h * q, dx, y, this.L.w, h); if (r(4) > 0.72) { ctx.fillStyle = ['#0ff', '#f0f', '#ff0'][i % 3]; ctx.globalAlpha = 0.7; ctx.fillRect(r(5) * this.L.w, y, 30 + r(6) * 60, h * 0.4); ctx.globalAlpha = 1; } }
  }
}

// The reset that works is outside the figure, in the margin note: anything with the class .demon-reset.
const outside = (e) => {
  const a = e.target.closest?.('.demon-reset'); if (!a || (e.type === 'keydown' && e.key !== 'Enter' && e.key !== ' ')) return;
  e.preventDefault(); lift(); document.querySelectorAll('ul-demons-table').forEach((w) => w._mounted && !w._failed && w.reset());
};
document.addEventListener('click', outside); document.addEventListener('keydown', outside);
for (const a of document.querySelectorAll('.demon-reset')) { a.tabIndex = 0; a.setAttribute('role', 'button'); }

define('ul-demons-table', DemonsTable);
