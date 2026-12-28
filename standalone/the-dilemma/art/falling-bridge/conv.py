"""out/hi_*.png(없으면 lo_*.png)를 img/*.webp로 바꾼다. python conv.py out폴더"""
from PIL import Image,ImageEnhance; import os,sys
src=sys.argv[1]; out=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','img',''); low=[]
for n in ['hero','crowd','broken','far','gorge','b_stone','b_iron','b_wood','b_rope','coin','sack','load','fix','toll']+[f'w{i}' for i in range(6)]:
    p=f'{src}/hi_{n}.png'
    if not os.path.exists(p): low.append(n); p=f'{src}/lo_{n}.png'
    if not os.path.exists(p): continue
    im=Image.open(p); b=n[:2]=='b_'; w=n[0]=='w'; im=im.convert('RGBA' if b or w or n in('coin','sack') else 'RGB')
    if b: im=ImageEnhance.Brightness(im.resize((1600,400),Image.LANCZOS)).enhance(1.75)
    elif w: im=ImageEnhance.Brightness(im.resize((126,210),Image.LANCZOS)).enhance(1.5 if n in('w4','w5') else 2.3)
    elif n=='sack': im=im.crop(im.getbbox()).resize((150,176),Image.LANCZOS)
    elif n=='coin': im=im.crop(im.getbbox()).resize((96,96),Image.LANCZOS)
    elif im.width<1600: im=im.resize((1600,900),Image.BICUBIC)
    im.save(out+n+'.webp',quality=86,method=6)
print('임시 그림:',low,sum(os.path.getsize(out+f) for f in os.listdir(out))//1024,'KB')
