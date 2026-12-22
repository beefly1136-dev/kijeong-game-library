# 헌터 단장 서윤을 코드로 그려요. 80칸 도화지에 16배로 크게 그린 다음, 다른 인물과 같은 방식으로 도트 크기로 줄여요.
# 미리 보기: python3 tools/chief.py 저장할파일.png
import sys
import numpy as np
from PIL import Image, ImageDraw
N, K = 80, 16
INK, GOLD, EMER = '1c1526', ('5a2f14', 'a8661f', 'e6ab3c', 'ffe695'), ('0a4a3a', '14946a', '4fe0a0', 'd8ffe8')
SKIN, HAIR, COAT = ('a8604c', 'e0a07e', 'fbd3ae', 'ffe9d0'), ('4c4c74', '8286b0', 'b9c0dc', 'e4e9f7', 'ffffff'), ('082019', '0f3a2c', '1a5a43', '2f8462')
EDGE = '2e2a4c'   # 머리 바깥 테두리
rgb = lambda h: tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def smooth(pts, close=True):   # 점들을 부드럽게 이어요. 세 번째 값이 있으면 그 점은 뾰족해요
    n = len(pts); q = [np.array(p[:2], float) for p in pts]; s = [len(p) > 2 for p in pts]; out = []
    for i in range(n if close else n - 1):
        j = (i + 1) % n; a, b = q[i], q[j]; pa = q[i - 1] if close or i else a; nb = q[(j + 1) % n] if close or j + 1 < n else b
        ta = (b - a) * .5 if s[i] else (b - pa) * .5; tb = (b - a) * .5 if s[j] else (nb - a) * .5
        for t in np.linspace(0, 1, 14, endpoint=False): out.append((2 * t ** 3 - 3 * t * t + 1) * a + (t ** 3 - 2 * t * t + t) * ta + (3 * t * t - 2 * t ** 3) * b + (t ** 3 - t * t) * tb)
    return out if close else out + [q[-1]]


class Paint:
    def __init__(s): s.im = Image.new('RGBA', (N * K, N * K)); s.m = None
    def lay(s, m, c): s.im.paste(rgb(c) + (255,), (0, 0), m)
    def mask(s, pts, sharp=False):
        m = Image.new('L', s.im.size); ImageDraw.Draw(m).polygon([(x * K, y * K) for x, y in (pts if sharp else smooth(pts))], fill=255); return m
    def shape(s, pts, c, line=INK, w=1., sharp=False):   # 테두리가 있는 덩어리. 다음 shade는 이 안에만 칠해져요
        m = s.mask(pts, sharp)
        if line:
            p = [(x * K, y * K) for x, y in (pts if sharp else smooth(pts))]; d = ImageDraw.Draw(s.im); d.line(p + p[:2], fill=rgb(line) + (255,), width=int(w * 2 * K), joint='curve')
        s.lay(m, c); s.m = m; return m
    def shade(s, pts, c, clip=None): s.lay(Image.fromarray(np.minimum(np.asarray(s.mask(pts)), np.asarray(clip or s.m))), c)
    def lock(s, pts, w, c, clip=False, tip=0., head=.3):   # 끝으로 갈수록 가늘어지는 머리 가닥
        q = np.array(smooth(pts, False)); t = np.linspace(0, 1, len(q)); d = np.gradient(q, axis=0); d /= np.maximum(1e-6, np.hypot(*d.T))[:, None]; r = w / 2 * np.minimum(1, head + t * 5) * (tip + (1 - tip) * (1 - t ** 2.2)); nrm = np.stack([-d[:, 1], d[:, 0]], 1) * r[:, None]
        p = [tuple(x) for x in np.vstack([q + nrm, (q - nrm)[::-1]])]
        if clip: s.lay(Image.fromarray(np.minimum(np.asarray(s.mask(p, True)), np.asarray(s.m))), c)
        else: return p
    def hair(s, pts, w, tip=0., line=HAIR[0]):   # 가닥 하나: 테두리, 바탕, 그늘, 빛
        s.shape(s.lock(pts, w, None, tip=tip), HAIR[3], line, .55, True); off = lambda k: [(x + k, y) for x, y in (p[:2] for p in pts)]
        s.lock(off(-w * .3), w * .55, HAIR[2], True); s.lock(off(-w * .42), w * .28, HAIR[1], True); s.lock(off(w * .16), w * .22, HAIR[4], True)
    def ball(s, x, y, r, pal, line=INK):
        c = lambda a, b, q: [(a + q * np.cos(t), b + q * np.sin(t)) for t in np.linspace(0, 6.2, 14)]
        s.shape(c(x, y, r), pal[1], line, .7); s.shade(c(x - r * .15, y - r * .15, r * .8), pal[2]); s.shade(c(x - r * .3, y - r * .35, r * .36), pal[3])


def back(p, low):   # 뒤로 넘긴 긴 머리
    if low > 60:
        p.shape([(20, 20), (15, 34), (15, 48), (11, 62), (13, 81, 1), (66, 81, 1), (66, 66), (61, 50), (62, 30), (50, 12), (30, 10)], HAIR[1], EDGE, .9)
        for x0, x1, x2, w in ((20, 17, 15, 5), (26, 23, 21, 5), (61, 62, 64, 4)): p.lock([(x0, 26), (x1, 50), (x2, 82)], w, HAIR[2], True, .7)
        p.lock([(17, 34), (15, 52), (13.5, 80)], 1.8, HAIR[3], True, .6)
    else:
        p.shape([(20, 20), (16, 34), (17, 46), (15, low, 1), (24, low, 1), (31, 47), (46, 49), (57, 47, 1), (61.5, 39), (62, 30), (50, 12), (30, 10)], HAIR[1], EDGE, .9); p.lock([(20, 26), (19, 42), (18, low)], 4.5, HAIR[2], True, .4)


def body(p):
    p.shape([(8, 81, 1), (10, 70), (20, 62), (32, 57), (54, 57), (66, 62), (73, 71), (75, 81, 1)], COAT[1])   # 망토
    p.shape([(17, 81, 1), (19, 69), (30, 60), (42, 57), (56, 59), (65, 66), (67, 81, 1)], COAT[2]); p.shade([(17, 82), (18, 66), (27, 61), (25, 70), (27, 82)], COAT[1]); p.shade([(56, 82), (59, 70), (57, 60), (64, 64), (66, 74), (66, 82)], COAT[3])
    p.shape([(35, 60, 1), (54, 60, 1), (50, 81, 1), (43, 81, 1)], 'dfe6f2'); p.shade([(34, 60), (41, 60), (45, 82), (40, 82)], 'a4aecb')   # 흰 셔츠
    p.shape([(38, 46, 1), (51, 46, 1), (52, 60), (46, 63), (38, 60)], SKIN[1], None); p.shade([(46, 53), (52, 50), (52, 62), (47, 62)], SKIN[2])   # 목
    p.shape([(38, 57, 1), (45, 60), (52, 57, 1), (53, 64), (50, 74), (46, 79), (42, 74), (37, 65)], 'f4f7ff', '4c4c74', .7)   # 목장식
    for x, a in ((41, 42), (45, 45.4), (49, 48.6)): p.lock([(x, 62), (a, 70), (45.8, 78)], 1.3, 'a4aecb', True)
    for q in ([(33, 57, 1), (39, 58), (44, 81, 1), (38, 81, 1), (32, 73, 1), (35, 70, 1), (29, 66, 1)], [(57, 57, 1), (52, 58), (48, 81, 1), (54, 81, 1), (60, 72, 1), (57, 70, 1), (62, 65, 1)]):   # 금테를 두른 깃
        p.shape(q, GOLD[2]); c = np.mean([v[:2] for v in q], 0); p.shape([tuple(c + (np.array(v[:2]) - c) * .74) + v[2:] for v in q], COAT[2], GOLD[0], .3); p.shade([(30, 56), (38, 57), (42, 82), (37, 82), (34, 70)], COAT[1])
    p.ball(45.4, 62.5, 2.9, GOLD); p.ball(45.4, 62.5, 1.7, EMER, None)
    for x, y, d in ((18, 68, -1), (66, 67, 1)):   # 금빛 견장과 술
        for i in range(6): p.shape(p.lock([(x - 6 + i * 2.4, y + 1), (x - 6.4 + i * 2.4 + d * .4, y + 8.4 - abs(i - 2.5) * .5)], 2.3, None, tip=.7, head=1), GOLD[2 - i % 2], GOLD[0], .35, True)
        p.shape([(x - 8, y + 2), (x - 6, y - 3), (x, y - 5), (x + 6, y - 3), (x + 8, y + 2), (x, y + 3.4)], GOLD[2]); p.shade([(x - 7, y + 3), (x, y + 1), (x + 8, y), (x + 8, y + 5), (x - 7, y + 5)], GOLD[1]); p.shade([(x - 4, y - 2), (x, y - 3.8), (x + 3, y - 2.6), (x, y - 1.6)], GOLD[3])
    p.lock([(24, 73), (31, 80), (40, 79)], 1.7, GOLD[2]) ; q = p.lock([(20, 74), (30, 80), (41, 76)], 1.8, None, tip=.8, head=1); p.shape(q, GOLD[2], GOLD[0], .4, True)   # 장식 줄


def eye(p, x, y, w, near):   # 살짝 치켜 올라간 눈
    s = 1.12 if near else 1.05; X = lambda u: x + u * w; Y = lambda v: y + v * s
    p.shape([(X(-.5), Y(-.6), 1), (X(-.2), Y(-3.2)), (X(.25), Y(-3.3)), (X(.52), Y(-1.4), 1), (X(.34), Y(2.5)), (X(-.2), Y(2.7))], 'f7f8ff', None); m = p.m
    p.shade([(X(-.6), Y(-4)), (X(.6), Y(-4)), (X(.6), Y(-1.5)), (X(-.6), Y(-1.2))], 'b4bad6')
    c = X(.06); p.shade([(c - 2.5, Y(-.4)), (c - 1.7, Y(-3.4)), (c + 1.7, Y(-3.4)), (c + 2.5, Y(-.4)), (c + 1.7, Y(2.8)), (c - 1.7, Y(2.8))], EMER[0], m); p.shade([(c - 1.9, Y(.6)), (c, Y(-.2)), (c + 1.9, Y(.6)), (c + 1.2, Y(2.4)), (c - 1.2, Y(2.4))], EMER[1], m); p.shade([(c - 1.1, Y(1.5)), (c, Y(1)), (c + 1.2, Y(1.5)), (c, Y(2.5))], EMER[2], m)
    p.shade([(c - .8, Y(-1.4)), (c + .8, Y(-1.4)), (c + .8, Y(.8)), (c - .8, Y(.8))], '06231f', m); p.shape([(c - 1.9, Y(-2.2)), (c - .6, Y(-2.2)), (c - .6, Y(-.8)), (c - 1.9, Y(-.8))], 'ffffff', None)
    o = -1 if near else 1; a, b = (X(-.72), X(.56)) if near else (X(-.52), X(.72))
    p.shape([(a, Y(-1.8 if near else -1.6), 1), (X(-.25), Y(-4.1)), (X(.25), Y(-4.1)), (b, Y(-1.6 if near else -1.8), 1), (X(.24), Y(-2.7)), (X(-.24), Y(-2.7))], '241a34', None)
    p.lock([(X(-.3), Y(3)), (X(.25), Y(3))], .5, SKIN[0]); q = p.lock([(X(-.25), Y(3.1)), (X(.3), Y(3))], .6, None, tip=.6, head=1); p.shape(q, SKIN[0], None, sharp=True)


def face(p):
    p.shape([(27, 24), (27, 36), (30, 44), (37, 50), (44.4, 52.6), (50.4, 49), (55, 43), (57, 35), (56, 24), (42, 14)], SKIN[2], '6a3440', .7)
    p.shade([(26, 24), (28.5, 36), (32, 45), (39, 50), (45, 53), (44, 55), (28, 50), (24, 34)], SKIN[1]); p.shade([(26, 14), (58, 14), (58, 31), (54.6, 28), (50, 22.6), (45, 21), (40, 24), (35.4, 30), (31, 34), (29.6, 43), (26, 40)], SKIN[1]); p.shade([(46.8, 37.6), (48, 38), (48.2, 41.4), (47, 41.6)], SKIN[3]); p.shade([(33, 41.6), (37, 41), (39, 42.4), (36, 43.6)], 'f6b796'); p.shade([(50.6, 41.4), (53.6, 41), (53, 43), (51, 43.4)], 'f6b796')
    eye(p, 37.2, 36.4, 9.4, True); eye(p, 51, 36.2, 7.6, False)
    for q in ([(32, 29.4), (36.4, 29), (42.2, 31.6)], [(47.2, 31.6), (51, 29.4), (55, 29.2)]): p.shape(p.lock(q, 1.6, None, tip=.6, head=.8), '4a4870', None, sharp=True)
    p.shape(p.lock([(46.4, 40.6), (46.8, 42)], 1, None, tip=.8, head=1), SKIN[0], None, sharp=True); p.shape(p.lock([(42, 46.4), (45, 46.9), (48.4, 46)], 1.25, None, tip=.8, head=.8), 'a03c48', None, sharp=True); p.shape(p.lock([(44, 48.4), (46.6, 48.3)], .7, None, tip=.7, head=1), SKIN[1], None, sharp=True)


def front(p, low):
    p.shape([(20, 40, 1), (17, 28), (21, 14), (32, 5), (45, 4), (56, 10), (61, 22), (60, 38, 1), (56.5, 28), (52, 19), (45, 14, 1), (38, 19), (31, 24), (27, 32)], HAIR[3], EDGE, .9)
    p.shade([(16, 42), (16, 24), (22, 12), (23, 24), (25, 34), (22, 42)], HAIR[2]); p.shade([(16, 42), (16, 28), (19, 18), (20, 30), (21, 42)], HAIR[1]); p.shade([(57, 12), (62, 22), (61, 40), (58, 30), (56, 20)], HAIR[2])
    for q, w in (([(44, 5), (32, 9), (24, 20), (21, 32)], 1.2), ([(45, 7), (36, 12), (29, 21), (26, 29)], 1.1), ([(47, 6), (54, 11), (58, 22), (59, 32)], 1.)): p.lock(q, w, HAIR[1], True)
    for q, w in (([(41, 7), (32, 11), (26, 18)], 2.6), ([(36, 7), (27, 13), (22, 21)], 1.6), ([(50, 7), (55, 13), (57, 19)], 1.8)): p.lock(q, w, HAIR[4], True)
    for q, w in (([(43, 12), (33, 17), (27, 27), (24.5, 40), (24, low - 2)], 6), ([(44, 11), (38, 16), (32, 23), (29.4, 32)], 6), ([(45, 11), (42, 18), (37, 24), (34.6, 29)], 5.4), ([(46, 11), (51, 16), (56, 25), (58.4, 38), (58, low - 6)], 5), ([(46, 11), (49, 17), (54, 23), (55.8, 28)], 4.6), ([(45.4, 12), (44, 18), (40.4, 23.4), (38.4, 28.6)], 4), ([(45.6, 12), (47, 18), (50, 22.4), (51.4, 27)], 3.4)): p.hair(q, w)
    # 이마 장식: 가운데 에메랄드가 박힌 금관
    p.shape([(21, 24), (24, 17.4), (33, 12.6), (45, 11), (55, 14), (60, 20.6), (59, 23), (54, 17.4), (45, 14.6), (34, 16.2), (26, 21), (22.6, 26)], GOLD[2], INK, .7); p.shade([(21, 26), (26, 19.6), (34, 15), (45, 13.4), (54, 16), (60, 22), (58, 25), (45, 17), (22, 28)], GOLD[1]); p.lock([(27, 16.4), (34, 13.4), (42, 12)], .9, GOLD[3], True)
    for d, q in ((-1, [(41.6, 14, 1), (35, 10.6), (31.4, 5.4, 1), (38, 7), (43, 11, 1)]), (1, [(48.4, 14, 1), (54, 11), (57.4, 6.4, 1), (51.6, 7.4), (47, 11, 1)])): p.shape(q, GOLD[2], INK, .7); p.shade([(q[0][0], 14.6), ((q[1][0] + q[0][0]) / 2, 12.4), (q[2][0], 5.6), (q[1][0], 11.4)], GOLD[1])
    p.shape([(45, 4.4, 1), (48.8, 11), (45, 18, 1), (41.2, 11)], GOLD[2], INK, .8); p.shape([(45, 7.4, 1), (47.2, 11.2), (45, 15.4, 1), (42.8, 11.2)], EMER[1], GOLD[0], .3); p.shade([(45, 7), (44, 11), (45, 12), (43, 13), (42, 10)], EMER[2]); p.shade([(44.4, 9.4), (45, 9.2), (45, 11), (44.2, 11)], EMER[3])


def make(bust=True):
    p = Paint(); low = 72 if bust else 53; back(p, 81 if bust else 56)
    if bust: body(p)
    face(p); front(p, low)
    if not bust: p.im.paste((0, 0, 0, 0), (0, 51 * K, 33 * K, N * K))   # 등 뒤 머리와 이어지는 자리
    return p.im


if __name__ == '__main__':
    from rig import shrink
    a = shrink(make(), 80, 80, 40); b = shrink(make(False), 53, 53, 34); o = Image.new('RGBA', (1500, 800), (51, 80, 126, 255)); a = a.resize((800, 800), 0); b = b.resize((583, 583), 0); o.paste(a, (0, 0), a); o.paste(b, (860, 0), b); o.save(sys.argv[1])
