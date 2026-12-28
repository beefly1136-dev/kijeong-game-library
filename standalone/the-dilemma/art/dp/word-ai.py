"""히든워드의 유사도 AI를 브라우저용으로 줄인다.
바탕: upskyy/e5-small-korean (MIT). 한국어와 로마자 조각만 남기고 가중치를 8비트로 바꾼다.
또 게임 낱말 자료의 모든 낱말을 미리 읽어 두어 가상 상대와 함께 쓴다.  python word-ai.py <모델 폴더>"""
import sys, json, re, os, base64, numpy as np, torch
from transformers import AutoTokenizer, AutoModel
M = sys.argv[1]; LIB = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../dp/lib/'); torch.set_num_threads(2)
tk = AutoTokenizer.from_pretrained(M); mo = AutoModel.from_pretrained(M, dtype=torch.float32).eval(); S = {k: v.numpy() for k, v in mo.state_dict().items()}
V = json.load(open(M + '/tokenizer.json'))['model']['vocab']
keep = [i for i, (p, s) in enumerate(V) if i < 4 or re.search('[가-힣ㄱ-ㅎㅏ-ㅣ]', p) and re.fullmatch('[▁가-힣ㄱ-ㅎㅏ-ㅣ]+', p) or re.fullmatch(r'▁?[0-9A-Za-z]{1,2}', p) or p in ('▁', ':', '▁que', '-', '.')]
# 게임 낱말 자료를 모두 읽어 평균과 주성분을 구한다
src = open(LIB + 'words-data.js').read(); D = json.JSONDecoder().raw_decode(src[src.index('WordData=') + 9:])[0]; W = D['w'].split(' ')
def emb(ws):
    o = []
    with torch.no_grad():
        for i in range(0, len(ws), 256):
            b = tk(['query: ' + w for w in ws[i:i + 256]], padding=True, return_tensors='pt'); h = mo(**b).last_hidden_state; k = b['attention_mask'][..., None]; e = ((h * k).sum(1) / k.sum(1)).numpy(); o.append(e / np.linalg.norm(e, axis=1, keepdims=True))
    return np.concatenate(o)
E = emb(W); mu = E.mean(0); _, _, U = np.linalg.svd(E - mu, full_matrices=False); PC = U[:160]; Z = (E - mu) @ PC.T; Z /= np.linalg.norm(Z, axis=1, keepdims=True)
meta, blob, off = {}, [], 0
def add(n, a, t):
    global off
    a = np.ascontiguousarray(a); b = a.tobytes(); b += b'\0' * (-len(b) % 4); meta[n] = [off, list(a.shape), t]; blob.append(b); off += len(b)
def q8(n, a): s = np.abs(a).max(1) / 127 + 1e-12; add(n, np.round(a / s[:, None]).astype(np.int8), 'b'); add(n + '.s', s.astype(np.float32), 'f')
f32 = lambda n, a: add(n, a.astype(np.float32), 'f')
q8('emb', S['embeddings.word_embeddings.weight'][keep]); f32('pos', S['embeddings.position_embeddings.weight'][:40] + S['embeddings.token_type_embeddings.weight'][0]); f32('ln.w', S['embeddings.LayerNorm.weight']); f32('ln.b', S['embeddings.LayerNorm.bias'])
for i in range(12):
    p = f'encoder.layer.{i}.'
    for n, k in dict(q='attention.self.query', k='attention.self.key', v='attention.self.value', o='attention.output.dense', u='intermediate.dense', d='output.dense').items(): q8(f'{i}{n}', S[p + k + '.weight']); f32(f'{i}{n}.b', S[p + k + '.bias'])
    for n, k in dict(a='attention.output.LayerNorm', e='output.LayerNorm').items(): f32(f'{i}{n}.w', S[p + k + '.weight']); f32(f'{i}{n}.b', S[p + k + '.bias'])
f32('mu', mu); f32('pc', PC); q8('words', Z)
head = json.dumps({'t': meta, 'v': [[V[i][0], round(V[i][1], 3)] for i in keep]}, ensure_ascii=False, separators=(',', ':')).encode(); head += b' ' * (-len(head) % 4)
with open(LIB + 'word-ai.bin', 'wb') as f: f.write(len(head).to_bytes(4, 'little')); f.write(head); [f.write(b) for b in blob]
print(len(keep), '조각', os.path.getsize(LIB + 'word-ai.bin') / 1e6, 'MB', '주성분 설명', round(float(((E - mu) @ PC.T).var(0).sum() / (E - mu).var(0).sum()), 3))
import hashlib; js = open(LIB + 'word-ai.js').read(); b = open(LIB + 'word-ai.bin', 'rb').read(); open(LIB + 'word-ai.js', 'w').write(re.sub(r"VER = \{ v: '\w*', n: \d+ \}", "VER = { v: '%s', n: %d }" % (hashlib.sha1(b).hexdigest()[:8], len(b)), js))
