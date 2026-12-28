/* 무너지는 다리의 규칙.
   다리마다 버티는 무게와 짐 하나의 값이 다르다. 짐은 한 사람이 하나에서 셋까지 진다.
   talk: 어느 다리로 짐을 몇 개 지고 갈지 모두에게 말한다. 앞 화면에는 다리마다 말한 무게의 합만 나온다.
   pick: 실제로 건널 다리와 짐의 수를 몰래 고른다. 남아서 다리를 고칠 수도 있다.
   walk: 실제 무게가 버티는 무게를 넘으면 그 다리의 모두가 떨어지고, 다리는 사라진 채로 다음 라운드가 온다.
   말한 다리에 말한 만큼만 지고 무사히 건너면 코인을 더 받는다.
   고치는 사람이 정해진 수 이상이면 무너진 다리 하나가 다시 놓이고, 고친 사람들은 그 다리의 주인이 된다.
   주인은 그 다리가 무너질 때까지, 무사히 건너는 사람마다 통행료를 받는다. */
(function (root, make) { if (typeof module === 'object' && module.exports) module.exports = make(require('../../shared/base.js')); else root.Engine = make(root.Base); })(typeof self !== 'undefined' ? self : this, function (Base) {
  'use strict';
  const { mix, cl } = Base, KIND = { stone: { name: '돌다리', w: .33, v: 2 }, iron: { name: '쇠다리', w: .27, v: 3 }, wood: { name: '나무다리', w: .22, v: 4 }, rope: { name: '밧줄다리', w: .18, v: 5 } }, ORDER = ['stone', 'iron', 'wood', 'rope'];
  const ROOM = [2.4, 2.1, 1.85], STAY = [1, 3], TOLL = 1, KEEP = 3, TW = ['fog', 'wind'], fixers = n => Math.max(1, Math.round(n / 8)), x2 = G => G.last ? 2 : 1;
  let E;
  const all = n => n < 9 ? ['stone', 'iron', 'rope'] : ORDER;
  /* 다리는 적어도 두 개 남는다. 넘치면 먼저 무너진 것부터 다시 놓인다 */
  const trim = (G, ks) => { const k = Math.max(0, G.gone.length - (ks.length - 2)); G.gone = G.gone.slice(k); return k; };
  const wage = G => STAY[G.gone.length && !G.last ? 1 : 0] * x2(G);   /* 고칠 다리가 있을 때 남으면 품삯이 오른다 */
  function settle(G) {
    const R = G.res = { b: [], who: {}, fix: 0, back: '' }, ids = E.inRound(G);
    for (const b of G.bridges) { const on = ids.filter(id => G.hand[id].go === b.k), w = on.reduce((s, id) => s + G.hand[id].load, 0), said = ids.filter(id => G.hand[id].say === b.k).reduce((s, id) => s + G.hand[id].bag, 0), ok = w <= b.cap; R.b.push({ k: b.k, cap: b.cap, v: b.v, w, said, n: on.length, ok }); for (const id of on) R.who[id] = { go: b.k, load: G.hand[id].load, ok, d: ok ? G.hand[id].load * b.v : 0 }; }
    const stay = ids.filter(id => G.hand[id].go === 'stay'); R.fix = stay.length; R.need = fixers(ids.length); const did = !G.last && G.gone.length > 0 && stay.length >= R.need; for (const id of stay) R.who[id] = { go: 'stay', load: 0, ok: true, d: wage(G) };
    for (const b of R.b) { b.own = (G.own[b.k] || []).filter(id => G.players[id]); if (!b.ok) { delete G.own[b.k]; continue; } for (const id of b.own) if (R.who[id]) R.who[id].toll = (R.who[id].toll || 0) + b.n * TOLL * x2(G); }
    if (did) { R.back = G.gone[0]; G.own[R.back] = stay; } G.gone = G.gone.filter(k => k !== R.back).concat(R.b.filter(b => !b.ok).map(b => b.k)); R.more = trim(G, all(ids.length));
    for (const id of ids) { const h = G.hand[id], w = R.who[id], p = G.players[id]; w.kept = h.said && h.go !== 'stay' && h.say === h.go && h.bag === h.load && w.ok; w.plus = w.kept ? KEEP * x2(G) : 0; w.toll = w.toll || 0; w.d += w.plus + w.toll; E.pay(G, p, w.d); if (G.practice) continue; if (w.kept) p.st.kept++; if (!w.ok) p.st.fell++; if (w.go === 'stay' && did) p.st.fix++; p.st.bag += w.ok ? w.load : 0; p.st.toll += w.toll; }
    R.b.sort((a, b) => (a.w / a.cap) - (b.w / b.cap));
  }
  const D = {
    MIN: 4, START: 0, FLOW: ['talk', 'pick', 'walk'], TIMES: { talk: 60, pick: 25 }, SET: { level: 1 },
    fresh: () => ({ st: { kept: 0, fell: 0, fix: 0, bag: 0, toll: 0 } }), twist: G => G.last ? 'last' : G.round < 3 ? '' : TW[(G.round - 3) % 2], begin(G) { G.gone = []; G.own = {}; },
    open(G, rnd, ids) {
      const n = ids.length, ks = all(n); G.gone = G.gone.filter(k => ks.includes(k)); trim(G, ks);
      const tot = ks.reduce((s, k) => s + KIND[k].w, 0), wind = G.tw === 'wind' ? .8 : 1; G.bridges = ks.filter(k => !G.gone.includes(k)).map(k => ({ k, name: KIND[k].name, v: KIND[k].v * x2(G), cap: Math.max(2, Math.round(ROOM[G.set.level] * n * KIND[k].w / tot * wind * (.9 + rnd() * .2))) }));
      for (const id of ids) G.hand[id] = { say: '', bag: 0, said: false, go: '', load: 0 };
    },
    leave: {
      pick(G) { for (const id of E.inRound(G)) { const h = G.hand[id]; if (h.go) continue; if (h.said) { h.go = h.say; h.load = h.bag; } else h.go = 'stay'; } settle(G); }          /* 고르지 않으면 말한 대로 간다 */
    },
    did: (G, h) => G.phase === 'talk' ? h.said : !!h.go,
    act(G, p, h, m) {
      const stay = m.b === 'stay', ok = stay || (G.bridges.some(b => b.k === m.b) && [1, 2, 3].includes(m.n)); if (!ok) return false;
      if (G.phase === 'talk' && m.k === 'say') { h.say = m.b; h.bag = stay ? 0 : m.n; h.said = true; return true; }
      if (G.phase === 'pick' && m.k === 'go') { h.go = m.b; h.load = stay ? 0 : m.n; return true; } return false;
    },
    bot(G, p, h, rnd) {
      const s = E.said(G), r = b => (b.cap - (s[b.k] || 0)) / b.cap; if (G.phase === 'talk') { if (rnd() < .06) return void D.act(G, p, h, { k: 'say', b: 'stay' }); const b = G.bridges.slice().sort((x, y) => (r(y) + rnd() * .5) - (r(x) + rnd() * .5))[0]; D.act(G, p, h, { k: 'say', b: b.k, n: 1 + Math.floor(rnd() * 2.6) }); }
      else if (G.phase === 'pick') { const u = rnd(); if (G.gone.length && !G.last && u < .16) return void D.act(G, p, h, { k: 'go', b: 'stay' }); if (h.said && h.say !== 'stay' && u < .8) return void D.act(G, p, h, { k: 'go', b: h.say, n: cl(h.bag + (rnd() < .25 ? 1 : 0), 1, 3) }); const b = G.bridges.slice().sort((x, y) => (r(y) + y.v * .04 + rnd() * .3) - (r(x) + x.v * .04 + rnd() * .3))[0]; D.act(G, p, h, { k: 'go', b: b.k, n: 1 + Math.floor(rnd() * 3) }); }
    },
    api: {
      KIND, ORDER, wage, TOLL, KEEP, TW, fixers, x2, all, said: G => { const o = {}; for (const id of E.inRound(G)) { const h = G.hand[id]; if (h.said && h.bag) o[h.say] = (o[h.say] || 0) + h.bag; } return o; },
      awards(G) {
        const a = E.list(G), top = f => a.filter(p => f(p) > 0).sort((x, y) => f(y) - f(x) || x.rank - y.rank)[0], out = []; let p = top(p => p.st.kept); if (p) out.push(['지킨 약속', p.name, `말한 대로 ${p.st.kept}번`]);
        p = top(p => p.st.bag); if (p) out.push(['무거운 어깨', p.name, `무사히 옮긴 짐 ${p.st.bag}개`]); p = top(p => p.st.toll); if (p) out.push(['다리의 주인', p.name, `통행료 ${p.st.toll}코인`]); return out;
      }
    }
  };
  return E = Base.engine(D);
});
