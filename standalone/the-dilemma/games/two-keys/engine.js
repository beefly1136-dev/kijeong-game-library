/* 두 개의 열쇠의 규칙.
   게임을 시작할 때 모두가 금 열쇠나 은 열쇠를 몰래 받는다. 넷에 하나는 은 열쇠다.
   room : 라운드마다 방이 새로 섞인다. 방의 상자를 함께 돌릴지 빼돌릴지 몰래 고른다. 게임에서 한 번, 같은 방 사람의 열쇠를 몰래 확인할 수 있다.
          빼돌린 사람이 한 명 이하면 상자가 열려 모두의 문이 그만큼 열린다. 두 명 이상이면 상자가 잠긴다.
   show : 방마다 몇 명이 빼돌렸는지만 공개한다.
   doubt: 같은 방 사람 가운데 은 열쇠로 의심되는 사람을 몰래 적는다. 맞았는지는 게임이 끝날 때 공개된다.
   마지막에 모두의 문이 열리면 금 열쇠가, 닫히면 은 열쇠가 코인을 받는다. */
(function (root, make) { if (typeof module === 'object' && module.exports) module.exports = make(require('../../shared/base.js')); else root.Engine = make(root.Base); })(typeof self !== 'undefined' ? self : this, function (Base) {
  'use strict';
  const { mix, cl } = Base, TURN = 4, TAKE = 8, WIN = 15, HIT = 4, MISS = 2, CAUGHT = 1, EASE = [.72, .88, 1.04];
  const silvers = n => Math.max(1, Math.round(n / 4)), rooms = n => n < 6 ? 1 : Math.max(2, Math.round(n / 5)), x2 = G => G.last ? 2 : 1;
  let E;
  const total = G => G.set.rounds + 1, need = G => G.need;   /* 마지막 라운드는 두 번으로 친다 */
  /* 문이 열리는 데 필요한 비율. 방이 작을수록 상자가 잘 열리므로 방 크기와 은 열쇠 수에 맞춘다. */
  function goal(n, lv) { const R = rooms(n), k = silvers(n), q = (k * .85 + (n - k) * .2) / n; let s = 0; for (let i = 0; i < R; i++) { const m = Math.floor(n / R) + (i < n % R ? 1 : 0); s += (1 - q) ** m + m * q * (1 - q) ** (m - 1); } return s / R * EASE[lv]; }
  /* 라운드마다 처음 만나는 사람끼리 섞는다 */
  const mk = (a, b) => a < b ? a + '|' + b : b + '|' + a;
  function deal(G, rnd, ids) {
    const R = rooms(ids.length), cut = a => { const g = Array.from({ length: R }, () => []); a.forEach((id, i) => g[i % R].push(id)); return g; }, one = (g, x) => g.reduce((s, y) => s + (y === x ? 0 : (G.met[mk(x, y)] || 0) ** 2), 0), cost = g => g.reduce((s, x) => s + one(g, x), 0) / 2;
    let g = cut(ids), sc = g.reduce((s, a) => s + cost(a), 0); if (R > 1) for (let t = 0; t < 6000 && sc > 0; t++) {
      const a = g[Math.floor(rnd() * R)], b = g[Math.floor(rnd() * R)]; if (a === b) continue; const i = Math.floor(rnd() * a.length), j = Math.floor(rnd() * b.length), was = cost(a) + cost(b); [a[i], b[j]] = [b[j], a[i]]; const d = cost(a) + cost(b) - was; if (d > 0) [a[i], b[j]] = [b[j], a[i]]; else sc += d;
    }
    return g;
  }
  function settle(G) {
    const x = x2(G), R = G.res = { rooms: [], who: {}, from: G.door }; for (const [i, g] of G.rooms.entries()) {
      const ids = g.filter(id => G.players[id] && G.hand[id]), t = ids.filter(id => G.hand[id].take).length, ok = ids.length > 0 && t < 2; R.rooms.push({ i, n: ids.length, t, ok });
      if (ok) G.door += x / (total(G) * G.rooms.length);
      for (const id of ids) { const h = G.hand[id], p = G.players[id], d = E.pay(G, p, ok ? (h.take ? TAKE : TURN) * x : 0); R.who[id] = { d, take: h.take, ok, t, n: ids.length }; if (!G.practice) { p.st[h.take ? 'take' : 'turn']++; p.log.push({ r: G.round, w: ids.filter(y => y !== id), t }); } }
    }
    R.to = G.door;
  }
  const D = {
    MIN: 4, START: 10, FLOW: ['room', 'show', 'doubt'], TIMES: { room: 60, doubt: 20 }, SET: { level: 1 },
    fresh: () => ({ silver: false, used: false, log: [], sus: [], st: { take: 0, turn: 0 } }), twist: G => G.last ? 'last' : '',
    begin(G, rnd) { G.door = 0; G.need = goal(E.active(G).length, G.set.level); G.met = {}; const a = mix(E.active(G).map(p => p.id), rnd), k = silvers(a.length); for (const p of E.list(G)) { p.silver = false; p.used = false; } a.slice(0, k).forEach(id => { G.players[id].silver = true; }); },
    open(G, rnd, ids) { G.rooms = deal(G, rnd, ids); for (const [i, g] of G.rooms.entries()) for (const id of g) { G.hand[id] = { room: i, take: null, saw: null, sus: null }; if (!G.practice) for (const y of g) if (y < id) { const k = mk(id, y); G.met[k] = (G.met[k] || 0) + 1; } } },
    leave: { room(G) { for (const id in G.hand) if (G.hand[id].take === null) G.hand[id].take = false; settle(G); }, doubt(G) { if (!G.practice) for (const id of E.inRound(G)) { const s = G.hand[id].sus; if (s && G.players[s]) G.players[id].sus.push(s); } } },
    did: (G, h) => G.phase === 'room' ? h.take !== null : h.sus !== null,
    act(G, p, h, m) {
      const mate = m.id !== p.id && G.rooms[h.room].includes(m.id) && !!G.players[m.id];
      if (G.phase === 'room' && m.k === 'key') { h.take = m.v === true; return true; }
      if (G.phase === 'room' && m.k === 'check' && mate && !p.used) { p.used = true; h.saw = m.id; return true; }
      if (G.phase === 'doubt' && m.k === 'sus' && h.sus === null) { h.sus = mate ? m.id : ''; return true; }
      return false;
    },
    bot(G, p, h, rnd) {
      if (G.phase === 'room') { if (!p.used && rnd() < .3) { const g = G.rooms[h.room].filter(x => x !== p.id); if (g.length) D.act(G, p, h, { k: 'check', id: g[Math.floor(rnd() * g.length)] }); } D.act(G, p, h, { k: 'key', v: rnd() < (p.silver ? .8 : .16) }); }
      else if (G.phase === 'doubt') { const g = G.rooms[h.room].filter(x => x !== p.id && G.players[x]), sc = x => p.log.reduce((s, l) => s + (l.w.includes(x) ? l.t / Math.max(1, l.w.length) - .3 : 0), 0) + rnd() * .15 + (h.saw === x ? (G.players[x].silver ? 9 : -9) : 0), b = g.sort((a, c) => sc(c) - sc(a))[0]; D.act(G, p, h, { k: 'sus', id: b && sc(b) > .12 ? b : '' }); }
    },
    finish(G) {
      const open = G.door >= need(G) - 1e-9, by = {}; for (const p of E.list(G)) { p.hit = p.sus.filter(s => G.players[s] && G.players[s].silver).length; p.miss = p.sus.length - p.hit; for (const s of p.sus) by[s] = (by[s] || 0) + 1; }
      const who = {}; for (const p of E.list(G)) { const win = p.silver !== open; who[p.id] = { win, side: win ? WIN : 0, eye: p.hit * HIT - p.miss * MISS, caught: p.silver ? (by[p.id] || 0) * CAUGHT : 0 }; who[p.id].d = E.pay(G, p, who[p.id].side + who[p.id].eye - who[p.id].caught); p.seen = by[p.id] || 0; }
      G.end = { open, who, silver: E.list(G).filter(p => p.silver).map(p => p.id) };
    },
    api: {
      TURN, TAKE, WIN, HIT, MISS, CAUGHT, silvers, rooms, need, x2, open: G => G.door >= need(G) - 1e-9,
      /* 문이 열릴 때까지 이번 라운드의 방 기준으로 상자가 몇 개 더 필요한가 */
      more: G => Math.max(0, Math.ceil((need(G) - G.door) * total(G) * (G.rooms ? G.rooms.length : 1) - 1e-6)),
      awards(G) {
        const a = E.list(G), top = f => a.filter(p => f(p) > 0).sort((x, y) => f(y) - f(x) || x.rank - y.rank)[0], out = []; let p = top(p => p.hit || 0); if (p) out.push(['꿰뚫는 눈', p.name, `은 열쇠를 ${p.hit}번 맞혔다`]);
        p = a.filter(p => p.silver).sort((x, y) => (x.seen || 0) - (y.seen || 0) || x.rank - y.rank)[0]; if (p) out.push(['그림자', p.name, p.seen ? `의심받은 횟수 ${p.seen}번` : '한 번도 의심받지 않았다']); p = top(p => p.silver ? 0 : p.st.turn); if (p) out.push(['굳은 손', p.name, `함께 돌린 횟수 ${p.st.turn}번`]); return out;
      }
    }
  };
  return E = Base.engine(D);
});
