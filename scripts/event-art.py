"""Pixel pictures for the event pop-ups, in the same early-2000s manner as the
Spending tiles (scripts/spending-art.py): small canvases, a muted palette,
banded gradients with dithered seams, and hard edges.
Run: python3 scripts/event-art.py  (writes src/assets/events/*.png)."""
import importlib.util, math, os, random
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
_spec = importlib.util.spec_from_file_location('spending_art', os.path.join(HERE, 'spending-art.py'))
sa = importlib.util.module_from_spec(_spec); _spec.loader.exec_module(sa)
Pix, hexc, mix, INK = sa.Pix, sa.hexc, sa.mix, sa.INK
sky, clouds, ground, windows, tree, horse = sa.sky, sa.clouds, sa.ground, sa.windows, sa.tree, sa.horse

OUT = os.path.join(HERE, '..', 'src', 'assets', 'events')
os.makedirs(OUT, exist_ok=True)

W, H = 96, 56
SKIN, SKIN_S = '#e8c8a8', '#c8987a'
COAT, COAT2, YOU = '#262a36', '#3e3a4e', '#a8302a'
WOOD, WOOD_D, WOOD_L = '#7a4f3a', '#4a2e1e', '#a8784a'
MARBLE, MARBLE_S = '#e6dcc7', '#b8aa90'
CARPET, CARPET_D = '#7a1e22', '#5a1418'
GOLD, GILT, GILT_D = '#f2d37a', '#c89a3a', '#8a6420'
PAPER, LAMP, FIRE = '#efe6d0', '#f6e3a6', '#e8803a'
NIGHT, DUSK = '#1e2236', '#4a3e5e'

def dark(col, t=0.35):
    return mix(hexc(col) if isinstance(col, str) else col, (0, 0, 0), t)

def light(col, t=0.3):
    return mix(hexc(col) if isinstance(col, str) else col, (255, 255, 255), t)

def save(p, name):
    p.im.save(os.path.join(OUT, name + '.png'), optimize=True)

# ---------------------------------------------------------------- figures
def man(p, x, y, coat=COAT, hat='top', arm=False, face='right'):
    """A man standing, 7 wide and 18 tall from the crown of his hat."""
    p.ell(x + 1, y + 3, x + 5, y + 8, SKIN_S); p.ell(x + 1, y + 3, x + 4, y + 8, SKIN)
    p.px(x + (4 if face == 'right' else 2), y + 5, INK)
    if hat == 'top': p.rect(x + 1, y, x + 5, y + 3, INK); p.rect(x, y + 3, x + 6, y + 3, INK); p.rect(x + 1, y + 2, x + 5, y + 2, '#3a3040')
    elif hat == 'cap':
        p.rect(x + 1, y + 2, x + 5, y + 3, '#4a3a2a')
        p.rect(*((x + 4, y + 3, x + 7, y + 3) if face == 'right' else (x - 1, y + 3, x + 2, y + 3)), '#3a2a1a')
    elif hat == 'bare': p.rect(x + 1, y + 2, x + 5, y + 3, '#4a3424')
    p.rect(x, y + 9, x + 6, y + 15, coat); p.rect(x + 5, y + 9, x + 6, y + 15, dark(coat))
    p.rect(x + 1, y + 9, x + 1, y + 15, light(coat, 0.15))
    p.px(x + 3, y + 9, PAPER); p.px(x + 3, y + 10, PAPER)
    p.rect(x + 1, y + 16, x + 2, y + 17, INK); p.rect(x + 4, y + 16, x + 5, y + 17, INK)
    if arm:
        ax = x + 7 if face == 'right' else x - 1
        p.rect(ax, y + 4, ax, y + 10, coat); p.rect(ax, y + 2, ax, y + 3, SKIN)

def seated(p, x, y, coat=COAT, arm=False, hat=True):
    """A man in his seat seen from behind: hat, head and shoulders."""
    p.ell(x - 1, y + 4, x + 6, y + 10, coat); p.ell(x + 4, y + 4, x + 6, y + 10, dark(coat))
    p.ell(x + 1, y + 1, x + 4, y + 5, '#4a3424')
    if hat: p.rect(x + 1, y - 2, x + 4, y + 1, INK); p.rect(x, y + 1, x + 5, y + 1, INK)
    if arm: p.rect(x + 6, y - 3, x + 6, y + 5, coat); p.rect(x + 6, y - 5, x + 6, y - 4, SKIN)

def woman(p, x, y, dress='#3a5a8a', apron=False):
    """A woman in a long dress, 9 wide and 22 tall."""
    p.ell(x + 3, y, x + 6, y + 3, '#5a3a22'); p.ell(x + 3, y + 2, x + 6, y + 6, SKIN)
    p.rect(x + 3, y + 7, x + 6, y + 12, dress)
    p.poly([(x + 3, y + 12), (x + 6, y + 12), (x + 9, y + 21), (x, y + 21)], dress)
    p.poly([(x + 6, y + 12), (x + 9, y + 21), (x + 7, y + 21)], dark(dress, 0.3))
    if apron: p.rect(x + 3, y + 12, x + 6, y + 19, PAPER)

def loco(p, x, y, body='#2e5a3a', trim=GILT):
    """An American 4-4-0 facing right, 37 wide and 21 tall."""
    p.rect(x, y + 2, x + 10, y + 14, '#8a2a22'); p.rect(x + 9, y + 2, x + 10, y + 14, '#6a1e18')
    p.rect(x - 1, y, x + 11, y + 2, INK); p.rect(x + 2, y + 4, x + 7, y + 8, LAMP)
    p.rect(x + 11, y + 7, x + 30, y + 14, body); p.rect(x + 11, y + 7, x + 30, y + 8, light(body)); p.rect(x + 11, y + 13, x + 30, y + 14, dark(body))
    for bx in (x + 15, x + 21, x + 27): p.rect(bx, y + 7, bx, y + 14, trim)
    p.ell(x + 17, y + 4, x + 21, y + 8, trim); p.px(x + 18, y + 5, GOLD)
    p.poly([(x + 24, y - 2), (x + 31, y - 2), (x + 29, y + 3), (x + 26, y + 3)], INK); p.rect(x + 26, y + 3, x + 28, y + 7, INK)
    p.rect(x + 29, y + 3, x + 32, y + 6, '#3a3a3a'); p.rect(x + 31, y + 4, x + 32, y + 5, '#fff2b0')
    p.rect(x, y + 15, x + 32, y + 16, INK)
    p.poly([(x + 31, y + 15), (x + 36, y + 20), (x + 31, y + 20)], '#8a2a22')
    for wx in (x + 2, x + 11):
        p.ell(wx, y + 13, wx + 7, y + 20, '#1a1a1a'); p.ell(wx + 2, y + 15, wx + 5, y + 18, '#8a2a22')
    for wx in (x + 21, x + 26): p.ell(wx, y + 16, wx + 4, y + 20, '#1a1a1a')
    p.line([(x + 5, y + 17), (x + 15, y + 17)], '#c8c8c8')

def coach(p, x, y, body='#6e2a24', trim='#d8b45a'):
    """A passenger car, 29 wide and 21 tall."""
    p.rect(x + 4, y, x + 24, y + 2, '#3a3a3a'); p.rect(x, y + 2, x + 28, y + 4, '#2a2a2a')
    p.rect(x, y + 5, x + 28, y + 15, body); p.rect(x, y + 11, x + 28, y + 11, trim); p.rect(x, y + 15, x + 28, y + 15, trim)
    windows(p, x + 2, y + 6, 6, 1, 4, 1, w=2, h=3, seed=x, lit=LAMP, dark=LAMP)
    for wx in (x + 2, x + 7, x + 18, x + 23): p.ell(wx, y + 16, wx + 4, y + 20, '#1a1a1a'); p.px(wx + 2, y + 18, '#888888')

def track(p, y, x0=0, x1=W):
    for x in range(x0, x1, 4): p.rect(x, y, x + 2, y + 2, '#5a3a22')
    p.line([(x0, y), (x1, y)], '#9aa0a6')

def smoke(p, x, y, n=5, dirx=-1):
    r = random.Random(x * 31 + y)
    for i in range(n):
        cx, cy, s = x + dirx * (i * 5 + r.randint(0, 2)), y - i * 3 - r.randint(0, 1), 2 + i * 2 // 3
        for k in (-1, 1):
            p.ell(cx + k * s // 2 - s, cy - s + 1, cx + k * s // 2 + s, cy + s, '#8a8e98')
        for k in (-1, 1):
            p.ell(cx + k * s // 2 - s, cy - s, cx + k * s // 2 + s - 1, cy + s - 1, '#d4d6dc' if i % 2 else '#e8e8ec')

def flame(p, x, y, s=6):
    p.ell(x - s, y - s // 2, x + s, y + s, '#c8501e')
    p.poly([(x - s, y + s // 2), (x - s // 2, y - s * 2), (x, y - s), (x + s // 3, y - s * 2 - 2), (x + s, y + s // 2)], FIRE)
    p.poly([(x - s // 2, y + s // 2), (x, y - s), (x + s // 2, y + s // 2)], '#ffd84a')

def column(p, x, y, h, w=5, col=MARBLE, shade=MARBLE_S):
    p.rect(x, y + 2, x + w - 1, y + h - 3, col); p.rect(x + w - 2, y + 2, x + w - 1, y + h - 3, shade); p.rect(x + 1, y + 2, x + 1, y + h - 3, light(col, 0.4))
    p.rect(x - 1, y, x + w, y + 1, col); p.rect(x - 1, y + h - 2, x + w, y + h - 1, shade)

def panels(p, y0, y1, step=12, base=WOOD_D, face=WOOD):
    p.vgrad(0, 0, W - 1, y1, [dark(base, 0.2), base])
    for x in range(2, W, step):
        p.rect(x, y0, x + step - 4, y1 - 4, face); p.rect(x + 1, y0 + 1, x + step - 5, y1 - 5, mix(hexc(face), hexc(base), 0.5))
        p.rect(x, y0, x + step - 4, y0, light(face, 0.2))

def flag(p, x, y, w=24, h=14):
    for k in range(7): p.rect(x, y + k * h // 7, x + w - 1, y + (k + 1) * h // 7 - 1, '#b03a32' if k % 2 == 0 else '#f4f0e4')
    p.rect(x, y, x + w * 2 // 5, y + h // 2, '#2a3e7a')
    for i in range(3):
        for j in range(2): p.px(x + 2 + i * 3, y + 2 + j * 3, '#f4f0e4')

def floor(p, y, top=WOOD, bot=WOOD_D):
    p.vgrad(0, y, W - 1, H - 1, [top, bot])
    for yy in range(y + 3, H, 4): p.line([(0, yy), (W, yy)], dark(top, 0.15))

def table(p, x0, x1, y, legs=10):
    p.rect(x0, y, x1, y + 4, WOOD); p.rect(x0, y, x1, y, WOOD_L); p.rect(x0, y + 4, x1, y + 4, WOOD_D)
    p.rect(x0 + 2, y + 5, x0 + 3, y + 4 + legs, WOOD_D); p.rect(x1 - 3, y + 5, x1 - 2, y + 4 + legs, WOOD_D)

def glow(p, x0, y0, x1, y1, base, lit=LAMP, t=0.3):
    """Lamplight: the wall dithered toward a colour halfway to the light, so the pattern stays soft."""
    base = hexc(base) if isinstance(base, str) else base
    p.dith(x0, y0, x1, y1, base, mix(base, hexc(lit) if isinstance(lit, str) else lit, 0.45), min(1, t * 1.6))

# ---------------------------------------------------------------- scenes
def charter():
    p = Pix(W, H); p.vgrad(0, 0, W - 1, 34, ['#d8ccb4', MARBLE_S])
    p.rect(0, 0, W, 5, WOOD_D); p.rect(0, 5, W, 5, GILT)
    for x in (4, 20, 70, 86): column(p, x, 6, 28)
    p.rect(30, 8, 66, 10, '#8a2a2a'); p.dith(30, 8, 66, 10, '#8a2a2a', '#6a1e1e', 0.3)
    flag(p, 36, 11, 24, 12)
    p.rect(28, 24, 68, 33, WOOD); p.rect(28, 24, 68, 24, WOOD_L); p.rect(28, 31, 68, 33, WOOD_D)
    man(p, 55, 9, arm=True, face='left')
    p.vgrad(0, 34, W - 1, H - 1, [CARPET, CARPET_D])
    for row in range(3):
        y = 36 + row * 7
        for i in range(11): seated(p, 2 + i * 9 + (row % 2) * 4, y, arm=(i * 7 + row * 3) % 5 < 2)
        p.rect(0, y + 6, W, y + 7, WOOD); p.rect(0, y + 6, W, y + 6, WOOD_L)
    save(p, 'charter')

def boardroom(p):
    panels(p, 4, 34)
    p.rect(0, 34, W, 35, WOOD_D); floor(p, 35, '#5a3a2a', '#3a2418')
    p.rect(0, 36, W, 37, dark('#5a3a2a', 0.2))

def won():
    p = Pix(W, H); boardroom(p)
    p.rect(38, 4, 57, 24, GILT); p.rect(39, 5, 56, 23, GILT_D); p.vgrad(40, 6, 55, 22, ['#3a3a4a', '#1a1a24'])
    p.ell(44, 8, 51, 15, SKIN_S); p.ell(44, 8, 50, 15, SKIN); p.poly([(41, 22), (54, 22), (52, 15), (43, 15)], '#1a1a1a')
    for i in range(5): man(p, 10 + i * 14, 22, arm=i % 2 == 0)
    man(p, 84, 20, YOU, arm=True, face='left')
    p.rect(6, 36, 82, 40, WOOD); p.rect(6, 36, 82, 36, WOOD_L); p.rect(6, 40, 82, 41, WOOD_D)
    for x in (8, 78): p.rect(x, 42, x + 2, 52, WOOD_D)
    for x in (18, 38, 58): p.rect(x, 37, x + 6, 38, PAPER)
    p.rect(68, 37, 73, 38, WOOD_L); p.rect(70, 35, 71, 36, WOOD_D)
    save(p, 'won')

def lost():
    p = Pix(W, H); boardroom(p)
    p.rect(76, 4, 92, 35, WOOD_D); p.vgrad(78, 6, 90, 35, ['#f6e8b0', '#e8c870']); p.poly([(78, 6), (82, 8), (82, 35), (78, 35)], '#6a4630')
    glow(p, 70, 35, 94, 42, '#5a3a2a', '#c8a060', 0.35)
    for i in range(4): man(p, 8 + i * 13, 22, face='right')
    p.rect(2, 36, 60, 40, WOOD); p.rect(2, 36, 60, 36, WOOD_L); p.rect(2, 40, 60, 41, WOOD_D)
    for x in (4, 56): p.rect(x, 42, x + 2, 52, WOOD_D)
    p.rect(62, 24, 69, 38, '#6a2a22'); p.rect(62, 24, 69, 25, WOOD_D); p.rect(62, 38, 63, 46, WOOD_D); p.rect(68, 38, 69, 46, WOOD_D)
    man(p, 82, 18, YOU, face='right')
    save(p, 'lost')

def opened():
    p = Pix(W, H); sky(p, '#6d9bc9', '#e8e4d8', 32); clouds(p, 101, 6)
    p.ell(-10, 22, 40, 42, '#5a7a4a'); p.ell(30, 24, 70, 40, '#6a8a52'); p.ell(60, 20, 110, 42, '#5a7a4a')
    ground(p, 32, '#7b9a46', '#4d6b2a'); track(p, 48)
    coach(p, 20, 27); p.rect(49, 43, 52, 44, INK); loco(p, 52, 27)
    smoke(p, 78, 20, 6)
    for i in range(7): p.rect(64 + i * 3, 33, 65 + i * 3, 34, ['#b03a32', '#f4f0e4', '#2a3e7a'][i % 3])
    p.line([(63, 33), (84, 33)], INK)
    for i in range(8): man(p, 2 + i * 7, 36 + (i % 2), hat='cap' if i % 3 == 0 else 'top', arm=i % 2 == 0, coat=[COAT, COAT2, '#4a3a2a'][i % 3])
    save(p, 'opened')

def panic():
    p = Pix(W, H); p.vgrad(0, 0, W - 1, 40, [NIGHT, DUSK, '#a8443a', '#e88a4a'])
    p.poly([(12, 11), (84, 11), (48, 2)], MARBLE); p.poly([(18, 10), (78, 10), (48, 4)], MARBLE_S)
    p.rect(10, 11, 86, 14, MARBLE); p.rect(10, 14, 86, 14, MARBLE_S)
    p.vgrad(12, 15, 84, 33, ['#3a3040', '#1e1a24'])
    for i in range(7): column(p, 13 + i * 12, 15, 19)
    for k, (a, b) in enumerate(((8, 88), (4, 92), (0, 96))): p.rect(a, 34 + k * 2, b, 35 + k * 2, MARBLE if k % 2 == 0 else MARBLE_S)
    p.vgrad(0, 40, W - 1, H - 1, ['#5a5450', '#3a3430'])
    for i in range(13): man(p, 1 + i * 7, 37 + (i % 2) * 2, arm=i % 3 != 1, face='left' if i % 2 else 'right', coat=[COAT, COAT2, '#3a2e26'][i % 3])
    p.rect(88, 6, 90, 24, '#c8302a'); p.poly([(84, 24), (94, 24), (89, 31)], '#c8302a')
    save(p, 'panic')

def strike():
    p = Pix(W, H); p.vgrad(0, 0, W - 1, 36, [NIGHT, '#3a2a3a', '#7a3a2a'])
    smoke(p, 74, 12, 6)
    p.rect(8, 16, 62, 36, '#8a4a34'); p.dith(8, 16, 62, 36, '#8a4a34', '#7a3e2a', 0.3); p.rect(6, 14, 64, 16, '#5a2e22')
    for i in range(4):
        x = 12 + i * 13
        p.rect(x, 24, x + 8, 36, '#1a1210'); p.ell(x, 20, x + 8, 28, '#1a1210')
        p.vgrad(x + 1, 26, x + 7, 36, ['#e8803a', '#7a2a1a'])
    for x, s in ((16, 6), (34, 7), (52, 5)): flame(p, x, 12, s)
    p.vgrad(0, 36, W - 1, H - 1, ['#4a3a2e', '#2a201a']); track(p, 52)
    for i in range(11): man(p, 3 + i * 8, 36 + (i % 2), hat='cap', coat=WOOD_D if i % 2 else COAT2, arm=i % 3 == 0)
    p.rect(68, 24, 84, 32, PAPER); p.rect(75, 32, 76, 37, WOOD_D)
    for yy in (26, 29): p.line([(70, yy), (82 - (yy % 3) * 2, yy)], INK)
    save(p, 'strike')

def wreck():
    p = Pix(W, H); sky(p, '#86a9cc', '#d8d4cc', 30); clouds(p, 107, 5)
    ground(p, 30, '#7b9a46', '#4d6b2a'); track(p, 44, 0, 40)
    r = random.Random(5)
    for x in range(40, W, 5): p.line([(x, 44 + r.randint(0, 3)), (x + 3, 44 + r.randint(0, 3))], '#9aa0a6')
    q = Pix(40, 26, '#ff00ff'); loco(q, 1, 3)
    rot = q.im.rotate(-18, resample=Image.NEAREST, expand=True, fillcolor=(255, 0, 255))
    m = Image.new('L', rot.size, 0); pr, pm = rot.load(), m.load()
    for yy in range(rot.size[1]):
        for xx in range(rot.size[0]): pm[xx, yy] = 0 if pr[xx, yy] == (255, 0, 255) else 255
    p.im.paste(rot, (48, 22), m)
    p.poly([(14, 40), (34, 34), (38, 44), (18, 50)], '#6e2a24'); p.poly([(14, 40), (34, 34), (35, 36), (15, 42)], '#2a2a2a')
    for k in range(4): p.px(20 + k * 4, 42 - k, LAMP)
    smoke(p, 74, 18, 5); flame(p, 70, 30, 4)
    man(p, 4, 30, hat='cap', arm=True, face='right', coat='#3a4a5a')
    save(p, 'wreck')

def court():
    p = Pix(W, H); panels(p, 4, 38, 16)
    for x in (6, 86): column(p, x, 2, 36)
    p.vgrad(26, 2, 70, 14, ['#2a3e7a', '#1e2a5a']); p.rect(26, 2, 70, 3, GILT)
    p.ell(42, 4, 54, 13, GILT); p.ell(44, 6, 52, 11, '#e8c870')
    man(p, 45, 14, coat='#141414', hat='bare')
    p.rect(22, 24, 74, 38, WOOD); p.rect(22, 24, 74, 25, WOOD_L); p.rect(24, 28, 72, 36, WOOD_D); p.rect(25, 29, 71, 35, WOOD)
    p.rect(56, 22, 61, 23, WOOD_L); p.rect(58, 20, 59, 21, WOOD_D)
    p.rect(30, 22, 38, 23, PAPER)
    floor(p, 38, '#5a3a2a', '#3a2418')
    for i in range(6): seated(p, 5 + i * 15, 44, coat=[COAT, COAT2][i % 2])
    save(p, 'court')

def election():
    p = Pix(W, H); p.vgrad(0, 0, W - 1, 40, ['#d8ccb4', '#b8aa90']); p.rect(0, 0, W, 4, WOOD_D); p.rect(0, 4, W, 4, GILT)
    p.rect(6, 8, 22, 26, WOOD_D); p.vgrad(8, 10, 20, 24, ['#a8c8e0', '#e8eef0']); p.rect(14, 10, 14, 24, WOOD_D); p.rect(8, 17, 20, 17, WOOD_D)
    p.rect(58, 5, 58, 28, '#3a2a1a'); flag(p, 59, 6, 28, 14)
    for x in (28, 40): p.rect(x, 10, x + 8, 20, PAPER); p.rect(x + 1, 11, x + 7, 12, '#2a3e7a'); p.line([(x + 1, 15), (x + 7, 15)], '#6a6a6a'); p.line([(x + 1, 17), (x + 6, 17)], '#6a6a6a')
    floor(p, 40)
    p.rect(64, 30, 84, 40, WOOD_L); p.rect(64, 30, 84, 30, WOOD); p.rect(64, 40, 84, 41, WOOD_D)
    p.rect(66, 42, 67, 50, WOOD_D); p.rect(81, 42, 82, 50, WOOD_D)
    p.rect(68, 26, 80, 30, '#8a6a4a'); p.rect(68, 26, 80, 26, '#a8886a'); p.rect(72, 27, 76, 27, INK); p.rect(73, 23, 75, 26, PAPER)
    for i in range(7): man(p, 4 + i * 8, 30, face='right', arm=i == 6, coat=[COAT, COAT2, '#4a3a2a', '#2a3a4a'][i % 4])
    save(p, 'election')

def defected():
    p = Pix(W, H); p.vgrad(0, 0, W - 1, 34, ['#1a120c', '#3a2418'])
    p.rect(6, 6, 24, 20, WOOD_D); p.vgrad(8, 8, 22, 18, [NIGHT, '#2a3050']); p.rect(15, 8, 15, 18, WOOD_D); p.rect(8, 13, 22, 13, WOOD_D); p.px(19, 10, '#ffffff'); p.px(10, 15, '#c8c8e0')
    p.rect(78, 4, 94, 36, '#120c08'); p.vgrad(80, 6, 92, 36, ['#f6e8b0', '#e8a04a']); p.poly([(80, 6), (85, 9), (85, 36), (80, 36)], '#3a2418')
    for y in range(12, 34):
        half = (y - 10) * 13 // 12
        glow(p, max(0, 48 - half), y, min(W - 1, 48 + half), y, (58, 36, 24), '#c8803a', 0.25 + 0.2 * (34 - y) / 22)
    p.rect(48, 0, 48, 6, INK); p.poly([(42, 10), (54, 10), (51, 6), (45, 6)], GILT); p.rect(44, 10, 52, 11, LAMP)
    floor(p, 34, '#4a2e1e', '#2a1a10')
    man(p, 28, 18, face='right', hat='bare', coat='#4a3a4a'); p.ell(26, 26, 37, 34, '#4a3a4a')
    man(p, 58, 18, face='left', coat='#141414')
    p.rect(22, 34, 72, 38, WOOD); p.rect(22, 34, 72, 34, WOOD_L); p.rect(25, 39, 26, 50, WOOD_D); p.rect(68, 39, 69, 50, WOOD_D)
    p.ell(42, 27, 51, 34, '#a8886a'); p.rect(45, 26, 48, 27, '#6a4a2a'); p.px(46, 30, GOLD); p.px(47, 31, GOLD)
    for i in range(5): p.rect(33 + i * 3, 32 - (i % 2), 34 + i * 3, 33 - (i % 2), GOLD)
    p.rect(37, 28, 40, 29, SKIN)
    man(p, 84, 18, YOU, face='left')
    save(p, 'defected')

def wedding():
    p = Pix(W, H); p.vgrad(0, 0, W - 1, 30, ['#1e1612', '#4a3426'])
    p.rect(36, 4, 59, 30, '#2a1e16'); p.ell(36, 0, 59, 12, '#2a1e16')
    panes = ['#b03a32', '#3a5a8a', '#e8c870', '#4a7a3a', '#7a3a8a']
    for yy in range(3, 28, 3):
        for xx in range(38, 58, 3):
            if (xx - 47.5) ** 2 / 100 + max(0, 8 - yy) ** 2 / 25 <= 1.05: p.rect(xx, yy, xx + 1, yy + 1, panes[(xx // 3 + yy // 3) % 5])
    for x in (28, 66):
        p.rect(x, 20, x + 1, 27, PAPER); p.px(x, 18, '#ffd84a'); p.px(x + 1, 19, FIRE); p.rect(x - 2, 28, x + 3, 29, GILT)
    floor(p, 30, '#5a3a2a', '#3a2418')
    p.poly([(42, 30), (54, 30), (62, H), (34, H)], CARPET); p.poly([(52, 30), (54, 30), (62, H), (58, H)], CARPET_D)
    p.rect(24, 29, 72, 31, MARBLE); p.rect(24, 31, 72, 31, MARBLE_S)
    man(p, 40, 13, coat='#141414', face='right')
    p.ell(49, 14, 53, 18, SKIN); p.ell(48, 12, 55, 16, '#f4f4f8'); p.rect(49, 19, 53, 22, '#f4f0e8')
    p.poly([(49, 22), (53, 22), (57, 30), (45, 30)], '#f4f0e8'); p.poly([(53, 22), (57, 30), (55, 30)], '#d8d4cc'); p.px(48, 23, '#c8302a'); p.px(47, 24, '#c8302a')
    for row in range(3):
        y = 34 + row * 7
        for i in range(4): seated(p, 2 + i * 8, y, coat=[COAT, '#5a3a5a', COAT2, '#3a4a6a'][(i + row) % 4], hat=(i + row) % 2 == 0); seated(p, 66 + i * 8, y, coat=[COAT2, COAT, '#3a4a6a', '#5a3a5a'][(i + row) % 4], hat=(i + row) % 2 == 1)
        p.rect(0, y + 7, 33, y + 8, WOOD); p.rect(63, y + 7, W, y + 8, WOOD)
    save(p, 'wedding')

def birth():
    p = Pix(W, H); p.vgrad(0, 0, W - 1, 42, ['#6a5a4a', '#8a7058']); p.dith(0, 0, W - 1, 41, '#6a5a4a', '#7a684e', 0.25)
    for x in range(4, W, 8): p.rect(x, 0, x, 41, '#7e6650')
    p.rect(6, 6, 28, 26, WOOD_L); p.vgrad(8, 8, 26, 24, [NIGHT, '#3a3a5a']); p.ell(20, 10, 25, 15, '#f4ecc8'); p.ell(22, 10, 26, 14, NIGHT)
    p.px(11, 11, '#ffffff'); p.px(14, 18, '#c8c8e0'); p.rect(16, 8, 17, 24, WOOD_L); p.rect(8, 15, 26, 16, WOOD_L)
    for y in range(4, 34):
        half = (y - 2) * 12 // 30 + 4
        glow(p, 68 - half, y, 68 + half, y, (128, 106, 82), '#d8b070', 0.3)
    p.poly([(62, 10), (74, 10), (71, 4), (65, 4)], '#e8d8a0'); p.rect(67, 11, 68, 26, WOOD_D); p.ell(63, 26, 72, 30, WOOD_D)
    floor(p, 42, '#5a3a2a', '#3a2418'); p.ell(14, 44, 82, 55, '#7a2a2a'); p.ell(18, 46, 78, 53, '#9a3a32')
    p.ell(32, 40, 64, 50, WOOD_D); p.rect(34, 34, 62, 44, WOOD_L); p.rect(34, 34, 62, 35, WOOD); p.rect(36, 30, 60, 34, '#f4f0e8'); p.ell(38, 28, 44, 33, SKIN)
    p.rect(34, 26, 35, 36, WOOD_D); p.rect(61, 26, 62, 36, WOOD_D)
    woman(p, 72, 22, '#3a5a8a', True)
    man(p, 14, 26, arm=True, face='right')
    save(p, 'birth')

def mansion():
    p = Pix(W, H); p.vgrad(0, 0, W - 1, 40, [NIGHT, DUSK, '#a8443a', '#e88a4a'])
    p.ell(70, 4, 90, 9, '#7a5a6a'); p.ell(60, 6, 80, 11, '#8a5a5a')
    ground(p, 40, '#4d6b2a', '#2e4a1a')
    p.poly([(42, 40), (54, 40), (60, H), (36, H)], '#b8aa90'); p.dith(36, 40, 60, H - 1, '#b8aa90', '#9a8c74', 0.25)
    for x in (24, 70): p.rect(x, 1, x + 3, 9, '#5a2e22')
    p.poly([(14, 14), (82, 14), (74, 6), (22, 6)], '#3a4250'); p.rect(14, 14, 82, 40, '#8a4a34'); p.dith(14, 14, 82, 40, '#8a4a34', '#7a3e2a', 0.25); p.rect(14, 14, 82, 15, '#5a2e22')
    for y in (18, 29):
        for x in (18, 25, 64, 71): p.rect(x, y, x + 4, y + 6, LAMP); p.rect(x, y, x + 4, y, MARBLE); p.rect(x + 2, y + 1, x + 2, y + 6, '#e8b860')
    p.poly([(34, 18), (62, 18), (48, 11)], MARBLE); p.rect(34, 18, 62, 19, MARBLE_S)
    for x in (36, 42, 52, 58): column(p, x, 20, 20, 3)
    p.rect(45, 28, 51, 40, WOOD_D); p.rect(46, 29, 50, 40, '#e8b860'); p.ell(44, 22, 52, 27, LAMP)
    for x in (4, 90): tree(p, x, 30, 7, '#2e4a22', '#1e3418')
    p.rect(60, 42, 74, 49, '#141414'); p.rect(62, 43, 66, 46, LAMP); p.rect(58, 41, 76, 42, '#141414')
    for wx in (60, 70): p.ell(wx, 47, wx + 5, 53, '#2a1a10'); p.px(wx + 2, 50, '#8a6a4a')
    horse(p, 76, 43, '#2a1a10', '#141010')
    save(p, 'mansion')

def jail():
    p = Pix(W, H); p.vgrad(0, 0, W - 1, 44, ['#5a5a5e', '#7a7a7e'])
    r = random.Random(8)
    for y in range(0, 44, 6):
        off = 0 if (y // 6) % 2 else 6
        for x in range(-off, W, 12):
            p.rect(x, y, x + 10, y + 4, r.choice(['#7a7a7e', '#6e6e72', '#86868a']))
            p.rect(x, y + 4, x + 10, y + 4, '#4a4a4e')
    p.rect(38, 6, 56, 16, '#3a3a3e'); p.vgrad(39, 7, 55, 15, [NIGHT, '#2a3050']); p.px(43, 9, '#ffffff'); p.px(51, 12, '#c8c8e0')
    for x in range(41, 55, 4): p.rect(x, 7, x, 15, '#141414')
    floor(p, 44, '#4a4038', '#2a2420')
    p.rect(26, 36, 54, 39, '#8a7a5a'); p.rect(26, 36, 54, 36, '#a8986a'); p.rect(28, 40, 29, 44, WOOD_D); p.rect(51, 40, 52, 44, WOOD_D)
    man(p, 38, 22, coat='#5a5a6a', hat='bare')
    for x in range(2, W, 7): p.rect(x, 0, x + 1, 50, '#1a1a1e'); p.rect(x, 0, x, 50, '#5a5a62')
    p.rect(0, 18, W, 19, '#1a1a1e'); p.rect(0, 48, W, 49, '#1a1a1e')
    p.rect(5, 24, 11, 34, '#2a2a2a'); p.rect(6, 26, 10, 32, '#f6c870'); p.rect(7, 22, 9, 24, '#2a2a2a')
    man(p, 74, 34, coat=WOOD_D, hat='cap', face='left'); p.ell(70, 44, 74, 48, GOLD); p.ell(71, 45, 73, 47, (0, 0, 0)); p.rect(69, 47, 70, 49, GOLD)
    save(p, 'jail')

def warrant():
    p = Pix(W, H); p.vgrad(0, 0, W - 1, 44, ['#3a2228', '#6a3a2e'])
    for y in range(0, 44, 4):
        p.line([(0, y), (W, y)], '#2a1618')
        for x in range((y // 4) % 2 * 6, W, 12): p.line([(x, y), (x, y + 3)], '#2a1618')
    for y in range(0, 44):
        half = 22 - abs(y - 10)
        if half > 0: glow(p, max(0, 9 - half), y, 9 + half, y, (90, 50, 40), '#c8803a', 0.3)
    p.rect(32, 5, 64, 37, '#d8ccb0'); p.rect(33, 6, 63, 36, PAPER); p.rect(36, 8, 60, 10, INK)
    p.rect(36, 14, 46, 26, '#a8a49a'); p.ell(38, 15, 44, 22, SKIN); p.rect(38, 14, 44, 16, INK); p.rect(37, 22, 45, 26, COAT)
    for y in range(14, 30, 3): p.line([(49, y), (60, y)], '#7a7468')
    p.line([(36, 29), (46, 29)], '#7a7468'); p.line([(36, 32), (44, 32)], '#7a7468')
    p.ell(53, 28, 60, 35, '#a8201e'); p.ell(55, 30, 58, 33, '#c8302a')
    floor(p, 44, '#5a5650', '#3a3632'); p.rect(0, 44, W, 44, INK)
    p.rect(8, 10, 9, 46, '#1a1a1a'); p.poly([(5, 4), (12, 4), (11, 10), (6, 10)], '#1a1a1a'); p.rect(6, 5, 11, 9, '#ffe08a')
    man(p, 16, 30, coat=WOOD_D, hat='cap', arm=True, face='right'); p.px(19, 41, GOLD)
    man(p, 70, 30, face='left'); man(p, 80, 31, hat='cap', coat=COAT2, face='left')
    save(p, 'warrant')

def hearing():
    p = Pix(W, H); panels(p, 2, 24)
    for x in (4, 80):
        p.ell(x + 3, 1, x + 9, 7, '#8a5a30'); p.ell(x + 4, 2, x + 8, 6, LAMP)
    flag(p, 38, 1, 20, 10)
    for i in range(7): man(p, 7 + i * 12, 6, coat='#141414' if i == 3 else [COAT, COAT2][i % 2], arm=i == 3, face='right' if i < 3 else 'left')
    p.rect(2, 20, 94, 30, WOOD); p.rect(2, 20, 94, 21, WOOD_L); p.rect(2, 29, 94, 30, WOOD_D)
    for x in range(8, 92, 14): p.rect(x, 23, x + 9, 27, WOOD_D)
    p.vgrad(0, 31, W - 1, H - 1, [CARPET_D, CARPET])
    seated(p, 46, 36); p.rect(36, 42, 60, 45, WOOD_L); p.rect(36, 42, 60, 42, WOOD); p.rect(38, 46, 39, 54, WOOD_D); p.rect(57, 46, 58, 54, WOOD_D)
    p.rect(40, 41, 45, 41, PAPER); p.rect(50, 41, 55, 41, PAPER)
    for x, y in ((6, 42), (16, 46), (74, 42), (84, 46)): seated(p, x, y, coat=COAT2); p.rect(x + 6, y + 3, x + 8, y + 4, PAPER)
    save(p, 'hearing')

def shot():
    p = Pix(W, H); p.vgrad(0, 0, W - 1, 24, ['#14141e', '#2a2a3e'])
    for y in range(0, 22):
        half = 16 - abs(y - 6)
        if half > 0: glow(p, max(0, 76 - half), y, min(W - 1, 76 + half), y, (30, 30, 46), '#8a7a4a', 0.3)
    p.line([(76, 0), (76, 3)], INK); p.poly([(70, 4), (82, 4), (79, 9), (73, 9)], GILT); for_lit = [(71, 9), (74, 10), (78, 10), (81, 9)]
    for x, y in for_lit: p.px(x, y, '#fff2b0')
    p.rect(0, 22, W, 23, WOOD_L)
    for x in range(1, W, 4): p.rect(x, 24, x, 29, WOOD_L)
    for k in range(7): p.rect(0, 30 + k * 4, W, 33 + k * 4, MARBLE if k % 2 == 0 else MARBLE_S); p.rect(0, 30 + k * 4, W, 30 + k * 4, light(MARBLE, 0.2))
    p.rect(36, 30, 60, H, CARPET); p.rect(56, 30, 60, H, CARPET_D)
    for k in range(7): p.rect(36, 30 + k * 4, 60, 30 + k * 4, GILT_D)
    man(p, 2, 12, coat='#141414', hat='cap', face='right'); p.rect(9, 17, 12, 17, '#8a8a8a')
    p.ell(12, 14, 18, 20, '#ffd84a'); p.px(15, 17, '#ffffff'); p.px(19, 16, FIRE); p.px(11, 13, FIRE)
    p.ell(44, 22, 50, 27, SKIN); p.poly([(42, 27), (56, 27), (58, 34), (40, 34)], COAT); p.rect(54, 33, 57, 36, INK); p.rect(42, 34, 45, 37, INK)
    p.rect(60, 10, 64, 13, INK); p.rect(59, 13, 65, 13, INK)
    save(p, 'shot')

def margin():
    p = Pix(W, H); p.vgrad(0, 0, W - 1, 40, ['#5a4232', '#7a5a42'])
    p.rect(62, 3, 92, 26, WOOD_D); p.vgrad(64, 5, 90, 24, ['#6d9bc9', '#d9e6ea']); p.rect(76, 5, 77, 24, WOOD_D); p.rect(64, 14, 90, 15, WOOD_D)
    p.rect(3, 3, 57, 28, WOOD_L); p.vgrad(5, 5, 55, 26, ['#2a4a32', '#1e3a26'])
    for row in range(4):
        for col in range(3): p.rect(8 + col * 12, 8 + row * 5, 14 + col * 12, 9 + row * 5, '#c84a3a' if row == 3 else '#dcdcd0')
    p.rect(47, 7, 49, 18, '#c84a3a'); p.poly([(44, 18), (52, 18), (48, 23)], '#c84a3a')
    floor(p, 40, '#5a3a2a', '#3a2418')
    p.rect(28, 34, 70, 38, WOOD_L); p.rect(28, 34, 70, 34, WOOD); p.rect(30, 39, 31, 50, WOOD_D); p.rect(67, 39, 68, 50, WOOD_D)
    p.ell(42, 22, 54, 34, '#c8dce8'); p.ell(43, 23, 51, 33, '#e8f0f4'); p.rect(41, 32, 55, 34, GILT); p.rect(45, 28, 51, 32, GILT_D)
    p.line([(54, 33), (56, 36)], PAPER); p.line([(56, 36), (56, 47)], PAPER); p.poly([(50, 50), (72, 50), (70, 47), (54, 46)], PAPER); p.poly([(58, 46), (68, 44), (66, 46)], PAPER)
    man(p, 18, 24, arm=True, face='right')
    man(p, 76, 24, coat=COAT2, face='left'); p.rect(76, 28, 81, 29, SKIN)
    save(p, 'margin')

def fortune():
    p = Pix(W, H); p.vgrad(0, 0, W - 1, 46, ['#4a4a52', '#6a6a72'])
    for y in range(0, 46, 8):
        for x in range((y // 8) % 2 * 8, W, 16): p.rect(x, y, x + 14, y + 6, '#727278'); p.rect(x, y + 7, x + 15, y + 7, '#3e3e44')
    p.ell(60, 4, 92, 36, '#9a9aa2'); p.ell(62, 6, 90, 34, '#6a6a72'); p.ell(65, 9, 87, 31, '#8a8a92')
    for a in range(8):
        bx, by = 76 + round(12 * math.cos(a * math.pi / 4)), 20 + round(12 * math.sin(a * math.pi / 4)); p.ell(bx - 1, by - 1, bx + 1, by + 1, '#3a3a40')
    p.ell(72, 16, 80, 24, GILT); p.ell(74, 18, 78, 22, '#6a6a72'); p.line([(76, 14), (76, 26)], GILT); p.line([(70, 20), (82, 20)], GILT)
    floor(p, 46, '#4a3e36', '#2a221c'); p.rect(0, 46, W, 46, INK)
    for i in range(6):
        h = 8 + (i * 5) % 9; x = 3 + i * 7
        for k in range(0, h, 2): p.rect(x, 45 - k, x + 5, 45 - k, '#e8b850' if k % 4 == 0 else GILT); p.rect(x, 44 - k, x + 5, 44 - k, GOLD)
        p.px(x + 1, 45 - h + 1, '#ffffff')
    for x in (46, 54):
        p.ell(x, 36, x + 8, 46, '#a8886a'); p.ell(x + 2, 33, x + 6, 37, '#8a6a4a'); p.px(x + 4, 40, GILT); p.rect(x + 3, 41, x + 5, 41, GILT)
    man(p, 66, 28, YOU, arm=True, face='left')
    for x, y in ((18, 24), (34, 20), (40, 28), (8, 30)): p.px(x, y, '#ffffff'); p.px(x - 1, y, '#f6e3a6'); p.px(x + 1, y, '#f6e3a6'); p.px(x, y - 1, '#f6e3a6'); p.px(x, y + 1, '#f6e3a6')
    save(p, 'fortune')

def richest():
    p = Pix(W, H); p.vgrad(0, 0, W - 1, H - 1, ['#5a3a22', '#3a2416']); p.dith(0, 0, W - 1, H - 1, '#5a3a22', '#4a2e1a', 0.2)
    p.poly([(14, 4), (82, 2), (84, 54), (12, 55)], '#c8bc9c'); p.poly([(15, 4), (81, 3), (82, 53), (14, 53)], PAPER)
    p.rect(18, 6, 78, 11, INK); p.rect(20, 8, 76, 9, '#5a5040'); p.rect(18, 13, 78, 13, INK)
    p.ell(34, 14, 62, 40, '#4a7a3a'); p.ell(36, 16, 60, 38, PAPER)
    for k in range(9):
        y = 17 + k * 2
        for x in (34 + abs(4 - k) // 2, 61 - abs(4 - k) // 2): p.px(x, y, '#3a6a2a'); p.px(x + (1 if x < 48 else -1), y + 1, '#5a8a4a')
    p.rect(38, 17, 58, 37, GILT); p.rect(39, 18, 57, 36, '#a8a49a')
    p.ell(43, 20, 53, 31, SKIN_S); p.ell(43, 20, 52, 31, SKIN); p.rect(42, 18, 54, 21, INK); p.poly([(40, 36), (56, 36), (54, 31), (42, 31)], YOU)
    p.px(46, 25, INK); p.px(50, 25, INK)
    p.rect(20, 42, 76, 43, GILT)
    for y in range(46, 52, 3): p.line([(20, y), (76, y)], '#8a8274')
    save(p, 'richest')

def papers():
    p = Pix(W, H); p.vgrad(0, 0, W - 1, 38, ['#3a3a52', '#6a5a6a', '#a8806a'])
    # a brick front with a hoarding of bills, the biggest one yours
    p.rect(0, 4, W, 38, '#7a4a3a'); p.dith(0, 4, W - 1, 38, '#7a4a3a', '#6a3e30', 0.3)
    for y in range(6, 38, 4): p.line([(0, y), (W, y)], '#5a3428')
    p.rect(0, 2, W, 4, '#4a2a20')
    p.rect(26, 7, 70, 35, '#c8bc9c'); p.rect(27, 8, 69, 34, PAPER)
    p.rect(30, 10, 66, 14, INK); p.rect(32, 11, 64, 12, '#a8302a')
    p.rect(30, 16, 46, 31, '#a8a49a'); p.ell(34, 17, 42, 25, SKIN); p.rect(33, 16, 43, 18, INK); p.px(36, 21, INK); p.px(40, 21, INK)
    p.poly([(31, 31), (45, 31), (43, 25), (33, 25)], YOU)
    for y in range(17, 31, 3): p.line([(49, y), (66, y)], '#7a7468')
    for x, y, c in ((4, 9, '#d8c890'), (78, 11, '#c8d0b8'), (6, 22, '#e0c8b0')):
        p.rect(x, y, x + 13, y + 10, c)
        for yy in range(y + 2, y + 9, 2): p.line([(x + 2, yy), (x + 11, yy)], '#7a7468')
    p.rect(84, 26, 86, 38, '#1a1a1a'); p.poly([(81, 20), (89, 20), (88, 26), (82, 26)], '#1a1a1a'); p.rect(83, 21, 87, 25, '#ffe08a')
    p.vgrad(0, 38, W - 1, H - 1, ['#6a625a', '#4a443e'])
    for x in range(0, W, 10): p.line([(x, 38), (x - 4, H)], '#5a544e')
    # the newsboy crying it, a paper held high
    man(p, 44, 37, coat='#5a4a3a', hat='cap', arm=True, face='right')
    p.rect(50, 30, 57, 36, PAPER); p.rect(51, 31, 56, 32, INK); p.line([(51, 34), (56, 34)], '#7a7468')
    p.rect(40, 46, 46, 52, PAPER); p.rect(40, 46, 46, 46, '#c8bc9c')
    # gentlemen reading, one turning away
    for x, c in ((6, COAT), (18, COAT2), (64, '#3a2e26'), (76, COAT)):
        man(p, x, 36, coat=c, face='right' if x < 40 else 'left')
        px = x + (5 if x < 40 else -5)
        p.rect(px, 44, px + 6, 49, PAPER); p.line([(px + 1, 46), (px + 5, 46)], '#7a7468')
    save(p, 'papers')

def bribe():
    p = Pix(W, H); p.vgrad(0, 0, W - 1, 38, ['#2a2018', '#4a3426'])
    for x in range(2, W, 12): p.rect(x, 2, x + 8, 36, '#3e2c20'); p.rect(x + 1, 3, x + 7, 35, '#4a3426')
    # the capitol by night, through the window
    p.rect(58, 4, 90, 30, WOOD_D); p.vgrad(60, 6, 88, 28, [NIGHT, '#2a3050'])
    p.ell(68, 12, 80, 22, '#8a8ea0'); p.rect(73, 9, 75, 12, '#8a8ea0'); p.rect(64, 20, 84, 28, '#7a7e90')
    for x in range(66, 84, 3): p.rect(x, 22, x, 27, '#4a4e60')
    p.px(62, 9, '#ffffff'); p.px(86, 14, '#c8c8e0'); p.rect(74, 6, 74, 28, WOOD_D)
    for y in range(8, 40):
        half = (y - 6) * 10 // 20 + 3
        glow(p, max(0, 30 - half), y, min(W - 1, 30 + half), y, (74, 52, 38), '#a8783a', 0.18)
    p.poly([(25, 12), (35, 12), (33, 7), (27, 7)], '#3a6a3a'); p.rect(29, 13, 30, 25, GILT_D)
    floor(p, 40, '#4a2e1e', '#2a1a10')
    # the member at his desk, hand half out; you, leaning in with the envelope
    man(p, 14, 11, coat='#141414', hat='bare', face='right'); p.rect(14, 25, 20, 27, '#141414')
    p.rect(6, 26, 58, 31, WOOD); p.rect(6, 26, 58, 26, WOOD_L); p.rect(6, 31, 58, 32, WOOD_D)
    p.rect(8, 33, 9, 46, WOOD_D); p.rect(55, 33, 56, 46, WOOD_D)
    for x in (12, 20): p.rect(x, 24, x + 6, 25, PAPER)
    p.rect(32, 21, 44, 27, '#e8dcb0'); p.rect(32, 21, 44, 21, '#c8bc90'); p.poly([(32, 21), (38, 25), (44, 21)], '#c8bc90'); p.ell(36, 23, 40, 27, '#a8201e')
    for i in range(3): p.rect(34 + i * 4, 18 - i, 37 + i * 4, 20 - i, '#6a8a5a')
    p.rect(23, 22, 30, 23, '#141414'); p.rect(29, 21, 31, 23, SKIN)
    man(p, 48, 16, YOU, arm=False, face='left'); p.rect(42, 22, 47, 23, YOU); p.rect(41, 21, 43, 23, SKIN)
    save(p, 'bribe')

def fraud():
    p = Pix(W, H); p.vgrad(0, 0, W - 1, 40, ['#4a4038', '#6a5a4a'])
    # the board: one road's price falling off it
    p.rect(4, 3, 50, 26, WOOD_L); p.vgrad(6, 5, 48, 24, ['#1e2a22', '#14201a'])
    pts = [(8, 8), (14, 9), (19, 8), (24, 11), (29, 10), (33, 15), (38, 18), (42, 22), (46, 23)]
    p.line(pts, '#c84a3a'); p.line([(x, y + 1) for x, y in pts], '#8a2a22')
    for x in range(8, 48, 8): p.px(x, 6, '#5a6a5a')
    # the cashier's grille, and the holders beating on it
    p.rect(56, 2, 94, 30, '#3a2e26'); p.vgrad(58, 4, 92, 28, ['#7a6a52', '#5a4a3a'])
    for x in range(58, 93, 3): p.rect(x, 4, x, 28, GILT_D)
    p.rect(58, 15, 92, 15, GILT_D)
    floor(p, 40, '#5a3a2a', '#3a2418')
    for i in range(6): man(p, 54 + i * 7, 26 + (i % 2), coat=[COAT, COAT2, '#4a3a2a'][i % 3], arm=i % 2 == 0, face='left', hat='top' if i % 3 else 'bare')
    # the ledger on the counting-desk, its figures scored through
    p.rect(4, 36, 52, 40, WOOD); p.rect(4, 36, 52, 36, WOOD_L); p.rect(6, 41, 7, 52, WOOD_D); p.rect(49, 41, 50, 52, WOOD_D)
    p.poly([(10, 34), (28, 32), (28, 37), (10, 38)], PAPER); p.poly([(28, 32), (46, 34), (46, 38), (28, 37)], '#e4dac2')
    for k in range(4): p.line([(12, 34 + k), (26, 33 + k)], '#7a7468'); p.line([(30, 33 + k), (44, 35 + k)], '#7a7468')
    p.line([(12, 37), (26, 33)], '#c8302a'); p.line([(30, 33), (44, 38)], '#c8302a')
    p.rect(27, 31, 28, 38, '#5a2a1e')
    p.rect(40, 30, 42, 33, INK); p.line([(41, 29), (44, 24)], PAPER)
    for x, y in ((16, 46), (30, 50), (40, 44)): p.rect(x, y, x + 5, y + 3, PAPER); p.line([(x + 1, y + 1), (x + 4, y + 1)], '#7a7468')
    save(p, 'fraud')

def absconded():
    p = Pix(W, H); p.vgrad(0, 0, W - 1, 34, ['#10121e', NIGHT, '#2e3050'])
    p.ell(10, 4, 18, 12, '#f4ecc8'); p.ell(12, 4, 19, 11, '#10121e')
    for x, y in ((30, 5), (44, 9), (52, 3), (90, 6), (24, 14)): p.px(x, y, '#c8c8e0')
    p.vgrad(0, 34, W - 1, H - 1, ['#1e2a44', '#141a2a'])
    for y in range(36, H, 3):
        for x in range((y * 7) % 9, W, 13): p.line([(x, y), (x + 4, y)], '#3a4a6a')
    # the night boat, lit and smoking
    p.poly([(34, 26), (96, 26), (96, 38), (40, 38)], '#1a1a1e'); p.rect(34, 26, 96, 27, '#6a2a22')
    p.rect(46, 18, 92, 26, '#d8d0c0'); p.rect(46, 18, 92, 19, '#a8a090')
    for x in range(49, 90, 5): p.rect(x, 21, x + 2, 23, LAMP)
    p.rect(64, 4, 68, 18, '#2a2a2e'); p.rect(64, 4, 68, 6, '#a8302a')
    smoke(p, 62, 2, 5)
    for x in range(42, 96, 6): p.ell(x, 30, x + 2, 32, '#f6e3a6')
    # the gangway and the wharf
    p.rect(0, 38, 30, 42, WOOD); p.rect(0, 38, 30, 38, WOOD_L); for_post = (4, 14, 24)
    for x in for_post: p.rect(x, 42, x + 2, H, WOOD_D)
    p.line([(26, 37), (40, 28)], WOOD_L); p.line([(26, 38), (40, 29)], WOOD_D)
    p.line([(28, 33), (40, 25)], '#8a8a8a')
    # the treasurer going aboard with his bag
    man(p, 31, 15, coat='#3a3040', face='right'); p.rect(39, 26, 44, 30, '#6a3a22'); p.rect(40, 25, 43, 25, '#4a2a18'); p.px(41, 28, GOLD)
    for x, y in ((37, 31), (34, 33)): p.px(x, y, GOLD)
    # the lamp on the wharf, the open safe left behind
    p.rect(6, 22, 7, 38, '#1a1a1a'); p.poly([(3, 16), (10, 16), (9, 22), (4, 22)], '#1a1a1a'); p.rect(4, 17, 9, 21, '#ffe08a')
    p.rect(12, 28, 22, 38, '#3a3a40'); p.rect(13, 29, 21, 37, '#141418'); p.poly([(22, 28), (27, 26), (27, 36), (22, 38)], '#5a5a62'); p.ell(23, 31, 25, 33, GILT)
    save(p, 'absconded')

def mine():
    p = Pix(W, H); p.vgrad(0, 0, W - 1, 34, ['#3a3040', '#7a5a4a', '#b8805a'])
    smoke(p, 34, 14, 6, 1)
    p.ell(-10, 24, 40, 44, '#3a3a36'); p.ell(60, 22, 110, 44, '#4a4640')
    # the headframe and its wheel, the engine house beside
    p.line([(48, 34), (56, 6)], '#2a2018'); p.line([(66, 34), (58, 6)], '#2a2018'); p.line([(52, 20), (62, 20)], '#2a2018'); p.line([(50, 27), (64, 27)], '#2a2018')
    p.line([(49, 34), (57, 6)], '#4a3a2a'); p.line([(65, 34), (59, 6)], '#4a3a2a')
    p.ell(52, 2, 62, 12, '#2a2018'); p.ell(54, 4, 60, 10, '#7a5a4a'); p.line([(57, 4), (57, 10)], '#2a2018'); p.line([(54, 7), (60, 7)], '#2a2018')
    p.rect(70, 18, 92, 34, '#6a4a3a'); p.poly([(68, 18), (94, 18), (81, 11)], '#3a2a22'); p.rect(86, 4, 89, 14, '#4a3a2e')
    for x in (73, 80): p.rect(x, 22, x + 4, 27, '#e8803a')
    flame(p, 57, 34, 4)
    p.vgrad(0, 34, W - 1, H - 1, ['#4a4038', '#2a241e'])
    for x in range(0, W, 7): p.px(x, 40 + (x * 3) % 7, '#1a1612')
    # the stretcher coming up, the women at the rope
    man(p, 36, 35, hat='cap', coat='#3a3a3a', face='right'); man(p, 60, 35, hat='cap', coat='#3a3a3a', face='left')
    p.rect(42, 44, 61, 46, WOOD_L); p.rect(43, 41, 60, 44, PAPER); p.ell(56, 40, 60, 44, PAPER)
    for i in range(4): woman(p, 2 + i * 8, 33, ['#3a3a4a', '#4a3a3a', '#2a2a2a', '#4a4a3a'][i])
    p.line([(0, 44), (34, 44)], '#8a7a5a'); p.line([(66, 44), (W, 44)], '#8a7a5a')
    for i in range(3): man(p, 70 + i * 9, 36, hat='cap', coat=['#2a2a2a', '#3a3428', '#2a2a2a'][i], face='left', arm=i == 1)
    save(p, 'mine')

def pinkertons():
    p = Pix(W, H); p.vgrad(0, 0, W - 1, 36, ['#4a4a52', '#7a6a62', '#9a7a62'])
    smoke(p, 30, 10, 6)
    # the works wall, its gates shut
    p.rect(0, 12, W, 36, '#7a4a3a'); p.dith(0, 12, W - 1, 36, '#7a4a3a', '#6a3e30', 0.3)
    for y in range(14, 36, 4): p.line([(0, y), (W, y)], '#5a3428')
    p.rect(26, 2, 32, 12, '#5a3428'); p.rect(26, 2, 32, 3, '#3a2018')
    p.rect(36, 14, 60, 36, '#2a2a2e')
    for x in range(37, 60, 3): p.rect(x, 14, x, 36, '#5a5a62')
    p.rect(36, 18, 60, 18, '#5a5a62'); p.ell(44, 10, 52, 16, '#2a2a2e')
    p.vgrad(0, 36, W - 1, H - 1, ['#5a5048', '#3a322c'])
    # the agents in a line before the gate, rifles up
    for i in range(5):
        x = 30 + i * 8
        man(p, x, 30, coat='#141418', hat='top', face='right' if i < 2 else 'left')
        p.line([(x + (7 if i < 2 else -2), 39), (x + (10 if i < 2 else -5), 36)], '#6a6a6a')
    p.ell(77, 36, 82, 40, '#ffd84a'); p.px(80, 37, '#ffffff')
    # the hands on either side, one down
    for i in range(3): man(p, 2 + i * 8, 34 + (i % 2), hat='cap', coat=[WOOD_D, COAT2, '#4a3a2a'][i], arm=i != 1, face='right')
    for i in range(2): man(p, 82 + i * 7, 34 + i, hat='cap', coat=[COAT2, WOOD_D][i], arm=True, face='left')
    p.rect(14, 51, 26, 53, '#4a3a2a'); p.ell(24, 49, 28, 53, SKIN); p.rect(10, 52, 14, 53, '#3a2a1a'); p.ell(16, 54, 22, 55, '#7a1a16')
    p.rect(66, 46, 72, 50, PAPER); p.line([(67, 48), (71, 48)], '#7a7468')
    save(p, 'pinkertons')

SCENES = [charter, won, lost, opened, panic, strike, wreck, court, election, defected,
          wedding, birth, mansion, jail, warrant, hearing, shot, margin, fortune, richest,
          papers, bribe, fraud, absconded, mine, pinkertons]

if __name__ == '__main__':
    for f in SCENES: f()
    print('wrote', len(os.listdir(OUT)), 'files')
