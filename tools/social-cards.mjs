// Draw each page's own social-media preview card (Open Graph / Twitter), 1200 × 630:
//   npm run social              (every card in tools/social-cards.json)
//   npm run social -- ch1.png   (one)
// Also one card per widget share link (tools/share-list.mjs; assets/social/w/<slug>.png).
// The publish workflow runs this before each render (CHROME=/usr/bin/google-chrome on GitHub).
// Writes assets/social/<out>. Commit them; the page's front matter points at its card
// (`image: /assets/social/<out>`). The Welcome page keeps assets/social-card.png (tools/social-card.mjs).
//
// A card is drawn by widgets/gallery/card.html (widgets/gallery/card.js) in the light theme with the
// book's fonts. "framed" puts the widget's own poster (poster.js, through its real engine) beside the
// book's name and the page's title; "text" is for pages without a widget. Saved as a 256-colour PNG
// with sharp, like the posters.
import { writeFile, readFile, mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';
import { serve, launch, ROOT } from './browser.mjs';
import { shareLinks } from './share-list.mjs';

export const SHARE_LINE = 'Run it yourself.';   // under the widget's name on a share-link card

const only = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const pages = JSON.parse(await readFile(join(ROOT, 'tools', 'social-cards.json'), 'utf8'));
const shares = (await shareLinks()).map((l) => (
  { page: `w/${l.slug}/`, out: `w/${l.slug}.png`, style: 'framed', widget: l.slug, label: l.label, title: l.name, line: SHARE_LINE }));
const cards = [...pages, ...shares].filter((c) => !only.length || only.includes(c.out));
await mkdir(join(ROOT, 'assets', 'social', 'w'), { recursive: true });

const server = await serve(), browser = await launch(), page = await browser.newPage();
for (const c of cards) {
  const q = new URLSearchParams({ style: c.style, label: c.label || '', title: c.title, line: c.line || '' });
  if (c.widget) q.set('widget', c.widget);
  await page.goto(`${server.url}/widgets/gallery/card.html?${q}`);
  const { png, fonts } = await page.waitForFunction(() => window.poster, null, { timeout: 30000 }).then((h) => h.jsonValue());
  if (fonts.length) throw new Error(`${c.out}: fonts did not load (${fonts.join(', ')})`);
  const out = await sharp(Buffer.from(png.split(',')[1], 'base64')).png({ palette: true, colours: 256, quality: 100, dither: 0.5, effort: 10, compressionLevel: 9 }).toBuffer();
  await writeFile(join(ROOT, 'assets', 'social', c.out), out);
  console.log(`wrote /assets/social/${c.out} (${Math.round(out.length / 1024)} KB) for ${c.page}`);
}
await browser.close(); server.close();
