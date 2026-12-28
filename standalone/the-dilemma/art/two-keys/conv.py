"""out/hi_*.png(없으면 lo_*.png)를 img/*.webp로 바꾼다. python conv.py out폴더"""
from PIL import Image; import os,sys
src=sys.argv[1]; out=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','img',''); low=[]
for n in ['hero','pair','crowd','box','both','take','lost','wall','shut','exit','toll','ktrue','kfalse','ksilver','keys','suspect','coin']+[f'gate{i}' for i in range(13)]:
    p=f'{src}/hi_{n}.png'
    if not os.path.exists(p): low.append(n); p=f'{src}/lo_{n}.png'
    if not os.path.exists(p): continue
    im=Image.open(p); cut=n in('ktrue','kfalse','ksilver','coin'); im=im.convert('RGBA' if cut else 'RGB')
    if cut: im=im.crop(im.getbbox()); w=96 if n=='coin' else 420; im=im.resize((w,round(w*im.height/im.width)),Image.LANCZOS)
    elif im.width<1280: im=im.resize((1280,720),Image.BICUBIC)
    im.save(out+n+'.webp',quality=86,method=6)
print('임시 그림:',low,sum(os.path.getsize(out+f) for f in os.listdir(out))//1024,'KB')
