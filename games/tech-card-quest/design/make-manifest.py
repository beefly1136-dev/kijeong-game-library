# assets 폴더의 그림 목록을 index.html의 HAVE 목록에 적는다.
# 그림을 새로 넣거나 지운 뒤에 한 번 실행: games/tech-card-quest 폴더에서  python3 design/make-manifest.py
# (목록에 없는 그림은 게임이 요청하지 않고 임시 그래픽을 보여 줘요.)
import glob, json, re
files = sorted(f for f in glob.glob('assets/**/*.webp', recursive=True))
p = 'index.html'
s = open(p, encoding='utf-8').read()
s, n = re.subn(r'/\*ASSETS\*/.*?/\*/ASSETS\*/', '/*ASSETS*/' + json.dumps(files, ensure_ascii=False) + '/*/ASSETS*/', s, flags=re.S)
assert n == 1
open(p, 'w', encoding='utf-8').write(s)
print(len(files), 'files')
