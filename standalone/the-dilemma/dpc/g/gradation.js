/* 그라데이션, 반 전체용. 통은 원작과 같은 일곱 개다. 검정, 진회색, 연회색, 하양, 연회색, 진회색, 검정.
   put : 첫 라운드에 한 번, 숫자를 담는다. 오른쪽으로 갈수록 같거나 커야 하고 합은 30까지다. 같은 숫자는 두 번까지 쓴다.
   cup : 아직 쓰지 않은 통 하나를 낸다. 한 라운드에 하나씩, 일곱 라운드에 모두 쓴다.
   bet : 앞 화면에 어떤 색이 몇 개 나왔는지 보고 코인을 건다.
   open: 숫자가 큰 위 3분의 1이 이겨 건 코인의 두 배를 얻는다. */
(function (root) {
  'use strict';
  const { sum, sg, range } = D, STAKES = [1, 3, 5], CUP = [0, 1, 2, 3, 2, 1, 0], CN = ['검정', '진회색', '연회색', '하양'], BASE = [1, 2, 3, 4, 5, 6, 9];
  const ok = a => Array.isArray(a) && a.length === 7 && a.every((x, i) => Number.isInteger(x) && x >= 0 && x <= 9 && (!i || x >= a[i - 1]) && (i < 2 || x > a[i - 2])) && sum(a) <= 30, rand = r => { for (;;) { const a = range(7, () => Math.floor(r() * 10)).sort((x, y) => x - y); if (ok(a) && sum(a) >= 27) return a; } };
  const free = p => range(7).filter(i => !p.used.includes(i));
  const E = Base.engine({
    MIN: 4, START: 20, FLOW: ['put', 'cup', 'bet', 'open'], TIMES: { put: 75, cup: 25, bet: 25 }, SET: { rounds: 7 },
    fresh: () => ({ cups: null, used: [], won: 0, best: null }),
    skip: (G, f) => f === 'put' && !G.practice && G.round > 1,
    open(G, rnd, ids) { D.refill(G, ids, 5); for (const id of ids) { const p = G.players[id]; if (!p.cups && !G.practice && G.round > 1) p.cups = rand(rnd); if (p.used.length >= 7) p.used = []; G.hand[id] = { i: null, stake: 0 }; } },
    leave: {
      put(G) { for (const id of E.inRound(G)) if (!G.players[id].cups) G.players[id].cups = BASE.slice(); },
      cup(G, rnd) { const n = [0, 0, 0, 0]; for (const id of E.inRound(G)) { const p = G.players[id], h = G.hand[id]; if (h.i == null) { const f = free(p); h.i = f[Math.floor(rnd() * f.length)]; } p.used.push(h.i); h.v = p.cups[h.i]; n[CUP[h.i]]++; } G.res = { n }; },
      bet(G) { settle(G); }
    },
    did: (G, h, p) => G.phase === 'put' ? !!p.cups : G.phase === 'cup' ? h.i != null : h.stake > 0,
    act(G, p, h, m) {
      if (G.phase === 'put' && m.k === 'put' && ok(m.a)) { p.cups = m.a.slice(); return true; }
      if (G.phase === 'cup' && m.k === 'cup' && free(p).includes(m.a)) { h.i = m.a; return true; }
      if (G.phase === 'bet' && m.k === 'bet' && STAKES.includes(m.s) && m.s <= p.coins) { h.stake = m.s; return true; } return false;
    },
    bot(G, p, h, rnd) { if (G.phase === 'put') p.cups = rand(rnd); else if (G.phase === 'cup') { const f = free(p); h.i = f[Math.floor(rnd() * f.length)]; } else { h.stake = h.v >= 6 ? 5 : h.v >= 4 ? 3 : 1; if (rnd() < .25) h.stake = STAKES[Math.floor(rnd() * 3)]; while (h.stake > p.coins) h.stake -= 2; h.stake = Math.max(1, h.stake); } },
    api: { CUP, ok, awards: G => { const b = E.list(G), w = b.slice().sort((x, y) => y.won - x.won)[0], l = b.filter(p => p.best).sort((x, y) => x.best[0] - y.best[0])[0], c = b.filter(p => p.cups).sort((x, y) => y.cups[3] - x.cups[3])[0]; return [['가장 많이 이긴 사람', w && w.won ? w.name : '없음', w && w.won ? `${w.won}번 이김` : ''], ['가장 작은 수로 이긴 사람', l ? l.name : '없음', l ? `숫자 ${l.best[0]}` : ''], ['하얀 통에 가장 큰 수', c ? c.name : '없음', c ? `숫자 ${c.cups[3]}` : '']]; } }
  });
  function settle(G) { const ids = E.inRound(G), k = G.last ? 2 : 1, c = D.cut(ids.map(id => G.hand[id].v)), who = {}; for (const id of ids) { const h = G.hand[id], p = G.players[id], w = h.v >= c; if (w && h.stake) { p.won++; if (!p.best || h.v < p.best[0]) p.best = [h.v]; } who[id] = { v: h.v, c: CUP[h.i], w, d: h.stake ? E.pay(G, p, (w ? 2 : -1) * h.stake * k) : 0 }; } Object.assign(G.res, { who, cut: c }); }
  root.Engine = E; if (typeof document === 'undefined') return;

  const { btn } = D, cup = (c, v, x) => `<span class="cup c${c} ${x || ''}">${v == null ? '' : `<b>${v}</b>`}</span>`, rowc = (vals, x) => `<div class="cups cupb">${CUP.map((c, i) => cup(c, vals ? vals[i] : null, x && x[i])).join('')}</div>`;
  /* 색깔별로 통을 쌓아 보여 준다 */
  const stacks = (n, f) => `<div class="stks">${n.map((k, c) => `<div><div class="pile" style="--m:${Math.max(...n)}">${range(k, i => f ? f(c, i) : cup(c, null)).join('')}</div><b>${k}</b><span>${CN[c]}</span></div>`).join('')}</div>`;
  const demo = (h, c) => D.tv(`<div class="tvc">${h}</div>`, 'brf ' + (c || ''));
  root.GAME = {
    key: 'dc-gradation', title: '그라데이션', podium: D.pic('table'), hero: D.pic('gradation'), vp: 'gradation-', maxr: 7, ask: ['큰 숫자를 언제 썼나요?', '다른 사람이 어떤 색을 냈는지가 도움이 되었는지 이야기해 보세요.'], real: '숫자도 다시 담고, 코인도 20개씩 다시 받습니다.',
    rules: [['통 일곱 개', '검정, 진회색, 연회색, 하양, 연회색, 진회색, 검정 순서로 놓여 있습니다.'], ['담기', '숫자를 하나씩 담습니다. 오른쪽으로 갈수록 같거나 커야 하고, 합은 30까지입니다. 같은 숫자는 두 번까지 씁니다.'], ['내기', '라운드마다 통 하나를 냅니다. 색은 모두에게 보이고 숫자는 보이지 않습니다.'], ['승부', '색을 보고 코인을 겁니다. 숫자가 큰 위 3분의 1이 건 코인의 두 배를 얻습니다.']],
    times: [['put', '담는 시간', 15], ['cup', '통을 고르는 시간'], ['bet', '거는 시간']], auto: '이기는 사람의 수가', size: n => `한 라운드에 ${D.third(n)}명쯤 이김`, fine: '통이 일곱 개라 라운드는 일곱 번까지입니다.',
    brief: () => [
      { say: '통이 일곱 개 있습니다. 검정에서 하양으로, 다시 검정으로 이어집니다.', v: 'b0', img: D.pic('gradation') },
      { say: '통마다 숫자를 하나씩 담습니다. 오른쪽으로 갈수록 같거나 커야 하고, 합은 30까지입니다.', v: 'b1', veil: 'none', html: demo(`${rowc([0, 1, 3, 4, 6, 7, 9])}<div class="plq2"><span>합</span><b>30</b></div>`) },
      { say: '라운드마다 통 하나를 냅니다. 색은 모두에게 보이고, 숫자는 나만 압니다.', v: 'b2', veil: 'none', html: demo(`<div class="onec">${cup(0, '?', 'big')}</div><p class="big">검정에는 가장 작은 수와 가장 큰 수가 있습니다</p>`) },
      { say: '앞 화면에 어떤 색이 몇 개 나왔는지 보고, 코인을 겁니다.', v: 'b3', veil: 'none', html: demo(stacks([4, 2, 5, 1])) },
      { say: '숫자가 큰 위 3분의 1이 이깁니다. 이기면 건 코인의 두 배를 얻고, 지면 건 코인을 잃습니다.', v: 'b4', veil: 'none', html: demo(`<div class="winrow">${[9, 8, 6, 5, 3, 1].map((v, i) => cup([0, 1, 2, 3, 1, 0][i], v, i < 2 ? 'wn' : 'ls')).join('')}</div>`) },
      { say: '누군가 검정 통을 냈습니다. 그 숫자는 클까요?', v: 'b5', ask: ['틀림없이 크다', '알 수 없다'], ok: 1, veil: 'none', html: demo(`<div class="onec">${cup(0, '?', 'big')}</div>`) },
      { say: '알 수 없습니다. 검정은 맨 왼쪽일 수도, 맨 오른쪽일 수도 있습니다.', v: 'b6', recap: true, img: D.pic('gradation') }
    ],
    dur: () => 11000,
    tv: {
      put(G, ms, T) { D.scene(T, 'put', D.hd('통마다 숫자를 담으세요', '오른쪽으로 갈수록 같거나 크게, 합은 30까지') + `<div class="tvc">${rowc()}<p class="big">같은 숫자는 두 번까지 쓸 수 있습니다</p></div>`); },
      cup(G, ms, T) { D.scene(T, 'cup', D.hd('낼 통을 하나 고르세요', '색은 곧 모두에게 보입니다') + '<div class="tvw" id="wl"></div>'); K.morph(T.$('#wl'), D.wall(E.inRound(G).map(id => ({ k: id, c: G.hand[id].i != null ? 'dn' : '', h: `<b>${T.nm(id)}</b><span>${G.hand[id].i != null ? '냈습니다' : '고르는 중'}</span>` })))); },
      bet(G, ms, T) { D.scene(T, 'bet', D.hd('이 색들을 보고 거세요', '숫자가 큰 위 3분의 1이 이깁니다') + `<div class="tvc">${stacks(G.res.n)}</div>`, '', 'open'); },
      open(G, ms, T) {
        const ids = E.inRound(G).slice().sort((a, b) => G.res.who[b].v - G.res.who[a].v), late = ms > 3200; D.scene(T, 'open', '<div class="tvh"><h1 id="oh">숫자를 공개합니다</h1><p id="op"></p></div><div class="tvw" id="wl"></div>', '', 'open');
        K.morph(T.$('#wl'), D.wall(ids.map((id, i) => { const w = G.res.who[id]; return { k: id, d: i * 25, c: late ? w.w ? 'win' : 'lose' : '', h: `<div class="gr">${cup(w.c, w.v)}<div><b>${T.nm(id)}</b><span>${late ? G.hand[id].stake ? sg(w.d) : '걸지 않음' : G.hand[id].stake ? `${G.hand[id].stake}코인` : ''}</span></div></div>` }; })));
        if (late) T.once('w', () => { const n = ids.filter(id => G.res.who[id].w).length; T.$('#oh').textContent = `${G.res.cut} 이상이 이겼습니다`; T.$('#op').textContent = `${n}명`; T.S.play('good'); });
      }
    },
    mine(G, p, h, s) { Object.assign(s, { cups: p.cups, used: p.used, i: h.i, st: h.stake }); if (G.phase === 'open') s.r = Object.assign({ cut: G.res.cut }, G.res.who[p.id]); if (G.phase === 'bet') { s.v = h.v; s.n = G.res.n; } },
    stu: {
      put(s, U) {
        const L = U.L.v; L.a = L.a || BASE.slice(); if (s.cups && !L.re) return D.panel(U, 'p', `<h1>담았습니다</h1>${rowc(s.cups)}${btn('re', '', '다시 담기', 'thin')}`); const t = sum(L.a), good = ok(L.a);
        D.panel(U, 'p', `<h1>숫자를 담으세요</h1><p class="target">합 <b class="${t > 30 ? 'over' : ''}">${t}</b> / 30</p><div class="fill">${CUP.map((c, i) => `<div>${btn('up', i, '+', 'sq', L.a[i] >= 9)}${cup(c, L.a[i])}${btn('dn', i, '−', 'sq', L.a[i] <= 0)}</div>`).join('')}</div>${btn('mixc', '', '아무렇게나 담기', 'thin')}${btn('put', '', good ? '이대로 담기' : t > 30 ? '합이 30을 넘습니다' : '오른쪽으로 갈수록 커야 합니다', 'go', !good)}`);
      },
      cup(s, U) { D.panel(U, 'c', `<h1>${s.i == null ? '어떤 통을 낼까요?' : '이 통을 냅니다'}</h1><div class="cups pickc">${CUP.map((c, i) => `<button class="${s.i === i ? 'on' : s.used.includes(i) ? 'gone' : ''}" data-a="cup" data-v="${i}"${s.used.includes(i) ? ' disabled' : ''}>${cup(c, s.cups[i])}</button>`).join('')}</div><p class="hint">${s.i == null ? '한 번 낸 통은 다시 쓸 수 없습니다.' : '시간이 끝나기 전에는 바꿀 수 있습니다.'}</p>`); },
      bet(s, U) { D.panel(U, 'b', `<h1>${s.st ? `${s.st}코인을 걸었습니다` : '몇 코인을 걸까요?'}</h1><div class="onec">${cup(CUP[s.i], s.v, 'big')}</div><p class="hint">${s.n.map((k, c) => k ? `${CN[c]} ${k}개` : '').filter(Boolean).join(', ')}</p>${D.stake('stake', s.coins, STAKES, s.st)}`); },
      open(s, U, ms) { if (ms < 3400) return D.panel(U, 'w', '<h1>앞 화면을 보세요</h1>'); if (D.got(U, 'r', s.r.d, !s.st ? '걸지 않았습니다' : s.r.w ? '이겼습니다' : '더 큰 숫자가 많았습니다', `내 숫자 ${s.r.v}, 이긴 숫자 ${s.r.cut} 이상`)) U.S.play(s.r.d > 0 ? 'good' : 'bad'); }
    },
    acts: U => ({
      up: v => { U.L.v.a[+v]++; U.redraw(); }, dn: v => { U.L.v.a[+v]--; U.redraw(); }, mixc: () => { U.L.v.a = rand(Math.random); U.redraw(); }, put: () => { U.L.v.re = 0; U.send({ k: 'put', a: U.L.v.a }); }, re: () => { U.L.v.re = 1; U.L.v.a = U.s().cups.slice(); U.redraw(); }, cup: v => U.send({ k: 'cup', a: +v }), stake: v => U.send({ k: 'bet', s: +v })
    }),
    mineEnd: (G, p) => [['이긴 라운드', p.won + '번'], ['내가 담은 숫자', (p.cups || []).join(' ')]]
  };
})(typeof window !== 'undefined' ? window : globalThis);
