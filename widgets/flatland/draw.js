// Flatland: drawing. Canvas 2D, CSS pixels. Above, the Flatlander's view (a line); below, the ground.
const TAU = 2 * Math.PI;
const rgb = (hex) => { const n = parseInt(hex.replace('#', '').slice(0, 6), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const alpha = (hex, a) => `rgba(${rgb(hex).join(',')},${a})`;
const mix = (a, b, t) => { const p = rgb(a), q = rgb(b); return `rgb(${p.map((v, i) => Math.round(v + (q[i] - v) * t)).join(',')})`; };
const italic = (ctx, px) => { ctx.font = `italic ${px}px "EB Garamond", serif`; };

export const PATCH = 1.6;    // radius of the hidden patch (nothing pokes out: tested)

// Where things go: the eye's strip on top, the ground below.
export function layout(w, h) {
  const top = Math.round(Math.max(74, h * 0.25)), gh = h - top;
  return { w, h, top, line: top * 0.62, cx: w / 2, cy: top + gh / 2, gh, U: gh / 8.4, fs: Math.max(14, Math.min(17, w / 40)) };
}

// The view from inside: a line. The nearest edge is darkest; edges fade with distance.
export function drawEye(ctx, c, G, view, word) {
  const { w, line, fs } = G, n = view.length, near = Math.min(...view), H = 11;
  ctx.save();
  italic(ctx, fs); ctx.fillStyle = c.grey; ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.fillText(word, 0, 2);
  ctx.strokeStyle = c.rule; ctx.lineWidth = c.line * 0.7; ctx.beginPath(); ctx.moveTo(0, line); ctx.lineTo(w, line); ctx.stroke();
  const dx = w / n;
  for (let i = 0; i < n; i++) {
    if (view[i] === Infinity) continue;
    ctx.fillStyle = mix(c.ink, c.paper, Math.min(0.84, (view[i] - near) / 1.1 * 0.84));
    ctx.fillRect(i * dx, line - H / 2, dx + 0.6, H);
  }
  ctx.restore();
}

// The camera over the ground: straight down (el = 90°) in play; it can be lowered after the reveal.
export function camera(G, yaw = 0, el = Math.PI / 2, zoom = 1) {
  const [cy, sy, ce, se] = [Math.cos(yaw), Math.sin(yaw), Math.cos(el), Math.sin(el)];
  return {
    at: ([x, y, z = 0]) => { const X = x * cy - y * sy, Y = x * sy + y * cy; return [G.cx + X * G.U * zoom, G.cy + (Y * se - z * ce) * G.U * zoom]; },
    deep: ([x, y, z]) => (x * sy + y * cy) * ce + z * se,   // larger = nearer the camera
  };
}
const path = (ctx, cam, loop) => { loop.forEach((p, i) => ctx[i ? 'lineTo' : 'moveTo'](...cam.at(p))); ctx.closePath(); };

// The ground: compass, footprints, the walker and what it can see.
export function drawGround(ctx, c, G, cam, { eye, trail, half, flat = 1 }) {
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (flat > 0) {
    ctx.globalAlpha = flat; ctx.fillStyle = c.grey; italic(ctx, G.fs); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const d = 3.95, dx = Math.min(G.w / 2 / G.U - 0.35, 5.2);
    for (const [t, x, y] of [['N', 0, -d], ['S', 0, d], ['E', dx, 0], ['W', -dx, 0]]) ctx.fillText(t, ...cam.at([x, y]));
    const D = Math.hypot(...eye), hx = -eye[0] / D, hy = -eye[1] / D, k = D + PATCH;
    ctx.strokeStyle = c.rule; ctx.lineWidth = c.line * 0.7; ctx.beginPath();
    for (const s of [-1, 1]) { ctx.moveTo(...cam.at(eye)); ctx.lineTo(...cam.at([eye[0] + k * (hx - s * half * hy), eye[1] + k * (hy + s * half * hx)])); }
    ctx.stroke(); ctx.globalAlpha = 1;
  }
  ctx.fillStyle = alpha(c.accent, c.trail * 0.8);
  for (const p of trail) { ctx.beginPath(); ctx.arc(...cam.at(p), 1.5, 0, TAU); ctx.fill(); }
  ctx.fillStyle = c.accent; ctx.beginPath(); ctx.arc(...cam.at(eye), c.bob, 0, TAU); ctx.fill();
  ctx.restore();
}
// What the walker cannot see from where it stands: the hidden patch.
export function drawPatch(ctx, c, G, a) {
  if (a <= 0) return;
  const r = PATCH * G.U;
  ctx.save(); ctx.globalAlpha = a;
  ctx.beginPath(); ctx.arc(G.cx, G.cy, r, 0, TAU);
  ctx.fillStyle = mix(c.paper, c.ghost, 0.28); ctx.fill();
  ctx.setLineDash([5, 5]); ctx.strokeStyle = c.ghost; ctx.lineWidth = c.line * 0.8; ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = c.grey; italic(ctx, r * 0.9); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('?', G.cx, G.cy + r * 0.05);
  ctx.restore();
}
export function drawLoops(ctx, c, cam, loops, a = 1, stroke = c.ink) {
  ctx.save(); ctx.globalAlpha = a; ctx.beginPath(); for (const L of loops) path(ctx, cam, L);
  ctx.fillStyle = alpha(c.ink, 0.07); ctx.fill('evenodd');
  ctx.strokeStyle = stroke; ctx.lineWidth = c.line * (stroke === c.ink ? 1 : 1.5); ctx.lineJoin = 'round'; ctx.stroke(); ctx.restore();
}

// ----- the solid, seen from above the sheet: the part below, the sheet, the cut, the part above
function meshInfo(s) {   // face normals, and for each face the edges it draws (creases always; smooth edges as outline)
  if (s.info) return s.info;
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], N = [], E = new Map();
  s.f.forEach((t, i) => {
    const [a, b, d] = t.map((k) => s.v[k]), u = sub(b, a), v = sub(d, a);
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n);
    N.push(l > 1e-9 ? n.map((x) => x / l) : null);
    for (let e = 0; e < 3; e++) { const p = t[e], q = t[(e + 1) % 3], k = p < q ? `${p},${q}` : `${q},${p}`; (E.get(k) ?? E.set(k, []).get(k)).push(i); }
  });
  return (s.info = { N, E });
}
const clip = (P, side) => {   // keep the part of a polygon with side·z ≥ 0
  const out = [];
  P.forEach((a, i) => {
    const b = P[(i + 1) % P.length], A = a[2] * side >= 0, B = b[2] * side >= 0;
    if (A) out.push(a);
    if (A !== B) { const t = a[2] / (a[2] - b[2]); out.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1]), 0]); }
  });
  return out;
};
function drawHalf(ctx, c, cam, s, dz, side) {
  const { N, E } = meshInfo(s), V = s.v.map(([x, y, z]) => [x, y, z + dz]), front = N.map((n) => n && cam.deep(n) > 0);
  const lines = new Map();
  for (const [k, fs] of E) {
    const [i, j] = fs, a = N[i], b = j === undefined ? null : N[j];
    if (!a || (j !== undefined && !b)) continue;   // a flat sliver at a pole has no side to outline
    const crease = b && a[0] * b[0] + a[1] * b[1] + a[2] * b[2] < 0.8;
    const owner = front[i] ? i : front[j] ? j : -1;
    if (owner >= 0 && (crease || front[i] !== front[j])) (lines.get(owner) ?? lines.set(owner, []).get(owner)).push(k.split(',').map((q) => V[q]));
  }
  const faces = [];
  s.f.forEach((t, i) => { if (front[i]) { const P = clip(t.map((k) => V[k]), side); if (P.length > 2) faces.push([i, P, P.reduce((m, p) => m + cam.deep(p), 0) / P.length]); } });
  faces.sort((a, b) => a[2] - b[2]);
  ctx.lineJoin = ctx.lineCap = 'round';
  for (const [i, P] of faces) {
    const light = Math.max(0, N[i][0] * -0.35 + N[i][1] * 0.35 + N[i][2] * 0.87);
    const tone = mix(c.paper, c.ink, 0.05 + 0.2 * (1 - light));
    ctx.beginPath(); path(ctx, cam, P); ctx.fillStyle = ctx.strokeStyle = tone; ctx.lineWidth = 0.7; ctx.fill(); ctx.stroke();
    for (const L of lines.get(i) ?? []) { const Q = clip(L, side); if (Q.length > 1) { ctx.beginPath(); ctx.moveTo(...cam.at(Q[0])); ctx.lineTo(...cam.at(Q[1])); ctx.strokeStyle = c.ink; ctx.lineWidth = c.line * 0.8; ctx.stroke(); } }
  }
}
export function drawSolid(ctx, c, cam, solid, dz, loops, a) {
  const R = 3.3, sheet = [[-R, -R], [R, -R], [R, R], [-R, R]];
  ctx.save(); ctx.globalAlpha = a; drawHalf(ctx, c, cam, solid, dz, -1);
  ctx.beginPath(); path(ctx, cam, sheet); ctx.fillStyle = alpha(c.paper, 0.72); ctx.fill(); ctx.strokeStyle = c.ghost; ctx.lineWidth = c.line * 0.8; ctx.stroke();
  ctx.restore();
  return () => { ctx.save(); ctx.globalAlpha = a; drawLoops(ctx, c, cam, loops, a, c.accent); drawHalf(ctx, c, cam, solid, dz, 1); ctx.restore(); };
}
export function drawHint(ctx, c, G, text, x, y, align = 'left') {
  ctx.save(); italic(ctx, G.fs + 1); ctx.fillStyle = c.accent; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillText(text, x, y); ctx.restore();
}
