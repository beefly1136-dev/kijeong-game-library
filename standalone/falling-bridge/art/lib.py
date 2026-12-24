"""무너지는 다리 이미지 제작 코드. 모든 물체를 코드로 만들고 Cycles로 렌더링한다."""
import bpy, math, random, sys, os
from mathutils import Vector, noise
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
def empty(loc=(0,0,0),parent=None):
    o=D.objects.new('e',None); bpy.context.collection.objects.link(o); o.location=loc
    if parent:o.parent=parent
    return o
def render(path):
    s=bpy.context.scene; s.render.filepath=path; s.render.image_settings.file_format='PNG'; s.render.image_settings.color_mode='RGBA' if s.render.film_transparent else 'RGB'; bpy.ops.render.render(write_still=True)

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

class M: pass
def mats():
    M.rock=rockmat('rock',(.030,.032,.037),(.135,.14,.15)); M.block=rockmat('block',(.07,.073,.08),(.2,.205,.215),2.2)
    M.iron=mat('iron',(.10,.105,.115),.9,.5,.2,5,.25); M.dark=mat('dark',(.02,.021,.024),.7,.55,.15,8,.2)
    M.wood=woodmat('wood',(.055,.045,.038),(.17,.145,.125)); M.plank=woodmat('plank',(.05,.043,.038),(.2,.175,.155)); M.rope=mat('rope',(.21,.19,.165),0,.95,0,60,1)
    M.coat=mat('coat',(.035,.037,.043),0,.8,0,14,.35); M.coat2=mat('coat2',(.62,.56,.03),0,.7,0,14,.35); M.coat3=mat('coat3',(.13,.135,.15),0,.8,0,14,.35); M.pack=mat('pack',(.012,.012,.014),0,.7,0,20,.3)
    M.black=mat('black',(.004,.004,.005),0,.6); M.lamp=mat('lamp',(0,0,0),0,.5,emit=(1,.93,.28),estr=26); M.coin=mat('coin',(.85,.87,.92),1,.3,.05,10,.02)
def rockmat(name,a,b,scale=.55):
    """층이 진 어두운 바위"""
    m=mat(name,a,0,.72); n=m.node_tree.nodes; l=m.node_tree.links; p=n['Principled BSDF']; g=n.new('ShaderNodeNewGeometry')
    mp=n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(1,1,3.2); l.new(g.outputs['Position'],mp.inputs[0])
    t=n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=scale; t.inputs['Detail'].default_value=14; t.inputs['Roughness'].default_value=.68; l.new(mp.outputs[0],t.inputs['Vector'])
    c=n.new('ShaderNodeValToRGB'); c.color_ramp.elements[0].position=.36; c.color_ramp.elements[0].color=(*a,1); c.color_ramp.elements[1].position=.66; c.color_ramp.elements[1].color=(*b,1); l.new(t.outputs[0],c.inputs[0]); l.new(c.outputs[0],p.inputs['Base Color'])
    r=n.new('ShaderNodeMapRange'); r.inputs['From Min'].default_value=.35; r.inputs['From Max'].default_value=.65; r.inputs['To Min'].default_value=.38; r.inputs['To Max'].default_value=.85; l.new(t.outputs[0],r.inputs[0]); l.new(r.outputs[0],p.inputs['Roughness'])
    f=n.new('ShaderNodeTexNoise'); f.inputs['Scale'].default_value=scale*7; f.inputs['Detail'].default_value=12; f.inputs['Roughness'].default_value=.7; l.new(mp.outputs[0],f.inputs['Vector'])
    k=n.new('ShaderNodeBump'); k.inputs['Strength'].default_value=.9; k.inputs['Distance'].default_value=.05; l.new(f.outputs[0],k.inputs['Height']); l.new(k.outputs[0],p.inputs['Normal']); return m
def woodmat(name,a,b):
    m=mat(name,a,0,.8); n=m.node_tree.nodes; l=m.node_tree.links; p=n['Principled BSDF']; tc=n.new('ShaderNodeTexCoord'); oi=n.new('ShaderNodeObjectInfo')
    mp=n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(2,2,2); l.new(tc.outputs['Object'],mp.inputs[0]); l.new(oi.outputs['Random'],mp.inputs['Location'])
    t=n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=3; t.inputs['Detail'].default_value=12; t.inputs['Roughness'].default_value=.75; t.inputs['Distortion'].default_value=1.2; l.new(mp.outputs[0],t.inputs['Vector'])
    c=n.new('ShaderNodeValToRGB'); c.color_ramp.elements[0].position=.35; c.color_ramp.elements[0].color=(*a,1); c.color_ramp.elements[1].position=.68; c.color_ramp.elements[1].color=(*b,1); l.new(t.outputs[0],c.inputs[0]); l.new(c.outputs[0],p.inputs['Base Color'])
    k=n.new('ShaderNodeBump'); k.inputs['Strength'].default_value=.6; k.inputs['Distance'].default_value=.02; l.new(t.outputs[0],k.inputs['Height']); l.new(k.outputs[0],p.inputs['Normal']); return m
def haze(density,lo,hi,size=160,color=(.86,.9,1),y=0):
    """lo부터 hi 높이까지 깔리는 안개"""
    o=box('haze',(size,size,hi-lo),(0,y,(hi+lo)/2),None,bv=0); m=D.materials.new('haze'); m.use_nodes=True; n=m.node_tree.nodes; n.clear(); v=n.new('ShaderNodeVolumeScatter'); v.inputs['Density'].default_value=density; v.inputs['Color'].default_value=(*color,1); v.inputs['Anisotropy'].default_value=.25; q=n.new('ShaderNodeOutputMaterial'); m.node_tree.links.new(v.outputs[0],q.inputs['Volume']); o.data.materials.append(m); return o
def crag(p,seed=0):
    """바위 표면의 굴곡: 큰 덩어리, 세로로 갈라진 틈, 가로로 층진 턱"""
    q=Vector((p[0]+seed*13.7,p[1]-seed*7.1,p[2]))
    big=noise.fractal(q*.16,1,2,4)*1.9; col=noise.noise(Vector((q.x*.75,q.y*.75,q.z*.09+4)))*1.05; s=q.z*.95+noise.noise(q*.23)*2.4; led=(s-math.floor(s))*.8; fine=noise.fractal(q*1.5,.8,2.1,6)*.34
    return big+col+led+fine
def cliff(x0,x1,edge,back,H,z=0,seed=0,step=.22,face=-1,axis='y',top=.16,ridge=0):
    """평평한 윗면과 깎아지른 앞면. face=-1이면 앞면이 -y(또는 -x)를 본다"""
    U=int((x1-x0)/step); path=[]; d=abs(back-edge); nb=int(d/(step*1.4)); nh=int(H/step)
    for i in range(nb+1): path.append((back+(edge-back)*i/nb,0,'t'))
    for i in range(1,nh+1): path.append((edge,-i*step,'f'))
    v=[];f=[];n=len(path)
    for i in range(U+1):
        x=x0+(x1-x0)*i/U; wob=noise.fractal(Vector((x*.3+seed*5,seed,0)),1,2,4)*.5
        zz=z+ridge*(noise.fractal(Vector((x*.11+seed*3.3,seed,1)),.9,2.1,6)+.55*abs(noise.noise(Vector((x*.33+seed,2,seed))))) if ridge else z
        for y,h,k in path:
            if k=='t':
                e=1-min(1,abs(y-edge)/1.2); q=(x,y+face*wob*e,zz+noise.fractal(Vector((x*.5+seed,y*.5,3)),1,2,5)*top-e*e*.12)
            else: q=(x,edge+face*(wob+crag((x,edge,h),seed)*min(1,-h/1.1)),zz+h-.12)
            v.append(q if axis=='y' else (q[1],q[0],q[2]))
    for i in range(U):
        for j in range(n-1): f.append((i*n+j,(i+1)*n+j,(i+1)*n+j+1,i*n+j+1))
    return obj('cliff',v,f,M.rock,None,True)
def stones(n,area_,z=0,seed=1,lo=.05,hi=.3):
    q=random.Random(seed)
    for i in range(n):
        x=q.uniform(area_[0],area_[1]); y=q.uniform(area_[2],area_[3]); r=lo+(hi-lo)*q.random()**3; bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3,radius=r,location=(x,y,z+r*.25)); o=bpy.context.object; o.scale=(1,q.uniform(.6,1),q.uniform(.45,.8)); o.rotation_euler=(0,0,q.random()*6)
        for w in o.data.vertices: w.co*=1+noise.noise(w.co*(2/r)*.5+Vector((i,0,0)))*.45
        o.data.materials.append(M.rock); o.data.polygons.foreach_set('use_smooth',[False]*len(o.data.polygons))

def person(loc=(0,0,0),rot=0,m=None,s=1,arm=0,step=.1,lean=0,pack=True,swing=None):
    """배낭을 멘 사람. 키 약 1.75, 앞은 -y. swing: 두 팔을 앞뒤로 흔드는 각도"""
    m=m or M.coat; b=[]; lg=[]
    for sx in(-1,1):
        k=sx*step; foot=Vector((sx*.1,-k,.06+max(0,-k)*.18)); hip=Vector((sx*.09,0,.88)); kn=(foot+hip)/2+Vector((0,-.05-abs(k)*.1,.03)); lg.append(cap(foot+Vector((0,.02,.04)),kn,.07,.085,m)); lg.append(cap(kn,hip,.085,.12,m)); lg.append(cap(foot+Vector((0,-.12,-.005)),foot+Vector((0,.05,.0)),.055,.062,m))
    def tor(z0,z1,r0,r1,y0):
        o=lathe('sk',[(0,z0),(r0-.03,z0),(r0,z0+.03),(r1,z1),(0,z1)],m,(0,0,0),28); o.modifiers.clear(); o.scale=(1.1,.8,1); o.location=(0,y0,0); return o
    b.append(tor(.78,1.14,.235,.21,0)); b.append(cap((0,-lean*.4,1.05),(0,-lean*.6,1.28),.205,.2,m,seg=28)); b.append(cap((-.13,-lean*.6,1.32),(.13,-lean*.6,1.32),.13,.13,m,seg=28))
    b.append(cap((0,-lean*.8,1.4),(0,-lean*.9,1.5),.14,.13,m)); b.append(cap((0,-lean+.02,1.585),(0,-lean+.04,1.67),.145,.125,m,seg=28)); b.append(cap((0,-lean+.1,1.5),(0,-lean+.09,1.6),.11,.095,m,seg=24)); ends=[]
    for sx in(-1,1):
        a=math.radians((sx*swing) if swing is not None else (arm if sx==1 else 6)); sh=Vector((sx*.23,-lean*.6,1.34)); e=sh+Vector((sx*.05,-math.sin(a*.7)*.29,-math.cos(a*.7)*.29)); w=e+Vector((-sx*.02,-math.sin(a+.25)*.27,-math.cos(a+.25)*.27)); b.append(cap(sh,e,.085,.072,m)); b.append(cap(e,w,.072,.058,m)); g=w+(w-e).normalized()*.05; b.append(cap(w,g,.05,.052,m)); ends.append(g)
    R=empty(loc); R.rotation_euler=(0,0,rot); R.scale=(s,)*3; fuse(b,m).parent=R; fuse(lg,M.pack if m is not M.pack else M.coat).parent=R
    cap((0,-lean-.045,1.58),(0,-lean-.045,1.63),.088,.086,M.black,R)
    if pack:
        q=box('pk',(.36,.2,.5),(0,.29-lean*.4,1.17),M.pack,R,.07); q.rotation_euler=(-lean*.6,0,0); box('pk2',(.27,.09,.22),(0,.42-lean*.4,1.08),M.pack,R,.04); r=cap((-.2,.29,1.47),(.2,.29,1.47),.075,.075,M.coat3,R)
    return R

# ---------- 다리: x축으로 놓인다. 길이 L, 바닥 윗면은 z=0. at으로 옮기고 돌린다 ----------
def group(before,at,rot,s=1):
    R=empty(at); R.rotation_euler=(0,0,rot); R.scale=(s,)*3
    for o in list(D.objects):
        if o not in before and o is not R and o.parent is None: o.parent=R
    return R
def lampat(x,y,z,power=0):
    lathe('lm',[(0,0),(.055,0),(.055,.13),(0,.13)],M.lamp,(x,y,z),16); lathe('lt',[(0,0),(.085,0),(.05,.06),(0,.07)],M.dark,(x,y,z+.13),16)
    if power: l=D.lights.new('lp','POINT'); l.energy=power; l.color=(1,.9,.35); l.shadow_soft_size=.08; o=D.objects.new('lp',l); bpy.context.collection.objects.link(o); o.location=(x,y-.05,z+.07)
def stone(L=16,W=2,lamps=0,seed=1):
    q=random.Random(seed); n=3; span=L/n; bh=.29; rows=8
    def low(x): u=((x+L/2)%span)/span*2-1; return -.62-1.75*(1-math.sqrt(max(0,1-(u/.86)**2))) if abs(u)<.86 else -9
    for r in range(rows):
        x=-L/2-(r%2)*.3
        while x<L/2:
            w=q.uniform(.46,.74); z=-.16-(r+.5)*bh; cx=x+w/2
            if z-bh*.3>low(cx) : box('b',(w-.025,W+q.uniform(-.06,.05),bh-.02),(cx,0,z),M.block,None,.03)
            x+=w
    for i in range(n):
        for k in range(15):
            a=math.pi*(k+.5)/15; c=(i+.5)*span-L/2; rx=span/2*.86+.12; o=box('v',(.3,W+.14,.46),(c+rx*math.cos(a),0,-2.37+1.87*math.sin(a)),M.block,None,.03); o.rotation_euler=(0,-math.atan2(math.sin(a)*rx,math.cos(a)*1.87)+math.pi/2,0)
    x=-L/2
    while x<L/2: w=q.uniform(.7,1.0); box('c',(w-.02,W+.22,.17),(x+w/2,0,-.08),M.block,None,.03); x+=w
    for i in range(lamps): x=-L/2+(i+.5)*L/lamps; box('po',(.2,.2,.62),(x,-W/2,.28),M.block,None,.03); lampat(x,-W/2,.6,14)
def iron(L=16,W=2,lamps=0,seed=1):
    box('dk',(L,W,.1),(0,0,-.05),M.dark,None,.01)
    for y in(-W/2,W/2):
        box('tc',(L,.12,.2),(0,y,-.16),M.iron,None,.02); box('bc',(L,.12,.18),(0,y,-1.35),M.iron,None,.02); n=int(L/1.6)
        for i in range(n+1): 
            x=-L/2+i*L/n; box('vt',(.12,.09,1.1),(x,y,-.76),M.iron,None,.015); box('gs',(.4,.03,.34),(x,y-.07 if y<0 else y+.07,-.3),M.dark,None,.01); box('gs',(.4,.03,.34),(x,y-.07 if y<0 else y+.07,-1.2),M.dark,None,.01)
            for u in(-.13,.13):
                for v in(-.36,-.24,-1.26,-1.14): lathe('rv',[(0,.022),(.016,.018),(.024,0)],M.iron,(x+u,y-(.085 if y<0 else -.085),v),10,None,'y')
        for i in range(n):
            x0=-L/2+i*L/n; x1=x0+L/n
            for s in(0,1): a=Vector((x0,y,-1.3 if s else -.2)); b=Vector((x1,y,-.2 if s else -1.3)); d=b-a; o=box('dg',(d.length,.05,.085),tuple((a+b)/2),M.iron,None,.01); o.rotation_euler=(0,-math.atan2(d.z,d.x),0)
    for i in range(int(L/.8)+1): x=-L/2+i*.8; cap((x,-W/2,0),(x,-W/2,.95),.022,.022,M.iron,seg=10)
    for z in(.5,.95): cap((-L/2,-W/2,z),(L/2,-W/2,z),.028,.028,M.iron,seg=12)
    for i in range(lamps): x=-L/2+(i+.5)*L/lamps; lampat(x,-W/2,.97,14)
def wood(L=16,W=1.7,lamps=0,seed=1):
    q=random.Random(seed); x=-L/2
    while x<L/2: w=q.uniform(.24,.34); o=box('p',(w-.03,W+q.uniform(-.1,.12),.075),(x+w/2,q.uniform(-.04,.04),-.04+q.uniform(-.012,.012)),M.plank,None,.012); o.rotation_euler=(0,q.uniform(-.02,.02),q.uniform(-.02,.02)); x+=w
    for y in(-W/2+.12,W/2-.12):
        box('bm',(L,.17,.24),(0,y,-.2),M.wood,None,.03); n=5
        for i in range(n):
            c=-L/2+(i+.5)*L/n; cap((c,y,-.3),(c,y,-2.3),.1,.12,M.wood,seg=12)
            for s in(-1,1): cap((c,y,-1.75),(c+s*L/n*.47,y,-.32),.075,.075,M.wood,seg=12)
            if i<n-1: cap((c,y,-1.75),(c+L/n,y,-1.75),.06,.06,M.wood,seg=12)
    for i in range(int(L/1.33)+1): x=-L/2+i*1.33; o=cap((x,-W/2,-.1),(x+q.uniform(-.04,.04),-W/2,.95+q.uniform(-.05,.06)),.05,.045,M.wood,seg=10)
    for i in range(int(L/1.33)): x=-L/2+i*1.33; cap((x,-W/2-.03,.88+q.uniform(-.04,.04)),(x+1.36,-W/2-.03,.88+q.uniform(-.04,.04)),.038,.034,M.wood,seg=10)
    for i in range(lamps): x=-L/2+(i+.5)*L/lamps; lampat(x,-W/2,.95,14)
SAG=.95
def sag(x,L=16): return -SAG*(1-(2*x/L)**2)
def ropebridge(L=16,W=1.2,lamps=0,seed=1,skip=.06):
    q=random.Random(seed); n=int(L/.27)
    for i in range(n):
        x=-L/2+(i+.5)*L/n
        if q.random()<skip: continue
        o=box('p',(.2,W+q.uniform(-.12,.1),.045),(x,q.uniform(-.03,.03),sag(x,L)-.03),M.plank,None,.01); o.rotation_euler=(q.uniform(-.05,.05),-math.atan(4*SAG*2*x/L/L)*1+q.uniform(-.06,.06),q.uniform(-.06,.06))
    K=48; P=[(-L/2+i*L/K) for i in range(K+1)]
    for y in(-W/2,W/2):
        for h,r in((-.07,.034),(.92,.03),(.5,.018)):
            for a,b in zip(P,P[1:]): cap((a,y,sag(a,L)+h),(b,y,sag(b,L)+h),r,r,M.rope,seg=8)
        for i in range(0,K+1,2): x=P[i]; cap((x,y,sag(x,L)-.07),(x,y,sag(x,L)+.92),.014,.014,M.rope,seg=6)
    for i in range(lamps): x=-L/2+(i+.5)*L/lamps; lampat(x,-W/2,sag(x,L)+.78,14)
KINDS=dict(stone=stone,iron=iron,wood=wood,rope=ropebridge)
def coin(loc,r=.2,h=.045,m=None,rot=(0,0,0),parent=None):
    R=empty(loc,parent); R.rotation_euler=rot; m=m or M.coin
    lathe('c',[(0,0),(r,0),(r,h),(r*.86,h),(r*.83,h*.8),(0,h*.8)],m,(0,0,0),64,R,bv=.004)
    for s in(-1,1): box('br',(r*.9,r*.1,.012),(0,s*r*.2,h*.82),m,R,.003)
    for x in(-.3,0,.3): box('br2',(r*.08,r*.4,.01),(x*r,0,h*.82),m,R,.003)
    return R
