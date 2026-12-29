/* 두 개의 열쇠의 규칙.
   게임을 시작할 때 모두가 금 열쇠나 은 열쇠를 몰래 받는다. 은 열쇠는 인원의 4분의 1이고, 선생님이 수를 바꿀 수 있다. 게임이 끝날 때까지 바뀌지 않는다.
   room : 라운드마다 방이 새로 섞인다. 방의 상자를 함께 돌릴지 빼돌릴지 몰래 고른다. 게임에서 한 번, 같은 방 사람의 열쇠를 몰래 확인할 수 있다.
          빼돌린 사람이 한 명 이하면 상자가 열려 모두의 문이 그만큼 열린다. 두 명 이상이면 상자가 잠긴다.
   show : 방마다 누가 빼돌렸는지 공개한다. 욕심이었는지 은 열쇠였는지는 알 수 없다.
   vote : 가운데 라운드와 마지막 라운드에만 있다. 반 전체에서 은 열쇠로 의심되는 한 사람을 지목한다.
   name : 가장 많이 지목된 사람이 열쇠를 공개한다. 은 열쇠면 코인의 절반을 잃고, 금 열쇠면 위로로 코인을 받는다. 은 열쇠를 지목한 사람은 게임이 끝날 때 코인을 받는다.
   마지막에 모두의 문이 열리면 금 열쇠가, 닫히면 은 열쇠가 코인을 받는다. */
(function (root, make) { if (typeof module === 'object' && module.exports) module.exports = make(require('../../shared/base.js')); else root.Engine = make(root.Base); })(typeof self !== 'undefined' ? self : this, function (Base) {
  'use strict';
  const { mix, cl } = Base, TURN = 4, TAKE = 8, WIN = 15, HIT = 4, SORRY = 5, EASE = [.86, 1.02, 1.15];
  const most = n => Math.max(1, Math.floor((n - 1) / 2)), silvers = (n, s) => s && s.silver ? cl(s.silver, 1, most(n)) : Math.max(1, Math.round(n / 4)), rooms = (n, s) => { const z = s && s.size || 5; return n < z + 1 ? 1 : Math.max(2, Math.round(n / z)); }, x2 = G => G.last ? 2 : 1;
  let E;
  const total = G => G.set.rounds + 1, need = G => G.need;   /* 마지막 라운드는 두 번으로 친다 */
  /* 문이 열리는 데 필요한 비율. 방이 작을수록 상자가 잘 열리므로 방 크기와 은 열쇠 수에 맞춘다. */
  function goal(n, st) { const R = rooms(n, st), k = silvers(n, st), q = (k * .65 + (n - k) * .2) / n; let s = 0; for (let i = 0; i < R; i++) { const m = Math.floor(n / R) + (i < n % R ? 1 : 0); s += (1 - q) ** m + m * q * (1 - q) ** (m - 1); } return s / R * EASE[st.level]; }
  /* 라운드마다 처음 만나는 사람끼리 섞는다 */
  const mk = (a, b) => a < b ? a + '|' + b : b + '|' + a;
  function deal(G, rnd, ids) {
    const R = rooms(ids.length, G.set), cut = a => { const g = Array.from({ length: R }, () => []); a.forEach((id, i) => g[i % R].push(id)); return g; }, one = (g, x) => g.reduce((s, y) => s + (y === x ? 0 : (G.met[mk(x, y)] || 0) ** 2), 0), cost = g => g.reduce((s, x) => s + one(g, x), 0) / 2;
    let g = cut(ids), sc = g.reduce((s, a) => s + cost(a), 0); if (R > 1) for (let t = 0; t < 6000 && sc > 0; t++) {
      const a = g[Math.floor(rnd() * R)], b = g[Math.floor(rnd() * R)]; if (a === b) continue; const i = Math.floor(rnd() * a.length), j = Math.floor(rnd() * b.length), was = cost(a) + cost(b); [a[i], b[j]] = [b[j], a[i]]; const d = cost(a) + cost(b) - was; if (d > 0) [a[i], b[j]] = [b[j], a[i]]; else sc += d;
    }
    return g;
  }
  function settle(G) {
    const x = x2(G), R = G.res = { rooms: [], who: {}, from: G.door }; for (const [i, g] of G.rooms.entries()) {
      const ids = g.filter(id => G.players[id] && G.hand[id]), t = ids.filter(id => G.hand[id].take).length, ok = ids.length > 0 && t < 2; R.rooms.push({ i, n: ids.length, t, ok });
      if (ok) G.door += x / (total(G) * G.rooms.length);
      for (const id of ids) { const h = G.hand[id], p = G.players[id], d = E.pay(G, p, ok ? (h.take ? TAKE : TURN) * x : 0); R.who[id] = { d, take: h.take, ok, t, n: ids.length }; if (!G.practice) { p.st[h.take ? 'take' : 'turn']++; } }
    }
    R.to = G.door;
  }
  /* 지목을 센다. 가장 많이 지목된 사람이 여럿이면 제비로 한 사람을 정한다 */
  function count(G, rnd) {
    const by = {}; for (const id of E.inRound(G)) { const s = G.hand[id].sus; if (!s || !G.players[s]) continue; (by[s] = by[s] || []).push(id); if (!G.practice) G.players[id].sus.push(s); }
    const n = Math.max(0, ...Object.values(by).map(a => a.length)), top = mix(Object.keys(by).filter(k => by[k].length === n), rnd)[0]; if (!top) return; const p = G.players[top];
    p.open = true; G.named = { id: top, by: by[top], silver: p.silver, d: E.pay(G, p, p.silver ? -Math.floor(p.coins / 2) : SORRY), all: Object.keys(by).filter(k => k !== top).sort((a, b) => by[b].length - by[a].length).slice(0, 4).map(k => [k, by[k].length]) };
  }
  const D = {
    MIN: 4, START: 10, FLOW: ['room', 'show', 'vote', 'name'], TIMES: { room: 60, vote: 40 }, SET: { level: 1, size: 5, silver: 0 },
    fresh: () => ({ silver: false, saw: '', open: false, sus: [], st: { take: 0, turn: 0 } }), twist: G => G.last ? 'last' : '',
    begin(G, rnd) { G.door = 0; G.need = goal(E.active(G).length, G.set); G.named = null; G.met = {}; const a = mix(E.active(G).map(p => p.id), rnd), k = silvers(a.length, G.set); for (const p of E.list(G)) { p.silver = p.open = false; p.saw = ''; } a.slice(0, k).forEach(id => { G.players[id].silver = true; }); },
    open(G, rnd, ids) { G.named = null; G.rooms = deal(G, rnd, ids); for (const [i, g] of G.rooms.entries()) for (const id of g) { G.hand[id] = { room: i, take: null, sus: '' }; if (!G.practice) for (const y of g) if (y < id) { const k = mk(id, y); G.met[k] = (G.met[k] || 0) + 1; } } },
    leave: { room(G) { for (const id in G.hand) if (G.hand[id].take === null) G.hand[id].take = false; settle(G); }, vote: count },
    skip: (G, ph) => ph === 'vote' ? !E.voting(G) : ph === 'name' && !G.named,
    did: (G, h) => G.phase === 'room' ? h.take !== null : !!h.sus,
    act(G, p, h, m) {
      const mate = m.id !== p.id && G.rooms[h.room].includes(m.id) && !!G.players[m.id];
      if (G.phase === 'room' && m.k === 'key') { h.take = m.v === true; return true; }
      if (G.phase === 'room' && m.k === 'check' && mate && !p.saw) { p.saw = m.id; return true; }
      if (G.phase === 'vote' && m.k === 'sus' && m.id !== p.id && E.can(G).includes(m.id)) { h.sus = m.id; return true; }
      return false;
    },
    bot(G, p, h, rnd) {
      if (G.phase === 'room') { if (!p.saw && rnd() < .3) { const g = G.rooms[h.room].filter(x => x !== p.id); if (g.length) D.act(G, p, h, { k: 'check', id: g[Math.floor(rnd() * g.length)] }); } D.act(G, p, h, { k: 'key', v: rnd() < (p.silver ? .62 : .2) }); }
      else if (G.phase === 'vote') { const v = {}; for (const x of E.can(G)) if (x !== p.id) v[x] = G.players[x].st.take + rnd() * 1.6 + (p.saw === x ? (G.players[x].silver !== p.silver ? 9 : -9) : 0); const b = Object.keys(v).sort((a, c) => v[c] - v[a])[0]; if (b) D.act(G, p, h, { k: 'sus', id: b }); }
    },
    finish(G) {
      const open = G.door >= need(G) - 1e-9, by = {}; for (const p of E.list(G)) { p.hit = p.sus.filter(s => G.players[s] && G.players[s].silver).length; for (const s of p.sus) (by[s] = by[s] || []).push(p.id); }
      const who = {}; for (const p of E.list(G)) { const win = p.silver !== open; who[p.id] = { win, side: win ? WIN : 0, eye: p.hit * HIT }; who[p.id].d = E.pay(G, p, who[p.id].side + who[p.id].eye); p.seen = (by[p.id] || []).length; }
      G.end = { open, who, by, silver: E.list(G).filter(p => p.silver).map(p => p.id) };
    },
    api: {
      TURN, TAKE, WIN, HIT, SORRY, silvers, rooms, most,
      voting: G => G.practice || G.last || G.round === Math.ceil(G.set.rounds / 2), can: G => E.inRound(G).filter(id => !G.players[id].open),   /* 이미 열쇠를 공개한 사람은 다시 지목하지 않는다 */
      need, x2, open: G => G.door >= need(G) - 1e-9,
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
