# 마을 사람 도트: 대화창 초상화와 같은 원본 전신 그림을 그대로 줄여서, 얼굴·머리·옷이 초상화와 똑같아요. 몸은 주인공에 맞춰 조금 짧게 눌러요.
import os, sys, glob, math
import numpy as np
from PIL import Image, ImageDraw
import chief
HERE = os.path.dirname(os.path.abspath(__file__))
# 모든 인물은 머리(정수리~턱) 32칸, 몸(턱~발끝) 35칸으로 고정해요. 모자를 쓰면 모자까지 36칸이에요
HEAD, HAT, BODY = 32, 36, 35
# 이름: (그림, 정수리나 모자 끝 높이, 턱 높이, 발끝 높이, 몸의 가운데 x, 머리 높이(칸), 몸의 가로 비율). 묶은 머리와 잎은 머리 높이에 넣지 않아요
WHO = dict(moru=('moru', 86, 484, 1095, 466, HEAD, .083), daon=('fc24b858', 43, 433, 949, 350, HAT, .09), narae=('ff113a81', 80, 362, 802, 408, HEAD, .11), keeper=('keeper', 73, 547, 1098, 442, HAT + 1, .083),
           sig=('sig', 130, 515, 1078, 412, HEAD, .083), bio=('bio', 125, 528, 1099, 452, HEAD, .083), baekhan=('baekhan', 86, 457, 1099, 440, HEAD, .083), saebom=('fe8ce939', 80, 302, 983, 508, HEAD, .108), seoyun=(None, 0, 488, 0, 0, HAT + 1, .08))


def load(n, src):
    f = WHO[n][0]; im = Image.open(glob.glob(src + f + '*')[0] if len(f) > 7 else os.path.join(HERE, f'src/{f}.webp')).convert('RGBA'); a = np.asarray(im).astype(float).copy(); h, w = a.shape[:2]; y, x = np.mgrid[0:h, 0:w]; r, g, b = a[..., 0], a[..., 1], a[..., 2]; white = a[..., :3].min(-1) > 236
    if n == 'daon': a[white & ((x < 235) & (y > 200) | (y > 640)), 3] = 0
    if n == 'daon': a[white & (x > 415) & (y > 390), :3] = (150, 238, 244)
    if n == 'narae':   # 보드와 그림자를 빼고 두 발로 서게
        m = Image.new('L', im.size); d = ImageDraw.Draw(m); d.rectangle((0, 0, w, 676), fill=255); d.polygon([(320, 670), (425, 670), (430, 740), (420, 790), (330, 792), (316, 760)], fill=255); d.polygon([(430, 670), (530, 670), (545, 740), (576, 770), (572, 802), (440, 802), (432, 740)], fill=255); a[np.asarray(m) == 0, 3] = 0; a[(y > 655) & (b > r + 22), 3] = 0; a[white & (y > 560), 3] = 0
    if n == 'saebom': a[(x < 318) & (y < 434) & (abs(r - b) < 26), 3] = 0   # 김 빼기
    return Image.fromarray(a.astype(np.uint8))


def small(im, w, h):
    a = np.asarray(im).astype(float).copy(); a[..., :3] *= a[..., 3:] / 255; return np.asarray(Image.fromarray(a.astype(np.uint8)).resize((max(1, round(w)), max(1, round(h))), Image.BOX)).astype(float)


def person(n, src, W, H, OX, OY):   # 서 있는 모습 네 장. 숨 쉬듯 윗몸이 한 칸 내려갔다 올라와요
    f, crown, chin, foot, cx, hh, sb = WHO[n]; bh = BODY
    if n == 'seoyun': im, chin, foot, cx = chief.whole(src); crown = 0
    else: im = load(n, src)
    s = hh / (chin - crown); im = im.crop((0, 0, im.width, foot)); top = small(im.crop((0, 0, im.width, chin)), im.width * s, chin * s); bot = small(im.crop((0, chin, im.width, foot)), im.width * sb, bh); w0 = round(cx * s); w1 = round(cx * sb); L = max(w0, w1); R = max(top.shape[1] - w0, bot.shape[1] - w1); a = np.vstack([np.pad(q, ((0, 0), (L - c, R - q.shape[1] + c), (0, 0))) for q, c in ((top, w0), (bot, w1))]); al = a[..., 3]
    c = np.clip(a[..., :3] * 255 / np.maximum(al, 1)[..., None], 0, 255); on = al > 138; q = np.pad(c * on[..., None], ((1, 1), (1, 1), (0, 0))); t = np.pad(on.astype(float), 1); hh, ww = on.shape
    mean = sum(q[1 + i:hh + 1 + i, 1 + j:ww + 1 + j] for i in (-1, 0, 1) for j in (-1, 0, 1)) / np.maximum(1, sum(t[1 + i:hh + 1 + i, 1 + j:ww + 1 + j] for i in (-1, 0, 1) for j in (-1, 0, 1)))[..., None]; m = c.mean(-1, keepdims=True)
    c = np.clip(c + (c - mean) * .35 + (c - 118) * .08 + (c - m) * .12, 0, 255); c[~on] = 0; c = np.asarray(Image.fromarray(c.astype(np.uint8)).quantize(72, dither=0, kmeans=3).convert('RGB')); out = []
    for d in (0, 0, 1, 1):
        A = np.zeros((H, W, 3), np.uint8); M = np.zeros((H, W), bool); cut = hh - round(bh * .36); rows = [i for i in range(hh) if not (d and i == cut)]; y0 = OY - len(rows); x0 = OX + 1 - L
        for j, i in enumerate(rows):
            for x in np.nonzero(on[i])[0]:
                if 0 <= y0 + j < H and 0 <= x0 + x < W: A[y0 + j, x0 + x] = c[i, x]; M[y0 + j, x0 + x] = True
        p = np.pad(M, 1); ring = (p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:]) & ~M; A[ring] = (27, 18, 30); out.append(np.dstack([A, np.where(M | ring, 255, 0).astype(np.uint8)]))
    return out


if __name__ == '__main__':
    o = Image.new('RGBA', (5 * 384, 2 * 336), (90, 130, 170, 255)); H = Image.open(os.path.join(HERE, '../assets/hero.png')).convert('RGBA').crop((0, 0, 128, 112))
    for i, n in enumerate(list(WHO) + ['hero']): im = H if n == 'hero' else Image.fromarray(person(n, sys.argv[2], 128, 112, 54, 100)[0]); print(n, im.getbbox()); o.alpha_composite(im.resize((384, 336), 0), (i % 5 * 384, i // 5 * 336))
    o.save(sys.argv[1])
