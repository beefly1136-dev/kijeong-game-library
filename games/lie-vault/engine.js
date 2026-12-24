/* 거짓말 금고 — 규칙 엔진 (화면과 무관한 순수 규칙. 선생님 브라우저에서만 실행)
   개인전: 모두가 매 라운드 비밀 카드를 받고, 같은 방 친구들에게 선언하고, 서로의 말에 코인을 건다. */
(function (root, make) {
  if (typeof module === 'object' && module.exports) module.exports = make(); else root.LVEngine = make();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const ROOMS = ['루비', '사파이어', '에메랄드', '토파즈', '자수정', '오팔', '산호', '비취', '호박', '진주', '흑요석', '청금석', '석류석', '월장석', '수정', '옥'];
  const TIMES = { seat: 25, talk: 75, claim: 25, bet: 75, reveal: 30, rank: 20 };
  const DEFAULTS = { rounds: 6, size: 5, rooms: 0, gems: 0, start: 0, cap: 0, shuffle: true, rankAll: true, auto: true, times: Object.assign({}, TIMES) };
  const MIN_PLAYERS = 3;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const shuffle = (a, rnd) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  /* ---------- 인원에 맞춘 자동 조절 ---------- */
  /* 방 크기 목록. rooms를 정하면 그 수에 맞추고, 아니면 한 방이 size명에 가장 가깝게(최소 3명) */
  function partition(n, size, rooms) {
    if (n <= 0) return [];
    let t = 1;
    if (rooms > 0) t = clamp(rooms, 1, Math.max(1, Math.floor(n / MIN_PLAYERS)));
    else {
      let best = Infinity;
      for (let k = 1; k <= Math.max(1, Math.floor(n / MIN_PLAYERS)); k++) {
        const d = Math.abs(n / k - size);
        if (d <= best + 1e-9) { best = d; t = k; }
      }
    }
    return Array.from({ length: t }, (_, i) => Math.floor(n / t) + (i < n % t ? 1 : 0));
  }
  /* 보석 최대 수와 점수는 가장 큰 방 인원을 따라 함께 커지고 작아진다 */
  function config(set, sizes, last) {
    const big = Math.max(MIN_PLAYERS, ...sizes);
    const auto = Math.max(8, big * 2);
    let M = set.gems > 0 ? set.gems : auto;
    M = Math.max(M, big + 1); if (M % 2) M++;
    const mul = last ? 2 : 1;
    return {
      M, min: M / 2 + 1, mul,
      silence: Math.round(M * .2), penalty: Math.round(M * .3), bonus: Math.round(M * .5),
      cap: (set.cap > 0 ? set.cap : M) * mul, refill: Math.ceil(M / 2), start: set.start > 0 ? set.start : M * 2
    };
  }
  function payout(cfg, card, claim, doubted) {
    let v;
    if (!claim) v = cfg.silence;
    else if (claim === card) v = claim + (doubted ? cfg.bonus : 0);
    else v = doubted ? -cfg.penalty : claim;
    return v * cfg.mul;
  }

  /* ---------- 게임 상태 ---------- */
  function create(settings) {
    return {
      v: 1, phase: 'lobby', round: 0, practice: false, players: {}, order: [], tables: [], hand: {}, res: null, ranks: [], hi: [],
      set: Object.assign({}, DEFAULTS, settings || {}, { times: Object.assign({}, TIMES, settings && settings.times) }),
      cfg: null, prevCfg: null, note: '', endAt: 0, left: 0, paused: false, tut: null, ready: {}, quiz: {}, met: {}, reseat: true, seq: 1
    };
  }
  const list = G => G.order.map(id => G.players[id]).filter(Boolean);
  const active = G => list(G).filter(p => !p.rest && (p.on || p.bot));
  const inRound = G => G.tables.reduce((a, t) => a.concat(t.ids), []);
  const isLast = G => !G.practice && G.round >= G.set.rounds;
  const newStats = () => ({ lies: 0, lieOk: 0, lieGain: 0, honest: 0, poker: 0, bets: 0, betOk: 0, betGain: 0, silent: 0 });
  const plan = G => { const s = partition(active(G).length, G.set.size, G.set.rooms); return { n: active(G).length, sizes: s, cfg: config(G.set, s, false) }; };

  function uniqueName(G, name, self) {
    const used = new Set(list(G).filter(p => p.id !== self).map(p => p.name));
    let n = name, i = 2; while (used.has(n)) n = name + i++;
    return n;
  }
  function addPlayer(G, name, bot) {
    const id = 'p' + (G.seq++), c = plan(G).cfg;
    const played = G.practice || G.phase === 'lobby' || G.phase === 'tut' || G.phase === 'pdone' ? 0 : G.round;
    /* 늦게 온 사람은 놓친 라운드마다 침묵 점수를 받고 시작 */
    const coins = c.start + played * c.silence;
    G.players[id] = { id, name: uniqueName(G, name), bot: !!bot, on: true, rest: false, coins, dev: 0, table: -1, rank: 0, best: 0, worst: 0, st: newStats() };
    G.order.push(id);
    return G.players[id];
  }
  function removePlayer(G, id) {
    delete G.players[id]; G.order = G.order.filter(x => x !== id);
    G.tables.forEach(t => { t.ids = t.ids.filter(x => x !== id); }); G.tables = G.tables.filter(t => t.ids.length);
    G.ranks = G.ranks.filter(r => r.id !== id);
    delete G.hand[id]; for (const k in G.hand) { delete G.hand[k].bets[id]; }
  }
  function resetScores(G) {
    const c = plan(G).cfg;
    for (const p of list(G)) { p.coins = c.start; p.dev = 0; p.rank = 0; p.best = 0; p.worst = 0; p.st = newStats(); }
    G.round = 0; G.res = null; G.ranks = []; G.met = {}; G.hi = []; G.note = '';
  }

  /* ---------- 방 배정 ---------- */
  const key = (a, b) => a < b ? a + '|' + b : b + '|' + a;
  function seat(G, rnd) {
    const ids = active(G).map(p => p.id), sizes = partition(ids.length, G.set.size, G.set.rooms);
    let tables;
    if (G.set.shuffle || G.reseat || !G.tables.length) {
      /* 이미 만난 사람과 덜 겹치는 배정을 고른다 */
      let best = null, bs = Infinity;
      for (let k = 0; k < 60 && bs > 0; k++) {
        const s = shuffle(ids, rnd), ts = []; let at = 0, sc = 0;
        sizes.forEach((z, i) => { ts.push({ n: i, ids: s.slice(at, at + z) }); at += z; });
        for (const t of ts) for (let i = 0; i < t.ids.length; i++) for (let j = 0; j < i; j++) { const m = G.met[key(t.ids[i], t.ids[j])] || 0; sc += m * m; }
        if (sc < bs) { bs = sc; best = ts; }
      }
      tables = best;
    } else {
      /* 자리 고정: 있던 방을 지키고, 빠지거나 새로 온 사람만 맞춘다 */
      const map = new Map();
      const small = () => [...map.values()].sort((a, b) => a.ids.length - b.ids.length || a.n - b.n);
      ids.forEach(id => { const n = G.players[id].table; if (n >= 0) { if (!map.has(n)) map.set(n, { n, ids: [] }); map.get(n).ids.push(id); } });
      if (!map.size) map.set(0, { n: 0, ids: [] });
      const free = () => { let n = 0; while (map.has(n)) n++; return n; };
      ids.filter(id => !(G.players[id].table >= 0)).forEach(id => small()[0].ids.push(id));
      while (map.size < sizes.length) {
        const t = { n: free(), ids: [] }; map.set(t.n, t);
        while (t.ids.length < Math.floor(ids.length / sizes.length)) { const b = small().pop(); t.ids.push(b.ids.pop()); }
      }
      for (let guard = 0; guard < 200; guard++) {
        const s = small(), lo = s[0], hi = s[s.length - 1];
        if (map.size > 1 && lo.ids.length < MIN_PLAYERS) {
          if (hi.ids.length > MIN_PLAYERS) lo.ids.push(hi.ids.pop());
          else { map.delete(lo.n); lo.ids.forEach(id => small()[0].ids.push(id)); }
        } else break;
      }
      tables = [...map.values()].sort((a, b) => a.n - b.n);
    }
    tables.forEach(t => t.ids.sort((a, b) => G.order.indexOf(a) - G.order.indexOf(b)));
    G.moved = tables.some(t => t.ids.some(id => G.players[id].table !== t.n));
    for (const p of list(G)) if (!ids.includes(p.id) && (G.set.shuffle || G.reseat)) p.table = -1;
    tables.forEach(t => t.ids.forEach(id => { G.players[id].table = t.n; }));
    G.reseat = false; G.tables = tables;
  }

  /* ---------- 카드와 단서 ---------- */
  function dealTable(G, t, rnd) {
    const M = G.cfg.M, mean = (M + 1) / 2, deck = Array.from({ length: M }, (_, i) => i + 1);
    let best = null, bs = Infinity;
    for (let k = 0; k < 6; k++) {           /* 여섯 번 섞어 카드 운이 가장 고른 것을 쓴다 */
      const c = shuffle(deck, rnd).slice(0, t.ids.length);
      const s = c.reduce((a, v, i) => { const d = G.players[t.ids[i]].dev + (v - mean) / M * G.cfg.mul; return a + d * d; }, 0);
      if (s < bs) { bs = s; best = c; }
    }
    t.ids.forEach((id, i) => {
      G.players[id].dev += (best[i] - mean) / M * G.cfg.mul;
      G.hand[id] = { card: best[i], clue: null, claim: 0, locked: false, bets: {}, done: false };
    });
    t.ids.forEach(id => { G.hand[id].clue = clue(G, t.ids.filter(x => x !== id), rnd); });
  }
  function clue(G, others, rnd) {
    const M = G.cfg.M, o = shuffle(others, rnd), a = o[0], b = o[1], c = id => G.hand[id].card, r = rnd();
    if (!a) return null;
    if (!b || r < .4) return { t: 'par', a, x: c(a) % 2 };
    if (r < .75) return c(a) > c(b) ? { t: 'cmp', a, b } : { t: 'cmp', a: b, b: a };
    return { t: 'sum', a, b, x: M + 1, y: c(a) + c(b) >= M + 1 };
  }
  const batchim = s => { const k = s.charCodeAt(s.length - 1); return k >= 0xAC00 && k <= 0xD7A3 ? (k - 0xAC00) % 28 > 0 : /[013678lmnr]$/i.test(s); };
  function clueText(G, c) {
    if (!c) return '이번에는 단서가 없어요.';
    const n = id => (G.players[id] ? G.players[id].name : '?'), a = n(c.a), b = c.b ? n(c.b) : '';
    if (c.t === 'par') return `${a}의 카드는 ${c.x ? '홀수' : '짝수'}예요.`;
    if (c.t === 'cmp') return `${a}의 카드가 ${b}의 카드보다 커요.`;
    return `${a}${batchim(a) ? '과' : '와'} ${b}의 카드를 더하면 ${c.x} ${c.y ? '이상이에요' : '보다 작아요'}.`.replace(/(\d+) 보다/, '$1보다');
  }

  /* ---------- 라운드 ---------- */
  function startRound(G, practice, rnd) {
    rnd = rnd || Math.random;
    if (active(G).length < MIN_PLAYERS) return false;
    G.practice = !!practice;
    G.round = practice ? 0 : G.round + 1;
    G.hand = {}; G.res = null; G.hi = [];
    seat(G, rnd);
    const old = G.cfg; G.cfg = config(G.set, G.tables.map(t => t.ids.length), isLast(G));
    G.note = !practice && G.round > 1 && old && old.M !== G.cfg.M ? `인원에 맞춰 보석 카드를 1~${G.cfg.M}로 바꿨어요` : '';
    for (const p of list(G)) {
      p.refill = 0;
      if (!inRound(G).includes(p.id)) { if (!practice && !p.rest) p.coins += G.cfg.silence; continue; }
      if (p.coins < G.cfg.refill) { p.refill = G.cfg.refill - p.coins; p.coins = G.cfg.refill; }
    }
    G.tables.forEach(t => {
      dealTable(G, t, rnd);
      for (let i = 0; i < t.ids.length; i++) for (let j = 0; j < i; j++) { const k = key(t.ids[i], t.ids[j]); G.met[k] = (G.met[k] || 0) + 1; }
    });
    G.phase = G.moved || G.round <= 1 ? 'seat' : 'talk';
    return true;
  }
  const mates = (G, id) => { const t = G.tables.find(t => t.ids.includes(id)); return t ? t.ids.filter(x => x !== id) : []; };
  function setClaim(G, id, n) {
    const h = G.hand[id]; if (!h || !['talk', 'claim'].includes(G.phase)) return false;
    n = n | 0; if (n !== 0 && (n < G.cfg.min || n > G.cfg.M)) return false;
    h.claim = n; h.locked = true; return true;
  }
  /* bets: { 대상: [side, amt] }  side 1=진실, 0=거짓 */
  function setBets(G, id, bets, done) {
    const h = G.hand[id]; if (!h || G.phase !== 'bet') return false;
    const ok = mates(G, id).filter(x => G.hand[x] && G.hand[x].claim), out = {}; let left = Math.min(G.cfg.cap, G.players[id].coins), k = 0;
    for (const t of ok) {
      const b = bets && bets[t]; if (!Array.isArray(b) || k >= 2) continue;
      const amt = clamp(Math.floor(+b[1]) || 0, 0, left); if (!amt) continue;
      out[t] = [b[0] ? 1 : 0, amt]; left -= amt; k++;
    }
    h.bets = out; h.done = !!done; return true;
  }
  function settle(G) {
    const rows = {}, cfg = G.cfg;
    for (const t of G.tables) for (const id of t.ids) {
      const h = G.hand[id]; let T = 0, F = 0;
      for (const o of t.ids) { const b = o !== id && G.hand[o].bets[id]; if (b) { if (b[0]) T += b[1]; else F += b[1]; } }
      const lie = !!h.claim && h.claim !== h.card, doubt = !!h.claim && F > T;
      rows[id] = { id, card: h.card, claim: h.claim, lie, doubt, T, F, pay: payout(cfg, h.card, h.claim, doubt), bet: 0, bets: [] };
    }
    for (const id in rows) {
      const h = G.hand[id], r = rows[id], p = G.players[id];
      for (const o in h.bets) { const [side, amt] = h.bets[o], win = side === (rows[o].lie ? 0 : 1); r.bet += win ? amt : -amt; r.bets.push({ id: o, side, amt, win }); }
      const before = p.coins; p.coins = Math.max(0, p.coins + r.pay + r.bet); r.total = p.coins - before; r.coins = p.coins;
      const s = p.st; if (!r.claim) s.silent++; else if (r.lie) { s.lies++; if (!r.doubt) { s.lieOk++; s.lieGain += r.pay; } } else { s.honest++; if (r.doubt) s.poker++; }
      s.bets += r.bets.length; s.betOk += r.bets.filter(b => b.win).length; s.betGain += r.bet;
    }
    G.res = rows; G.hi = highlights(G, rows);
    if (!G.practice) rank(G);
  }
  function highlights(G, rows) {
    const a = Object.values(rows), top = (f, g) => a.filter(f).sort((x, y) => g(y) - g(x))[0], out = [];
    const l = top(r => r.lie && !r.doubt, r => r.pay + r.claim - r.card), k = top(r => r.claim && !r.lie && r.doubt, r => r.pay), b = top(r => r.bet > 0, r => r.bet);
    if (l) out.push({ k: 'lie', id: l.id, claim: l.claim, card: l.card, v: l.pay });
    if (k) out.push({ k: 'poker', id: k.id, claim: k.claim, v: k.pay });
    if (b) out.push({ k: 'eye', id: b.id, v: b.bet });
    return out;
  }
  function rank(G) {
    const first = !G.ranks.length, old = {}; G.ranks.forEach((r, i) => { old[r.id] = { rank: r.rank, i }; });
    const a = list(G).sort((x, y) => y.coins - x.coins || (old[x.id] ? old[x.id].i : 999) - (old[y.id] ? old[y.id].i : 999));
    let rk = 0;
    G.ranks = a.map((p, i) => {
      if (!i || a[i - 1].coins !== p.coins) rk = i + 1;
      p.rank = rk; p.best = p.best ? Math.min(p.best, rk) : rk; p.worst = Math.max(p.worst, rk);
      const o = old[p.id], r = G.res && G.res[p.id];
      return { id: p.id, coins: p.coins, rank: rk, prev: first || !o ? 0 : o.rank, from: first || !o ? -1 : o.i, d: r ? r.total : 0 };
    });
  }
  function awards(G) {
    const a = list(G), top = (f, g) => a.filter(f).sort((x, y) => g(y) - g(x) || x.rank - y.rank)[0], out = [];
    const add = (k, p, v) => { if (p) out.push({ k, id: p.id, v }); };
    let p = top(p => p.st.lieOk, p => p.st.lieGain); add('liar', p, p && p.st.lieOk);
    p = top(p => p.st.betOk && p.st.betGain > 0, p => p.st.betGain); add('eye', p, p && p.st.betOk);
    p = top(p => p.st.poker, p => p.st.poker); add('poker', p, p && p.st.poker);
    p = top(p => p.worst - p.rank > 0, p => p.worst - p.rank); add('climb', p, p && p.worst - p.rank);
    return out;
  }
  /* 다음 단계로. 돌아온 값은 새 단계 이름 */
  function next(G, rnd) {
    switch (G.phase) {
      case 'seat': G.phase = 'talk'; break;
      case 'talk': G.phase = 'claim'; break;
      case 'claim': for (const id in G.hand) if (!G.hand[id].locked) G.hand[id].claim = 0; G.phase = 'bet'; break;
      case 'bet': settle(G); G.phase = 'reveal'; break;
      case 'reveal': if (G.practice) { resetScores(G); G.practice = false; G.phase = 'pdone'; G.tables = []; G.hand = {}; } else G.phase = 'rank'; break;
      case 'rank': if (G.round >= G.set.rounds) G.phase = 'final'; else if (!startRound(G, false, rnd)) return null; break;
      default: return null;
    }
    return G.phase;
  }
  /* 지금 단계에서 모두 끝냈는지 */
  function progress(G) {
    const ids = inRound(G).filter(id => G.players[id] && (G.players[id].on || G.players[id].bot)); let done = ids;
    if (G.phase === 'claim' || G.phase === 'talk') done = ids.filter(id => G.hand[id].locked);
    else if (G.phase === 'bet') done = ids.filter(id => G.hand[id].done || !mates(G, id).some(o => G.hand[o].claim));
    else return null;
    return { done: done.length, all: ids.length, wait: ids.filter(id => !done.includes(id)) };
  }

  /* ---------- 가상 학생 ---------- */
  function botClaim(G, id, rnd) {
    const h = G.hand[id], c = G.cfg, r = rnd(), pick = () => c.min + Math.floor(rnd() * (c.M - c.min + 1));
    if (h.card >= c.min) return setClaim(G, id, r < .8 ? h.card : Math.max(h.card, pick()));
    return setClaim(G, id, r < .5 ? 0 : pick());
  }
  function botBets(G, id, rnd) {
    const t = mates(G, id).filter(o => G.hand[o].claim), cap = Math.min(G.cfg.cap, G.players[id].coins), mine = G.hand[id], cl = mine.clue, bets = {};
    const same = n => mates(G, id).filter(o => G.hand[o].claim === n).length;
    shuffle(t, rnd).slice(0, 2).forEach(o => {
      const n = G.hand[o].claim, lie = G.hand[o].claim !== G.hand[o].card; let p = .38 + (same(n) > 1 ? .18 : 0) + (lie ? .08 : -.08) + (rnd() - .5) * .6;
      if (n === mine.card) p = 1; if (cl && cl.t === 'par' && cl.a === o && n % 2 !== cl.x) p = 1;
      bets[o] = [p > .5 ? 0 : 1, Math.max(1, Math.round(cap / 2 * (.3 + .7 * rnd())))];
    });
    return setBets(G, id, bets, true);
  }
  return { ROOMS, TIMES, DEFAULTS, MIN_PLAYERS, partition, config, payout, create, list, active, inRound, isLast, plan, addPlayer, removePlayer, uniqueName, resetScores, startRound, mates, setClaim, setBets, settle, awards, next, progress, clueText, botClaim, botBets, rank };
});
