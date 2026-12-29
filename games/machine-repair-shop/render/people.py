"""인물 새 시안: 애니 피규어(A), 영화풍(B), 동물(C), 만화풍(D)"""
from lib import *
import lib
from mathutils.bvhtree import BVHTree
C = lambda h: np.array(lin(h)[:3])
FACE = os.environ.get('FACE', '/tmp/face')
def cloth(c, k=.12, s=60): return mat(c, .82, bump=('noise', k, s), sheen=.25)
def hexmul(c, k): c = c.lstrip('#'); return '#' + ''.join('%02x' % min(255, int(int(c[i:i+2], 16) * k)) for i in (0, 2, 4))

# ── 머리카락 가닥 ── (머리 타원체 위 방위각/고도로 길을 잡는다)
HR = np.array([1.0, .97, .97])
def on(az, el, off=.06):
    a, e = math.radians(az), math.radians(el); d = np.array([math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e)]); return tuple(d * (HR + off))
FR = 0; STRAND = False
def lock(pts, w, t, m, prof=((0, .35), (.12, .8), (.35, 1), (.65, .85), (.88, .42), (1, .02)), cen=(0, 0, 0), **k):
    P = spline(pts, 10); K = len(P); u = np.linspace(0, 1, K); W = np.interp(u, *zip(*prof)) * w;  Tn = np.interp(u, [0, .3, .8, 1], [.6, 1, .7, .05]) * t; T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; V, col = [], []; n = 22; base = C(m) if isinstance(m, str) else C('#888'); cen = np.array(cen)
    if STRAND: return strands(P, T, W, Tn, np.array(cen), m, k.get('parent'))
    for i in range(K):
        N = P[i] - cen; N = N - T[i] * (N @ T[i]); N /= np.linalg.norm(N) + 1e-9; Bn = np.cross(T[i], N); a = np.arange(n) / n * tau; ca, sa = np.cos(a), np.sin(a)
        rid = 1 + .05 * np.cos(a * 11); y = np.where(sa > 0, sa ** .8 if False else np.abs(sa) ** .85, -.35 * np.abs(sa)); V.append(P[i] + (W[i] * ca * rid)[:, None] * Bn + (Tn[i] * y * rid)[:, None] * N)
        shade = (.72 + .36 * math.sin(pi * min(1, u[i] * 1.15) ** .8)) * (1 + .1 * np.cos(a * 11)); col.append(base * shade[:, None])
    f = [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(K - 1) for j in range(n)] + [tuple(range(n))[::-1], tuple((K - 1) * n + j for j in range(n))]
    return mesh(np.vstack(V), f, mat('#fff', .34, vcol=True, coat=.35), col=np.vstack(col), **k)
def scalp(g, c, front=.45, side=-.2, back=-.62, off=.045):
    p, lo, st = grid((-1.2, -1.2, -1.0), (1.2, 1.2, 1.2), 130); d = ell(p, (0, 0, 0), HR + off); x, y, z = p[..., 0], p[..., 1], p[..., 2]
    line = np.where(y < 0, front + (side - front) * np.clip((y + .7) / .7, 0, 1) ** 1.3, side + (back - side) * np.clip(y / .6, 0, 1)); d = smax(d, line - z, .04); d = smax(d, -ell(p, (0, 0, 0), HR - .03), .01); return iso(d, lo, st, mat(hexmul(c, .8), .4, coat=.3), parent=g)

# ── 한 올씩 심는 털 ──
rng = np.random.default_rng(7)
def curves(P, rad, col, rough=.35, parent=None, spec=.5, glow=0):
    n, k = P.shape[:2]; h = bpy.data.hair_curves.new('h'); h.add_curves([k] * n); h.attributes['position'].data.foreach_set('vector', P.astype('f').ravel()); R = h.attributes.get('radius') or h.attributes.new('radius', 'FLOAT', 'POINT'); R.data.foreach_set('value', np.broadcast_to(rad, (n, k)).astype('f').ravel())
    a = h.attributes.new('Col', 'FLOAT_COLOR', 'CURVE'); a.data.foreach_set('color', np.concatenate([col, np.ones((n, 1))], 1).astype('f').ravel()); o = bpy.data.objects.new('h', h); bpy.context.collection.objects.link(o); o.parent = parent
    m = bpy.data.materials.new('h'); nt = m.node_tree; N, L = nt.nodes, nt.links; p = next(x for x in N if x.type == 'BSDF_PRINCIPLED'); at = N.new('ShaderNodeAttribute'); at.attribute_name = 'Col'; L.new(at.outputs[0], p.inputs['Base Color']); L.new(at.outputs[0], p.inputs['Emission Color']); p.inputs['Emission Strength'].default_value = glow; p.inputs['Roughness'].default_value = rough; p.inputs['Specular IOR Level'].default_value = spec; p.inputs['Anisotropic'].default_value = .6; h.materials.append(m); bpy.context.scene.cycles_curves.shape = 'RIBBONS'; return o
def strands(P, T, W, H, cen, c, parent, n=1500):
    K = len(P); N = P - cen; N -= T * (N * T).sum(1)[:, None]; N /= np.linalg.norm(N, axis=1)[:, None] + 1e-9; Bn = np.cross(T, N); a = rng.random(n) * tau; r = np.sqrt(rng.random(n)); x, y = r * np.cos(a), np.abs(r * np.sin(a)); t = np.linspace(0, 1, K); L = 1 - .22 * rng.random(n) ** 2
    ix = t[None] * L[:, None] * (K - 1); i0 = np.minimum(ix.astype(int), K - 2); f = (ix - i0)[..., None]; g = lambda A: A[i0] * (1 - f[..., :A.ndim > 1 or None] if A.ndim > 1 else 1 - f[..., 0]) + A[i0 + 1] * (f if A.ndim > 1 else f[..., 0])
    w = np.maximum(g(W), W.max() * np.where(t[None] < .3, .75, .1)); ph = rng.random((n, 3)) * tau; wob = np.stack([np.sin(t[None] * 5 + ph[:, i:i+1]) for i in range(3)], -1) * .012 * t[None, :, None]
    Q_ = g(P) + (w * x[:, None])[..., None] * g(Bn) + (g(H) * y[:, None] * 1.1)[..., None] * g(N) + wob; col = C(c)[None] * (.72 + .62 * rng.random((n, 1)) ** 1.5) * (.75 + .3 * y[:, None]); return curves(Q_, .0062 * (1 - .75 * t[None] ** 3), col, .3, parent)
def orient(me):   # 바깥을 향하도록 면 방향을 맞춘다
    n = len(me.vertices); v = np.empty(n * 3, 'f'); me.vertices.foreach_get('co', v); v = v.reshape(-1, 3); v = v - v.mean(0); me.calc_loop_triangles(); f = np.empty(len(me.loop_triangles) * 3, 'i'); me.loop_triangles.foreach_get('vertices', f); f = f.reshape(-1, 3)
    if (np.cross(v[f[:, 0]], v[f[:, 1]]) * v[f[:, 2]]).sum() < 0: me.flip_normals(); me.update()
def fur(o, n, ln, colfn, comb=(0, .25, -.8), rad=.0065, keep=None, parent=None, glow=.0):
    me = o.data; orient(me); m = len(me.vertices); v = np.empty(m * 3, 'f'); me.vertices.foreach_get('co', v); v = v.reshape(-1, 3); nn = np.empty(m * 3, 'f'); me.vertex_normals.foreach_get('vector', nn); nn = nn.reshape(-1, 3); i = rng.integers(0, m, n); p, q = v[i] + rng.normal(0, .008, (n, 3)), nn[i]
    if keep is not None: k = keep(p); p, q = p[k], q[k]
    n = len(p); L = (ln(p) if callable(ln) else np.full(n, ln)) * (.7 + .5 * rng.random(n)); g = np.array(comb, float)[None] + np.stack([p[:, 0] * .5, 0 * p[:, 0], 0 * p[:, 0]], 1); g = g - q * (g * q).sum(1)[:, None]; j = rng.normal(0, .15, (n, 3)); t = np.linspace(0, 1, 6)[None, :, None]; d1 = q * .5 + g * .7 + j; P = p[:, None] + (d1[:, None] * t + (g * .75 - q * .1)[:, None] * t ** 2) * L[:, None, None]
    c = colfn(p) * (.9 + .2 * rng.random((n, 1))); return curves(P, rad * (1 - .8 * np.linspace(0, 1, 6)[None] ** 2), c, .6, parent or o.parent, .25, glow)

# ── 머리 ──
SK = {'hero': '#ffd6b8', 'girl': '#ffdcc2', 'granny': '#f9d3b8', 'boy': '#fbceaa', 'uncle': '#e6ae83'}
def face_mat(skin, tex, rough=.5):
    m = bpy.data.materials.new('f'); nt = m.node_tree; N, L = nt.nodes, nt.links; p = next(n for n in N if n.type == 'BSDF_PRINCIPLED'); I = p.inputs; I['Roughness'].default_value = rough; I['Subsurface Weight'].default_value = .12; I['Subsurface Radius'].default_value = (1, .4, .25); I['Subsurface Scale'].default_value = .06; I['Coat Weight'].default_value = .08
    t = N.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(tex); t.interpolation = 'Cubic'; uv = N.new('ShaderNodeUVMap'); L.new(uv.outputs[0], t.inputs[0]); v = N.new('ShaderNodeVertexColor'); v.layer_name = 'Col'
    s = N.new('ShaderNodeSeparateColor'); a = N.new('ShaderNodeVertexColor'); a.layer_name = 'Front'; L.new(a.outputs[0], s.inputs[0]); mu = N.new('ShaderNodeMath'); mu.operation = 'MULTIPLY'; L.new(s.outputs[0], mu.inputs[0]); L.new(t.outputs[1], mu.inputs[1])
    x = N.new('ShaderNodeMix'); x.data_type = 'RGBA'; L.new(mu.outputs[0], x.inputs[0]); L.new(v.outputs[0], x.inputs[6]); L.new(t.outputs[0], x.inputs[7]); L.new(x.outputs[2], I['Base Color']); return m
def headA(g, who, mood, R=1.2):
    p, lo, st = grid((-1.2, -1.15, -1.3), (1.2, 1.1, 1.1), 170); d = ell(p, (0, 0, .02), (.97, .93, .93)); d = smin(d, ell(p, (0, -.13, -.42), (.79, .72, .47)), .28); d = smin(d, ell(p, (0, -.4, -.76), (.24, .26, .15)), .22)
    for s in (-1, 1): d = smin(d, ell(p, (s * .97, .1, -.2), (.1, .13, .2)), .04); d = smax(d, -ell(p, (s * 1.05, .03, -.19), (.05, .07, .12)), .03)
    d = smin(d, ell(p, (0, -.93, -.27), (.035, .05, .03)), .05); d = smin(d, cap(p, (0, .06, -.7), (0, .06, -1.25), .22), .08); sk, sh = C(SK[who]), C(SK[who]) * np.array([.86, .6, .52])
    def col(v): f = np.exp(-(((np.abs(v[:, 0]) - 1.03) / .08) ** 2)) * .5 + np.clip((-.8 - v[:, 2]) * 2.2, 0, .5); return sk * (1 - f[:, None]) + sh * f[:, None]
    o = iso(d, lo, st, None, col, parent=g); me = o.data; co = np.empty(len(me.vertices) * 3, 'f'); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3); idx = np.empty(len(me.loops), 'i'); me.loops.foreach_get('vertex_index', idx)
    uv = me.uv_layers.new(name='UVMap'); q = co[idx][:, [0, 2]] / (2 * R) + .5; uv.data.foreach_set('uv', q.astype('f').ravel()); fr = me.color_attributes.new('Front', 'FLOAT_COLOR', 'POINT'); k = np.clip((-co[:, 1] - .05) * 6, 0, 1); fr.data.foreach_set('color', np.stack([k, k, k, np.ones_like(k)], 1).astype('f').ravel()); me.materials.append(face_mat(SK[who], f'{FACE}/{who}_{mood}.png')); return o

def hero_cap(g, tilt=-10):
    o = empty((0, .03, .1), (tilt, 0, 0), g); c1, c2 = cloth('#ff8a2e', .1, 70), cloth('#e8681c', .1, 70)
    for i in range(6):   # 6쪽으로 재단한 모자
        a0 = i * 60 + 30; V, F = [], []; n, K = 14, 16; Pf = [(1.1, .28), (1.135, .36), (1.12, .56), (1.03, .78), (.84, .98), (.56, 1.12), (.28, 1.18), (.0, 1.19)]; q = spline([(r, 0, z) for r, z in Pf], 4)
        for r, _, z in q:
            for j in range(n + 1): a = math.radians(a0 + 60 * j / n); puff = 1 + .022 * math.sin(pi * j / n) ** .6; V.append((max(r, 0) * puff * math.cos(a), max(r, 0) * puff * math.sin(a) * .97, z + .02 * math.sin(pi * j / n)))
        F = [(a * (n + 1) + b, a * (n + 1) + b + 1, (a + 1) * (n + 1) + b + 1, (a + 1) * (n + 1) + b) for a in range(len(q) - 1) for b in range(n)]; mesh(V, F, c1, parent=o)
    ball(.085, c2, (1, 1, .7), parent=o, loc=(0, 0, 1.2)); lathe([(1.12, .25), (1.15, .27), (1.155, .4), (1.125, .42)], c2, 96, parent=o)
    p, lo, st = grid((-1.05, -1.95, .0), (1.05, -.4, .6), 150); x, y, z = p[..., 0], p[..., 1], p[..., 2]; h = z - (.33 - .2 * (x / .9) ** 2 - .12 * np.clip(-y - 1.05, 0, 2)); d = np.maximum(np.abs(h) - .026, np.hypot(x / .95, (y + .8) / .98) - 1); d = smax(d, 1.0 - np.hypot(x, y), .03); iso(d, lo, st, c2, parent=o)
    tube([(s_ * 1.0, y_, .6) for s_, y_ in ((-1.0, .3), (-1.09, 0), (-.88, -.68), (-.4, -1.05), (0, -1.12), (.4, -1.05), (.88, -.68), (1.09, 0), (1.0, .3))], .05, mat('#4a3024', .6), parent=o, squash=2.2)
    for s in (-1, 1):
        e = empty((s * .31, -1.13, .67), (66, 0, s * 16), o); lathe([(.2, 0), (.27, 0), (.285, .03), (.285, .1), (.262, .15), (.215, .16), (.2, .12), (.2, 0)], mat('#d9a441', .25, 1), 72, parent=e); lathe([(0, .17), (.1, .16), (.21, .12)][::-1], mat('#39b7d6', .03, coat=1, emit=.15), 64, parent=e); torus(.275, .02, mat('#4a3024', .5), parent=e, loc=(0, 0, .03))
def hairA(g, who):
    if who == 'hero':
        c = '#8a4a24'; scalp(g, c, .5, -.15, -.55)
        for a, tip, l, w in ((-62, -58, -14, .2), (-44, -50, 2, .2), (-25, -20, 9, .21), (-6, -16, 0, .2), (12, 14, 8, .2), (30, 24, 11, .2), (48, 54, 0, .2), (64, 60, -14, .19)): lock([on(a * .8, 52, .05), on(a * .95, 34, .1), on(tip, 20 + FR, .13), on(tip + (4 if a > 0 else -5), l + FR, .1)], w, .09, c, parent=g)
        for s in (-1, 1):
            for a, e, w in ((74, -16, .13), (86, -8, .15), (104, -20, .18), (122, -34, .19), (144, -42, .21), (167, -46, .22)): lock([on(s * a, 30, .05), on(s * a, 5, .11), on(s * (a - 4), e + 14, .12), on(s * (a + 5), e, .16)], w, .1, c, parent=g)
        hero_cap(g)
    if who == 'girl':
        c = '#a8562c'; scalp(g, c, .5, -.2, -.6, .05)
        for a, tip, l, w in ((-58, -62, -22, .2), (-42, -46, -4, .21), (-24, -27, 3, .22), (-7, -4, -2, .21), (12, 14, 4, .22), (30, 33, 1, .22), (47, 50, -8, .2), (62, 64, -26, .18)): lock([(math.sin(math.radians(a)) * .2, .02, 1.145), on(a * .75, 60, .15), on(a, 32 + FR * .6, .16), on(tip, l + FR, .11)], w, .1, c, parent=g)
        for s in (-1, 1):
            for a in (70, 95, 122, 150, 176): lock([(s * .06, .1, 1.145), on(s * a, 56, .14), on(s * (a * .6 + 38), 22, .1), on(s * 92, 12, .1)], .3, .08, c, prof=((0, .3), (.3, 1), (.75, .8), (1, .4)), parent=g)
            r = np.array(on(s * 90, 14, .16))
            for i in range(9):
                a = i / 9 * tau; ox, oy = .15 * math.cos(a), .15 * math.sin(a); L = -1.15 + .25 * math.sin(a * 2 + 1); q = r + [s * .02, 0, 0]
                lock([q + [ox * .3, oy * .3, .02], q + [s * .28 + ox, oy, .02], q + [s * .4 + ox * 1.9, oy * 1.9, -.45], q + [s * .28 + ox * 1.2, oy * 1.3 - .05, L]], .19, .13, c, cen=q + [s * .3, 0, -.5], parent=g)
            torus(.12, .06, paint('#ffcf3f'), parent=g, loc=tuple(r + [s * .05, 0, .02]), rot=(0, s * 68, 0))
            for k in (-1, 1):   # 리본
                p, lo, st = grid((-.05, -.12, -.2), (.42, .12, .22), 50); x, z = p[..., 0], p[..., 2]; d = np.hypot((x - .2) / .2, z / (.05 + .16 * np.clip(x / .3, 0, 1))) - 1; d = smax(d * .1, np.abs(p[..., 1]) - .035 - .02 * np.cos(z * 20), .03); iso(d, lo, st, mat('#ff5d62', .5, sheen=.4), parent=empty(tuple(r + [s * .03, -.17, .06]), (0, -20 + (180 if k < 0 else 0) * 1, 0), g))
            ball(.06, mat('#ff5d62', .5), parent=g, loc=tuple(r + [s * .03, -.2, .06]))

# ── 몸 (목 아래 z=-1 부터 발바닥 -3.15) ──
def hand(g, loc, rot, m, grip=False, s=1):
    h = empty(loc, rot, g); p, lo, st = grid((-.3, -.3, -.34), (.3, .3, .26), 90); d = ell(p, (0, 0, 0), (.13, .1, .135))
    if grip:
        for i in range(4): d = smin(d, cap(p, (-.1, -.08, -.09 + i * .062), (.07, -.13, -.09 + i * .062), .04), .012)
        d = smin(d, cap(p, (.12, 0, .02), (.0, -.13, .13), .045), .02)
    else:
        for i in range(4): x = -.085 + i * .057; d = smin(d, cap(p, (x, -.01, -.07), (x * 1.15, -.05, -.225 + .02 * abs(i - 1.4)), .035), .012)
        d = smin(d, cap(p, (.1, -.02, .02), (.17, -.07, -.1), .038), .025)
    iso(d, lo, st, m, parent=h); h.scale = (s,) * 3; return h
def spanner_big(h, s=.62):
    w = empty((0, -.06, 0), (0, 12, 0), h); w.scale = (s,) * 3; m = mat('#d3dce4', .18, 1); box((.17, .09, 1.5), m, .04, parent=w, loc=(0, 0, .35)); p, lo, st = grid((-.45, -.1, -.45), (.45, .1, .45), 110); dd = np.hypot(p[..., 0], p[..., 2]) - .33; dd = smax(dd, -np.maximum(np.abs(p[..., 0]) - .14, -.06 - p[..., 2]), .04); iso(smax(dd, np.abs(p[..., 1]) - .07, .03), lo, st, m, parent=w, loc=(0, 0, 1.2), rot=(0, 20, 0))
def bodyA(g, who, skin, hands=1.0):
    ar = {-1: [(-.34, .02, -1.24), (-.62, .0, -1.5), (-.8, -.1, -1.84)], 1: [(.34, .02, -1.24), (.62, .0, -1.5), (.8, -.1, -1.84)]}
    if who == 'hero': ar[1] = [(.34, .02, -1.24), (.72, -.1, -1.44), (.98, -.3, -1.16)]
    def torso(p, o=0): return smin(ell(p, (0, .02, -1.72), (.47 + o, .37 + o, .62 + o)), cap(p, (0, .03, -1.18), (0, .02, -1.7), .3 + o, .4 + o), .12)
    p, lo, st = grid((-1.2, -.7, -2.5), (1.2, .6, -.95), 190); x, y, z = p[..., 0], p[..., 1], p[..., 2]; d = torso(p); 
    for s in (-1, 1): d = smin(d, path_sdf(p, ar[s], [.185, .175, .165]), .05)
    wr = {s: (np.array(ar[s][2]), np.array(ar[s][2]) - np.array(ar[s][1])) for s in (-1, 1)}
    for s in (-1, 1): a, v = wr[s]; v = v / np.linalg.norm(v); d = smax(d, (p - a) @ v.astype('f') + .02, .015)
    d = d + .008 * np.sin(z * 26 + np.abs(x) * 9) * np.clip((np.abs(x) - .4) * 5, 0, 1)    # 소매 주름
    top = {'hero': '#fff3da', 'girl': '#ff8f86'}[who]; knit = ('knit', .55, 11) if who == 'girl' else ('noise', .12, 60)
    def col(v):
        c = np.tile(C(top), (len(v), 1))
        if who == 'girl': k = np.clip(.5 - np.maximum(np.abs(v[:, 0]) - .1 - (-1.2 - v[:, 2]) * .12, v[:, 1]) / .015, 0, 1)[:, None]; c = c * (1 - k) + C('#fffaf0') * k
        return c
    bo = iso(d, lo, st, mat('#fff', .82, vcol=True, bump=knit, sheen=.3), col, parent=g); bv = BVHTree.FromPolygons([v.co for v in bo.data.vertices], [tuple(f.vertices) for f in bo.data.polygons])
    def fr(x, z, o=0, b=None): h = (b or bv).ray_cast(Vector((x, -3, z)), Vector((0, 1, 0)))[0]; return (x, (h.y if h else -.3) - o, z)
    for s in (-1, 1):
        a, v = wr[s]; v = v / np.linalg.norm(v); q = Vector(v).to_track_quat('Z', 'Y').to_euler(); e = empty(tuple(a - v * .03), parent=g); e.rotation_euler = q; torus(.158, .045, cloth(hexmul(top, .93)), parent=e, loc=(0, 0, 0)); e2 = empty(tuple(a), parent=g); e2.rotation_euler = q
        cyl(.095, .2, skin, .03, parent=e2, loc=(0, 0, -.02)); hp = a + v * .22 * hands
        if who == 'hero' and s == 1: h = hand(g, tuple(hp), (0, 6, 0), skin, True, 1.1 * hands); spanner_big(h)
        else: hand(g, tuple(hp), (-8, -s * 34, 0 if s < 0 else 180), skin, False, 1.05 * hands)
    if who == 'hero':
        teal, dk = cloth('#1aa89c', .16, 55), cloth('#0f857b', .1); p, lo, st = grid((-.75, -.65, -2.95), (.75, .65, -1.2), 190); x, y, z = p[..., 0], p[..., 1], p[..., 2]; d = torso(p, .028)
        bib = np.maximum(np.maximum(np.abs(x) - .27 + (z + 1.4) * .08, y), z + 1.36); d = smax(d, np.minimum(bib, z + 1.72 + .12 * np.clip(-y, 0, .3)), .02)
        for s in (-1, 1): d = smin(d, cap(p, (s * .23, .03, -2.05), (s * .27, .02, -2.78), .235, .225), .04)
        d = d + .007 * np.sin(z * 24) * np.clip((-2.3 - z) * 4, 0, 1); d = smax(d, -2.78 - z, .02); ov = iso(d, lo, st, teal, parent=g); b2 = BVHTree.FromPolygons([v.co for v in ov.data.vertices], [tuple(f.vertices) for f in ov.data.polygons]); F = lambda x, z, o=0: fr(x, z, o, b2)
        for s in (-1, 1):
            torus(.225, .05, cloth('#5fcabd', .12), parent=g, loc=(s * .27, .02, -2.76)); tube([F(s * .23, -1.43, .015), fr(s * .26, -1.3, .02), (s * .27, -.18, -1.08), (s * .25, .05, -.99), (s * .22, .32, -1.15)], .062, teal, parent=g, squash=.4); cyl(.05, .03, mat('#ffc737', .2, 1), .01, parent=g, loc=F(s * .225, -1.45, .02), rot=(84, 0, 0))
        st_ = mat('#ffe29a', .7); tube([F(x, z, .006) for x, z in ((-.17, -1.6), (.17, -1.6), (.16, -1.8), (0, -1.86), (-.16, -1.8), (-.17, -1.6))], .009, st_, False, parent=g); tube([F(-.25, -1.39, .006), F(0, -1.39, .008), F(.25, -1.39, .006)], .009, st_, parent=g)
        p2, lo2, s2 = grid((-.2, -.5, -1.9), (.2, -.2, -1.55), 60); box((.3, .02, .03), dk, .008, parent=g, loc=F(0, -1.61, .012)); pc = empty(F(.07, -1.6, .03), (4, -14, 0), g); pc.scale = (.2,) * 3; box((.17, .09, .7), mat('#d3dce4', .18, 1), .04, parent=pc, loc=(0, 0, .3)); torus(.2, .09, mat('#d3dce4', .18, 1), parent=pc, loc=(0, 0, .75), rot=(90, 0, 0))
        belt = lathe([(.0, 0)], dk) if 0 else None
        # 목수건
        rd = cloth('#e8392f', .15); torus(.27, .085, rd, parent=g, loc=(0, .02, -1.07), rot=(9, 0, 0)); prism([(-.3, .02), (.3, .02), (.06, -.25), (-.02, -.27)], .05, rd, .02, parent=g, loc=(0, -.36, -1.13), rot=(74, 0, 0)); ball(.07, rd, parent=g, loc=(0, -.35, -1.12))
        for s in (-1, 1): boot(g, s, '#8a4f2a', '#4a2a1a')
    if who == 'girl':
        nv = '#3d5a9e'; n = 144; V = []; Pf = [(.40, -1.93), (.47, -2.05), (.58, -2.25), (.68, -2.43)]; q = spline([(r, 0, z) for r, z in Pf], 6)
        for r, _, z in q:
            for j in range(n): a = j / n * tau; f = (z + 1.93) / -.5; pl = abs((j / n * 18) % 1 * 2 - 1); V.append(((r + .05 * f * (pl - .5)) * math.cos(a), (r * .88 + .05 * f * (pl - .5)) * math.sin(a), z))
        o = mesh(V, [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(len(q) - 1) for j in range(n)], cloth(nv, .1), parent=g); so = o.modifiers.new('s', 'SOLIDIFY'); so.thickness = .025
        for s in (-1, 1): tube([(s * .21, .02, -2.1), (s * .22, .0, -2.6), (s * .23, .0, -2.92)], [.13, .115, .1], skin, parent=g); tube([(s * .225, .0, -2.72), (s * .23, .0, -2.95)], [.122, .115], cloth('#ffffff', .3, 40), parent=g); torus(.118, .025, cloth('#ffffff'), parent=g, loc=(s * .225, 0, -2.72)); shoe(g, s, '#d9364a')
        for z in (-1.42, -1.6, -1.78): ball(.032, paint('#ffc737'), (1, .6, 1), parent=g, loc=fr(.1 + (-1.2 - z) * .12 + .045, z, .01))
        for s in (-1, 1): prism([(0, 0), (s * .2, .02), (s * .15, -.13), (s * .02, -.1)][::s], .03, cloth('#fffaf0'), .01, parent=g, loc=(s * .01, -.3, -1.07), rot=(70, 0, s * 10))
        rb = mat('#ffc737', .5, sheen=.3); ball(.045, rb, parent=g, loc=(0, -.36, -1.16)); [tube([(0, -.36, -1.16), (s * .13, -.38, -1.1), (s * .13, -.37, -1.22), (0, -.36, -1.16)], .025, rb, parent=g) for s in (-1, 1)]
def boot(g, s, c, sole):
    p, lo, st = grid((-.32, -.55, -.4), (.32, .35, .25), 90); d = smin(ell(p, (0, -.16, -.17), (.225, .3, .19)), cap(p, (0, .03, -.1), (0, .03, .12), .19, .185), .08); d = smax(d, -.27 - p[..., 2], .02); iso(d, lo, st, mat(c, .45, coat=.35, bump=('noise', .1, 30)), parent=g, loc=(s * .28, 0, -2.88)); d = np.hypot(p[..., 0] / .245, (p[..., 1] + .1) / .4) - 1; iso(smax(d * .24, np.abs(p[..., 2] + .27) - .045, .02), lo, st, mat(sole, .6), parent=g, loc=(s * .28, 0, -2.88)); [tube([(s * .28 - .09, -.24 - i * .06, -2.8 - i * .045), (s * .28 + .09, -.24 - i * .06, -2.8 - i * .045)], .014, mat('#ffe29a', .6), parent=g) for i in range(3)]
def shoe(g, s, c):
    p, lo, st = grid((-.32, -.5, -.3), (.32, .35, .2), 90); d = ell(p, (0, -.1, -.08), (.18, .3, .16)); d = smax(d, -.15 - p[..., 2], .02); d = smax(d, -ell(p, (0, .0, .08), (.13, .17, .16)), .02); iso(d, lo, st, paint(c, .2), parent=g, loc=(s * .235, 0, -2.96)); tube([(s * .235 - .14, -.06, -2.9), (s * .235, -.1, -2.83), (s * .235 + .14, -.06, -2.9)], .025, paint(c, .2), parent=g); box((.33, .56, .04), mat('#5a2a22', .6), .018, parent=g, loc=(s * .235, -.1, -3.12))

def stage(w=400, h=520, width=4.3, z=-.9, lift=1.0):
    reset(); area((-4, -7, 4.5), (0, 0, -.6), 4, 560 * lift, '#fff3e4'); area((5.5, -5, 1.5), (0, 0, -.8), 4.5, 190 * lift, '#e2ecff'); area((3, 6, 4), (0, 0, 0), 2.2, 620, '#ffe2bd'); area((-4, 5, 3), (0, 0, 0), 2.2, 420, '#cfe8ff'); area((0, -8, -2), (0, 0, -.6), 4, 120 * lift, '#fff0e6')
    bpy.context.scene.world.node_tree.nodes['Background'].inputs[1].default_value = .6; stage_cam(w, h, (.06, 0, z), width, math.radians(3), 18, 2)
def A(who, mood):
    g = empty((0, 0, 0), (0, 0, 9 if who == 'hero' else -9)); h = empty((0, 0, .0), (0, -4 if who == 'hero' else 5, 0), g); headA(h, who, mood); hairA(h, who); bodyA(g, who, mat(SK[who], .5, sss=.12)); return g

# ── B: 영화풍 ── 눈알·눈꺼풀·치아를 실제로 만들고 머리카락은 한 올씩
IRIS = {'hero': '#2aa58f', 'girl': '#a4562a'}
def eyeball(g, x, who, look=(0, 0), lid=.62):
    R = ER; e = empty((x, EY, EZ), parent=g); n = 96; th = np.linspace(0, pi, n); V = [np.array([0, 0, 0])]; V = []; col = []; ir, pu = .66, .36; c0 = C(IRIS[who])
    for t_ in th:
        a = np.arange(n) / n * tau; V.append(np.stack([R * np.sin(t_) * np.cos(a), -R * np.cos(t_) + 0 * a, R * np.sin(t_) * np.sin(a)], 1)); r = t_
        rad = .75 + .35 * np.sin(a * 23) * np.sin(a * 9 + 1); c = np.tile(C('#fffdfa'), (n, 1))
        if r < ir: k = r / ir; c = c0[None] * (.55 + 1.15 * (1 - abs(k - .62) * 1.6) * rad)[:, None] * (1 + .7 * np.clip(-np.sin(a), 0, 1))[:, None]; c = c * (.28 if k > .9 else 1)
        if r < pu: c = np.tile(C('#070404'), (n, 1))
        col.append(c)
    f = [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(n - 1) for j in range(n)]; o = mesh(np.vstack(V), f, mat('#fff', .12, vcol=True, coat=1), col=np.clip(np.vstack(col), 0, 1), parent=e); o.rotation_euler = (math.radians(look[1]), 0, math.radians(look[0]))
    for hx, hz, r in ((-.06, .085, .036), (.065, -.075, .018)): d = Vector((hx, -math.sqrt((R + .006) ** 2 - hx * hx - hz * hz), hz)); q = ball(r, mat('#ffffff', .4, emit=1.6), (1, 1, .15), parent=e, loc=d); q.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
    fem = who == 'girl'; N_ = 13 if fem else 26; s = 1 if x > 0 else -1; L = []; t_ = np.linspace(0, 1, 7)[:, None]     # 속눈썹
    for i in range(N_):
        u = -.93 + 1.86 * i / (N_ - 1); X = EW * u; Z = lid_top(u * s); Y = -math.sqrt(max(.001, (R * 1.1) ** 2 - X * X - Z * Z)); d = np.array([X, Y, Z]); ln = (.03 if fem else .02) * (1 + (2.6 if fem else .3) * max(0, u * s) ** 1.5); L.append(d + np.array([u * .7, -.75, .35]) * t_ * ln + np.array([0, 0, 1]) * t_ ** 2 * ln * .7)
    curves(np.array(L), .013 * (1 - .85 * np.linspace(0, 1, 7)[None]), np.tile(C('#24120b'), (N_, 1)), .4, e)
    E_ = [np.array([EW * u, -math.sqrt((R * 1.085) ** 2 - (EW * u) ** 2 - lid_top(u * s) ** 2), lid_top(u * s) - .004]) for u in np.linspace(-.95, .95, 16)]; tube(E_, [.005, .013, .017, .013, .006], mat('#2a150d', .5), parent=e)
EY = -.6; EW = .222; EX, EZ, ER = .345, .03, .3
def lid_top(u): u = np.clip(u, -1, 1); return .2 * np.sqrt(np.clip(1 - np.abs(u) ** 2.5, 0, 1)) + .0 + .02 * u
def lid_bot(u): u = np.clip(u, -1, 1); return -.185 * np.sqrt(np.clip(1 - np.abs(u) ** 2.2, 0, 1)) + .02 * u
def headB(g, who, smile=1.0):
    p, lo, st = grid((-1.25, -1.2, -1.3), (1.25, 1.1, 1.1), 210); x, y, z = p[..., 0], p[..., 1], p[..., 2]; d = ell(p, (0, .02, .08), (.93, .93, .92)); d = smin(d, ell(p, (0, -.16, -.4), (.7, .7, .47)), .3); d = smin(d, ell(p, (0, -.52, -.74), (.2, .2, .13)), .2)
    for s in (-1, 1):
        d = smin(d, ell(p, (s * .5, -.44, -.36), (.28, .27, .24)), .2); d = smin(d, ell(p, (s * .97, .08, -.12), (.11, .15, .25)), .05); d = smax(d, -ell(p, (s * 1.07, .0, -.1), (.07, .09, .17)), .04); d = smin(d, ell(p, (s * 1.02, .03, -.12), (.03, .05, .06)), .03)
    d = smin(d, ell(p, (0, -.93, -.19), (.085, .1, .07)), .07); [None for s in (-1, 1)]
    for s in (-1, 1): d = smin(d, ell(p, (s * .06, -.92, -.2), (.045, .05, .04)), .03); d = smax(d, -ell(p, (s * .035, -.99, -.262), (.016, .03, .014)), .012)
    for s in (-1, 1):   # 눈두덩을 만들고 눈 모양으로 연다
        X = x - s * EX; Z = z - EZ; u = X / EW * s; d = smin(d, np.sqrt(X * X + (y - EY) ** 2 + Z * Z) - ER * 1.09, .1); op = np.maximum(np.maximum(Z - lid_top(u), lid_bot(u) - Z), np.abs(X) - EW * .99); op = np.maximum(op, y + .5); d = smax(d, -op, .022)
    mz = -.44 + .55 * x * x; mw, mh = (.22, .13) if smile > .95 else (.105, .15); mz = mz if smile > .95 else -.46 + .08 * np.sqrt(np.clip(1 - (x / mw) ** 2, 0, 1)); m = np.maximum((z - mz) / .02 * .02, -(z - (mz - mh * np.sqrt(np.clip(1 - (x / mw) ** 2, 0, 1))))); m = np.maximum(m, np.abs(x) - mw); m = np.maximum(m, y + .45); lipd = np.hypot(np.maximum(m, 0), 0); d = d - .025 * np.exp(-(m / .045) ** 2) * (y < -.4); d = smax(d, -m, .025); d = smax(d, -(-(y + .5)) * 0 - 9, .001) if 0 else d
    d = smin(d, cap(p, (0, .06, -.7), (0, .06, -1.25), .22), .08); sk = C(SK[who])
    def col(v):
        X, Y, Z = np.abs(v[:, 0]), v[:, 1], v[:, 2]; c = np.tile(sk, (len(v), 1)); bl = np.exp(-(((X - .52) / .2) ** 2 + ((Z + .3) / .17) ** 2)) * (Y < -.2) * .36 + np.exp(-(X / .12) ** 2 - ((Z + .17) / .1) ** 2) * (Y < -.8) * .4 + np.exp(-(((X - 1.03) / .09) ** 2)) * .35; c = c * (1 - bl[:, None]) + C('#ff6f5a') * bl[:, None]; mz = -.44 + .55 * X * X if smile > .95 else -.46 + .08 * np.sqrt(np.clip(1 - (X / mw) ** 2, 0, 1))
        ins = (X < .3) * (Y < -.3) * np.clip((-Y * 0 + 1), 0, 1); dm = np.maximum(np.maximum(Z - mz, (mz - mh * np.sqrt(np.clip(1 - (X / mw) ** 2, 0, 1))) - Z), X - mw); k = np.clip(-dm / .012 + .3, 0, 1) * ins; lp = np.exp(-((dm - .012) / .022) ** 2) * ins * .5; c = c * (1 - lp[:, None]) + C('#d9594c') * lp[:, None]; c = c * (1 - k[:, None]) + C('#5a1218') * k[:, None]
        if who == 'hero':
            for fx, fz in ((.38, -.2), (.47, -.26), (.55, -.19), (.44, -.14), (.6, -.27)): f = np.exp(-(((X - fx) / .016) ** 2 + ((Z - fz) / .014) ** 2)) * .35 * (Y < 0); c = c * (1 - f[:, None]) + C('#a8542a') * f[:, None]
        return np.clip(c, 0, 1)
    m_ = mat('#fff', .46, sss=.14, vcol=True, coat=.05); iso(d, lo, st, m_, col, parent=g)
    ball(.1 if smile <= .95 else .13, mat('#f0706a', .3, coat=.4, sss=.1), (1, .8, .42), parent=g, loc=(0, -.66, -.6))
    p, lo, st = grid((-.32, -.95, -.75), (.32, -.4, -.3), 90); x, y, z = p[..., 0], p[..., 1], p[..., 2]; mz = -.44 + .55 * x * x; t = np.maximum(np.maximum(z - mz - .01, mz - .062 - z), np.abs(np.hypot(x / .8, (y + .28) / .8) * .8 - .53) - .03); t = np.maximum(t, np.abs(x) - .19)
    if smile > .95: iso(smax(t, y + .5, .01), lo, st, mat('#fffaf2', .15, coat=.6), parent=g)
    for s in (-1, 1):
        eyeball(g, s * EX, who, (3, 0)); bz = .4 if smile > .5 else .4; bp = [(s * .15, -.92, bz + .03), (s * .3, -.91, bz + .08), (s * .52, -.77, bz + .0)]; hc = '#7d4120' if who == 'hero' else '#8c4726'; P = spline(bp, 10); K = len(P); L = []
        for i in range(420): u = rng.random(); q = P[int(u * (K - 1))]; w = .04 * (1 - u * .55) * (1 if who == 'hero' else .6); o = np.array([s * (.05 + .06 * u), .02, .035 - .05 * u]); t_ = np.linspace(0, 1, 5)[:, None]; L.append(q + np.array([0, -.005, rng.uniform(-w, w)]) + o * t_)
        curves(np.array(L), .0065 * (1 - .8 * np.linspace(0, 1, 5)[None]), C(hc)[None] * (.6 + .6 * rng.random((420, 1))), .5, g)
def B_(who, mood):
    global STRAND, FR
    g = empty((0, 0, 0), (0, 0, 9 if who == 'hero' else -9)); h = empty((0, 0, -.12), (0, -4 if who == 'hero' else 5, 0), g); h.scale = (.96,) * 3; headB(h, who, 1 if mood != 'talk' else .9); STRAND = True; FR = 11; hairA(h, who); STRAND = False; FR = 0; b = empty((0, 0, .07), parent=g); b.scale = (.96, .96, 1.04); bodyA(b, who, mat(SK[who], .46, sss=.14)); return g

# ── C: 동물 ──
AN = {'hero': dict(c='#b5713a', d='#8a4d24', l='#f3d3a4'), 'girl': dict(c='#fff4ea', d='#f3d9cc', l='#ffffff')}
def headC(g, who):
    k = AN[who]; p, lo, st = grid((-1.35, -1.35, -1.1), (1.35, 1.1, 1.15), 150); bv_ = who == 'hero'; d = ell(p, (0, 0, .05), (.94, .88, .9)); mz = -.3
    for s in (-1, 1): d = smin(d, ell(p, (s * .42, -.3, -.32), (.5, .48, .42)), .25); d = smin(d, ell(p, (s * .17, -.82, mz), (.25, .24, .2)), .1)
    d = smin(d, ell(p, (0, -.78, mz - .2), (.17, .2, .14)), .06)
    if bv_:
        for s in (-1, 1): d = smin(d, ell(p, (s * .8, .1, .66), (.2, .1, .2)), .06)
    a, b, w = C(k['c']), C(k['d']), C(k['l'])
    def col(v):
        X, Y, Z = np.abs(v[:, 0]), v[:, 1], v[:, 2]; q = np.clip(1.25 - np.sqrt(((X - .2) / .46) ** 2 + ((Z + .38) / .32) ** 2), 0, .4) / .4 * (Y < -.3); c = a[None] * (1 - q[:, None]) + w[None] * q[:, None]
        if bv_: t = np.clip((Z - .4) * 1.6, 0, .8)[:, None]; c = c * (1 - t) + b * t
        bl = np.exp(-(((X - .68) / .16) ** 2 + ((Z + .24) / .12) ** 2))[:, None] * (.55 if not bv_ else .4) * (Y < 0)[:, None]; return c * (1 - bl) + C('#ff8574') * bl
    o = iso(d, lo, st, mat('#fff', .8, vcol=True), col, parent=g); ex, ez = .43, .06
    def keep(v): e = np.hypot((np.abs(v[:, 0]) - ex) / .2, (v[:, 2] - ez) / .23) > 1; n = np.hypot(v[:, 0] / .13, (v[:, 2] + .13) / .1) > 1; m = ~((np.abs(v[:, 0]) < .1) & (v[:, 2] < mz - .12) & (v[:, 2] > mz - .36)); return (e & n & m) | (v[:, 1] > -.2)
    fur(o, 130000, lambda v: np.where((v[:, 1] < -.55) & (np.abs(v[:, 0]) < .42) & (v[:, 2] < .1), .04, .078), col, comb=(0, .1, -.6), rad=.0062, keep=keep, parent=g, glow=.05 if bv_ else .3); bvh = BVHTree.FromPolygons([v.co for v in o.data.vertices], [tuple(f.vertices) for f in o.data.polygons]); H = lambda x, z: bvh.ray_cast(Vector((x, -3, z)), Vector((0, 1, 0)))[0]
    for s in (-1, 1):
        q = H(s * ex, ez); n = Vector((s * .33, -1, .06)).normalized(); e = empty(q - n * -.0, parent=g); e.rotation_euler = n.to_track_quat('Z', 'Y').to_euler(); ball(.2, mat('#fff', .3), (.98, 1.12, .32), parent=e, loc=(0, 0, .0)); ball(.18, mat('#2a1208', .06, coat=1), (.98, 1.14, .42), parent=e, loc=(0, 0, .012)); i_ = ball(.15, mat('#8a4a1e' if bv_ else '#8a4030', .1, coat=1, emit=.12), (1, 1.0, .42), parent=e, loc=(0, -.045, .025)); ball(.115, mat('#160805', .08, coat=1), (1, 1.15, .42), parent=e, loc=(0, 0, .046))
        for hx, hy, r in ((-.055, .085, .052), (.06, -.07, .026)): ball(r, mat('#ffffff', .4, emit=1.5), (1, 1.15, .25), parent=e, loc=(hx, hy, .085))
        tube([(s * .3, H(s * .3, .42).y - .06, .4), (s * .42, H(s * .42, .46).y - .06, .45), (s * .55, H(s * .55, .4).y - .06, .4)], [.02, .032, .015], mat(hexmul(k['d'], .62 if bv_ else .8), .8), parent=g)
        for i in range(3): q = H(s * .3, mz + .02 - i * .05); tube([q, (s * .72, q.y + .02, mz + .1 - i * .09), (s * .98, q.y + .2, mz + .1 - i * .13)], [.008, .006, .002], mat('#fffaf0' if bv_ else '#cbb2a8', .4), parent=g)
    q = H(0, -.13); ball(.12, mat('#3a1a12' if bv_ else '#ff8f94', .16, coat=.9), (1.15, .7, .78), parent=g, loc=(0, q.y - .02, -.13)); ln = mat('#6a3420' if bv_ else '#b5606a', .7)
    y0 = H(0.02, mz - .1).y - .07; tube([(0, y0 + .01, -.2), (0, y0, mz - .06)], .013, ln, parent=g); [tube([(0, y0, mz - .06), (s * .1, y0 + .0, mz - .13), (s * .22, y0 + .05, mz - .07)], .015, ln, parent=g) for s in (-1, 1)]
    prism([(-.17, 0), (.17, 0), (.12, -.17), (0, -.2), (-.12, -.17)], .06, mat('#8c2430', .5), .02, parent=g, loc=(0, y0 + .06, mz - .13), rot=(84, 0, 0)); [box((.105, .05, .15), mat('#fffdf4', .15, coat=.8), .025, parent=g, loc=(s * .056, y0 + .005, mz - .18), rot=(4, 0, 0)) for s in (-1, 1)]
    if bv_:
        hero_cap(g, -8)
    else:
        for s in (-1, 1):   # 긴 귀(한쪽은 살짝 접힘)
            pts = [(s * .36, .05, .75), (s * .5, .05, 1.25), (s * .62, .02, 1.72)] if s < 0 else [(s * .36, .05, .75), (s * .58, .05, 1.28), (s * .98, -.12, 1.5), (s * 1.24, -.26, 1.22)]; p, lo, st = grid((min(0, s * 1.6), -.6, .5), (max(0, s * 1.6), .4, 2.1), 130); dd = path_sdf(p * np.array([1, 1.7, 1], 'f'), [(a_, b_ * 1.7, c_) for a_, b_, c_ in pts], [.17, .235, .22, .15]); dd = dd * .75; PS = spline(pts, 8)
            def ec(v, PS=PS): D_ = np.min(np.linalg.norm((v[:, None, [0, 2]] - PS[None][..., [0, 2]]), axis=2), 1); k_ = np.clip((.125 - D_) / .03, 0, 1) * (v[:, 1] < np.interp(v[:, 2], [.7, 2], [.03, -.02])); return a[None] * (1 - k_[:, None]) + C('#ffb3b0') * k_[:, None]
            eo = iso(dd, lo, st, mat('#fff', .8, vcol=True), ec, parent=g); fur(eo, 20000, .05, ec, comb=(0, 0, .8), parent=g, glow=.25)
        rb = mat('#ff5d62', .5, sheen=.4); c0 = np.array([-.36, -.22, .86])
        for s in (-1, 1): p, lo, st = grid((-.05, -.12, -.2), (.42, .12, .22), 50); x, z = p[..., 0], p[..., 2]; dd = np.hypot((x - .2) / .2, z / (.05 + .16 * np.clip(x / .3, 0, 1))) - 1; dd = smax(dd * .1, np.abs(p[..., 1]) - .035, .03); q = iso(dd, lo, st, rb, parent=empty(tuple(c0), (-14, 180 * (s < 0) - 12 * s, 0), g)); q.parent.scale = (1.15,) * 3
        ball(.085, rb, parent=g, loc=tuple(c0 + [0, -.05, 0]))
def C_(who, mood):
    g = empty((0, 0, 0), (0, 0, 9 if who == 'hero' else -9)); h = empty((0, 0, -.1), (0, -4 if who == 'hero' else 4, 0), g); headC(h, who); k = AN[who]
    p, lo, st = grid((-.5, -.5, -1.3), (.5, .5, -.6), 60); nk = iso(cap(p, (0, .05, -.7), (0, .03, -1.08), .33, .27), lo, st, mat(k['c'], .9), parent=g); fur(nk, 14000, .08, lambda v: np.tile(C(k['l']) * .5 + C(k['c']) * .5, (len(v), 1)), parent=g)
    bodyA(g, who, mat(k['c'], .9, sheen=.8, bump=('noise', .5, 40)))
    if who == 'hero':   # 비버 꼬리
        p, lo, st = grid((-.5, -.2, -1.1), (.5, .2, .3), 100); d = smax(ell(p, (0, 0, -.45), (.34, .09, .62)), -9 * np.ones_like(p[..., 0]), .01); d = d + .012 * np.maximum(np.sin(p[..., 0] * 26 + p[..., 2] * 26), np.sin(p[..., 0] * 26 - p[..., 2] * 26)) ; iso(d, lo, st, mat('#6b3d22', .55, coat=.2), parent=g, loc=(-.32, .42, -2.15), rot=(10, 62, 8))
    return g

# ── D: 만화풍 ── 두 단계 명암 + 외곽선
_mat = lib.mat
def toon(col, rough=.45, metal=0, coat=0, sss=0, bump=None, vcol=False, emit=0, **k):
    key = ('toon', str(col), metal, coat > .5, vcol, emit)
    if key in lib._m:
        try: lib._m[key].name; return lib._m[key]
        except ReferenceError: pass
    m = bpy.data.materials.new('t'); nt = m.node_tree; N, L = nt.nodes, nt.links; N.clear(); o = N.new('ShaderNodeOutputMaterial'); e = N.new('ShaderNodeEmission'); L.new(e.outputs[0], o.inputs[0]); base = None
    if vcol: base = N.new('ShaderNodeVertexColor'); base.layer_name = 'Col'; base = base.outputs[0]
    finish(nt, e, base, lin(col), metal, coat > .5, emit); lib._m[key] = m; return m
def finish(nt, e, base, col, metal=0, shiny=False, emit=0):
    N, L = nt.nodes, nt.links; geo = N.new('ShaderNodeNewGeometry'); dt = N.new('ShaderNodeVectorMath'); dt.operation = 'DOT_PRODUCT'; dt.inputs[1].default_value = Vector((-.5, -.72, .62)).normalized(); L.new(geo.outputs['Normal'], dt.inputs[0]); r = N.new('ShaderNodeValToRGB'); r.color_ramp.interpolation = 'CONSTANT'; E = r.color_ramp.elements
    st = [(0, (.55, .42, .5)), (.52, (1, 1, 1))]; 
    if metal: st = [(0, (.4, .4, .5)), (.45, (.72, .74, .8)), (.62, (1, 1, 1)), (.86, (1.5, 1.5, 1.4))]
    elif shiny: st += [(.975, (1.45, 1.35, 1.3))]
    while len(E) < len(st): E.new(.5)
    for q, (x, c) in zip(E, st): q.position = x; q.color = c + (1,)
    ma = N.new('ShaderNodeMapRange'); ma.inputs[1].default_value = -1; ma.inputs[2].default_value = 1; L.new(dt.outputs['Value'], ma.inputs[0]); L.new(ma.outputs[0], r.inputs[0]); x = N.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; x.inputs[0].default_value = 0 if emit else 1; x.clamp_result = True
    if base: L.new(base, x.inputs[6])
    else: x.inputs[6].default_value = col
    L.new(r.outputs[0], x.inputs[7]); L.new(x.outputs[2], e.inputs[0])
def toon_face(skin, tex, rough=.5):
    m = bpy.data.materials.new('f'); nt = m.node_tree; N, L = nt.nodes, nt.links; N.clear(); o = N.new('ShaderNodeOutputMaterial'); e = N.new('ShaderNodeEmission'); L.new(e.outputs[0], o.inputs[0]); t = N.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(tex); uv = N.new('ShaderNodeUVMap'); L.new(uv.outputs[0], t.inputs[0]); a = N.new('ShaderNodeVertexColor'); a.layer_name = 'Front'; s = N.new('ShaderNodeSeparateColor'); L.new(a.outputs[0], s.inputs[0]); mu = N.new('ShaderNodeMath'); mu.operation = 'MULTIPLY'; L.new(s.outputs[0], mu.inputs[0]); L.new(t.outputs[1], mu.inputs[1]); e0 = N.new('ShaderNodeEmission'); finish(nt, e0, None, lin(skin)); src = e0.inputs[0].links[0].from_socket; N.remove(e0); x = N.new('ShaderNodeMix'); x.data_type = 'RGBA'; L.new(mu.outputs[0], x.inputs[0]); L.new(src, x.inputs[6]); L.new(t.outputs[0], x.inputs[7]); L.new(x.outputs[2], e.inputs[0]); return m
def outline(th=.02, col='#3a1c14'):
    m = bpy.data.materials.new('o'); nt = m.node_tree; N, L = nt.nodes, nt.links; N.clear(); o = N.new('ShaderNodeOutputMaterial'); e = N.new('ShaderNodeEmission'); e.inputs[0].default_value = lin(col); tr = N.new('ShaderNodeBsdfTransparent'); mx = N.new('ShaderNodeMixShader'); ge = N.new('ShaderNodeNewGeometry'); lp = N.new('ShaderNodeLightPath'); L.new(ge.outputs['Backfacing'], mx.inputs[0]); L.new(e.outputs[0], mx.inputs[1]); L.new(tr.outputs[0], mx.inputs[2]); L.new(mx.outputs[0], o.inputs[0]); dg = bpy.context.evaluated_depsgraph_get(); dg.update()
    for ob in [a for a in bpy.data.objects if a.type == 'MESH']:
        ev = ob.evaluated_get(dg); me = bpy.data.meshes.new_from_object(ev); orient(me); mw = ev.matrix_world.copy(); n = len(me.vertices); v = np.empty(n * 3, 'f'); me.vertices.foreach_get('co', v); v = v.reshape(-1, 3); nn = np.empty(n * 3, 'f'); me.vertex_normals.foreach_get('vector', nn); nn = nn.reshape(-1, 3); M = np.array(mw); W = v @ M[:3, :3].T + M[:3, 3]; NN = nn @ np.linalg.inv(M[:3, :3]); NN /= np.linalg.norm(NN, axis=1)[:, None] + 1e-9; me.vertices.foreach_set('co', (W + NN * th).astype('f').ravel()); me.materials.clear(); me.materials.append(m); me.flip_normals(); q = bpy.data.objects.new('ol', me); bpy.context.collection.objects.link(q)
def D_(who, mood):
    global mat, face_mat, FACE, SK; lib.mat = toon; mat = toon; f0 = face_mat; face_mat = toon_face; F0 = FACE; FACE = FACE + 'D'
    bpy.context.scene.view_settings.view_transform = 'Standard'; bpy.context.scene.cycles.use_denoising = False
    g = empty((0, 0, -.32), (0, 0, 9 if who == 'hero' else -9)); g.scale = (1.0,) * 3; h = empty((0, 0, .1), (0, -5 if who == 'hero' else 6, 0), g); h.scale = (1.14,) * 3; headA(h, who, mood); hairA(h, who); b = empty((0, 0, -.2), parent=g); b.scale = (.88, .88, .8); bodyA(b, who, mat(SK[who])); bpy.context.view_layer.update(); outline(); lib.mat = _mat; mat = _mat; face_mat = f0; FACE = F0
def bust(st, w=400, h=440):   # 대화 창에 들어가는 상반신
    stage(w, h, {'D': 3.35, 'C': 3.6}.get(st, 3.05), {'C': -.1}.get(st, -.45), 1.25 if st == 'C' else 1)
if __name__ == '__main__':
    for a in sys.argv[1:]:
        st, who, mood, *b = a.split(':'); L_ = 1.3 if st == 'C' else 1
        if b: bust(st)
        else: stage(z=-.72 if st == 'C' and who == 'girl' else -.9, width=4.5, lift=L_)
        globals()[{'A': 'A', 'B': 'B_', 'C': 'C_', 'D': 'D_'}[st]](who, mood); render(f'p/{st}_{who}' + ('_bust' if b else ''), 96)
