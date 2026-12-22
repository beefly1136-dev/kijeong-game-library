# 도트를 찍는 공통 도구: 4단계 명암 팔레트와, 관절·상자를 찍는 작은 도화지예요.
import math
import numpy as np
from PIL import Image, ImageDraw
W, H, OX, OY = 128, 112, 54, 100
YY, XX = np.mgrid[0:H, 0:W] + .5
OUT = (27, 18, 30)
hexs = lambda s: [tuple(int(c[i:i+2], 16) for i in (0, 2, 4)) for c in s.split()]
R = dict(skin=hexs('8a4636 c97a56 f0b184 ffd9b0'), steel=hexs('3c4560 77859f b9c6d6 f4fbff'), brass=hexs('5e3018 a8622a e2a23c ffe08a'),
         copper=hexs('4f2320 8f4030 c96f42 f6ae6c'), leather=hexs('38201c 633626 8f5532 bd7f48'), dark=hexs('1d1a2b 2f2d45 474a68 6a7192'),
         red=hexs('5a1428 9c2136 d8403f ff7d5c'), white=hexs('6d7490 a9b2c6 dfe6ee ffffff'), green=hexs('1f4a35 35803f 74b83c c2ee5a'),
         orange=hexs('5e2010 a8421a ee7a26 ffb060'), khaki=hexs('4a4030 776a4a a6976a d0c394'), cyan=hexs('0b4a7a 1390c0 3fe0ec d9ffff'), glow=hexs('b4380e f0781a ffc23c fff6c0'), pants=hexs('23283f 35426a 506596 7c94bd'))


class Cv:
    def __init__(s):
        s.rgb = np.zeros((H, W, 3), np.uint8); s.a = np.zeros((H, W), bool)

    def put(s, m, tone, ramp, sep=True):
        ramp = np.array(R[ramp] if isinstance(ramp, str) else ramp)
        if sep:   # 다른 부위 위에 겹칠 때 가장자리를 가장 어두운 색으로 갈라요
            p = np.pad(m, 1); inner = p[:-2, 1:-1] & p[2:, 1:-1] & p[1:-1, :-2] & p[1:-1, 2:]
            tone = np.where(m & ~inner & s.a, 0, tone)
        s.rgb[m] = ramp[np.clip(tone, 0, 3).astype(int)][m]; s.a |= m

    def limb(s, p, q, r0, r1, ramp):
        d = np.subtract(q, p); L = max(1e-6, d @ d)
        t = np.clip(((XX - p[0]) * d[0] + (YY - p[1]) * d[1]) / L, 0, 1)
        dx, dy = XX - p[0] - t * d[0], YY - p[1] - t * d[1]; r = r0 + (r1 - r0) * t
        k = (-dx * .75 - dy * .66) / r
        s.put(np.hypot(dx, dy) <= r, np.where(k > .38, 3, np.where(k > -.2, 2, 1)), ramp)

    def poly(s, pts, ramp, light=None, sep=True):
        im = Image.new('L', (W * 8, H * 8)); ImageDraw.Draw(im).polygon([(x * 8, y * 8) for x, y in pts], fill=255)
        m = np.asarray(im.resize((W, H), Image.BOX)) > 127
        xs = [p[0] for p in pts]; u = (XX - min(xs)) / max(1, max(xs) - min(xs))
        s.put(m, np.where(u < .3, 3, np.where(u < .72, 2, 1)) if light is None else np.full((H, W), light), ramp, sep)

    def box(s, c, ang, l, w, fn):   # 돌아간 상자: fn(u,v) -> (마스크, 밝기, 램프이름)
        ca, sa = math.cos(ang), math.sin(ang); u = (XX - c[0]) * ca + (YY - c[1]) * sa; v = -(XX - c[0]) * sa + (YY - c[1]) * ca
        up = 1 if ca >= 0 else -1
        for m, tone, ramp in fn(u, v, up):
            s.put(m & (abs(u) <= l) & (abs(v) <= w), tone, ramp, False)

    def stamp(s, im, x, y):
        a = np.asarray(im); h, w = a.shape[:2]; x, y = int(round(x)), int(round(y))
        for j in range(h):
            for i in range(w):
                if a[j, i, 3] > 0 and 0 <= y + j < H and 0 <= x + i < W: s.rgb[y + j, x + i] = a[j, i, :3]; s.a[y + j, x + i] = True

    def done(s):
        p = np.pad(s.a, 1); ring = (p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:]) & ~s.a
        s.rgb[ring] = OUT; return np.dstack([s.rgb, np.where(s.a | ring, 255, 0).astype(np.uint8)])


P = lambda p, a, l: (p[0] + math.sin(a) * l, p[1] + math.cos(a) * l)
D = math.radians
