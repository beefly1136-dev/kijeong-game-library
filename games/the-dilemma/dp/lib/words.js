/* 낱말끼리의 거리. 자료는 words-data.js에 있고, 앞쪽 D.n개가 직접 고른 낱말이다. 여기서는 0에서 100까지의 숫자로 바꾼다 */
(function (root, make) { if (typeof module === 'object' && module.exports) module.exports = make(require('./words-data.js')); else root.Words = make(root.WordData); })(typeof self !== 'undefined' ? self : this, function (D) {
  'use strict';
  const W = D.w.split(' '), at = new Map(W.map((w, i) => [w, i])), K = D.d; let V = null;
  function vec() { if (V) return V; const b = typeof atob === 'function' ? Uint8Array.from(atob(D.v), c => c.charCodeAt(0)) : Buffer.from(D.v, 'base64'), q = new Int8Array(b.buffer, b.byteOffset, b.length); V = new Float32Array(q.length); for (let i = 0; i < W.length; i++) { let s = 0; for (let k = 0; k < K; k++) s += q[i * K + k] ** 2; s = Math.sqrt(s) || 1; for (let k = 0; k < K; k++) V[i * K + k] = q[i * K + k] / s; } return V; }
  const MAP = [[-1, 0], [-.3, 1], [0, 10], [.2, 30], [.4, 56], [.55, 73], [.7, 85], [.8, 92], [.9, 96], [1, 99]];
  const pct = c => { for (let i = 1; i < MAP.length; i++) if (c <= MAP[i][0]) { const [a, p] = MAP[i - 1], [b, q] = MAP[i]; return Math.round(p + (q - p) * (c - a) / (b - a)); } return 99; };
  const cos = (i, j) => { const v = vec(); let s = 0; for (let k = 0; k < K; k++) s += v[i * K + k] * v[j * K + k]; return s; };
  /* 유사도 AI가 준비되면 낱말의 뜻(AI)에 함께 쓰이는 버릇(자료)을 절반 섞어 잰다. 자료에 없는 낱말은 AI만으로 잰다.
     숫자의 크기는 자료만 쓸 때와 같은 느낌이 되도록 맞춘 표를 쓴다. */
  const MIX = [[-1,0],[-0.151,1],[-0.07,6],[-0.006,10],[0.067,23],[0.145,41],[0.215,57],[0.285,70],[0.351,79],[0.435,85],[0.527,90],[0.627,93],[0.747,97],[1,99]], SOLO = [[-1,0],[-0.136,1],[-0.064,6],[-0.009,10],[0.055,23],[0.128,41],[0.198,57],[0.276,70],[0.353,79],[0.457,85],[0.568,90],[0.676,93],[0.796,97],[1,99]]; let T = null; const L = new Map();
  const curve = (m, c) => { for (let i = 1; i < m.length; i++) if (c <= m[i][0]) { const [a, p] = m[i - 1], [b, q] = m[i]; return Math.max(0, Math.round(p + (q - p) * (c - a) / (b - a))); } return 99; };
  const table = t => { T = t; }, learn = (w, v) => { L.set(w, v); if (L.size > 4000) L.delete(L.keys().next().value); };
  const mean = w => { if (L.has(w)) return L.get(w); const i = at.get(w); if (!T || i == null) return null; const n = T.n, v = new Float32Array(n); let s = 0; for (let k = 0; k < n; k++) { v[k] = T.q[i * n + k]; s += v[k] * v[k]; } s = Math.sqrt(s) || 1; for (let k = 0; k < n; k++) v[k] /= s; L.set(w, v); return v; };
  const dot = (a, b) => { let s = 0; for (let k = 0; k < a.length; k++) s += a[k] * b[k]; return s; };
  const has = w => at.has(w), knows = w => has(w) || L.has(w);
  /* 두 낱말의 가까움(0~100). 잴 수 없으면 null */
  const sim = (a, b) => { if (a === b) return 100; const x = mean(a), y = mean(b), k = has(a) && has(b); if (x && y) { const c = dot(x, y); return k ? curve(MIX, (c + .5 * cos(at.get(a), at.get(b))) / 1.5) : curve(SOLO, c); } return k ? pct(cos(at.get(a), at.get(b))) : null; };
  const near = (w, n) => { const i = at.get(w); if (i == null) return []; const x = mean(w); return W.slice(0, D.n).map((y, j) => [y, j === i ? -2 : x ? dot(x, mean(y)) + .5 * cos(i, j) : cos(i, j)]).sort((a, b) => b[1] - a[1]).slice(0, n).map(x => x[0]); };
  const pick = (rnd, not) => { for (let t = 0; t < 500; t++) { const w = W[D.e[Math.floor(rnd() * D.e.length)]]; if (!not || !not.includes(w)) return w; } return W[D.e[0]]; };
  const envelopes = (n, rnd) => { const u = []; return Array.from({ length: n }, () => Array.from({ length: 5 }, () => { const w = pick(rnd, u); u.push(w); return w; })); };
  return { has, knows, sim, near, table, learn, raw: (a, b) => [dot(mean(a), mean(b)), has(a) && has(b) ? cos(at.get(a), at.get(b)) : null], pct, pick, envelopes, size: W.length };
});
