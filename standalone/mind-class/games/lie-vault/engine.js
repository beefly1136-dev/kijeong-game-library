/* 거짓말 금고의 규칙. 화면과 통신을 모르는 순수한 계산만 있다.
   라운드마다 모두가 새 상대와 1:1로 만난다. 내 금고에는 보석이나 함정이 있고, 말 한마디를 고른 뒤 상대의 금고를 열지 고른다. */
(function (root, make) { if (typeof module === 'object' && module.exports) module.exports = make(); else root.Engine = make(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const TIMES = { claim: 15, doubt: 15 }, DEFAULTS = { rounds: 7, all: false, times: TIMES };
  const STAKES = [1, 3, 5], KEEP = 3, START = 20, REFILL = 5, MIN = 2, MAX = 60;
  const mix = (a, rnd) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  function create(set) {
    return { phase: 'lobby', round: 0, practice: false, players: {}, order: [], pairs: [], hand: {}, res: null, ranks: [], last: false, met: {}, seq: 1, endAt: 0, left: 0, paused: false, beat: 0, quiz: {}, step: 0,
      set: Object.assign({}, DEFAULTS, set || {}, { times: Object.assign({}, TIMES, set && set.times) }) };
  }
  const list = G => G.order.map(id => G.players[id]).filter(Boolean);
  const here = p => !!p && (p.on || p.bot);
  const active = G => list(G).filter(p => !p.rest && here(p));
  const stats = () => ({ lie: 0, bait: 0, hit: 0, dodge: 0 });
  const started = G => !G.practice && !['lobby', 'brief', 'pdone'].includes(G.phase);

  function addPlayer(G, name, bot) {
    const used = new Set(list(G).map(p => p.name)); let n = name, i = 2; while (used.has(n)) n = name + i++;
    /* 늦게 온 사람은 지금까지의 가운데 점수에서 시작한다 */
    const c = list(G).map(p => p.coins).sort((a, b) => a - b), coins = started(G) && c.length ? Math.max(START, c[c.length >> 1]) : START;
    const p = { id: 'p' + G.seq++, name: n, bot: !!bot, on: true, rest: false, coins, rank: 0, st: stats() };
    G.players[p.id] = p; G.order.push(p.id); return p;
  }
  function removePlayer(G, id) { delete G.players[id]; G.order = G.order.filter(x => x !== id); delete G.hand[id]; G.ranks = G.ranks.filter(r => r.id !== id); if (G.res) delete G.res[id]; }
  function reset(G) { for (const p of list(G)) Object.assign(p, { coins: START, rank: 0, st: stats() }); G.round = 0; G.res = null; G.ranks = []; G.met = {}; G.last = false; }

  /* 둘씩 짝짓기. 홀수면 한 조만 셋이 돌아가며 맡는다. 아직 만나지 않은 사람부터 만나게 한다. */
  const key = (a, b) => a < b ? a + '|' + b : b + '|' + a;
  function pair(G, rnd) {
    const ids = active(G).map(p => p.id), n = ids.length, met = (a, b) => { const m = G.met[key(a, b)] || 0; return m * m; };
    const cut = a => { const g = []; let i = 0; if (n % 2) { g.push(a.slice(0, 3)); i = 3; } for (; i < n; i += 2) g.push(a.slice(i, i + 2)); return g; };
    const cost = g => g.length === 2 ? met(g[0], g[1]) : met(g[0], g[1]) + met(g[1], g[2]) + met(g[2], g[0]);
    let best = null, bs = Infinity;
    for (let k = 0; k < 12 && bs > 0; k++) {
      const gs = cut(mix(ids, rnd)); let sc = gs.reduce((s, g) => s + cost(g), 0);
      for (let t = 0; t < 2500 && sc > 0 && gs.length > 1; t++) {
        const a = gs[Math.floor(rnd() * gs.length)], b = gs[Math.floor(rnd() * gs.length)]; if (a === b) continue;
        const i = Math.floor(rnd() * a.length), j = Math.floor(rnd() * b.length), was = cost(a) + cost(b); [a[i], b[j]] = [b[j], a[i]];
        const d = cost(a) + cost(b) - was; if (d > 0) [a[i], b[j]] = [b[j], a[i]]; else sc += d;
      }
      if (sc < bs) { bs = sc; best = gs.map(g => g.slice()); }
    }
    return best;
  }
  function startRound(G, practice, rnd) {
    rnd = rnd || Math.random; if (active(G).length < MIN) return false; G.practice = !!practice;
    if (!practice) { G.round++; G.last = G.round >= G.set.rounds; for (const p of list(G)) if (p.coins < REFILL) p.coins = REFILL; } else G.last = false;
    G.pairs = pair(G, rnd); G.hand = {}; G.res = null;
    for (const g of G.pairs) {
      g.forEach((id, i) => { G.hand[id] = { gem: rnd() < .5, say: null, of: g[(i + 1) % g.length], by: g[(i + g.length - 1) % g.length], done: false, stake: 0 }; });
      if (!practice) for (let i = 0; i < g.length; i++) for (let j = 0; j < i; j++) { const k = key(g[i], g[j]); G.met[k] = (G.met[k] || 0) + 1; }
    }
    G.phase = 'claim'; return true;
  }
  const inRound = G => Object.keys(G.hand).filter(id => G.players[id]);
  function say(G, id, gem) { const h = G.hand[id]; if (G.phase !== 'claim' || !h || h.say !== null) return false; h.say = !!gem; return true; }
  function judge(G, id, stake) { const h = G.hand[id]; if (G.phase !== 'doubt' || !h || h.done || (stake && !STAKES.includes(stake))) return false; h.done = true; h.stake = stake || 0; return true; }

  function settle(G) {
    const x = G.last ? 2 : 1, R = {}, ids = inRound(G);
    for (const id of ids) { const h = G.hand[id]; R[id] = { id, gem: h.gem, say: h.say, lie: h.say !== h.gem, of: h.of, by: h.by, stake: h.stake, open: 0, own: 0, hit: 0 }; }
    for (const id of ids) {
      const r = R[id], o = R[r.of], b = R[r.by];
      if (o && r.stake) r.open = (o.gem ? r.stake : -r.stake) * x;                     /* 내가 연 상대의 금고 */
      if (b) r.own = r.gem ? (b.stake ? 0 : KEEP * x) : b.stake * x;                    /* 상대 앞에 놓인 내 금고 */
    }
    for (const id of ids) {
      const r = R[id], p = G.players[id], was = p.coins; p.coins = Math.max(0, was + r.own + r.open); r.total = p.coins - was; if (G.practice) continue;
      if (r.own > 0) { if (r.lie) p.st.lie++; else p.st.bait++; } const o = R[r.of]; if (r.open > 0) p.st.hit++; else if (o && !r.stake && !o.gem) p.st.dodge++;
    }
    G.res = R; if (!G.practice) rank(G);
  }
  function rank(G) {
    const old = {}; G.ranks.forEach((r, i) => { old[r.id] = { rank: r.rank, i }; }); const at = p => old[p.id] ? old[p.id].i : 999;
    const a = list(G).sort((x, y) => y.coins - x.coins || at(x) - at(y)); let k = 0;
    G.ranks = a.map((p, i) => { if (!i || a[i - 1].coins !== p.coins) k = i + 1; p.rank = k; const o = old[p.id]; return { id: p.id, coins: p.coins, rank: k, prev: o ? o.rank : 0 }; });
  }
  /* 반 전체의 결과: 거짓말이 몇 번 나왔고 몇 번 통했는지, 그리고 가장 돋보인 한마디 */
  function digest(G) {
    const a = Object.values(G.res || {}).filter(r => G.players[r.id]), lies = a.filter(r => r.lie), won = a.filter(r => r.own > 0).sort((x, y) => y.own - x.own || (y.lie ? 1 : 0) - (x.lie ? 1 : 0));
    return { n: a.length, lies: lies.length, ok: lies.filter(r => r.own > 0).length, top: won[0] || null };
  }
  function awards(G) {
    const a = list(G), top = f => a.filter(p => f(p) > 0).sort((x, y) => f(y) - f(x) || x.rank - y.rank)[0], out = [];
    let p = top(p => p.st.lie); if (p) out.push(['완벽한 거짓말', p.name, `통한 거짓말 ${p.st.lie}번`]);
    p = top(p => p.st.hit + p.st.dodge); if (p) out.push(['꿰뚫는 눈', p.name, `옳은 판단 ${p.st.hit + p.st.dodge}번`]);
    p = top(p => p.st.bait); if (p) out.push(['위험한 진실', p.name, `의심받은 진실 ${p.st.bait}번`]);
    return out;
  }
  function next(G, rnd) {
    switch (G.phase) {
      case 'claim': for (const id in G.hand) if (G.hand[id].say === null) G.hand[id].say = G.hand[id].gem; G.phase = 'doubt'; break;   /* 고르지 않으면 진실을 말한 것이 된다 */
      case 'doubt': settle(G); G.phase = 'reveal'; break;
      case 'reveal': if (G.practice) { reset(G); G.practice = false; G.phase = 'pdone'; } else G.phase = G.last ? 'final' : 'rank'; break;
      case 'rank': if (!startRound(G, false, rnd)) return null; break;
      default: return null;
    }
    return G.phase;
  }
  function progress(G) {
    if (G.phase !== 'claim' && G.phase !== 'doubt') return null; const ids = inRound(G).filter(id => here(G.players[id]) && (G.phase === 'claim' || G.players[G.hand[id].of]));
    return [ids.filter(id => G.phase === 'claim' ? G.hand[id].say !== null : G.hand[id].done).length, ids.length];
  }
  /* 가상 학생 */
  const botSay = (G, id, rnd) => say(G, id, rnd() < .62 ? !G.hand[id].gem : G.hand[id].gem);
  function botJudge(G, id, rnd) { const o = G.hand[G.hand[id].of], p = o ? (o.say ? .5 : .42) : 0; judge(G, id, rnd() < p ? STAKES[Math.floor(rnd() * 3)] : 0); }
  return { DEFAULTS, STAKES, KEEP, START, MIN, MAX, create, list, active, inRound, addPlayer, removePlayer, reset, startRound, say, judge, settle, digest, awards, next, progress, botSay, botJudge };
});
