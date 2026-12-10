# 주인공 원본(흰 배경) → 투명 배경 스프라이트
# 실행: games/tech-card-quest 폴더에서  python3 design/cut-background.py
#
# 1) 테두리와 이어진 흰 배경 + 몸 안에 갇힌 순백 빈틈(팔과 몸 사이 등)을 지운다.
#    실험복처럼 흰 옷은 밝기 평균이 낮아(약 245) 남고, 빈틈(약 253)만 지워진다.
# 3) 마지막에 pixelize.py로 진짜 픽셀 격자(4배 확대)로 바꾼다.
# 2) full: 머리 꼭대기~발끝 길이를 모두 같게 맞추고 발을 바닥선에 맞춘다.
#    portrait: 머리 크기를 모두 같게 맞춘 정사각 초상화.
import numpy as np
from PIL import Image
from scipy import ndimage as nd
from pixelize import pixelize

SRC = 'design/source/'
OUT = 'assets/heroes/'
# 원본 좌표(전신 1333x2000, 상반신 2000x2000): full=(머리 꼭대기 y, 발끝 y), bust=(얼굴 중심 x, 머리 꼭대기 y, 턱 y)
GEO = {
    'manu': {'full': (120, 1947), 'bust': (1020, 120, 800)},
    'cons': {'full': (135, 1895), 'bust': (940, 300, 880)},
    'tran': {'full': (124, 1895), 'bust': (1060, 180, 860)},
    'ict':  {'full': (205, 1890), 'bust': (980, 260, 920)},
    'bio':  {'full': (185, 1915), 'bust': (1200, 280, 980)},
}
# 지우면 안 되는 흰 부분(안경알 등)이 있는 영역: (x0, y0, x1, y1), 원본 좌표
KEEP = {
    'ict-full': [(560, 380, 850, 640)],
    'ict-bust': [(700, 780, 1180, 1060)],
}
BODY_H = 680      # full: 머리~발 픽셀 높이
PORTRAIT = 512    # 초상화 한 변


def cutout(path, bust, keep=()):
    im = np.asarray(Image.open(path).convert('RGB')).astype(int)
    lo, hi = im.min(axis=2), im.max(axis=2)
    white = (lo >= 232) & ((hi - lo) < 14)
    lab, n = nd.label(white)
    edge = set(np.unique(lab[0, :])) | set(np.unique(lab[:, 0])) | set(np.unique(lab[:, -1]))
    if not bust:
        edge |= set(np.unique(lab[-1, :]))
    edge.discard(0)
    bg = np.isin(lab, list(edge))
    # 갇힌 빈틈: 순백에 가까운(평균 ≥ 251.5) 덩어리만
    means = nd.mean(im.mean(axis=2), lab, range(1, n + 1))
    cents = nd.center_of_mass(np.ones_like(lab), lab, range(1, n + 1))
    def kept(c):
        return any(x0 <= c[1] <= x1 and y0 <= c[0] <= y1 for x0, y0, x1, y1 in keep)
    holes = [i + 1 for i, m in enumerate(means)
             if m >= 251.5 and (i + 1) not in edge and not kept(cents[i])]
    bg |= np.isin(lab, holes)
    near = lo >= 205
    for _ in range(2):  # 흰 테두리(헤일로) 정리
        bg |= nd.binary_dilation(bg) & near
    alpha = np.where(bg, 0, 255).astype(np.uint8)
    fg = alpha > 0
    l2, n2 = nd.label(fg)
    sizes = nd.sum(fg, l2, range(1, n2 + 1))
    for i, s in enumerate(sizes, 1):
        if s < 60:
            alpha[l2 == i] = 0
    return Image.fromarray(np.dstack([im.astype(np.uint8), alpha]), 'RGBA')


def main():
    fulls = {}
    for k, g in GEO.items():
        # 전신: 같은 키로 맞추고 발끝을 바닥에
        top, feet = g['full']
        img = cutout(f'{SRC}{k}-full.webp', False, KEEP.get(f'{k}-full', ()))
        s = BODY_H / (feet - top)
        img = img.resize((round(img.width * s), round(img.height * s)), Image.LANCZOS)
        bb = img.getbbox()
        fulls[k] = (img.crop((bb[0], bb[1], bb[2], round(feet * s))), round(feet * s) - bb[1])
        # 초상화: 머리 크기 통일, 머리 위 여백 일정
        cx, htop, chin = g['bust']
        head = chin - htop
        side = round(head * 1.75)
        x0, y0 = round(cx - side / 2), round(htop - head * 0.22)
        b = cutout(f'{SRC}{k}-bust.webp', True, KEEP.get(f'{k}-bust', ()))
        canvas = Image.new('RGBA', (side, side))
        canvas.paste(b.crop((x0, y0, x0 + side, y0 + side)), (0, 0))
        pixelize(canvas.resize((PORTRAIT, PORTRAIT), Image.LANCZOS)).save(f'{OUT}{k}-portrait.webp', lossless=True)
    H = max(h for _, h in fulls.values())
    for k, (img, h) in fulls.items():
        canvas = Image.new('RGBA', (img.width, H))
        canvas.paste(img, (0, H - img.height))
        pixelize(canvas).save(f'{OUT}{k}-full.webp', lossless=True)
        print(k, 'full', canvas.size)


if __name__ == '__main__':
    main()
