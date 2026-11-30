// <ul-three-suns>  Welcome page. "Make a world that can survive."
// Our Sun and Earth, and a civilization on its way. The reader adds a second
// sun, then a third; Earth must stay between 0 and 40 °C for four years for
// its civilization to reach space. Close together or far apart, never in
// between: the reader rediscovers Alpha Centauri.
// Spec: ./spec.md. Engine: ../engines/world.js (every claim tested in
// tests/engines/world.test.mjs).
import { ULWidget, define, el, useStyles, rng } from '../core/core.js';
import { button, row, StatusLine } from '../core/controls.js';
import { createStage } from '../core/stage.js';
import * as W from '../engines/world.js';
import { skyView, drawSky, VIEW } from './draw.js';
import { makeCard } from './card.js';

useStyles(new URL('./three-suns.css', import.meta.url));

const YEAR_SECONDS = 3.3;            // one Earth year on screen
const STAR_LIFE = 8, EARTH_LIFE = 4; // years a trail lasts before it has faded out
const SITE = 'https://dan-li-o.github.io/3body/#three-suns';
const CAM_RATE = 0.8;                // per second: how fast the camera settles on the centre of mass

class ThreeSuns extends ULWidget {
  // status messages (at most 80 characters each; tests/widgets/strings.test.mjs)
  static status = ['calm', 'added', 'shown', 'merged', 'burned', 'froze', 'engulfed', 'flung', 'wonNear', 'wonFar', 'won3', 'won3merged'];
  static buttons = ['works', 'share', 'copy', 'reset'];
  static strings = { en: {
    invite1: 'Our Sun, our Earth, and a civilization on its way. Tap the sky to add a second sun. Can the civilization survive?',
    invite2: 'Your second sun stays. Tap to add a third. Can a new civilization survive?',
    label: 'Animated diagram: the Sun, Earth and the suns you add, moving under gravity, with fading trails. Tap to add a sun; press Enter for a random spot.',
    calm: 'Calm. Earth stays between 0 and 40 °C.',
    added: 'A new sun. Watch Earth’s temperature.',
    shown: 'One that works. Watch Earth’s temperature.',
    merged: 'Two suns touched and merged into one. The new star is far brighter.',
    burned: 'Civilization #{n} burned in the {age} Age. Tap to try again.',
    froze: 'Civilization #{n} froze in the {age} Age. Tap to try again.',
    engulfed: 'Civilization #{n} ended in the {age} Age: Earth fell into a sun.',
    flung: 'Civilization #{n} ended in the {age} Age: Earth was flung into the dark.',
    wonNear: 'Civilization #{n} reached space. Up close, the two suns act as one.',
    wonFar: 'Civilization #{n} reached space. The far sun barely bends Earth’s orbit.',
    won3: 'Civilization #{n} reached space, under three suns.',
    won3merged: 'Civilization #{n} reached space, under its merged suns.',
    temp: 'Earth', ageLine: 'Civilization #{n} · {age} Age',
    dykMerged: 'Stars really do merge. In 2008 astronomers watched V1309 Scorpii, a pair of stars, become one in a bright outburst.',
    dykEngulfed: 'In 2020 astronomers caught a star swallowing a planet (ZTF SLRN-2020). Our own Sun is expected to do something similar in about 5 billion years.',
    dykZone: 'A second sun anywhere from about Mercury’s orbit to just past the asteroid belt would end us. Any closer or farther, and we would be fine.',
    dykHier: 'The universe has already played this game. Most triple stars we see are a tight pair with a distant third; crowded trios tend not to last.',
    dykFlung: 'Planets drifting alone between the stars are real. Astronomers have found many of these rogue planets, and some were probably thrown out of their home systems.',
    dykNear: 'Our nearest stars, Alpha Centauri A and B, are a pair like this. They circle each other about every 80 years.',
    dykFar: 'Proxima Centauri circles its two partners from so far away that one lap takes about 550,000 years.',
    dyk: 'Did you know?',
    closePair: 'Congratulations: you have reinvented Alpha Centauri, our nearest stars. Two suns in a tight pair, a third far out. Close together or far apart, never in between: most triple stars that last are built this way.',
    closeWide: 'Congratulations: two distant suns that keep out of each other’s way. Most triple stars that last are built differently: a tight pair with a distant third, like our neighbours in Alpha Centauri.',
    closeClose: 'Congratulations: three suns huddled together, with Earth circling them all. Most triple stars that last are a tight pair with a distant third, like our neighbours in Alpha Centauri.',
    closeMerged: 'Congratulations: your suns merged, and Earth still made it. Most triple stars that last are a tight pair with a distant third, like our neighbours in Alpha Centauri.',
    works: 'One that works', share: 'Share your sky', copy: 'Copy text', reset: 'Start over', copied: 'Copied',
    cardLine: 'My civilization reached space under three suns,', cardAsk: 'after {n} {tries}. Can yours?',
    try1: 'try', tries: 'tries', cardFoot: 'Unlawful Laws · dan-li-o.github.io/3body',
    cardNote: 'Press and hold the picture to save or share it.',
    shareText: 'My civilization reached space under three suns, after {n} {tries}. Can yours?',
  } };

  f(key, vars = {}) { return this.t(key).replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? ''); }

  mount() {
    this.random = rng(this.num('seed', Date.now() % 1e9));
    this.invite = el('p', { className: 'ul-invite' });
    this.stage = createStage(document.createDocumentFragment(), { aspect: '4 / 3', phoneAspect: '1 / 1', label: this.t('label'), focusable: true });
    this.readout = el('div', { className: 'ul-readout three-suns-readout' });
    const t = el('span', { textContent: `${this.t('temp')} ` }, this.readout);
    this.tempEl = el('b', {}, t);
    this.ageEl = el('span', {}, this.readout);
    this.status = new StatusLine({ gap: 0, hold: 0 });
    this.status.reserve(this.constructor.status.map((k) => this.f(k, { n: 88, age: 'Industrial' })));
    this.btn = {
      works: button(this.t('works'), () => this.showOne(), { hidden: true }),
      share: button(this.t('share'), () => this.share(), { hidden: true }),
      reset: button(this.t('reset'), () => this.startOver(), { kind: 'quiet' }),
    };
    this.dyk = el('p', { className: 'three-suns-dyk' });
    this.dyk.setAttribute('aria-live', 'polite');
    this.closing = el('p', { className: 'ul-closing' }); this.closing.hidden = true;
    this.card = el('div', { className: 'three-suns-card' }); this.card.hidden = true;
    this.cardImg = el('img', { alt: '' }, this.card);
    el('p', { className: 'three-suns-cardnote', textContent: this.t('cardNote') }, this.card);
    this.copyBtn = button(this.t('copy'), () => this.copyText(), { kind: 'quiet', labels: [this.t('copied')] });
    this.card.append(row(this.copyBtn));
    const b = this.btn;
    this.replaceChildren(this.invite, this.stage.box, this.readout, this.status.el, row(b.works, b.share, b.reset), this.dyk, this.closing, this.card);
    this.bindInput();
    this.retune();
    this.startOver();
    this.autoplay();
  }

  // ----- hooks
  resize() { this.stage.fit(); this.draw(); }
  retune() { this.c = this.colors(); this.draw(); }
  frame(dt) {
    if (!this.run) return;
    // The camera glides to the centre of mass (the point everything orbits), so a
    // new sun appears exactly where it was tapped and the sky then settles.
    const c = W.centerOfMass(this.run.w.S), k = Math.min(1, dt * CAM_RATE);
    this.cam.x += (c.x - this.cam.x) * k; this.cam.y += (c.y - this.cam.y) * k;
    const years = dt / YEAR_SECONDS, steps = Math.max(1, Math.round(years / W.FRAME));
    for (let i = 0; i < steps; i++) {
      const was = this.run.outcome;
      const ev = W.stepRun(this.run, years / steps);
      if (this.live && ev.includes('merged') && !this.run.outcome) this.status.set(this.t('merged'), 0);
      if (this.live && !was && this.run.outcome) this.decide();
    }
    this.recordTrails();
    this.updateReadout();
    this.draw();
  }

  // ----- the game
  // round 1: add a second sun; round 2: add a third; round 3: done.
  startOver() {
    this.round = 1; this.civ = 1; this.kept = []; this.shown = 0; this.mine = null; this.run = null; this.cam = null;
    this.closing.hidden = true; this.card.hidden = true; this.dyk.textContent = '';
    this.btn.works.hidden = true; this.btn.share.hidden = true;
    this.invite.textContent = this.t('invite1');
    this.load([W.sun()], false);
    this.status.set(this.t('calm'), 0);
  }
  // A new world is built around the Sun at the origin, then shifted so the Sun
  // starts where it was on screen: nothing jumps but Earth, which starts anew.
  load(stars, live) {
    const prev = this.run?.w.S.find((q) => q.id === 'sun');
    this.run = W.startRun(stars); this.live = live;
    if (prev) for (const b of [...this.run.w.S, this.run.w.E]) { b.x += prev.x; b.y += prev.y; }
    if (!this.cam) { const c = W.centerOfMass(this.run.w.S); this.cam = { x: c.x, y: c.y }; }
    this.trails = new Map(); this.updateReadout(); this.draw();
  }
  place(x, y, shown = false) {
    if (this.round > 2) return;
    this.placed = [x, y]; this.mine = 'new';
    this.load([W.sun(), ...this.kept.map((p) => W.added(...p, 'kept')), W.added(x, y, 'new')], true);
    this.status.set(this.t(shown ? 'shown' : 'added'), 0);
    this.dyk.textContent = ''; this.card.hidden = true;
    if (!this.playing) this.play();
  }
  showOne() {
    const [x, y] = this.round === 1 ? W.solution(1, this.shown++) : W.solution(2, 0, this.kept[0]);
    this.place(x, y, true);
  }
  randomSpot() { const a = this.random() * 2 * Math.PI, r = VIEW * this.random() ** 1.2; this.place(r * Math.cos(a), r * Math.sin(a)); }

  decide() {
    const run = this.run, n = this.civ++, vars = { n, age: W.age(run) };
    this.live = false;
    if (run.outcome !== 'won') {
      this.status.set(this.f(run.outcome, vars), 0);
      const d = Math.hypot(...this.placed);
      const fact = run.outcome === 'engulfed' ? 'dykEngulfed' : run.merges ? 'dykMerged' : run.outcome === 'flung' ? 'dykFlung'
        : this.round === 1 && d > W.DEAD_ZONE[0] && d < W.DEAD_ZONE[1] ? 'dykZone' : 'dykHier';
      this.setFact(fact);
      this.btn.works.hidden = false;
      return;
    }
    this.btn.works.hidden = true;
    if (this.round === 1) {
      const near = Math.hypot(...this.placed) < 1;
      this.status.set(this.f(near ? 'wonNear' : 'wonFar', vars), 0);
      this.setFact(near ? 'dykNear' : 'dykFar');
      this.kept = [this.placed]; this.round = 2; this.mine = null;   // ink now; its id stays, so its trail carries on
      this.invite.textContent = this.t('invite2');
      return;
    }
    this.round = 3; this.tries = n; this.mine = null;
    this.status.set(this.f(run.merges ? 'won3merged' : 'won3', vars), 0);
    this.dyk.textContent = '';
    const kind = run.merges ? 'closeMerged' : { pair: 'closePair', wide: 'closeWide', close: 'closeClose' }[W.shape([this.kept[0], this.placed])];
    this.closing.textContent = this.t(kind); this.closing.hidden = false;
    this.btn.share.hidden = false;
  }
  setFact(key) {
    this.dyk.replaceChildren(el('b', { textContent: `${this.t('dyk')} ` }), document.createTextNode(this.t(key)));
  }

  // ----- sharing: the reader's own sky as a picture, with a line and the link
  shareText() { return this.f('shareText', { n: this.tries, tries: this.tries === 1 ? this.t('try1') : this.t('tries') }); }
  async share() {
    const canvas = makeCard(this.sky(), this.c, {
      line: this.t('cardLine'),
      ask: this.f('cardAsk', { n: this.tries, tries: this.tries === 1 ? this.t('try1') : this.t('tries') }), foot: this.t('cardFoot'), starLife: STAR_LIFE, earthLife: EARTH_LIFE,
    });
    const text = this.shareText();
    try {
      const blob = await new Promise((ok) => canvas.toBlob(ok, 'image/png'));
      const file = new File([blob], 'my-three-suns.png', { type: 'image/png' });
      if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], text, url: SITE }); return; }
    } catch (e) { if (e?.name === 'AbortError') return; }
    this.cardImg.src = canvas.toDataURL('image/png');
    this.cardImg.alt = `${text} ${this.t('cardFoot')}`;
    this.card.hidden = false;
    this.card.scrollIntoView?.({ behavior: 'smooth', block: 'nearest' });
  }
  async copyText() {
    try { await navigator.clipboard.writeText(`${this.shareText()} ${SITE}`); this.copyBtn.label = this.t('copied'); }
    catch { this.copyBtn.label = this.t('copy'); }
    setTimeout(() => { this.copyBtn.label = this.t('copy'); }, 1800);
  }

  // ----- input: a tap adds a sun where it lands (the page still scrolls)
  bindInput() {
    const cv = this.stage.canvas;
    cv.addEventListener('click', (e) => {
      const r = cv.getBoundingClientRect(), p = this.view().world(e.clientX - r.left, e.clientY - r.top);
      // The view is centred on the centre of mass; a new world is built around the Sun.
      const s = this.run.w.S.find((q) => q.id === 'sun') ?? this.run.w.S[0];
      let x = p.x - s.x, y = p.y - s.y;
      const d = Math.hypot(x, y); if (d < 0.05) { x = d ? x * 0.05 / d : 0.05; y = d ? y * 0.05 / d : 0; }
      this.place(x, y);
    });
    cv.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); this.randomSpot(); } });
  }

  // ----- trails, readout, drawing
  recordTrails() {
    const now = this.run.time, { S, E } = this.run.w;
    const push = (key, x, y, life) => {
      let tr = this.trails.get(key); if (!tr) this.trails.set(key, tr = []);
      tr.push(x, y, now);
      let k = 0; while (k < tr.length && now - tr[k + 2] > life) k += 3;
      if (k) tr.splice(0, k);
    };
    for (const s of S) push(s.id, s.x, s.y, STAR_LIFE);
    if (!E.gone) push('E', E.x, E.y, EARTH_LIFE);
    for (const key of this.trails.keys()) if (key !== 'E' && !S.some((s) => s.id === key)) this.trails.delete(key);
  }
  updateReadout() {
    if (!this.run || !this.tempEl) return;
    const C = this.run.w.E.gone ? NaN : W.earthTemp(this.run.w);
    this.tempEl.textContent = Number.isFinite(C) ? `${Math.round(C)} °C` : '—';
    this.tempEl.classList.toggle('three-suns-warn', !(C >= W.COMFORT[0] && C <= W.COMFORT[1]));
    this.ageEl.textContent = this.live ? this.f('ageLine', { n: this.civ, age: W.age(this.run) }) : '';
  }
  sky() { return { S: this.run.w.S, E: this.run.w.E, trails: this.trails, now: this.run.time, mine: this.mine }; }
  view() { return skyView(this.stage.w / 2, this.stage.h / 2, Math.min(this.stage.w, this.stage.h) / 2 - 14, this.cam.x, this.cam.y); }
  draw() {
    if (!this.stage?.w || !this.run || !this.c) return;
    this.stage.clear();
    drawSky(this.stage.ctx, this.sky(), this.view(), this.c, { starLife: STAR_LIFE, earthLife: EARTH_LIFE });
  }
}

define('ul-three-suns', ThreeSuns);
