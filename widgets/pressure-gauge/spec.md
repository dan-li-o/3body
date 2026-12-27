# The Pressure Gauge (Ch1 "The Lawful Coin", in the margin beside the box of gas): spec as built

Unnumbered margin figure since 2026-12-27. Before that it was Widget 1.3, with its own strip chart: a twin of The Lawful Coin, right after it. The point now takes one slider.

- **Does:** slides from 3 molecules to 10,000 (even ratios).
- **Sees:** the orange piston on its spring; the shade is where it has been in the last 4 seconds. Three molecules: it jerks over a wide range. Thousands: a sliver.
- **The point:** no single hit can be predicted; their sum can. The knocks become a hum.
- **Honesty:** at most 400 molecules are drawn and simulated one by one; the rest are a tested statistical shortcut (`../engines/gas.js`). The piston's motion is exaggerated. Both are said in the footnote.
- Goes still 20 s after the last touch; tap or slide to wake it. Reduced motion: each change shows its result at once.
- Tests: `tests/widgets/pressure-gauge.test.mjs`, `tests/engines/gas.test.mjs`.
