/* 한계 수심 규칙 (화면과 무관). 진행 화면(교사 브라우저)에서만 실행한다.
   1. 모두가 한 잠수정을 타고 수심 2에서 시작한다. 잠수정이 부서지는 한계는 3부터 10 가운데 하나이고 아무도 모른다.
   2. 라운드마다 한 사람이 단서를 하나씩 받는다. "한계는 8이 아니다" 같은 참말이다.
      진짜 한계와 다른 수심 둘에는 단서가 없다. 그래서 단서를 다 모아도 셋 중 하나로만 좁혀진다.
   3. 수심마다 올라갈지, 더 내려갈지 몰래 고른다. 올라가면 그 수심만큼 코인을 얻는다. 부서질 때 안에 있으면 0코인이다.
   4. 가장 깊은 곳에서 살아 나온 사람들이 보물을 똑같이 나눈다. 마지막 라운드는 코인과 보물이 두 배다. */
(function (root, make) {
  if (typeof module === 'object' && module.exports) module.exports = make(); else root.Engine = make();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const TIMES = { talk: 45, choose: 12 };
  const DEFAULTS = { rounds: 5, pot: 8, final: 2, all: false, times: TIMES };
  const MIN = 4, MAX = 60, START = 2, LOW = 3, HIGH = 10, DARK = 3;   /* DARK: 단서가 없는 수심의 수(진짜 한계 포함) */
  const mix = (a, rnd) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const SPAN = Array.from({ length: HIGH - LOW + 1 }, (_, i) => LOW + i);

  function create(set) {
    return { phase: 'lobby', round: 0, practice: false, last: false, players: {}, order: [], hand: {}, depth: START, limit: 0, gone: null, out: null, ranks: [], seq: 1, endAt: 0, left: 0, paused: false, beat: 0, quiz: {}, step: 0,
      set: Object.assign({}, DEFAULTS, set || {}, { times: Object.assign({}, TIMES, set && set.times) }) };
  }
  const list = G => G.order.map(id => G.players[id]).filter(Boolean);
  const active = G => list(G).filter(p => !p.rest && (p.on || p.bot));
  const inRound = G => Object.keys(G.hand).filter(id => G.players[id]);
  const aboard = G => inRound(G).filter(id => !G.hand[id].out);         /* 아직 잠수정 안에 있는 사람 */
  const started = G => !G.practice && !['lobby', 'brief', 'pdone'].includes(G.phase);
  const fresh = () => ({ coins: 0, rank: 0, safe: 0, lone: 0, gems: 0, deep: 0 });
  const times = G => G.last ? G.set.final : 1;
  const pot = G => G.set.pot * times(G);

  function addPlayer(G, name, bot) {
    const used = new Set(list(G).map(p => p.name)); let n = name, i = 2; while (used.has(n)) n = name + i++;
    const c = list(G).map(p => p.coins).sort((a, b) => a - b), coins = started(G) && c.length ? c[c.length >> 1] : 0;   /* 늦게 온 사람은 가운데 점수에서 시작 */
    const p = Object.assign({ id: 'p' + G.seq++, name: n, bot: !!bot, on: true, rest: false }, fresh(), { coins });
    G.players[p.id] = p; G.order.push(p.id); return p;
  }
  function removePlayer(G, id) {
    delete G.players[id]; G.order = G.order.filter(x => x !== id); delete G.hand[id]; G.ranks = G.ranks.filter(r => r.id !== id);
    for (const o of [G.gone, G.out]) if (o) for (const k of ['ids', 'deep', 'lost']) if (o[k]) o[k] = o[k].filter(x => x !== id);
  }
  function reset(G) { for (const p of list(G)) { Object.assign(p, fresh()); delete p.mind; } Object.assign(G, { round: 0, ranks: [], out: null, gone: null, last: false, hand: {}, depth: START, limit: 0 }); }

  /* ---------- 라운드 ---------- */
  function startRound(G, practice, rnd) {
    rnd = rnd || Math.random; const a = active(G); if (a.length < MIN) return false;
    G.practice = !!practice; G.round = practice ? 0 : G.round + 1; G.last = !practice && G.round >= G.set.rounds; G.gone = G.out = null; G.hand = {}; G.depth = START;
    G.limit = practice ? 5 + Math.floor(rnd() * 3) : SPAN[Math.floor(rnd() < .5 / 7.5 ? 0 : 1 + rnd() * (SPAN.length - 1))];   /* 연습은 너무 일찍 부서지지 않게 하고, 첫걸음에 부서지는 일은 다른 수심의 절반만 나오게 한다 */
    G.deck = mix(SPAN.filter(d => d !== G.limit), rnd).slice(0, SPAN.length - DARK); G.dealt = 0;
    for (const p of mix(a, rnd)) deal(G, p.id);
    G.phase = 'talk'; return true;
  }
  const deal = (G, id) => { G.hand[id] = { act: '', out: 0, talk: false, clue: G.deck[G.dealt++ % G.deck.length] }; };
  function joinRound(G, id) { const p = G.players[id]; if (G.phase === 'talk' && p && !p.rest && !G.hand[id]) deal(G, id); }
  function talked(G, id) { const h = G.hand[id]; if (!h || G.phase !== 'talk') return false; h.talk = true; return true; }
  function act(G, id, a) { const h = G.hand[id]; if (!h || h.out || G.phase !== 'choose' || (a !== 'up' && a !== 'down')) return false; h.act = a; return true; }

  function finish(G, broke) {
    const ids = inRound(G), top = Math.max(0, ...ids.map(id => G.hand[id].out)), deep = top ? ids.filter(id => G.hand[id].out === top) : [], share = deep.length ? Math.max(1, Math.floor(pot(G) / deep.length)) : 0;
    G.out = { broke, limit: G.limit, depth: G.depth, top, deep, share, lost: ids.filter(id => !G.hand[id].out) };
    for (const id of ids) {
      const h = G.hand[id], p = G.players[id], d = deep.includes(id); h.got = h.out * times(G); h.gem = d ? share : 0; if (G.practice) continue;
      p.coins += h.got + h.gem; if (h.out) { p.safe++; p.deep = Math.max(p.deep, h.out); } if (d) { p.gems += share; if (deep.length === 1) p.lone++; }
    }
    if (!G.practice) rank(G); G.phase = 'over';
  }
  /* 동점은 같은 순위. 마지막에만 살아 나온 횟수가 많은 사람이 앞선다 */
  function rank(G) {
    const old = {}; G.ranks.forEach((r, i) => { old[r.id] = { rank: r.rank, i }; }); const at = p => old[p.id] ? old[p.id].i : 999, tie = (x, y) => G.last ? y.safe - x.safe : 0;
    const a = list(G).sort((x, y) => y.coins - x.coins || tie(x, y) || at(x) - at(y)); let k = 0;
    G.ranks = a.map((p, i) => { if (!i || a[i - 1].coins !== p.coins || tie(a[i - 1], p)) k = i + 1; p.rank = k; const o = old[p.id]; return { id: p.id, coins: p.coins, rank: k, prev: o ? o.rank : 0 }; });
  }
  function awards(G) {
    const a = list(G), out = [], top = f => a.filter(p => f(p) > 0 && !out.some(o => o[1] === p.name)).sort((x, y) => f(y) - f(x) || x.rank - y.rank)[0];
    let p = top(p => p.lone); if (p) out.push(['마지막까지 버틴 사람', p.name, `홀로 가장 깊은 곳에서 ${p.lone}번 나왔습니다`]);
    p = top(p => p.safe * 100 + p.coins); if (p) out.push(['멈출 때를 아는 사람', p.name, `${p.safe}번 살아서 올라왔습니다`]);
    p = top(p => p.deep * 100 + p.coins); if (p) out.push(['가장 깊은 숨', p.name, `수심 ${p.deep}에서 살아 나왔습니다`]);
    return out;
  }
  function next(G, rnd) {
    switch (G.phase) {
      case 'talk': for (const id of inRound(G)) { const p = G.players[id]; if ((p.rest || !(p.on || p.bot)) && active(G).length > 1) delete G.hand[id]; } G.phase = 'choose'; break;   /* 자리를 비운 사람은 이번 라운드를 쉰다 */
      case 'choose': {                                                  /* 고르지 않으면 올라간 것이 된다 */
        const was = aboard(G); for (const id of was) if (G.hand[id].act !== 'down') G.hand[id].out = G.depth;
        G.gone = { depth: G.depth, ids: was.filter(id => G.hand[id].out), stay: aboard(G).length }; G.phase = 'sink'; break;
      }
      case 'sink':
        for (const id of aboard(G)) G.hand[id].act = ''; if (!aboard(G).length) { finish(G, false); break; }
        G.depth++; if (G.depth >= G.limit) finish(G, true); else G.phase = 'choose'; break;
      case 'over': if (G.practice) { reset(G); G.practice = false; G.phase = 'pdone'; } else G.phase = G.last ? 'final' : 'rank'; break;
      case 'rank': if (!startRound(G, false, rnd)) return null; break;
      default: return null;
    }
    return G.phase;
  }
  function progress(G) {
    const f = { talk: h => h.talk, choose: h => h.act }[G.phase]; if (!f) return null;
    const ids = (G.phase === 'choose' ? aboard(G) : inRound(G)).filter(id => G.players[id].on || G.players[id].bot); return [ids.filter(id => f(G.hand[id])).length, ids.length];
  }

  /* ---------- 가상 학생: 자기 단서와 주워들은 단서로 위험을 짐작한다. 진짜 한계는 보지 않는다 ---------- */
  function risk(depth, safe) {                                          /* 한 칸 더 내려갈 때 부서질 확률. 단서가 없는 수심은 모두 똑같이 의심한다 */
    if (depth + 1 > HIGH) return 1; const c = SPAN.filter(d => d > depth && !safe.includes(d)); return c.includes(depth + 1) ? 1 / c.length : 0;
  }
  const NERVE = [0, .4, .8, 1.2, 1.8, 2.6];
  function botAct(G, id, rnd) {
    const h = G.hand[id]; if (!h) return false; const p = G.players[id], n = NERVE[(+p.id.slice(1)) % NERVE.length] * (.8 + rnd() * .4);
    if (!h.know) { h.know = [h.clue]; for (const o of mix(inRound(G), rnd).slice(0, 3)) if (rnd() < .5) h.know.push(G.hand[o].clue); }
    const k = times(G), q = risk(G.depth, h.know), left = aboard(G).length, stay = (G.depth + (left < 5 ? G.set.pot / Math.max(1, left) * .5 : 0)) * k, go = (1 - q) * (G.depth + 1 + G.set.pot * n * .12) * k;
    return act(G, id, left > 1 && go > stay ? 'down' : 'up');
  }
  return { DEFAULTS, MIN, MAX, START, LOW, HIGH, DARK, SPAN, create, list, active, inRound, aboard, times, pot, addPlayer, removePlayer, reset, startRound, joinRound, talked, act, awards, next, progress, risk, botAct };
});
