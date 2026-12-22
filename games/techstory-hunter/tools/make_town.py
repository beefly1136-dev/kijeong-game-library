# 이음마을의 건물을 만들어요. 실행: python3 tools/make_town.py <기존 테크스토리 assets 폴더> (make_world.py 보다 먼저)
import sys, os, glob, json, math
import numpy as np
from PIL import Image
from rig import *
SRC = sys.argv[1].rstrip('/') + '/fast-'
DST = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../assets/')
INK = col('1b1220')[0]
STONE, WALL, WOOD, DARK = '3a3442 5a5262 81788a a89fae cdc6cf', '8a6a5a b8926e dcbb8c f2dcb0 fff0d2', '2b1a22 4d2c22 7a4a28 a86f34 cf9a4c', '14101c 221a2c 30263c 40344c'
IRON, BRASS = '232a3e 3c4560 5f6d8a 8c9bb6 c4d0e0', '4a2414 7a4218 b0701e e2a23c ffe08a'
sprites, meta = [], {}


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


RED, BLUE, TEAL, MOSS = '4a1622 7a2430 a8383a d05a48 f08a62', '1a2440 2a3c66 3c5a90 5a82b8 8cb4de', '133a40 1e5a5c 2f807a 52a898 8fd4b4', '2a3320 44542a 647a34 8ea444 bccb66'


def cottage(name, w, roof, side=1, cog=False):
    a = Art(w + 60, 150); h = w / 2; a.stones(a.rect(-h, 0, h, 11)); a.plaster(a.rect(-h + 2, 11, h - 2, 56), -h, h, 56)
    for x in (-h + 3, h - 3, -side * h * .12): a.beam(x, 10, x, 56)
    a.beam(-h, 33, h, 33, 3); a.beam(side * (h - 6), 12, side * h * .3, 32, 3); a.chimney(-side * h * .55, 60, 116); a.roof(-h - 9, h + 9, 54, 42, roof)
    a.gable(side * h * .42, 56, w * .46, 34, roof); a.window(side * h * .42, 62, 10, 11); a.window(side * h * .45, 15, 16, 15); a.door(-side * h * .5)
    if cog: a.cog(side * h * .42, 100, 10, 8)
    a.barrel(-side * (h + 9)); a.flowers(side * h * .05, side * h * .95) if side > 0 else a.flowers(-h * .95, -h * .05); a.add(name)


cottage('houseA', 118, RED); cottage('houseB', 104, BLUE, -1, True); cottage('houseC', 96, MOSS)
# 헌터 회관: 가운데가 높은 이층 건물
a = Art(250, 214); a.stones(a.rect(-94, 0, 94, 14)); a.plaster(a.rect(-90, 14, 90, 66), -90, 90, 66)
for x in (-88, -46, 46, 88): a.beam(x, 13, x, 66)
a.beam(-90, 40, 90, 40, 3); a.beam(-84, 16, -50, 38, 3); a.beam(84, 16, 50, 38, 3); a.roof(-102, 102, 64, 40, TEAL, 12)
a.plaster(a.rect(-40, 14, 40, 122), -40, 40, 122); a.stones(a.rect(-42, 0, 42, 14)); a.beam(-39, 13, -39, 122); a.beam(39, 13, 39, 122); a.beam(-40, 68, 40, 68, 4); a.gable(0, 122, 92, 52, TEAL)
a.door(0, 28, 46); a.cog(0, 140, 15, 10); a.window(-20, 82, 15, 20); a.window(20, 82, 15, 20); a.window(-67, 20, 17, 15); a.window(67, 20, 17, 15)
for x in (-67, 67): a.solid(a.rect(x - 9, 43, x + 9, 62) & ~((abs(a.u - x) < (47 - a.v) * 1.3)), .55 - (a.u - x) / 26, '5a1428 9c2136 d8403f ff7d5c'); a.paint(np.hypot(a.u - x, a.v - 54) < 4, col('ffd23e')[0]); a.paint(np.hypot(a.u - x, a.v - 54) < 1.8, col('9c2136')[0])
a.beam(0, 176, 0, 200, 3); a.solid(a.rect(1, 186, 24, 199) & (a.v > 186 + (a.u - 8) * .25), .6 + np.sin(a.u * .5) * .2, '0f3a52 1f86a8 46c4dc a8f4ff'); a.barrel(-104); a.crate(106); a.add('hall')
# 대장간: 앞이 트인 작업장과 큰 굴뚝, 화덕과 모루
a = Art(236, 200); a.fill(a.rect(-84, 0, 84, 66), .2 + a.v / 200 + a.grain * .05, DARK); a.stones(a.rect(-94, 0, -78, 68)); a.stones(a.rect(26, 0, 94, 68)); a.chimney(58, 60, 170, 34); a.paint(a.rect(38, 14, 80, 40) & (np.hypot((a.u - 59) / 21, np.maximum(0, a.v - 24) / 16) < 1), col('0d0912')[0])
a.fill(a.rect(38, 8, 80, 15), .5 + a.grain * .3, IRON); a.roof(-104, 104, 66, 34, '2a2024 4a3230 704438 98644a c48c60', 10); a.beam(-78, 0, -78, 68, 5); a.beam(20, 0, 20, 68, 5); a.beam(-78, 60, 22, 60, 4); a.cog(-28, 84, 19, 10)
for i, x in enumerate((-66, -56, -46)): a.beam(x, 34, x, 56, 2); a.solid(a.rect(x - 4, 28, x + 4, 36), .7 - i * .1, IRON)
a.solid(a.rect(-24, 0, -8, 13), .5 - (a.u + 16) / 30, WOOD); a.solid(a.rect(-30, 13, -2, 22) & (a.v > 15 + np.maximum(0, abs(a.u + 14) - 9) * .6), .75 - (22 - a.v) / 20, IRON); a.barrel(-94, 20, 15); a.crate(104, 17); a.crate(100, 12); a.add('smithy')
# 코어 탑: 다섯 조각이 꽂힐 둥근 고리
a = Art(150, 268); w = 27 + np.maximum(0, 30 - a.v) * .5 + (a.v < 176) * 2; a.stones((abs(a.u) < w) & (a.v < 168) & (a.v > 0)); 
for y in (30, 96, 162): a.solid((abs(a.u) < 34 - (y > 40) * 1) & (abs(a.v - y) < 4), .75 - a.u / 120 - (y - a.v) * .03, BRASS)
a.door(0, 24, 40); a.window(0, 56, 12, 22); a.window(0, 118, 12, 22); a.cog(-31, 74, 13, 9); a.cog(-33, 97, 9, 8)
for d in (-1, 1): a.beam(d * 22, 164, d * 34, 190, 5)
d = np.hypot(a.u, a.v - 216); an = np.arctan2(a.v - 216, a.u); a.solid((d < 46) & (d > 36), .55 - a.u / 150 + (a.v - 216) / 160 + ((an * 5 / 2 / np.pi * 4) % 1 < .12) * -.3, BRASS)
for i in range(5): q = math.pi / 2 + i * 2 * math.pi / 5; a.solid(np.hypot(a.u - math.cos(q) * 41, a.v - 216 - math.sin(q) * 41) < 8, .5, IRON); a.paint(np.hypot(a.u - math.cos(q) * 41, a.v - 216 - math.sin(q) * 41) < 5.4, col('14101c')[0])
a.add('tower')
# 언덕의 큰 풍차 (날개는 게임에서 돌려요)
a = Art(150, 196); w = 27 + (150 - a.v) * .16; a.plaster((abs(a.u) < w) & (a.v > 16) & (a.v < 140), -44, 44, 140); a.stones((abs(a.u) < w + 2) & (a.v < 18) & (a.v > 0))
for y, r in ((56, 41), (100, 34)): a.beam(-r, y, r, y, 5)
for d in (-1, 1): a.beam(d * 42, 18, d * 29, 138, 4); a.beam(d * 36, 58, d * 8, 98, 3)
q = (a.v - 138) / 46; a.solid((q > 0) & (abs(a.u) < 38 * np.sqrt(np.clip(1 - q * q, 0, 1))), .5 - a.u / 90 + q * .2 - ((a.u + 100) % 11 < 1) * .2, BRASS); a.solid((abs(a.u) < 40) & (abs(a.v - 139) < 4), .7 - a.u / 100, WOOD)
a.door(0, 24, 40); a.window(0, 66, 14, 18); a.window(0, 108, 12, 14); a.cog(50, 30, 20, 11); a.cog(44, 62, 13, 9); a.barrel(-56); a.crate(-68, 13); a.flowers(-44, -16); a.add('windmill')
a = Art(46, 62); a.lamp(-6); a.add('lamp')
a = Art(74, 60)   # 우물
a.beam(-22, 18, -22, 46); a.beam(22, 18, 22, 46); a.roof(-32, 32, 42, 14, RED, 8); a.beam(-20, 36, 20, 36, 3); a.beam(3, 24, 3, 36, 1.6); a.solid(a.rect(-3, 20, 8, 28), .5, WOOD); a.stones(a.rect(-27, 0, 27, 18)); a.solid(a.rect(-30, 17, 30, 21), .8 - a.u / 90, STONE); a.add('well')
a = Art(84, 32); [a.solid(a.rect(x - 3.5, 0, x + 3.5, 26) & (a.v < 27 - abs(a.u - x)), .6 - (a.u - x) / 12 - (a.v % 9 < 1) * .1, WOOD) for x in range(-36, 40, 12)]; a.beam(-41, 16, 41, 16, 3); a.flowers(-40, 40); a.add('fence')
a = Art(120, 150)   # 마을 문
for x in (-44, 44): a.stones(a.rect(x - 12, 0, x + 12, 96), x); a.solid(a.rect(x - 15, 95, x + 15, 102), .8, STONE); a.solid(a.rect(x - 4, 102, x + 4, 114), .7 - (a.u - x) / 12, WOOD)
a.beam(-52, 116, 52, 116, 8); a.cog(0, 118, 15, 10); a.add('arch')
a = Art(44, 30); a.barrel(-10); a.crate(10); a.add('stuff')
# ── 구름 협곡 ──
a = Art(104, 236)   # 통신탑: 철골 뼈대와 접시 안테나
W1 = lambda v: 24 - v * .098
for d in (-1, 1): a.beam(d * 24, 0, d * 6, 184, 5)
for i in range(6):
    y0, y1 = i * 30 + 4, i * 30 + 34
    for d in (-1, 1): a.beam(d * W1(y0), y0, -d * W1(y1), y1, 2.6)
    a.beam(-W1(y1), y1, W1(y1), y1, 3)
m = a.rect(-60, 0, 60, 190); q = m & (a.a[..., 3] > 0) & (a.a[..., :3].sum(2) > 110); g0 = a.a[..., :3].mean(2) / 190; a.paint(q, ramp(np.clip(g0, 0, .99), IRON, .4)); a.paint(q & (np.floor(a.v / 30) % 2 < 1), ramp(np.clip(g0, 0, .99), '4a1622 7a2430 a8383a d05a48 f08a62', .4))
a.solid(a.rect(-1.6, 184, 1.6, 226), .7, IRON); a.solid(np.hypot(a.u, a.v - 227) < 4, .8, '5230a8 8a5ce0 cda8ff ffffff')
for x, y, r in ((-20, 150, 17), (22, 118, 13)): d = np.hypot(a.u - x, a.v - y); a.solid(d < r, .9 - d / r * .4 - (a.u - x) / r * .2, '4b5c80 7189ab a3b7cf cfdcea ffffff'); a.fill(d < r * .3, .5, IRON); a.beam(x, y, x + (4 if x > 0 else -4), y + 6, 2)
a.solid(a.rect(-34, 0, -10, 30), .6 - (a.u + 22) / 60, '26305c 3c4c88 6a80c0 9ab0e0'); a.fill(a.rect(-31, 15, -13, 27), .3 + a.v / 60, '0f3a52 1f86a8 46c4dc a8f4ff'); a.beam(-36, 31, -8, 31, 3); a.add('radio')
a = Art(210, 122)   # 유리 온실
m = (abs(a.u) < 90) & (a.v < 62 + np.sqrt(np.clip(1 - (a.u / 90) ** 2, 0, 1)) * 44) & (a.v > 0); a.solid(m, .16 + (a.v / 190) - (a.u / 420) + ((a.u + a.v * .6) % 46 < 9) * .22, '2a7a7a 48a898 7cccb0 b4ecd0 ecfff4', .6); inn = m & (a.v < 40)
for x in range(-80, 90, 16): a.paint(m & (np.hypot((a.u - x) / 9, (a.v - 24 - (x % 5) * 2) / 15) < 1), ramp(np.clip(.6 - (a.u - x) / 26 + np.sin(a.u * 1.3 + a.v) * .14, 0, .99), '1f6a4a 2f8f50 58b858 9ce070', .5))
for x in (-90, -45, 0, 45, 90): a.fill(m & (abs(a.u - x * np.sqrt(np.clip(1 - (np.maximum(0, a.v - 62) / 44) ** 2, 0, 1))) < 1.7), .8, '3c4c5c 77859f cfdcea f4fbff')
for y in (62, 84): a.fill(m & (abs(a.v - y) < 1.5), .8, '3c4c5c 77859f cfdcea f4fbff')
a.stones(a.rect(-93, 0, 93, 12)); a.door(0, 24, 42, False); a.barrel(-98); a.add('green')
a = Art(120, 84)   # 천막
q = a.v / 70; m = (abs(a.u) < (1 - q) * 50 + 3) & (a.v > 0) & (a.v < 70); a.solid(m, .62 - a.u / 140 + (np.floor((a.u + 100) / 11) % 2) * .16, '4a1622 9c3a30 d86a48 f0a868 ffe0b0', .5); a.fill((abs(a.u) < (1 - a.v / 52) * 17) & (a.v < 52) & (a.v > 0), .2, DARK); a.beam(0, 60, 0, 78, 3); a.crate(52, 15); a.barrel(-52); a.add('tent')
a = Art(64, 196)   # 현수교의 주탑
for d in (-1, 1): a.stones((abs(a.u - d * (17 - a.v * .025)) < 7) & (a.v < 176) & (a.v > 0), d * 3)
for y in (34, 96, 150): a.solid(a.rect(-24, y, 24, y + 9), .72 - a.u / 90, BRASS)
a.solid(a.rect(-20, 174, 20, 184), .8 - a.u / 90, IRON); a.cog(0, 184, 9, 8); a.add('pylon')

# ── 등대 도시 ── 네온은 불이 돌아온 뒤 게임에서 켜요 (glow: [x, y, 너비, 높이, 색])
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
BOWL, BOLT, NOTE, WAVE, BOX = '..#.. .#.#. ##### ##### .###.', '..##. .##.. ##### ..##. .##..', '..### ..#.# ..#.. ###.. ###..', '#...# .#.#. ..#.. .#.#. #...#', '##### #.#.# ##### #...# #####'
def shop(name, w, h, c, d, sg, side=1):
    a = City(w + 40, h + 60); q = w / 2; a.wall(-q, q, 0, h); a.slab(-q - 4, q + 4, h, 7); a.slab(-q - 3, q + 3, 52, 5); a.gate(-side * q * .52, 24, 38); a.pane(side * q * .34, 14, w * .42, 26)
    y = 60
    while y < h - 24: [a.pane(x, y + 4, 13, 14) for x in np.linspace(-q + 16, q - 16, max(2, int(w / 32))) if not (abs(x - side * q * .45) < 26 and sg and y > h - 62)]; y += 27
    a.solid(a.rect(-q - 3, 41, q + 3, 52) & (a.v > 44 + (np.floor((a.u + 200) / 7) % 2) * -2), .5 + (np.floor((a.u + 200) / 7) % 2) * .3, '3a1440 7a2a72 c04a9c ff9ad0' if c == 'p' else '123a52 1f6a86 3aa8c0 a0f0f4', .4)
    if sg: a.sign(side * q * .45, h - 44, 36, 34, c, sg)
    a.pipe(-side * (q - 7), h + 6, -side * (q - 7), h + 34, 3); a.solid(a.rect(side * q * .4 - 14, h + 7, side * q * .4 + 14, h + 20), .6 - (a.v % 4 < 1) * .3, SLAB); a.tube(-q + 3, 56.5, w - 6, 2, d); sprites.append((name, a))
shop('shopA', 130, 128, 'p', 'c', BOWL); shop('shopB', 112, 160, 'c', 'p', NOTE, -1); shop('shopC', 146, 104, 'y', 'g', BOLT)
a = City(540, 200)   # 옥상으로 이어지는 큰 건물
a.wall(-248, 248, 0, 198)
for y in (56, 104, 150): a.slab(-251, 251, y, 5); [a.pane(x, y + 12, 22, 20) for x in range(-216, 230, 48) if y > 56 or abs(x) > 30]
for x in (-246, -96, 96, 246): a.solid(a.rect(x - 5, 0, x + 5, 198), .66 - (a.u - x) / 16, SLAB)
a.gate(0, 46, 44); a.sign(0, 58, 60, 40, 'c', WAVE); [a.pane(x, 14, 44, 28) for x in (-172, 172)]; [a.tube(x, 50, 118, 2, 'p') for x in (-230, 112)]; sprites.append(('hq', a))
a = City(130, 270); w = lambda v: 31 - v * .07   # 꺼진 등대
a.solid((abs(a.u) < w(a.v)) & (a.v < 186) & (a.v > 0), .64 - a.u / 76 - np.where((a.v % 12 < 1), .16, 0), PLATE, .5)
for y in (30, 82, 134): a.solid((abs(a.u) < w(a.v)) & (a.v > y) & (a.v < y + 24), .6 - a.u / 70, '3a1240 74205e b83a80 f070ac', .5)
a.solid(a.rect(-38, 0, 38, 12), .7 - a.u / 100, SLAB); a.gate(0, 20, 34); [a.pane(0, y, 9, 13) for y in (62, 114, 164)]; a.slab(-32, 32, 186, 8)
for x in range(-28, 30, 8): a.pipe(x, 194, x, 206, 2)
a.pipe(-30, 206, 30, 206, 2); a.solid(a.rect(-17, 194, 17, 226), .25 + a.v / 700, '15183a 212a58 33457e 7a9ac8'); [a.pipe(x, 194, x, 226, 2.4) for x in (-17, 0, 17)]; a.solid((a.v > 226) & (a.v < 244) & (abs(a.u) < 23 - (a.v - 226) * 1.05), .7 - a.u / 60 - (a.v - 226) / 60, '3a1240 74205e b83a80 f070ac'); a.pipe(0, 243, 0, 262, 2); sprites.append(('light', a))
a = City(230, 140)   # 배달 센터
a.wall(-100, 100, 0, 84, SLAB); a.slab(-106, 106, 84, 8); a.solid(a.rect(-84, 0, 14, 60), .3, NIGHT); m = a.rect(-80, 0, 10, 58); a.fill(m, .2 + a.v / 200, NIGHT); [a.solid(a.rect(-80, 58 - i * 5 - 5, 10, 58 - i * 5), .8 - i * .06, PLATE) for i in range(3)]
for x, y, z in ((-66, 0, 20), (-44, 0, 16), (-64, 20, 15), (-24, 0, 18), (-6, 0, 13)): a.solid(a.rect(x - z / 2, y, x + z / 2, y + z), .72 - (a.u - x) / z * .4, WOOD); a.fill(a.rect(x - 1.5, y, x + 1.5, y + z), .9, '4fe8ff' + ' b8f8ff')
a.gate(44, 24, 40); a.pane(80, 18, 20, 24); a.sign(0, 92, 74, 38, 'o', BOX); a.tube(-98, 87, 196, 2, 'c'); a.crate(112, 0) if 0 else None; sprites.append(('depot', a))
a = City(44, 96); a.pipe(0, 0, 0, 84, 4); a.solid(a.rect(-7, 0, 7, 6), .6, PLATE); a.pipe(-1, 82, 17, 82, 3); a.solid(a.rect(5, 74, 19, 80), .7, SLAB); a.lit.append([6, 74, 12, 3]); a.tube(-1, 30, 2, 26, 'p'); sprites.append(('nlamp', a))
a = City(42, 56); a.solid(a.rect(-15, 0, 15, 46), .62 - a.u / 60, '123a52 1f6a86 3aa8c0 a0f0f4'); a.pane(-3, 14, 16, 26); [a.paint(a.rect(-10 + i * 5, 17 + j * 8, -7 + i * 5, 22 + j * 8), col(['ff5ac8', 'ffd23e', '7cf08a'][(i + j) % 3])[0]) for i in range(3) for j in range(3)]; a.tube(-12, 42, 24, 2, 'y'); a.lit.clear(); a.paint(a.rect(8, 24, 12, 30), INK); sprites.append(('vend', a))
a = City(130, 100)   # 전차 정류장
[a.pipe(x, 0, x, 72, 4) for x in (-48, 48)]; a.solid((a.v > 72) & (a.v < 82 + (a.u + 58) * .06) & (abs(a.u) < 60), .8 - a.u / 200, PLATE); a.tube(-54, 68, 108, 2, 'c'); a.solid(a.rect(-34, 12, 20, 16), .7, SLAB); [a.pipe(x, 0, x, 12, 3) for x in (-28, 14)]; a.sign(34, 30, 24, 24, 'y', BOLT); sprites.append(('stop', a))
a = City(60, 170)   # 신호 기둥: 배달한 전지를 꽂으면 켜져요
a.solid(a.rect(-20, 0, 20, 22), .6 - a.u / 90, SLAB); a.solid(a.rect(-8, 5, 8, 18), .1, NIGHT); a.pipe(0, 22, 0, 140, 7); [a.pipe(-15 + i * 3, 50 + i * 28, 15 - i * 3, 50 + i * 28, 3) for i in range(4)]; d = np.hypot(a.u, a.v - 148); a.solid((d < 15) & (d > 9), .55 - a.u / 40, PLATE); [a.tube(-6, 30 + i * 8, 12, 3, 'g') for i in range(3)]; sprites.append(('post', a))

tw = 640; x = y = rh = 0; pos = []
for n, s in sprites:
    if x + s.w > tw: x = 0; y += rh; rh = 0
    pos.append((n, s, x, y)); x += s.w; rh = max(rh, s.h)
A = np.zeros((y + rh, tw, 4), np.uint8)
for n, s, x, y in pos: A[y:y + s.h, x:x + s.w] = s.a; meta[n] = dict(r=[x, y, s.w, s.h], lit=[[round(v, 1) for v in q] for q in s.lit], **(dict(glow=s.glow) if getattr(s, 'glow', None) else {}))
Image.fromarray(A).save(DST + 'town.png')

json.dump(dict(art=meta), open(DST + 'town.json', 'w')); print(A.shape)
