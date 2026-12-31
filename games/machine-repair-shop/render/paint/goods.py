"""공구·가게 물건 시트를 칸마다 오려 img/ 로: python goods.py <그림폴더> <img폴더> [tools goods pot hero]"""
import sys,os; D,O=sys.argv[1:3]; W=sys.argv[3:]; sys.argv=['x',O]
from put import *
def key2(a):   # 물건에 초록이 없으므로 초록 그림자까지 색으로 지운다
    r,g,b=a[...,0],a[...,1],a[...,2]; m=np.maximum(r,b); k=np.clip((g-m)/np.maximum(g,.05),0,1); al=np.clip((.72-k)/.45,0,1); al=np.clip((nd.gaussian_filter(nd.grey_opening(al,(3,3)),.7)-.25)/.65,0,1); L,n=nd.label(al>.3); s=nd.sum(np.ones_like(al),L,range(1,n+1)); al=np.where((L==0)|(L==1+int(np.argmax(s))),al,0); return np.dstack([r,np.minimum(g,m),b,al])
def cell(a,n,r,c,nr,nc,px,rot=0,name=None):
    H,V=a.shape[0]//nr,a.shape[1]//nc; k=key2(a[r*H:(r+1)*H,c*V:(c+1)*V]); im=Image.fromarray((np.clip(k,0,1)*255).astype('uint8'))
    if rot: im=im.rotate(rot,Image.BICUBIC,expand=True)
    im=im.crop(im.getchannel('A').point(lambda v:255*(v>20)).getbbox()); s=px/max(im.size); im=im.resize((round(im.width*s),round(im.height*s)),Image.LANCZOS); return im
def out(im,n): im.save(f'{O}/{n}.webp',quality=90,method=6); print(n,im.size)
if 'tools' in W:
    a=R(f'{D}/s_tools.png'); b=cell(a,0,0,0,2,3,300); out(b,'tool_brush'); out(cell(a,0,0,1,2,3,260),'tool_cloth'); out(cell(a,0,1,0,2,3,320),'good_glove'); out(cell(a,0,1,2,2,3,320),'good_guard')
    # 전동 솔: 몸통 앞에 솔을 붙인다
    g=cell(a,0,1,1,2,3,300); br=b.rotate(-46,Image.BICUBIC,expand=True); br=br.crop(br.getchannel('A').getbbox()); out(br,'_t'); os.remove(f'{O}/_t.webp'); w,h=br.size; br=br.crop((0,0,int(w*.33),h)); br=br.crop(br.getchannel('A').getbbox()); br=br.resize((92,104),Image.LANCZOS)
    c=Image.new('RGBA',(g.width+66,g.height+30)); c.alpha_composite(br,(0,2)); c.alpha_composite(g,(66,10)); out(c,'good_brush')
if 'goods' in W:
    a=R(f'{D}/s_goods.png')
    for i,n in enumerate(['good_cat','good_snack','good_hint','good_chime']):
        im=cell(a,0,i//2,i%2,2,2,340)
        if not i: q=np.asarray(im).astype('f'); q[...,1]=np.minimum(q[...,1],q[...,0]*.62+q[...,2]*.38+3); im=Image.fromarray(q.astype('uint8'))
        out(im,n)
if 'pot' in W:   # 청록 배경
    a=R(f'{D}/s_pot.png'); r,g,b=a[...,0],a[...,1],a[...,2]; m=np.minimum(g,b); k=np.clip((m-r)/np.maximum(m,.05),0,1); al=np.clip((.75-k)/.4,0,1); al=np.clip((nd.gaussian_filter(nd.grey_opening(al,(3,3)),.7)-.25)/.65,0,1); L,n=nd.label(al>.3); q=nd.sum(np.ones_like(al),L,range(1,n+1)); al=np.where((L==0)|(L==1+int(np.argmax(q))),al,0)
    im=Image.fromarray((np.dstack([r,g,np.minimum(b,np.maximum(r,g*.75)),al])*255).astype('uint8')); im=im.crop(im.getchannel('A').point(lambda v:255*(v>20)).getbbox()); im.thumbnail((340,340),Image.LANCZOS); out(im,'good_pot')
if 'hero' in W:
    for o in 'det space han gold'.split():
        for p,s in dict(wave=(880,1000),talk=(720,800),happy=(720,800)).items():
            f=f'{D}/o_{o}_{p}.png'
            if os.path.exists(f):
                k=key(R(f))
                if o!='space': k[...,1]=np.minimum(k[...,1],np.maximum(k[...,0],k[...,2])+.02)   # 갓 안쪽 같은 데 비친 초록
                save(k,f'char_hero_{p}_{o}',s); print(o,p)
