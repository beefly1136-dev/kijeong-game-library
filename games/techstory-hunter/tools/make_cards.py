# 개념 고르기 카드의 그림을 도트로 그려요: assets/cards.png, assets/work.png, assets/cards.js (make_hero.py, make_fox.py, make_world.py 다음에 실행)
# 네 배 크기에서 모양과 빛을 계산한 다음 줄이고, 재료마다 정한 색 단계로 칠하고, 어두운 테두리를 둘러요.
import json, math, os, re, sys
import numpy as np
from PIL import Image, ImageDraw
DST = os.path.join(os.path.dirname(__file__), '..', 'assets', ''); W, H, K = 136, 76, 4
hx = lambda s: np.array([[int(c[i:i + 2], 16) for i in (0, 2, 4)] for c in s.split()], float)
INK = hx('1b1220')[0]; BAY = np.tile(np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16 - .47, (H // 4 + 1, W // 4 + 1))[:H, :W]
yy, xx = (np.mgrid[0:H * K, 0:W * K] + .5) / K; Y, X = np.mgrid[0:H, 0:W] + .5
PAL = {k: hx(v) for k, v in dict(
    steel='232a3e 3c4560 5f6d8a 8c9bb6 b9c6d6 e6eef8', brass='4a2414 7a4218 b0701e e2a23c ffd36a fff0b0', wood='341a18 5a2f20 86502c b07640 d6a062 f0cc90', hot='7a1a10 c2361a ee6a1c ffa02a ffd45a fff8c8', brick='2a1a2c 402638 5a3442 74464c 8e5c58',
    red='4a1024 7e1a30 b82c38 e2503e ff8a62 ffc09a', orange='5a2010 94401a d0641e f08c34 ffb860 ffdc9c', yellow='6a4210 a87418 dca428 ffd23e ffe888 fffad0', green='143a2c 1f5c38 34863e 5cb044 94d65a d0f48c', teal='0e3440 165a62 248a86 44b8a4 86e0c4 d0fce8',
    blue='16244e 22407e 3066b4 4a94e0 86c4f8 d2f0ff', cyan='0b3a5e 126a96 1c9cc4 3fd0ec 94f0fc e8ffff', violet='24184e 44308a 6a4cc0 9a78ec c8acff f0e4ff', pink='5a1a48 962c70 d04c98 f880c0 ffb4dc ffe4f4', white='5a6484 8e9ab8 b8c4d8 dce4f0 f6faff ffffff', stone='2e2838 4a4250 6c6270 948a94 bcb2b4 e2dad4',
    sand='4a3230 745240 a07c58 c8a678 e6cc9c fae8c4', egg='7a4058 b06a80 dc98a8 f4c0c8 fcdce0 fff4f4', skin='6a3a30 a8644a dc9468 f6bc8c ffdcb0 fff0d4', paper='6e5a4c a08a70 d0bc98 ecdcb8 faf0d4 fffcf0', oil='0c0a14 1a1424 2c2038 46325a 6a5088 9a86b8', dark='120e1c 1e1a30 2e2a48 443e64 605a84 8a84ac', leafy='1c4a24 2c7030 489a38 74c444 a8e462 e0fc9c',
    sky='3f86d0 58a2e2 78bcee 9cd4f6 c4eafb', dusk='141a3a 1e2852 2a3868 384a80 4a6098', lab='0e2430 143644 1c4a56 285e68 38747a', shop='1c1226 2a1a30 3a2438 4c3040 604048', sea='123c72 1a5a98 2a7cbc 48a2d8 88d0f0', deep='0e3450 14506c 1c6e88 2c8ea4 50b4bc', ground='2c1a1e 48291f 6b4028 8c5a34 aa7848').items()}
PICS = {}


class Pic:
    def __init__(s): s.a = np.zeros((H, W, 3))
    def ramp(s, t, pal, d=.45): p = PAL[pal] if isinstance(pal, str) else pal; return p[np.clip(np.floor(np.clip(t, 0, .999) * len(p) + BAY * d), 0, len(p) - 1).astype(int)]
    def bg(s, pal, glow=None, lo=.05, hi=.95): s.a = s.ramp(lo + (hi - lo) * Y / H, pal, 1.); return s
    def put(s, m, t, pal, out=1, d=.4):   # m, t: 네 배 크기의 모양과 밝기
        c = m.reshape(H, K, W, K); n = c.sum((1, 3)); q = (np.broadcast_to(t, m.shape) * m).reshape(H, K, W, K).sum((1, 3)) / np.maximum(n, 1); o = n > K * K * .45
        if out: p = np.pad(o, 1); e = (p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:]) & ~o; s.a[e] = INK
        s.a[o] = s.ramp(q, pal, d)[o]; return s
    def poly(s, pts, pal, t=.55, out=1, g=(0, 0), d=.4):   # g: 가로, 세로로 밝기가 바뀌는 정도
        im = Image.new('L', (W * K, H * K)); ImageDraw.Draw(im).polygon([(x * K, y * K) for x, y in pts], fill=255); x0, x1 = min(p[0] for p in pts), max(p[0] for p in pts); y0, y1 = min(p[1] for p in pts), max(p[1] for p in pts)
        return s.put(np.asarray(im) > 0, t + ((xx - x0) / max(1, x1 - x0) - .5) * g[0] + ((yy - y0) / max(1, y1 - y0) - .5) * g[1], pal, out, d)
    def box(s, x0, y0, x1, y1, pal, t=.55, bev=1.6, out=1, r=0, tex=0):   # 모서리가 빛나는 판
        m = (xx > x0) & (xx < x1) & (yy > y0) & (yy < y1)
        if r: dx, dy = np.maximum(0, np.maximum(x0 + r - xx, xx - x1 + r)), np.maximum(0, np.maximum(y0 + r - yy, yy - y1 + r)); m &= np.hypot(dx, dy) < r
        l = t - (yy - y0) / (y1 - y0) * .16 - (xx - x0) / (x1 - x0) * .08 + .06 + tex; l = l + .26 * ((yy - y0 < bev) | (xx - x0 < bev * .7)) - .24 * ((y1 - yy < bev) | (x1 - xx < bev * .7)); return s.put(m, l, pal, out)
    def ball(s, x, y, r, pal, ry=None, out=1, lift=0): u, v = (xx - x) / r, (yy - y) / (ry or r); q = 1 - u * u - v * v; h = np.sqrt(np.maximum(q, 0)); return s.put(q > 0, .5 + (-u * .42 - v * .52 + h * .26 - .1) * .9 + lift, pal, out)
    def cap(s, x0, y0, x1, y1, r0, pal, r1=None, out=1, lift=0):   # 굵기가 있는 막대
        r1 = r0 if r1 is None else r1; dx, dy = x1 - x0, y1 - y0; t = np.clip(((xx - x0) * dx + (yy - y0) * dy) / max(dx * dx + dy * dy, 1e-6), 0, 1); r = r0 + (r1 - r0) * t; u, v = xx - x0 - dx * t, yy - y0 - dy * t
        return s.put(np.hypot(u, v) < r, .56 - (u * .5 + v * .75) / r * .42 + lift, pal, out)
    def bar(s, x0, y0, x1, y1, w, pal, out=1, lift=0):   # 끝이 네모난 막대
        L = math.hypot(x1 - x0, y1 - y0); c, q = (x1 - x0) / L, (y1 - y0) / L; a, b = (xx - x0) * c + (yy - y0) * q, -(xx - x0) * q + (yy - y0) * c; k = b if c > .3 else -b if c < -.3 else (-b if q > 0 else b); return s.put((a > 0) & (a < L) & (abs(b) < w / 2), .55 - k / w * .62 + lift, pal, out)
    def arrow(s, x0, y0, x1, y1, pal='yellow', w=4, h=6):
        L = math.hypot(x1 - x0, y1 - y0); c, q = (x1 - x0) / L, (y1 - y0) / L; a, b = (xx - x0) * c + (yy - y0) * q, -(xx - x0) * q + (yy - y0) * c; m = (a > 0) & (a < L - h + .5) & (abs(b) < w / 2) | (a > L - h) & (a < L) & (abs(b) < (L - a) / h * w * 1.25); return s.put(m, .74 - b * (1 if c > .1 or abs(c) <= .1 and q < 0 else -1) / w * .4, pal)
    def gear(s, x, y, r, n, pal, hole=.3, rot=0., out=1):
        d = np.hypot(xx - x, yy - y); an = np.arctan2(yy - y, xx - x) + rot; R = r * (.86 + .14 * np.clip(np.cos(an * n) * 3, -1, 1)); m = (d < R) & (d > r * hole); return s.put(m, .52 - ((xx - x) + (yy - y)) / r * .22 + np.where((d > r * .72) & (d < r * .8), -.2, 0) + np.where(d < r * (hole + .14), .14, 0), pal, out)
    def ring(s, x, y, r, w, pal, a0=0, a1=7, out=1): d = np.hypot(xx - x, yy - y); an = np.arctan2(yy - y, xx - x) % (2 * np.pi); m = (abs(d - r) < w / 2) & (an >= a0) & (an <= a1); return s.put(m, .55 - (d - r) / w * .6 * np.sign(-(xx - x) - (yy - y) + .01) * -1, pal, out)
    def curve(s, f, x0, x1, w, pal, out=1, lift=.1): y = f(xx); sl = np.gradient(y, axis=1) * K; b = (yy - y) / np.sqrt(1 + sl ** 2); return s.put((xx > x0) & (xx < x1) & (abs(b) < w / 2), .55 - b / w * .6 + lift, pal, out)
    def glow(s, x, y, r, c, k=.6, ry=None):   # 둘레가 은은하게 밝아져요
        q = np.clip(1 - np.hypot((X - x), (Y - y) * r / (ry or r)) / r, 0, 1); q = np.floor(np.clip(q * 5 + BAY, 0, 5)) / 5 * k; s.a += (hx(c)[0] - s.a) * q[..., None]; return s
    def dot(s, x, y, c, w=1, h=1): s.a[max(0, int(y)):max(0, int(y) + h), max(0, int(x)):max(0, int(x) + w)] = hx(c)[0]; return s
    def spark(s, x, y, r=3, c='fff6b0'):
        for i in range(-r, r + 1): s.dot(x + i, y, c); s.dot(x, y + i, c)
        return s.dot(x, y, 'ffffff').dot(x - 1, y - 1, c, 3, 3).dot(x, y, 'ffffff') if r > 2 else s.dot(x, y, 'ffffff')
    def sparks(s, pts, c='ffd45a'):
        for x, y in pts: s.dot(x, y, c, 2, 1); s.dot(x, y, 'fff8c8')
        return s
    def stamp(s, im, x, y, flip=False):   # 게임에 쓰는 그림을 그대로 붙여요. (x, y)는 왼쪽 위
        a = np.asarray(im)[:, ::-1] if flip else np.asarray(im); h, w = a.shape[:2]; x, y = int(x), int(y); x0, y0, x1, y1 = max(0, x), max(0, y), min(W, x + w), min(H, y + h); q = a[y0 - y:y1 - y, x0 - x:x1 - x]; m = q[..., 3] > 120; s.a[y0:y1, x0:x1][m] = q[..., :3][m]; return s
    # ── 자주 쓰는 배경 ──
    def cloud(s, x, y, k=1.): [s.ball(x + a * k, y + b * k, r * k, 'white', out=0, lift=.16) for a, b, r in ((-9, 2, 5), (9, 2, 5), (0, -2, 8), (-4, 2, 6), (5, 2, 6))]; s.a[int(y + 7 * k):int(y + 7 * k) + 2, int(x - 13 * k):int(x + 13 * k)] = s.a[int(y + 7 * k):int(y + 7 * k) + 2, int(x - 13 * k):int(x + 13 * k)]; return s
    def day(s): s.bg('sky'); s.cloud(24, 12, .8); s.cloud(108, 9, .9); return s.put(yy > 45 + 5 * np.sin(xx * .06 + 1) + 3 * np.sin(xx * .13), .5 - (yy - 42) / 60, hx('4c8ab0 62a4bc 7cbcc4 98d0cc'), 0)
    def water(s, y, pal='sea', out=1):
        s.put(yy > y + .5 * np.sin(xx * .5), .86 - (yy - y) / (H - y) * .75, pal, out); r = np.random.default_rng(int(y))
        for _ in range(16): q = r.integers(int(y) + 3, H - 1); s.dot(r.integers(0, W - 8), q, 'd8f6ff' if q < y + 10 else '6ab8e0', r.integers(3, 8))
        return s
    def bank(s, x0, x1, y=50):   # 풀이 덮인 절벽
        n = 1.4 * np.sin(yy * .9) + np.sin(yy * .37 + x0); m = (yy > y) & (xx > x0 + (n if x0 > 0 else 0)) & (xx < x1 + (n if x1 < W else 0)); s.put(m, .62 - (yy - y) / 60 + .1 * np.sin(xx * .5 + np.floor(yy / 6) * 2.1) - .22 * ((yy % 7) < 1), 'ground'); s.put(m & (yy < y + 4 + 1.6 * np.sin(xx * 1.3)), .85 - (yy - y) * .11, 'leafy', 0); return s
    def canyon(s, y=50): s.day(); s.water(66); s.bank(0, 25, y); return s.bank(111, W, y)
    def shop(s):   # 대장간 벽
        s.bg('shop'); row = np.floor(Y / 8); k = ((X + (row % 2) * 8) % 16 < 1) | (Y % 8 < 1); s.a[k] = s.a[k] * .72; s.box(-2, 64, W + 2, 78, 'stone', .42, out=1); return s
    def lab(s):
        s.bg('lab'); k = (X % 17 < 1) | (Y % 17 < 1); s.a[k] = s.a[k] * .84; return s
    def grid(s, pal='dusk'): s.bg(pal, hi=.8); k = (X % 12 < 1) | (Y % 12 < 1); s.a[k] = s.a[k] * 1.16; return s
    def road(s, y=58): s.box(-2, y, W + 2, H + 2, 'dark', .55, 1); [s.dot(x, y + 8, 'ffe888', 9, 2) for x in range(4, W, 20)]; return s


def pic(f): PICS[f.__name__.rstrip('_')] = f; return f


src = open(DST + 'sheets.js', encoding='utf8').read(); SH = json.loads(src[src.index('{'):src.rindex('}') + 1]); HERO = Image.open(DST + 'hero.png').convert('RGBA'); FOX = Image.open(DST + 'fox.png').convert('RGBA')
def hero(job, a='idle', i=0): D = SH['hero']; n = D['anim'][job][a][0] + i; x, y = n % D['cols'] * D['w'], n // D['cols'] * D['h']; im = HERO.crop((x, y, x + D['w'], y + D['h'])); return im.crop(im.getbbox())
def fox(r, i=0): im = FOX.crop((i * 72, r * 56, i * 72 + 72, r * 56 + 56)); return im.crop(im.getbbox())


# ── 다리 ──
def deck(p, y=47, pal='wood'):
    p.box(18, y, 118, y + 5, pal, .55, 1); [p.dot(x, y + 1, '5a2f20' if pal == 'wood' else '3c4560', 1, 4) for x in range(22, 117, 6)]
@pic
def truss(p):
    p.canyon(52); T, B, top = 22, 47, (42, 55, 68, 81, 94)
    for x0, x1 in ((42, 55), (55, 68), (81, 68), (94, 81)): p.bar(x0, T, x1, B, 3.2, 'steel')
    for x in top: p.bar(x, T, x, B, 2.6, 'steel', lift=-.1)
    p.box(39, T - 2, 97, T + 2.4, 'steel', .66, 1); p.bar(42, T, 27, B, 4, 'steel', lift=.1); p.bar(94, T, 109, B, 4, 'steel', lift=.04); deck(p)
    for x in top: p.ball(x, T, 2.6, 'brass')
    for x in (27, *top, 109): p.ball(x, B + 1, 2.4, 'brass')
@pic
def arch(p):
    p.canyon(48); f = lambda x: 66 - 20 * np.sqrt(np.maximum(0, 1 - ((x - 68) / 44) ** 2)); y0 = f(xx); m = (xx > 24) & (xx < 112) & (yy > 40) & (yy < y0); blk = np.floor(xx / 8 + np.floor(yy / 6) % 2 * .5)
    p.put(m, .5 + .1 * np.sin(blk * 5.1 + np.floor(yy / 6) * 3.3) - .25 * ((yy % 6 < 1) | ((xx + np.floor(yy / 6) % 2 * 4) % 8 < 1)) - (xx - 68) / 300, 'stone')
    d = np.hypot((xx - 68) / 44, (yy - 66) / 20); an = np.degrees(np.arctan2((66 - yy) / 20, (xx - 68) / 44)); p.put((d > 1) & (d < 1.22) & (yy < 66) & (yy > 40), .72 - .4 * (abs(an) % 10 < 1.2) - (xx - 68) / 260, 'sand'); p.box(20, 36, 116, 42, 'stone', .74, 1.4); p.box(20, 33, 116, 36, 'sand', .7, 1)
def cable(p, tw=(42, 94), top=14, y=48):
    def f(x): return np.where(x < tw[0], top + (tw[0] - x) * 1.15, np.where(x > tw[1], top + (x - tw[1]) * 1.15, top + 26 * (1 - ((x - 68) / 26.) ** 2)))
    for x in range(20, 118, 5):
        v = float(f(np.array(float(x)))); 
        if v < y - 2: p.dot(x, v, 'dce4f0', 1, int(y - v))
    for x in tw: p.box(x - 3, top - 4, x + 3, 72, 'red', .6, 1); p.box(x - 4.4, top - 6, x + 4.4, top - 2, 'red', .74, 1); p.box(x - 4.4, y - 12, x + 4.4, y - 9, 'red', .5, 1)
    p.curve(f, 13, 123, 2.8, 'paper', lift=.2); p.box(8, y, 128, y + 4.6, 'steel', .62, 1)
@pic
def susp(p): p.day(); p.water(62); p.bank(0, 16, 52); p.bank(120, W, 52); cable(p)
@pic
def hang(p):
    susp(p); p.arrow(68, 47, 68, 24, 'yellow', 5, 8); p.arrow(56, 38, 45.5, 20, 'yellow', 4, 7); p.arrow(80, 38, 90.5, 20, 'yellow', 4, 7)
@pic
def tri(p):
    p.grid(); p.glow(74, 44, 44, '4a94e0', .35); A, B, C = (74, 12), (44, 62), (104, 62); [p.bar(*a, *b, 6.4, 'cyan') for a, b in ((A, B), (A, C), (B, C))]; [p.ball(*q, 5.4, 'brass') for q in (A, B, C)]; [p.ball(*q, 1.8, 'dark', out=0) for q in (A, B, C)]; p.arrow(18, 12, 60, 12, 'yellow', 7, 10); p.spark(66, 8, 2)
@pic
def many(p):
    p.grid(); k = 13
    for i in range(7): p.bar(30 + i * 11 + k, 17, 30 + i * 11, 61, 4.6, 'steel', lift=.08 * (i % 2))
    p.bar(26 + k, 16, 100 + k, 16, 5, 'steel', lift=.12); p.bar(24, 62, 104, 62, 5, 'steel'); p.arrow(6, 16, 32, 16, 'red', 6, 9); [p.ball(x, y, 2.6, 'brass') for x, y in ((30 + k, 16), (96 + k, 16), (30, 62), (96, 62))]
@pic
def thick(p):
    p.grid(); p.poly([(14, 26), (28, 16), (124, 16), (110, 26)], 'wood', .84, g=(-.1, .1)); p.poly([(110, 26), (124, 16), (124, 46), (110, 56)], 'wood', .28); p.box(14, 26, 110, 56, 'wood', .55, 1.4, tex=.07 * np.sin(yy * 1.4 + np.sin(xx * .09) * 3) - .14 * (abs(yy - 41) < .5)); [p.dot(x, y, '5a2f20', 7) for x, y in ((24, 33), (52, 37), (82, 31), (34, 48), (66, 51), (92, 46))]
    p.arrow(6, 40, 6, 26, 'yellow', 4, 6); p.arrow(6, 42, 6, 56, 'yellow', 4, 6); p.box(20, 62, 104, 66, 'dark', .4, 1)


# ── 재료 가공 ──
def anvil(p, x=62, y=52): p.poly([(x - 34, y - 8), (x - 22, y - 9), (x + 26, y - 9), (x + 26, y + 1), (x + 10, y + 3), (x + 10, y + 8), (x + 18, y + 14), (x - 18, y + 14), (x - 10, y + 8), (x - 10, y + 3), (x - 20, y + 1)], 'steel', .42, g=(-.2, -.35)); p.box(x - 22, y - 9, x + 26, y - 6, 'steel', .86, 1, out=0); p.box(x - 20, y + 10, x + 20, y + 15, 'steel', .4, 1)
def hammer(p, x, y, a, pal='steel', L=46):   # (x, y)는 때리는 면의 가운데, a는 자루 방향(도)
    c, q = math.cos(math.radians(a)), math.sin(math.radians(a)); hx0, hy0 = x + q * 9 * (1 if c >= 0 else -1), y - abs(c) * 9; p.bar(hx0, hy0, hx0 + c * L, hy0 + q * L, 5, 'wood'); u, v = -q, c
    p.bar(hx0 - u * 10, hy0 - v * 10, hx0 + u * 10, hy0 + v * 10, 15, pal); [p.bar(hx0 + u * k - u * 1.4, hy0 + v * k - v * 1.4, hx0 + u * k + u * 1.4, hy0 + v * k + v * 1.4, 17, pal, lift=.12) for k in (-9.4, 9.4)]
@pic
def forge(p):
    p.shop(); p.glow(64, 40, 58, 'ff8a2a', .5); anvil(p); p.cap(34, 40, 92, 40, 3.6, 'hot', lift=.14); p.cap(56, 41, 74, 41, 4.4, 'hot', lift=.3); hammer(p, 66, 36, -28); p.glow(66, 37, 15, 'fff8c8', .55); p.spark(66, 37, 6); p.sparks([(44, 28), (36, 20), (50, 18), (30, 32), (84, 30), (94, 34), (88, 46), (40, 46), (24, 24), (98, 26)]); p.bar(18, 45, 38, 40.5, 3, 'steel'); p.bar(18, 37, 38, 40, 3, 'steel')
@pic
def cast(p):
    p.shop(); p.glow(80, 46, 52, 'ff8a2a', .5); p.box(32, 42, 124, 72, 'wood', .5, 2); p.box(36, 46, 120, 70, 'sand', .56, 1, tex=.12 * np.sin(xx * 2.7) * np.sin(yy * 3.1)); p.gear(78, 58, 12.4, 9, 'dark', 0); p.gear(78, 58, 11, 9, 'hot', 0, out=0); p.ball(78, 58, 3.4, 'sand'); p.box(75, 40, 81, 48, 'hot', .8, 1); p.poly([(68, 37), (88, 37), (82, 43), (74, 43)], 'sand', .7)
    p.bar(2, 8, 34, 14, 4, 'steel'); p.poly([(30, 5), (54, 3), (66, 20), (58, 27), (42, 27), (32, 20)], 'stone', .5, g=(-.35, -.2)); p.poly([(31, 9), (57, 7), (59, 10), (31, 13)], 'steel', .6); p.poly([(50, 3), (55, 2), (68, 20), (62, 22)], 'hot', .9); p.curve(lambda x: 20 + (x - 65) ** 2 * .115, 65, 75.4, 4.6, 'hot', lift=.3); p.cap(77.6, 32, 78, 46, 2.6, 'hot', lift=.32); p.glow(78, 36, 12, 'fff8c8', .4); p.sparks([(94, 30), (100, 24), (68, 32), (104, 36), (90, 22)])
def plank(p, x0, x1, y0=44, y1=58, lift=0): p.box(x0, y0, x1, y1, 'wood', .62 + lift, 1.6, tex=.08 * np.sin(yy * 1.7 + np.sin(xx * .11 + 1) * 2.4)); [p.dot(x, y0 + 5 + (x % 3) * 2, '86502c', 6) for x in range(int(x0) + 5, int(x1) - 9, 15)]
@pic
def cut(p):
    p.shop(); plank(p, 6, 66); plank(p, 72, 130, 46, 60, -.06); p.poly([(72, 46), (77, 46), (77, 60), (72, 60)], 'wood', .92, 0); p.gear(69, 30, 24, 18, 'steel', .12, .1); d = np.hypot(xx - 69, yy - 30); p.put((d < 15) & (d > 14), .3, 'steel', 0); p.ball(69, 30, 7, 'brass'); p.ball(69, 30, 2.6, 'dark'); a = np.degrees(np.arctan2(yy - 30, xx - 69)); p.put((d > 8) & (d < 19) & (abs(a + 125) < 12), .98, 'steel', 0)
    p.ring(69, 30, 30, 2.4, 'white', 3.5, 4.4, 0); p.sparks([(44, 40), (38, 34), (32, 38), (48, 34), (26, 30), (40, 28), (34, 42), (92, 42), (98, 38)], 'f0cc90'); [p.ball(x, y, 1.6, 'wood', out=0, lift=.3) for x, y in ((36, 62), (44, 63), (30, 64), (52, 62), (60, 64))]
def nail(p, x, y, h=12): p.box(x - 1.3, y, x + 1.3, y + h, 'steel', .7, .6); p.box(x - 3.4, y - 1.4, x + 3.4, y + 1.4, 'steel', .8, .8)
@pic
def join(p):
    p.shop(); plank(p, 8, 88, 50, 62, -.06); plank(p, 48, 128, 37, 49); nail(p, 60, 35.6, 2); nail(p, 82, 24, 13); hammer(p, 82, 22, -22, L=50); p.glow(82, 23, 9, 'fff8c8', .5); p.spark(82, 23, 4); p.sparks([(70, 20), (66, 28), (96, 26)])
@pic
def paint(p):
    p.shop(); plank(p, 8, 100, 46, 60); p.put((xx > 8) & (xx < 58 + 3 * np.sin(yy * 1.3)) & (yy > 46) & (yy < 53 + 2.4 * np.sin(xx * .7)), .78 - (yy - 46) * .05, 'cyan', 0); p.bar(66, 38, 104, 8, 5, 'wood'); p.poly([(58, 38), (68, 31), (73, 39), (62, 47)], 'steel', .66, g=(-.3, 0)); p.poly([(50, 46), (59, 38), (64, 46), (54, 54)], 'cyan', .7, g=(-.2, -.2)); p.box(106, 40, 128, 64, 'white', .5, 1.6, r=2); p.ball(117, 41, 11, 'cyan', 4); p.box(106, 50, 128, 56, 'cyan', .56, 1); p.ring(117, 40, 11, 1.4, 'steel', 3.2, 6.2)
def flame(p, x, y, k=1.): p.poly([(x - 6 * k, y), (x - 7 * k, y - 6 * k), (x - 3 * k, y - 11 * k), (x - 2 * k, y - 18 * k), (x + 3 * k, y - 11 * k), (x + 6 * k, y - 7 * k), (x + 5 * k, y)], 'hot', .42); p.poly([(x - 3.4 * k, y), (x - 3 * k, y - 6 * k), (x, y - 11 * k), (x + 3 * k, y - 5 * k), (x + 2.6 * k, y)], 'hot', .84, 0)
@pic
def melt(p):
    p.shop(); p.glow(98, 54, 32, 'ff8a2a', .45); [p.box(a, 40, a + 5, 66, 'steel', .5, 1) for a in (8, 45, 73, 122)]; p.box(4, 30, 54, 40, 'pink', .62, 2, r=2); p.arrow(57, 34, 70, 34, 'yellow', 5, 7); f = lambda x: 33 + 17 * np.exp(-((x - 100) / 11.) ** 2); p.curve(f, 72, 128, 10, 'pink', lift=.05); [flame(p, a, 68, b) for a, b in ((90, .55), (100, .68), (110, .55))]; [p.curve(lambda x, c=c: 20 + 0 * x, 0, 0, 1, 'white', 0) for c in ()]; p.spark(12, 33, 1); p.sparks([(84, 24), (100, 26), (114, 23)], 'ffd45a')
@pic
def spring(p):
    p.grid(); p.box(44, 63, 92, 69, 'steel', .5, 1.4)
    for i in range(5): y = 60 - i * 8.2; p.bar(84, y - 2, 52, y - 7, 2.6, 'steel', lift=-.34)
    for i in range(6): y = 61 - i * 7.7; p.cap(52, y, 84, y - 3.4, 2.5, 'steel', lift=.08)
    p.box(48, 18.5, 88, 23, 'steel', .7, 1.2); p.ball(68, 10, 8, 'pink'); p.arrow(106, 60, 106, 14, 'yellow', 7, 11); p.arrow(30, 14, 30, 60, 'violet', 5, 9)
@pic
def elec(p):
    p.bg('shop'); p.glow(98, 26, 44, 'ffe888', .5); f = lambda x: 58 + 5 * np.sin((x - 40) * .09); p.curve(f, 38, 92, 4, 'brass'); p.box(8, 38, 40, 62, 'steel', .4, 2, r=2); p.box(8, 38, 24, 62, 'brass', .56, 2, r=2); p.box(12, 34, 18, 38, 'steel', .7, 1); p.box(30, 34, 36, 38, 'steel', .7, 1); p.box(86, 46, 110, 62, 'steel', .5, 2); [p.box(88, y, 108, y + 2, 'steel', .8, .6, 0) for y in (49, 54)]; p.ball(98, 27, 17, 'yellow', lift=.16); p.box(91, 40, 105, 47, 'steel', .6, 1); [p.bar(*q, 2, 'hot', 0, lift=.2) for q in ((93, 40, 95, 26), (103, 40, 101, 26), (95, 26, 98, 31), (98, 31, 101, 26))]; [p.poly([(x, 44), (x - 6, 54), (x - 1, 54), (x - 4, 64), (x + 6, 51), (x + 1, 51), (x + 4, 44)], 'cyan', .8) for x in (56, 73)]


# ── 수송과 물류 ──
def wheel(p, x, y, r=6): p.ball(x, y, r, 'dark'); p.ball(x, y, r * .5, 'steel', lift=.2); p.dot(x - .5, y - .5, '232a3e', 1, 1)
def van(p, x, y, pal='orange', k=1.):   # (x, y)는 왼쪽 아래 바퀴가 닿는 자리
    p.box(x, y - 34, x + 50, y - 7, pal, .56, 2); [p.box(x + 4, y - 30 + i * 6, x + 46, y - 28.6 + i * 6, pal, .34, .1, 0) for i in range(4)]; p.poly([(x + 51, y - 26), (x + 65, y - 26), (x + 73, y - 15), (x + 74, y - 7), (x + 51, y - 7)], 'white', .62, g=(-.1, -.35)); p.poly([(x + 55, y - 23), (x + 64, y - 23), (x + 70, y - 15), (x + 55, y - 15)], 'blue', .6, g=(-.4, -.3)); p.box(x - 1, y - 8, x + 76, y - 4, 'dark', .6, 1); p.box(x + 72, y - 11, x + 76, y - 8, 'yellow', .8, 1); [wheel(p, a, y - 4) for a in (x + 12, x + 38, x + 63)]
def goods(p, x, y, w=13, pal='sand'): p.box(x, y - w, x + w, y, pal, .58, 1.4); p.box(x + w / 2 - 1.4, y - w, x + w / 2 + 1.4, y, 'red', .6, .5, 0); p.dot(x + 2, y - 4, '745240', 3, 1)
@pic
def truck(p): p.day(); p.water(60); p.box(-3, 56, 104, 90, 'dark', .55, 1.4); [p.dot(x, 63, 'ffe888', 9, 2) for x in range(4, 96, 19)]; p.poly([(104, 56), (110, 60), (106, 66), (112, 78), (100, 78), (100, 56)], 'ground', .5); van(p, 16, 60)
@pic
def ship(p):
    p.day(); p.water(54); ks = ['orange', 'green', 'blue', 'yellow', 'red', 'teal']
    for j in range(3):
        for i in range(5 - (j > 1)): x, y = 46 + i * 14, 46 - j * 8; p.box(x, y - 8, x + 13.4, y, ks[(i * 2 + j * 3) % 6], .58, 1.2); [p.dot(x + q, y - 6, '1b1220', 1, 4) for q in ()]
    p.box(22, 16, 42, 46, 'white', .7, 1.6); [p.box(25, y, 40, y + 4, 'blue', .5, 1) for y in (20, 28)]; p.box(27, 6, 35, 16, 'red', .6, 1.4); p.box(27, 8, 35, 11, 'white', .8, .4, 0); p.poly([(10, 46), (128, 46), (118, 64), (18, 64)], 'red', .55, g=(-.25, -.3)); p.poly([(10, 46), (128, 46), (126, 50), (11.6, 50)], 'white', .8, 0); [p.dot(x, 54, 'ffe888', 3, 2) for x in range(24, 116, 11)]; p.put((yy > 61 + 1.2 * np.sin(xx * .7)) & (yy < 64.5 + 1.2 * np.sin(xx * .7)) & (xx > 8) & (xx < 126), .8, 'white', 0); p.cloud(20, 3, .5)
@pic
def plane(p):
    p.bg('sky'); p.cloud(20, 62, 1.1); p.cloud(112, 66, 1.3); p.cloud(112, 14, .8); p.poly([(20, 14), (32, 14), (46, 32), (26, 34)], 'orange', .6, g=(-.2, -.3)); p.poly([(64, 32), (80, 32), (66, 12), (58, 12)], 'steel', .7); p.cap(30, 36, 104, 38, 6.4, 'white', 9.4, lift=.1); p.poly([(20, 32), (36, 30), (34, 40)], 'white', .66); p.poly([(98, 30), (107, 31), (112, 36), (100, 36)], 'blue', .7); [p.box(x, 33, x + 4, 37.4, 'blue', .6, .8) for x in range(44, 94, 8)]; p.poly([(24, 32), (38, 34), (22, 44), (12, 44)], 'orange', .62, g=(0, -.3)); p.poly([(60, 41), (82, 41), (54, 66), (42, 66)], 'steel', .66, g=(-.2, -.2)); p.cap(64, 53, 74, 53, 4, 'orange'); p.put((yy > 42) & (yy < 44) & (xx > 36) & (xx < 106), .6, 'orange', 0); [p.box(a, y, b, y + 1.4, 'white', .8, .2, 0) for a, b, y in ((2, 16, 28), (0, 10, 36), (4, 20, 50))]
@pic
def logi(p):
    p.day(); p.road(60); p.box(2, 26, 36, 62, 'stone', .55, 1.6); p.poly([(-2, 27), (19, 14), (40, 27)], 'red', .58, g=(-.2, -.2)); p.box(8, 38, 30, 62, 'dark', .3, 1); goods(p, 9, 62, 10); goods(p, 20, 62, 10); goods(p, 14, 52, 10); van(p, 42, 66, 'orange'); p.box(119, 30, 140, 62, 'sand', .62, 1.6); p.poly([(115, 31), (128, 20), (142, 31)], 'teal', .6); p.box(123, 44, 134, 62, 'wood', .5, 1.4); p.arrow(48, 14, 112, 14, 'yellow', 6, 10)
@pic
def make(p):
    p.day(); p.box(-2, 66, 140, 80, 'ground', .5, 1); p.box(102, 14, 114, 66, 'brick', .7, 1.6); p.box(100, 12, 116, 18, 'stone', .7, 1.4); [p.ball(a, b, r, 'white', out=0, lift=l) for a, b, r, l in ((110, 6, 5, 0), (118, 2, 6, .06), (127, 0, 7, .1))]
    for i in range(3): x = 14 + i * 28; p.poly([(x, 36), (x, 22), (x + 28, 36)], 'red', .56, g=(-.3, -.1)); p.poly([(x + 3, 35), (x + 3, 27), (x + 18, 35)], 'blue', .7, g=(-.3, 0))
    p.box(12, 36, 100, 66, 'brick', .78, 1.6, tex=-.16 * (yy % 6 < 1)); [p.box(x, 42, x + 14, 52, 'yellow', .66, 1.4) for x in (18, 38, 58)]; p.box(78, 44, 94, 66, 'dark', .4, 1.2); p.gear(86, 55, 6.6, 8, 'brass'); p.box(18, 59, 74, 62, 'steel', .6, 1); [p.box(x, 54, x + 6, 59, 'orange', .66, 1) for x in (22, 38, 54)]
def pin(p, x, y, pal='red'): p.ball(x, y + 9, 5, 'oil', 2, out=0); p.poly([(x - 5, y - 2), (x + 5, y - 2), (x, y + 9)], pal, .45); p.ball(x, y - 3, 6.2, pal); p.ball(x, y - 3.4, 2.4, 'paper', lift=.2)
@pic
def path(p):
    p.bg('shop'); p.box(6, 6, 130, 71, 'paper', .7, 2); [p.box(x, 8, x + 1, 69, 'paper', .5, .1, 0) for x in (47, 88)]; p.put((abs(yy - (44 + 9 * np.sin(xx * .05))) < 4) & (xx > 8) & (xx < 128), .62, 'cyan', 0); [p.ball(x, y, 3.4, 'leafy') for x, y in ((66, 60), (74, 62), (18, 26), (112, 58), (60, 28))]; Q = [(24, 58), (36, 26), (74, 20), (104, 36), (98, 58)]
    for a, b in zip(Q, Q[1:]):
        n = int(math.dist(a, b) / 6); [p.box(a[0] + (b[0] - a[0]) * (i + .3) / n - 1.6, a[1] + (b[1] - a[1]) * (i + .3) / n - 1.4, a[0] + (b[0] - a[0]) * (i + .3) / n + 1.6, a[1] + (b[1] - a[1]) * (i + .3) / n + 1.4, 'red', .56, .3, 0) for i in range(n)]
    p.gear(24, 58, 7, 8, 'brass'); pin(p, 36, 18); pin(p, 74, 12, 'blue'); pin(p, 104, 28, 'green'); p.box(94, 53, 103, 62, 'orange', .6, 1.4)
@pic
def speed(p): p.day(); p.road(); van(p, 52, 64, 'red'); [p.box(a, y, b, y + 2, 'white', .9, .2, 0) for a, b, y in ((8, 46, 30), (18, 48, 38), (2, 44, 46), (22, 50, 54))]; p.ball(46, 62, 4, 'white', out=0, lift=.1); p.ball(39, 60, 3, 'white', out=0, lift=.16); p.ball(33, 63, 2.4, 'white', out=0, lift=.2)
@pic
def onebox(p):
    p.day(); p.road(); van(p, 32, 64, 'steel'); p.box(35, 33, 79, 56, 'dark', .3, 1.2); [p.dot(x, 34, '3c4560', 1, 21) for x in (46, 57, 68)]; goods(p, 50, 56, 12); p.arrow(30, 9, 108, 9, 'yellow', 5, 9); p.arrow(108, 21, 30, 21, 'orange', 5, 9)


# ── 정보통신 ──
def mast(p, x, y0, y1, w=8, tip='violet'):
    p.bar(x - w, y1, x - 1, y0, 2.2, 'steel'); p.bar(x + w, y1, x + 1, y0, 2.2, 'steel', lift=-.2); n = int((y1 - y0) / 9); [p.bar(x - w * (i + 1) / n, y1 - (n - i - 1) * (y1 - y0) / n, x + w * (i + .1) / n, y1 - (n - i) * (y1 - y0) / n, 1.4, 'red' if i % 2 else 'white', 0) for i in range(n)]; p.box(x - 1.6, y0 - 8, x + 1.6, y0 + 2, 'steel', .7, .6); p.ball(x, y0 - 9, 3.4, tip, lift=.14)
def waves(p, x, y, s, pal='violet', n=3): [p.put((abs(np.hypot(xx - x, yy - y) - r) < 1.3) & ((xx - x) * s > abs(yy - y) * 1.05), .8 - i * .12, pal) for i, r in enumerate((10, 17, 24)[:n])]
def peak(p, x, y, w, h=60): t = (yy - y) / h; m = (t > 0) & (abs(xx - x) < t * w + 1.6 * np.sin(yy * .8) + 1); p.put(m, np.where(xx < x + 3 * np.sin(yy * .5), .66, .38) + .08 * np.sin(yy * .9 + xx * .4), hx('26304e 3a4668 56648a 7a8aac a4b2cc')); p.put(m & (yy < y + h * .26 + 2.4 * np.sin(xx * 1.2)), np.where(xx < x + 1, .9, .6), 'white', 0)
@pic
def relay(p):
    p.day(); p.bank(-2, 140, 64); peak(p, 42, 30, 26, 38); peak(p, 96, 30, 24, 38); mast(p, 12, 38, 66, 7, 'cyan'); mast(p, 126, 38, 66, 7, 'cyan'); mast(p, 69, 18, 66, 11, 'violet'); p.ball(69, 26, 7, 'white', 7); p.ball(70.5, 26.6, 4, 'steel', lift=-.1); p.glow(69, 9, 12, 'e8d8ff', .6)
    for a, b in (((18, 26), (59, 10)), ((79, 10), (119, 26))): p.arrow(*a, *b, 'yellow', 3.4, 7)
@pic
def disk(p): p.grid(); p.poly([(28, 16), (98, 16), (108, 26), (108, 66), (28, 66)], 'violet', .5, g=(-.25, -.3)); p.box(44, 16, 88, 34, 'steel', .66, 1.6); p.box(72, 19, 80, 31, 'dark', .4, 1); p.box(38, 40, 98, 64, 'paper', .72, 1.4); [p.box(43, y, x, y + 2, 'blue', .4, .3, 0) for y, x in ((45, 90), (51, 82), (57, 70))]; p.spark(36, 22, 2)
@pic
def keyb(p):
    p.grid(); p.poly([(12, 24), (96, 24), (102, 60), (6, 60)], 'steel', .5, g=(-.1, .2)); p.poly([(6, 60), (102, 60), (102, 65), (6, 65)], 'steel', .24)
    for j in range(4):
        for i in range(9 - (j == 3)): x = 14 + i * 9 - j * 1.4 + (j == 3) * 4; y = 27 + j * 8; w = 7.4 + j * .5; p.box(x, y, x + w, y + 6.4, 'red' if (i, j) == (8, 1) else 'violet' if (i + j * 2) % 7 == 0 else 'white', .68, 1.2)
    p.ball(118, 50, 9, 'white', 13); p.box(117.4, 38, 118.6, 48, 'steel', .3, .1, 0); p.box(116, 41, 120, 46, 'cyan', .6, .6); p.curve(lambda x: 36 - 16 * np.sin((x - 100) * .09), 101, 119, 2, 'dark', lift=.2)
@pic
def wireless(p): p.day(); p.bank(-2, 34, 60); p.bank(102, 140, 60); mast(p, 18, 26, 62, 9); mast(p, 118, 26, 62, 9); waves(p, 20, 18, 1); waves(p, 116, 18, -1); [p.box(x, y, x + 5, y + 5, k, .7, 1) for x, y, k in ((56, 15, 'yellow'), (66, 15, 'yellow'), (76, 15, 'yellow'))]
@pic
def wired(p):
    p.day(); p.bank(-2, 140, 62)
    for a, b in ((14, 68), (68, 122)):
        for k, pal in ((0, 'dark'), (7, 'dark')): p.curve(lambda x, a=a, k=k: 21 + k + 9 * (1 - ((x - a - 27) / 27.) ** 2), a, b, 2.2, pal, lift=.2)
    for x in (14, 68, 122): p.bar(x, 64, x, 10, 5, 'wood'); p.bar(x - 11, 17, x + 11, 17, 3.6, 'wood'); [p.box(x + d - 1.6, 11, x + d + 1.6, 16, 'cyan', .7, .8) for d in (-8, 8)]
    [p.box(x, 30.6, x + 5, 34, 'yellow', .8, .8) for x in (36, 94)]
@pic
def print_(p):
    p.bg('shop'); p.poly([(18, 14), (68, 8), (74, 64), (24, 70)], 'paper', .74, g=(-.1, -.1)); p.poly([(23, 18), (64, 13), (65, 21), (24, 26)], 'dark', .3); p.poly([(25, 30), (44, 28), (46, 46), (27, 48)], 'steel', .6); p.poly([(26, 46), (32, 36), (38, 43), (42, 37), (46, 45)], 'dark', .5, 0); [p.bar(48, 28 + i * 5, 67, 26 + i * 5, 1.4, 'sand', 0, lift=-.3) for i in range(5)]; [p.bar(28, 53 + i * 5, 69, 48 + i * 5, 1.4, 'sand', 0, lift=-.3) for i in range(3)]
    p.poly([(82, 22), (120, 22), (120, 66), (82, 66)], 'red', .5, g=(-.2, -.2)); p.box(118, 24, 124, 64, 'paper', .7, 1); p.box(88, 30, 114, 42, 'paper', .7, 1); p.box(92, 34, 110, 36, 'dark', .5, .2, 0); p.box(82, 22, 86, 66, 'red', .26, 1)
def bulb(p, x, y, on, r=9):
    if on: p.glow(x, y, r * 2.4, 'ffe888', .6)
    p.ball(x, y, r, 'yellow' if on else 'dark', lift=.14 if on else .06); p.box(x - 4, y + r - 1, x + 4, y + r + 6, 'steel', .6, 1)
@pic
def code(p):
    p.grid(); p.poly([(6, 18), (34, 18), (40, 24), (40, 58), (6, 58)], 'paper', .74, g=(-.1, -.1)); [p.box(11, y, 11 + w, y + 2, 'dark', .5, .1, 0) for y, w in ((26, 18), (32, 24), (38, 20), (44, 24), (50, 14))]; p.arrow(45, 38, 62, 38, 'yellow', 6, 9)
    for i, v in enumerate((1, 0, 1)):
        x = 76 + i * 22; bulb(p, x, 26, v); 
        if v: p.box(x - 2, 48, x + 2, 64, 'yellow', .8, 1); p.box(x - 5, 61, x + 5, 65, 'yellow', .7, 1); p.box(x - 5, 49, x - 1, 53, 'yellow', .8, 1)
        else: p.ring(x, 57, 6.4, 4, 'blue')
@pic
def screen(p): p.bg('shop'); p.glow(68, 30, 60, '4a94e0', .3); p.box(28, 6, 108, 56, 'dark', .62, 2, r=3); p.box(32, 10, 104, 52, 'blue', .4, .6, tex=.12 * (xx + yy < 80)); p.ball(52, 28, 10, 'yellow'); [p.dot(x, 26, '1b1220', 2, 3) for x in (48, 55)]; p.ring(52, 29, 5, 1.6, 'dark', .5, 2.6, 0); [p.box(70, y, 70 + w, y + 3, 'white', .8, .4, 0) for y, w in ((20, 28), (28, 20), (36, 25))]; p.poly([(62, 57), (74, 57), (78, 66), (58, 66)], 'steel', .5); p.box(48, 65, 88, 69, 'steel', .62, 1); waves(p, 108, 30, 1, 'cyan', 2)
@pic
def onoff(p):
    p.bg('dark', lo=.02, hi=.3); k = (X % 10 < 1) | (Y % 10 < 1); p.a[k] = p.a[k] + 12; v = (1, 0, 1, 1, 0); r = np.random.default_rng(4)
    for i, q in enumerate(v): p.box(8 + i * 24, 10 if q else 40, 32 + i * 24, 36 if q else 66, 'yellow' if q else 'blue', .3, .1, 0)
    pts = [(8 + i, (20 if v[min(4, i // 24)] else 56) + r.uniform(-6, 6)) for i in range(0, 121, 2)]; [p.bar(*a, *b, 2, 'yellow' if a[1] < 38 else 'cyan', 0, lift=.24) for a, b in zip(pts, pts[1:])]; [p.box(x, 37, x + 7, 39, 'white', .9, .1, 0) for x in range(6, 130, 11)]
@pic
def bright(p): p.bg('dusk'); p.glow(68, 34, 66, 'ffe888', .8); [p.bar(68 + math.cos(a) * 25, 34 + math.sin(a) * 25, 68 + math.cos(a) * (36 if i % 2 else 32), 34 + math.sin(a) * (36 if i % 2 else 32), 3.4, 'yellow', lift=.2) for i, a in enumerate(np.arange(12) * math.pi / 6) if i not in (3, 9)]; bulb(p, 68, 32, 1, 17); p.box(61, 48, 75, 58, 'steel', .6, 1.4); [p.box(60, y, 76, y + 1.6, 'steel', .85, .3, 0) for y in (51, 55)]
@pic
def short(p): p.grid(); p.box(12, 6, 56, 70, 'paper', .74, 1.6); [p.box(17, 12 + i * 6, 17 + w, 14.4 + i * 6, 'dark', .5, .1, 0) for i, w in enumerate((32, 34, 28, 34, 30, 33, 26, 34, 20))]; p.arrow(62, 38, 82, 38, 'yellow', 6, 9); p.box(88, 26, 126, 50, 'paper', .74, 1.6); [p.box(93, y, 93 + w, y + 2.4, 'dark', .5, .1, 0) for y, w in ((33, 28), (40, 18))]


# ── 생명기술 ──
def dna(p, x0, x1, y, r=9, a='teal', b=('orange', 'cyan'), step=.22, ph=0.):
    for x in np.arange(x0 + 2, x1 - 1, 5): u = math.sin(x * step + ph) * r; p.bar(x, y - u, x, y + 0.01 * (1 if u >= 0 else -1), 2, b[0], 0) if abs(u) > 2 else None; p.bar(x, y, x, y + u, 2, b[1], 0) if abs(u) > 2 else None
    p.curve(lambda x: y - np.sin(x * step + ph) * r, x0, x1, 3.6, a, lift=-.12); p.curve(lambda x: y + np.sin(x * step + ph) * r, x0, x1, 3.6, a, lift=.12)
def germ(p, x, y, l=10, r=6, pal='green', face=0, a=0.): c, q = math.cos(a) * l, math.sin(a) * l; p.cap(x - c, y - q, x + c, y + q, r, pal); p.cap(x - c * .6, y - q - r * .45, x + c * .3, y + q * .3 - r * .45, max(1, r * .2), pal, out=0, lift=.4)
def egg(p, x, y, r=22, pal='egg'): p.ball(x, y, r + 2.6, 'white', lift=.1); p.ball(x, y, r, pal, lift=.08); p.ball(x - r * .36, y - r * .42, r * .24, 'white', out=0, lift=.3)
def core(p, x, y, r=8): p.ball(x, y, r, 'violet'); p.ball(x - r * .1, y - r * .1, r * .45, 'violet', out=0, lift=.3)
def twist(p, x, y, r=17, w=4): p.ring(x, y, r, w, 'teal'); [p.bar(x + math.cos(a) * (r - 2), y + math.sin(a) * (r - 2), x + math.cos(a) * (r + 2), y + math.sin(a) * (r + 2), 1, 'dark', 0) for a in np.arange(0, 6.28, .36)]
@pic
def recomb(p): p.lab(); twist(p, 88, 38, 25, 7); p.ring(88, 38, 25, 7.4, 'orange', 3.5, 4.5); [p.bar(88 + math.cos(a) * 20, 38 + math.sin(a) * 20, 88 + math.cos(a) * 30, 38 + math.sin(a) * 30, 2.4, 'white') for a in (3.46, 4.54)]; dna(p, 6, 46, 18, 7, 'orange', ('yellow', 'red')); p.arrow(32, 32, 58, 32, 'yellow', 5, 8); p.bar(16, 66, 42, 46, 3.6, 'steel'); p.bar(16, 48, 42, 64, 3.6, 'steel', lift=.12); p.ring(12, 68, 5, 3, 'red'); p.ring(12, 46, 5, 3, 'red'); p.ball(29, 56, 2, 'brass'); germ(p, 88, 38, 7, 6.4); p.sparks([(66, 12), (72, 8), (60, 18)])
@pic
def nucleus(p): p.lab(); egg(p, 98, 40, 25); p.ring(98, 40, 9.4, 2, 'egg', out=0); p.cap(4, 40, 38, 40, 8, 'cyan', 7); p.poly([(36, 34), (70, 38.6), (70, 41.4), (36, 46)], 'cyan', .7, g=(0, -.5)); p.cap(6, 38, 34, 38, 2, 'cyan', out=0, lift=.36); core(p, 80, 40, 8); p.sparks([(74, 28), (78, 24), (72, 52)], 'c8acff')
def sprout(p, x, y, h):
    p.bar(x, y, x, y - h, 2.4, 'leafy')
    for i in range(max(1, h // 8)): v = y - h + i * 8; k = 5 + i * 1.6; p.poly([(x, v + 3), (x - k, v - 2), (x - k * 1.7, v - 1), (x - k, v + 3)], 'leafy', .56); p.poly([(x, v + 3), (x + k, v - 2), (x + k * 1.7, v - 1), (x + k, v + 3)], 'leafy', .72)
@pic
def tissue(p):
    p.lab(); p.box(4, 66, 132, 71, 'wood', .55, 1.2)
    for i, (x, h) in enumerate(((22, 0), (68, 17), (114, 34))): p.box(x - 15, 12, x + 15, 66, 'cyan', .3, 1.2, r=4); p.box(x - 13, 50, x + 13, 64, 'sand', .7, 1, 0); p.box(x - 17, 9, x + 17, 13, 'white', .74, 1.2); sprout(p, x, 52, h) if h else (p.ball(x, 50, 4.4, 'leafy'), p.ball(x + 4, 51, 3, 'leafy')); p.box(x - 12, 16, x - 10, 48, 'white', .9, .2, 0)
    [p.arrow(a, 38, a + 12, 38, 'yellow', 5, 7) for a in (39, 85)]
@pic
def match(p):
    p.lab(); rows = ('red', 'cyan', 'yellow', 'green'); pal = lambda i: rows[i % 4]
    for x0, n0, x1, n1, c, sx in ((4, 7, 58, 4, 'teal', 0), (78, 4, 78, 0, 'orange', 1)):
        for i in range(12 if not sx else 9):
            x = 6 + i * 7 if not sx else 72 + i * 7; up, dn = (i < 5, i < 8) if not sx else (True, i > 2)
            if sx: x += 0
            if up: p.box(x, 24, x + 5, 38, pal(i), .6, 1); p.box(x - 1, 20, x + 6, 25, c, .66, 1)
            if dn: p.box(x, 39, x + 5, 53, pal(i + 2), .6, 1); p.box(x - 1, 52, x + 6, 57, c, .6, 1)
    p.arrow(50, 12, 64, 12, 'yellow', 4, 7); p.arrow(92, 12, 78, 12, 'yellow', 4, 7); p.arrow(44, 66, 60, 66, 'yellow', 4, 7); p.arrow(92, 66, 76, 66, 'yellow', 4, 7)
@pic
def bigger(p): p.lab(); dna(p, 6, 38, 38, 7); p.arrow(44, 38, 62, 38, 'yellow', 6, 9); dna(p, 70, 132, 38, 24, step=.12, ph=1.2)
@pic
def fast(p): p.lab(); [p.curve(lambda x, k=k: 38 + k * 5 + np.sin(x * .3 + k) * (4 + (58 - x) * .06), 14, 58, 2.4, 'green') for k in (-1, 0, 1)]; germ(p, 84, 38, 20, 16); [p.ball(x, 36, 3, 'white') for x in (96, 106)]; [p.dot(x, 35, '1b1220', 2, 3) for x in (97, 107)]; [p.box(a, y, b, y + 1.8, 'white', .9, .1, 0) for a, b, y in ((2, 24, 18), (10, 38, 24), (4, 28, 56), (16, 42, 62))]
@pic
def like(p): p.day(); p.bank(-2, 140, 62); a, b = fox(1), fox(2, 2); p.stamp(a, 2, 64 - a.height); p.stamp(b, 134 - b.width, 64 - b.height); p.arrow(70, 50, 92, 50, 'yellow', 6, 9); p.glow(86, 17, 20, 'e8d8ff', .5); core(p, 86, 17, 10)
@pic
def egglike(p): p.day(); p.bank(-2, 140, 62); egg(p, 23, 38, 17); p.arrow(46, 40, 66, 40, 'yellow', 6, 9); a = fox(0); p.stamp(a, 134 - a.width, 64 - a.height)
@pic
def care(p):
    p.day(); p.bank(-2, 140, 62); a, b = fox(0), fox(2, 1); p.stamp(a, 14, 64 - a.height); p.stamp(b, 84, 64 - b.height, True)
    for x, y, r in ((90, 16, 5.4), (106, 9, 3.6)): p.ball(x - r * .6, y, r, 'red', lift=.1); p.ball(x + r * .6, y, r, 'red', lift=.1); p.poly([(x - r * 1.5, y + r * .4), (x + r * 1.5, y + r * .4), (x, y + r * 2.1)], 'red', .5, 0); p.ball(x, y + .4, r * .8, 'red', out=0, lift=.1)
def slick(p, x, y, w, h=5): p.ball(x, y, w, 'oil', h); p.ball(x - w * .3, y - h * .3, w * .3, 'violet', h * .3, out=0, lift=.1)
def fish(p, x, y, s=1, pal='orange'): p.poly([(x - 8 * s, y), (x - 14 * s, y - 5), (x - 14 * s, y + 5)], pal, .5); p.ball(x, y, 9, pal, 5); p.ball(x + 4 * s, y - 1, 1.6, 'white'); p.dot(x + 4 * s, y - 1, '1b1220')
def bubbles(p, pts): [(p.ball(x, y, r + .4, 'cyan', lift=.3), p.dot(x - r * .4, y - r * .5, 'ffffff')) for x, y, r in pts]
@pic
def eatoil(p): p.day(); p.water(26, 'deep', 0); slick(p, 34, 27, 26); slick(p, 106, 27, 22, 4.4); germ(p, 40, 40, 8, 5.6, a=.5); germ(p, 66, 32, 8, 5.6, a=-.3); germ(p, 98, 41, 8, 5.6, a=-.5); [slick(p, x, y, r, r * .8) for x, y, r in ((54, 40, 3), (28, 46, 2.4), (84, 34, 3), (112, 48, 2.2))]; germ(p, 26, 60, 6, 4.4, a=.2); fish(p, 78, 60); fish(p, 120, 64, -1, 'yellow'); bubbles(p, [(60, 54, 2), (64, 48, 1.6), (46, 62, 2)])
@pic
def filter(p):
    p.lab(); p.box(44, 18, 92, 58, 'cyan', .34, 1.4); rng = np.random.default_rng(2); L = ((22, 33, 'stone'), (33, 44, 'sand'), (44, 55, 'dark'))
    for y0, y1, c in L: p.box(46, y0, 90, y1, c, .56, 1, tex=.2 * np.sin(np.floor(xx * .6) * 12.9 + np.floor(yy * .6) * 78.2))
    p.poly([(44, 58), (92, 58), (74, 65), (62, 65)], 'cyan', .4); p.box(40, 14, 96, 19, 'white', .72, 1.2); [p.cap(x, 2, x, 11, 2, 'oil', 3) for x in (58, 78)]; p.cap(68, 66, 68, 72, 2.4, 'cyan', 3, lift=.2); [p.ball(x, 20.6, 2, 'oil') for x in (52, 62, 70, 82)]; p.arrow(110, 18, 110, 62, 'yellow', 6, 10)
@pic
def burn(p): p.bg('shop'); p.glow(68, 40, 66, 'ff6a2a', .6); [p.ball(x, y, r, 'oil', out=0, lift=.1) for x, y, r in ((40, 12, 9), (52, 7, 10), (66, 11, 9), (82, 5, 11), (96, 10, 9))]; p.water(58, 'deep'); slick(p, 68, 60, 54, 5); [flame(p, x, 60, k) for x, k in ((34, 1.2), (98, 1.3), (52, 1.7), (82, 1.6), (67, 2.1))]; p.sparks([(30, 26), (104, 24), (60, 14), (90, 18), (46, 20)])
@pic
def air(p): p.day(); p.water(16, 'deep', 0); p.box(14, 66, 122, 71, 'steel', .5, 1.2); [p.dot(x, 67, '1b1220', 3, 1) for x in range(20, 118, 10)]; bubbles(p, [(24 + (i * 37) % 92, 24 + (i * 23) % 38, 1.6 + i % 3) for i in range(17)]); germ(p, 40, 46, 11, 7, a=.3); germ(p, 90, 36, 11, 7, a=-.3); germ(p, 76, 58, 8, 5, a=.1); [p.ball(x, y, 1.6, 'white') for x, y in ((46, 45), (96, 31))]
@pic
def wash(p):
    p.day(); f = lambda x: 40 + 6 * np.sin((x - 8) * .09); p.put(yy > f(xx), .84 - (yy - 34) / 60, 'sea'); [p.put(abs(yy - f(xx) - d) < 1.3, .9, 'white', 0) for d in (1.6,)]; [p.put((abs(yy - 54 - d - 3 * np.sin((xx + d * 9) * .1)) < .8) & ((xx + d * 7) % 40 < 24), .8, 'cyan', 0) for d in (0, 10)]; slick(p, 98, 38, 20, 5); slick(p, 122, 42, 14, 4); p.arrow(24, 18, 88, 18, 'yellow', 8, 12)


# ── 기술 고르기 ──
@pic
def tools5(p):
    p.bg('dusk'); p.glow(68, 40, 70, 'ffd36a', .35); p.box(-2, 66, 140, 80, 'brass', .5, 1.4)
    for i, (j, c) in enumerate((('mech', 'yellow'), ('bio', 'green'), ('arch', 'cyan'), ('sig', 'violet'), ('pilot', 'orange'))): im = hero(j); p.stamp(im, 14 + i * 27 - im.width // 2 + (0 if i else 3), 67 - im.height)
@pic
def strong1(p):
    p.bg('shop'); p.glow(68, 38, 50, 'ff5a3a', .4); p.ball(68, 38, 27, 'red'); p.ball(68, 38, 18, 'red', out=0, lift=.16); p.ball(58, 28, 5, 'red', out=0, lift=.4)
    for P in ([(68, 11), (62, 22), (71, 30), (64, 40), (72, 48), (66, 65)], [(71, 30), (82, 26), (93, 30)], [(64, 40), (54, 44), (45, 52)], [(72, 48), (82, 54)]): [p.bar(*a, *b, 2.6, 'dark', 0, lift=-.4) for a, b in zip(P, P[1:])]
    [p.poly(q, 'red', .6) for q in ([(104, 14), (111, 18), (105, 24)], [(24, 56), (32, 58), (27, 65)], [(108, 54), (116, 52), (113, 61)], [(26, 20), (31, 14), (34, 22)])]
@pic
def newest(p): p.grid(); p.glow(68, 38, 56, '94f0fc', .5); p.box(42, 8, 94, 66, 'white', .7, 2.4, r=6); p.box(47, 13, 89, 54, 'cyan', .4, 1, r=2, tex=.24 * ((xx + yy) % 60 < 14)); p.ball(68, 60, 3.4, 'steel'); p.gear(68, 33, 11, 8, 'yellow'); [p.spark(x, y, r) for x, y, r in ((30, 18, 5), (108, 26, 6), (26, 54, 3), (112, 58, 3), (100, 10, 3))]

# ── 직접 해 보는 장면의 배경: 달구기, 두드리기, 붓기, 거푸집, 도가니 ──
def size(w, h):   # 도화지 크기를 바꿔요
    global W, H, xx, yy, X, Y, BAY
    W, H = w, h; yy, xx = (np.mgrid[0:H * K, 0:W * K] + .5) / K; Y, X = np.mgrid[0:H, 0:W] + .5; BAY = np.tile(np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16 - .47, (H // 4 + 1, W // 4 + 1))[:H, :W]; return Pic()
def bricks(p, y1):
    row = np.floor(yy / 10); u = xx + (row % 2) * 10; k = np.floor(u / 20); n = np.sin(row * 12.9 + k * 78.2); p.put(yy < y1, .4 + n * .1 + (yy % 10 < 2) * .16 - (yy % 10 > 9) * .34 - (u % 20 < 1) * .34 + yy / y1 * .12, 'brick', 0)
def rack(p, x, y):   # 벽에 걸린 연장
    p.box(x, y, x + 64, y + 5, 'wood', .55, 1.2); p.bar(x + 10, y + 4, x + 10, y + 34, 3, 'wood'); p.box(x + 3, y + 28, x + 17, y + 38, 'steel', .56, 1.4); p.bar(x + 27, y + 4, x + 33, y + 38, 2.6, 'steel'); p.bar(x + 37, y + 4, x + 31, y + 38, 2.6, 'steel'); p.ball(x + 32, y + 20, 2, 'brass'); p.bar(x + 52, y + 4, x + 52, y + 20, 3, 'wood'); p.gear(x + 52, y + 27, 9, 12, 'steel', .2)
def heat():
    p = size(292, 168); bricks(p, 170); p.poly([(20, 0), (228, 0), (252, 26), (0, 26)], 'stone', .4, g=(-.1, .2)); p.box(-2, 26, 254, 33, 'stone', .66, 1.6); p.glow(136, 118, 140, 'ff6a2a', .5, 100); p.box(-4, 158, 300, 172, 'stone', .4, 1)
    row = lambda: np.floor((yy - 128) / 10); m = (xx > 36) & (xx < 234) & (yy > 128) & (yy < 170); p.put(m, .56 + .12 * np.sin(np.floor((xx + row() % 2 * 11) / 22) * 5.3 + row() * 2.7) - .3 * (((yy - 128) % 10 < 1) | ((xx + row() % 2 * 11) % 22 < 1)) - (xx - 135) / 700, 'stone'); p.box(30, 124, 240, 131, 'stone', .74, 1.6); p.box(112, 142, 158, 170, 'dark', .1, 1.4); p.glow(135, 160, 24, 'ff8a2a', .8); return p
def beat(): p = size(292, 168); bricks(p, 152); p.glow(135, 104, 120, 'ff8a2a', .32); rack(p, 14, 22); p.box(-4, 150, 300, 172, 'stone', .42, 1); p.box(238, 112, 280, 160, 'wood', .5, 2, tex=-.14 * ((xx % 9) < 1)); [p.box(236, y, 282, y + 4, 'steel', .6, 1) for y in (120, 148)]; p.ball(259, 113, 20, 'cyan', 4); p.box(92, 146, 178, 172, 'wood', .5, 2, tex=.09 * np.sin(yy * 1.6 + np.sin(xx * .1) * 2)); p.poly([(40, 124), (66, 122), (204, 122), (204, 134), (172, 137), (160, 141), (166, 149), (104, 149), (110, 141), (96, 137), (70, 134)], 'steel', .42, g=(-.2, -.3)); p.box(66, 122, 204, 126, 'steel', .86, 1, 0); return p
def pour():
    p = size(252, 192); bricks(p, 172); p.glow(126, 60, 130, 'ff8a2a', .34, 90); p.box(-4, 170, 260, 200, 'stone', .42, 1); p.box(8, 60, 36, 65, 'wood', .55, 1.2); p.box(11, 44, 22, 60, 'brass', .56, 1.4); p.ball(28, 54, 5.4, 'cyan'); p.gear(230, 58, 15, 10, 'brass'); p.gear(214, 36, 10, 8, 'steel'); p.box(216, 134, 244, 172, 'wood', .5, 2, tex=-.14 * ((xx % 8) < 1)); [p.box(214, y, 246, y + 4, 'steel', .6, 1) for y in (140, 162)]; p.poly([(8, 172), (14, 156), (30, 150), (36, 172)], 'sand', .6, g=(-.2, -.2)); p.glow(126, 176, 90, '1b1220', .5, 10); return p
KEY = np.array([255, 0, 255.])
def mold():   # 톱니 모양으로 비어 있는 모래 거푸집. 가운데는 (84, 60)
    p = size(168, 116); p.a[:] = KEY; p.box(1, 1, 167, 115, 'wood', .52, 3, r=2); [p.box(x, 1, x + 6, 115, 'steel', .5, 1.2) for x in (6, 156)]; [p.ball(x, y, 2, 'brass') for x in (9, 159) for y in (10, 106)]; g = np.random.default_rng(5).normal(0, 1, (H * K // 6 + 1, W * K // 6 + 1)); n = np.kron(g, np.ones((6, 6)))[:H * K, :W * K]
    p.box(14, 6, 154, 110, 'sand', .56, 1.4, tex=n * .07); d = np.hypot(xx - 84, yy - 60); a = np.arctan2(yy - 60, xx - 84); R = np.where(np.cos(a * 10) > 0, 46, 36.8); hole = (d < R) & (d > 11) | (abs(xx - 84) < 5) & (yy < 60) & (d > 32); lip = (d < R + 2) & (d > 9) | (abs(xx - 84) < 7) & (yy < 60) & (d > 32) | (yy < 12) & (abs(xx - 84) < 15 - yy); p.put(lip, .3 + .3 * (xx + yy > 144), 'sand', 0); p.put(hole, .1 + .2 * (yy + xx > 150), 'dark', 0); return p
def pot(): p = size(72, 40); p.a[:] = KEY; p.bar(1, 14, 26, 14, 4, 'steel'); p.poly([(20, 6), (68, 6), (71, 9), (62, 33), (27, 33)], 'stone', .5, g=(-.4, -.1)); p.box(19, 5, 69, 10, 'steel', .7, 1.2); p.box(23, 6, 71, 8.4, 'hot', .86, .3, 0); p.box(24, 18, 65, 22, 'steel', .5, 1); return p

# ── 한 장으로 모아요 ──
if __name__ == '__main__':
    only = sys.argv[1:]; names = [n for n in PICS if not only or n in only]; cols = 8; out = np.zeros((H * math.ceil(len(names) / cols), W * cols, 3), np.uint8)
    for i, n in enumerate(names): p = Pic(); PICS[n](p); y, x = i // cols * H, i % cols * W; out[y:y + H, x:x + W] = np.clip(p.a, 0, 255)
    if only: Image.fromarray(out).save('/tmp/cards.png'); sys.exit()
    Image.fromarray(out).quantize(256, dither=0).save(DST + 'cards.png', optimize=True); at = {}; y = 0; work = np.zeros((900, 292, 4), np.uint8)
    for f in (heat, beat, pour, mold, pot): a = np.clip(f().a, 0, 255).astype(np.uint8); h, w = a.shape[:2]; work[y:y + h, :w, :3] = a; work[y:y + h, :w, 3] = np.where((a == KEY).all(-1), 0, 255); at[f.__name__] = [0, y, w, h]; y += h
    Image.fromarray(work[:y]).save(DST + 'work.png', optimize=True); size(136, 76)
    open(DST + 'cards.js', 'w').write('// tools/make_cards.py 가 만든 파일이에요. 손으로 고치지 마세요.\nconst CARDS = ' + json.dumps(dict(w=W, h=H, cols=cols, n={n: i for i, n in enumerate(names)}, work=at)) + ';\n')
