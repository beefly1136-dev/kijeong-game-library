/* 만국기, 반 전체용. 앞 화면에 국기 열 개가 스쳐 지나가고, 기기에서 본 것 다섯 개를 고른다.
   한 개 맞힐 때마다 3코인, 다섯 개를 모두 맞히면 5코인을 더. 같은 순서로 세 번 보여 준다. 라운드가 갈수록 조금씩만 빨라진다(한 개에 1초에서 0.8초). 마지막 라운드는 두 배다. */
(function (root) {
  'use strict';
  const PER = 3, ALL = 5, pace = G => G.practice ? 1000 : [1000, 950, 900, 850, 800][Math.min(4, G.round - 1)], REP = 3, X0 = 1500;
  const E = Base.engine({
    MIN: 4, START: 0, FLOW: ['show', 'pick', 'open'], TIMES: { pick: 45 }, SET: { rounds: 5, level: 1 }, fresh: () => ({ hit: 0, all: 0, miss: 0 }),
    begin(G) { G.used = []; }, open(G, rnd, ids) { const lv = Math.max(0, Math.min(2, (G.practice ? 0 : [0, 0, 1, 1, 2][Math.min(4, G.round - 1)]) + G.set.level - 1)); if (G.used.length > 60) G.used = G.used.slice(-30); G.q = Flags.round(lv, rnd, G.used); G.used.push(...G.q.show); for (const id of ids) G.hand[id] = { a: null }; },
    leave: { pick(G) { const k = G.last ? 2 : 1, who = {}, n = {}; for (const id of E.inRound(G)) { const p = G.players[id], a = G.hand[id].a || [], hit = a.filter(x => G.q.ans.includes(x)); hit.forEach(x => { n[x] = (n[x] || 0) + 1; }); p.hit += hit.length; p.miss += a.length - hit.length; if (hit.length === 5) p.all++; who[id] = { n: hit.length, d: E.pay(G, p, (hit.length * PER + (hit.length === 5 ? ALL : 0)) * k) }; } G.res = { who, n }; } },
    did: (G, h) => h.a != null, act(G, p, h, m) { if (G.phase !== 'pick' || m.k !== 'pick' || h.a || !Array.isArray(m.a) || !m.a.length || m.a.length > 5 || new Set(m.a).size !== m.a.length || !m.a.every(x => G.q.grid.includes(x))) return false; h.a = m.a.slice(); return true; },
    bot(G, p, h, rnd) { const a = G.q.ans.filter(() => rnd() < .68), r = Base.mix(G.q.grid.filter(x => !G.q.ans.includes(x)), rnd); while (a.length < 5) a.push(r.pop()); h.a = a; },
    api: { awards: G => { const b = E.list(G), by = k => b.slice().sort((x, y) => y[k] - x[k])[0], f = (t, k, s) => { const p = by(k); return [t, p && p[k] ? p.name : '없음', p && p[k] ? s(p[k]) : '']; }; return [f('기억의 왕', 'hit', x => `국기 ${x}개`), f('완벽한 라운드', 'all', x => `다섯 개 모두 ${x}번`), f('닮은 국기에 속은 사람', 'miss', x => `${x}번`)]; } }
  });
  root.Engine = E; if (typeof document === 'undefined') return;
  const F = (i, c) => `<div class="fl ${c || ''}">${Flags.svg(i)}</div>`, grid = (G, end) => `<div class="fgrid">${G.q.grid.map(i => `<div class="${end ? G.q.ans.includes(i) ? 'ok' : 'dim' : ''}">${Flags.svg(i)}${end && G.q.ans.includes(i) ? `<small>${Flags.list[i].name}<b>${G.res.n[i] || 0}명</b></small>` : ''}</div>`).join('')}</div>`;
  const byName = n => Flags.list.findIndex(f => f.name === n), S0 = ['대한민국', '프랑스', '일본', '독일', '이탈리아', '스웨덴', '캐나다', '그리스', '스위스', '미국'].map(byName).filter(i => i >= 0), demo = h => ({ veil: 'none', html: D.tv(`<div class="tvc">${h}</div>`, 'brf') });
  root.GAME = {
    key: 'dc-flags', title: '만국기', podium: D.pic('table'), hero: D.pic('flags'), vp: 'flags-', ask: ['국기를 어떻게 외웠나요?', '색으로 외운 사람과 나라 이름으로 외운 사람을 견주어 보세요.'], real: '연습 점수는 지웁니다.',
    rules: [['보기', '앞 화면에 국기 열 개가 지나갑니다. 같은 순서로 세 번 나옵니다.'], ['고르기', '기기에 나온 국기 스물다섯 개 가운데 본 것은 다섯 개입니다. 그것을 고릅니다.'], ['코인', '하나 맞힐 때마다 3코인입니다. 다섯 개를 모두 맞히면 5코인을 더 얻습니다.'], ['빠르기', '라운드가 갈수록 국기가 조금씩 빨리 지나갑니다. 마지막 라운드는 코인이 두 배입니다.']],
    times: [['pick', '고르는 시간']], auto: '보기의 난이도가', size: () => '모두가 같은 국기를 봄', level: ['난이도', ['쉽게', '보통', '어렵게']],
    brief: () => [
      { say: '국기가 눈앞을 스쳐 지나갑니다. 기억할 수 있는 만큼 기억하세요.', v: 'b0', img: D.pic('flags') },
      Object.assign(demo('<div id="fx" class="fbig"></div>'), { say: '앞 화면에 국기 열 개가 지나갑니다. 같은 순서로 세 번 나옵니다.', v: 'b1', go(T, on) { let k = 0; const f = () => { const e = T.$('#fx'); if (!on() || !e) return; e.innerHTML = F(S0[k++ % S0.length], 'in'); T.S.play('tick'); setTimeout(f, 900); }; f(); } }),
      Object.assign(demo(`<div class="fgrid sm5">${S0.slice(0, 10).map((i, k) => `<div class="${[1, 4, 7].includes(k) ? 'ok' : ''}">${Flags.svg(i)}</div>`).join('')}</div>`), { say: '기기에 국기 스물다섯 개가 나옵니다. 그 가운데 방금 본 것은 다섯 개입니다. 그것을 고르세요.', v: 'b2' }),
      Object.assign(demo('<div class="hs3"><div class="plq2"><span>한 개</span><b>3</b></div><div class="plq2"><span>세 개</span><b>9</b></div><div class="plq2"><span>다섯 개</span><b>20</b></div></div>'), { say: '하나 맞힐 때마다 3코인. 다섯 개를 모두 맞히면 20코인입니다.', v: 'b3' }),
      Object.assign(demo(`<div class="pair">${F(byName('이탈리아'))}${F(byName('프랑스'))}</div>`), { say: '세로 줄이 세 개인 국기입니다. 어느 쪽이 이탈리아 국기일까요?', v: 'b4', ask: ['왼쪽', '오른쪽'], ok: 0 }),
      { say: '왼쪽입니다. 닮은 국기가 많습니다. 색의 순서까지 보아야 합니다.', v: 'b5', recap: true, img: D.pic('flags') }
    ],
    dur: G => G.phase === 'show' ? X0 + pace(G) * 10 * REP + 400 : 14000,
    tv: {
      show(G, ms, T) { D.scene(T, 'show', '<div class="fbig" id="fx"><h1>잘 보세요</h1></div><div class="dots" id="ds"></div>', '', 'beat'); const k = Math.floor((ms - X0) / pace(G)); if (k < 0 || k >= 10 * REP) return; T.once('k' + k, () => { T.$('#fx').innerHTML = F(G.q.show[k % 10], 'in'); T.$('#ds').innerHTML = D.range(10, i => `<i class="${i <= k % 10 ? 'on' : ''}"></i>`).join('') + `<span>${['첫', '두', '세'][k / 10 | 0]} 번째</span>`; T.S.play('tick'); }); },
      pick(G, ms, T) { D.scene(T, 'pick', D.hd('본 국기를 다섯 개 고르세요', '한 번 내면 바꿀 수 없습니다') + '<div class="tvw" id="wl"></div>'); K.morph(T.$('#wl'), D.wall(E.inRound(G).map(id => ({ k: id, c: G.hand[id].a ? 'dn' : '', h: `<b>${T.nm(id)}</b><span>${G.hand[id].a ? '골랐습니다' : '고르는 중'}</span>` })))); },
      open(G, ms, T) { const f = ms > 6500; if (!f) D.scene(T, 'open', D.hd('본 국기는 이 다섯입니다') + `<div class="tvc">${grid(G, true)}</div>`, '', 'open'); else D.scene(T, 'top', D.hd('많이 맞힌 사람') + `<div class="tvc">${D.tops(T, G, id => G.res.who[id].d, id => `${G.res.who[id].n}개`)}</div>`, '', 'good'); }
    },
    mine(G, p, h, s) { s.grid = G.phase === 'show' ? null : G.q.grid; s.a = h.a; if (G.phase === 'open') { s.ans = G.q.ans; s.r = G.res.who[p.id]; } },
    stu: {
      show(s, U) { D.panel(U, 's', '<h1>앞 화면을 보세요</h1><p class="hint">국기 열 개가 세 번 지나갑니다</p>'); },
      pick(s, U) { if (s.a) return D.panel(U, 'd', '<h1>골랐습니다</h1><p class="hint">정답은 앞 화면에 나옵니다</p>'); D.board(U, 'p', s, DP.G.flags, { st: 'pick', grid: s.grid, ans: null, pick: null }); },
      open(s, U) { const g = `<div class="flags">${s.grid.map(i => `<button disabled class="${s.ans.includes(i) ? 'ok' : (s.a || []).includes(i) ? 'no' : 'dim'}${(s.a || []).includes(i) ? ' on' : ''}">${Flags.svg(i)}</button>`).join('')}</div>`; if (D.panel(U, 'r', `<div class="got ${s.r.d ? 'up' : ''} smg"><strong>${D.sg(s.r.d)}</strong><h1>${s.r.n}개 맞혔습니다</h1></div>${g}`, 'dp-flags')) U.S.play(s.r.n > 2 ? 'good' : 'coin'); }
    },
    answer(a, U) { U.send({ k: 'pick', a }); }, mineEnd: (G, p) => [['맞힌 국기', p.hit + '개'], ['모두 맞힌 라운드', p.all + '번']]
  };
})(typeof window !== 'undefined' ? window : globalThis);
