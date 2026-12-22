# 몬스터 시트와 톱니 초원 배경을 만들어요. 실행: python3 tools/make_world.py <기존 테크스토리 assets 폴더>
import sys, os, glob, json, math
import numpy as np
from PIL import Image
from rig import *
SRC = sys.argv[1].rstrip('/') + '/fast-'
DST = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../assets/')
rng = np.random.default_rng(7)

# ───────── 몬스터 ─────────
sheet = Image.open(glob.glob(SRC + '2b08c3c4*')[0]).convert('RGBA')


def grab(box, white=True):
    a = np.asarray(sheet.crop(box)).copy(); on = a[..., 3] > 150
    seed = np.zeros_like(on); todo = [(on.shape[0] * 3 // 4, on.shape[1] // 2)]
    while todo:   # 몸과 이어진 부분만 남기고 반짝이 장식은 버려요
        y, x = todo.pop()
        if 0 <= y < on.shape[0] and 0 <= x < on.shape[1] and on[y, x] and not seed[y, x]: seed[y, x] = True; todo += [(y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)]
    a[..., 3] = np.where(seed, 255, 0); ys, xs = np.where(seed)
    return Image.fromarray(a[ys.min():ys.max() + 1, xs.min():xs.max() + 1])


def cell(im, dy=0, dx=0):
    c = Cv(); c.stamp(im, OX - im.width / 2 + dx, OY - im.height + 1 + dy); return c


cells, meta = [], {}
def add(kind, name, fr): meta.setdefault(kind, {})[name] = [len(cells), len(fr)]; cells.extend(fr)


snail = grab((40, 330, 320, 640)); mush = grab((330, 200, 585, 640))
sx, sy = snail.width / 5.6, snail.height / 5.6
key, body = snail.crop((0, 0, snail.width, 62)), snail.crop((0, 62, snail.width, snail.height))


def snail_f(ks, sq, dx=0):   # ks: 태엽이 도는 너비, sq: 몸이 눌리는 정도
    b = shrink(body, sx * (2 - sq), body.height / 5.6 * sq); k = shrink(key, sx, key.height / 5.6); c = cell(b, 0, dx)
    ka = np.asarray(k); xs = np.where(ka[..., 3].any(axis=0))[0]; kk = k.crop((xs.min(), 0, xs.max() + 1, k.height)); w = max(3, round(kk.width * abs(ks)))
    c.stamp(kk.resize((w, kk.height), Image.NEAREST), OX - b.width / 2 + dx + (xs.min() + kk.width / 2) - w / 2, OY - b.height - kk.height + 2); return c.done()


add('snail', 'walk', [snail_f(k, q, d) for k, q, d in [(1, 1, 0), (.7, .96, 0), (.25, .92, 1), (.7, .96, 1), (1, 1, 0), (.7, 1.03, 0), (.25, 1.05, -1), (.7, 1.03, 0)]])
add('snail', 'hurt', [snail_f(1, .82)]); add('snail', 'atk', [snail_f(.3, .8), snail_f(1, 1.14, 3)])
def king_f(ks, sq, dx=0):   # 쇠 달팽이 대장: 같은 그림을 더 크게 줄여 도트 크기를 맞춰요
    q = 2.75; w = snail.width / q; b = shrink(body, w * (2 - sq), body.height / q * sq, 34); k = shrink(key, w, key.height / q, 20); c = cell(b, 0, dx)
    ka = np.asarray(k); xs = np.where(ka[..., 3].any(axis=0))[0]; kk = k.crop((xs.min(), 0, xs.max() + 1, k.height)); n = max(4, round(kk.width * abs(ks)))
    c.stamp(kk.resize((n, kk.height), Image.NEAREST), OX - b.width / 2 + dx + (xs.min() + kk.width / 2) - n / 2, max(0, OY - b.height - kk.height + 3)); return c.done()


add('king', 'walk', [king_f(k, q, d) for k, q, d in [(1, 1, 0), (.7, .97, 0), (.25, .94, 1), (.7, .97, 1), (1, 1, 0), (.7, 1.02, 0), (.25, 1.03, -1), (.7, 1.02, 0)]])
add('king', 'hurt', [king_f(1, .86)]); add('king', 'atk', [king_f(.3, .84), king_f(1, 1.06, 3)])
mw, mh = mush.width / 6, mush.height / 6
mf = lambda q, dy=0: cell(shrink(mush, mw * (2 - q) ** .8, mh * q), dy).done()
add('mush', 'walk', [mf(1), mf(.9), mf(1.05, -4), mf(1.08, -9), mf(1.04, -9), mf(1, -4), mf(.88), mf(.95)])
add('mush', 'hurt', [mf(.8)]); add('mush', 'atk', [mf(.76), mf(1.16, -6)])


def boar(a, rear=0, down=0, stun=False):   # 증기 멧돼지는 원본 그림이 없어서 관절로 그려요
    c = Cv(); s = math.sin(a); g = OY; x, y = OX - 2, g - 21 + down - abs(math.cos(a)) * 1.5
    def leg(px, ph, back):
        q = math.sin(a + ph) * 26; h = (px, y + 6); k = P(h, D(q), 7); f = P(k, D(q - 16 - 14 * math.cos(a + ph)), 7)
        c.limb(h, k, 4.2 if not back else 3.8, 3.2, 'dark' if back else 'steel'); c.limb(k, f, 2.8, 2.6, 'dark'); c.limb(f, (f[0] + 1.5, f[1]), 2.8, 2.6, 'brass')
    leg(x - 10, 2.2, True); leg(x + 11, 4.6, True)
    c.limb((x - 9, y - 11), (x - 12, y - 24), 2.6, 2.4, 'brass'); c.limb((x - 1, y - 12), (x - 2, y - 28), 3, 2.8, 'copper'); c.limb((x - 2, y - 27), (x - 2, y - 28), 3.9, 3.9, 'brass')
    c.limb((x - 21, y - 4), (x - 25, y - 10 + s * 2), 1.4, 1.4, 'brass')
    c.limb((x - 11, y), (x + 9, y - 3), 13, 14.5, 'copper')
    for u in (-13, -1): c.poly([(x + u, y - 15), (x + u + 3, y - 15), (x + u + 3, y + 13), (x + u, y + 13)], 'brass', None, False)
    for u, v in ((-6, -8), (-6, 7), (5, -10)): c.limb((x + u, y + v), (x + u, y + v), 1.2, 1.2, 'brass')
    c.limb((x - 6, y), (x - 6, y), 5, 5, 'dark'); c.limb((x - 6, y), (x - 6, y), 3.2, 3.2, 'glow')
    hx, hy = x + 19, y - 1 + rear
    for i in range(5): c.poly([(x - 2 + i * 4.4, y - 13 - i * .4), (x + 1 + i * 4.4, y - 21 - (i % 2) * 3), (x + 4 + i * 4.4, y - 12)], 'red')
    c.limb((hx - 6, hy - 1), (hx + 3, hy + 2), 10.5, 8, 'copper'); c.limb((hx + 6, hy + 4), (hx + 12, hy + 5), 5.6, 5, 'brass')
    c.limb((hx + 15, hy + 3.6), (hx + 15, hy + 6), 1.9, 1.9, 'dark')
    c.poly([(hx - 10, hy - 8), (hx - 9, hy - 18), (hx - 1, hy - 9)], 'copper')
    c.limb((hx + 6, hy + 9), (hx + 13, hy + 8), 1.9, 1.7, 'white'); c.limb((hx + 13, hy + 8), (hx + 16, hy + 1), 1.7, .9, 'white')
    if stun: c.poly([(hx, hy - 5), (hx + 6, hy - 5), (hx + 6, hy - 3.6), (hx, hy - 3.6)], 'dark', 0, False)
    else: c.limb((hx + 2, hy - 4), (hx + 4, hy - 3), 2.7, 2.4, 'dark'); c.limb((hx + 3.4, hy - 3.6), (hx + 4, hy - 3.4), 1.3, 1.3, 'glow')
    leg(x - 14, 0, False); leg(x + 7, 2.6, False); return c.done()


add('boar', 'walk', [boar(i / 8 * 2 * math.pi) for i in range(8)])
add('boar', 'hurt', [boar(.6, 3, 1, True)]); add('boar', 'atk', [boar(0, 6, 3), boar(.4, 7, 3)])
# 구름 협곡의 몬스터: 고장 난 정찰 드론과 가시덩굴
def pull(key, box, tall, n=30):
    a = np.asarray(Image.open(glob.glob(SRC + key + '*')[0]).convert('RGBA').crop(box)).copy(); a[a[..., 3] < 150] = 0; ys, xs = np.where(a[..., 3] > 0); im = Image.fromarray(a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]); return shrink(im, im.width * tall / im.height, tall, n)
dr = pull('d8317b04', (32, 340, 312, 532), 33); vn = pull('92145961', (322, 286, 684, 732), 66)
def tilt(im, q, dy=0, dx=0, sx=1., sy=1.): z = im.resize((round(im.width * sx), round(im.height * sy)), Image.NEAREST).rotate(q, Image.NEAREST, expand=True); return cell(z, dy + (z.height - im.height * sy) / 2, dx).done()
def spin(i, q=0, dy=0, dx=0):   # 날개는 두 장마다 짧아졌다 길어져요
    a = np.asarray(dr).copy(); w = a.shape[1]; top = int(a.shape[0] * .36)
    if i % 2:
        for x0, x1 in ((0, int(w * .34)), (int(w * .66), w)):
            m = (a[:top, x0:x1, :3].min(axis=2) > 165) & (abs(np.arange(x1 - x0) - (x1 - x0) / 2)[None] > (x1 - x0) * .24); a[:top, x0:x1, 3][m] = 0
    return tilt(Image.fromarray(a), q, dy, dx)
add('drone', 'walk', [spin(i, -4 if i < 4 else -6) for i in range(8)]); add('drone', 'hurt', [spin(0, 18, 1)]); add('drone', 'atk', [spin(0, 14), spin(1, -20)])
def sway(i, k=3.2):   # 위쪽일수록 크게 흔들려요
    a = np.asarray(vn); o = np.zeros_like(a); h = a.shape[0]; s = math.sin(i / 8 * 2 * math.pi) * k
    for y in range(h): o[y] = np.roll(a[y], round(s * (1 - y / h) ** 1.4), axis=0)
    return cell(Image.fromarray(o)).done()
add('vine', 'walk', [sway(i) for i in range(8)]); add('vine', 'hurt', [tilt(vn, 0, 0, 0, 1.08, .86)]); add('vine', 'atk', [sway(6, 7), tilt(vn, -9, 2, 6, 1.06, .97)])
def tint(a, pal, grain=0, gamma=1.):   # 재료 바꾸기: 밝기만 남기고 재료의 팔레트로 칠해요
    l = ((a[..., :3] @ [.3, .59, .11]) / 256) ** gamma; r = np.array(hexs(pal)); b = (np.array([[0, 2], [3, 1]]) * 6 - 9) / 256; yy, xx = np.mgrid[0:H, 0:W]
    if grain: l = np.where(l > .2, l + grain * np.sign(np.sin(yy * 1.25 + np.sin(xx * .16) * 2.2)), l)   # 나뭇결
    q = np.clip((l + np.tile(b, (H // 2, W // 2))) * len(r), 0, len(r) - 1).astype(int); return np.dstack([r[q].astype(np.uint8), a[..., 3]])
base = list(cells); variants = {}
for name, *arg in (('gold', '2a1420 6e3512 b56a17 eba52a ffd84e fff3a8 ffffff'), ('steel', '161c2c 2e3a55 52627f 7f92ae b1c1d4 e2ecf4 ffffff'), ('wood', '24130f 4c2a1a 74441f 9c6430 c58a48 e2b571 f3d7a0', .07), ('plastic', '3a1040 8a1f7a d8389c ff66b4 ff9dcf ffd3ea ffffff', 0, .85), ('hot', '3a0a14 8a1420 d8301c ff6a1c ffa72e ffe06a ffffff', 0, .8)):
    variants[name] = len(cells); cells += [tint(c, *arg) for c in base]
cols = 12; rows = -(-len(cells) // cols); A = np.zeros((rows * H, cols * W, 4), np.uint8)
for i, c in enumerate(cells): A[i // cols * H:(i // cols + 1) * H, i % cols * W:(i % cols + 1) * W] = c
Image.fromarray(A).save(DST + 'mon.png'); mon = dict(w=W, h=H, ox=OX, oy=OY, cols=cols, variants=variants, anim=meta)

# ───────── 배경 ─────────
# 하늘
sky = Layer(640, 520); v = sky.y / 520; sky.paint(v < 2, ramp(np.clip(v * 1.0, 0, .999), '3f7fd6 4a92e2 5aa8ec 6fbdf2 8bd0f5 a9dff6 c6ebf4 e2f4ea fbf6d8 ffeec0', .9)); sky.save(DST + 'sky.png')
# 구름
c = Layer(1024, 200)
for i in range(9):
    x, y, k = i * 114 + rng.uniform(-20, 20), rng.uniform(40, 150), rng.uniform(.5, 1.25)
    b = [(x + u * k * 11, y - (1 - abs(u) / 4.6) * 9 * k * rng.uniform(.6, 1.5), (13 - abs(u) * 1.9) * k * rng.uniform(.8, 1.2)) for u in np.linspace(-4, 4, 11)]
    t = Layer(1024, 200); t.blobs(b, '8fb6e0 b4d3ee d5e9f6 effafc ffffff ffffff', .5, .1); t.a[int(y + 5 * k):] = 0; m = t.a[..., 3] > 0; c.a[m] = t.a[m]
c.save(DST + 'cloud.png')
# 먼 산과 반쯤 묻힌 거대 톱니
f = Layer(1024, 230)
for gx, gy, r in ((180, 150, 74), (640, 168, 58), (890, 130, 46)): f.gear(gx, gy, r, 12, '6d9ac6 7ba9d0 8ab8d8 9cc7e0', rot=.2)
for base, amp, sd, pal in ((92, 26, 3, '6a9fc4 78aecb 89bfd2 9fd0d8 bfe3dc'), (140, 20, 9, '4f92a6 5ca3a8 6eb5a8 86c7a8 abdcab')):
    top = base + noise(1024, 2, sd) * amp; sl = np.gradient(top); depth = f.y - top[None]; t = np.clip(.62 - sl[None] * .55 - depth / 260 + np.sin(f.x * .35 + depth * .22) * .05, 0, .99); f.paint(depth > 0, ramp(t, pal, .9))
f.save(DST + 'far.png')
# 가운데 언덕과 숲
g = Layer(1280, 230); top = 96 + noise(1280, 2, 21) * 20; dp = g.y - top[None]; t = np.clip(.8 - dp / 150 - np.gradient(top)[None] * .5, 0, .99); g.paint(dp > 0, ramp(t, '2c7a5a 3a8f58 4ea653 6bbd50 90d254 b9e45f', .9))
for i in range(70):
    x = rng.uniform(0, 1280); y = top[int(x)] + rng.uniform(4, 26); r = rng.uniform(5, 11)
    g.paint((abs(g.x - x) < 1.5) & (g.y > y) & (g.y < y + r * 1.4), col('4a3424')[0]); g.blobs([(x + rng.uniform(-r, r) * .7, y - rng.uniform(-.2, 1) * r, r * rng.uniform(.5, .8)) for _ in range(7)], '1f5f50 2a7550 3a8f4c 58ab48 86c64c', .5, leaf=.13)
top2 = 170 + noise(1280, 3, 5) * 11; dp = g.y - top2[None]; g.paint(dp > 0, ramp(np.clip(.95 - dp / 70 - np.gradient(top2)[None] * .4, 0, .99), '24704a 318549 459c45 63b342 8bca48 b9de58', .9)); g.save(DST + 'mid.png')
mills = [[x, round(float(top[x]))] for x in (210, 700, 1090)]
# 앞쪽 덤불과 나무
n = Layer(1536, 260); leaf = '123f3c 1a5344 246a48 348048 4f9a45 78b548 a8cf5a'
for x, k in ((120, 1.1), (430, .85), (760, 1.2), (1080, .9), (1370, 1.05)):
    for u in range(-1, 2): n.paint((abs(n.x - x - np.sin(n.y / 17 + u) * 2 - u * 4 * k) < 4.2 * k + np.maximum(0, n.y - 215) * .16) & (n.y > 95), ramp(np.clip((x - n.x) / (18 * k) + .5 + np.sin(n.y * .5 + n.x) * .08, 0, .99), '2b1a22 47291f 6b4024 935f2d', .7))
    n.blobs([(x + math.cos(a) * r * 54 * k, 78 - k * 6 + math.sin(a) * r * 34 * k, rng.uniform(11, 19) * k) for a, r in zip(rng.uniform(0, 6.28, 46), np.sqrt(rng.uniform(0, 1, 46)))], leaf, .5, leaf=.15)
n.blobs([(x, 240 + rng.uniform(-14, 10) - 10 * math.sin(x / 90) ** 2, rng.uniform(9, 17)) for x in np.arange(0, 1536, 5.)], leaf, .5, leaf=.15); n.save(DST + 'near.png')
# 땅과 발판
W2 = 256; q = Layer(W2, 96); r2 = np.random.default_rng(4); t = np.clip(.72 - q.y / 130, 0, .99); q.paint(q.y > 6, ramp(t, '24141c 3a2024 54302a 704334 8e5a3e', .8))
for i in range(46):
    x, y, r = r2.uniform(0, W2), r2.uniform(24, 94), r2.uniform(2, 6); 
    for o in (-W2, 0, W2): d = np.hypot((q.x - x - o) / 1.35, q.y - y); q.paint(d < r + 1, col('24141c')[0]); q.paint(d < r, ramp(np.clip(.55 - (q.x - x - o + q.y - y) / r * .3, 0, .99), '4d3a40 6d5552 8f7566 b39a80', .4))
for x, y, r in ((60, 62, 17), (190, 50, 13)): q.gear(x, y, r + 1.5, 9, '1d1018 1d1018'); q.gear(x, y, r, 9, '4a2c22 6d4426 94642c b98a3c')
e = 17 + noise(W2, 9, 8) * 2.2 + (np.arange(W2) % 7 < 3) * 3; dp = e[None] - q.y; q.paint((q.y > 6) & (dp > -2), col('16322c')[0]); q.paint((q.y > 6) & (dp > 0), ramp(np.clip(1.02 - (q.y - 6) / 14, 0, .99), '1f5a3a 2f7d3c 4c9f3a 7cc23e b4e052 e4f588', .9))
bl = np.random.default_rng(2).integers(0, 6, W2); q.paint((q.y <= 7) & (7 - q.y < bl[None]) , ramp(np.clip((7 - q.y) / 8 + .5, 0, .99), '4c9f3a 7cc23e b4e052 e4f588', .5)); q.save(DST + 'ground.png')
p = Layer(48, 26); hh = np.minimum(24, 20 + 2 * np.sin(p.x / 48 * 6.28 * 3)); p.paint((p.y > 5) & (p.y < hh), ramp(np.clip(1 - p.y / 26 + ((p.x % 16) < 1.2) * -.4, 0, .99), '2b1a22 4d2c22 7a4a28 a86f34 cf9a4c', .6))
p.paint((p.y >= hh) & (p.y < hh + 1), col('1b1218')[0]); p.paint((p.y > 4) & (p.y < 9 + (p.x % 5 < 2) * 2), ramp(np.clip(1.05 - (p.y - 4) / 8, 0, .99), '1f5a3a 4c9f3a 7cc23e b4e052 e4f588', .7)); p.save(DST + 'plat.png')
# 계곡 아래와 광산 벽
v = Layer(320, 300); v.paint(v.y < 999, ramp(np.clip(v.y / 300, 0, .99), '2f7f6a 276f66 205d60 1a4a58 163a4c 122c40 0e2034', .9))
for i in range(5): v.blobs([(x, 40 + i * 52 + rng.uniform(-10, 10), rng.uniform(12, 24)) for x in np.arange(0, 320, 14.)], ['1a5450 23685a 2f7f62 419a68', '184a4e 1f5c58 296f5e 358264', '153f4a 1b4f54 22605a 2b7060', '123444 17424c 1c5052 236058', '0f2a3c 133644 17424a 1c4e50'][i], .7, leaf=.1)
v.save(DST + 'ravine.png')
# 구름 협곡: 솟은 바위 기둥과 소나무
k = Layer(1536, 300); r3 = np.random.default_rng(31)
for lay, (pal, ca) in enumerate((('5b86a8 6c99b6 7fabc2 95bfcd b0d2d6', '6fae9a 8cc4a2 aed8aa'), ('2f4a5c 45606a 647c78 88998a b0b89c d4d4b4', '1f5a4a 2f7d4c 4c9f4a 86c64c'))):
    for i in range(9):
        cx = i * 171 + lay * 80 + r3.uniform(-40, 40); wd = r3.uniform(34, 70) * (1 if lay else .8); top = r3.uniform(40, 130) - (0 if lay else 24)
        for o in (-1536, 0, 1536):
            u = k.x - cx - o; edge = wd * (.78 + .22 * np.clip((k.y - top) / 200, 0, 1)) + np.sin(np.floor(k.y / 13) * 2.1 + i) * 4 + np.sin(k.y * .4 + i) * 1.2; m = (abs(u) < edge) & (k.y > top + np.sin(u * .2 + i) * 3)
            t = .56 - u / wd * .3 + np.sin(k.y * .11 + np.sin(u * .07 + i) * 1.1 + np.sin(k.y * .03 + i * 2) * 3) * .09 + np.sin(u * .33 + np.sin(k.y * .05 + i) * 2) * .06 + ((k.y + np.floor(u / 9) * 5) % 26 < 1.4) * -.2 - (k.y - top) / 900; k.paint(m, ramp(np.clip(t, 0, .99), pal, .8))
            k.paint(m & (k.y < top + 9 + np.sin(u * .5) * 3), ramp(np.clip(.9 - (k.y - top) / 14 - u / wd * .2, 0, .99), ca, .8))
        for q in range(4 if lay else 2):   # 소나무
            px, ph = cx + r3.uniform(-.7, .7) * wd, r3.uniform(20, 38); v2 = (k.y - (top + 5 - ph)) / ph; px %= 1536; half = (v2 * 9 + ((k.y - top + ph) % 7) * .9) * (.8 if lay else .55)
            k.paint((abs(k.x - px) < 1.4) & (k.y > top - 3) & (k.y < top + 7), col('4a3424')[0]); k.paint((v2 > 0) & (v2 < .92) & (abs(k.x - px) < half), ramp(np.clip(.62 - (k.x - px) / 14 - v2 * .15, 0, .99), '173f3c 1f5f4a 2f7d4c 58a848' if lay else '5b9a98 74b0a0 92c6a8', .6))
k.save(DST + 'cliff.png')
m = Layer(320, 190); m.paint(m.y < 999, col('1a1420')[0]); m.blobs([(rng.uniform(0, 320), rng.uniform(0, 190), rng.uniform(9, 24)) for _ in range(260)], '1c1622 262030 332a3e 41364c 50435a', .8)
for x in (40, 200): m.gear(x + 60, 80, 34, 12, '241b2c 30253a 3c3046 483a52')
for x in (12, 172):
    for bx, by, bw, bh in ((x, 0, 10, 190), (x + 96, 0, 10, 190), (x - 8, 14, 122, 11)): m.paint((m.x > bx - 1) & (m.x < bx + bw + 1) & (m.y > by - 1) & (m.y < by + bh + 1), col('160e14')[0]); m.paint((m.x > bx) & (m.x < bx + bw) & (m.y > by) & (m.y < by + bh), ramp(np.clip(.7 - ((m.x - bx) / bw if bh > bw else (m.y - by) / bh) * .6 + np.sin((m.y if bh > bw else m.x) * .4 + m.x * (bh > bw)) * .08, 0, .99), '2e1c1c 472a22 63402a 7e5636', .7))
    m.blobs([(x + 52 + rng.uniform(-9, 9), 186 - rng.uniform(0, 9), rng.uniform(3, 6)) for _ in range(9)], '14506e 1f86a8 46c4dc a8f4ff', .4)
    d = np.hypot(m.x - x - 53, m.y - 42); q = d < 46; m.a[q, :3] = np.clip(m.a[q, :3] * (1 + ((np.floor((1 - d[q] / 46 + bay(190, 320)[q] * .12) * 4) / 4)[:, None] * np.array([1.3, .95, .4]))), 0, 255); m.paint((abs(m.x - x - 53) < 5) & (abs(m.y - 40) < 7), col('2b1a22')[0]); m.paint((abs(m.x - x - 53) < 4) & (abs(m.y - 40) < 6), col('ffc23c')[0]); m.paint((abs(m.x - x - 53) < 2) & (abs(m.y - 40) < 3), col('fff6c0')[0]); m.paint((abs(m.x - x - 53) < 1) & (m.y > 25) & (m.y < 34), col('2b1a22')[0])
m.save(DST + 'mine.png')
# 호수 물결 (게임에서 두 겹을 엇갈려 흘려요)
v = Layer(256, 110); wv = 6 + 2.2 * np.sin(v.x / 256 * 6.283 * 6) + 1.4 * np.sin(v.x / 256 * 6.283 * 11 + 1); dp = v.y - wv; t = np.clip(.86 - dp / 120 + .1 * np.sin(v.x / 256 * 6.283 * 4 + dp * .5) * np.exp(-dp / 40), 0, .99); v.paint(dp > 0, ramp(t, '123a6c 1b5590 2474b4 3396d0 57b8e4 8cd8f0', .9)); v.paint((dp > 0) & (dp < 2), col('eaffff')[0]); v.paint((dp > 9) & (np.sin(v.x / 256 * 6.283 * 9 + np.floor(dp / 9) * 2.1) > .86) & (np.floor(dp) % 9 < 1), col('b8f0ff')[0]); v.save(DST + 'water.png')
w = Layer(56, 92)   # 풍차 몸통 (날개는 게임에서 돌려요)
wd = 12 + (w.y - 16) * .13; w.paint((w.y > 16) & (abs(w.x - 28) < wd + 1), col('2b1a22')[0]); w.paint((w.y > 16) & (abs(w.x - 28) < wd), ramp(np.clip(.62 - (w.x - 28) / wd * .4 - ((w.y % 9) < 1) * .12, 0, .99), '8a5a4a b98a68 dcb888 f4dcae fff2d0', .5))
w.paint((w.y > 2) & (w.y < 19) & (abs(w.x - 28) < (w.y - 1) * .95 + 1), col('3a1620')[0]); w.paint((w.y > 4) & (w.y < 18) & (abs(w.x - 28) < (w.y - 3) * .95), ramp(np.clip(.6 - (w.x - 28) / 16 * .5, 0, .99), '7a2030 a8323a d8543f ff8a5c', .6))
w.paint((abs(w.x - 28) < 5) & (w.y > 74), col('4a2a20')[0]); w.gear(28, 50, 9, 8, '5e3018 a8622a e2a23c ffe08a'); w.save(DST + 'mill.png')
# 코어 이터: 새로 그린 그림을 게임 크기의 도트로 줄여요
im = Image.open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'src/eater.webp')).convert('RGBA'); a = np.asarray(im).astype(int).copy(); r, g, b = a[..., 0], a[..., 1], a[..., 2]; m = (r > g + 18) & (b > g + 6) & (r >= b) & (r < 170); a[m, 0] = g[m] + 6; a[m, 2] = g[m] + 8   # 전선에 물든 배경색 빼기
im = Image.fromarray(a.astype(np.uint8)); im = im.crop(im.getbbox()); shrink(im, 330, 330 * im.height / im.width, 220).save(DST + 'eater.png')
open(DST + 'sheets.js', 'w').write('// tools/make_*.py 가 만든 파일이에요. 손으로 고치지 마세요.\nconst SHEETS = ' + json.dumps(dict(hero=json.load(open(DST + 'hero.json')), mon=mon, mills=mills, town=json.load(open(DST + 'town.json')))) + ';\n')
os.remove(DST + 'hero.json'); os.remove(DST + 'town.json')
