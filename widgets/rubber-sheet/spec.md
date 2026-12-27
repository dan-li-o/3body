# The Rubber Sheet (Ch2 "Out of Nothing", Widget 2.3): spec as built

**Built:** 2026-12-26; the look simplified with the rest of Ch2, 2026-12-27.
**Files:** `rubber-sheet.js` (element), `draw.js` (shared with the poster), `poster.js`, posters. Engine: `../engines/sheet.js`; tests: `tests/engines/sheet.test.mjs`.

- **Does:** stretches one round sheet from saddle through flat to ball (a slider with its two ends named), drags the corners of a triangle on it, turns the sheet.
- **Sees:** the three angles and their sum on a scale from 0 to 540 degrees, live.
- **The point:** one sheet, three geometries: less than 180, exactly 180, more than 180, and close to 180 for any small triangle.
- **The dare:** a triangle with three square corners, which is the walker's triangle from Widget 2.2.
- Every side is the shortest path on the sheet, computed, never drawn by eye.
