# 유리 온실 숲과 코어 탑의 배경, 건물, 몬스터, 보스를 만들어요. 실행: python3 tools/make_deep.py <기존 테크스토리 assets 폴더>
import sys, os, glob, json, math
from PIL import Image, ImageDraw
from parts import *
SRC = sys.argv[1].rstrip('/') + '/fast-'
DST = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../assets/')
rng = np.random.default_rng(23)
load = lambda k: Image.open(glob.glob(SRC + k + '*')[0]).convert('RGBA')

def solo(a, least=.04):   # 옆 그림에서 딸려 온 부스러기를 버려요
    on = a[..., 3] > 0; seen = np.zeros_like(on); size = on.sum(); h, w = on.shape
    for y0, x0 in zip(*np.where(on)):
        if seen[y0, x0]: continue
        seen[y0, x0] = True; blob = [(y0, x0)]
        for y, x in blob:
            for v, u in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1), (y + 1, x + 1), (y - 1, x - 1), (y + 1, x - 1), (y - 1, x + 1)):
                if 0 <= v < h and 0 <= u < w and on[v, u] and not seen[v, u]: seen[v, u] = True; blob.append((v, u))
        if len(blob) < size * least: q = np.array(blob); a[q[:, 0], q[:, 1]] = 0
    return a


# ───────── 몬스터 ─────────
def pull(key, box, tall, n=34, hole=False):   # 그림에서 한 마리를 오려 도트 크기로 줄여요. hole: 다리 사이의 흰 바탕을 비워요
    a = np.asarray(load(key).crop(box)).copy(); a[a[..., 3] < 150] = 0
    if hole: a[a[..., :3].min(axis=2) > 246] = 0
    a = solo(a); ys, xs = np.where(a[..., 3] > 0); im = Image.fromarray(a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]); return shrink(im, im.width * tall / im.height, tall, n)
def cell(im, dy=0, dx=0): c = Cv(); c.stamp(im, OX - im.width / 2 + dx, OY - im.height + 1 + dy); return c.done()
def tilt(im, q=0, dy=0, dx=0, sx=1., sy=1.): z = im.resize((max(1, round(im.width * sx)), max(1, round(im.height * sy))), Image.NEAREST).rotate(q, Image.NEAREST, expand=True); return cell(z, dy + (z.height - im.height * sy) / 2, dx)
cells, anim = [], {}
def add(kind, walk, hurt, atk):
    anim[kind] = {}
    for n, fr in (('walk', walk), ('hurt', [hurt]), ('atk', atk)): anim[kind][n] = [len(cells), len(fr)]; cells.extend(fr)
def legs(im, i, k=2.4, top=.72):   # 아래쪽 다리만 엇갈려 움직여요
    a = np.asarray(im); o = np.zeros_like(a); h, w = a.shape[:2]; s = math.sin(i / 8 * 2 * math.pi); t = int(h * top); o[:t] = a[:t]
    for x in range(w): d = round(max(0, s * k * (1 if x < w / 2 else -1))); o[t:h - d, x] = a[t + d:h, x]
    return cell(Image.fromarray(o), -abs(s) * .8)
sp, gl = pull('92145961', (20, 310, 322, 660), 52), pull('92145961', (690, 380, 1010, 690), 46)
sq = lambda im: lambda q, dy=0: tilt(im, 0, dy, 0, (2 - q) ** .8, q)
s1, g1 = sq(sp), sq(gl)
add('spore', [s1(1), s1(.95), s1(.9), s1(.95), s1(1), s1(1.04), s1(1.07), s1(1.04)], s1(.8), [s1(.76), s1(1.16, -3)])
add('gel', [g1(1), g1(.88), g1(1.06, -4), g1(1.12, -9), g1(1.04, -9), g1(1, -4), g1(.8), g1(.92)], g1(.76), [g1(.74), g1(1.18, -6)])
rk, dl = pull('2e9b79da', (10, 300, 382, 697), 76, 40, True), pull('2e9b79da', (383, 380, 692, 697), 60, 40, True)
add('rock', [legs(rk, i, 3, .74) for i in range(8)], tilt(rk, 0, 0, 0, 1.06, .9), [tilt(rk, 7, 0, -4), tilt(rk, -10, 1, 6)])
add('drill', [legs(dl, i, 2.6, .76) for i in range(8)], tilt(dl, 0, 0, 0, 1.08, .84), [tilt(dl, 0, 0, -3, 1.06, .9), tilt(dl, -6, -1, 5)])
tb, rl, px = pull('42a4f0ba', (0, 300, 416, 620), 44), pull('42a4f0ba', (395, 340, 648, 632), 54), pull('42a4f0ba', (655, 310, 990, 640), 48)
hov = lambda im, k, q0=0: [tilt(im, q0 + math.sin(i * .785) * k) for i in range(8)]
add('turbo', hov(tb, 4), tilt(tb, 18, 1), [tilt(tb, 12), tilt(tb, -20)])
add('roller', [tilt(rl, 3 + math.sin(i * .785) * 2, -abs(math.sin(i * .785)) * 1.4) for i in range(8)], tilt(rl, 14), [tilt(rl, 10, 0, -4), tilt(rl, -12, 0, 6)])
def flap(i):   # 날개 쪽을 위아래로 눌러 날갯짓하는 것처럼 보여요
    a = np.asarray(px); h, w = a.shape[:2]; s = math.sin(i * .785) * .16; im = px.transform((w, h), Image.AFFINE, (1, 0, 0, s, 1, -s * w / 2), Image.NEAREST); return tilt(im, math.sin(i * .785) * 3)
add('phoenix', [flap(i) for i in range(8)], tilt(px, 24), [tilt(px, 16), tilt(px, -14)])
cols = 12; A = np.zeros((-(-len(cells) // cols) * H, cols * W, 4), np.uint8)
for i, c in enumerate(cells): A[i // cols * H:(i // cols + 1) * H, i % cols * W:(i % cols + 1) * W] = c
Image.fromarray(A).save(DST + 'mon2.png')

# ───────── 보스 ───────── 움직일 부분을 따로 떼어 게임에서 흔들어요
def rim(im):   # 한 줄 테두리
    a = np.asarray(im); on = np.pad(a[..., 3] > 0, 1); f = np.zeros((*on.shape, 4), np.uint8); f[1:-1, 1:-1] = a; e = np.pad(on, 1); r = (e[:-2, 1:-1] | e[2:, 1:-1] | e[1:-1, :-2] | e[1:-1, 2:]) & ~on; f[r] = (*OUT, 255); return Image.fromarray(f)
def mask(size, polys): m = Image.new('L', size); [ImageDraw.Draw(m).polygon(p, fill=255) for p in polys]; return np.asarray(m) > 0
def parts(key, z, cut, drop, colors=70, keep=None):   # cut: 이름 → 다각형, 나머지는 body. 자리는 그림 가운데 아래를 기준으로 적어요
    im = load(key); a = np.asarray(im).copy(); a[a[..., 3] < 160] = 0; a[mask(im.size, drop)] = 0
    if keep: a = keep(a)
    out = {}; rest = a.copy()
    for n, p in cut.items(): m = mask(im.size, [p]); b = a.copy(); b[~m] = 0; out[n] = b; rest[m] = 0
    out['body'] = rest; out = {n: solo(b) for n, b in out.items()}; ys, xs = np.where(a[..., 3] > 0); cx, by = (xs.min() + xs.max()) / 2, ys.max(); R_ = {}
    for n, b in out.items():
        ys, xs = np.where(b[..., 3] > 0); x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1; q = rim(shrink(Image.fromarray(b[y0:y1, x0:x1]), (x1 - x0) * z, (y1 - y0) * z, colors)); R_[n] = (q, round((x0 - cx) * z) - 1, round((y0 - by) * z) - 1)
    return R_
def nofloor(a): a[905:, :255] = 0; a[905:, 447:598] = 0; a[905:, 768:] = 0; a[962:] = 0; return a
B = dict(golem=parts('4bbde2e8', .15, dict(armL=[(40, 640), (110, 580), (215, 545), (283, 556), (292, 610), (285, 672), (215, 700), (180, 765), (110, 780), (50, 730)], armR=[(765, 520), (800, 470), (880, 478), (950, 540), (950, 835), (840, 855), (740, 770), (752, 690), (800, 650), (795, 585)]),
                      [[(585, 20), (860, 0), (900, 260), (790, 260), (760, 180), (640, 175), (585, 130)], [(340, 90), (470, 90), (462, 176), (400, 216), (340, 216)]], 70, nofloor),
         crane=parts('4f91ad49', .148, dict(ball=[(905 + 104 * math.cos(q / 8 * math.pi), 332 + 104 * math.sin(q / 8 * math.pi)) for q in range(16)]), [[(796, 66), (822, 66), (872, 232), (846, 240)]]),
         tree=parts('ee241674', .2, {}, [], 90))
o = Image.new('RGBA', (640, 420)); boss, x, y, rh = {}, 0, 0, 0
for k, ps in B.items():
    boss[k] = {}
    for n, (im, dx, dy) in ps.items():
        if x + im.width > 640: x, y, rh = 0, y + rh + 1, 0
        o.paste(im, (x, y)); boss[k][n] = [x, y, im.width, im.height, dx, dy]; x += im.width + 1; rh = max(rh, im.height)
o.crop((0, 0, 640, y + rh)).save(DST + 'boss2.png')

# ───────── 유리 온실 숲의 배경 ─────────
def ribs(l, cx, base, rx, ry, pal, n=9, th=3.4):   # 거대한 유리 지붕의 뼈대
    for i in range(-n, n + 1):
        k = i / n; q = np.clip((base - l.y) / ry, 0, 1); xx = cx + rx * k * np.sqrt(np.clip(1 - q * q, 0, 1)); m = (abs(l.x - xx) < th * (1.2 - .5 * q)) & (l.y < base) & (l.y > base - ry); l.paint(m, ramp(np.clip(.6 - (l.x - xx) / th * .3, 0, .99), pal, .3))
    for q in (.28, .52, .72, .87, .97): w = rx * math.sqrt(1 - q * q); m = (abs(l.y - base + ry * q) < th * .55) & (abs(l.x - cx) < w); l.paint(m, col(pal)[2])
s = Layer(640, 520); v = s.y / 520; s.paint(v < 2, ramp(np.clip(v * 1.04, 0, .999), '0b2036 0d2c44 103a52 14505e 1c6a68 2a8674 48a486 78c09a a8d8ae d0ecc0', .9))
for i in range(90): x, y = rng.uniform(0, 640), rng.uniform(0, 300); s.paint((abs(s.x - x) < .7) & (abs(s.y - y) < .7), col('d8fff0')[0])
for x0 in (90, 300, 520):   # 비스듬히 드는 빛
    m = (abs(s.x - x0 + (s.y - 80) * .32) < 22 + s.y * .05) & (np.tile(BAY, (130, 160)) < -.2 - s.y / 1600); s.paint(m, col('a8ecd0')[0])
ribs(s, 320, 470, 420, 440, '123a4a 1c5a64 3c8a86 78c4ae'); s.save(DST + 'glass.png')
def trunk(l, cx, top, wd, pal, seed, base=None):
    base = base or l.h; r = np.random.default_rng(seed)
    for o_ in (-l.w, 0, l.w):
        u = l.x - cx - o_ - np.sin(l.y * .018 + seed) * 9; e = wd * (1 + np.maximum(0, (l.y - base + 60) / 60) ** 2 * 1.3 + np.maximum(0, (top + 60 - l.y) / 60) * .7); m = (abs(u) < e) & (l.y > top)
        l.paint(m, ramp(np.clip(.5 - u / e * .34 + np.sin(u * .5 + np.sin(l.y * .06 + seed) * 2.4) * .1 + np.sin(l.y * .2 + u * .3) * .04, 0, .99), pal, .8))
f = Layer(1024, 260)
for i, x in enumerate((70, 260, 470, 690, 900)): trunk(f, x, 0, 17 + i % 3 * 7, '123c48 184a54 215c60 2e706c', i)
f.blobs([(x, 8 + 22 * math.sin(x / 70) + rng.uniform(-14, 14), rng.uniform(16, 32)) for x in np.arange(0, 1024, 11.)], '15454e 1c5858 266e64 358872 4ea482', .7, leaf=.12)
f.blobs([(x, 252 + rng.uniform(-14, 8) - 16 * math.sin(x / 110) ** 2, rng.uniform(12, 24)) for x in np.arange(0, 1024, 8.)], '15454e 1c5858 266e64 358872 4ea482', .7, leaf=.12)
X = 580   # 가운데의 빛나는 큰 나무
dg = np.hypot((f.x - X) / 1.25, f.y - 100) / 92; f.paint((dg < 1) & (np.tile(BAY, (65, 256)) + .47 > .3 + dg * .7) & (f.a[..., 3] == 0), col('5cd0a4')[0])
trunk(f, X, 70, 15, '1c8a7a 38c0a0 7cf0c0 dcfff0', 9)
for a_ in range(9): q = -math.pi * (.08 + a_ / 8 * .84); [f.paint(np.hypot(f.x - X - math.cos(q) * t, f.y - 92 - math.sin(q) * t * .8) < 4.4 - t * .05, col('7cf0c0')[0]) for t in range(0, 74, 2)]
f.blobs([(X + math.cos(q) * r_ * 82, 52 + math.sin(q) * r_ * 36, rng.uniform(9, 16)) for q, r_ in zip(rng.uniform(0, 6.28, 40), np.sqrt(rng.uniform(.1, 1, 40)))], '1c8a7a 30b094 5cdcae a8f8d0 f0fff4', .7, leaf=.16); f.save(DST + 'wood1.png')
n = Layer(1280, 300)
for i, x in enumerate((110, 420, 800, 1120)): trunk(n, x, 0, 20 + i % 2 * 9, '0a1f2c 0f2c38 163c44 215050 306a5c', i + 20, 290)
n.blobs([(x, 2 + 16 * math.sin(x / 60) + rng.uniform(-10, 10), rng.uniform(13, 27)) for x in np.arange(0, 1280, 10.)], '0b2630 10363e 18484a 246056 3a8064', .7, leaf=.14)
for i in range(34):   # 늘어진 덩굴
    x, L_ = rng.uniform(0, 1280), rng.uniform(40, 130); m = (abs(n.x - x - np.sin(n.y / 15 + i) * 2.4) < 1.1 + (n.y % 9 < 3) * 1.4) & (n.y < L_) & (n.y > 8); n.paint(m, ramp(np.clip(.3 + n.y / 220, 0, .99), '18484a 2c7058 58a868 a0e080', .6))
n.blobs([(x, 286 + rng.uniform(-12, 8) - 12 * math.sin(x / 80) ** 2, rng.uniform(9, 18)) for x in np.arange(0, 1280, 6.)], '0b2630 10363e 18484a 246056 3a8064 5ca070', .6, leaf=.16)
def shroom(l, x, y, r, c, st):   # 빛나는 버섯
    l.paint((abs(l.x - x + np.sin(l.y / 9) * 1.4) < r * .2) & (l.y > y) & (l.y < y + r * 2.1), ramp(np.clip(.7 - (l.x - x) / r, 0, .99), st, .5)); q = np.hypot((l.x - x) / r, (l.y - y) / (r * .72)); m = (q < 1) & (l.y < y + r * .16); l.paint((q < 1 + 1.2 / r) & (l.y < y + r * .22), INK); l.paint(m, ramp(np.clip(.55 - (l.x - x) / r * .25 - (l.y - y) / r * .5, 0, .99), c, .6))
    for dx, dy in ((-.45, -.2), (.1, -.42), (.5, -.12), (-.05, -.05)): l.paint(np.hypot(l.x - x - dx * r, l.y - y - dy * r) < r * .11, col('f0fff8')[0])
BLU, PUR, STM = '143a7a 1f6ac0 38b8e8 a0f4ff', '3a1a70 7a3cc8 c070f0 f8c8ff', '4a7a90 88c0c8 d0f4ec'
for x, y, r, c in ((210, 232, 20, BLU), (246, 254, 11, PUR), (560, 240, 15, PUR), (596, 226, 24, BLU), (930, 246, 13, BLU), (968, 232, 19, PUR), (1236, 250, 13, BLU)): shroom(n, x, y, r, c, STM)
n.save(DST + 'wood2.png')
# 이끼 땅과 나무뿌리 발판
g = Layer(256, 96); r2 = np.random.default_rng(5); g.paint(g.y > 6, ramp(np.clip(.74 - g.y / 130, 0, .99), '0a1a26 0f2632 163642 204a50 2c5e5c', .8))
for i in range(30):
    x, y, r = r2.uniform(0, 256), r2.uniform(30, 92), r2.uniform(2, 6)
    for o_ in (-256, 0, 256): d = np.hypot((g.x - x - o_) / 1.4, g.y - y); g.paint(d < r + 1, col('0a1a26')[0]); g.paint(d < r, ramp(np.clip(.55 - (g.x - x - o_ + g.y - y) / r * .3, 0, .99), '1c3c48 2c5a60 4a8480 7ab09c', .4))
for y0, k in ((46, .07), (72, .05)): e = y0 + np.sin(g.x * 2 * np.pi / 256 * 3 + y0) * 7; m = abs(g.y - e) < 2.6; g.paint(abs(g.y - e) < 3.6, col('0a1a26')[0]); g.paint(m, ramp(np.clip(.6 - (g.y - e) / 5, 0, .99), '3a2a30 5e4238 8a6248', .4))
for x, y in ((40, 60), (150, 40), (214, 84)): [g.paint((abs(g.x - x - d * 5) * 1.6 + abs(g.y - y + h_ * .3) < h_) & (g.y < y + 2), ramp(np.clip(.7 - (g.x - x - d * 5) / 7, 0, .99), c_, .3)) for d, h_, c_ in ((-1, 7, PUR), (0, 11, BLU), (1, 6, PUR))]
e = 17 + noise(256, 9, 3) * 2.2 + (np.arange(256) % 6 < 3) * 3; dp = e[None] - g.y; g.paint((g.y > 6) & (dp > -2), col('08202a')[0]); g.paint((g.y > 6) & (dp > 0), ramp(np.clip(1.02 - (g.y - 6) / 14, 0, .99), '12504e 1c7460 2c9c70 56c882 9cec9c e0ffc4', .9))
bl = np.random.default_rng(8).integers(0, 6, 256); g.paint((g.y <= 7) & (7 - g.y < bl[None]), ramp(np.clip((7 - g.y) / 8 + .5, 0, .99), '2c9c70 56c882 9cec9c e0ffc4', .5)); g.save(DST + 'moss.png')
q = Layer(48, 26); hh = 18 + 2 * np.sin(q.x / 48 * 6.283 * 2); q.paint((q.y > 5) & (q.y < hh), ramp(np.clip(1 - q.y / 26 + np.sin(q.x * .8 + np.sin(q.y) * 2) * .1, 0, .99), '1c1a28 3a2a30 5e4238 8a6248 b88a60', .6)); q.paint((q.y >= hh) & (q.y < hh + 1), INK); q.paint((q.y > 4) & (q.y < 9 + (q.x % 6 < 3) * 2), ramp(np.clip(1.05 - (q.y - 4) / 8, 0, .99), '12504e 2c9c70 56c882 9cec9c e0ffc4', .7)); q.save(DST + 'rootp.png')

# ───────── 코어 탑 안 ─────────
t = Layer(512, 320); row = np.floor(t.y / 16); off = (row % 2) * 16; k = np.floor((t.x + off) / 32) % 16; gap = (t.y % 16 < 1) | ((t.x + off) % 32 < 1); nz = np.sin(row * 12.9 + k * 78.2) * .1
t.paint(t.y < 999, ramp(np.clip(np.where(gap, .06, .42 + nz + (t.y % 16) / 16 * -.12 + ((t.y % 16) < 2) * .12), 0, .99), '15101f 1e182c 2a223c 372e4e 463c60 574c74', .6))
for x in (0, 256):   # 기둥
    u = (t.x - x - 24) / 20; m = abs(u) < 1; t.paint(abs(u) < 1.08, INK); t.paint(m, ramp(np.clip(.62 - u * .34 - ((t.y % 80) < 2) * .4, 0, .99), '1e182c 372e4e 5a4e7a 8074a4 a89cc8', .5)); t.paint(m & (t.y % 160 > 60) & (t.y % 160 < 74), ramp(np.clip(.7 - u * .3, 0, .99), BRASS, .4))
for x in (150, 406):   # 밤하늘이 보이는 긴 창
    d = np.where(t.y < 110, np.hypot(t.x - x, (t.y - 110)), abs(t.x - x)); m = (d < 38) & (t.y < 250); t.paint((d < 45) & (t.y < 257), INK); t.paint((d < 44) & (t.y < 256), ramp(np.clip(.7 - (t.x - x) / 100, 0, .99), BRASS, .5)); t.paint(m, ramp(np.clip((t.y - 70) / 190, 0, .99), '141040 1f1a5c 322a80 5240a0 8058b8 b878c0', .9))
    for i in range(16): sx, sy = x + rng.uniform(-30, 30), rng.uniform(80, 200); t.paint((abs(t.x - sx) < .7) & (abs(t.y - sy) < .7), col('ffffff')[0])
    t.paint(m & ((abs(t.x - x) < 1.6) | (abs(t.y - 160) < 1.6) | (abs(t.y - 112) < 1.6)), col('4a2414')[0]); t.paint((abs(t.x - x) < 48) & (t.y > 256) & (t.y < 263), ramp(np.clip(.8 - (t.y - 256) / 12, 0, .99), BRASS, .3))
for x, y, r in ((278, 60, 34), (322, 100, 22), (278, 230, 26), (70, 280, 30), (512, 60, 0)):
    if r: [t.gear(x + o_, y, r + 1.5, 12, '0d0912 0d0912') for o_ in (-512, 0, 512)]; [t.gear(x + o_, y, r, 12, '3a2030 5e3626 8a5428 b07a38') for o_ in (-512, 0, 512)]
t.save(DST + 'hallway.png')
b_ = Layer(256, 96); b_.paint(b_.y > 6, ramp(np.clip(.6 - b_.y / 150, 0, .99), '15101f 1e182c 2a223c 372e4e', .7)); br = np.floor((b_.y - 26) / 14); bx = b_.x + (br % 2) * 16; b_.paint((b_.y > 26) & (((b_.y - 26) % 14 < 1) | (bx % 32 < 1)), col('0d0912')[0])
b_.paint((b_.y > 5) & (b_.y < 26), ramp(np.clip(1 - (b_.y - 6) / 24 + ((b_.x % 64) < 1.5) * -.5, 0, .99), BRASS, .5)); b_.paint((b_.y > 5) & (b_.y < 8), col('fff0b0')[0]); b_.paint((b_.y > 25) & (b_.y < 27), INK); b_.paint((b_.y > 12) & (b_.y < 21) & (np.hypot((b_.x % 32) - 16, b_.y - 16.5) < 3.2), col('4a2414')[0]); b_.paint(np.hypot((b_.x % 32) - 16, b_.y - 16.5) < 2, col('ffe08a')[0]); b_.save(DST + 'brass.png')
q = Layer(48, 26); q.paint((q.y > 4) & (q.y < 18), ramp(np.clip(1 - (q.y - 4) / 15 + (q.x % 24 < 1) * -.4, 0, .99), BRASS, .5)); q.paint((q.y > 4) & (q.y < 7), col('fff0b0')[0]); q.paint((q.y > 9) & (q.y < 14) & (q.x % 8 > 2), col('2a1420')[0]); q.paint((q.y > 17) & (q.y < 19), INK); q.save(DST + 'grate.png')
# 탑 꼭대기의 하늘: 새벽으로 넘어가는 구름 바다
z = Layer(640, 520); z.paint(z.y < 999, ramp(np.clip(z.y / 520 * 1.05, 0, .99), '0e0c30 18144a 281e68 442a84 6a389a 984aa4 c8649c ee8a8c ffb888 ffe0a0', .9))
for i in range(120): x, y = rng.uniform(0, 640), rng.uniform(0, 260) ** 1.0; z.paint((abs(z.x - x) < .7) & (abs(z.y - y) < .7), col('ffffff')[0])
for y0, pal in ((400, 'b05c9c c86c9c dc8098 ee9896 f8b498'), (440, '9c549c b4629c cc7498 e48c94 f6ac98 ffd0a8'), (480, '7c4a98 98549c b4649c d07c98 ec9c98 ffc8a4')):   # 층층이 깔린 구름
    h_ = noise(640, 3, y0) * 9 + abs(np.sin(np.arange(640) / 640 * 2 * np.pi * (y0 // 40))) * 15; dp = z.y - (y0 - h_[None]); z.paint(dp > 0, ramp(np.clip(1 - dp / 46, 0, .99), pal, .9))
z.save(DST + 'dusk.png')

# ───────── 건물 ─────────
GLASS, STEEL = '154a54 2a7a78 58b0a0 a0e0c8 ecfff4', '2a3a4c 4a6078 8098b0 c0d4e0 f4fbff'
def city(w, h): return City(w, h)
a = City(300, 190)   # 새봄의 연구 온실
m = (abs(a.u) < 120) & (a.v > 0) & (a.v < 78 + np.sqrt(np.clip(1 - (a.u / 120) ** 2, 0, 1)) * 72); a.solid(m, .1 + a.v / 260 - a.u / 520 + ((a.u + a.v * .7) % 58 < 10) * .2, GLASS, .6)
for x in range(-104, 112, 19): a.paint(m & (np.hypot((a.u - x) / 11, (a.v - 26 - (x % 5) * 4) / 19) < 1), ramp(np.clip(.6 - (a.u - x) / 30 + np.sin(a.u * 1.3 + a.v) * .14, 0, .99), '145a4a 268458 50b868 98e880', .5))
for x in (-120, -72, -26, 26, 72, 120): a.fill(m & (abs(a.u - x * np.sqrt(np.clip(1 - (np.maximum(0, a.v - 78) / 72) ** 2, 0, 1))) < 2), .8, STEEL)
for y in (54, 78, 118): a.fill(m & (abs(a.v - y) < 1.8), .8, STEEL)
a.stones(a.rect(-125, 0, 125, 14)); a.gate(0, 34, 48); a.tube(-116, 56, 80, 2, 'g'); a.tube(36, 56, 80, 2, 'g'); a.solid(a.rect(-4, 148, 4, 172), .6, STEEL); a.solid(np.hypot(a.u, a.v - 174) < 7, .8, '1f6a5c 3cc09a a0ffd8 ffffff'); a.barrel(-134); a.crate(134); a.add('biolab')
a = City(70, 92)   # 잠든 여우 세포 보관기
a.solid(a.rect(-26, 0, 26, 16), .6 - a.u / 90, STEEL); m = (abs(a.u) < 20) & (a.v > 16) & (a.v < 62 + np.sqrt(np.clip(1 - (a.u / 20) ** 2, 0, 1)) * 14); a.solid(m, .25 + a.v / 180 - a.u / 90, GLASS, .5); a.fill(m & (abs(a.u + 13) < 2), .9, GLASS); a.solid(a.rect(-23, 14, 23, 19), .7, STEEL); a.tube(-18, 6, 36, 3, 'c'); a.add('pod')
a = City(150, 130)   # 물을 돌리는 펌프장
a.solid(a.rect(-60, 0, 60, 16), .6 - a.u / 200, STEEL); a.solid((abs(a.u + 24) < 28) & (a.v > 16) & (a.v < 84), .6 - (a.u + 24) / 70 - ((a.v % 17) < 1.4) * .3, '123a52 1f6a86 3aa8c0 a0f0f4', .5); a.solid((np.hypot(a.u + 24, (a.v - 84) * 1.5) < 28) & (a.v > 83), .7 - (a.u + 24) / 60, '123a52 1f6a86 3aa8c0 a0f0f4')
for x0, y0, x1, y1 in ((4, 30, 44, 30), (44, 30, 44, 78), (44, 78, 4, 78), (44, 16, 44, 30)): a.pipe(x0, y0, x1, y1, 8)
a.cog(44, 54, 13, 10); a.solid(np.hypot(a.u + 24, a.v - 52) < 13, .7, BRASS); a.paint(np.hypot(a.u + 24, a.v - 52) < 10, col('f4fbff')[0]); a.beam(-24, 52, -18, 58, 2); a.tube(-50, 6, 100, 3, 'c'); a.add('pump')
a = City(220, 210)   # 깨진 유리 지붕 문
for d in (-1, 1): a.stones((abs(a.u - d * 84) < 13) & (a.v < 104) & (a.v > 0), d * 5); a.solid(a.rect(d * 84 - 17, 102, d * 84 + 17, 110), .8, STONE)
d_ = np.hypot(a.u / 92, (a.v - 108) / 84); m = (d_ < 1) & (a.v > 108) & (d_ > .3) & ~((abs(a.u - 34 - np.sin(a.v * .4) * 7) < 22) & (a.v > 128)); a.fill(m, .3 + a.v / 330 - a.u / 500 + ((a.u + a.v * .7) % 40 < 7) * .2, GLASS, .6); a.solid((d_ < 1.03) & (d_ > .95) & (a.v > 106), .7 - a.u / 260, STEEL)
for q_ in (.18, .34, .5, .66, .82): L_ = 84; a.pipe(math.cos(q_ * math.pi) * 28, 108 + math.sin(q_ * math.pi) * 25, math.cos(q_ * math.pi) * 90, 108 + math.sin(q_ * math.pi) * 82, 3)
a.solid((d_ < .33) & (d_ > .26) & (a.v > 106), .7, STEEL); a.cog(0, 112, 16, 10)
for x, c_ in ((-84, 1), (84, -1)): [a.paint(np.hypot(a.u - x - math.sin(i * .7) * 8, a.v - 98 + i * 7) < 5 - i * .2, ramp(np.clip(.6 - (a.u - x) / 24, 0, .99), '12504e 2c9c70 56c882 9cec9c', .5)) for i in range(11)]
a.add('dome')
for nm, w, c_ in (('shroomA', 90, BLU), ('shroomB', 74, PUR)):
    a = City(w, 104); shroom(a, w / 2, 46, w * .4, c_, STM); shroom(a, w * .2, 80, w * .15, PUR if c_ == BLU else BLU, STM); a.flowers(-w * .4, w * .4); a.add(nm)
a = City(40, 80); a.beam(0, 0, -3, 50, 3); [a.solid((abs(a.u + 3) < 9 - abs(a.v - 58) * .3) & (a.v > 50) & (a.v < 70), .7 - a.u / 30, '7a5a14 e0a030 ffe066 fffbd0') for _ in (0,)]; a.solid((abs(a.u + 3) < 11 - (a.v - 68) * .6) & (a.v > 67) & (a.v < 76), .6, '12504e 2c9c70 56c882 9cec9c'); a.lit.append([-8, 66, 10, 12]); a.add('glowf')
a = City(84, 46)   # 새는 기름통
for x, r_ in ((-22, 0), (2, 0)): a.barrel(x, 30, 20)
a.solid((np.hypot((a.u - 26) / 15, (a.v - 9) / 9) < 1), .5 - (a.v - 9) / 24, WOOD); a.solid((abs(a.u - 34) < 9) & (a.v < 4) & (a.v > 0), .3, '14101c 2a2036 5a3c78'); a.add('leak')
a = City(200, 210)   # 탑 꼭대기의 코어 고리 장치
for d in (-1, 1): a.beam(d * 60, 0, d * 78, 90, 12); a.cog(d * 62, 14, 20, 11)
d_ = np.hypot(a.u, a.v - 116); an = np.arctan2(a.v - 116, a.u); a.solid((d_ < 84) & (d_ > 66), .55 - a.u / 260 + (a.v - 116) / 300 + ((an * 10 / 2 / np.pi) % 1 < .08) * -.3, BRASS)
for i in range(5): q_ = math.pi / 2 + i * 2 * math.pi / 5; x, y = math.cos(q_) * 75, 116 + math.sin(q_) * 75; a.solid(np.hypot(a.u - x, a.v - y) < 14, .6, IRON); a.paint(np.hypot(a.u - x, a.v - y) < 9.5, col('14101c')[0])
a.add('ring')
a = City(110, 170)   # 탑의 문
a.solid(a.rect(-46, 0, 46, 150) & (np.hypot(a.u, np.maximum(0, a.v - 104)) < 46), .6 - a.u / 130, STONE); a.solid(a.rect(-34, 0, 34, 138) & (np.hypot(a.u, np.maximum(0, a.v - 104)) < 34), .45 - ((a.u % 9) < 1) * .3 + a.v / 500, WOOD); a.cog(0, 78, 18, 10); a.beam(0, 4, 0, 60, 2); a.add('gate')
tw = 640; x = y = rh = 0; pos, meta = [], {}
for nme, s_ in sprites:
    if x + s_.w > tw: x = 0; y += rh; rh = 0
    pos.append((nme, s_, x, y)); x += s_.w; rh = max(rh, s_.h)
A = np.zeros((y + rh, tw, 4), np.uint8)
for nme, s_, x, y in pos: A[y:y + s_.h, x:x + s_.w] = s_.a; meta[nme] = dict(r=[x, y, s_.w, s_.h], lit=[[round(v, 1) for v in q] for q in s_.lit], **(dict(glow=s_.glow) if s_.glow else {}))
Image.fromarray(A).save(DST + 'town2.png')
open(DST + 'sheets2.js', 'w').write('// tools/make_deep.py 가 만든 파일이에요. 손으로 고치지 마세요.\nconst DEEP = ' + json.dumps(dict(anim=anim, boss=boss, art=meta)) + ';\n')
