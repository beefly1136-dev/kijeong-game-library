"""두 개의 열쇠 이미지 제작 코드. 모든 물체를 코드로 만들고 Cycles로 렌더링한다."""
import bpy, math, random, sys
from mathutils import Vector
D=bpy.data
def reset(w=960,h=540,spp=64,world=(.004,.008,.014),strength=1):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s=bpy.context.scene; s.render.engine='CYCLES'; c=s.cycles; import os; s.render.threads_mode='FIXED'; s.render.threads=int(os.environ.get('CYC_T','1')); c.device='CPU'; c.samples=spp; c.use_denoising=True; c.denoiser='OPENIMAGEDENOISE'
    c.max_bounces=8; c.transmission_bounces=8; c.glossy_bounces=4; c.volume_bounces=0; c.sample_clamp_indirect=4; c.caustics_refractive=False; c.caustics_reflective=False; c.use_adaptive_sampling=True; c.adaptive_threshold=.03
    s.render.resolution_x=w; s.render.resolution_y=h; s.render.film_transparent=False
    s.view_settings.view_transform='AgX'; s.view_settings.look='AgX - Medium High Contrast'
    wd=D.worlds.new('w'); s.world=wd; wd.use_nodes=True; b=wd.node_tree.nodes['Background']; b.inputs[0].default_value=(*world,1); b.inputs[1].default_value=strength
    return s
def mat(name,color=(.02,.025,.03),metal=0,rough=.4,noise=0,scale=6,bump=0,coat=0,emit=None,estr=0,trans=0,ior=1.45):
    m=D.materials.new(name); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links; p=n['Principled BSDF']
    p.inputs['Base Color'].default_value=(*color,1); p.inputs['Metallic'].default_value=metal; p.inputs['Roughness'].default_value=rough
    p.inputs['Coat Weight'].default_value=coat; p.inputs['Transmission Weight'].default_value=trans; p.inputs['IOR'].default_value=ior
    if emit: p.inputs['Emission Color'].default_value=(*emit,1); p.inputs['Emission Strength'].default_value=estr
    if noise or bump:
        tc=n.new('ShaderNodeTexCoord'); t=n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=scale; t.inputs['Detail'].default_value=10; t.inputs['Roughness'].default_value=.65; l.new(tc.outputs['Object'],t.inputs['Vector'])
        if noise:
            r=n.new('ShaderNodeMapRange'); r.inputs['From Min'].default_value=.3; r.inputs['From Max'].default_value=.7; r.inputs['To Min'].default_value=max(.02,rough-noise); r.inputs['To Max'].default_value=min(1,rough+noise); l.new(t.outputs[0],r.inputs[0]); l.new(r.outputs[0],p.inputs['Roughness'])
        if bump:
            b=n.new('ShaderNodeBump'); b.inputs['Strength'].default_value=bump; b.inputs['Distance'].default_value=.02; l.new(t.outputs[0],b.inputs['Height']); l.new(b.outputs[0],p.inputs['Normal'])
    return m
def obj(name,verts,faces,m=None,parent=None,smooth=False):
    me=D.meshes.new(name); me.from_pydata(verts,[],faces); me.validate(); o=D.objects.new(name,me); bpy.context.collection.objects.link(o)
    if m: me.materials.append(m)
    if smooth: me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
    if parent: o.parent=parent
    return o
def bevel(o,w=.02,seg=3,ang=.6):
    b=o.modifiers.new('b','BEVEL'); b.width=w; b.segments=seg; b.limit_method='ANGLE'; b.angle_limit=ang; b.harden_normals=False
    o.data.polygons.foreach_set('use_smooth',[True]*len(o.data.polygons)); w2=o.modifiers.new('n','WEIGHTED_NORMAL'); w2.keep_sharp=False; return o
def box(name,size,loc,m,parent=None,bv=.02):
    x,y,z=[a/2 for a in size]; v=[(i*x,j*y,k*z) for i in(-1,1) for j in(-1,1) for k in(-1,1)]
    o=obj(name,v,[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)],m,parent); o.location=loc
    return bevel(o,bv) if bv else o
def lathe(name,prof,m,loc=(0,0,0),seg=96,parent=None,axis='z',bv=0):
    v=[];f=[];n=len(prof)
    for i in range(seg):
        a=2*math.pi*i/seg; c,s=math.cos(a),math.sin(a)
        for r,z in prof: v.append((r*c,r*s,z) if axis=='z' else (r*c,-z,r*s))
    for i in range(seg):
        j=(i+1)%seg
        for k in range(n-1): f.append((i*n+k,j*n+k,j*n+k+1,i*n+k+1))
    o=obj(name,v,f,m,parent,True); o.location=loc
    md=o.modifiers.new('w','WELD'); md.merge_threshold=1e-5
    b=o.modifiers.new('b','BEVEL'); b.width=bv or .006; b.segments=2; b.limit_method='ANGLE'; b.angle_limit=.6
    o.modifiers.new('n','WEIGHTED_NORMAL')
    return o
def spline(pts,steps=10):
    out=[]; P=[pts[0]]+pts+[pts[-1]]
    for i in range(1,len(P)-2):
        a,b,c,d=P[i-1:i+3]
        for t in range(steps):
            t/=steps; out.append(tuple(.5*((2*b[k])+(-a[k]+c[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t*t+(-a[k]+3*b[k]-3*c[k]+d[k])*t**3) for k in(0,1)))
    return [(max(0,r),z) for r,z in out]+[pts[-1]]
def area(loc,target,size,power,color=(.62,.82,1),sy=None):
    l=D.lights.new('a','AREA'); l.energy=power; l.color=color; l.size=size
    if sy: l.shape='RECTANGLE'; l.size_y=sy
    o=D.objects.new('a',l); bpy.context.collection.objects.link(o); o.location=loc; o.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); return o
def spot(loc,target,power,angle=40,blend=.5,color=(.62,.82,1),radius=.1):
    l=D.lights.new('s','SPOT'); l.energy=power; l.color=color; l.spot_size=math.radians(angle); l.spot_blend=blend; l.shadow_soft_size=radius
    o=D.objects.new('s',l); bpy.context.collection.objects.link(o); o.location=loc; o.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); return o
def cam(loc,target,lens=50,f=None,focus=None):
    c=D.cameras.new('c'); c.lens=lens; o=D.objects.new('c',c); bpy.context.collection.objects.link(o); o.location=loc; o.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
    if f: c.dof.use_dof=True; c.dof.aperture_fstop=f; c.dof.focus_distance=(Vector(focus or target)-Vector(loc)).length
    bpy.context.scene.camera=o; return o
def fog(density=.02,size=40,color=(.7,.85,1)):
    o=box('fog',(size,size,size),(0,0,size/2-.5),None,bv=0); m=D.materials.new('fog'); m.use_nodes=True; n=m.node_tree.nodes; n.clear(); v=n.new('ShaderNodeVolumeScatter'); v.inputs['Density'].default_value=density; v.inputs['Color'].default_value=(*color,1); v.inputs['Anisotropy'].default_value=.3; q=n.new('ShaderNodeOutputMaterial'); m.node_tree.links.new(v.outputs[0],q.inputs['Volume']); o.data.materials.append(m); return o
def empty(loc=(0,0,0),parent=None):
    o=D.objects.new('e',None); bpy.context.collection.objects.link(o); o.location=loc
    if parent:o.parent=parent
    return o
def render(path):
    s=bpy.context.scene; s.render.filepath=path; s.render.image_settings.file_format='PNG'; s.render.image_settings.color_mode='RGBA' if s.render.film_transparent else 'RGB'; bpy.ops.render.render(write_still=True)

class M: pass
def frost(name,base=(.05,.07,.075),metal=.8,rough=.45,amount=.5,scale=1.6,snow=(.72,.84,.86)):
    """성에 낀 금속: 위를 보는 면과 얼룩진 자리에 눈이 쌓인다."""
    m=mat(name,base,metal,rough,.12,7,.06); n=m.node_tree.nodes; l=m.node_tree.links; p=n['Principled BSDF']; out=n['Material Output']
    s=n.new('ShaderNodeBsdfPrincipled'); s.inputs['Base Color'].default_value=(*snow,1); s.inputs['Roughness'].default_value=.75; s.inputs['Subsurface Weight'].default_value=.15
    g=n.new('ShaderNodeNewGeometry'); x=n.new('ShaderNodeSeparateXYZ'); l.new(g.outputs['Normal'],x.inputs[0])
    tc=n.new('ShaderNodeTexCoord'); t=n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=scale; t.inputs['Detail'].default_value=12; t.inputs['Roughness'].default_value=.72; l.new(g.outputs['Position'],t.inputs['Vector'])
    a=n.new('ShaderNodeMath'); a.operation='MULTIPLY_ADD'; a.inputs[1].default_value=.42; l.new(x.outputs['Z'],a.inputs[0]); l.new(t.outputs[0],a.inputs[2])
    r=n.new('ShaderNodeMapRange'); r.inputs['From Min'].default_value=.72-amount*.3; r.inputs['From Max'].default_value=.86-amount*.3; l.new(a.outputs[0],r.inputs[0])
    b=n.new('ShaderNodeBump'); b.inputs['Strength'].default_value=.5; b.inputs['Distance'].default_value=.03; l.new(t.outputs[0],b.inputs['Height']); l.new(b.outputs[0],s.inputs['Normal'])
    k=n.new('ShaderNodeMixShader'); l.new(r.outputs[0],k.inputs[0]); l.new(p.outputs[0],k.inputs[1]); l.new(s.outputs[0],k.inputs[2]); l.new(k.outputs[0],out.inputs['Surface']); return m
class M: pass
def mats():
    M.steel=mat('steel',(.3,.34,.35),1,.33,.14,9,.05); M.dark=mat('dark',(.03,.038,.04),1,.42,.14,7,.08); M.chrome=mat('chrome',(.6,.65,.66),1,.16,.06,12); M.black=mat('black',(.006,.008,.009),0,.5)
    M.brass=mat('brass',(.78,.5,.2),1,.24,.1,10,.03); M.rust=mat('rust',(.5,.07,.03),1,.34,.12,10,.05)
    M.ice=mat('ice',(.8,.95,.96),0,.06,.05,3,.25,trans=1,ior=1.31); M.snow=mat('snow',(.74,.84,.86),0,.8,0,3,.6); M.floor=mat('floor',(.05,.075,.08),0,.16,.14,.9,.14)
    M.fsteel=frost('fsteel'); M.fdark=frost('fdark',(.02,.028,.03),.6,.5,.42); M.wall=frost('wall',(.02,.03,.032),.2,.6,.3,.7); M.fheavy=frost('fheavy',(.05,.07,.075),.8,.45,.95,1.2)
    M.coat=mat('coat',(.014,.022,.024),0,.85,0,14,.3); M.coat2=mat('coat2',(.3,.17,.045),0,.8,0,14,.3); M.fur=mat('fur',(.2,.23,.23),0,1,0,60,1); M.skin=mat('skin',(.25,.2,.17),0,.6); M.glow=mat('glow',(0,0,0),0,.5,emit=(1,.72,.4),estr=12); M.cold=mat('cold',(0,0,0),0,.5,emit=(.55,.95,.95),estr=7); M.red=mat('redl',(0,0,0),0,.5,emit=(1,.12,.05),estr=9)
def cap(a,b,r1,r2,m,parent=None,seg=20):
    """두 점을 잇는 둥근 관"""
    a=Vector(a);b=Vector(b);L=(b-a).length; pr=[(r1*math.sin(t*math.pi/16),-r1*math.cos(t*math.pi/16)) for t in range(9)]+[(r2*math.cos(t*math.pi/16),L+r2*math.sin(t*math.pi/16)) for t in range(9)]
    o=lathe('cap',[(max(0,x),z) for x,z in pr],m,a,seg,parent); o.modifiers.clear(); o.rotation_euler=(b-a).to_track_quat('Z','Y').to_euler(); return o
def fuse(parts,m,voxel=.018,smooth=10):
    """여러 덩어리를 하나의 매끈한 형태로 녹여 붙인다"""
    bpy.ops.object.select_all(action='DESELECT'); bpy.context.view_layer.update()
    for o in parts:
        w=o.matrix_world.copy(); o.data.transform(w); o.matrix_world.identity(); o.parent=None; o.select_set(True)
    bpy.context.view_layer.objects.active=parts[0]; bpy.ops.object.join(); o=parts[0]; o.data.materials.clear(); o.data.materials.append(m)
    q=o.modifiers.new('r','REMESH'); q.mode='VOXEL'; q.voxel_size=voxel; q.use_smooth_shade=True; s=o.modifiers.new('s','SMOOTH'); s.iterations=smooth; s.factor=.6; return o
def person(loc=(0,0,0),rot=0,m=None,s=1,arm=0,step=.1,lean=0,hold=None):
    """방한복을 입은 사람. 키 약 1.75, 앞은 -y. arm: 오른팔을 앞으로 든 각도(도)"""
    m=m or M.coat; b=[]
    for sx in(-1,1):
        b.append(cap((sx*.1,sx*step*.6,.1),(sx*.105,sx*step*.2,.5),.075,.09,m)); b.append(cap((sx*.105,sx*step*.2,.5),(sx*.09,0,.86),.09,.12,m)); b.append(cap((sx*.1,sx*step*.6-.13,.055),(sx*.1,sx*step*.6+.04,.06),.06,.065,m))
    def skirt(z0,z1,r0,r1,y0,y1):
        o=lathe('sk',[(0,z0),(r0-.03,z0),(r0,z0+.03),(r1,z1),(0,z1)],m,(0,0,0),28); o.modifiers.clear(); o.scale=(1.12,.82,1); o.location=(0,y0,0); return o
    b.append(skirt(.62,1.12,.285,.215,0,0)); b.append(cap((0,-lean*.4,1.05),(0,-lean*.6,1.28),.215,.2,m,seg=28)); b.append(cap((-.13,-lean*.6,1.32),(.13,-lean*.6,1.32),.135,.135,m,seg=28))
    b.append(cap((0,-lean*.8,1.4),(0,-lean*.9,1.5),.15,.14,m)); b.append(cap((0,-lean+.03,1.585),(0,-lean+.05,1.68),.158,.135,m,seg=28)); b.append(cap((0,-lean+.12,1.5),(0,-lean+.1,1.62),.12,.1,m,seg=24))
    ends=[]
    for sx in(-1,1):
        a=math.radians(arm if sx==1 else 6); sh=Vector((sx*.24,-lean*.6,1.34)); e=sh+Vector((sx*.05,-math.sin(a*.7)*.29,-math.cos(a*.7)*.29)); w=e+Vector((-sx*.02,-math.sin(a)*.27,-math.cos(a)*.27)); b.append(cap(sh,e,.088,.075,m)); b.append(cap(e,w,.075,.06,m)); g=w+(w-e).normalized()*.05; b.append(cap(w,g,.052,.055,m)); ends.append(g)
    o=fuse(b,m); R=empty(loc); R.rotation_euler=(0,0,rot); R.scale=(s,)*3; o.parent=R
    f=cap((0,-lean-.045,1.585),(0,-lean-.045,1.63),.09,.088,M.black,R)
    t=lathe('hood',[(.108+.034*math.cos(i*math.pi/6),.034*math.sin(i*math.pi/6)) for i in range(13)],M.fur,(0,-lean-.105,1.605),40,R,'y'); t.scale=(1,1,1.2); return R,Vector(ends[1])
def key(loc=(0,0,0),rot=(0,0,0),s=1,m=None,parent=None,seed=0):
    """열쇠. 축은 +y로 뻗고 머리는 원점 뒤쪽(-y). 길이 약 1"""
    m=m or M.brass; R=empty(loc,parent); R.rotation_euler=rot; R.scale=(s,)*3
    ring=lathe('bow',[(.17+.045*math.cos(i*math.pi/8),.032*math.sin(i*math.pi/8)) for i in range(17)],m,(0,-.2,0),72,R)
    for i in range(3):
        a=math.pi/2+i*2*math.pi/3; o=lathe('lobe',[(.055+.026*math.cos(j*math.pi/6),.026*math.sin(j*math.pi/6)) for j in range(13)],m,(.0+.09*math.cos(a),-.2+.09*math.sin(a),0),40,R)
    sh=[(0,0),(.045,0),(.06,.02),(.06,.05),(.036,.07),(.036,.12),(.05,.14),(.05,.17),(.034,.19),(.034,.74),(.022,.78),(0,.78)]
    k=lathe('sh',sh,m,(0,0,0),40,R); k.rotation_euler=(-math.pi/2,0,0)
    for y,w,h in((.52,.05,.17),(.60,.045,.11),(.675,.05,.19)): box('bit',(h,w,.034),(h/2+.02,y,0),m,R,.006)
    return R
def coin(loc,r=.2,h=.045,m=None,rot=(0,0,0),parent=None):
    R=empty(loc,parent); R.rotation_euler=rot; m=m or M.brass
    lathe('c',[(0,0),(r,0),(r,h),(r*.86,h),(r*.83,h*.8),(0,h*.8)],m,(0,0,0),64,R,bv=.004); box('kh',(r*.16,r*.5,.01),(0,-r*.12,h*.82),m,R,.003); lathe('kh2',[(0,h*.8),(r*.17,h*.8),(r*.17,h*.95),(0,h*.95)],m,(0,r*.22,0),32,R); return R
def pile(n,at,rad,r=.12,seed=1,parent=None):
    q=random.Random(seed)
    for i in range(n):
        a=q.random()*6.28; d=rad*math.sqrt(q.random()); z=(1-(d/rad)**2)*n*.0028*q.random(); coin((at[0]+d*math.cos(a),at[1]+d*math.sin(a),at[2]+z),r,.03,rot=(q.uniform(-.5,.5)*(z>.02),q.uniform(-.5,.5)*(z>.02),q.random()*6),parent=parent)
def chest(loc=(0,0,0),rot=0,s=1,opened=0,keys=(None,None),turn=0,coins=0,lamp=None,m=None):
    """자물쇠가 둘 달린 상자. 앞은 -y, 가로 2.4. keys: 좌우에 꽂힌 열쇠의 재질"""
    R=empty(loc); R.rotation_euler=(0,0,rot); R.scale=(s,)*3; m=m or M.fsteel; W,Dp,H,T=2.4,1.25,.95,.08
    for sz,lc in [((W,Dp,T),(0,0,T/2+.06)),((W,T,H),(0,-Dp/2+T/2,.06+H/2)),((W,T,H),(0,Dp/2-T/2,.06+H/2)),((T,Dp,H),(-W/2+T/2,0,.06+H/2)),((T,Dp,H),(W/2-T/2,0,.06+H/2))]: box('w',sz,lc,m,R,.015)
    for x in(-W/2,W/2):
        for y in(-Dp/2,Dp/2): box('cr',(.12,.12,H+.04),(x,y,.06+H/2),M.dark,R,.02)
    for x in(-.0,): box('band',(.16,.05,H),(x,-Dp/2-.015,.06+H/2),M.dark,R,.012)
    hg=empty((0,Dp/2,.06+H),R); hg.rotation_euler=(math.radians(-opened),0,0); box('lid',(W+.06,Dp+.06,.2),(0,-Dp/2,.1),m,hg,.03)
    for x in(-.85,.85): box('lb',(.14,Dp+.09,.23),(x,-Dp/2,.1),M.dark,hg,.015)
    for i,x in enumerate((-.68,.68)):
        box('lk',(.5,.09,.56),(x,-Dp/2-.045,.56),M.dark,R,.03); lathe('esc',[(0,.05),(.05,.05),(.05,.035),(.15,.035),(.165,.02),(.165,0)],M.chrome,(x,-Dp/2-.09,.56),64,R,'y'); box('slot',(.03,.012,.13),(x,-Dp/2-.142,.545),M.black,R,0)
        for u in(-.2,.2):
            for v in(-.22,.22): lathe('rv',[(0,.02),(.014,.017),(.022,.006),(.023,0)],M.steel,(x+u,-Dp/2-.09,.56+v),20,R,'y')
        on=(lamp or (None,None))[i]
        if on: box('lp',(.3,.02,.028),(x,-Dp/2-.095,.8),on,R,.004)
        if keys[i]: k=key((x,-Dp/2-.5,.56),(0,math.radians(90-turn if i==0 else 90+turn),0),.8,keys[i],R)
    if coins: pile(coins,(0,0,.74),.52,.13,3,R); pile(coins,(-.6,0,.74),.48,.13,4,R); pile(coins,(.6,0,.74),.48,.13,5,R)
    return R
def gate(o=0,heavy=False,warm=1):
    """얼어붙은 큰 문. 앞은 -y, 두 짝이 좌우로 열린다. o: 열린 정도 0~1"""
    f=M.fheavy if heavy else M.fsteel; W,H=2.7,6.2
    for sx in(-1,1):
        P=empty((sx*o*2.35,.35,0)); box('leaf',(W,.5,H),(sx*W/2,0,H/2),f,P,.04)
        for i,(z,h) in enumerate(((.85,1.2),(2.5,1.5),(4.2,1.3),(5.5,.8))): box('pn',(W-.55,.14,h),(sx*(W/2+.05),-.27,z),f if i%2 else M.fdark,P,.05)
        for i in range(9): lathe('rv',[(0,.07),(.03,.065),(.055,.03),(.06,0)],M.steel,(sx*.14,-.25,.4+i*.67),16,P,'y')
        for z in(1.65,3.4): 
            b=box('bar',(W-.2,.2,.17),(sx*W/2,-.36,z),M.fdark,P,.03)
        lathe('lockp',[(0,.1),(.12,.1),(.12,.06),(.33,.06),(.36,.03),(.36,0)],M.chrome,(sx*.62,-.42,2.5),64,P,'y'); box('kh',(.05,.02,.22),(sx*.62,-.53,2.45),M.black,P,0); box('lp',(.5,.03,.05),(sx*.62,-.44,3.0),M.glow if o>.02 else M.cold,P,.01)
    for sx in(-1,1):
        box('jamb',(1.6,1.6,7.6),(sx*3.5,.2,3.8),M.fdark,None,.08); box('jt',(.2,.3,6.4),(sx*2.68,-.6,3.2),f,None,.03)
        for z in(1.2,2.9,4.6): box('jb',(1.7,.25,.2),(sx*3.5,-.7,z),f,None,.03)
        box('wall',(14,1.2,12),(sx*11.2,.6,6),M.wall,None,.05)
        for i in range(4): box('pil',(.9,.9,12),(sx*(5.6+i*2.7),-.3,6),M.wall,None,.08)
    box('lin',(9,1.7,1.5),(0,.2,6.95),M.fdark,None,.08); box('lin2',(5.6,.3,.2),(0,-.66,6.35),f,None,.03); box('up',(30,1.2,6),(0,.6,10.7),M.wall,None,.05)
    if o>0.004:
        area((0,7,3.4),(0,-4,1.6),5.2*min(1,o+.1)+.3,2300*warm*min(1,.4+o*.6),(1,.66,.36),6); e=box('sky',(26,.1,16),(0,13,6),None,None,0); e.data.materials.append(mat('sk',(0,0,0),0,1,emit=(1,.62,.32),estr=.8*warm))
def icicles(x0,x1,y,z,n,seed=1,L=.7):
    q=random.Random(seed)
    for i in range(n):
        l=L*q.uniform(.25,1); r=.018+.05*l; lathe('ic',[(0,-l),(r*.25,-l*.6),(r*.6,-l*.25),(r,0),(0,.02)],M.ice,(q.uniform(x0,x1),y+q.uniform(-.06,.06),z),12)
def ground(z=0):
    lathe('fl',[(0,z),(40,z)],M.floor,seg=64)
def drift(at,r,h,seed=1):
    q=random.Random(seed); n=36; v=[(0,0,h)];f=[]
    ph=[q.random()*6 for _ in range(4)]
    for k in range(1,9):
        for i in range(n):
            a=6.283*i/n; rr=r*k/8*(1+.18*math.sin(a*2+ph[0])+.12*math.sin(a*3+ph[1])); v.append((rr*math.cos(a),rr*.55*math.sin(a),h*(math.cos(k/8*math.pi)*.5+.5)-.01*(k==8)))
    for i in range(n): f.append((0,1+i,1+(i+1)%n))
    for k in range(7):
        for i in range(n): a=1+k*n+i;b=1+k*n+(i+1)%n; f.append((a,a+n,b+n,b))
    o=obj('dr',v,f,M.snow,None,True); o.location=at; return o
