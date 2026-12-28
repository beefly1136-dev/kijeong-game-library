"""판 위에 놓는 물건의 투명 배경 그림: 금돼지 저금통, 바위와 받침대, 회전식 약실, 권총. scenes.py의 재료를 함께 쓴다.
   DP_FONTS=글꼴폴더 python props.py <그림,...> <출력폴더> [표본수]"""
import sys, math, random, bpy
from scenes import *; import scenes as S
from mathutils import Vector, noise as nz
def base(w, h, world=(.02, .022, .03), key=1):
    S.start((.02, .02, .02), key, world); s = bpy.context.scene; s.render.resolution_x = w; s.render.resolution_y = h; s.render.film_transparent = True; return s
def nofloor():
    for o in list(bpy.data.objects):
        if o.type == 'MESH' and o.dimensions.x > 9: bpy.data.objects.remove(o)
def ortho(loc, tgt, scale): c = cam(loc, tgt, 50); c.data.type = 'ORTHO'; c.data.ortho_scale = scale; return c
def pigp():
    base(640, 480); nofloor(); C.gold.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.95, .64, .24, 1); pig((0, 0, 0), -.22, C.gold, 1.12); area((-2, -5, 4), (0, 0, .7), 2.4, 420, (1, .9, .75)); area((2, -3, -2), (0, 0, .5), 4, 120, (1, .7, .4)); ortho((.16, -6, 4.2), (.16, 0, .78), 2.52)
def granite(tone, seed):
    m = mat('gr%d' % seed, tone, 0, .9, .08, 38, 1); n = m.node_tree.nodes; l = m.node_tree.links; p = n['Principled BSDF']; tc = n.new('ShaderNodeTexCoord'); a = n.new('ShaderNodeTexNoise'); a.inputs['Scale'].default_value = 7; a.inputs['Detail'].default_value = 12; a.inputs['Roughness'].default_value = .72; r = n.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .36; r.color_ramp.elements[0].color = (*[c*.14 for c in tone], 1); r.color_ramp.elements[1].position = .64; r.color_ramp.elements[1].color = (*[min(1, c*1.7) for c in tone], 1); l.new(tc.outputs['Object'], a.inputs['Vector']); l.new(a.outputs[0], r.inputs[0]); l.new(r.outputs[0], p.inputs['Base Color']); return m
def rock(k):
    """앞에 매끈한 돌판을 박은 바위 한 층. 네 장 모두 크기와 놓인 자리가 같아 쌓아도 어긋나지 않는다"""
    tone = [(.21, .19, .17), (.17, .185, .21), (.23, .195, .145), (.17, .18, .165)][k]; base(680, 260, (.05, .055, .07), 1.1); nofloor(); m = granite(tone, k); W, H, D = 3.2, .8, 1.5
    bpy.ops.mesh.primitive_cube_add(size=1); o = bpy.context.object; o.scale = (W, D, H); bpy.ops.object.transform_apply(scale=True); o.data.materials.append(m)
    b = o.modifiers.new('b', 'BEVEL'); b.width = .11; b.segments = 3; q = o.modifiers.new('r', 'REMESH'); q.mode = 'VOXEL'; q.voxel_size = .016; q.use_smooth_shade = True
    for sc, st, ty in((.62, .2, 'VORONOI'), (.2, .06, 'CLOUDS'), (.07, .022, 'CLOUDS')):
        t = bpy.data.textures.new('t', ty); t.noise_scale = sc; d = o.modifiers.new('d', 'DISPLACE'); d.texture = t; d.strength = st; d.mid_level = .5; e = empty((k*3.1, k*1.7, k)); d.texture_coords = 'OBJECT'; d.texture_coords_object = e
    pl = mat('pl', (.012, .013, .016), 0, .2, .05, 30, .06, coat=.5); f = lambda w, h, t, z, mm, r: poly(rr(w, h, r), t, mm, (0, z, 0), (PI/2, 0, 0), bv=.012); f(1.86, .7, .16, -.78, C.gold, .13); f(1.76, .6, .16, -.795, pl, .1)
    area((-4, -2.6, 3.4), (0, 0, 0), 1.1, 420, (1, .86, .66)); area((4.5, -2, .6), (0, 0, 0), 1.2, 170, (.55, .72, 1)); ortho((0, -8, 1.75), (0, 0, .02), 3.62)
def plinth(k):
    base(680, 450, (.05, .055, .07), 1.1); nofloor(); c = [C.red, C.green, C.blue][k]
    lathe('p', [(0, -1.1), (1.5, -1.1), (1.5, -.95), (1.3, -.86), (1.12, -.7), (1.05, -.1), (1.18, .06), (1.62, .16), (1.62, .3), (0, .3)], C.black, seg=96, bv=.02); lathe('t', [(1.62, .3), (1.66, .32), (1.66, .4), (1.62, .42), (1.36, .42), (1.36, .3)], c, seg=96, bv=.015); lathe('in', [(1.36, .4), (0, .4)], mat('top', [(.10, .012, .01), (.008, .06, .025), (.01, .03, .09)][k], 0, .8, .1, 40, .4), seg=96); lathe('rg', [(1.0, .4), (1.03, .4), (1.03, .407), (1.0, .407)], C.gold, seg=96, bv=.002)
    for r, z in((1.635, .27), (1.09, -.18), (1.5, -.93)): lathe('g', [(r-.02, z), (r+.025, z), (r+.025, z+.05), (r-.02, z+.05)], C.gold, seg=96, bv=.006)
    area((-3, -5, 4), (0, 0, 0), 2.5, 420, (1, .88, .7)); area((4, -4, 1), (0, 0, -.3), 2, 160, (.6, .75, 1)); ortho((0, -8, 1.75), (0, 0, -.3), 3.62)
def cyl(n):
    """위에서 본 약실. 구멍 0번이 맨 위에 오고 시계 방향으로 놓인다"""
    base(760, 760, (.06, .065, .08), .9); nofloor(); R = 1.5; q = {4: .74, 5: .86, 6: .93}[n]; hr = {4: .42, 5: .38, 6: .33}[n]; pts = []; v = 96*n
    for i in range(v): a = 2*PI*i/v; d = abs(((a*n/(2*PI)) % 1)-.5)*2*PI/n; r = R-.2*max(0, 1-(d*R/.4)**2)**.5; pts.append((r*math.sin(a+0), r*math.cos(a+0)))
    b = poly(pts[::-1], .9, C.steel, bv=.03); b.modifiers.remove(b.modifiers['n']); b.data.polygons.foreach_set('use_smooth', [False]*len(b.data.polygons))
    for k in range(n):
        a = 2*PI*k/n; x, y = math.sin(a)*q*1.02, math.cos(a)*q*1.02; h = lathe('h', [(0, -.1), (hr, -.1), (hr, 1.2), (0, 1.2)], C.gun, (x, y, 0), 64); h.hide_render = True; m = b.modifiers.new('x', 'BOOLEAN'); m.object = h; m.operation = 'DIFFERENCE'; m.solver = 'EXACT'; lathe('rim', [(hr, .87), (hr+.045, .905), (hr+.045, .925), (hr, .925)], C.gold, (x, y, 0), 64, bv=.005); disc(hr, .2, C.black, (x, y, 0))
    lathe('ax', [(0, .9), (.26, .9), (.26, .97), (.17, 1.02), (.17, 1.08), (0, 1.08)], C.gun, seg=64, bv=.012); lathe('ag', [(.26, .9), (.3, .9), (.3, .93), (.26, .93)], C.gold, seg=64, bv=.004)
    area((-3.4, 3.4, 4.5), (0, 0, .6), 1.6, 330, (1, .86, .66)); area((4, -3, 4), (0, 0, .6), 2, 160, (.55, .72, 1)); ortho((0, 0, 9), (0, 0, 0), 3.16)
def cyl4(): cyl(4)
def cyl5(): cyl(5)
def cyl6(): cyl(6)
def shell():
    base(260, 260, (.08, .08, .09), .8); nofloor(); lathe('s', [(0, 0), (1, 0), (1, .12), (.9, .16), (.86, .12), (0, .12)], C.gold, seg=96, bv=.02); lathe('p', [(0, .12), (.34, .12), (.34, .17), (.3, .19), (0, .19)], C.gold2, seg=64, bv=.012); lathe('r', [(.37, .1), (.41, .1), (.41, .14), (.37, .14)], C.black, seg=64); area((-3, 3, 3), (0, 0, 0), 1.6, 200, (1, .9, .7)); ortho((0, 0, 9), (0, 0, 0), 2.06)
def gun():
    """옆에서 본 회전식 권총. 총구는 왼쪽을 향한다"""
    base(1200, 720, (.05, .055, .07), 1); nofloor(); st = C.steel; dk = C.gun; X = PI/2; side = lambda p, t, m, bv=.03: poly(p, t, m, (0, t/2, 0), (X, 0, 0), bv=bv)
    side([(-.75, -.42), (.95, -.42), (1.12, -.62), (1.5, -.55), (1.42, .1), (1.2, .42), (.95, .56), (-.75, .56), (-.86, .4), (-.86, -.3)], .36, dk)
    b = lathe('br', [(.13, -.8), (.235, -.8), (.235, -3.0), (.21, -3.06), (.13, -3.06), (.12, -2.6)], st, seg=64, bv=.012); b.rotation_euler = (0, PI/2, 0); b.location = (0, 0, .28); side([(-2.96, .44), (-.7, .44), (-.7, .6), (-2.96, .55)], .12, dk, .015); side([(-2.95, .53), (-2.66, .53), (-2.72, .74), (-2.84, .74)], .07, C.gold, .01); side([(-2.5, -.16), (-.8, -.16), (-.8, .1), (-2.42, .1)], .24, dk, .05)
    n = 6; v = 192; pts = []
    for i in range(v): a = 2*PI*i/v; d = abs(((a*n/(2*PI)) % 1)-.5)*2*PI/n; r = .56-.09*max(0, 1-(d*.56/.15)**2)**.5; pts.append((r*math.cos(a), r*math.sin(a)))
    cy = poly(pts, 1.08, st, (-.6, 0, .08), (0, PI/2, 0), bv=.03)
    for z in(-.56, .4): g = lathe('g', [(.5, 0), (.572, 0), (.572, .04), (.5, .04)], C.gold, seg=96, bv=.006); g.rotation_euler = (0, PI/2, 0); g.location = (z, 0, .08)
    gr = [(1.02, -.5), (1.5, -.42), (1.72, -.9), (1.98, -1.75), (1.9, -1.98), (1.42, -2.02), (1.3, -1.86), (1.22, -1.2)]; side(gr, .44, mat('wd', (.16, .055, .022), 0, .3, .08, 14, .15, coat=.6), .13); m = lathe('md', [(0, 0), (.1, 0), (.1, .03), (0, .03)], C.gold, seg=48, bv=.008); m.rotation_euler = (X, 0, 0); m.location = (1.52, -.22, -1.1)
    pt = [(.42+.42*math.cos(a), -.74+.4*math.sin(a)) for a in(PI*(.98+.92*i/18) for i in range(19))]
    for p, q in zip(pt, pt[1:]): cap((p[0], 0, p[1]), (q[0], 0, q[1]), .045, .045, dk, seg=16)
    cap((pt[-1][0], 0, pt[-1][1]), (1.02, 0, -.5), .045, .045, dk, seg=16); cap((0, 0, -.42), (0, 0, -.8), .045, .045, dk, seg=16); tr = [(.5, -.42), (.46, -.62), (.38, -.76), (.3, -.84)]; [cap((p[0], 0, p[1]), (q[0], 0, q[1]), .05, .042, C.gold, seg=16) for p, q in zip(tr, tr[1:])]
    side([(1.02, .3), (1.28, .28), (1.4, .62), (1.7, .82), (1.62, .92), (1.3, .86), (1.1, .62)], .13, C.gold, .02)
    area((-3, -5, 4), (0, 0, 0), 3, 480, (1, .88, .7)); area((3, -5, -1.5), (0, 0, -.4), 2.5, 160, (.55, .7, 1)); ortho((-.55, -9, .6), (-.55, 0, -.6), 5.3)
if __name__ == '__main__':
    out = sys.argv[2]; G = globals(); S.SPP = int(sys.argv[3]) if len(sys.argv) > 3 else 40
    for n in sys.argv[1].split(','): (G[n] if n in G and not n[-1:].isdigit() or n[:3] == 'cyl' else (lambda n=n: G[n[:-1]](int(n[-1]))))(); render(f'{out}/{n}.png'); print('완성', n, flush=True)
