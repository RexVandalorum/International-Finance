"""Pixel art for the Spending tab and the gallery, in the manner of an early-2000s
PC game: small canvases, a limited palette, ordered dithering and hard edges.
Run: python3 scripts/spending-art.py  (writes src/assets/spending/*.png)."""
import os, math, random
from PIL import Image, ImageDraw

OUT = os.path.join(os.path.dirname(__file__), '..', 'src', 'assets', 'spending')
os.makedirs(OUT, exist_ok=True)

BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]

def hexc(h):
    h = h.lstrip('#')
    if len(h) == 3: h = ''.join(ch * 2 for ch in h)
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))

def mix(a, b, t):
    return tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))

class Pix:
    def __init__(self, w, h, bg='#000000'):
        self.w, self.h = w, h
        self.im = Image.new('RGB', (w, h), hexc(bg))
        self.d = ImageDraw.Draw(self.im)
    def c(self, col):
        return hexc(col) if isinstance(col, str) else col
    def px(self, x, y, col):
        if 0 <= x < self.w and 0 <= y < self.h: self.im.putpixel((int(x), int(y)), self.c(col))
    def rect(self, x0, y0, x1, y1, col):
        self.d.rectangle([x0, y0, x1, y1], fill=self.c(col))
    def poly(self, pts, col):
        self.d.polygon(pts, fill=self.c(col))
    def ell(self, x0, y0, x1, y1, col):
        self.d.ellipse([x0, y0, x1, y1], fill=self.c(col))
    def line(self, pts, col, w=1):
        self.d.line(pts, fill=self.c(col), width=w)
    def vgrad(self, x0, y0, x1, y1, cols, steps=3):
        """Vertical gradient in solid bands, with a dithered seam between each band."""
        cols = [self.c(c) for c in cols]
        n = len(cols) - 1
        bands = [mix(cols[min(n - 1, int(k / steps))], cols[min(n, int(k / steps) + 1)], (k % steps) / steps) for k in range(n * steps)] + [cols[-1]]
        nb = len(bands) - 1
        for y in range(y0, y1 + 1):
            t = (y - y0) / max(1, y1 - y0) * nb
            i = min(nb - 1, int(t)); f = t - i
            for x in range(x0, x1 + 1):
                # the lower band breaks into the upper one only near the seam
                hit = f > 0.55 and (f - 0.55) / 0.45 * 16 > BAYER[y % 4][x % 4]
                self.px(x, y, bands[i + 1] if hit else bands[i])
    def dith(self, x0, y0, x1, y1, a, b, t):
        """Fill with a dither of two colours, t the share of b."""
        a, b = self.c(a), self.c(b)
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                self.px(x, y, b if t * 16 > BAYER[y % 4][x % 4] else a)
    def outline(self, col='#1a1410', bg=None):
        """Dark one-pixel outline around everything that differs from bg (the top-left colour)."""
        src = self.im.copy(); W, H = self.w, self.h
        bgc = src.getpixel((0, 0)) if bg is None else self.c(bg)
        return src
    def save(self, name, scale=1):
        im = self.im if scale == 1 else self.im.resize((self.w * scale, self.h * scale), Image.NEAREST)
        im.save(os.path.join(OUT, name + '.png'), optimize=True)

INK = '#20160f'

def sky(p, top='#6d9bc9', bot='#d9e6ea', y1=None):
    p.vgrad(0, 0, p.w - 1, y1 if y1 is not None else p.h - 1, [top, mix(hexc(top), hexc(bot), 0.5), bot])

def clouds(p, seed, y=6, col='#f4f1e8', shade='#c9d3dc'):
    r = random.Random(seed)
    for _ in range(3):
        cx, cy = r.randint(4, p.w - 10), y + r.randint(-2, 5)
        for k in range(4):
            x = cx + k * 3 - 4; s = r.randint(2, 3)
            p.ell(x - s, cy - s + 1, x + s, cy + s, shade)
            p.ell(x - s, cy - s, x + s, cy + s - 1, col)

def ground(p, y, top='#6f8a3c', bot='#3f5a22'):
    p.vgrad(0, y, p.w - 1, p.h - 1, [top, bot])

def sea(p, y, top='#2f6b8f', bot='#173a55', seed=1):
    p.vgrad(0, y, p.w - 1, p.h - 1, [top, bot])
    r = random.Random(seed)
    for _ in range(int(p.w * (p.h - y) / 18)):
        x, yy = r.randint(0, p.w - 3), r.randint(y + 1, p.h - 1)
        p.line([(x, yy), (x + 2, yy)], '#9cc4d8' if yy < y + 5 else '#4f86a8')

def windows(p, x0, y0, cols, rows, dx, dy, lit='#f2d37a', dark='#2c3a4a', w=2, h=3, seed=0):
    r = random.Random(seed)
    for i in range(cols):
        for j in range(rows):
            x, y = x0 + i * dx, y0 + j * dy
            p.rect(x, y, x + w - 1, y + h - 1, lit if r.random() < 0.45 else dark)

def tree(p, x, y, s=5, col='#3e6b2c', dark='#2a4a1e', trunk='#5a3d22'):
    p.rect(x, y, x, y + s, trunk)
    p.ell(x - s, y - s, x + s, y + s // 2, dark)
    p.ell(x - s + 1, y - s, x + s - 1, y + s // 2 - 1, col)

W, H = 88, 52

# ---------------------------------------------------------------- homes
def rooms():
    p = Pix(W, H); sky(p, '#8fb3d6', '#e8e4d8'); clouds(p, 3)
    p.rect(0, 46, W, H, '#6b6359')
    p.rect(14, 8, 74, 46, '#c9b48e'); p.rect(14, 8, 74, 10, '#8a7356'); p.rect(12, 6, 76, 8, '#5e4b36')
    windows(p, 17, 13, 12, 5, 5, 6, seed=4)
    p.rect(36, 38, 52, 46, '#5e4b36'); p.rect(40, 40, 48, 46, '#2b2118')
    p.poly([(34, 37), (54, 37), (52, 34), (36, 34)], '#a33a2c')
    for x in (16, 72): p.rect(x, 30, x, 46, '#2b2118'); p.ell(x - 1, 28, x + 1, 30, '#f2d37a')
    p.save('rooms')

def townhouse():
    p = Pix(W, H); sky(p, '#86a9cc', '#efe6d2'); clouds(p, 5)
    p.rect(0, 45, W, H, '#77706a')
    for i, (x, c) in enumerate([(4, '#7a4f3a'), (30, '#6a3f2e'), (58, '#7a4f3a')]):
        p.rect(x, 10, x + 26, 45, c); p.rect(x - 1, 8, x + 27, 10, '#3f2a1f')
        windows(p, x + 4, 14, 3, 3, 7, 8, w=4, h=5, seed=i + 7)
    x = 30
    p.rect(x + 3, 36, x + 9, 45, '#3a2418'); p.poly([(x + 2, 45), (x + 14, 45), (x + 14, 38), (x + 10, 38)], '#9b8c7a')
    p.rect(x + 4, 37, x + 8, 44, '#24150d')
    p.save('townhouse')

def mansion():
    p = Pix(W, H); sky(p, '#7fa6cf', '#f1e7cf'); clouds(p, 9)
    ground(p, 44, '#7b9a46', '#4d6b2a')
    p.rect(10, 16, 78, 44, '#e6dcc7'); p.rect(10, 16, 78, 17, '#b8aa90')
    p.poly([(8, 16), (80, 16), (74, 7), (14, 7)], '#4a5866'); p.rect(14, 7, 74, 8, '#36414c')
    for x in (22, 44, 66): p.rect(x - 2, 3, x + 2, 9, '#4a5866'); p.rect(x - 1, 5, x + 1, 8, '#f2d37a')
    p.poly([(32, 18), (56, 18), (44, 11)], '#efe7d6')
    for x in range(33, 56, 5): p.rect(x, 19, x + 1, 44, '#fbf6ea'); p.px(x + 1, 19, '#b8aa90')
    windows(p, 13, 21, 3, 3, 6, 8, w=3, h=5, seed=11); windows(p, 59, 21, 3, 3, 6, 8, w=3, h=5, seed=12)
    p.rect(42, 36, 46, 44, '#3a2a1a')
    for x in (4, 84): tree(p, x, 34, 5)
    p.save('mansion')

# ---------------------------------------------------------------- possessions
def cottage():
    p = Pix(W, H); sky(p, '#7fb0d8', '#f0e8d6'); clouds(p, 13)
    sea(p, 30, seed=2)
    p.poly([(30, 52), (30, 33), (40, 28), (88, 26), (88, 52)], '#7c8a4a'); p.poly([(30, 52), (30, 33), (36, 36), (38, 52)], '#8a7a62')
    p.rect(46, 14, 80, 28, '#b99a6e'); p.dith(46, 14, 80, 28, '#b99a6e', '#a78759', 0.35)
    p.poly([(44, 15), (82, 15), (76, 6), (50, 6)], '#5d4b52'); p.rect(70, 2, 73, 7, '#7a4f3a')
    p.poly([(54, 6), (62, 6), (58, 1)], '#5d4b52')
    windows(p, 49, 18, 6, 2, 5, 5, w=3, h=3, seed=14, lit='#f6e3a6')
    p.rect(44, 26, 82, 27, '#efe6d0')
    for x in range(45, 82, 4): p.rect(x, 22, x, 27, '#efe6d0')
    tree(p, 40, 20, 4)
    p.save('newport')

def yacht(level):
    p = Pix(W, H); sky(p, '#78acd6', '#eae7dc'); clouds(p, 20 + level)
    sea(p, 34, seed=level)
    hull, white, fun = '#1d2633', '#f4f0e4', '#c9a54a'
    if level == 0:
        p.poly([(26, 34), (66, 34), (62, 40), (30, 40)], hull); p.rect(30, 32, 62, 34, white)
        p.rect(36, 27, 52, 32, '#8a5a34'); p.rect(38, 28, 50, 30, '#f2d37a')
        p.rect(54, 22, 56, 31, fun); p.rect(54, 22, 56, 23, INK)
        p.line([(30, 31), (30, 24)], INK); p.px(31, 24, '#c33')
    elif level == 1:
        p.poly([(10, 33), (78, 33), (72, 41), (16, 41)], hull); p.rect(14, 31, 76, 33, white); p.line([(16, 37), (72, 37)], '#c9a54a')
        p.rect(28, 25, 62, 31, white); windows(p, 30, 27, 8, 1, 4, 1, w=2, h=2, seed=3, lit='#2c3a4a')
        p.rect(42, 16, 46, 25, fun); p.rect(42, 16, 46, 17, INK)
        p.line([(20, 31), (22, 8)], INK); p.line([(66, 31), (64, 10)], INK)
        p.line([(22, 8), (10, 32)], '#7a6a55'); p.line([(64, 10), (78, 32)], '#7a6a55')
    else:
        p.poly([(2, 32), (86, 32), (80, 42), (8, 42)], hull); p.rect(6, 30, 84, 32, white); p.line([(8, 37), (80, 37)], '#c9a54a')
        p.rect(18, 23, 70, 30, white); p.rect(26, 18, 60, 23, white)
        windows(p, 20, 26, 12, 1, 4, 1, w=2, h=2, seed=5, lit='#2c3a4a'); windows(p, 28, 20, 8, 1, 4, 1, w=2, h=1, seed=6, lit='#2c3a4a')
        for x in (36, 48): p.rect(x, 9, x + 4, 18, fun); p.rect(x, 9, x + 4, 10, INK)
        for x, t in ((12, 4), (44, 2), (76, 5)): p.line([(x, 30), (x, t)], INK)
        p.line([(12, 4), (2, 31)], '#7a6a55'); p.line([(76, 5), (86, 31)], '#7a6a55')
        p.px(44, 1, '#c33'); p.px(45, 1, '#c33')
    p.save(f'yacht-{level}')

def railcar(level):
    p = Pix(W, H); sky(p, '#86b0d4', '#efe2c6'); clouds(p, 30 + level)
    ground(p, 40, '#8a9a55', '#5a6a36')
    p.rect(0, 43, W, 44, '#5a4a3a')
    for x in range(0, W, 4): p.rect(x, 45, x + 2, 46, '#6b5236')
    p.rect(0, 42, W, 42, '#9aa0a6')
    def car(x0, x1, body, trim, plat_left=False, plat_right=False):
        p.rect(x0, 22, x1, 38, body); p.rect(x0, 20, x1, 22, '#3a3a3a'); p.rect(x0 + 6, 17, x1 - 6, 20, '#3a3a3a')
        p.rect(x0, 30, x1, 30, trim); p.rect(x0, 37, x1, 38, trim)
        windows(p, x0 + 3, 24, (x1 - x0 - 4) // 5, 1, 5, 1, w=3, h=4, seed=x0, lit='#f2d37a', dark='#f2d37a')
        for wx in (x0 + 5, x0 + 11, x1 - 11, x1 - 5): p.ell(wx - 2, 37, wx + 2, 41, '#222'); p.px(wx, 39, '#888')
        if plat_left: p.rect(x0 - 5, 33, x0, 38, '#3a3a3a'); p.line([(x0 - 5, 30), (x0, 30)], trim); p.line([(x0 - 5, 30), (x0 - 5, 36)], trim)
        if plat_right: p.rect(x1, 33, x1 + 5, 38, '#3a3a3a'); p.line([(x1, 30), (x1 + 5, 30)], trim); p.line([(x1 + 5, 30), (x1 + 5, 36)], trim)
    if level == 0: car(18, 70, '#5b4636', '#8a7a62', plat_right=True)
    elif level == 1: car(12, 76, '#6e2a24', '#d8b45a', plat_right=True)
    else:
        car(2, 42, '#1f3a2e', '#d8b45a'); car(46, 80, '#1f3a2e', '#d8b45a', plat_right=True)
        p.rect(42, 33, 46, 35, '#3a3a3a')
    p.save(f'railcar-{level}')

def opera():
    p = Pix(W, H, '#2a0f12')
    p.vgrad(0, 0, W - 1, H - 1, ['#3a1418', '#1e0a0c'])
    p.rect(24, 8, 64, 40, '#b8862f'); p.rect(26, 10, 62, 40, '#e9c87a'); p.vgrad(27, 11, 61, 39, ['#f4dd9c', '#c6913d'])
    p.poly([(26, 10), (40, 10), (34, 40), (26, 40)], '#8e1b22'); p.poly([(62, 10), (48, 10), (54, 40), (62, 40)], '#8e1b22')
    p.dith(26, 10, 36, 40, '#8e1b22', '#6a1218', 0.3); p.dith(52, 10, 62, 40, '#8e1b22', '#6a1218', 0.3)
    p.rect(24, 8, 64, 11, '#a0222a'); p.rect(24, 40, 64, 42, '#5a3a1a')
    for side, xs in (('l', (2, 12)), ('r', (76, 86))):
        for j, y in enumerate((6, 18, 30)):
            x0, x1 = (xs[0], xs[1] + 8) if side == 'l' else (xs[0] - 8, xs[1])
            x0 = 2 if side == 'l' else 66; x1 = 22 if side == 'l' else 86
            p.rect(x0, y, x1, y + 9, '#5a1a1e'); p.rect(x0, y + 7, x1, y + 9, '#d8b45a')
            for k in range(3):
                hx = x0 + 4 + k * 6
                p.ell(hx - 1, y + 3, hx + 1, y + 5, '#e8c8a8'); p.rect(hx - 1, y + 5, hx + 1, y + 7, '#222' if k % 2 else '#7a2a5a')
    for x in range(0, W, 3): p.ell(x, 46, x + 2, 49, '#2a1e18'); p.px(x + 1, 46, '#c9a48a')
    p.save('opera')

def horse(p, x, y, coat='#7a4a2a', mane='#2a1a10', run=False):
    p.ell(x, y, x + 14, y + 6, coat)
    p.poly([(x + 12, y + 1), (x + 15, y - 6), (x + 19, y - 5), (x + 16, y + 3)], coat)
    p.rect(x + 17, y - 6, x + 20, y - 3, coat); p.px(x + 18, y - 5, INK)
    p.line([(x + 13, y - 1), (x + 15, y - 6)], mane)
    p.line([(x, y + 2), (x - 3, y + 7)], mane)
    if run:
        legs = [((x + 2, y + 5), (x - 1, y + 11)), ((x + 4, y + 5), (x + 5, y + 11)), ((x + 11, y + 5), (x + 15, y + 10)), ((x + 13, y + 5), (x + 11, y + 11))]
    else:
        legs = [((x + 2, y + 5), (x + 2, y + 11)), ((x + 4, y + 5), (x + 4, y + 11)), ((x + 11, y + 5), (x + 11, y + 11)), ((x + 13, y + 5), (x + 13, y + 11))]
    for a, b in legs: p.line([a, b], coat); p.px(b[0], b[1], INK)

def trotters(level):
    p = Pix(W, H); sky(p, '#8db6d6', '#f0e6cc'); clouds(p, 40 + level)
    ground(p, 32, '#9aa65a', '#6a7a3a')
    for x in range(0, W, 6): p.rect(x, 28, x, 33, '#efe6d0')
    p.rect(0, 29, W, 29, '#efe6d0')
    p.rect(0, 38, W, 48, '#b89a6a'); p.dith(0, 38, W - 1, 48, '#b89a6a', '#a6875a', 0.3)
    if level == 0:
        horse(p, 32, 33, '#6a3a1e')
        p.rect(40, 26, 43, 32, '#1e2a3a'); p.ell(40, 22, 43, 25, '#e8c8a8'); p.rect(39, 21, 44, 22, INK); p.rect(40, 19, 43, 21, INK)
    elif level == 1:
        p.rect(14, 34, 32, 36, '#5a2a1a'); p.ell(12, 36, 20, 44, '#3a2a1a'); p.ell(14, 38, 18, 42, '#b89a6a')
        p.ell(26, 36, 34, 44, '#3a2a1a'); p.ell(28, 38, 32, 42, '#b89a6a')
        p.rect(20, 26, 24, 33, '#1e2a3a'); p.ell(20, 22, 24, 26, '#e8c8a8'); p.rect(19, 20, 25, 21, INK); p.rect(20, 17, 24, 20, INK)
        p.line([(30, 34), (40, 34)], INK)
        horse(p, 40, 33, '#4a2a1a', run=True); horse(p, 44, 36, '#7a4a2a', run=True)
    else:
        for i, (x, y, c) in enumerate(((6, 33, '#6a3a1e'), (30, 36, '#2a1a10'), (54, 34, '#8a5a2a'))):
            horse(p, x, y, c, run=True)
            p.rect(x + 6, y - 5, x + 9, y - 1, ['#c33', '#ffd23a', '#2a5ac8'][i]); p.ell(x + 6, y - 8, x + 9, y - 5, '#e8c8a8')
    p.save(f'trotters-{level}')

def church(level):
    p = Pix(W, H); sky(p, '#86acd2', '#efe8d8'); clouds(p, 50 + level)
    ground(p, 44, '#7b9a46', '#4d6b2a')
    if level == 0:
        p.rect(28, 26, 60, 44, '#c8b89a'); p.poly([(25, 27), (63, 27), (44, 14)], '#6a3a2a')
        windows(p, 32, 30, 3, 2, 9, 7, w=4, h=4, seed=1); p.rect(42, 36, 46, 44, '#5a3a22')
        p.rect(54, 10, 56, 20, '#7a4f3a'); p.rect(43, 8, 45, 15, '#e9d9a0'); p.rect(41, 10, 47, 11, '#e9d9a0')
        tree(p, 16, 34, 6); tree(p, 74, 34, 5)
    elif level == 1:
        p.rect(30, 24, 62, 44, '#f1ece0'); p.poly([(27, 25), (65, 25), (46, 13)], '#5a5a62')
        p.rect(18, 20, 30, 44, '#f1ece0'); p.poly([(18, 20), (30, 20), (24, 2)], '#5a5a62'); p.rect(22, 21, 26, 26, '#2c3a4a')
        for x in (34, 42, 50, 58): p.rect(x, 29, x + 2, 36, '#5a7aa8'); p.px(x + 1, 28, '#5a7aa8')
        p.rect(21, 36, 27, 44, '#5a3a22'); tree(p, 74, 34, 6); tree(p, 8, 36, 4)
    elif level == 2:
        p.rect(34, 22, 78, 44, '#7a4a38'); p.poly([(32, 23), (80, 23), (56, 10)], '#3e2a26')
        p.rect(14, 14, 32, 44, '#6e4232'); p.poly([(12, 14), (34, 14), (23, -4)], '#3e2a26')
        for x in (16, 28): p.rect(x, 10, x + 2, 14, '#6e4232')
        for x in (40, 50, 60, 70): p.rect(x, 27, x + 4, 37, '#3a5a8a'); p.poly([(x, 27), (x + 4, 27), (x + 2, 24)], '#3a5a8a')
        p.ell(19, 18, 27, 26, '#c89a3a'); p.ell(20, 19, 26, 25, '#3a5a8a'); p.rect(20, 34, 26, 44, '#2a1a12'); p.poly([(20, 34), (26, 34), (23, 30)], '#2a1a12')
    else:
        p.rect(10, 18, 78, 46, '#ece6d6'); p.dith(10, 18, 78, 46, '#ece6d6', '#d6cfbd', 0.25)
        for x in (10, 62):
            p.rect(x, 4, x + 16, 46, '#e6dfcc'); p.poly([(x - 1, 6), (x + 17, 6), (x + 8, -14)], '#d6cfbd')
            p.rect(x + 5, 12, x + 11, 22, '#3a5a8a'); p.poly([(x + 5, 12), (x + 11, 12), (x + 8, 8)], '#3a5a8a')
        p.poly([(26, 19), (62, 19), (44, 6)], '#bdb5a0'); p.ell(38, 22, 50, 34, '#c89a3a'); p.ell(39, 23, 49, 33, '#7a3a8a'); p.px(44, 28, '#f2d37a')
        for x in (30, 54): p.rect(x, 26, x + 3, 38, '#3a5a8a')
        p.rect(39, 37, 49, 46, '#2a1a12'); p.poly([(39, 37), (49, 37), (44, 31)], '#2a1a12')
    p.save(f'church-{level}')

def university(level):
    p = Pix(W, H); sky(p, '#86acd2', '#efe8d8'); clouds(p, 60 + level)
    ground(p, 42, '#7b9a46', '#4d6b2a')
    if level == 0:  # women's college: long mansard hall
        p.rect(6, 18, 82, 42, '#9a5a44'); p.poly([(4, 18), (84, 18), (80, 10), (8, 10)], '#4a5866')
        p.rect(36, 4, 52, 12, '#4a5866'); p.rect(40, 0, 48, 5, '#4a5866')
        windows(p, 9, 21, 13, 3, 6, 7, w=3, h=4, seed=21)
        p.rect(40, 34, 48, 42, '#e6dcc7'); p.rect(42, 36, 46, 42, '#3a2a1a')
    elif level == 1:  # institute: brick block with clock tower and chimney
        p.rect(10, 16, 70, 42, '#8a4a34'); p.rect(10, 14, 70, 16, '#5a2e22')
        p.rect(34, 2, 46, 16, '#8a4a34'); p.poly([(32, 3), (48, 3), (40, -4)], '#3e3a3a'); p.ell(37, 6, 43, 12, '#efe6d0'); p.px(40, 8, INK); p.px(41, 9, INK)
        windows(p, 13, 19, 10, 3, 6, 7, w=3, h=5, seed=22)
        p.rect(74, 6, 78, 42, '#6a3a2a'); p.ell(70, 0, 80, 6, '#cfcac0'); p.ell(76, -2, 86, 3, '#e4e0d8')
        p.rect(37, 34, 43, 42, '#3a2a1a')
    elif level == 2:  # university: gothic quad tower
        p.rect(4, 20, 84, 42, '#b8a888'); p.rect(34, 4, 54, 42, '#b8a888')
        for x in range(34, 55, 4): p.rect(x, 1, x + 1, 4, '#b8a888')
        p.rect(40, 10, 48, 22, '#3a5a8a'); p.poly([(40, 10), (48, 10), (44, 6)], '#3a5a8a')
        windows(p, 7, 24, 5, 2, 5, 8, w=3, h=5, seed=23, lit='#3a5a8a'); windows(p, 58, 24, 5, 2, 5, 8, w=3, h=5, seed=24, lit='#3a5a8a')
        p.rect(40, 32, 48, 42, '#3a2a1a'); p.poly([(40, 32), (48, 32), (44, 27)], '#3a2a1a')
    else:  # great endowment: domed library with portico, ivy
        p.rect(8, 20, 80, 42, '#ece6d6'); p.ell(28, 2, 60, 26, '#8aa0a0'); p.rect(28, 14, 60, 20, '#ece6d6'); p.rect(43, -1, 45, 3, '#c89a3a')
        p.poly([(26, 22), (62, 22), (44, 13)], '#f6f1e4')
        for x in range(28, 61, 5): p.rect(x, 23, x + 2, 42, '#fbf8ef')
        windows(p, 11, 24, 3, 2, 5, 8, w=3, h=5, seed=25); windows(p, 65, 24, 3, 2, 5, 8, w=3, h=5, seed=26)
        r = random.Random(7)
        for _ in range(140):
            x = r.choice([r.randint(8, 25), r.randint(63, 80)]); y = r.randint(26, 42)
            p.px(x, y, r.choice(['#3e6b2c', '#2a4a1e', '#5a8a3a']))
    p.save(f'university-{level}')

def art_tile():
    p = Pix(W, H, '#5a2a22')
    p.vgrad(0, 0, W - 1, 40, ['#6a2e26', '#4a1e18'])
    for x in range(0, W, 8): p.rect(x, 0, x, 40, '#5a2620')
    p.rect(0, 41, W, H, '#5a3a22'); p.dith(0, 41, W - 1, H - 1, '#5a3a22', '#4a2e1a', 0.4); p.rect(0, 40, W, 41, '#c89a3a')
    def frame(x0, y0, x1, y1, scene):
        p.rect(x0 - 2, y0 - 2, x1 + 2, y1 + 2, '#c89a3a'); p.rect(x0 - 1, y0 - 1, x1 + 1, y1 + 1, '#8a6420'); scene(x0, y0, x1, y1)
    frame(8, 8, 26, 32, lambda a, b, c, d: (p.rect(a, b, c, d, '#2a1e14'), p.ell(a + 5, b + 5, c - 5, b + 13, '#d8a880'), p.rect(a + 3, b + 14, c - 3, d, '#1a120c'), p.rect(a + 6, b + 13, c - 6, b + 15, '#efe6d0')))
    frame(34, 6, 56, 22, lambda a, b, c, d: (p.vgrad(a, b, c, d, ['#e8b860', '#8a5a30', '#3a2a1a']), p.poly([(a + 8, d - 3), (a + 12, b + 4), (a + 15, d - 3)], '#2a1e14'), p.line([(a + 7, b + 6), (a + 17, b + 12)], '#2a1e14'), p.line([(a + 17, b + 6), (a + 7, b + 12)], '#2a1e14')))
    frame(64, 10, 80, 30, lambda a, b, c, d: (p.rect(a, b, c, d, '#3a3a5a'), p.ell(a + 4, b + 3, c - 4, b + 9, '#e8c8a8'), p.poly([(a + 2, d), (c - 2, d), (c - 5, b + 9), (a + 5, b + 9)], '#2a5ac8'), p.ell(a + 3, b + 1, c - 3, b + 5, '#c89a3a')))
    p.rect(30, 28, 58, 29, '#c89a3a'); p.rect(32, 30, 34, 40, '#3a2a1a'); p.rect(54, 30, 56, 40, '#3a2a1a'); p.rect(30, 30, 58, 33, '#6a1e22')
    p.save('art')

def charity(level):
    p = Pix(W, H); sky(p, '#9ab4cc', '#ece4d4') if level else sky(p, '#5a6a8a', '#c8c4c8'); clouds(p, 70 + level)
    if level == 0:  # alms: snowy street, basket of bread, coal sack
        p.rect(0, 34, W, H, '#e8eef2'); p.dith(0, 34, W - 1, H - 1, '#e8eef2', '#c8d2da', 0.3)
        p.rect(4, 8, 40, 34, '#7a4f3a'); windows(p, 8, 12, 5, 3, 6, 7, w=3, h=4, seed=71)
        p.ell(44, 30, 64, 42, '#8a6a3a'); p.ell(46, 28, 62, 34, '#b8925a')
        for x in (48, 53, 58): p.ell(x, 26, x + 5, 31, '#d8a860'); p.px(x + 2, 27, '#f4d090')
        p.rect(68, 30, 80, 44, '#3a3a3a'); p.rect(68, 28, 80, 30, '#6a6a6a')
        r = random.Random(3)
        for _ in range(40): p.px(r.randint(0, W - 1), r.randint(0, 33), '#ffffff')
    else:
        ground(p, 42, '#7b9a46', '#4d6b2a')
        big = level == 2
        x0, x1 = (6, 82) if big else (16, 72)
        p.rect(x0, 14, x1, 42, '#a8644a' if big else '#d8d0bc'); p.rect(x0 - 1, 12, x1 + 1, 14, '#5a3a2a')
        windows(p, x0 + 3, 17, (x1 - x0 - 4) // 6, 3, 6, 8, w=3, h=5, seed=72 + level)
        p.poly([(36, 14), (52, 14), (44, 6)], '#5a3a2a'); p.ell(41, 8, 47, 13, '#efe6d0')
        p.rect(40, 32, 48, 42, '#3a2a1a')
        if big:
            for x in (22, 28, 62, 68):
                p.ell(x, 35, x + 3, 38, '#e8c8a8'); p.rect(x, 38, x + 3, 42, '#3a5a8a' if x % 3 else '#8a3a3a')
        else:
            p.rect(52, 34, 60, 37, '#efe6d0'); p.rect(55, 31, 57, 40, '#c33')
    p.save(f'charity-{level}')

def trip(level):
    p = Pix(W, H)
    if level == 0:  # Saratoga: grand hotel veranda, elms
        sky(p, '#86b4d8', '#f3ead0'); clouds(p, 80); ground(p, 42, '#8aa64a', '#5a7a2e')
        p.rect(8, 12, 80, 42, '#efe6d0'); p.poly([(6, 12), (82, 12), (76, 5), (12, 5)], '#6a3a2a')
        windows(p, 11, 15, 12, 2, 6, 7, w=3, h=4, seed=81)
        p.rect(6, 30, 82, 31, '#6a3a2a')
        for x in range(8, 82, 5): p.rect(x, 31, x, 42, '#ffffff')
        for x in (4, 84): tree(p, x, 22, 7)
    elif level == 1:  # Europe: Roman ruins and an easel
        sky(p, '#e8b070', '#f6e8c8'); ground(p, 40, '#b8a070', '#8a7448')
        p.rect(10, 14, 50, 40, '#c8b08a')
        for k in range(4):
            x = 12 + k * 10; p.rect(x, 20, x + 6, 32, '#6a5a44'); p.ell(x, 17, x + 6, 23, '#6a5a44')
        p.rect(10, 10, 50, 14, '#b89a76'); p.poly([(50, 10), (54, 10), (54, 40), (50, 40)], '#9a8466')
        p.line([(66, 44), (70, 22)], '#5a3a22'); p.line([(78, 44), (74, 22)], '#5a3a22'); p.line([(72, 44), (72, 26)], '#5a3a22')
        p.rect(64, 24, 80, 36, '#c89a3a'); p.rect(65, 25, 79, 35, '#efe6d0'); p.vgrad(66, 26, 78, 34, ['#e8b070', '#6a5a44'])
        tree(p, 58, 26, 3, '#4a6a2a', '#2e4a1e'); p.rect(57, 18, 59, 34, '#2e4a1e')
    elif level == 2:  # Nile: pyramids and a dahabeah
        sky(p, '#e0a050', '#f8e8b8'); p.ell(60, 6, 70, 16, '#fff2c0')
        p.rect(0, 30, W, 36, '#d8b878'); sea(p, 36, '#3a7a8a', '#1e4a5a', seed=9)
        p.poly([(8, 30), (24, 12), (40, 30)], '#c89a50'); p.poly([(24, 12), (40, 30), (30, 30)], '#a87a3a')
        p.poly([(34, 30), (46, 17), (58, 30)], '#c89a50'); p.poly([(46, 17), (58, 30), (50, 30)], '#a87a3a')
        p.poly([(50, 44), (80, 44), (76, 48), (54, 48)], '#6a3a22'); p.line([(66, 44), (66, 22)], INK)
        p.poly([(66, 22), (82, 40), (58, 42)], '#f4ecd8')
    else:  # Alaska: glacier, peaks, steamer
        sky(p, '#7aa8d0', '#e6eef2'); p.poly([(0, 30), (16, 8), (30, 24), (46, 4), (64, 22), (76, 10), (88, 26), (88, 34), (0, 34)], '#7a8a9a')
        for a, b, c in (((16, 8), (12, 14), (20, 13)), ((46, 4), (41, 11), (51, 11)), ((76, 10), (72, 15), (80, 15))): p.poly([a, b, c], '#ffffff')
        p.poly([(30, 34), (40, 20), (54, 34)], '#d8eef6'); p.dith(30, 26, 54, 34, '#d8eef6', '#a8d0e4', 0.3)
        sea(p, 34, '#2a5a7a', '#142e44', seed=11)
        p.poly([(12, 38), (46, 38), (42, 43), (16, 43)], '#1d2633'); p.rect(18, 33, 40, 38, '#f4f0e4'); p.rect(28, 27, 31, 33, '#2a2a2a'); p.rect(28, 27, 31, 28, '#c33')
        for k in range(5): p.ell(60 + k * 4, 40 + (k % 2), 62 + k * 4, 41 + (k % 2), '#f4f8fa')
    p.save(f'trip-{level}')

# ---------------------------------------------------------------- paintings
FRAME, FRAME_D, FRAME_L = '#c89a3a', '#7a5a1a', '#f2d37a'

def framed(name, w, h, paint):
    """A canvas w x h in a carved gilt frame."""
    b = 3
    p = Pix(w + 2 * b, h + 2 * b, FRAME)
    p.rect(0, 0, w + 2 * b - 1, 0, FRAME_L); p.rect(0, 0, 0, h + 2 * b - 1, FRAME_L)
    p.rect(0, h + 2 * b - 1, w + 2 * b - 1, h + 2 * b - 1, FRAME_D); p.rect(w + 2 * b - 1, 0, w + 2 * b - 1, h + 2 * b - 1, FRAME_D)
    p.rect(b - 1, b - 1, w + b, h + b, FRAME_D)
    for i in range(2, w + 2 * b - 2, 3): p.px(i, 1, FRAME_L); p.px(i, h + 2 * b - 2, '#a07a2a')
    inner = Pix(w, h); paint(inner)
    p.im.paste(inner.im, (b, b)); p.save('painting-' + name)

def face(p, x, y, w, h, skin='#d8a880', shade='#a8704a'):
    p.ell(x, y, x + w, y + h, shade)
    p.ell(x, y, x + w - 2, y + h, skin)
    ey = y + h * 2 // 5
    p.px(x + w // 3, ey, INK); p.px(x + w * 2 // 3, ey, INK)
    p.px(x + w // 2, y + h * 3 // 4, shade)

def p_mill(p):
    p.vgrad(0, 0, p.w - 1, p.h - 1, ['#f2c870', '#c8883a', '#6a4422', '#2a1c10'])
    p.poly([(0, 28), (20, 22), (40, 23), (52, 26), (52, 38), (0, 38)], '#2a1e12')
    p.rect(26, 10, 31, 24, '#1a120a'); p.poly([(24, 11), (33, 11), (28, 6)], '#1a120a')
    for a, b in (((28, 9), (16, 0)), ((28, 9), (40, 2)), ((28, 9), (18, 19)), ((28, 9), (39, 18))): p.line([a, b], '#1a120a')
    p.rect(0, 32, 52, 38, '#3a2e22'); p.line([(2, 33), (20, 33)], '#c8883a')

def p_aristotle(p):
    p.vgrad(0, 0, p.w - 1, p.h - 1, ['#3a2a18', '#1a120a'])
    p.ell(4, 18, 13, 28, '#d8ccb0'); p.rect(5, 28, 12, 34, '#bcae90')
    p.poly([(10, 46), (36, 46), (34, 24), (14, 24)], '#1a1410'); p.poly([(20, 24), (34, 24), (36, 46), (26, 46)], '#efe6d0')
    p.dith(20, 24, 36, 46, '#efe6d0', '#c8b890', 0.4)
    face(p, 17, 9, 10, 13); p.rect(17, 18, 27, 24, '#3a2a1a')
    p.ell(13, 3, 31, 11, '#141010'); p.rect(15, 6, 29, 9, '#141010')
    for k in range(6): p.px(18 + k * 2, 25 + k * 2, '#f2d37a'); p.px(19 + k * 2, 25 + k * 2, '#c89a3a')
    p.ell(12, 26, 16, 30, '#d8a880')

def p_selfportrait(p):
    p.vgrad(0, 0, p.w - 1, p.h - 1, ['#4a3420', '#1e140c'])
    p.poly([(4, 46), (36, 46), (32, 24), (8, 24)], '#8a5a24'); p.dith(4, 30, 36, 46, '#8a5a24', '#6a4018', 0.4)
    p.rect(14, 24, 26, 30, '#c8302a'); p.rect(15, 24, 25, 25, '#efe6d0')
    face(p, 14, 10, 12, 14, '#c89870', '#8a5a3a'); p.ell(11, 5, 29, 12, '#141010')
    p.ell(10, 36, 16, 42, '#c89870')

def p_halsman(p):
    p.vgrad(0, 0, p.w - 1, p.h - 1, ['#7a7466', '#4a463e'])
    p.poly([(4, 46), (36, 46), (32, 24), (8, 24)], '#141414'); p.rect(12, 22, 28, 25, '#f4f0e4'); p.poly([(12, 25), (28, 25), (26, 28), (14, 28)], '#e4dcc8')
    face(p, 14, 8, 12, 14); p.rect(13, 6, 27, 9, '#3a2a1a'); p.rect(17, 19, 23, 21, '#6a4a2a')

def p_cavalier(p):
    p.vgrad(0, 0, p.w - 1, p.h - 1, ['#a89a80', '#7a6e5a'])
    p.poly([(2, 46), (38, 46), (34, 24), (6, 24)], '#2a2018'); p.dith(4, 28, 20, 46, '#2a2018', '#c8783a', 0.35); p.dith(6, 30, 16, 40, '#c8783a', '#f2d37a', 0.3)
    p.poly([(10, 22), (30, 22), (32, 28), (8, 28)], '#efe6d0'); p.dith(10, 23, 30, 27, '#efe6d0', '#c8c0a8', 0.4)
    face(p, 15, 10, 11, 12); p.line([(17, 18), (19, 17)], '#3a2a1a'); p.line([(22, 17), (24, 18)], '#3a2a1a')
    p.ell(6, 2, 36, 10, '#141010'); p.ell(12, 0, 28, 7, '#141010')

def p_grimaldi(p):
    p.vgrad(0, 0, p.w - 1, p.h - 1, ['#5a5a52', '#2a2a26'])
    p.rect(0, 0, 8, 46, '#4a4a44'); p.rect(30, 0, 36, 46, '#3a3a36')
    p.ell(4, 0, 34, 10, '#a8201e'); p.dith(4, 0, 34, 6, '#a8201e', '#7a1414', 0.3); p.line([(19, 5), (19, 12)], '#3a2a1a')
    p.poly([(10, 46), (28, 46), (24, 16), (14, 16)], '#141010'); p.rect(14, 15, 24, 17, '#efe6d0')
    face(p, 15, 7, 8, 9); p.rect(30, 28, 35, 46, '#4a2a1a'); p.ell(30, 23, 35, 28, '#6a4a2a')

def p_blueboy(p):
    p.vgrad(0, 0, p.w - 1, p.h - 1, ['#6a7a8a', '#8a7a5a', '#4a4a2a'])
    p.ell(0, 26, 12, 40, '#3a4a2a'); p.ell(26, 24, 36, 38, '#3a4a2a')
    p.poly([(12, 40), (24, 40), (24, 14), (12, 14)], '#3a7ac8'); p.dith(12, 14, 24, 40, '#3a7ac8', '#8ac0f0', 0.3); p.dith(18, 14, 24, 40, '#3a7ac8', '#1e4a8a', 0.3)
    p.rect(13, 40, 15, 46, '#3a7ac8'); p.rect(21, 40, 23, 46, '#3a7ac8')
    p.rect(13, 13, 23, 15, '#efe6d0'); face(p, 14, 4, 8, 9); p.ell(11, 1, 25, 6, '#141010'); p.px(26, 4, '#efe6d0')

def p_holyfamily(p):
    p.vgrad(0, 0, p.w - 1, p.h - 1, ['#3a2a1a', '#1a120a'])
    p.poly([(2, 38), (24, 38), (20, 14), (6, 14)], '#a8201e'); face(p, 8, 6, 9, 10)
    p.poly([(16, 38), (44, 38), (40, 18), (20, 18)], '#2a4a8a'); face(p, 26, 10, 9, 10, '#e8c0a0'); p.ell(24, 8, 37, 14, '#5a3a1a')
    p.ell(14, 22, 26, 32, '#f0c8a0'); p.ell(17, 18, 23, 24, '#f0c8a0'); p.ell(42, 6, 50, 14, '#d8a880'); p.rect(42, 14, 50, 30, '#6a5a2a')
    p.ell(30, 4, 38, 7, '#f2d37a')

def p_philip(p):
    p.vgrad(0, 0, p.w - 1, p.h - 1, ['#4a3a2a', '#2a2018'])
    p.poly([(2, 46), (38, 46), (34, 22), (6, 22)], '#a83a2a'); p.dith(2, 22, 38, 46, '#a83a2a', '#e8d0b0', 0.28)
    p.rect(12, 20, 26, 23, '#efe6d0'); face(p, 13, 6, 12, 15, '#e8c0a0'); p.rect(12, 3, 26, 8, '#8a6a3a')
    p.rect(14, 18, 24, 21, '#e8c0a0'); p.line([(15, 17), (18, 16)], '#6a4a2a'); p.line([(20, 16), (23, 17)], '#6a4a2a')
    p.rect(6, 34, 10, 38, '#e8c0a0'); p.line([(8, 30), (8, 44)], '#3a2a1a')

def p_colonna(p):
    p.vgrad(0, 0, p.w - 1, p.h - 1, ['#8ab0d8', '#e8dcc0'])
    p.rect(10, 6, 30, 30, '#6a3a2a'); p.ell(10, 0, 30, 14, '#6a3a2a')
    p.poly([(10, 34), (30, 34), (26, 14), (14, 14)], '#2a4aa8'); p.rect(15, 14, 25, 20, '#c8302a'); face(p, 16, 5, 8, 9); p.ell(14, 2, 26, 6, '#f2d37a'); face(p, 16, 5, 8, 9)
    p.ell(17, 18, 23, 26, '#f0c8a0')
    for x, c in ((2, '#8a6a2a'), (32, '#4a7a3a')): p.rect(x, 22, x + 6, 44, c); p.ell(x, 15, x + 6, 22, '#d8a880')
    p.rect(0, 40, 40, 46, '#a89070')

def p_more(p):
    p.vgrad(0, 0, p.w - 1, p.h - 1, ['#2a6a4a', '#1a4a32'])
    p.rect(0, 0, 40, 2, '#a8201e')
    p.poly([(2, 46), (38, 46), (34, 22), (6, 22)], '#5a3a22'); p.dith(2, 22, 38, 34, '#5a3a22', '#8a6a4a', 0.4)
    p.rect(6, 34, 34, 46, '#a8201e'); p.dith(6, 34, 34, 46, '#a8201e', '#6a1414', 0.3)
    for k in range(9): p.px(12 + k * 2, 24 + abs(4 - k), '#f2d37a')
    face(p, 14, 8, 12, 14); p.ell(12, 4, 28, 11, '#141010'); p.rect(15, 19, 25, 22, '#4a3a2a')

def p_slaveship(p):
    p.vgrad(0, 0, p.w - 1, 24, ['#f8e080', '#e8803a', '#a8301e'])
    p.ell(20, 8, 34, 18, '#fff2c0')
    sea_ = ['#a8401e', '#6a2a1a', '#2a3a3a']
    p.vgrad(0, 24, p.w - 1, p.h - 1, sea_)
    r = random.Random(4)
    for _ in range(40): x, y = r.randint(0, 51), r.randint(24, 37); p.line([(x, y), (x + 2, y - 1)], '#e8803a')
    p.poly([(4, 26), (16, 26), (14, 29), (6, 29)], '#1a120a'); p.line([(8, 26), (8, 12)], '#1a120a'); p.line([(12, 26), (12, 15)], '#1a120a')

def p_wheat(p):
    p.vgrad(0, 0, p.w - 1, 22, ['#6a8ab0', '#d8dce0'])
    clouds(p, 9, 5, '#f4f1e8', '#9aa8b8')
    p.vgrad(0, 22, p.w - 1, p.h - 1, ['#c8a040', '#8a6a24'])
    p.poly([(22, 38), (30, 38), (28, 22), (26, 22)], '#9a8a6a')
    for x in (6, 44): tree(p, x, 18, 4, '#3a5a2a', '#24381a')
    p.ell(30, 26, 32, 28, '#3a2a1a')

def p_pastoral(p):
    p.vgrad(0, 0, p.w - 1, p.h - 1, ['#d8c890', '#f2dca0', '#8a9a6a', '#3a4a2a'])
    p.poly([(14, 22), (26, 16), (38, 22)], '#8aa0b0')
    p.ell(18, 24, 40, 30, '#a8c0c8')
    for x, s in ((2, 9), (8, 7), (46, 8)): tree(p, x, 14, s, '#3a4a2a', '#24301a')
    for x in (20, 24): p.ell(x, 32, x + 2, 34, '#efe6d0')

def p_eucharist(p):
    p.rect(0, 0, p.w, p.h, '#c8b890')
    p.ell(0, 0, p.w - 1, p.h - 1, '#e8dcb8')
    p.poly([(6, 38), (24, 38), (22, 14), (10, 14)], '#2a4aa8'); p.rect(11, 14, 21, 18, '#c8302a'); face(p, 12, 4, 8, 10, '#f0d0b0'); p.ell(11, 2, 21, 5, '#f2d37a')
    p.ell(10, 24, 18, 32, '#f0c8a0'); p.ell(26, 6, 36, 34, '#a8301e'); face(p, 27, 4, 8, 9, '#f0d0b0'); p.ell(26, 2, 36, 7, '#c89a3a')
    p.rect(24, 30, 32, 34, '#f2d37a'); p.ell(20, 32, 26, 36, '#5a2a6a')

def p_immaculate(p):
    p.vgrad(0, 0, p.w - 1, p.h - 1, ['#f8e8a0', '#e8b860', '#c88a4a'])
    p.poly([(10, 40), (26, 40), (24, 12), (12, 12)], '#f4f0e4'); p.poly([(8, 42), (16, 18), (26, 20), (30, 42)], '#3a6ac8')
    face(p, 13, 3, 9, 10, '#f0d0b0'); p.ell(11, 2, 24, 8, '#6a4a2a'); face(p, 13, 4, 9, 9, '#f0d0b0')
    p.ell(8, 40, 28, 44, '#e8e0c0'); p.ell(10, 39, 26, 42, '#f8e8a0')
    for x, y in ((3, 8), (30, 6), (2, 30), (31, 28)): p.ell(x, y, x + 4, y + 4, '#f0c8a0')

def p_pitcher(p):
    p.rect(0, 0, p.w, p.h, '#c8c4b0'); p.dith(0, 0, p.w - 1, p.h - 1, '#d8d4c0', '#b8b4a0', 0.3)
    p.rect(0, 2, 10, 26, '#8ab0c8'); p.dith(0, 2, 10, 26, '#8ab0c8', '#c8dce8', 0.4); p.rect(0, 2, 10, 3, '#6a5a3a')
    p.rect(26, 6, 40, 12, '#6a7a8a')
    p.poly([(10, 46), (28, 46), (24, 18), (14, 18)], '#3a5ab8'); p.rect(14, 18, 24, 26, '#e8c84a')
    p.poly([(12, 6), (26, 6), (24, 18), (14, 18)], '#f4f0e4'); face(p, 15, 8, 8, 9, '#f0d0b0')
    p.rect(0, 34, 16, 46, '#a8301e'); p.dith(0, 34, 16, 46, '#a8301e', '#3a5ab8', 0.25)
    p.ell(6, 26, 12, 34, '#c8a040'); p.ell(4, 32, 14, 36, '#c8a040')

def p_europa(p):
    p.vgrad(0, 0, p.w - 1, 22, ['#a8b8d8', '#f0c8a0'])
    p.poly([(30, 22), (40, 14), (52, 22)], '#7a8a9a')
    p.vgrad(0, 22, p.w - 1, p.h - 1, ['#4a7a8a', '#1e3a4a'])
    p.ell(4, 22, 30, 32, '#f4f0e4'); p.ell(24, 20, 32, 27, '#f4f0e4'); p.px(30, 22, INK)
    p.poly([(10, 14), (22, 22), (14, 26), (6, 22)], '#f0d0b0'); p.ell(8, 10, 14, 16, '#f0d0b0'); p.line([(14, 12), (24, 4)], '#c8302a'); p.line([(15, 13), (24, 6)], '#c8302a')
    for x, y in ((34, 4), (42, 8)): p.ell(x, y, x + 4, y + 4, '#f0c8a0')
    p.ell(40, 30, 50, 36, '#5a6a3a')

def tiles():
    rooms(); townhouse(); mansion(); cottage(); art_tile(); opera()
    for i in range(3): yacht(i); railcar(i); trotters(i); charity(i)
    for i in range(4): church(i); university(i); trip(i)

def paintings():
    L, P = (52, 38), (40, 46)
    framed('mill', *L, p_mill); framed('aristotle', *P, p_aristotle); framed('selfportrait', *P, p_selfportrait)
    framed('pitcher', *P, p_pitcher); framed('europa', *L, p_europa); framed('halsman', *P, p_halsman)
    framed('grimaldi', 36, 46, p_grimaldi); framed('blueboy', 36, 46, p_blueboy); framed('holyfamily', *L, p_holyfamily)
    framed('philip', *P, p_philip); framed('colonna', *P, p_colonna); framed('more', *P, p_more)
    framed('slaveship', *L, p_slaveship); framed('wheat', *L, p_wheat); framed('pastoral', *L, p_pastoral)
    framed('eucharist', 40, 40, p_eucharist); framed('immaculate', 36, 46, p_immaculate); framed('cavalier', *P, p_cavalier)

if __name__ == '__main__':
    tiles(); paintings()
    print('wrote', len(os.listdir(OUT)), 'files')
