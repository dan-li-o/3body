"""Margin picture, Ch2 "Diskoland": one ship, two addresses, (x, y) and (r, θ).
Draws assets/figures/one-ship-{light,dark}.svg. Needs: pip install fonttools brotli.
Letters are EB Garamond outlines, so the picture looks the same on the site, in EPUB and in PDF.
Colours are the book's tokens (widgets/core/tokens.css). Width 224 = the margin column."""
import math, pathlib
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen

ROOT = pathlib.Path(__file__).resolve().parents[2]
FONTS = [TTFont(ROOT / f'assets/fonts/eb-garamond-{s}-400-italic.woff2') for s in ('latin', 'greek')]
THEMES = {
    'light': dict(ink='#1d1b17', grey='#5f646a', ghost='#a3a8ad', rule='#d3d6d1', accent='#b4501a', paper='#faf9f5'),
    'dark': dict(ink='#e8e3d6', grey='#a9aeb4', ghost='#6f757c', rule='#474c52', accent='#f08a4b', paper='#1c1a17'),
}
W, U, PH = 224, 58, 150                     # width; one mile; height of one panel's drawing
X0, SHIP = 22, 2 * math.cos(math.pi / 4)    # the lighthouse's x; the ship is two miles north-east

USED = {}                                   # each letter's outline is stored once, in font units

def text(s, x, y, size, fill, anchor='start', halo=None):
    out, pen_x = [], 0
    for ch in s:
        f = next(f for f in FONTS if ord(ch) in f.getBestCmap())
        g, k = f.getBestCmap()[ord(ch)], size / f['head'].unitsPerEm
        gs = f.getGlyphSet(); p = SVGPathPen(gs); gs[g].draw(p)
        if p.getCommands(): USED[f'g{ord(ch)}'] = p.getCommands(); out.append((f'g{ord(ch)}', k, pen_x))
        pen_x += f['hmtx'][g][0] * k
    x -= {'start': 0, 'middle': pen_x / 2, 'end': pen_x}[anchor]
    def run(extra): return ''.join(f'<use href="#{i}" transform="translate({x+dx:.2f} {y:.2f}) scale({k:.5f} {-k:.5f})"{extra}/>' for i, k, dx in out)
    k = size / FONTS[0]['head'].unitsPerEm
    under = run(f' stroke="{halo}" stroke-width="{4/k:.0f}" stroke-linejoin="round" fill="{halo}"') if halo else ''
    return under + run(f' fill="{fill}"')

def draw(c):
    n = lambda v: f'{v:.2f}'.rstrip('0').rstrip('.')
    line = lambda a, b, p, q, col, w: f'<line x1="{n(a)}" y1="{n(b)}" x2="{n(p)}" y2="{n(q)}" stroke="{col}" stroke-width="{w}" stroke-linecap="round"/>'
    def lighthouse(x, y):   # a small tower with its lamp, standing on the origin
        return (f'<path d="M{n(x-4.5)} {n(y+4)}L{n(x-2.6)} {n(y-9)}H{n(x+2.6)}L{n(x+4.5)} {n(y+4)}Z" fill="{c["ink"]}"/>'
                f'<rect x="{n(x-2.4)}" y="{n(y-14)}" width="4.8" height="3.6" fill="{c["accent"]}"/><path d="M{n(x-3.6)} {n(y-14.6)}L{n(x)} {n(y-18)}L{n(x+3.6)} {n(y-14.6)}Z" fill="{c["ink"]}"/>')
    ship = lambda x, y: f'<circle cx="{n(x)}" cy="{n(y)}" r="5.5" fill="{c["accent"]}"/>'
    USED.clear(); o, H = [], 2 * PH + 74
    right, s = W - 2, SHIP * U
    # ----- how far east, how far north
    top, y0 = 2, 2 + PH - 14
    o.append(f'<clipPath id="a"><rect x="{X0-14}" y="{top}" width="{right-X0+14}" height="{PH}"/></clipPath><g clip-path="url(#a)">')
    for i in range(0, 4): o.append(line(X0 + i * U, top, X0 + i * U, top + PH, c['rule'], 1.1))
    for j in range(0, 3): o.append(line(X0 - 14, y0 - j * U, right, y0 - j * U, c['rule'], 1.1))
    o.append('</g>')
    sx, sy = X0 + s, y0 - s
    o += [line(X0, y0, sx, y0, c['ink'], 1.75), line(sx, y0, sx, sy, c['ink'], 1.75), lighthouse(X0, y0), ship(sx, sy)]
    o += [text('x', X0 + s / 2, y0 - 7, 19, c['ink'], 'middle', c['paper']), text('y', sx + 8, y0 - s / 2 + 4, 19, c['ink'], 'start', c['paper']), text('(x, y)', sx + 11, sy - 5, 19, c['accent'], 'start', c['paper'])]
    o.append(text('how far east, how far north', W / 2, top + PH + 18, 15, c['grey'], 'middle'))
    # ----- how far, and which way
    top = PH + 40; y0 = top + PH - 14
    o.append(f'<clipPath id="b"><rect x="{X0-14}" y="{top}" width="{right-X0+14}" height="{PH}"/></clipPath><g clip-path="url(#b)">')
    for i in range(1, 5): o.append(f'<circle cx="{X0}" cy="{n(y0)}" r="{i*U}" fill="none" stroke="{c["rule"]}" stroke-width="1.1"/>')
    for a in (0, 30, 60, 90): o.append(line(X0, y0, X0 + 300 * math.cos(math.radians(a)), y0 - 300 * math.sin(math.radians(a)), c['rule'], 1.1))
    o.append('</g>')
    sx, sy = X0 + s, y0 - s; q = 34; e = q * math.cos(math.pi / 4)
    o += [line(X0, y0, sx, sy, c['ink'], 1.75), line(X0, y0, X0 + q + 12, y0, c['ink'], 1.75),
          f'<path d="M{n(X0+q)} {n(y0)}A{q} {q} 0 0 0 {n(X0+e)} {n(y0-e)}" fill="none" stroke="{c["ink"]}" stroke-width="1.75"/>', lighthouse(X0, y0), ship(sx, sy)]
    o += [text('r', X0 + s * 0.62 - 9, y0 - s * 0.62 - 7, 19, c['ink'], 'middle', c['paper']), text('θ', X0 + q + 7, y0 - 10, 19, c['ink'], 'start', c['paper']), text('(r, θ)', sx + 11, sy - 5, 19, c['accent'], 'start', c['paper'])]
    o.append(text('how far, and which way', W / 2, top + PH + 18, 15, c['grey'], 'middle'))
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H-10}" width="{W}" height="{H-10}"><defs>' + ''.join(f'<path id="{i}" d="{d}"/>' for i, d in USED.items()) + '</defs>' + ''.join(o) + '</svg>\n'

for name, c in THEMES.items():
    (ROOT / f'assets/figures/one-ship-{name}.svg').write_text(draw(c))
