# 건물을 그리는 붓: 이음마을, 등대 도시, 유리 온실 숲, 코어 탑이 함께 써요.
import math
import numpy as np
from rig import *
INK = col('1b1220')[0]
STONE, WALL, WOOD, DARK = '3a3442 5a5262 81788a a89fae cdc6cf', '8a6a5a b8926e dcbb8c f2dcb0 fff0d2', '2b1a22 4d2c22 7a4a28 a86f34 cf9a4c', '14101c 221a2c 30263c 40344c'
IRON, BRASS = '232a3e 3c4560 5f6d8a 8c9bb6 c4d0e0', '4a2414 7a4218 b0701e e2a23c ffe08a'
sprites = []


class Art(Layer):   # 바닥 가운데를 (0,0)으로 두고 위로 그리는 도화지
    def __init__(s, w, h): super().__init__(w, h); s.u = s.x - w / 2; s.v = h - s.y; s.lit = []; s.r = np.random.default_rng(w * 7 + h); s.grain = s.r.uniform(-1, 1, (h, w))
    def fill(s, m, t, pal, d=.6): s.paint(m, ramp(np.clip(t, 0, .99) * np.ones_like(s.u), pal, d))
    def rect(s, x0, y0, x1, y1): return (s.u > x0) & (s.u < x1) & (s.v > y0) & (s.v < y1)
    def edge(s, m):   # 테두리 한 줄
        p = np.pad(m, 1); return (p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:]) & ~m
    def solid(s, m, t, pal, d=.6): s.paint(s.edge(m), INK); s.fill(m, t, pal, d)
    def beam(s, x0, y0, x1, y1, w=4):   # 나무 기둥
        L = math.hypot(x1 - x0, y1 - y0); c, q = (x1 - x0) / L, (y1 - y0) / L; a = (s.u - x0) * c + (s.v - y0) * q; b = -(s.u - x0) * q + (s.v - y0) * c
        s.solid((a > 0) & (a < L) & (abs(b) < w / 2), .62 + b / w * (.5 if c > .5 else 0) - np.where(abs(c) < .5, -b / w * .5, 0) + np.sin(a * .55 + b) * .07, WOOD, .4)
    def stones(s, m, seed=0):
        row = np.floor(s.v / 7); off = (row % 2) * 6 + seed; k = np.floor((s.u + off) / 12); n = np.sin(row * 12.9 + k * 78.2) * .16; g = (s.v % 7 < 1) | ((s.u + off) % 12 < 1)
        s.solid(m, np.where(g, .08, .5 + n + (s.v % 7) / 7 * .2 - ((s.u + off) % 12) / 12 * .14), STONE, .5)
    def plaster(s, m, x0, x1, top): s.solid(m, .74 - (s.u - x0) / (x1 - x0) * .22 - np.clip((s.v - top + 12) / 14, 0, 1) * .3 + s.grain * .03, WALL, .5)
    def door(s, x, w=20, h=36, arch=True):
        m = (abs(s.u - x) < w / 2) & (s.v > 2) & (s.v < h - (np.maximum(0, abs(s.u - x) - w * .1) ** 2 * .16 if arch else 0)); f = s.edge(m); s.fill(s.edge(m | f) | f, .7, WOOD); s.solid(m, .42 - ((s.u - x) % 5 < 1) * .3 + (s.v / h) * .16, WOOD, .4); s.paint(np.hypot(s.u - x - w * .3, s.v - h * .45) < 1.8, col('ffe08a')[0])
        for y in (h * .25, h * .72): s.paint((abs(s.u - x) < w / 2 - 1) & (abs(s.v - y) < 1), col('5f6d8a')[0])
    def window(s, x, y, w=14, h=15):
        m = s.rect(x - w / 2, y, x + w / 2, y + h); f = s.rect(x - w / 2 - 2, y - 2, x + w / 2 + 2, y + h + 2); s.solid(f, .7 - (s.u - x) / w * .3, WOOD); s.fill(m, .2 + (s.v - y) / h * .5 - (s.u - x) / w * .2, '1b2036 27304e 35426a 4a5f8c'); s.paint(m & ((abs(s.u - x) < 1) | (abs(s.v - y - h / 2) < 1)), col('4d2c22')[0]); s.solid(s.rect(x - w / 2 - 3, y - 5, x + w / 2 + 3, y - 2), .8, WOOD); s.lit.append([x - w / 2, y + h, w, h])
    def roof(s, x0, x1, y0, h, pal, lean=9):   # 옆으로 누운 기와 지붕
        t = (s.v - y0) / h; a, b = x0 + t * lean, x1 - t * lean; m = (t > 0) & (t < 1) & (s.u > a) & (s.u < b); row = np.floor((s.v - y0) / 6); o = (row % 2) * 4; k = np.floor((s.u + o) / 8); fy = (s.v - y0) % 6
        n = np.sin(row * 7.3 + k * 31.7) * .1; s.solid(m, np.where(fy < 1.2, .06, .42 + fy / 6 * .22 + n - (s.u - x0) / (x1 - x0) * .16 + t * .14 - ((s.u + o) % 8 < 1) * .22), pal, .5)
        s.beam(x0 - 2, y0, x1 + 2, y0, 4); s.beam(x0 + lean - 1, y0 + h, x1 - lean + 1, y0 + h, 4)
    def gable(s, x, y0, w, h, pal):   # 앞을 보는 세모 지붕과 벽
        q = (s.v - y0) / h; m = (q > -.02) & (abs(s.u - x) < (1 - q) * w / 2); s.plaster(m, x - w / 2, x + w / 2, y0 + h)
        for d in (-1, 1):
            f = (s.u - x) * d; e = f - (1 - q) * w / 2; k = (q > -.12) & (q < 1.12) & (e > -1.5) & (e < 6) & (f > -1.5); s.solid(k, .62 - d * .14 + np.where(np.floor(s.v / 4) % 2 < 1, .1, -.06), pal, .4)
        s.beam(x - w / 2 + 3, y0 + 1, x + w / 2 - 3, y0 + 1, 4)
    def chimney(s, x, y0, y1, w=12): s.stones(s.rect(x - w / 2, y0, x + w / 2, y1), 3); s.solid(s.rect(x - w / 2 - 2, y1 - 5, x + w / 2 + 2, y1), .75 - (s.u - x) / w * .3, STONE)
    def cog(s, x, y, r, teeth=8, pal=BRASS): s.gear(x + s.w / 2, s.h - y, r + 1.4, teeth, '1b1220 1b1220'); s.gear(x + s.w / 2, s.h - y, r, teeth, pal)
    def crate(s, x, w=16): s.solid(s.rect(x - w / 2, 0, x + w / 2, w), .55 - (s.u - x) / w * .3 - ((s.v % 5) < 1) * .25, WOOD); s.beam(x - w / 2 + 2, 2, x + w / 2 - 2, w - 2, 3)
    def barrel(s, x, h=19, w=14): t = abs((s.v - h / 2) / h * 2); m = (s.v > 0) & (s.v < h) & (abs(s.u - x) < w / 2 - t * t * 1.6); s.solid(m, .6 - (s.u - x) / w * .7 - ((s.u - x) % 4 < 1) * .14, WOOD); s.fill(m & ((abs(s.v - 4.5) < 1.2) | (abs(s.v - h + 4.5) < 1.2)), .65 - (s.u - x) / w * .6, IRON)
    def lamp(s, x, h=52): s.beam(x, 0, x, h, 4); s.beam(x - 1, h - 4, x + 13, h - 4, 3); m = s.rect(x + 7, h - 20, x + 16, h - 8); s.solid(m, .2, '2b2438 3c3450 5a5076'); s.solid(s.rect(x + 5, h - 8, x + 18, h - 5), .7, IRON); s.lit.append([x + 8, h - 9, 7, 10])
    def flowers(s, x0, x1):
        for x in s.r.uniform(x0, x1, int((x1 - x0) / 3.2)): y = s.r.uniform(2, 9); s.paint((abs(s.u - x) < .6) & (s.v < y), col('3a8f4c')[0]); s.paint(np.hypot(s.u - x, s.v - y) < 1.9, col(['ff8ab8', 'fff2d0', 'ffd23e', '8ac8ff'][s.r.integers(4)])[0])
    def add(s, name): sprites.append((name, s))


NIGHT, PLATE, SLAB = '120f28 1e1a42 2e2860 443c86 6a60b4', '1c1a3a 34305e 5a548c 8c86bc c8c4ec', '17142e 26224a 3a346a 565090 827cc0'
NEON = dict(p='ff5ac8', c='4fe8ff', y='ffd23e', o='ff9a3c', g='7cf08a')
class City(Art):
    def __init__(s, w, h): super().__init__(w, h); s.glow = []
    def wall(s, x0, x1, y0, y1, pal=NIGHT):
        m = s.rect(x0, y0, x1, y1); a = (s.v - y0) % 22; b = (s.u - x0 + np.floor((s.v - y0) / 22) % 2 * 17) % 34; s.solid(m, .62 - (s.u - x0) / (x1 - x0) * .3 - np.where((a < 1) | (b < 1), .3, 0) + np.where((a > 20) | (b > 32.6), .12, 0) + s.grain * .02, pal, .5)
    def slab(s, x0, x1, y, h=6): s.solid(s.rect(x0, y, x1, y + h), .5 + (s.v - y) / h * .45, PLATE, .3)
    def pane(s, x, y, w, h):   # 불이 켜지는 유리창
        s.solid(s.rect(x - w / 2 - 2, y - 2, x + w / 2 + 2, y + h + 2), .5, SLAB); m = s.rect(x - w / 2, y, x + w / 2, y + h); s.fill(m, .2 + (s.v - y) / h * .4 + np.where((s.u - x + s.v * .6) % 24 < 5, .25, 0), '15183a 212a58 33457e 5672a8'); s.lit.append([x - w / 2, y + h, w, h])
    def tube(s, x, y, w, h, c): s.paint(s.rect(x - 1, y - 1, x + w + 1, y + h + 1), INK); s.paint(s.rect(x, y, x + w, y + h), col('4a4470')[0]); s.glow.append([x, y + h, w, h, '#' + NEON[c]])
    def sign(s, x, y, w, h, c, dots):   # 글자 없는 그림 간판. dots: 5x5 도트 무늬
        s.solid(s.rect(x - w / 2, y, x + w / 2, y + h), .2, NIGHT); [s.tube(*q, c) for q in ((x - w / 2 + 2, y + 2, w - 4, 2), (x - w / 2 + 2, y + h - 4, w - 4, 2), (x - w / 2 + 2, y + 5, 2, h - 10), (x + w / 2 - 4, y + 5, 2, h - 10))]; k = min((w - 12) / 5, (h - 12) / 5) // 1; x0, y0 = x - k * 2.5, y + h / 2 + k * 2.5
        for j, r in enumerate(dots.split()):
            for i, q in enumerate(r):
                if q == '#': X, Y = round(x0 + i * k), round(y0 - (j + 1) * k); s.paint(s.rect(X, Y, X + k, Y + k), col('4a4470')[0]); s.glow.append([X, Y + k, k, k, '#' + NEON[c]])
    def gate(s, x, w, h): s.solid(s.rect(x - w / 2 - 3, 0, x + w / 2 + 3, h + 3), .7, PLATE); s.solid(s.rect(x - w / 2, 0, x + w / 2, h), .5 - np.where(abs(s.u - x) < 1, .5, 0) + s.v / h * .2 - np.where(s.v % 9 < 1, .2, 0), SLAB); s.tube(x - w / 2, h + 5, w, 2, 'c')
    def pipe(s, x0, y0, x1, y1, w=4): L = math.hypot(x1 - x0, y1 - y0); c, q = (x1 - x0) / L, (y1 - y0) / L; a = (s.u - x0) * c + (s.v - y0) * q; b = -(s.u - x0) * q + (s.v - y0) * c; s.solid((a > 0) & (a < L) & (abs(b) < w / 2), .6 + b / w * (.7 if c > .5 else -.7), PLATE, .4)
