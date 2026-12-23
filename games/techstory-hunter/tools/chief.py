# 헌터 단장 서윤: 기존 테크스토리의 제복 인물 도트를 바탕으로, 머리 모양·머리색·모자·제복 색·표정을 코드로 새로 찍어요.
# 모자는 등대지기 해길(tools/src/keeper.webp)의 모자를 단장 모자로 고쳐 써요.
import os, sys, glob
import numpy as np
from PIL import Image, ImageDraw
HERE = os.path.dirname(os.path.abspath(__file__)); Q = 5.12   # 원본 도트 한 칸의 크기
hx = lambda s: np.array([[int(c[i:i + 2], 16) for i in (0, 2, 4)] for c in s.split()], float)
HAIR = hx('241f3a 4a4a78 7f84b2 a9b1d6 cbd3eb f0f4fd'); COAT = hx('06120f 0c2c22 14493a 1f6a50 3a9270 7cc8a0'); GOLD = hx('3a1c10 8a5018 d89a2c f8d060 fff4b4')
lum = lambda c: c[..., :3] @ np.array([.3, .59, .11]) / 255


def ramp(v, pal, at=None):   # 밝기를 새 색으로 옮겨요
    at = np.linspace(0, 1, len(pal)) if at is None else at; return np.stack([np.interp(v, at, pal[:, i]) for i in range(3)], -1)


def poly(shape, pts): m = Image.new('L', shape[::-1]); ImageDraw.Draw(m).polygon([(x / Q, y / Q) for x, y in pts], fill=255); return np.asarray(m) > 0


def grid(im):   # 원본을 도트 한 칸에 한 색으로 되돌려요
    a = np.asarray(im).astype(float); h, w = int(im.height / Q), int(im.width / Q); o = np.zeros((h, w, 4)); c = lambda i, n: np.clip([int((i + .5) * Q) + d for d in (-1, 0, 1)], 0, n - 1)
    for y in range(h):
        for x in range(w): o[y, x] = np.median(a[np.ix_(c(y, im.height), c(x, im.width))].reshape(9, 4), axis=0)
    return o


def cap(w):   # 해길의 모자를 짙은 초록 단장 모자로
    im = Image.open(os.path.join(HERE, 'src/keeper.webp')).convert('RGBA').crop((188, 71, 640, 330)); m = Image.new('L', im.size); ImageDraw.Draw(m).polygon([(0, 0), (452, 0), (452, 238), (398, 222), (376, 207), (240, 206), (130, 210), (96, 224), (46, 254), (0, 236)], fill=255)
    a = np.asarray(im).astype(float).copy(); a[..., 3] *= np.asarray(m) > 0; k = round(w / Q); o = np.asarray(Image.fromarray(a.astype(np.uint8)).resize((k, round(k * a.shape[0] / a.shape[1])), Image.BOX)).astype(float); o[..., 3] = np.where(o[..., 3] > 128, 255, 0)
    r, g, b = o[..., 0], o[..., 1], o[..., 2]; L = lum(o); cloth = (r > b + 6) & (L > .42) & (r - b < 75); o[cloth, :3] = ramp((L[cloth] - .42) / .5, COAT[1:5] * .86); dark = (b >= r - 6) & (L < .42); o[dark, :3] = o[dark, :3] * [.8, .72, .9]
    cy, cx = round(98 / 452 * k), round(302 / 452 * k); y, x = np.mgrid[0:o.shape[0], 0:k]; d = np.hypot(x - cx, y - cy); an = np.arctan2(y - cy, x - cx)   # 닻 대신 금빛 톱니 휘장
    face = d < 8.2; o[face, :3] = (22, 18, 36); gear = d < np.where(np.cos(an * 8) > .1, 6.6, 5.2); o[gear, :3] = ramp(np.clip(.62 - ((x - cx) + (y - cy)) / 22, 0, 1), GOLD)[gear]; o[d < 2.9, :3] = (14, 60, 44); o[d < 2.1, :3] = (60, 210, 150); o[(abs(x - cx + 1) < .6) & (abs(y - cy + 1) < .6), :3] = (225, 255, 240)
    o[(d > 6) & (d < 12.5) & (y < cy - 2) & (r > b + 6) & ~cloth, :3] = (22, 18, 36)
    a = np.pad(o[..., 3] > 0, 1); rim = (o[..., 3] > 0) & ~(a[:-2, 1:-1] & a[2:, 1:-1] & a[1:-1, :-2] & a[1:-1, 2:]) & (y < o.shape[0] * .8); o[rim, :3] = (8, 26, 22); return o[:, ::-1]


def make(src, bust=True, full=False):   # full이면 발끝까지, bust가 아니면 머리만
    im = grid(Image.open(glob.glob(src + '13a2ca8c*')[0]).convert('RGBA')); S = im.shape[:2]; yy, xx = np.mgrid[0:S[0], 0:S[1]] * Q + Q / 2; r, g, b = im[..., 0], im[..., 1], im[..., 2]; L = lum(im)
    white = (im[..., :3].min(-1) > 243) & ~((xx > 320) & (xx < 400) & (yy > 390) & (yy < 470)) & ~((yy > 262) & (yy < 340) & (xx > 235) & (xx < 480)); im[white, 3] = 0
    hairy = (g - b > 34) & (r - b > 60)
    strap = poly(S, [(470, 120), (500, 120), (545, 205), (545, 272), (505, 272), (505, 210)]); im[strap, :3] = ramp(np.clip(L[strap] * 1.3 + .12, 0, .62), HAIR); hairy &= ~strap
    head = poly(S, [(225, 25), (205, 110), (190, 160), (171, 178), (171, 258), (214, 264), (221, 330), (262, 394), (430, 394), (508, 372), (512, 345), (546, 338), (546, 264), (534, 200), (522, 120), (500, 40), (430, 15)]); body = (yy > 372) & (xx > 224) & (xx < 528) & ~head
    if full: body = (yy > 372) & ~head & poly(S, [(262, 372), (262, 455), (236, 520), (196, 532), (158, 566), (134, 600), (126, 640), (168, 668), (206, 696), (148, 790), (214, 890), (234, 815), (290, 820), (236, 940), (236, 989), (495, 989), (490, 820), (520, 892), (636, 800), (626, 745), (672, 690), (644, 640), (636, 574), (560, 578), (556, 540), (524, 520), (500, 470), (504, 400), (440, 372)])
    tail = (xx > 536) & (yy > 60) & ~head & (yy < 720)
    if full: tail &= ~body
    tail &= ~poly(S, [(678, 330), (765, 330), (765, 510), (744, 500), (736, 466), (704, 424), (674, 388)])   # 따로 삐친 가는 가닥
    navy = (body | head & (yy > 372)) & ~hairy & (b > r + 8) & (L < .5); out = im.copy(); hm = hairy & (head | tail); out[hm, :3] = ramp(L[hm], HAIR, [.0, .28, .56, .72, .86, 1.]); pale = (g - b > 7) & (L > .84) & (((yy < 250) & head) | tail | head & (xx > 468) & (xx < 506)); out[pale, :3] = HAIR[5]; edge = (r > b + 8) & (L < .62) & ~hm & ~pale & ((((yy < 250) & head) & (L < .42)) | tail | (head & (yy > 258) & ((xx < 232) | (xx > 470)) & (xx < 506)) | (head & (yy > 345) & ((xx < 262) | (xx > 452)))) | (head & (yy > 340) & (r > b + 70) & (L < .72) & ((xx < 275) | (xx > 440))); out[edge, :3] = ramp(L[edge] * 1.3, HAIR[:4]); n2 = navy; out[n2, :3] = ramp(np.clip(L[n2] * 2.3, 0, 1), COAT)
    o = np.zeros((S[0] + 20, S[1] + 20, 4)); OY, OX = 14, 10   # 넉넉한 도화지
    def put(a, m, dx=0, dy=0, dark=1.):
        y, x = np.nonzero(m & (a[..., 3] > 128)); Y, X = y + OY + dy, x + OX + dx; k = (Y >= 0) & (Y < o.shape[0]) & (X >= 0) & (X < o.shape[1]); o[Y[k], X[k]] = a[y[k], x[k]] * [dark, dark, dark, 1]
    t = tail & (yy > 176 + np.maximum(0, xx - 640) * .6) & (yy < (720 if bust else 556 - 44 * abs(np.sin(xx / 21)))) & ~((b > r + 8) & (L < .4)); n = 20 if bust else 34; put(out, t, round((-108 - n) / Q)); f = out[:, ::-1]; put(f, t[:, ::-1], round((70 + n) / Q))
    behind = o[..., 3].copy()
    if full:   # 스패너 대신 든 지휘검
        def stripe(x0, y0, x1, y1, w, pal):
            Y, X = np.mgrid[0:o.shape[0], 0:o.shape[1]]; dx, dy = x1 - x0, y1 - y0; l = np.hypot(dx, dy); t = ((X - x0) * dx + (Y - y0) * dy) / l; u = ((X - x0) * -dy + (Y - y0) * dx) / l; ww = w * np.clip((l - t) / 6, 0, 1) if len(pal) > 2 else w
            m = (t >= 0) & (t <= l) & (abs(u) <= ww + 1); o[m] = [20, 16, 34, 255]; m = (t >= 0) & (t <= l) & (abs(u) <= ww); o[m, :3] = np.where((u < 0)[m][:, None], pal[0], pal[1])
        stripe(38, 130, 27, 86, 2.6, ((246, 250, 255), (150, 164, 196), 0)); stripe(29, 131, 46, 127, 1.7, ((255, 224, 120), (196, 126, 40)))
    if bust: put(out, body)
    # 표정: 웃는 입을 다문 입으로, 볼의 붉은 기운은 옅게, 눈썹은 또렷하게
    skin = np.median(im[(yy > 335) & (yy < 385) & (xx > 320) & (xx < 350)], axis=0)[:3]; blush = head & (yy > 328) & (yy < 368) & (r > 225) & (g < 205) & (g > 110) & (b > 110); out[blush, :3] = out[blush, :3] * .3 + skin * .7
    box = lambda x0, y0, x1, y1: (xx > x0) & (xx < x1) & (yy > y0) & (yy < y1); out[box(306, 342, 372, 368), :3] = skin
    cell = lambda x, y, c: out.__setitem__((int(y), int(x), slice(0, 3)), hx(c)[0])
    for i in range(6): cell(63 + i, 69, '7c3038' if i in (0, 5) else '5e2030')
    for i in range(3): cell(64.5 + i, 71, 'ee9a92')
    for q in (((49, 48), (52, 49), (55, 50), (57, 51)), ((84, 47), (80, 48.4), (76, 49.8), (73, 51))):   # 안쪽으로 내려온 눈썹
        for (x0, y0), (x1, y1) in zip(q, q[1:]):
            for t in np.linspace(0, 1, 8): [cell(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + d, '35315c') for d in (0, 1)]
    o[..., 3] *= bust; put(out, head); c = cap(426); y, x = np.nonzero(c[..., 3]); o[y + OY - 3, x + OX + 27] = c[y, x]; front = o[..., 3] > 0; o[..., 3] = np.maximum(o[..., 3], behind)
    for x in range(c.shape[1]):   # 모자 위로 비어져 나온 머리카락을 지워요
        q = np.nonzero(c[:, x, 3])[0]
        if len(q): o[:q[0] + OY - 3, x + OX + 27, 3] = 0
    y, x = np.nonzero(o[..., 3])[0].min(), np.nonzero(o[..., 3])[1]; o = o[y:, x.min():x.max() + 1]; front = front[y:, x.min():x.max() + 1][:, ::-1]
    if bust and not full: o = o[:round(o.shape[1] * 77 / 76)]
    im = Image.fromarray(o[:, ::-1].astype(np.uint8)); im = im.resize((im.width * 6, im.height * 6), 0); return im if bust else (im, Image.fromarray(np.uint8(front) * 255).resize(im.size, 0))   # 다른 인물처럼 오른쪽을 봐요



def whole(src):   # 전신 그림과 턱 높이, 발끝 높이, 몸 가운데
    im = make(src, True, True); return im, 82 * 6, im.getbbox()[3], round(im.width * .5)


if __name__ == '__main__':
    make(sys.argv[2]).save(sys.argv[1])
