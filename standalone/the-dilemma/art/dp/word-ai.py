"""히든워드의 유사도 자료(dp/lib/words-data.js)와 AI(dp/lib/word-ai.bin)를 만든다.
바탕: upskyy/e5-small-korean (MIT)을 word-train.py로 다시 가르친 모델. 한글과 로마자 조각만 남기고 가중치를 8비트로 바꾼다.
점수표: 정답마다 떠오르는 말을 모아 0~100으로 매긴 것(Gemini로 미리 매김). 한 줄에 {k:[갈래,정답...], r:{정답:{낱말:점수}}}. 낱말 벡터: Kiwi(kiwipiepy)의 것을 줄인 kiwi-data.js.
python word-ai.py <모델 폴더> <점수.jsonl,...> <맞춤표.json> [차원]   맞춤표를 '-'로 적으면 눈금 없이 차원 줄이기만 살핀다"""
import sys, json, re, os, base64, collections, hashlib, numpy as np, torch
from transformers import AutoTokenizer, AutoModel
M, SC, CV = sys.argv[1:4]; K = int(sys.argv[4]) if len(sys.argv) > 4 else 64; LIB = os.environ.get('LIB') or os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../dp/lib/'); torch.set_num_threads(4); C = json.load(open(CV)); DIR = os.path.dirname(SC.split(',')[0])
tk = AutoTokenizer.from_pretrained(M); mo = AutoModel.from_pretrained(M, dtype=torch.float32).eval(); S = {k: v.numpy() for k, v in mo.state_dict().items()}
V = json.load(open(M + '/tokenizer.json'))['model']['vocab']
keep = [i for i, (p, s) in enumerate(V) if i < 4 or re.search('[가-힣ㄱ-ㅎㅏ-ㅣ]', p) and re.fullmatch('[▁가-힣ㄱ-ㅎㅏ-ㅣ]+', p) or re.fullmatch(r'▁?[0-9A-Za-z]{1,2}', p) or p in ('▁', '-', '.')]
base = json.load(open(DIR + '/vocab.json')); W, N, E = base['w'], base['n'], base['e']; at = {w: i for i, w in enumerate(W)}
R = collections.defaultdict(list)
for l in (l for f in SC.split(',') for l in open(f)):
    d = json.loads(l)
    if d['k'][0] in 'aA': continue   # a는 낱말만 모은 것
    for a, v in d['r'].items():
        if a in at and isinstance(v, dict):
            for x, s in v.items():
                x = x.strip()
                if x != a and not (d['k'][0] == 'G' and a in x) and isinstance(s, (int, float)) and 0 <= s <= 100 and re.fullmatch('[가-힣A-Za-z0-9]{1,10}', x): R[a, x].append(s)
for a, x in list(R):
    if (x, a) in R and a < x: R[a, x] = R[x, a] = R[a, x] + R[x, a]
KW = json.loads(open(DIR + '/kiwi-data.js').read().split('WordData=')[1].split(';\nif')[0]); assert KW['w'].split(' ') == W; KD = KW['d']; KQ = np.frombuffer(base64.b64decode(KW['v']), dtype=np.int8).reshape(-1, KD).astype(np.float32); KN = KQ / np.linalg.norm(KQ, axis=1, keepdims=True); DN = len(W)   # 뜻을 담는 것은 자료의 낱말까지. 점수표에만 나오는 말은 이름만 싣는다
for a, x in R:
    if x not in at: at[x] = len(W); W.append(x)
def emb(ws):
    o = []
    with torch.no_grad():
        for i in range(0, len(ws), 256):
            b = tk(ws[i:i + 256], padding=True, return_tensors='pt'); h = mo(**b).last_hidden_state; k = b['attention_mask'][..., None]; e = ((h * k).sum(1) / k.sum(1)).numpy(); o.append(e / np.linalg.norm(e, axis=1, keepdims=True))
    return np.concatenate(o)
X = emb(W); _, sv, U = np.linalg.svd(X, full_matrices=False); PC = U[:K]; Z = X @ PC.T; sc = float(np.abs(Z).max() / 127); Q = np.round(Z / sc).astype(np.int8); q = Q * sc
r = np.random.default_rng(1); a, b = r.integers(0, len(W), 40000), r.integers(0, len(W), 40000); print('차원', K, '줄이기 전후 차이', np.abs((X[a] * X[b]).sum(1) - (q[a] * q[b]).sum(1)).mean().round(4), '남은 힘', round(float((sv[:K]**2).sum() / (sv**2).sum()), 4))
def cur(i, j): d = float(q[i] @ q[j]); return np.interp(d + C['b'] * float(KN[i] @ KN[j]), *zip(*C['mix'])) if i < DN and j < DN else np.interp(d, *zip(*C['ai']))
tie = collections.defaultdict(list); LX, LY = zip(*C['llm'])
for (a, x), s in R.items():
    i, j = at[a], at[x]; f = float(cur(i, j)); v = float(np.interp(np.mean(s), LX, LY))
    if i < DN and j < DN and v <= 15 and f <= 22: continue   # 표가 없어도 낮게 나오는 짝은 싣지 않는다
    g = .85 * v + .15 * f; tie[a].append((j, int(np.clip(round(max(g, 95) if np.mean(s) >= 98 else min(g, 94)), 1, 99))))
# 손으로 채운 짝(hints.txt): 흔한 힌트마다 관련 있는 정답을 점수 묶음으로 적은 것. 표에 없으면 그대로 싣고, 표가 22점 넘게 낮으면 둘의 가운데로 올린다
# '정답= 점수 힌트 ...'는 점검해서 확정한 점수로, 표의 값을 올리든 내리든 그대로 바꾼다
GR, HAND, FIX = {}, {}, {}
for l in open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'hints.txt')):
    h, *ws = l.split()
    if h[0] == '@': GR[h[1:]] = ws; continue
    s = 0
    for w in ws:
        if w == '|': continue
        if w.isdigit(): s = int(w); continue
        if h[-1] == '=': FIX[h[:-1], w] = s; continue
        for p in [(h[:-1], w)] if h[-1] == '>' else [(a, h) for a in (GR[w[1:]] if w[0] == '@' else [w])]: HAND[p] = max(s, HAND.get(p, 0))   # '정답> 점수 힌트 ...'처럼 정답 쪽에서 적은 줄도 있다
ES, add, lift = set(E), 0, 0
for a, x in list(HAND):
    if a not in ES and x in ES: HAND.setdefault((x, a), HAND[a, x])   # 정답이 힌트 쪽에 적힌 것도 쓴다
have = {a: dict(L) for a, L in tie.items()}
for (a, x), s in HAND.items():
    if a not in ES or a == x or a in x: continue
    if x not in at: at[x] = len(W); W.append(x)
    o = have.setdefault(a, {}); j = at[x]
    if j not in o: r = have.get(x, {}).get(at[a]); o[j] = max(s, r) if r else s; add += 1
    elif o[j] < s - 22: o[j] = round((o[j] + s) / 2); lift += 1
for (a, x), s in FIX.items():
    if x not in at: at[x] = len(W); W.append(x)
    have.setdefault(a, {})[at[x]] = s
    if x in ES: have.setdefault(x, {})[at[a]] = s
tie = collections.defaultdict(list, {a: list(o.items()) for a, o in have.items()}); print('손으로 채운 짝', add, '올린 짝', lift, '확정한 짝', len(FIX))
# 히든워드는 95 이상이 나올 때까지 이어진다. 그런 말이 없는 정답은 가장 가까운 말을 95로 올린다
BAD = {w for w in open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'not-noun.txt')).read().split('\n', 1)[1].split() if w in at}  # 명사가 아닌 낱말
up = 0
for a in E:
    L = [(s, j) for j, s in tie[a] if a not in W[j] and W[j] not in BAD]
    if L and max(L)[0] < 95: b = max(L); up += 1; tie[a] = [(j, 95 if j == b[1] else s) for j, s in tie[a]]
print('95로 올린 정답', up)
t = bytearray(); n = 0
for a in E:
    L = sorted(tie[a]); n += len(L); t += bytes((len(L) & 255, len(L) >> 8))
    for i, s in L: t += bytes((i & 255, i >> 8, s))
b64 = lambda x: base64.b64encode(bytes(x)).decode()
open(LIB + 'words-data.js', 'w').write('/* 히든워드 낱말 자료. art/dp/word-ai.py가 만든다. 쓰임은 words.js에 적었다 */\n(typeof self!=="undefined"?self:globalThis).WordData=' + json.dumps({'d': K, 'n': N, 's': round(sc, 8), 'c': C['ai'], 'm': C['mix'], 'b': C['b'], 'k': KD, 'z': DN, 'w': ' '.join(W), 'x': ' '.join(sorted(BAD, key=lambda w: at[w])), 'e': [at[w] for w in E], 't': b64(t), 'v': b64(Q[:DN].tobytes()), 'u': KW['v']}, ensure_ascii=False, separators=(',', ':')) + ';\nif(typeof module==="object"&&module.exports)module.exports=(typeof self!=="undefined"?self:globalThis).WordData;\n')
meta, blob, off = {}, [], 0
def add(n, a, t):
    global off
    a = np.ascontiguousarray(a); b = a.tobytes(); b += b'\0' * (-len(b) % 4); meta[n] = [off, list(a.shape), t]; blob.append(b); off += len(b)
def q8(n, a): s = np.abs(a).max(1) / 127 + 1e-12; add(n, np.round(a / s[:, None]).astype(np.int8), 'b'); add(n + '.s', s.astype(np.float32), 'f')
f32 = lambda n, a: add(n, a.astype(np.float32), 'f')
q8('emb', S['embeddings.word_embeddings.weight'][keep]); f32('pos', S['embeddings.position_embeddings.weight'][:40] + S['embeddings.token_type_embeddings.weight'][0]); f32('ln.w', S['embeddings.LayerNorm.weight']); f32('ln.b', S['embeddings.LayerNorm.bias'])
for i in range(12):
    p = f'encoder.layer.{i}.'
    for n_, k in dict(q='attention.self.query', k='attention.self.key', v='attention.self.value', o='attention.output.dense', u='intermediate.dense', d='output.dense').items(): q8(f'{i}{n_}', S[p + k + '.weight']); f32(f'{i}{n_}.b', S[p + k + '.bias'])
    for n_, k in dict(a='attention.output.LayerNorm', e='output.LayerNorm').items(): f32(f'{i}{n_}.w', S[p + k + '.weight']); f32(f'{i}{n_}.b', S[p + k + '.bias'])
f32('pc', PC)
head = json.dumps({'t': meta, 'v': [[V[i][0], round(V[i][1], 3)] for i in keep]}, ensure_ascii=False, separators=(',', ':')).encode(); head += b' ' * (-len(head) % 4)
with open(LIB + 'word-ai.bin', 'wb') as f: f.write(len(head).to_bytes(4, 'little')); f.write(head); [f.write(b) for b in blob]
h = hashlib.sha1(open(LIB + 'word-ai.bin', 'rb').read()).hexdigest()[:8]; z = os.path.getsize(LIB + 'word-ai.bin'); j = open(LIB + 'word-ai.js').read(); open(LIB + 'word-ai.js', 'w').write(re.sub(r"VER = \{ v: '\w+', n: \d+ \}", f"VER = {{ v: '{h}', n: {z} }}", j))
print('낱말', len(W), '연상', n, '조각', len(keep), 'AI', z / 1e6, 'MB 자료', os.path.getsize(LIB + 'words-data.js') / 1e6, 'MB', h)
