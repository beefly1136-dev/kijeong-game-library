import numpy as np,sys
from PIL import Image,ImageFilter
from collections import deque
def green(src,dst):
    a=np.asarray(Image.open(src).convert('RGB')).astype(float)/255; r,g,b=a[...,0],a[...,1],a[...,2]
    k=np.clip((g-np.maximum(r,b)-.06)/.62,0,1); al=1-k; al=np.where(al>.96,1,np.where(al<.06,0,al)); g2=np.minimum(g,np.maximum(r,b)+.02); c=np.stack([r,np.where(k>0,g2,g),b],-1)
    c=np.where((al[...,None]>0),np.clip((c-0*k[...,None])/np.maximum(al[...,None],.25)*np.maximum(al[...,None],.25),0,1),0)
    im=Image.fromarray((np.dstack([c,al])*255).astype('uint8')); im.resize((720,792),Image.LANCZOS).crop((0,-8,720,792)).save(dst,quality=92)
def flood(src,box,dst,size):   # 단색 배경 제거(가장자리에서 채우기)
    from skimage.segmentation import flood as F
    im=Image.open(src).convert('RGB').crop(box); a=np.asarray(im).astype(float); bg=a[2,2]; d=np.abs(a-bg).max(-1); m=np.zeros(d.shape,bool); s=(d<16)
    from skimage.measure import label
    L=label(s); ed=set(L[0])|set(L[:,0])|set(L[:,-1]); ed.discard(0); m=np.isin(L,list(ed)); al=Image.fromarray(((~m)*255).astype('uint8')).filter(ImageFilter.GaussianBlur(.8)); im.putalpha(al); im.resize(size,Image.LANCZOS).save(dst,quality=92)
if __name__=='__main__': green(*sys.argv[1:3])
