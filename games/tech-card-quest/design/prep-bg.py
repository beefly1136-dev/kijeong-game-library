# 배경 원본(2000x1125) → 오른쪽 아래 제미나이 워터마크(약 x1907,y985)가 빠지도록
# 16:9 비율을 유지한 채 가장자리를 잘라 assets/bg/에 저장한다.
# 실행: games/tech-card-quest 폴더에서  python3 -B design/prep-bg.py
from PIL import Image
import os
ACT = [r + n for n in '23' for r in ['factory', 'site', 'road', 'net', 'farm']]   # 2·3지역 전용 배경(있을 때만)
for k in ['title', 'base', 'map', 'factory', 'site', 'road', 'net', 'farm', 'dump', 'camp', 'explore', 'tower', 'plant'] + ACT + ['end1', 'end2', 'end3', 'end4', 'end5']:
    if not os.path.exists(f'design/source/bg-{k}.webp'):
        continue
    im = Image.open(f'design/source/bg-{k}.webp').convert('RGB')
    w, h = 1840, 1035  # 16:9, 워터마크 제외
    x0, y0 = (2000 - w) // 2 - 40, 10   # 왼쪽 위로 치우쳐 자르기
    im = im.crop((x0, y0, x0 + w, y0 + h)).resize((1600, 900), Image.LANCZOS)
    im.save(f'assets/bg/{k}.webp', quality=88, method=6)
    print(k, im.size)
