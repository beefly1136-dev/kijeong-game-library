"""가게 배경. 카메라에서 본 자리는 stage.json 으로 내보낸다"""
from things import *
import json
from bpy_extras.object_utils import world_to_camera_view
WALL = 6.6
STANDS = [(-4.55, 4.75, 0), (-2.05, 4.75, 0), (-4.75, 1.75, 0), (-2.05, 1.75, 0)]; TEST = (4.35, 2.55, .34); OIL = (.55, 2.75, 0)
SHELF = dict(x=(-6.12, -1.62), z=(.78, 3.42))

def stand(loc, r=.98):
    g = empty(loc); lathe([(0, 0), (r, 0), (r + .03, .03), (r + .03, .09), (r - .02, .13), (r - .1, .14), (r - .12, .115), (0, .115)], mat('#b9c4ce', .38, .85, bump=('noise', .03, 30)), 128, parent=g, loc=(0, 0, -.115)); cyl(r * .6, .012, mat('#3d6f78', .6), .005, 128, parent=g) if 0 else torus(r * .62, .016, mat('#5b6a77', .4, .6), 128, parent=g); torus(r * .3, .014, mat('#5b6a77', .4, .6), 96, parent=g); return g
def lamp(x, y, z):
    g = empty((x, y, z)); tube([(0, 0, .3), (0, 0, 3)], .025, mat('#2d2522', .6), False, parent=g); lathe([(.1, .38), (.14, .3), (.2, .24), (.62, -.08), (.66, -.14), (.63, -.13), (.58, -.07), (.17, .2), (0, .22)], paint('#ffb52e', .22), 96, parent=g); ball(.16, mat('#fff2c8', .3, emit=14), parent=g, loc=(0, 0, -.03))
    l = bpy.data.lights.new('p', 'POINT'); l.energy = 70; l.color = (1, .78, .5); l.shadow_soft_size = .3; o = bpy.data.objects.new('p', l); bpy.context.collection.objects.link(o); o.parent = g; o.location = (0, 0, -.3)
def hammer(g):
    tube([(0, 0, -.8), (0, 0, .42)], [.065, .045], wood('#d08a48', 'z'), False, parent=g); cyl(.13, .34, dark(), .03, parent=g, loc=(0, 0, .45), rot=(0, 90, 0)); lathe(rprof(.12, .34, .02, 3, .03), dark(), parent=g, loc=(0, 0, .45), rot=(0, -90, 0)); cyl(.08, .16, dark(), .02, parent=g, loc=(0, 0, .37))
def spanner(g, L=1.2, m=None):
    m = m or steel(); box((.15, .07, L), m, .03, parent=g)
    for s in (-1, 1):
        p, lo, st = grid((-.32, -.07, -.32), (.32, .07, .32), 90); r = np.hypot(p[..., 0], p[..., 2]); d = r - (.24 if s > 0 else .2); d = smax(d, -np.maximum(np.abs(p[..., 0]) - .1, -.03 - p[..., 2]), .03) if s > 0 else smax(d, hexr(p[..., 0], p[..., 2]) * -1 + .1, .02); iso(smax(d, np.abs(p[..., 1]) - .045, .02), lo, st, m, parent=g, loc=(0, 0, s * (L / 2 + .12)), rot=(0, 18 if s > 0 else 0, 0))
def driver(g, c): lathe([(0, 0), (.09, .02), (.11, .1), (.1, .4), (.07, .5), (.03, .52), (.03, 1.1), (.0, 1.12)][::1], paint(c, .2), parent=g, rot=(180, 0, 0)); cyl(.035, .66, steel(), .01, parent=g, loc=(0, 0, -.5 - .66))
def saw(g):
    p = [(-.55, .02), (.5, .16), (.5, .36), (-.55, .16)]; prism([(-.62, .0), (.5, -.12), (.5, .24), (-.62, .14)], .025, steel(), .005, parent=g, rot=(90, 0, 0)); 
    q, lo, st = grid((-.3, -.07, -.3), (.35, .07, .35), 80); d = ell(q, (0, 0, 0), (.27, .3, .25)); d = np.maximum(d, -ell(q, (.01, 0, 0), (.13, .4, .11))); iso(smax(d, np.abs(q[..., 1]) - .045, .03), lo, st, wood('#c4793a', 'x'), parent=g, loc=(.66, 0, .06))
def jar(loc, h, fill, lid):
    g = empty(loc); lathe(rprof(.24, h, .05), mat('#eefaff', .03, trans=1, alpha=.35, coat=1), parent=g); rng = np.random.default_rng(int(abs(loc[0] * 97) + 3))
    for i in range(46):
        a, r, z = rng.uniform(0, tau), .19 * math.sqrt(rng.uniform()), rng.uniform(.05, h * .66)
        if fill == 'nut': hexnut(.055, .045, .025, brass() if i % 3 else steel(), 24, parent=g, loc=(r * math.cos(a), r * math.sin(a), z), rot=tuple(rng.uniform(0, 180, 3)))
        else: ball(.045, mat(fill, .25, coat=1), parent=g, loc=(r * math.cos(a), r * math.sin(a), z))
    cyl(.25, .1, paint(lid), .025, parent=g, loc=(0, 0, h))
def tree(x, y, z, s, c):
    g = empty((x, y, z)); g.scale = (s,) * 3; cyl(.12, 1.2, wood('#8a5a34', 'z'), .02, parent=g); p, lo, st = grid((-1.1, -1.1, .5), (1.1, 1.1, 2.7), 60); d = None
    for a in ((0, 0, 1.7, .72), (.45, 0, 1.4, .5), (-.45, .1, 1.35, .52), (.1, -.35, 1.3, .5), (-.1, 0, 2.15, .45)): e = np.linalg.norm(p - np.array(a[:3]), axis=-1) - a[3]; d = e if d is None else smin(d, e, .12)
    iso(d, lo, st, mat(c, .8, bump=('noise', .8, 7)), parent=g)
def house(x, y, z, wall, roof, s=1):
    g = empty((x, y, z)); g.scale = (s,) * 3; box((1.8, 1.4, 1.5), mat(wall, .8), .03, parent=g, loc=(0, 0, .75)); m = mat(roof, .6, bump=('noise', .2, 20))
    mesh([(-1.1, -.95, 1.4), (1.1, -.95, 1.4), (1.1, 0, 2.3), (-1.1, 0, 2.3), (1.1, .95, 1.4), (-1.1, .95, 1.4)], [(0, 1, 2, 3), (3, 2, 4, 5), (0, 3, 5), (1, 4, 2)], m, parent=g, smooth=False).modifiers.new('s', 'SOLIDIFY').thickness = .12
    for q in (-.5, .5): box((.42, .06, .5), mat('#8fd4ee', .1, coat=1), .02, parent=g, loc=(q, -.71, .85)); box((.52, .05, .07), mat('#fff', .6), .01, parent=g, loc=(q, -.74, .57))

def wall_box(x0, x1, z0, z1, m, th=.3): box((x1 - x0, th, z1 - z0), m, .0005, loc=((x0 + x1) / 2, WALL + th / 2, (z0 + z1) / 2))
def build():
    W = (2.0, 6.05, .12, 3.0)   # 손님 창
    plaster = mat('#ffdf9e', .75, bump=('noise', .12, 5)); wall_box(-9, W[0], -1, 6, plaster); wall_box(W[1], 9, -1, 6, plaster); wall_box(W[0], W[1], W[3], 6, plaster); wall_box(W[0], W[1], -1, W[2], plaster)
    pan = wood('#4fae9f', 'z', .5)
    box((18, .1, .2), wood('#a5632f', 'x'), .03, loc=(0, WALL - .05, 4.05)); box((18, .5, .42), wood('#8a4f24', 'x'), .05, loc=(0, WALL - .3, 4.78))
    for x in (-6.4, -4.27, -2.14, 2.12, 4.25, 6.38): box((.26, 1.2, .26), wood('#8a4f24', 'y'), .03, loc=(x, WALL - .7, 4.45))
    # 작업대
    for i in range(7): box((30, 1.06, .3), wood(('#d39452', '#c98847', '#d99c5b')[i % 3], 'x', .38), .035, loc=(((i * 37) % 11) * .7, .5 + i * 1.07, -.265))
    matg = mat('#178f86', .55, bump=('noise', .08, 60)); box((7.1, 5.9, .07), matg, .05, loc=(-2.65, 3.25, -.12)); ln = mat('#5cc0b4', .6)
    for i in range(1, 12): box((.018, 5.6, .012), ln, .001, loc=(-6.15 + i * .583, 3.25, -.083))
    for i in range(1, 10): box((6.8, .018, .012), ln, .001, loc=(-2.65, .35 + i * .583, -.083))
    front = paint('#e8703a', .4); box((18, .3, 3), front, .04, loc=(0, -.22, -1.9)); box((18, .5, .2), wood('#8a4f24', 'x'), .05, loc=(0, -.14, -.2))
    for x in (-5.0, 0, 4.6): pass
    for s in STANDS: stand(s)
    # 시운전대
    g = empty((TEST[0], TEST[1], 0)); lathe([(0, -.1), (1.42, -.1), (1.48, -.05), (1.48, .1), (1.4, .16), (1.36, .2), (0, .2)], paint('#e0402f', .22), 128, parent=g); lathe([(0, .2), (1.2, .2), (1.22, .24), (1.22, .3), (1.18, .34), (0, .34)], mat('#e9eef2', .25, .9), 128, parent=g); torus(1.0, .018, paint('#e0402f'), 128, parent=g, loc=(0, 0, .34)); torus(.5, .014, paint('#e0402f'), 128, parent=g, loc=(0, 0, .34))
    for i in range(20): a = i / 20 * tau; ball(.062, mat('#ffe28a', .3, emit=2.6), parent=g, loc=(1.43 * math.cos(a), 1.43 * math.sin(a), .13))
    # 부품 선반
    x0, x1 = SHELF['x']; z0, z1 = SHELF['z']; w1, w2 = wood('#b4682f', 'x'), wood('#a85f2b', 'z'); dp = .95; y = WALL - dp / 2
    box((x1 - x0, .06, z1 - z0), wood('#7a4420', 'x'), .01, loc=((x0 + x1) / 2, WALL - .04, (z0 + z1) / 2))
    for z in (z0, (z0 + z1) / 2, z1): box((x1 - x0 + .24, dp + .06, .13), w1, .035, loc=((x0 + x1) / 2, y, z))
    for x in (x0, (x0 + x1) / 2, x1): box((.13, dp, z1 - z0), w2, .03, loc=(x, y, (z0 + z1) / 2))
    for i in range(4):   # 칸마다 작은 등
        cx = x0 + (x1 - x0) * (.25 + .5 * (i % 2)); cz = z1 - .12 if i < 2 else (z0 + z1) / 2 - .12; box((1.3, .07, .04), mat('#fff1c9', .4, emit=5), .01, loc=(cx, WALL - .75, cz)); l = area((cx, WALL - .72, cz - .03), (cx, WALL - .45, cz - 1), .5, 26, '#ffd9a0')
    for i, x in enumerate((-5.55, -4.43, -3.31, -2.19)): box((1.05, .12, .34), paint('#ffc93c' if i == 0 else '#c9b79c', .35), .05, loc=(x, WALL - dp - .06, z1 + .0))
    # 공구판
    box((2.7, .1, 1.95), wood('#c4793a', 'x'), .04, loc=(.2, WALL - .05, 1.55)); box((2.45, .12, 1.7), mat('#e9b779', .7), .03, loc=(.2, WALL - .07, 1.55))
    hole = mat('#8a5a30', .9)
    for i in range(12):
        for j in range(8): cyl(.025, .01, hole, .001, 1 and None, 12, loc=(-.9 + i * .2, WALL - .13, .85 + j * .2), rot=(90, 0, 0))
    def hang(x, z, r, f, *a): e = empty((x, WALL - .24, z), (0, r, 0)); f(e, *a); return e
    hang(-.72, 1.55, 8, spanner); hang(-.2, 1.65, -6, hammer); hang(.32, 2.1, 0, driver, '#ff5a3c'); hang(.62, 2.1, 0, driver, '#22a8d8'); hang(1.05, 1.5, -90, saw); hang(.45, .95, 0, lambda e: torus(.0001, .0001, steel(), parent=e))
    # 손님 창틀과 바깥
    fw = wood('#a85f2b', 'x'); fz = wood('#a85f2b', 'z')
    box((W[1] - W[0] + .5, .5, .22), fw, .05, loc=((W[0] + W[1]) / 2, WALL - .02, W[3] + .05))
    for x in (W[0] - .1, W[1] + .1): box((.22, .5, W[3] - W[2] + .2), fz, .05, loc=(x, WALL - .02, (W[2] + W[3]) / 2))
    box((W[1] - W[0] + .8, 1.0, .2), wood('#c4793a', 'x'), .06, loc=((W[0] + W[1]) / 2, WALL - .3, W[2] - .02))
    n = 11; aw = (W[1] - W[0] + .7) / n
    for i in range(n):   # 차양
        xa = W[0] - .35 + i * aw; m = mat(('#e8492a', '#fff4dd')[i % 2], .7, bump=('noise', .1, 60)); V, F = [], []
        prof = [(0, .55), (-.3, .42), (-.62, .24), (-.86, .02)]
        for y_, z_ in prof: V += [(xa, y_, z_), (xa + aw, y_, z_)]
        F = [(2 * k, 2 * k + 1, 2 * k + 3, 2 * k + 2) for k in range(3)]; b = len(V); cs = np.linspace(0, pi, 11); V += [(xa + aw / 2 - aw / 2 * math.cos(a), -.875, .02 - .1 - .13 * math.sin(a)) for a in cs]; F += [tuple([6, 7] + list(range(b + 10, b - 1, -1)))]
        o = mesh(V, F, m, loc=(0, WALL - .22, W[3] + .12), smooth=False); o.modifiers.new('s', 'SOLIDIFY').thickness = .035
    im = bpy.data.images.load(os.path.join(OUT, 'outdoor.png')); m = bpy.data.materials.new('out'); nt = m.node_tree; nt.nodes.clear(); e = nt.nodes.new('ShaderNodeEmission'); tx = nt.nodes.new('ShaderNodeTexImage'); tx.image = im; u = nt.nodes.new('ShaderNodeTexCoord'); o = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(u.outputs['UV'], tx.inputs[0]); nt.links.new(tx.outputs[0], e.inputs[0]); nt.links.new(e.outputs[0], o.inputs[0]); e.inputs[1].default_value = .95
    b = mesh([(-2.6, 0, -2.0), (2.6, 0, -2.0), (2.6, 0, 2.0), (-2.6, 0, 2.0)], [(0, 1, 2, 3)], m, loc=(4.05, WALL + 1.1, .75), rot=(-30, 0, 0), smooth=False); uv = b.data.uv_layers.new()
    for l, c in zip(uv.data, ((0, 0), (1, 0), (1, 1), (0, 1))): l.uv = c
    sign(empty((.18, WALL - .12, 3.5), (0, 0, 0)), 1)
    # 소품
    jar((1.55, 5.75, -.1), .72, 'nut', '#e8492a'); jar((1.02, 5.95, -.1), .55, '#ffc93c', '#22a698'); jar((.55, 5.75, -.1), .62, '#4aa3e0', '#ffc93c')
    b = empty((6.05, 4.9, -.1), (0, 0, -14)); box((1.35, .75, .55), paint('#2f6fb5', .3), .06, parent=b, loc=(0, 0, .28)); box((1.38, .78, .12), paint('#3f86d2', .3), .04, parent=b, loc=(0, 0, .6)); tube([(-.35, 0, .66), (-.33, 0, .9), (.33, 0, .9), (.35, 0, .66)], .045, dark(), parent=b); [box((.14, .06, .2), brass(), .02, parent=b, loc=(s * .42, -.39, .52)) for s in (-1, 1)]
    r = empty((1.75, .72, -.06), (90, 0, 72)); spanner(r, 1.25); bolt(empty((2.0, 1.55, .18), (0, 90, 28)), .75, False); hexnut(.27, .22, .15, brass(), parent=empty((2.85, .95, .02))); hexnut(.2, .16, .11, steel(), parent=empty((2.75, .45, -.02), (0, 0, 20)))
    rag = mesh(*sheet(), mat('#ffd257', .9, bump=('noise', .5, 40), sheen=.6), loc=(6.0, .9, -.07))
    
    for i in range(4):   # 부품을 올려 둘 받침
        cx = x0 + (x1 - x0) * (.25 + .5 * (i % 2)); cz = (z0 + z1) / 2 if i < 2 else z0; e = empty((cx, WALL - .42, cz + .42), (-52, 0, 0)); c = empty((0, 0, 0), (90, 0, 0), e); box((1.8, .86, .14), mat('#23566b', .85, bump=('noise', .4, 60), sheen=.7), .07, parent=e, loc=(0, 0, 0), rot=(90, 0, 0)) if 0 else box((1.82, .8, .12), mat('#1f5c72', .85, bump=('noise', .4, 60), sheen=.7), .06, loc=(cx, WALL - .45, cz + .4), rot=(56, 0, 0))
    area((-6.75, 4.2, 3.3), (-6, 4.6, 0), .6, 60, '#ffc880')

def outdoor():
    W = 0
    box((40, 30, .1), mat('#86c65a', .9, bump=('noise', .5, 3)), loc=(4,  16, -1.4)); box((3.2, 30, .1), mat('#ead3a2', .9), loc=(3.7,  16, -1.36))
    sky = mesh([(-30,  40, -12), (44,  40, -12), (44,  40, 26), (-30,  40, 26)], [(0, 1, 2, 3)], mat('#8fd8f5', 1, emit=.75), smooth=False)
    for x, y, z, r in ((-1, 26, -3.4, 4.6), (7, 30, -4, 5.6), (14, 26, -3.6, 4.4)): ball(r, mat('#6fb84f', .9), (1.4, 1, 1), loc=(x,  y, z - 1))
    house(1.7,  6.2, -1.35, '#fff0d2', '#e8703a'); house(6.1,  7.6, -1.35, '#cfe9f3', '#4a7fb5'); tree(3.9,  9.5, -1.35, 1.1, '#4fa64a'); tree(8.2,  5, -1.35, 1.1, '#5fb552'); tree(.4,  4, -1.35, .9, '#5fb552')

def text(s, size, m, ext, parent, loc, m2=None, off=0):
    c = bpy.data.curves.new('t', 'FONT'); c.body = s; c.font = bpy.data.fonts.load(os.environ['FONT']); c.size = size; c.extrude = ext; c.bevel_depth = size * .012; c.bevel_resolution = 3; c.align_x = 'CENTER'; c.align_y = 'CENTER'; c.offset = off; c.space_character = 1.02
    o = bpy.data.objects.new('t', c); bpy.context.collection.objects.link(o); o.data.materials.append(m); o.parent = parent; o.location = loc; o.rotation_euler = (pi / 2, 0, 0); return o
def sign(g, s, two=False):
    g.scale = (s,) * 3; H = 1.55 if two else 1.0; W = 3.0
    box((W, .16, H), wood('#a85f2b', 'x'), .07, parent=g); box((W - .2, .18, H - .2), paint('#16897f', .4), .05, parent=g, loc=(0, -.02, 0))
    n = 15; ny = 8 if two else 5
    P = [(-W / 2 + .1 + i * (W - .2) / (n - 1), z) for i in range(n) for z in (-H / 2 + .05, H / 2 - .05)] + [(x, -H / 2 + .05 + i * (H - .1) / ny) for i in range(1, ny) for x in (-W / 2 + .06, W / 2 - .06)]
    for x, z in P: ball(.036, mat('#fff0b8', .3, emit=5), parent=g, loc=(x, -.1, z))
    a, b = mat('#fff6df', .3, coat=.6), mat('#ff9d2b', .3, coat=.6); k = mat('#7a2a14', .5)
    if two:
        for q, z, sz, m in (('철컥!', .31, .6, b), ('만물 수리 타이쿤', -.31, .455, a)): text(q, sz, k, .03, g, (0, -.13, z), off=.022); text(q, sz, m, .05, g, (0, -.2, z + .01), off=-.006)
        for x, w in ((-1.08, 10), (1.08, -10)): e = empty((x, -.2, .3), (0, w, 0), g); gear(e, .3, '#ffcf3f')
    else:
        for q, z, sz, m in (('철컥!', .18, .35, b), ('만물 수리 타이쿤', -.17, .385, a)): text(q, sz, k, .02, g, (0, -.12, z), off=.003); text(q, sz, m, .035, g, (0, -.17, z + .01), off=-.007)
def gear(g, R, c, n=9):
    p, lo, st = grid((-R * 1.3, -.08, -R * 1.3), (R * 1.3, .08, R * 1.3), 120); x, y, z = p[..., 0], p[..., 1], p[..., 2]; r = np.hypot(x, z); a = np.arctan2(z, x); d = r - R * (.88 + .13 * np.clip(np.cos(a * n) * 2.2, -1, 1)); d = np.maximum(d, R * .34 - r); iso(smax(d, np.abs(y) - .055, .035), lo, st, mat(c, .22, 1), parent=g)
def sheet():
    n = 60; g = np.linspace(-.7, .7, n); X, Y = np.meshgrid(g, g); Z = .08 + .07 * np.sin(X * 6 + Y * 2) + .05 * np.sin(Y * 8 - X * 3) ; V = np.stack([X * .95 + .1 * Y, Y * .8, Z], -1).reshape(-1, 3); return V, [(i * n + j, i * n + j + 1, (i + 1) * n + j + 1, (i + 1) * n + j) for i in range(n - 1) for j in range(n - 1)]
def shop_lights():
    area((-6, -7, 11), (-1, 3, 0), 2.6, 1550, '#ffe9c8'); area((9, -5, 7), (2, 4, 0), 6, 300, '#d5e6ff'); area((4.2, WALL + 1.2, 6.5), (3.5, 3, 0), 3, 500, '#fff4d8')
    l = bpy.data.lights.new('sun', 'SUN'); l.energy = 1.5; l.angle = .05; l.color = (1, .95, .85); o = bpy.data.objects.new('sun', l); o.rotation_euler = (math.radians(38), 0, math.radians(-28)); bpy.context.collection.objects.link(o)
    bpy.context.scene.world.node_tree.nodes['Background'].inputs[1].default_value = .42
def anchors(cam):
    s = bpy.context.scene; bpy.context.view_layer.update()
    def px(p): v = world_to_camera_view(s, cam, Vector(p)); return [round(v.x * 1280, 1), round((1 - v.y) * 800, 1)]
    f = WALL - .95; x0, x1 = SHELF['x']; z0, z1 = SHELF['z']; xm, zm = (x0 + x1) / 2, (z0 + z1) / 2
    A = dict(stands=[px(p) for p in STANDS], test=px(TEST), oil=px(OIL), cells=[px((x, f + .2, z)) for z in ((zm + z1) / 2, (z0 + zm) / 2) for x in ((x0 + xm) / 2, (xm + x1) / 2)], shelf=[px((x0, f, z1)), px((x1, f, z0))], tabs=[px((x, f - .12, z1)) for x in (-5.55, -4.43, -3.31, -2.19)], win=[px((2.0, WALL, 3.0)), px((6.05, WALL - .8, .2))], ledge=px((4, WALL - .8, .2)), front=px((0, -.4, -.1)))
    json.dump(A, open(os.path.join(OUT, 'stage.json'), 'w')); print('line', A)
if __name__ == '__main__':
    what = sys.argv[1]; s = reset()
    if what == 'outdoor': outdoor(); l = area((-10, -10, 16), (3, 8, 0), 6, 5200, '#fff2dc'); stage_cam(1040, 800, (3.7, 6, .5), 6.6, math.radians(7), 13, 1); render('outdoor', 96, False)
    if what == 'shop': build(); shop_lights(); cam = stage_cam(); anchors(cam); render('shop', 72, False)
    if what == 'logo': lights(.32); area((-1, -8, 3), (0, 0, 0), 4, 170); sign(empty(), 1, True); stage_cam(640, 340, (0, 0, 0), 3.2, math.radians(3), 14, 2); render('ui/logo', 128)
