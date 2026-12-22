# 주인공 도트 시트를 만들어요: 머리는 기존 테크스토리 그림을 도트 크기로 줄이고(모루, 해길, 하린, 이솔, 백한은 heads.py), 몸과 무기는 관절로 그려요.
# 실행: python3 tools/make_hero.py <기존 테크스토리 assets 폴더>
import sys, os, glob, json, math
import numpy as np
from PIL import Image
from rig import *
import heads, chief
SRC = sys.argv[1].rstrip('/') + '/fast-'
DST = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../assets/')


def trim(kind, big):   # 자른 자리가 네모나게 보이지 않도록 가장자리를 다듬어요
    h, w = big.shape; y, x = np.mgrid[0:h, 0:w]; u, v = (x + .5) / w, (y + .5) / h
    if kind == 'tails': return big & ~((u < .27) & (v > 1 - abs(u - .13) * 1.5)) & ~((u > .78) & (v > .98 - abs(u - .88) * 1.7))
    if kind == 'left': return big & ~((u < .30) & (v > .93 - abs(u - .14) * 1.6)) & ~((u < .12) & (np.hypot((u - .12) / .12, (v - .42) / .46) > 1))
    return big


def head(key, box, width, flip, cut=None, fix=None, edge=None, colors=30):
    im = key if isinstance(key, Image.Image) else heads.make(key) if fix else Image.open(glob.glob(SRC + key + '*')[0]).convert('RGBA')
    im = im.crop(box); a = np.asarray(im).astype(float)
    if cut: a[cut[1]:, cut[0]:, 3] = 0
    a[..., :3] *= a[..., 3:] / 255; im = Image.fromarray(a.astype(np.uint8)); h = round(im.height * width / im.width)
    s = np.asarray(im.resize((width, h), Image.BOX)).astype(float); al = s[..., 3:]
    rgb = np.clip(s[..., :3] * 255 / np.maximum(al, 1), 0, 255); m = rgb.mean(axis=2, keepdims=True)
    rgb = np.clip((rgb - 118) * 1.13 + 122 + (rgb - m) * .15, 0, 255).astype(np.uint8)
    q = np.asarray(Image.fromarray(rgb).quantize(colors, dither=0).convert('RGB'))
    on = al[..., 0] > 150; big = np.zeros_like(on); todo = [(on.shape[0] // 3, on.shape[1] // 2)]   # 가운데와 이어진 덩어리만 남겨요
    while todo:
        y, x = todo.pop()
        if 0 <= y < on.shape[0] and 0 <= x < on.shape[1] and on[y, x] and not big[y, x]: big[y, x] = True; todo += [(y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)]
    big = trim(edge, big); o = Image.fromarray(np.dstack([q, np.where(big, 255, 0).astype(np.uint8)]))
    return o.transpose(Image.FLIP_LEFT_RIGHT) if flip else o


CHIEF, FRONT = chief.make(SRC, False)   # 단장 서윤의 머리와, 그 가운데 몸 앞으로 오는 부분 (chief.py)
DROP = {n: c[1] for n, c in heads.CUT.items()} | dict(seoyun=14)   # 턱 아래로 내려오는 수염 길이
own = lambda n: head(n, heads.make(n).getbbox(), heads.CUT[n][0], n == 'baekhan', None, True)   # 얼굴 크기가 주인공과 같아지는 너비로 줄여요


HEADS = dict(hunter=head('661d50e9', (68, 73, 236, 224), 38, True), mech=head('94a5b973', (278, 0, 692, 362), 40, True), arch=head('65ac76e8', (150, 0, 402, 216), 40, False, (196, 160)), pilot=head('037bf1b4', (112, 0, 434, 352), 38, False),
             sig=own('sig'), bio=own('bio'),
             seoyun=head(CHIEF, CHIEF.getbbox(), 46, False, colors=100), moru=own('moru'), daon=head('fc24b858', (100, 0, 566, 426), 46, False, None, None, 'left'), narae=head('ff113a81', (236, 0, 632, 388), 47, False, None, None, 'left'), keeper=own('keeper'), baekhan=own('baekhan'), saebom=head('fe8ce939', (335, 70, 640, 318), 42, False))
HAIR_BACK = HEADS['seoyun']; _h = np.asarray(HAIR_BACK).copy(); _h[np.asarray(FRONT.crop(CHIEF.getbbox()).resize(HAIR_BACK.size, Image.BOX)) < 128] = 0; HEADS['seoyun'] = Image.fromarray(_h)   # 긴 머리는 몸 뒤로 보내요
# 옷차림: (소매, 장갑, 다리, 신발, 몸통, 덧옷). 덧옷은 치마·가운·앞치마예요
OUTFIT = dict(hunter=('white', 'leather', 'pants', 'leather', 'leather', None), mech=('dark', 'copper', 'dark', 'copper', 'copper', None), arch=('khaki', 'dark', 'pants', 'leather', 'green', None), pilot=('orange', 'dark', 'pants', 'leather', 'orange', None),
              sig=('navy', 'skin', 'skin', 'white2', 'navy', ('skirt', 'navy')), bio=('mint', 'skin', 'khaki', 'leather', 'green', ('coat', 'mint')),
              seoyun=('forest', 'white2', 'dark', 'leather', 'forest', ('coat', 'forest')), moru=('white', 'leather', 'dark', 'leather', 'white', ('apron', 'leather')), daon=('pants', 'skin', 'pants', 'leather', 'green', None), narae=('orange', 'leather', 'pants', 'leather', 'orange', None), keeper=('navy', 'skin', 'dark', 'leather', 'navy', None), baekhan=('dark', 'copper', 'dark', 'leather', 'dark', ('coat', 'dark')), saebom=('white2', 'skin', 'khaki', 'leather', 'leather', ('coat', 'white2')))
# 흔들리는 머리: (시작 x, 시작 y, 길이, 색)
TAILS = dict(daon=[(-17, -18, 24, 'hairB')], narae=[(-17, -18, 25, 'hairR')])
ID = dict(x=0, y=0, lean=0, hd=(0, 0), fl=(14, 2), bl=(-16, -14), fa=(28, 40), ba=(-14, 18), w=20, two=False, scarf=0)


def draw(job, **kw):
    k = {**ID, **kw}; c = Cv(); lean = D(k['lean']); s0 = math.sin(lean)
    hip = (OX + k['x'], OY - 18 + k['y']); neck = (hip[0] + math.sin(lean) * 15, hip[1] - math.cos(lean) * 15)
    sh = (neck[0] + math.cos(lean) * -1, neck[1] + 3); shb = (neck[0] + 5, neck[1] + 3)
    slv, glv, legs, boots, body, over = OUTFIT[job]

    def leg(o, a):
        h = (hip[0] + o, hip[1] - 1); kn = P(h, D(a[0]), 8); an = P(kn, D(a[1]), 7)
        c.limb(h, kn, 4.1, 3.7, legs); c.limb(kn, an, 3.8, 3.7, boots)
        t = D(min(0, a[1]) * .7); c.limb((an[0] - .5, an[1] + .6), (an[0] + 4 * math.cos(t), an[1] + .8 - 4 * math.sin(t)), 3, 2.6, boots)
        if job == 'mech': c.limb(kn, kn, 2.6, 2.6, 'brass')

    def arm(o, a, front):
        el = P(o, D(a[0]), 7); hd = P(el, D(a[1]), 7)
        c.limb(o, el, 3.3, 3, slv); c.limb(el, hd, 3, 3.1, glv if job in ('mech', 'arch', 'pilot', 'baekhan') else slv); c.limb(hd, hd, 3.1, 3.1, glv)
        return hd
    fh = P(P(sh, D(k['fa'][0]), 7), D(k['fa'][1]), 7); wa = D(k['w'])

    def weapon():
        d = (math.sin(wa), -math.cos(wa)); ang = math.atan2(d[1], d[0])   # w=0 위, 90 앞, 180 아래
        if job == 'mech':
            a, b = (fh[0] - d[0] * 9, fh[1] - d[1] * 9), (fh[0] + d[0] * 25, fh[1] + d[1] * 25)
            c.limb(a, b, 1.5, 1.5, 'steel'); c.limb(a, a, 2.4, 2.4, 'brass')
            def hm(u, v, up):   # u: 자루 방향, v: 망치 머리 길이 방향
                t = np.where(u * 1.0 < -3, 1, np.where(u < 3.5, 2, 3)); ab = abs(v)
                yield ab < 99, t, 'brass'
                yield (ab > 10.5), t, 'copper'
                yield (ab > 9.2) & (ab <= 10.5), np.zeros_like(u), 'copper'
                yield (ab > 5) & (ab <= 6), np.zeros_like(u), 'brass'
                yield (ab < 3.8) & (abs(u) < 3.8), np.where(np.hypot(u, v) < 2, 3, np.where(np.hypot(u, v) < 3.6, 2, 0)), 'glow'
            c.box(b, ang, 7.2, 13.5, hm)
        elif job == 'sig':   # 안테나가 달린 송신기
            def tx(u, v, up):
                yield (abs(v) < 2.8) & (u < 5), np.where(v * up < -.8, 3, np.where(v * up < 1.2, 2, 1)), 'dark'
                yield (abs(v) < 1) & (u >= 5), np.full_like(u, 3), 'steel'
                yield (u > 10.5) & (abs(v) < 2.4), np.full_like(u, 3), 'violet'
                yield (abs(u) < 2) & (abs(v) < 1.4), np.full_like(u, 3), 'cyan'
            c.box((fh[0] + d[0] * 5, fh[1] + d[1] * 5), ang, 13, 3, tx)
        elif job == 'bio':   # 씨앗 분사기
            def sp(u, v, up):
                yield abs(v) < 2.8, np.where(v * up < -.8, 3, np.where(v * up < 1.2, 2, 1)), 'white'
                yield (u > 5), np.where(abs(v) < 1.4, 3, 1), 'green'
                yield (abs(u + 1) < 2.6) & (abs(v) < 1.8), np.full_like(u, 2), 'green'
            c.box((fh[0] + d[0] * 5, fh[1] + d[1] * 5), ang, 8.5, 3, sp)
        elif job == 'daon':   # 설계판
            c.poly([(fh[0] - 2, fh[1] - 9), (fh[0] + 13, fh[1] - 11), (fh[0] + 11, fh[1] + 2), (fh[0] - 3, fh[1] + 3)], 'cyan', 2); c.poly([(fh[0] + 1, fh[1] - 6), (fh[0] + 10, fh[1] - 7.4), (fh[0] + 9.6, fh[1] - 6), (fh[0] + 1, fh[1] - 4.6)], 'cyan', 3, False)
        elif job == 'moru':   # 집게 대신 든 작은 망치
            c.limb((fh[0], fh[1] + 5), (fh[0], fh[1] - 9), 1.3, 1.3, 'leather'); c.box((fh[0], fh[1] - 11), 0, 7, 3.4, lambda u, v, up: [(abs(v) < 99, np.where(v < -1, 3, np.where(v < 1.4, 2, 1)), 'steel')])
        elif job == 'keeper':   # 놋쇠 등불
            x, y = fh[0] + 1, fh[1] + 2; c.limb((x - 4, y + 3), (x - 4, y + 12), .7, .7, 'brass'); c.limb((x + 4, y + 3), (x + 4, y + 12), .7, .7, 'brass'); c.limb((x - 2, y + 2), (x + 2, y + 2), 1.4, 1.4, 'brass'); c.limb((x, y + 7), (x, y + 8), 3, 3, 'glow'); c.limb((x - 3, y + 13), (x + 3, y + 13), 1.6, 1.6, 'brass')
        elif job == 'seoyun':   # 땅에 짚고 선 지휘검
            x, y = fh[0] + 1.5, fh[1]; c.poly([(x - 1.7, y + 3), (x + 1.7, y + 3), (x + 1.7, OY - 3), (x, OY + .5), (x - 1.7, OY - 3)], 'steel', 2); c.poly([(x - 1.7, y + 3), (x - .4, y + 3), (x - .4, OY - 2), (x - 1.7, OY - 3)], 'steel', 3, False)
            c.limb((x, y - 5), (x, y + 2), 1.2, 1.2, 'leather'); c.limb((x - 5, y + 2.6), (x + 5, y + 2.6), 1.4, 1.4, 'brass'); c.limb((x, y - 6), (x, y - 6), 1.8, 1.8, 'brass')
        elif job == 'pilot':   # 손목에 찬 분사기
            def jet(u, v, up):
                yield abs(v) < 3.6, np.where(v * up < -1, 3, np.where(v * up < 1.4, 2, 1)), 'dark'
                yield (u > 3), np.where(abs(v) < 1.6, 3, 2), 'cyan'
                yield (abs(u) < 1), np.full_like(u, 2), 'orange'
            c.box((fh[0] + d[0] * 2, fh[1] + d[1] * 2), ang, 6, 3.6, jet)
        elif job == 'arch':
            b = (fh[0] + d[0] * 6, fh[1] + d[1] * 6)
            def gun(u, v, up):
                yield abs(v) < 3.2, np.where(v * up < -1, 3, np.where(v * up < 1.4, 2, 1)), 'white'
                yield (u > 3), np.where(abs(v) < 1.4, 3, 2), 'cyan'
                yield (abs(u + 1) < 1), np.zeros_like(u), 'dark'
            c.box(b, ang, 8, 3.2, gun)
        elif job == 'hunter':
            a, b = (fh[0] - d[0] * 4, fh[1] - d[1] * 4), (fh[0] + d[0] * 17, fh[1] + d[1] * 17)
            c.limb(a, fh, 1.4, 1.4, 'leather')
            c.box(b, ang, 13, 2.8, lambda u, v, up: [((abs(v) < 2.8 - np.maximum(0, u - 8) * .55), np.where(v < -.6, 3, np.where(v < .8, 2, 1)), 'steel')])
            g = (fh[0] + d[0] * 4, fh[1] + d[1] * 4); n = (-d[1] * 4, d[0] * 4)
            c.limb((g[0] - n[0], g[1] - n[1]), (g[0] + n[0], g[1] + n[1]), 1.5, 1.5, 'brass')
    # 뒤에서 앞으로
    if k.get('board') is not None:   # 발밑의 비행 보드
        def bd(u, v, up):
            yield abs(v) < 3.4 - np.maximum(0, abs(u) - 13) * .3, np.where(v < -1.2, 3, np.where(v < .8, 2, 1)), 'dark'
            yield (v > .3) & (v < 1.6) & (abs(u) < 14), np.full_like(u, 2), 'cyan'
            yield (v < -1.6) & (abs(u) < 12), np.full_like(u, 2), 'orange'
            yield (v > 1.6) & (abs(abs(u) - 9) < 3), np.full_like(u, 3), 'glow'
        c.box((hip[0] + 1, OY - 2 + k.get('by', 0)), D(k['board']), 19, 5, bd)
    for tx, ty, tl, tc in TAILS.get(job, ()):   # 묶은 머리는 몸 뒤에서 흔들려요
        f = k['scarf'] + tx * .05; a = (neck[0] + tx + k['hd'][0], neck[1] + ty + k['hd'][1]); dr = -math.sin(lean) * 16 - (3 if tx < 0 else -3); m = (a[0] + dr * .5 + math.sin(f) * 1.6, a[1] + tl * .55); e = (m[0] + dr * .8 + math.sin(f + 1.2) * 3.2, m[1] + tl * .5 - abs(dr) * .3)
        c.limb(a, m, 3.6, 4.6, tc); c.limb(m, e, 4.6, 1.8, tc)
    if job == 'seoyun': hd = HAIR_BACK; c.stamp(hd, neck[0] - hd.width / 2 + 1 + k['hd'][0] + s0 * 5, neck[1] - hd.height + 5 + DROP[job] + k['hd'][1])
    if over and over[0] == 'coat': c.poly([(neck[0] - 7, neck[1] + 2), (neck[0] + 7, neck[1] + 2), (hip[0] + 8 - lean * 4, hip[1] + 9), (hip[0] - 11 - lean * 12, hip[1] + 9)], over[1], 1)
    if job == 'pilot': c.limb((neck[0] - 7, neck[1] + 4), (neck[0] - 7, neck[1] + 11), 4.2, 4.2, 'leather')
    if job == 'mech':
        b = (neck[0] - 8, neck[1] + 6); c.limb((b[0], b[1] - 2), (b[0], b[1] + 7), 5, 5, 'copper'); c.limb((b[0] - 2, b[1] - 13), (b[0] - 2, b[1] - 5), 2, 2, 'brass'); c.limb((b[0] - 2, b[1] + 3), (b[0] - 2, b[1] + 3), 2.7, 2.7, 'glow')
    if job == 'arch':
        b = (neck[0] - 7, neck[1] + 6); c.limb((b[0] - 5, b[1] - 9), (b[0] + 2, b[1] + 6), 2.6, 2.6, 'white'); c.limb((b[0], b[1] - 1), (b[0], b[1] + 6), 4.5, 4.5, 'leather')
    if job == 'hunter':
        f = k['scarf']; a = (neck[0] - 4, neck[1] + 1); m = (a[0] - 9, a[1] + 2 + math.sin(f) * 2); e = (m[0] - 8, m[1] + 1 + math.sin(f + 1.4) * 4)
        c.limb(a, m, 2.6, 3, 'red'); c.limb(m, e, 3, 2, 'red')
    if k['two']: arm(shb, (k['fa'][0] + 6, k['fa'][1] - 10), False)
    else: arm(shb, k['ba'], False)
    leg(2.5, k['bl'])
    s, t = math.sin(lean), math.cos(lean); T = lambda u, v: (hip[0] + u * t + v * s, hip[1] + u * s - v * t)
    c.poly([T(-7.5, -3), T(8, -3), T(8.5, 6), T(7.5, 15), T(-5.5, 15), T(-7.5, 6)], body)
    if job == 'hunter':
        c.poly([T(-6, 12), T(-3, 14), T(8, 2), T(6, 0)], 'dark', 1, False); c.limb(T(1, 7), T(1, 7), 1.7, 1.7, 'brass')
    if job == 'mech':
        c.poly([T(-3, -7), T(8.5, -7), T(8, 11), T(0, 11)], 'leather'); c.limb(T(4, 6), T(4, 6), 2.3, 2.3, 'glow')
    if job == 'pilot': c.poly([T(-7.6, 3), T(8.4, 3), T(8.4, 8), T(-7.4, 8)], 'pants', 0, False); c.limb((neck[0] - 4, neck[1] + 1), (neck[0] + 6, neck[1] + 1.5), 3, 2.8, 'white')
    if job == 'arch':
        c.poly([T(-7, 4), T(8.3, 4), T(8.3, 6), T(-7, 6)], 'white', 3, False); c.poly([T(1, 15), T(4, 15), T(4.6, -2), T(2.4, -2)], 'khaki', 2, False)
    if over and over[0] == 'skirt': q = math.sin(k['scarf']) * 1; c.poly([T(-7, 3), T(7.6, 3), T(11 + q, -6.5), T(-10.5 + q, -6.5)], over[1]); c.poly([T(-10.2 + q, -5.4), T(10.8 + q, -5.4), T(11 + q, -6.8), T(-10.5 + q, -6.8)], 'navy' if job == 'sig' else 'white', 1 if job == 'sig' else 2, False)
    if job == 'sig': c.poly([T(1, 15), T(4.6, 15), T(4.8, 4), T(1.4, 4)], 'white2', 2, False); c.poly([T(-7.4, 5), T(8.2, 5), T(8.2, 3), T(-7.4, 3)], 'violet', 2, False)
    if over and over[0] == 'coat': c.poly([T(-8, 15), T(-2.5, 15), T(-3.6, -7), T(-9.4, -7)], over[1]); c.poly([T(5.4, 15), T(8.2, 15), T(9.4, -7), T(6.2, -7)], over[1])
    if over and over[0] == 'apron': c.poly([T(-5.5, 10), T(7.6, 10), T(9, -8), T(-7, -8)], over[1]); c.poly([T(-3, 15), T(-1.2, 15), T(-1.2, 9), T(-3, 9)], over[1], 2, False); c.poly([T(4.4, 15), T(6.2, 15), T(6.2, 9), T(4.4, 9)], over[1], 2, False); c.limb(T(2, 5), T(2, 5), 1.8, 1.8, 'brass')
    if job == 'keeper':
        for v in (12, 8, 4): c.limb(T(3, v), T(3, v), .9, .9, 'brass'); c.limb(T(6.4, v), T(6.4, v), .9, .9, 'brass')
    if job == 'baekhan': c.poly([T(-3, 15), T(-1, 15), T(-1.8, -7), T(-3.8, -7)], 'red', 0, False); c.poly([T(5, 15), T(6.4, 15), T(6.8, -7), T(5.4, -7)], 'red', 0, False); c.poly([T(-2.6, 15), T(-1.6, 15), T(-2.8, -7), T(-3.8, -7)], 'brass', 2, False)
    if job == 'seoyun':   # 금단추와 금테, 흰 목장식
        for q in ([(-2.6, 15), (-1.2, 15), (-2.2, -7), (-3.8, -7)], [(5.2, 15), (6.4, 15), (7.6, -7), (6.2, -7)], [(-9.6, -5.4), (-3.6, -5.4), (-3.7, -7), (-9.7, -7)], [(6.2, -5.4), (9.2, -5.4), (9.4, -7), (6.2, -7)]): c.poly([T(*v) for v in q], 'brass', 2, False)
        c.poly([T(0, 15), T(4.6, 15), T(2.8, 6.5)], 'white2', 3, False); c.limb(T(2.4, 12.6), T(2.4, 12.6), 1.2, 1.2, 'mint')
    if job == 'daon': c.poly([T(-7, 4), T(8.3, 4), T(8.3, 6.4), T(-7, 6.4)], 'dark', 1, False); c.poly([T(1, 15), T(3, 15), T(3.4, -2), T(1.8, -2)], 'dark', 1, False)
    if job == 'narae': c.limb((neck[0] - 4, neck[1] + 1), (neck[0] + 6, neck[1] + 1.5), 3, 2.8, 'khaki'); c.poly([T(1, 14), T(3.4, 14), T(3.8, -2), T(2, -2)], 'dark', 1, False)
    if not (over and over[0] == 'apron'): c.poly([T(-7.6, -2), T(8.2, -2), T(8.3, .8), T(-7.6, .8)], 'dark', 1, False); c.poly([T(2.6, -2), T(6, -2), T(6, .8), T(2.6, .8)], 'brass', 3, False)
    leg(-1.5, k['fl'])
    if job == 'hunter': c.limb((neck[0] - 4, neck[1] + 1), (neck[0] + 6, neck[1] + 1.5), 3.2, 3, 'red')
    def front():
        weapon(); arm(sh, k['fa'], True)
        if job == 'seoyun': e = (sh[0] - 1, sh[1] - .4); c.limb((e[0] - 2.6, e[1] + 2.6), (e[0] + 2.6, e[1] + 2.6), 1.5, 1.5, 'brass'); c.limb((e[0] - 1.6, e[1]), (e[0] + 1.6, e[1]), 2.6, 2.6, 'brass')   # 견장
        if job == 'mech': c.limb((sh[0] - 1, sh[1] - 1), (sh[0] - 1, sh[1] - 1), 5, 5, 'copper'); c.limb((sh[0] - 1, sh[1] - 1), (sh[0] - 1, sh[1] - 1), 2.2, 2.2, 'brass')
    low = abs(k['fa'][0]) < 60   # 팔을 내린 자세는 얼굴 뒤로 보내 얼굴이 가려지지 않게 해요
    if low: front()
    hd = HEADS[job]; c.stamp(hd, neck[0] - hd.width / 2 + 1 + k['hd'][0] + s * 5, neck[1] - hd.height + 5 + DROP.get(job, 0) + k['hd'][1])
    if not low: front()
    return c.done()


def frames(job):
    m = job == 'mech'; F = {}; rest = dict(mech=dict(fa=(20, 74), w=-62, two=True), arch=dict(fa=(24, 70), w=80), hunter=dict(fa=(14, 48), w=118), pilot=dict(fa=(20, 62), w=88), sig=dict(fa=(22, 70), w=52), bio=dict(fa=(22, 66), w=86), seoyun=dict(fa=(34, 96), w=0, ba=(-10, 14)), moru=dict(fa=(16, 60), w=0), daon=dict(fa=(18, 72), w=0), narae=dict(fa=(12, 96), w=0, ba=(-24, 30)), keeper=dict(fa=(24, 70), w=0), baekhan=dict(fa=(8, 26), w=0), saebom=dict(fa=(14, 58), w=0, ba=(-10, 14)))[job]
    F['idle'] = [dict(rest, y=y, hd=(0, h), scarf=i * 1.57) for i, (y, h) in enumerate([(0, 0), (.6, 0), (1, 1), (.6, 1)])]
    run = []
    for i in range(8):
        a = i / 8 * 2 * math.pi; s, q = math.sin(a), math.cos(a)
        lg = lambda s, q: (s * 46 + 6, s * 46 + 6 - (30 + 46 * max(0, q)) * (1 if s < .8 else .3))
        r = dict(lean=12, y=-abs(q) * 2.4 + .5, hd=(1, 0), fl=lg(s, q), bl=lg(-s, -q), ba=(s * 48, s * 48 + 50), scarf=a * 1)
        r.update(dict(fa=(20 - s * 10, 74), w=-64 + s * 5, two=True) if m else dict(fa=(-s * 36, -s * 36 + 60), w=(125 - s * 20) if job == 'hunter' else 95 - s * 20)); run.append(r)
    F['run'] = run; walk = []
    for i in range(8):   # 걷기: 보폭이 작고 몸을 세워요
        a = i / 8 * 2 * math.pi; s, q = math.sin(a), math.cos(a)
        lg = lambda s, q: (s * 27 + 3, s * 27 + 3 - 30 * max(0, q))
        r = dict(rest, lean=3, y=abs(q) * -1.3 + .8, fl=lg(s, q), bl=lg(-s, -q), scarf=a)
        if not m: r.update(ba=(s * 26, s * 26 + 22)); r['fa'] = (rest['fa'][0] - s * 9, rest['fa'][1] - s * 9)
        walk.append(r)
    F['walk'] = walk
    F['jump'] = [dict(rest, lean=4, y=-2, fl=(52, -20), bl=(-18, -48), ba=(-60, -30), scarf=-1)]
    F['fall'] = [dict(rest, lean=2, y=-1, fl=(30, 4), bl=(-26, -30), ba=(-100, -120), hd=(0, -1), scarf=2.4)]
    F['hurt'] = [dict(rest, lean=-18, fl=(30, 10), bl=(-4, -20), ba=(80, 100), hd=(-2, 0))]
    F['dash'] = [dict(rest, lean=34, y=4, fl=(66, 20), bl=(-58, -70), ba=(-80, -90), hd=(3, 1), scarf=.3)]
    st, lunge = dict(fl=(34, -4), bl=(-34, -44)), dict(fl=(52, 2), bl=(-44, -52), y=3)
    if job in ('arch', 'pilot', 'sig', 'bio'):
        F['atk1'] = [dict(lean=-4, fa=(70, 110), w=60, **st), dict(lean=8, fa=(88, 92), w=90, x=2, **st), dict(lean=-8, fa=(96, 116), w=66, **st), dict(lean=0, fa=(80, 90), w=88, **st)]
        F['atk2'] = [dict(lean=0, fa=(60, 100), w=80, **st), dict(lean=12, fa=(86, 88), w=92, x=3, **lunge), dict(lean=-10, fa=(100, 124), w=60, **st), dict(lean=2, fa=(80, 90), w=88, **st)]
        F['slam'] = [dict(lean=-8, fa=(150, 170), w=0, ba=(150, 170), **st), dict(lean=-10, fa=(165, 180), w=0, ba=(165, 175), y=-1, **st), dict(lean=26, fa=(50, 30), w=150, ba=(60, 40), **lunge), dict(lean=22, fa=(46, 28), w=150, ba=(50, 30), **lunge), dict(lean=10, fa=(40, 50), w=110, **st)]
    else:
        t = dict(two=m)
        F['atk1'] = [dict(lean=-14, fa=(-130, -150), w=-60, **st, **t), dict(lean=16, fa=(104, 100), w=60, x=3, **lunge, **t), dict(lean=22, fa=(62, 58), w=118, x=4, **lunge, **t), dict(lean=12, fa=(40, 44), w=128, x=2, **st, **t)]
        F['atk2'] = [dict(lean=20, fa=(24, 14), w=158, x=2, **lunge, **t), dict(lean=2, fa=(80, 92), w=88, x=4, **lunge, **t), dict(lean=-12, fa=(140, 150), w=8, x=4, **st, **t), dict(lean=-8, fa=(130, 140), w=-8, x=2, **st, **t)]
        F['slam'] = [dict(lean=-16, fa=(-160, -175), w=-40, **st, **t), dict(lean=-20, fa=(-170, -185), w=-52, y=-1, **st, **t), dict(lean=34, fa=(70, 56), w=112, x=5, **lunge, **t), dict(lean=36, fa=(62, 50), w=120, x=5, **lunge, **t), dict(lean=16, fa=(44, 44), w=120, x=2, **st, **t)]
    if job == 'pilot':   # 달릴 때와 날 때는 보드를 타요
        ride = dict(rest, lean=14, y=-5, fl=(38, 0), bl=(-30, -18), ba=(-70, -50))
        F['walk'] = [dict(ride, lean=5, y=-5 + math.sin(i * .785), board=-1 + math.sin(i * .785) * 2, by=math.sin(i * .785)) for i in range(8)]
        F['run'] = [dict(ride, lean=20, y=-5 + math.sin(i * .785) * 1.2, board=-3 + math.sin(i * .785) * 3, by=math.sin(i * .785) * 1.2, fa=(40, 60)) for i in range(8)]
        F['jump'] = [dict(ride, lean=6, board=-14, fa=(60, 80))]; F['fall'] = [dict(ride, lean=0, board=8, ba=(-100, -120), fa=(70, 100))]; F['dash'] = [dict(ride, lean=30, y=-2, board=0, by=0, fa=(80, 86), fl=(56, 6), bl=(-44, -30))]
    F['pose'] = [dict(lean=-6, fa=(168, 178), w=2, ba=(-30, 20), fl=(16, 4), bl=(-20, -14), scarf=2, two=False)]
    return F


def sheet(cells, w, h, cols, name):
    rows = (len(cells) + cols - 1) // cols; A = np.zeros((rows * h, cols * w, 4), np.uint8)
    for i, x in enumerate(cells): A[i // cols * h:(i // cols + 1) * h, i % cols * w:(i % cols + 1) * w] = x
    Image.fromarray(A).save(DST + name + '.png'); return A.shape


meta = {}; cells = []
for job in ('hunter', 'mech', 'arch', 'pilot', 'sig', 'bio'):
    meta[job] = {}
    for n, fr in frames(job).items():
        meta[job][n] = [len(cells), len(fr)]; cells += [draw(job, **f) for f in fr]
# 마을 사람들도 주인공과 같은 관절과 크기로 그려요. 한 사람에 서 있는 모습 4장
PEOPLE = ('seoyun', 'moru', 'daon', 'narae', 'keeper', 'sig', 'bio', 'baekhan', 'saebom'); idle = [draw(n, **f) for n in PEOPLE for f in frames(n)['idle']]
# 대화 그림: 머리끝부터 어깨까지 80칸 안에 다 들어오게 줄인 윗몸
FS = 80; FACE = dict(daon=('fc24b858', (30, 0, 590, 540)), narae=('ff113a81', (90, 0, 650, 520)), saebom=('fe8ce939', (330, 70, 690, 440))); face = []
for n in PEOPLE:
    if n in FACE: im = Image.open(glob.glob(SRC + FACE[n][0] + '*')[0]).convert('RGBA').crop(FACE[n][1])
    else: im = chief.make(SRC) if n == 'seoyun' else heads.make(n, True)
    im = im.crop(im.getbbox()); z = min((FS - 4) / im.width, (FS - 3) / im.height); f = shrink(im, im.width * z, im.height * z, 120 if n == 'seoyun' else 40); o = Image.new('RGBA', (FS, FS)); o.paste(f, ((FS - f.width) // 2, FS - f.height), f); face.append(np.asarray(o))
s = sheet(cells, W, H, 12, 'hero'), sheet(idle, W, H, 4, 'people'), sheet(face, FS, FS, len(face), 'faces')
json.dump(dict(w=W, h=H, ox=OX, oy=OY, cols=12, anim=meta, people=PEOPLE), open(DST + 'hero.json', 'w'))
print(len(cells), s)
