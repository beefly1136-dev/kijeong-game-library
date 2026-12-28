/* HIT, STAY, 반 전체용. 한계 숫자는 모두에게 같고, 카드는 저마다 세 장이다.
   bet : 카드 한 장을 앞 화면에 공개하고 코인을 건다(1, 3, 5).
   play: 한 장 더 받으려면 HIT, 멈추려면 STAY. 더 받은 카드는 앞 화면에 보인다. 멈춘 뒤 그대로 갈지, 두 배로 올릴지, 접을지 정한다. 접으면 건 코인의 절반만 잃는다.
   open: 한계를 넘지 않은 사람 가운데 합이 큰 3분의 1이 이겨 건 코인의 두 배를 얻는다. 나머지는 건 코인을 잃는다. */
(function (root) {
  'use strict';
  const { sum, sg } = D, STAKES = [1, 3, 5], DECK = [[7, 1], [6, 2], [5, 3], [4, 4], [3, 5], [2, 6], [1, 7], [-1, 7]].flatMap(([v, n]) => Array(n).fill(v)), MAXC = 9;
  const E = Base.engine({
    MIN: 4, START: 20, FLOW: ['bet', 'play', 'open'], TIMES: { bet: 30, play: 45 }, SET: { rounds: 5 },
    fresh: () => ({ win: 0, bust: 0, hit: 0, run: 0 }),
    open(G, rnd, ids) { D.refill(G, ids, 5); G.lim = 5 + Math.floor(rnd() * 8); for (const id of ids) { const c = Base.mix(DECK, rnd).slice(0, 3); G.hand[id] = { c, up: null, stake: 0, stay: false, end: null }; } },
    leave: { play(G) { settle(G); } },
    did: (G, h) => G.phase === 'bet' ? h.stake > 0 : h.end != null,
    act(G, p, h, m, rnd) {
      if (G.phase === 'bet') { if (m.k === 'bet' && !h.stake && [0, 1, 2].includes(m.c) && STAKES.includes(m.s) && m.s <= p.coins) { h.up = m.c; h.stake = m.s; return true; } return false; }
      if (G.phase !== 'play') return false; if (m.k === 'hit' && !h.stay && h.c.length < MAXC) { h.c.push(DECK[Math.floor(rnd() * DECK.length)]); p.hit++; return true; }
      if (m.k === 'stay' && !h.stay) { h.stay = true; return true; } if (m.k === 'end' && h.stay && h.end == null && ['same', 'double', 'fold'].includes(m.a) && !(m.a === 'double' && h.stake * 2 > p.coins)) { h.end = m.a; return true; } return false;
    },
    bot(G, p, h, rnd) {
      const gap = () => G.lim - sum(h.c); if (G.phase === 'bet') { h.up = Math.floor(rnd() * 3); const g = gap(); h.stake = STAKES[g < 0 ? 0 : g <= 1 ? (rnd() < .7 ? 2 : 1) : Math.floor(rnd() * 3)]; while (h.stake > p.coins) h.stake -= 2; h.stake = Math.max(1, h.stake); return; }
      while (!h.stay) { const g = gap(); if (h.c.length < MAXC && (g >= 3 || (g === 2 && rnd() < .7) || (g === 1 && rnd() < .25) || (g < 0 && rnd() < .6))) { h.c.push(DECK[Math.floor(rnd() * DECK.length)]); p.hit++; } else h.stay = true; } const g = gap(); h.end = g < 0 ? (rnd() < .85 ? 'fold' : 'same') : g === 0 && h.stake * 2 <= p.coins && rnd() < .75 ? 'double' : g > 2 ? 'fold' : 'same';
    },
    api: { STAKES, awards: G => { const b = E.list(G), by = k => b.slice().sort((x, y) => y[k] - x[k])[0], f = (t, k, s) => { const p = by(k); return [t, p && p[k] ? p.name : '없음', p && p[k] ? s(p[k]) : '']; }; return [f('승부사', 'win', x => `${x}번 이김`), f('멈출 줄 모르는 사람', 'hit', x => `HIT ${x}번`), f('한계를 넘은 사람', 'bust', x => `${x}번 넘김`)]; } }
  });
  function settle(G) {
    const ids = E.inRound(G), k = G.last ? 2 : 1, live = []; for (const id of ids) { const h = G.hand[id]; if (h.stake && !h.end) h.end = 'same'; h.t = sum(h.c); if (h.stake && h.end !== 'fold' && h.t <= G.lim) live.push(h.t); }
    const c = D.cut(live), res = G.res = { cut: c, who: {}, n: live.length };
    for (const id of ids) { const h = G.hand[id], p = G.players[id]; if (!h.stake) { res.who[id] = { d: 0, w: 'none', t: h.t }; continue; } const s = h.stake * (h.end === 'double' ? 2 : 1), over = h.t > G.lim, win = !over && h.end !== 'fold' && h.t >= c; if (over && h.end !== 'fold') p.bust++; if (win) p.win++; if (h.end === 'fold') p.run++; res.who[id] = { d: E.pay(G, p, (win ? 2 * s : h.end === 'fold' ? -Math.ceil(s / 2) : -s) * k), w: win ? 'win' : h.end === 'fold' ? 'fold' : over ? 'over' : 'low', t: h.t }; }
  }
  root.Engine = E; if (typeof document === 'undefined') return;
  const { esc, cd, back, btn } = D, plq = n => `<div class="plq"><span>한계</span><b>${n}</b></div>`, cards = (h, f) => `<div class="cards">${h.c.map((x, i) => f(x, i)).join('')}</div>`;
  const NAME = { win: '이겼습니다', fold: '접었습니다', over: '한계를 넘었습니다', low: '더 큰 사람이 있습니다', none: '걸지 않았습니다' };
  /* 앞 화면의 포커 테이블. 반 전체가 둘러앉는다. 학생이 걸면 그 자리에서 칩이 날아오고, 공개한 카드는 앞으로 나온다 */
  const ring = (G, T, ids, late) => {
    const n = ids.length, P = PK.spread(n, 2.1), R = 'r' + G.round + (G.practice ? 'p' : ''), open = G.phase === 'open', two = n > 22, L = [], won = open && late ? ids.filter(id => G.res.who[id].w === 'win') : []; let z = 0;
    for (const id of ids) { const h = G.hand[id], i = ids.indexOf(id); if (!h.stake) continue; const put = (k, v, d) => PK.den(v).forEach((c, q) => L.push({ k: `${R}${k}${id}-${q}`, v: c, p: P[i], d: d + q * 110 })); put('a', h.stake, 0); if (h.end === 'double') put('b', h.stake, 120); }
    if (won.length) L.forEach(c => { c.to = P[ids.indexOf(won[z++ % won.length])]; });
    const seats = ids.map((id, i) => {
      const h = G.hand[id], w = open && G.res.who[id], S = open ? w.w === 'none' ? '' : late ? `${sg(w.d)}` : h.end === 'fold' ? '접음' : `합 ${D.neg(h.t)}` : G.phase === 'bet' ? h.stake ? `${h.stake}코인` : '' : h.end ? { same: 'STAY', double: '두 배', fold: '접음' }[h.end] : h.stay ? 'STAY' : h.c.length > 3 ? 'HIT' : '';
      return PK.seat('s' + id, P[i], two ? i % 2 ? 1.19 : 1.03 : 1.1, { c: `${open && late ? w.w === 'win' ? 'win' : 'bad off' : w && w.w === 'over' ? 'bad' : ''}${h.end === 'fold' ? ' off' : ''}${P[i][1] < -.5 ? ' far' : ''}`, i: esc([...T.nm(id)][0] || ''), n: T.nm(id), h: S ? `<strong class="sy" data-k="y${S}">${S}</strong>` : '' });
    }).join('');
    const cards = ids.map((id, i) => { const h = G.hand[id], c = h.c, m = c.length, st = Math.min(n < 17 ? .8 : .68, 2.1 / m), fold = h.end === 'fold' && !open; return c.map((x, k) => { const up = open || k === h.up || k > 2; return PK.card(`${R}${id}-${k}`, fold ? PK.DECK : P[i], fold ? 1 : .73, { t: D.neg(x), up: up && !fold, c: fold ? 'muck' : (open && late && G.res.who[id].w !== 'win' ? 'dim' : ''), ox: fold ? 0 : (k - (m - 1) / 2) * st, oy: !fold && !open && k === h.up ? -P[i][1] * .3 - (Math.abs(P[i][1]) < .3 ? .2 : 0) : 0, z: k === h.up && !open ? 9 : k, neat: 1, d: k < 3 && G.phase === 'bet' ? (k * n + i) * Math.min(80, 2400 / n / 3) : 0 }); }).join(''); }).join('');
    const pot = L.length && !won.length ? L.reduce((a, c) => a + c.v, 0) : 0;
    return PK.table(`${PK.deck}${PK.sign(G.lim)}${PK.pile(L, { w: 2.6, h: 2, max: 140 })}${pot ? `<div class="potl" data-k="pot">걸린 코인<b>${pot}</b></div>` : ''}${cards}${seats}`, 'class', `--q:${Math.min(1.35, Math.max(.72, 3.6 / Math.sqrt(n + 1)))}`);
  };
  const board = (G, T, late) => K.morph(T.$('#wl'), ring(G, T, E.inRound(G), late)), felt = (T, key, t, p, snd) => D.scene(T, key, `<div class="tvt" id="wl"></div><div class="tvh"><h1 id="oh">${t}</h1><p id="op">${p}</p></div>`, 'pkr', snd);
  const demo = (t, c, h) => D.tv(`<div class="tvc hsd"><div class="lim">${plq(8)}<div class="plq2"><span>${t}</span><b>${c}</b></div></div>${h}</div>`, 'brf'), row = (a, o) => `<div class="hsr">${a.map((x, i) => x == null ? back : cd(x, i === o ? 'open' : '')).join('')}</div>`;
  root.GAME = {
    key: 'dc-hitstay', title: 'HIT, STAY', podium: D.pic('table'), hero: D.pic('hitstay'), vp: 'hitstay-', ask: ['언제 멈추기로 했나요?', '한 장 더 받을지 정할 때 무엇을 보았는지 이야기해 보세요.'], real: '코인을 20개씩 다시 받습니다.',
    rules: [['카드 세 장', '한계 숫자는 모두 같습니다. 내 카드 한 장을 공개하고 1, 3, 5코인 가운데 겁니다.'], ['HIT, STAY', '한 장 더 받으려면 HIT, 멈추려면 STAY입니다. 한계를 넘으면 집니다.'], ['마지막 결정', '멈춘 뒤에 두 배로 올리거나 접을 수 있습니다. 접으면 절반만 잃습니다.'], ['승부', '한계를 넘지 않고 합이 큰 위 3분의 1이 이깁니다. 이기면 건 코인의 두 배를 얻습니다.']],
    times: [['bet', '거는 시간'], ['play', '카드를 받는 시간']], auto: '이기는 사람의 수가', size: n => `한 라운드에 ${D.third(n)}명쯤 이김`,
    brief: () => [
      { say: '한계 숫자가 하나 나옵니다. 이 숫자는 모두에게 같습니다.', v: 'b0', img: D.pic('hitstay') },
      { say: '카드는 세 장입니다. 한 장만 앞 화면에 공개하고, 코인을 겁니다.', v: 'b1', veil: 'none', html: demo('내 카드의 합', '4', row([3, 2, -1], 0)) },
      { say: '한 장 더 받으려면 히트. 멈추려면 스테이입니다.', v: 'b2', veil: 'none', html: demo('내 카드의 합', '7', row([3, 2, -1, 3], 0)) },
      { say: '한계를 넘으면 집니다. 빼기 카드가 나오면 다시 내려올 수 있습니다.', v: 'b3', veil: 'none', html: demo('내 카드의 합', '<span class="over">11</span>', row([3, 2, -1, 3, 4], 0)) },
      { say: '멈춘 뒤에는 두 배로 올리거나 접을 수 있습니다. 접으면 건 코인의 절반만 잃습니다.', v: 'b4', veil: 'none', html: D.tv(`<div class="tvc"><div class="hs3"><div class="plq2"><span>그대로</span><b>3</b></div><div class="plq2"><span>두 배</span><b>6</b></div><div class="plq2"><span>접기</span><b>−2</b></div></div></div>`, 'brf') },
      { say: '한계는 8이고 내 합은 7입니다. 한 장 더 받으면 반드시 이길까요?', v: 'b5', ask: ['그렇다', '아니다'], ok: 1, veil: 'none', html: demo('내 카드의 합', '7', row([4, 2, 1], 0)) },
      { say: '아닙니다. 넘을 수도 있습니다. 한계에 가까운 위 3분의 1만 이깁니다. 이기면 건 코인의 두 배입니다.', v: 'b6', recap: true, img: D.pic('hitstay') }
    ],
    dur: () => 11000,
    tv: {
      bet(G, ms, T) { felt(T, 'bet', '한 장을 공개하고<br>코인을 거세요', `한계 숫자는 ${G.lim}입니다`, 'open'); board(G, T); },
      play(G, ms, T) { felt(T, 'play', 'HIT, 아니면 STAY', '더 받은 카드는 테이블에 보입니다'); board(G, T); },
      open(G, ms, T) {
        felt(T, 'open', '카드를 뒤집습니다', '', 'open'); const late = ms > 3400; board(G, T, late);
        if (late) T.once('w', () => { const a = E.inRound(G).filter(id => G.res.who[id].w === 'win'); T.$('#oh').textContent = a.length ? `${a.length}명이 이겼습니다` : '이긴 사람이 없습니다'; T.$('#op').textContent = a.length ? `합 ${G.res.cut}${G.res.cut < G.lim ? ' 이상' : ''}` : ''; T.S.play(a.length ? 'good' : 'bad'); });
      }
    },
    mine(G, p, h, s) { Object.assign(s, { key: G.round + (G.practice ? 'p' : ''), lim: G.lim, c: h.c, up: h.up, st: h.stake, stay: h.stay, end: h.end, max: h.c.length >= MAXC }); if (G.phase === 'open') s.r = G.res.who[p.id]; },
    stu: {
      bet(s, U) {
        const L = U.L.v; if (s.st) return D.panel(U, 'b', `${near(s)}<h1>${s.st}코인을 걸었습니다</h1>`);
        D.panel(U, 'b', `${near(s, L)}<h2>${L.c == null ? '공개할 카드를 한 장 고르세요' : '칩을 던져 거세요'}</h2>${L.c == null ? '' : toss(s.coins)}`);
      },
      play(s, U) {
        if (!s.st) return D.panel(U, 'x', '<h1>이번에는 걸지 않았습니다</h1>'); const m = near(s);
        if (!s.stay) return D.panel(U, 'b', `${m}<div class="two2">${btn('hit', '', 'HIT<small>한 장 더</small>', 'big3', s.max)}${btn('stay', '', 'STAY<small>멈춘다</small>', 'big3')}</div>${sum(s.c) > s.lim ? '<p class="hint">한계를 넘었습니다. 빼기 카드를 노려 볼 수 있습니다.</p>' : ''}`);
        if (s.end) return D.panel(U, 'b', `${m}<h1>${{ same: `${s.st}코인 그대로`, double: `${s.st * 2}코인으로 올렸습니다`, fold: '접었습니다' }[s.end]}</h1>`);
        D.panel(U, 'b', `${m}<h2>마지막 결정</h2>${btn('end', 'same', `그대로 간다<small>${s.st}코인</small>`, 'big3')}<div class="two2">${btn('end', 'double', `두 배로<small>${s.st * 2}코인</small>`, 'big3', s.st * 2 > s.coins)}${btn('end', 'fold', `접는다<small>−${Math.ceil(s.st / 2)}코인</small>`, 'big3')}</div>`);
      },
      open(s, U, ms) { if (ms < 3600) return D.panel(U, 'w', '<h1>앞 화면을 보세요</h1>'); if (D.got(U, 'r', s.r.d, NAME[s.r.w], `내 합 ${D.neg(s.r.t)}, 한계 ${s.lim}`)) U.S.play(s.r.d > 0 ? 'good' : 'bad'); }
    },
    acts: U => ({ card: v => { U.L.v.c = +v; U.redraw(); }, stake: v => U.send({ k: 'bet', c: U.L.v.c, s: +v }), hit: () => U.send({ k: 'hit' }), stay: () => U.send({ k: 'stay' }), end: v => U.send({ k: 'end', a: v }) }),
    mineEnd: (G, p) => [['이긴 라운드', p.win + '번'], ['HIT', p.hit + '번'], ['한계를 넘음', p.bust + '번']]
  };
    /* 내 자리에서 본 테이블. 건 칩은 여기서 가운데로 날아간다 */
  const near = (s, L) => { const m = s.c.length, st = Math.min(1.06, 4.2 / m), pick = L && !s.st, id = `m${s.key}`, me = [0, 1], x2 = s.end === 'double', t = sum(s.c), chips = s.st ? PK.den(s.st).map((v, i) => ({ k: `${id}a${i}`, v, p: me, d: i * 130 })).concat(x2 ? PK.den(s.st).map((v, i) => ({ k: `${id}b${i}`, v, p: me, d: i * 130 })) : []) : [], fold = s.end === 'fold';
    return PK.table(`${PK.deck}${PK.sign(s.lim)}${PK.pile(chips, { w: 1.5, h: 1.2 })}${s.st ? `<div class="potl" data-k="pot">건 코인<b>${s.st * (x2 ? 2 : 1)}</b></div>` : ''}${s.c.map((x, k) => PK.card(`${id}-${k}`, fold ? PK.DECK : me, fold ? 1 : .55, { t: D.neg(x), up: !fold, c: `${fold ? 'muck' : ''}${s.st && (k === s.up || k > 2) ? ' open' : ''}${pick && L.c === k ? ' sel' : ''}`, ox: fold ? 0 : (k - (m - 1) / 2) * st, oy: !fold && s.st && k === s.up ? -.16 : 0, z: k, neat: 1, d: k < 3 ? k * 170 : 0, tag: pick ? 'button' : 'i', at: pick ? ` data-a="card" data-v="${k}" aria-label="${D.neg(x)}"` : '' })).join('')}`, 'one') + `<p class="mysum">내 합 <b class="${t > s.lim ? 'over' : ''}">${D.neg(t)}</b></p>`; };
  const toss = (c, on) => `<div class="toss">${STAKES.map(n => btn('stake', n, `<span class="cs">${PK.den(n).map((v, i, a) => `<i class="v${v}" style="--x:${(i - (a.length - 1) / 2) * 9}px;--y:${-i * 5}px"></i>`).join('')}</span><b>${n}</b>`, on === n ? 'on' : '', n > c)).join('')}</div>`;
})(typeof window !== 'undefined' ? window : globalThis);
