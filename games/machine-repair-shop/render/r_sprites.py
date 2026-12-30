"""물건·부품·단면·소품 스프라이트"""
import sys; from things import *; import lib; from things2 import ITEMS2, part2, cut2; from things3 import ITEMS3, part3, cut3; from things4 import ITEMS4, part4, cut4; ITEMS2.update(ITEMS3); ITEMS2.update(ITEMS4); ITEMS.update(ITEMS2)
def catcher(r=.94):
    o = cyl(r, .02, mat('#8a949e', .5, .3), .005, loc=(0, 0, -.021)); o.is_shadow_catcher = True
def cam_item(scale=2, w=290, h=280): stage_cam(w, h, (0, 0, .82), w / 100, scale=scale)
def base(): reset(); lights(.95); area((-2, -9, 3), (0, 0, 1), 3, 110, '#fff4e2')
N = dict(chain=16, crank=20, wheel=8, stool=1, mill=8, scooter=12, saddle=12, truck=12, bike=16, moto=16, cake=8, clock=28, fan=8, rear=24, puppet=16, wiper=20)
def cut(kind):
    """구멍 모양을 보여 주는 단면"""
    g = empty((0, 0, 0), (0, 0, -16)); hot, st_ = C('#ff9a4a'), C('#b9c6d2')
    if kind == 'wheel':
        e = empty((0, 0, -.95), (0, 0, 0), g); thread(.42, 1.75, .17, steel(), .06, parent=e); hexnut(.74, .5, .4, brass(), parent=e, loc=(0, 0, .72), rot=(0, 0, 14)); cyl(1.05, .16, steel(), .04, parent=e, loc=(0, 0, .28)); cyl(.115, .06, mat('#120b08', 1), .003, parent=e, loc=(.12, -.375, 1.33), rot=(90, 0, 18)); torus(.13, .025, mat('#ff9a4a', .4, emit=.6), parent=e, loc=(.125, -.42, 1.33), rot=(90, 0, 18)); return
    p, lo, st = grid((-1.35, -.1, -.8), (1.35, .95, .8), 230); x, y, z = p[..., 0], p[..., 1], p[..., 2]; r = np.hypot(y, z); cy = 0
    bore = {'chain': r - .27, 'crank': (r - (.4 - (x + 1.25) / 2.5 * .26)) * .99, 'stool': r - .27 - .055 * np.abs(((x / .2 + np.arctan2(z, y) / tau) % 1) * 2 - 1)}[kind]
    d = rbox(p, (0, 0, 0), (1.25, .8, .7), .06); d = np.maximum(np.maximum(d, -y), -bore)
    if kind == 'stool': d = np.maximum(d, .012 - np.abs(x))
    def col(v):
        c = np.tile(st_, (len(v), 1)); f = v[:, 1] < .012; c[f] = hot; stripe = f & (((v[:, 0] * (1 if kind != 'stool' else np.sign(v[:, 0])) + v[:, 2]) * 5 % 1) < .28); c[stripe] = C('#ffc48c'); return c
    iso(d, lo, st, mat('#fff', .35, .25, vcol=True, coat=.3), col, parent=g)
C = lambda h: np.array(lin(h)[:3])
def coin(): 
    g = empty((0, 0, 0), (78, 0, 24)); lathe([(0, -.05), (.72, -.05), (.76, -.1), (.92, -.1), (.96, -.06), (.96, .06), (.92, .1), (.76, .1), (.72, .05), (0, .05)], mat('#ffc22e', .2, 1), 128, parent=g); hexnut(.4, .12, .2, mat('#ffd45e', .2, 1), parent=g, loc=(0, 0, .08))
def lock():
    g = empty((0, 0, 0), (8, 0, -16)); box((1.2, .5, .95), mat('#f2b233', .25, 1), .12, parent=g, loc=(0, 0, -.35)); tube([(-.36, 0, .05), (-.36, 0, .45), (-.2, 0, .74), (.2, 0, .74), (.36, 0, .45), (.36, 0, .05)], .1, steel(), parent=g); cyl(.13, .04, mat('#3a2418', .6), .01, parent=g, loc=(0, -.24, -.26), rot=(90, 0, 0)); box((.1, .04, .3), mat('#3a2418', .6), .01, parent=g, loc=(0, -.25, -.45))
def book():
    g = empty((0, 0, 0), (62, 0, -14)); c = paint('#178f86', .35); box((1.7, 2.1, .08), c, .03, parent=g, loc=(0, 0, .2)); box((1.7, 2.1, .08), c, .03, parent=g, loc=(0, 0, -.2)); box((.1, 2.1, .46), c, .04, parent=g, loc=(-.83, 0, 0)); box((1.56, 1.96, .32), mat('#fff4dd', .8), .01, parent=g, loc=(.02, 0, 0)); box((.22, .5, .05), paint('#e8492a'), .01, parent=g, loc=(.55, -1.05, .02)); from shop import gear; gear(empty((.05, .05, .28), (-90, 0, 0), g), .55, '#ffc93c')
def awning():
    n = 17; W = 9.4; aw = W / n
    for i in range(n):
        xa = -W / 2 + i * aw; m = mat(('#e8492a', '#fff4dd')[i % 2], .7, bump=('noise', .1, 60)); V, F = [], []; prof = [(0, .52), (-.35, .44), (-.7, .28), (-.95, .06)]
        for y_, z_ in prof: V += [(xa, y_, z_), (xa + aw, y_, z_)]
        F = [(2 * k, 2 * k + 1, 2 * k + 3, 2 * k + 2) for k in range(3)]; b = len(V); V += [(xa + aw / 2 - aw / 2 * math.cos(a), -.965, -.1 - .16 * math.sin(a)) for a in np.linspace(0, pi, 13)]; F += [tuple([6, 7] + list(range(b + 12, b - 1, -1)))]
        mesh(V, F, m, smooth=False).modifiers.new('s', 'SOLIDIFY').thickness = .04
    box((W + .1, .2, .14), wood('#8a4f24', 'x'), .04, loc=(0, .05, .55))
def hammer(): from_shop('hammer')
def spanner(): from_shop('spanner')
def from_shop(n): import shop; g = empty((0, 0, 0), (0, 40, 0)); getattr(shop, n)(g); g.scale = (1.25,) * 3
def pliers():
    g = empty((0, 0, 0), (0, 40, 0))
    for s in (-1, 1): tube([(s * .1, 0, .05), (s * .34, 0, -.35), (s * .26, 0, -1.0)], [.08, .1, .09], paint('#e8492a'), parent=g); tube([(-s * .02, 0, .0), (-s * .2, 0, .4), (-s * .07, 0, .92)], [.12, .11, .04], steel(), parent=g)
    cyl(.15, .24, dark(), .02, parent=g, loc=(0, .12, .06), rot=(90, 0, 0))
def wood_bg():
    for i in range(6): box((14, 1, .3), wood(('#8a4a22', '#7d421d', '#935127')[i % 3], 'x', .5), .03, loc=(((i * 37) % 11) * .5, 0, -2.5 + i), rot=(90, 0, 0))
for a in sys.argv[1:]:
    k, *r = a.split(':'); r = r[0] if r else ''
    if k in ITEMS:
        if r == 'run':
            for f in range(N[k]):
                base(); lib.RUST = 0; lib.RUN = 1; catcher(1.12 if k not in ITEMS2 else 1.3); g = ITEMS[k]('fixed', f / N[k])
                if k == 'crank': g.location.x = .22   # 페달이 화면 밖으로 나가지 않게
                if k == 'stool': b = empty((0, 0, 1.5), (0, 0, -14), g); box((.86, .5, .36), paint('#2f6fb5', .3), .05, parent=b, loc=(0, 0, .18)); box((.88, .52, .08), paint('#3f86d2', .3), .03, parent=b, loc=(0, 0, .4)); tube([(-.22, 0, .43), (-.21, 0, .6), (.21, 0, .6), (.22, 0, .43)], .035, dark(), parent=b); [box((.1, .05, .14), brass(), .015, parent=b, loc=(s * .28, -.26, .34)) for s in (-1, 1)]
                cam_item(1.7 if k != 'stool' else 2); render('run/%s_%02d' % (k, f), 48 if k not in ITEMS4 else 32)
        else: base(); lib.RUST = 1 if r == 'rusty' else 0; catcher(.94 if k not in ITEMS2 else 1.25); ITEMS[k]('fixed' if r == 'fixed' else 'broken'); cam_item(); render('item/%s_%s' % (k, r), 128)
    elif k == 'part': base(); g = part2(r) if r in ('shaft', 'bearing', 'coil', 'leaf') else part3(r) if r in ('block', 'disc') else part4(r) if r in ('friction', 'gear', 'belt', 'chain', 'cam', 'link') else part(r); g.rotation_euler = (math.radians(-14), math.radians(-7), math.radians(-13)); stage_cam(220, 130, (0, 0, 0), 2.2, 0, 20, 3); render('part/' + r, 128)
    elif k == 'cut': base(); (cut4 if r in ITEMS4 else cut3 if r in ITEMS3 else cut2 if r in ITEMS2 else cut)(r); stage_cam(300, 200, (0, 0, 0), 3.0, math.radians(14), 20, 2); render('cut/' + r, 128)
    elif k == 'oil':
        base(); g = oilcan()
        if r == 'pour': g.rotation_euler = (0, math.radians(-38), 0)
        else: catcher(1.6)
        stage_cam(330, 250, (-.18, 0, .65) if r != 'pour' else (-.75, 0, .55), 3.3, scale=2); render('item/oil_' + r, 128)
    else: reset(); lights(.42); area((-2, -9, 3), (0, 0, 0), 4, 110, '#fff4e2'); globals()[k](); (stage_cam(940, 130, (0, -.4, .12), 9.6, math.radians(8), 30, 1.6) if k == 'awning' else stage_cam(600, 400, (0, 0, 0), 6, 0, 20, 2) if k == 'wood_bg' else stage_cam(120, 120, (0, 0, 0), 2.6, math.radians(6), 14, 2)); render('ui/' + k, 128)
