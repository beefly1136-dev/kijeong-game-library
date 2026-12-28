"""게임센터 썸네일. 두 갈래 앞에 선 한 사람: 차가운 쪽의 흰 카드, 붉은 쪽의 검은 카드.
   DP_FONTS=글꼴폴더 python cover.py <나올 그림.png> [표본수] [가로]"""
import sys; OUT = sys.argv[1]; SP = sys.argv[2] if len(sys.argv) > 2 else '24'; WD = int(sys.argv[3]) if len(sys.argv) > 3 else 640
sys.argv = ['cover', 'x', '.', SP]
from scenes import *
import scenes
def spline(pts,steps=10):
    out=[]; P=[pts[0]]+pts+[pts[-1]]
    for i in range(1,len(P)-2):
        a,b,c,d=P[i-1:i+3]
        for t in range(steps):
            t/=steps; out.append(tuple(.5*((2*b[k])+(-a[k]+c[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t*t+(-a[k]+3*b[k]-3*c[k]+d[k])*t**3) for k in(0,1)))
    return [(max(0,r),z) for r,z in out]+[pts[-1]]
def pawn(loc, m, s=1):
    p = spline([(.0, 0), (.33, 0), (.36, .05), (.34, .11), (.27, .17), (.2, .32), (.145, .55), (.125, .72), (.13, .8), (.2, .84), (.2, .88), (.11, .92)], 8); o = lathe('pawn', [(0, 0)]+p[1:], m, loc, 96); o.scale = (s,)*3
    lathe('head', [(.235*math.sin(PI*i/40), 1.1-.235*math.cos(PI*i/40)) for i in range(41)], m, (0, 0, 0), 72, o); return o
scenes.W, scenes.H = WD, WD*9//16
start((.012, .013, .018), .0, (.004, .005, .009)); [bpy.data.objects.remove(o) for o in list(bpy.data.objects) if o.type == 'LIGHT']
C.felt.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = .34; C.felt.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value = .5
UP = PI/2-.05
w = mat('wall', (.07, .07, .08), 0, .8, .0, 8, 0); wl = box('wall', (40, .2, 24), (0, 7, 8), w, None, 0)
R = card('', (-1.86, 1.1, 1.5), .26, w=2.05, h=2.9, tilt=UP); text('A', 2.1, C.ink, (0, -.02, .032), ex=.006, parent=R)            # 믿음: 흰 카드
[poly(SH['spade'](.13), .006, C.ink, (sx*.72, sy*1.05, .028), (0, 0, 0 if sy > 0 else PI), 0, R) for sx, sy in ((-1, 1), (1, -1))]; [poly([(-.055, -.2*q), (.055, -.2*q), (0, 0)][::int(q)], .006, C.ink, (sx*.72, sy*1.05, .028), parent=R, bv=0) for sx, sy, q in ((-1, 1, 1), (1, -1, -1))]
R = card('', (1.86, 1.1, 1.5), -.26, w=2.05, h=2.9, tilt=UP, face=C.black, ink=C.gold); text('?', 2.1, C.gold, (0, -.02, .032), ex=.03, parent=R)      # 의심: 검은 카드
[poly(SH['dia'](.12), .008, C.gold, (sx*.72, sy*1.05, .028), (0, 0, 0), 0, R) for sx, sy in ((-1, 1), (1, -1))]
pawn((0, -.25, 0), C.gold, 1.72)
for i, (x, y, m, k) in enumerate(((-1.2, -.55, C.blue, 6), (-1.75, -.3, C.white, 9), (1.2, -.55, C.red, 6), (1.75, -.3, C.black, 9))): chip((x, y, 0), m, k, r=.27, seed=i+3)
for x, y, h in ((0, 0, 4), (1, 0, 3), (0, -1, 2), (1, -1, 2)):
    for k in range(h): box('c', (.42,)*3, (-3.05+x*.428, .15+y*.428, .21+k*.424), C.gold, None, .02)
pig((2.78, -.1, 0), -2.3, C.gold, .92)
area((-6.2, 4.4, .4), (-4.2, 7, 1.6), 1.6, 520, (.06, .32, 1)); area((6.2, 4.4, .4), (4.2, 7, 1.6), 1.6, 520, (1, .04, .025))
area((-6.5, -2.0, 3.2), (-2, .6, 1.3), 2.6, 480, (.30, .58, 1)); area((6.5, -2.0, 3.2), (2, .6, 1.3), 2.6, 640, (1, .13, .06))
spot((0, -3.2, 7.5), (0, 0, 1.0), 2100, 26, .5, (1, .86, .62), .2); area((-3.4, -6.5, 5.2), (-.9, .4, 1.2), 2.0, 230, (1, .9, .78))
area((-4, 4.6, 4.4), (-1.2, .2, 1.6), 2.4, 420, (.2, .48, 1)); area((4, 4.6, 4.4), (1.2, .2, 1.6), 2.4, 420, (1, .10, .05))
look((0, -8.6, 1.9), (0, 0, .86), 47.5, 6); bpy.context.scene.view_settings.exposure = .45; area((-3.6, -3.4, 3.4), (-2.8, .2, .8), 1.4, 120, (1, .84, .6)); render(OUT)
