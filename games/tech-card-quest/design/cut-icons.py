# 고물상·장비·사건 그림(흰 배경) → 투명 배경 정사각 그림
# 실행: games/tech-card-quest 폴더에서  python3 -B design/cut-icons.py
import glob, os
from PIL import Image
from importlib import import_module
cutout = import_module('cut-background').cutout

SIZE = {'merchant': 256, 'relic': 128, 'event': 200, 'node': 256, 'supply': 256, 'campfire': 256, 'icon': 96, 'energy': 192}   # 저장 크기(한 변)
KEEP = {'event-supply': [(560, 560, 1400, 1060)]}   # 지우면 안 되는 흰 부분(낙하산 흰 줄무늬), 원본 좌표
CARD_W = 420
FIT = {'aim': ('w', 128), 'pack': ('h', 360), 'chibi': ('h', 160), 'btn': ('w', 480), 'hpbar': ('w', 480), 'panel': ('w', 240)}   # 둘레에 맞춰 자르고 한쪽 길이만 맞춤   # 카드 틀·뒷면: 여백 없이 그림 둘레에 딱 맞춰 자르고 너비만 맞춤
for path in sorted(glob.glob('design/source/ui-*.webp')):
    name = os.path.basename(path)[3:-5]               # merchant, relic-wrench …
    img = cutout(path, False, KEEP.get(name, ()))
    bb = img.getbbox(); img = img.crop(bb)
    if name.startswith('card-'):
        img.resize((CARD_W, round(img.height * CARD_W / img.width)), Image.LANCZOS).save(f'assets/ui/{name}.webp', lossless=True)
        print(name, img.size); continue
    f = FIT.get(name.split('-')[0])
    if f:
        s = f[1] / (img.height if f[0] == 'h' else img.width)
        img.resize((round(img.width * s), round(img.height * s)), Image.BOX).save(f'assets/ui/{name}.webp', lossless=True)
        print(name, img.size); continue
    side = round(max(img.size) * 1.08)                 # 둘레 여백 4%
    sq = Image.new('RGBA', (side, side))
    sq.paste(img, ((side - img.width) // 2, (side - img.height) // 2))
    n = SIZE[name.split('-')[0]]
    sq.resize((n, n), Image.BOX).save(f'assets/ui/{name}.webp', lossless=True)
    print(name, n)
