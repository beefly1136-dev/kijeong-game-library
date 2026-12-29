/* 유사도 AI: 낱말의 뜻을 숫자 묶음으로 바꾸는 작은 언어 모델(e5-small-korean, MIT)을 낱말 놀이에 맞게 다시 가르쳐 이 기기 안에서 바로 돌린다.
   이 모델은 바깥 서비스에 아무것도 보내지 않는다. 별도 작업자(Worker)에서 돌아 화면이 멈추지 않는다.
   Words.learn에 결과를 넘기면 그다음부터 Words.sim이 이 뜻을 쓴다.
   LIVE에 중간 서버(servers/word-live) 주소가 있으면, 점수표에 없는 짝은 먼저 제미나이에게 묻는다. 늦거나, 오류가 나거나, 사용량이 다 차면 저절로 이 기기의 모델로 잰다. */
(function (root) {
  'use strict';
  function build(buf) {
    const dv = new DataView(buf), n = dv.getUint32(0, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), base = 4 + n, Q = {};
    const f = k => { const [o, s] = H.t[k]; return new Float32Array(buf, base + o, s.reduce((a, b) => a * b, 1)); }, w = k => { const [o, s] = H.t[k], q = new Int8Array(buf, base + o, s[0] * s[1]), z = f(k + '.s'), r = new Float32Array(q.length); for (let i = 0, p = 0; i < s[0]; i++) for (let j = 0; j < s[1]; j++, p++) r[p] = q[p] * z[i]; return r; };
    const em = H.t.emb, eq = new Int8Array(buf, base + em[0], em[1][0] * em[1][1]), es = f('emb.s'), V = new Map(H.v.map(([p, s], i) => [p, [i, s]])), DM = 384, long = Math.max(...H.v.map(x => x[0].length));
    for (let i = 0; i < 12; i++) { for (const k of 'qkvoud') { Q[i + k] = w(i + k); Q[i + k + 'b'] = f(i + k + '.b'); } for (const k of 'ae') { Q[i + k + 'w'] = f(i + k + '.w'); Q[i + k + 'b'] = f(i + k + '.b'); } }
    const pos = f('pos'), lw = f('ln.w'), lb = f('ln.b'), pc = f('pc'), PN = H.t.pc[1][0];
    /* 낱말을 조각으로: 점수의 합이 가장 큰 나눔을 고른다 */
    function pieces(t) { t = '▁' + t.replace(/\s+/g, '▁'); const N = t.length, best = Array(N + 1).fill(null); best[0] = [0, -1, 0]; for (let i = 0; i < N; i++) { if (!best[i]) continue; for (let j = i + 1; j <= Math.min(N, i + long); j++) { const p = V.get(t.slice(i, j)); if (!p && j > i + 1) continue; const s = best[i][0] + (p ? p[1] : -30); if (!best[j] || s > best[j][0]) best[j] = [s, i, p ? p[0] : 3]; } } const o = []; for (let i = N; i > 0; i = best[i][1]) o.push(best[i][2]); return o.reverse(); }
    const mul = (W, b, X, L, I, O) => { const Y = new Float32Array(L * O); for (let l = 0; l < L; l++) { const x = l * I; for (let o = 0; o < O; o++) { let p = o * I, a = 0, c = 0, d = 0, e = 0; for (let i = x, z = x + I; i < z; i += 4, p += 4) { a += W[p] * X[i]; c += W[p + 1] * X[i + 1]; d += W[p + 2] * X[i + 2]; e += W[p + 3] * X[i + 3]; } Y[l * O + o] = a + c + d + e + b[o]; } } return Y; };
    const norm = (X, L, w, b) => { for (let l = 0; l < L; l++) { let m = 0, v = 0; const p = l * DM; for (let i = 0; i < DM; i++) m += X[p + i]; m /= DM; for (let i = 0; i < DM; i++) v += (X[p + i] - m) ** 2; v = 1 / Math.sqrt(v / DM + 1e-12); for (let i = 0; i < DM; i++) X[p + i] = (X[p + i] - m) * v * w[i] + b[i]; } return X; };
    /* 가우스 오차 함수의 근사 */
    const erf = x => { const s = x < 0 ? -1 : 1; x = Math.abs(x); const t = 1 / (1 + .3275911 * x); return s * (1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - .284496736) * t + .254829592) * t * Math.exp(-x * x)); };
    function run(ids) {
      const L = ids.length, X = new Float32Array(L * DM); for (let l = 0; l < L; l++) for (let i = 0; i < DM; i++) X[l * DM + i] = eq[ids[l] * DM + i] * es[ids[l]] + pos[l * DM + i]; norm(X, L, lw, lb);
      for (let n = 0; n < 12; n++) {
        const q = mul(Q[n + 'q'], Q[n + 'qb'], X, L, DM, DM), k = mul(Q[n + 'k'], Q[n + 'kb'], X, L, DM, DM), v = mul(Q[n + 'v'], Q[n + 'vb'], X, L, DM, DM), A = new Float32Array(L * DM);
        for (let h = 0; h < 12; h++) for (let l = 0; l < L; l++) { const s = []; let m = -1e9, z = 0; for (let j = 0; j < L; j++) { let a = 0; for (let i = h * 32; i < h * 32 + 32; i++) a += q[l * DM + i] * k[j * DM + i]; s[j] = a / Math.sqrt(32); if (s[j] > m) m = s[j]; } for (let j = 0; j < L; j++) z += s[j] = Math.exp(s[j] - m); for (let j = 0; j < L; j++) { const a = s[j] / z; for (let i = h * 32; i < h * 32 + 32; i++) A[l * DM + i] += a * v[j * DM + i]; } }
        const o = mul(Q[n + 'o'], Q[n + 'ob'], A, L, DM, DM); for (let i = 0; i < o.length; i++) X[i] += o[i]; norm(X, L, Q[n + 'aw'], Q[n + 'ab']); const u = mul(Q[n + 'u'], Q[n + 'ub'], X, L, DM, 1536); for (let i = 0; i < u.length; i++) u[i] *= .5 * (1 + erf(u[i] * Math.SQRT1_2)); const d = mul(Q[n + 'd'], Q[n + 'db'], u, L, 1536, DM); for (let i = 0; i < d.length; i++) X[i] += d[i]; norm(X, L, Q[n + 'ew'], Q[n + 'eb']);
      }
      const e = new Float32Array(DM); let s = 0; for (let l = 0; l < L; l++) for (let i = 0; i < DM; i++) e[i] += X[l * DM + i] / L; for (const x of e) s += x * x; s = Math.sqrt(s); for (let i = 0; i < DM; i++) e[i] /= s; return e;
    }
    const raw = t => run([0, ...pieces(t), 2]);
    /* words-data.js의 낱말과 같은 자리로 옮긴다 */
    const read = t => { const e = raw(t), z = new Float32Array(PN); for (let p = 0; p < PN; p++) { let a = 0; for (let i = 0; i < DM; i++) a += e[i] * pc[p * DM + i]; z[p] = a; } return z; };
    return { read, raw, pieces };
  }
  if (typeof module === 'object' && module.exports) { module.exports = { build }; return; }
  if (typeof document === 'undefined') {   /* 작업자 안 */
    let M = null; const wait = []; const doit = m => postMessage({ id: m.id, v: m.w.map(w => M.read(w)) });
    onmessage = async e => {
      const m = e.data; if (m.w) { if (M) doit(m); else wait.push(m); return; }
      try {
        let c = null, r = null; try { c = await caches.open('mc-word-ai'); r = await c.match(m.url); } catch (_) {} let buf;
        if (r) buf = await r.arrayBuffer(); else { r = await fetch(m.url); if (!r.ok) throw Error(r.status); const all = m.size, rd = r.body.getReader(), P = []; let n = 0; for (;;) { const { done, value } = await rd.read(); if (done) break; P.push(value); n += value.length; postMessage({ p: Math.min(99, Math.round(n / all * 100)) }); } const u = new Uint8Array(n); let o = 0; for (const x of P) { u.set(x, o); o += x.length; } buf = u.buffer; try { for (const k of await c.keys()) await c.delete(k); await c.put(m.url, new Response(buf.slice(0))); } catch (_) {} }
        M = build(buf); M.read('준비'); postMessage({ ok: 1 }); wait.splice(0).forEach(doit);
      } catch (x) { postMessage({ bad: String(x) }); }
    }; return;
  }
  /* 화면 쪽 */
  const here = document.currentScript.src, VER = { v: '5d7eb561', n: 24977632 }, A = root.WordAI = { state: 'off', pct: 0, on: () => {}, load, learn }; let W = null, id = 0, boot = null; const Q = new Map();
  function load() {
    hello();
    return boot || (boot = new Promise(res => {
      const fail = () => { if (A.state === 'ok') return; A.state = 'bad'; boot = null; for (const f of Q.values()) f(false); Q.clear(); A.on(); res(false); }; A.state = 'load'; A.pct = 0;
      try { W = new Worker(here); } catch (_) { return fail(); } W.onerror = fail;
      W.onmessage = e => { const m = e.data; if (m.p != null) { A.pct = m.p; A.on(); } else if (m.bad) fail(); else if (m.ok) { A.state = 'ok'; A.on(); res(true); } else if (Q.has(m.id)) { const f = Q.get(m.id); Q.delete(m.id); f(m.v); } }; W.postMessage({ url: new URL('word-ai.bin?v=' + VER.v, here).href, size: VER.n });
    }));
  }
  /* 제미나이에게 묻기. 거의 동시에 들어온 낱말은 한 번에 모아 묻는다. ask는 점수를 받으면 true, 못 받으면 false를 돌려주고 절대 멈춰 있지 않는다 */
  const LIVE = root.WORD_LIVE || '', LATE = 3500, rest = { quota: 120000, key: 600000, site: 600000, many: 30000 }; let until = LIVE ? 0 : Infinity, miss = 0; const box = new Map(), sent = new Map();
  const post = (a, w) => { const c = new AbortController(), t = setTimeout(() => c.abort(), LATE); return fetch(LIVE, { method: 'POST', body: JSON.stringify({ a, w }), signal: c.signal }).then(r => r.json()).catch(() => ({ why: 'slow' })).then(r => { clearTimeout(t); if (r.s) { miss = 0; for (const x in r.s) if (w.includes(x) && r.s[x] >= 0 && r.s[x] < 100) root.Words.live(a, x, Math.round(r.s[x])); } else { miss++; until = Date.now() + (rest[r.why] || (miss > 1 ? 30000 : 0)); A.on(); } }); };
  const flush = a => { const w = [...box.get(a).w], done = box.get(a).done; box.delete(a); const P = []; for (let i = 0; i < w.length; i += 20) P.push(post(a, w.slice(i, i + 20))); Promise.all(P).then(done); };
  function ask(a, w) { if (Date.now() < until || !/^[가-힣ㄱ-ㅎㅏ-ㅣA-Za-z0-9]{1,12}$/.test(w)) return Promise.resolve(false); const k = a + ' ' + w; if (sent.has(k)) return sent.get(k); let b = box.get(a); if (!b) { b = { w: new Set() }; b.p = new Promise(r => { b.done = r; }); box.set(a, b); setTimeout(flush, 120, a); } b.w.add(w); const p = b.p.then(() => { sent.delete(k); return root.Words.live(a, w) != null; }); sent.set(k, p); return p; }
  /* 켤 때 한 번, 중간 서버가 준비되었는지 본다. 사용량은 쓰지 않는다 */
  const hello = () => { if (!LIVE || A.live != null) return; A.live = false; const c = new AbortController(); setTimeout(() => c.abort(), 6000); fetch(LIVE, { signal: c.signal }).then(r => r.json()).then(r => { A.live = !!r.ok; if (!r.ok) until = Date.now() + rest.key; A.on(); }).catch(() => { until = Date.now() + 30000; }); };
  /* 낱말을 잴 수 있게 한다: 점수표, 제미나이, 이 기기의 모델 차례로. 끝나면 true, 아무것도 쓸 수 없으면 false. ws는 [적은 낱말, 정답] */
  A.text = () => A.live && Date.now() >= until ? '제미나이가 실시간으로 유사도를 잽니다. 연결이 안 되면 게임 안의 AI가 이어서 잽니다.' : A.state === 'ok' ? '유사도 AI가 준비되었습니다. 어떤 말이든 잴 수 있습니다.' : A.state === 'bad' ? '유사도 AI를 불러오지 못했습니다. 사전에 있는 낱말만 잴 수 있습니다.' : `유사도 AI를 준비하는 중입니다${A.pct ? `. ${A.pct}%` : ''}`;
  function learn(ws) { const [w, a] = ws; if (ws.length === 2 && w && a && w !== a) { if (root.Words.table(a, w) != null || root.Words.live(a, w) != null) return Promise.resolve(true); if (Date.now() >= until) return ask(a, w).then(ok => ok || local(ws)); } return local(ws); }
  function local(ws) { const u = [...new Set(ws)].filter(w => w && !root.Words.knows(w)); if (!u.length) return Promise.resolve(true); return load().then(ok => ok && new Promise(res => { const k = ++id; Q.set(k, v => { if (v) u.forEach((w, i) => root.Words.learn(w, v[i])); res(!!v); }); W.postMessage({ id: k, w: u }); setTimeout(() => { if (Q.has(k)) { Q.delete(k); res(false); } }, 20000); })); }
})(typeof window !== 'undefined' ? window : globalThis);
