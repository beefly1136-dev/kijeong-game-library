"""데블스 플랜 탭의 게임 대표 그림. 모든 물체를 코드로 만들고 Cycles로 렌더링한다.
   DP_FONTS=글꼴폴더 python scenes.py <장면,...> <출력폴더> [표본수]"""
import sys, os, math, random; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'falling-bridge'))
import bpy; from lib import *; from mathutils import Vector
W, H = 1080, 675; SPP = int(sys.argv[3]) if len(sys.argv) > 3 else 40; FD = os.environ.get('DP_FONTS', '.'); FT = {}; PI = math.pi
class C: pass
def start(felt, key=1, world=(.006, .007, .011)):
    s = reset(W, H, SPP, world); s.view_settings.look = 'AgX - Medium High Contrast'; FT.clear()
    C.gold = mat('gold', (.86, .56, .20), 1, .24, .06, 9, .015); C.gold2 = mat('gold2', (.60, .35, .10), 1, .38, .1, 14, .04); C.ivory = mat('ivory', (.83, .78, .66), 0, .5, coat=.06); C.ink = mat('ink', (.012, .011, .013), 0, .35); C.red = mat('red', (.52, .022, .018), 0, .28, coat=.6); C.blue = mat('blue', (.025, .11, .45), 0, .28, coat=.6); C.green = mat('green', (.015, .25, .10), 0, .3, coat=.6); C.yel = mat('yel', (.80, .47, .03), 0, .3, coat=.6); C.black = mat('blk', (.014, .014, .017), 0, .16, coat=1); C.white = mat('wht', (.86, .86, .84), 0, .2, coat=1); C.steel = mat('steel', (.45, .48, .52), 1, .3, .08, 6, .03); C.gun = mat('gun', (.12, .13, .15), 1, .32, .1, 7, .04); C.stone = mat('stone', (.20, .20, .21), 0, .6, .2, 7, .5); C.wood = mat('wood', (.42, .20, .065), 0, .42, .1, 5, .1, coat=.4); C.dwood = mat('dwood', (.10, .036, .016), 0, .35, .1, 5, .15, coat=.6); C.pink = mat('pk', (.62, .2, .17), 0, .3, coat=.5)
    q = max(felt)/(sum(felt)/3); felt = tuple(max(0, c*1.5) for c in felt); f = mat('felt', felt, 0, .95, 0, 90, .55); n = f.node_tree.nodes['Principled BSDF']; n.inputs['Sheen Weight'].default_value = .12; n.inputs['Sheen Roughness'].default_value = .5; n.inputs['Specular IOR Level'].default_value = .15; C.felt = f; box('t', (60, 60, .2), (0, 0, -.1), f, None, 0)
    area((-5, -2.5, 8), (0, 0, 0), 3.2, 620*key, (1, .83, .62)); area((6, 5, 4.5), (0, 0, 0), 3, 330*key, (.55, .70, 1)); area((0, 8, 2.6), (0, 0, .6), 7, 160*key, (1, .72, .45), 1.4); return s
def look(loc, target=(0, 0, 0), lens=52, f=7): return cam(loc, target, lens*.84, f, target)
def text(t, size, m, loc, rot=(0, 0, 0), ex=.012, kr=False, parent=None):
    k = 'ns' if kr else 'pf'; FT.setdefault(k, bpy.data.fonts.load(os.path.join(FD, k+'.ttf'))); c = bpy.data.curves.new('tx', 'FONT'); c.body = str(t); c.font = FT[k]; c.size = size; c.extrude = ex; c.align_x = 'CENTER'; c.align_y = 'CENTER'; c.bevel_depth = min(.006, ex*.3); o = bpy.data.objects.new('tx', c); bpy.context.collection.objects.link(o); o.data.materials.append(m); o.location = loc; o.rotation_euler = rot
    if parent: o.parent = parent
    return o
def poly(pts, h, m, loc=(0, 0, 0), rot=(0, 0, 0), bv=.012, parent=None):
    n = len(pts); v = [(x, y, 0) for x, y in pts]+[(x, y, h) for x, y in pts]; o = obj('p', v, [tuple(range(n))[::-1], tuple(range(n, 2*n))]+[(i, (i+1) % n, n+(i+1) % n, n+i) for i in range(n)], m, parent); o.location = loc; o.rotation_euler = rot; return bevel(o, bv) if bv else o
def rr(w, h, r, k=6): return [(sx*(w/2-r)+r*math.cos(a), sy*(h/2-r)+r*math.sin(a)) for sx, sy, a0 in((1, 1, 0), (-1, 1, PI/2), (-1, -1, PI), (1, -1, 3*PI/2)) for a in(a0+PI/2*i/k for i in range(k+1))]
def ringp(w, h, t, z, m, loc, rot, parent=None):
    for sx in(-1, 1): o = box('f', (t, h, z), (0, 0, 0), m, parent, 0); o.location = (loc[0]+sx*(w/2-t/2), loc[1], loc[2])
    for sy in(-1, 1): o = box('f', (w, t, z), (0, 0, 0), m, parent, 0); o.location = (loc[0], loc[1]+sy*(h/2-t/2), loc[2])
SH = {'sq': lambda s: [(-s, -s), (s, -s), (s, s), (-s, s)], 'tri': lambda s: [(-s*1.1, -s*.9), (s*1.1, -s*.9), (0, s*1.05)], 'cir': lambda s: [(s*1.05*math.cos(a*PI/16), s*1.05*math.sin(a*PI/16)) for a in range(32)], 'dia': lambda s: [(0, -s*1.35), (s, 0), (0, s*1.35), (-s, 0)], 'star': lambda s: [((s*1.3 if i % 2 == 0 else s*.55)*math.sin(i*PI/5), (s*1.3 if i % 2 == 0 else s*.55)*math.cos(i*PI/5)) for i in range(10)][::-1],
      'heart': lambda s: [(s*.078*16*math.sin(t)**3, s*.078*(13*math.cos(t)-5*math.cos(2*t)-2*math.cos(3*t)-math.cos(4*t))) for t in(2*PI*(47-i)/48 for i in range(48))], 'spade': lambda s: [(s*.07*16*math.sin(t)**3, -s*.07*(13*math.cos(t)-5*math.cos(2*t)-2*math.cos(3*t)-math.cos(4*t))) for t in(2*PI*i/48 for i in range(48))]}
def card(t, loc, rz=0, face=None, ink=None, shape=None, back=False, w=.72, h=1.0, tilt=0, sub=None, ts=None):
    """겹테두리를 두른 두꺼운 카드. 뒷면은 옻칠에 금 마름모"""
    R = empty(loc); R.rotation_euler = (tilt, 0, rz); poly(rr(w, h, .07), .028, C.black if back else (face or C.ivory), parent=R, bv=.007); edge = C.gold; ink = ink or C.ink
    ringp(w*.86, h*.9, .012, .004, edge, (0, 0, .029), 0, R)
    if back:
        ringp(w*.76, h*.82, .006, .004, edge, (0, 0, .029), 0, R)
        for i in range(-1, 2): poly(SH['dia'](.075), .006, C.gold, (0, i*.24, .028), parent=R, bv=0)
        for i in(-1, 1):
            for j in(-1, 1): poly(SH['dia'](.04), .006, C.gold2, (i*.17, j*.13, .028), parent=R, bv=0)
    else:
        dy = .36 if sub else .12 if shape or sub else 0; text(t, (ts or (.7 if len(str(t)) < 2 else .52))*(w/.8), ink, (0, dy, .031), ex=.003, parent=R)
        if sub: text(sub, .34, ink, (0, -.2, .031), ex=.003, parent=R)
        if shape: poly(SH[shape](.1), .006, ink, (0, -.52 if sub else -.29, .028), parent=R, bv=0)
    return R
def chip(loc, m, n=1, r=.2, seed=0):
    q = random.Random(seed)
    for i in range(n):
        x, y = loc[0]+q.uniform(-.015, .015), loc[1]+q.uniform(-.015, .015); z = loc[2]+i*.052; lathe('c', [(0, 0), (r, 0), (r, .046), (0, .046)], m, (x, y, z), 48, bv=.008); a0 = q.uniform(0, 1)
        for k in range(8): a = a0+k*PI/4; o = box('e', (.05, .06, .048), (x+math.cos(a)*(r-.022), y+math.sin(a)*(r-.022), z+.023), C.ivory, None, .003); o.rotation_euler = (0, 0, a)
        if i == n-1: lathe('i', [(r*.62, 0), (r*.66, 0), (r*.66, .006), (r*.62, .006)], C.gold, (x, y, z+.045), 48, bv=.001)
def ball(r, m, loc, sc=(1, 1, 1), seg=48):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=seg//2, radius=r, location=loc); o = bpy.context.object; o.scale = sc; o.data.materials.append(m); bpy.ops.object.shade_smooth(); return o
def disc(r, h, m, loc, bv=.02): return lathe('d', [(0, 0), (r, 0), (r, h), (0, h)], m, loc, 64, bv=bv)
def rod(a, b, r, m): return cap(a, b, r, r, m, seg=20)

def cube():
    start((.03, .022, .012)); s = .42; g = [[1, 1, 1, 1, 1], [1, 3, 2, 2, 1], [1, 4, 6, 3, 2], [2, 3, 4, 3, 1], [1, 1, 2, 1, 1]]
    for i in range(5):
        for j in range(5):
            for k in range(g[i][j]): box('c', (s*.985,)*3, ((j-2)*s, (2-i)*s, (k+.5)*s), C.gold, None, .018)
    look((-3.4, -5.0, 4.1), (0, 0, 1.02), 58)
def rect():
    start((.022, .026, .055)); G = [[7, 0, 2, 4], [0, 5, 0, 1], [3, 0, 4, 0]]
    for i in range(3):
        for j in range(4):
            box('t', (.86, .86, .12), ((j-1.5)*.9, (1-i)*.9, .06), C.ivory, None, .02)
            if G[i][j]: text(G[i][j], .62, C.ink, ((j-1.5)*.9, (1-i)*.9, .124), ex=.004)
    z = .16; [rod(a, b, .045, C.gold) for a, b in(((-1.82, -1.36, z), (.92, -1.36, z)), ((.92, -1.36, z), (.92, .44, z)), ((.92, .44, z), (-1.82, .44, z)), ((-1.82, .44, z), (-1.82, -1.36, z)))]
    box('pl', (1.1, .9, .16), (2.75, .2, .08), C.black, None, .04); ringp(1.02, .82, .02, .01, C.gold, (2.75, .2, .165), 0); text(12, .6, C.gold, (2.75, .2, .17), ex=.01); look((.25, -4.6, 5.6), (.4, -.05, 0), 50)
def memory():
    start((.008, .075, .042)); up = {5: ('J', C.red, 'heart'), 10: ('J', C.ink, 'spade')}
    for i in range(16): x, y = (i % 4-1.5)*.92-.75, (1.5-i//4)*1.18; card(up[i][0], (x, y, 0), .02*((i*7) % 5-2), ink=up[i][1], shape=up[i][2]) if i in up else card('', (x, y, 0), .02*((i*7) % 5-2), back=True)
    for k, (t, m, s) in enumerate((('A', C.ink, 'spade'), ('7', C.red, 'heart'), ('J', C.red, 'dia'))): card(t, (2.35, 1.35-k*1.32, .0), -.05+k*.04, ink=m, shape=s, w=.84, h=1.16)
    look((.1, -4.9, 6.0), (.25, -.15, 0), 50)
def heavy():
    start((.014, .014, .02), .9); C.stone.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.32, .31, .29, 1)
    for x, m, v in((-1.9, C.red, (4, 5, 2)), (0, C.green, (6, 3)), (1.9, C.blue, (2, 0, 3, 1))):
        lathe('p', [(0, 0), (.75, 0), (.75, .14), (.58, .2), (.46, .3), (.42, 1.0), (.5, 1.1), (.72, 1.16), (.72, 1.26), (0, 1.26)], C.black, (x, 0, 0), 72, bv=.012); disc(.74, .07, m, (x, 0, 1.26), .015); lathe('r', [(.43, .55), (.47, .55), (.47, .6), (.43, .6)], C.gold, (x, 0, 0), 64, bv=.004)
        for k, t in enumerate(v): o = box('b', (.66, .5, .36), (x+(.03 if k % 2 else -.03), 0, 1.33+.18+k*.365), C.stone, None, .07); o.rotation_euler = (0, 0, .09*(k-1)); text(t, .4, C.ink, (x+(.03 if k % 2 else -.03)+math.sin(.09*(k-1))*.255, -.258*math.cos(.09*(k-1)), 1.33+.17+k*.365), (PI/2, 0, .09*(k-1)), ex=.012)
    look((0, -8.6, 3.2), (0, 0, 1.42), 56)
def bullet(loc, rot=(0, 0, 0)):
    R = empty(loc); R.rotation_euler = rot; lathe('b', [(0, 0), (.2, 0), (.2, .05), (.165, .06), (.165, .1), (.19, .12), (.19, .78), (.17, .82), (0, .82)], C.gold, seg=48, parent=R, bv=.006); lathe('h', [(.165, .8), (.165, .9), (.15, 1.04), (.11, 1.16), (.05, 1.24), (0, 1.25)], C.gold2, seg=48, parent=R)
def roulette():
    start((.10, .008, .010)); n = 6; v = 96; R = 1.55; pts = []
    for i in range(v*3): a = 2*PI*i/(v*3); d = abs(((a*n/(2*PI)+.5) % 1)-.5)*2*PI/n; pts.append(((R-.26*max(0, 1-(d*R/.42)**2)**.5)*math.cos(a), (R-.26*max(0, 1-(d*R/.42)**2)**.5)*math.sin(a)))
    b = poly(pts, .9, C.steel, bv=.02)
    for k in range(n): a = 2*PI*(k+.5)/n; h = lathe('h', [(0, -.1), (.3, -.1), (.3, 1.2), (0, 1.2)], C.gun, (math.cos(a)*.98, math.sin(a)*.98, 0), 48); h.hide_render = True; m = b.modifiers.new('x', 'BOOLEAN'); m.object = h; m.operation = 'DIFFERENCE'; m.solver = 'EXACT'; lathe('rim', [(.3, .86), (.345, .9), (.345, .915), (.3, .915)], C.gold, (math.cos(a)*.98, math.sin(a)*.98, 0), 48, bv=.004); disc(.3, .3, C.black, (math.cos(a)*.98, math.sin(a)*.98, 0))
    a = 2*PI*3.5/n; lathe('c', [(0, .2), (.28, .2), (.28, .9), (.25, .93), (0, .93)], C.gold, (math.cos(a)*.98, math.sin(a)*.98, 0), 48); lathe('pr', [(0, .93), (.1, .93), (.1, .94), (0, .94)], C.gold2, (math.cos(a)*.98, math.sin(a)*.98, 0), 32)
    lathe('ax', [(0, .9), (.34, .9), (.34, .98), (.2, 1.02), (.2, 1.1), (0, 1.1)], C.gun, seg=64, bv=.01); bullet((2.35, -.95, 0)); bullet((2.75, .55, .2), (PI/2, 0, .7)); look((.9, -4.6, 4.5), (.45, -.1, .3), 50)
def code():
    start((.05, .028, .012)); F = (mat('a', (.62, .40, .10), 0, .35, coat=.4), mat('b', (.20, .42, .50), 0, .35, coat=.4), mat('c', (.55, .16, .13), 0, .35, coat=.4), mat('d', (.27, .42, .20), 0, .35, coat=.4))
    for i, (l, n, s) in enumerate((('C', '3', 'cir'), ('K', '11', 'tri'), ('Q', '17', 'star'), ('W', '23', 'sq'))): card(l, ((i-1.5)*1.18, .7, .62), 0, F[i], shape=s, w=1.02, h=1.6, tilt=1.05, sub=n, ts=.55); box('sl', (1.0, .8, .14), ((i-1.5)*1.18, -.75, .07), C.black, None, .03); ringp(.92, .72, .016, .008, C.gold, ((i-1.5)*1.18, -.75, .145), 0); text(l if i < 3 else '?', .5, C.gold, ((i-1.5)*1.18, -.75, .15), ex=.012)
    look((0, -6.0, 3.5), (0, 0, .55), 50)
def fence():
    start((.03, .018, .055)); n = 6; s = .62; P = lambda x, y: ((x-n/2)*s, (y-n/2)*s*.92, .1)
    box('b', (n*s+.7, n*s*.92+.6, .12), (0, 0, -.02), C.black, None, .05)
    for x in range(n+1):
        for y in range(n+1): ball(.04, C.gold, P(x, y), seg=20)
    L = [(0, 0), (3, 0), (3, 1), (4, 1), (4, 0), (6, 0), (6, 3), (5, 3), (5, 5), (6, 5), (6, 6), (3, 6), (3, 4), (2, 4), (2, 6), (0, 6), (0, 4), (1, 4), (1, 2), (0, 2)]; [rod(P(*a), P(*b), .05, C.gold) for a, b in zip(L, L[1:]+L[:1])]
    for x, y, t in((0, 1, 2), (3, 0, 3), (5, 3, 2), (2, 4, 3), (1, 3, 1), (3, 2, 0), (4, 5, 1), (5, 1, 1), (2, 2, 0), (4, 3, 1)): q = P(x+.5, y+.5); text(t, .52, C.ivory, (q[0], q[1], .05), ex=.01)
    look((.9, -4.4, 4.6), (0, -.1, 0), 50)
def pig(loc, rz, m, s=1):
    R = empty(loc); R.rotation_euler = (0, 0, rz); R.scale = (s,)*3; p = [ball(.6, m, (0, 0, .68), (1.18, .92, .9)), ball(.4, m, (.52, 0, .8), (1, .95, .95)), lathe('sn', [(0, -.1), (.17, -.1), (.17, .16), (0, .16)], m, (.95, 0, .74), 32, axis='z')]; p[2].rotation_euler = (0, PI/2, 0)
    for x in(-.36, .36):
        for y in(-.27, .27): p.append(cap((x, y, .08), (x, y, .45), .12, .15, m, seg=20))
    for y in(-.2, .2): e = cap((.45, y, 1.05), (.52, y*1.45, 1.3), .1, .03, m, seg=16); p.append(e)
    b = fuse(p, m, .022, 8); b.parent = R
    for y in(-.06, .06): ball(.032, C.ink, (1.105, y, .74), (.4, 1, 1.3), 16).parent = R
    for y in(-.24, .24): ball(.045, C.ink, (.81, y, .93), seg=20).parent = R
    box('sl', (.42, .06, .05), (-.05, 0, 1.215), C.ink, R, .01); return R
def coin(loc, m, rot=(0, 0, 0), r=.22): R = empty(loc); R.rotation_euler = rot; lathe('c', [(0, 0), (r, 0), (r, .05), (0, .05)], m, seg=56, parent=R, bv=.012); lathe('d', [(r*.72, .05), (r*.8, .05), (r*.8, .058), (r*.72, .058)], C.gold, seg=56, parent=R, bv=.002)
def piggy():
    start((.045, .03, .03)); box('p1', (2.0, 1.9, .5), (-1.15, .1, .25), C.black, None, .04); box('p2', (2.0, 1.9, .95), (1.2, .5, .475), C.black, None, .04)
    for x, y, z in((-1.15, .1, .5), (1.2, .5, .95)): ringp(1.9, 1.8, .025, .008, C.gold, (x, y, z), 0)
    pig((-1.2, .15, .5), -.75, C.gold, .8); pig((1.15, .5, .95), -2.4, C.gold, .8)
    for i, (x, y, m) in enumerate(((-2.0, -1.35, C.white), (-1.55, -1.5, C.black), (-.15, -1.45, C.white), (.35, -1.2, C.black), (2.0, -1.2, C.white))): coin((x, y, 0), m)
    coin((-.35, -1.05, .2), C.black, (1.15, .2, .3)); [coin((1.25, -1.25, i*.052), C.white if i % 2 else C.black) for i in range(4)]; look((.2, -6.0, 3.5), (0, 0, .8), 50)
def symmetry():
    start((.012, .045, .045)); s = .52; L = {'r': [(1, 2), (2, 2), (2, 1), (3, 1)], 'b': [(1, 1), (1, 0), (2, 0), (1, -1)], 'y': [(2, -1), (3, 0), (4, 0), (3, -1)]}; M_ = {'r': C.red, 'b': C.blue, 'y': C.yel, 'g': C.green}
    for x, y in [(sx*a, b) for v in L.values() for a, b in v for sx in(-1, 1)]: box('sl', (s*.96, s*.96, .03), ((x-(.5 if x > 0 else -.5))*s, (y-.4)*s, .012), C.black, None, .01)
    for k, c in L.items(): [box('t', (s*.99, s*.99, .24), (-(x-.5)*s, (y-.4)*s, .15), M_[k], None, .03) for x, y in c]
    for k, c in L.items():
        if k == 'b': continue
        R = empty((0, 0, 0) if k == 'r' else (.55, -.42, .0)); [box('t', (s*.99, s*.99, .24), ((x-.5)*s, (y-.4)*s, .15), C.green if k == 'r' else C.pink, R, .03) for x, y in c]
    for i in range(12): box('l', (.035, .16, .06), (0, 1.35-i*.25, .06), C.gold, None, .006)
    look((.1, -4.1, 4.8), (.05, .02, 0), 50)
def wall():
    start((.05, .024, .01)); n = 7; s = .56; P = lambda x, y: ((x-3)*s, (y-3)*s); box('b', (n*s+.42, n*s+.42, .3), (0, 0, -.05), C.dwood, None, .06); R_ = {'r': [(x, y) for x in range(4, 7) for y in range(0, 4)]+[(3, 0), (3, 1)], 'b': [(x, y) for x in range(0, 3) for y in range(4, 7)]+[(3, 6), (3, 5)], 'y': [(x, y) for x in range(0, 3) for y in range(0, 3)]}; col = {k: m for k, v in R_.items() for m in v}; TM = {'r': mat('tr', (.33, .07, .05), 0, .4, coat=.3), 'b': mat('tb', (.05, .16, .34), 0, .4, coat=.3), 'y': mat('ty', (.47, .30, .06), 0, .4, coat=.3), 'n': mat('tn', (.30, .20, .12), 0, .45, coat=.2)}; own = {p: k for k, v in R_.items() for p in v}
    for x in range(n):
        for y in range(n): box('t', (s*.95, s*.95, .08), (*P(x, y), .13), TM[own.get((x, y), 'n')], None, .02)
    PM = {'r': C.red, 'b': C.blue, 'y': C.yel}
    for k, x, y, t in(('r', 5, 1, 0), ('r', 4, 3, 1), ('b', 1, 5, 0), ('b', 2, 4, 1), ('y', 1, 1, 1), ('y', 0, 2, 0)):
        if t: lathe('d', [(0, 0), (.2, 0), (.2, .16), (.15, .22), (0, .22)], PM[k], (*P(x, y), .17), 56, bv=.02)
        else: box('q', (.36, .36, .22), (*P(x, y), .28), PM[k], None, .04)
    for k, x, y, d in(('r', 3, 3, 'v'), ('r', 3, 2, 'v'), ('r', 2, 1, 'v'), ('r', 2, 0, 'v'), ('r', 5, 3, 'h'), ('r', 6, 3, 'h'), ('b', 2, 4, 'v'), ('b', 0, 3, 'h'), ('b', 1, 3, 'h'), ('b', 3, 4, 'h'), ('y', 0, 2, 'h'), ('y', 1, 2, 'h'), ('y', 2, 2, 'v')): a = P(x, y); box('w', ((.09, s, .34) if d == 'v' else (s, .09, .34)), ((a[0]+s/2, a[1], .3) if d == 'v' else (a[0], a[1]+s/2, .3)), PM[k], None, .025)
    look((-2.0, -4.2, 4.3), (0, -.05, .05), 52)
def word():
    start((.05, .012, .085)); env = mat('env', (.045, .012, .06), 0, .5, 0, 60, .2); box('e', (2.5, 1.5, .06), (0, .95, .05), env, None, .02); poly([(-1.25, .72), (0, -.1), (1.25, .72)][::-1], .03, env, (0, .98, .08), bv=.01); ringp(2.42, 1.42, .015, .006, C.gold, (0, .95, .083), 0); disc(.24, .07, C.red, (0, .9, .11)); text('?', .42, C.gold, (0, .9, .185), ex=.01)
    for i, (t, p) in enumerate((('모래', '52%'), ('섬', '71%'), ('파도', '88%'))): x = (i-1)*1.5; pts = [(.62, .28), (.46, .44), (-.46, .44), (-.62, .28), (-.62, -.28), (-.46, -.44), (.46, -.44), (.62, -.28)]; poly(pts, .16, C.gold if i == 2 else C.ivory, (x, -.75, 0), bv=.03); text(t, .44, C.ink, (x, -.6, .165), ex=.006, kr=True); text(p, .34, C.ink, (x, -.96, .165), ex=.006)
    look((0, -4.6, 4.6), (0, .02, 0), 46)
def flags():
    start((.016, .02, .03)); d = os.environ.get('DP_FLAGS', '.'); fs = sorted(os.listdir(d))
    for i in range(15):
        x, y = (i % 5-2)*1.12, (1-i//5)*.98; up = i in(1, 3, 7, 10, 14); m = mat('f%d' % i, (1, 1, 1), 0, .45, coat=.2); n = m.node_tree.nodes; t = n.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(os.path.join(d, fs[i])); m.node_tree.links.new(t.outputs[0], n['Principled BSDF'].inputs['Base Color']); z = .32 if up else .02
        me = bpy.data.meshes.new('q'); me.from_pydata([(-.48, -.32, 0), (.48, -.32, 0), (.48, .32, 0), (-.48, .32, 0)], [], [(0, 1, 2, 3)]); uv = me.uv_layers.new(); [setattr(uv.data[k], 'uv', c) for k, c in enumerate(((0, 0), (1, 0), (1, 1), (0, 1)))]; me.materials.append(m); o = bpy.data.objects.new('q', me); bpy.context.collection.objects.link(o); o.location = (x, y, z+.062); box('fb', (1.0, .68, .06), (x, y, z+.03), C.gold if up else C.black, None, .012)
        if up: rod((x, y, 0), (x, y, z), .05, C.gold)
    look((-.5, -5.2, 5.3), (0, -.05, .1), 48)
def tower():
    start((.02, .016, .03), .95); M_ = {'': C.ivory, '+': C.green, '−': C.red, '×': C.yel}
    for x, v in((-1.95, ('×7', '4')), (-.65, ('+2', '−3', '9', '×5')), (.65, ('−1', '×3', '+8', '6', '5')), (1.95, ('+6', '2', '−7'))):
        lathe('p', [(0, 0), (.62, 0), (.62, .1), (.55, .15), (0, .15)], C.black, (x, 0, 0), 72, bv=.012); lathe('g', [(.55, .15), (.57, .15), (.57, .165), (.55, .165)], C.gold, (x, 0, 0), 72, bv=.002)
        for k, t in enumerate(v): box('b', (.92, .66, .36), (x, 0, .16+.18+k*.37), M_[t[0] if t[0] in '+−×' else ''], None, .035); text(t, .38, C.ink if t[0] not in '+−' else C.ivory, (x, -.332, .335+k*.37), (PI/2, 0, 0), ex=.006)
    look((.9, -8.0, 2.9), (0, 0, .95), 59)
def hitstay():
    start((.04, .02, .10)); [card(t, (-2.35+i*.8, .2+(i == 1)*.05, .01*i), .1-.1*i, w=.8, h=1.14) for i, t in enumerate((4, 3, 2))]; [card(t, (.95+i*.8, .2, .01*i), .08-.08*i, w=.8, h=1.14) for i, t in enumerate((5, 3))]; card('', (2.6, .2, .02), -.12, back=True, w=.8, h=1.14)
    poly([(-.62, -.48), (.62, -.48), (0, .62)], .16, C.gold, (.02, 1.55, 0), (.9, 0, 0), .03); text(9, .66, C.ink, (.02, 1.47, .17), (.9, 0, 0), ex=.01)
    for i, (x, y, m, n) in enumerate(((-.55, -1.2, C.red, 5), (-.08, -1.28, C.black, 8), (.4, -1.15, C.blue, 3), (.05, -.72, C.gold2, 4))): chip((x, y, 0), m, n, seed=i)
    look((0, -5.2, 4.3), (.05, .1, .1), 47)
def omok():
    start((.045, .022, .01)); n = 11; s = .42; box('b', (n*s+.3, n*s+.3, .5), (0, 0, -.12), C.wood, None, .05); L = (n-1)*s/2
    for i in range(n): a = -L+i*s; box('l', (2*L, .012, .002), (0, a, .131), C.ink, None, 0); box('l', (.012, 2*L, .002), (a, 0, .131), C.ink, None, 0)
    P = lambda x, y, c: ball(.185, C.black if c else C.white, ((x-5)*s, (y-5)*s, .2), (1, 1, .42), 40); [P(*q) for q in((2, 2, 1), (3, 3, 1), (4, 4, 1), (5, 5, 1), (4, 3, 0), (5, 4, 0), (3, 4, 0), (6, 5, 0), (5, 3, 0), (4, 6, 1), (7, 4, 0), (2, 5, 1))]
    for i, (x, y, t) in enumerate(((6, 6, 4), (7, 7, 3), (8, 8, 1))): lathe('r', [(.15, 0), (.19, 0), (.19, .03), (.15, .03)], C.gold, ((x-5)*s, (y-5)*s, .13), 48, bv=.004); chip(((x-5)*s, (y-5)*s, .135), C.red, t, .14, i)
    look((-1.6, -4.3, 3.7), (.1, .15, .1), 50)
def gradation():
    start((.018, .02, .026)); cs = [.012, .075, .32, .82, .32, .075, .012]; ns = [0, 1, 3, 4, 6, 7, 9]
    for i in range(7):
        a = (i-3)*.2; x, y = math.sin(a)*5.2, 5.2-math.cos(a)*5.2-.2; m = mat('g%d' % i, (cs[i],)*3, 0, .25, coat=.8); lathe('k', [(0, 0), (.36, 0), (.4, .9), (.35, .9), (.32, .08), (0, .08)], m, (x, y, 0), 72, bv=.012)
        lathe('kr', [(.39, .87), (.41, .87), (.41, .91), (.39, .91)], C.gold, (x, y, 0), 72, bv=.004); up = i in(3, 5); z = 1.35 if up else .8; o = box('q', (.44,)*3, (x, y, z), C.ivory if not up else C.gold, None, .04); o.rotation_euler = (0, 0, .3 if up else .12*i)
        if up: text(ns[i], .46, C.ink, (x+.224*math.sin(.3), y-.224*math.cos(.3), z), (PI/2, 0, .3), ex=.005)
    look((0, -7.4, 3.3), (0, -.05, .72), 52)
def janggi():
    start((.05, .012, .014)); s = .62; P = lambda x, y: ((x-2.5)*s+.75, (y-2)*s); box('b', (6*s+.3, 5*s+.3, .2), (.75, 0, 0), C.dwood, None, .04); t1 = mat('t1', (.36, .24, .14), 0, .4, coat=.4); t2 = mat('t2', (.24, .145, .08), 0, .4, coat=.4); hi = mat('hi', (.62, .43, .12), 0, .35, coat=.5); mv = {(2, 1), (4, 1), (3, 2), (3, 0)}
    for x in range(6):
        for y in range(5): box('t', (s*.95, s*.95, .06), (*P(x, y), .11), hi if (x, y) in mv else t1 if (x+y) % 2 else t2, None, .015)
    for m, q in((C.red, ((0, 2, 1), (1, 1, 0), (3, 1, 0), (1, 3, 0))), (C.blue, ((5, 2, 1), (4, 3, 0), (4, 0, 0), (3, 3, 0)))):
        for x, y, b in q:
            r = .25 if b else .19; lathe('j', [(0, 0), (r, 0), (r, .13), (r*.85, .19), (0, .19)], m, (*P(x, y), .14), 56, bv=.015); lathe('jr', [(r*.62, .19), (r*.72, .19), (r*.72, .205), (r*.62, .205)], C.gold, (*P(x, y), .14), 56, bv=.003)
            if b: ball(.1, C.gold, (*P(x, y), .4), seg=28)
    R = empty((-2.25, -.2, .02)); R.rotation_euler = (0, 0, .16); poly(rr(1.25, 1.6, .1), .05, C.ivory, parent=R, bv=.01); ringp(1.13, 1.48, .015, .004, C.gold, (0, 0, .052), 0, R)
    for i in range(25): x, y = i % 5-2, i//5-2; m = C.gold if not x and not y else C.red if abs(x)+abs(y) == 1 else C.ink; box('g', (.16, .16, .012 if abs(x)+abs(y) > 1 else .03), (x*.19, y*.19+.12, .056), m, R, 0)
    text('쥐', .3, C.ink, (0, -.58, .054), ex=.003, kr=True, parent=R); look((.1, -4.9, 4.7), (-.1, -.05, 0), 48)
def link():
    start((.02, .022, .03)); s = .6; P = lambda x, y, z=.2: ((x-3)*s, (y-3)*s, z); box('b', (7*s+.3, 7*s+.3, .24), (0, 0, 0), C.gun, None, .05)
    for x in range(7):
        for y in range(7): box('t', (s*.96, s*.96, .05), P(x, y, .13), C.steel, None, .014)
    cy = mat('cy', (.01, .36, .34), 0, .25, coat=.7); vi = mat('vi', (.20, .05, .42), 0, .25, coat=.7)
    for m, L in((C.red, [(0, 5), (0, 1), (2, 1)]), (C.yel, [(1, 5), (1, 3), (3, 3), (3, 4)]), (cy, [(3, 0), (3, 1), (5, 1), (5, 4)]), (vi, [(3, 6), (6, 6), (6, 2)])):
        [rod(P(*a), P(*b), .085, m) for a, b in zip(L, L[1:])]; [ball(.23, m, P(*q, .3), (1, 1, .9)) for q in(L[0], L[-1])]
    look((-1.7, -4.4, 4.4), (0, -.05, 0), 51)
def light():
    start((.012, .014, .02), .7); gl = {'r': mat('lr', (.5, .02, .015), 0, .3, emit=(1, .04, .02), estr=.22), 'y': mat('ly', (.7, .4, .02), 0, .3, emit=(1, .5, .02), estr=.22), 'g': mat('lg', (.01, .22, .08), 0, .3, emit=(.01, .6, .16), estr=.16), 'k': C.black}
    for r, (e, c) in enumerate((('12+3=15', 'kkkkkkk'), ('4×8−7=5', 'rrryrgr'), ('18÷3=6 ', 'grrgrg '), ('12+6=18', 'ggggggg'))):
        for i, t in enumerate(e):
            if c[i] == ' ': continue
            x, y = (i-3)*.78, 1.45-r*.92; box('t', (.7, .78, .16), (x, y, .08), gl[c[i]], None, .035); text('?' if r == 0 else t, .62, C.gold if r == 0 else C.white, (x, y, .163), ex=.006)
    ringp(5.75, 1.0, .04, .05, C.gold, (0, 1.45, .03), 0); look((.5, -4.9, 5.2), (0, -.02, 0), 45)
def sniper():
    start((.012, .04, .10)); [card(t, ((i-1.5)*.94, .85, 0), .03*(i-1.5), w=.82, h=1.16) for i, t in enumerate((7, 8, 8, 4))]; card(5, (-1.75, -.95, 0), .12, w=.82, h=1.16); card(6, (-.98, -1.0, .03), -.08, w=.82, h=1.16); card(8, (1.0, -.95, 0), .1, w=.82, h=1.16); card(7, (1.78, -1.0, .03), -.1, w=.82, h=1.16)
    g = mat('sc', (.6, .02, .015), 0, .3, emit=(1, .015, .008), estr=1.6); R = empty((1.4, -.95, .5)); R.rotation_euler = (.12, 0, 0)
    for r in(.62, .3): t = lathe('r', [(r-.018, 0), (r+.018, 0), (r+.018, .03), (r-.018, .03), (r-.018, 0)], g, seg=72, parent=R, bv=.003)
    for a in range(4): o = box('l', (.5, .03, .03), (math.cos(a*PI/2)*.58, math.sin(a*PI/2)*.58, .015), g, R, 0); o.rotation_euler = (0, 0, a*PI/2)
    chip((-.12, -.75, 0), C.red, 5, seed=1); chip((.3, -1.15, 0), C.black, 3, seed=2); chip((-.22, -1.32, 0), C.gold2, 4, seed=3); look((0, -5.0, 4.9), (0, -.1, 0), 48)
def hilow():
    start((.006, .085, .08)); F = {'g': mat('fg', (.72, .47, .15), .6, .35), 's': mat('fs', (.55, .57, .6), .6, .35), 'b': mat('fb', (.45, .22, .10), .6, .35), 'k': C.ivory}
    for i, (t, f) in enumerate((('10', 'g'), ('+', 'k'), ('7', 's'), ('+', 'k'), ('3', 'b'), ('÷', 'k'), ('1', 'g'))): card(t, ((i-3)*.8, -.7+.03*(i % 2), .004*i), .02*(i-3), F[f], w=.72 if f != 'k' else .58, h=1.05 if f != 'k' else .84, ts=.42)
    poly(SH['dia'](.66), .2, C.black, (-1.0, 1.0, 0), bv=.03); text(20, .72, C.gold, (-1.0, 1.0, .205), ex=.012); disc(.68, .2, C.white, (1.0, 1.0, 0), .03); text(1, .85, C.ink, (1.0, 1.0, .205), ex=.012); chip((2.45, .75, 0), C.red, 6, seed=1); chip((2.75, .25, 0), C.gold2, 3, seed=2); chip((-2.5, .7, 0), C.blue, 4, seed=4); look((0, -5.4, 5.1), (0, .05, 0), 47)
def table():
    """탭과 첫 화면: 여러 게임의 도구가 놓인 긴 탁자"""
    start((.010, .017, .028), 1.05); pig((-2.15, .75, 0), -.6, C.gold, .78); [card(t, (-.75+i*.62, .75-.06*abs(i-1), .035*i), .22-.22*i, back=b, w=.86, h=1.2, ink=C.red if i == 2 else None, shape=None if b else 'spade' if i == 0 else 'heart') for i, (t, b) in enumerate((('A', 0), ('', 1), ('7', 0)))]; bullet((1.75, .95, 0)); bullet((2.25, .7, 0)); [chip((1.15+i*.45, -.5-(i % 2)*.3, 0), m, k, seed=i) for i, (m, k) in enumerate(((C.red, 6), (C.black, 9), (C.gold2, 4), (C.blue, 3)))]
    for x, y, h in((0, 0, 3), (1, 0, 2), (2, 0, 1), (0, -1, 1), (1, -1, 1)):
        for k in range(h): box('c', (.34,)*3, (-2.45+x*.345, -.62+y*.345, .17+k*.342), C.gold, None, .016)
    [ball(.2, C.black if i % 2 else C.white, (-.95+i*.44, -.85-(i % 3)*.2, .085), (1, 1, .42), 36) for i in range(5)]; look((0, -5.0, 3.1), (0, .05, .28), 52)
if __name__ == '__main__':
    out = sys.argv[2]
    for n in sys.argv[1].split(','): globals()[n](); render(f'{out}/{n}.png'); print('완성', n, flush=True)
