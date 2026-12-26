// <ul-many-parallels>  Ch2 "Diskoland", in the margin beside "Third, triangles".
// Euclid's line, twice: through the orange point, how many straight lines never meet the black one?
// By our ruler, one. By the Diskolanders', a whole fan. Drag the point in either picture.
// Model: ../engines/disko.js (tests/engines/disko.test.mjs, "parallels").
import { ULWidget, define, el, useStyles } from '../core/core.js';
import { createStage } from '../core/stage.js';
import { norm, through, apart } from '../engines/disko.js';
import { RATIO, LINE, START, layout, draw } from './draw.js';

useStyles(new URL('../one-ship/one-ship.css', import.meta.url));   // the margin figures share one stylesheet
const L = through(...LINE, 200);

class ManyParallels extends ULWidget {
  static strings = { en: { label: 'One black line and an orange point, twice. With our ruler, one straight line through the point misses the black line. With the Diskolanders’ ruler, a whole fan of straight lines does.',
    point: 'The orange point. Arrow keys move it.', hint: 'drag', ours: 'our ruler: one line misses', theirs: 'their ruler: all of these miss' } };
  mount() {
    this.p = [...START]; this.moved = false; const aspect = `1 / ${RATIO}`; this.classList.add('ul-margin-figure');
    this.stage = createStage(document.createDocumentFragment(), { aspect, phoneAspect: aspect, label: this.t('label') });
    this.grips = [0, 1].map((k) => this.grip(k)); this.stage.box.append(...this.grips); this.replaceChildren(this.stage.box); this.c = this.colors();
  }
  grip(k) {
    const g = el('button', { type: 'button', className: 'os-ship' }); g.setAttribute('aria-label', this.t('point'));
    const at = (e) => { const r = this.stage.canvas.getBoundingClientRect(), D = this.G.disks[k]; return [(e.clientX - r.left - D.x) / this.G.R, (D.y - (e.clientY - r.top)) / this.G.R]; };
    g.addEventListener('pointerdown', (e) => { g.setPointerCapture(e.pointerId); const z = at(e); this.off = [this.p[0] - z[0], this.p[1] - z[1]]; });
    g.addEventListener('pointermove', (e) => { if (!this.off) return; const z = at(e); this.go([z[0] + this.off[0], z[1] + this.off[1]]); });
    const up = () => { this.off = null; }; g.addEventListener('pointerup', up); g.addEventListener('pointercancel', up);
    g.addEventListener('keydown', (e) => { const d = { ArrowUp: [0, 1], ArrowDown: [0, -1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key]; if (!d) return; e.preventDefault(); this.go(this.p.map((v, i) => v + d[i] * 0.05)); });
    return g;
  }
  go(z) { const d = norm(z), q = d > 0.9 ? z.map((v) => v / d * 0.9) : z; if (Math.abs(q[1] - LINE[0][1]) < 0.06 || Math.min(...L.map((x) => apart(x, q))) < 0.12) return; this.p = q; this.moved = true; this.draw(); }
  resize() { this.stage.fit(); this.draw(); }
  retune() { this.c = this.colors(); this.draw(); }
  draw() {
    if (!this.c || !this.stage.w) return; const { ctx, w } = this.stage, G = (this.G = layout(w)); this.stage.clear();
    draw(ctx, this.c, G, this.p, { hint: this.moved ? '' : this.t('hint'), words: { ours: this.t('ours'), theirs: this.t('theirs') } });
    this.grips.forEach((g, k) => { g.style.left = `${G.disks[k].x + this.p[0] * G.R}px`; g.style.top = `${G.disks[k].y - this.p[1] * G.R}px`; });
  }
}
define('ul-many-parallels', ManyParallels);
