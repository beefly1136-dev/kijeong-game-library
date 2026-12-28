"""한계 수심 이미지 제작 코드. 모든 물체를 코드로 만들고 Cycles로 렌더링한다."""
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
def coin(loc,r=.2,h=.045,m=None,rot=(0,0,0),parent=None):
    R=empty(loc,parent); R.rotation_euler=rot; m=m or M.brass
    lathe('c',[(0,0),(r,0),(r,h),(r*.86,h),(r*.83,h*.8),(0,h*.8)],m,(0,0,0),64,R,bv=.004); box('kh',(r*.16,r*.5,.01),(0,-r*.12,h*.82),m,R,.003); lathe('kh2',[(0,h*.8),(r*.17,h*.8),(r*.17,h*.95),(0,h*.95)],m,(0,r*.22,0),32,R); return R
def pile(n,at,rad,r=.12,seed=1,parent=None):
    q=random.Random(seed)
    for i in range(n):
        a=q.random()*6.28; d=rad*math.sqrt(q.random()); z=(1-(d/rad)**2)*n*.0028*q.random(); coin((at[0]+d*math.cos(a),at[1]+d*math.sin(a),at[2]+z),r,.03,rot=(q.uniform(-.5,.5)*(z>.02),q.uniform(-.5,.5)*(z>.02),q.random()*6),parent=parent)

# ---------- 심해 ----------
from mathutils import noise as NZ
def rock_mat():
    m=mat('rock',(.05,.07,.075),0,.62,.2,3,.9); n=m.node_tree.nodes; l=m.node_tree.links; p=n['Principled BSDF']
    g=n.new('ShaderNodeNewGeometry'); t=n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=1.7; t.inputs['Detail'].default_value=10; l.new(g.outputs['Position'],t.inputs['Vector'])
    r=n.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.35; r.color_ramp.elements[0].color=(.02,.032,.036,1); r.color_ramp.elements[1].position=.72; r.color_ramp.elements[1].color=(.15,.17,.15,1); l.new(t.outputs[0],r.inputs[0]); l.new(r.outputs[0],p.inputs['Base Color']); return m
def rnd3(p,s,sd): return NZ.multi_fractal(Vector((p[0]*s+sd,p[1]*s,p[2]*s)),.9,2.1,7,noise_basis='PERLIN_ORIGINAL')
def rock(nx,nz,fn,m):
    """fn(u,v)->(점, 바깥 방향)으로 만든 격자면을 울퉁불퉁하게 깎는다"""
    v=[];f=[]
    for j in range(nz):
        for i in range(nx):
            p,d=fn(i/(nx-1),j/(nz-1)); p=Vector(p); k=rnd3(p,.32,3)*.9+abs(NZ.noise(Vector((p.x*.9,p.y*.9,p.z*1.9))))*.55+NZ.noise(p*3.1)*.12; v.append(p+Vector(d)*k)
    for j in range(nz-1):
        for i in range(nx-1): a=j*nx+i; f.append((a,a+1,a+nx+1,a+nx))
    return obj('rock',v,f,m,None,True)
def seabed(m,z=0,seed=0):
    return rock(170,120,lambda u,v:((-13+26*u,-6+22*v,z-.35),(0,0,.42)),m)
def rivets(n,r,z,m,R,size=.035,a0=0):
    for i in range(n):
        a=a0+2*math.pi*i/n; o=lathe('rv',[(0,size*.8),(size*.6,size*.65),(size,size*.15),(size,0)],m,(r*math.cos(a),r*math.sin(a),z),12,R); o.modifiers.clear(); o.rotation_euler=Vector((math.cos(a),math.sin(a),0)).to_track_quat('Z','Y').to_euler()
def port(R,at,ang,r,lit,people=0,cracked=False):
    """둥근 창. ang: 바깥을 향한 방향(도, -90이 앞)"""
    a=math.radians(ang); e=empty(at,R); e.rotation_euler=(0,0,a+math.pi/2)
    lathe('rim',[(r,.16),(r*1.02,.2),(r*1.24,.2),(r*1.3,.12),(r*1.3,-.2),(r,-.2)],M.trim,(0,0,0),72,e,'y')
    g=lathe('gl',[(0,.03),(r,.03)],M.lit if lit==1 else M.redlit if lit==2 else M.black,(0,0,0),48,e,'y')
    for i in range(12):
        t=2*math.pi*i/12; o=lathe('bt',[(0,.045),(.022,.04),(.032,.02),(.032,0)],M.steel,(r*1.14*math.cos(t),-.2,r*1.14*math.sin(t)),10,e,'y'); o.modifiers.clear()
    for i in range(people):
        x=(i-(people-1)/2)*r*.62; h=r*(.18+.13*((i*7)%3)); c=cap((x,-.06,-r*.75),(x,-.06,-r*.28+h),r*.2,r*.17,M.black,e,16); c.scale=(1,.25,1); d=cap((x,-.06,h-r*.02),(x,-.06,h+r*.08),r*.14,r*.14,M.black,e,16); d.scale=(1,.3,1)
    if cracked:
        q=random.Random(4)
        for i in range(11):
            t=q.random()*6.28; u=r*q.uniform(.5,1); b=box('ck',(u,.012,.014),(math.cos(t)*u/2,-.05,math.sin(t)*u/2),M.white,e,0); b.rotation_euler=(0,-t,0)
def deepmats():
    mats(); M.rock=rock_mat(); M.bub=mat('bub',(.6,.85,.9),0,.1,emit=(.5,.8,.9),estr=.25); M.hull=mat('hull',(.2,.25,.245),.85,.42,.2,5,.12); M.trim=mat('trim',(.42,.27,.1),1,.34,.16,9,.1); M.stripe=mat('stripe',(.5,.16,.02),.1,.5,.2,8,.12); M.white=mat('white',(0,0,0),0,.5,emit=(.8,.95,1),estr=1.5)
    M.lit=mat('lit',(0,0,0),0,.4,emit=(1,.5,.15),estr=2.1); M.redlit=mat('redlit',(0,0,0),0,.4,emit=(1,.05,.02),estr=1.3); M.lamp=mat('lamp',(0,0,0),0,.4,emit=(.75,.95,1),estr=26)
def bell(loc=(0,0,0),s=1,lit=1,crush=0,cable=True,rot=0,people=3,lamps=True):
    """잠수정. 높이 약 4.4, 앞은 -y. crush: 찌그러진 정도"""
    R=empty(loc); R.scale=(s,)*3; R.rotation_euler=(0,0,rot)
    pr=spline([(0,1.95),(.55,1.9),(1.1,1.62),(1.45,1.1),(1.58,.4),(1.58,-.35),(1.45,-.95),(1.1,-1.4),(.6,-1.62),(0,-1.66)],10); h=lathe('hull',pr,M.hull,(0,0,0),128,R); h.modifiers.clear()
    if crush:
        for v in h.data.vertices:
            p=v.co.copy(); n=NZ.noise(p*1.1+Vector((5,2,1))); d=abs(n)*1.5*crush+abs(NZ.noise(p*2.7))*.35*crush; q=Vector((p.x,p.y,0)); v.co=p-q*min(.62,d*.75); v.co.z-=.35*crush*(p.z+1.6)*.35+.1*n*crush
        h.data.update()
    k=1-.2*crush
    for z,r in((.98,1.5),(-.82,1.49)):
        o=lathe('band',[(r-.1,-.1),(r+.07,-.1),(r+.1,-.06),(r+.1,.06),(r+.07,.1),(r-.1,.1)],M.trim,(0,0,z),96,R); crush or rivets(36,r+.1,z,M.steel,R,.036)
        if crush: o.rotation_euler=(.13*crush,.09*crush,0); o.scale=(k,k*.94,1)
    if not crush: 
        for i in (0,1,2,3,4,5,9): b=box('st',(.03,.1,1.5),(1.6*math.cos(i*.628+.31),1.6*math.sin(i*.628+.31),.05),M.hull,R,.01); b.rotation_euler=(0,0,i*.628+.31)
    port(R,(0,-1.52-.06*crush,.08),-90,.62,lit,people,bool(crush))
    for a in(-155,-25): port(R,(1.52*k*math.cos(math.radians(a)),1.52*k*math.sin(math.radians(a)),.08),a,.34,lit if not crush else 0,1)
    zh=-.42*crush
    lathe('hatch',[(0,.34),(.5,.34),(.56,.28),(.56,.02),(.68,0),(.68,-.16),(0,-.16)],M.hull,(0,0,1.98+zh),64,R); rivets(14,.6,2.0+zh,M.steel,R,.03)
    lathe('ring',[(.2+.05*math.cos(i*math.pi/6),.05*math.sin(i*math.pi/6)) for i in range(13)],M.trim,(0,0,2.55+zh),40,R,'y')
    for i in range(4):
        a=math.radians(45+90*i); x,y=1.25*math.cos(a),1.25*math.sin(a); cap((x*.92,y*.92,-1.1),(x*1.15,y*1.15,-2.15),.06,.06,M.trim,R); lathe('foot',[(0,.1),(.2,.1),(.24,.05),(.24,0),(0,0)],M.hull,(x*1.15,y*1.15,-2.25),32,R)
    lathe('skid',[(1.42+.05*math.cos(i*math.pi/6),.05*math.sin(i*math.pi/6)) for i in range(13)],M.trim,(0,0,-1.85),96,R)
    for sx in(-1,1):                                                     # 산소통과 앞등
        cap((sx*1.78,.12,-.75),(sx*1.78,.12,.62),.24,.24,M.stripe,R,32); 
        for z in(-.5,.4): lathe('cl',[(.25,-.05),(.29,-.05),(.29,.05),(.25,.05)],M.trim,(sx*1.78,.12,z),40,R)
        cap((sx*1.0,-1.05,1.25),(sx*1.12,-1.5,1.5),.04,.04,M.trim,R); lathe('hd',[(.17,.18),(.2,.16),(.18,-.12),(.08,-.22),(0,-.22)],M.hull,(sx*1.12,-1.58,1.5),40,R,'y'); lathe('lm',[(0,.15),(.165,.15)],M.lamp if lamps else M.black,(sx*1.12,-1.58,1.5),32,R,'y')
    if cable: cap((0,.0,2.6),(0,0,16),.035,.035,M.dark,R,10); cap((.5,.2,2.2),(.62,.2,16),.022,.022,M.stripe,R,8)
    return R
def pod(loc=(0,0,0),s=1,rot=0):
    """한 사람이 타고 올라가는 탈출 캡슐. 높이 약 2"""
    R=empty(loc); R.scale=(s,)*3; R.rotation_euler=(0,0,rot)
    pr=spline([(0,1.02),(.3,.97),(.55,.75),(.64,.4),(.64,-.3),(.55,-.62),(.3,-.8),(0,-.84)],8); lathe('p',pr,M.stripe,(0,0,0),80,R).modifiers.clear()
    for z in(.56,-.45): lathe('pb',[(.5,-.05),(.66,-.05),(.68,0),(.66,.05),(.5,.05)],M.trim,(0,0,z),72,R); rivets(18,.66,z,M.steel,R,.024)
    port(R,(0,-.6,.05),-90,.34,1,1); lathe('ft',[(.42,.16),(.5,.1),(.5,-.1),(.4,-.14),(.4,.1)],M.hull,(0,0,-.88),48,R); lathe('tl',[(0,.12),(.1,.1),(.13,0),(0,0)],M.lamp,(0,0,1.02),24,R); return R
def bubbles(n,c,sp,seed=1,r=(.015,.07)):
    q=random.Random(seed)
    for i in range(n):
        o=lathe('bu',[(0,-1)]+[(math.sin(t*math.pi/10),-math.cos(t*math.pi/10)) for t in range(1,10)]+[(0,1)],M.bub,(c[0]+q.gauss(0,sp[0]),c[1]+q.gauss(0,sp[1]),c[2]+q.uniform(0,sp[2])),16); o.modifiers.clear(); z=q.uniform(*r)*q.uniform(.4,1); o.scale=(z,z,z*.85)
def weed(at,h,seed=0):
    q=random.Random(seed)
    for i in range(7):
        a=q.random()*6.28; x,y=at[0]+q.gauss(0,.18),at[1]+q.gauss(0,.18); p=Vector((x,y,at[2])); L=h*q.uniform(.5,1)
        for j in range(7): n=p+Vector((math.cos(a+j*.7)*.07,math.sin(a+j*.7)*.07,L/7)); cap(p,n,.03*(1-j/8)+.004,.03*(1-(j+1)/8)+.004,M.kelp,None,8); p=n
