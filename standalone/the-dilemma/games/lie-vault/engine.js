/* 거짓말 금고의 규칙.
   금고 여러 개를 반 전체가 함께 노린다. 절반쯤은 보석, 나머지는 함정이다.
   look: 각자 금고 하나를 몰래 들여다보고 "보석입니다", "함정입니다" 가운데 하나를 모두에게 말한다.
   bet : 말한 사람 수를 보고 돌아다니며 묻고 속인 뒤, 금고 하나에 코인을 건다. 코인을 내고 금고 하나를 더 들여다볼 수 있다.
   open: 보석 금고는 정해진 인원 이상이 걸어야 열리고, 건 만큼 나눠 가진다. 함정이면 건 코인을 잃고, 그 함정을 보고도 보석이라고 말한 사람들이 나눠 가진다. */
(function (root, make) { if (typeof module === 'object' && module.exports) module.exports = make(require('../../shared/base.js')); else root.Engine = make(root.Base); })(typeof self !== 'undefined' ? self : this, function (Base) {
  'use strict';
  const { mix, cl } = Base, STAKES = [1, 3, 5], PEEK = 3, SHARE = 8, TW = ['gold', 'names', 'eye'];
  const count = n => cl(Math.round(n / 4), 3, 9), need = n => Math.max(2, Math.round(n / count(n))), pot = G => SHARE * G.need * (G.last ? 2 : 1), pay = G => G.last ? 2 : 1;
  let E;
  const view = (G, i, who) => G.safes[i].saw.filter(id => G.players[id] && G.hand[id] && (who == null || G.hand[id].say === who));
  function settle(G) {
    const x = pay(G), R = G.res = { safes: [], who: {} }, ids = E.inRound(G); for (const id of ids) R.who[id] = { got: 0, bait: 0, cost: G.hand[id].paid, lie: G.hand[id].say !== G.safes[G.hand[id].see].gem };
    G.safes.forEach((s, i) => {
      const on = ids.filter(id => G.hand[id].stake && G.hand[id].on === i), sum = on.reduce((a, id) => a + G.hand[id].stake, 0), liars = view(G, i, true), r = { i, gem: s.gem, n: on.length, sum: sum * x, open: on.length > 0 && (!s.gem || on.length >= G.need), pot: s.pot, liars: 0, each: 0 };
      if (r.open && s.gem) for (const id of on) R.who[id].got = Math.max(1, Math.round(s.pot * G.hand[id].stake / sum));
      if (r.open && !s.gem) { let bag = 0; for (const id of on) { const l = Math.min(G.players[id].coins, G.hand[id].stake * x); R.who[id].got = -l; bag += l; } const b = liars.filter(id => G.hand[id].on !== i); r.liars = b.length; if (b.length && bag) { r.each = Math.max(1, Math.round(bag / b.length)); for (const id of b) R.who[id].bait = r.each; } }
      R.safes.push(r);
    });
    for (const id of ids) { const w = R.who[id], p = G.players[id], h = G.hand[id]; w.total = E.pay(G, p, w.got + w.bait); if (G.practice) continue; p.st.bait += w.bait; if (w.got > 0) p.st.gem += w.got; if (w.got < 0) p.st.fell++; if (!w.lie) p.st.truth++; }
    R.safes.sort((a, b) => a.n - b.n || a.i - b.i);
  }
  const D = {
    MIN: 4, START: 20, FLOW: ['look', 'bet', 'open'], TIMES: { look: 15, bet: 75 },
    fresh: () => ({ st: { bait: 0, gem: 0, truth: 0, fell: 0 } }),
    twist: G => G.last ? 'last' : G.round < 2 ? '' : TW[(G.round - 2) % 3],
    open(G, rnd, ids) {
      const n = ids.length, S = count(n), gems = cl(Math.floor(S / 2) + (rnd() < .5 && S % 2 ? 1 : 0), 1, S - 1), kind = mix(Array.from({ length: S }, (_, i) => i < gems), rnd); G.need = need(n);
      G.gold = G.tw === 'gold' ? Math.floor(rnd() * S) : -1; G.safes = kind.map((gem, i) => ({ gem, pot: pot(G) * (i === G.gold ? 2 : 1), saw: [] }));
      const seat = mix(Array.from({ length: S }, (_, i) => i), rnd); for (const [k, id] of ids.entries()) { const p = G.players[id]; if (!G.practice && p.coins < 5) p.coins = 5; const see = seat[k % S]; G.safes[see].saw.push(id); G.hand[id] = { see, say: null, on: -1, stake: 0, pass: false, more: -1, paid: 0 }; }
    },
    leave: { look(G) { for (const id in G.hand) if (G.hand[id].say === null) G.hand[id].say = G.safes[G.hand[id].see].gem; }, bet: settle },   /* 말하지 않으면 본 대로 말한 것이 된다 */
    did: (G, h) => G.phase === 'look' ? h.say !== null : h.stake > 0 || h.pass,
    act(G, p, h, m) {
      if (G.phase === 'look' && m.k === 'say' && h.say === null) { h.say = m.v === true; return true; }
      if (G.phase !== 'bet') return false; const i = m.on | 0;
      if (m.k === 'bet' && G.safes[i] && STAKES.includes(m.v) && m.v * pay(G) <= p.coins) { h.on = i; h.stake = m.v; h.pass = false; return true; }
      if (m.k === 'pass') { h.on = -1; h.stake = 0; h.pass = true; return true; }
      if (m.k === 'peek' && G.safes[i] && h.more < 0 && i !== h.see) { const c = G.tw === 'eye' ? 0 : PEEK; if (p.coins < c + 1) return false; p.coins -= c; h.paid = c; h.more = i; return true; }
      return false;
    },
    bot(G, p, h, rnd) {
      const s = G.safes; if (G.phase === 'look') { D.act(G, p, h, { k: 'say', v: rnd() < (s[h.see].gem ? .55 : .72) ? !s[h.see].gem : s[h.see].gem }); return; }
      if (G.phase !== 'bet') return; const know = i => i === h.see || i === h.more ? s[i].gem : null; let best = -1, bv = -9;
      s.forEach((x, i) => { const k = know(i), v = k === true ? 3 + rnd() : k === false ? -9 : .4 + view(G, i, true).length * .25 - view(G, i, false).length * .1 + rnd() * 1.4; if (v > bv) { bv = v; best = i; } });
      const max = Math.floor(p.coins / pay(G)), st = STAKES.filter(x => x <= max); if (!st.length || (know(best) !== true && rnd() < .08)) D.act(G, p, h, { k: 'pass' }); else D.act(G, p, h, { k: 'bet', on: best, v: know(best) ? st[st.length - 1] : st[Math.floor(rnd() * st.length)] });
    },
    api: {
      STAKES, PEEK, TW, need, count, view, pay2: pay,
      says: G => G.safes.map((_, i) => [view(G, i, true).length, view(G, i, false).length]),
      awards(G) {
        const a = E.list(G), top = f => a.filter(p => f(p) > 0).sort((x, y) => f(y) - f(x) || x.rank - y.rank)[0], out = []; let p = top(p => p.st.bait); if (p) out.push(['완벽한 거짓말', p.name, `함정으로 ${p.st.bait}코인`]);
        p = top(p => p.st.gem); if (p) out.push(['꿰뚫는 눈', p.name, `보석으로 ${p.st.gem}코인`]); p = top(p => p.st.truth); if (p) out.push(['진실한 증인', p.name, `진실 ${p.st.truth}번`]); return out;
      }
    }
  };
  return E = Base.engine(D);
});
