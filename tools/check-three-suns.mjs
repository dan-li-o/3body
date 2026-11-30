// Walk through "Make a world that can survive" in a headless phone browser and
// check that every button, tap and message does what its words say:
//   node tools/check-three-suns.mjs        (CHROME=/path/to/chrome to choose a browser)
// PAGE=/_book/index.html checks the rendered Welcome page instead of the gallery (after `quarto render`).
import { serve, launch } from './browser.mjs';

const server = await serve(), browser = await launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: server.url });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
await page.goto(`${server.url}${process.env.PAGE ?? '/widgets/gallery/#three-suns'}`);
await page.addStyleTag({ content: '.tuner { display: none !important; }' });   // gallery dials would cover the widget
const w = page.locator('ul-three-suns');
await w.scrollIntoViewIfNeeded();
await page.waitForFunction(() => document.querySelector('ul-three-suns')._mounted);

let failures = 0;
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) failures++; };
const text = (sel) => w.locator(sel).first().innerText();
const visible = (name) => w.getByRole('button', { name, exact: true }).isVisible();
const status = () => text('.ul-status-now');
const until = async (re, ms = 30000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (re.test(await status())) return true; await page.waitForTimeout(200); } return false; };
// Tap the sky at distance d (AU) from the Sun, in direction a; return how far (px) the new sun lands from the finger.
async function tapAt(d, a) {
  const box = await w.locator('canvas').boundingBox();
  const p = await w.evaluate((el, [d, a]) => {
    const s = el.run.w.S.find((q) => q.id === 'sun');
    return el.view().px(s.x + d * Math.cos(a), s.y + d * Math.sin(a));
  }, [d, a]);
  await page.mouse.click(box.x + p[0], box.y + p[1]);
  const q = await w.evaluate((el) => { const s = el.run.w.S.find((x) => x.id === 'new'); return el.view().px(s.x, s.y); });
  return Math.hypot(q[0] - p[0], q[1] - p[1]);
}

// 1. The calm start
check(/Tap the sky to add a second sun/.test(await text('.ul-invite')), 'invitation asks for a second sun');
check((await status()) === 'Calm. Earth stays between 0 and 40 °C.', 'calm status');
check(/^Earth 15 °C/.test(await text('.three-suns-readout')), 'Earth starts at 15 °C');
check(!(await visible('One that works')) && !(await visible('Share your sky')), 'only "Start over" on show at first');

// 2. A year takes about 3.3 seconds
const t0 = await w.evaluate((el) => el.run.time); await page.waitForTimeout(3300);
const yr = (await w.evaluate((el) => el.run.time)) - t0;
check(yr > 0.85 && yr < 1.1, `one Earth year in about 3.3 s (${yr.toFixed(2)} years passed)`);

// 3. Round 1: a sun in the dead zone lands under the finger, and the world dies
const miss = await tapAt(1.5, 2.0);
check(miss < 5, `the new sun appears under the finger, within its own radius (${miss.toFixed(2)} px away)`);
check(await until(/^Civilization #1 (burned|froze|ended)/), `round 1 dead zone: ${await status()}`);
check(/^Did you know\?/.test(await text('.three-suns-dyk')), `a Did-you-know follows: ${(await text('.three-suns-dyk')).slice(0, 60)}…`);
check(await visible('One that works'), '"One that works" appears after a failed try');

// 4. "One that works" wins round 1 and opens round 2
await w.getByRole('button', { name: 'One that works', exact: true }).click();
check(/^One that works/.test(await status()), 'it says it is showing one that works');
check(await until(/^Civilization #2 reached space\. Up close/), `round 1 won: ${await status()}`);
check(/Tap to add a third/.test(await text('.ul-invite')), 'invitation now asks for a third sun');
check(!(await visible('One that works')), 'solution button hides again after a win');
check(/Alpha Centauri A and B/.test(await text('.three-suns-dyk')), 'Did-you-know about Alpha Centauri A and B');

// 5. Round 2: crowd the pair, fail; then "One that works" wins
const miss2 = await tapAt(1.2, -1.0);
check(miss2 < 5, `round 2: the new sun appears under the finger, within its own radius (${miss2.toFixed(2)} px away)`);
check(await until(/^Civilization #3 (burned|froze|ended)/), `round 2 crowded: ${await status()}`);
await w.getByRole('button', { name: 'One that works', exact: true }).click();
check(await until(/^Civilization #4 reached space, under three suns\./), `round 2 won: ${await status()}`);
check(/reinvented Alpha Centauri/.test(await text('.ul-closing')), 'closing names Alpha Centauri');
check(await w.evaluate((el) => new Set(el.run.w.S.map((q) => q.id)).size === el.run.w.S.length), 'every sun keeps its own trail (no two share a name)');
check(await visible('Share your sky'), '"Share your sky" appears after the final win');

// 6. Sharing: a picture of the reader's sky, a line, and the link
await w.getByRole('button', { name: 'Share your sky', exact: true }).click();
await page.waitForTimeout(500);
const src = await w.locator('.three-suns-card img').getAttribute('src');
await w.screenshot({ path: 'tests/screens/three-suns-won.png' });
check(/^data:image\/png/.test(src ?? ''), 'share card picture is made (shown where the share sheet is not available)');
const alt = await w.locator('.three-suns-card img').getAttribute('alt');
check(/after 4 tries\. Can yours\?/.test(alt ?? ''), `card line counts the tries: ${alt}`);
await w.getByRole('button', { name: 'Copy text', exact: true }).click();
const clip = await page.evaluate(() => navigator.clipboard.readText());
check(/after 4 tries\. Can yours\? https:\/\/dan-li-o\.github\.io\/3body\/#three-suns$/.test(clip), `copied text has the line and the link: ${clip}`);

// 7. Keyboard: Enter on the sky adds a sun at a random spot
await w.getByRole('button', { name: 'Start over', exact: true }).click();
check((await status()) === 'Calm. Earth stays between 0 and 40 °C.' && /second sun/.test(await text('.ul-invite')), 'Start over returns to the calm start');
await w.locator('canvas').focus(); await page.keyboard.press('Enter');
check(/^A new sun/.test(await status()), 'Enter adds a sun');

check(errors.length === 0, `no script errors${errors.length ? ': ' + errors.join('; ') : ''}`);
await browser.close(); server.close();
process.exitCode = failures ? 1 : 0;
