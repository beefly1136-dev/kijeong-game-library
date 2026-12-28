import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from lib import *
name=sys.argv[-2]; q=sys.argv[-1]; HI=q=='hi'
W,Hh,S=(1600,900,36) if HI else (480,270,16)
TEAL=(.42,.86,.9); WARM=(1,.66,.36); RED=(1,.09,.03)
def top(w=W,h=Hh,s=S): reset(w,h,s,(.003,.0075,.0085)); mats(); ground()
def snow_edges(sd=1):
    for i,(x,y,r) in enumerate(((-4.2,-.9,1.8),(4.4,-.9,2),(-6.5,-2.2,2.4),(7,-2,2.4))): drift((x,y,0),r,.5,sd+i)
def hallway():
    for sx in(-1,1):
        for i in range(6): box('col',(.9,1.1,9),(sx*5.6,-1+i*3.6,4.5),M.wall,None,.08); box('rib',(.35,.35,.35),(sx*5.05,-1+i*3.6,3.2),M.fsteel,None,.05); icicles(sx*5.0-.2,sx*5.0+.2,-1+i*3.6,3.05,3,i,.5)
        for i in range(6): box('lamp',(.05,1.4,.05),(sx*5.05,.8+i*3.6,4.3),M.cold,None,0)
    box('back',(16,.5,12),(0,21,6),M.wall)
def coldlights(k=1):
    area((-5,-7,6),(0,0,2),4,420*k,TEAL); area((6,-4,7),(0,0,3),3,300*k,(.5,.8,1))
if name=='hero':        # 얼어붙은 큰 문 앞의 두 사람
    top(); gate(.07); snow_edges(); icicles(-2.6,2.6,-.72,6.25,34,2); coldlights(1.7)
    person((-2.1,-4.7,0),math.pi-.12,M.coat2,1.08); person((.12,-4.8,0),math.pi+.1,M.coat,1.03,step=-.1); area((0,-1.4,5.5),(0,-4,0),3,500,TEAL)
    fog(.012,40); spot((0,-7,11),(0,-1,1.8),3200,44,.7,TEAL,.4); cam((-2.9,-12.9,1.75),(-2.7,0,2.75),31)
if name.startswith('gate'):   # 문이 열리는 연속 그림
    k=int(name[4:]); t=k/12; reset(1280 if HI else 480,720 if HI else 270,28 if HI else 14,(.003,.0075,.0085)); mats(); ground(); gate(t*.98 if k else 0); snow_edges(); icicles(-2.6,2.6,-.72,6.25,34,2); coldlights(1)
    fog(.011,40); spot((0,-7,11),(0,-1,1.8),2400,44,.7,TEAL,.4); cam((0,-12.6,1.9),(0,0,3.0),34)
if name=='shut':        # 끝내 열리지 않은 문
    top(); gate(0,True); snow_edges(4); icicles(-2.7,2.7,-.75,6.25,70,8,1.7); icicles(-2.6,2.6,-.3,3.32,30,3,.7); drift((0,-.6,0),3.2,.9,9); drift((-2,-1.4,0),2,.5,12)
    fog(.03,40); area((-5,-7,6),(0,0,2),4,300,(.4,.7,.95)); spot((0,-6,11),(0,-1,2),1500,40,.7,(.45,.8,1),.4); cam((0,-11.6,1.7),(0,0,2.8),33)
if name=='crowd':       # 짝을 찾는 사람들
    top(); hallway(); r=random.Random(7)
    P=[(-1.0,-2.2,.6),(1.3,-1.4,-.7),(-3.0,-.2,-1.2),(3.2,.4,1.4),(-1.5,2.2,2.6),(.5,2.8,-2.4),(2.2,4.0,.4),(-3.2,4.6,-1.9),(-.6,6.2,1.0),(1.4,7.4,3.0),(3.4,7.6,2),(-2.2,8.8,-.4)]
    for i,(x,y,a) in enumerate(P): person((x,y,0),a,M.coat2 if i in(0,5) else M.coat,r.uniform(.94,1.05),step=r.uniform(-.14,.14))
    fog(.022,60); spot((0,3,12),(0,1.5,0),4200,52,.7,TEAL,.4); area((0,17,5),(0,0,1.5),6,900,TEAL); area((-4,-7,4),(0,0,1),2.5,130,(.8,.9,1)); cam((0,-8.6,2.0),(0,1,1.35),36,5,(0,-1.6,1.2))
if name=='pair':        # 마주 본 두 사람과 상자
    top(); hallway(); person((-1.35,0,0),math.pi/2-.25,M.coat2,1.1,24); person((1.35,0,0),-math.pi/2+.25,M.coat,1.1,24); chest((0,.75,0),0,.5,0,(None,None),lamp=(M.cold,M.cold))
    fog(.02,60); spot((0,-.5,8),(0,0,.6),2300,40,.6,TEAL,.25); area((0,12,5),(0,0,1.2),5,700,TEAL); area((-3.5,-4.5,2.6),(0,0,1),1.5,90,(.8,.9,1)); area((3.8,-4,2.4),(1,0,1),1.2,60,WARM); cam((0,-6.4,1.35),(0,0,1.02),40,4,(0,0,1))
if name in('box','both','take','lost','cold2'):   # 상자의 네 가지 모습
    top(); hallway(); B,R=M.brass,M.rust; ar=dict(box=((None,None),0,0,(M.cold,M.cold)),both=((B,B),90,58,(M.glow,M.glow)),take=((B,None),90,58,(M.cold,M.red)),lost=((R,R),0,0,(M.red,M.red)),cold2=((B,B),0,0,(M.cold,M.cold)))[name]
    chest((-.75,0,0) if name=='take' else (0,0,0),-.3,1.2,ar[2],ar[0],ar[1],150 if name=='both' else 4 if name=='take' else 0,ar[3],M.fheavy if name=='lost' else None)
    if name=='take':
        person((1.75,.35,0),-.35,M.coat,1.25,40,lean=.05); area((3.6,2.6,3),(1.7,.3,1.2),1.2,420,RED); area((1.2,-3.5,2.4),(1.75,.3,1.2),1,60,(.8,.93,1))
        for i in range(26):
            z=random.Random(i); coin((1.45+z.uniform(-.7,.7),-1.2+z.uniform(-.5,.4),.01+(i%5)*.045),.16,.04,rot=(z.uniform(-.25,.25)*(i%5>0),0,z.random()*6))
    if ar[2]: 
        p=D.lights.new('in','POINT'); p.energy=45 if name=='both' else 30; p.color=WARM if name=='both' else RED; p.shadow_soft_size=.5; o=D.objects.new('in',p); bpy.context.collection.objects.link(o); o.location=(0,-.1,1.75) if name=='both' else (-.75,0,1.2)
    fog(.018,60); k=.5 if name=='lost' else 1; spot((0,-2,8),(0,0,.6),2200*k,36,.6,RED if name=='take' else TEAL,.25); area((-4,-4.5,3.5),(0,-.5,.7),1.8,230*k,(.75,.93,1)); area((4,-4,2.2),(0,-.6,.7),1.2,150,WARM if name=='both' else RED if name in('take','lost') else TEAL); area((0,12,5),(0,0,1.2),5,600*k,RED if name=='take' else TEAL); cam((-.5,-7.0,2.7),(0,0,.95 if name in('box','lost','cold2') else 1.1),42,6,(0,-.8,.8))
if name=='wall':        # 걸려 있는 열쇠들: 기록이 공개된다
    top(); box('wl',(20,.4,12),(0,.4,6),M.wall); r=random.Random(5)
    for j in range(4):
        box('rail',(11,.14,.1),(0,.12,1.15+j*1.1),M.fdark,None,.02)
        for i in range(11):
            x=-5+i; bad=(i*7+j*5)%9 in(0,4); lathe('peg',[(0,.16),(.03,.16),(.03,0)],M.steel,(x,.1,1.15+j*1.1),16,None,'y'); k=key((x,.0,1.0+j*1.1),(math.pi/2,0,0),.82,M.rust if bad else M.brass); k.rotation_euler=(-math.pi/2,r.uniform(-.08,.08),0)
    icicles(-5.2,5.2,.1,4.4,40,3,.4); fog(.02,40); spot((-1.5,-6,7),(-.6,0,2.4),3600,46,.6,TEAL,.3); area((6,-3,3),(0,0,2.5),1.5,260,RED); area((-5,-3,2),(0,0,2.5),2,160,(.8,.93,1)); cam((-1.2,-6.6,2.1),(.25,0,2.55),38,4)
if name=='exit':        # 문이 열리고 빛 속에 선 사람
    top(); gate(.95); snow_edges(); icicles(-2.6,2.6,-.72,6.25,24,2); coldlights(1)
    for x,h,m in((0,.95,M.coat2),(-2.05,.6,M.coat),(2.05,.35,M.coat)): box('pd',(1.35,1.1,h),(x,-2.6,h/2),M.fheavy,None,.05); person((x,-2.6,h),-x*.08,m,1.12)
    fog(.009,40); area((0,-9,3),(0,-2.6,1.9),2.6,260,(.8,.93,1)); spot((0,-7,9),(0,-2.6,1.8),1300,22,.6,TEAL,.2); cam((0,-10.4,1.75),(0,-1,2.35),35,8,(0,-2.6,2))
if name=='toll':        # 문은 열렸지만 코인을 두고 나가는 사람
    top(); gate(.95); snow_edges(); icicles(-2.6,2.6,-.72,6.25,24,2); coldlights(1)
    person((-.7,-1.2,0),math.pi+.12,M.coat,1.12,step=.16); chest((1.5,-2.9,0),-.35,.8,58,(M.rust,None),90,150,(M.red,M.cold))
    for i in range(46):
        z=random.Random(i+3); coin((.95+z.gauss(0,.45),-4.0+z.gauss(0,.18),.01+(i%4)*.03),.13,.032,rot=(z.uniform(-.3,.3)*(i%4>0),z.uniform(-.2,.2)*(i%4>0),z.random()*6))
    fog(.009,40); area((-1,-9.5,3.2),(1.2,-3.5,.4),1.6,420,(.8,.93,1)); area((4,-5.5,1.8),(1.4,-3,.5),1,160,RED); spot((0,-7,9),(1,-3.4,.4),1100,24,.6,TEAL,.2); cam((0,-10.4,1.9),(0,-1,1.75),35,8,(1.2,-3.6,.5))
if name in('ktrue','kfalse','ksilver'):   # 학생 기기 단추: 꽂아 돌린 열쇠, 뽑아 든 열쇠
    reset(720,540,64 if HI else 16,(.01,.02,.022)); mats(); bpy.context.scene.render.film_transparent=True; k=key((0,0,0),(0,math.radians(0),math.radians(-62 if name!='kfalse' else -118)),1.6,M.brass if name=='ktrue' else M.chrome if name=='ksilver' else M.rust); k.location=(-.42 if name!='kfalse' else .42,-.2,0)
    area((-2,-2,3),(0,0,0),1.6,240,(.8,.95,1)); area((2.4,1.8,1.4),(0,0,0),1.2,220,WARM if name=='ktrue' else (.6,.9,1) if name=='ksilver' else RED); area((0,-3,1),(0,0,0),2,40); cam((0,-1.2,3.6),(0,0,0),40)
if name=='ksilver': area((-2.6,.6,2.6),(0,0,0),2.6,420,(.9,.97,1)); area((1.4,-2.6,2.2),(0,0,0),2.2,300,(.75,.9,1)); area((0,0,5),(0,0,0),3,260,(.85,.95,1))
if name=='coin': reset(256,256,48,(.01,.02,.022)); mats(); bpy.context.scene.render.film_transparent=True; coin((0,0,0),.6,.12,rot=(0,0,0)); area((-2,-2,3),(0,0,0),1.6,240,(.8,.95,1)); area((2,1,2),(0,0,0),1.6,200,WARM); cam((0,-1.4,3.2),(0,0,.05),70)
if name=='keys':        # 나란히 걸린 금 열쇠와 은 열쇠
    top(); box('wl',(20,.4,12),(0,.4,6),M.wall); box('rail',(7,.16,.12),(0,.1,3.55),M.fdark,None,.03)
    for x,m in((-1.15,M.brass),(1.15,M.chrome)): lathe('peg',[(0,.2),(.05,.2),(.05,0)],M.steel,(x,.05,3.5),20,None,'y'); k=key((x,-.12,3.28),(-math.pi/2,0,0),1.75,m)
    icicles(-3.4,3.4,.02,3.48,34,3,.35); fog(.02,40); spot((-1.8,-5,6),(-1.1,0,2.5),1500,26,.6,WARM,.2); spot((1.8,-5,6),(1.1,0,2.5),1900,26,.6,(.7,.92,1),.2); area((0,-5,2.4),(0,0,2.4),3,120,TEAL); cam((0,-7.0,2.45),(0,0,2.75),44,5)
if name=='suspect':     # 한 줄로 선 사람들. 한 사람에게만 붉은 빛이 내려온다
    top(); hallway(); r=random.Random(11)
    for i in range(5): person((-2.6+i*1.3,.2+abs(i-2)*.12,0),math.pi*0+r.uniform(-.1,.1),M.coat2 if i==1 else M.coat,r.uniform(1.02,1.1),step=.03)
    fog(.024,60); spot((1.3,-.6,8),(1.3,.3,.8),9000,13,.5,RED,.1); spot((-1.2,-2.5,9),(-.8,.3,.9),1300,40,.7,TEAL,.3); area((0,12,5),(0,0,1.2),5,760,TEAL); area((-4,-5,2.6),(0,0,1.1),2,130,(.8,.93,1)); cam((0,-6.6,1.35),(0,0,1.08),36,5,(1.3,.3,1.1))
if name=='vote':     # 둘러싼 사람들 가운데 한 사람이 불려 나온다
    top(); hallway(); person((0,.4,0),0,M.coat2,1.12,step=.03); r=random.Random(3)
    for i in range(9):
        a=math.radians(196+i*18.5); x,y=3.5*math.cos(a),.4+3.3*math.sin(a)
        if abs(x)>=1.1: person((x,y,0),math.pi-math.atan2(x,.4-y),M.coat,r.uniform(1.0,1.08),arm=62 if i in(1,7) else 6,step=.04)
    for i in range(6): x=-3.4+i*1.36; person((x,3.4+abs(i-2.5)*-.35,0),-x*.22,M.coat,r.uniform(1.0,1.08),step=.03)
    fog(.026,60); spot((0,-.4,9),(0,.4,.9),7600,13,.5,RED,.1); area((0,12,5),(0,0,1.2),5,860,TEAL); area((-5,-5,3),(-1,0,1.1),2,150,(.8,.93,1)); area((5,-5,3),(1,0,1.1),2,150,TEAL); cam((0,-8.4,2.7),(0,.3,1.0),36,5,(0,.4,1.1))
os.makedirs('out',exist_ok=True); render(f'//../out/{q}_{name}.png' if 0 else os.path.join(os.getcwd(),'out',f'{q}_{name}.png'))
