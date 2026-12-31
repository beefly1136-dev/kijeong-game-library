"""확대 작업대에서 움직이는 부품 층. 정면에서 본 그림이고 100픽셀이 1칸이다. python r_work.py 이름..."""
import sys; from things4 import *; import lib
HOT, ST, C = '#ff9a4a', '#b9c6d2', lambda h: np.array(lin(h)[:3])
def base(): reset(); lights(.62); area((-2, -9, 4), (0, 0, 0), 4, 210, '#fff4e2'); area((1, -12, -1), (0, 0, 0), 7, 260, '#f2f6ff')
def section(W, H, bore, seg=None, res=300, wood_=False):
    """구멍이 보이게 자른 덩어리. bore(x, r)은 구멍 안에서 음수"""
    a = W / 2; b = H / 2; p, lo, st = grid((-a - .06, -.06, -b - .06), (a + .06, .95, b + .06), res); x, y, z = p[..., 0], p[..., 1], p[..., 2]
    d = np.maximum(np.maximum(rbox(p, (0, 0, 0), (a, .85, b), .07), -y), -bore(x, np.hypot(y, z)))
    c1, c2, c3 = (C('#d08a48'), C('#e2a563'), C('#8d4f25')) if wood_ else (C(HOT), C('#ffc48c'), C(ST))
    def col(v): c = np.tile(c3, (len(v), 1)); f = v[:, 1] < .012; c[f] = c1; s = f & (((v[:, 0] + v[:, 2]) * 3.2 % 1) < .28); c[s] = c2; return c
    iso(d, lo, st, mat('#fff', .35, .25 if not wood_ else 0, vcol=True, coat=.3), col)
def hbar(f): return empty((0, 0, 0), (0, 90, 0)) if f else empty()
def pan(): return panel(empty())
def fork(p, L=3.1):
    """가운데 여섯모 구멍이 있는 스패너. 원점이 볼트 머리의 중심"""
    q, lo, st = grid((-.95, -.95, -.14), (L + .75, .95, .14), 330); x, y, z = q[..., 0], q[..., 1], q[..., 2]; r = np.hypot(x, y); d = r - .86; d = smin(d, np.maximum(np.maximum(np.abs(y) - .27, -x), x - L), .22); e = np.hypot(x - L, y) - .5; d = smin(d, e, .2); d = np.maximum(d, .56 - hexr(y, x)); d = np.maximum(d, .24 - np.hypot(x - L, y))
    d = np.maximum(d, np.where((x > 1.15) & (x < L - .75), .035 - np.maximum(np.abs(y) - .1, .1 - z), -9)); iso(smax(d, np.abs(z) - .11, .04), lo, st, iron(), parent=p, loc=(0, 0, .3))
W = {}
def L(name, w, h):
    def f(g): W[name] = (w, h, g); return g
    return f
@L('bore', 420, 260)
def _(): section(4.0, 2.4, lambda x, r: r - .44)
@L('bore2', 420, 260)
def _(): section(4.0, 2.4, lambda x, r: (r - (.7 - (x + 2) / 4 * .42)) * .99)
@L('parallel', 440, 110)
def _(): parallel(hbar(1), 4.2, .42)
@L('taper', 440, 160)
def _(): taper(hbar(1), 4.2, .68, .26)
@L('nut', 300, 420)
def _():
    e = empty((0, 0, -1.9)); thread(.72, 3.7, .3, steel(), .1, parent=e); cyl(1.4, .24, steel(), .05, parent=e, loc=(0, 0, .02)); hexnut(1.06, .8, .7, brass(), parent=e, loc=(0, 0, .68), rot=(0, 0, 14)); [(cyl(.17, .1, mat('#120b08', 1), .003, parent=e, loc=(q * .57, -.3, 2.55), rot=(90, 0, q * 62)), torus(.19, .035, mat(HOT, .4, emit=.6), parent=e, loc=(q * .63, -.33, 2.55), rot=(90, 0, q * 62))) for q in (-1, 1)]
@L('pin', 330, 130)
def _():   # 고리와 곧은 몸통. 오른쪽 끝이 두 갈래의 시작
    tube([(1.65, 0, .1), (-.5, 0, .1), (-.78, 0, .16), (-1.05, 0, .42), (-1.38, 0, .36), (-1.5, 0, 0), (-1.38, 0, -.36), (-1.05, 0, -.42), (-.78, 0, -.16), (-.5, 0, -.1), (1.65, 0, -.1)], .1, steel(), n=20, cap=False)
@L('leg', 190, 40)
def _(): tube([(-.8, 0, 0), (0, 0, 0), (.8, 0, 0)], .1, steel(), n=20)
@L('seat', 420, 420)
def _(): p = pan(); disc_(2.0, .3, wood('#d29149', 'x'), -.4, .1, parent=p); disc_(1.05, .1, steel(), -.1, .04, parent=p)
@L('hex', 150, 150)
def _(): p = pan(); hexnut(.55, .5, 0, steel(), parent=p, loc=(0, 0, .3), rot=(0, 0, 30)); disc_(.34, .02, dark(), .55, .006, parent=p); disc_(.3, .03, steel(), .55, .006, parent=p)
@L('fork', 520, 200)
def _(): e = empty((-1.6, 0, 0)); fork(panel(e))
@L('post', 90, 300)
def _(): section(.8, 2.9, lambda x, r: r - .3, res=200, wood_=True)
@L('wheel', 290, 260)
def _(): section(2.8, 2.5, lambda x, r: r - .3, res=260, wood_=True)
@L('shaft', 660, 110)
def _(): e = hbar(1); lathe([(0, -3.2), (.2, -3.2), (.26, -3.12), (.26, -2.3), (.285, -2.27), (.285, 2.27), (.26, 2.3), (.26, 3.12), (.2, 3.2), (0, 3.2)], steel(), 72, parent=e); torus(.3, .05, brass(), parent=e, loc=(0, 0, -2.7))
@L('hub', 440, 440)
def _():
    p = pan(); lathe([(1.76, -.3), (2.02, -.3), (2.1, -.22), (2.1, .1), (2.02, .18), (1.76, .18), (1.76, -.3)], mat('#ff8a2a', .3, coat=.5), 128, parent=p); lathe([(1.3, -.3), (1.8, -.3), (1.8, .22), (1.72, .28), (1.38, .28), (1.3, .2), (1.3, -.3)], mat('#fff2d8', .3, coat=.6), 128, parent=p); disc_(1.31, .02, black(), -.28, .002, parent=p)
@L('axle', 100, 100)
def _(): p = pan(); disc_(.4, .9, steel(), -.2, .06, parent=p); disc_(.14, .02, dark(), .71, .004, parent=p)
@L('ball', 280, 280)
def _(): bearing(empty((0, 0, 0), (-90, 0, 0)), 1.68, 0, 9)
@L('cup', 340, 90)
def _(): cyl(1.55, .24, dark(), .06, loc=(0, 0, -.38)); lathe([(.92, 0), (1.12, 0), (1.12, .22), (1.06, .27), (.92, .27), (.92, 0)], mat(ST, .35, .25, coat=.3), 96, loc=(0, 0, -.12))
@L('coil', 210, 310)
def _(): coil(empty((0, 0, -1.45)), 2.9, .82, .12, 6.3)
for i_, l_ in enumerate((6.0, 4.6, 3.3, 2.1)):
    def _(l=l_, i=i_): strip(l, .8, .2, .075, -.075 * l * l / 8, (steel() if i % 2 == 0 else mat('#8e9aa6', .3, 1, bump=('noise', .02, 40))), empty()); [lathe([(.1, -.4), (.21, -.4), (.21, .4), (.1, .4), (.1, -.4)], steel(), 48, loc=(s * (l / 2 + .1), 0, .075 * l * l / 8 + .12), rot=(90, 0, 0)) for s in (-1, 1) if i == 0]
    W['leaf%d' % (i_ + 1)] = (660 if i_ == 0 else int(l_ * 100 + 30), 130, _)
@L('clamp', 130, 190)
def _():
    for x in (-.42, .42): cyl(.075, 1.6, brass(), .02, loc=(x, 0, -.8)); hexnut(.15, .14, .07, steel(), 40, loc=(x, 0, -.68))
    box((1.15, .5, .16), dark(), .05, loc=(0, 0, .72)); box((1.15, .5, .16), dark(), .05, loc=(0, 0, -.5))
@L('tire', 150, 470)
def _():
    p = pan(); e = empty((0, 0, -5.6), (0, 90, 0)); r = 7.7; lathe([(r - .95, -.3), (r - .55, -.44), (r - .2, -.42), (r, -.18), (r, .18), (r - .2, .42), (r - .55, .44), (r - .95, .3), (r - .95, -.3)], rub(), 220, parent=e)
    for a in range(-40, 41, 2): box((.62, .08, .05), mat('#20242a', .8), .015, parent=empty((0, 0, 0), (0, 0, 0), e), loc=(0, 0, 0)) if 0 else None
@L('block', 250, 330)
def _():   # 오른쪽 팔. 블록의 안쪽 면이 왼쪽 끝
    m = steel(); tube([(-.9, 0, 1.45), (-.3, 0, 1.42), (.5, 0, 1.15), (.95, 0, .5), (.85, 0, -.2), (.6, 0, -.55)], [.15, .19, .18, .17, .15], m, squash=.8); box((.4, .5, 1.15), mat('#e2572b', .6, bump=('noise', .1, 30)), .08, loc=(-.95, 0, -.62)); box((.2, .42, 1.0), dark(), .05, loc=(-.68, 0, -.62)); cyl(.12, 1.2, brass(), .03, loc=(-.6, 0, -.62), rot=(0, 90, 0)); ball(.17, brass(), loc=(-.9, -.1, 1.45))
@L('rim', 130, 470)
def _():
    e = empty((0, 0, 0)); box((.62, .5, 4.6), steel(), .12, loc=(0, .1, 0)); box((.95, .3, 4.6), rub(), .12, loc=(0, .5, 0)); [cyl(.05, .06, dark(), .01, loc=(0, -.17, z), rot=(90, 0, 0)) for z in np.arange(-2.1, 2.2, .6)]
@L('disc', 440, 440)
def _(): disk(empty((0, 0, 0), (-90, 0, 0)), 2.1); disc_(.5, .5, dark(), -.2, .06, parent=pan()); 
@L('caliper', 210, 300)
def _():
    p = pan(); c = paint('#d8372a'); box((1.5, 2.5, .3), c, .13, parent=p, loc=(.1, 0, .35)); box((.9, 2.5, .7), c, .16, parent=p, loc=(.45, 0, 0)); box((.5, 1.7, .16), mat('#5c4a38', .7, bump=('noise', .1, 30)), .04, parent=p, loc=(-.72, 0, .12))
    for y in (-.75, .75): disc_(.27, .1, steel(), .48, .03, parent=p, x=.1, y=y); disc_(.12, .04, dark(), .57, .008, parent=p, x=.1, y=y)
@L('fra', 330, 330)
def _(): frwheel(pan(), 0, 0, 1.55, .5)
@L('frb', 220, 220)
def _(): frwheel(pan(), 0, 0, 1.0, .5, 20, body='#2aa79b')
@L('geara', 370, 370)
def _(): gearw(pan(), 0, 0, 1.5, 16, .4, 0)
@L('gearb', 250, 250)
def _(): gearw(pan(), 0, 0, 1.5 * 10 / 16, 10, .4, 0, brass(), 0)
@L('pula', 280, 280)
def _(): pulley(pan(), 0, 0, 1.2, .4)
@L('pulb', 170, 170)
def _(): pulley(pan(), 0, 0, .66, .4)
@L('spra', 280, 280)
def _(): sprocket(pan(), 0, 0, 16 * .5 / tau, 16, .5, .2, 0, brass())
@L('sprb', 170, 170)
def _(): sprocket(pan(), 0, 0, 9 * .5 / tau, 9, .5, .2, 0, brass())
@L('link1', 100, 60)
def _(): chainlink(pan(), 0, 0, 0, .5, .2, 1)
@L('link2', 100, 60)
def _(): chainlink(pan(), 0, 0, 0, .5, .2, 0)
@L('cam', 340, 220)
def _():   # 구멍 가운데가 그림 가운데에서 왼쪽으로 60
    p = empty((-.6, 0, 0), (90, 0, 0)); r0, d, r1 = .95, 1.4, .45; q, lo, st = grid((-1.1, -1.1, -.2), (2.0, 1.1, .2), 300); x, y, z = q[..., 0], q[..., 1], q[..., 2]; f = cap(q * np.array([1, 1, 0], 'f'), (0, 0, 0), (d, 0, 0), r0, r1); s = np.hypot(x, y) - .42; s = np.minimum(s, np.maximum(np.abs(y) - .13, np.maximum(-x, x - .6))); iso(smax(np.maximum(f, -s), np.abs(z) - .17, .04), lo, st, mat('#ffb52e', .28, 1), parent=p)
@L('camshaft', 130, 130)
def _(): p = pan(); disc_(.4, .7, steel(), -.4, .05, parent=p); box((.3, .24, .7), steel(), .03, parent=p, loc=(.42, 0, -.05)); disc_(.12, .02, dark(), .3, .004, parent=p)
@L('rod', 130, 330)
def _(): p = pan(); tube([(0, -1.2, 0), (0, 1.55, 0)], .15, steel(), False, parent=p); disc_(.32, .3, dark(), -.15, .04, parent=p, y=-1.25); disc_(.12, .36, brass(), -.15, .02, parent=p, y=-1.25)
def barimg(a, c): bar(pan(), (-a / 2, 0), (a / 2, 0), .27, c, 0, .22); q = empty((0, 0, 0), (90, 0, 0)); [(disc_(.13, .012, black(), .112, .002, parent=q, x=s * a / 2), torus(.15, .025, brass(), parent=q, loc=(s * a / 2, 0, .112))) for s in (-1, 1)]
@L('bar1', 170, 70)
def _(): barimg(1.0, paint('#ff8a2a'))
@L('bar2', 470, 70)
def _(): barimg(4.0, iron())
@L('bar3', 270, 70)
def _(): barimg(2.0, paint('#2aa79b'))
@L('rivet', 60, 60)
def _(): disc_(.24, .5, brass(), 0, .08, parent=pan()); disc_(.1, .02, dark(), .5, .006, parent=pan())
@L('hammer', 470, 380)
def _(): e = empty((-.2, 0, .45), (0, 62, 0)); cyl(.15, 2.6, wood('#c4793a', 'z'), .05, parent=e, loc=(0, 0, -2.5)); lathe(rprof(.42, 1.7, .08), dark(), 64, parent=e, loc=(-.85, 0, .1), rot=(0, 90, 0)); [torus(.4, .05, steel(), parent=e, loc=(x, 0, .1), rot=(0, 90, 0)) for x in (-.72, .72)]
@L('scrap', 130, 230)
def _():   # 부러져 녹슨 볼트 조각
    m = mat('#8a4a22', .85, .3, rust=.9); p, lo, st = grid((-.6, -.6, -1.15), (.6, .6, 1.1), 260); x, y, z = p[..., 0], p[..., 1], p[..., 2]; r = np.hypot(x, y); t = np.arctan2(y, x)
    top = np.maximum(hexr(x, y) - .46, np.abs(z - .72) - .22); thr = .24 + .035 * np.abs(((z * 7 + t / tau) % 1) * 2 - 1); jag = -.78 + .22 * np.sin(t * 2 + .6) + .1 * np.sin(t * 5 + 1) + .05 * np.sin(x * 40) * np.cos(y * 37); d = np.minimum(top, np.maximum(np.maximum(r - thr, jag - z), z - .6)) * .8
    def col(v): c = np.tile(C('#8f4b22'), (len(v), 1)); u = sum(np.sin(v @ np.array(k) + q) for k, q in (((7, 3, 5), 0), ((-11, 5, 8), 1), ((13, -9, 4), 2), ((5, 17, -12), 3), ((-23, 11, 19), 4), ((31, 7, -27), 5))) / 6; t_ = np.clip(u * 1.6 + .5, 0, 1)[:, None]; c = C('#6a3519') * (1 - t_) + C('#c06f31') * t_; f = v[:, 2] < -.45 - .1 * np.sin(v[:, 0] * 9); c[f & (np.hypot(v[:, 0], v[:, 1]) < .19)] = C('#c9c2b8'); return c
    iso(d, lo, st, mat('#fff', .6, .35, vcol=True), col, parent=empty((0, 0, .05), (18, 0, 8)))
@L('bulbs', 230, 200)
def _():
    P = [(-1.05, 0, .72), (-.55, 0, .3), (0, 0, .14), (.55, 0, .3), (1.05, 0, .72)]; tube(P, .035, mat('#3d2a1c', .6)); H = ['#ff5a48', '#ffd034', '#2fc7b4', '#5aa2ff', '#ff86c6']
    for (x, y, z), h in zip([P[0], P[1], P[2], P[3], P[4]], H): cyl(.1, .2, mat('#5b3a20', .5), .02, loc=(x, 0, z - .1)); lathe([(0, -.42), (.1, -.4), (.19, -.3), (.21, -.18), (.16, -.04), (.09, .04), (0, .04)], mat(h, .12, 0, coat=1, emit=.55), 48, loc=(x, 0, z - .2))
for n in sys.argv[1:] or W:
    if os.environ.get('SKIP') and os.path.exists(f'{OUT}/work/{n}.png'): continue
    w, h, g = W[n]; base(); g(); stage_cam(w, h, (0, 0, 0), w / 100, 0, 60, 1.6); render('work/' + n, 96)
