# 주인공과 같은 도트 그림(남녀 견습생)을 바탕으로 모루, 해길, 하린, 이솔의 머리와 윗몸을 그려요.
# 바탕이 같아서 얼굴 크기, 눈높이, 선 굵기가 주인공과 똑같아요. 좌표는 모두 원본 그림의 화소 자리예요.
import glob
import numpy as np
from PIL import Image, ImageDraw

INK = (30, 18, 26)
MALE, FEMALE = (48, 58, 256, 262), (48, 642, 256, 846)   # 두 바탕의 자리. 아래 좌표는 이 상자의 왼쪽 위에서 재요
hx = lambda s: np.array([[int(c[i:i + 2], 16) for i in (0, 2, 4)] for c in s.split()], float)
PAL = dict(violet='2a1648 4c2c86 7450b8 a07fdc d3bdf6', leaf='17402c 2c6b3c 4f9a48 86c45c c6e88c', umber='1e1214 38211e 57352a 7a4f38 a07050', silver='4a5270 8089a6 b6bfd0 dfe5ec ffffff',
           navy='12162e 212a50 34427a 5064a0 7f93c8', mint='1f5048 3f8272 6cb498 a4dcc0 dcf6e6', rust='2a1410 54281a 80402a a85c38 cc8450', cream='6a5a52 a8998c d4c8b8 f0e8da ffffff')


def ramp(v, name):   # 밝기(0~1)를 팔레트 색으로
    p = hx(PAL[name]); q = np.clip(v, 0, .999) * (len(p) - 1); i = q.astype(int); f = (q - i)[..., None]; return p[i] * (1 - f) + p[np.minimum(i + 1, len(p) - 1)] * f


class Pic:
    def __init__(s, src, box):
        s.a = np.asarray(Image.open(glob.glob(src + '661d50e9*')[0]).convert('RGBA').crop(box)).copy(); s.y, s.x = np.mgrid[0:s.a.shape[0], 0:s.a.shape[1]]
        hsv = np.asarray(Image.fromarray(s.a[..., :3]).convert('HSV')).astype(float); s.h, s.s, s.v = hsv[..., 0] * 360 / 255, hsv[..., 1] / 255, hsv[..., 2] / 255
    def ell(s, cx, cy, rx, ry): return ((s.x - cx) / rx) ** 2 + ((s.y - cy) / ry) ** 2 <= 1
    def tint(s, m, name, lo, hi): s.a[m, :3] = ramp((s.v - lo) / (hi - lo), name)[m]
    def shape(s, pts, name, tone=None, edge=2.5, light=(-.5, -.8)):   # 외곽선과 명암이 있는 덩어리. pts 는 꼭짓점 또는 (cx, cy, rx, ry)
        # 바탕 그림의 도트 굵기에 맞춰 두 화소씩 찍어요
        z = 4; im = Image.new('L', (s.a.shape[1] * z, s.a.shape[0] * z)); d = ImageDraw.Draw(im)
        if len(pts) == 4 and not isinstance(pts[0], tuple): cx, cy, rx, ry = pts; d.ellipse([(cx - rx) * z, (cy - ry) * z, (cx + rx) * z, (cy + ry) * z], fill=255)
        else: d.polygon([(x * z, y * z) for x, y in pts], fill=255)
        m = (np.asarray(im.resize((s.a.shape[1] // 2, s.a.shape[0] // 2), Image.BOX)) > 127).repeat(2, 0).repeat(2, 1); X, Y = s.x // 2 * 2, s.y // 2 * 2; g = m.copy(); k = int(np.ceil(edge))
        for dy in range(-k, k + 1):
            for dx in range(-k, k + 1):
                if dx * dx + dy * dy <= edge * edge: g |= np.roll(m, (dy, dx), (0, 1))
        s.a[g & ~m] = (*INK, 255); ys, xs = np.nonzero(m); cx, cy, rx, ry = xs.mean(), ys.mean(), max(1, np.ptp(xs) / 2), max(1, np.ptp(ys) / 2)
        t = np.full(m.shape, tone) if tone is not None else np.floor(np.clip(.56 + ((X - cx) / rx * light[0] + (Y - cy) / ry * light[1]) * .36 - ((X - cx) ** 2 / rx / rx + (Y - cy) ** 2 / ry / ry) * .12 + ((X // 2 + Y // 2) % 2) * .05, .12, .95) * 5) / 4.4
        s.a[m, :3] = ramp(t, name)[m]; s.a[m, 3] = 255; return m
    def line(s, pts, c, w=2):
        im = Image.fromarray(s.a); ImageDraw.Draw(im).line(pts, fill=(*hx(c)[0].astype(int), 255), width=w); s.a = np.asarray(im).copy()
    def cut(s, *boxes):   # 손에 든 도구를 지워요
        for x0, y0, x1, y1 in boxes: s.a[y0:y1, x0:x1, 3] = 0


def man(src, bust):
    p = Pic(src, MALE); p.cut(*[] if bust else [(0, 166, 208, 204)]); p.cut((0, 150, 30, 204), (0, 158, 58, 204), (150, 178, 208, 204)); p.hair = (p.a[..., 3] > 99) & (p.y < 164) & (p.v > .15) & ((p.v < .66) | (p.s > .5) & (p.v < .92) & (p.y < 112)) & (p.h < 45) & (p.s > .3) & ~(p.ell(68, 134, 14, 15) | p.ell(117, 134, 17, 15)); p.gog = p.ell(61, 75, 24, 27) | p.ell(114, 74, 28, 27) | ((p.x > 80) & (p.x < 92) & (p.y > 66) & (p.y < 84)); return p


def woman(src, bust):
    p = Pic(src, FEMALE); p.cut(*[] if bust else [(60, 160, 144, 204), (0, 167, 208, 204)]); p.cut((0, 168, 62, 204), (150, 182, 208, 204)); p.gog = p.ell(51, 53, 22, 25) | p.ell(112, 54, 28, 26) | ((p.x > 72) & (p.x < 86) & (p.y > 40) & (p.y < 58)) | (abs(p.x - 136 - (p.y - 52) * .46) < 9) & (p.y > 48) & (p.y < 116) & (p.v < .55)
    p.hair = (p.a[..., 3] > 99) & (p.y < 168) & (p.v > .2) & (p.h < 70) & ((p.h > 34) & (p.s > .2) | (p.h > 16) & (p.s > .52)) & ~p.gog; p.lens = p.gog & (p.h > 170) & (p.h < 230) & (p.s > .15); p.iris = (p.h > 80) & (p.h < 170) & (p.s > .3) & (p.ell(59, 124, 14, 17) | p.ell(108, 124, 17, 17)); return p


def moru(src, bust):
    p = man(src, bust); p.tint(p.hair & ~p.gog, 'umber', .1, .8); p.tint((p.h > 170) & (p.h < 240) & (p.s > .2) & (p.y > 110) & (p.y < 150), 'rust', .1, 1); p.tint(p.gog & (p.h > 170) & (p.h < 240), 'rust', .2, 1)
    p.shape([(42, 134), (50, 147), (66, 149), (92, 145), (120, 149), (136, 145), (146, 128), (149, 146), (142, 164), (130, 172), (124, 181), (110, 183), (100, 191), (88, 186), (76, 187), (66, 178), (54, 172), (46, 158)], 'rust', light=(-.3, -.7))
    for x, y, n in ((56, 156, 10), (68, 163, 13), (80, 167, 13), (104, 168, 14), (116, 162, 13), (130, 154, 11)): p.line([(x, y), (x + (92 - x) * .16, y + n)], '54281a', 3); p.line([(x - 5, y - 1), (x - 4 + (92 - x) * .1, y + n - 5)], 'cc8450', 2)
    p.shape([(82, 154), (102, 154), (97, 162), (87, 162)], 'cream', .85, 1.5)
    for q in (-1, 1): p.shape([(92, 142), (92 + q * 14, 141), (92 + q * 28, 147), (92 + q * 37, 145), (92 + q * 31, 155), (92 + q * 14, 156), (92, 151)], 'rust', .74, 1.8)
    for a, b in (((55, 118), (80, 120)), ((103, 120), (134, 117))): p.line([a, b], '38211e', 6)
    return p


def keeper(src, bust):
    p = man(src, bust); p.tint(p.hair, 'silver', -.12, .5); p.tint(p.y > 164, 'navy', .1, .95)
    p.shape([(44, 134), (52, 146), (66, 149), (92, 146), (120, 149), (138, 143), (146, 128), (149, 144), (140, 160), (126, 170), (108, 174), (92, 179), (76, 173), (58, 168), (47, 156)], 'silver', light=(-.4, -.7))
    for x in (68, 84, 100, 116): p.line([(x, 160), (x + (92 - x) * .1, 172)], '8089a6', 3)
    p.shape([(84, 154), (100, 154), (97, 160), (87, 160)], 'rust', .6, 1.5)
    for q in (-1, 1): p.shape([(92, 141), (92 + q * 18, 141), (92 + q * 36, 150), (92 + q * 42, 146), (92 + q * 32, 159), (92 + q * 12, 156), (92, 151)], 'silver', .98, 1.8)
    for a, b in (((54, 119), (80, 122)), ((102, 122), (134, 118))): p.line([a, b], 'dfe5ec', 7); p.line([(a[0], a[1] + 4), (b[0], b[1] + 4)], '8089a6', 2)
    # 등대지기 모자
    p.shape([(33, 68), (28, 52), (32, 40), (44, 30), (64, 23), (94, 19), (126, 22), (150, 30), (165, 42), (168, 54), (164, 68)], 'cream', light=(-.6, -.8)); p.shape([(33, 64), (66, 60), (100, 59), (134, 61), (165, 66), (165, 84), (134, 80), (100, 78), (66, 80), (33, 86)], 'navy', light=(-.7, -.4)); p.shape([(20, 90), (32, 82), (76, 76), (124, 78), (140, 86), (120, 95), (76, 95), (38, 101)], 'navy', .3); p.line([(36, 96), (78, 90), (122, 90)], '5064a0', 2)
    p.shape((78, 68, 10, 10), 'rust', .98, 2); p.line([(78, 62), (78, 74)], '54281a', 3); p.line([(72, 70), (78, 75), (84, 70)], '54281a', 3); return p


def harin(src, bust):
    p = woman(src, bust); p.tint(p.hair, 'violet', .42, 1.08); p.tint(p.iris, 'violet', .1, .95); p.a[p.lens, :3] = np.clip(p.a[p.lens, :3] * (.55, 1.1, 1.12), 0, 255); p.tint((p.y > 166) & (p.h < 50) & (p.s > .4), 'navy', .1, .75)
    # 머리에 쓴 통신 장비
    p.line([(150, 34), (163, 66), (161, 104)], '1b1220', 9); p.line([(150, 35), (162, 66), (160, 104)], 'b6bfd0', 4)
    p.shape((158, 118, 15, 19), 'silver'); p.shape((158, 118, 8, 11), 'navy', .85, 1.5); p.line([(164, 100), (174, 66)], '1b1220', 7); p.line([(164, 100), (174, 66)], 'dfe5ec', 3); p.shape((174, 62, 6, 6), 'violet', .85, 2)
    p.line([(152, 134), (136, 149), (112, 152)], '1b1220', 7); p.line([(152, 134), (136, 149), (112, 152)], 'b6bfd0', 3); p.shape((110, 152, 6, 5), 'navy', .8, 2); return p


def isol(src, bust):
    p = woman(src, bust); far = (p.y > 104) & ((p.x < 28) | (p.x > 163) & (p.y > 98)); p.a[far & (p.y < 170), 3] = 0; p.tint(p.hair, 'leaf', .42, 1.1); p.a[p.lens, :3] = np.clip(p.a[p.lens, :3] * (1.35, 1.12, .62), 0, 255); p.tint((p.y > 166) & (p.h < 50) & (p.s > .4), 'mint', -.1, .7)
    q = Pic(src, FEMALE); q.a[..., 3] = 0   # 머리 뒤에서 솟은 동그란 묶음 머리
    for cx, cy in ((46, 24), (148, 27)):
        q.shape((cx, cy, 21, 20), 'leaf'); q.line([(cx - 12, cy + 2), (cx - 2, cy - 9), (cx + 9, cy - 6)], '86c45c', 3); q.line([(cx - 8, cy + 11), (cx + 4, cy + 3), (cx + 14, cy + 4)], '2c6b3c', 3)
    for x, d in ((32, -1), (156, 1)): q.shape([(x, 100), (x + d * 12, 118), (x + d * 9, 146), (x + d * 1, 162), (x - d * 7, 140)], 'leaf')   # 옆으로 내린 머리
    m = p.a[..., 3] > 99; q.a[m] = p.a[m]; p.a = q.a
    for pts in ([(122, 40), (128, 22), (146, 14), (142, 34)], [(130, 44), (148, 36), (166, 44), (148, 54)]): p.shape(pts, 'leaf', .55, 2)
    p.line([(126, 36), (142, 19)], 'c6e88c', 2); p.line([(136, 45), (160, 44)], 'c6e88c', 2); return p


make = lambda name, src, bust=False: Image.fromarray(dict(moru=moru, keeper=keeper, sig=harin, bio=isol)[name](src, bust).a)
