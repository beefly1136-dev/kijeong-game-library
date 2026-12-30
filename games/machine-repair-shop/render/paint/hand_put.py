# 다듬은 손을 원래 그림(c_hero_*.png)의 손 부분에만 얹는다
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
R=lambda f:Image.open(f).convert('RGB')
GREEN=(0,214,0)
def fill(f,o,parts):
    im=R(f)
    for p,at in parts:
        m=Image.new('L',im.size,0); ImageDraw.Draw(m).polygon(p,fill=255); im.paste(im.getpixel(at),(0,0,*im.size),m.filter(ImageFilter.GaussianBlur(2)))
    im.save(o)
def fit(new,ref):   # 색을 초안에 맞춘다 (초록 바탕 제외)
    a=np.asarray(new).astype('f'); b=np.asarray(ref).astype('f'); m=lambda x:x[...,0]>x[...,1]*1.08
    s=m(a)&m(b); 
    for c in range(3): a[...,c]=(a[...,c]-a[...,c][s].mean())*(b[...,c][s].std()/a[...,c][s].std())+b[...,c][s].mean() if 0 else a[...,c]+(b[...,c][s].mean()-a[...,c][s].mean())
    o=np.asarray(new).astype('f'); g=(o[...,1]-np.maximum(o[...,0],o[...,2])>90)[...,None]; a=np.where(g,np.array(GREEN,'f'),a); return Image.fromarray(np.clip(a,0,255).astype('uint8'))
def put(base,new,ref,box,area):
    x,y,w=box; n=fit(R(new),R(ref)); m=Image.new('L',(768,768),0); ImageDraw.Draw(m).polygon(area,fill=255); m=m.filter(ImageFilter.GaussianBlur(9))
    k=2; B=base; W=w*k*0+w; c=n.resize((w,w),Image.LANCZOS); B.paste(c,(x,y),m.resize((w,w),Image.LANCZOS)); return B
fill('htB_1.png','htC.png',[([(396,418),(424,432),(434,455),(437,480),(424,474),(408,440)],(405,455)),([(258,592),(272,630),(292,634),(280,600)],(292,612))])
w=R('c_hero_wave.png'); h=R('c_hero_happy.png'); GREEN=w.getpixel((60,480))
put(w,'hlB_1.png','hlA.png',(400,560,256),[(110,100),(330,90),(400,215),(450,230),(520,330),(440,440),(370,540),(250,560),(110,460)])
r=R('hrB_1.png'); a=np.asarray(r).astype('f'); yy,xx=np.mgrid[:768,:768]; q=((xx-318)/40)**2+((yy-490)/62)**2<1; t=q&(a[...,1]>a[...,0]*.86)&(a[...,0]-a[...,2]>14); l=a.mean(-1,keepdims=True)/150; a=np.where(t[...,None],np.array([196,138,108])*l**.5,a); Image.fromarray(np.clip(a,0,255).astype('uint8')).save('hrC.png')
put(w,'hrC.png','hrA.png',(50,270,192),[(130,60),(330,60),(450,60),(560,90),(520,400),(400,560),(320,620),(230,580),(130,380)])
GREEN=h.getpixel((20,420)); put(h,'htC.png','htA.png',(30,320,192),[(190,200),(400,200),(480,430),(510,620),(480,690),(400,735),(310,745),(180,600)])
w.save('c_hero_wave5.png'); h.save('c_hero_happy5.png')
