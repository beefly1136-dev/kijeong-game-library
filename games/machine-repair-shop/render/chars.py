"""수리공과 손님 (머리 반지름 1, 얼굴은 -y 쪽)"""
from lib import *
from mathutils.bvhtree import BVHTree
SKIN = {'hero': '#f7c7a0', 'boy': '#f2bd94', 'girl': '#fbd2b0', 'granny': '#f3c6a4', 'uncle': '#dfa074'}
C = lambda h: np.array(lin(h)[:3])
BVH = [None]
def surf(x, z, out=0, R=(1.0, .93, .95)):
    """얼굴 겉면의 점 (x, z) → y (머리 메시에 광선을 쏘아 찾는다)"""
    if BVH[0]:
        h = BVH[0].ray_cast(Vector((x, -3, z)), Vector((0, 1, 0)))[0]
        if h: return (x, h.y - out, z)
    y = -R[1] * math.sqrt(max(.02, 1 - (x / R[0]) ** 2 - (z / R[2]) ** 2)); return (x, y - out, z)

def head(g, who):
    p, lo, st = grid((-1.35, -1.25, -1.6), (1.35, 1.15, 1.15), 150)
    d = ell(p, (0, 0, 0), (1.0, .93, .95)); d = smin(d, ell(p, (0, -.16, -.36), (.8, .72, .56)), .25)
    if who == 'uncle': d = smin(d, ell(p, (0, -.2, -.55), (.62, .6, .42)), .2)
    for s in (-1, 1):
        d = smin(d, ell(p, (s * 1.02, .06, -.1), (.17, .13, .24)), .05); d = smax(d, -ell(p, (s * 1.1, -.08, -.1), (.08, .1, .14)), .05)
    d = smin(d, ell(p, (0, -.95, -.17), (.12 if who != 'uncle' else .17, .13, .1 if who != 'uncle' else .14)), .07)
    d = smin(d, cap(p, (0, .08, -.7), (0, .1, -1.5), .33), .12)
    sk, bl = C(SKIN[who]), C('#ef7f6c')
    def col(v):
        c = np.tile(sk, (len(v), 1)); f = np.zeros(len(v))
        for s in (-1, 1): f += np.exp(-(((v[:, 0] - s * .6) / .2) ** 2 + ((v[:, 2] + .3) / .14) ** 2) * 1.0) * (v[:, 1] < 0) * .62
        f += np.exp(-((v[:, 0] / .13) ** 2 + ((v[:, 2] + .17) / .11) ** 2)) * (v[:, 1] < -.9) * .35; f += (np.abs(v[:, 0]) > 1.0) * .25
        if who == 'uncle': k = np.clip((-.42 - v[:, 2]) * 4, 0, 1) * (v[:, 1] < 0) * (v[:, 2] > -.98) * .16; c = c * (1 - k[:, None]) + C('#5a5048') * k[:, None]
        f = np.clip(f, 0, 1)[:, None]; return c * (1 - f) + bl * f
    o = iso(d, lo, st, mat('#fff', .48, sss=.35, vcol=True, coat=.12), col, parent=g); BVH[0] = BVHTree.FromPolygons([v.co for v in o.data.vertices], [tuple(f.vertices) for f in o.data.polygons])

BROW = {'hero': '#5b3018', 'boy': '#241d1b', 'girl': '#6b3a1e', 'granny': '#b9b3ae', 'uncle': '#2c2320'}
def face(g, who, mood):
    ink = mat('#1d1310', .08, coat=1); wh = mat('#ffffff', .3, emit=1.2); br = mat(BROW[who], .6)
    ex, ez = .37, -.05; old = who in ('granny', 'uncle'); big = 1 if not old else .82
    for s in (-1, 1):
        x, y, z = surf(s * ex, ez)
        if mood in ('happy', 'blink'):
            k = 1 if mood == 'happy' else -.55
            tube([surf(s * ex + dx, ez + k * dz, .012) for dx, dz in ((-.15, -.05), (-.08, .05), (0, .085), (.08, .05), (.15, -.05))], [.025, .042, .025], ink, parent=g)
        else:
            e = ell; r = (.14 * big, .06, .195 * big); ball(1, ink, r, parent=g, loc=(x, y + .02, z), rot=(0, 0, s * 20))
            ball(.045 * big, wh, (1, .6, 1.15), parent=g, loc=(x - .04, y - .052, z + .075 * big)); ball(.022 * big, wh, (1, .6, 1), parent=g, loc=(x + .045, y - .05, z - .07 * big))
            if who in ('girl', 'granny'):
                tube([surf(s * (ex + .1), ez + .13, .015), surf(s * (ex + .17), ez + .19, .02)], [.022, .008], ink, parent=g)
        # 눈썹
        t = {'worry': (-.05, .1), 'talk': (.03, .0), 'happy': (.07, -.01), 'blink': (-.05, .1)}[mood]; z0 = .27 + t[0]
        w = .06 if who == 'uncle' else .036
        tube([surf(s * .2, z0 + t[1], .02), surf(s * .36, z0 + .06 + t[1] * .25, .025), surf(s * .52, z0 - .01 - t[1] * .3, .02)], [w * .8, w, w * .45], br, parent=g, squash=1.3)
    mz = -.46; R2 = (.95, .93, .98)
    def m(x, z, o=0): return surf(x, z, o + .004)
    lip = mat('#8c3b2c', .4)
    if mood in ('worry', 'blink'): tube([m(-.13, mz - .055, .01), m(-.05, mz + .005, .01), m(.05, mz + .005, .01), m(.13, mz - .055, .01)], [.018, .03, .018], lip, parent=g)
    else:
        W, H = (.17, .15) if mood == 'talk' else (.27, .2); n = 26; pts = []
        for i in range(n): a = i / n * tau; x = W * math.cos(a); z = H * math.sin(a); z = z * (.28 if z > 0 else 1.1) if mood == 'happy' else z * (.8 if z > 0 else 1); pts.append((x, z + mz + .04))
        top = [m(x, z, .012) for x, z in pts]; RG = (1, .75, .5, .25, .02); vs = [m(x * k, mz + (z - mz) * k, .012) for k in RG for x, z in pts]
        mesh(vs, [(a * n + i, a * n + (i + 1) % n, (a + 1) * n + (i + 1) % n, (a + 1) * n + i) for a in range(4) for i in range(n)], mat('#7c1d20', .35), parent=g); tube(top + [top[0]], .02, lip, False, parent=g, cap=False)
        x, y, z = m(0, mz - H * .5, .0); ball(1, mat('#f0716c', .3, coat=.6), (W * .6, .035, H * .33), parent=g, loc=(x, y, z), rot=(20, 0, 0))
        if mood == 'happy': tube([m(-.17, mz + .045, .012), m(0, mz + .035, .014), m(.17, mz + .045, .012)], [.03, .04, .03], mat('#fffaf0', .2, coat=.5), parent=g, squash=.6)
    if who == 'uncle':
        for s in (-1, 1): tube([m(0, mz + .15, .05), m(s * .16, mz + .15, .06), m(s * .31, mz + .06, .04), m(s * .4, mz + .1, .03)], [.075, .085, .055, .012], mat('#2c2320', .7, bump=('noise', .5, 26)), parent=g)
    if who == 'granny':
        for s in (-1, 1):
            q = surf(s * .39, -.07, .13); torus(.27, .024, mat('#e0a63a', .2, 1), parent=g, loc=q, rot=(90, 0, s * 14)); cyl(.255, .012, mat('#ffffff', .02, trans=1, alpha=.16), .003, parent=g, loc=q, rot=(90, 0, s * 14))
            tube([(s * .65, -.92, -.03), (s * .95, -.5, .0), (s * 1.06, 0, .02)], .02, mat('#e0a63a', .2, 1), parent=g)
        tube([surf(-.12, -.06, .17), surf(0, -.02, .16), surf(.12, -.06, .17)], .02, mat('#e0a63a', .2, 1), parent=g)

def hairmat(c): return mat(c, .42, bump=('noise', .15, 9), coat=.25)
def strands(g, m, L):
    for pts, r in L: tube(pts, r, m, parent=g, n=18)
def shell(p, off, front=.36, side=-.35, back=-.75, k=.1, wave=.0):
    """머리를 덮는 머리카락 껍질. 앞머리선은 front 높이"""
    d = ell(p, (0, .03, .03), (1.0 + off, .93 + off, .95 + off)); x, y, z = p[..., 0], p[..., 1], p[..., 2]
    line = np.where(y < 0, front + (side - front) * np.clip((y + .62) / .62, 0, 1) ** 1.2, side + (back - side) * np.clip(y / .5, 0, 1)); d = smax(d, line + wave * np.cos(x * 7) - z, k)
    return smax(d, -ell(p, (0, 0, 0), (.97, .9, .92)), .02)
def hair(g, who):
    if who == 'boy':
        m = hairmat('#2a211f'); p, lo, st = grid((-1.25, -1.25, -.95), (1.25, 1.25, 1.35), 150); d = shell(p, .12, .42, -.18, -.6, .1)
        an = np.arctan2(p[..., 0], -p[..., 1] - .1); d = d - .022 * np.cos(an * 13)
        for a, l, tz in ((-62, .36, .1), (-40, .4, .02), (-18, .44, .06), (6, .42, .0), (28, .42, .07), (52, .38, .08)):
            s, c = math.sin(math.radians(a)), math.cos(math.radians(a)); d = smin(d, path_sdf(p, [(s * .7, -c * .66, .74), (s * .95, -c * .93, .5), (s * .93 + .08, -c * .97, .5 - l + tz)], [.2, .19, .03]), .05)
        for x, y, X, Y, Z in ((.0, .1, .22, .0, 1.32), (-.2, .2, -.12, .25, 1.27), (.2, .3, .45, .4, 1.22)): d = smin(d, cap(p, (x, y, .92), (X, Y, Z), .17, .03), .08)
        iso(d, lo, st, m, parent=g)
    if who == 'girl':
        m = hairmat('#8a4a24'); p, lo, st = grid((-1.3, -1.25, -1.0), (1.3, 1.25, 1.3), 150); d = shell(p, .12, .46, -.3, -.8, .08); an = np.arctan2(p[..., 0], -p[..., 1])
        d = d - .02 * np.cos(an * 12)
        for a, l, w in ((-58, .42, .19), (-34, .36, .19), (-10, .33, .19), (14, .34, .19), (38, .38, .19), (60, .44, .18)):
            s, c = math.sin(math.radians(a)), math.cos(math.radians(a)); d = smin(d, path_sdf(p, [(s * .6, -c * .6, .8), (s * .95, -c * .93, .52), (s * .97, -c * .97, .52 - l)], [.2, w, .07]), .035)
        iso(d, lo, st, m, parent=g)
        for s in (-1, 1):   # 양갈래
            p, lo, st = grid((-.45, -.45, -1.25), (.75, .45, .35), 110); d = path_sdf(p, [(0, 0, .1), (.22, 0, -.15), (.3, -.04, -.6), (.14, -.08, -1.05)], [.2, .3, .28, .03], .1); an = np.arctan2(p[..., 1], p[..., 0] - .2); d = d - .02 * np.cos(an * 7 + p[..., 2] * 5)
            o = iso(d, lo, st, m, parent=g, loc=(s * 1.08, .12, .12)); o.scale = (s, 1, 1)
            torus(.17, .075, paint('#ffcf3f'), parent=g, loc=(s * 1.12, .12, .14), rot=(0, s * 60, 0)); ball(.1, paint('#ff6f61'), parent=g, loc=(s * 1.13, -.06, .2))
        f = empty(surf(-.52, .56, .2), (18, 0, -30), g); [ball(.085, paint('#ffffff'), (1, .5, 1), parent=f, loc=(.1 * math.cos(a), 0, .1 * math.sin(a))) for a in np.arange(5) / 5 * tau]; ball(.065, paint('#ffcf3f'), (1, .8, 1), parent=f, loc=(0, -.04, 0))
    if who == 'granny':
        m = hairmat('#d9d4d0'); p, lo, st = grid((-1.3, -1.25, -1.0), (1.3, 1.25, 1.3), 150); d = shell(p, .12, .5, -.25, -.7, .1); d = d - .025 * np.cos(p[..., 0] * 17 + np.sign(p[..., 0]) * p[..., 2] * 5)
        for s in (-1, 1): d = smin(d, path_sdf(p, [(s * .05, -.72, .78), (s * .45, -.86, .62), (s * .88, -.52, .3), (s * 1.0, -.1, -.05)], [.12, .2, .2, .1]), .06)
        iso(d, lo, st, m, parent=g); p, lo, st = grid((-.6, -.6, -.5), (.6, .6, .55), 90); r = np.linalg.norm(p, axis=-1); d = ell(p, (0, 0, 0), (.46, .44, .38)) - .03 * np.cos(np.arctan2(p[..., 1], p[..., 0]) * 3 + r * 0 + p[..., 2] * 14); iso(d, lo, st, m, parent=g, loc=(0, .16, 1.24))
        torus(.3, .05, paint('#b14a8c'), parent=g, loc=(0, .13, 1.0)); tube([(-.62, .1, 1.18), (.62, .1, 1.42)], [.035, .03], brass_(), parent=g); ball(.085, paint('#ff6f61'), parent=g, loc=(.62, .1, 1.42))
    if who == 'uncle':
        m = hairmat('#2c2320'); p, lo, st = grid((-1.25, -1.2, -.95), (1.25, 1.25, 1.3), 120); d = shell(p, .06, .6, -.35, -.6, .06); iso(d, lo, st, m, parent=g)
        st_ = mat('#e8bd68', .75, bump=('knit', .5, 9)); lathe([(1.02, .36), (1.35, .33), (1.7, .24), (1.78, .2), (1.8, .23), (1.72, .3), (1.36, .41), (1.06, .46), (1.02, .62), (.95, .85), (.78, 1.08), (.5, 1.2), (0, 1.22)], st_, 96, parent=g, rot=(-7, 0, 0))
        lathe([(1.07, .43), (1.09, .45), (1.055, .64), (1.02, .66)], mat('#c8402f', .6), 96, parent=g, rot=(-7, 0, 0))
        for r in (1.2, 1.36, 1.52, 1.68): torus(r, .022, st_, 96, parent=g, loc=(0, 0, .41 - (r - 1.06) * .27), rot=(-7, 0, 0))
    if who == 'hero':
        m = hairmat('#6b3a1e'); p, lo, st = grid((-1.25, -1.25, -.95), (1.25, 1.25, 1.1), 150); d = shell(p, .09, .5, -.32, -.72, .08); d = d - .02 * np.cos(np.arctan2(p[..., 0], -p[..., 1]) * 13)
        for a, l in ((-66, .5), (-46, .36), (-24, .3), (-4, .36), (20, .28), (46, .34), (66, .48)):
            s, c = math.sin(math.radians(a)), math.cos(math.radians(a)); d = smin(d, path_sdf(p, [(s * .8, -c * .78, .62), (s * .97, -c * .97, .42), (s * .98 + .06, -c * .99, .45 - l)], [.17, .17, .03]), .04)
        iso(d, lo, st, m, parent=g)
        o = empty((0, .02, .08), (-9, 0, 0), g); cm = mat('#ff8a2e', .55, bump=('noise', .1, 60), sheen=.4)
        lathe([(1.09, .3), (1.12, .33), (1.14, .42), (1.11, .62), (.98, .86), (.72, 1.06), (.38, 1.16), (0, 1.18)], cm, 96, parent=o); lathe([(1.13, .3), (1.155, .32), (1.16, .43), (1.13, .45)], mat('#e0671a', .5), 96, parent=o); ball(.075, mat('#e0671a', .5), parent=o, loc=(0, 0, 1.18))
        p, lo, st = grid((-1.1, -2.0, .1), (1.1, -.4, .7), 130); x, y, z = p[..., 0], p[..., 1], p[..., 2]; h = z - (.37 - .18 * (x / .9) ** 2 - .1 * np.clip(-y - 1, 0, 2)); d = np.maximum(np.abs(h) - .035, np.hypot(x / .98, (y + .75) / 1.02) - 1); d = smax(d, .98 - np.hypot(x, y), .05); iso(d, lo, st, mat('#e0671a', .45), parent=o)
        # 고글
        tube([(s_ * 1.0, y_, .62) for s_, y_ in ((-1.0, .3), (-1.07, 0), (-.86, -.66), (-.4, -1.03), (0, -1.1), (.4, -1.03), (.86, -.66), (1.07, 0), (1.0, .3))], .055, mat('#3b2a22', .6), parent=o, squash=2)
        for s in (-1, 1):
            e = empty((s * .33, -1.12, .68), (68, 0, s * 17), o); lathe([(.2, 0), (.27, 0), (.29, .04), (.29, .13), (.26, .17), (.21, .17), (.2, .12), (.2, 0)], mat('#4a3b34', .3, .6), parent=e); lathe([(0, .16), (.1, .15), (.21, .11)][::-1], mat('#58d6e8', .04, coat=1, emit=.12), parent=e)
def brass_(): return mat('#f2b233', .2, 1)

def body(g, who, wave=False):
    g = empty((0, .02, -.0), (0, 0, 0), g); g.scale = (.84, .9, .95)
    p, lo, st = grid((-1.75, -.95, -4.0), (1.75, .95, -.85), 210); x, y, z = p[..., 0], p[..., 1], p[..., 2]
    fat = {'uncle': 1.16, 'granny': 1.06}.get(who, 1); d = smin(ell(p, (0, .08, -2.45), (.92 * fat, .62 * fat, 1.75)), ell(p, (0, .08, -1.62), (.82 * fat, .46, .42)), .25); arms = None
    for s in (-1, 1):
        P = [(s * .78 * fat, .1, -1.62), (s * 1.12 * fat, .02, -2.2), (s * 1.18 * fat, -.1, -2.9), (s * 1.1, -.15, -4.0)]
        if who == 'hero' and s == 1 and wave: P = [(.76, .1, -1.62), (1.22, -.05, -2.05), (1.42, -.35, -1.9), (1.44, -.5, -1.45)]
        a = path_sdf(p, P, [.29, .265, .235, .22]); arms = a if arms is None else np.minimum(arms, a)
    d = smin(d, arms, .07); d = smax(d, -cap(p, (0, .0, -1.15), (0, -.02, -1.5), .36, .3), .06)
    shirt = {'hero': '#fff4dd', 'boy': '#3f8ff0', 'girl': '#ff7d7a', 'granny': '#9a63b8', 'uncle': '#5c9a53'}[who]
    knit = {'granny': ('knit', .9, 5), 'girl': ('knit', .6, 7)}.get(who, ('noise', .12, 50))
    def col(v):
        c = np.tile(C(shirt), (len(v), 1)); X, Y, Z = v.T
        def put(mask, h): c[mask] = C(h)
        def soft(dist, h): k = np.clip(.5 - dist / .03, 0, 1)[:, None]; c[:] = c * (1 - k) + C(h) * k
        if who == 'boy': soft(np.abs(Z + 2.25) - .13, '#ffffff'); soft(np.abs(Z + 2.62) - .1, '#ffd257')
        if who == 'girl': soft(np.maximum(np.abs(X) - .2 - (-1.4 - Z) * .22, Y), '#fff6ea')
        if who == 'granny': soft(np.maximum(np.maximum(np.abs(X) - .55 * (Z + 2.0), Y), -Z - 2), '#f7e7cf')
        if who == 'hero': soft(np.maximum(np.maximum(np.abs(X) - .55, Y), Z + 1.98), '#16a398'); soft(np.maximum(Z + 2.72, np.abs(X) - .97), '#16a398')
        if who == 'uncle': soft(np.maximum(np.abs(X) - (Z + 2.1) * .5, Y), '#fff4dd')
        return c
    bo = iso(d, lo, st, mat('#fff', .75, vcol=True, bump=knit, sheen=.35), col, parent=g); BB = BVHTree.FromPolygons([v.co for v in bo.data.vertices], [tuple(f.vertices) for f in bo.data.polygons])
    torus(.36, .06, mat({'hero': '#f3e3c4', 'boy': '#2f74cf', 'girl': '#fff6ea', 'granny': '#83509f', 'uncle': '#4b8344'}[who], .75), parent=g, loc=(0, .05, -1.26), rot=(8, 0, 0))
    def front(x, z, o=0, y0=-3):
        h = BB.ray_cast(Vector((x, y0, z)), Vector((0, 1, 0)))[0]; return (x, (h.y if h else 0) - o - .005, z)
    if who == 'hero':
        t = mat('#16a398', .7, bump=('noise', .15, 60)); tk = mat('#0f8078', .7)
        for s in (-1, 1):
            tube([front(s * .47, -2.12, .03), front(s * .5, -1.8, .03), front(s * .5, -1.5, .05), (s * .48, .02, -1.2), (s * .45, .35, -1.35)], .1, t, parent=g, squash=.45); q = front(s * .47, -2.1, .05); cyl(.1, .05, brass_(), .02, parent=g, loc=q, rot=(80, 0, 0))
        q = [front(x, z, .02) for x, z in ((-.28, -2.3), (.28, -2.3), (.25, -2.62), (0, -2.7), (-.25, -2.62), (-.28, -2.3))]; tube(q, .025, tk, False, parent=g); tube([front(-.55, -1.99, .01), front(0, -2.0, .02), front(.55, -1.99, .01)], .035, tk, parent=g)
        w = empty(front(.1, -2.34, .02), (0, -16, 0), g); box((.09, .06, .5), steel_(), .02, parent=w, loc=(0, 0, .05)); 
        p, lo, st = grid((-.2, -.06, -.2), (.2, .06, .2), 60); dd = np.maximum(np.hypot(p[..., 0], p[..., 2]) - .15, np.abs(p[..., 1]) - .035); dd = smax(dd, -np.maximum(np.abs(p[..., 0]) - .06, -.02 - p[..., 2]), .02); iso(dd, lo, st, steel_(), parent=w, loc=(0, 0, .34))
    if who == 'boy':
        for s in (-1, 1): tube([front(s * .3, -1.35, .08), front(s * .27, -1.7, .05), front(s * .28, -1.95, .04)], .028, mat('#ffffff', .6), parent=g)
    if who == 'girl':
        for z in (-1.75, -2.1, -2.45): q = front(.24 + (-1.4 - z) * .22, z, .02); ball(.055, paint('#ffcf3f'), (1, .6, 1), parent=g, loc=q)
    if who == 'granny':
        for i in range(9): a = math.radians(-70 + i * 17.5); ball(.075, mat('#fff8ee', .15, coat=1), parent=g, loc=(.43 * math.sin(a), -.42 * math.cos(a) + .02, -1.32 - .1 * math.cos(a)))
        for z in (-2.05, -2.4, -2.75): ball(.065, paint('#ffd257'), (1, .6, 1), parent=g, loc=front(0, z, .02))
    if who == 'uncle':
        tw = mat('#fffaf0', .9, bump=('noise', .7, 40), sheen=.6); tube([front(.55, -2.15, .05), front(.53, -1.75, .07), front(.47, -1.42, .06), (.42, .05, -1.1), (0, .42, -1.02), (-.42, .05, -1.1), front(-.47, -1.42, .06), front(-.55, -1.8, .07), front(-.57, -2.35, .05)], [.14, .16, .15, .14, .14, .14, .15, .16, .14], tw, parent=g, squash=.7)
        for z in (-2.3, -2.65): ball(.06, paint('#ffd257'), (1, .6, 1), parent=g, loc=front(0, z, .02))
    if wave:   # 스패너를 든 손
        h = empty((1.44, -.52, -1.2), (0, 8, 0), g); sk = mat(SKIN[who], .5, sss=.2, coat=.1); p, lo, st = grid((-.35, -.4, -.35), (.35, .4, .4), 80); d = ell(p, (0, 0, 0), (.22, .2, .23))
        for i in range(4): d = smin(d, cap(p, (-.17, -.13, -.13 + i * .1), (.12, -.2, -.13 + i * .1), .065), .02)
        d = smin(d, cap(p, (.2, 0, .05), (-.02, -.22, .22), .075), .04); iso(d, lo, st, sk, parent=h); torus(.21, .06, mat('#f3e3c4', .75), parent=h, loc=(0, .02, -.24))
        w = empty((0, -.04, 0), (0, 14, 0), h); box((.17, .1, 1.5), steel_(), .04, parent=w, loc=(0, 0, .35)); p, lo, st = grid((-.45, -.1, -.45), (.45, .1, .45), 110); dd = np.hypot(p[..., 0], p[..., 2]) - .33; dd = smax(dd, -np.maximum(np.abs(p[..., 0]) - .14, -.06 - p[..., 2]), .04); iso(smax(dd, np.abs(p[..., 1]) - .075, .03), lo, st, steel_(), parent=w, loc=(0, 0, 1.2), rot=(0, 20, 0))
def steel_(): return mat('#c9d3dc', .2, 1)

def person(who, mood, wave=False):
    g = empty(); h = empty((0, 0, 0), (0, {'happy': -4}.get(mood, 0), 0), g); head(h, who); face(h, who, mood); hair(h, who); body(g, who, wave); return g
def char_scene(w=360, h=400, big=False):
    s = reset(); area((-4.5, -7, 5.5), (0, 0, -.6), 3.2, 620, '#fff0dc'); area((6, -4, 2), (0, 0, -.5), 4, 170, '#d8e8ff'); area((3.5, 6, 4), (0, 0, 0), 2.5, 620, '#ffd9a8'); area((-4, 5, 3), (0, 0, 0), 2.5, 300, '#bfe0ff'); area((.6, -8, -1.2), (0, 0, -.2), 3, 230, '#fff1e2')
    bpy.context.scene.world.node_tree.nodes['Background'].inputs[1].default_value = .55
    stage_cam(w, h, (.0, 0, -.72) if not big else (.18, 0, -.95), 4.1 if not big else 4.5, math.radians(4), 18, 2)
