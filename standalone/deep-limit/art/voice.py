"""게임 설명 더빙 제작. brief.js의 문장을 읽혀 voice/이름.mp3로 저장한다.
준비: pip install sherpa-onnx numpy, ffmpeg, node. 음성 모델은 Supertonic 3(가중치 OpenRAIL-M).
모델 받기: npm pack @3sln/donki-lle-voice-multi (같은 이름에 -2, -3을 붙인 것까지 세 개)를 p1, p2, p3 폴더에 풀고 python voice.py --unpack 푼곳 모델폴더
python voice.py 모델폴더 [이름 ...]   이름을 쓰면 그 문장만 다시 만든다."""
import base64,json,os,re,subprocess,sys
if sys.argv[1]=='--unpack':
    src,dst=sys.argv[2:4]; t=open(f'{src}/p1/package/voice.js').read(); d=json.loads(t[t.index('{'):t.rindex('}')+1]); os.makedirs(dst,exist_ok=True)
    for f,v in d['files'].items():
        b=b''
        for p in v['parts']:
            n,c=re.match(r'@3sln/donki-lle-voice-multi(?:-(\d))?@[^/]+/(.*)',p).groups(); t=open(f"{src}/p{n or 1}/package/{c}").read(); b+=base64.b64decode(t[t.index('"')+1:t.rindex('"')])
        assert len(b)==v['size'],f; open(os.path.join(dst,os.path.basename(f)),'wb').write(b)
    sys.exit()
import numpy as np, sherpa_onnx as s
here=os.path.dirname(os.path.abspath(__file__)); out=os.environ.get('OUT') or os.path.join(here,'..','voice'); os.makedirs(out,exist_ok=True)
VOICE,SPEED,STEPS=int(os.environ.get('VOICE',4)),.86,28   # 낮은 여성 목소리를 천천히 읽힌다
TONE='rubberband=pitch=0.91:formant=shifted,equalizer=f=170:t=q:w=1:g=2.5,equalizer=f=6500:t=q:w=.8:g=-3,aecho=1:.9:55|95:.10|.06'   # 한 음 반 낮추고 어둡게, 잠수정 안 같은 짧은 울림
READ=[('5코인','다섯 코인'),('1코인','한 코인'),('2코인','두 코인'),('수심 5','수심 오'),('수심 4','수심 사'),('수심 6','수심 육'),('3부터 10','삼부터 십'),('7이','칠이')]   # 화면 글자와 다르게 읽는 말
js="global.window={};global.Engine=require(process.argv[2]);require(process.argv[1]);const o={};for(const mid of[5,4,6])for(const b of window.briefing({pot:8,swaps:3,mid}))o[b.v]=b.say;console.log(JSON.stringify(o))"
lines=json.loads(subprocess.check_output(['node','-e',js,os.path.join(here,'..','brief.js'),os.path.join(here,'..','engine.js')]))
m=lambda f:os.path.join(sys.argv[1],f)
tts=s.OfflineTts(s.OfflineTtsConfig(model=s.OfflineTtsModelConfig(num_threads=os.cpu_count(),supertonic=s.OfflineTtsSupertonicModelConfig(duration_predictor=m('duration_predictor.onnx'),text_encoder=m('text_encoder.onnx'),vector_estimator=m('vector_estimator.onnx'),vocoder=m('vocoder.onnx'),tts_json=m('tts.json'),unicode_indexer=m('unicode_indexer.bin'),voice_style=m('voice.bin')))))
def trim(x,r):
    k=np.flatnonzero(np.abs(x)>.012); return x[max(0,k[0]-int(.04*r)):k[-1]+int(.12*r)]
for k in sys.argv[2:] or lines:
    t=lines[k]
    for a,b in READ: t=t.replace(a,b)
    # 문장마다 따로 읽혀 사이에 숨 쉴 틈을 둔다
    parts=[]
    for x in t.replace('? ','?|').replace('. ','.|').split('|'):
        g=s.GenerationConfig(); g.sid=VOICE; g.speed=SPEED; g.num_steps=STEPS; g.extra['lang']='ko'
        a=tts.generate(x,g); parts+=[trim(np.array(a.samples,dtype=np.float32),a.sample_rate),np.zeros(int(.65*a.sample_rate),np.float32)]
    x=np.concatenate(parts[:-1])
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(a.sample_rate),'-ac','1','-i','-','-af',TONE+',loudnorm=I=-16:TP=-1.5,adelay=450,apad=pad_dur=0.2,asetpts=N/SR/TB','-ar','44100','-ac','1','-b:a','96k',os.path.join(out,k+'.mp3')],input=x.tobytes(),check=True)
    print(k,round(len(x)/a.sample_rate,1),'초',t,flush=True)
