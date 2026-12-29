/* 그라데이션, 반 전체용. 통은 원작과 같은 일곱 개다. 검정, 진회색, 연회색, 하양, 연회색, 진회색, 검정. 코인은 쓰지 않는다. 이긴 횟수가 점수다.
   put : 첫 라운드에 한 번, 숫자를 담는다. 오른쪽으로 갈수록 같거나 커야 하고 합은 30까지다. 같은 숫자는 두 번까지 쓴다.
   cup : 아직 쓰지 않은 통 하나를 고른다. 한 라운드에 하나씩, 일곱 라운드에 모두 쓴다.
   look: 모두가 고른 통의 색이 앞 화면에 나온다. 색을 보고 그대로 두거나 다른 통으로 바꾼다. 바꾼 색은 보이지 않는다.
   open: 큰 숫자부터 세어 반의 3분의 1에 드는 사람이 1승을 얻는다. 같은 숫자는 함께 이긴다.
   tie : 마지막 라운드가 끝났을 때 1위가 여럿이면 그 사람들끼리만 다시 겨룬다. 가장 큰 숫자를 낸 사람만 남고, 한 명이 남으면 끝난다. */
(function (root) {
  'use strict';
  const { sum, range } = D, CUP = [0, 1, 2, 3, 2, 1, 0], CN = ['검정', '진회색', '연회색', '하양'], BASE = [1, 2, 3, 4, 5, 6, 9];
  const ok = a => Array.isArray(a) && a.length === 7 && a.every((x, i) => Number.isInteger(x) && x >= 0 && x <= 9 && (!i || x >= a[i - 1]) && (i < 2 || x > a[i - 2])) && sum(a) <= 30, rand = r => { for (;;) { const a = range(7, () => Math.floor(r() * 10)).sort((x, y) => x - y); if (ok(a) && sum(a) >= 27) return a; } };
  const free = p => range(7).filter(i => !p.used.includes(i));
  /* 몇 번째 큰 숫자까지 이기는가. 재대결에서는 가장 큰 숫자만 이긴다 */
  const seats = G => G.tie ? 1 : D.third(E.inRound(G).length), here = p => p && !p.rest && (p.on || p.bot);
  const E = Base.engine({
    MIN: 4, START: 0, FLOW: ['tie', 'put', 'cup', 'look', 'open'], TIMES: { put: 75, cup: 25, look: 20 }, SET: { rounds: 7 },
    fresh: () => ({ cups: null, used: [], best: null, tb: 0, sw: 0 }),
    skip: (G, f) => f === 'tie' ? !G.tie : f === 'put' && !G.practice && G.round > 1,
    begin(G) { G.tie = 0; },
    open(G, rnd, ids) { for (const id of ids) { const p = G.players[id]; if (!p.cups && !G.practice && G.round > 1) p.cups = rand(rnd); if (p.used.length >= 7) p.used = []; G.hand[id] = { i: null, z: null }; } },
    /* 동점자 재대결: 1위가 두 명 이상이면 그 사람들만 손에 통을 다시 받는다 */
    more(G, rnd) {
      const all = E.list(G), m = Math.max(...all.map(p => p.coins)), t = Math.max(...all.filter(p => p.coins === m).map(p => p.tb)); let T = all.filter(p => p.coins === m && p.tb === t); const on = T.filter(here); if (on.length) T = on;
      if (T.length < 2) { if (T[0]) T[0].tb++; return false; } if (G.tie >= 9) { T.sort((a, b) => a.sw - b.sw || rnd() - .5)[0].tb++; return false; }
      G.tie = (G.tie || 0) + 1; G.round++; G.hand = {}; for (const p of T) { if (!p.cups) p.cups = rand(rnd); if (G.tie === 1 || p.used.length >= 7) p.used = []; G.hand[p.id] = { i: null, z: null }; } return true;
    },
    leave: {
      put(G) { for (const id of E.inRound(G)) if (!G.players[id].cups) G.players[id].cups = BASE.slice(); },
      cup(G, rnd) { const n = [0, 0, 0, 0]; for (const id of E.inRound(G)) { const p = G.players[id], h = G.hand[id]; if (h.i == null) { const f = free(p); h.i = f[Math.floor(rnd() * f.length)]; } h.first = h.i; n[CUP[h.i]]++; } G.res = { n }; },
      look(G) { settle(G); }
    },
    did: (G, h, p) => G.phase === 'put' ? !!p.cups : G.phase === 'cup' ? h.i != null : h.z != null,
    act(G, p, h, m) {
      if (G.phase === 'put' && m.k === 'put' && ok(m.a)) { p.cups = m.a.slice(); return true; }
      if (G.phase === 'cup' && m.k === 'cup' && free(p).includes(m.a)) { h.i = m.a; return true; }
      if (G.phase === 'look' && m.k === 'cup' && free(p).includes(m.a)) { h.i = m.a; h.z = m.a === h.first ? 0 : 1; return true; } return false;
    },
    bot(G, p, h, rnd) { if (G.phase === 'put') p.cups = rand(rnd); else if (G.phase === 'cup') { const f = free(p); h.i = f[Math.floor(rnd() * f.length)]; } else { h.z = 0; const f = free(p).filter(i => i !== h.i); if (f.length && rnd() < .3) { h.i = f[Math.floor(rnd() * f.length)]; h.z = 1; } } },
    api: { CUP, ok, seats, awards: G => { const b = E.list(G), l = b.filter(p => p.best != null).sort((x, y) => x.best - y.best)[0], c = b.filter(p => p.cups).sort((x, y) => y.cups[3] - x.cups[3])[0], w = b.slice().sort((x, y) => y.sw - x.sw)[0]; return [['가장 작은 숫자로 이긴 사람', l ? l.name : '없음', l ? `숫자 ${l.best}` : ''], ['통을 가장 많이 바꾼 사람', w && w.sw ? w.name : '없음', w && w.sw ? `${w.sw}번 바꿈` : ''], ['하얀 통에 가장 큰 숫자를 담은 사람', c ? c.name : '없음', c ? `숫자 ${c.cups[3]}` : '']]; } }
  });
  function settle(G) {
    const ids = E.inRound(G), k = seats(G), v = {}; for (const id of ids) { const p = G.players[id], h = G.hand[id]; p.used.push(h.i); if (h.i !== h.first) p.sw++; v[id] = p.cups[h.i]; }
    const c = Object.values(v).sort((a, b) => b - a)[Math.min(k, ids.length) - 1], who = {}; for (const id of ids) { const p = G.players[id], w = v[id] >= c; if (w) { if (G.tie) p.tb++; else p.coins++; if (p.best == null || v[id] < p.best) p.best = v[id]; } who[id] = { v: v[id], c: CUP[G.hand[id].i], w, sw: G.hand[id].i !== G.hand[id].first }; }
    Object.assign(G.res, { who, cut: c, k, win: ids.filter(id => who[id].w) });
  }
  root.Engine = E; if (typeof document === 'undefined') return;

  /* 한 통을 바꾸면 순서가 어긋나지 않게 옆 통도 함께 맞춘다 */
  const set = (a, i, d) => { a[i] = Math.max(0, Math.min(9, a[i] + d)); for (let k = i + 1; k < 7; k++) if (a[k] < a[k - 1]) a[k] = a[k - 1]; for (let k = i - 1; k >= 0; k--) if (a[k] > a[k + 1]) a[k] = a[k + 1]; };
  const { btn } = D, cup = (c, v, x) => `<span class="cup c${c} ${x || ''}">${v == null ? '' : `<b>${v}</b>`}</span>`, rowc = (vals, x) => `<div class="cups cupb">${CUP.map((c, i) => cup(c, vals ? vals[i] : null, x && x[i])).join('')}</div>`;
  /* 색깔별로 통을 쌓아 보여 준다 */
  const fitw = m => { for (let c = 3; c < 12; c++) { const w = Math.min(76, (252 - 6 * (c - 1)) / c); if (Math.ceil(m / c) * (w * 4 / 3 + 6) <= 330) return Math.floor(w); } return 20; };
  const stacks = (n, f) => `<div class="stks">${n.map((k, c) => `<div><div class="pile" style="--w:${fitw(Math.max(...n))}px">${range(k, i => f ? f(c, i) : cup(c, null)).join('')}</div><b>${k}</b><span>${CN[c]}</span></div>`).join('')}</div>`;
  const pickc = s => `<div class="cups pickc">${CUP.map((c, i) => `<button class="${s.i === i ? 'on' : s.used.includes(i) ? 'gone' : ''}" data-a="cup" data-v="${i}"${s.used.includes(i) ? ' disabled' : ''}>${cup(c, s.cups[i])}</button>`).join('')}</div>`;
  const demo = (h, c) => D.tv(`<div class="tvc">${h}</div>`, 'brf ' + (c || ''));
  const plate = (n, k) => `<div class="plq2 wide"><span>${n}명 가운데</span><b>${k}명</b><span>이 이김</span></div>`, named = (G, T) => E.inRound(G).map(T.nm).join(', ');
  root.GAME = {
    key: 'dc-gradation', title: '그라데이션', unit: '승', podium: D.pic('table'), hero: D.pic('gradation'), vp: 'gradation-', maxr: 7, ask: ['큰 숫자를 언제 썼나요?', '다른 사람이 어떤 색을 냈는지가 도움이 되었는지 이야기해 보세요.'], real: '숫자를 다시 담고, 0승에서 시작합니다.',
    rules: [['통 일곱 개', '왼쪽부터 검정, 진회색, 연회색, 하양, 연회색, 진회색, 검정입니다. 통마다 0부터 9까지의 숫자를 하나씩 담습니다. 오른쪽 통의 숫자는 왼쪽 통보다 작으면 안 됩니다. 일곱 숫자의 합은 30까지입니다. 같은 숫자는 두 번까지 씁니다.'], ['내기', '라운드마다 통 하나를 냅니다. 앞 화면에는 색만 나옵니다. 색을 본 뒤에 다른 통으로 바꿀 수 있습니다. 한 번 쓴 통은 다시 쓸 수 없습니다.'], ['1승 얻기', '큰 숫자를 낸 사람부터 차례로 이깁니다. 몇 명까지 이기는지는 앞 화면에 나옵니다. 숫자가 같으면 함께 이깁니다.'], ['우승', '일곱 라운드 동안 가장 많이 이긴 사람이 우승합니다. 1위가 여러 명이면 그 사람들끼리만 다시 겨루어 한 명을 가립니다.']],
    times: [['put', '담는 시간', 15], ['cup', '통을 고르는 시간'], ['look', '색을 보고 바꾸는 시간']], auto: '이기는 사람의 수가', size: n => `한 라운드에 ${D.third(n)}명이 이김`, fine: '통이 일곱 개라 라운드는 일곱 번까지입니다.',
    brief: G => { const n = G && E.active(G).length >= 4 ? E.active(G).length : 24; return [
      { say: '통이 일곱 개 있습니다. 양쪽 끝은 검정이고, 가운데로 갈수록 하얗게 됩니다.', v: 'b0', veil: 'none', html: demo(rowc()) },
      { say: '통마다 숫자를 하나씩 담습니다. 오른쪽 통의 숫자는 왼쪽 통보다 작으면 안 됩니다. 일곱 숫자를 모두 더해 30을 넘어도 안 됩니다.', v: 'b1', veil: 'none', html: demo(`${rowc([0, 1, 3, 4, 6, 7, 9])}<div class="plq2"><span>합</span><b>30</b></div>`) },
      { say: '라운드마다 통 하나를 냅니다. 앞 화면에는 색만 나오고, 숫자는 나오지 않습니다.', v: 'b2', veil: 'none', html: demo(stacks([4, 2, 5, 1])) },
      { say: '모두의 색을 본 뒤, 내 통을 다른 통으로 바꿀 수 있습니다. 바꾸었는지는 아무도 모릅니다.', v: 'b3', veil: 'none', html: demo(`<div class="swp">${cup(0, 1, 'big')}<span>바꾸기</span>${cup(1, 7, 'big')}</div>`) },
      { say: '큰 숫자를 낸 사람부터 차례로 이깁니다. 몇 명까지 이기는지는, 앞 화면에 나옵니다. 이기면 1승을 얻습니다.', v: 'b4', veil: 'none', html: demo(`<div class="winrow">${[9, 8, 6, 5, 3, 1].map((v, i) => cup([0, 1, 2, 3, 1, 0][i], v, i < 2 ? 'wn' : 'ls')).join('')}</div>${plate(n, D.third(n))}`) },
      { say: '일곱 라운드 동안 가장 많이 이긴 사람이 우승합니다. 1위가 여러 명이면, 그 사람들끼리만 다시 겨루어 한 명을 가립니다.', v: 'b7', veil: 'none', html: demo('<div class="hs3"><div class="plq2 on"><span>김하늘</span><b>5승</b></div><div class="plq2 on"><span>이도윤</span><b>5승</b></div><div class="plq2"><span>박서준</span><b>4승</b></div></div><p class="big">김하늘과 이도윤만 다시 겨룹니다</p>') },
      { say: '누군가 검정 통을 냈습니다. 그 통의 숫자는 클까요?', v: 'b5', ask: ['틀림없이 크다', '알 수 없다'], ok: 1, veil: 'none', html: demo(`<div class="onec">${cup(0, '?', 'big')}</div>`) },
      { say: '알 수 없습니다. 검정 통은 두 개입니다. 맨 왼쪽에는 가장 작은 숫자가, 맨 오른쪽에는 가장 큰 숫자가 들어 있습니다.', v: 'b6', recap: true, img: D.pic('gradation') }
    ]; },
    dur: G => G.phase === 'tie' ? 6000 : 11000, loud: ['tie'],
    tv: {
      tie(G, ms, T) { D.scene(T, 'tie', `<div class="tvc"><div class="duelt"><span>${G.tie > 1 ? '아직 동점입니다' : `1위가 ${E.inRound(G).length}명입니다`}</span><h1>${named(G, T)}</h1><p>가장 큰 숫자를 낸 사람만 남습니다. 한 명이 남을 때까지 겨룹니다.</p></div></div>`, '', 'win'); },
      put(G, ms, T) { D.scene(T, 'put', D.hd('통마다 숫자를 담으세요', '오른쪽으로 갈수록 같거나 큰 숫자를 담습니다') + `<div class="tvc">${rowc()}<p class="big">일곱 숫자의 합은 30까지, 같은 숫자는 두 번까지입니다</p></div>`); },
      cup(G, ms, T) { D.scene(T, 'cup', D.hd(G.tie ? '동점자 재대결: 통을 하나 고르세요' : '이번에 낼 통을 하나 고르세요', '색은 곧 모두에게 보입니다. 숫자는 보이지 않습니다') + '<div class="tvw" id="wl"></div>'); K.morph(T.$('#wl'), D.wall(E.inRound(G).map(id => ({ k: id, c: G.hand[id].i != null ? 'dn' : '', h: `<b>${T.nm(id)}</b><span>${G.hand[id].i != null ? '골랐습니다' : '고르는 중'}</span>` })))); },
      look(G, ms, T) { const ids = E.inRound(G); D.scene(T, 'look', D.hd('색을 보고, 바꿀지 정하세요', G.tie ? '가장 큰 숫자를 낸 사람만 남습니다' : `${ids.length}명 가운데 큰 숫자를 낸 ${seats(G)}명이 1승을 얻습니다`) + `<div class="tvc">${G.tie ? `<div class="whos" style="--c:${Math.min(ids.length, ids.length > 8 ? Math.ceil(ids.length / 2) : 8)};--w:${ids.length > 8 ? 96 : ids.length > 5 ? 116 : 150}px">${ids.map(id => `<div class="who1">${cup(CUP[G.hand[id].first], null, 'big')}<b>${T.nm(id)}</b></div>`).join('')}</div>` : stacks(G.res.n)}</div>`, '', 'open'); },
      open(G, ms, T) {
        const R = G.res, ids = E.inRound(G).slice().sort((a, b) => R.who[b].v - R.who[a].v), late = ms > 3200, m = R.win.length; D.scene(T, 'open', '<div class="tvh"><h1 id="oh">숫자를 공개합니다</h1><p id="op"></p></div><div class="tvw" id="wl"></div>', '', 'open');
        K.morph(T.$('#wl'), D.wall(ids.map((id, i) => { const w = R.who[id]; return { k: id, d: i * 25, c: late ? w.w ? 'win' : 'lose' : '', h: `<div class="gr">${cup(w.c, w.v)}<div><b>${T.nm(id)}</b><span>${late ? w.w ? G.tie ? '남았습니다' : '1승' : '' : w.sw ? '바꾸었습니다' : ''}</span></div></div>` }; })));
        if (late) T.once('w', () => { T.$('#oh').textContent = G.tie ? m > 1 ? '아직 동점입니다' : '승부가 났습니다' : `숫자 ${R.cut} 이상이 이겼습니다`; T.$('#op').textContent = G.tie ? m > 1 ? `${m}명이 다시 겨룹니다` : `${T.nm(R.win[0])}, 최후의 승자` : `${m}명이 1승씩 얻었습니다`; T.S.play(G.tie && m === 1 ? 'win' : 'good'); });
      }
    },
    mine(G, p, h, s) { Object.assign(s, { cups: p.cups, used: p.used, i: h.i, z: h.z, f: h.first, tie: G.tie, k: [seats(G), E.inRound(G).length] }); if (G.phase === 'open') s.r = Object.assign({ cut: G.res.cut, m: G.res.win.length }, G.res.who[p.id]); if (G.phase === 'look') s.n = G.res.n; },
    out: G => G.tie ? ['동점자 재대결', '1위를 가리고 있습니다. 앞 화면을 보세요.'] : null,
    stu: {
      tie(s, U) { D.panel(U, 't', '<h1>재대결에 나갑니다</h1><p class="hint">1위가 여러 명입니다. 가장 큰 숫자를 낸 사람만 남습니다. 통 일곱 개를 모두 다시 쓸 수 있습니다.</p>'); },
      put(s, U) {
        const L = U.L.v; L.a = L.a || BASE.slice(); if (s.cups && !L.re) return D.panel(U, 'p', `<h1>담았습니다</h1>${rowc(s.cups)}${btn('re', '', '다시 담기', 'thin')}`); const t = sum(L.a), good = ok(L.a);
        D.panel(U, 'p', `<h1>숫자를 담으세요</h1><p class="target">합 <b class="${t > 30 ? 'over' : ''}">${t}</b> / 30</p><div class="fill">${CUP.map((c, i) => `<div>${btn('up', i, '+', 'sq', L.a[i] >= 9)}${cup(c, L.a[i])}${btn('dn', i, '−', 'sq', L.a[i] <= 0)}</div>`).join('')}</div>${btn('mixc', '', '아무렇게나 담기', 'thin')}${btn('put', '', good ? '이대로 담기' : t > 30 ? '합이 30을 넘습니다' : '같은 숫자는 두 번까지입니다', 'go', !good)}`);
      },
      cup(s, U) { D.panel(U, 'c', `${s.tie ? '<div class="nbar"><span>동점자 재대결</span></div>' : ''}<h1>${s.i == null ? '어떤 통을 낼까요?' : '이 통을 골랐습니다'}</h1>${pickc(s)}<p class="hint">${s.i == null ? '한 번 쓴 통은 다시 쓸 수 없습니다.' : '시간이 끝나기 전에는 바꿀 수 있습니다.'}</p>`); },
      look(s, U) { D.panel(U, 'b', `<h1>${s.z == null ? '이대로 낼까요?' : s.z ? '다른 통으로 바꾸었습니다' : '그대로 냅니다'}</h1><p class="target">${s.tie ? '가장 큰 숫자를 낸 사람만 남습니다' : `${s.k[1]}명 가운데 큰 숫자 <b>${s.k[0]}</b>명이 이깁니다`}</p><p class="hint">${s.n.map((k, c) => k ? `${CN[c]} ${k}개` : '').filter(Boolean).join(', ')}</p>${pickc(s)}${btn('cup', s.f, '그대로 내기', 'go' + (s.z === 0 ? ' on' : ''))}<p class="hint">다른 통을 누르면 바뀝니다. 바꾼 색은 아무에게도 보이지 않습니다.</p>`); },
      open(s, U, ms) { if (ms < 3400) return D.panel(U, 'w', '<h1>앞 화면을 보세요</h1>'); const r = s.r, t = s.tie ? r.w ? r.m > 1 ? ['남았습니다', '아직 동점입니다. 다시 겨룹니다'] : ['최후의 승자', '재대결에서 이겼습니다'] : ['졌습니다', '더 큰 숫자가 있었습니다'] : r.w ? ['이겼습니다', '1승을 얻었습니다'] : ['졌습니다', '더 큰 숫자를 낸 사람이 많았습니다']; if (D.panel(U, 'r', `<div class="got ${r.w ? 'up' : 'dn'}"><strong>${s.tie ? (r.w ? '승' : '패') : r.w ? '+1승' : '0승'}</strong><h1>${t[0]}</h1><p>${t[1]}</p><p>내 숫자 ${r.v}, 이긴 숫자 ${r.cut} 이상</p></div>`)) U.S.play(r.w ? 'good' : 'bad'); }
    },
    acts: U => ({
      up: v => { set(U.L.v.a, +v, 1); U.redraw(); }, dn: v => { set(U.L.v.a, +v, -1); U.redraw(); }, mixc: () => { U.L.v.a = rand(Math.random); U.redraw(); }, put: () => { U.L.v.re = 0; U.send({ k: 'put', a: U.L.v.a }); }, re: () => { U.L.v.re = 1; U.L.v.a = U.s().cups.slice(); U.redraw(); }, cup: v => U.send({ k: 'cup', a: +v })
    }),
    mineEnd: (G, p) => [ ['내가 담은 숫자', (p.cups || []).join(' ')]]
  };
})(typeof window !== 'undefined' ? window : globalThis);
