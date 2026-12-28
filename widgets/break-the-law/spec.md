# Try to Break the Law (Ch1 "Many Knobs, One Number", Widget 1.1): spec as built

**The point.** Energy changes form; the total stays the same. Only a push from outside changes it.

- **Does:** presses on the ball and drags the way it should go (longer drag, harder push; a tap is a gentle nudge); switches on **Felt** and **Soft cushions**. Keys: Enter pushes at random.
- **Sees, on top:** the table, as wide as the column. Felt leaves a faint, permanent track; soft cushions dent where the ball hit, deeper for more energy lost.
- **Sees, below:** *its energy, moment by moment* (the last 12 s). Motion is dark; the warmth in felt and cushions, light, grows as motion shrinks. The orange line on top is the total: flat until the next push. While aiming, a dashed mark previews the new total.
- **Honesty:** track, dents and record are all drawn from the engine's own events (`../engines/pool-table.js`; the total is conserved to about 1e-14, tested).
- **History:** until 2026-12-27 the energy was a thin column beside a smaller table: it showed the present moment only, so "unchanged" had to be remembered. The record lets the reader see it.
- Reduced motion: a push waits for Play. The canvas label states motion, felt, cushions and total.
