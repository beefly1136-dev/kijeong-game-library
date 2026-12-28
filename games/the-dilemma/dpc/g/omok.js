/* 포인트 오목, 반 전체용. 반을 흑과 백 두 편으로 나누어 9×9 판에서 겨룬다. 모두가 고르고 모두가 건다.
   라운드마다 번갈아 선공이 된다.
   pick: 선공 편만 돌을 놓을 곳을 세 곳씩 고른다. 고른 사람의 비율이 높은 세 곳이 이번 라운드의 자리가 된다. 후공은 관여할 수 없다.
   bet : 10포인트를 세 곳에 나누어 건다. 거는 포인트는 공개되지 않는다.
   open: 자리마다 한 사람당 평균 포인트가 높은 편의 돌이 놓인다. 같으면 후공의 돌이다. 우리 편 돌이 놓인 자리에 내가 건 포인트만큼 코인을 얻는다.
         새로 셋이 이어지면 편 모두 2, 넷은 4, 정확히 다섯은 10코인을 더 얻는다. 여섯은 오목이 아니다. */
(function (root) {
  'use strict';
  const { range, sum } = D, N = 9, L4 = [[1, 0], [0, 1], [1, 1], [1, -1]], BONUS = { 3: 2, 4: 4, 5: 10 }, POINTS = 10, TN = ['흑', '백'];
  const run = (b, i, o, d) => { const [dx, dy] = L4[d], f = s => { let k = 0, x = i % N + dx * s, y = (i / N | 0) + dy * s; while (x >= 0 && y >= 0 && x < N && y < N && b[y * N + x] === o) { k++; x += dx * s; y += dy * s; } return [k, x >= 0 && y >= 0 && x < N && y < N && b[y * N + x] < 0]; }, p = f(1), q = f(-1); return [1 + p[0] + q[0], p[1] + q[1]]; };
  const worth = (b, i, o) => { let s = 0; for (let d = 0; d < 4; d++) { const [n, op] = run(b, i, o, d); s += n === 5 ? 1000 : n > 5 ? 0 : [0, 1, 6, 30, 160][n] * (op === 2 ? 1 : op === 1 ? .4 : 0); } return s; };
  /* 새 돌이 만든 줄: 셋, 넷, 다섯 */
  const lines = (b, put, o) => { const seen = new Set(), out = []; for (const i of put) for (let d = 0; d < 4; d++) { const [dx, dy] = L4[d]; let x = i % N, y = i / N | 0; while (x - dx >= 0 && y - dy >= 0 && x - dx < N && y - dy < N && b[(y - dy) * N + x - dx] === o) { x -= dx; y -= dy; } const c = []; while (x >= 0 && y >= 0 && x < N && y < N && b[y * N + x] === o) { c.push(y * N + x); x += dx; y += dy; } const k = d + '.' + c[0]; if (seen.has(k)) continue; seen.add(k); if (BONUS[c.length]) out.push(c); } return out; };
  const team = (G, t) => E.inRound(G).filter(id => G.players[id].team === t), join = G => { const n = [0, 0]; for (const p of E.list(G)) if (p.team != null && !p.rest) n[p.team]++; return n[0] <= n[1] ? 0 : 1; };
  /* 선공이 고른 자리와 고른 사람 수. 많은 순서 */
  const votes = G => { const n = {}; for (const id of team(G, G.sel)) for (const c of [].concat(G.hand[id].at || [])) n[c] = (n[c] || 0) + 1; return n; }, order = n => Object.keys(n).map(Number).sort((a, b) => n[b] - n[a] || a - b), pct = (G, k) => { const m = team(G, G.sel).filter(id => (G.hand[id].at || []).length).length; return m ? Math.round(k / m * 100) : 0; };
  const E = Base.engine({
    MIN: 4, START: 0, FLOW: ['pick', 'bet', 'open'], TIMES: { pick: 25, bet: 40 }, SET: { rounds: 8 },
    fresh: () => ({ team: null, five: 0, big: 0, hit: 0 }),
    begin(G, rnd) { G.b = Array(N * N).fill(-1); G.fives = [0, 0]; G.sel = rnd() < .5 ? 0 : 1; Base.mix(E.active(G), rnd).forEach((p, i) => { p.team = i % 2; }); },
    open(G, rnd, ids) { G.sel = G.sel === 0 ? 1 : 0; for (const id of ids) { const p = G.players[id]; if (p.team == null) p.team = join(G); G.hand[id] = { at: null, a: null }; } G.sp = null; if (G.b.filter(x => x < 0).length < 9) G.b = Array(N * N).fill(-1); G.old = G.b.slice(); },
    leave: {
      pick(G, rnd) { const n = votes(G), val = i => (n[i] || 0) * 1e4 + worth(G.b, i, 0) + worth(G.b, i, 1) + rnd(); G.sp = range(N * N).filter(i => G.b[i] < 0).map(i => [val(i), i]).sort((a, b) => b[0] - a[0]).slice(0, 3).map(x => x[1]).sort((a, b) => a - b); G.votes = G.sp.map(i => pct(G, n[i] || 0)); },
      bet(G) { settle(G); }
    },
    turn: (G, p) => G.phase !== 'pick' || p.team === G.sel,
    did: (G, h, p) => G.phase === 'pick' ? p.team !== G.sel || !!h.at && h.at.length === 3 : h.a != null,
    act(G, p, h, m) {
      if (G.phase === 'pick' && m.k === 'at' && p.team === G.sel && Array.isArray(m.a) && m.a.length <= 3 && new Set(m.a).size === m.a.length && m.a.every(i => Number.isInteger(i) && G.b[i] === -1)) { h.at = m.a.slice(); return true; }
      if (G.phase === 'bet' && m.k === 'bet' && Array.isArray(m.a) && m.a.length === 3 && m.a.every(x => Number.isInteger(x) && x >= 0) && sum(m.a) === POINTS) { h.a = m.a.slice(); return true; } return false;
    },
    bot(G, p, h, rnd) {
      const o = p.team; if (G.phase === 'pick') { const c = (N - 1) / 2; h.at = range(N * N).filter(i => G.b[i] < 0).map(i => [worth(G.b, i, o) + worth(G.b, i, 1 - o) * .9 + 3 / (1 + Math.hypot(i % N - c, (i / N | 0) - c)) + rnd() * 5, i]).sort((a, b) => b[0] - a[0]).slice(0, 3).map(x => x[1]); return; }
      const w = G.sp.map(i => Math.sqrt(1 + worth(G.b, i, o) + worth(G.b, i, 1 - o)) * (.4 + rnd() * 1.6)), t = sum(w), a = w.map(x => Math.floor(x / t * POINTS)); while (sum(a) < POINTS) a[Math.floor(rnd() * 3)]++; h.a = a;
    },
    api: { N, TN, awards: G => { const b = E.list(G), h = b.slice().sort((x, y) => y.hit - x.hit)[0], g = b.slice().sort((x, y) => y.big - x.big)[0]; const [a, c] = G.fives || [0, 0]; return [['오목을 만든 횟수', `흑 ${a}, 백 ${c}`, a === c ? '비겼습니다' : `${a > c ? '흑' : '백'}이 앞섰습니다`], ['자리를 잘 고른 사람', h && h.hit ? h.name : '없음', h && h.hit ? `우리 편 돌에 ${h.hit}포인트` : ''], ['크게 건 사람', g && g.big ? g.name : '없음', g && g.big ? `한 곳에 ${g.big}포인트` : '']]; } }
  });
  function settle(G) {
    const T = [team(G, 0), team(G, 1)], k = G.last ? 2 : 1, avg = G.sp.map((_, j) => T.map(a => { const b = a.filter(id => G.hand[id].a); return b.length ? sum(b.map(id => G.hand[id].a[j])) / b.length : 0; })), win = avg.map(([a, b]) => Math.abs(a - b) < 1e-9 ? 1 - G.sel : a > b ? 0 : 1), tie = avg.some(([a, b]) => Math.abs(a - b) < 1e-9);
    G.sp.forEach((i, j) => { G.b[i] = win[j]; }); const ln = [0, 1].map(o => lines(G.b, G.sp.filter((_, j) => win[j] === o), o)), extra = ln.map(a => sum(a.map(c => BONUS[c.length]))); ln.forEach((a, o) => { G.fives[o] += a.filter(c => c.length === 5).length; });
    const who = {}; for (const id of E.inRound(G)) { const p = G.players[id], a = G.hand[id].a, pt = a ? sum(a.map((x, j) => win[j] === p.team ? x : 0)) : 0; if (a) p.big = Math.max(p.big, ...a); p.hit += pt; who[id] = { pt, ex: extra[p.team], d: E.pay(G, p, (pt + extra[p.team]) * k) }; } G.res = { avg, win, tie, ln, extra, who };
  }
  root.Engine = E; if (typeof document === 'undefined') return;
  const { btn } = D;
  /* 판: b는 돌, o는 표시할 것 */
  function board(b, o) { o = o || {}; const g = range(N, i => `<path d="M0 ${i}H${N - 1}M${i} 0V${N - 1}"/>`).join(''), ln = (o.ln || []).map((c, k) => `<path class="lnw t${c.t}" d="M${c.c[0] % N} ${c.c[0] / N | 0}L${c.c[c.c.length - 1] % N} ${c.c[c.c.length - 1] / N | 0}" style="animation-delay:${k * 200}ms"/>`).join(''); return `<svg class="omok${o.tap ? '' : ' see'}" viewBox="-.7 -.7 ${N + .4} ${N + .4}"${o.tap ? ' data-pt9="1"' : ''}><g class="ln">${g}${[[2, 2], [6, 2], [4, 4], [2, 6], [6, 6]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".08"/>`).join('')}</g><g class="sts">${b.map((v, i) => v < 0 ? '' : `<circle data-k="s${i}" class="s${v}${(o.now || []).includes(i) ? ' new' : ''}" cx="${i % N}" cy="${i / N | 0}" r=".43"/>`).join('')}</g>${ln}${(o.dots || []).map(([i, n, r]) => `<circle class="vt" cx="${i % N}" cy="${i / N | 0}" r="${r}"/>`).join('')}${(o.sp || []).map((i, k) => `<g class="pt" transform="translate(${i % N} ${i / N | 0})"><circle r=".44"/><text y=".2">${k + 1}</text></g>`).join('')}${(o.my || []).map(i => `<circle class="my" cx="${i % N}" cy="${i / N | 0}" r=".42"/>`).join('')}</svg>`; }
  document.addEventListener('click', e => { const b = e.target.closest('[data-pt9]'); if (!b) return; const r = b.getBoundingClientRect(), s = r.width / (N + .4), x = Math.round((e.clientX - r.left) / s - .7), y = Math.round((e.clientY - r.top) / s - .7); if (x >= 0 && y >= 0 && x < N && y < N) GAME.tapAt(y * N + x); });
  const side = (t, h, f) => `<div class="tm t${t}"><i></i><b>${TN[t]}${f == null ? '' : `<small>${f ? '선공' : '후공'}</small>`}</b>${h}</div>`, layout = (bd, r) => `<div class="om2"><div id="obd">${bd}</div><div id="ort" class="ort">${r}</div></div>`;
  const X = (a) => { const b = Array(81).fill(-1); a.forEach(([x, y, o]) => { b[y * N + x] = o; }); return b; }, D1 = X([[4, 4, 0], [5, 4, 0], [3, 3, 1], [4, 3, 1], [5, 5, 0]]), demo = (b, o, r) => D.tv(layout(board(b, o), r), 'brf omb');
  root.GAME = {
    key: 'dc-omok', title: '포인트 오목', podium: D.pic('table'), hero: D.pic('omok'), vp: 'omok-', maxr: 12, ask: ['우리 편은 뜻이 잘 맞았나요?', '어느 자리에 많이 걸지 어떻게 정했는지 이야기해 보세요.'], real: '판을 비우고 편도 다시 나눕니다.',
    rules: [['선공과 후공', '흑과 백이 라운드마다 번갈아 선공이 됩니다. 선공만 돌을 놓을 곳을 세 곳씩 고르고, 가장 많이 고른 세 곳이 자리가 됩니다.'], ['걸기', '10포인트를 세 자리에 나누어 겁니다. 얼마를 걸었는지는 보이지 않습니다.'], ['놓기', '평균 포인트가 높은 편의 돌이 놓입니다. 같으면 후공의 돌입니다. 우리 돌이 놓인 자리에 내가 건 만큼 코인을 얻습니다.'], ['줄', '새로 셋을 이으면 편 모두 2코인, 넷은 4코인, 다섯은 10코인을 더 얻습니다. 여섯은 오목이 아닙니다.']],
    times: [['pick', '고르는 시간'], ['bet', '거는 시간']], auto: '편의 인원이', size: n => `흑 ${Math.ceil(n / 2)}명, 백 ${Math.floor(n / 2)}명`, fine: '늦게 온 사람은 적은 편에 들어갑니다. 평균으로 겨루므로 인원이 달라도 공평합니다.',
    brief: () => [
      { say: '반 전체가 흑과 백, 두 편으로 나뉩니다. 한 판의 오목을 함께 둡니다.', v: 'b0', img: D.pic('omok') },
      { say: '라운드마다 번갈아 선공이 됩니다. 선공만 돌을 놓을 곳을 세 곳씩 고르고, 가장 많이 고른 세 곳이 자리가 됩니다.', v: 'b1', veil: 'none', html: demo(D1, { dots: [[4 * 9 + 6, 0, .44], [4 * 9 + 3, 0, .4], [3 * 9 + 5, 0, .36], [6 * 9 + 6, 0, .18], [2 * 9 + 2, 0, .16]] }, '<h1>고른다</h1>' + side(0, '<strong>자리를 고름</strong>', 1) + side(1, '<strong>기다림</strong>', 0)) },
      { say: '세 자리에 10포인트를 나누어 겁니다. 얼마를 걸었는지는 아무에게도 보이지 않습니다.', v: 'b2', veil: 'none', html: demo(D1, { sp: [32, 39, 42] }, '<h1>건다</h1><ul class="avs"><li><b>1</b><i style="--p:20%"></i><strong>2</strong></li><li><b>2</b><i style="--p:30%"></i><strong>3</strong></li><li><b>3</b><i style="--p:50%"></i><strong>5</strong></li></ul>') },
      { say: '자리마다 평균이 높은 편의 돌이 놓입니다. 평균이 같으면 후공의 돌입니다. 우리 돌이 놓이면, 내가 건 만큼 코인을 얻습니다.', v: 'b3', veil: 'none', html: demo(X([[4, 4, 0], [5, 4, 0], [3, 3, 1], [4, 3, 1], [5, 5, 0], [6, 4, 0], [3, 4, 1], [5, 3, 1]]), { now: [32, 39, 42] }, '<h1>놓는다</h1>' + side(0, '<strong>3번</strong>') + side(1, '<strong>1번, 2번</strong>')) },
      { say: '새로 이은 줄은 편 모두의 코인이 됩니다. 셋은 2, 넷은 4, 다섯은 10코인입니다.', v: 'b4', veil: 'none', html: demo(X([[2, 4, 0], [3, 4, 0], [4, 4, 0], [5, 4, 0], [6, 4, 0], [3, 3, 1], [4, 3, 1], [5, 3, 1]]), { ln: [{ t: 0, c: [38, 39, 40, 41, 42] }] }, '<h1>오목</h1><div class="plq2"><span>편 모두</span><b>+10</b></div>') },
      { say: '한 자리에 모두가 10포인트씩 걸면, 우리 편은 어떻게 될까요?', v: 'b5', ask: ['세 자리를 다 얻는다', '나머지 두 자리를 내준다'], ok: 1, veil: 'none', html: demo(D1, { sp: [32, 39, 42] }, '') },
      { say: '나머지 두 자리를 내줍니다. 편과 눈빛을 맞추고, 상대가 노리는 곳을 읽으세요.', v: 'b6', recap: true, img: D.pic('omok') }
    ],
    dur: G => 9500 + (G.res && G.res.ln.flat().length ? 2500 : 0),
    tv: {
      pick(G, ms, T) { D.scene(T, 'pick', layout('', ''), 'omt'); const n = votes(G), top = order(n).slice(0, 3), m = Math.max(1, ...Object.values(n)); K.morph(T.$('#obd'), board(G.b, { sp: top, dots: Object.entries(n).map(([i, k]) => [+i, k, (.14 + .3 * Math.sqrt(k / m)).toFixed(2)]) })); K.morph(T.$('#ort'), `<h1>${TN[G.sel]}이 자리를 고릅니다</h1><p>가장 많이 고른 세 곳이 자리가 됩니다</p>${top.length ? `<ul class="avs">${top.map((i, k) => `<li><b>${k + 1}</b><i style="--p:${pct(G, n[i])}%"></i><strong>${pct(G, n[i])}%</strong></li>`).join('')}</ul>` : ''}` + sides(G, T)); },
      bet(G, ms, T) { D.scene(T, 'bet', layout('', ''), 'omt', 'open'); K.morph(T.$('#obd'), board(G.b, { sp: G.sp })); K.morph(T.$('#ort'), `<h1>10포인트를 거세요</h1><p>평균이 같으면 후공인 ${TN[1 - G.sel]}의 돌이 놓입니다</p>` + sides(G, T)); },
      open(G, ms, T) {
        const R = G.res, k = Math.min(3, Math.floor(ms / 1900)), o = G.b.map((v, i) => { const j = G.sp.indexOf(i); return j >= 0 && j >= k ? -1 : v; }), L = R.ln.flatMap((a, t) => a.map(c => ({ t, c }))), end = ms > 6600; D.scene(T, 'open', layout('', ''), 'omt'); if (k) T.once('p' + k, () => T.S.play('step'));
        K.morph(T.$('#obd'), board(o, { sp: null, now: G.sp.slice(0, k), ln: end ? L : [], dots: [] })); if (end && L.length) T.once('L', () => T.S.play(L.some(x => x.c.length === 5) ? 'win' : 'good'));
        K.morph(T.$('#ort'), `<h1>${end ? L.some(x => x.c.length === 5) ? '오목입니다' : L.length ? '줄을 이었습니다' : '돌이 놓였습니다' : '포인트를 공개합니다'}</h1><ul class="avs two">${G.sp.map((_, j) => j < k ? `<li class="w${R.win[j]}"><b>${j + 1}</b><span>흑 <strong>${R.avg[j][0].toFixed(1)}</strong></span><span>백 <strong>${R.avg[j][1].toFixed(1)}</strong></span></li>` : `<li class="hid"><b>${j + 1}</b></li>`).join('')}</ul>${k > 2 && R.tie ? `<p>평균이 같은 자리에는 후공인 ${TN[1 - G.sel]}의 돌이 놓였습니다</p>` : ''}${end ? [0, 1].map(t => R.extra[t] ? side(t, `<strong>모두 +${R.extra[t] * (G.last ? 2 : 1)}</strong>`) : '').join('') : ''}`);
      }
    },
    mine(G, p, h, s) { Object.assign(s, { b: (G.phase === 'open' ? G.b : G.old).map(x => x < 0 ? '.' : x).join(''), team: p.team, sel: G.sel, at: h.at, sp: G.phase === 'pick' ? null : G.sp, a: h.a }); if (G.phase === 'open') s.r = Object.assign({ win: G.res.win }, G.res.who[p.id]); },
    tapAt(i) { const U = Player.U, s = U.s(); if (!s || s.phase !== 'pick' || s.team !== s.sel || s.b[i] !== '.') return; const a = (U.L.v.at || s.at || []).slice(), k = a.indexOf(i); if (k >= 0) a.splice(k, 1); else if (a.length > 2) return U.S.play('tap'); else a.push(i); U.S.play('tap'); U.L.v.at = a; U.send({ k: 'at', a }); U.redraw(); },
    stu: {
      pick(s, U) { const b = [...s.b].map(c => c === '.' ? -1 : +c), at = U.L.v.at || s.at || []; if (s.team !== s.sel) return D.panel(U, 'p', `${me(s)}<h1>선공인 ${TN[s.sel]}이 자리를 고릅니다</h1>${board(b, {})}<p class="hint">자리는 선공만 고릅니다. 대신 평균이 같으면 우리 돌이 놓입니다.</p>`); D.panel(U, 'p', `${me(s)}<h1>${at.length > 2 ? '세 곳을 골랐습니다' : at.length ? `${3 - at.length}곳을 더 고르세요` : '돌을 놓을 세 곳을 누르세요'}</h1>${board(b, { tap: 1, my: at })}<p class="hint">${at.length ? '고른 곳을 다시 누르면 지워집니다.' : '우리 편이 많이 고른 세 곳이 자리가 됩니다.'}</p>`); },
      bet(s, U) {
        const L = U.L.v, b = [...s.b].map(c => c === '.' ? -1 : +c), top = me(s); if (s.a && !L.re) return D.panel(U, 'b', `${top}<h1>걸었습니다</h1>${board(b, { sp: s.sp })}<p class="hint">${s.a.map((x, i) => `${i + 1}번 ${x}`).join(', ')}</p>${btn('re', '', '다시 걸기', 'thin')}`);
        L.a = L.a || [4, 3, 3]; const left = POINTS - sum(L.a); D.panel(U, 'b', `${top}<div class="smb">${board(b, { sp: s.sp })}</div>${range(3, k => `<div class="step"><span>${k + 1}번 자리</span>${btn('inc', k + '|-1', '−', 'sq', L.a[k] < 1)}<b>${L.a[k]}</b>${btn('inc', k + '|1', '+', 'sq', left < 1)}</div>`).join('')}${btn('bet', '', left ? `${left}포인트가 남았습니다` : '이대로 걸기', 'go', left !== 0)}`);
      },
      open(s, U, ms) { if (ms < 6800) return D.panel(U, 'w', '<h1>앞 화면을 보세요</h1>'); const r = s.r; if (D.got(U, 'r', r.d, r.pt ? '우리 돌이 놓였습니다' : r.ex ? '우리 편이 줄을 이었습니다' : s.a ? '상대 돌이 놓였습니다' : '걸지 않았습니다', [r.pt ? `내가 건 ${r.pt}포인트` : '', r.ex ? `이은 줄 ${r.ex}코인` : '', s.last && r.d ? '마지막 라운드는 두 배' : ''].filter(Boolean).join(', '))) U.S.play(r.d ? 'good' : 'bad'); }
    },
    acts: U => ({ inc: v => { const [k, d] = v.split('|').map(Number); U.L.v.a[k] += d; U.redraw(); }, bet: () => { U.L.v.re = 0; U.send({ k: 'bet', a: U.L.v.a }); }, re: () => { U.L.v.re = 1; U.L.v.a = U.s().a.slice(); U.redraw(); } }),
    mineEnd: (G, p) => [['우리 편', p.team == null ? '' : TN[p.team]], ['우리 돌에 건 포인트', p.hit]]
  };
  const me = s => `<div class="you t${s.team}"><i></i>나는 ${TN[s.team]}, ${s.team === s.sel ? '선공' : '후공'}</div>`;
  const sides = (G, T) => [0, 1].map(t => { const a = team(G, t); return side(t, `<span class="${a.length > 14 ? 'xs' : ''}">${a.map(id => `<u class="${E.progress(G) && (G.phase === 'pick' ? t === G.sel && (G.hand[id].at || []).length === 3 : G.hand[id].a) ? 'ok' : ''}">${T.nm(id)}</u>`).join(' ')}</span>`, t === G.sel); }).join('');
})(typeof window !== 'undefined' ? window : globalThis);
