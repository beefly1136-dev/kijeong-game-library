# 만든 소리를 한 파일(FLAC, 무손실)로 묶고 위치표를 meta.js 에 적는다
import numpy as np,glob,json,re,subprocess,wave,os
from ana import load
A='../../assets/'; SR=44100; pos=0; parts=[]; tab={}
for f in sorted(glob.glob('out/g_*')):
    k=re.sub(r'_\d+$','',os.path.basename(f)[2:].rsplit('.',1)[0]); x=np.asarray(load(f),np.float32)
    tab.setdefault(k,[]).append([round(pos/SR,5),round(len(x)/SR,4)]); parts+=[x,np.zeros(int(SR*.05),np.float32)]; pos+=len(parts[-2])+len(parts[-1])
y=(np.clip(np.concatenate(parts),-1,1)*32767).astype('<i2'); w=wave.open('sfx.wav','wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(y.tobytes()); w.close()
subprocess.run(['ffmpeg','-v','error','-y','-i','sfx.wav','-compression_level','12','-sample_fmt','s16',A+'sound/sfx.flac'],check=True)
line='G.SOUND_FILES = ["bgm_boss.mp3","bgm_fight.mp3","bgm_title.mp3"];\nG.SOUND_PACK = '+json.dumps({'file':'sfx.flac','at':tab},separators=(',',':'))+';\n'
for m in (A+'meta.js',):
    s=open(m).read(); s=re.sub(r'^G\.SOUND_PACK = .*\n','',s,flags=re.M); s,n=re.subn(r'^G\.SOUND_FILES = .*\n',lambda _:line,s,flags=re.M); assert n==1,m; open(m,'w').write(s)
print(len(y)/SR,'s',os.path.getsize(A+'sound/sfx.flac')/1e6,'MB',len(tab),'kinds')
