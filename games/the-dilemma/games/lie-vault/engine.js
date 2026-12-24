/* 거짓말 금고 규칙 (화면과 무관). 진행 화면(교사 브라우저)에서만 실행한다.
   1. 각자 금고 속 보석 수(1~M)를 받는다. 같은 방에 같은 수는 없다.
   2. 보석 수를 말한다. 거짓말해도 된다.
   3. 수상한 한 사람에게 코인을 건다.
   4. 거짓말을 들키지 않으면 말한 수만큼 코인을 얻는다. 들키면 얻지 못한다.
      의심이 맞으면 건 코인만큼 상대에게서 빼앗고, 틀리면 그만큼 빼앗긴다. */
(function (root, make) {
  if (typeof module === 'object' && module.exports) module.exports = make(); else root.Engine = make();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const TIMES = { seat: 20, claim: 45, doubt: 80 };
  const DEFAULTS = { rounds: 5, size: 5, rooms: 0, gems: 0, shuffle: false, all: false, times: TIMES };
  const STAKES = [1, 3, 5], START = 20, REFILL = 5, MIN = 3, MAX = 60;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const mix = (a, rnd) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  /* 인원에 맞춘 방 나누기: 한 방 최소 3명 */
  function partition(n, size, rooms) {
    if (n <= 0) return [];
    const most = Math.max(1, Math.floor(n / MIN)); let t = 1;
    if (rooms > 0) t = clamp(rooms, 1, most);
    else for (let k = 1, best = Infinity; k <= most; k++) { const d = Math.abs(n / k - size); if (d <= best + 1e-9) { best = d; t = k; } }
    return Array.from({ length: t }, (_, i) => Math.floor(n / t) + (i < n % t ? 1 : 0));
  }
  /* 보석 최대 수는 가장 큰 방 인원의 두 배 */
  function maxGems(set, sizes) {
    const big = Math.max(MIN, ...sizes);
    return Math.max(set.gems > 0 ? set.gems : Math.max(8, big * 2), big + 1);
  }

  function create(set) {
    return { phase: 'lobby', round: 0, practice: false, players: {}, order: [], tables: [], hand: {}, res: null, ranks: [], M: 10, last: false, met: {}, reseat: true, seq: 1, endAt: 0, left: 0, paused: false, beat: 0, quiz: {}, step: 0,
      set: Object.assign({}, DEFAULTS, set || {}, { times: Object.assign({}, TIMES, set && set.times) }) };
  }
  const list = G => G.order.map(id => G.players[id]).filter(Boolean);
  const active = G => list(G).filter(p => !p.rest && (p.on || p.bot));
  const inRound = G => G.tables.reduce((a, t) => a.concat(t.ids), []);
  const plan = G => { const n = active(G).length, sizes = partition(n, G.set.size, G.set.rooms); return { n, sizes, M: maxGems(G.set, sizes) }; };
  const stats = () => ({ lieOk: 0, lieBest: 0, hit: 0, bait: 0 });
  const started = G => !G.practice && !['lobby', 'brief', 'pdone'].includes(G.phase);

  function addPlayer(G, name, bot) {
    const used = new Set(list(G).map(p => p.name)); let n = name, i = 2; while (used.has(n)) n = name + i++;
    /* 늦게 온 사람은 지금까지의 가운데 점수에서 시작한다 */
    const c = list(G).map(p => p.coins).sort((a, b) => a - b), coins = started(G) && c.length ? Math.max(START, c[c.length >> 1]) : START;
    const p = { id: 'p' + G.seq++, name: n, bot: !!bot, on: true, rest: false, coins, luck: 0, table: -1, rank: 0, st: stats() };
    G.players[p.id] = p; G.order.push(p.id); return p;
  }
  function removePlayer(G, id) {
    delete G.players[id]; G.order = G.order.filter(x => x !== id); delete G.hand[id];
    G.tables.forEach(t => { t.ids = t.ids.filter(x => x !== id); }); G.tables = G.tables.filter(t => t.ids.length); G.ranks = G.ranks.filter(r => r.id !== id);
    for (const k in G.hand) if (G.hand[k].to === id) { G.hand[k].to = null; G.hand[k].stake = 0; }
  }
  function reset(G) {
    for (const p of list(G)) Object.assign(p, { coins: START, luck: 0, rank: 0, st: stats() });
    G.round = 0; G.res = null; G.ranks = []; G.met = {}; G.last = false;
  }

  const pair = (a, b) => a < b ? a + '|' + b : b + '|' + a;
  function seat(G, rnd) {
    const ids = active(G).map(p => p.id), sizes = partition(ids.length, G.set.size, G.set.rooms); let tables;
    if (G.set.shuffle || G.reseat || !G.tables.length) {
      let bs = Infinity;                                     /* 이미 만난 사람과 덜 겹치는 배정 */
      for (let k = 0; k < 60 && bs > 0; k++) {
        const s = mix(ids, rnd), ts = []; let at = 0, sc = 0;
        sizes.forEach((z, i) => { ts.push({ n: i, ids: s.slice(at, at + z) }); at += z; });
        for (const t of ts) for (let i = 0; i < t.ids.length; i++) for (let j = 0; j < i; j++) { const m = G.met[pair(t.ids[i], t.ids[j])] || 0; sc += m * m; }
        if (sc < bs) { bs = sc; tables = ts; }
      }
    } else {                                                 /* 자리 고정: 빠지거나 새로 온 사람만 맞춘다 */
      const map = new Map(), small = () => [...map.values()].sort((a, b) => a.ids.length - b.ids.length || a.n - b.n);
      const free = () => { let n = 0; while (map.has(n)) n++; return n; };
      ids.forEach(id => { const n = G.players[id].table; if (n >= 0) { if (!map.has(n)) map.set(n, { n, ids: [] }); map.get(n).ids.push(id); } });
      if (!map.size) map.set(0, { n: 0, ids: [] });
      ids.filter(id => !(G.players[id].table >= 0)).forEach(id => small()[0].ids.push(id));
      while (map.size < sizes.length) { const t = { n: free(), ids: [] }; map.set(t.n, t); while (t.ids.length < Math.floor(ids.length / sizes.length)) t.ids.push(small().pop().ids.pop()); }
      for (let g = 0; g < 200; g++) {
        const s = small(), lo = s[0], hi = s[s.length - 1]; if (map.size < 2 || lo.ids.length >= MIN) break;
        if (hi.ids.length > MIN) lo.ids.push(hi.ids.pop()); else { map.delete(lo.n); lo.ids.forEach(id => small()[0].ids.push(id)); }
      }
      tables = [...map.values()].sort((a, b) => a.n - b.n);
    }
    tables.forEach(t => t.ids.sort((a, b) => G.order.indexOf(a) - G.order.indexOf(b)));
    G.moved = tables.some(t => t.ids.some(id => G.players[id].table !== t.n));
    tables.forEach(t => t.ids.forEach(id => { G.players[id].table = t.n; }));
    G.reseat = false; G.tables = tables;
  }
  /* 여러 번 섞어, 지금까지의 카드 운이 가장 고르게 되는 것을 쓴다 */
  function deal(G, t, rnd) {
    const mid = (G.M + 1) / 2, deck = Array.from({ length: G.M }, (_, i) => i + 1); let best, bs = Infinity;
    for (let k = 0; k < 8; k++) {
      const c = mix(deck, rnd).slice(0, t.ids.length), s = c.reduce((a, v, i) => a + (G.players[t.ids[i]].luck + (v - mid) / G.M * (G.last ? 2 : 1)) ** 2, 0);
      if (s < bs) { bs = s; best = c; }
    }
    t.ids.forEach((id, i) => { G.players[id].luck += (best[i] - mid) / G.M * (G.last ? 2 : 1); G.hand[id] = { gem: best[i], say: 0, to: null, stake: 0, done: false }; });
  }
  function startRound(G, practice, rnd) {
    rnd = rnd || Math.random; if (active(G).length < MIN) return false;
    G.practice = !!practice; G.round = practice ? 0 : G.round + 1; G.last = !practice && G.round >= G.set.rounds; G.hand = {}; G.res = null;
    seat(G, rnd); G.M = maxGems(G.set, G.tables.map(t => t.ids.length));
    for (const id of inRound(G)) { const p = G.players[id]; p.fill = p.coins < REFILL; if (p.fill) p.coins = REFILL; }
    G.tables.forEach(t => { deal(G, t, rnd); for (let i = 0; i < t.ids.length; i++) for (let j = 0; j < i; j++) { const k = pair(t.ids[i], t.ids[j]); G.met[k] = (G.met[k] || 0) + 1; } });
    G.phase = G.moved ? 'seat' : 'claim'; return true;
  }
  const mates = (G, id) => { const t = G.tables.find(t => t.ids.includes(id)); return t ? t.ids.filter(x => x !== id) : []; };
  function say(G, id, n) { const h = G.hand[id]; n |= 0; if (!h || h.say || G.phase !== 'claim' || n < 1 || n > G.M) return false; h.say = n; return true; }
  function doubt(G, id, to, stake) {
    const h = G.hand[id]; if (!h || G.phase !== 'doubt') return false;
    if (to == null) { h.to = null; h.stake = 0; h.done = true; return true; }
    if (!mates(G, id).includes(to) || !STAKES.includes(stake)) return false;
    h.to = to; h.stake = stake; h.done = true; return true;
  }
  function settle(G) {
    const x = G.last ? 2 : 1, R = {};
    for (const id of inRound(G)) { const h = G.hand[id]; R[id] = { id, gem: h.gem, say: h.say, lie: h.say !== h.gem, by: [], bait: 0, own: 0, bet: 0, to: h.to, stake: h.stake }; }
    for (const id in R) { const r = R[id], t = R[r.to]; if (!t) continue; t.by.push(id); r.bet = (t.lie ? r.stake : -r.stake) * x; t.bait += (t.lie ? -r.stake : r.stake) * x; }
    for (const id in R) {
      const r = R[id], p = G.players[id], was = p.coins; r.caught = r.lie && r.by.length > 0; r.own = r.caught ? 0 : r.say * x;
      p.coins = Math.max(0, was + r.own + r.bait + r.bet); r.total = p.coins - was;
      if (G.practice) continue;
      if (r.lie && !r.caught) { p.st.lieOk++; p.st.lieBest = Math.max(p.st.lieBest, r.say - r.gem); } if (r.bet > 0) p.st.hit++; p.st.bait += Math.max(0, r.bait);
    }
    G.res = R; if (!G.practice) rank(G);
  }
  function rank(G) {
    const old = {}; G.ranks.forEach((r, i) => { old[r.id] = { rank: r.rank, i }; }); const at = p => old[p.id] ? old[p.id].i : 999;
    const a = list(G).sort((x, y) => y.coins - x.coins || at(x) - at(y)); let k = 0;
    G.ranks = a.map((p, i) => { if (!i || a[i - 1].coins !== p.coins) k = i + 1; p.rank = k; const o = old[p.id], r = G.res && G.res[p.id]; return { id: p.id, coins: p.coins, rank: k, prev: o ? o.rank : 0, from: o ? o.i : -1, d: r ? r.total : 0 }; });
  }
  /* 공개 때 TV에 한 장면씩 보여 줄 순간 */
  function moments(G) {
    const a = Object.values(G.res || {}), top = (f, g) => a.filter(f).sort((x, y) => g(y) - g(x))[0], out = [];
    const lie = top(r => r.lie && !r.caught, r => r.say - r.gem), caught = top(r => r.caught, r => r.by.length * 10 + r.say), bait = top(r => r.bait > 0, r => r.bait);
    if (caught) out.push(Object.assign({ k: 'caught' }, caught)); if (bait) out.push(Object.assign({ k: 'bait' }, bait)); if (lie) out.push(Object.assign({ k: 'lie' }, lie)); return out;
  }
  function awards(G) {
    const a = list(G), top = f => a.filter(p => f(p) > 0).sort((x, y) => f(y) - f(x) || x.rank - y.rank)[0], out = [];
    let p = top(p => p.st.lieOk * 100 + p.st.lieBest); if (p && p.st.lieOk) out.push(['완벽한 거짓말', p.name, `들키지 않은 거짓말 ${p.st.lieOk}번`]);
    p = top(p => p.st.hit); if (p) out.push(['꿰뚫는 눈', p.name, `맞힌 의심 ${p.st.hit}번`]);
    p = top(p => p.st.bait); if (p) out.push(['위험한 진실', p.name, `의심한 사람에게서 ${p.st.bait}코인`]);
    return out;
  }
  function next(G, rnd) {
    switch (G.phase) {
      case 'seat': G.phase = 'claim'; break;
      case 'claim': for (const id in G.hand) if (!G.hand[id].say) G.hand[id].say = G.hand[id].gem; G.phase = 'doubt'; break;   /* 시간이 지나면 진실로 말한 것이 된다 */
      case 'doubt': settle(G); G.phase = 'reveal'; break;
      case 'reveal': if (G.practice) { reset(G); G.practice = false; G.phase = 'pdone'; } else G.phase = G.last ? 'final' : 'rank'; break;
      case 'rank': if (!startRound(G, false, rnd)) return null; break;
      default: return null;
    }
    return G.phase;
  }
  function progress(G) {
    if (G.phase !== 'claim' && G.phase !== 'doubt') return null;
    const ids = inRound(G).filter(id => G.players[id] && (G.players[id].on || G.players[id].bot));
    return [ids.filter(id => G.phase === 'claim' ? G.hand[id].say : G.hand[id].done).length, ids.length];
  }
  /* 가상 학생 */
  function botSay(G, id, rnd) {
    const h = G.hand[id], M = G.M, low = h.gem <= M / 2;
    say(G, id, rnd() < (low ? .6 : .12) ? clamp(Math.round(M * (.45 + .5 * rnd())), Math.min(M, h.gem + 1), M) : h.gem);
  }
  function botDoubt(G, id, rnd) {
    const me = G.hand[id], m = mates(G, id); let to = null, bs = .76;
    for (const o of m) { const q = G.hand[o], s = q.say / G.M * .5 + (m.filter(x => G.hand[x].say === q.say).length > 1 ? .35 : 0) + (q.say === me.gem ? 2 : 0) + (q.say !== q.gem ? .08 : 0) + rnd() * .5; if (s > bs) { bs = s; to = o; } }
    if (to) doubt(G, id, to, bs > 2 ? 5 : bs > 1.05 ? 3 : 1); else doubt(G, id, null);
  }
  return { DEFAULTS, STAKES, START, MIN, MAX, partition, maxGems, create, list, active, inRound, plan, addPlayer, removePlayer, reset, startRound, mates, say, doubt, settle, moments, awards, next, progress, botSay, botDoubt };
});
