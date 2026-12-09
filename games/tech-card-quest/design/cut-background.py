import numpy as np, sys
from PIL import Image
from scipy import ndimage as nd
# games/tech-card-quest 폴더에서 실행: python3 design/cut-background.py
SRC='design/source/'   # 원본(흰 배경)
OUT='assets/heroes/'
keys=['manu','cons','tran','ict','bio']
def cut(path, bust):
    im=np.asarray(Image.open(path).convert('RGB')).astype(int)
    white=(im.min(axis=2)>=232)&((im.max(axis=2)-im.min(axis=2))<14)
    lab,n=nd.label(white)
    border=set(np.unique(lab[0,:]))|set(np.unique(lab[:,0]))|set(np.unique(lab[:,-1]))
    if not bust: border|=set(np.unique(lab[-1,:]))
    border.discard(0)
    bg=np.isin(lab,list(border))
    # 가장자리 흰 테두리(헤일로) 2px 정리
    nearw=im.min(axis=2)>=205
    for _ in range(2):
        grow=nd.binary_dilation(bg)&nearw
        bg=bg|grow
    alpha=np.where(bg,0,255).astype(np.uint8)
    # 아주 작은 떠다니는 조각 제거
    fg=alpha>0; l2,n2=nd.label(fg); sizes=nd.sum(fg,l2,range(1,n2+1))
    for i,s in enumerate(sizes,1):
        if s<60: alpha[l2==i]=0
    rgba=np.dstack([im.astype(np.uint8),alpha])
    img=Image.fromarray(rgba,'RGBA')
    return img.crop(img.getbbox())
for i,k in enumerate(keys):
    for j,kind in enumerate(['full','bust']):
        img=cut(f'{SRC}{k}-{kind}.webp', kind=='bust')
        target=720 if kind=='full' else 560
        if img.height>target: img=img.resize((round(img.width*target/img.height),target),Image.LANCZOS)
        img.save(f'{OUT}{k}-{kind}.webp',quality=92,method=6)
        print(k,kind,img.size)
