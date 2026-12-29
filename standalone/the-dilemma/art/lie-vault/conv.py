from PIL import Image; import os
out=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','img',''); miss=[]
for n in ['vaults','talks','hero','duel','whisper','claim','doubt','podium','coins1','coins3','coins5']+[f'safe{i}' for i in range(17)]+[f'trap{i}' for i in range(1,17)]:
    p=f'hi_{n}.png'
    if not os.path.exists(p):
        miss.append(n); continue
    im=Image.open(p); im=im.convert('RGBA' if n[:5]=='coins' else 'RGB')
    if n[:5]=='coins':
        im=im.crop((im.width*.08,im.height*.12,im.width*.92,im.height*.9)); im=im.resize((420,int(420*im.height/im.width)),Image.LANCZOS)
    im.save(out+n+'.webp',quality=86,method=6)
    if n=='coins1': im.resize((64,60)).save(out+'coin1.webp')
print('임시 그림:',miss, sum(os.path.getsize(out+f) for f in os.listdir(out))//1024,'KB')
