// The rabbit of the fourth strike: the White Rabbit of Lewis Carroll's Alice (1865, public domain), after the clothes in
// John Tenniel's engravings (checked jacket, waistcoat, collar, pocket watch), in our own drawing, as an old cartoon.
// It leaps about the table, somersaults, tips its hat, and looks at its watch, whose hands run backwards.
const TAU = Math.PI * 2, INK = '#1b1020';
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, u) => a + (b - a) * u, smooth = (u) => { u = clamp(u); return u * u * (3 - 2 * u); };

// ----- the rig. Units: 1 = from the feet to the top of the head. Origin between the feet, y up is negative.
// p: { sq (1 = normal height), crouch 0..1, legs (-1 tucked … 1 stretched), ears (lag), hat (lift), hatTip 0..1, arm, arm2, blink, look, hue, t }
export function drawRabbit(ctx, p) {
  const G = ctx.createLinearGradient(-0.2, -1.6, 0.3, 0.05); G.addColorStop(0, '#ffffff'); G.addColorStop(1, '#eceaf4');
  const lw = 0.034; ctx.lineJoin = ctx.lineCap = 'round'; ctx.strokeStyle = INK; ctx.lineWidth = lw;
  const part = (path, fill = G, shade = true) => {
    ctx.fillStyle = fill; ctx.beginPath(); path(); ctx.fill();
    if (shade) { ctx.save(); ctx.beginPath(); path(); ctx.clip(); ctx.beginPath(); ctx.rect(-3, -3, 6, 6); ctx.save(); ctx.translate(-0.05, -0.045); path(); ctx.restore(); ctx.fillStyle = 'rgba(60,45,110,.20)'; ctx.fill('evenodd'); ctx.restore(); }
    ctx.beginPath(); path(); ctx.stroke();
  };
  // tweed: big checks, clipped to the shape
  const tweed = (path, turn = 0) => { part(path, '#c98a3c', false); ctx.save(); ctx.beginPath(); path(); ctx.clip(); ctx.rotate(0.10 + turn); for (const [w, col, o] of [[0.045, 'rgba(112,44,20,.55)', 0], [0.012, 'rgba(255,236,190,.9)', 0.06]]) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); for (let q = -2; q < 2; q += 0.12) { ctx.moveTo(q + o, -2); ctx.lineTo(q + o, 2); ctx.moveTo(-2, q + o); ctx.lineTo(2, q + o); } ctx.stroke(); } ctx.restore(); ctx.strokeStyle = INK; ctx.lineWidth = lw; ctx.beginPath(); path(); ctx.stroke(); };
  const ell = (x, y, rx, ry, a = 0) => () => ctx.ellipse(x, y, rx, ry, a, 0, TAU);
  const limb = (x0, y0, cx, cy, x1, y1, w, fill = G) => { for (const [s, lwz] of [[INK, w + 2 * lw * 0.55], [fill, w - lw * 0.55]]) { ctx.strokeStyle = s; ctx.lineWidth = lwz; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(cx, cy, x1, y1); ctx.stroke(); } ctx.strokeStyle = INK; ctx.lineWidth = lw; };
  const L = p.legs, hip = -0.30 + 0.10 * p.crouch, br = Math.sin(p.t * 5) * 0.006;
  ctx.save(); ctx.scale(1 / Math.sqrt(p.sq), p.sq);
  // feet: together on the ground; tucked under or stretched behind in the air
  const f1 = [0.17 - 0.30 * Math.max(0, L) + 0.05 * Math.min(0, L), -0.05 + 0.10 * Math.max(0, L) + 0.13 * Math.min(0, L)], f2 = [-0.13 - 0.34 * Math.max(0, L), f1[1] + 0.07 * L];
  const foot = (f, a) => part(ell(f[0] + 0.05 * Math.cos(a), f[1] + 0.05 * Math.sin(a), 0.17, 0.068, a));
  const fa = L > 0 ? 0.9 * L : 0;
  limb(-0.07, hip, -0.19, (hip + f2[1]) / 2, f2[0], f2[1], 0.10); foot(f2, fa);
  // tail, far arm
  part(ell(-0.27, hip - 0.05, 0.10, 0.095), '#fff', false);
  const hand = (sx, sy, a, len, front) => { const x = sx + Math.cos(a) * len, y = sy + Math.sin(a) * len, e = front ? 0.10 : -0.08; limb(sx, sy, (sx + x) / 2 + Math.sin(a) * e, (sy + y) / 2 - Math.cos(a) * e, x, y, 0.088, '#c98a3c'); part(ell(x - 0.062 * Math.cos(a), y - 0.062 * Math.sin(a), 0.03, 0.062, a), '#fff', false); part(ell(x, y, 0.078, 0.07, a), '#fff', false); ctx.lineWidth = lw * 0.6; for (const o of [-0.35, 0.35]) { ctx.beginPath(); ctx.moveTo(x + 0.02 * Math.cos(a), y + 0.02 * Math.sin(a) + o * 0.05); ctx.lineTo(x + 0.066 * Math.cos(a + o), y + 0.066 * Math.sin(a + o)); ctx.stroke(); } ctx.lineWidth = lw; };
  const aw = p.arm2, al = 0.27 + 0.34 * smooth(p.hatTip) + 0.17 * smooth(p.watch); hand(0.12, hip - 0.27, aw, al, false);
  // jacket with tails, waistcoat with buttons
  const hy0 = hip; tweed(() => { const y = hy0; ctx.moveTo(-0.02, y - 0.42); ctx.bezierCurveTo(0.17, y - 0.42, 0.27 + br, y - 0.08, 0.215, y + 0.06); ctx.bezierCurveTo(0.12, y + 0.10, 0, y + 0.12, -0.06, y + 0.10); ctx.quadraticCurveTo(-0.17, y + 0.25 - 0.10 * p.crouch, -0.33, y + 0.17 - 0.10 * Math.max(0, L)); ctx.bezierCurveTo(-0.27 - br, y - 0.05, -0.17, y - 0.42, -0.02, y - 0.42); ctx.closePath(); });
  part(() => { const y = hy0; ctx.moveTo(-0.015, y - 0.40); ctx.lineTo(0.12, y - 0.39); ctx.bezierCurveTo(0.21, y - 0.24, 0.245, y - 0.02, 0.205, y + 0.055); ctx.lineTo(0.125, y + 0.115); ctx.lineTo(0.045, y + 0.05); ctx.bezierCurveTo(0.03, y - 0.12, 0.02, y - 0.25, -0.015, y - 0.40); ctx.closePath(); }, '#2f6f8f'); ctx.fillStyle = '#ffd45a'; ctx.lineWidth = lw * 0.5; for (const o of [-0.25, -0.15, -0.05]) { ctx.beginPath(); ctx.arc(0.125 + 0.02 * (o + 0.25) * 5, hy0 + o, 0.017, 0, TAU); ctx.fill(); ctx.stroke(); } ctx.lineWidth = lw;
  limb(0.07, hip + 0.03, 0.20, (hip + f1[1]) / 2, f1[0], f1[1], 0.11); foot(f1, fa);
  // the watch: gold, on a chain, its hands running backwards
  if (p.watch > 0.05) {
    const k = smooth(p.watch), wx = 0.12 + Math.cos(aw) * al + 0.05, wy = hip - 0.27 + Math.sin(aw) * al - 0.13, wr = 0.175 * k;
    ctx.strokeStyle = INK; ctx.lineWidth = lw * 1.3; ctx.beginPath(); ctx.moveTo(0.13, hip - 0.02); ctx.quadraticCurveTo(0.42, hip + 0.16, wx - 0.02, wy + wr); ctx.stroke(); ctx.strokeStyle = '#ffc928'; ctx.lineWidth = lw * 0.6; ctx.setLineDash([0.03, 0.035]); ctx.stroke(); ctx.setLineDash([]); ctx.strokeStyle = INK; ctx.lineWidth = lw;
    part(ell(wx, wy - wr * 1.16, wr * 0.2, wr * 0.2), '#ffc928', false); part(ell(wx, wy, wr, wr), '#ffc928'); part(ell(wx, wy, wr * 0.76, wr * 0.76), '#fff', false);
    ctx.lineWidth = lw * 0.5; for (let i = 0; i < 12; i++) { const a = i * TAU / 12; ctx.beginPath(); ctx.moveTo(wx + Math.cos(a) * wr * 0.6, wy + Math.sin(a) * wr * 0.6); ctx.lineTo(wx + Math.cos(a) * wr * 0.7, wy + Math.sin(a) * wr * 0.7); ctx.stroke(); }
    for (const [v, l, w] of [[-9, 0.56, 0.7], [-2.1, 0.38, 1.1]]) { ctx.lineWidth = lw * w; ctx.beginPath(); ctx.moveTo(wx, wy); ctx.lineTo(wx + Math.cos(p.t * v) * wr * l, wy + Math.sin(p.t * v) * wr * l); ctx.stroke(); } ctx.lineWidth = lw;
    ctx.fillStyle = '#5cc8ff'; for (const i of [0, 1, 2]) { const u = (p.t * 1.6 + i / 3) % 1, a = -2.2 - i * 0.35, d = 0.34 + 0.24 * u; ctx.globalAlpha = 1 - u; ctx.beginPath(); ctx.ellipse(Math.cos(a) * d, hip - 0.56 + Math.sin(a) * d, 0.022, 0.036, a + 1.57, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
  }
  hand(-0.13, hip - 0.25, p.arm, 0.29, true);
  // head, after the collar and its bow
  part(() => { ctx.moveTo(-0.13, hip - 0.33); ctx.lineTo(0.15, hip - 0.33); ctx.lineTo(0.10, hip - 0.42); ctx.lineTo(-0.10, hip - 0.42); ctx.closePath(); }, '#fff', false); part(() => { ctx.moveTo(0.07, hip - 0.325); ctx.lineTo(-0.005, hip - 0.375); ctx.lineTo(-0.005, hip - 0.275); ctx.closePath(); ctx.moveTo(0.07, hip - 0.325); ctx.lineTo(0.15, hip - 0.375); ctx.lineTo(0.15, hip - 0.275); ctx.closePath(); }, '#7a2b6b', false);
  const hy = hip - 0.56, hx = 0.02 + 0.02 * p.look; ctx.save(); ctx.translate(hx, hy); ctx.rotate(-0.06 - 0.10 * L);
  const ear = (x, a, bend, far) => { ctx.save(); ctx.translate(x, -0.19); ctx.rotate(a + p.ears * 0.75); const b = p.ears * 0.24 + bend; const path = (k) => () => { ctx.moveTo(-0.055 * k, 0.03); ctx.bezierCurveTo(-0.15 * k, -0.22, -0.10 * k + b, -0.46, b + 0.01, -0.44 - 0.09 * k); ctx.bezierCurveTo(0.12 * k + b, -0.46, 0.13 * k, -0.20, 0.055 * k, 0.03); ctx.closePath(); }; part(path(1)); ctx.fillStyle = far ? '#d9428f' : '#ff8cc3'; ctx.beginPath(); path(0.48)(); ctx.fill(); ctx.restore(); };
  ear(0.09, 0.30, 0.03, true); ear(-0.10, -0.22, -0.04, false);
  part(() => { ctx.moveTo(0, -0.25); ctx.bezierCurveTo(0.20, -0.25, 0.25, -0.08, 0.27, 0.04); ctx.bezierCurveTo(0.29, 0.20, 0.12, 0.24, 0, 0.235); ctx.bezierCurveTo(-0.14, 0.24, -0.28, 0.18, -0.255, 0.03); ctx.bezierCurveTo(-0.24, -0.10, -0.19, -0.25, 0, -0.25); ctx.closePath(); });
  // eyes: tall, touching, pie-cut
  const ex = 0.045 + 0.03 * p.look, eye = (x, w) => { if (p.blink > 0.6) { ctx.beginPath(); ctx.arc(x, -0.03, w, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); return; } part(ell(x, -0.055, w, 0.115 * (1 - 0.7 * p.blink)), '#fff', false); ctx.fillStyle = INK; const px = x + 0.018 + 0.022 * p.look, py = -0.035; ctx.beginPath(); ctx.moveTo(px, py); ctx.ellipse(px, py, 0.036, 0.062, 0, -0.15, TAU - 0.95); ctx.closePath(); ctx.fill(); };
  eye(ex - 0.075, 0.072); eye(ex + 0.075, 0.064);
  // muzzle, open grin, teeth, nose, whiskers
  const mx = ex + 0.02; ctx.fillStyle = '#8d0f3c'; ctx.beginPath(); ctx.moveTo(mx - 0.11, 0.125); ctx.quadraticCurveTo(mx, 0.34, mx + 0.115, 0.12); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#ff6f9c'; ctx.beginPath(); ctx.ellipse(mx + 0.01, 0.205, 0.05, 0.026, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.lineWidth = lw * 0.6; for (const o of [-0.036, 0.002]) { ctx.beginPath(); ctx.rect(mx + o, 0.125, 0.036, 0.05); ctx.fill(); ctx.stroke(); } ctx.lineWidth = lw;
  part(ell(mx - 0.062, 0.10, 0.078, 0.056), '#fff', false); part(ell(mx + 0.066, 0.098, 0.074, 0.054), '#fff', false);
  part(ell(mx + 0.004, 0.052, 0.042, 0.029), '#ff3d8b', false); ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.beginPath(); ctx.ellipse(mx - 0.008, 0.044, 0.012, 0.007, -0.3, 0, TAU); ctx.fill();
  ctx.lineWidth = lw * 0.45; for (const [s, a] of [[-1, 0.02], [-1, 0.045], [1, 0.02], [1, 0.045]]) { ctx.beginPath(); ctx.moveTo(mx + s * 0.12, 0.07 + a); ctx.lineTo(mx + s * 0.31, 0.03 + a * 2.4 + 0.015 * Math.sin(p.t * 17)); ctx.stroke(); } ctx.lineWidth = lw;
  // the hat: a green bowler, a beat behind the head
  const tip = smooth(p.hatTip); ctx.save(); ctx.translate(mix(0.0, 0.30, tip), -0.215 - p.hat * 0.30 - 0.20 * tip); ctx.rotate(-0.13 + p.hat * 0.35 + 0.75 * tip);
  part(() => { ctx.moveTo(-0.15, 0); ctx.bezierCurveTo(-0.17, -0.22, 0.17, -0.22, 0.15, 0); ctx.closePath(); }, '#4b3a63'); ctx.fillStyle = '#c0392b'; ctx.beginPath(); ctx.moveTo(-0.152, -0.012); ctx.lineTo(0.152, -0.012); ctx.lineTo(0.148, -0.06); ctx.lineTo(-0.148, -0.06); ctx.closePath(); ctx.fill(); ctx.stroke(); part(ell(0, 0.005, 0.225, 0.033), '#4b3a63', false); ctx.restore();
  ctx.restore();
  ctx.restore();
}

// ----- the dance: one leap after another. Places are on the table (2 × 1); the last y is the depth, so lower is nearer and larger.
const SPOTS = [[1.32, 0.84], [0.52, 0.78], [0.98, 0.50], [1.70, 0.88], [1.18, 0.95], [0.28, 0.92], [0.80, 0.60], [1.60, 0.62]];
const CROUCH = 0.16, AIR = 0.62, LAND = 0.15, STOP = 1.75;
export const SAYS = ['I’m late!', 'Oops! I just broke|temporal symmetry!', 'And there goes|my energy…', ''];   // at each stop, in turn; the empty one is the hat.
// The third is Noether's theorem: without the symmetry of time, energy is no longer kept
export function createRabbit(x, y, hop0 = 0) { return { from: [x, y], n: hop0, t: CROUCH, to: SPOTS[hop0 % SPOTS.length], clock: 0, dir: 1, dust: [], leave: false, gone: false }; }
const rests = (n) => n % 2 === 0;    // every second landing it stops: watch, watch, hat
export function stepRabbit(R, dt) {
  R.clock += dt; R.t += dt; R.dust = R.dust.filter((d) => (d.t += dt) < 0.5);
  if (!R.landed && R.t >= CROUCH + AIR) { R.landed = true; if (R.leave === 2) R.gone = true; R.dust.push({ x: R.to[0], y: R.to[1], t: 0 }); }
  const hold = rests(R.n) && !R.leave ? STOP : 0;
  if (R.t >= CROUCH + AIR + LAND + hold) { R.t = 0; R.landed = false; R.from = R.to; R.n++; if (R.leave) { R.leave = 2; R.to = [2.9, 0.9]; } else R.to = SPOTS[R.n % SPOTS.length]; }
}
// Has it said all its lines? (its fifth landing: watch, watch, watch)
export const told = (R) => R.n > 4 || (R.n === 4 && R.t > CROUCH + AIR + LAND + STOP * 0.92);
// Where it is and how it holds itself, now.
export function poseRabbit(R) {
  const u = (R.t - CROUCH) / AIR, air = u > 0 && u < 1, w = clamp(u), [x0, y0] = R.from, [x1, y1] = R.to, dir = x1 < x0 ? -1 : 1;
  const far = Math.hypot(x1 - x0, y1 - y0), h = 0.22 + 0.2 * far, x = mix(x0, x1, w), y = mix(y0, y1, w), up = air ? 4 * h * w * (1 - w) : 0, vy = air ? 1 - 2 * w : 0;
  const after = R.t - CROUCH - AIR, flip = R.n % 4 === 1 && air ? smooth((w - 0.12) / 0.76) * TAU : 0;
  const crouch = R.t < CROUCH ? Math.sin(Math.PI * clamp(R.t / CROUCH)) : after > 0 && after < LAND ? Math.sin(Math.PI * after / LAND) : 0;
  const tipT = rests(R.n) && after > LAND ? clamp((after - LAND) / STOP) : 0, stop = tipT ? clamp(Math.sin(Math.PI * tipT) * 2.6) : 0, say = tipT ? SAYS[(R.n / 2) % SAYS.length] : '', tip = say ? 0 : stop, watch = say ? stop : 0, bob = stop ? 0.025 * Math.sin(R.clock * 14) : 0;
  return { x, y, up, dir: stop ? (x > 1 ? 1 : -1) : dir, say, watch, rot: flip * 1 + (air && !flip ? -0.28 * vy : 0), scale: 0.33 + 0.2 * y,
    pose: { sq: air ? 1 + 0.16 * Math.abs(vy) : 1 - 0.34 * crouch + bob, crouch, legs: air ? (vy > 0 ? vy : 1.5 * vy) * (flip ? -0.9 : 1) : 0, ears: air ? -vy * 1.0 : 0.7 * crouch + 0.08 * Math.sin(R.clock * 9), hat: air ? clamp(-vy * 0.9 + 0.12, 0, 1) : 0.12 * crouch,
      hatTip: tip, watch, arm: watch ? mix(1.9, 2.6 + 0.25 * Math.sin(R.clock * 22), stop) : tip ? 1.9 : air ? mix(2.7, 4.1, w) : 1.9 + 0.25 * Math.sin(R.clock * 9), arm2: watch ? mix(0.9, -0.12, smooth(watch)) : tip ? mix(0.9, -1.12, smooth(tip)) : air ? mix(0.3, -1.1, w) : 0.9 - 0.2 * Math.sin(R.clock * 9), blink: R.clock % 2.3 < 0.12 ? 1 : 0, look: watch ? 1.15 : tip ? 0.2 : 0.8, t: R.clock } };
}
// S: pixels per table unit; at(x, y) → pixels.
export function drawLeaping(ctx, R, S, at, pop = 1, width = 1e9) {
  const q = poseRabbit(R), [px, py] = at(q.x, q.y), s = q.scale * S * pop;
  ctx.save(); ctx.fillStyle = 'rgba(20,10,30,.26)'; ctx.beginPath(); ctx.ellipse(px, py, s * 0.34 * (1 - 0.5 * clamp(q.up)), s * 0.07 * (1 - 0.5 * clamp(q.up)), 0, 0, TAU); ctx.fill(); ctx.restore();
  for (const d of R.dust) { const [a, b] = at(d.x, d.y), k = d.t / 0.5; ctx.save(); ctx.globalAlpha = 1 - k; ctx.fillStyle = '#fff'; ctx.strokeStyle = INK; ctx.lineWidth = Math.max(1, s * 0.018); for (const o of [-1, -0.55, 0.55, 1]) { ctx.beginPath(); ctx.arc(a + o * s * (0.22 + 0.3 * k), b - s * 0.10 * k * (1.4 - Math.abs(o)), s * 0.075 * (1 - 0.5 * k), 0, TAU); ctx.fill(); ctx.stroke(); } ctx.restore(); }
  ctx.save(); ctx.translate(px, py - q.up * S); ctx.scale(s * q.dir, s); if (q.rot) { ctx.translate(0, -0.5); ctx.rotate(q.rot); ctx.translate(0, 0.5); } drawRabbit(ctx, q.pose); ctx.restore();
  if (q.say && q.watch > 0.3) bubble(ctx, q.say.split('|'), px - q.dir * s * 0.34, py - s * 1.22, -q.dir, Math.max(13, S * 0.075), clamp((q.watch - 0.3) / 0.4), width);
}
// A speech balloon whose tail points at (x, y); it opens to the side `d`.
function bubble(ctx, lines, x, y, d, px, k, width) {
  ctx.save(); ctx.font = `italic 700 ${px}px "Comic Relief", "Chalkboard SE", "Comic Sans MS", "Comic Neue", cursive`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const w = Math.max(...lines.map((l) => ctx.measureText(l).width)) + px * 1.7, h = lines.length * px * 1.2 + px * 1.1, cx = Math.min(width - 6 - w / 2, Math.max(6 + w / 2, x + d * (w / 2 + px * 0.9))) - x, cy = -h / 2 + px * 0.2;
  ctx.translate(x, y); ctx.scale(k, k); ctx.lineWidth = Math.max(2, px * 0.14); ctx.lineJoin = 'round'; ctx.strokeStyle = INK; ctx.fillStyle = '#fff';
  const X = cx - w / 2, Y = cy - h / 2, r = h * 0.42, e = d > 0 ? X : X + w; ctx.beginPath(); ctx.roundRect(X, Y, w, h, r); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(e + d * r * 0.9, Y + h - ctx.lineWidth * 0.2); ctx.lineTo(0, px * 1.5); ctx.lineTo(e + d * r * 1.9, Y + h - ctx.lineWidth * 0.2); ctx.fill(); ctx.stroke(); ctx.fillRect(Math.min(e + d * r * 0.98, e + d * r * 1.82), Y + h - ctx.lineWidth * 1.6, r * 0.84, ctx.lineWidth * 2);
  ctx.fillStyle = INK; lines.forEach((l, i) => ctx.fillText(l, cx, cy + (i - (lines.length - 1) / 2) * px * 1.2)); ctx.restore();
}
