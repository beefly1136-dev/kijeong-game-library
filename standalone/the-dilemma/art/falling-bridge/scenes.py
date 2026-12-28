"""python scenes.py 이름 lo|hi : out/에 PNG를 만든다"""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from lib import *
name=sys.argv[-2]; q=sys.argv[-1]; HI=q=='hi'
W,Hh,S=(1600,900,40) if HI else (480,270,14)
COOL=(.78,.86,1); PALE=(.9,.94,1); LIME=(1,.92,.34)
def start(w=W,h=Hh,s=S,clear=False): reset(w,h,s,(.010,.011,.014)); mats(); bpy.context.scene.render.film_transparent=clear
def put(kind,at,rot=0,L=16,lamps=0,s=1,**k): b=set(D.objects); KINDS[kind](L=L,lamps=lamps,**k); return group(b,at,rot,s)
def sky(y,z,e=1.4,size=(120,60),c=(.62,.67,.78)): o=box('sky',(size[0],.1,size[1]),(0,y,z),None,None,0); o.data.materials.append(mat('sk',(0,0,0),0,1,emit=c,estr=e)); return o
def peaks(e=0): cliff(-46,46,38,50,40,2,41,.5,-1,ridge=9); cliff(-70,70,62,70,40,6,47,.8,-1,ridge=16)
def back(x): return x+math.pi
if name=='hero':        # 벼랑 끝에 선 사람과 안개 속으로 이어지는 밧줄다리
    start(); cliff(-13,15,0,-9,16,0,3,.2,1); cliff(-34,34,20.5,34,30,.2,8,.3,-1,ridge=2.4); peaks(); put('rope',(2.1,10.2,-.05),math.pi/2,20.6,5); stones(60,(-9,11,-7,-.4),-.02,4)
    for x in(1.42,2.78): cap((x,-.55,-.3),(x,-.5,1.25),.1,.085,M.wood)
    person((-.15,-1.2,0),back(-.12),M.coat2,1.05,step=.07); sky(95,8,1.9,(260,120)); haze(.0165,-26,40,300); haze(.03,-26,-2.5,300); area((0,13,16),(0,11,-10),30,3600,PALE,9)
    area((-7,-7,7),(0,-1,1),4,900,COOL); spot((9,30,20),(1.5,2,0),26000,34,.8,PALE,1.4); cam((-2.9,-8.9,3.1),(-.2,2,.95),31)
if name=='crowd':       # 벼랑에 모인 사람들과 네 갈래 길
    start(); cliff(-16,16,0,-14,14,0,5,.22,1); cliff(-36,36,21,34,30,.4,11,.32,-1,ridge=2); peaks(); r=random.Random(3)
    for k,x in(('stone',-7.2),('iron',-2.3),('wood',2.5),('rope',6.9)): put(k,(x,10.4,-.05),math.pi/2,21,3 if k!='rope' else 4,1)
    P=[(-5.6,-2.4,.5),(-4.7,-2.2,-.9),(-3.4,-3.3,2.6),(-1.6,-1.7,.3),(-.8,-1.9,-.7),(.3,-3.2,-2.7),(1.5,-2.2,1.2),(2.4,-2.0,-1.3),(3.6,-1.5,3.1),(4.6,-3.1,.9),(5.5,-2.9,-1.0),(-2.5,-4.6,-.5)]
    for i,(x,y,a) in enumerate(P): person((x,y,0),a,M.coat2 if i in(4,9) else M.coat3 if i%3==0 else M.coat,r.uniform(.95,1.06),step=r.uniform(-.1,.1),arm=35 if i in(6,1) else 4)
    stones(70,(-10,10,-9,-.4),0,9); sky(95,8,1.7,(260,120)); haze(.016,-26,40,300); haze(.03,-26,-2.5,300); area((0,13,16),(0,11,-10),30,3600,PALE,9); area((-8,-11,8),(0,-2,1),5,1500,COOL); spot((5,34,22),(0,0,0),30000,46,.8,PALE,1.4); cam((0,-10.8,3.3),(0,1.5,.85),29)
if name=='broken':      # 끊어져 매달린 다리
    start(); cliff(-13,15,0,-9,16,0,13,.2,1); cliff(-34,34,20.5,34,30,.5,18,.3,-1,ridge=2.4); peaks(); u=random.Random(5)
    for x in(-.8,1.0): cap((x,-.5,-.3),(x,-.45,1.2),.1,.085,M.wood); cap((x,-.45,1.0),(x+.1,.9,-.2),.034,.03,M.rope); cap((x+.1,.9,-.2),(x+.25,1.5,-3.4),.03,.03,M.rope)
    for i in range(13): z=-.25-i*.26; o=box('p',(1.75-u.random()*.3,.2,.05),(.2+u.uniform(-.08,.08)+i*.012,1.05+min(.5,i*.07),z),M.plank,None,.01); o.rotation_euler=(1.35+u.uniform(-.2,.2),u.uniform(-.16,.16),0)
    for i in range(22): o=box('f',(1.6*u.uniform(.4,1),.2,.05),(u.uniform(-4,5),u.uniform(3,14),u.uniform(-4.2,2.4)),M.plank,None,.01); o.rotation_euler=(u.random()*6,u.random()*6,u.random()*6)
    stones(60,(-9,11,-7,-.4),-.02,14); lampat(-.8,-.5,1.22,30); sky(95,8,2.4,(260,120),(.74,.68,.74)); haze(.022,-26,40,300); haze(.04,-26,-5,300); area((-7,-7,7),(0,-1,1),4,1500,COOL); spot((5,26,16),(0,3,-2),60000,40,.8,(1,.8,.76),1.4); cam((-1.6,-6.6,2.9),(.1,2.4,.35),28)
if name=='far':         # 건너편에 먼저 닿은 세 사람
    start(); cliff(-16,16,0,12,16,0,21,.2,-1); r=random.Random(4)
    for x,h,m in((0,.85,M.coat2),(-2.6,.5,M.coat),(2.6,.28,M.coat3)):
        for j in range(3): o=box('bl',(1.75-j*.12,1.4-j*.1,h/3),(x+r.uniform(-.03,.03),1.2,h*(j+.5)/3),M.block,None,.035)
        person((x,1.15,h),-x*.07,m,1.12,step=.05)
    stones(80,(-9,9,.6,6),0,6); peaks(); sky(95,8,1.7,(260,120),(.72,.77,.88)); haze(.015,-20,40,300); spot((-4,24,15),(0,1,1),26000,40,.8,PALE,1.2); area((1,-9,4.5),(0,1.2,1.6),3.4,620,PALE); area((-6,-3,2),(-1,1,1),1.5,160,LIME); cam((0,-9.4,1.25),(0,1,1.42),34)
if name=='gorge':       # 다리가 놓이는 협곡. 양쪽 벽만 있고 가운데는 안개
    start(); cliff(-4,40,-14.5,-30,38,11,31,.2,1,'x'); cliff(-4,40,14.5,30,38,11,37,.2,-1,'x'); cliff(-60,60,62,74,60,2,47,.6,-1,ridge=14); sky(95,0,.8,(260,200)); haze(.007,-50,40,300); haze(.03,-50,-12,300); area((-3,-16,12),(-9,2,-2),4,5200,COOL); area((3,-16,12),(9,2,-2),4,5200,COOL); spot((0,60,30),(0,8,-4),26000,50,.9,PALE,2); cam((0,-22,0),(0,0,0),36)
if name.startswith('b_'):   # 옆에서 본 다리 한 채. 배경 없음, 정사영
    start(1600 if HI else 640,400 if HI else 160,48 if HI else 14,True); k=name[2:]; KINDS[k](L=16.4,lamps=4 if k!='stone' else 3)
    area((-5,-9,7),(0,0,-.5),6,900,COOL); area((7,-8,3),(1,0,-.7),4,420,PALE); area((0,6,6),(0,0,0),10,900,PALE); area((0,-7,-6),(0,0,-1),6,120,COOL); c=cam((0,-20,-.6),(0,0,-.6),50); c.data.type='ORTHO'; c.data.ortho_scale=16
if name[0]=='w' and name[1:].isdigit():   # 다리를 건너는 사람 한 명. 오른쪽을 본다. 옷 세 가지에 걸음 두 가지
    i=int(name[1:]); start(300 if HI else 150,500 if HI else 250,64 if HI else 14,True); m=[M.coat,M.coat3,M.coat2][i//2]; person((0,0,0),math.pi/2-.35,m,1,step=(.21,.05)[i%2],swing=(-28,5)[i%2],lean=.05)
    area((-3,-5,4),(0,0,1),2.4,260,COOL); area((3,-4,2),(0,0,1),1.6,120,PALE); area((1,4,4),(0,0,1.2),3,420,PALE); c=cam((0,-10,.92),(0,0,.92),50); c.data.type='ORTHO'; c.data.ortho_scale=2.0
if name=='coin': start(256,256,48,True); coin((0,0,0),.6,.12); area((-2,-2,3),(0,0,0),1.6,240,COOL); area((2,1,2),(0,0,0),1.6,200,PALE); cam((0,-1.4,3.2),(0,0,.05),70)
def sack(loc,s=1,rot=0,m=None):   # 묶은 자루 하나
    q=[(.0,0),(.12,0),(.21,.02),(.275,.065),(.31,.13),(.318,.2),(.305,.27),(.27,.34),(.215,.4),(.15,.445),(.1,.475),(.07,.505),(.068,.53),(.085,.565),(.115,.6),(.125,.625),(.105,.63),(.06,.61),(0,.6)]; p=q; o=lathe('sack',p,m or mat('sk',(.42,.31,.17),0,.85,.08,16,.5),loc,40); o.scale=(s*1.05,s*.86,s); o.rotation_euler=(0,0,rot)
    k=lathe('tie',[(.075,.5),(.095,.51),(.095,.54),(.075,.55)],mat('tie',(.75,.66,.2),0,.7),loc,32); k.scale=(s,)*3; return o
if name=='sack': start(256,256,64 if HI else 16,True); sack((0,0,0),1,.3); area((-2,-3,3),(0,0,.3),1.6,190,COOL); area((2,1,2),(0,0,.3),1.4,190,PALE); area((0,-3,-1.2),(0,0,.2),2,120,PALE); c=cam((0,-6,.75),(0,0,.31),50); c.data.type='ORTHO'; c.data.ortho_scale=.78
if name=='load':        # 다리 앞에서 짐을 지는 사람들
    start(); cliff(-13,15,0,-9,16,0,3,.2,1); cliff(-34,34,20.5,34,30,.2,8,.3,-1,ridge=2.4); peaks(); put('wood',(2.6,10.2,-.05),math.pi/2,20.6,5); stones(60,(-9,11,-7,-.4),-.02,4)
    for x,m,n in((-1.9,M.coat,1),(-.2,M.coat3,2),(1.5,M.coat2,3)):
        person((x,-1.5,0),back(-.1),m,1.05,step=.05,pack=False)
        for j in range(n): sack((x+(-.02,.06,-.05)[j],-1.86,.78+j*.36),.72,j*.8)
    for x,y in((-3,-2.4),(-2.6,-2.9),(2.9,-2.7),(3.3,-2.2),(2.95,-2.1)): sack((x,y,0),.95,x*3)
    sky(95,8,1.9,(260,120)); haze(.0165,-26,40,300); haze(.03,-26,-2.5,300); area((0,13,16),(0,11,-10),30,3600,PALE,9); area((-7,-7,7),(0,-1,1),4,1100,COOL); spot((9,30,20),(1.5,2,0),26000,34,.8,PALE,1.4); area((2,-8,3),(0,-1.8,1),3,300,LIME); cam((-.4,-7.4,2.15),(.1,0,1.0),32)
if name=='fix':         # 남아서 다리를 다시 놓는 사람들
    start(); cliff(-13,15,0,-9,16,0,13,.2,1); cliff(-34,34,20.5,34,30,.5,18,.3,-1,ridge=2.4); peaks(); put('wood',(.4,10.2,-.05),math.pi/2,20.6,6,skip=.0) if 0 else put('rope',(.4,10.2,-.05),math.pi/2,20.6,6); u=random.Random(5)
    for x in(-.8,1.0): cap((x+.3,-.5,-.3),(x+.3,-.45,1.25),.1,.085,M.wood)
    person((-1.3,-.9,0),back(-1.0),M.coat2,1.05,step=.12,arm=50,lean=.16); person((1.9,-.7,0),back(1.1),M.coat,1.05,step=.1,arm=44,lean=.14); person((3.1,-2.4,0),back(.7),M.coat3,1.05,step=.16,arm=30)
    for i in range(7): o=box('p',(1.7,.2,.06),(-3.0+u.uniform(-.1,.1),-1.9+u.uniform(-.12,.12),.05+i*.065),M.plank,None,.01); o.rotation_euler=(0,0,u.uniform(-.2,.2))
    for i in range(3): o=box('q',(1.6,.2,.06),(.35+u.uniform(-.1,.1),-1.6-i*.34,.05),M.plank,None,.01); o.rotation_euler=(0,0,u.uniform(-.3,.3))
    stones(50,(-9,11,-7,-3),-.02,14); lampat(-.5,-.5,1.3,60); sky(95,8,1.9,(260,120)); haze(.0165,-26,40,300); haze(.03,-26,-3,300); area((0,13,16),(0,11,-10),30,3600,PALE,9); area((-7,-7,7),(0,-1,1),4,1300,COOL); spot((9,30,20),(.5,1,0),24000,34,.8,PALE,1.4); cam((-.5,-7.6,2.7),(.2,1.4,.75),32)
if name=='toll':        # 다시 놓은 다리의 주인이 통행료를 받는다
    start(); cliff(-13,15,0,-9,16,0,13,.2,1); cliff(-34,34,20.5,34,30,.5,18,.3,-1,ridge=2.4); peaks(); put('wood',(1.0,10.2,-.05),math.pi/2,20.6,6); u=random.Random(8)
    person((-1.35,-1.7,0),.35,M.coat2,1.05,step=.05); person((1.0,2.0,0),back(0),M.coat,1.05,step=.16); person((.75,5.0,0),back(.05),M.coat3,1.05,step=.14); person((2.5,-2.5,0),back(.42),M.coat,1.05,step=.16)
    for j,(x,y,n) in enumerate(((-2.35,-2.2,7),(-2.75,-1.95,4),(-2.55,-2.65,10))):
        for i in range(n): coin((x+u.uniform(-.03,.03),y+u.uniform(-.03,.03),.05+i*.062),.2,.055,rot=(0,0,u.random()*6))
    stones(50,(-9,11,-7,-3.4),-.02,14); sky(95,8,1.9,(260,120)); haze(.0165,-26,40,300); haze(.03,-26,-3,300); area((0,13,16),(0,11,-10),30,3600,PALE,9); area((-7,-7,7),(0,-1,1),4,1300,COOL); spot((9,30,20),(.5,1,0),24000,34,.8,PALE,1.4); area((-3.5,-6,3),(-2,-2,.6),2,260,LIME); cam((-.6,-8.0,2.7),(.1,.6,.8),32)
os.makedirs('out',exist_ok=True); render(os.path.join(os.getcwd(),'out',f'{q}_{name}.png'))
