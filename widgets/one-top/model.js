// One Top, One Mirror: which way a top spins, and which end its electrons leave by. No DOM, no drawing.
// Axes: X right, Y toward the reader, Z up. A top's axis lies in the picture plane, `turn` radians from
// upright. A point on its ring sits at angle p from the ring's own right-hand side, toward the reader.
//   hand +1: counterclockwise seen from the axis's end (our top); -1: clockwise (its mirror image).
//   The electrons leave by the end opposite the axis: for our top, that is opposite the spin, as Wu found.
export const VIEW = 0.42;   // how far above the tops the reader's eye is (radians)
export const ring = (p, turn) => [Math.cos(p) * Math.cos(turn), Math.sin(p), -Math.cos(p) * Math.sin(turn)];
export const project = ([x, y, z]) => ({ x, y: -z * Math.cos(VIEW) + y * Math.sin(VIEW), near: y * Math.cos(VIEW) + z * Math.sin(VIEW) });
export const phaseAt = (t, hand, speed = 2.2) => -hand * speed * t;
export const mirror = ([x, y, z]) => [-x, y, z];          // the mirror stands beside the top, parallel to its axis
export const exit = (turn) => [-Math.sin(turn), 0, -Math.cos(turn)];   // the end the electrons favor
// +1 if the near side of the ring moves right (counterclockwise from above), -1 if left
export const seen = (hand, turn) => { const h = 1e-4, d = -hand * h, a = Math.PI / 2; return Math.sign(ring(a + d, turn)[0] - ring(a, turn)[0]); };
