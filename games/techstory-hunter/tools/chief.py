# 헌터 단장 서윤을 코드로 그려요. 다른 마을 사람과 같은 그림체가 되도록 색을 네다섯 단계로 나눠 칠하고, 같은 방식(rig.shrink, make_hero.head)으로 줄여요.
# 미리 보기: python3 tools/chief.py 저장할파일.png
import sys, math
import numpy as np
from PIL import Image, ImageDraw
N, K = 80, 12
hx = lambda s: [tuple(int(c[i:i + 2], 16) for i in (0, 2, 4)) for c in s.split()]
INK = hx('1b1424')[0]
SKIN = hx('7a3c3a dc8c70 f6bc98 ffdabc ffe8d4'); HAIR = hx('35345a 6b6d9a 9297c0 bcc2de dde2f1 f8faff'); COAT = hx('071d18 0f3b2d 1a5a43 2a7a58 4a9a72')
GOLD = hx('4a2812 98621c e4b03a fbdc70 fff6bc'); WHITE = hx('4c5072 8f97ba c6cee2 eef2fa ffffff'); EMER = hx('06281f 0c5a42 1c9468 4cd49c c4ffe4')


def curve(pts, n=14, close=False):   # 점들을 부드럽게 이어요. 세 번째 값이 있으면 뾰족한 점이에요
    m = len(pts); q = [np.array(p[:2], float) for p in pts]; s = [len(p) > 2 for p in pts]; out = []
    for i in range(m if close else m - 1):
        j = (i + 1) % m; a, b = q[i], q[j]; pa = q[i - 1] if close or i else a; nb = q[(j + 1) % m] if close or j + 1 < m else b
        ta = (b - a) if s[i] else (b - pa) * .5; tb = (b - a) if s[j] else (nb - a) * .5; t = np.linspace(0, 1, n, endpoint=False)[:, None]
        out.append((2 * t ** 3 - 3 * t * t + 1) * a + (t ** 3 - 2 * t * t + t) * ta + (3 * t * t - 2 * t ** 3) * b + (t ** 3 - t * t) * tb)
    return np.vstack(out + ([] if close else [q[-1][None]]))


class Paint:
    def __init__(s): s.im = Image.new('RGBA', (N * K, N * K)); s.rng = np.random.default_rng(3); s.m = None
    def mask(s, q): m = Image.new('L', s.im.size); ImageDraw.Draw(m).polygon([(x * K, y * K) for x, y in q], fill=255); return m
    def fill(s, q, c, clip=False):
        m = s.mask(q); s.im.paste(c + (255,), (0, 0), Image.fromarray(np.minimum(np.asarray(m), np.asarray(s.m))) if clip else m); return m
    def line(s, q, c, w): p = [(x * K, y * K) for x, y in q]; ImageDraw.Draw(s.im).line(p + p[:2], fill=c + (255,), width=int(w * 2 * K), joint='curve')
    def shape(s, q, c, line=INK, w=.9):   # 테두리가 있는 면. 다음 shade는 이 안에만 칠해져요
        q = curve(q, close=True)
        if line: s.line(q, line, w)
        s.m = s.fill(q, c)
    def shade(s, q, c): s.fill(curve(q, close=True), c, True)
    def stroke(s, q, w, c, clip=False, ends=(.4, .2)):
        q = curve(q); t = np.linspace(0, 1, len(q)); d = np.gradient(q, axis=0); d /= np.maximum(1e-6, np.hypot(*d.T))[:, None]; r = w / 2 * np.minimum(np.minimum(1, ends[0] + t * 3), np.minimum(1, ends[1] + (1 - t) * 3)); n = np.stack([-d[:, 1], d[:, 0]], 1) * r[:, None]; s.fill(np.vstack([q + n, (q - n)[::-1]]), c, clip)
    def lock(s, L, R, base=3, hi=.36, line=HAIR[0], w=.8, gloss=True):   # 머리 한 뭉치: 바탕 한 색, 그늘 몇 줄, 윗부분에 짧은 빛
        A, B = curve(L), curve(R); q = np.vstack([A, B[::-1]])
        if line: s.line(q, line, w)
        s.m = s.fill(q, HAIR[base]); wid = np.hypot(*(A - B).T).max(); T = np.linspace(0, 1, len(A)); r = s.rng
        def streak(u, a, b, wd, c):   # u: 뭉치 안의 자리, a~b: 뿌리에서 끝까지의 구간
            i = (T >= a) & (T <= b); t = (T[i] - a) / (b - a); f = np.sin(np.pi * np.clip(t, 0, 1)) ** .6 * wd / 2 / wid; C = lambda k: A[i] * (1 - u - k * f)[:, None] + B[i] * (u + k * f)[:, None]; s.fill(np.vstack([C(-1), C(1)[::-1]]), c, True)
        streak(.97, 0, 1., wid * .46, HAIR[base - 1])   # 안쪽 가장자리 그늘
        n = max(1, round(wid / 6.5))
        for i in range(n): u = (i + .7) / (n + .3); streak(u + r.uniform(-.05, .05), r.uniform(.3, .46), r.uniform(.86, 1), r.uniform(1.1, 1.7), HAIR[base - 1])
        streak(.5, -.1, .16, wid * .9, HAIR[base - 1])
        if gloss:
            for i in range(n + 1): u = (i + .3) / (n + .8); z = hi + r.uniform(-.03, .03); streak(u, z - r.uniform(.07, .12), z + r.uniform(.08, .15), wid / (n + 1) * .72, HAIR[base + 1]); streak(u, z - .05, z + .05, wid / (n + 1) * .42, HAIR[min(5, base + 2)])


def eye(p, x, y, w, h, near):
    X = lambda u: x + u * w; Y = lambda v: y + v * h
    p.shape([(X(-.5), Y(-.1), 1), (X(-.2), Y(-.46)), (X(.3), Y(-.44)), (X(.5), Y(0), 1), (X(.3), Y(.46)), (X(-.24), Y(.46))], hx('f2f4ff')[0], None); p.shade([(X(-.6), Y(-.6)), (X(.6), Y(-.6)), (X(.6), Y(-.2)), (X(-.6), Y(-.12))], hx('a9b2d4')[0])
    c = X(.07 if near else 0); r = h * .53; e = lambda k, cy=0, ky=1: [(c + math.cos(t) * r * .86 * k, y + cy + math.sin(t) * r * k * ky) for t in np.linspace(0, 6.28, 12, endpoint=False)]
    p.shade(e(1.04), EMER[0]); p.shade(e(.82, r * .14), EMER[1]); p.shade(e(.7, r * .4, .76), EMER[2]); p.shade(e(.5, r * .58, .56), EMER[3]); p.shade(e(.4, -r * .06), EMER[0])
    p.shape([(c - r * .62, y - r * .5), (c - r * .16, y - r * .5), (c - r * .16, y - r * .04), (c - r * .62, y - r * .04)], (255, 255, 255), None); L = hx('231a30')[0]
    if near: p.shape([(X(-.72), Y(-.2), 1), (X(-.42), Y(-.46)), (X(-.1), Y(-.64)), (X(.26), Y(-.62)), (X(.58), Y(-.16), 1), (X(.24), Y(-.42)), (X(-.14), Y(-.42)), (X(-.5), Y(.08), 1)], L, None)
    else: p.shape([(X(-.56), Y(-.16), 1), (X(-.24), Y(-.62)), (X(.14), Y(-.64)), (X(.5), Y(-.42)), (X(.8), Y(-.2), 1), (X(.54), Y(.08), 1), (X(.18), Y(-.42)), (X(-.2), Y(-.42))], L, None)
    p.stroke([(X(-.24), Y(.56)), (X(.3), Y(.56))], .8, SKIN[1])


def back(p, bust):   # 어깨 뒤로 내려온 긴 머리
    e = 77 if bust else 65
    p.lock([(54, 14), (61, 32), (61, 50), (63, e - 8, 1)], [(58, 14), (66.6, 34), (67.4, 52), (63, e - 8, 1)], 2, .55, gloss=False); p.lock([(30, 18), (20, 36), (19, 54), (19.6, e, 1)], [(44, 20), (40, 44), (36, 62), (19.6, e, 1)], 2, .55, gloss=False)


def face(p):
    p.shape([(28, 36), (28, 49), (30.6, 55.6), (36.6, 60.4), (45, 62.8), (52, 60.2), (56.6, 54.4), (58, 46), (57, 34), (42, 24)], SKIN[3], SKIN[0], .7)
    p.shade([(26, 30), (60, 30), (59, 39), (55, 41), (50, 35), (44, 41), (38, 38), (33, 43), (32, 44), (30.6, 54), (26, 54)], SKIN[2]); p.shade([(30, 54), (37, 59), (45, 61.4), (53, 58), (52, 64), (32, 64)], SKIN[2])
    p.shade([(31.6, 53), (36, 52.6), (36.6, 54.8), (32.6, 55)], hx('f8ae90')[0]); p.shade([(52.4, 53), (56, 52.6), (55.4, 54.8), (52.4, 54.8)], hx('f8ae90')[0])
    eye(p, 36.8, 47.6, 10.4, 8.8, True); eye(p, 51.4, 47.4, 7.8, 8.6, False)
    p.shape([(31, 39, 1), (35.4, 37.9), (42, 40.4, 1), (41.8, 42.2, 1), (35.4, 39.9)], hx('3c3d66')[0], None); p.shape([(47.2, 40.6, 1), (51.6, 37.9), (56, 38.2, 1), (51.6, 39.9), (47.2, 42.2, 1)], hx('3c3d66')[0], None)
    p.stroke([(46.6, 53.4), (47.6, 54.2)], 1.1, SKIN[1], ends=(1, 1)); p.stroke([(42.6, 57.8), (45.4, 58), (48.6, 57.5)], 1.15, hx('c0485a')[0], ends=(.8, .8))


def front(p, bust):
    p.lock([(25, 38), (23.6, 50), (25.4, 58), (28.6, 67, 1)], [(31, 40), (29.8, 50), (31.4, 58), (28.6, 67, 1)], 3, .4, gloss=False); p.lock([(58, 34), (57.8, 46), (57.6, 54), (59, 63, 1)], [(63.6, 34), (63.6, 48), (62.6, 56), (59, 63, 1)], 3, .4, gloss=False)
    p.lock([(48, 12), (57, 11.4), (65, 23), (65, 40), (61, 51, 1)], [(49, 17), (54, 20), (59, 32), (59.6, 42), (61, 51, 1)], 3, .36); p.lock([(49, 12), (34, 9), (21, 21), (20.6, 38), (25.6, 51, 1)], [(50, 16), (39, 18), (31, 30), (29.6, 42), (25.6, 51, 1)], 3, .36)
    p.lock([(50, 11), (52, 20), (51.6, 29), (56, 39.6, 1)], [(52, 11), (58, 17), (61, 29), (56, 39.6, 1)], 3, .46); p.lock([(50, 10.6), (37, 13), (29, 25), (31.6, 41, 1)], [(51, 15), (45, 20), (40, 31), (31.6, 41, 1)], 3, .46); p.lock([(49, 11), (43, 19), (39.4, 29), (43.6, 39.6, 1)], [(52, 12), (53, 21), (50.4, 31), (43.6, 39.6, 1)], 3, .46)
    # 관자놀이의 금빛 날개 장식
    for q, a in (([(27, 32, 1), (22, 25), (15, 21, 1), (16, 27), (22.6, 34, 1)], (18, 24)), ([(27, 34.6, 1), (21, 32), (13.6, 31, 1), (17, 35), (24, 38, 1)], (18, 33))): p.shape(q, GOLD[2]); p.shade([(a[0] - 4, a[1] - 5), (a[0] + 8, a[1] + 2), (a[0] + 8, a[1] + 4.6), (a[0] - 3, a[1] - .4)], GOLD[3])
    c = lambda r: [(26.6 + r * math.cos(t), 34.6 + r * 1.1 * math.sin(t)) for t in np.linspace(0, 6.28, 10, endpoint=False)]
    p.shape(c(3.2), GOLD[2]); p.shape(c(1.9), EMER[2], GOLD[0], .4); p.shade([(24.6, 32.6), (26.6, 32.6), (26.4, 34.4), (24.6, 34.6)], EMER[4])


def body(p):   # 금테 두른 제복과 망토
    p.shape([(16, 81, 1), (19, 73), (28, 67), (60, 67), (68, 73), (71, 81, 1)], COAT[1]); p.shape([(23, 81, 1), (25, 72), (34, 65.6), (54, 65.6), (62, 72), (64, 81, 1)], COAT[2]); p.shade([(55, 82), (57, 70), (66, 70), (66, 82)], COAT[1]); p.shade([(26, 81), (28, 73), (33, 69), (31, 81)], COAT[3])
    p.shape([(38, 58, 1), (51, 58, 1), (52, 68), (45, 71), (37.6, 68)], SKIN[2], SKIN[0], .6); p.shade([(36, 58), (53, 58), (52, 64), (44, 65.4), (38, 63)], SKIN[1])
    p.shape([(37.6, 68, 1), (45, 69.4), (52, 68, 1), (51, 81, 1), (40, 81, 1)], WHITE[3]); p.shade([(38, 69), (42.4, 71), (43, 82), (38, 82)], WHITE[2]); p.shade([(46.6, 73), (47.8, 73), (48, 82), (46.8, 82)], WHITE[1])
    for q, t in (([(37.8, 62.4, 1), (31.6, 65.6, 1), (32, 74, 1), (39.4, 81, 1), (43.6, 81, 1)], 0), ([(51.4, 62.4, 1), (57, 65.4, 1), (57, 74, 1), (52, 81, 1), (48.6, 81, 1)], 1)): p.shape(q, GOLD[2]); c = np.mean([v[:2] for v in q], 0) + ((-.7, -.3) if not t else (.6, -.3)); p.shape([tuple(c + (np.array(v[:2]) - c) * .7) + (1,) for v in q], COAT[3 - t], GOLD[1], .25)
    p.shape([(43, 69), (45.2, 67.6), (47.4, 69), (47.4, 72), (45.2, 73.4), (43, 72)], GOLD[2]); p.shape([(44, 69.6), (46.4, 69.6), (46.4, 71.6), (44, 71.6)], EMER[3], GOLD[0], .3)
    for x, d in ((24.6, 0), (63.6, 1)):
        p.shape([(x - 5.6, 76, 1), (x + 5.6, 76, 1), (x + 5, 81, 1), (x - 5.4, 81, 1)], GOLD[1]); [p.stroke([(x + u, 76), (x + u, 82)], 1.1, GOLD[2], True, (1, 1)) for u in (-3.6, -1.2, 1.2, 3.6)]
        p.shape([(x - 6.4, 76.4), (x - 4, 71.6), (x, 70), (x + 4, 71.6), (x + 6.4, 76.4), (x, 77.6)], GOLD[2]); p.shade([(x - 4, 74), (x, 71), (x + 2.6, 72), (x - 1, 74)], GOLD[3]); p.shade([(x - 6, 76), (x, 76.2), (x + 6.4, 75), (x + 6, 79), (x - 6, 79)], GOLD[1])


def make(bust=True):
    p = Paint(); back(p, bust)
    if bust: body(p)
    face(p); front(p, bust)
    if bust: p.im.paste((0, 0, 0, 0), (0, 75 * K, N * K, N * K))   # 얼굴 크기가 다른 인물과 같아지는 자리에서 잘라요
    return p.im


if __name__ == '__main__': make().resize((960, 960)).save(sys.argv[1])
