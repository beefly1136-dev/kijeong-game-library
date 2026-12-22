# 헌터 단장 서윤을 코드로 그려요. 덩어리마다 둥근 정도를 계산해 빛을 넣고, 머리카락은 가닥 수백 개로 칠한 다음 도트 크기로 줄여요.
# 미리 보기: python3 tools/chief.py 저장할파일.png
import sys, math
import numpy as np
from PIL import Image, ImageDraw
VW, VH = 150, 236   # 전신 그림의 칸 수
hx = lambda s: np.array([[int(c[i:i + 2], 16) for i in (0, 2, 4)] for c in s.split()], float)
INK = hx('17111f')[0]
SKIN = hx('5e2a34 9a5148 cf8468 efb088 fbd0a8 ffe6c8 fff4e2'); HAIR = hx('2b2a48 4a4d78 7680a8 a3afcd ccd6e8 ecf2fb ffffff'); COAT = hx('04120f 0a2620 11402f 1b5c42 2c7a56 4fa074 86cc9a')
GOLD = hx('2e150c 6a3414 a8641c dc9a30 f8c95a ffeaa0 fffbe0'); WHITE = hx('3a3c5c 6c7296 9ca6c4 c8d2e4 e6ecf6 ffffff ffffff'); BOOT = hx('0a0a14 161726 262a40 3e4664 66749a a4b6d4 e0ecff'); WINE = hx('1c0612 3a0a1c 66142a 942438 c04048 e47860 ffb090')
STEEL = hx('1c2236 3a4662 64748f 94a6be c2d0e0 ecf4fc ffffff'); EMER = hx('032a22 075a42 0f9068 34cc94 8cf4c4 e4fff2 ffffff')


def tone(v, pal):
    v = np.clip(v, 0, .999) * (len(pal) - 1); i = np.floor(v).astype(int); f = (v - i)[..., None]; f = f * f * (3 - 2 * f); return pal[i] * (1 - f) + pal[i + 1] * f


def blur(a, r):   # 상자 평균 세 번
    n = max(1, int(round(r)))
    for ax in (0, 1, 0, 1):
        p = np.pad(a, [(n + 1, n) if i == ax else (0, 0) for i in (0, 1)], mode='edge'); c = np.cumsum(p, axis=ax); a = (np.take(c, range(2 * n + 1, c.shape[ax]), ax) - np.take(c, range(0, c.shape[ax] - 2 * n - 1), ax)) / (2 * n + 1)
    return a


def curve(pts, n=16, close=False):   # 점들을 부드럽게 이어요. 세 번째 값이 있으면 뾰족한 점이에요
    m = len(pts); q = [np.array(p[:2], float) for p in pts]; s = [len(p) > 2 for p in pts]; out = []
    for i in range(m if close else m - 1):
        j = (i + 1) % m; a, b = q[i], q[j]; pa = q[i - 1] if close or i else a; nb = q[(j + 1) % m] if close or j + 1 < m else b
        ta = (b - a) if s[i] else (b - pa) * .5; tb = (b - a) if s[j] else (nb - a) * .5; t = np.linspace(0, 1, n, endpoint=False)[:, None]
        out.append((2 * t ** 3 - 3 * t * t + 1) * a + (t ** 3 - 2 * t * t + t) * ta + (3 * t * t - 2 * t ** 3) * b + (t ** 3 - t * t) * tb)
    return np.vstack(out + ([] if close else [q[-1][None]]))


class Paint:
    def __init__(s, fx, w, h, k, line=.8):   # fx: 그림의 칸을 도화지 칸으로 옮기는 함수
        s.fx, s.k, s.w, s.h, s.lw = fx, k, w * k, h * k, line; s.rgb = np.zeros((s.h, s.w, 3)); s.a = np.zeros((s.h, s.w)); s.rng = np.random.default_rng(7); s.m = None; s.small = line < .6
    def pts(s, q): return s.fx(np.asarray(q, float)) * s.k
    def raster(s, q):
        im = Image.new('L', (s.w, s.h)); ImageDraw.Draw(im).polygon([tuple(v) for v in s.pts(q)], fill=255); return np.asarray(im) > 0
    def clip(s, m, pad):
        y, x = np.nonzero(m.any(1))[0], np.nonzero(m.any(0))[0]
        return (slice(max(0, y[0] - pad), y[-1] + pad + 1), slice(max(0, x[0] - pad), x[-1] + pad + 1)) if len(y) else None
    def lay(s, m, c, a=1.):
        c = np.broadcast_to(c, s.rgb.shape); w = (m * a)[..., None]; s.rgb[:] = s.rgb * (1 - w) + c * w; s.a[:] = np.maximum(s.a, m)
    def under(s, m, line, cast, ink=INK):   # 테두리와 아래로 떨어지는 그늘
        k = s.k; b = s.clip(m, int(6 * k))
        if b is None: return
        f = m[b].astype(float)
        if cast: d = blur(np.roll(f, (int(1.6 * k), int(.8 * k)), (0, 1)), 1.3 * k) * cast * (s.a[b] > 0); s.rgb[b] = s.rgb[b] * (1 - d[..., None]) + INK * d[..., None]
        if line: g = blur(f, line * k * .5) > .06; r = s.rgb[b]; inn = s.a[b] > 0; r[g & inn] = ink; r[g & ~inn] = INK; s.rgb[b] = r; s.a[b] = np.maximum(s.a[b], g)
    def form(s, q, pal, base=.5, amp=.42, r=5., line=None, cast=.45, close=True, sharp=False, tex=None, light=(-.55, -.7), clip=None):   # 둥근 덩어리
        m = s.raster(q if sharp else curve(q, close=True)); m = m & clip if clip is not None else m
        if not m.any(): return m
        s.under(m, s.lw if line is None else line, cast); b = s.clip(m, int(r * s.k)); f = m[b].astype(float); h = sum(blur(f, r * s.k * z) for z in (.25, .5, 1.)) / 3; gy, gx = np.gradient(h); n = r * s.k * 1.5; l = (gx * -light[0] + gy * -light[1]) * n
        v = base + amp * np.clip(l, -1.2, 1.2)
        if tex is not None: yy, xx = np.mgrid[b[0], b[1]] / s.k; v = v + tex(xx, yy)
        c = tone(v, pal); R = s.rgb[b]; R[m[b]] = c[m[b]]; s.rgb[b] = R; s.a[b] = np.maximum(s.a[b], f); s.m = m; return m
    def soft(s, q, c, a=.5, r=1.5, clip=None):   # 가장자리가 부드러운 그늘이나 홍조
        f = blur(s.raster(curve(q, close=True)).astype(float), r * s.k) * (s.m if clip is None else clip); w = (f * a)[..., None]; s.rgb[:] = s.rgb * (1 - w) + (hx(c)[0] if isinstance(c, str) else c) * w
    def flat(s, q, c, clip=None, sharp=False, a=1.):
        m = s.raster(q if sharp else curve(q, close=True)); m = m & clip if clip is not None else m; s.lay(m.astype(float), hx(c)[0] if isinstance(c, str) else c, a); return m
    def stroke(s, q, w, c, clip=None, taper=(.3, .2), a=1.):   # 굵기가 변하는 선
        q = curve(q); t = np.linspace(0, 1, len(q)); d = np.gradient(q, axis=0); d /= np.maximum(1e-6, np.hypot(*d.T))[:, None]; r = w / 2 * np.minimum(np.minimum(1, taper[0] + t * 3), np.minimum(1, taper[1] + (1 - t) * 3)); n = np.stack([-d[:, 1], d[:, 0]], 1) * r[:, None]; return s.flat(np.vstack([q + n, (q - n)[::-1]]), c, clip, True, a)
    def tube(s, q, w, pal, w2=None, **kw):   # 둥근 띠: 팔, 끈, 금테
        q = curve(q); t = np.linspace(0, 1, len(q)); d = np.gradient(q, axis=0); d /= np.maximum(1e-6, np.hypot(*d.T))[:, None]; n = np.stack([-d[:, 1], d[:, 0]], 1) * ((w + ((w2 or w) - w) * t) / 2)[:, None]; return s.form(np.vstack([q + n, (q - n)[::-1]]), pal, sharp=True, **{'r': max(1, w / 3), **kw})
    def lock(s, L, R, pal=HAIR, base=.62, hi=.3, amp=.2, n=0, line=None, cast=.5, gloss=.3, wob=.0, jit=.085, clip=None, dark=.22, fold=0):   # 두 가장자리 사이를 가닥으로 채워요
        A, B = curve(L, 14), curve(R, 14); m = s.raster(np.vstack([A, B[::-1]])); wid0 = np.hypot(*(A - B).T).max(); s.under(m, s.lw if line is None else line, cast, pal[0] * .45 + pal[1] * .55 if pal is HAIR else INK)
        n = int(wid0 * 3) if fold else n; im = Image.fromarray(np.uint8(np.clip(s.rgb, 0, 255))); d = ImageDraw.Draw(im); wid = np.hypot(*(A - B).T).max(); n = n or max(5, int(wid * 1.7)); T = np.linspace(0, 1, len(A)); r = s.rng
        d.polygon([tuple(v) for v in s.pts(np.vstack([A, B[::-1]]))], fill=tuple(int(v) for v in tone(np.array(base - .16), pal)))
        for i in list(r.permutation(n)):
            u = (i + .5) / n + r.normal(0, .25 / n); w = wid / n * r.uniform(.55, 1.15) * .5; j = .2 * math.sin(6.28 * fold * u + 1) + .08 * math.sin(6.28 * fold * 2.3 * u + 2) if fold else r.normal(0, jit); ph = r.uniform(0, 6); h0 = hi + r.normal(0, .025); C = A * (1 - u) + B * u; g = r.uniform(.5, 1.1)
            v = base + amp * math.cos(math.pi * (u - .3)) - amp * .4 + j + gloss * g * np.exp(-((T - h0) / .085) ** 2) + gloss * .35 * np.exp(-((T - h0 - .38) / .07) ** 2) - dark * np.exp(-(T / .12) ** 2) - dark * .7 * np.exp(-((1 - T) / .16) ** 2)
            D_ = np.gradient(C, axis=0); D_ /= np.maximum(1e-6, np.hypot(*D_.T))[:, None]; N = np.stack([-D_[:, 1], D_[:, 0]], 1) * (w * np.hypot(*(A - B).T) / wid + .12)[:, None]; P, Q = s.pts(C + N), s.pts(C - N); cc = tone(v, pal)
            for z in range(len(C) - 1): d.polygon([tuple(P[z]), tuple(P[z + 1]), tuple(Q[z + 1]), tuple(Q[z])], fill=tuple(int(x) for x in cc[z]))
        a = np.asarray(im).astype(float); m = m & clip if clip is not None else m; s.rgb[m] = a[m]; s.a[m] = 1; s.m = m; return m
    def gem(s, x, y, w, h):
        e = lambda k: [(x + math.cos(t) * w * k, y + math.sin(t) * h * k) for t in np.linspace(0, 6.28, 12, endpoint=False)]
        s.form(e(1.55), GOLD, .55, .5, 1.2); s.flat(e(1.08), INK); s.form(e(.95), EMER, .42, -.3, 1.6, 0, 0); s.flat([(x - w * .5, y - h * .55), (x - w * .05, y - h * .65), (x - w * .1, y - h * .1), (x - w * .55, y)], EMER[5])
    def out(s, colors=72, sharp=.55):
        k = s.k; H, W = s.h // k, s.w // k; al = s.a.reshape(H, k, W, k).mean((1, 3)); c = (s.rgb * s.a[..., None]).reshape(H, k, W, k, 3).mean((1, 3)) / np.maximum(al, 1e-3)[..., None]
        p = np.pad(c * al[..., None], ((1, 1), (1, 1), (0, 0))); q = np.pad(al, 1); av = sum(p[1 + i:H + 1 + i, 1 + j:W + 1 + j] for i in (-1, 0, 1) for j in (-1, 0, 1)) / np.maximum(1e-3, sum(q[1 + i:H + 1 + i, 1 + j:W + 1 + j] for i in (-1, 0, 1) for j in (-1, 0, 1)))[..., None]
        c = np.uint8(np.clip(c + (c - av) * sharp, 0, 255)); on = al > .5; f = c.copy(); f[~on] = INK; c = np.asarray(Image.fromarray(f).quantize(colors, dither=0, kmeans=3).convert('RGB')); return Image.fromarray(np.dstack([c, np.uint8(on * 255)]))


# ── 얼굴과 머리 ──
def eye(p, x, y, w, h, near):   # 눈꼬리가 올라간 눈
    X = lambda u: x + u * w; Y = lambda v: y + v * h
    o = p.flat([(X(-.52), Y(-.04), 1), (X(-.3), Y(-.36)), (X(.1), Y(-.42)), (X(.42), Y(-.16)), (X(.5), Y(.14), 1), (X(.28), Y(.42)), (X(-.2), Y(.42))], 'f4f6ff')
    p.flat([(X(-.6), Y(-.7)), (X(.6), Y(-.7)), (X(.6), Y(-.14)), (X(0), Y(-.24)), (X(-.6), Y(-.06))], '9aa2c4', o); c = X(.05 if near else -.02); r = h * .5; rx = r * (.86 if near else .78)
    e = lambda k, cy=0, ky=1: [(c + math.cos(t) * rx * k, y - h * .02 + cy + math.sin(t) * r * k * ky) for t in np.linspace(0, 6.28, 12, endpoint=False)]
    p.flat(e(1.08), '04211c', o); p.flat(e(.86), EMER[1], o); p.soft(e(.62, r * .42, .7), EMER[3], 1.1, .5, o); p.flat(e(.34, r * .62, .5), EMER[4], o, a=.8); p.flat(e(.42, -r * .08), '03130f', o)
    p.flat([(X(-.6), Y(-.8)), (X(.6), Y(-.8)), (X(.6), Y(-.3)), (X(0), Y(-.36)), (X(-.6), Y(-.2))], '0a1622', o, a=.55); p.flat([(c - rx * .72, y - r * .66), (c - rx * .1, y - r * .7), (c - rx * .12, y - r * .1), (c - rx * .7, y - r * .12)], 'ffffff'); p.flat([(c + rx * .3, y + r * .3), (c + rx * .62, y + r * .28), (c + rx * .5, y + r * .62), (c + rx * .3, y + r * .6)], 'dffff0')
    if near: p.flat([(X(-.74), Y(-.3), 1), (X(-.5), Y(-.36)), (X(-.2), Y(-.72)), (X(.2), Y(-.72)), (X(.52), Y(-.3)), (X(.56), Y(-.02), 1), (X(.4), Y(-.16)), (X(.08), Y(-.34)), (X(-.24), Y(-.3)), (X(-.52), Y(.04), 1)], '1a1226')
    else: p.flat([(X(-.54), Y(0), 1), (X(-.48), Y(-.34)), (X(-.18), Y(-.7)), (X(.2), Y(-.7)), (X(.5), Y(-.38)), (X(.76), Y(-.34), 1), (X(.52), Y(.08), 1), (X(.24), Y(-.26)), (X(-.1), Y(-.34)), (X(-.4), Y(-.12))], '1a1226')
    p.stroke([(X(-.32), Y(-.94)), (X(0), Y(-1.02)), (X(.36), Y(-.86))], .7, SKIN[1], a=.8); p.stroke([(X(-.3), Y(.54)), (X(0), Y(.6)), (X(.32), Y(.5))], .8, SKIN[1], a=.85)


def hair_back(p, sway=0., end=170):   # 등 뒤로 물결치는 긴 머리
    z = lambda q: [(x + sway * max(0, y - 70) / 60, min(y, end) if y < 999 else y) + tuple(r) for x, y, *r in q]
    for L, R, b in (([(84, 22), (92, 50), (95, 80), (94, 104), (100, 128), (108, 152, 1)], [(88, 18), (110, 44), (114, 74), (112, 100), (114, 126), (108, 152, 1)], .34), ([(90, 22), (104, 46), (108, 76), (110, 104), (106, 124), (118, 142, 1)], [(94, 20), (116, 44), (117, 72), (121, 100), (118, 122), (118, 142, 1)], .44),
                    ([(72, 20), (52, 48), (52, 80), (54, 106), (48, 132), (52, 162, 1)], [(80, 24), (74, 50), (72, 80), (70, 108), (62, 134), (52, 162, 1)], .32), ([(60, 26), (40, 50), (38, 80), (34, 106), (40, 130), (34, 164, 1)], [(66, 30), (58, 54), (56, 82), (54, 108), (56, 132), (34, 164, 1)], .42), ([(52, 34), (32, 58), (28, 84), (24, 108), (30, 130), (20, 152, 1)], [(58, 38), (46, 62), (44, 86), (40, 110), (43, 130), (20, 152, 1)], .52)): p.lock(z(L), z(R), base=b, gloss=.24, hi=.44, dark=.12)


def face(p):
    f = p.form([(52, 48), (52, 66), (56.5, 78), (66, 87.5), (79, 94), (89, 88.5), (97, 78.5), (100.4, 66), (99, 46), (76, 34)], SKIN, .74, .16, 9); p.soft([(50, 40), (102, 40), (102, 55), (88, 48), (72, 54), (60, 66), (58, 80), (50, 72)], SKIN[2], .62, 1.6, f); p.soft([(52, 74), (62, 84), (79, 92), (92, 86), (84, 99), (58, 96)], SKIN[2], .7, 1.6, f)
    p.soft([(56, 78), (64, 77), (66, 82), (59, 83)], 'f08a78', .4, 1.4, f); p.soft([(90, 77.6), (97, 77), (95, 82), (90, 82)], 'f08a78', .36, 1.2, f)
    p.soft([(85, 64), (87.4, 65), (87.6, 77), (85.6, 77)], SKIN[6], .6, .7, f); p.soft([(83, 78.8), (86, 79.6), (84.6, 80.8), (82.6, 80)], SKIN[1], .8, .3, f)
    eye(p, 67, 69.8, 17, 11, True); eye(p, 91.4, 69.6, 13.2, 10.6, False)
    p.flat([(56, 57.6, 1), (62, 54.6), (75.4, 59.6, 1), (75, 61.8, 1), (63, 57.8)], '3c3e64'); p.flat([(86, 59.4, 1), (92, 55), (98.6, 55.6, 1), (92.4, 57.8), (86.2, 61.6, 1)], '3c3e64')
    p.stroke([(76.4, 85.6), (80, 85), (82, 85.5), (87, 84.6)], 1.5, '6a1c30', taper=(.6, .5)); p.soft([(78.8, 86.4), (85, 86), (84, 88.4), (80, 88.6)], 'e2706a', .85, .35, f)
    return f


def ornament(p):   # 관자놀이의 금빛 날개 장식
    for q in ([(47, 45, 1), (40, 38), (29, 32.6, 1), (32, 40), (42, 49, 1)], [(47, 47, 1), (38, 45), (27.6, 43.6, 1), (33, 49.4), (44, 51, 1)], [(47, 50, 1), (39, 51.6), (31, 54.6, 1), (38, 56), (47, 54, 1)]): p.form(q, GOLD, .55, .5, 2)
    p.gem(48.4, 47.6, 2.9, 3.9)
    for i, (x, y) in enumerate(((48.6, 56), (48.4, 60.4))): p.form([(x - 1.4, y - 1.4), (x + 1.4, y - 1.4), (x + 1.2, y + 1.6), (x - 1.2, y + 1.6)], GOLD, .6, .4, 1)


def hair_front(p, full=True, end=130):
    L = p.lock
    # 볼 옆으로 내려오는 가닥
    L([(44, 40), (41, 68), (47, 92), (40, 112), (47, end, 1)], [(56, 40), (54, 70), (58, 92), (53, 112), (47, end, 1)], base=.54, hi=.4, gloss=.36)
    L([(101, 36), (100.6, 64), (98.6, 82), (102, 96), (99, end - 22, 1)], [(112, 36), (111, 64), (107, 84), (109, 97), (99, end - 22, 1)], base=.48, hi=.42, gloss=.34)
    p.lock([(82, 18), (78, 30), (90, 43, 1)], [(92, 18), (99, 30), (90, 43, 1)], base=.36, hi=.8, gloss=.1, cast=.6)
    L([(88, 20), (104, 20), (113, 40), (115, 62), (110, 86, 1)], [(86, 22), (94, 28), (102, 44), (103, 64), (110, 86, 1)], base=.42, hi=.4)   # 오른쪽 바깥
    L([(86, 15), (56, 8), (34, 28), (33, 58), (40, 88, 1)], [(88, 21), (70, 24), (54, 42), (50, 64), (40, 88, 1)], base=.5, hi=.4, gloss=.46)   # 왼쪽으로 크게 넘긴 머리
    L([(86, 14), (100, 11), (111, 26), (114, 46), (106, 66, 1)], [(85, 22), (92, 26), (99, 40), (101, 52), (106, 66, 1)], base=.52, hi=.36, gloss=.44)
    L([(88, 15), (70, 12), (50, 26), (44, 46), (52, 68, 1)], [(88, 21), (78, 26), (66, 38), (58, 52), (52, 68, 1)], base=.57, hi=.42, gloss=.42)   # 앞머리
    L([(88, 16), (76, 18), (64, 32), (60, 44), (64, 58, 1)], [(89, 21), (84, 28), (76, 40), (70, 49), (64, 58, 1)], base=.57, hi=.46, gloss=.4)
    L([(86, 18), (81, 28), (77, 38), (80, 54, 1)], [(91, 18), (92, 30), (88, 42), (80, 54, 1)], base=.6, hi=.44, gloss=.36)
    L([(87, 17), (90, 26), (93, 39), (98.6, 56, 1)], [(90, 16), (100, 22), (106, 36), (98.6, 56, 1)], base=.55, hi=.42, gloss=.4)
    for q, w in (([(84, 14), (72, 6), (60, 7.4)], 1.7), ([(48, 24), (38, 30), (31, 42)], 1.6), ([(104, 16), (113, 24), (119, 35)], 1.5)): p.stroke(q, w + 1, INK, taper=(.9, 0)); p.stroke(q, w, HAIR[4], taper=(.9, 0))   # 삐친 잔머리
    ornament(p)


# ── 몸 ──
def cape(p, sway=0.):
    q = lambda x, y: (x + sway * max(0, y - 110) / 60, y)
    p.lock([q(56, 102), q(36, 130), q(31, 170), q(22, 212)], [q(98, 102), q(108, 130), q(112, 170), q(124, 210)], WINE, .3, .3, .06, gloss=.06, dark=.1, fold=6)
    for s, a, b in ((1, [(58, 101), (36, 122), (33, 166), (18, 214)], [(66, 103), (52, 128), (50, 170), (45, 218)]), (-1, [(94, 101), (108, 126), (108, 168), (106, 217)], [(100, 101), (118, 122), (121, 166), (132, 211)])):
        a, b = [q(*v) for v in a], [q(*v) for v in b]; p.lock(a, b, COAT, .42, .35, .12, gloss=.12, dark=.12, fold=2.6); e = [a[-1], ((a[-1][0] + b[-1][0]) / 2, max(a[-1][1], b[-1][1]) + 1), b[-1]]; p.tube(e, 3, GOLD, base=.55, amp=.4, cast=.2); p.tube(b if s > 0 else a, 2, GOLD, base=.5, amp=.4, cast=.2)


def legs(p):
    for s, (x0, x1, xk, xa, xt) in ((-1, (63, 79, 67, 65, 59)), (1, (80, 96, 92, 95, 104))):
        p.form([(x0, 146), (x1, 146), (x1 - .5 if s > 0 else x1 - 1, 170), (xk + 7, 194), (xk - 7, 194), (x0 + .5, 170)], WHITE, .56, .34, 6); p.stroke([(xk - 3, 158), (xk - 1, 170), (xk - 3, 182)], 1.2, WHITE[2], p.m)
        p.form([(xk - 8, 183, 1), (xk + 8, 183, 1), (xk + 7, 200), (xa + 6.4, 217), (xt + (9 if s > 0 else 9), 221), (xt + (10 if s > 0 else 8), 227, 1), (xt - (8 if s > 0 else 9), 227, 1), (xt - (8 if s > 0 else 9), 220), (xa - 6.4, 214), (xk - 7, 200)], BOOT, .4, .5, 5)
        p.stroke([(xk - 4, 192), (xk - 4, 202), (xa - 3.4, 211)], 1.7, BOOT[5], p.m, a=.9); p.form([(xk - 9, 181, 1), (xk, 184), (xk + 9, 181, 1), (xk + 8.4, 187, 1), (xk, 190.6), (xk - 8.4, 187, 1)], GOLD, .55, .45, 2); p.stroke([(xt - 8, 225.6), (xt + 9, 225.6)], 1.3, GOLD[2])


def coat(p):
    for a, b in (([(62, 138), (54, 156), (46, 192)], [(80, 138), (74, 158), (70, 196)]), ([(82, 138), (88, 158), (92, 196)], [(97, 138), (105, 156), (114, 191)])):   # 갈라진 옷자락
        p.lock(a, b, COAT, .47, .2, .12, gloss=.08, dark=.08, fold=2.1); p.tube([a[-1], ((a[-1][0] + b[-1][0]) / 2, a[-1][1] + 4), b[-1]], 3, GOLD, base=.56, amp=.4, cast=.2); p.tube(b if a[0][0] < 70 else a, 2, GOLD, base=.55, amp=.4, cast=.3)
    p.form([(55, 106), (66, 99.6), (92, 99.6), (102, 106), (102, 122), (96.6, 140), (97, 147, 1), (61, 147, 1), (61.4, 140), (56, 122)], COAT, .5, .36, 9)
    p.form([(68, 101, 1), (91, 101, 1), (93, 118), (89.6, 142, 1), (71, 142, 1), (66.6, 118)], COAT, .4, .2, 5, .5, .2)
    for q in ([(68, 102), (66.6, 118), (71, 142)], [(91, 102), (93, 118), (89.6, 142)]): p.tube(q, 1.9, GOLD, base=.6, amp=.4, cast=.3)
    for y in () if p.small else (117, 126, 135):
        for x in (74, 86.6): p.form([(x - 1.9, y - 1.9), (x + 1.9, y - 1.9), (x + 1.9, y + 1.9), (x - 1.9, y + 1.9)], GOLD, .66, .5, 1.2, .5)
        p.stroke([(76, y), (84.6, y)], .9, GOLD[3])
    p.form([(60, 140, 1), (98, 140, 1), (98.4, 147.6, 1), (59.6, 147.6, 1)], WHITE, .6, .34, 2.4); p.form([(74.5, 138.8, 1), (85.5, 138.8, 1), (85.5, 149, 1), (74.5, 149, 1)], GOLD, .56, .5, 2); p.form([(77.6, 142), (82.4, 142), (82.4, 146), (77.6, 146)], EMER, .45, .3, 1, .5)
    # 목: 흰 목장식과 금테 두른 높은 깃
    p.form([(71, 86, 1), (89, 86, 1), (90, 103), (80, 108), (70, 103)], SKIN, .36, .2, 5, .5); p.form([(69, 97), (80, 101), (91, 97), (91, 105), (86, 110), (88, 121), (80, 126), (73, 121), (75, 110), (69, 105)], WHITE, .62, .36, 3.4)
    for x0, x1 in ((78, 75.6), (80.6, 81), (83, 85.6)): p.stroke([(x0, 109), (x1, 121)], 1, WHITE[1], p.m)
    for q in ([(70.4, 92, 1), (60, 95.4, 1), (60, 105), (67, 112, 1), (76.6, 107.6, 1)], [(89.6, 92, 1), (99, 95.4, 1), (99.4, 105), (93, 112, 1), (83.8, 107.6, 1)]): p.form(q, COAT, .5, .4, 3); p.tube([q[1][:2] + (1,), q[0][:2] + (1,), q[4][:2] + (1,), q[3][:2] + (1,)], 1.9, GOLD, base=.62, amp=.4, cast=.3, line=.5)
    p.gem(80.2, 108.4, 2.7, 3)


def arms(p, sword=True):
    if sword:
        p.form([(76.8, 164, 1), (83.6, 164, 1), (83, 218, 1), (80.2, 228, 1), (77.4, 218, 1)], STEEL, .62, .5, 2.4, sharp=False); p.flat([(79.4, 166, 1), (81, 166, 1), (80.7, 212, 1), (79.7, 212, 1)], STEEL[1]); p.flat([(77.2, 166, 1), (78.6, 166, 1), (78.6, 216, 1), (77.8, 214, 1)], 'ffffff')
        p.form([(64, 158), (72, 161), (80, 159), (88.4, 161), (96.4, 158), (95, 163.4), (87, 166), (80, 168), (73, 166), (65.4, 163.4)], GOLD, .54, .5, 2); p.gem(80.2, 163, 2.2, 2.4); p.tube([(80.2, 143), (80.2, 159)], 4.4, WINE, base=.5)
    for s, a, e, h in ((1, (103.4, 110), (110, 133), (85.6, 149)), (-1, (54.6, 110), (48, 133), (75.6, 152.6))):
        p.tube([a, ((a[0] + e[0]) / 2 + s * 1.4, 121), e], 13, COAT, 10.6, base=.5, amp=.42, r=5); p.stroke([(e[0] - 3, e[1] - 9), (e[0], e[1] - 7), (e[0] + 4, e[1] - 9)], 1, COAT[1], p.m)
        c = (e[0] + (h[0] - e[0]) * .5, e[1] + (h[1] - e[1]) * .5); p.tube([e, c], 10.6, COAT, 10.6, base=.48, amp=.42, r=4)
        d = np.array(h, float) - np.array(e); d /= np.hypot(*d); n = np.array([-d[1], d[0]]); C = np.array(c) + d * 1; p.form([tuple(C + n * 6.8), tuple(C + d * 5 + n * 6.4), tuple(C + d * 5 - n * 6.4), tuple(C - n * 6.8)], WINE, .52, .4, 3); [p.tube([tuple(C + d * t + n * 6.8), tuple(C + d * t - n * 6.8)], 1.8, GOLD, base=.6, amp=.4, line=.5) for t in (0, 5)]
        x, y = h[0] - s * 1.5, h[1]; p.form([(x + s * 5, y - 4.6), (x - s * 1, y - 5.6), (x - s * 6.4, y - 2.6), (x - s * 7, y + 2), (x - s * 3, y + 5.4), (x + s * 4.6, y + 4)], WHITE, .6, .4, 3)
        for t in (-1.8, .8, 3.2): p.stroke([(x - s * 1.4, y + t - .6), (x - s * 6.4, y + t)], .9, WHITE[1], p.m)
    p.form([(76.6, 139), (80.2, 137), (83.8, 139), (83.8, 143), (76.6, 143)], GOLD, .6, .5, 2)
    if not p.small: p.tube([(60, 112), (62, 126), (74, 128), (72, 112)], 1.8, GOLD, base=.6, amp=.4); p.tube([(58, 112), (58, 131), (74, 134), (75, 112)], 1.8, GOLD, base=.6, amp=.4)   # 가슴의 장식 줄
    for s, x in ((-1, 53.6), (1, 104.4)):   # 견장
        for i in range(0 if p.small else 7): u = x - 9 + i * 3; p.tube([(u, 109), (u + s * .8, 119 - abs(i - 3) * .6)], 2.9, GOLD, base=.46 + .1 * (i % 2), amp=.4, line=.5, cast=.3)
        p.form([(x - 12, 110), (x - 9, 103.6), (x, 100.4), (x + 9, 103.6), (x + 12, 110), (x, 118 if p.small else 113.6)], GOLD, .54, .5, 3.4); p.stroke([(x - 8, 109), (x, 111), (x + 8, 109)], 1, GOLD[1])


def whole(p, sway=0.): cape(p, sway); hair_back(p, sway); legs(p); coat(p); arms(p); face(p); hair_front(p)


def full(): p = Paint(lambda q: q, VW, VH, 8); whole(p); return p.out(110)


def bust(n=80):   # 대화창 초상화
    z = .69; p = Paint(lambda q: (q - (76.5 - n / 2 / z, 3.6)) * z, n, n, 12, .85); whole(p); return p.out(160)


def sprite(w, h, ox, oy, bob=0., sway=0.):   # 마을에 서 있는 모습: 다른 인물처럼 머리는 크게, 몸은 짧게 옮겨요
    Z, V = .475, .238
    def fx(q):
        x, y = q[:, 0], q[:, 1]; t = np.clip((y - 90) / 14, 0, 1); body = np.maximum(0, y - 93); lift = bob * np.clip((200 - y) / 60, 0, 1); return np.stack([ox + 2 + (x - 79) * (Z + (.36 - Z) * t), oy + .5 - (228 - 93) * V + np.minimum(0, y - 93) * Z + body * V + lift], 1)
    p = Paint(fx, w, h, 16, .42); whole(p, sway); a = np.asarray(p.out(64, .7)).copy(); on = a[..., 3] > 0; q = np.pad(on, 1); ring = (q[:-2, 1:-1] | q[2:, 1:-1] | q[1:-1, :-2] | q[1:-1, 2:]) & ~on; a[ring] = (27, 18, 30, 255); return a


if __name__ == '__main__':
    o = Image.new('RGBA', (1900, 1000), (51, 80, 126, 255)); a = full(); a = a.resize((VW * 4, VH * 4), 0); o.alpha_composite(a, (0, 28)); b = bust().resize((720, 720), 0); o.alpha_composite(b, (600, 60)); c = Image.fromarray(sprite(128, 112, 54, 100)).crop((14, 20, 98, 104)).resize((588, 588), 0); o.alpha_composite(c, (1310, 200)); o.save(sys.argv[1])
