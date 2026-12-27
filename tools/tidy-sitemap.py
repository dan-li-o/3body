"""Post-render step: tidy the sitemap that Quarto writes.

- Drops pages marked noindex (chapters not written yet), so search engines
  are only pointed at finished pages.
- Lists the Welcome page as the book's own address (.../3body/) rather than
  .../3body/index.html.

Run by Quarto after each full render (see post-render in _quarto.yml).
Usage by hand: python3 tools/tidy-sitemap.py [output-dir]
"""
import os
import re
import sys
from pathlib import Path


def main():
    out = Path(sys.argv[1] if len(sys.argv) > 1 else os.environ.get("QUARTO_PROJECT_OUTPUT_DIR", "_book"))
    sitemap = out / "sitemap.xml"
    if not sitemap.exists():
        return
    site_url = None
    text = sitemap.read_text(encoding="utf-8")
    entries = re.findall(r"\s*<url>.*?</url>", text, flags=re.S)
    kept, dropped = [], []
    for entry in entries:
        loc = re.search(r"<loc>(.*?)</loc>", entry).group(1)
        if site_url is None:
            site_url = loc.split("/index.html")[0].rsplit("/", 1)[0] if loc.endswith("/index.html") else None
        page = None
        m = re.match(r"https?://[^/]+/[^/]+/(.*)", loc)
        if m:
            page = out / m.group(1)
        if page and page.exists() and re.search(r'<meta\s+name="robots"\s+content="[^"]*noindex', page.read_text(encoding="utf-8")):
            dropped.append(loc)
            continue
        kept.append(re.sub(r"<loc>(.*?)/index\.html</loc>", r"<loc>\1/</loc>", entry))
    head = text[: text.index("<url>")].rstrip()
    sitemap.write_text(head + "".join(kept) + "\n</urlset>\n", encoding="utf-8")
    print(f"tidy-sitemap: kept {len(kept)} pages, left out {len(dropped)} unwritten")


if __name__ == "__main__":
    main()
