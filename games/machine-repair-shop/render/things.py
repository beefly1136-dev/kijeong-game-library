"""부품 4종과 손님이 맡기는 물건 4종"""
from lib import *
import lib

def thread(r, L, pitch, m, depth=.035, **k):
    n, K = 72, int(L / pitch * 14); V = []
    z = np.linspace(0, L, K)
    for i in range(n):
        ph = (z / pitch - i / n) % 1; w = np.abs(ph * 2 - 1); fade = np.clip(np.minimum(z, L - z) / (pitch * .8), 0, 1); R = r - depth * np.clip(1.4 * w - .2, 0, 1) - (1 - fade) * .02
        V.append(np.stack([R * math.cos(i / n * tau), R * math.sin(i / n * tau), z], -1))
    f = [(i * K + j, ((i + 1) % n) * K + j, ((i + 1) % n) * K + j + 1, i * K + j + 1) for i in range(n) for j in range(K - 1)] + [tuple(i * K for i in range(n))[::-1], tuple(i * K + K - 1 for i in range(n))]
    return mesh(np.vstack(V), f, m, **k)
def hexnut(R, h, hole, m, res=90, **k):
    p, lo, st = grid((-R * 1.25, -R * 1.25, -h * .6), (R * 1.25, R * 1.25, h * .6), res); x, y, z = p[..., 0], p[..., 1], p[..., 2]; rr = np.hypot(x, y)
    d = smax(hexr(x, y) - R, np.abs(z) - h / 2, .02); d = smax(d, rr * .5 + np.abs(z) * .87 - (R * 1.13 * .5 + h / 2 * .87 - .015), .02)
    if hole: d = smax(d, hole - rr + np.clip(.05 - (h / 2 - np.abs(z)), 0, 1) * -1, .012)
    return iso(d, lo, st, m, **k)
def bolt(parent, s=1, nut=True, L=1.25, nutz=.72):
    hexnut(.36 * s, .3 * s, 0, steel(), parent=parent, loc=(0, 0, -.15 * s)); cyl(.4 * s, .05 * s, steel(), .015, parent=parent, loc=(0, 0, -.02 * s))
    thread(.2 * s, L * s, .105 * s, steel(), .035 * s, parent=parent)
    if nut: return hexnut(.35 * s, .28 * s, .19 * s, brass(), parent=parent, loc=(0, 0, nutz * s), rot=(0, 0, 12))
def parallel(parent, L=1.7, r=.2, m=None): return lathe(rprof(r, L, .05, 5), m or steel(), parent=parent, loc=(0, 0, -L / 2))
def taper(parent, L=1.75, r=.3, r2=.12, m=None): return lathe(rprof(r, L, .045, 5, r2), m or steel(), parent=parent, loc=(0, 0, -L / 2))
def split(parent, s=1, open_=0, m=None):
    a = [(.075, 1.02), (.075, .5), (.07, .1), (.09, -.12), (.23, -.33), (.17, -.56), (0, -.64), (-.17, -.56), (-.23, -.33), (-.09, -.12), (-.07, .1), (-.075, .5), (-.075, .8)]
    if open_: a[0] = (.55 * open_, .72); a[1] = (.1, .45); a[-1] = (-.5 * open_, .62); a[-2] = (-.1, .4)
    return tube([(x * s, 0, z * s) for x, z in a], .078 * s, m or steel(), n=20, parent=parent)
def part(kind):
    g = empty()
    if kind == 'bolt': e = empty((-.5, 0, 0), (0, 90, 0), g); bolt(e)
    if kind == 'parallel': parallel(empty((0, 0, 0), (0, 90, 0), g))
    if kind == 'taper': taper(empty((0, 0, 0), (0, 90, 0), g))
    if kind == 'split': split(empty((-.22, 0, 0), (0, 90, 0), g), 1.1)
    return g

# ── 물건 ── (받침대 윗면이 z=0, 카메라는 -y 쪽)
def plate(P, w, hole, t, m, waist=.62, **k):
    res = 110; L = P / 2; p, lo, st = grid((-L - w * 1.1, -w * 1.1, -t), (L + w * 1.1, w * 1.1, t), res); x, y, z = np.abs(p[..., 0]), p[..., 1], np.abs(p[..., 2])
    c = np.hypot(x - L, y) - w; b = np.maximum(np.abs(y) - w * waist, x - L); d2 = smin(c, b, .1); d2 = np.maximum(d2, hole - np.hypot(x - L, y)); return iso(smax(d2, z - t / 2, .02), lo, st, m, **k)
def chain(state='fixed', t=0):
    g = empty(); g.scale = (.86,) * 3; wd = wood('#b9743a', 'x')
    box((2.35, .62, .16), wd, .05, loc=(0, 0, .08), parent=g)
    for s in (-1, 1): cyl(.075, 1.62, wood('#a5632f', 'z'), .02, parent=g, loc=(s * 1.03, .02, .14)); ball(.13, paint('#ff7a3d'), parent=g, loc=(s * 1.03, .02, 1.8))
    n, P = 6, .37
    if state != 'fixed':
        th = [math.radians(a) for a in (-50, -72, -82)]; J = [[], []]
        for s in (0, 1):
            q = [-1.03, 1.52]; J[s] = [tuple(q)]
            for a in th: q = [q[0] + P * math.cos(a), q[1] + P * math.sin(a)]; J[s].append(tuple(q))
        L = [(J[0][i], J[0][i + 1], i) for i in range(3)] + [((-J[1][i + 1][0], J[1][i + 1][1]), (-J[1][i][0], J[1][i][1]), 5 - i) for i in range(3)]
        pts = J[0] + [(-x, z) for x, z in J[1]]; ends = {J[0][-1], (-J[1][-1][0], J[1][-1][1])}
    else:
        # 늘어진 사슬이 출렁인다
        amp = [38, 22, 7, -7, -22, -38]; an = [math.radians(-a + 16 * math.sin(t * tau) * math.cos(i * pi / 5) * .9 + 5 * math.sin(t * tau * 2 + i)) for i, a in enumerate(amp)]
        q = np.array([[0, 0.]]); 
        for a in an: q = np.vstack([q, q[-1] + P * np.array([math.cos(a), math.sin(a)])])
        d = q[-1]; rot = -math.atan2(d[1], d[0]); q = q @ np.array([[math.cos(rot), math.sin(rot)], [-math.sin(rot), math.cos(rot)]]); q = q * (2.06 / q[-1][0]) if 0 else q; q[:, 0] -= q[-1][0] / 2; q[:, 1] += 1.52
        pts = [tuple(a) for a in q]; L = [(pts[i], pts[i + 1], i) for i in range(6)]; ends = set()
    for a, b, i in L:
        x, z = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2; r = -math.degrees(math.atan2(b[1] - a[1], b[0] - a[0])); outer = i % 2
        for s in (-1, 1): plate(P, .165, .06, .05, steel() if outer else dark(), parent=empty((x, s * (.15 if outer else .095), z), (0, r, 0), g), rot=(90, 0, 0))
    for q in pts:
        x, z = q
        if q in ends: continue
        cyl(.11, .16, dark(), .01, parent=g, loc=(x, .08, z), rot=(90, 0, 0))
        mid = state == 'fixed' and q == pts[3]
        cyl(.068, .42, brass() if mid else steel(), .02, parent=g, loc=(x, .21, z), rot=(90, 0, 0))
    return g
def crank(state='fixed', t=0):
    g = empty(); base = paint('#2f6f86')
    box((1.25, .8, .16), base, .06, loc=(-.35, .1, .08), parent=g); prism([(-.42, 0), (.42, 0), (.16, 1.02), (-.16, 1.02)], .2, base, parent=g, loc=(-.35, .32, .12), rot=(90, 0, 0)); cyl(.2, .5, dark(), .03, parent=g, loc=(-.35, .3, 1.0), rot=(90, 0, 0))
    ax = empty((-.35, 0, 1.0), (0, t * 360, 0), g); N = 28; poly = []
    for i in range(N * 6): a = i / (N * 6) * tau; ph = (i % 6) / 6; r = .66 + .055 * (1 if ph < .34 else -.3 if ph > .6 else .2); poly.append((r * math.cos(a), r * math.sin(a)))
    p, lo, st = grid((-.75, -.75, -.05), (.75, .75, .05), 200); x, y, z = p[..., 0], p[..., 1], p[..., 2]; rr = np.hypot(x, y); an = np.arctan2(y, x)
    d = rr - .66 - .04 * np.clip(np.cos(an * N) * 1.6, -1, 1); d = np.maximum(d, .46 - rr); sp = np.abs(np.sin((an + .3) * 2.5)) * rr / 2.5 - .07; d = np.minimum(d, np.maximum(sp, rr - .5)); d = np.minimum(d, rr - .2)
    iso(smax(d, np.abs(z) - .03, .015), lo, st, mat('#ffb52e', .25, 1), parent=ax, rot=(90, 0, 0), loc=(0, .02, 0))
    plate(.92, .15, 0, .13, steel(), .55, parent=ax, loc=(.46, -.12, 0), rot=(90, 0, 0)); cyl(.13, .1, dark(), .02, parent=ax, loc=(0, -.17, 0), rot=(90, 0, 0))
    def pedal(h):
        for s in (-1, 1): box((.66, .1, .15), mat('#3a3f47', .5), .03, parent=h, loc=(0, s * .19, 0)); box((.3, .02, .07), mat('#ff8a2a', .15, coat=1), .008, parent=h, loc=(0, s * .245, 0))
        for s in (-1, 1): box((.09, .4, .13), mat('#3a3f47', .5), .02, parent=h, loc=(s * .28, 0, 0))
        cyl(.075, .62, steel(), .02, parent=h, loc=(0, .4, 0), rot=(90, 0, 0)); cyl(.12, .3, mat('#3a3f47', .5), .02, parent=h, loc=(0, .15, 0), rot=(90, 0, 0))
    if state == 'fixed':
        a = t * tau; q = (-.35 + .92 * math.cos(a), -.12 - .36, 1.0 - .92 * math.sin(a)); pedal(empty(q, (0, 0, 0), g))
        e = empty((.92, -.12, 0), (0, 0, 0), ax); taper(empty((0, 0, 0), (0, 0, 0), e), .52, .085, .05, brass())
    else:
        cyl(.085, .02, mat('#1c1512', .9), .002, parent=ax, loc=(.92, -.186, 0), rot=(90, 0, 0)); pedal(empty((.72, -.42, .12), (8, 14, 28), g))
    return g
def wheel(state='fixed', t=0):
    g = empty(); br = paint('#3f7d52'); fx = state == 'fixed'
    box((1.15, .8, .16), br, .06, loc=(0, .35, .08), parent=g); prism([(-.4, 0), (.4, 0), (.15, .98), (-.15, .98)], .18, br, parent=g, loc=(0, .55, .12), rot=(90, 0, 0)); cyl(.085, 1.05, steel(), .02, parent=g, loc=(0, .55, .98), rot=(90, 0, 0))
    w = empty((0, 0 if fx else -.04, .98 if fx else .93), (0, 0, 0) if fx else (-9, 0, 13), g); s = empty((0, 0, 0), (0, t * 45, 0), w); wd = wood('#c4793a', 'x')
    lathe([(.72, -.09), (.74, -.1), (.83, -.1), (.83, .1), (.74, .1), (.72, .09), (.72, -.09)], wood('#b36a30', 'z'), parent=s, rot=(90, 0, 0)); lathe([(.825, -.115), (.875, -.115), (.885, -.1), (.885, .1), (.875, .115), (.825, .115), (.825, -.115)], dark(), parent=s, rot=(90, 0, 0))
    for i in range(8): e = empty((0, 0, 0), (0, i * 45, 0), s); lathe([(0, .1), (.055, .1), (.075, .3), (.05, .55), (.06, .75), (0, .75)], wood('#d08a48', 'z'), 20, parent=e)
    lathe([(0, -.18), (.17, -.18), (.2, -.15), (.24, -.06), (.24, .06), (.2, .15), (.17, .18), (0, .18)], wood('#a55f2a', 'z'), parent=s, rot=(90, 0, 0)); torus(.2, .028, brass(), parent=s, rot=(90, 0, 0), loc=(0, -.15, 0))
    if fx:
        hexnut(.165, .14, .08, steel(), 60, parent=g, loc=(0, -.29, .98), rot=(90, 0, 0)); split(empty((0, -.43, 1.03), (0, 0, 0), g), .24, 1, brass()).rotation_euler = (0, pi, 0)
    else: hexnut(.165, .14, .08, steel(), 60, parent=g, loc=(.52, -.62, .08), rot=(0, 0, 20)); hexnut(.165, .14, .08, steel(), 60, parent=g, loc=(0, -.44, .98), rot=(78, 0, 25)) if 0 else None
    return g
def stool(state='fixed', t=0, load=False):
    g = empty(); fx = state == 'fixed'; top = empty((0, 0, 1.2) if fx else (-.03, 0, 1.12), (0, 0, 0) if fx else (4, 11, 0), g)
    cyl(.72, .1, wood('#d29149', 'x'), .04, parent=top, loc=(0, 0, 0)); lathe([(0, .1), (.6, .1), (.66, .14), (.67, .2), (.62, .27), (.4, .31), (0, .32)], mat('#17a398', .5, bump=('noise', .12, 30), sheen=.3), parent=top); torus(.665, .022, paint('#ffd257'), parent=top, loc=(0, 0, .13))
    for i, a in enumerate((215, 325, 90)):
        c, s = math.cos(math.radians(a)), math.sin(math.radians(a)); m = wood('#b9743a', 'z')
        if not fx and i == 1:
            tube([(.2, -.72, .09), (1.12, -.36, .09)], [.1, .065], m, False, parent=g); cyl(.045, .02, mat('#1c1512', .9), .002, parent=g, loc=(.24, -.79, .13), rot=(70, 0, -20)); continue
        tube([(c * .42, s * .42, .02), (c * .66, s * .66, -1.12 if fx or i else -1.05)], [.1, .065], m, False, parent=top)
        if fx or i != 1: cyl(.055, .09, brass(), .015, parent=top, loc=(c * .43, s * .43, .1))
        if i != 1 or fx:
            hexnut(.085, .07, .03, brass() if fx and i == 1 else steel(), 40, parent=top, loc=(c * .56 , s * .56 - .1, -.13), rot=(78, 0, 0))
    if fx: torus(.52, .03, steel(), parent=top, loc=(0, 0, -.72))
    return g
ITEMS = dict(chain=chain, crank=crank, wheel=wheel, stool=stool)
def oilcan(parent=None):
    g = empty(parent=parent); r = mat('#e8492a', .2, 0, coat=1)
    lathe([(0, 0), (.62, 0), (.68, .03), (.7, .08), (.68, .16), (.66, .2), (.64, .55), (.55, .78), (.36, .98), (.24, 1.06), (.22, 1.12), (0, 1.12)], r, 96, parent=g); torus(.685, .028, brass(), parent=g, loc=(0, 0, .12)); torus(.24, .035, brass(), parent=g, loc=(0, 0, 1.08))
    lathe([(0, 1.1), (.17, 1.1), (.17, 1.2), (.12, 1.24), (0, 1.25)], brass(), parent=g); ball(.075, brass(), parent=g, loc=(0, 0, 1.3))
    tube([(-.5, 0, .5), (-.82, 0, .86), (-1.12, 0, 1.32), (-1.42, 0, 1.5)], [.13, .09, .06, .04], brass(), parent=g); tube([(.24, 0, 1.0), (.62, 0, 1.22), (.98, 0, .95), (.92, 0, .55), (.62, 0, .36)], .068, mat('#33261f', .4, coat=.4), parent=g, squash=1.5)
    # 기름방울 표지
    p, lo, st = grid((-.3, -.2, -.3), (.3, .2, .4), 70); d = smin(ell(p, (0, 0, -.06), (.17, .07, .17)), cap(p, (0, 0, .02), (0, 0, .27), .11, .01), .06); iso(d, lo, st, mat('#ffd257', .15, coat=1), parent=g, loc=(.02, -.655, .42), rot=(-3, 0, 0))
    return g
