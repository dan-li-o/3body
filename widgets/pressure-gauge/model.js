// The Pressure Gauge: the state behind the figure and its poster. No DOM, no drawing.
// Molecules (../engines/gas.js) knock on a piston held by a spring. The reading is the push per
// molecule; the drawn piston has a little inertia, and remembers where it has been lately.
import { createGas, addBall, step, statImpulse, Dial, MEAN } from '../engines/gas.js';
export const FEW = 3, MANY = 10000;    // the ends of the slider
export const SIM = 400;                // simulated one by one (and drawn); the rest by the tested statistical model
export const YMAX = MEAN * 2.4;        // the right end of the piston's sleeve
export const LATELY = 4;               // seconds of the piston's past that make the shade
export const countAt = (v) => Math.round(FEW * (MANY / FEW) ** (v / 100));   // slider 0..100 → molecules, in even ratios

export class Gauge {
  constructor(random, n = FEW) { this.random = random; this.g = createGas({ cap: SIM }); this.dial = new Dial(); this.t = 0; this.disp = MEAN; this.vel = 0; this.past = []; this.set(n); }
  set(n) {
    this.N = n; const k = Math.min(n, SIM);
    while (this.g.n < k) addBall(this.g, this.random);
    this.g.n = k; this.past = []; this.dial.reset(); this.dial.n = n; this.dial.rate = n * MEAN;   // start from the average: no jump that only the slider made
  }
  advance(dt) {
    this.t += dt;
    const v = Math.min(YMAX, this.dial.update(step(this.g, dt, this.random) + statImpulse(this.N - this.g.n, dt, this.random), dt, this.N));
    const w = 2 * Math.PI * 4, z = 0.45, sub = 4, h = dt / sub;
    for (let i = 0; i < sub; i++) { this.vel += (w * w * (v - this.disp) - 2 * z * w * this.vel) * h; this.disp += this.vel * h; }
    this.past.push(this.t, this.f); while (this.t - this.past[0] > LATELY) this.past.splice(0, 2);
  }
  get f() { return Math.max(0, Math.min(1, this.disp / YMAX)); }   // 0..1 along the sleeve
  range() { let lo = this.f, hi = this.f; for (let i = 1; i < this.past.length; i += 2) { lo = Math.min(lo, this.past[i]); hi = Math.max(hi, this.past[i]); } return [lo, hi]; }
}
