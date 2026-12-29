/* 히든워드, 반 전체용. 숨은 낱말 하나를 반 전체가 함께 좁혀 간다.
   네 번 적는다. 적을 때마다 숨은 낱말과 얼마나 가까운지가 숫자로 나온다. 가장 가까운 낱말들은 앞 화면에 공개되어 모두의 힌트가 된다.
   몇 번째에 맞히느냐에 따라 12, 9, 7, 5코인. 못 맞혀도 그번에 가장 가까운 세 사람은 2코인을 얻는다.
   마지막까지 못 맞히면 가장 가까웠던 낱말의 숫자에 따라 조금 얻는다. 낱말 자료는 진행 화면에만 있다. */
(function (root) {
  'use strict';
  const { range } = D, ORD = ['첫', '두', '세', '네'], PTS = [12, 9, 7, 5], NEAR = 2, tryOf = f => +f[1], FL = range(4, i => ['w' + (i + 1), 'v' + (i + 1)]).flat().concat('end'), T0 = {};
  FL.forEach(f => { if (f[0] === 'w') T0[f] = 45; });
  const norm = a => String(a || '').normalize('NFC').replace(/\s+/g, '').slice(0, 12);
  const consol = s => s >= 80 ? 3 : s >= 65 ? 2 : s >= 50 ? 1 : 0;
  function view(k) { return G => { const x2 = G.last ? 2 : 1, r = G.res = { k, hit: [], near: [], top: [], who: {} }, a = []; for (const id of E.inRound(G)) { const h = G.hand[id], t = h.t[k - 1], p = G.players[id]; r.who[id] = { d: 0 }; if (!t) continue; if (t[1] === 100) { h.ok = k; p.ok++; if (k === 1) p.one++; r.hit.push(id); r.who[id].d = E.pay(G, p, PTS[k - 1] * x2); } else a.push([id, t[1], t[0]]); } a.sort((x, y) => y[1] - x[1]); const c = a.length ? a[Math.min(2, a.length - 1)][1] : 999; for (const [id, s] of a) if (s >= c && s >= 40 && r.near.length < 6) { r.near.push(id); G.players[id].near++; r.who[id].d = E.pay(G, G.players[id], NEAR * x2); } for (const [id, s, w] of a) if (!G.words.some(x => x[0] === w)) G.words.push([w, s, id, k]); G.words.sort((x, y) => y[1] - x[1]); }; }
  const E = Base.engine({
    MIN: 4, START: 0, FLOW: FL, TIMES: T0, SET: { rounds: 3 }, fresh: () => ({ ok: 0, one: 0, near: 0 }), begin(G) { G.old = []; },
    skip: (G, f) => f[0] === 'w' && f !== 'w1' && live(G).length === 0 || f[0] === 'v' && (!G.res || G.res.k !== tryOf(f)),
    open(G, rnd, ids) { G.word = Words.pick(rnd, G.old); G.old.push(G.word); const n = Words.near(G.word, 70); G.words = [n[55 + Math.floor(rnd() * 14)], n[30 + Math.floor(rnd() * 12)]].map(w => [w, Words.sim(G.word, w), null, 0]).sort((a, b) => b[1] - a[1]); for (const id of ids) G.hand[id] = { t: [], ok: 0, err: 0 }; },
    leave: Object.assign({}, ...range(4, i => ({ ['w' + (i + 1)]: view(i + 1) })), { v4: G => { const x2 = G.last ? 2 : 1; G.res = Object.assign(G.res, { end: {} }); for (const id of E.inRound(G)) { const h = G.hand[id]; if (h.ok) continue; const b = Math.max(0, ...h.t.filter(Boolean).map(t => t[1])); G.res.end[id] = E.pay(G, G.players[id], consol(b) * x2); } } }),
    did: (G, h) => !!h.ok || !!h.t[tryOf(G.phase) - 1],
    act(G, p, h, m) { if (G.phase[0] !== 'w' || m.k !== 'say' || h.ok) return false; const i = tryOf(G.phase) - 1, w = norm(m.a); if (h.t[i] || !w) return false; if (!Words.noun(w)) { h.err++; h.ew = w; h.et = 2; return true; } if (Words.sim(G.word, w) == null) { h.err++; h.ew = w; h.et = 0; return true; } if (h.t.some(t => t && t[0] === w) || G.words.some(x => x[0] === w)) { h.err++; h.ew = w; h.et = 1; return true; } h.t[i] = [w, w === G.word ? 100 : Math.min(99, Words.sim(G.word, w))]; h.ew = ''; return true; },
    bot(G, p, h, rnd) { const i = tryOf(G.phase), n = Words.near(G.word, 60); h.t[i - 1] = rnd() < [.02, .08, .16, .24][i - 1] ? [G.word, 100] : (w => [w, Words.sim(G.word, w)])(n[Math.floor((.15 + rnd() * .85) * (60 - i * 9))]); },
    api: { awards: G => { const b = E.list(G), by = k => b.slice().sort((x, y) => y[k] - x[k])[0], f = (t, k, s) => { const p = by(k); return [t, p && p[k] ? p.name : '없음', p && p[k] ? s(p[k]) : '']; }; return [f('낱말을 읽는 사람', 'ok', x => `${x}번 맞힘`), f('단번에 맞힌 사람', 'one', x => `${x}번`), f('가장 가까이 간 사람', 'near', x => `${x}번 가까웠음`)]; } }
  });
  const live = G => E.inRound(G).filter(id => !G.hand[id].ok);
  root.Engine = E; if (typeof document === 'undefined') return;
  const { esc, btn } = D, bars = (a, T, n, c) => `<ul class="sims ${c || ''}">${a.slice(0, n).map(([w, s, id]) => `<li data-k="${esc(w)}"><span>${esc(w)}</span><i style="--p:${s}%"></i><b>${s}</b>${T ? `<em>${id ? T.nm(id) : '힌트'}</em>` : ''}</li>`).join('')}</ul>`, env = (t, c) => `<div class="envp ${c || ''}"><b>${t}</b></div>`;
  const demo = h => ({ veil: 'none', html: D.tv(`<div class="tvc">${h}</div>`, 'brf') }), fake = [['호수', 78], ['파도', 91], ['여름', 55], ['책상', 21]].sort((a, b) => b[1] - a[1]), nmT = { nm: x => x };
  const tvw = k => (G, ms, T) => { D.scene(T, 'w' + k, `<div class="tvh"><h1>${ORD[k - 1]} 번째 낱말을 적으세요</h1><p>맞히면 ${PTS[k - 1] * (G.last ? 2 : 1)}코인</p></div><div class="wdt">${env('?')}<div id="bs"></div></div>`, '', 'open'); K.morph(T.$('#bs'), bars(G.words, T, 8)); };
  const tvv = k => (G, ms, T) => { const r = G.res; if (D.scene(T, 'v' + k, `<div class="tvh"><h1>${r.hit.length ? `${r.hit.length}명이 맞혔습니다` : '아직 아무도 맞히지 못했습니다'}</h1><p>${r.hit.length ? esc(r.hit.slice(0, 8).map(id => G.players[id] ? G.players[id].name : '').join(', ')) + (r.hit.length > 8 ? ' 외' : '') : '가까운 낱말이 공개됩니다'}</p></div><div class="wdt">${env('?')}<div id="bs"></div></div>`, '', r.hit.length ? 'good' : 'key')) K.morph(T.$('#bs'), bars(G.words, T, 8)); };
  const stw = (s, U) => {
    const L = U.L.v, my = s.t.filter(Boolean).sort((a, b) => b[1] - a[1]), list = my.length ? `<h2>내가 적은 낱말</h2>${bars(my, null, 6)}` : ''; if (s.ok) return D.panel(U, 'ok', `<div class="got up"><strong>정답</strong><h1>${esc(s.t[s.ok - 1][0])}</h1><p>아무에게도 말하지 마세요</p></div>`); if (s.t[s.k - 1]) return D.panel(U, 'dn', `<h1>적었습니다</h1>${list}`);
    const f = D.panel(U, 'in', `<h1>숨은 낱말은 무엇일까요?</h1><form class="wf"><input name="w" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="10" placeholder="명사 하나"><button class="go">내기</button></form><p class="lockm" role="alert">${s.ew ? s.et === 2 ? `명사만 쓸 수 있습니다. '${esc(s.ew)}'은(는) 명사가 아닙니다` : s.et ? `'${esc(s.ew)}'은(는) 이미 나온 낱말입니다` : `'${esc(s.ew)}'은(는) 지금 잴 수 없습니다. 다른 말로 적어 보세요` : ''}</p>${list}`); const F = U.$('#pm form'); if (f) { F.onsubmit = e => { e.preventDefault(); const w = F.w.value.trim(); if (w) { U.S.play('tap'); U.send({ k: 'say', a: w }); F.w.select(); } }; } if (L.e !== s.err) { if (L.e != null || s.err) U.S.play('bad'); L.e = s.err; }
  };
  const stv = k => (s, U) => { const t = s.t[k - 1], r = s.r; if (s.ok && s.ok < k) return D.panel(U, 'f', '<h1>이미 맞혔습니다</h1><p class="hint">다른 사람들이 찾고 있습니다</p>'); if (D.panel(U, 'v', t ? `<div class="got ${r.d ? 'up' : ''}"><strong>${t[1] === 100 ? '정답' : t[1]}</strong><h1>${esc(t[0])}</h1><p>${t[1] === 100 ? `${D.sg(r.d)}코인` : r.d ? `가장 가까운 편입니다. ${D.sg(r.d)}코인` : t[1] >= 65 ? '아주 가깝습니다' : t[1] >= 45 ? '조금 가깝습니다' : '멀리 있습니다'}</p></div>` : '<h1>적지 못했습니다</h1><p class="hint">앞 화면의 낱말을 힌트로 삼으세요</p>')) U.S.play(t && t[1] === 100 ? 'good' : r.d ? 'coin' : 'tick'); };
  root.GAME = {
    /* 모르는 말이면 진행 화면의 AI가 먼저 읽는다 */
    pre: (G, m) => m.k === 'say' && G.phase[0] === 'w' && root.WordAI ? WordAI.learn([norm(m.a), G.word]) : null, status: () => root.WordAI ? WordAI.text() : '', link: () => root.WordAI ? ` <button data-wai="1">${WordAI.linked() ? '제미나이 설정' : '제미나이 연결'}</button>` : '', load: f => { if (root.WordAI) { WordAI.on = f; WordAI.load(); } },
    key: 'dc-word', title: '히든워드', podium: D.pic('table'), hero: D.pic('word'), vp: 'word-', maxr: 8, ask: ['어떤 낱말이 가장 큰 힌트였나요?', '낱말의 숫자를 보고 뜻을 어떻게 좁혀 갔는지 이야기해 보세요.'], real: '새로운 낱말로 다시 시작합니다.',
    rules: [['적기', '숨은 낱말을 짐작해 한 번에 하나씩 적습니다. 한 라운드에 네 번 적습니다. 명사만 쓸 수 있고, 고유명사도 됩니다.'], ['숫자', '적은 낱말이 숨은 낱말과 얼마나 가까운지 AI가 숫자로 알려 줍니다. 가까울수록 숫자가 크고, 100이면 정답입니다.'], ['공개', '가까운 낱말은 앞 화면에 공개되어 모두에게 힌트가 됩니다. 정답은 공개되지 않습니다.'], ['코인', '첫 번째에 맞히면 12코인, 두 번째는 9코인, 세 번째는 7코인, 네 번째는 5코인입니다. 맞히지 못해도 가장 가까운 세 사람은 2코인을 얻습니다.']],
    times: range(4, i => ['w' + (i + 1), `${ORD[i]} 번째 낱말`]), auto: '공개되는 낱말의 수가', size: () => '모두가 같은 낱말을 찾음',
    brief: () => [
      { say: '봉투 안에 낱말 하나가 숨어 있습니다. 반 전체가 이 낱말을 찾습니다.', v: 'b0', img: D.pic('word') },
      Object.assign(demo(env('?', 'lg')), { say: '떠오르는 명사를 하나 적습니다. 달리다가 아니라 달리기처럼 적어야 합니다. 처음에는 짐작으로 적으면 됩니다.', v: 'b1' }),
      Object.assign(demo(`<div class="simw">${bars(fake, null, 4, 'lg')}</div>`), { say: '적은 낱말마다 숫자가 나옵니다. 숨은 낱말과 뜻이 가까울수록 숫자가 큽니다. 100이면 정답입니다.', v: 'b2' }),
      Object.assign(demo(`<div class="simw">${bars(fake.map((x, i) => [...x, ['김하늘', '이도윤', '박서준', '최지우'][i]]), nmT, 4, 'lg')}</div>`), { say: '가까운 낱말은 앞 화면에 공개됩니다. 다른 사람이 적은 낱말이 나에게 힌트가 됩니다.', v: 'b3' }),
      Object.assign(demo('<div class="hs3 four">' + PTS.map((p, i) => `<div class="plq2"><span>${ORD[i]} 번째</span><b>${p}</b></div>`).join('') + '</div>'), { say: '기회는 네 번입니다. 빨리 맞힐수록 많이 얻습니다.', v: 'b4' }),
      Object.assign(demo(`<div class="simw">${bars(fake, null, 4, 'lg')}</div>`), { say: '파도가 91, 호수가 78입니다. 숨은 낱말은 어느 쪽일까요?', v: 'b5', ask: ['바다', '의자'], ok: 0 }),
      { say: '바다입니다. 파도와 호수에 모두 가까운 말입니다. 맞힌 사람은 라운드가 끝날 때까지 정답을 말하지 않습니다.', v: 'b6', recap: true, img: D.pic('word') }
    ],
    dur: G => G.phase === 'end' ? 10000 : 6500,
    tv: Object.assign({}, ...range(4, i => ({ ['w' + (i + 1)]: tvw(i + 1), ['v' + (i + 1)]: tvv(i + 1) })), { end(G, ms, T) { D.scene(T, 'end', `<div class="tvh"><h1>숨은 낱말</h1><p>${E.inRound(G).filter(id => G.hand[id].ok).length}명이 찾았습니다</p></div><div class="wdt">${env(esc(G.word), 'open')}<div>${bars([[G.word, 100, null], ...G.words].map(x => x[0] === G.word ? [x[0], 100, null] : x), { nm: T.nm }, 7).replace('<em>힌트</em>', '<em>정답</em>')}</div></div>`, '', 'win'); } }),
    mine(G, p, h, s) { s.k = tryOf(G.phase) || 0; s.t = h.t; s.ok = h.ok; s.err = h.err; s.ew = h.ew; s.et = h.et; if (G.phase[0] === 'v') s.r = G.res.who[p.id] || { d: 0 }; if (G.phase === 'end') { s.w = G.word; s.e = (G.res.end || {})[p.id] || 0; } },
    stu: Object.assign({}, ...range(4, i => ({ ['w' + (i + 1)]: stw, ['v' + (i + 1)]: stv(i + 1) })), { end(s, U) { D.panel(U, 'e', `<h1>숨은 낱말은</h1><div class="envs">${esc(s.w)}</div><p class="hint">${s.ok ? `${ORD[s.ok - 1]} 번째에 맞혔습니다` : s.e ? `가까이 갔습니다. ${D.sg(s.e)}코인` : '다음 낱말을 노려 보세요'}</p>`); } }),
    mineEnd: (G, p) => [['맞힌 낱말', p.ok + '개'], ['가장 가까웠던 횟수', p.near + '번']]
  };
})(typeof window !== 'undefined' ? window : globalThis);
