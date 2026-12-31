// The widget share links, found in the book itself, so a new widget gets one with no extra step.
// Used by tools/share-links.mjs (the pages) and tools/social-cards.mjs (their cards).
//
// Every {{< widget NAME … >}} on the Welcome page or in a chapter gets a link, w/NAME/:
//   name         the caption's bold name ("**Reach the Edge.** …"); for a margin widget without one,
//                the title of widgets/NAME/spec.md
//   description  the caption after the name (up to 200 characters, whole sentences)
//   label        "Welcome", or "Chapter N" from the file name (ch2_… → Chapter 2)
// tools/share-links.json can override any of these for a widget (by slug), or leave it out
// ("skip": true). The descriptions written there by hand win over the captions.
import { readFile, readdir } from 'node:fs/promises';
import { join, relative } from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname;

async function qmdFiles() {
  const out = ['index.qmd'];
  const walk = async (dir) => {
    for (const d of (await readdir(join(ROOT, dir), { withFileTypes: true })).sort((a, b) => a.name.localeCompare(b.name))) {
      const p = join(dir, d.name);
      if (d.isDirectory()) await walk(p); else if (d.name.endsWith('.qmd')) out.push(p);
    }
  };
  await walk('chapters');
  return out;
}

// Markdown to plain words: drop footnotes, spans' attributes, emphasis, links' targets.
function plain(md) {
  return md.replace(/\^\[[^\]]*\]/g, '').replace(/\s*\([^)]*\)/g, '').replace(/\[([^\]]*)\]\{[^}]*\}/g, '$1').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\*\*?|_/g, '').replace(/\s+/g, ' ').trim();
}

// Whole sentences, at most `max` characters.
function sentences(text, max = 200) {
  let out = '';
  for (const s of text.match(/[^.!?]+[.!?]+(\s|$)|[^.!?]+$/g) || []) {
    if ((out + s).trim().length > max) break;
    out += s;
  }
  return out.trim() || text.slice(0, max).trim();
}

// The ::: block around line i (its lines), or [] if the line is not inside one.
function block(lines, i) {
  let a = i; while (a >= 0 && !/^:::\s*\{/.test(lines[a])) { if (/^:::\s*$/.test(lines[a])) return []; a--; }
  if (a < 0) return [];
  let b = i; while (b < lines.length && !/^:::\s*$/.test(lines[b])) b++;
  return lines.slice(a + 1, b);
}

async function specTitle(slug) {
  try {
    const first = (await readFile(join(ROOT, 'widgets', slug, 'spec.md'), 'utf8')).split('\n')[0];
    return first.replace(/^#\s*/, '').replace(/\s*\(.*$/, '').replace(/:.*$/, '').trim();
  } catch { return slug; }
}

export async function shareLinks() {
  const overrides = new Map(JSON.parse(await readFile(join(ROOT, 'tools', 'share-links.json'), 'utf8')).map((o) => [o.slug, o]));
  const found = [], seen = new Set();
  for (const file of await qmdFiles()) {
    const text = await readFile(join(ROOT, file), 'utf8');
    if (/name="robots" content="noindex"/.test(text)) continue;          // unpublished stub
    const lines = text.split('\n');
    const label = file === 'index.qmd' ? 'Welcome' : (file.match(/ch(\d+)[_-]/) ? `Chapter ${file.match(/ch(\d+)[_-]/)[1]}` : 'Unlawful Laws');
    lines.forEach((line, i) => {
      const m = line.match(/\{\{<\s*widget\s+([a-z0-9-]+)\b(.*?)>\}\}/);
      if (!m || seen.has(m[1])) return;
      seen.add(m[1]);
      const slug = m[1];
      const idm = m[2].match(/\bid="([^"]+)"/);
      // caption: the block around the shortcode, else a .widget-name block just before it
      let cap = block(lines, i).filter((l) => !l.includes('{{<')).join(' ');
      if (!/\*\*/.test(cap)) {
        let j = i - 1; while (j >= 0 && lines[j].trim() === '') j--;
        if (j >= 0 && /^:::\s*$/.test(lines[j])) { const prev = block(lines, j - 1).join(' '); if (/\*\*/.test(prev)) cap = prev; }
      }
      const bold = cap.match(/\*\*([^*]+?)\*\*/);
      found.push({
        slug, page: relative(ROOT, join(ROOT, file)).replace(/\.qmd$/, '.html'), anchor: idm ? idm[1] : slug, label,
        name: bold ? plain(bold[1]).replace(/[.:]$/, '') : null,
        description: sentences(plain(bold ? cap.slice(cap.indexOf(bold[0]) + bold[0].length) : cap)),
        alt: (m[2].match(/\balt="([^"]*)"/) || [])[1] || '',
      });
    });
  }
  const out = [];
  for (const f of found) {
    const o = overrides.get(f.slug) || {};
    if (o.skip) continue;
    const link = { ...f, ...o };
    link.name ||= await specTitle(f.slug);
    if (!link.description) link.description = `A figure to play with, from Unlawful Laws, ${link.label}.`;
    out.push(link);
  }
  return out;
}
