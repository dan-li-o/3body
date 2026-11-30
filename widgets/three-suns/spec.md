# Make a world that can survive

**Where:** Welcome page, at the top. Unnumbered (the Welcome page is not a chapter).
**Concept and decisions:** Ryan and Dan, 2026-11-26 to 11-29 (recorded in the project's `book/notes/welcome-widget-survive.md`). Replaces *Tame the Trisolaran sky* on the Welcome page (Ryan: "I place a sun, so what?"); that widget stays in the repo for later use.
**Words:** Claude's drafts, in the book's light register; Dan to revise.

## The point
Understanding, shown rather than told. The reader keeps a world alive under extra suns and finds the rule themselves: suns close together or far apart, never in between. Then the click: that is how our nearest stars, Alpha Centauri, are built, and how most triple stars that last are built. Laws such as Kepler's hold where one body dominates and the rest can be ignored (Ch4/Ch5 pick this up; not said on the page).

## What the reader sees and does
- Invitation above: *"Our Sun, our Earth, and a civilization on its way. Tap the sky to add a second sun. Can the civilization survive?"*
- The Sun and Earth on a round orbit, ink on the page (no panel), trails that fade over several years (stars 8 years, Earth 4).
- Readout under the sky: *Earth 15 °C* (turns orange outside 0–40 °C) and *Civilization #n · Stone Age*.
- **Round 1.** A tap adds a second sun (orange: yours) where the finger lands. Earth must stay between 0 and 40 °C for four years (Stone → Bronze → Iron → Industrial → Space Age).
- **Round 2.** After a win the second sun stays (ink) and the invitation asks for a third: *"Your second sun stays. Tap to add a third. Can a new civilization survive?"*
- **One that works** appears after a failed try and plays a tested answer: round 1 alternates a close partner (0.16 AU) and a far one (4.5 AU); round 2 puts the third far if the reader's second is close, and close if it is far.
- **Share your sky** appears after the final win. It makes a 1080 × 1350 picture of the reader's own sky with *"My civilization reached space under three suns, / after n tries. Can yours?"* and the book's address; the phone's share sheet sends it with that text and a link to `dan-li-o.github.io/3body/#three-suns`. Where a browser cannot share files, the picture appears under the widget ("Press and hold the picture to save or share it.") with **Copy text** (line + link).
- **Start over** (quiet) returns to the calm start. Keyboard: Enter or Space on the sky adds a sun at a random spot.
- The camera glides to the system's centre of mass, the point everything orbits; nothing is pinned, and a heavy far sun visibly swings the Sun around.

## Status line (≤ 80 characters; tests/widgets/strings.test.mjs)
| When | Says |
|---|---|
| Start | Calm. Earth stays between 0 and 40 °C. |
| A sun added / shown | A new sun. Watch Earth's temperature. / One that works. Watch Earth's temperature. |
| Two suns touch | Two suns touched and merged into one. The new star is far brighter. |
| Too hot / too cold for about five weeks | Civilization #n burned / froze in the … Age. Tap to try again. |
| Earth inside a star | Civilization #n ended in the … Age: Earth fell into a sun. |
| Earth unbound and past 8 AU | Civilization #n ended in the … Age: Earth was flung into the dark. |
| Round 1 won, sun close / far | … reached space. Up close, the two suns act as one. / … The far sun barely bends Earth's orbit. |
| Round 2 won | … reached space, under three suns. / … under its merged suns. |

## Did you know? (after every outcome) and the closing
| Outcome | Line | Source |
|---|---|---|
| Suns merged | V1309 Scorpii, a pair of stars, became one in 2008 | Tylenda et al. 2011, A&A 528, A114 (arXiv:1012.0163) |
| Earth swallowed | A star caught swallowing a planet in 2020 (ZTF SLRN-2020); our Sun similar in ~5 billion years | De et al. 2023, Nature 617, 55; NASA/JPL release, 3 May 2023 |
| Round-1 death in the dead zone | A second sun from about Mercury's orbit to just past the asteroid belt would end us | engine test (dead zone ≈ 0.4–3.5 AU); Mercury 0.39 AU, asteroid belt ≈ 2.2–3.3 AU (standard values) |
| Earth flung out | Rogue planets are real; some were probably thrown out of their systems | Miret-Roig et al. 2021, Nature Astronomy (≥ 70 in Upper Scorpius; ESO release eso2120) |
| Other deaths | Most triple stars are a tight pair with a distant third; crowded trios tend not to last | Toonen et al. 2016, ComAC 3, 6 (arXiv:1612.06172) |
| Round 1 won, close | Alpha Centauri A and B circle each other about every 80 years | Pourbaix & Boffin 2016 (79.9 yr); Britannica |
| Round 1 won, far | Proxima circles them; one lap ≈ 550,000 years | Kervella, Thévenin & Lovis 2017, A&A 598, L7 |
| Final win (pair / wide / huddled / merged) | "Congratulations: you have reinvented Alpha Centauri…" or the variant for the shape built | as above; shape from `world.shape()` (tested) |

## Physics (every claim tested in `tests/engines/world.test.mjs`)
- Engine `widgets/engines/world.js`: Newtonian gravity, velocity Verlet with a step that shrinks in close encounters (as `nbody.js`); AU, years, solar masses, G = 4π², so Earth's year is one year. Energy drift over 10 years for a close pair < 10⁻⁶.
- Stars: added suns are 0.5 M☉. Brightness L ≈ M⁴ (0.43–2 M☉; 0.23 M^2.3 below), radius ≈ M^0.8 R☉: textbook main-sequence rules. An added sun gives 1/16 of the Sun's light.
- Earth: a test particle (its mass is 3 × 10⁻⁶ of the Sun's). Temperature from the light it receives, T ∝ light^¼, calibrated to today's 15 °C. Each try imagines an Earth that formed in that system, on a round orbit at 1 AU.
- **Collisions merge, never bounce.** Stars are gas; contact turns the energy of the crash into heat and light (a luminous red nova) and they become one star. Momentum and mass are kept (a real merger sheds a few percent, ignored); kinetic energy is not; the merged star shines by its new mass (1.5 M☉: about 5× the Sun). Earth touching a star is swallowed. Observed: V1309 Sco (2008); ZTF SLRN-2020 (2020).
- Rules: win after 4 years at 0–40 °C; lose after 0.1 year (about five weeks) outside it, on falling into a star, or when unbound beyond 8 AU.
- Tested outcomes (8 directions each): second sun within 0.3 AU or beyond 4 AU always survives; at 0.5–3 AU Earth dies in at least 7 of 8; crowding a close pair can merge two suns and burn Earth; every answer "One that works" can play wins (2 in round 1, 32 round-2 cases).
- Checked by hand (Monte Carlo, 400 random taps): about 65% of taps survive, so the page makes no "rare" claim; survival after 4, 10, 40 and 100 years is nearly the same (65.3% → 64.8%), which is why there is no patience-based difficulty setting.

## Practical
- Square on phones, 4:3 on wide screens; fits one phone screen. A tap adds a sun; dragging still scrolls the page.
- Pauses off-screen and in hidden tabs; starts paused under reduced motion.
- Poster `poster.js` (`npm run posters three-suns`) and the book's social-media preview `assets/social-card.png` (`node tools/social-card.mjs`), both drawn from a real winning run.
- Browser walk-through of every button, tap and message: `node tools/check-three-suns.mjs`.
- Drawing is not to scale: stars and Earth are drawn far larger than life, and distances from the centre are drawn on a square-root scale so 0.15 AU and 5 AU both fit.
