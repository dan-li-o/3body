# Widgets for *Unlawful Laws*

Interactive figures for the book. Plain JavaScript (ES modules), no build step,
no runtime dependencies. Plans and decisions live in the widgets project
(`widgets/guideline.md`, `widgets/design.md`); this file is the working manual.

## Layout

```
widgets/
  core/          shared by every widget
    core.js        ULWidget base class + small helpers (el, svg, rng, colors)
    controls.js    button, slider, row, StatusLine
    stage.js       HiDPI canvas with reserved space (no layout shift)
    tokens.css     design tokens + house styles (colours, line, ball, trail)
    tuner.js       live design dials (gallery only)
    strip.js       the strip chart of The Lawful Coin and Wu's Cobalt (instrument on top, record below, one scale)
    labels.js      the words in a picture: name, live number, hint; the shade (same faces and sizes everywhere)
    margin-figure.css  small figures for the margin
  engines/       pure math: no DOM, no drawing, unit-tested
    nbody.js       gravity, bounce, merge, escape tests, figure-eight
    pendulum.js    Ch3 pendulums
    pool-table.js  one ball on a table: felt, cushions, exact energy books
    coins.js       fair coins, the bands (1σ, 2σ), the law of the lever
    gas.js         2D ideal gas, piston on a spring, statistical shortcut, the dial, calibrated bands
  <name>/        one folder per widget
    <name>.js      the custom element <ul-name>
    <name>.css     widget-only styles (rare; prefer tokens)
    draw.js        drawing shared by the widget and its poster (if canvas)
    poster.js      draws the still image; poster-light.png / poster-dark.png
    spec.md        what the reader does, sees, and the point
  gallery/       every widget outside the book; poster renderer
_extensions/widget/   the Quarto shortcode
tests/engines/        engine unit tests (node --test)
tools/                posters.mjs, smoke.mjs (headless browser)
```

## Using a widget in the book

Numbered (chapters), caption in the margin:

```markdown
::: {#wid-coin-flip}
{{< widget coin-flip p=0.5 alt="What the poster shows, in words." >}}
Caption text.
:::
```

Refer to it as `@wid-coin-flip` ("Widget 1.2"). Leave the `:::` block out for
an unnumbered widget, as on the Welcome page. The shortcode puts the poster
inside the tag (shown until the widget starts, and if it fails) and loads the
script once per page. PDF/EPUB get the poster and a link to the live book.

## Adding a widget

1. Write `widgets/<name>/spec.md` from the chapter's `::: {.widget-idea}` block.
2. Put any physics or maths in `widgets/engines/`, with a test in
   `tests/engines/` for **every claim the widget's words make**.
3. Write `<name>.js`: `class X extends ULWidget`, fill in the hooks, and
   `define('ul-<name>', X)`. Strings go in `static strings = { en: {...} }`.
4. Write `poster.js` (`size`, `drawPoster(ctx, colors)`), then `npm run posters <name>`.
5. Add it to `gallery/index.html`, run `npm test` and `npm run smoke`, and check
   the screenshots in `tests/screens/`.

The hooks (all optional): `mount()` build once on first view · `frame(dt)`
advance and draw · `resize(width)` · `retune()` theme or tokens changed ·
`stateChanged()` play/pause changed. Call `this.autoplay()` to start moving
(it stays paused under reduced motion).

## The standard (every widget, before it ships)

Set by *Tame the Trisolaran sky* (Welcome page), 2026-11-19.

**Look** — ink on paper, no panel or box; grey for context; one accent for the
thing the reader must notice (often "yours"); trails and ghosts fade rather
than cut off; colours and weights only from `tokens.css`; controls quiet but
real, 44 px touch areas, visible focus.

**The same everywhere** (settled on the eight Ch2 figures, Dan, 2026-12-27)
(Draw these with `core/labels.js`, so the faces and sizes match.)
- **Name of a picture** ("from outside", "your map"): grey serif italic, at its
  top left. Never orange, black or centred.
- **Live number in a picture** ("41 rulers walked"): small grey sans.
- **Hint** ("drag a corner"): orange serif italic, at the bottom right, unless it
  points at the thing; gone after the first use.
- **Orange is for one thing:** the reader's own walker, or the light, or the line
  to watch. Other people and things are ink or grey.
- **A region of possibilities is a shade** (the accent at about 17%), not a
  bundle of lines.
- **No tinted ground, no dividing rules, no scenery** that does not show the point:
  if a tree can go and the point stays, it goes.
- **What is kept is a flat orange line** with the changing things shaded under it
  (Try to Break the Law, The Groove).
- **The quiet button at the right is always "Reset".**
- **Counts agree:** numbers shown in a picture must add up to the number in the
  status line.
- **A person:** a dot in Flatland, an arrowhead seen from above when the way it
  faces matters, a small figure seen from the side.

**Words** — one invitation line above; a status line that narrates in plain
words (`StatusLine`: standing state + passing remarks, never flickering);
one closing line. Dry wit is welcome where it makes the argument.

**Fits one screen** (Dan, 2026-11-23) — invitation, figure, status line and
buttons fit one phone screen (about 700 px tall at 390 px wide); the caption
may fall just below.
- Status messages: at most **80 characters** (two lines on a phone). List
  their keys in `static status`; the line keeps the height of the longest, so
  nothing below it moves. Anything longer goes into the caption or the prose.
- Buttons: at most **three on show at once**, in **one row** at 360 px, labels
  of at most **14 characters** (keys in `static buttons`). A button keeps one
  width: give `button()` every label it may show (`labels`) and change it with
  `b.label`. Switches fill with ink when on. Reset, Play and other side
  actions are quiet and sit at the right.
- Caption: the widget's **name in bold**, then one sentence; at most
  **160 characters** in all. Every widget has a name, numbered or not, so it
  can be shared.
- `npm test` checks the status and label limits (`tests/widgets/strings.test.mjs`).

**Honest** — our own engines, checked against published values; a test for
each sentence the widget says. If the physics doesn't support a sentence,
change the sentence, and flag it to the writing project.

**Behaviour** — mounts lazily; zero cost off-screen or in a hidden tab;
respects reduced motion; keyboard alternative to any drag; screen-reader
status; works with one thumb on a phone and fits one screen; many instances
per page (no global IDs).

**Checked** — `npm test` and `npm run smoke` pass; gallery screenshots
reviewed in light and dark, phone and desktop; poster generated.

**Seen before review** (Dan, 2026-11-25) — before a widget PR is opened, the
author shows Dan two things:
- a **test page** she can play on her phone: the widget as it will ship,
  set in the paragraphs around it;
- **four screenshots in the rendered chapter** (full `quarto render`):
  phone (390 px) and desktop (1280 px), light and dark, taken mid-play
  (the state that carries the point, not just the opening frame). Switch
  themes with the book's own toggle (`quartoToggleColorScheme()`), not by
  swapping the class on `<body>`: the dark stylesheet must load too.
The same four go into the PR description.

## Working together

Several people (and Claude) send pull requests to this repo. `main` is the live
book: every merge publishes it.

- **One branch per task, then a pull request into `main`.** Never push to
  `main`. Name branches by task, e.g. `widgets/groove-keys` or `text/ch2-flatland`.
- **Start from the latest `main`**, and update your branch from it again just
  before opening the PR. Check the open PRs first so two people don't build
  the same thing.
- **Keep PRs small:** one widget, one fix or one section each. Say in plain
  words what changes for the reader, and add screenshots for visual changes.
- **Before the PR:** the test page and four screenshots ("Seen before
  review" above) have been shown; `npm test` and `npm run smoke` pass; the widget meets the
  standard above (including "Fits one screen"); new widgets build on the
  shared core (`ULWidget`, `StatusLine`, `button`, `row`) and get a spec,
  posters and a gallery entry.
- **Improvements to widgets, layout and the site's look are welcome**,
  including the shared files: `core/` (especially `controls.js` and
  `tokens.css`), `theme/`, `_quarto.yml`. Since these change every widget or
  every page, say so in the PR, and check all widgets in the gallery (light
  and dark, phone and desktop) before opening it. If a change replaces a
  house rule above, update the rule in the same PR.
- **Book text comes from the writing project.** A PR that changes a chapter's
  prose (not just a widget block) says so, so Dan can check it with the authors.
- **Dan merges.** The checks (tests and a full render) must pass first.

## Commands

```
npm test              engine unit tests (no install needed; runs in CI)
npm run posters       regenerate posters (needs playwright-core and sharp: npm install)
npm run posters:check fail if a committed poster no longer matches its poster.js
npm run smoke         browser smoke test + screenshots (same)
npm run social        each page's social-media preview card, from its widget's poster
                      (tools/social-cards.json; writes assets/social/, same needs)
node tools/share-links.mjs  a share link per widget, w/<slug>/, with its own preview
                      (every widget in the book, found by tools/share-list.mjs; captions give the
                      name and line, tools/share-links.json overrides them; no install needed)

The publish workflow runs both before each render, so a new widget gets its share link and
card by itself. Running them locally only refreshes the committed copies.
```

The tools use a headless Chromium. Run `npx playwright-core install chromium`
once, or set `CHROME=/path/to/chrome`.
