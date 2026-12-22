# 게임 썸네일 640×360. 모든 그림을 같은 크기의 점으로 맞춰서 한 장의 도트 그림으로 짜요.
# 실행: python3 -B tools/make_thumbnail.py <원본 그림 폴더> <큰 그림을 둘 곳.png>
import os, sys, glob, hashlib, math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__)); GAME = os.path.dirname(HERE); SRC = sys.argv[1] + '/fast-'; W, H = 640, 360
R = np.random.default_rng(7); Y, X = np.mgrid[0:H, 0:W].astype(float); BAY = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]])[np.mgrid[0:H, 0:W][0] % 4, np.mgrid[0:H, 0:W][1] % 4] / 16 - .47
hx = lambda s: np.array([int(s[i:i + 2], 16) for i in (0, 2, 4)], float)
CORE = (436, 158)   # 코어가 타오르는 곳


def ramp(t, cols, d=1.):   # 색을 몇 단으로 끊고 경계는 점으로 섞어요
    c = np.array([hx(k) for k in cols]); return c[np.clip(np.floor(np.clip(t, 0, .999) * len(c) + BAY * d), 0, len(c) - 1).astype(int)]


def src(name): return Image.open(glob.glob(SRC + name + '*')[0] if len(name) == 8 else f'{HERE}/src/{name}.webp').convert('RGBA')


def shrink(im, w, flip=False, colors=96, sharp=.45):   # 점 하나하나가 또렷하게 줄여요
    im = im.crop(im.getbbox()); h = round(im.height * w / im.width); a = np.asarray(im).astype(float).copy(); a[..., :3] *= a[..., 3:] / 255; a = np.asarray(Image.fromarray(a.astype(np.uint8)).resize((w, h), Image.BOX)).astype(float); al = a[..., 3]; c = a[..., :3] * 255 / np.maximum(al, 1)[..., None]
    b = np.asarray(Image.fromarray(np.clip(c, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1))).astype(float); c = np.clip(c + (c - b) * sharp + (c - 118) * .08, 0, 255).astype(np.uint8); q = np.asarray(Image.fromarray(c).quantize(colors, dither=0, kmeans=2).convert('RGB')); o = np.dstack([q, np.where(al > 120, 255, 0)]).astype(np.uint8)
    return o[:, ::-1] if flip else o


def pocket(im, boxes, lim=238):   # 다리 사이에 남은 흰 바탕을 지워요
    a = np.asarray(im).copy(); w = a[..., :3].min(-1) >= lim
    for x0, y0, x1, y1 in boxes: m = np.zeros_like(w); m[y0:y1, x0:x1] = True; a[m & w, 3] = 0
    return Image.fromarray(a)


def grow(m, n=1):
    for _ in range(n): p = np.pad(m, 1); m = p[1:-1, 1:-1] | p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:]
    return m


def blur(m, r): return np.asarray(Image.fromarray((np.clip(m, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r))).astype(float) / 255


def mask_at(a, x, y):   # 화면 크기의 (색, 자리)로 옮겨요
    c = np.zeros((H, W, 3)); m = np.zeros((H, W), bool); h, w = a.shape[:2]; y0, y1, x0, x1 = max(0, y), min(H, y + h), max(0, x), min(W, x + w); s = a[y0 - y:y1 - y, x0 - x:x1 - x]; c[y0:y1, x0:x1] = s[..., :3]; m[y0:y1, x0:x1] = s[..., 3] > 0; return c, m


def light(cv, m, col, k): cv += hx(col) * (np.floor(np.clip(m * k, 0, 1) * 9 + BAY * .9 + .47).clip(0, 9) / 9)[..., None]


def put(cv, a, x, y, glow=None, rim=None, dark=None, line=True):
    c, m = mask_at(a, x, y)
    if glow: light(cv, blur(grow(m, 3), 7), glow[0], glow[1])
    if line: cv[grow(m) & ~m] = hx('12091c')
    if dark: c = c * (1 - dark[1]) + hx(dark[0]) * dark[1]
    if rim:   # 코어 쪽 테두리에 불빛
        col, dx, dy, k = rim; e = m & ~np.roll(m, (dy, dx), (0, 1)); e |= np.roll(e, (dy, dx), (0, 1)) & m & (BAY > 0); e &= c.mean(-1) < 210; c[e] = c[e] * (1 - k) + hx(col) * k
    cv[m] = c[m]


def sky(cv):
    dx, dy = X - CORE[0], Y - CORE[1]; r = np.hypot(dx * .8, dy); an = np.arctan2(dy, dx)
    cv[:] = ramp(np.clip(1 - r / 400, 0, 1) ** 1.35, ('0b0820', '120c30', '1c1144', '2c1658', '431c68', '642270', '8a2c6c', 'b23e5e', 'd65c4c', 'f08a48', 'fcbc5e', 'ffe69a'), 1.1)
    for _ in range(150):   # 별
        x, y = R.integers(0, W), R.integers(0, 230)
        if r[y, x] > 190: cv[y, x] = hx(R.choice(['8f86d8', 'c8c0ff', 'ffffff', '6a62b0']))
    ray = np.zeros((H, W))   # 뻗어 나가는 빛줄기
    for _ in range(26):
        a, w = R.uniform(-math.pi, math.pi), R.uniform(.012, .05); d = np.abs((an - a + math.pi) % (2 * math.pi) - math.pi); ray = np.maximum(ray, (d < w) * R.uniform(.35, 1))
    light(cv, ray * np.clip(1.15 - r / 330, 0, 1) * (r > 40), '7a3a34', 1)
    def cloud(n, y0, y1, s, cols, far):   # 소용돌이치는 먹구름
        B = np.zeros((H, W)); L = np.full((H, W), 9.)
        for _ in range(n):
            x, y = R.uniform(-20, W + 20), R.uniform(y0, y1)
            if math.hypot((x - CORE[0]) * .8, y - CORE[1]) < far: continue
            for _ in range(9):
                rr = R.uniform(.35, 1) * s; cx, cy = x + R.uniform(-2.3, 2.3) * s, y + R.uniform(-.35, .35) * s; u, v = (X - cx) / rr, (Y - cy) / rr * 1.25; k = u * u + v * v < 1; tx, ty = CORE[0] - cx, CORE[1] - cy; q = math.hypot(tx, ty); z = (u * tx + v * ty) / q; L = np.where(k, z, L); B = np.maximum(B, k)
        m = B > 0; cv[m] = ramp((L + 1) / 2 * np.clip(1.25 - r / 460, .45, 1), cols, .8)[m]
    cloud(15, 0, 120, 17, ('170f38', '20144a', '301a5c', '4a226c', '74306e', 'a8485e'), 150); cloud(11, 170, 250, 20, ('140c30', '1e123e', '321a50', '562460', '8c3a5c', 'c8604c'), 170)


def skyline(cv):   # 무너진 도시의 그림자
    for f, y, col, edge, s in (('city1', 118, '2a1548', 'b04c5c', 0), ('city2', 128, '180c30', '7c3054', 410)):
        a = np.asarray(Image.open(f'{GAME}/assets/{f}.png').convert('RGBA')); a = np.roll(a, -s, 1)[:, :W]; m = np.zeros((H, W), bool); h = min(a.shape[0], H - y); m[y:y + h] = a[:h, :, 3] > 128; g = np.zeros((H, W)); g[y:y + h] = a[:h, :, :3].mean(-1); sx = np.where(X < CORE[0], -1, 1).astype(int)
        t = hx(col) * (.72 + .55 * np.round(g / 255 * 5) / 5)[..., None]; e = m & np.where(X < CORE[0], ~np.roll(m, -1, 1), ~np.roll(m, 1, 1)); k = np.clip(1 - abs(X - CORE[0]) / 330, 0, 1); t = np.where((e & (k + BAY * .5 > .25))[..., None], hx(edge), t); cv[m] = t[m]
    light(cv, np.exp(-((Y - 292) / 40) ** 2) * np.clip(1.2 - abs(X - CORE[0]) / 420, 0, 1), '7a3440', .8)


def ground(cv):   # 갈라진 땅. 틈으로 빛이 새요
    top = 306 + 5 * np.sin(X[0] / 41) + 3 * np.sin(X[0] / 13 + 1); top += np.repeat(R.integers(-2, 3, W // 8), 8); m = Y >= top; d = Y - top
    P = np.column_stack([R.uniform(0, W, 170), R.uniform(300, 366, 170)]); D = np.hypot(X[..., None] - P[:, 0], (Y[..., None] - P[:, 1]) * 1.9); i = np.sort(D, -1); crack = i[..., 1] - i[..., 0]; tone = R.uniform(.2, .75, 170)[D.argmin(-1)]
    c = ramp(tone * np.clip(1.15 - abs(X - 300) / 520, .3, 1) + (d < 3) * .3, ('140a20', '21112c', '321a38', '482640', '643646', '8a5048'), .5); q = crack < 1.6; heat = np.clip(1 - np.hypot(X - 330, (Y - 330) * 2) / 230, 0, 1); hot = ramp(heat, ('1a0b1e', '5a1c28', 'b83c28', 'f07a30', 'ffc458', 'fff0a8'), .8); c[q] = hot[q]; cv[m] = c[m]; cv[m & (d < 1.2)] = hx('d2705a')


def bolt(cv, a, b, col, n=5, amp=16, w=1):   # 번개
    p = [np.array(a, float), np.array(b, float)]
    for _ in range(n): p = [q for u, v in zip(p, p[1:]) for q in (u, (u + v) / 2 + R.normal(0, 1, 2) * amp)] + [p[-1]]; amp *= .52
    im = Image.new('L', (W, H)); ImageDraw.Draw(im).line([tuple(q) for q in p], fill=255, width=w); m = np.asarray(im) > 0; light(cv, blur(grow(m, 2), 5), col, 1.5); cv[grow(m)] = cv[grow(m)] * .35 + hx(col) * .65; cv[m] = 255


def crystal(cv, x, y, h, col, tilt):   # 코어 조각
    c, s = math.cos(tilt), math.sin(tilt); u, v = (X - x) * c + (Y - y) * s, -(X - x) * s + (Y - y) * c; w = h * .36; m = (abs(u) / w + np.maximum(0, abs(v) - h * .22) / (h * .5) * 1 < 1) & (abs(v) < h * .72) & (abs(u) < w)
    light(cv, np.exp(-np.hypot(u, v) / h * 1.5), col, 1.); cv[grow(m, 1) & ~m] = hx('150a24'); b = hx(col); f = np.where(u < -w * .3, .62, np.where(u < w * .22, 1.12, .82)) * np.where(v > h * .22, .78, 1); t = np.clip(b * f[..., None] + np.where((u < w * .22) & (u > -w * .3) & (v < -h * .22), 90, 0)[..., None], 0, 255); cv[m] = t[m]; e = m & (abs(u + w * .3) < .8) & (v < h * .3); cv[e] = 255


def star(cv, x, y, n, col='ffffff'):   # 네 갈래 반짝임
    light(cv, np.exp(-np.hypot(X - x, Y - y) / n * 2), col, .6)
    for d in range(-n, n + 1):
        t = 1 - abs(d) / (n + 1); k = hx('ffffff') * t + hx(col) * (1 - t)
        for a, b in ((x + d, y), (x, y + d)):
            if 0 <= a < W and 0 <= b < H: cv[b, a] = np.maximum(cv[b, a], k)
    cv[max(0, y - 1):y + 2, max(0, x - 1):x + 2] = 255


def word(row, z):   # 게임 글꼴로 찍어 둔 제목(tools/src/title.png)을 키우고 계단을 깎아요
    a = np.asarray(Image.open(f'{HERE}/src/title.png')) > 128; h = a.shape[0] // 2; a = a[row * (h + 1):row * (h + 1) + h]; a = np.pad(a[:, :np.nonzero(a.any(0))[0].max() + 1], 1)
    while z > 1:
        p = np.pad(a, 1); u, d, l, r, c = p[:-2, 1:-1], p[2:, 1:-1], p[1:-1, :-2], p[1:-1, 2:], a; o = np.zeros((a.shape[0] * 2, a.shape[1] * 2), bool)
        o[::2, ::2] = np.where((l == u) & (l != d) & (u != r), l, c); o[::2, 1::2] = np.where((u == r) & (u != l) & (r != d), r, c); o[1::2, ::2] = np.where((d == l) & (d != r) & (l != u), l, c); o[1::2, 1::2] = np.where((r == d) & (r != u) & (d != l), r, c); a = o; z /= 2
    return a if z == 1 else np.asarray(Image.fromarray(np.uint8(a) * 255).resize((round(a.shape[1] * z), round(a.shape[0] * z)), Image.BOX)) > 127


def logo(cv, a, x, y, cols, side, deep, glow, crack=False):
    m = np.zeros((H, W), bool); m[y:y + a.shape[0], x:x + a.shape[1]] = a; h = a.shape[0]
    ex = m.copy()
    for i in range(1, deep + 1): ex |= np.roll(m, i, 0)
    light(cv, blur(grow(ex, 6), 9), glow, .9); cv[grow(ex, 4)] = hx('0e0718'); cv[grow(ex, 2)] = hx(side[2]); cv[ex] = hx(side[1]); cv[ex & ~np.roll(ex, -2, 0)] = hx(side[0])
    t = ramp((Y - y) / h, cols, .7); up, dn = m & ~np.roll(m, 1, 0), m & ~np.roll(m, -1, 0); lf, rt = m & ~np.roll(m, 1, 1), m & ~np.roll(m, -1, 1)
    if crack:   # 글자를 가로지르는 금
        px = np.linspace(x + a.shape[1] * .545, x + a.shape[1] * .47, 9); py = np.linspace(y - 2, y + h + deep, 9); px = px + np.array([0, 5, -4, 6, -3, 5, -5, 3, 0]); cx = np.interp(Y[:, 0], py, px)[:, None]; k = abs(X - cx) < 1.7; kk = abs(X - cx) < 3
        cv[m] = t[m]; cv[up | lf] = hx('fffbe0'); cv[(dn | rt) & ~(up | lf)] = hx(side[0]); cv[ex & kk] = hx('5a1420'); cv[ex & k] = hx('7ff4ff'); cv[ex & (abs(X - cx) < .7)] = 255; light(cv, ex * np.exp(-abs(X - cx) / 5), '2a90b0', .8)
    else: cv[m] = t[m]; cv[up] = 255


cv = np.zeros((H, W, 3)); sky(cv); skyline(cv); ground(cv)
boss = shrink(src('eater'), 392, colors=128); bx, by = 262, 14; light(cv, np.exp(-np.hypot(X - CORE[0], Y - CORE[1]) / 120), 'ff7a3a', .55); put(cv, boss, bx, by, glow=('ff6a3c', .55), rim=('ffb45e', 1, 1, .55)); light(cv, np.exp(-np.hypot(X - CORE[0] + 32, Y - CORE[1] + 2) / 30), 'ff9a40', .75)
bolt(cv, (300, 20), (372, 118), '8a7cff'); bolt(cv, (628, 60), (560, 150), '8a7cff', amp=12)
for x, y, h, c, t in ((292, 108, 17, 'ff6a4a', -.5), (598, 118, 16, 'b36cff', .5), (566, 40, 14, 'ffc040', .3), (606, 196, 13, '5fe070', -.35)): crystal(cv, x, y, h, c, t)
pilot = shrink(pocket(src('79175561'), [(150, 330, 330, 470), (330, 200, 430, 345)]), 188, True); put(cv, pilot, -14, 130, glow=('1c8cb0', .8), rim=('ffb878', -1, 0, .6))
sig, bio = shrink(src('sig'), 112, True), shrink(src('bio'), 116, True); put(cv, bio, 530, 176, glow=('2c8a50', .7), rim=('ffc080', 1, 0, .5)); put(cv, sig, 450, 206, glow=('7a50c8', .7), rim=('ffc080', 0, 1, .45))
hero = shrink(pocket(src('64425ed6'), [(476, 668, 512, 706)], 0), 268, True, 128); put(cv, hero, 156, 82, glow=('ffb040', .75))
crystal(cv, 364, 152, 15, '4fd0ff', .5); hit = (326, 338); light(cv, np.exp(-np.hypot(X - hit[0], (Y - hit[1]) * 1.5) / 46), 'ffa840', .7)
for _ in range(90):   # 튀는 불똥
    a, d = R.uniform(-math.pi, 0), R.uniform(30, 190); x, y = int(hit[0] + math.cos(a) * d * 1.4), int(hit[1] - 6 + math.sin(a) * d * .8); n = 2 if R.random() < .35 else 1
    if 4 < x < W - 4 and 100 < y < H - 4: cv[y:y + n, x:x + n] = hx(R.choice(['fff2b0', 'ffc850', 'ff8a3c']))
v = np.clip(np.hypot((X - 330) / 420, (Y - 170) / 250) - .72, 0, 1); cv *= (1 - np.floor(v * 10 + BAY) / 10 * .9).clip(.4, 1)[..., None]
a = word(0, 5.4); logo(cv, a, 12, 9, ('fff6b8', 'ffe878', 'ffd24c', 'ffb42e', 'f4901e', 'd86a18'), ('b04a1c', '7a2a1c', '48141e'), 7, 'c85a20', True)
b = word(1, 2); logo(cv, b, 18, 9 + a.shape[0] + 17, ('ffffff', 'd8fbff', '9cecff', '5cc8f0'), ('2a6c9c', '1c3c70', '14204a'), 2, '2070a8')
star(cv, 20, 16, 9, 'ffe890'); star(cv, 16 + a.shape[1] - 6, 30, 7, 'ffe890'); star(cv, 408, 150, 12, 'ffd070')
im = Image.fromarray(np.clip(cv, 0, 255).astype(np.uint8)); im.resize((1920, 1080), 0).save(sys.argv[2])
for f in glob.glob(GAME + '/thumbnail-*.webp'): os.remove(f)
im.save(GAME + '/t.webp', quality=82, method=6); h = hashlib.sha256(open(GAME + '/t.webp', 'rb').read()).hexdigest()[:24]; os.rename(GAME + '/t.webp', f'{GAME}/thumbnail-{h}.webp'); print(a.shape, b.shape, h, os.path.getsize(f'{GAME}/thumbnail-{h}.webp'))
