// <ul-one-ship>  Ch2 "Diskoland", in the margin beside the note on coordinates.
// One ship, two addresses: (x, y) on a street grid, (r, θ) from a lighthouse. Drag the ship in
// either picture and both follow. The attribute `overlaid` draws both on one
// picture instead (kept in reserve, not used).
// Model: ./model.js (tests/widgets/one-ship.test.mjs).
import { ULWidget, define, el, useStyles } from '../core/core.js';
import { createStage } from '../core/stage.js';
import { START, keep, street, keeper } from './model.js';
import { RATIO, layout, draw } from './draw.js';

useStyles(new URL('../core/margin-figure.css', import.meta.url));

class OneShip extends ULWidget {
  static strings = { en: {
    label: 'The same ship located twice: by how far east and north it is, and by its distance and direction from a lighthouse.',
    ship: 'Ship. Arrow keys move it.', hint: 'drag the ship', street: 'how far east, how far north', keeper: 'how far, and which way',
  } };
  mount() {
    this.over = this.hasAttribute('overlaid'); this.ship = [...START]; this.moved = false;
    const aspect = `1 / ${this.over ? RATIO.overlaid : RATIO.synced}`;
    this.stage = createStage(document.createDocumentFragment(), { aspect, phoneAspect: aspect, label: this.t('label') });
    this.grips = Array.from({ length: this.over ? 1 : 2 }, (_, k) => this.grip(k));
    this.said = el('span', { className: 'visually-hidden' }); this.said.setAttribute('aria-live', 'polite');
    this.said.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)';
    this.stage.box.append(...this.grips, this.said);
    this.replaceChildren(this.stage.box); this.c = this.colors();
  }
  grip(k) {
    const g = el('button', { type: 'button', className: 'os-ship' }); g.setAttribute('aria-label', this.t('ship'));
    g.addEventListener('pointerdown', (e) => { g.setPointerCapture(e.pointerId); const [x, y] = this.at(e, k); this.off = [this.ship[0] - x, this.ship[1] - y]; });
    g.addEventListener('pointermove', (e) => { if (!this.off) return; const [x, y] = this.at(e, k); this.go([x + this.off[0], y + this.off[1]]); });
    const up = () => { if (this.off && this.moved) this.say(); this.off = null; };
    g.addEventListener('pointerup', up); g.addEventListener('pointercancel', up);
    g.addEventListener('keydown', (e) => {
      const d = { ArrowUp: [0, 0.1], ArrowDown: [0, -0.1], ArrowLeft: [-0.1, 0], ArrowRight: [0.1, 0] }[e.key]; if (!d) return;
      e.preventDefault(); this.go([this.ship[0] + d[0], this.ship[1] + d[1]]); this.say();
    });
    return g;
  }
  at(e, k) { const r = this.stage.canvas.getBoundingClientRect(), B = this.G.boxes[k]; return [(e.clientX - r.left - B.x) / this.G.U, (B.y - (e.clientY - r.top)) / this.G.U]; }
  go(p) { this.ship = keep(p, this.G.X, this.G.Y); this.moved = true; this.draw(); }
  say() { this.said.textContent = `${street(this.ship)}. ${keeper(this.ship)}.`; }
  resize() { this.stage.fit(); this.draw(); }
  retune() { this.c = this.colors(); this.draw(); }
  draw() {
    if (!this.c || !this.stage.w) return;
    const { ctx, w } = this.stage, G = (this.G = layout(w, this.over)); this.stage.clear();
    draw(ctx, this.c, G, this.ship, { overlaid: this.over, moved: this.moved, hint: this.moved ? '' : this.t('hint'), words: { street: this.t('street'), keeper: this.t('keeper') } });
    this.grips.forEach((g, k) => { g.style.left = `${G.boxes[k].x + this.ship[0] * G.U}px`; g.style.top = `${G.boxes[k].y - this.ship[1] * G.U}px`; });
  }
}
define('ul-one-ship', OneShip);
