# 도트 그림의 픽셀 칸을 다시 맞춰 또렷하게 만들어요(압축으로 번진 칸 경계를 지워요)
# 실행: games/tech-card-quest 폴더에서  python3 design/regrid.py 원본.webp 결과.webp
# 1) 밝기 변화가 되풀이되는 간격(칸 크기)과 시작 위치를 푸리에 변환으로 찾고
# 2) 칸마다 가운데 부분의 중앙값 색 하나로 칠해요
import sys
import numpy as np
from PIL import Image


def find_grid(g, lo=5, hi=40):
    g = g - g.mean()
    n = np.arange(len(g))
    best = max((abs((g * np.exp(2j * np.pi * n / p)).sum()), p) for p in np.arange(lo, hi, 0.01))
    p = best[1]
    ph = np.angle((g * np.exp(-2j * np.pi * n / p)).sum())
    off = (ph / (2 * np.pi) * p) % p          # 칸 경계가 놓이는 위치
    return p, off


def regrid(im):
    a = np.asarray(im.convert('RGB')).astype(float)
    L = a.mean(axis=2)
    px, ox = find_grid(np.abs(np.diff(L, axis=1)).sum(axis=0))
    py, oy = find_grid(np.abs(np.diff(L, axis=0)).sum(axis=1))
    H, W = L.shape
    xs = np.arange(ox + .5 - px, W, px); ys = np.arange(oy + .5 - py, H, py)   # 칸 경계(diff는 반 칸 밀려 있어요)
    out = a.copy()
    for y0, y1 in zip(ys[:-1], ys[1:]):
        for x0, x1 in zip(xs[:-1], xs[1:]):
            Y0, Y1, X0, X1 = max(0, round(y0)), min(H, round(y1)), max(0, round(x0)), min(W, round(x1))
            if Y1 <= Y0 or X1 <= X0:
                continue
            my, mx = (Y1 - Y0) // 4, (X1 - X0) // 4
            core = a[Y0 + my:Y1 - my or None, X0 + mx:X1 - mx or None].reshape(-1, 3)
            if not len(core):
                core = a[Y0:Y1, X0:X1].reshape(-1, 3)
            out[Y0:Y1, X0:X1] = np.median(core, axis=0)
    return Image.fromarray(out.clip(0, 255).astype(np.uint8)), (px, ox, py, oy)


if __name__ == '__main__':
    img, g = regrid(Image.open(sys.argv[1]))
    img.save(sys.argv[2], lossless=True)
    print('grid', [round(v, 2) for v in g])
