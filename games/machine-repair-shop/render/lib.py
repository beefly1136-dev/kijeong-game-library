"""철컥! 만물 수리 타이쿤 그림 렌더링 공용 코드 (Blender bpy + SDF)"""
import bpy, math, os, sys
import numpy as np
from mathutils import Vector, Matrix
from skimage import measure
pi, tau = math.pi, math.tau
OUT = os.environ.get('OUT', '/tmp/render')
Q = float(os.environ.get('Q', 1))        # 1 = 최종, 0.5 = 확인용
RUST = 0.0

def lin(h):
    if not isinstance(h, str): return tuple(h) + (1,) if len(h) == 3 else h
    h = h.lstrip('#'); h = h if len(h) == 6 else ''.join(a * 2 for a in h); c = [int(h[i:i+2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c) + (1,)

# ── 장면 ──
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene; s.render.engine = 'CYCLES'; c = s.cycles
    c.use_denoising = True; c.use_adaptive_sampling = True; c.adaptive_threshold = .02
    c.max_bounces = 8; c.transparent_max_bounces = 12; c.caustics_reflective = False; c.caustics_refractive = False; c.sample_clamp_indirect = 4
    s.view_settings.view_transform = 'Khronos PBR Neutral'; s.render.use_persistent_data = True
    w = bpy.data.worlds.new('w'); s.world = w; env(w)
    return s

def env(w, strength=.8):
    """스튜디오 조명판이 있는 환경 이미지: 금속에 또렷한 반사를 만든다"""
    H, W = 256, 512; v, u = np.mgrid[0:H, 0:W]; el = v / H * 180 - 90; az = u / W * 360 - 180
    t = np.clip((el + 90) / 180, 0, 1)[..., None]
    im = (1 - t) * np.array([.42, .27, .17]) + t * np.array([.75, .82, .95])
    def box(a, e, wa, he, col):
        d = np.maximum(np.abs((az - a + 180) % 360 - 180) / wa, np.abs(el - e) / he); k = np.clip((1 - d) * 6, 0, 1)[..., None]
        im[:] = im * (1 - k) + k * np.array(col)
    box(120, 45, 28, 22, (5.5, 5, 4.2)); box(-125, 35, 14, 30, (3.2, 3.5, 4)); box(60, 60, 16, 12, (3, 2.8, 2.4)); box(-60, 20, 10, 30, (.12, .1, .1)); box(80, 5, 40, 6, (.15, .12, .1)); box(-90, 72, 60, 6, (3, 3, 3))
    img = bpy.data.images.new('env', W, H, float_buffer=True); img.pixels.foreach_set(np.concatenate([im, np.ones((H, W, 1))], 2).astype('f').ravel()); img.pack()
    nt = w.node_tree; nt.nodes.clear(); e = nt.nodes.new('ShaderNodeTexEnvironment'); e.image = img
    b = nt.nodes.new('ShaderNodeBackground'); b.inputs[1].default_value = strength; o = nt.nodes.new('ShaderNodeOutputWorld')
    nt.links.new(e.outputs[0], b.inputs[0]); nt.links.new(b.outputs[0], o.inputs[0])

def area(loc, to, size, power, col='#ffffff', spread=pi):
    l = bpy.data.lights.new('a', 'AREA'); l.size = size; l.energy = power; l.color = lin(col)[:3]; l.spread = spread
    o = bpy.data.objects.new('a', l); o.location = loc; o.rotation_euler = (Vector(to) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); bpy.context.collection.objects.link(o); return o

def lights(k=1):
    area((-7, -6, 11), (0, 3, 0), 4, 1500 * k, '#fff0dc'); area((9, -3, 6), (0, 3, 1), 6, 380 * k, '#cfe4ff'); area((2, 12, 9), (0, 2, 1), 5, 700 * k, '#ffe3bd')

PITCH = math.radians(30); D = 34; TGT = Vector((0, 3.3, 1.85))
def stage_cam(w=1280, h=800, tgt=TGT, width=12.8, pitch=PITCH, dist=D, scale=2):
    s = bpy.context.scene; c = bpy.data.cameras.new('c'); c.lens_unit = 'FOV'; c.sensor_fit = 'HORIZONTAL'; c.angle = 2 * math.atan(width / 2 / dist); c.clip_end = 300
    o = bpy.data.objects.new('c', c); d = Vector((0, math.cos(pitch), -math.sin(pitch))); o.location = Vector(tgt) - d * dist; o.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    bpy.context.collection.objects.link(o); s.camera = o; s.render.resolution_x = int(w * scale * Q); s.render.resolution_y = int(h * scale * Q); return o

def render(name, spp=128, alpha=True):
    s = bpy.context.scene; s.cycles.samples = max(16, int(spp * Q)); s.render.film_transparent = alpha
    s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGBA' if alpha else 'RGB'
    s.render.filepath = os.path.join(OUT, name + '.png'); os.makedirs(os.path.dirname(s.render.filepath), exist_ok=True); bpy.ops.render.render(write_still=True)

# ── 재질 ──
_m = {}
def mat(col, rough=.45, metal=0, coat=0, sss=0, bump=None, vcol=False, emit=0, rust=None, wood=None, spec=.5, trans=0, sheen=0, alpha=1):
    key = str((col, rough, metal, coat, sss, bump, vcol, emit, rust, wood, trans, sheen, alpha, RUST))
    if key in _m:
        try: _m[key].name; return _m[key]
        except ReferenceError: pass
    m = bpy.data.materials.new('m'); nt = m.node_tree
    if nt is None or not nt.nodes: m.use_nodes = True; nt = m.node_tree
    N, L = nt.nodes, nt.links; p = next(n for n in N if n.type == 'BSDF_PRINCIPLED'); I = p.inputs
    I['Roughness'].default_value = rough; I['Metallic'].default_value = metal; I['Coat Weight'].default_value = coat; I['Coat Roughness'].default_value = .08
    I['Specular IOR Level'].default_value = spec; I['Transmission Weight'].default_value = trans; I['Sheen Weight'].default_value = sheen; I['Alpha'].default_value = alpha
    if sss: I['Subsurface Weight'].default_value = sss; I['Subsurface Radius'].default_value = (1, .35, .2); I['Subsurface Scale'].default_value = .12
    if emit: I['Emission Color'].default_value = lin(col); I['Emission Strength'].default_value = emit
    tc = N.new('ShaderNodeTexCoord').outputs['Object']
    def noise(scale, detail=3, vec=tc, dist=0):
        n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = detail; n.inputs['Distortion'].default_value = dist; L.new(vec, n.inputs['Vector']); return n.outputs[0]
    def ramp(f, stops):
        r = N.new('ShaderNodeValToRGB'); e = r.color_ramp.elements
        while len(e) < len(stops): e.new(.5)
        for q, (x, c) in zip(e, stops): q.position = x; q.color = lin(c) if isinstance(c, str) else (c, c, c, 1)
        L.new(f, r.inputs[0]); return r.outputs[0]
    def mix(f, a, b):
        x = N.new('ShaderNodeMix'); x.data_type = 'RGBA'
        def put(i, v):
            if hasattr(v, 'links') or hasattr(v, 'is_output'): L.new(v, x.inputs[i])
            else: x.inputs[i].default_value = v
        put(0, f); put(6, a); put(7, b); return x.outputs[2]
    color = None
    if vcol: a = N.new('ShaderNodeVertexColor'); a.layer_name = 'Col'; color = a.outputs[0]
    elif wood:
        mp = N.new('ShaderNodeMapping'); L.new(tc, mp.inputs[0]); mp.inputs['Scale'].default_value = {'x': (.35, 5, 5), 'y': (5, .35, 5), 'z': (5, 5, .35)}[wood]
        g = noise(1.6, 6, mp.outputs[0], 1.2); c = lin(col)[:3]; dk = tuple(x * .52 for x in c); lt = tuple(min(1, x * 1.22) for x in c)
        color = ramp(g, [(.3, 0.), (.7, 1.)]); color = mix(color, dk + (1,), lt + (1,)); bump = bump or ('g', .06)
        f2 = noise(9, 4, mp.outputs[0]); color = mix(ramp(f2, [(.42, .35), (.52, 0.)]), color, tuple(x * .4 for x in c) + (1,))
    else: I['Base Color'].default_value = lin(col)
    if color is not None: L.new(color, I['Base Color'])
    height = None
    if bump:
        k, amt = bump[0], bump[1]
        if k == 'g': height = g
        elif k == 'noise': height = noise(bump[2], 4)
        elif k == 'knit':
            w1 = N.new('ShaderNodeTexWave'); w1.inputs['Scale'].default_value = bump[2]; w1.bands_direction = 'Z'; w1.inputs['Distortion'].default_value = 1.2; w1.inputs['Detail Scale'].default_value = 5; L.new(tc, w1.inputs[0]); height = w1.outputs[1]
        elif k == 'brush':
            mp = N.new('ShaderNodeMapping'); L.new(tc, mp.inputs[0]); mp.inputs['Scale'].default_value = bump[2]; height = noise(20, 2, mp.outputs[0])
    if rust is None: rust = RUST if metal > .5 else 0
    if rust:
        big = noise(2.6, 5); fine = noise(24, 4); f = ramp(big, [(.5 - .2 * rust, 1.), (.62 - .1 * rust, 0.)])
        rc = mix(ramp(fine, [(.35, 0.), (.65, 1.)]), lin('#6b2a10'), lin('#d9762b')); base = color or lin(col)
        L.new(mix(f, base, rc), I['Base Color'])
        inv = N.new('ShaderNodeMath'); inv.operation = 'MULTIPLY_ADD'; L.new(f, inv.inputs[0]); inv.inputs[1].default_value = -metal; inv.inputs[2].default_value = metal; L.new(inv.outputs[0], I['Metallic'])
        r2 = N.new('ShaderNodeMath'); r2.operation = 'MULTIPLY_ADD'; L.new(f, r2.inputs[0]); r2.inputs[1].default_value = .9 - rough; r2.inputs[2].default_value = rough; L.new(r2.outputs[0], I['Roughness']); height = fine; bump = ('r', .35)
    if height is not None:
        b = N.new('ShaderNodeBump'); b.inputs['Strength'].default_value = bump[1] if bump[0] != 'g' else .25; b.inputs['Distance'].default_value = .05; L.new(height, b.inputs['Height']); L.new(b.outputs[0], I['Normal'])
    _m[key] = m; return m

STEEL = dict(col='#c9d3dc', rough=.2, metal=1, bump=('noise', .02, 40)); BRASS = dict(col='#f2b233', rough=.2, metal=1); DARK = dict(col='#4d555e', rough=.34, metal=1)
def steel(): return mat(**STEEL)
def brass(): return mat(**BRASS)
def dark(): return mat(**DARK)
def paint(c, rough=.28): return mat(c, rough, 0, coat=.7)
def wood(c='#c98a4b', axis='x', rough=.45): return mat(c, rough, wood=axis, coat=.15)

# ── 형태 ──
def add(o, m=None, loc=(0, 0, 0), rot=(0, 0, 0), smooth=True, parent=None):
    if o.name not in bpy.context.collection.objects: bpy.context.collection.objects.link(o)
    o.location = loc; o.rotation_euler = [math.radians(a) for a in rot]
    if m: o.data.materials.clear(); o.data.materials.append(m)
    if parent: o.parent = parent
    if smooth and o.type == 'MESH': o.data.shade_smooth()
    return o
def mesh(v, f, m=None, col=None, **k):
    me = bpy.data.meshes.new('m'); me.from_pydata(v if isinstance(v, list) else v.tolist(), [], f if isinstance(f, list) else f.tolist()); me.update()
    if col is not None:
        a = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.concatenate([col, np.ones((len(col), 1))], 1).astype('f').ravel())
    return add(bpy.data.objects.new('m', me), m, **k)
def empty(loc=(0, 0, 0), rot=(0, 0, 0), parent=None):
    o = bpy.data.objects.new('e', None); bpy.context.collection.objects.link(o); o.location = loc; o.rotation_euler = [math.radians(a) for a in rot]; o.parent = parent; return o
def bevel(o, w=.03, seg=3, ang=35):
    b = o.modifiers.new('b', 'BEVEL'); b.width = w; b.segments = seg; b.limit_method = 'ANGLE'; b.angle_limit = math.radians(ang); b.harden_normals = False
    n = o.modifiers.new('n', 'WEIGHTED_NORMAL'); n.keep_sharp = False; return o
def box(size, m, bev=.04, **k):
    x, y, z = [a / 2 for a in size]; v = [(-x, -y, -z), (x, -y, -z), (x, y, -z), (-x, y, -z), (-x, -y, z), (x, -y, z), (x, y, z), (-x, y, z)]
    return bevel(mesh(v, [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], m, **k), bev)
def lathe(prof, m, n=64, **k):
    """prof: [(r, z)] 를 z축으로 돌린다"""
    P = np.array(prof, float); a = np.arange(n) / n * tau; K = len(P)
    v = np.stack([np.outer(np.cos(a), P[:, 0]), np.outer(np.sin(a), P[:, 0]), np.tile(P[:, 1], (n, 1))], -1).reshape(-1, 3)
    f = [(i * K + j, ((i + 1) % n) * K + j, ((i + 1) % n) * K + j + 1, i * K + j + 1) for i in range(n) for j in range(K - 1)]
    o = mesh(v, f, m, **k); w = o.modifiers.new('w', 'WELD'); w.merge_threshold = 1e-4; return o
def rprof(r, h, b=.03, n=4, r2=None):
    """모서리가 둥근 원기둥/원뿔대 윤곽 (z: 0~h)"""
    r2 = r if r2 is None else r2; a = [i / n * pi / 2 for i in range(n + 1)]
    return [(0, 0)] + [(r - b + b * math.sin(t), b - b * math.cos(t)) for t in a] + [(r2 - b + b * math.cos(t), h - b + b * math.sin(t)) for t in a] + [(0, h)]
def cyl(r, h, m, b=.03, r2=None, n=64, **k): return lathe(rprof(r, h, b, 4, r2), m, n, **k)
def ball(r, m, sc=(1, 1, 1), **k):
    n = 24; o = lathe([(r * math.sin(i / n * pi), -r * math.cos(i / n * pi)) for i in range(n + 1)], m, 48, **k); o.scale = sc; return o
def torus(R, r, m, n=72, **k):
    P = [(R + r * math.cos(a), r * math.sin(a)) for a in np.linspace(0, tau, 21)]; return lathe(P, m, n, **k)
def spline(pts, n=12):
    P = np.array(pts, float); P = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); out = []
    for i in range(1, len(P) - 2):
        for t in np.arange(n) / n: a, b, c, d = P[i-1:i+3]; out.append(.5 * (2*b + (c-a)*t + (2*a-5*b+4*c-d)*t*t + (3*b-a-3*c+d)*t**3))
    return np.array(out + [P[-2]])
def tube(pts, r, m, smooth_path=True, n=16, squash=1, cap=True, **k):
    P = spline(pts) if smooth_path else np.array(pts, float); K = len(P); R = np.interp(np.linspace(0, 1, K), np.linspace(0, 1, len(np.atleast_1d(r))), np.atleast_1d(r))
    if cap:  # 끝을 둥글게
        t0, t1 = P[0] - P[1], P[-1] - P[-2]; t0 /= np.linalg.norm(t0); t1 /= np.linalg.norm(t1); an = [math.radians(d) for d in (90, 70, 45, 20)]
        A = [P[0] + t0 * R[0] * math.sin(q) for q in an]; B = [P[-1] + t1 * R[-1] * math.sin(q) for q in an[::-1]]
        R = np.concatenate([[max(1e-4, R[0] * math.cos(q)) for q in an], R, [max(1e-4, R[-1] * math.cos(q)) for q in an[::-1]]]); P = np.vstack([A, P, B]); K = len(P)
    T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1)[:, None] + 1e-12; up = np.array([0, 0, 1.]) if abs(T[0][2]) < .9 else np.array([0, 1., 0]); V = []
    u = np.cross(T[0], up); u /= np.linalg.norm(u)
    for i in range(K):
        u = u - T[i] * (u @ T[i]); u /= np.linalg.norm(u); w = np.cross(T[i], u); a = np.arange(n) / n * tau
        V.append(P[i] + R[i] * (np.outer(np.cos(a), u) + squash * np.outer(np.sin(a), w)))
    f = [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(K - 1) for j in range(n)] + [tuple(range(n))[::-1], tuple((K - 1) * n + j for j in range(n))]
    return mesh(np.vstack(V), f, m, **k)
def prism(poly, h, m, bev=.025, **k):
    n = len(poly); v = [(x, y, -h / 2) for x, y in poly] + [(x, y, h / 2) for x, y in poly]
    return bevel(mesh(v, [tuple(range(n))[::-1], tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], m, **k), bev, ang=50)

# ── SDF ──
def grid(lo, hi, res):
    lo, hi = np.array(lo, float), np.array(hi, float); st = (hi - lo).max() / res; ax = [np.arange(lo[i], hi[i] + st, st) for i in range(3)]
    return np.stack(np.meshgrid(*ax, indexing='ij'), -1).astype('f'), lo, st
def smin(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b * (1 - h) + a * h - k * h * (1 - h)
def smax(a, b, k): return -smin(-a, -b, k)
def ell(p, c, r):
    q = p - np.array(c, 'f'); r = np.array(r, 'f'); k0 = np.linalg.norm(q / r, axis=-1); k1 = np.linalg.norm(q / (r * r), axis=-1) + 1e-6; return k0 * (k0 - 1) / k1
def cap(p, a, b, r, r2=None):
    a, b = np.array(a, 'f'), np.array(b, 'f'); d = b - a; h = np.clip(((p - a) @ d) / (d @ d), 0, 1); return np.linalg.norm(p - a - h[..., None] * d, axis=-1) - (r + ((r2 if r2 is not None else r) - r) * h)
def path_sdf(p, pts, r, k=.02):
    P = spline(pts, 12); R = np.interp(np.linspace(0, 1, len(P)), np.linspace(0, 1, len(r)), r); d = None
    for i in range(len(P) - 1): e = cap(p, P[i], P[i+1], R[i], R[i+1]); d = e if d is None else np.minimum(d, e)
    return d
def rbox(p, c, s, r): q = np.abs(p - np.array(c, 'f')) - (np.array(s, 'f') - r); return np.linalg.norm(np.maximum(q, 0), axis=-1) + np.minimum(q.max(-1), 0) - r
def iso(d, lo, st, m, colfn=None, **k):
    v, f, _, _ = measure.marching_cubes(np.pad(d, 1, constant_values=9.), 0, spacing=(st,) * 3); v = v - st + lo
    return mesh(v, f[:, ::-1], m, col=None if colfn is None else colfn(v), **k)
def hexr(x, y): a = np.abs(x); b = np.abs(y); return np.maximum(a * .866 + b * .5, b)
