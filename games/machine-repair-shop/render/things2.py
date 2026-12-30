"""축, 베어링, 코일 스프링, 판스프링과 물레방아, 킥보드, 자전거 안장, 트럭"""
from things import *
import lib
rub = lambda c='#33363c': mat(c, .7, bump=('noise', .1, 30))

# ── 부품 ──
def shaft(parent, s=1, m=None, key=True):
    """단이 진 긴 축과 키 홈 (z축 방향)"""
    m = m or steel(); g = empty(parent=parent); g.scale = (s,) * 3
    lathe([(0, -.98), (.1, -.98), (.13, -.95), (.13, -.6), (.185, -.58), (.185, -.2), (.2, -.18), (.27, -.17), (.285, -.15), (.285, 0), (.27, .02), (.185, .03), (.185, .58), (.13, .6), (.13, .95), (.1, .98), (0, .98)], m, 72, parent=g)
    if key: box((.085, .07, .34), mat('#2a2f36', .5, .6), .03, parent=g, loc=(0, -.165, .31))
    return g
def bearing(parent, s=1, turn=0, nb=9, m=None):
    """z축이 중심인 볼 베어링. 앞면이 -z"""
    m = m or steel(); g = empty(parent=parent); g.scale = (s,) * 3; w = .2
    lathe([(.6, -w), (.74, -w), (.77, -w + .03), (.77, w - .03), (.74, w), (.6, w), (.575, w - .03), (.575, .09), (.62, .05), (.62, -.05), (.575, -.09), (.575, -w + .03), (.6, -w)], m, 96, parent=g)
    i = empty((0, 0, 0), (0, 0, turn), g); lathe([(.27, -w), (.385, -w), (.41, -w + .03), (.41, -.09), (.37, -.05), (.37, .05), (.41, .09), (.41, w - .03), (.385, w), (.27, w), (.245, w - .03), (.245, -w + .03), (.27, -w)], m, 96, parent=i)
    lathe([(.42, -.02), (.565, -.02), (.565, .02), (.42, .02), (.42, -.02)], mat('#8b6a2c', .4, 1), 72, parent=g)
    for k in range(nb): a = math.radians(k * 360 / nb + turn * .5); ball(.108, mat('#eef4fa', .08, 1), parent=g, loc=(.493 * math.cos(a), .493 * math.sin(a), -.05))
    return g
def coil(parent, h=1.3, r=.36, wire=.066, turns=6.2, m=None):
    """z = 0~h. 양 끝은 촘촘하게 감긴다"""
    n = int(turns * 14); t = np.linspace(0, 1, n); u = np.clip((t - .1) / .8, 0, 1); z = wire + (h - 2 * wire) * u
    return tube([(r * math.cos(a), r * math.sin(a), q) for a, q in zip(t * turns * tau, z)], wire, m or steel(), False, 14, parent=parent)
def strip(L, w, t, bow, z0, m, parent, n=40):
    """활처럼 휜 금속판: 가운데가 낮고 양 끝이 높다"""
    x = np.linspace(-L / 2, L / 2, n); z = bow * x * x + z0; nx, nz = -2 * bow * x, np.ones(n); q = np.hypot(nx, nz); nx, nz = nx / q * t / 2, nz / q * t / 2; V = []
    for i in range(n): V += [(x[i] - nx[i], -w / 2, z[i] - nz[i]), (x[i] - nx[i], w / 2, z[i] - nz[i]), (x[i] + nx[i], w / 2, z[i] + nz[i]), (x[i] + nx[i], -w / 2, z[i] + nz[i])]
    F = [(4 * i + j, 4 * i + (j + 1) % 4, 4 * i + 4 + (j + 1) % 4, 4 * i + 4 + j) for i in range(n - 1) for j in range(4)] + [(3, 2, 1, 0), tuple(4 * (n - 1) + j for j in range(4))]
    return bevel(mesh(V, F, m, parent=parent), min(.014, t * .25), 2, 50)
def leaf(parent, L=1.7, w=.36, t=.07, bow=.2, n=5, m=None, clamp=True):
    """길이가 다른 금속판을 겹친 판스프링. 맨 위가 가장 길고 양 끝에 고리가 있다"""
    g = empty(parent=parent); ms = [m or steel(), mat('#8e9aa6', .3, 1, bump=('noise', .02, 40))]
    for i in range(n): strip(L * (1 - i * .175), w, t * .92, bow, -i * t, ms[i % 2], g)
    e = bow * L * L / 4
    for s in (-1, 1): lathe([(.05, -w / 2), (.1, -w / 2), (.1, w / 2), (.05, w / 2), (.05, -w / 2)], ms[0], 40, parent=g, loc=(s * (L / 2 + .055), 0, e + .055), rot=(90, 0, 0))
    if clamp:
        h = n * t + .1; box((.2, w + .1, .05), dark(), .015, parent=g, loc=(0, 0, t / 2 + .04)); box((.24, w + .1, .06), dark(), .015, parent=g, loc=(0, 0, -n * t + t / 2 - .03))
        for s in (-1, 1):
            for q in (-1, 1): cyl(.028, h, brass(), .008, parent=g, loc=(s * .07, q * (w / 2 + .03), -n * t - .01))
    return g
def part2(kind):
    g = empty()
    if kind == 'shaft': shaft(empty((0, 0, 0), (0, 90, 0), g), .98)
    if kind == 'bearing': bearing(empty((0, 0, 0), (68, 0, -24), g), .74)
    if kind == 'coil': coil(empty((-.8, 0, 0), (0, 90, 0), g), 1.6, .34, .062, 7.2)
    if kind == 'leaf': leaf(empty((0, 0, -.06), (0, 0, 0), g), 1.75, .42, .085, .26)
    return g

# ── 물건 ──
def mill(state='fixed', t=0):
    """물레방아: 바퀴 한가운데를 꿰는 축이 빠졌다"""
    g = empty(); fx = state == 'fixed'; wd = wood('#a5632f', 'z'); st = mat('#9aa39a', .8, bump=('noise', .3, 7))
    box((2.1, .95, .2), st, .07, parent=g, loc=(0, .12, .1)); box((1.86, .7, .05), mat('#4fb7dd', .06, 0, coat=1, bump=('noise', .25, 6)), .02, parent=g, loc=(0, .12, .19))
    for y in (-.36, .56):
        for s in (-1, 1): tube([(s * .5, y, .12), (s * .07, y, 1.02)], [.06, .052], wd, False, parent=g)
        lathe([(.1, -.06), (.165, -.06), (.165, .06), (.1, .06), (.1, -.06)], brass(), 48, parent=g, loc=(0, y, 1.06), rot=(90, 0, 0))
        if not fx: cyl(.1, .03, mat('#1c1512', .9), .002, parent=g, loc=(0, y - .01, 1.06), rot=(90, 0, 0))
    w = empty((0, .1, 1.06) if fx else (.17, -.02, .95), (0, 0, 0) if fx else (-13, 6, 16), g); s = empty((0, 0, 0), (0, t * 30, 0), w)
    for y in (-.2, .2): lathe([(.56, -.03), (.68, -.03), (.68, .03), (.56, .03), (.56, -.03)], wood('#c98544', 'x'), 72, parent=s, rot=(90, 0, 0), loc=(0, y, 0))
    for i in range(12): e = empty((0, 0, 0), (0, i * 30, 0), s); box((.045, .44, .26), wood('#dba05a', 'y'), .012, parent=e, loc=(0, 0, .72))
    for i in range(6):
        for y in (-.2, .2): e = empty((0, 0, 0), (0, i * 60, 0), s); box((.075, .05, .5), wood('#b5713a', 'z'), .012, parent=e, loc=(0, y, .34))
    lathe([(.1, -.27), (.2, -.27), (.21, -.24), (.21, .24), (.2, .27), (.1, .27), (.1, -.27)], wood('#8d4f25', 'z'), 48, parent=s, rot=(90, 0, 0))
    if fx: h = empty((0, .1, 1.06), (90, 0, 0), g); a = empty((0, 0, 0), (0, 0, -t * 30), h); shaft(a, .68, brass(), False); box((.09, .03, .012), dark(), .003, parent=a, loc=(.03, 0, .672))
    else: cyl(.1, .5, mat('#1c1512', .9), .002, parent=w, loc=(0, .24, 0), rot=(90, 0, 0))
    return g
def scooter(state='fixed', t=0):
    """킥보드 앞부분: 바퀴와 축 사이의 베어링이 없다"""
    g = empty((-.3, 0, 0)); fx = state == 'fixed'; bl = paint('#2f7fd0'); bk = mat('#30343b', .45); c = (-.38, 0, .72); w = empty(c, (0, 0, 0) if fx else (0, 0, 7), g); s = empty((0, 0, 0), (0, -t * 72, 0), w)   # 왼쪽으로 달린다
    lathe([(.5, -.13), (.62, -.14), (.69, -.1), (.71, 0), (.69, .1), (.62, .14), (.5, .13), (.5, -.13)], mat('#ff8a2a', .3, coat=.5), 96, parent=s, rot=(90, 0, 0))
    lathe([(.47, -.115), (.52, -.115), (.52, .115), (.47, .115), (.47, -.115)], mat('#fff2d8', .3, coat=.6), 96, parent=s, rot=(90, 0, 0)); lathe([(.35, -.15), (.4, -.15), (.415, -.13), (.415, .13), (.4, .15), (.35, .15), (.35, -.15)], mat('#fff2d8', .3, coat=.6), 96, parent=s, rot=(90, 0, 0))
    for i in range(5): e = empty((0, 0, 0), (0, i * 72, 0), s); box((.13, .16, .1), mat('#fff2d8', .3, coat=.6), .02, parent=e, loc=(0, 0, .44))
    for i in range(5): tube([(.615 * math.cos(math.radians(i * 72 + d)), -.128, .615 * math.sin(math.radians(i * 72 + d))) for d in range(-16, 17, 4)], .034, paint('#fff4d6'), False, 10, parent=s)   # 도는 것이 보이게 하는 무늬
    if fx: bearing(empty((0, -.02, 0), (-90, 0, 0), w), .45, -t * 72, 9)
    else: cyl(.35, .02, mat('#17110e', .95), .002, parent=w, loc=(0, .0, 0), rot=(90, 0, 0)); [tube([(.2 * math.cos(a), -.03, .2 * math.sin(a)), (.27 * math.cos(a + .35), -.03, .27 * math.sin(a + .35))], .008, mat('#b9552a', .8), False, 8, parent=w) for a in np.arange(9) * .7]
    cyl(.1, .5, steel(), .02, parent=g, loc=(c[0], .3, c[2]), rot=(90, 0, 0)); hexnut(.1, .06, 0, brass(), 40, parent=g, loc=(c[0], -.2, c[2]), rot=(90, 0, 0))
    # 베어링이 보이도록 바퀴를 잡는 포크는 뒤쪽 한 가지만 둔다
    top = (.1, 0, 1.62)
    tube([(c[0], .25, c[2]), (-.2, .25, 1.2), (top[0] - .06, .12, top[2] - .1)], [.09, .08, .08], bl, parent=g, squash=.6)
    tube([(.0, 0, 1.36), (.3, 0, 2.19)], .085, steel(), False, parent=g); tube([(.03, 0, 1.44), (.18, 0, 1.86)], .125, bl, False, parent=g)
    tube([(.14, 0, 1.66), (.5, 0, 1.28), (.68, 0, .62), (1.0, 0, .42)], [.1, .1, .1, .09], bl, parent=g)
    box((.86, .52, .1), bk, .045, parent=g, loc=(.98, 0, .42)); box((.78, .44, .03), rub('#4a4f58'), .012, parent=g, loc=(.98, 0, .478))
    for i in range(4): box((.05, .4, .02), mat('#ffb23a', .5), .006, parent=g, loc=(.72 + i * .17, 0, .497))
    cyl(.1, .42, bk, .02, parent=g, loc=(1.25, 0, 0)) if 0 else box((.3, .36, .36), wood('#b9743a', 'x'), .04, parent=g, loc=(1.12, 0, .18))
    return g
def saddle(state='fixed', t=0):
    """자전거 안장: 안장을 받치는 코일 스프링이 부러졌다"""
    g = empty(); fx = state == 'fixed'; gr = paint('#2f9a6b'); h = .62 + (.085 * math.sin(t * tau) if fx else 0)
    box((1.7, .85, .16), wood('#b9743a', 'x'), .05, parent=g, loc=(0, .1, .08)); cyl(.2, .1, dark(), .03, parent=g, loc=(.12, .05, .15))
    tube([(.12, .05, .16), (.3, .05, .86)], .115, gr, False, parent=g); tube([(-.95, .05, .86), (.22, .05, .62)], .09, gr, False, parent=g) if 0 else tube([(.18, .05, .42), (-.95, .05, .62)], .085, gr, False, parent=g)
    cyl(.15, .12, brass(), .02, parent=g, loc=(.3, .05, .84), rot=(0, 14, 0)); box((1.02, .16, .09), dark(), .03, parent=g, loc=(.26, .05, 1.0))
    P = [(.66, -.2), (.66, .3), (-.12, .05)]; z0 = 1.05
    for i, (x, y) in enumerate(P): cyl(.27 if i < 2 else .15, .05, dark(), .015, parent=g, loc=(x, y, z0 - .01))
    box((.14, .72, .08), dark(), .03, parent=g, loc=(.66, .05, 1.0))
    top = empty((0, 0, z0 + h) if fx else (0, 0, z0 + .13), (0, 0, 0) if fx else (5, 13, -4), g)
    if fx:
        for i, (x, y) in enumerate(P[:2]): coil(empty((x, y, z0 + .03), (0, 0, 40), g), h - .03, .2, .046, 5.2)
        tube([(-.12, .05, z0), (-.2, .05, z0 + h + .02)], .05, steel(), False, parent=g)
    for i, (x, y) in enumerate(P[:2]): cyl(.27, .05, dark(), .015, parent=top, loc=(x, y, -.02))
    p, lo, st_ = grid((-1.05, -.7, -.2), (1.1, .7, .5), 150); X, Y, Z = p[..., 0], p[..., 1], p[..., 2]
    d = smin(ell(p, (.58, 0, .13), (.46, .53, .2)), cap(p, (.4, 0, .14), (-.86, 0, .12), .27, .13), .22); d = smax(d, .02 - Z, .05); d = smax(d, -(np.hypot(Y / 1.0, (Z - .47) / 1.0) - .17), .06)
    iso(d, lo, st_, mat('#8a4a26', .42, coat=.35, bump=('noise', .08, 45)), parent=top, loc=(0, .05, 0))
    for a in range(5): q = -.75 + a * .36; ball(.035, brass(), (1, 1, .5), parent=top, loc=(q, .05 - (.13 + .09 * a if a < 4 else .52) * .98, .1)) if 0 else None
    return g
def truck(state='fixed', t=0):
    """짐 트럭: 뒷바퀴와 차체 사이의 판스프링이 부러졌다"""
    g = empty((0, 0, 0)); fx = state == 'fixed'; run = t != 0 or getattr(lib, 'RUN', 0); bob = .055 * math.sin(t * tau) if run else 0; pit = 1.4 * math.sin(t * tau + 1) if run else 0; bl = paint('#3576c9'); cr = paint('#fff0cf'); R = .34; xf, xr = -.78, .62
    body = empty((xf, 0, R + .34), (0, 0, 0), g); body.rotation_euler = (0, math.radians(pit if fx else 9), 0); body.location.z += bob
    F = lambda x, z: (x - xf, 0, z - R - .34)
    box((2.36, .5, .12), dark(), .03, parent=body, loc=F(0, .84))
    # 짐칸
    wd = wood('#c4793a', 'x'); box((1.42, 1.0, .09), wd, .025, parent=body, loc=F(.5, .96))
    for y in (-.48, .48):
        for k in range(2): box((1.42, .05, .13), wd, .02, parent=body, loc=(F(0, 0)[0] + .5, y, F(0, 1.1 + k * .17)[2]))
        for x in (-.15, .5, 1.15): box((.07, .08, .44), wood('#8d4f25', 'z'), .015, parent=body, loc=(F(x, 0)[0], y, F(0, 1.18)[2]))
    for y in (0,): box((.05, .95, .3), wd, .02, parent=body, loc=F(1.18, 1.18))
    for x, y, s, c in ((.12, .05, .4, '#e8a94f'), (.62, .1, .46, '#d98a3d'), (.4, -.2, .3, '#e8b765')): box((s, s, s), wood(c, 'x'), .03, parent=body, loc=(F(x, 0)[0], y, F(0, 1.0 + s / 2)[2]))
    # 운전석
    p, lo, st = grid((-.5, -.56, -.5), (.56, .56, .62), 130); d = rbox(p, (0, 0, 0), (.42, .5, .5), .13); hood = rbox(p, (-.3, 0, -.24), (.2, .46, .25), .09); d = smin(d, hood, .05); X, Y, Z = p[..., 0], p[..., 1], p[..., 2]
    d = smax(d, .35 - np.hypot(X + .02, Z + .5), .02) if 0 else d
    iso(d, lo, st, bl, parent=body, loc=F(-.72, 1.34)); gl = mat('#bfe6f5', .05, 0, coat=1)
    box((.46, .03, .34), gl, .012, parent=body, loc=(F(-.7, 0)[0], -.505, F(0, 1.52)[2])); box((.03, .82, .34), gl, .012, parent=body, loc=F(-1.145, 1.54)); box((.8, .02, .06), cr, .008, parent=body, loc=(F(-.72, 0)[0], -.508, F(0, 1.2)[2])); box((.12, .03, .035), brass(), .01, parent=body, loc=(F(-.52, 0)[0], -.515, F(0, 1.28)[2]))
    for y in (-.3, .3): ball(.085, mat('#fff3b8', .1, coat=1, emit=.25), (.5, 1, 1), parent=body, loc=(F(-1.22, 0)[0], y, F(0, 1.1)[2]))
    box((.08, 1.06, .13), steel(), .035, parent=body, loc=F(-1.25, .86))
    tube([((R + .1) * math.cos(a), -.4, -.34 + (R + .1) * math.sin(a)) for a in np.linspace(.12, pi - .12, 18)], .07, bl, False, parent=body, squash=2)
    # 바퀴
    for x in (xf, xr):
        for y in (-.36, .46):
            w = empty((x, y, R), (0, -t * 72, 0), g); lathe([(.16, -.1), (R - .03, -.11), (R, -.08), (R, .08), (R - .03, .11), (.16, .1), (.16, -.1)], rub(), 72, parent=w, rot=(90, 0, 0)); lathe([(0, -.09), (.17, -.09), (.2, -.115), (.215, -.1), (.215, .1), (0, .1)], cr, 64, parent=w, rot=(90, 0, 0))
            for i in range(5): a = i * tau / 5; cyl(.026, .04, dark(), .006, parent=w, loc=(.12 * math.cos(a), -.08, .12 * math.sin(a)), rot=(90, 0, 0))
        cyl(.06, 1.0, dark(), .01, parent=g, loc=(x, .5, R), rot=(90, 0, 0))
    y = -.6
    if fx:
        L, bow = 1.0, .62 + bob * 1.6; e = bow * .25; s = empty((xr, y, R + .14), (0, 0, 0), g); leaf(s, L, .16, .05, bow, 5)
        for q in (-1, 1): tube([(xr + q * .555, y, R + .2 + e), (xr + q * .56, y, .93 + bob)], .042, dark(), False, parent=g); cyl(.05, .24, brass(), .01, parent=g, loc=(xr + q * .555, y + .12, R + .195 + e), rot=(90, 0, 0))
        cyl(.07, .3, dark(), .02, parent=g, loc=(xr, y + .2, R), rot=(90, 0, 0))
    else:
        m = steel(); a = empty((.34, -.93, .1), (0, -4, 12), g); strip(.62, .16, .05, .5, 0, m, a); strip(.42, .16, .05, .5, -.05, m, a); a = empty((1.02, -.86, .1), (0, 8, -24), g); strip(.42, .16, .05, .5, 0, m, a)
    return g
ITEMS2 = dict(mill=mill, scooter=scooter, saddle=saddle, truck=truck)

def cut2(kind):
    """살펴보기: 부품이 들어갈 자리"""
    o = mat('#ff9a4a', .4, emit=.6); hole = mat('#120b08', 1); st = mat('#b9c6d2', .35, .25, coat=.3)
    if kind == 'mill':
        g = empty((0, 0, .02), (0, 0, -34)); g.scale = (.84,) * 3; wd = wood('#a5632f', 'z')
        for x in (-1.0, 1.0): box((.2, .5, 1.5), wd, .05, parent=g, loc=(x, 0, -.2)); cyl(.17, .03, hole, .002, parent=g, loc=(x + .08, 0, .2), rot=(0, 90, 0)); torus(.19, .035, o, parent=g, loc=(x + .11, 0, .2), rot=(0, 90, 0))
        lathe([(.17, -.3), (.62, -.3), (.65, -.26), (.65, .26), (.62, .3), (.17, .3), (.17, -.3)], wood('#c98544', 'x'), 72, parent=g, loc=(0, 0, .2), rot=(0, 90, 0)); cyl(.17, .5, hole, .002, parent=g, loc=(-.23, 0, .2), rot=(0, 90, 0)); torus(.19, .035, o, parent=g, loc=(.31, 0, .2), rot=(0, 90, 0))
    if kind == 'scooter':
        g = empty((0, 0, 0), (72, 0, -20)); g.scale = (.86,) * 3; lathe([(.72, -.24), (1.0, -.24), (1.03, -.2), (1.03, .2), (1.0, .24), (.72, .24), (.72, -.24)], mat('#fff2d8', .3, coat=.6), 96, parent=g); cyl(.72, .02, hole, .002, parent=g, loc=(0, 0, -.16)); cyl(.26, .62, steel(), .04, parent=g, loc=(0, 0, -.2)); torus(.725, .035, o, parent=g, loc=(0, 0, .25)); torus(.275, .03, o, parent=g, loc=(0, 0, .25))
    if kind == 'saddle':
        g = empty((0, 0, 0), (0, 0, 0))
        for z, r in ((-.72, 0), (.62, 180)): e = empty((0, 0, z), (r, 0, 0), g); cyl(.66, .1, dark(), .03, parent=e); lathe([(.36, .1), (.5, .1), (.5, .26), (.44, .28), (.36, .26), (.36, .1)], st, 72, parent=e); torus(.5, .03, o, parent=e, loc=(0, 0, .27))
        for x in (-1, 1): prism([(-.13, -.12), (.13, -.12), (0, .12)], .08, o, parent=g, loc=(x, 0, .22), rot=(90, 180, 0)); prism([(-.13, -.12), (.13, -.12), (0, .12)], .08, o, parent=g, loc=(x, 0, -.26), rot=(90, 0, 0)); 
    if kind == 'truck':
        g = empty((0, 0, 0), (0, 0, -8)); box((2.7, .4, .2), dark(), .04, parent=g, loc=(0, 0, .55))
        for x in (-1.1, 1.1): box((.12, .34, .42), dark(), .03, parent=g, loc=(x, 0, .28)); cyl(.075, .4, brass(), .01, parent=g, loc=(x, .2, .12), rot=(90, 0, 0)); torus(.13, .03, o, parent=g, loc=(x, -.21, .12), rot=(90, 0, 0))
        cyl(.17, .7, steel(), .03, parent=g, loc=(0, .35, -.52), rot=(90, 0, 0)); box((.46, .44, .08), dark(), .02, parent=g, loc=(0, 0, -.33)); torus(.0, .0, o, parent=g) if 0 else box((.36, .36, .03), o, .01, parent=g, loc=(0, 0, -.28))
