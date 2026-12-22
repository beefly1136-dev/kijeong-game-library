# 숲의 여우를 도트로 그려요: assets/fox.png (칸 72×56, 가로로 걷기 6장, 세로로 보통 어미, 별무늬 어미, 별무늬 새끼, 보통 새끼)
# 네 배 크기로 덩어리를 그린 다음 줄이고, 정해 둔 색으로 맞추고, 어두운 테두리를 둘러요.
import os, numpy as np
from PIL import Image
OUT = os.path.join(os.path.dirname(__file__), '..', 'assets', 'fox.png'); W, H, K = 72, 56, 4
hx = lambda s: [np.array([int(c[i:i + 2], 16) for i in (0, 2, 4)], float) for c in s.split()]
FUR = {'red': hx('7a2f16 b4501c e07c2a ffa94c ffd08a'), 'star': hx('28305e 3c4a92 5a70c4 86a0ea b8ccff')}; WHITE = hx('9c8fa8 cfc4d8 efe8f4 ffffff ffffff'); DARK = hx('1b1220 2c1c2c 43303c 5e4650 7a606a'); INK = np.array([27, 18, 32.])
yy, xx = np.mgrid[0:H * K, 0:W * K] / K


def blob(L, x0, y0, x1, y1, r0, r1, pal, lift=0):   # 굵기가 달라지는 막대 모양 덩어리. 위쪽이 밝아요
    dx, dy = x1 - x0, y1 - y0; t = np.clip(((xx - x0) * dx + (yy - y0) * dy) / max(dx * dx + dy * dy, 1e-6), 0, 1); r = r0 + (r1 - r0) * t; u, v = xx - x0 - dx * t, yy - y0 - dy * t; d = np.hypot(u, v) / r
    lit = np.clip(.52 - (u * .25 + v * .75) / r * .42 + lift, 0, .999); L.append((d < 1, lit, pal))


def tri(L, p, pal, lift=0):
    s = [(q[0] - o[0]) * (yy - o[1]) - (q[1] - o[1]) * (xx - o[0]) for o, q in zip(p, p[1:] + p[:1])]; m = (s[0] > 0) & (s[1] > 0) & (s[2] > 0) | (s[0] < 0) & (s[1] < 0) & (s[2] < 0); L.append((m, np.full(xx.shape, .5 + lift), pal))


def fox(kind, baby, i):
    f = FUR[kind]; a = i / 6 * 2 * np.pi; z = .62 if baby else 1; hd = 1.32 if baby else 1; bob = -abs(np.sin(a)) * 1.2; L = []; gx, gy = 34, 50; X = lambda v: gx + v * z; Y = lambda v: gy + v * z + bob * z
    for k, (x, s) in enumerate([(-9, 1), (9, -1), (-6, -1), (12, 1)]):   # 다리: 뒤쪽 둘은 어둡게
        q = np.sin(a) * 5 * s; up = max(0, np.cos(a) * s) * 2.4; pal = f; blob(L, X(x), Y(-14), X(x + q * .5), gy - 7 * z, 3.4 * z, 2.2 * z, pal, -.24 if k < 2 else -.04); blob(L, X(x + q * .5), gy - 7 * z, X(x + q + 1), gy - (2 + up) * z, 2.2 * z, 2 * z, DARK, -.05 if k < 2 else .12)
    w = np.sin(a + 1) * 2.5; blob(L, X(-13), Y(-17), X(-22), Y(-22 + w), 3.6 * z, 6.2 * z, f); blob(L, X(-22), Y(-22 + w), X(-29), Y(-29 + w * 1.5), 6.2 * z, 3.6 * z, f, .06); blob(L, X(-28), Y(-27.5 + w * 1.4), X(-32), Y(-33 + w * 1.7), 4.2 * z, 1.2 * z, WHITE)
    blob(L, X(-10), Y(-16), X(9), Y(-17), 7.6 * z, 7.2 * z, f); blob(L, X(-6), Y(-11), X(8), Y(-12), 3 * z, 3.4 * z, WHITE, -.12); blob(L, X(10), Y(-18), X(15), Y(-26), 6.4 * z, 5 * z, f); blob(L, X(14.5), Y(-15), X(17.5), Y(-22), 3.4 * z, 3.4 * z, WHITE)
    hx_, hy = X(17), Y(-29); q = z * hd; P = lambda u, v: (hx_ + u * q, hy + v * q)
    tri(L, [P(-7, -4), P(-5.5, -16), P(-.5, -7)], f, -.2); tri(L, [P(-5.4, -6), P(-4.8, -12.5), P(-2, -7)], DARK, .1); blob(L, *P(0, 0), *P(2, 1), 8.2 * q, 7 * q, f); tri(L, [P(1, -6), P(5, -16), P(7.5, -4)], f, .05); tri(L, [P(3, -6.5), P(5, -12.6), P(6.2, -5.5)], DARK, .12)
    blob(L, *P(3, 4.2), *P(12, 4), 4 * q, 1.7 * q, WHITE); blob(L, *P(6, 0.6), *P(12, 2.6), 3.2 * q, 1.4 * q, f, .1); blob(L, *P(-3, 4), *P(1, 5.4), 2.6 * q, 2.6 * q, WHITE, -.05)
    rgb = np.zeros((H * K, W * K, 3)); on = np.zeros((H * K, W * K), bool)
    for m, l, pal in L: p = np.array(pal); rgb[m] = p[(l * 5).astype(int)][m]; on |= m
    a4 = on.reshape(H, K, W, K).mean((1, 3)); c = rgb.reshape(H, K, W, K, 3).sum((1, 3)) / np.maximum(on.reshape(H, K, W, K).sum((1, 3)), 1)[..., None]; al = np.array(f + WHITE + DARK); c = al[((c[:, :, None] - al) ** 2).sum(-1).argmin(-1)]; o = a4 > .45; img = np.zeros((H, W, 4), np.uint8); img[o, :3] = c[o]; img[o, 3] = 255
    def dot(x, y, k):
        x, y = int(round(x)), int(round(y))
        if 0 <= y < H and 0 <= x < W and o[y, x]: img[y, x] = (*k, 255)
    if kind == 'star':
        for u, v, r in ((-9, -19, 2), (-1, -17, 2), (6, -20, 1), (-22, -23 + w, 1), (-4, -13, 1)) if not baby else ((-8, -18, 1), (1, -17, 1), (-22, -23 + w, 1)):
            for q2 in range(-r, r + 1): dot(X(u) + q2, Y(v), (255, 224, 102)); dot(X(u), Y(v) + q2, (255, 224, 102))
            dot(X(u), Y(v), (255, 255, 240))
        x, y = P(1, -5); [dot(x + d, y, (255, 224, 102)) for d in (-1, 0, 1)]; [dot(x, y + d, (255, 224, 102)) for d in (-1, 1)]
    x, y = P(4.2, -.4); [dot(x + u, y + v, INK) for u in (0, 1) for v in ((0, 1, 2) if not baby else (0, 1))]; dot(x + 1, y, (255, 255, 255)); x, y = P(13, 3); [dot(x + u, y + v, INK) for u in (-1, 0) for v in (0, 1)]
    e = np.zeros_like(o); e[1:] |= o[:-1]; e[:-1] |= o[1:]; e[:, 1:] |= o[:, :-1]; e[:, :-1] |= o[:, 1:]; img[e & ~o] = (*INK.astype(int), 255); return img


out = np.zeros((H * 4, W * 6, 4), np.uint8)
for r, (k, b) in enumerate([('red', 0), ('star', 0), ('star', 1), ('red', 1)]):
    for i in range(6): out[r * H:r * H + H, i * W:i * W + W] = fox(k, b, i)
Image.fromarray(out).save(OUT)
