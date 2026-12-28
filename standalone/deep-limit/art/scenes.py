"""한계 수심 그림. python scenes.py 이름 hi|lo  →  out/hi_이름.png"""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from lib import *
name=sys.argv[-2]; HI=sys.argv[-1]=='hi'
W,Hh,S=(1600,900,40) if HI else (480,270,16)
SEA=(.22,.62,.75); WARM=(1,.6,.26); RED=(1,.08,.03); PALE=(.7,.93,1)
def top(world=(.0008,.0042,.0062),w=W,h=Hh,s=S): reset(w,h,s,world); deepmats(); M.kelp=mat('kelp',(.02,.06,.035),0,.6)
def cliffs(m=None):
    m=m or M.rock
    for sx in(-1,1): rock(110,190,lambda u,v,sx=sx:((sx*(4.2+5*(1-u)**1.4*1.0+abs(v-.5)*.0),-3.5+13*(1-u) if 0 else -4+14*u,-9+22*v),(-sx*1.5,-.3,0)),m)
def lampcone(at,to,p=900,a=36): spot(at,to,p,a,.6,PALE,.05)
if name=='hero':        # 협곡 아래로 내려가는 잠수정
    top(); cliffs(); bell((2.3,1.2,.7),1.08,rot=-.22); fog(.045,40,(.45,.85,1)); D.objects['fog'].location.z=0
    spot((1,-1,15),(1.6,1,-3),5200,40,.9,SEA,.6); lampcone((1.5,-.8,2.3),(-.6,-4.5,-4.5),1500); lampcone((3.7,-.6,2.3),(3.6,-5,-4.5),1200)
    area((-2.6,-5,2.6),(2.3,1,.6),2,420,PALE); area((5.8,3.2,3),(2.3,1,1),2,900,SEA); area((-3,6,3),(-4,2,0),4,900,SEA); bubbles(46,(3.0,.4,2.6),(.35,.35,4.5),2,(.02,.09)); cam((-.5,-10.6,-1.0),(.45,0,.85),32)
if name=='inside':      # 창밖을 보며 의논하는 사람들
    top((.001,.003,.004)); box('fl',(16,12,.2),(0,0,-.1),M.hull); R=3.0
    lathe('win',[(R-.06,.25),(R-.06,.45),(R+.5,.45),(R+.62,.3),(R+.62,-.3),(R-.06,-.3)],M.trim,(0,3.2,2.35),160,None,'y')
    v=[];f=[];n=96
    for i in range(n):
        a=2*math.pi*i/n; c,s=math.cos(a),math.sin(a); k=1/max(abs(c)/9,abs(s)/6); v+=[(R*c,3.3,2.35+R*s),(k*c,3.3,2.35+k*s)]
    for i in range(n): j=(i+1)%n; f.append((2*i,2*j,2*j+1,2*i+1))
    obj('wl',v,f,M.hull)
    for i in range(30):
        a=2*math.pi*i/30; lathe('b',[(0,.07),(.05,.06),(.075,.02),(.075,0)],M.steel,((R+.28)*math.cos(a),2.74,2.35+(R+.28)*math.sin(a)),14,None,'y')
    for x in(-6,-4.4,4.4,6): cap((x,2.7,-.2),(x,2.7,8),.16,.16,M.trim); box('pn',(.9,.2,1.1),(x*.98,2.5,1.5),M.dark,None,.04); box('pl',(.5,.04,.05),(x*.98,2.38,1.85),M.glow,None,0); box('pl2',(.3,.04,.05),(x*.98-.05,2.38,1.6),M.cold,None,0)
    for i,(x,y,a) in enumerate([(-2.0,.9,2.5),(-1.25,1.3,-2.3),(.15,1.7,3.0),(1.35,1.0,2.4),(2.1,1.35,-2.4),(-3.3,1.7,2.0),(3.3,1.9,-2.7)]): person((x,y,0),a,M.coat2 if i in(1,3) else M.coat,.96+.03*(i%3))
    rock(90,60,lambda u,v:((-12+24*u,16+4*math.sin(u*5),-5+12*v),(0,-1.6,0)),M.rock); spot((0,5,11),(0,15,0),9000,60,.8,SEA,1); area((0,7,3.2),(0,0,1.4),5,520,SEA); fog(.02,40,(.5,.85,1)); D.objects['fog'].location=(0,24,0)
    area((-4,-3,4.6),(0,1.5,1),1.4,150,WARM); area((4.5,-1,4.2),(1,2,.8),1.2,110,WARM); cam((0,-6.2,1.75),(0,2,2.0),33,4,(0,1.2,1.4))
if name=='clue':        # 단서가 적힌 압력계
    top(); reset(W,Hh,S,(.004,.009,.011)); deepmats(); box('bk',(14,.3,9),(0,.5,0),M.hull)
    for x in(-4.6,-3.4,3.6,4.8): cap((x,.1,-5),(x,.1,5),.2,.2,M.trim)
    lathe('g',[(1.5,-.05),(1.5,.35),(1.56,.46),(1.76,.46),(1.86,.34),(1.86,-.3)],M.trim,(0,0,0),160,None,'y'); lathe('f',[(0,0),(1.52,0)],mat('face',(.72,.74,.66),0,.6,.1,6,.03),(0,0,0),96,None,'y')
    for i in range(41):
        a=math.radians(225-270*i/40); L=.24 if i%5==0 else .12; b=box('t',(L,.02,.05 if i%5==0 else .022),((1.36-L/2)*math.cos(a),-.02,(1.36-L/2)*math.sin(a)),M.black if i<31 else M.stripe,None,0); b.rotation_euler=(0,-a,0)
    a=math.radians(28); b=box('n',(1.4,.03,.06),(.42*math.cos(a),-.12,.42*math.sin(a)),M.stripe,None,.01); b.rotation_euler=(0,-a,0); lathe('h',[(0,.2),(.13,.18),(.16,.1),(.16,0)],M.steel,(0,0,0),40,None,'y')
    for i in range(8): t=math.pi*i/4+.39; lathe('bo',[(0,.52),(.05,.51),(.075,.48),(.075,.4)],M.steel,(1.66*math.cos(t),0,1.66*math.sin(t)),20,None,'y')
    area((-3,-4,3),(0,0,0),1.6,330,PALE); area((3.4,-2.6,-1.8),(0,0,0),1.1,150,WARM); cam((-.9,-7.4,-.5),(0,0,0),46,4,(0,-.2,0))
if name=='gem':         # 가장 깊은 곳의 보물
    top(); seabed(M.rock); cliffs(); r=random.Random(3); pile(150,(.6,1.0,.12),1.15,.15,5); pile(60,(-.6,.2,.05),.6,.14,8)
    lathe('urn',spline([(0,0),(.34,.03),(.6,.45),(.58,.9),(.3,1.25),(.26,1.45),(.4,1.58)],10),M.trim,(1.95,1.5,.1),80).rotation_euler=(.25,-.42,0)
    for i,(x,y,h) in enumerate(((-3.2,1.6,1.8),(3.6,2.4,2.2),(-2.5,2.9,1.3))): weed((x,y,0),h,i)
    p=D.lights.new('gl','POINT'); p.energy=70; p.color=WARM; p.shadow_soft_size=.4; o=D.objects.new('gl',p); bpy.context.collection.objects.link(o); o.location=(.5,.2,1.1)
    fog(.05,40,(.45,.85,1)); spot((-1.5,-1.5,10),(.4,.8,0),4600,24,.7,PALE,.1); area((0,9,5),(0,0,.5),5,400,SEA); area((-4,-4,3),(0,.5,.3),2,120,SEA); bubbles(24,(-1.5,.6,.4),(.2,.2,3.5),5,(.015,.06)); cam((-.5,-6.4,1.7),(.25,.6,.72),38,6,(.4,.4,.4))
if name=='wreck':       # 한계를 넘어 찌그러진 잠수정
    top(); seabed(M.rock); cliffs(); b=bell((.9,1.4,1.75),1.05,2,1,False,.3,0,False); b.rotation_euler=(.1,.34,.3); fog(.05,40,(.45,.8,1)); area((-1.5,-3.2,3),(.8,1,1.4),1.6,190,RED); area((4,-3,4),(1,1,2),2,330,SEA); spot((2,3.5,13),(.8,1,0),3600,34,.8,SEA,.5)
    for i in range(12): z=random.Random(i+9); q=box('jk',(z.uniform(.15,.5),z.uniform(.08,.3),.05),(z.uniform(-3,3.4),z.uniform(-2.2,.4),.12),M.hull,None,.01); q.rotation_euler=(z.random()*.6,z.random()*.6,z.random()*6)
    bubbles(90,(1.1,.8,2.6),(.5,.4,4.5),7,(.02,.11)); cam((-.9,-8.8,1.6),(.2,.6,2.0),34,8,(.9,.4,1.7))
if name=='surface':     # 물 위로 올라온 사람들
    top((.012,.028,.042)); w=rock(150,110,lambda u,v:((-20+40*u,-5+44*v,-.25),(0,0,.16)),mat('water',(.004,.018,.024),0,.07,.03,2,.3)); 
    pod((-2.75,2.5,.35),1.05,.35); pod((3.05,3.2,.3),1.05,-.3)
    for i,(x,h,m) in enumerate(((0,1.0,M.coat2),(-1.75,.62,M.coat),(1.75,.38,M.coat))): lathe('bo',[(0,h),(.62,h),(.7,h-.05),(.72,h-.2),(.72,-.6),(0,-.6)],M.stripe if i==0 else M.hull,(x,.3,0),64); rivets(20,.72,h-.12,M.steel,empty((x,.3,0)),.03); person((x,.3,h),-x*.1,m,1.06)
    e=box('sky',(120,.1,40),(0,60,8),None,None,0); q=mat('sk',(0,0,0),0,1,emit=(.12,.3,.38),estr=.16); e.data.materials.append(q); sun=lathe('sun',[(0,0),(3.4,0)],mat('sun',(0,0,0),0,1,emit=(1,.55,.28),estr=9),(0,52,3.6),64,None,'y'); area((-5,-5,4),(0,.3,1.5),2.4,230,PALE); area((5,-3,3),(0,.3,1.3),2,120,WARM); fog(.007,60,(.5,.8,1)); D.objects['fog'].location=(0,20,0); cam((0,-8.0,1.75),(0,0,1.72),36,8,(0,.3,1.8))
if name=='wall':        # 화면이 내려가는 동안 뒤로 지나가는 협곡(세로로 긴 그림, 위아래를 뒤집어 이어 붙인다)
    w,h=(1280,2560) if HI else (320,640); top(w=w,h=h,s=30 if HI else 12); Z=32
    for sx in(-1,1): rock(150,620,lambda u,v,sx=sx:((sx*(4.6+5.5*(1-u)**1.3),-3+15*u,-Z/2-1+(Z+2)*v),(-sx*1.7,-.4,0)),M.rock)
    o=box('fog',(30,26,60),(0,6,0),None,bv=0); q=D.materials.new('f'); q.use_nodes=True; n=q.node_tree.nodes; n.clear(); v=n.new('ShaderNodeVolumeScatter'); v.inputs['Density'].default_value=.045; v.inputs['Color'].default_value=(.45,.85,1,1); u=n.new('ShaderNodeOutputMaterial'); q.node_tree.links.new(v.outputs[0],u.inputs['Volume']); o.data.materials.append(q)
    area((1,-15,0),(-.5,9,0),4,7000,PALE,Z+30); area((1,24,0),(0,0,0),9,5200,SEA,Z+30)
    c=cam((0,-24,0),(0,0,0)); c.data.type='ORTHO'; c.data.ortho_scale=Z
if name in('bell','bellx','pod'):
    sz=(760,900) if name!='pod' else (420,520); top(w=sz[0] if HI else sz[0]//3,h=sz[1] if HI else sz[1]//3,s=72 if HI else 16); bpy.context.scene.render.film_transparent=True
    if name=='pod': pod((0,0,0),1.05,-.25); cam((0,-9,.2),(0,0,.05),100)
    else: bell((0,0,0),1,1 if name=='bell' else 2,0 if name=='bell' else 1,False,-.12,3 if name=='bell' else 0,name=='bell'); cam((0,-14,.5),(0,0,.1),84)
    area((-4,-5,5),(0,0,0),2.4,420,PALE); area((4.5,1.5,2.5),(0,0,0),2,520,SEA); area((0,-3,-5),(0,0,0),3,90,SEA if name!='bellx' else RED); area((3,-5,0),(0,0,0),1.5,80,WARM)
if name in('up','down'):   # 학생 기기 단추
    top(w=720 if HI else 240,h=540 if HI else 180,s=60 if HI else 16); bpy.context.scene.render.film_transparent=True
    if name=='up': pod((0,0,.1),1.1,-.3); bubbles(26,(0,.2,-2.4),(.3,.2,1.4),3,(.03,.1)); cam((0,-8,-.9),(0,0,-.2),62)
    else: bell((0,0,0),.86,1,0,False,-.2,3); cam((0,-10,3.0),(0,0,.12),58)
    area((-4,-5,4),(0,0,0),2.4,420,PALE); area((4,1.5,2.5),(0,0,0),2,480,SEA); area((3,-4,-2),(0,0,0),1.5,120,WARM)
if name=='coin': reset(256,256,48,(.01,.02,.022)); mats(); bpy.context.scene.render.film_transparent=True; coin((0,0,0),.6,.12); area((-2,-2,3),(0,0,0),1.6,240,(.8,.95,1)); area((2,1,2),(0,0,0),1.6,200,WARM); cam((0,-1.4,3.2),(0,0,.05),70)
os.makedirs('out',exist_ok=True); render(os.path.join(os.getcwd(),'out',f'{sys.argv[-1]}_{name}.png'))
