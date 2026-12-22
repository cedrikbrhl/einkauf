# Einkauf App-Symbol: vier Kacheln in den Ladenfarben, eine gelb und abgehakt.
from PIL import Image, ImageDraw
import os
S = 1024
img = Image.new('RGB', (S, S), (241, 244, 243))
d = ImageDraw.Draw(img)
r, a, g = 84, 356, 36
x0 = (S - 2 * a - g) // 2
farben = [(29, 84, 194), (194, 19, 48), (91, 61, 170), (255, 211, 26)]
for i, f in enumerate(farben):
    x, y = x0 + (i % 2) * (a + g), x0 + (i // 2) * (a + g)
    d.rounded_rectangle((x, y, x + a, y + a), radius=r, fill=f)
x = y = x0 + a + g
p = [(x + 92, y + 186), (x + 158, y + 250), (x + 268, y + 118)]
d.line(p, fill=(21, 32, 30), width=52, joint='curve')
for q in (p[0], p[2]): d.ellipse((q[0] - 26, q[1] - 26, q[0] + 26, q[1] + 26), fill=(21, 32, 30))
ziel = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'site')
for name, n in (('icon-512.png', 512), ('icon-180.png', 180), ('favicon.png', 64)):
    img.resize((n, n), Image.LANCZOS).save(os.path.join(ziel, name), optimize=True)
