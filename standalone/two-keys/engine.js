/* 두 개의 열쇠 규칙 (화면과 무관). 진행 화면(교사 브라우저)에서만 실행한다.
   1. 라운드마다 짝을 구한다. 바로 앞 라운드의 짝과는 이어서 짝이 될 수 없다.
   2. 짝마다 코인 상자를 하나 받고, 함께 돌릴지 빼돌릴지 몰래 고른다.
      모두 돌리면 똑같이 나눈다. 한 명만 빼돌리면 그 사람이 전부 가진다. 둘 이상 빼돌리면 사라진다.
   3. 함께 돌린 사람 수만큼 모두의 문이 열린다. 문이 많이 열려 있을수록 마지막 라운드에 필요한 사람이 적다.
      마지막 라운드에 필요한 수를 못 채우면 빼돌린 코인은 전부, 나머지 코인은 절반을 잃는다.
   4. 문이 열려도, 라운드의 절반 이상(5라운드면 세 번) 빼돌린 사람은 빼돌린 코인의 절반을 두고 나간다. */
(function (root, make) {
  if (typeof module === 'object' && module.exports) module.exports = make(); else root.Engine = make();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const TIMES = { pick: 90, talk: 45, choose: 25 };
  const DEFAULTS = { rounds: 5, level: 1, box: 1, final: 2, record: true, all: false, times: TIMES };
  const MIN = 4, MAX = 60, SHARES = [2, 3, 4, 5, 6, 8];              /* 함께 돌렸을 때 한 사람 몫 */
  const LEVEL = [[.6, .3], [.68, .32], [.78, .35]];                /* 마지막에 필요한 비율 = 앞의 값 - 뒤의 값 x 문이 열린 정도 */
  const mix = (a, rnd) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const key = (a, b) => a < b ? a + '|' + b : b + '|' + a;

  function create(set) {
    return { phase: 'lobby', round: 0, practice: false, last: false, players: {}, order: [], groups: [], hand: {}, res: null, ranks: [], prev: {}, met: {}, rates: [], out: null, seq: 1, endAt: 0, left: 0, paused: false, beat: 0, quiz: {}, step: 0,
      set: Object.assign({}, DEFAULTS, set || {}, { times: Object.assign({}, TIMES, set && set.times) }) };
  }
  const list = G => G.order.map(id => G.players[id]).filter(Boolean);
  const active = G => list(G).filter(p => !p.rest && (p.on || p.bot));
  const inRound = G => Object.keys(G.hand).filter(id => G.players[id]);
  const started = G => !G.practice && !['lobby', 'brief', 'pdone'].includes(G.phase);
  const fresh = () => ({ coins: 0, loot: 0, luck: 0, steals: 0, turns: 0, rank: 0, hurt: 0, streak: 0 });

  function addPlayer(G, name, bot) {
    const used = new Set(list(G).map(p => p.name)); let n = name, i = 2; while (used.has(n)) n = name + i++;
    const c = list(G).map(p => p.coins).sort((a, b) => a - b), coins = started(G) && c.length ? c[c.length >> 1] : 0;   /* 늦게 온 사람은 가운데 점수에서 시작 */
    const p = Object.assign({ id: 'p' + G.seq++, name: n, bot: !!bot, on: true, rest: false }, fresh(), { coins });
    G.players[p.id] = p; G.order.push(p.id); return p;
  }
  function removePlayer(G, id) {
    delete G.players[id]; G.order = G.order.filter(x => x !== id); delete G.hand[id]; if (G.res) delete G.res[id];
    G.groups.forEach(g => { g.ids = g.ids.filter(x => x !== id); }); G.groups = G.groups.filter(g => g.ids.length); G.ranks = G.ranks.filter(r => r.id !== id);
    for (const k in G.hand) if (G.hand[k].to === id) { G.hand[k].to = null; G.hand[k].ok = false; }
  }
  function reset(G) { for (const p of list(G)) { Object.assign(p, fresh()); delete p.mind; } Object.assign(G, { round: 0, res: null, ranks: [], prev: {}, met: {}, rates: [], out: null, last: false, groups: [], hand: {} }); }

  /* ---------- 모두의 문 ---------- */
  const open = G => Math.min(1, G.rates.reduce((a, b) => a + b, 0) / Math.max(1, G.set.rounds - 1));
  function need(G, n) { const [a, b] = LEVEL[G.set.level] || LEVEL[1]; return Math.max(1, Math.min(n, Math.ceil(n * (a - b * open(G)) - 1e-9))); }

  const TOLL = .5, limit = G => Math.max(2, Math.ceil(G.set.rounds / 2));   /* 문이 열려도 이만큼 빼돌린 사람은 빼돌린 코인의 절반을 두고 나간다 */

  const count = n => (['', '한', '두', '세', '네', '다섯'][n] || n) + ' 번';

  /* ---------- 라운드 ---------- */
  function startRound(G, practice) {
    const a = active(G); if (a.length < MIN) return false;
    G.practice = !!practice; G.round = practice ? 0 : G.round + 1; G.last = !practice && G.round >= G.set.rounds; G.res = null; G.groups = []; G.hand = {};
    for (const p of a) G.hand[p.id] = { to: null, any: false, ok: false, talk: false, act: '' };
    G.phase = 'pick'; return true;
  }
  function joinRound(G, id) { const p = G.players[id]; if (G.phase === 'pick' && p && !p.rest && !G.hand[id]) G.hand[id] = { to: null, any: false, ok: false, talk: false, act: '' }; }
  const blocked = (G, a, b) => (G.prev[a] || []).includes(b);
  const choices = (G, id) => inRound(G).filter(x => x !== id && !blocked(G, id, x));
  function pick(G, id, to) {                                          /* to가 null이면 '누구든 좋습니다' */
    const h = G.hand[id]; if (!h || G.phase !== 'pick') return false;
    if (to != null && !choices(G, id).includes(to)) return false;
    h.to = to; h.any = to == null; h.ok = true; return true;
  }
  const settled = G => inRound(G).filter(id => G.players[id].on || G.players[id].bot).every(id => G.hand[id].any || mutual(G, id));
  const mutual = (G, id) => { const h = G.hand[id]; return !!(h && h.to && G.hand[h.to] && G.hand[h.to].to === id); };

  /* 서로 고른 짝을 먼저 묶고, 나머지는 한쪽이라도 고른 사람, 덜 만난 사람 순으로 묶는다 */
  function match(G, rnd) {
    if (active(G).filter(p => G.hand[p.id]).length > 1) for (const id of inRound(G)) { const p = G.players[id]; if (p.rest || !(p.on || p.bot)) delete G.hand[id]; }   /* 자리를 비운 사람은 이번 라운드를 쉰다 */
    const ids = inRound(G), done = new Set(), out = [];
    for (const id of ids) if (!done.has(id) && mutual(G, id)) { const o = G.hand[id].to; done.add(id); done.add(o); out.push([id, o]); }
    let rest = ids.filter(id => !done.has(id));
    const cost = (a, b) => (blocked(G, a, b) ? 1000 : 0) + (G.met[key(a, b)] || 0) * 6 - (G.hand[a].to === b ? 4 : 0) - (G.hand[b].to === a ? 4 : 0);
    if (rest.length === 1 && out.length) rest = rest.concat(out.splice(Math.floor(rnd() * out.length), 1)[0]);
    let best = null, bs = Infinity;
    for (let k = 0; k < 80 && rest.length; k++) {
      const s = mix(rest, rnd), gs = []; for (let i = 0; i + 1 < s.length; i += 2) gs.push([s[i], s[i + 1]]);
      if (s.length % 2) { if (gs.length) gs[gs.length - 1].push(s[s.length - 1]); else gs.push([s[0]]); }
      const tot = q => q.reduce((c, g) => { for (let i = 0; i < g.length; i++) for (let j = 0; j < i; j++) c += cost(g[i], g[j]); return c; }, 0);
      for (let m = 0; m < 60; m++) {                                   /* 두 조의 한 사람씩 바꿔 보며 줄인다 */
        if (gs.length < 2) break; const i = Math.floor(rnd() * gs.length), j = Math.floor(rnd() * gs.length); if (i === j) continue;
        const a = Math.floor(rnd() * gs[i].length), b = Math.floor(rnd() * gs[j].length), was = tot([gs[i], gs[j]]); [gs[i][a], gs[j][b]] = [gs[j][b], gs[i][a]]; if (tot([gs[i], gs[j]]) > was) [gs[i][a], gs[j][b]] = [gs[j][b], gs[i][a]];
      }
      const c = tot(gs); if (c < bs) { bs = c; best = gs; }
    }
    G.groups = out.concat(best || []).map(g => ({ ids: g, share: 0, box: 0 })); boxes(G, rnd);
    if (!G.practice) { G.prev = {}; for (const g of G.groups) for (const a of g.ids) { G.prev[a] = g.ids.filter(x => x !== a); for (const b of G.prev[a]) if (a < b) G.met[key(a, b)] = (G.met[key(a, b)] || 0) + 1; } }
  }
  /* 상자 크기는 짝마다 다르다. 지금까지 작은 상자를 받은 사람에게 큰 상자가 가도록 맞춘다 */
  function boxes(G, rnd) {
    const n = G.groups.length, mid = SHARES.reduce((a, b) => a + b, 0) / SHARES.length, off = Math.floor(rnd() * SHARES.length);
    const deck = Array.from({ length: n }, (_, i) => SHARES[(i + off) % SHARES.length]); let best, bs = Infinity;
    for (let k = 0; k < 40; k++) { const d = mix(deck, rnd), s = d.reduce((a, v, i) => a + G.groups[i].ids.reduce((c, id) => c + (G.players[id].luck + v - mid) ** 2, 0), 0); if (s < bs) { bs = s; best = d; } }
    G.groups.forEach((g, i) => { g.share = best[i] * G.set.box * (G.last ? G.set.final : 1); g.box = g.share * Math.max(2, g.ids.length); if (!G.practice) g.ids.forEach(id => { G.players[id].luck += best[i] - mid; }); });
  }
  const group = (G, id) => G.groups.find(g => g.ids.includes(id));
  const mates = (G, id) => { const g = group(G, id); return g ? g.ids.filter(x => x !== id) : []; };
  function talked(G, id) { const h = G.hand[id]; if (!h || G.phase !== 'talk') return false; h.talk = true; return true; }
  function act(G, id, a) { const h = G.hand[id]; if (!h || G.phase !== 'choose' || (a !== 'turn' && a !== 'take')) return false; h.act = a; return true; }

  function settle(G) {
    const R = {}; let turns = 0, takes = 0;
    for (const g of G.groups) {
      const th = g.ids.filter(id => G.hand[id].act === 'take'), solo = g.ids.length === 1;   /* 짝이 나가 혼자 남으면 몫을 그대로 받는다 */
      for (const id of g.ids) {
        const mine = G.hand[id].act, got = solo || !th.length ? g.share : th.length === 1 && mine === 'take' ? g.box : 0, p = G.players[id];
        R[id] = { id, act: mine, got, box: g.box, by: th.filter(x => x !== id), alone: solo }; if (mine === 'take') takes++; else turns++;
        if (G.practice) continue;
        p.coins += got; if (mine === 'take') { p.steals++; p.loot += got; p.streak = 0; } else { p.turns++; p.streak++; if (th.length) p.hurt++; }
      }
    }
    G.res = R; const n = turns + takes, o = { n, turns, takes, from: open(G), need: G.last ? need(G, n) : 0 };
    if (!G.practice && !G.last) G.rates.push(n ? turns / n : 0);
    o.to = G.last ? (turns >= o.need ? 1 : Math.min(.92, turns / o.need)) : G.practice ? turns / Math.max(1, n) / Math.max(1, G.set.rounds - 1) : open(G); o.ok = G.last && turns >= o.need; o.limit = limit(G); o.toll = 0; G.out = o;
    if (G.last && !G.practice && !o.ok) for (const p of list(G)) { p.lost = p.coins; p.coins = Math.ceil((p.coins - p.loot) / 2); p.lost -= p.coins; } else for (const p of list(G)) { p.lost = o.ok && !G.practice && p.steals >= o.limit ? Math.ceil(p.loot * TOLL) : 0; p.coins -= p.lost; if (p.lost) o.toll++; }
    if (!G.practice) rank(G);
  }
  /* 동점은 같은 순위. 마지막에만 덜 빼돌린 사람이 앞선다 */
  function rank(G) {
    const old = {}; G.ranks.forEach((r, i) => { old[r.id] = { rank: r.rank, i }; }); const at = p => old[p.id] ? old[p.id].i : 999, tie = (x, y) => G.last ? x.steals - y.steals : 0;
    const a = list(G).sort((x, y) => y.coins - x.coins || tie(x, y) || at(x) - at(y)); let k = 0;
    G.ranks = a.map((p, i) => { if (!i || a[i - 1].coins !== p.coins || tie(a[i - 1], p)) k = i + 1; p.rank = k; const o = old[p.id]; return { id: p.id, coins: p.coins, rank: k, prev: o ? o.rank : 0 }; });
  }
  function awards(G) {                                                 /* 칭찬만 한다. 빼돌린 사람 이름은 밝히지 않는다 */
    const a = list(G), top = f => a.filter(p => f(p) > 0).sort((x, y) => f(y) - f(x) || x.rank - y.rank)[0], out = [];
    let p = top(p => p.steals ? 0 : p.turns * 100 + p.coins); if (p) out.push(['지켜 낸 약속', p.name, `${p.turns}번 모두 함께 돌렸습니다`]);
    const met = {}; for (const k in G.met) k.split('|').forEach(id => { met[id] = (met[id] || 0) + 1; });
    p = top(p => p.steals === 0 || out.some(o => o[1] === p.name) ? 0 : p.hurt ? p.turns * 10 + p.hurt : 0); if (p) out.push(['꺾이지 않는 손', p.name, `당하고도 ${p.turns}번 돌렸습니다`]);
    p = top(p => out.some(o => o[1] === p.name) ? 0 : met[p.id] * 100 + p.coins); if (p) out.push(['가장 넓은 발', p.name, `서로 다른 ${met[p.id]}명과 짝이 되었습니다`]);
    return out;
  }
  function next(G, rnd) {
    rnd = rnd || Math.random;
    switch (G.phase) {
      case 'pick': match(G, rnd); G.phase = 'talk'; break;
      case 'talk': G.phase = 'choose'; break;
      case 'choose': for (const id in G.hand) if (!G.hand[id].act) G.hand[id].act = 'turn'; settle(G); G.phase = 'reveal'; break;   /* 고르지 않으면 함께 돌린 것이 된다 */
      case 'reveal': if (G.practice) { reset(G); G.practice = false; G.phase = 'pdone'; } else G.phase = G.last ? 'final' : 'rank'; break;
      case 'rank': if (!startRound(G)) return null; break;
      default: return null;
    }
    return G.phase;
  }
  function progress(G) {
    const f = { pick: h => h.ok, talk: h => h.talk, choose: h => h.act }[G.phase]; if (!f) return null;
    const ids = inRound(G).filter(id => G.players[id].on || G.players[id].bot); return [ids.filter(id => f(G.hand[id])).length, ids.length];
  }
  /* ---------- 가상 학생: 당한 기억과 들은 소문으로 움직인다 ---------- */
  const KINDS = ['함께', '앙갚음', '앙갚음', '눈치', '눈치', '욕심'];
  function mind(p) { if (!p.mind) p.mind = { k: KINDS[(+p.id.slice(1)) % KINDS.length], bad: {} }; return p.mind; }
  function botPick(G, id, rnd) {
    const m = mind(G.players[id]), c = choices(G, id); if (!c.length) return pick(G, id, null);
    const want = c.find(x => G.hand[x].to === id && !(m.bad[x] > 0)); if (want && rnd() < .85) return pick(G, id, want);
    const s = c.map(x => [x, rnd() - (m.bad[x] || 0) - (G.last && G.set.record ? G.players[x].steals * .5 : 0) - (G.players[x].bot ? 0 : .1)]).sort((a, b) => b[1] - a[1]); return pick(G, id, rnd() < .2 ? null : s[0][0]);
  }
  function botAct(G, id, rnd) {
    const p = G.players[id], m = mind(p), g = group(G, id), big = g.share >= 5 * G.set.box * (G.last ? G.set.final : 1);
    const sour = Math.max(0, ...mates(G, id).map(x => (m.bad[x] || 0) + (G.last && G.set.record ? G.players[x].steals * .3 : 0))) >= .5;   /* 당했거나 소문을 들었다 */
    const t = sour ? { 함께: .3, 앙갚음: .9, 눈치: .75, 욕심: .85 }[m.k] : { 함께: .03, 앙갚음: .08, 눈치: big ? .5 : .2, 욕심: .6 }[m.k];
    return act(G, id, rnd() < t * (p.steals >= limit(G) - 1 ? .9 : 1) ? 'take' : 'turn');   /* 대가를 치를 횟수가 가까우면 조심한다 */
  }
  function botLearn(G, rnd) { if (G.practice) return; for (const id in G.res) for (const x of G.res[id].by) for (const o of inRound(G)) if (G.players[o].bot && (o === id || rnd() < .3)) { const b = mind(G.players[o]).bad; b[x] = (b[x] || 0) + (o === id ? 1 : .5); } }
  return { DEFAULTS, MIN, MAX, SHARES, LEVEL, create, list, active, inRound, open, need, limit, count, addPlayer, removePlayer, reset, startRound, joinRound, choices, pick, mutual, settled, match, group, mates, talked, act, settle, awards, next, progress, botPick, botAct, botLearn };
});
