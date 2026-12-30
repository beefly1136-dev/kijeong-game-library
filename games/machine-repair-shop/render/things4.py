"""전동용 기계요소: 마찰차, 기어, 벨트와 벨트 풀리, 체인과 스프로킷, 캠, 링크 장치와 그것을 쓰는 물건 여섯 가지.
장치는 '판' 좌표에서 만든다: x 오른쪽, y 위, z 보는 사람 쪽. 각도는 반시계 방향이 양수"""
from things3 import *
def panel(parent, loc=(0, 0, 0)): return empty(loc, (90, 0, 0), parent)
def spin(parent, x, y, deg=0, z=0): return empty((x, y, z), (0, 0, deg), parent)
def disc_(r, h, m, z=0, b=.012, **k): return cyl(r, h, m, b, loc=(k.pop('x', 0), k.pop('y', 0), z), **k)
iron = lambda: mat('#93a3b3', .32, 1, bump=('noise', .02, 40))   # 정면을 보는 넓은 면이 하얗게 날아가지 않는 쇠
black = lambda: mat('#1c1512', .9)

# ── 장치 ──
def frwheel(parent, x, y, R, w=.16, deg=0, tire='#2f333a', body='#ff9a3c', n=4):
    """둘레에 고무를 두른 매끈한 바퀴"""
    e = spin(parent, x, y, deg); a = w / 2
    lathe([(R * .78, -a), (R - .02, -a), (R, -a + .02), (R, a - .02), (R - .02, a), (R * .78, a), (R * .78, -a)], rub(tire), 96, parent=e); b = paint(body); lathe([(0, -a * .7), (R * .79, -a * .7), (R * .79, a * .7), (0, a * .7)], b, 72, parent=e)
    disc_(R * .26, w * 1.25, steel(), -w * .62, parent=e)
    for i in range(n): q = i * tau / n; disc_(R * .115, .02, mat('#fff4d6', .4), a * .7, .004, parent=e, x=R * .52 * math.cos(q), y=R * .52 * math.sin(q))
    return e
def gearw(parent, x, y, R, N, w=.13, deg=0, m=None, holes=4):
    """평 기어. 이 하나의 가운데가 0도에 온다"""
    e = spin(parent, x, y, deg); m = m or iron(); q = 2 * R / N; ra, rf = R + q * .86, R - q * 1.05; P = []
    for i in range(N):
        for r, f in ((rf, -.31), (R, -.235), (ra, -.12), (ra, .12), (R, .235), (rf, .31)): a = (i + f) * tau / N; P.append((r * math.cos(a), r * math.sin(a)))
    prism(P, w, m, min(.012, q * .12), parent=e); disc_(rf * .86, w + .012, m, -w / 2 - .006, .004, parent=e); disc_(R * .3, w * 1.5, dark(), -w * .75, parent=e)
    for i in range(holes): a = (i + .5) * tau / holes; disc_(R * .15, .012, black(), w / 2 + .002, .002, parent=e, x=R * .55 * math.cos(a), y=R * .55 * math.sin(a))
    return e
def mesh2(phi, deg, n1, n2): return phi + 180 + 180 / n2 - (deg - phi) * n1 / n2   # 첫 기어가 deg 만큼 돌았을 때 맞물린 기어의 각도
class Loop:
    """바퀴 두 개를 감는 고리(바깥 접선). s는 반시계 방향으로 잰 길이"""
    def __init__(o, c1, r1, c2, r2):
        o.c1, o.r1, o.c2, o.r2 = c1, r1, c2, r2; D = math.dist(c1, c2); o.phi = math.atan2(c2[1] - c1[1], c2[0] - c1[0]); o.b = math.acos((r1 - r2) / D); o.T = math.sqrt(D * D - (r1 - r2) ** 2)
        o.A = r1 * (tau - 2 * o.b); o.B = r2 * 2 * o.b; o.L = o.A + o.B + 2 * o.T; o.s2 = o.A + o.T
    def at(o, s):
        s %= o.L
        if s < o.A: a = o.phi + o.b + s / o.r1; return o.c1[0] + o.r1 * math.cos(a), o.c1[1] + o.r1 * math.sin(a), a + pi / 2
        s -= o.A
        if s < o.T: a = o.phi - o.b; d = a + pi / 2; return o.c1[0] + o.r1 * math.cos(a) + s * math.cos(d), o.c1[1] + o.r1 * math.sin(a) + s * math.sin(d), d
        s -= o.T
        if s < o.B: a = o.phi - o.b + s / o.r2; return o.c2[0] + o.r2 * math.cos(a), o.c2[1] + o.r2 * math.sin(a), a + pi / 2
        s -= o.B; a = o.phi + o.b; d = a + pi / 2; return o.c2[0] + o.r2 * math.cos(a) + s * math.cos(d), o.c2[1] + o.r2 * math.sin(a) + s * math.sin(d), d
def pulley(parent, x, y, R, w, deg=0, m=None, n=5):
    e = spin(parent, x, y, deg); a = w / 2; m = m or steel(); lathe([(0, -a), (R + .03, -a), (R + .035, -a + .02), (R - .005, -a + .04), (R - .005, a - .04), (R + .035, a - .02), (R + .03, a), (R * .8, a), (R * .74, a - .035), (0, a - .035)], m, 96, parent=e); disc_(R * .28, w * 1.35, dark(), -a * 1.35, parent=e)
    for i in range(n): q = i * tau / n; disc_(R * .13, .012, black(), a - .034, .002, parent=e, x=R * .52 * math.cos(q), y=R * .52 * math.sin(q))
    return e
def belt(parent, c1, r1, c2, r2, w=.13, t=.045, turn=0, gap=.3, mk='#ffc62e', m=None, bm='#30343b'):
    """turn: 첫 풀리가 돈 각도(도)"""
    l = Loop(c1, r1 + t / 2, c2, r2 + t / 2); n = 160; V = []
    for i in range(n):
        x, y, a = l.at(i / n * l.L); nx, ny = math.sin(a), -math.cos(a)
        for h, z in ((-t / 2, -w / 2), (t / 2, -w / 2), (t / 2, w / 2), (-t / 2, w / 2)): V.append((x + nx * h, y + ny * h, z))
    bevel(mesh(V, [(4 * i + j, 4 * i + (j + 1) % 4, 4 * ((i + 1) % n) + (j + 1) % 4, 4 * ((i + 1) % n) + j) for i in range(n) for j in range(4)], rub(bm), parent=parent), .008, 2)
    k = max(1, round(l.L / gap)); g = l.L / k; sh = math.radians(turn) * r1
    for i in range(k): x, y, a = l.at(i * g + sh * g / gap); box((.075, t + .012, w * .86), mat(mk, .5), .006, parent=empty((x, y, 0), (0, 0, math.degrees(a)), parent))
    pulley(parent, *c1, r1, w + .09, turn, m); pulley(parent, *c2, r2, w + .09, turn * r1 / r2, m); return l
def sprocket(parent, x, y, R, N, p, w, deg, m, holes=4):
    """골 하나의 가운데가 0도에 온다"""
    e = spin(parent, x, y, deg); P = []
    for i in range(N * 8): a = i / (N * 8) * tau; c = math.cos(a * N); P.append(((R - .06 * p - .34 * p * (c if c > 0 else c * .95)) * math.cos(a), (R - .06 * p - .34 * p * (c if c > 0 else c * .95)) * math.sin(a)))
    prism(P, w, m, .005, parent=e); disc_(R * .27, w * 2.6, dark(), -w * 1.3, parent=e)
    for i in range(holes): a = (i + .5) * tau / holes; disc_(R * .17, .01, black(), w / 2 + .001, .002, parent=e, x=R * .56 * math.cos(a), y=R * .56 * math.sin(a))
    return e
def capsule(L, r, n=9): return [(L / 2 + r * math.cos(a), r * math.sin(a)) for a in np.linspace(-pi / 2, pi / 2, n)] + [(-L / 2 - r * math.cos(a), -r * math.sin(a)) for a in np.linspace(-pi / 2, pi / 2, n)]
def chainlink(parent, x, y, deg, p, w, outer, pin=True):
    e = empty((x, y, 0), (0, 0, deg), parent); z = w * (.95 if outer else .62); P = capsule(p, p * .36)
    for q in (-1, 1): prism(P, w * .28, iron() if outer else mat('#59616b', .35, 1), .004, parent=e, loc=(0, 0, q * z))
    if pin and outer:
        for q in (-1, 1): cyl(p * .15, w * 2.5, brass(), .004, n=20, parent=e, loc=(q * p / 2, 0, -w * 1.25))
def chaindrive(parent, c1, n1, n2, p, D, phi, turn=0, w=.07, m1=None, m2=None, extra=None):
    """체인과 스프로킷. 고리 길이가 마디의 짝수 배가 되도록 축 사이 거리를 조금 맞춘다. 돌려주는 값: 둘째 축의 자리"""
    r1, r2 = n1 * p / tau, n2 * p / tau; ph = math.radians(phi); mk = lambda d: Loop(c1, r1, (c1[0] + d * math.cos(ph), c1[1] + d * math.sin(ph)), r2)
    k = 2 * round(mk(D).L / p / 2); a, b = r1 + r2 + .01, D * 1.5
    for _ in range(50):
        c = (a + b) / 2
        if mk(c).L < k * p: a = c
        else: b = c
    l = mk(a); sh = math.radians(turn) * r1; S = [sprocket(parent, *c1, r1, n1, p, w, math.degrees(l.phi + l.b + sh / r1), m1 or brass()), sprocket(parent, *l.c2, r2, n2, p, w, math.degrees(l.phi - l.b + (sh - l.s2) / r2), m2 or brass())]
    J = [l.at(i * p + sh)[:2] for i in range(k)]
    for i in range(k): (x0, y0), (x1, y1) = J[i], J[(i + 1) % k]; chainlink(parent, (x0 + x1) / 2, (y0 + y1) / 2, math.degrees(math.atan2(y1 - y0, x1 - x0)), p, w, i % 2)
    return l.c2
def cam(parent, x, y, deg, r0=.16, d=.24, r1=.08, w=.15, m=None, rr=.07):
    """달걀 모양 캠. 돌려주는 값: 캠 위에 얹힌 롤러의 중심 높이"""
    e = spin(parent, x, y, deg); b = math.acos((r0 - r1) / d); P = [(r0 * math.cos(a), r0 * math.sin(a)) for a in np.linspace(b, tau - b, 60)] + [(d + r1 * math.cos(a), r1 * math.sin(a)) for a in np.linspace(-b, b, 24)]; m = m or brass()
    prism(P, w, m, .014, parent=e); disc_(r0 * .55, w * 1.5, dark(), -w * .75, parent=e); disc_(r1 * .45, .012, black(), w / 2 - .002, .002, parent=e, x=d)
    Q = np.array([P[i] for i in range(len(P))] + [((1 - k) * P[-1][0] + k * P[0][0], (1 - k) * P[-1][1] + k * P[0][1]) for k in np.linspace(0, 1, 40)] + [((1 - k) * P[59][0] + k * P[60][0], (1 - k) * P[59][1] + k * P[60][1]) for k in np.linspace(0, 1, 40)]); c, s = math.cos(math.radians(deg)), math.sin(math.radians(deg)); X, Y = Q[:, 0] * c - Q[:, 1] * s, Q[:, 0] * s + Q[:, 1] * c; ok = np.abs(X) < rr
    return y + float((Y[ok] + np.sqrt(rr * rr - X[ok] ** 2)).max())
def bar(parent, a, b, r, m, z, t=.05):
    d = math.dist(a, b); prism(capsule(d, r, 13), t, m, .012, parent=empty(((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z), (0, 0, math.degrees(math.atan2(b[1] - a[1], b[0] - a[0]))), parent))
def fourbar(A, D, r, L, q, th):
    """크랭크 각도 th(도)일 때 핀 B, C의 자리"""
    a = math.radians(th); B = (A[0] + r * math.cos(a), A[1] + r * math.sin(a)); dx, dy = D[0] - B[0], D[1] - B[1]; d = math.hypot(dx, dy); u = (L * L - q * q + d * d) / (2 * d); h = math.sqrt(max(0, L * L - u * u)); return B, (B[0] + (u * dx - h * dy) / d, B[1] + (u * dy + h * dx) / d)
def linkage(parent, A, D, r, L, q, th, s=1, ground=True):
    B, C = fourbar(A, D, r, L, q, th); w = .06 * s; t = .045 * s
    if ground: bar(parent, A, D, w, dark(), 0, t)
    bar(parent, A, B, w * 1.15, paint('#ff8a2a'), t * 1.25, t); bar(parent, B, C, w, iron(), t * 2.5, t); bar(parent, D, C, w * 1.1, paint('#2aa79b'), t * 1.25, t)
    for c, h in ((A, 2.6), (D, 2.6), (B, 4), (C, 4)): disc_(w * .62, t * h, brass(), 0, .008 * s, parent=parent, x=c[0], y=c[1])
    return B, C

def part4(kind):
    g = empty(); p = panel(g)
    if kind == 'friction': frwheel(p, -.3, .02, .42, .2); frwheel(p, .37, -.06, .25, .2, 20, body='#2aa79b')
    if kind == 'gear': n1, n2, R = 16, 10, .37; R2 = R * n2 / n1; f = -12; gearw(p, -.27, .03, R, n1, .17, 8); D = R + R2; gearw(p, -.27 + D * math.cos(math.radians(f)), .03 + D * math.sin(math.radians(f)), R2, n2, .17, mesh2(f, 8, n1, n2), brass(), 0)
    if kind == 'belt': belt(p, (-.5, .04), .38, (.62, -.12), .2, .16, .05, 10)
    if kind == 'chain': p2 = empty((0, 0, 0), (0, 0, 0), p); chaindrive(p2, (-.5, .04), 14, 8, .155, 1.06, -8, 0, .075)
    if kind == 'cam': h = cam(p, -.02, -.24, 28, .25, .36, .12, .2, None, .1); disc_(.09, .7, steel(), -.5, parent=p, x=-.02, y=-.24); disc_(.1, .1, dark(), -.05, parent=p, x=-.02, y=h); tube([(-.02, h + .03, -.09), (-.02, .56, -.09)], .05, steel(), False, parent=p)
    if kind == 'link': linkage(empty((.04, -.26, 0), (0, 0, 0), p), (-.66, 0), (.5, 0), .27, 1.08, .5, 118, 1.45)
    return g

# ── 물건 ──
def cake(state='fixed', t=0):
    """케이크 진열대: 전동기의 작은 바퀴가 큰 바퀴에 맞닿아 돌린다. 60도마다 같은 모습"""
    g = empty((0, 0, 0)); fx = state == 'fixed'; pk = paint('#f58aa0'); cr = mat('#fff3dc', .5, coat=.3); a = t * 60; cx = .3
    box((2.2, 1.5, .16), cr, .06, parent=g, loc=(.08, .02, .08)); box((2.24, 1.54, .05), pk, .02, parent=g, loc=(.08, .02, .05)); cyl(.12, .62, steel(), .02, parent=g, loc=(cx, 0, .12))
    box((.5, .5, .2), paint('#2aa79b'), .05, parent=g, loc=(-.6, 0, .24)); cyl(.06, .46, steel(), .015, parent=g, loc=(-.6, 0, .28)); ball(.045, mat('#ff5a3c', .3, emit=.5), parent=g, loc=(-.72, -.25, .25))
    if fx: frwheel(empty((cx, 0, .48), (0, 0, 0), g), 0, 0, .69, .2, a, n=6); frwheel(empty((cx - .92, 0, .48), (0, 0, 0), g), 0, 0, .23, .2, -a * 3 + 45, body='#ffc62e')
    p = empty((cx, 0, .7), (0, 0, a) if fx else (4, -7, 20), g); cyl(.6, .06, mat('#fffaf0', .2, coat=1), .02, parent=p); torus(.6, .025, brass(), parent=p, loc=(0, 0, .03))
    cyl(.43, .24, mat('#c98a4b', .8, bump=('noise', .3, 14)), .03, parent=p, loc=(0, 0, .06)); cyl(.45, .26, mat('#fff6ea', .4, sss=.2), .06, parent=p, loc=(0, 0, .22))
    for i in range(6):
        q = i * tau / 6; ball(.085, mat('#e3283a', .25, coat=1), (1, 1, 1.15), parent=p, loc=(.31 * math.cos(q), .31 * math.sin(q), .54)); ball(.09, mat('#f7a8b8', .4), (1, 1, 1.3), parent=p, loc=(.44 * math.cos(q + .52), .44 * math.sin(q + .52), .36))
    ball(.1, mat('#e3283a', .25, coat=1), (1, 1, 1.2), parent=p, loc=(0, 0, .56))
    if not fx: torus(.2, .05, rub(), parent=g, loc=(-.72, -.98, .05)); tube([(.02 + .2 * math.cos(q), -1.02 + .13 * math.sin(q), .05) for q in np.linspace(.4, 3.4, 9)], .05, rub(), parent=g)
    return g
def clock(state='fixed', t=0):
    """시계: 바늘을 돌리는 기어 두 개가 닳았다"""
    g = empty(); g.scale = (.95,) * 3; fx = state == 'fixed'; wd = wood('#b9692f', 'z'); z0 = 1.24; m = -360 * t
    P = [(-.78, .1 - z0), (.78, .1 - z0)] + [(.78 * math.cos(a), .78 * math.sin(a)) for a in np.linspace(0, pi, 40)]; prism(P, .5, wd, .05, parent=panel(g, (0, .1, z0))); box((1.8, .74, .16), wood('#8d4f25', 'x'), .05, parent=g, loc=(0, .1, .08))
    p = panel(g, (0, -.15, z0)); disc_(.67, .05, brass(), 0, .02, parent=p); disc_(.61, .06, mat('#fff6e0', .5), 0, .01, parent=p)
    for i in range(12): a = i * tau / 12; box((.09 if i % 3 == 0 else .05, .035 if i % 3 == 0 else .02, .02), mat('#5b3a20', .5), .004, parent=empty((.53 * math.cos(a), .53 * math.sin(a), .065), (0, 0, i * 30), p))
    f = -62; D = .5; q = (D * math.cos(math.radians(f)), D * math.sin(math.radians(f)))
    disc_(.045, .3, dark(), 0, parent=p); disc_(.04, .2, dark(), 0, parent=p, x=q[0], y=q[1])
    if fx: gearw(empty((0, 0, .12), parent=p), 0, 0, .3, 18, .07, m, mat('#f2b233', .25, 1)); gearw(empty((0, 0, .12), parent=p), *q, .2, 12, .07, mesh2(f, m, 18, 12), iron(), 2)
    for L, r, d, z, c in ((.3, .034, 60 - 30 * t if fx else -112, .235, '#3a2418'), (.5, .026, 90 + m if fx else -76, .275, '#d8372a')): e = empty((0, 0, z), (0, 0, d), p); prism([(-.09, -r), (L * .8, -r * 1.2), (L, 0), (L * .8, r * 1.2), (-.09, r)], .022, paint(c), .005, parent=e)
    disc_(.05, .05, brass(), .28, parent=p); ball(.11, brass(), parent=g, loc=(0, .1, z0 + .82)); torus(.12, .026, brass(), parent=g, loc=(0, .1, z0 + .96), rot=(90, 0, 0))
    if not fx:
        e = empty((-.62, -.72, .05), (0, 0, 20), g); gearw(e, 0, 0, .2, 12, .07, 0, iron(), 2)
        for x, y, a in ((-.2, -.86, 20), (-.05, -.68, 70), (.12, -.9, -30)): box((.07, .05, .06), steel(), .012, parent=empty((x, y, .03), (0, 0, a), g))
    return g
def fan(state='fixed', t=0):
    """환풍기: 아래 전동기와 위 날개를 잇는 벨트가 끊어졌다. 72도마다 같은 모습"""
    g = empty(); g.scale = (.96,) * 3; fx = state == 'fixed'; bl = paint('#3a78c4'); z1 = 1.36; zm = .36; a = t * 72
    box((1.75, 1.0, .12), bl, .04, parent=g, loc=(0, 0, .06)); p = panel(g, (0, .16, z1)); R = .7
    for s in (-1, 1): box((.14, 1.72, .3), bl, .035, parent=p, loc=(s * .8, -.02, 0)); box((1.74, .14, .3), bl, .035, parent=p, loc=(0, s * .8 + .0, 0))
    lathe([(R, -.13), (R + .05, -.13), (R + .05, .13), (R, .13), (R, -.13)], steel(), 96, parent=p)
    for s in (-1, 1):
        for q in (-1, 1): prism([(0, 0), (.3, 0), (0, .3)], .1, bl, .02, parent=empty((-.74 * s, -.74 * q, 0), (0, 0, 0), p)).scale = (s, q, 1)
        box((.09, .56, .16), dark(), .02, parent=g, loc=(s * .8, .16, .32))
    w = spin(p, 0, 0, a if fx else 16)
    for i in range(5): e = empty((0, 0, 0), (0, 0, i * 72), w); b = empty((.36, 0, -.02), (24, 0, 0), e); prism([(-.24, -.08), (.05, -.17), (.27, -.2), (.31, -.02), (.27, .17), (0, .13), (-.24, .07)], .03, paint('#ffb52e'), .01, parent=b)
    disc_(.15, .16, dark(), -.08, parent=w); box((1.5, .08, .05), steel(), .015, parent=p, loc=(0, 0, .16)); disc_(.13, .1, steel(), .13, parent=p)
    yb = -.24; f = panel(g, (0, yb, 0)); disc_(.05, .36, steel(), -.3, parent=f, x=0, y=z1); mo = panel(g, (0, .36, zm)); disc_(.22, .5, paint('#d8553a'), 0, .05, parent=mo)
    for k in range(4): torus(.222, .016, paint('#b8432c'), parent=mo, loc=(0, 0, .1 + k * .1))
    disc_(.05, .7, steel(), 0, parent=mo); box((.5, .5, .1), dark(), .02, parent=g, loc=(0, .1, .15))
    if fx: belt(f, (0, z1), .27, (0, zm), .135, .1, .04, a, .27 * math.radians(72))
    else: tube([(-.62, -.62, .06), (-.3, -.78, .06), (-.02, -.6, .06), (.28, -.7, .06), (.42, -.5, .07), (.7, -.62, .06)], .045, rub('#30343b'), parent=g, squash=1.3)
    return g
def rear(state='fixed', t=0):
    """자전거 뒷바퀴: 페달과 바퀴를 잇는 체인이 끊어졌다. 페달 한 바퀴에 바퀴는 한 바퀴 반"""
    g = empty((0, 0, 0)); g.scale = (.9,) * 3; fx = state == 'fixed'; gr = paint('#1f9e8f'); c = .76; xc = .74; zc = .58; p_ = .108; y = -.17; a = -360 * t if fx else 0; al = steel()
    f = panel(g, (0, y, 0)); n1, n2 = 18, 12; phi = math.degrees(math.atan2(c - zc, -1.4))
    if fx: q = chaindrive(f, (xc, zc), n1, n2, p_, 1.4, phi, a, .045, mat('#f2b233', .25, 1), mat('#c9d3dc', .25, 1))
    else: q = (xc + 1.4 * math.cos(math.radians(phi)), zc + 1.4 * math.sin(math.radians(phi)))
    xw, c = q; w = spin(panel(g, (xw, .08, c)), 0, 0, a * n1 / n2); torus(.66, .08, rub('#2d3036'), 96, parent=w); lathe([(.5, -.05), (.54, -.07), (.6, -.07), (.61, -.05), (.61, .05), (.6, .07), (.54, .07), (.5, .05), (.5, -.05)], al, 96, parent=w)
    for i in range(24): u = i * tau / 24; b = u + (.5 if i % 4 < 2 else -.5); z = .08 if i % 2 else -.08; tube([(.08 * math.cos(b), .08 * math.sin(b), z), (.51 * math.cos(u), .51 * math.sin(u), 0)], .011, al, False, 8, parent=w)
    for i in range(4): u = i * tau / 4 + .4; ball(.062, paint('#ffc62e'), (1, 1, .5), parent=w, loc=(.36 * math.cos(u), .36 * math.sin(u), 0))
    disc_(.09, .26, dark(), -.13, parent=w); disc_(.035, .62, brass(), -.3, parent=panel(g, (xw, .05, c)))
    for s in (-1, 1): yy = .05 + .19 * s if s > 0 else -.06; tube([(xw, yy, c), (xc, .05 + .07 * s, zc)], .042, gr, False, parent=g); tube([(xw, yy, c), (xc - .32, .05 + .06 * s, 1.72)], .034, gr, False, parent=g)
    tube([(xc, .05, zc), (xc - .36, .05, 1.92)], .062, gr, False, parent=g); tube([(xc, .05, zc), (xc + .42, .05, 1.1)], .07, gr, False, parent=g); tube([(xc - .33, .05, 1.76), (xc + .3, .05, 1.76)], .055, gr, False, parent=g)
    tube([(xc - .36, .05, 1.92), (xc - .4, .05, 2.08)], .035, al, False, parent=g); tube([(xc - .72, .05, 2.13), (xc - .4, .05, 2.12), (xc - .1, .05, 2.1)], [.13, .1, .05], mat('#8a4a26', .42, coat=.35), parent=g, squash=.6)
    disc_(.075, .3, dark(), -.12, parent=panel(g, (xc, .02, zc))); k = spin(panel(g, (xc, y - .09, zc)), 0, 0, a - 52)
    bar(k, (0, 0), (.36, 0), .045, al, .02, .05); disc_(.06, .08, dark(), -.02, parent=k); ca = math.radians(a - 52); disc_(.05, .2, dark(), -.1, parent=panel(g, (xc, y, zc)))
    for s in (1, -1): P = (xc + s * .36 * math.cos(ca), (y - .24) if s > 0 else .3, zc + s * .36 * math.sin(ca)); box((.26, .2, .07), mat('#3a3f47', .5), .02, parent=g, loc=P); box((.1, .02, .03), mat('#ff8a2a', .15, coat=1), .004, parent=g, loc=(P[0], P[1] - .1, P[2]))
    b = panel(g, (xc, .22, zc)); bar(spin(b, 0, 0, a - 52), (0, 0), (-.36, 0), .045, al, 0, .05)
    [box((.3, .42, .1), wood('#b9743a', 'x'), .03, parent=g, loc=(xw + q_ * .36, .06, .05)) for q_ in (-1, 1)]; box((.22, .4, .34), wood('#b9743a', 'z'), .03, parent=g, loc=(xc + .26, .3, .17)); tube([(xc + .26, .3, .3), (xc + .1, .12, zc - .04)], .04, dark(), False, parent=g)
    if not fx:
        J = [(-.95 + i * .15 + .0, -.78 + .1 * math.sin(i * .9)) for i in range(11)]; fl = empty((0, 0, .05), (0, 0, 0), g)
        for i in range(10): (x0, y0), (x1, y1) = J[i], J[i + 1]; chainlink(fl, (x0 + x1) / 2, (y0 + y1) / 2, math.degrees(math.atan2(y1 - y0, x1 - x0)), math.dist(J[i], J[i + 1]), .05, i % 2)
    return g
def puppet(state='fixed', t=0):
    """병아리 인형 상자: 손잡이를 돌리면 병아리를 밀어 올리던 캠이 빠졌다"""
    g = empty(); g.scale = (.92,) * 3; fx = state == 'fixed'; rd = paint('#d8453a'); wd = wood('#c98a4b', 'x'); H = 1.06; zc = .44; a = -360 * t + 200
    box((1.6, .9, .1), rd, .035, parent=g, loc=(0, .1, .05)); box((1.6, .9, .1), rd, .035, parent=g, loc=(0, .1, H)); box((1.4, .05, H - .1), wood('#8a5a2e', 'x'), .01, parent=g, loc=(0, .5, H / 2))
    for s in (-1, 1): box((.1, .84, H - .06), rd, .03, parent=g, loc=(s * .74, .1, H / 2)); [ball(.05, brass(), parent=g, loc=(s * .74, -.34, z)) for z in (.05, H)]
    for i in range(7): prism([(-.1, .05), (.1, .05), (0, -.12)], .02, paint(('#ffc62e', '#fff4d6')[i % 2]), .004, parent=panel(g, (-.6 + i * .2, -.36, H - .06)))
    f = panel(g, (0, -.16, 0)); disc_(.045, .74, steel(), -.6, parent=f, x=0, y=zc)
    y = cam(f, 0, zc, a, .17, .25, .085, .16, brass(), .075) if fx else zc + .1
    if fx: disc_(.075, .1, dark(), -.05, parent=f, x=0, y=y)
    k = spin(f, 0, zc, a - 90 if fx else -60, .2); bar(k, (0, 0), (.24, 0), .032, steel(), 0, .035); disc_(.05, .16, paint('#ffc62e'), .01, parent=k, x=.24); disc_(.05, .06, dark(), -.02, parent=k)
    yc = -.16 if fx else -.06; tilt = (0, 0, 0) if fx else (0, 16, 0); b = empty((0, yc, y if fx else .82), tilt, g); tube([(0, 0, .02), (0, 0, .92)], .038, steel(), False, parent=b) if fx else tube([(0, 0, .22), (0, 0, .5)], .038, steel(), False, parent=b)
    lathe([(.05, 0), (.11, 0), (.11, .05), (.05, .05), (.05, 0)], brass(), 40, parent=g, loc=(0, yc, H + .05)) if fx else 0
    c = empty((0, .0, .9 if fx else .42), (0, 0, 0), b); yl = '#ffcf3a'
    p, lo, st = grid((-.5, -.45, -.1), (.5, .45, .85), 120); d = smin(ell(p, (0, 0, .24), (.34, .3, .26)), ell(p, (0, -.04, .56), (.23, .22, .21)), .1); d = smin(d, cap(p, (.0, .24, .3), (0, .36, .44), .08, .03), .08)
    for s in (-1, 1): d = smin(d, ell(p, (s * .33, .0, .25), (.07, .16, .12)), .03)
    iso(d, lo, st, mat(yl, .55, sss=.15, bump=('noise', .1, 40)), parent=c)
    for s in (-1, 1): ball(.036, mat('#1d1512', .08, coat=1), parent=c, loc=(s * .09, -.235, .6)); ball(.011, mat('#fff', .2, emit=1), parent=c, loc=(s * .09 - .012, -.268, .614)); ball(.04, mat('#ff9a7a', .6), (1, .4, .7), parent=c, loc=(s * .15, -.2, .53)); tube([(s * .1, -.12, .02), (s * .12, -.3, -.01)], [.05, .04], mat('#ff8a2a', .4), False, parent=c, squash=.5)
    lathe([(0, .11), (.03, .06), (.06, 0)], mat('#ff8a2a', .3, coat=.6), 24, parent=c, loc=(0, -.24, .54), rot=(90, 0, 0)); [ball(.06, paint('#d8453a'), (1.2, .6, .8), parent=c, loc=(s * .06, -.26, .37)) for s in (-1, 1)]
    for i in (-1, 0, 1): tube([(i * .02, 0, .75), (i * .06, .02, .86)], [.025, .012], mat(yl, .55), False, 10, parent=c)
    if not fx: e = empty((.62, -.72, .08), (0, 0, 24), g); cam(e, 0, 0, 0, .17, .25, .085, .14, mat('#b08a3a', .5, 1, bump=('noise', .3, 20)))
    return g
def wiper(state='fixed', t=0):
    """버스 앞창 와이퍼: 전동기와 와이퍼를 잇는 막대들이 빠졌다"""
    g = empty(); g.scale = (1.0,) * 3; fx = state == 'fixed'; ye = paint('#ffc22e'); y = -.36
    p, lo, st = grid((-1.02, -.5, -.1), (1.02, .62, 2.12), 150); d = smax(rbox(p, (0, .1, 1.1), (.92, .46, .95), .17), -rbox(p, (0, -.36, .8), (.74, .1, .3), .06), .02); d = smax(d, -rbox(p, (0, -.36, 1.5), (.8, .06, .4), .1), .02); iso(d, lo, st, ye, parent=g)
    box((1.46, .03, .58), mat('#39424d', .6), .01, parent=g, loc=(0, -.262, .8)); box((1.58, .03, .78), mat('#bfe6f5', .05, 0, coat=1), .02, parent=g, loc=(0, -.298, 1.5)); box((1.9, .16, .15), dark(), .06, parent=g, loc=(0, -.36, .24)); box((1.3, .05, .07), mat('#fff4d6', .4), .02, parent=g, loc=(0, -.36, 2.0))
    prism([(-.5, -.3), (-.3, -.3), (.05, .32), (-.15, .32)], .01, mat('#ffffff', .1, coat=1, alpha=.4), .002, parent=panel(g, (-.2, -.318, 1.5)))
    for s in (-1, 1): disc_(.11, .06, steel(), 0, parent=panel(g, (s * .72, -.34, .42))); ball(.095, mat('#fff3b8', .1, coat=1, emit=.35), (1, .5, 1), parent=g, loc=(s * .72, -.39, .42)); cyl(.17, .3, rub(), .04, parent=g, loc=(s * .62, .1, .17), rot=(0, 90, 0)) if 0 else 0; tube([(s * .93, -.2, 1.62), (s * 1.08, -.3, 1.62)], .025, dark(), False, parent=g); box((.09, .06, .28), dark(), .025, parent=g, loc=(s * 1.1, -.3, 1.5))
    for x, z in ((-.62, 1.74), (-.5, 1.3), (-.66, 1.45), (.58, 1.76), (.66, 1.5), (.4, 1.8), (-.35, 1.82), (.7, 1.25)): ball(.028, mat('#8fd4f2', .02, coat=1), (1, .5, 1.3), parent=g, loc=(x, -.32, z))
    f = panel(g, (0, y, 0)); A, D = (-.52, .7), (.3, .7); th = -360 * t + 60; mo = (.18, .79, .33)
    for c in (A, D): disc_(.05, .12, steel(), -.1, .01, parent=f, x=c[0], y=c[1])
    disc_(.15, .05, dark(), -.09, parent=f, x=A[0], y=A[1])
    if fx: B, C = linkage(f, A, D, *mo, th, .95, False); ang = math.degrees(math.atan2(C[1] - D[1], C[0] - D[0])) - 17
    else: ang = 152
    w = spin(f, *D, ang, .16); disc_(.055, .08, dark(), -.05, parent=w); tube([(0, 0, 0), (.5, 0, .02), (.78, 0, 0)], [.032, .024, .02], dark(), parent=w)
    box((.74, .05, .03), rub('#20242a'), .012, parent=w, loc=(.72, 0, -.02)); box((.62, .03, .04), steel(), .01, parent=w, loc=(.72, 0, .015))
    if not fx: fl = empty((0, 0, .05), (0, 0, 0), g); bar(fl, (-.75, -.8), (-.1, -.66), .055, steel(), 0); bar(fl, (.2, -.72), (.5, -.86), .055, paint('#2aa79b'), 0)
    return g
ITEMS4 = dict(cake=cake, clock=clock, fan=fan, rear=rear, puppet=puppet, wiper=wiper)

def turnarrow(parent, x, y, r, a0, a1, m, z=.2, both=False):
    """둥근 화살표 (a0 → a1 도)"""
    P = [(x + r * math.cos(math.radians(a)), y + r * math.sin(math.radians(a)), z) for a in np.linspace(a0, a1, 24)]; tube(P, .035, m, False, parent=parent, cap=False)
    for a, s in ((a1, 1 if a1 > a0 else -1),) + (((a0, -1 if a1 > a0 else 1),) if both else ()): q = math.radians(a); e = empty((x + r * math.cos(q), y + r * math.sin(q), z), (0, 0, a + (0 if s > 0 else 180)), parent); cyl(.1, .2, m, .008, r2=.012, parent=e, rot=(-90, 0, 0), loc=(0, -.02, 0))
def twoway(parent, a, b, m, z=.2):
    """양쪽 화살표: 두 축 사이의 거리"""
    d = math.dist(a, b); e = empty(((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z), (0, 0, math.degrees(math.atan2(b[1] - a[1], b[0] - a[0]))), parent); h = min(.2, d * .4); tube([(-d / 2 + h, 0, 0), (d / 2 - h, 0, 0)], .035, m, False, parent=e, cap=False) if d > .42 else 0
    for s in (-1, 1): cyl(.1, h, m, .008, r2=.012, parent=e, loc=(s * (d / 2 - h), 0, 0), rot=(0, 90 * s, 0))
def cut4(kind):
    """살펴보기: 부품이 들어갈 빈 자리. 축은 주황 테, 움직임은 빨간 화살표, 두 축 사이는 파란 화살표"""
    o, ar, bl = mat('#ff9a4a', .4, emit=.6), mat('#e8492a', .4, emit=.3), mat('#2f8fe0', .4, emit=.3); g = empty((0, 0, 0), (0, 0, -12)); p = panel(g)
    board = dict(cake=mat('#fff3dc', .5), clock=wood('#b9692f', 'x'), fan=paint('#3a78c4', .5), rear=mat('#e9dcc0', .6), puppet=wood('#8a5a2e', 'x'), wiper=mat('#39424d', .6))[kind]; box((2.72, 1.72, .14), board, .06, parent=p, loc=(0, 0, -.12))
    def axis(x, y, L=.4): disc_(.09, L, steel(), -.1, .02, parent=p, x=x, y=y); torus(.16, .035, o, parent=p, loc=(x, y, .0))
    if kind == 'cake': axis(-.32, -.05); axis(.32, -.05); twoway(p, (-.2, -.05), (.2, -.05), bl, .1); turnarrow(p, -.32, -.05, .52, 60, 250, ar); turnarrow(p, .32, -.05, .52, 120, -70, ar)
    if kind == 'clock':
        axis(-.32, -.05); axis(.32, -.05); twoway(p, (-.2, -.05), (.2, -.05), bl, .1); disc_(.0, .0, o, parent=p) if 0 else 0
        for i in range(12): a = i * tau / 12; box((.09, .04, .03), mat('#fff6e0', .5), .004, parent=empty((-.32 + .72 * math.cos(a), -.05 + .72 * math.sin(a), -.03), (0, 0, i * 30), p))
        for L, r, d, c in ((.42, .045, 150, '#3a2418'), (.62, .035, 90, '#d8372a')): prism([(-.09, -r), (L * .8, -r * 1.2), (L, 0), (L * .8, r * 1.2), (-.09, r)], .03, paint(c), .005, parent=empty((-.32, -.05, .3), (0, 0, d), p))
        turnarrow(p, .32, -.05, .42, -110, 90, ar)   # 바늘과 반대로 돈다
    if kind == 'fan':
        A, B = (-.88, -.42), (.8, .3); axis(*A); axis(*B); twoway(p, (-.68, -.335), (.6, .215), bl, .1); w = empty((B[0], B[1], -.02), (0, 0, 10), p)
        for i in range(5): e = empty((0, 0, 0), (0, 0, i * 72), w); prism([(.14, -.06), (.34, -.13), (.46, -.1), (.46, .08), (.3, .1), (.14, .05)], .03, paint('#ffb52e'), .008, parent=e)
        turnarrow(p, *A, .34, 100, 290, ar)
    if kind == 'rear':
        A, B = (.9, -.36), (-.78, .1); axis(*A); axis(*B); twoway(p, (.7, -.305), (-.58, .045), bl, .1); torus(.62, .09, rub('#2d3036'), 96, parent=p, loc=(B[0], B[1], .0)); torus(.52, .03, steel(), 96, parent=p, loc=(B[0], B[1], .0)); bar(p, A, (A[0] + .1, A[1] + .55), .05, steel(), .32); box((.34, .1, .2), mat('#3a3f47', .5), .02, parent=p, loc=(A[0] + .1, A[1] + .55, .42)); turnarrow(p, *A, .36, 60, -120, ar)
    if kind == 'puppet':
        axis(0, -.5); turnarrow(p, 0, -.5, .36, 20, -200, ar); box((2.3, .14, .3), paint('#d8453a'), .03, parent=p, loc=(0, .56, .05)); tube([(0, .84, .12), (0, .16, .12)], .06, steel(), False, parent=p); disc_(.12, .14, dark(), .05, parent=p, x=0, y=.12); twoway(p, (.42, -.05), (.42, .45), ar, .15)
    if kind == 'wiper':
        A, B = (-.8, -.4), (.55, -.4); axis(*A); axis(*B); turnarrow(p, *A, .38, 60, -220, ar); w = empty((B[0], B[1], .28), (0, 0, 90), p); tube([(0, 0, 0), (.6, 0, 0)], .045, dark(), False, parent=w); box((.8, .08, .05), rub('#20242a'), .012, parent=w, loc=(.72, 0, -.02)); turnarrow(p, *B, .84, 132, 48, ar, .1, True)
    return g
