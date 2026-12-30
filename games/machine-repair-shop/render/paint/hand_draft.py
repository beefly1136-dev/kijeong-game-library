"""주인공 손을 다섯 손가락으로 고친 과정: 손 부분을 768로 키운 hl(왼손)·hr(오른손)·ht(엄지) 초안을 만들고 fx.py로 다듬은 뒤 원래 그림에 얹는다.
1) hand_draft.py  2) fx.py (hlA·hrA·htA 를 refs 로, 결과 h?B_1.png)  3) hand_put.py → c_hero_wave5.png, c_hero_happy5.png"""
# 오른손: 고리를 아래로 내리고 새끼손가락을 넣는다 (768 좌표)
from PIL import Image,ImageDraw,ImageFilter,ImageEnhance
o=Image.open('hr.png').convert('RGB')
def mask(pts,b=1.5):
    m=Image.new('L',o.size,0); ImageDraw.Draw(m).polygon(pts,fill=255); return m.filter(ImageFilter.GaussianBlur(b))
n=o.copy(); dy=58
# 1) 고리(스패너 끝)를 dy 만큼 내림
ring=[(262,372),(300,362),(345,385),(392,398),(404,392),(402,440),(390,490),(365,520),(325,534),(285,520),(256,482),(248,430),(250,390)]
n.paste(o,(0,dy),Image.composite(mask(ring),Image.new('L',o.size,0),mask(ring)))
# 2) 셋째 손가락을 줄여 새끼손가락으로
f=[(172,330),(190,295),(235,280),(300,275),(330,290),(375,325),(406,352),(404,385),(385,398),(350,390),(318,370),(280,362),(250,378),(228,392),(205,372),(180,350)]
box=(160,265,415,405); fm=mask(f).crop(box); fi=o.crop(box); k=.92; s=(int(255*k),int(140*k)); fi=ImageEnhance.Brightness(fi.resize(s,Image.LANCZOS)).enhance(.97); fm=fm.resize(s,Image.LANCZOS)
n.paste(fi,(186,342),fm)
# 셋째 손가락을 위에 다시 얹음
n.paste(o,(0,0),mask(f)); n.save('hrA.png')
import numpy as np, math
from PIL import Image,ImageDraw,ImageFilter,ImageEnhance
def poly(sz,p,b=1.5): m=Image.new('L',sz,0); ImageDraw.Draw(m).polygon(p,fill=255); return m.filter(ImageFilter.GaussianBlur(b))
def nog(im):   # 초록이 아닌 곳
    a=np.asarray(im).astype(int); return Image.fromarray(((a[...,1]-np.maximum(a[...,0],a[...,2])<35)*255).astype('uint8')).filter(ImageFilter.GaussianBlur(1))
def mul(a,b): return Image.fromarray((np.asarray(a).astype(int)*np.asarray(b)//255).astype('uint8'))
# ── 왼손: 집게손가락을 돌려 엄지로 ──
o=Image.open('hl.png').convert('RGB'); L=o.convert('RGBA')
m=poly(o.size,[(143,348),(148,330),(200,285),(235,262),(270,255),(322,253),(338,300),(290,308),(255,318),(215,350),(180,367),(156,367)],1.2)
g=np.clip((345-np.mgrid[:768,:768][1])/45,0,1); m=mul(m,(g*255).astype('uint8')); L.putalpha(m)
def place(im,ang,k,src,dst):   # src 를 중심으로 돌리고 키워 dst 에 놓는다
    c,s=math.cos(ang)/k,math.sin(ang)/k; return im.transform(im.size,Image.AFFINE,(c,s,src[0]-c*dst[0]-s*dst[1],-s,c,src[1]+s*dst[0]-c*dst[1]),Image.BICUBIC)
T=place(L,math.radians(66),1.1,(310,283),(352,268))
sh=Image.new('RGBA',o.size,(4,24,30,0)); sh.putalpha(T.split()[3].filter(ImageFilter.GaussianBlur(5)).point(lambda v:int(v*.75))); body=poly(o.size,[(0,0),(290,0),(310,100),(310,190),(318,260),(300,300),(0,300)],1)
S_=Image.new('RGBA',o.size); S_.paste(sh,(-7,9)); S_.putalpha(mul(S_.split()[3],body))
n=o.convert('RGBA'); n.paste((20,72,74,255),(0,0),mul(poly(o.size,[(322,392),(352,398),(356,412),(338,432),(316,418)],1),nog(o).point(lambda v:255-v))); n.alpha_composite(S_); n.alpha_composite(T); n.convert('RGB').save('hlA.png')
# ── 엄지 든 손: 손가락 하나를 더 끼우고 높이를 맞춘다 ──
o=Image.open('ht.png').convert('RGB'); W=(768,900); q=Image.new('RGB',W,(0,214,0)); q.paste(o); fist=[(205,430),(300,424),(390,430),(432,440),(458,505),(474,555),(488,605),(482,650),(440,692),(390,718),(310,722),(270,700),(240,640),(205,580)]
A=q.convert('RGBA'); A.putalpha(mul(poly(W,fist,1),nog(q)))
low=A.copy(); low.putalpha(mul(low.split()[3],poly(W,[(0,722),(316,572),(438,513),(768,356),(768,900),(0,900)],1)))
up=A.copy(); up.putalpha(mul(up.split()[3],poly(W,[(0,0),(768,0),(768,437),(462,586),(350,636),(0,800)],1)))
F=Image.new('RGBA',W); F.alpha_composite(low,(25,68)); F.alpha_composite(up)
b=(195,420,530,800); f=F.crop(b); f=f.resize((int(335*.93),int(380*.84)),Image.LANCZOS); n=q.convert('RGBA'); n.paste((0,214,0,255),(0,0),poly(W,[(190,432),(262,428),(300,436),(400,436),(425,428),(500,470),(500,600),(484,640),(440,690),(390,716),(316,722),(190,700)],1)); n.alpha_composite(f,(200,418)); n.convert('RGB').crop((0,0,768,768)).save('htA.png')
