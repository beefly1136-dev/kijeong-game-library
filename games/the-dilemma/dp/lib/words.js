/* 낱말끼리의 거리. 자료는 words-data.js에 있고, 앞쪽 D.n개가 직접 고른 낱말이다. 여기서는 0에서 100까지의 숫자로 바꾼다 */
(function (root, make) { if (typeof module === 'object' && module.exports) module.exports = make(require('./words-data.js')); else root.Words = make(root.WordData); })(typeof self !== 'undefined' ? self : this, function (D) {
  'use strict';
  const W = D.w.split(' '), at = new Map(W.map((w, i) => [w, i])), K = D.d; let V = null;
  function vec() { if (V) return V; const b = typeof atob === 'function' ? Uint8Array.from(atob(D.v), c => c.charCodeAt(0)) : Buffer.from(D.v, 'base64'), q = new Int8Array(b.buffer, b.byteOffset, b.length); V = new Float32Array(q.length); for (let i = 0; i < W.length; i++) { let s = 0; for (let k = 0; k < K; k++) s += q[i * K + k] ** 2; s = Math.sqrt(s) || 1; for (let k = 0; k < K; k++) V[i * K + k] = q[i * K + k] / s; } return V; }
  const MAP = [[-1, 0], [-.3, 1], [0, 10], [.2, 30], [.4, 56], [.55, 73], [.7, 85], [.8, 92], [.9, 96], [1, 99]];
  const pct = c => { for (let i = 1; i < MAP.length; i++) if (c <= MAP[i][0]) { const [a, p] = MAP[i - 1], [b, q] = MAP[i]; return Math.round(p + (q - p) * (c - a) / (b - a)); } return 99; };
  const cos = (i, j) => { const v = vec(); let s = 0; for (let k = 0; k < K; k++) s += v[i * K + k] * v[j * K + k]; return s; };
  const has = w => at.has(w), sim = (a, b) => a === b ? 100 : has(a) && has(b) ? pct(cos(at.get(a), at.get(b))) : 0;
  const near = (w, n) => { const i = at.get(w); if (i == null) return []; return W.slice(0, D.n).map((x, j) => [x, j === i ? -2 : cos(i, j)]).sort((a, b) => b[1] - a[1]).slice(0, n).map(x => x[0]); };
  const pick = (rnd, not) => { for (let t = 0; t < 500; t++) { const w = W[D.e[Math.floor(rnd() * D.e.length)]]; if (!not || !not.includes(w)) return w; } return W[D.e[0]]; };
  const envelopes = (n, rnd) => { const u = []; return Array.from({ length: n }, () => Array.from({ length: 5 }, () => { const w = pick(rnd, u); u.push(w); return w; })); };
  return { has, sim, near, pick, envelopes, size: W.length };
});
