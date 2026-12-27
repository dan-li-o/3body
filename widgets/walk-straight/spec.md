# Walk Straight (Ch2 "The Ground Under Their Feet", Widget 2.2): spec as built

**Built:** 2026-12-23, settled 2026-12-26; the look simplified with the rest of Ch2, 2026-12-27.
**Files:** `walk-straight.js` (element), `draw.js` (shared with the poster), `poster.js`, posters. Engine: `../engines/walk.js`; tests: `tests/engines/walk.test.mjs`.

- **Does:** walks one leg at a time (press the ground; hold to keep going), turns square corners left, then guesses flat or ball. Three random rounds, never all of one kind.
- **Sees:** above, a map that assumes flat ground; below, only the ground nearby, fading out at the limit of sight. After the guess the view pulls back, and a ball can be turned.
- **The point:** the shape of the ground can be found without leaving it: map and ground disagree about home. On the small ball, three legs and three square corners (270 degrees) lead home.
- No angle counter and no second walker: the prose carries the two friends walking north.
