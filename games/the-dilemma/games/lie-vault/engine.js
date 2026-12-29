/* 거짓말 금고의 규칙.
   모두가 금고의 주인이다. 금고마다 주인이 서너 명 있고, 절반쯤은 보석, 나머지는 함정이다.
   look: 내 금고를 몰래 들여다보고 "보석입니다", "함정입니다" 가운데 하나를 모두에게 말한다. 누가 무슨 말을 했는지 공개된다.
   bet : 돌아다니며 묻고 속인다. 한 사람에게만 귓속말을 보낼 수도 있다. 그리고 남의 금고 하나에 코인을 건다.
   open: 보석이면 건 사람이 건 만큼 더 얻고, 금고에 남은 코인을 주인들이 나눈다. 함정이면 건 코인을 주인들이 모두 나눠 가진다.
   황금 금고는 얻고 잃는 코인이 두 배다. 주인은 자기 금고에 걸 수 없으므로, 사람이 몰려도 손해를 보거나 혼자 크게 벌지 않게 GOLD 사이에서 받는다.
   그래서 주인은 보석이면 사람을 쫓고, 함정이면 사람을 불러야 한다. */
(function (root, make) { if (typeof module === 'object' && module.exports) module.exports = make(require('../../shared/base.js')); else root.Engine = make(root.Base); })(typeof self !== 'undefined' ? self : this, function (Base) {
  'use strict';
  const { mix, cl } = Base, STAKES = [1, 3, 5], UNIT = 6, GOLD = [8, 12], WHISPER = 2, TW = ['count', 'gold', 'flip'];
  const count = n => cl(Math.round(n / 4), 3, 9), pay = G => G.last ? 2 : 1, times = (G, i) => pay(G) * (i === G.gold ? 2 : 1);
  let E;
  const own = (G, i) => G.safes[i].saw.filter(id => G.players[id] && G.hand[id]), view = (G, i, v) => own(G, i).filter(id => G.hand[id].say === v), lies = G => G.safes.reduce((s, x, i) => s + view(G, i, !x.gem).length, 0);
  function settle(G) {
    const R = G.res = { safes: [], who: {} }, ids = E.inRound(G); for (const id of ids) R.who[id] = { got: 0, own: 0, lie: G.hand[id].say !== G.safes[G.hand[id].see].gem };
    G.safes.forEach((s, i) => {
      const gold = i === G.gold, x = times(G, i), ow = own(G, i), on = ids.filter(id => G.hand[id].stake && G.hand[id].on === i), sum = on.reduce((a, id) => a + G.hand[id].stake * x, 0), pot = UNIT * Math.max(1, ow.length) * x, r = { i, gem: s.gem, n: on.length, sum, pot, gold, each: 0, bet: [] }; let left = 0;
      for (const id of on) { const st = G.hand[id].stake * x, v = s.gem ? Math.max(1, sum > pot ? Math.floor(st * pot / sum) : st) : -Math.min(G.players[id].coins, st); R.who[id].got = v; left += s.gem ? 0 : -v; r.bet.push([id, v]); }
      if (s.gem) left = Math.max(0, pot - sum); r.left = left; r.each = ow.length ? Math.round(left / ow.length) : 0; if (left && !r.each) r.each = 1; if (gold) r.each = cl(r.each, GOLD[0], GOLD[1]); for (const id of ow) R.who[id].own = r.each; r.bet.sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])); R.safes.push(r);
    });
    for (const id of ids) { const w = R.who[id], p = G.players[id]; w.total = E.pay(G, p, w.got + w.own); if (G.practice) continue; if (w.lie) p.st.bait += w.own; else p.st.truth++; if (w.got > 0) p.st.gem += w.got; }
    R.safes.sort((a, b) => a.n - b.n || a.i - b.i);
  }
  const D = {
    MIN: 4, START: 20, FLOW: ['look', 'bet', 'open'], TIMES: { look: 20, bet: 75 },
    fresh: () => ({ st: { bait: 0, gem: 0, truth: 0 } }),
    twist: G => G.last ? 'last' : G.round < 2 ? '' : TW[(G.round - 2) % 3],
    open(G, rnd, ids) {
      const S = count(ids.length), gems = cl(Math.floor(S / 2) + (rnd() < .5 && S % 2 ? 1 : 0), 1, S - 1), kind = mix(Array.from({ length: S }, (_, i) => i < gems), rnd);
      G.gold = G.tw === 'gold' ? Math.floor(rnd() * S) : -1; G.gems = gems; G.lies = -1; G.safes = kind.map(gem => ({ gem, saw: [] }));
      const seat = mix(Array.from({ length: S }, (_, i) => i), rnd); for (const [k, id] of ids.entries()) { const p = G.players[id]; if (!G.practice && p.coins < 5) p.coins = 5; const see = seat[k % S]; G.safes[see].saw.push(id); G.hand[id] = { see, say: null, on: -1, stake: 0, sent: [], box: [] }; }
    },
    leave: { look(G) { for (const id in G.hand) if (G.hand[id].say === null) G.hand[id].say = G.safes[G.hand[id].see].gem; if (G.tw === 'count') G.lies = lies(G); }, bet: settle },   /* 말하지 않으면 본 대로 말한 것이 된다 */
    did: (G, h) => G.phase === 'look' ? h.say !== null : h.stake > 0,
    act(G, p, h, m) {
      if (m.k === 'say' && (G.phase === 'look' ? h.say === null : G.phase === 'bet' && G.tw === 'flip')) { h.say = m.v === true; return true; }
      if (G.phase !== 'bet') return false; const i = m.on | 0;
      if (m.k === 'bet' && G.safes[i] && i !== h.see && STAKES.includes(m.v) && m.v * pay(G) <= p.coins) { h.on = i; h.stake = m.v; return true; }
      if (m.k === 'tell' && h.sent.length < WHISPER && !h.sent.includes(m.id) && G.players[m.id] && G.hand[m.id] && G.hand[m.id].see !== h.see) { h.sent.push(m.id); G.hand[m.id].box.push({ f: p.id, s: h.see, v: m.v === true }); return true; }
      return false;
    },
    bot(G, p, h, rnd) {
      const s = G.safes, gem = s[h.see].gem; if (G.phase === 'look') return void D.act(G, p, h, { k: 'say', v: rnd() < (gem ? .6 : .66) ? !gem : gem });
      if (G.phase !== 'bet') return; const to = E.inRound(G).filter(id => G.hand[id].see !== h.see), real = to.filter(id => !G.players[id].bot);
      if (to.length && rnd() < .7) D.act(G, p, h, { k: 'tell', id: real.length && rnd() < .4 ? real[Math.floor(rnd() * real.length)] : to[Math.floor(rnd() * to.length)], v: rnd() < .65 ? !gem : gem });
      let best = -1, bv = -9; s.forEach((x, i) => { if (i === h.see) return; const v = (view(G, i, true).length - view(G, i, false).length) * .1 + h.box.reduce((a, b) => a + (b.s === i ? (b.v ? .4 : -.4) : 0), 0) + (i === G.gold ? .3 : 0) + rnd() * 1.8; if (v > bv) { bv = v; best = i; } });
      const st = STAKES.filter(x => x * pay(G) <= p.coins); if (st.length) D.act(G, p, h, { k: 'bet', on: best, v: st[Math.floor(rnd() * st.length)] });
    },
    api: {
      STAKES, UNIT, GOLD, WHISPER, TW, count, own, view, pay2: pay, times,
      awards(G) {
        const a = E.list(G), top = f => a.filter(p => f(p) > 0).sort((x, y) => f(y) - f(x) || x.rank - y.rank)[0], out = []; let p = top(p => p.st.bait); if (p) out.push(['완벽한 거짓말', p.name, `거짓말한 금고에서 ${p.st.bait}코인`]);
        p = top(p => p.st.gem); if (p) out.push(['꿰뚫는 눈', p.name, `남의 보석에서 ${p.st.gem}코인`]); p = top(p => p.st.truth); if (p) out.push(['정직한 주인', p.name, `진실 ${p.st.truth}번`]); return out;
      }
    }
  };
  return E = Base.engine(D);
});
