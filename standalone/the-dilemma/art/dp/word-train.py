# 히든워드의 작은 AI(e5-small-korean)를 연상 점수표에 맞춰 다시 가르친다.  python word-train.py <저장 폴더> <바퀴> final <시작 모델> <배움 속도>  (점수표와 vocab.json, kiwi-data.js가 있는 폴더에서)
import json,sys,random,time,re,numpy as np,torch,collections
from transformers import AutoTokenizer,AutoModel
from sp import spearmanr; from hand import pairs
out,EP=sys.argv[1],float(sys.argv[2]); final=len(sys.argv)>3; torch.set_num_threads(4); random.seed(3); torch.manual_seed(3); M=sys.argv[4]; BF='amx' in open('/proc/cpuinfo').read() or 'avx512_bf16' in open('/proc/cpuinfo').read()
S=collections.defaultdict(list); V=json.load(open('vocab.json'))
for l in [*open('gen.jsonl'),*open('gen_b.jsonl'),*open('gen_c.jsonl')]:
    d=json.loads(l)
    if d['k'][0] in 'aA': continue
    for a,v in d['r'].items():
        if isinstance(v,dict):
            for x,s in v.items():
                if isinstance(s,(int,float)) and 0<=s<=100 and x!=a: S[tuple(sorted((a,x)))].append(s)
D=[(a,b,sum(s)/len(s)/100) for (a,b),s in S.items()]; W=sorted({w for d in D for w in d[:2]}); H=pairs(); hs={tuple(sorted(p[:2])) for p in H}
random.shuffle(W); held=set(W[:len(W)//25]); tr=[d for d in D if d[0] not in held and d[1] not in held and tuple(sorted(d[:2])) not in hs]; te=[d for d in D if (d[0] in held)!=(d[1] in held)][:6000]
print('쌍',len(D),'낱말',len(W),'배움',len(tr),'시험',len(te),flush=True)
tk=AutoTokenizer.from_pretrained(M); mo=AutoModel.from_pretrained(M,dtype=torch.float32); C={}
# 쓰이는 조각의 임베딩만 배운다(나머지는 그대로 두고 끝에 되돌려 넣는다)
use=sorted({i for w in W+[x for p in H for x in p[:2]] for i in tk(w)['input_ids']}|{tk.pad_token_id}); rm={i:k for k,i in enumerate(use)}; full=mo.embeddings.word_embeddings; sm=torch.nn.Embedding(len(use),384); sm.weight.data.copy_(full.weight.data[use]); mo.embeddings.word_embeddings=sm; mo.train()
for m_ in mo.modules():
    if isinstance(m_,torch.nn.Dropout): m_.p=.05
def enc(ws):
    for w in ws:
        if w not in C: C[w]=[rm[i] for i in tk(w)['input_ids']]
    L=max(len(C[w]) for w in ws); I=torch.tensor([C[w]+[rm[tk.pad_token_id]]*(L-len(C[w])) for w in ws]); A=torch.tensor([[1]*len(C[w])+[0]*(L-len(C[w])) for w in ws]); h=mo(input_ids=I,attention_mask=A).last_hidden_state; k=A[...,None]; e=(h*k).sum(1)/k.sum(1); return torch.nn.functional.normalize(e,dim=1)
def ev():
    mo.eval(); r=[]
    with torch.no_grad():
        for n,P in (('새 낱말',te),('직접 만든 표',[(a,b,c/100) for a,b,c in H])):
            if not P: continue
            ws=sorted({w for p in P for w in p[:2]}); I={w:i for i,w in enumerate(ws)}; E=torch.cat([enc(ws[i:i+256]) for i in range(0,len(ws),256)]).numpy(); s=np.array([E[I[a]]@E[I[b]] for a,b,_ in P]); y=np.array([p[2] for p in P]); r.append(f'{n} 순위 {spearmanr(s,y)[0]:.3f} 오차 {np.abs(np.clip(s,0,1)-y).mean()*100:.1f}')
    mo.train(); return ' / '.join(r)
print('처음',ev(),flush=True); 
# 한 묶음 = 정답 여덟 개와 저마다의 힌트 서른 개. 묶음 안에서 점수를 아는 쌍을 모두 배운다
by=collections.defaultdict(list); ANS=set(V['e']); Y={}
for a,b,y in tr:
    Y[a,b]=y
    for p,q in ((a,b),(b,a)):
        if p in ANS: by[p].append(q)
def feed():
    L=[(a,h) for a,v in by.items() for h in (random.shuffle(v) or [v[i:i+30] for i in range(0,len(v),30)])]; random.shuffle(L); return [L[i:i+8] for i in range(0,len(L)-7,8)]
import base64
D0=json.loads(open('kiwi-data.js').read().split('WordData=')[1].split(';\nif')[0]); KV=np.frombuffer(base64.b64decode(D0['v']),dtype=np.int8).reshape(-1,D0['d']).astype(np.float32); KV/=np.linalg.norm(KV,axis=1,keepdims=True); ki={w:i for i,w in enumerate(D0['w'].split(' '))}
kx=np.array([(KV[ki[a]]@KV[ki[b]],y) for a,b,y in tr if a in ki and b in ki]); kf=np.polyfit(kx[:,0],kx[:,1],1); print('예전 자료의 눈금',kf,flush=True)
n1=len(feed()); T=int(n1*EP); opt=torch.optim.AdamW(mo.parameters(),lr=float(sys.argv[5]),weight_decay=.01); sc=torch.optim.lr_scheduler.LambdaLR(opt,lambda s:min(1,(s+1)/60)*max(.03,1-s/T)); t=time.time(); q=[]; al=0; print('걸음',T,flush=True)
for s in range(T):
    if not q: q=feed()
    b=q.pop(); ws=sorted({a for a,_ in b}|{x for _,h in b for x in h}); n=len(ws)
    with torch.autocast('cpu',dtype=torch.bfloat16,enabled=BF): E=enc(ws)
    E=E.float(); G=E@E.T; P=[(i,j,Y[ws[i],ws[j]]) for i in range(n) for j in range(i+1,n) if (ws[i],ws[j]) in Y]; i,j,y=(torch.tensor(z) for z in zip(*P)); l=((G[i,j]-y)**2).mean()
    k=torch.ones_like(G,dtype=bool).triu(1); k[i,j]=False; r=[ki.get(w,-1) for w in ws]; rr=torch.tensor([x>=0 for x in r]); KK=torch.tensor(np.clip(kf[0]*(KV[r]@KV[r].T)+kf[1]-.08,0,.9)); both=k&rr[:,None]&rr[None]; far=(torch.relu(G[k&~both]-.3)**2).mean() if (k&~both).any() else l*0; soft=((G[both]-KK[both])**2).mean() if both.any() else l*0; (l+.5*far+.35*soft).backward(); torch.nn.utils.clip_grad_norm_(mo.parameters(),1.); opt.step(); sc.step(); opt.zero_grad(); al=.95*al+.05*l.item() if s else l.item()
    if s%25==24: print(s+1,T,n,len(P),f'{al:.4f} {far.item():.4f} {time.time()-t:.0f}초',flush=True)
    if s%150==149: print(ev(),flush=True)
print('끝',ev(),flush=True); full.weight.data[use]=sm.weight.data; mo.embeddings.word_embeddings=full; mo.save_pretrained(out); tk.save_pretrained(out)
