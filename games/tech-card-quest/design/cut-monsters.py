# 몬스터 원본(흰 배경) → 투명 배경 스프라이트
# 실행: games/tech-card-quest 폴더에서  python3 design/cut-monsters.py
# 1) 주인공과 같은 방식으로 흰 배경과 갇힌 흰 빈틈을 지운다.
# 2) (UNMIX 몬스터만) 연기·빛 번짐처럼 흰 배경에 섞인 가장자리는 흰색을 빼서 반투명으로 만든다.
# 3) 몬스터 둘레에 맞춰 자르고 높이를 MON_H로 맞춘다(화면 크기는 게임이 정함).
import sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
sys.path.insert(0, 'design')
from importlib import import_module
cutout = import_module('cut-background').cutout
from pixelize import pixelize

SRC = 'design/source/mon-'
OUT = 'assets/monsters/'
KEYS = ['gear', 'mimic', 'concrete', 'smoke', 'jam', 'angler', 'virus', 'pest', 'boss', 'pipe', 'mold', 'core', 'titan',
        'overheat', 'plastic', 'sinkhole', 'noise', 'ice', 'tire', 'fake', 'bot', 'algae', 'drought']
MON_H = 1000
UNMIX = {'smoke', 'angler', 'pipe', 'mold', 'titan', 'plastic', 'ice', 'algae'}   # 연기·물·빛 번짐이 있는 몬스터만
BAND = 28        # 배경에서 이 거리(px) 안쪽 가장자리만 흰색 빼기


def unmix_edges(img):
    a = np.asarray(img).astype(float)
    rgb, al = a[..., :3], a[..., 3]
    bg = al == 0
    dist = nd.distance_transform_edt(~bg)
    lo = rgb.min(axis=2)
    band = (~bg) & (dist <= BAND)
    # 흰색과 섞인 정도: 밝을수록 투명
    alpha = np.clip((255 - lo) / 110.0, 0, 1)
    alpha = np.where(band, alpha, al / 255)
    safe = np.maximum(alpha, 1e-3)[..., None]
    col = np.clip((rgb - 255 * (1 - alpha[..., None])) / safe, 0, 255)
    col = np.where(band[..., None], col, rgb)
    alpha[alpha < 0.06] = 0
    return Image.fromarray(np.dstack([col, alpha * 255]).astype(np.uint8), 'RGBA')


def main():
    import os
    for k in KEYS:
        p = f'{SRC}{k}.webp'
        if not os.path.exists(p):
            continue
        img = cutout(p, False)
        if k in UNMIX:
            img = unmix_edges(img)
        img = img.crop(img.getbbox())
        s = MON_H / img.height
        img = img.resize((round(img.width * s), MON_H), Image.LANCZOS)
        pixelize(img).save(f'{OUT}{k}.webp', lossless=True)
        print(k, img.size)


if __name__ == '__main__':
    main()
