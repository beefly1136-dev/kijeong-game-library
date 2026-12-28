/* 무너지는 다리 규칙 (화면과 무관). 진행 화면(교사 브라우저)에서만 실행한다.
   1. 라운드마다 다리가 몇 개 놓인다. 다리마다 버티는 인원과 걸린 코인이 다르다.
   2. 어느 다리로 갈지 모두에게 말한 뒤(약속), 실제로 건널 다리를 몰래 고른다.
      버티는 인원을 넘으면 무너져 그 다리의 모두가 0코인. 버티면 걸린 코인을 똑같이 나눈다.
      바로 앞 라운드에 건넌 다리는 이어서 건널 수 없다. 그래서 좋은 자리가 돌아간다.
   3. 다리가 하나도 무너지지 않으면 약속을 지킨 사람 모두가 코인을 더 받는다.
   마지막 라운드에는 다리 하나가 끊겨 자리가 모자라고, 코인은 세 배다. */
(function (root, make) {
  if (typeof module === 'object' && module.exports) module.exports = make(); else root.Engine = make();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const TIMES = { talk: 90, pick: 25 };
  const DEFAULTS = { rounds: 5, level: 1, bonus: 8, final: 3, all: false, times: TIMES };
  const MIN = 4, MAX = 60;
  /* 늘 튼튼한 순서. w: 자리 비율, v: 꽉 찼을 때 한 사람 몫 */
  const KIND = { stone: { name: '돌다리', w: .33, v: 10 }, iron: { name: '쇠다리', w: .27, v: 12 }, wood: { name: '나무다리', w: .22, v: 15 }, rope: { name: '밧줄다리', w: .18, v: 18 } };
  const SLACK = [.25, .15, .07];                                     /* 참가자보다 남는 자리의 비율: 넉넉함, 보통, 빠듯함 */
  const mix = (a, rnd) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  function create(set) {
    return { phase: 'lobby', round: 0, practice: false, last: false, players: {}, order: [], bridges: [], hand: {}, res: null, out: null, ranks: [], hist: [], prev: {}, seq: 1, endAt: 0, left: 0, paused: false, beat: 0, quiz: {}, step: 0,
      set: Object.assign({}, DEFAULTS, set || {}, { times: Object.assign({}, TIMES, set && set.times) }) };
  }
  const list = G => G.order.map(id => G.players[id]).filter(Boolean);
  const active = G => list(G).filter(p => !p.rest && (p.on || p.bot));
  const inRound = G => Object.keys(G.hand).filter(id => G.players[id]);
  const started = G => !G.practice && !['lobby', 'brief', 'pdone'].includes(G.phase);
  const fresh = () => ({ coins: 0, rank: 0, kept: 0, broke: 0, falls: 0, went: {} });
  const hand = () => ({ say: '', go: '', at: 0 });

  function addPlayer(G, name, bot) {
    const used = new Set(list(G).map(p => p.name)); let n = name, i = 2; while (used.has(n)) n = name + i++;
    const c = list(G).map(p => p.coins).sort((a, b) => a - b), coins = started(G) && c.length ? c[c.length >> 1] : 0;   /* 늦게 온 사람은 가운데 점수에서 시작 */
    const p = Object.assign({ id: 'p' + G.seq++, name: n, bot: !!bot, on: true, rest: false }, fresh(), { coins });
    G.players[p.id] = p; G.order.push(p.id); return p;
  }
  function removePlayer(G, id) { delete G.players[id]; G.order = G.order.filter(x => x !== id); delete G.hand[id]; if (G.res) delete G.res[id]; G.ranks = G.ranks.filter(r => r.id !== id); }
  function reset(G) { for (const p of list(G)) Object.assign(p, fresh()); Object.assign(G, { round: 0, res: null, out: null, ranks: [], hist: [], prev: {}, last: false, bridges: [], hand: {} }); }

  /* ---------- 다리 놓기: 인원에 맞춰 다리 수, 버티는 인원, 코인을 정한다 ---------- */
  const live = G => G.bridges.filter(b => !b.cut), bridge = (G, k) => G.bridges.find(b => b.k === k && !b.cut);
  const spare = (G, n) => Math.max(1, Math.round(n * (SLACK[G.set.level] ?? SLACK[1])));
  function build(G, n, rnd) {
    const ks = n < 10 ? ['stone', 'wood', 'rope'] : ['stone', 'iron', 'wood', 'rope'], seats = n + spare(G, n), w = ks.map(k => KIND[k].w * (.8 + rnd() * .4)), sw = w.reduce((a, b) => a + b, 0), floor = n < 10 ? 1 : 2;
    const cap = w.map((x, i) => i ? Math.max(floor + (ks[i] === 'wood' && n >= 6 && floor === 1 ? 1 : 0), Math.round(seats * x / sw)) : 0); cap[0] = seats - cap.reduce((a, b) => a + b, 0);
    G.bridges = ks.map((k, i) => { const v = Math.round(KIND[k].v * (.82 + rnd() * .36)); return { k, name: KIND[k].name, cap: cap[i], pot: cap[i] * v, cut: false }; });
    if (G.last) { G.bridges.forEach(b => { b.pot *= G.set.final; }); G.bridges[1].cut = true; const b = G.bridges[0], v = b.pot / b.cap, x = live(G).reduce((a, b) => a + b.cap, 0) - (n - 1); if (x > 0) { b.cap = Math.max(1, b.cap - x); b.pot = Math.round(v * b.cap); } }   /* 인원이 적어도 자리는 반드시 모자라게 */
  }
  const seats = G => live(G).reduce((a, b) => a + b.cap, 0);
  const open = (G, id) => live(G).filter(b => b.k !== G.prev[id]);                  /* 내가 이번에 건널 수 있는 다리 */
  const can = (G, id, k) => open(G, id).some(b => b.k === k);
  const said = G => { const c = {}; G.bridges.forEach(b => { c[b.k] = 0; }); for (const id of inRound(G)) if (G.hand[id].say) c[G.hand[id].say]++; return c; };

  /* ---------- 라운드 ---------- */
  function startRound(G, practice, rnd) {
    const a = active(G); if (a.length < MIN) return false;
    G.practice = !!practice; G.round = practice ? 0 : G.round + 1; G.last = !practice && G.round >= G.set.rounds; G.res = null; G.hand = {};
    for (const p of a) G.hand[p.id] = hand();
    build(G, a.length, rnd || Math.random); G.phase = 'talk'; return true;
  }
  /* 약속하는 동안 들어온 사람은 바로 참여하고, 돌다리의 자리가 하나 늘어난다 */
  function joinRound(G, id) {
    const p = G.players[id]; if (G.phase !== 'talk' || !p || p.rest || G.hand[id]) return; G.hand[id] = hand();
    if (inRound(G).length + spare(G, inRound(G).length) > G.bridges.reduce((a, b) => a + b.cap, 0)) { const b = G.bridges[0], v = b.pot / b.cap; b.cap++; b.pot = Math.round(v * b.cap); }
  }
  function say(G, id, k, t) { const h = G.hand[id]; if (!h || G.phase !== 'talk' || !can(G, id, k)) return false; if (h.say !== k) { h.say = k; h.at = t || 0; } return true; }
  function go(G, id, k) { const h = G.hand[id]; if (!h || G.phase !== 'pick' || !can(G, id, k)) return false; h.go = k; return true; }
  /* 고르지 않으면 약속한 다리로, 약속도 없으면 말한 사람이 가장 적게 찬 다리로 간다. 연결이 끊긴 채 약속도 없으면 건너지 않는다 */
  function close(G) {
    const c = said(G);
    for (const id of inRound(G)) {
      const h = G.hand[id], p = G.players[id]; if (h.go) continue; if (h.say) { h.go = h.say; continue; } if (p.rest || !(p.on || p.bot)) { delete G.hand[id]; continue; }
      const b = open(G, id).sort((x, y) => (y.cap - c[y.k]) - (x.cap - c[x.k]))[0]; h.go = b.k; c[b.k]++;
    }
  }
  function settle(G) {
    const n = {}, R = {}; for (const id of inRound(G)) n[G.hand[id].go] = (n[G.hand[id].go] || 0) + 1;
    const o = { n: inRound(G).length, list: live(G).map(b => { const c = n[b.k] || 0, ok = c <= b.cap; return { k: b.k, n: c, cap: b.cap, ok, each: ok && c ? Math.floor(b.pot / c) : 0 }; }) };
    o.fell = o.list.filter(b => !b.ok).length; o.whole = !o.fell; o.bonus = o.whole ? G.set.bonus * (G.last ? G.set.final : 1) : 0; o.broke = o.kept = 0;
    for (const id of inRound(G)) {
      const h = G.hand[id], b = o.list.find(x => x.k === h.go), kept = !!h.say && h.say === h.go, plus = kept ? o.bonus : 0, p = G.players[id]; R[id] = { k: h.go, ok: b.ok, each: b.each, kept, said: !!h.say, plus, got: b.each + plus };
      if (kept) o.kept++; else if (h.say) o.broke++; if (G.practice) continue; G.prev[id] = h.go;
      p.coins += R[id].got; if (kept) p.kept++; else if (h.say) p.broke++; if (!b.ok) p.falls++; p.went[h.go] = (p.went[h.go] || 0) + 1;
    }
    G.res = R; G.out = o; if (!G.practice) { G.hist.push(o); rank(G); }
  }
  /* 동점은 같은 순위. 마지막에만 약속을 더 많이 지킨 사람이 앞선다 */
  function rank(G) {
    const old = {}; G.ranks.forEach((r, i) => { old[r.id] = { rank: r.rank, i }; }); const at = p => old[p.id] ? old[p.id].i : 999, tie = (x, y) => G.last ? y.kept - x.kept : 0;
    const a = list(G).sort((x, y) => y.coins - x.coins || tie(x, y) || at(x) - at(y)); let k = 0;
    G.ranks = a.map((p, i) => { if (!i || a[i - 1].coins !== p.coins || tie(a[i - 1], p)) k = i + 1; p.rank = k; const o = old[p.id]; return { id: p.id, coins: p.coins, rank: k, prev: o ? o.rank : 0 }; });
  }
  function awards(G) {                                                 /* 칭찬만 한다. 약속을 어긴 사람은 밝히지 않는다 */
    const a = list(G), used = new Set(), out = [], give = (t, f, d) => { const p = a.filter(p => !used.has(p.id) && f(p) > 0).sort((x, y) => f(y) - f(x) || x.rank - y.rank)[0]; if (p) { used.add(p.id); out.push([t, p.name, d(p)]); } };
    give('말한 대로', p => p.broke ? 0 : p.kept, p => `${p.kept}번 모두 약속한 다리로 갔습니다`);
    give('다시 일어선 사람', p => p.falls && p.rank <= Math.ceil(a.length / 2) ? p.falls * 100 + 60 - p.rank : 0, p => `${p.falls}번 떨어지고도 ${p.rank}위까지 올라왔습니다`);
    give('모든 길을 아는 사람', p => Object.keys(p.went).length >= 3 ? Object.keys(p.went).length * 100 + 60 - p.rank : 0, p => `서로 다른 다리 ${Object.keys(p.went).length}개를 건넜습니다`);
    return out;
  }
  function next(G, rnd) {
    switch (G.phase) {
      case 'talk': G.phase = 'pick'; break;
      case 'pick': close(G); settle(G); G.phase = 'cross'; break;
      case 'cross': if (G.practice) { reset(G); G.practice = false; G.phase = 'pdone'; } else G.phase = G.last ? 'final' : 'rank'; break;
      case 'rank': if (!startRound(G, false, rnd)) return null; break;
      default: return null;
    }
    return G.phase;
  }
  function progress(G) {
    const f = { talk: h => h.say, pick: h => h.go }[G.phase]; if (!f) return null;
    const ids = inRound(G).filter(id => G.players[id].on || G.players[id].bot); return [ids.filter(id => f(G.hand[id])).length, ids.length];
  }

  /* ---------- 가상 학생: 말한 사람 수를 보고 약속을 옮기고, 지난 라운드의 배신과 붕괴를 기억한다 ---------- */
  const MIND = ['지킴', '욕심', '눈치', '욕심', '지킴', '조심'];
  const kind = p => p.mind || MIND[(+p.id.slice(1)) % MIND.length];
  const mood = G => { const h = G.hist[G.hist.length - 1]; return h ? Math.min(.6, h.broke / Math.max(1, h.n) + .08) : .2; };   /* 약속을 못 믿는 정도 */
  /* 다리마다 기대되는 코인. 말한 사람 중 일부는 떠나고, 빈자리가 많고 비싼 다리로 몰린다고 본다 */
  function hope(G, id, mine, d, c) {
    c = c || said(G); const bs = live(G), n = inRound(G).length, o = {}, wv = bs.map(b => (Math.max(0, b.cap - c[b.k]) + .6) * b.pot / b.cap), sw = wv.reduce((a, b) => a + b, 0), un = n - bs.reduce((a, b) => a + c[b.k], 0); let all = 1; const hold = {};
    bs.forEach((b, i) => {
      const others = c[b.k] - (mine === b.k ? 1 : 0), move = d * (n - un) + Math.max(0, un - (mine ? 0 : 1)), m = others * (1 - d) + move * wv[i] / sw, sd = Math.sqrt(Math.max(.05, others * d * (1 - d) + move * wv[i] / sw * (1 - wv[i] / sw)));
      const p = 1 / (1 + Math.exp(-1.7 * (b.cap - .5 - m) / sd)); hold[b.k] = p; all *= Math.min(1, 1 / (1 + Math.exp(-1.7 * (b.cap + .5 - m) / sd))); o[b.k] = p * b.pot / Math.max(1, Math.min(b.cap, m + 1));
    });
    for (const b of bs) if (!can(G, id, b.k)) delete o[b.k]; return { o, all, hold };
  }
  /* 기대가 클수록 자주 고르되, 모두가 한곳으로 몰리지 않게 섞는다. t가 작을수록 계산대로 움직인다 */
  const draw = (G, o, rnd, t) => { const ks = Object.keys(o), top = Math.max(...ks.map(k => o[k])), w = ks.map(k => Math.pow(bridge(G, k).cap, .7) * Math.exp((o[k] - top) / (Math.max(1, top) * t))); let x = rnd() * w.reduce((a, b) => a + b, 0); for (let i = 0; i < ks.length; i++) if ((x -= w[i]) <= 0) return ks[i]; return ks[0]; };
  /* 지난 라운드에 잘된 다리로 마음이 쏠리고, 무너진 다리는 피한다 */
  const pull = (G, k) => { const h = G.hist[G.hist.length - 1], b = h && h.list.find(x => x.k === k); return !b ? 1 : !b.ok ? .75 : b.each > 14 ? 1.5 : 1; };
  /* 약속할 때의 마음: 빈자리가 많고 한 사람 몫이 큰 다리 */
  function wish(G, id, greed) {
    const c = said(G), h = G.hand[id], o = {}; for (const b of open(G, id)) { const room = b.cap - (c[b.k] - (h.say === b.k ? 1 : 0)); o[b.k] = (room > 0 ? 1 + room / b.cap : .35 / (1 - room / b.cap)) * Math.pow(b.pot / b.cap, greed) * pull(G, b.k) * Math.pow(b.cap, .35); } return o;
  }
  const weigh = (o, rnd) => { const ks = Object.keys(o); let x = rnd() * ks.reduce((a, k) => a + o[k], 0); for (const k of ks) if ((x -= o[k]) <= 0) return k; return ks[0]; };
  const behind = (G, id) => { const p = G.players[id]; return G.ranks.length && p.rank > G.ranks.length / 2 ? .8 : 0; };   /* 뒤처질수록 비싼 다리를 노린다 */
  function botSay(G, id, rnd) {
    const m = kind(G.players[id]), h = G.hand[id], over = h.say && said(G)[h.say] > bridge(G, h.say).cap;
    if (h.say && !over && rnd() > .04) return false; if (over && rnd() < (m === '욕심' ? .95 : .78)) return false;    /* 버티며 남이 물러나기를 기다린다 */
    return say(G, id, weigh(wish(G, id, { 지킴: 1.6, 눈치: 2, 욕심: 3.2, 조심: .4 }[m] + behind(G, id)), rnd));
  }
  function botGo(G, id, rnd) {
    const m = kind(G.players[id]), h = G.hand[id], over = h.say && said(G)[h.say] > bridge(G, h.say).cap, q = hope(G, id, h.say, mood(G)), stay = { 지킴: over ? .6 : .93, 눈치: .3, 욕심: .2, 조심: over ? .35 : .85 }[m];
    if (h.say && rnd() < stay) return go(G, id, h.say); if (h.say) q.o[h.say] += G.last ? 0 : G.set.bonus * q.all;
    if (m === '욕심') for (const b of open(G, id)) q.o[b.k] *= b.pot / b.cap * pull(G, b.k); return go(G, id, draw(G, q.o, rnd, .3));
  }
  return { DEFAULTS, MIN, MAX, KIND, SLACK, create, list, active, inRound, addPlayer, removePlayer, reset, spare, build, live, open, can, bridge, seats, said, startRound, joinRound, say, go, close, settle, awards, next, progress, mood, hope, draw, wish, weigh, botSay, botGo, kind };
});
