"""Makes a room for Scene: python make_room.py <name>

originals/<name>.png, a photo whose screen is flat green (#00FF00), becomes the layers and room.json in
apps/docs/public/scenes/<name>/. Needs numpy and Pillow. Every file says inside that it was generated.
"""
import json, os, sys, numpy as np
from PIL import Image, ImageFilter, ImageDraw
W, H = 1920, 1440; K = W / 1280
# Points are in the photo's own pixels, 1280 by 960. `hinge` runs left to right, `deck` and `table` take the light.
SCENES = {
    'night': dict(hinge=[(225, 606), (805, 543)], deck=[(222, 606), (805, 540), (1110, 655), (1106, 668), (446, 746), (432, 742)],
                  table=[(0, 560), (222, 606), (440, 748), (1110, 668), (1280, 636), (1280, 694), (0, 856)],
                  gain=9, base=.014, reach=62, table_gain=.8, halo=.010, plants=False),
    'herbs': dict(hinge=[(430, 527), (1003, 612)], deck=[(430, 527), (1003, 612), (990, 640), (786, 802), (765, 807), (124, 682), (124, 664)],
                table=[(0, 560), (124, 672), (770, 807), (1003, 625), (1280, 600), (1280, 960), (0, 960)],
                gain=.16, base=.002, reach=80, table_gain=.35, halo=.004, plants=True, wall=(0, 0, 432, 270), below=(0, 430, 420, 690)),
}
name = sys.argv[1]; S = SCENES[name]; HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '../../apps/docs/public/scenes', name); os.makedirs(OUT, exist_ok=True)
# Says in the file itself that a model made the picture.
XMP = b'''<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"><rdf:Description rdf:about="" xmlns:Iptc4xmpExt="http://iptc.org/std/Iptc4xmpExt/2008-02-29/" Iptc4xmpExt:DigitalSourceType="http://cv.iptc.org/newscodes/digitalsourcetype/trainedAlgorithmicMedia"/></rdf:RDF></x:xmpmeta>'''
im = Image.open(os.path.join(HERE, 'originals', f'{name}.png')).convert('RGB').resize((W, H), Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.2, 40, 2))
P = np.asarray(im).astype(np.float32); r, g, b = P[..., 0], P[..., 1], P[..., 2]
mask = (g > 120) & (g > r * 1.5) & (g > b * 1.5)
ys, xs = np.nonzero(mask); pts = []
for y in range(ys.min(), ys.max() + 1):
    q = np.nonzero(mask[y])[0]
    if len(q) > 20: pts += [(q[0], y), (q[-1], y)]
for x in range(xs.min(), xs.max() + 1):
    q = np.nonzero(mask[:, x])[0]
    if len(q) > 20: pts += [(x, q[0]), (x, q[-1])]
pts = np.array(pts, float); s, d = pts.sum(1), pts[:, 0] - pts[:, 1]
rough = [pts[s.argmin()], pts[d.argmax()], pts[s.argmax()], pts[d.argmin()]]
def fit(a, c):
    v = c - a; L = np.linalg.norm(v); u = v / L; n = np.array([-u[1], u[0]])
    t = (pts - a) @ u; sel = pts[(t > .12 * L) & (t < .88 * L) & (abs((pts - a) @ n) < 6)]
    m = sel.mean(0); return m, np.linalg.svd(sel - m)[2][0]
ln = [fit(rough[i], rough[(i + 1) % 4]) for i in range(4)]
def meet(p, q): t = np.linalg.solve(np.array([p[1], -q[1]]).T, q[0] - p[0]); return p[0] + t[0] * p[1]
C = [meet(ln[i - 1], ln[i]) for i in range(4)]; mid = np.mean(C, 0)
quad = [c + (c - mid) / np.linalg.norm(c - mid) * 3 for c in C]
json.dump({'size': [1280, 960], 'screen': [[round(float(c[0] / K), 2), round(float(c[1] / K), 2)] for c in quad]}, open(f'{OUT}/room.json', 'w')); print('quad', [c.round(1).tolist() for c in quad])

# Cut the screen out: how much of each pixel is green screen, and what is left without it.
near = Image.new('L', (W, H), 0); ImageDraw.Draw(near).polygon([tuple(c + (c - mid) / np.linalg.norm(c - mid) * 14) for c in C], fill=255)
near = np.asarray(near) > 0
k = np.where(near, np.clip((g - np.maximum(r, b) - 6) / 225, 0, 1), 0)[..., None]
Q = np.where(k < .97, (P - k * np.array([5, 251, 5])) / np.maximum(1 - k, .03), 0).clip(0, 255)
edge = k[..., 0] > .02; Q[edge] = np.minimum(Q[edge], 60)
mx = np.maximum(Q[..., 0], Q[..., 2]); Q[..., 1] = np.where(near | (not S['plants']), np.minimum(Q[..., 1], mx + 1), Q[..., 1])   # without plants, any green is spill
a = (1 - k[..., 0]) * 255
Image.fromarray(np.dstack([Q, a]).round().astype('uint8'), 'RGBA').save(f'{OUT}/photo.webp', quality=92, xmp=XMP, alpha_quality=100, method=6)

# The same shape in black, to dim the room without touching the screen behind it.
Image.fromarray(np.dstack([np.zeros((H, W, 3)), a]).round().astype('uint8'), 'RGBA').resize((1280, 960), Image.LANCZOS).save(f'{OUT}/dim.webp', quality=60, xmp=XMP, alpha_quality=100, method=4)

# The glow: light falling off from the hinge, in front of the screen only, on whatever the photo has there.
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); xx /= K; yy /= K
h0, h1 = np.array(S['hinge'], float); u = (h1 - h0) / np.linalg.norm(h1 - h0); n = np.array([-u[1], u[0]])
L = np.linalg.norm(h1 - h0); t = (xx - h0[0]) * u[0] + (yy - h0[1]) * u[1]; f = (xx - h0[0]) * n[0] + (yy - h0[1]) * n[1]
side = np.maximum(np.maximum(-t, t - L), 0); dist = np.hypot(np.maximum(f, 0), side * .8)
front = np.clip(f / 28, 0, 1); front = front * front * (3 - 2 * front)
light = front / (1 + (dist / S['reach']) ** 2)
def poly(p, blur):
    m = Image.new('L', (W, H), 0); ImageDraw.Draw(m).polygon([(x * K, y * K) for x, y in p], fill=255)
    return np.asarray(m.filter(ImageFilter.GaussianBlur(blur))).astype(np.float32) / 255
deck = poly(S['deck'], 1.2)
table = poly(S['table'], 1.5) * (1 - deck)
alb = (Q.mean(2) / 255) ** 2.2
rel = alb / np.maximum(np.asarray(Image.fromarray((alb * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(60))).astype(np.float32) / 255, .008)
surf = (alb * S['gain'] + S['base']) * light * (deck * 1.0 + table * S['table_gain']) * rel.clip(.4, 1.8) ** .35
halo = np.asarray(Image.fromarray((k[..., 0] * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(46 * K))).astype(np.float32) / 255
lin = surf + halo * S['halo']
out = np.clip(lin, 0, 1) ** (1 / 2.2) * 255 + np.random.default_rng(1).uniform(-.8, .8, lin.shape)
G = out.clip(0, 255).astype('uint8')
for i, primary in enumerate('rgb'):   # one picture per primary, so a colour is three opacities
    one = np.zeros((H, W, 3), 'uint8'); one[..., i] = G
    Image.fromarray(one).resize((1280, 960), Image.LANCZOS).save(f'{OUT}/glow-{primary}.webp', quality=90, xmp=XMP, method=4)
print('glow max', out.max())

# What the glass mirrors: the same wall and plants, turned round and far out of focus.
if 'wall' in S:
    flip = Image.FLIP_LEFT_RIGHT; size = (560, 350); src = Image.open(os.path.join(HERE, 'originals', f'{name}.png')).convert('RGB')
    wall = np.asarray(src.crop(S['wall']).transpose(flip).resize(size, Image.LANCZOS).filter(ImageFilter.GaussianBlur(9))).astype(np.float32)
    low = np.asarray(src.crop(S['below']).transpose(flip).resize(size, Image.LANCZOS).filter(ImageFilter.GaussianBlur(17))).astype(np.float32)
    m = np.clip((np.linspace(0, 1, size[1]) - .58) / .42, 0, 1)[:, None, None]; m = m * m * (3 - 2 * m) * .85
    grey = wall.mean(2, keepdims=True); wall = grey + (wall - grey) * .4
    wall = np.clip((wall - np.percentile(wall, 50)) * 3.2 + 105, 38, 250)
    Image.fromarray((wall * (1 - m) + low * m).clip(0, 255).astype('uint8')).save(f'{OUT}/mirror.webp', quality=90, xmp=XMP)
