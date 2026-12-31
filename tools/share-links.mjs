// Write a share link for every widget in tools/share-links.json:
//   node tools/share-links.mjs        (no install needed)
// Each link is a tiny page, w/<slug>/index.html (https://dan-li-o.github.io/3body/w/<slug>/),
// with that widget's own preview (card, title, description) for Bluesky, X and the like,
// which read one preview per address and ignore the #part that points inside a chapter.
// A reader who opens it is sent straight on to the widget in its chapter (#<slug>).
// Cards: assets/social/w/<slug>.png (npm run social). Commit the pages and cards.
// The pages are copied as they are (resources in _quarto.yml) and stay out of the sitemap and search.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { join } from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname;
const SITE = 'https://dan-li-o.github.io/3body';
const links = JSON.parse(await readFile(join(ROOT, 'tools', 'share-links.json'), 'utf8'));
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// The widget's alt text, as written in its page's shortcode.
async function altFor(page, slug) {
  const qmd = await readFile(join(ROOT, page.replace(/\.html$/, '.qmd')), 'utf8');
  const m = qmd.match(new RegExp(`\\{\\{< widget ${slug}\\b[^>]*?alt="([^"]*)"`));
  if (!m) throw new Error(`${slug}: no {{< widget ${slug} alt="…" >}} in ${page}`);
  return m[1];
}

for (const l of links) {
  const alt = `${l.name}, from Unlawful Laws, ${l.label}: ${await altFor(l.page, l.slug)}`;
  const target = `../../${l.page}#${l.slug}`, url = `${SITE}/w/${l.slug}/`, img = `${SITE}/assets/social/w/${l.slug}.png`;
  const title = `${l.name} – Unlawful Laws`;
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<!-- Share link for one widget: written by tools/share-links.mjs from tools/share-links.json. Do not edit by hand. -->
<title>${esc(title)}</title>
<meta name="robots" content="noindex">
<meta name="description" content="${esc(l.description)}">
<link rel="icon" href="../../assets/icons/favicon.ico" sizes="32x32">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Unlawful Laws">
<meta property="og:url" content="${esc(url)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(l.description)}">
<meta property="og:image" content="${esc(img)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(alt)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(l.description)}">
<meta name="twitter:image" content="${esc(img)}">
<meta name="twitter:image:alt" content="${esc(alt)}">
<link rel="stylesheet" href="../../assets/fonts/fonts.css">
<style>
  body { margin: 0; background: #faf9f5; color: #1d1b17; font-family: 'EB Garamond', Garamond, Georgia, serif; font-size: 21px; line-height: 1.5; }
  main { max-width: 640px; margin: 0 auto; padding: 3rem 1.25rem; }
  img { width: 100%; height: auto; }
  a { color: #b4501a; }
  @media (prefers-color-scheme: dark) { body { background: #1c1a17; color: #e8e3d6; } a { color: #f08a4b; } }
</style>
<script>location.replace(${JSON.stringify(target)});</script>
</head>
<body>
<main>
  <p><img src="../../assets/social/w/${esc(l.slug)}.png" alt="${esc(alt)}"></p>
  <p><a href="${esc(target)}">Open <em>${esc(l.name)}</em> in ${esc(l.label === 'Welcome' ? 'Unlawful Laws' : `${l.label} of Unlawful Laws`)} →</a></p>
</main>
</body>
</html>
`;
  await mkdir(join(ROOT, 'w', l.slug), { recursive: true });
  await writeFile(join(ROOT, 'w', l.slug, 'index.html'), html);
  console.log(`wrote /w/${l.slug}/ → ${l.page}#${l.slug}`);
}
