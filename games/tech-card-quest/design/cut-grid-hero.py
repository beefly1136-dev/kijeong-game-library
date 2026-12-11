# 칸이 굵은 도트 원본(강태오)을 진짜 칸 단위로 읽어 정수배로 키워서, 칸 경계가 번지지 않는 또렷한 스프라이트를 만들어요
# 실행: games/tech-card-quest 폴더에서 cut-background.py 다음에  python3 design/cut-grid-hero.py
# 1) regrid.find_grid로 칸 크기·시작 위치를 찾아 칸마다 가운데 색 하나만 읽어 작은 그림(칸 1개 = 1픽셀)을 만들고
# 2) 흰 배경(테두리와 이어진 흰 칸 + 몸 안에 갇힌 순백 칸)을 지운 뒤
# 3) 전신은 ×8, 초상화는 머리 크기에 맞춰 최근접 확대해요(다른 대원과 같은 바닥선·캔버스 높이)
import numpy as np
from PIL import Image
from scipy import ndimage as nd
from regrid import find_grid

SRC, OUT = 'design/source/', 'assets/heroes/'
K = 'manu'
FULL_SCALE = 8        # 칸 1개 = 8픽셀 → 머리~발 약 1330픽셀(다른 대원 1360과 비슷)
CANVAS_H = 1427       # cut-background.py가 만든 다른 대원 전신 높이
PORTRAIT = 768


def cells(path, hi=40):
    a = np.asarray(Image.open(path).convert('RGB')).astype(float)
    L = a.mean(axis=2)
    px, ox = find_grid(np.abs(np.diff(L, axis=1)).sum(axis=0), hi=hi)
    py, oy = find_grid(np.abs(np.diff(L, axis=0)).sum(axis=1), hi=hi)
    xs = np.arange(ox + .5, a.shape[1] - px / 2, px)[:-1] + px / 2   # 칸 가운데
    ys = np.arange(oy + .5, a.shape[0] - py / 2, py)[:-1] + py / 2
    r = int(min(px, py) / 4)
    g = np.empty((len(ys), len(xs), 3))
    for j, y in enumerate(ys):
        for i, x in enumerate(xs):
            y0, x0 = int(round(y)), int(round(x))
            g[j, i] = np.median(a[y0 - r:y0 + r + 1, x0 - r:x0 + r + 1].reshape(-1, 3), axis=0)
    return g, (px, py)


def cut(g):
    lo, hi = g.min(axis=2), g.max(axis=2)
    white = (lo >= 228) & ((hi - lo) < 16)
    lab, n = nd.label(white)
    edge = set(np.unique(np.r_[lab[0], lab[-1], lab[:, 0], lab[:, -1]])) - {0}
    bg = np.isin(lab, list(edge))
    means = nd.mean(g.mean(axis=2), lab, range(1, n + 1))
    bg |= np.isin(lab, [i + 1 for i, m in enumerate(means) if m >= 250 and (i + 1) not in edge])
    alpha = np.where(bg, 0, 255).astype(np.uint8)
    return Image.fromarray(np.dstack([g.clip(0, 255).astype(np.uint8), alpha]), 'RGBA')


def main():
    g, (px, py) = cells(f'{SRC}{K}-full.webp')
    im = cut(g)
    bb = im.getbbox()
    body = im.crop(bb)
    full = body.resize((body.width * FULL_SCALE, body.height * FULL_SCALE), Image.NEAREST)
    canvas = Image.new('RGBA', (full.width, CANVAS_H))
    canvas.paste(full, (0, CANVAS_H - full.height))
    canvas.save(f'{OUT}{K}-full.webp', lossless=True)
    # 초상화: 따로 그린 상반신(manu-bust.webp)을 칸 단위로 읽어 64칸 정사각 → ×12로 768
    # 머리 꼭대기 166, 턱 980, 얼굴 가운데 x 980(원본 2000px 좌표) — 다른 대원처럼 머리가 위쪽 절반을 채우게
    gb, (bx, by) = cells(f'{SRC}{K}-bust.webp')   # 상반신은 칸이 약 20.8px(전신의 2배)
    bust = cut(gb)
    side = PORTRAIT // 12
    top, cx = 166 / by, 980 / bx
    x0, y0 = round(cx - side / 2), round(top - 5)
    por = bust.crop((x0, y0, x0 + side, y0 + side)).resize((PORTRAIT, PORTRAIT), Image.NEAREST)
    por.save(f'{OUT}{K}-portrait.webp', lossless=True)
    print('grid', round(px, 2), round(py, 2), 'cells', g.shape[:2], 'full', canvas.size, 'bust grid', round(bx, 2), 'portrait cells', side)


if __name__ == '__main__':
    main()
