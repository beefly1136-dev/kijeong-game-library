# 고물상·장비·사건 그림(흰 배경) → 투명 배경 정사각 그림
# 실행: games/tech-card-quest 폴더에서  python3 -B design/cut-icons.py
import glob, os
from PIL import Image
from importlib import import_module
cutout = import_module('cut-background').cutout

SIZE = {'merchant': 256, 'relic': 128, 'event': 200}   # 저장 크기(한 변)
for path in sorted(glob.glob('design/source/ui-*.webp')):
    name = os.path.basename(path)[3:-5]               # merchant, relic-wrench …
    img = cutout(path, False)
    bb = img.getbbox(); img = img.crop(bb)
    side = round(max(img.size) * 1.08)                 # 둘레 여백 4%
    sq = Image.new('RGBA', (side, side))
    sq.paste(img, ((side - img.width) // 2, (side - img.height) // 2))
    n = SIZE[name.split('-')[0]]
    sq.resize((n, n), Image.BOX).save(f'assets/ui/{name}.webp', lossless=True)
    print(name, n)
