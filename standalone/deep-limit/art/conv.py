"""out/hi_*.png(없으면 lo_*.png)를 img/*.webp로 바꾼다. python conv.py out폴더"""
from PIL import Image; import os,sys
src=sys.argv[1]; out=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','img',''); low=[]
for n in ['hero','inside','clue','gem','wreck','surface','wall','bell','bellx','pod','up','down','coin']:
    p=f'{src}/hi_{n}.png'
    if not os.path.exists(p): low.append(n); p=f'{src}/lo_{n}.png'
    if not os.path.exists(p): continue
    im=Image.open(p); cut=n in('bell','bellx','pod','up','down','coin'); im=im.convert('RGBA' if cut else 'RGB')
    if cut: im=im.crop(im.getchannel('A').point(lambda a:255*(a>8)).getbbox()); w=min(im.width,dict(coin=96,pod=260,bell=560,bellx=560).get(n,420)); im=im.resize((w,round(w*im.height/im.width)),Image.LANCZOS)
    elif im.width<1280 and n!='wall': im=im.resize((1280,720),Image.BICUBIC)
    if n=='clue': im=im.point(lambda v:int(v*.5))   # 글자가 읽히게 어둡게 한다
    im.save(out+n+'.webp',quality=86,method=6)
print('임시 그림:',low,sum(os.path.getsize(out+f) for f in os.listdir(out))//1024,'KB')
