"""판 바탕에 쓰는 질감을 계산으로 만든다. 사진이나 남의 그림은 쓰지 않는다. python textures.py <폴더>"""
import numpy as np, sys
from PIL import Image
O = sys.argv[1]; R = np.random.default_rng(7)
def noise(h, w, fy, fx, oct=5, p=.5):                       # 이어 붙여도 티가 안 나는 잡음
    o = np.zeros((h, w)); a = 1; t = 0
    for k in range(oct):
        ny, nx = max(1, int(fy * 2**k)), max(1, int(fx * 2**k)); g = R.random((ny, nx)); y = np.arange(h) * ny / h; x = np.arange(w) * nx / w; i, j = y.astype(int), x.astype(int); u, v = y - i, x - j; u, v = u*u*(3-2*u), v*v*(3-2*v); u = u[:, None]; v = v[None]
        A = g[i % ny][:, j % nx]; B = g[i % ny][:, (j+1) % nx]; C = g[(i+1) % ny][:, j % nx]; D = g[(i+1) % ny][:, (j+1) % nx]; o += a * ((A*(1-v)+B*v)*(1-u) + (C*(1-v)+D*v)*u); t += a; a *= p
    return o / t
def mix(c, v): c = np.array(c, float); v = np.clip(v, 0, 1) * (len(c)-1); i = np.minimum(v.astype(int), len(c)-2); f = (v-i)[..., None]; return c[i]*(1-f)+c[i+1]*f
def save(a, n, q=82): Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(f'{O}/{n}.webp', quality=q, method=6)
n = 320                                                      # 천: 잔털과 짜임. 회색으로 만들어 색은 CSS가 입힌다
f = .5 + (R.random((n, n))-.5)*.3 + (noise(n, n, 80, 80, 2)-.5)*.2; y, x = np.mgrid[:n, :n]; f += .05*np.sin(x*np.pi/2)*np.sin(y*np.pi/2); save(np.repeat((f*255)[..., None], 3, 2), 'felt', 60)
h, w = 900, 900                                              # 나무: 나이테가 세로로 흐르는 판재
base = noise(h, w, 2, 7, 3); ring = np.sin((base*9 + np.linspace(0, 7, w)[None])*6.283*1.5)*.5+.5; fib = noise(h, w, 7, 260, 3); pore = (noise(h, w, 26, 420, 2) > .73)*.22; v = .2+ring*.3+fib*.55-pore; save(mix([(120, 76, 36), (176, 122, 66), (208, 158, 96), (226, 182, 122)], v), 'wood', 80)
v = noise(h, 420, 3, 5, 3); r2 = np.sin((v*7+np.linspace(0, 4, 420)[None])*6.283)*.5+.5; save(mix([(24, 12, 7), (52, 27, 15), (84, 46, 26)], .15+r2*.35+noise(h, 420, 6, 160, 3)*.5), 'walnut', 78)
m = noise(420, 420, 210, 2, 2)*.6+noise(420, 420, 420, 6, 1)*.4; save(mix([(92, 101, 110), (148, 158, 167), (196, 204, 210)], m), 'steel', 74)
a = noise(600, 600, 4, 4, 6, .55); b = noise(600, 600, 3, 3, 6, .55); vein = 1-np.clip(np.abs(np.sin((a*3+b*2.2)*6.283))*3.2, 0, 1); save(mix([(26, 30, 37), (44, 50, 60), (150, 158, 170)], noise(600, 600, 5, 5, 5)*.42+vein*.42), 'marble', 80)
