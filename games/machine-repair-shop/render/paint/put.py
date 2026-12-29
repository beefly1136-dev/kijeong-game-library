"""생성한 그림을 게임 img/ 로: python put.py <img폴더>"""
import sys,os,numpy as np
from PIL import Image,ImageFilter
from scipy import ndimage as nd
O=sys.argv[1]; R=lambda f:np.asarray(Image.open(f).convert('RGB')).astype('f')/255
def key(a,near_px=14,strong=False):
    bg=np.median(a[2:12].reshape(-1,3),0); r,g,b=a[...,0],a[...,1],a[...,2]; top=bg[1]-max(bg[0],bg[2]); k=np.clip((g-np.maximum(r,b))/top,0,1)
    core=(k>.86)&(np.abs(a-bg).max(-1)<.16); L,n=nd.label(core); keep=[i for i,c in enumerate(nd.sum(core,L,range(1,n+1)),1) if c>30]; core=np.isin(L,keep); near=nd.binary_dilation(core,iterations=near_px)
    if strong: yy,xx=np.mgrid[:a.shape[0],:a.shape[1]]; y=(yy<620)&~((xx>285)&(xx<365)&(yy>335)&(yy<415)); g=np.where(y,np.minimum(g,(r+b)/2+.03),g)
    al=np.where(near,np.clip((1-k-(.5 if strong else .2))/(.42 if strong else .72),0,1),1.); al[core]=0; al=np.where(near&(al<1),al,al); g2=np.where(near,np.minimum(g,(r+b)/2+.03 if strong else np.maximum(r,b)),g)
    if strong: al=nd.grey_opening(al,(3,3)); al=np.clip((nd.gaussian_filter(al,.8)-.3)/.6,0,1)
    L,n=nd.label(al>.3); s=nd.sum(np.ones_like(al),L,range(1,n+1)); al=np.where((L==0)|(L==1+int(np.argmax(s))),al,0); return np.dstack([r,g2,b,al])
def save(rgba,name,size,q=90):
    im=Image.fromarray((np.clip(rgba,0,1)*255).astype('uint8')); W,H=size; s=min(W/im.width,H/im.height); im=im.resize((round(im.width*s),round(im.height*s)),Image.LANCZOS); c=Image.new('RGBA',size); c.paste(im,((W-im.width)//2,H-im.height)); c.save(f'{O}/{name}.webp',quality=q,method=6)
def swap(base,new,box):
    """box(x0,y0,x1,y1) 안쪽만 new로 바꾼다. 위치가 어긋나면 먼저 맞춘다"""
    x0,y0,x1,y1=box; best=(9,0,0); m=24; A=base[y0-m:y1+m,x0-m:x1+m].copy(); ring=np.ones(A.shape[:2],bool); ring[m:-m,m:-m]=False
    for dy in range(-10,11):
        for dx in range(-10,11):
            N=new[y0-m+dy:y1+m+dy,x0-m+dx:x1+m+dx]; e=np.abs(N-A).mean(-1)[ring].mean()
            if e<best[0]: best=(e,dx,dy)
    e,dx,dy=best; print('  shift',dx,dy,'err',round(float(e),4)); N=np.roll(new,(-dy,-dx),(0,1)); rr=np.s_[y0-m:y1+m,x0-m:x1+m]; N=np.clip(N+np.median((base-N)[rr][ring],0),0,1); M=np.zeros(base.shape[:2],'f'); cy,cx=(y0+y1)/2,(x0+x1)/2; Y,X=np.mgrid[:M.shape[0],:M.shape[1]]; d=((np.abs(X-cx)/((x1-x0)/2))**4+(np.abs(Y-cy)/((y1-y0)/2))**4); M=np.clip((1.15-d)/.6,0,1)[...,None]; return base*(1-M)+N*M
