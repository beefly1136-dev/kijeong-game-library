/* 낱말끼리의 가까움. 자료는 words-data.js에 있다.
   w: 낱말. 앞쪽 n개가 직접 고른 낱말이고 e가 정답이 되는 낱말이다.
   t: 정답마다 사람이 떠올릴 만한 말과 그 점수를 미리 매긴 연상 점수표. 표에 있으면 이 점수를 그대로 쓴다.
   x: 명사가 아닌 낱말. 저절로 나오는 힌트에 쓰지 않고, 사람이 적어도 받지 않는다.
   v: 앞쪽 z개 낱말의 뜻(AI가 읽은 것), u: 그 낱말이 글에서 함께 쓰이는 버릇(Kiwi). 표에 없는 짝은 둘을 더해 잰다.
   자료에 없는 말은 word-ai.js의 AI가 같은 방식으로 읽어 learn으로 넘기고, 그때는 뜻만으로 잰다. c와 m은 그 값을 0~100으로 바꾸는 눈금이다. */
(function (root, make) { if (typeof module === 'object' && module.exports) module.exports = make(require('./words-data.js')); else root.Words = make(root.WordData); })(typeof self !== 'undefined' ? self : this, function (D) {
  'use strict';
  const W = D.w.split(' '), at = new Map(W.map((w, i) => [w, i])), K = D.d, bin = s => typeof atob === 'function' ? Uint8Array.from(atob(s), c => c.charCodeAt(0)) : new Uint8Array(Buffer.from(s, 'base64')), L = new Map(), LIVE = new Map(); let V = null, U = null, T = null;
  const mean = w => { if (L.has(w)) return L.get(w); const i = at.get(w); if (!has(w)) return null; if (!V) V = new Int8Array(bin(D.v).buffer); const v = new Float32Array(K); for (let k = 0; k < K; k++) v[k] = V[i * K + k] * D.s; return v; };
  /* 연상 점수표: 정답 하나마다 [개수][낱말 번호, 점수]... */
  const tie = (a, b) => { if (!T) { T = new Map(); const q = bin(D.t); let p = 0; for (const i of D.e) { let n = q[p] | q[p + 1] << 8; p += 2; const m = new Map(); while (n--) { m.set(q[p] | q[p + 1] << 8, q[p + 2]); p += 3; } T.set(i, m); } } const i = at.get(a), j = at.get(b); if (i == null || j == null) return null; const x = T.get(i), y = T.get(j), u = x && x.get(j), v = y && y.get(i); return u != null ? u : v != null ? v : null; };
  /* 같은 말의 다른 꼴: 빨간색은 빨강으로, 달리기하기는 달리기로 바꿔 표를 한 번 더 찾는다 */
  const HUE = { 빨간색: '빨강', 빨강색: '빨강', 레드: '빨강', 파란색: '파랑', 파랑색: '파랑', 블루: '파랑', 노란색: '노랑', 노랑색: '노랑', 하얀색: '하양', 흰색: '하양', 검은색: '검정', 까만색: '검정', 녹색: '초록', 핑크: '분홍', 핑크색: '분홍' };
  const forms = w => { const o = HUE[w] ? [HUE[w]] : [], m = w.match(/^(.+?)(하기|하는|한다|해요|하다|함|색|들|이다|이요)$/); if (m && m[1].length > 1) o.push(m[1], m[1] + '하다'); return o; };
  const table = (a, b) => { const t = tie(a, b); if (t != null) return t; let u = null; for (const x of forms(b)) { const v = x === a ? 95 : tie(a, x); if (v != null && (u == null || v > u)) u = v; } return u; };
  const dot = (a, b) => { let s = 0; for (let k = 0; k < K; k++) s += a[k] * b[k]; return s; };
  const habit = (i, j) => { if (!U) U = new Int8Array(bin(D.u).buffer); let s = 0, x = 0, y = 0; for (let k = 0, p = i * D.k, q = j * D.k; k < D.k; k++, p++, q++) { s += U[p] * U[q]; x += U[p] ** 2; y += U[q] ** 2; } return s / (Math.sqrt(x * y) || 1); };
  const curve = (m, c) => { if (c <= m[0][0]) return m[0][1]; for (let i = 1; i < m.length; i++) if (c <= m[i][0]) { const [a, p] = m[i - 1], [b, q] = m[i]; return Math.round(p + (q - p) * (c - a) / (b - a)); } return m[m.length - 1][1]; };
  const learn = (w, v) => { L.set(w, v); if (L.size > 4000) L.delete(L.keys().next().value); }, has = w => at.get(w) < D.z, knows = w => has(w) || L.has(w);
  /* 두 낱말의 가까움(0~100). 잴 수 없으면 null */
  const feel = (a, b) => { const x = mean(a), y = mean(b); return !x || !y ? null : has(a) && has(b) ? curve(D.m, dot(x, y) + D.b * habit(at.get(a), at.get(b))) : curve(D.c, dot(x, y)); };
  /* 아는 낱말끼리인데 점수표에 없으면 사람이 떠올리지 않은 짝이다. 문장으로 재면 후하게 나오므로 견본을 손으로 매겨 본 만큼 낮춘다 */
  const THIN = [[0, 3], [20, 10], [32, 14], [45, 19], [55, 25], [63, 31], [75, 40], [100, 55]], thin = v => v == null ? null : curve(THIN, v);
  /* 제미나이가 그 자리에서 매긴 점수. 점수표에 없는 짝에만 쓴다 */
  const live = (a, b, s) => { const k = a + ' ' + b; if (s == null) return LIVE.has(k) ? LIVE.get(k) : null; if (LIVE.size > 4000) LIVE.clear(); LIVE.set(k, s); return s; };
  const sim = (a, b) => { if (a === b) return 100; const t = table(a, b) ?? live(a, b); return t != null ? t : has(a) && has(b) ? thin(feel(a, b)) : feel(a, b); };
  /* 명사만 받는다. 고유명사도 명사이므로 받는다. 자료에 없는 말은 끝의 꼴로 가린다: 움직임, 달리기처럼 -ㅁ, -기로 끝나면 명사형이다 */
  const BAD = new Set(D.x.split(' ')), DA = /(바|사이|캐나|르완|우간|소|수|판|람|혼|마쓰|조르|가나|온두라|부|자스민|샤|센)다$/, END = /(하는|되는|있는|없는|스러운|로운|적인|하게|하고|하며|하면|하지만|하여|해서|해요|했어|했다|세요|어요|아요|에요|예요|네요|군요|지요|습니다|입니다|합니다|됩니다|으로|에서|에게|에는|까지|부터|처럼|이랑|면서|지만|니까)$/;
  const noun = w => !BAD.has(w) && (at.has(w) || !(/다$/.test(w) && w.length > 1 && !DA.test(w)) && !END.test(w));
  /* 정답으로 쓰지 않는 말: 고유명사로 볼 수 있는 천체와 명절 이름, 한 낱말로 보기 어려운 말 */
  const OUT = new Set('화성 목성 토성 금성 수성 지구 태양 은하수 설날 추석 하나 한달 일년 지도자감 도장집 분수식 비밀문 숨은그림 귀신의집 곰인형 씨뿌리기 연못가 주인집'.split(' ')), ANS = D.e.filter(i => !OUT.has(W[i]) && !BAD.has(W[i]));
  const memo = new Map(), near = (w, n) => { if (!mean(w)) return []; if (memo.has(w)) return memo.get(w).slice(0, n); if (memo.size > 40) memo.clear(); memo.set(w, W.map((y, i) => { if (y.includes(w) || BAD.has(y)) return null; const t = tie(w, y); if (t == null && i >= D.n) return null; const c = has(y) ? feel(w, y) : 50; return [y, (t != null ? t : thin(c)) + c / 100]; }).filter(Boolean).sort((a, b) => b[1] - a[1]).slice(0, 200).map(x => x[0])); return memo.get(w).slice(0, n); };
  const pick = (rnd, not) => { for (let t = 0; t < 500; t++) { const w = W[ANS[Math.floor(rnd() * ANS.length)]]; if (!not || !not.includes(w)) return w; } return W[ANS[0]]; };
  const envelopes = (n, rnd) => { const u = []; return Array.from({ length: n }, () => Array.from({ length: 5 }, () => { const w = pick(rnd, u); u.push(w); return w; })); };
  return { noun, answers: () => ANS.map(i => W[i]), has, knows, sim, near, tie, table, live, learn, raw: (a, b) => [dot(mean(a), mean(b)), has(a) && has(b) ? habit(at.get(a), at.get(b)) : null], feel, pick, envelopes, size: W.length };
});
