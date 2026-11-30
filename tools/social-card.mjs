// Draw the book's social-media preview (Open Graph / Twitter card):
//   node tools/social-card.mjs
// Writes assets/social-card.png (1200 × 630) from widgets/three-suns/poster.js
// (its `socialSize`), in the light theme, with the book's fonts. Commit it.
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';
import { serve, launch, ROOT } from './browser.mjs';

const server = await serve(), browser = await launch(), page = await browser.newPage();
await page.goto(`${server.url}/widgets/gallery/poster.html?widget=three-suns&theme=light&size=social&max=1200`);
const { png, fonts } = await page.waitForFunction(() => window.poster, null, { timeout: 30000 }).then((h) => h.jsonValue());
if (fonts.length) throw new Error(`fonts did not load (${fonts.join(', ')})`);
const out = await sharp(Buffer.from(png.split(',')[1], 'base64')).png({ palette: true, colours: 256, quality: 100, dither: 0.5, effort: 10, compressionLevel: 9 }).toBuffer();
await writeFile(join(ROOT, 'assets', 'social-card.png'), out);
console.log(`wrote /assets/social-card.png (${Math.round(out.length / 1024)} KB)`);
await browser.close(); server.close();
