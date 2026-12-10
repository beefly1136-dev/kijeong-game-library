# 제미나이 '도트 느낌' 그림 → 진짜 픽셀 격자 그림
# 그림을 작은 해상도(원래 도트 크기)로 줄이고, 색 수를 줄이고, 반투명을 없애고,
# 바깥에 1픽셀 어두운 외곽선을 두른 뒤 SCALE배로 키운다(가장 가까운 이웃, 번짐 없음).
# SCALE 4·40색은 얼굴(눈·입)이 뭉개져서 2배·96색으로 바꿨다. 화면에서는 그림이
# 원래 크기보다 작게 보이므로 게임은 인물 그림을 image-rendering: auto 로 그린다.
import numpy as np
from PIL import Image
from scipy import ndimage as nd

SCALE = 2
OUTLINE = (24, 18, 20)


def pixelize(img, colors=96, outline=True):
    """img: 최종 크기의 RGBA. 결과도 같은 크기(SCALE의 배수로 맞춤)."""
    w, h = img.width // SCALE, img.height // SCALE
    small = img.resize((w, h), Image.BOX)
    a = np.asarray(small).copy()
    solid = a[..., 3] >= 120
    rgb = Image.fromarray(a[..., :3])
    q = rgb.quantize(colors, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert('RGB')
    out = np.dstack([np.asarray(q), np.where(solid, 255, 0).astype(np.uint8)])
    if outline:
        ring = nd.binary_dilation(solid) & ~solid
        out[ring] = (*OUTLINE, 255)
    return Image.fromarray(out, 'RGBA').resize((w * SCALE, h * SCALE), Image.NEAREST)
