# Kauyo App-Symbol: vier Pastellkacheln in den Ladenfarben, eine kräftig und abgehakt. Ecken als Squircle wie die Kacheln der App (site/logo.js).
from PIL import Image, ImageDraw
import math, os
M = 4 # größer zeichnen, dann verkleinern: glatte Kanten
S = 1024
img = Image.new('RGB', (S * M, S * M), (255, 255, 255))
d = ImageDraw.Draw(img)
r, a, g, k = 140, 362, 34, 2 ** 1.5
def squircle(x, y):
    e = [(r - r * math.sin(w) ** (2 / k), r - r * math.cos(w) ** (2 / k)) for w in (i / 64 * math.pi / 2 for i in range(65))]
    p = e + [(u, a - v) for u, v in reversed(e)] + [(a - u, a - v) for u, v in e] + [(a - u, v) for u, v in reversed(e)]
    return [((x + u) * M, (y + v) * M) for u, v in p]
x0 = (S - 2 * a - g) // 2
farben = [(176, 208, 255), (255, 191, 174), (229, 197, 252), (27, 28, 30)]
for i, f in enumerate(farben):
    x, y = x0 + (i % 2) * (a + g), x0 + (i // 2) * (a + g)
    d.polygon(squircle(x, y), fill=f)
x = y = x0 + a + g
p = [(u * M, v * M) for u, v in ((x + 92, y + 186), (x + 158, y + 250), (x + 268, y + 118))]
d.line(p, fill=(255, 255, 255), width=46 * M, joint='curve')
for q in (p[0], p[2]): d.ellipse((q[0] - 23 * M, q[1] - 23 * M, q[0] + 23 * M, q[1] + 23 * M), fill=(255, 255, 255))
ziel = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'site')
for name, n in (('icon-512.png', 512), ('icon-180.png', 180)):
    img.resize((n, n), Image.LANCZOS).save(os.path.join(ziel, name), optimize=True)
# Browser-Tab, für Browser ohne SVG-Symbol: dieselbe Fassung wie tools/make_favicon.mjs, ohne weißen Grund.
r, a, M = 6, 15, 32
tab = Image.new('RGBA', (32 * M, 32 * M), (0, 0, 0, 0))
d = ImageDraw.Draw(tab)
for (x, y), f in zip(((0, 0), (17, 0), (0, 17), (17, 17)), ((143, 188, 255), (255, 159, 135), (211, 164, 251), (27, 28, 30))): d.polygon(squircle(x, y), fill=f)
p = [(u * M, v * M) for u, v in ((20.9, 24.9), (23.6, 27.5), (28.2, 21.9))]
d.line(p, fill='white', width=round(2.9 * M), joint='curve')
for q in (p[0], p[2]): d.ellipse((q[0] - 1.45 * M, q[1] - 1.45 * M, q[0] + 1.45 * M, q[1] + 1.45 * M), fill='white')
tab.resize((64, 64), Image.LANCZOS).save(os.path.join(ziel, 'favicon.png'), optimize=True)
