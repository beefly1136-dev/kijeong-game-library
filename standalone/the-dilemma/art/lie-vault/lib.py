"""거짓말 금고 이미지 제작 코드. 모든 물체를 코드로 만들고 Cycles로 렌더링한다."""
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
def mats():
    M.steel=mat('steel',(.27,.32,.37),1,.32,.14,9,.05); M.dark=mat('dark',(.035,.042,.05),1,.38,.14,7,.08); M.black=mat('black',(.008,.01,.013),0,.24,.1,5,0,.6)
    M.chrome=mat('chrome',(.55,.62,.68),1,.16,.06,12); M.stone=mat('stone',(.022,.026,.032),0,.5,.25,3,.5); M.wet=mat('wet',(.01,.013,.017),0,.2,.16,1.3,.12)
    M.bone=mat('bone',(.62,.68,.72),0,.32,.06,8,0,.5); M.ice=mat('ice',(.55,.85,1),0,.02,trans=1,ior=2.1); M.glow=mat('glow',(0,0,0),0,.5,emit=(.45,.8,1),estr=9)
    M.red=mat('red',(.25,.008,.012),0,.3,.08,8,0,.6); M.inner=mat('inner',(.02,.03,.04),0,.7)
def pawn(loc,m,s=1,rot=0):
    p=spline([(.0,0),(.33,0),(.36,.05),(.34,.11),(.27,.17),(.2,.32),(.145,.55),(.125,.72),(.13,.8),(.2,.84),(.2,.88),(.11,.92)],8)
    o=lathe('pawn',[(0,0)]+p[1:],m,loc,80); o.scale=(s,)*3
    h=[(.235*math.sin(math.pi*i/40),1.1-.235*math.cos(math.pi*i/40)) for i in range(41)]; k=lathe('head',h,m,(0,0,0),64,o); return o
def gem(loc,r=.14,rot=0,tilt=0,m=None):
    n=8; v=[(0,0,-r*.95)]; 
    for i in range(n): a=2*math.pi*i/n; v.append((r*math.cos(a),r*math.sin(a),0))
    for i in range(n): a=2*math.pi*i/n; v.append((r*math.cos(a),r*math.sin(a),r*.07))
    for i in range(n): a=2*math.pi*(i+.5)/n; v.append((r*.62*math.cos(a),r*.62*math.sin(a),r*.38))
    f=[]
    for i in range(n):
        j=(i+1)%n; f+=[(0,1+j,1+i),(1+i,1+j,9+j,9+i),(9+i,9+j,17+i),(9+j,17+j,17+i)]
    f.append(tuple(17+i for i in range(n)))
    o=obj('gem',v,f,m or M.ice); o.location=loc; o.rotation_euler=(tilt,0,rot); return o
def safe(loc=(0,0,0),s=1,opened=0,rot=0,gems=0,light=True,seed=1):
    """앞면이 -y를 보는 금고. opened는 문이 열린 각도(도)."""
    R=empty(loc); R.rotation_euler=(0,0,rot); R.scale=(s,)*3; T=.1
    for sz,lc in [((1.2,1.1,T),(0,0,.05+.06)),((1.2,1.1,T),(0,0,1.25)),((T,1.1,1.1),(-.55,0,.68)),((T,1.1,1.1),(.55,0,.68)),((1.1,T,1.1),(0,.5,.68))]: box('b',sz,lc,M.dark,R,.025)
    for x in(-.45,.45):
        for y in(-.4,.4): lathe('foot',[(0,0),(.08,0),(.08,.08),(0,.08)],M.steel,(x,y,0),32,R)
    for sz,lc in [((1.06,.04,.05),(0,-.53,.185)),((1.06,.04,.05),(0,-.53,1.175)),((.05,.04,1.0),(-.5,-.53,.68)),((.05,.04,1.0),(.5,-.53,.68))]: box('t',sz,lc,M.chrome,R,.01)
    if opened or gems:
        box('shelf',(.98,.9,.02),(0,0,.19),M.inner,R,0)
        if light:
            for x in(-.485,.485): box('led',(.012,.8,.014),(x,-.02,1.17),M.glow,R,0)
    H=empty((-.5,-.58,.68),R); H.rotation_euler=(0,0,math.radians(-opened))
    dr=box('door',(1.0,.1,.98),(.5,0,0),M.dark,H,.025); box('plate',(.86,.04,.84),(.5,-.055,0),M.steel,H,.02); box('in',(.84,.05,.82),(.5,.06,0),M.dark,H,.02)
    for x in(.13,.87):
        for z in(-.36,.36): lathe('riv',[(0,.024),(.016,.02),(.024,.008),(.025,0)],M.chrome,(x,-.075,z),24,H,'y')
    lathe('ring',[(.29,0),(.29,.03),(.27,.05),(.235,.05),(.225,.03),(.225,0)],M.chrome,(.5,-.075,0),96,H,'y'); lathe('rin2',[(0,.012),(.225,.012)],M.black,(.5,-.075,0),64,H,'y')
    W=empty((.5,-.09,0),H); W.rotation_euler=(0,math.radians(-22-opened*1.3),0)
    lathe('hub',[(0,.11),(.04,.11),(.06,.09),(.065,0)],M.chrome,(0,0,0),48,W,'y')
    for i in range(3):
        a=i*2*math.pi/3; A=empty((0,-.05,0),W); A.rotation_euler=(0,a,0); b=lathe('arm',[(0,0),(.016,0),(.014,.17),(0,.17)],M.chrome,(0,0,0),24,A)
        k=[(.03*math.sin(math.pi*j/16),.185-.03*math.cos(math.pi*j/16)) for j in range(17)]; lathe('knob',k,M.chrome,(0,0,0),24,A)
    for i in range(24):
        a=2*math.pi*i/24; t=box('tick',(.006,.006,.03 if i%6 else .05),(.5+.2*math.sin(a),-.09,.2*math.cos(a)),M.chrome,H,0); t.rotation_euler=(0,a,0)
    for z in(-.36,.36): lathe('hinge',[(0,-.09),(.035,-.09),(.035,.09),(0,.09)],M.chrome,(-.03,-.05,z),32,H)
    rnd=random.Random(seed); 
    for i in range(gems):
        c=i%3; r=(i//3)%3; g=gem((-.27+c*.27+rnd.uniform(-.05,.05),-.3+r*.27+rnd.uniform(-.04,.04),.29),.115,rnd.random()*3,rnd.random()*.7-.35); g.parent=R
    return R,H
def coin(loc,r=.2,h=.045,m=None,rot=(0,0,0)):
    R=empty(loc); R.rotation_euler=rot; m=m or M.steel
    lathe('c',[(0,0),(r,0),(r,h),(r*.86,h),(r*.83,h*.8),(r*.4,h*.8),(r*.37,h),(r*.2,h),(r*.17,h*.7),(0,h*.7)],m,(0,0,0),96,R,bv=.004)
    for i in range(36):
        a=2*math.pi*i/36; b=box('rd',(.008,.01,h*.8),(r*math.cos(a),r*math.sin(a),h/2),m,R,0); b.rotation_euler=(0,0,a)
    return R
