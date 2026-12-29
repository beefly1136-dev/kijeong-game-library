/* 세 게임이 함께 쓰는 규칙의 뼈대: 참가자, 라운드, 순위. 화면과 통신을 모르는 계산만 있다.
   게임은 def로 자기 규칙을 넘긴다.
   MIN 시작 인원, START 처음 코인, FLOW 한 라운드의 단계, TIMES 단계별 시간(초), SET 그 밖의 설정
   open(G,rnd,ids) 라운드를 연다, leave[단계](G,rnd) 그 단계를 끝낼 때의 계산, did(G,h,p) 할 일을 마쳤는가, act(G,p,h,m) 학생이 보낸 것, bot(G,p,h,rnd) 가상 학생, turn(G,p) 지금 할 일이 있는 사람인가(없으면 모두)
   fresh() 참가자마다 따로 두는 기록, begin(G,rnd) 새 게임(또는 연습)을 시작할 때, finish(G) 마지막 정산, skip(G,단계) 이번 라운드에 건너뛸 단계인가, more(G,rnd) 마지막 라운드 뒤에 동점자 재대결을 열었는가, twist(G) 이번 라운드의 특별 규칙 */
(function (root, make) { if (typeof module === 'object' && module.exports) module.exports = make(); else root.Base = make(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const MAX = 60;
  const mix = (a, rnd) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const cl = (x, a, b) => Math.max(a, Math.min(b, x));
  function engine(D) {
    const DEFAULTS = Object.assign({ rounds: 5, all: false, times: D.TIMES }, D.SET), OUT = ['lobby', 'brief', 'pdone', 'final'];
    const fresh = () => Object.assign({ coins: D.START, rank: 0 }, D.fresh ? D.fresh() : {});
    const create = set => ({ phase: 'lobby', round: 0, practice: false, last: false, tw: '', players: {}, order: [], hand: {}, res: null, ranks: [], seq: 1, endAt: 0, left: 0, paused: false, beat: 0, quiz: {}, step: 0, set: Object.assign({}, DEFAULTS, set || {}, { times: Object.assign({}, D.TIMES, set && set.times) }) });
    const list = G => G.order.map(id => G.players[id]).filter(Boolean), here = p => !!p && (p.on || p.bot), active = G => list(G).filter(p => !p.rest && here(p)), inRound = G => Object.keys(G.hand).filter(id => G.players[id]);
    const started = G => !G.practice && !['lobby', 'brief', 'pdone'].includes(G.phase);
    function addPlayer(G, name, bot) {
      const used = new Set(list(G).map(p => p.name)); let n = name, i = 2; while (used.has(n)) n = name + i++;
      const c = list(G).map(p => p.coins).sort((a, b) => a - b), p = Object.assign(fresh(), { id: 'p' + G.seq++, name: n, bot: !!bot, on: true, rest: false });
      if (started(G) && c.length) p.coins = Math.max(D.START, c[c.length >> 1]);           /* 늦게 온 사람은 지금까지의 가운데 점수에서 시작한다 */
      G.players[p.id] = p; G.order.push(p.id); return p;
    }
    function removePlayer(G, id) { delete G.players[id]; G.order = G.order.filter(x => x !== id); delete G.hand[id]; G.ranks = G.ranks.filter(r => r.id !== id); }
    function reset(G) { for (const p of list(G)) Object.assign(p, fresh()); Object.assign(G, { round: 0, res: null, ranks: [], last: false, hand: {}, tw: '', end: null, tie: 0 }); }
    function startRound(G, practice, rnd) {
      rnd = rnd || Math.random; const ids = active(G).map(p => p.id); if (ids.length < D.MIN) return false; const first = practice || !G.round || G.practice; G.practice = !!practice;
      if (practice) G.last = false; else { G.round++; G.last = G.round >= G.set.rounds; }
      if (first && D.begin) D.begin(G, rnd); G.tw = practice ? '' : D.twist ? D.twist(G) : ''; G.hand = {}; G.res = null; D.open(G, rnd, mix(ids, rnd)); G.phase = D.FLOW.find(f => !(D.skip && D.skip(G, f))); return true;
    }
    function rank(G) {
      const old = {}; G.ranks.forEach((r, i) => { old[r.id] = { rank: r.rank, i }; }); const at = p => old[p.id] ? old[p.id].i : 999;
      const a = list(G).sort((x, y) => y.coins - x.coins || (y.tb || 0) - (x.tb || 0) || at(x) - at(y)); let k = 0;
      G.ranks = a.map((p, i) => { if (!i || a[i - 1].coins !== p.coins || (a[i - 1].tb || 0) !== (p.tb || 0)) k = i + 1; p.rank = k; const o = old[p.id]; return { id: p.id, coins: p.coins, rank: k, prev: o ? o.rank : 0 }; });
    }
    function next(G, rnd) {
      rnd = rnd || Math.random; const i = D.FLOW.indexOf(G.phase);
      if (i >= 0) {
        if (D.leave[G.phase]) D.leave[G.phase](G, rnd);
        let j = i + 1; while (D.skip && D.FLOW[j] && D.skip(G, D.FLOW[j])) j++;
        if (j < D.FLOW.length) G.phase = D.FLOW[j];
        else if (G.practice) { reset(G); G.practice = false; G.phase = 'pdone'; }
        else if (G.last && D.more && D.more(G, rnd)) { G.res = null; G.phase = D.FLOW.find(f => !(D.skip && D.skip(G, f))); }
        else { if (G.last && D.finish) D.finish(G); rank(G); G.phase = G.last ? 'final' : 'rank'; }
      } else if (G.phase === 'rank') { if (!startRound(G, false, rnd)) return null; } else return null;
      return G.phase;
    }
    const act = (G, id, m, rnd) => { const h = G.hand[id], p = G.players[id]; return !!(h && p && m && D.FLOW.includes(G.phase) && D.act(G, p, h, m, rnd || Math.random)); };
    const timed = G => !!D.TIMES[G.phase];
    const progress = G => { if (!timed(G)) return null; const ids = inRound(G).filter(id => here(G.players[id]) && (!D.turn || D.turn(G, G.players[id]))); return [ids.filter(id => D.did(G, G.hand[id], G.players[id])).length, ids.length]; };
    const bot = (G, id, rnd) => { const h = G.hand[id], p = G.players[id]; if (h && p && !D.did(G, h, p)) D.bot(G, p, h, rnd || Math.random); };
    const pay = (G, p, d) => { const was = p.coins; p.coins = Math.max(0, was + d); return p.coins - was; };
    return Object.assign({ MAX, MIN: D.MIN, START: D.START, FLOW: D.FLOW, DEFAULTS, OUT, create, list, active, inRound, addPlayer, removePlayer, reset, startRound, next, act, timed, progress, bot, pay, rank }, D.api);
  }
  return { engine, mix, cl };
});
