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
         orange=hexs('5e2010 a8421a ee7a26 ffb060'), khaki=hexs('4a4030 776a4a a6976a d0c394'), cyan=hexs('0b4a7a 1390c0 3fe0ec d9ffff'), glow=hexs('b4380e f0781a ffc23c fff6c0'), pants=hexs('23283f 35426a 506596 7c94bd'),
         violet=hexs('2a1a5c 5230a8 8a5ce0 cda8ff'), navy=hexs('141a36 26305c 3c4c88 6a80c0'), mint=hexs('2f6a5c 5aa88c 9adcbc e2fff0'), forest=hexs('0f3328 1c5a40 2f8058 62b888'), hairV=hexs('351a78 6a3cd0 a07af0 dcc4ff'), hairG=hexs('1c5a2a 3a9a34 74d048 c8f884'), hairB=hexs('38201c 5c3526 845038 b07850'), hairS=hexs('4c4c74 8e93c4 b8bee4 dde2f1'), hairR=hexs('5a1020 9c1c28 d03434 ff7a5c'), white2=hexs('5a6484 98a4c0 d4deec ffffff'))


class Cv:
    def __init__(s):
        s.rgb = np.zeros((H, W, 3), np.uint8); s.a = np.zeros((H, W), bool); s.big(1, (0, 0))

    def big(s, z, org, at=None): s.z, s.org, s.at = z, org, at or org   # org을 at에 놓고 그 둘레를 z배로 키워 그려요

    def to(s, p): return s.at[0] + (p[0] - s.org[0]) * s.z, s.at[1] + (p[1] - s.org[1]) * s.z

    def put(s, m, tone, ramp, sep=True):
        ramp = np.array(R[ramp] if isinstance(ramp, str) else ramp)
        if sep:   # 다른 부위 위에 겹칠 때 가장자리를 가장 어두운 색으로 갈라요
            p = np.pad(m, 1); inner = p[:-2, 1:-1] & p[2:, 1:-1] & p[1:-1, :-2] & p[1:-1, 2:]
            tone = np.where(m & ~inner & s.a, 0, tone)
        s.rgb[m] = ramp[np.clip(tone, 0, 3).astype(int)][m]; s.a |= m

    def limb(s, p, q, r0, r1, ramp):
        p, q, r0, r1 = s.to(p), s.to(q), r0 * s.z, r1 * s.z; d = np.subtract(q, p); L = max(1e-6, d @ d)
        t = np.clip(((XX - p[0]) * d[0] + (YY - p[1]) * d[1]) / L, 0, 1)
        dx, dy = XX - p[0] - t * d[0], YY - p[1] - t * d[1]; r = r0 + (r1 - r0) * t
        k = (-dx * .75 - dy * .66) / r
        s.put(np.hypot(dx, dy) <= r, np.where(k > .38, 3, np.where(k > -.2, 2, 1)), ramp)

    def poly(s, pts, ramp, light=None, sep=True):
        pts = [s.to(p) for p in pts]; im = Image.new('L', (W * 8, H * 8)); ImageDraw.Draw(im).polygon([(x * 8, y * 8) for x, y in pts], fill=255)
        m = np.asarray(im.resize((W, H), Image.BOX)) > 127
        xs = [p[0] for p in pts]; u = (XX - min(xs)) / max(1, max(xs) - min(xs))
        s.put(m, np.where(u < .3, 3, np.where(u < .72, 2, 1)) if light is None else np.full((H, W), light), ramp, sep)

    def box(s, c, ang, l, w, fn):   # 돌아간 상자: fn(u,v) -> (마스크, 밝기, 램프이름)
        c = s.to(c); ca, sa = math.cos(ang), math.sin(ang); u = ((XX - c[0]) * ca + (YY - c[1]) * sa) / s.z; v = (-(XX - c[0]) * sa + (YY - c[1]) * ca) / s.z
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


# ───────── 배경과 건물을 칠하는 도구 ─────────
BAY = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16 - .47
bay = lambda h, w: np.tile(BAY, (h // 4 + 1, w // 4 + 1))[:h, :w]
col = lambda s: np.array(hexs(s), np.uint8)


def ramp(v, pal, d=1.):   # 0~1 값을 팔레트 단계로 (단계 사이는 바둑판 디더)
    p = col(pal); h, w = v.shape; return p[np.clip(np.floor(v * len(p) + bay(h, w) * d), 0, len(p) - 1).astype(int)]


def noise(n, k, seed):   # 양끝이 이어지는 1차원 물결
    r = np.random.default_rng(seed); x = np.arange(n) / n * 2 * np.pi; return sum(r.uniform(.5, 1) / (i + 1) ** .9 * np.sin(x * (i + 1) * k + r.uniform(0, 7)) for i in range(6))


class Layer:
    def __init__(s, w, h): s.w, s.h = w, h; s.a = np.zeros((h, w, 4), np.uint8); s.y, s.x = np.mgrid[0:h, 0:w] + .5
    def paint(s, m, rgb): s.a[m, :3] = (rgb[m] if getattr(rgb, 'ndim', 1) == 3 else rgb); s.a[m, 3] = 255
    def blobs(s, cs, pal, d=.8, lo=.12, leaf=0.):   # 공 여러 개를 겹쳐 구름·나뭇잎 덩어리를 만들어요 (양끝 이어짐)
        z = np.full((s.h, s.w), -1.); t = np.zeros((s.h, s.w))
        for cx, cy, r in cs:
            for o in (-s.w, 0, s.w):
                x0, x1, y0, y1 = int(max(0, cx + o - r)), int(min(s.w, cx + o + r + 1)), int(max(0, cy - r)), int(min(s.h, cy + r + 1))
                if x0 >= x1 or y0 >= y1: continue
                dx, dy = (s.x[y0:y1, x0:x1] - cx - o) / r, (s.y[y0:y1, x0:x1] - cy) / r; q = 1 - dx * dx - dy * dy; m = q > 0; h = np.sqrt(np.maximum(q, 0)); zz = h * r + cy * .35
                up = m & (zz > z[y0:y1, x0:x1]); z[y0:y1, x0:x1][up] = zz[up]; t[y0:y1, x0:x1][up] = np.clip(.5 + (-dx * .42 - dy * .52 + h * .22 - .1) * .85, lo, .999)[up]
        if leaf:   # 잎 무늬: 작은 조각마다 밝기를 조금씩 흔들어요
            r = np.random.default_rng(len(cs)); k = r.uniform(-1, 1, (s.h // 2 + 2, s.w // 3 + 2)); yy, xx = np.mgrid[0:s.h, 0:s.w]; t = np.clip(t + k[yy // 2, (xx + (yy // 2 % 2)) // 3] * leaf, 0, .999)
        s.paint(z > -1, ramp(t, pal, d))
    def gear(s, cx, cy, r, teeth, pal, hub=.45, rot=0.):
        d = np.hypot(s.x - cx, s.y - cy); an = np.arctan2(s.y - cy, s.x - cx) + rot; R_ = r * np.where(np.cos(an * teeth) > .05, 1, .84)
        sp = (d < r * .66) & (d > r * .3) & (np.abs(((an * 5 / 2 / np.pi) % 1) - .5) < .34); m = (d < R_) & ~sp
        t = np.clip(.5 + (-(s.x - cx) - (s.y - cy)) / r * .28 + np.where(d > r * .78, .12, 0) - np.where((d < r * .7) & (d > r * .62), .25, 0), 0, .99); s.paint(m, ramp(t, pal, .5))
        s.paint((d < r * .12), col(pal)[0])
    def save(s, path): Image.fromarray(s.a).save(path)


def shrink(im, w, h, colors=26):
    a = np.asarray(im).astype(float); a[..., :3] *= a[..., 3:] / 255
    s = np.asarray(Image.fromarray(a.astype(np.uint8)).resize((max(1, round(w)), max(1, round(h))), Image.BOX)).astype(float)
    al = s[..., 3:]; rgb = np.clip(s[..., :3] * 255 / np.maximum(al, 1), 0, 255); m = rgb.mean(axis=2, keepdims=True)
    rgb = np.clip((rgb - 128) * 1.08 + 128 + (rgb - m) * .12, 0, 255).astype(np.uint8)
    return Image.fromarray(np.dstack([np.asarray(Image.fromarray(rgb).quantize(colors, dither=0, kmeans=4 if colors > 99 else 0).convert('RGB')), np.where(al[..., 0] > 140, 255, 0).astype(np.uint8)]))
