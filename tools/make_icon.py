# Einkauf App-Symbol: vier Pastellkacheln in den Ladenfarben, eine kräftig und abgehakt.
from PIL import Image, ImageDraw
import os
S = 1024
img = Image.new('RGB', (S, S), (255, 255, 255))
d = ImageDraw.Draw(img)
r, a, g = 104, 362, 34
x0 = (S - 2 * a - g) // 2
farben = [(176, 208, 255), (255, 191, 174), (229, 197, 252), (27, 28, 30)]
for i, f in enumerate(farben):
    x, y = x0 + (i % 2) * (a + g), x0 + (i // 2) * (a + g)
    d.rounded_rectangle((x, y, x + a, y + a), radius=r, fill=f)
x = y = x0 + a + g
p = [(x + 92, y + 186), (x + 158, y + 250), (x + 268, y + 118)]
d.line(p, fill=(255, 255, 255), width=46, joint='curve')
for q in (p[0], p[2]): d.ellipse((q[0] - 23, q[1] - 23, q[0] + 23, q[1] + 23), fill=(255, 255, 255))
ziel = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'site')
for name, n in (('icon-512.png', 512), ('icon-180.png', 180), ('favicon.png', 64)):
    img.resize((n, n), Image.LANCZOS).save(os.path.join(ziel, name), optimize=True)
