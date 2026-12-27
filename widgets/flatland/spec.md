# What Passed Through? (Ch2 "The Shooter's Edge", Widget 2.1): spec as built

**Built:** 2026-12-22, settled 2026-12-26; the look simplified with the rest of Ch2, 2026-12-27.
**Files:** `flatland.js` (element), `draw.js` (shared with the poster), `poster.js`, posters. Engine: `../engines/flatland.js`; tests: `tests/engines/flatland.test.mjs`.

- **Does:** slides time to pass a hidden solid through a flat sheet, walks round the hidden patch (press the ground, or arrow keys: north, south, east, west), and names the solid from three choices. Three rounds. After each guess the view drops and can be turned.
- **Sees:** above, the only thing a Flatlander sees: a line, boldest where nearest. Below, the ground with the patch hidden.
- **The point:** from inside, a solid is a shape that changes for no reason you can see; the reader solves it only by thinking of an up that no Flatlander has.
- **Checked by tests:** each clue the answers give (a cone only grows, a ring is two pieces in the middle, nothing pokes out of the patch).
