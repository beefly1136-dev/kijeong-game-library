import sys; exec(open('put.py').read())
BOX={'boy':((240,160,400,202),(278,222,378,305)),'granny':((212,205,430,268),(282,308,378,388)),'uncle':((243,160,397,206),(252,222,398,322)),'girl':((246,165,404,208),(294,238,358,284))}
for k,(eye,mouth) in BOX.items():
    b=R(f'c_{k}_worry.png'); Z=(720,800); A=key(b,4 if k=='uncle' else 14,k=='girl'); save(A,f'char_{k}_worry',(720,800))
    for n,bx in (('blink',eye),('talk',mouth)): f=swap(b,R(f'c_{k}_{n}.png'),bx); save(np.dstack([np.where(np.abs(f-b).max(-1,keepdims=True)>1e-4,f,A[...,:3]),A[...,3]]),f'char_{k}_{n}',(720,800))
for n,s in (('talk',(720,800)),('happy',(720,800)),('wave',(880,1000))): save(key(R(f'c_hero_{n}{"" if n=="talk" else 5}.png')),'char_hero_'+n,s)

for n in ('worry','talk','blink'):   # 여학생은 화면에 조금 크게
    f=f'{O}/char_girl_{n}.webp'; im=Image.open(f).convert('RGBA'); w,h=im.size; s=1.13; im=im.resize((int(w*s),int(h*s)),Image.LANCZOS); x=(im.width-w)//2; im.crop((x,12,x+w,12+h)).save(f,quality=90,method=6)
