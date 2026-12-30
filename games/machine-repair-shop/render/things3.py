"""블록 브레이크, 디스크 브레이크와 자전거 앞바퀴, 오토바이 앞바퀴"""
from things2 import *

# ── 부품 ──
def blockbrake(parent, gap=.17, s=1, blk='#e2572b', cable=True):
    """바퀴 테를 양옆에서 미는 브레이크. x가 바퀴 축 방향, 원점이 테의 자리, gap은 블록 안쪽 면까지의 거리"""
    g = empty(parent=parent); g.scale = (s,) * 3; m = steel(); k = gap - .17
    for q in (-1, 1):
        y = .035 * q; tube([(-.1 * q, y, .66), (.02 * q, y, .57), (.3 * q + k * q * .4, y, .5), (.46 * q + k * q * .8, y, .3), (.43 * q + k * q, y, .08), (.41 * q + k * q, y, -.05)], [.05, .075, .07, .065, .062, .055], m, parent=g, squash=.8)
        e = empty(((gap + .0) * q, 0, 0), (0, 0, 0), g); box((.1, .52, .17), mat(blk, .6, bump=('noise', .1, 30)), .03, parent=e, loc=(.05 * q, 0, 0)); box((.05, .46, .13), dark(), .02, parent=e, loc=(.115 * q, 0, 0))
        cyl(.045, .16, brass(), .012, parent=e, loc=(.12 * q if q > 0 else -.28, 0, 0), rot=(0, 90, 0))
    cyl(.1, .2, brass(), .025, parent=g, loc=(0, .1, .57), rot=(90, 0, 0)); hexnut(.07, .05, 0, dark(), parent=g, loc=(0, -.1, .57), rot=(90, 0, 0))
    cyl(.05, .16, dark(), .015, parent=g, loc=(-.1, -.035, .66))
    if cable: tube([(-.1, -.035, .8), (-.1, -.03, .95), (-.02, 0, 1.12)], .026, mat('#2b2f36', .5), parent=g)
    return g
def disk(parent, R=.5, m=None):
    """브레이크 디스크. z가 축"""
    m = m or steel(); lathe([(R * .56, -.022), (R - .008, -.022), (R, -.014), (R, .014), (R - .008, .022), (R * .56, .022), (R * .56, -.022)], m, 96, parent=parent); h = mat('#191d22', .7)
    for i in range(20):
        a = i * tau / 20; r = R * (.7 if i % 2 else .87); cyl(R * .042, .052, h, .002, parent=parent, loc=(r * math.cos(a), r * math.sin(a), -.026))
    for i in range(5): a = i * tau / 5; e = empty((0, 0, 0), (0, 0, i * 72), parent); box((R * .32, R * .17, .035), dark(), .012, parent=e, loc=(R * .5, 0, 0)); cyl(R * .05, .06, brass(), .01, parent=e, loc=(R * .4, 0, -.04))
def padbrake(parent, sq=0, s=1, c='#d8372a', hose=True):
    """디스크 가장자리를 양쪽에서 누르는 몸체. 원점이 디스크 가장자리, 디스크 중심은 -x 쪽, z가 축"""
    g = empty(parent=parent); g.scale = (s,) * 3; p = paint(c)
    box((.17, .5, .34), p, .05, parent=g, loc=(.14, 0, 0))
    for q in (-1, 1):
        box((.32, .46, .12), p, .045, parent=g, loc=(-.02, 0, .14 * q)); box((.2, .34, .05), mat('#3a3029', .8, bump=('noise', .15, 40)), .012, parent=g, loc=(-.1, 0, (.062 - .034 * sq) * q))
        for y in (-.12, .12): cyl(.075, .05, steel(), .015, parent=g, loc=(-.04, y, .19 * q if q > 0 else -.24))
    if hose: cyl(.045, .1, brass(), .012, parent=g, loc=(.12, .24, -.06), rot=(-90, 0, 0)); tube([(.12, .32, -.06), (.14, .5, -.08), (.05, .68, -.1), (-.12, .78, -.1)], .034, mat('#f2b233', .5), parent=g)
    return g
def part3(kind):
    g = empty()
    if kind == 'block': e = empty((0, 0, -.36), (4, 0, 26), g); blockbrake(e, .15, 1.12, cable=False)
    if kind == 'disc': e = empty((-.1, 0, -.1), (62, 0, -26), g); disk(e, .62); a = empty((0, 0, 0), (0, 0, 24), e); padbrake(empty((.6, 0, 0), (0, 0, 0), a), 0, .86, hose=False)
    return g

# ── 물건: t 앞 절반은 브레이크를 놓고 도는 모습, 뒤 절반은 잡은 모습. 각각 72도를 8장으로 나눈다 ──
def bike(state='fixed', t=0):
    """자전거 앞바퀴: 테를 미는 브레이크 블록이 떨어졌다"""
    fx = state == 'fixed'; turn = -(t * 2 % 1) * 72; hold = t >= .5; g = empty((.05, 0, 0), (0, 0, -30)); g.scale = (.88,) * 3; gr = paint('#1f9e8f'); c = .8
    w = empty((0, 0, c), (0, turn, 0), g); torus(.7, .085, rub('#2d3036'), 96, parent=w, rot=(90, 0, 0)); al = steel()
    lathe([(.52, -.055), (.56, -.075), (.63, -.075), (.65, -.05), (.65, .05), (.63, .075), (.56, .075), (.52, .055), (.52, -.055)], al, 96, parent=w, rot=(90, 0, 0))
    for i in range(20):
        a = i * tau / 20; b = a + (.5 if i % 4 < 2 else -.5); y = .1 if i % 2 else -.1; tube([(.09 * math.cos(b), y, .09 * math.sin(b)), (.53 * math.cos(a), 0, .53 * math.sin(a))], .011, al, False, 8, parent=w)
    for i in range(5): a = i * tau / 5 + .3; ball(.065, paint('#ffc62e'), (1, .5, 1), parent=w, loc=(.36 * math.cos(a), 0, .36 * math.sin(a)))
    cyl(.1, .26, dark(), .03, parent=w, loc=(0, .13, 0), rot=(90, 0, 0)); cyl(.035, .5, brass(), .01, parent=g, loc=(0, .25, c), rot=(90, 0, 0))
    for s in (-1, 1): hexnut(.06, .05, 0, brass(), parent=g, loc=(0, .22 * s + (.025 if s > 0 else -.0), c), rot=(90, 0, 0)); tube([(0, .185 * s, c), (.03, .2 * s, c + .4), (.1, .19 * s, c + .82), (.13, .13 * s, c + .95)], [.045, .055, .068, .07], gr, parent=g)
    box((.2, .36, .13), gr, .05, parent=g, loc=(.13, 0, c + .96)); tube([(.13, 0, c + .98), (.24, 0, c + 1.36)], .085, gr, False, parent=g); tube([(.23, 0, c + 1.32), (.26, 0, c + 1.42)], .1, dark(), False, parent=g)
    tube([(.12, -.5, c + 1.36), (.2, -.36, c + 1.42), (.26, 0, c + 1.43), (.2, .36, c + 1.42), (.12, .5, c + 1.36)], .045, steel(), parent=g); [tube([(.1, q * .54, c + 1.35), (.0, q * .72, c + 1.3)], .07, mat('#2b2f36', .5), False, parent=g) for q in (-1, 1)]
    [box((.34, .42, .12), wood('#b9743a', 'x'), .03, parent=g, loc=(q * .4, 0, .06)) for q in (-1, 1)]
    e = empty((-.17, 0, c + .575), (0, -16, 0), g); r = empty((0, 0, 0), (0, 0, 90), e)
    if fx: blockbrake(r, .083 if hold else .14, .92, cable=False); tube([(-.27, .02, c + 1.27), (-.3, .0, c + 1.42), (-.16, -.12, c + 1.52), (.12, -.3, c + 1.44)], .024, mat('#2b2f36', .5), parent=g)
    else:
        cyl(.05, .06, mat('#1c1512', .9), .002, parent=g, loc=(.03, 0, c + .97), rot=(0, -90, 0))
        for x, y, a in ((-.62, -.52, 30), (-.18, -.66, -24)): e = empty((x, y, .06), (8, 0, a), g); box((.3, .1, .1), mat('#6b3a2c', .85, bump=('noise', .5, 14)), .03, parent=e)
    return g
def moto(state='fixed', t=0):
    """오토바이 앞바퀴: 디스크를 눌러 줄 패드가 없다"""
    fx = state == 'fixed'; turn = -(t * 2 % 1) * 72; hold = t >= .5; g = empty((-.04, 0, 0), (0, 0, -24)); g.scale = (.88,) * 3; c = .78; w = empty((0, 0, c), (0, turn, 0), g); gold = mat('#e8a72c', .3, 1)
    lathe([(.52, -.15), (.6, -.19), (.69, -.17), (.76, -.09), (.78, 0), (.76, .09), (.69, .17), (.6, .19), (.52, .15), (.52, -.15)], rub('#2b2e34'), 96, parent=w, rot=(90, 0, 0))
    for i in range(20): e = empty((0, 0, 0), (0, i * 18, 0), w); [box((.05, .11, .03), rub('#1b1d21'), .008, parent=e, loc=(0, q * .11, .745), rot=(q * 30, 0, q * 25)) for q in (-1, 1)]
    lathe([(.46, -.14), (.54, -.16), (.55, -.13), (.55, .13), (.54, .16), (.46, .14), (.46, -.14)], gold, 96, parent=w, rot=(90, 0, 0))
    for i in range(5): a = math.radians(i * 72 + 18); tube([(.1 * math.cos(a), .02, .1 * math.sin(a)), (.49 * math.cos(a), .02, .49 * math.sin(a))], [.075, .05], gold, False, parent=w)
    cyl(.15, .3, dark(), .03, parent=w, loc=(0, .15, 0), rot=(90, 0, 0)); d = empty((0, -.215, 0), (90, 0, 0), w); disk(d, .43, None if fx else mat('#a9b0b6', .45, 1, bump=('noise', .2, 20))); cyl(.09, .12, dark(), .02, parent=w, loc=(0, -.13, 0), rot=(90, 0, 0))
    cyl(.05, .74, steel(), .01, parent=g, loc=(0, .37, c), rot=(90, 0, 0)); hexnut(.08, .06, 0, brass(), parent=g, loc=(0, -.38, c), rot=(90, 0, 0))
    rd = paint('#c8372c')
    for s in (-1, 1): tube([(0, .33 * s, c - .04), (.16, .33 * s, c + .5)], .062, dark(), False, parent=g); tube([(.15, .33 * s, c + .46), (.4, .33 * s, c + 1.34)], .043, steel(), False, parent=g)
    tube([(.87 * math.cos(a), 0, c + .87 * math.sin(a)) for a in np.linspace(.55, 2.4, 26)], .21, rd, False, 32, parent=g, squash=.2)
    tube([(.3, -.5, c + 1.32), (.38, -.33, c + 1.38), (.38, .33, c + 1.38), (.3, .5, c + 1.32)], .042, steel(), parent=g); [tube([(.29, q * .5, c + 1.32), (.2, q * .7, c + 1.28)], .068, mat('#2b2f36', .5), False, parent=g) for q in (-1, 1)]
    h = empty((.17, 0, c + 1.2), (0, -90, 0), g); lathe([(0, -.2), (.1, -.19), (.18, -.1), (.215, .04), (.215, .08), (.19, .1), (.0, .1)], rd, 64, parent=h); lathe([(0, .13), (.1, .12), (.18, .095)], mat('#fff3b8', .1, coat=1, emit=.35), 64, parent=h); torus(.195, .022, steel(), parent=h, loc=(0, 0, .095))
    box((.2, .86, .12), rd, .045, parent=g, loc=(.33, 0, c + 1.1), rot=(0, 16, 0))
    [box((.3, .5, .12), wood('#b9743a', 'x'), .03, parent=g, loc=(q * .42, 0, .06)) for q in (-1, 1)]
    if fx: a = empty((0, -.215, c), (90, 0, 0), g); b = empty((0, 0, 0), (0, 0, 150), a); padbrake(empty((.42, 0, 0), (0, 0, 0), b), 1 if hold else 0, .8, hose=False); tube([(-.42, -.24, c + .4), (-.4, -.3, c + .66), (-.12, -.36, c + .9), (.25, -.36, c + 1.05)], .024, mat('#f2b233', .5), parent=g)
    else:
        for x, y, a in ((-.72, -.62, 24), (-.22, -.8, -30)): e = empty((x, y, .05), (6, 0, a), g); box((.26, .16, .05), dark(), .015, parent=e); box((.22, .13, .04), mat('#5b4636', .9, bump=('noise', .5, 14)), .012, parent=e, loc=(0, 0, .045))
    return g
ITEMS3 = dict(bike=bike, moto=moto)

def arrow(o, parent, loc, rot): e = empty(loc, rot, parent); cyl(.075, .3, o, .02, parent=e, loc=(0, 0, -.36)); cyl(.17, .26, o, .015, r2=.02, parent=e, loc=(0, 0, -.08))
def cut3(kind):
    """살펴보기: 바퀴 테의 양옆 / 바퀴에 붙은 원판의 양쪽"""
    o = mat('#ff9a4a', .4, emit=.6); ar = mat('#e8492a', .4, emit=.3); al = steel()
    if kind == 'bike':
        g = empty((0, 0, -.06), (0, 0, -56)); g.scale = (.76,) * 3; w = empty(parent=g, rot=(90, 0, 0)); torus(1.1, .13, rub('#3a3e46'), 96, parent=w)
        lathe([(.8, -.09), (.87, -.13), (.98, -.13), (1.02, -.08), (1.02, .08), (.98, .13), (.87, .13), (.8, .09), (.8, -.09)], al, 96, parent=w); cyl(.13, .4, dark(), .03, parent=w, loc=(0, 0, -.2))
        for i in range(20): a = i * tau / 20; b = a + (.5 if i % 4 < 2 else -.5); q = .15 if i % 2 else -.15; tube([(.12 * math.cos(b), .12 * math.sin(b), q), (.82 * math.cos(a), .82 * math.sin(a), 0)], .015, al, False, 8, parent=w)
        for q in (-1, 1):
            tube([(.93 * math.cos(a), .138 * q, .93 * math.sin(a)) for a in np.linspace(pi / 2 - .3, pi / 2 + .3, 12)], .07, o, False, parent=g, squash=1); arrow(ar, g, (0, .46 * q, .93), (90 * q, 0, 0))
    if kind == 'moto':
        g = empty((.12, 0, 0), (0, 0, -52)); g.scale = (.92,) * 3; w = empty((0, .5, 0), (90, 0, 0), g); lathe([(.68, -.2), (.88, -.24), (.98, 0), (.88, .24), (.68, .2), (.68, -.2)], rub('#3a3e46'), 96, parent=w); lathe([(.58, -.17), (.68, -.19), (.68, .19), (.58, .17), (.58, -.17)], mat('#e8a72c', .3, 1), 96, parent=w); cyl(.15, .95, dark(), .03, parent=w, loc=(0, 0, -.1))
        d = empty((0, -.3, 0), (90, 0, 0), g); disk(d, .82); e = empty((0, 0, 0), (0, 0, 118), d); box((.22, .42, .08), o, .02, parent=e, loc=(.7, 0, 0))
        x, z = .7 * math.cos(math.radians(118)), .7 * math.sin(math.radians(118))
        for q in (-1, 1): arrow(ar, g, (x, -.3 + .34 * q, z), (90 * q, 0, 0))
