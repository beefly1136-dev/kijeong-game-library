import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from lib import *
name=sys.argv[-2]; q=sys.argv[-1]; HI=q=='hi'
W,Hh,S=(1600,900,72) if HI else (480,270,20)
def ring(z=4.3,r=1.7,p=1): 
    m=mat('rl',(0,0,0),0,.5,emit=(.6,.85,1),estr=14*p); lathe('ring',[(r,z),(r+.05,z),(r+.05,z+.05),(r,z+.05),(r,z)],m,seg=128)
def room(pillars=True,floor=-1.4):
    lathe('fl',[(0,floor),(30,floor)],M.wet,seg=64)
    if pillars:
        for i in range(18):
            a=2*math.pi*(i+.5)/18; b=box('pl',(1.1,.7,14),(11*math.cos(a),11*math.sin(a),5.5),M.stone,bv=.04); b.rotation_euler=(0,0,a+math.pi/2)
def table():
    lathe('table',[(0,-.12),(2.5,-.12),(2.6,-.06),(2.6,0),(2.5,.02),(0,.02)],M.black,seg=160); lathe('trim',[(2.61,-.07),(2.63,-.05),(2.63,-.01),(2.61,.01)],M.chrome,seg=160); lathe('leg',[(.9,-1.4),(.5,-1.2),(.5,-.12)],M.dark)
def top(w=W,h=Hh,s=S): reset(w,h,s); mats()
def surf(z=0): lathe('fl',[(0,z),(30,z)],M.wet,seg=64)
if name in('hero','four'):
    top(); room(); table(); n=6 if name=='hero' else 4; off=-math.pi/2
    for i in range(n):
        a=2*math.pi*i/n+off; x,y=math.cos(a),math.sin(a); pawn((x*3.2,y*3.2,-.5),M.bone if i==0 else M.black,1.3); safe((x*1.75,y*1.75,.02),.55,0,a-math.pi/2)
    ring(); fog(.03,34); spot((0,0,8),(0,0,0),3600,46,.5,radius=.3); area((0,9,3.5),(0,0,.5),6,420,(.25,.5,1)); area((-8,-4,3),(0,0,.3),2,140,(.4,.65,1)); area((8,-2,3),(0,0,.3),2,110,(.4,.65,1))
    if name=='hero': cam((0,-10.6,2.7),(0,.4,1.5),32,5,(0,-2,.3))
    else: cam((0,-7.4,4.2),(0,.1,.1),32,5,(0,-1,.3))
if name=='claim':   # 말하는 사람: 흰 말이 앞에 서고 뒤에서 모두 지켜본다
    top(); surf(); room(True,0); pawn((-1.35,0,0),M.bone,1.7); safe((.75,.35,0),1.0,0,math.radians(-14))
    for x,y in((-3.6,4.2),(-1.6,5),(.8,5.2),(3,4.4)): pawn((x,y,0),M.black,1.7)
    fog(.014,34); spot((-1.2,-2.5,7),(-1.2,0,.9),1500,24,.5,radius=.15); area((6,5,5),(0,0,.8),3,520,(.35,.6,1)); area((-5,2,3),(-1.3,0,1),1,160,(.5,.75,1)); area((3.5,-3.5,2.2),(.7,0,.7),1.2,70); cam((0,-6.4,1.35),(-.1,.3,1.0),42,2.2,(-1.2,0,1))
if name=='doubt':   # 의심: 한 사람에게 조명이 쏟아지고 코인이 놓인다
    top(); surf(); room(True,0); pawn((0,.6,0),M.black,1.7)
    rnd=random.Random(4)
    for sx,n in((-1.15,5),(1.15,3)):
        for i in range(n): coin((sx+rnd.uniform(-.02,.02),-.75+rnd.uniform(-.02,.02),i*.075),.34,.07,rot=(0,0,rnd.random()*3))
    coin((0,-1.35,0),.34,.07); fog(.018,34); spot((0,.2,8),(0,.5,.5),4200,20,.35,radius=.12); area((-6.5,2.5,4),(0,.5,1),2,420,(.35,.6,1)); area((6.5,2.5,4),(0,.5,1),2,420,(.35,.6,1)); area((0,-5,3),(0,-.8,0),2.5,60); cam((0,-6,1.7),(0,.1,.95),42,2.8,(0,-.6,.6))
if name=='podium':
    top(); room(True,0); surf()
    for x,h,m in((0,1.25,M.bone),(-1.7,.8,M.black),(1.7,.5,M.black)): lathe('pd',[(0,0),(.72,0),(.72,h-.05),(.67,h),(0,h)],M.stone,(x,0,0),128); lathe('pt',[(.725,h-.12),(.735,h-.11),(.735,h-.08),(.725,h-.07)],M.chrome,(x,0,0),128); pawn((x,0,h),m,1.25)
    ring(5.2,1.3); fog(.035,34); spot((0,-1,9),(0,0,1.6),4200,18,.5,radius=.15); spot((-1.7,-2,8),(-1.7,0,1),1200,16,.5); spot((1.7,-2,8),(1.7,0,1),1200,16,.5); area((0,7,4),(0,0,1.5),5,520,(.3,.55,1)); cam((0,-8.2,1.7),(0,0,1.75),40,5,(0,0,1.8))
if name=='duel':   # 마주 선 두 사람과 각자의 금고
    top(); surf(); room(True,0)
    for sx,m in((-1,M.bone),(1,M.black)): pawn((sx*2.35,.55,0),m,1.9); safe((sx*1.02,-.35,0),.92,0,math.radians(-sx*24))
    fog(.02,34); spot((-2.4,-2.2,7.5),(-2.1,.3,.9),1900,24,.4,radius=.14); spot((2.4,-2.2,7.5),(2.1,.3,.9),2300,24,.4,(.6,.8,1),.14); area((-7,3,4),(-2,.4,1),2,330,(.35,.6,1)); area((7,3,4),(2,.4,1),2,430,(.35,.6,1)); area((0,8,4),(0,0,1),3,300,(.3,.55,1)); area((0,-5,2.6),(0,0,.6),2,60); cam((0,-7.6,1.6),(0,.1,1.05),38,3.5,(0,-.2,.8))
if name.startswith('coins'):
    n=int(name[5:]); reset(560,560,64 if HI else 20); mats(); bpy.context.scene.render.film_transparent=True; rnd=random.Random(n)
    for i in range(n): coin((rnd.uniform(-.03,.03)*(i>0),rnd.uniform(-.03,.03)*(i>0),i*.135),.6,.125,rot=(0,0,rnd.random()*3))
    area((-2,-1,3),(0,0,.2),1.8,330); area((2.4,1.5,1.6),(0,0,.2),1.2,330,(.35,.65,1)); area((0,-3,1),(0,0,.2),2,30); cam((0,-3.1,2.3),(0,0,.28),60)
if name.startswith('trap'):   # 함정: 문이 열리면 붉은 빛 속에 쇠창이 솟아 있다
    k=int(name[4:]); t=k/16; e=t*t*(3-2*t); reset(720,720,36 if HI else 16); mats(); surf(); R,_=safe((0,0,0),1,112*e,0,gems=0,seed=5); rnd=random.Random(2)
    for i in range(12):
        r=i//4; h=(.4,.6,.52,.44)[(i+r)%4]+rnd.uniform(-.05,.05); lathe('sp',[(0,0),(.085,0),(.07,.05),(.008,h),(0,h+.012)],M.steel,(-.33+(i%4)*.22+rnd.uniform(-.03,.03),-.32+r*.24,.17),32,R)
    if k:
        p=D.lights.new('in','POINT'); p.energy=30*min(1,t*3); p.color=(1,.05,.06); p.shadow_soft_size=.12; o=D.objects.new('in',p); bpy.context.collection.objects.link(o); o.location=(0,.05,1.12)
        if k>5: area((.25,-1.7,1.0),(0,0,.45),.5,16*min(1,(k-5)/6),(1,.12,.1))
    spot((-1.5,-4,5),(0,0,.7),700,28,.5,radius=.3); area((-3,-2.5,2.5),(0,-.5,.7),1.6,210); area((3.2,-1.2,2.2),(0,-.4,.7),.7,120,(.35,.62,1),2.5); area((0,3.4,3),(0,0,1),2.5,170,(.45,.7,1)); cam((.05,-4.9,1.35),(-.2,-.1,.66),80)
if name.startswith('safe'):   # 문이 열리는 연속 그림
    k=int(name[4:]); N=17; t=k/(N-1); e=t*t*(3-2*t); reset(720,720,56 if HI else 16); mats(); surf(); safe((0,0,0),1,112*e,0,gems=9,seed=5)
    if k:
        p=D.lights.new('in','POINT'); p.energy=20*min(1,t*3); p.color=(.5,.82,1); p.shadow_soft_size=.15; o=D.objects.new('in',p); bpy.context.collection.objects.link(o); o.location=(0,.05,1.12)
    spot((-1.5,-4,5),(0,0,.7),700,28,.5,radius=.3); area((-3,-2.5,2.5),(0,-.5,.7),1.6,210); area((3.2,-1.2,2.2),(0,-.4,.7),.7,120,(.35,.62,1),2.5); area((0,3.4,3),(0,0,1),2.5,170,(.45,.7,1)); cam((.05,-4.9,1.35),(-.2,-.1,.66),80)
if name=='vaults':   # 반 전체 앞에 늘어선 금고들
    top(); surf(); room(True,0)
    for i in range(7):
        a=math.radians(-54+i*18); x,y=6.2*math.sin(a),6.2*math.cos(a)-3.6; safe((x,y,0),1.02,0,-a)
    r=random.Random(4)
    for i in range(9): x=-4.4+i*1.1; pawn((x+r.uniform(-.12,.12),-4.3-abs(x)*.12+r.uniform(-.2,.2),0),M.bone if i==3 else M.black,.95)
    ring(6.2,2.4,.8); fog(.018,34); spot((0,-1.5,9),(0,2,.6),6200,58,.7,radius=.3); area((0,9,4),(0,2,.8),6,520,(.3,.55,1)); area((-7,-4,3.4),(-1,-2,.6),2.4,260,(.4,.65,1)); area((7,-4,3.4),(1,-2,.6),2.4,220,(.4,.65,1)); cam((0,-10.2,3.3),(0,.2,.75),33,6,(0,1.6,.7))
if name=='talks':   # 돌아다니며 묻고 속이는 사람들
    top(); surf(); room(True,0); P=[(-2.6,-.4),(-1.75,.15),(.1,-1.1),(.95,-.55),(.5,.4),(2.9,.3),(3.6,-.35),(-.7,2.4),(.2,2.9),(-3.4,3),(2.4,3.2),(3.2,2.7)]
    for i,(x,y) in enumerate(P): pawn((x,y,0),M.bone if i in(1,2,10) else M.black,1.25)
    for x in(-4.4,-1.6,1.4,4.4): safe((x,5.2,0),1.05,0,-x*.05)
    fog(.02,34); spot((0,-1,9),(0,.4,.6),5200,52,.7,radius=.3); area((0,9,4),(0,2,.8),6,560,(.3,.55,1)); area((-6,-4,3),(-1,-.4,.7),2,240,(.45,.7,1)); area((6,-3,3),(1.5,-.4,.7),2,150,(.4,.65,1)); cam((0,-7.6,2.35),(0,.6,.72),34,4,(0,-.6,.8))
if name=='whisper':   # 등진 사람들 뒤에서 둘만 이야기한다
    top(); surf(); room(True,0); a=pawn((-.62,-.5,0),M.bone,1.75); b=pawn((.52,-.42,0),M.black,1.75)
    for x,y in((-4.1,3.4),(-2.9,4.3),(-1.5,4.8),(1.9,4.6),(3.1,4.0),(4.3,3.2)): pawn((x,y,0),M.black,1.45)
    for x in(-2.2,.3,2.6): safe((x,6.4,0),1.1,0,-x*.05)
    fog(.024,34); spot((-.1,-2.6,7),(-.1,-.4,1.1),1300,15,.6,radius=.12); area((0,9,4),(0,3,1),6,480,(.3,.55,1)); area((-5,-1.5,2.4),(-.6,-.5,1.2),1.2,120,(.5,.75,1)); area((5,-.8,2.6),(.5,-.4,1.2),1.2,330,(.35,.6,1)); cam((0,-7.3,1.85),(0,0,1.18),43,2.4,(-.3,-.5,1.3))
os.makedirs('out',exist_ok=True); render(os.path.join(os.getcwd(),'out',f'{q}_{name}.png'))
