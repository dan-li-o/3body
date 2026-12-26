// A lamp flashes in the middle of a moving train car (Einstein 1905, the draft's Ch2 "Whose Now?").
// Pure math, no drawing. Units: half the car's length, as measured in the car, is 1; light goes 1 per unit of time.
// v is the train's speed as a share of the speed of light, 0 ≤ v < 1. The flash is at place 0, time 0 for both.
export const gamma = (v) => 1 / Math.sqrt(1 - v * v);
// From the platform the car is a little shorter along the track: half its length is 1/gamma.
export const half = (v) => 1 / gamma(v);
// When the light reaches the back and the front wall: by her clocks (in the car) and by yours (on the platform).
export function arrivals(v) { const h = half(v); return { hers: { back: 1, front: 1 }, yours: { back: h / (1 + v), front: h / (1 - v) } }; }
export const gap = (v) => { const a = arrivals(v).yours; return a.front - a.back; };
// The same event told by the other observer: from the car (x, t) to the platform.
export const toPlatform = (v, x, t) => [gamma(v) * (x + v * t), gamma(v) * (t + v * x)];
// Where things are on the platform at time t: the middle of the car and its walls.
export const car = (v, t) => ({ mid: v * t, back: v * t - half(v), front: v * t + half(v) });
