/* 큐브 세기, 비밀코드, 대칭 퍼즐이 함께 쓰는 틀. 모두가 같은 문제를 동시에 푼다.
   맞히면 10코인, 거기에 나보다 늦거나 못 맞힌 사람 한 명마다 1코인을 더 얻는다. 그래서 등수마다 코인이 모두 다르다. 28명이면 1등 37, 2등 36, 마지막 10. 틀리면 잠깐 답을 낼 수 없지만 코인은 잃지 않는다. 마지막 라운드는 두 배다.
   o.make(rnd, lv, G) 문제, o.ok(q, a) 정답인가, o.give(q, G) 학생에게 보낼 것(정답은 open에서만) */
(function (root) {
  'use strict';
  const { sum } = D, LOCK = 8000, WIN = 10, pts = (n, i) => WIN + n - 1 - i;   /* n명 가운데 i번째(0부터)로 맞힌 사람의 코인 */
  /* 설명 화면: 지금 인원에서 등수마다 받는 코인 */
  D.steps = G => { const n = Math.max(4, root.Engine.active(G).length); return `<div class="hs3 five">${[0, 1, 2, 3].map(i => `<div class="plq2"><span>${i + 1}등</span><b>${pts(n, i)}</b></div>`).join('')}${n > 4 ? `<div class="plq2 lst"><span>${n}등</span><b>${pts(n, n - 1)}</b></div>` : ''}</div>`; };
  D.puzzle = o => {
    const lv = G => Math.max(0, Math.min(o.max, (G.practice ? 0 : o.step[Math.min(o.step.length - 1, G.round - 1)]) + G.set.level - 1));
    const E = Base.engine({
      MIN: 4, START: 0, FLOW: ['solve', 'open'], TIMES: { solve: o.sec }, SET: { rounds: 5, level: 1 }, fresh: () => ({ ok: 0, first: 0, miss: 0 }),
      open(G, rnd, ids) { G.lv = lv(G); G.q = o.make(rnd, G.lv, G); G.done = []; for (const id of ids) G.hand[id] = { ok: false, lock: 0, miss: 0, out: false }; },
      leave: { solve(G) { const n = E.inRound(G).length, k = G.last ? 2 : 1, who = {}; G.done = G.done.filter(id => G.players[id] && G.hand[id]); for (const id of E.inRound(G)) { const p = G.players[id], i = G.done.indexOf(id), d = i < 0 ? 0 : pts(n, i) * k; if (i >= 0) p.ok++; if (i === 0) p.first++; who[id] = { i, d: E.pay(G, p, d) }; } G.res = { who }; } },
      did: (G, h) => h.ok || h.out,
      act(G, p, h, m) { if (G.phase !== 'solve' || m.k !== 'ans' || h.ok || h.lock > Date.now()) return false; if (o.ok(G.q, m.a)) { h.ok = true; G.done.push(p.id); } else { h.miss++; p.miss++; h.lock = Date.now() + LOCK; } return true; },
      bot(G, p, h, rnd) { if (rnd() < .8 - G.lv * .12) { h.ok = true; G.done.push(p.id); } else h.out = true; },
      api: { awards: G => { const b = E.list(G), by = k => b.slice().sort((x, y) => y[k] - x[k])[0], f = (t, k, s) => { const p = by(k); return [t, p && p[k] ? p.name : '없음', p && p[k] ? s(p[k]) : '']; }; return [f('가장 빠른 사람', 'first', x => `1등 ${x}번`), f('가장 많이 푼 사람', 'ok', x => `${x}문제`), f('포기하지 않은 사람', 'miss', x => `틀리고도 다시 ${x}번`)]; } }
    });
    root.Engine = E; if (typeof document === 'undefined') return null;
    const solved = (G, T, r) => `<div class="slv"><b>${G.done.length}<small> / ${E.inRound(G).length}명 풀었음</small></b><ol class="${G.done.length > 14 ? G.done.length > 24 ? 'two many' : 'two' : ''}">${G.done.slice(0, 32).map((id, i) => `<li data-k="${id}" class="${i < 3 ? 'f' : ''}"><i>${i + 1}</i><span>${T.nm(id)}</span>${r ? `<em>${D.sg(r[id].d)}</em>` : ''}</li>`).join('')}</ol>${G.done.length > 32 ? `<p>그 밖에 ${G.done.length - 32}명도 풀었습니다</p>` : ''}</div>`;
    return {
      nums: [], level: ['난이도', ['쉽게', '보통', '어렵게']], times: [['solve', '푸는 시간', 10]], auto: '등수별 코인이', size: n => `1등 ${pts(n, 0)}코인, 한 등수마다 1코인씩 줄어듦`, botms: G => (.18 + Math.random() * .75) * G.span,
      dur: () => o.show || 13000,
      tv: {
        solve(G, ms, T) { D.scene(T, 'solve', `${D.hd(o.head, o.sub)}<div class="pz pz-${o.id}"><div id="q">${o.tv ? o.tv(G, false) : ''}</div><div id="sv"></div></div>`, '', 'open'); if (o.frame) o.frame(G, ms, T, false); if (K.morph(T.$('#sv'), solved(G, T)) && G.done.length) T.once('d' + G.done.length, () => T.S.play('key')); },
        open(G, ms, T) { D.scene(T, 'open', `${D.hd(o.ans(G.q), `${G.done.length}명이 풀었습니다`)}<div class="pz pz-${o.id}"><div id="q">${o.tv ? o.tv(G, true) : ''}</div><div id="sv">${solved(G, T, G.res.who)}</div></div>`, '', 'good'); if (o.frame) o.frame(G, ms, T, true); }
      },
      mine(G, p, h, s) { s.q = o.give(G.q, G.phase === 'open'); s.ok = h.ok; s.lock = Math.max(0, h.lock - Date.now()); s.miss = h.miss; s.pl = G.done.indexOf(p.id); if (G.phase === 'open') s.r = G.res.who[p.id]; },
      stu: {
        solve(s, U) {
          const L = U.L.v; if (s.ok) return D.panel(U, 'ok', `<div class="got up"><strong>${s.pl + 1}등</strong><h1>맞혔습니다</h1><p>다른 사람이 풀 때까지 기다립니다</p></div>`) && U.S.play('good');
          if (s._at == null) { s._at = Date.now(); if (s.lock) { L.until = s._at + s.lock; if (L.miss !== s.miss) { L.miss = s.miss; U.S.play('bad'); } } } const w = Math.ceil(((L.until || 0) - Date.now()) / 1000); clearTimeout(L.t); if (w > 0) L.t = setTimeout(() => { const n = U.s(); if (n && n.phase === 'solve') U.redraw(); }, 500);
          D.board(U, 'q', s, DP.G[o.id], o.view(s, null), w > 0 ? `<p class="lockm">틀렸습니다. ${w}초 뒤에 다시 낼 수 있습니다</p>` : '', w > 0);
        },
        open(s, U) { if (D.got(U, 'r', s.r.d, s.ok ? `${s.r.i + 1}등으로 풀었습니다` : '이번에는 풀지 못했습니다', s.ok ? '' : '정답은 앞 화면에 있습니다')) U.S.play(s.ok ? 'coin' : 'tick'); }
      },
      answer(a, U) { U.send({ k: 'ans', a: o.pick(a) }); }, mineEnd: (G, p) => [['푼 문제', p.ok + '개'], ['1등', p.first + '번']]
    };
  };
})(typeof window !== 'undefined' ? window : globalThis);
