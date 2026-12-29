/* 원작 규칙, 퍼즐: 큐브 세기, 네모세기, 대칭 퍼즐, 울타리 치기, 비밀코드, 만국기 */
(function (root, make) { if (typeof module === 'object' && module.exports) make(require('../core.js'), require('../lib/cubes.js'), require('../lib/sym.js'), require('../lib/code.js'), require('../lib/flags.js'), require('../lib/fences.js')); else make(root.DP, root.Cubes, root.Sym, root.Code, root.Flags, root.Fences); })(typeof self !== 'undefined' ? self : this, function (DP, Cubes, Sym, Code, Flags, Fences) {
  'use strict';
  const { range, ranks, sum } = DP, MIN = 60000, LV = [[0, '쉬움'], [1, '보통'], [2, '어려움']], mins = a => a.map(m => [m, m + '분']);
  const MODES = [['single', '단판'], ['sudden', '서든데스'], ['first3', '3선승'], ['first5', '5선승']], need = m => m === 'first3' ? 3 : m === 'first5' ? 5 : 0;
  const clock = ms => { const s = Math.round(ms / 1000); return s >= 60 ? `${Math.floor(s / 60)}분 ${s % 60}초` : `${s}초`; };
  /* 먼저 푸는 사람이 앞서는 퍼즐의 진행. d.make()가 문제를, d.ok(q, a)가 정답인지를 정한다 */
  function* race(T, d) {
    const S = T.S, N = T.n, win = need(T.o.mode), solo = N === 1; Object.assign(S, { wins: Array(N).fill(0), round: 0, pen: 0, miss: 0 });
    for (;;) {
      S.round++; Object.assign(S, { q: d.make(), done: [], lock: {}, out: [], open: false, t0: T.now(), wrong: null, why: {} }); T.say(''); T.pop('');
      if (win) { T.pop(`${S.round}번째 문제`, '', ''); yield T.wait(1800); }
      S.t0 = T.now(); let sudden = false;
      yield T.ask({
        k: 'solve', ms: d.ms, think: d.think, quiet: true, ok: (i, a) => S.lock[i] > T.now() ? false : !!a && typeof a === 'object' && 'a' in a,
        bot: i => S.lock[i] > T.now() ? null : { a: T.rnd() < .84 ? d.right(S.q) : null },
        on: (i, a) => {
          if (d.ok(S.q, a.a)) {
            S.done.push(i); S.time = T.now() - S.t0 + S.pen; T.say(solo ? '' : `${T.nm(i)} 정답, ${S.done.length}위`); if (solo || win || S.done.length + S.out.length >= N) return 'end';
            if (T.o.mode === 'sudden' && !sudden) { sudden = true; T.end = Math.min(T.end, T.now() + d.sudden); T.say(`${T.nm(i)} 정답. 남은 사람은 ${clock(d.sudden)} 안에 풀어야 합니다`); } return 'done';
          }
          S.miss++; if (d.why) S.why[i] = d.why(S.q, a.a); if (solo) { S.pen += d.pen; S.wrong = i; T.say(`틀렸습니다. ${d.pen / 1000}초가 더해집니다`); if (d.max && S.miss >= d.max) { S.fail = true; return 'end'; } return; }
          T.say(`${T.nm(i)} 오답`); if (T.o.pen === 'out') { S.out.push(i); if (S.done.length + S.out.length >= N) return 'end'; return 'done'; } S.lock[i] = T.now() + d.lock;
        }
      });
      S.open = true; S.lock = {};
      if (solo) { T.pop(S.fail ? '실패' : S.done.length ? '해결' : '시간 초과', S.done.length ? `${clock(S.time)} 걸렸습니다` : '', S.done.length ? 'good' : 'bad'); T.say(''); yield T.wait(6000); S.sum = S.done.length ? `기록 ${clock(S.time)}` : '이번에는 풀지 못했습니다'; return [[0]]; }
      if (win) { const w = S.done[0]; if (w != null) S.wins[w]++; T.pop(w == null ? '맞힌 사람이 없습니다' : `${T.nm(w)} 승리`, w == null ? '' : `${S.wins[w]}승`, 'good'); yield T.wait(6000); if (S.wins.some(x => x >= win)) return ranks(N, i => S.wins[i]); if (S.round > 30) return ranks(N, i => S.wins[i]); continue; }
      T.pop('문제 끝', S.done.length ? `1위 ${T.nm(S.done[0])}` : '맞힌 사람이 없습니다', ''); yield T.wait(6500); const rest = range(N).filter(i => !S.done.includes(i)); return S.done.map(i => [i]).concat(rest.length ? [rest] : []);
    }
  }
  const seat = (T, j) => { const S = T.S, r = S.done ? S.done.indexOf(j) : -1, w = need(T.o.mode) ? `${S.wins[j]}승` : ''; return r >= 0 ? `${r + 1}위` : S.out && S.out.includes(j) ? '탈락' : S.lock && S.lock[j] > T.now() ? '잠금' : w || '푸는 중'; };
  const base = (T, i, x) => Object.assign({ lock: T.S.lock[i] > T.now() ? T.S.lock[i] - T.now() : 0, solved: T.S.done.includes(i), dead: T.S.out.includes(i), open: T.S.open, miss: T.S.miss, sum: T.S.sum, round: T.S.round }, x);
  const send = (U, a, txt, dis) => K.do(U.v.lock ? `<span data-lock="${U.v.lock}">${Math.ceil(U.v.lock / 1000)}초 뒤에 다시 낼 수 있습니다</span>` : txt || '제출', { a }, 'go', dis || !U.can || U.v.lock > 0), after = U => U.v.solved ? '<p class="hint">정답입니다. 다른 사람이 풀 때까지 기다립니다.</p>' : U.v.dead ? '<p class="hint">틀렸습니다. 이번 문제에는 더 답할 수 없습니다.</p>' : '';
  const L = (o, i) => o[i];

  /* ---------- 큐브 세기 ---------- */
  DP.add({
    id: 'cube', name: '큐브 세기', min: 1, max: 8, kind: 'race',
    opts: [{ k: 'lv', t: '난이도', v: LV, d: 1 }, { k: 'mode', t: '승리 방식', v: MODES, d: 'single', many: true }],
    rules: [['세기', '큐브가 모두 몇 개인지 센다. 더미는 천천히 저절로 돌아간다'], ['숨은 큐브', '보이지 않는 곳에도 바닥까지 큐브가 채워져 있다. 속이 빈 곳은 없다'], ['틀리면', '20초 동안 답을 낼 수 없다. 혼자 할 때는 기록에 20초가 더해지고, 세 번 틀리면 끝난다'], ['순위', '먼저 맞힌 사람이 앞선다']],
    play: T => race(T, { make: () => Cubes.gen([5, 7, 10][T.o.lv], T.rnd), ok: (q, a) => a === q.count, right: q => q.count, ms: [10, 20, 99][T.o.lv] * MIN, think: [[35e3, 100e3], [80e3, 240e3], [180e3, 600e3]][T.o.lv], lock: 20000, pen: 20000, max: 3, sudden: 60000 }),
    seat, view: (T, i) => base(T, i, { q: { n: T.S.q.n, h: T.S.q.h }, count: T.S.open ? T.S.q.count : null }),
    draw(U) {
      const v = U.v, u = U.ui, n = v.q.n; if (u.in == null) u.in = '';
      const steps = v.open ? `<div class="layers">${range(Math.max(...v.q.h.map(r => Math.max(...r))), z => `<span>${z + 1}층 <b>${v.q.h.reduce((s, r) => s + r.filter(x => x > z).length, 0)}</b></span>`).join('')}</div>` : '';
      return `<canvas class="cube" data-cv="cube" width="760" height="700"></canvas>` + (v.open ? `<p class="ans">모두 <b>${v.count}</b>개</p>${steps}` : after(U) || (U.me < 0 ? '' : `<output class="pad-out">${u.in || '<i>몇 개일까요</i>'}</output>${K.pad('num')}${send(U, u.in ? +u.in : null, '', !u.in)}`));
    },
    tap: { num: (U, a) => { const u = U.ui; u.in = a === '<' ? u.in.slice(0, -1) : (u.in + a).slice(0, 4).replace(/^0+/, ''); } },
    paint: { cube(g, w, h, U, t) { const v = U.v, a = .7 + Math.round(t * .00024 / .008) * .008; /* 한 바퀴에 26초쯤 */ const top = Math.max(...v.q.h.map(r => Math.max(...r))), cut = v.open ? (t / 700 % (top + 3) | 0) + 1 : null; const key = a.toFixed(3) + cut + v.round + v.open; if (g._k === key) return; g._k = key; Cubes.paint(g, w, h, v.q, a, cut != null && cut < top ? cut : null, v.open); } }
  });

  /* ---------- 네모세기 ---------- */
  function makeRect(lv, rnd, ti) {
    const I = k => Math.floor(rnd() * k), n = [4, 5, 6][Math.min(2, lv + (ti > 2 ? 1 : 0))];
    for (;;) {
      const g = range(n, () => range(n, () => rnd() < [.06, .1, .12][lv] ? 0 : 1 + I(9))), all = []; for (let a = 0; a < n; a++) for (let b = a; b < n; b++) for (let c = 0; c < n; c++) for (let d = c; d < n; d++) { let s = 0; for (let y = a; y <= b; y++) for (let x = c; x <= d; x++) s += g[y][x]; if ((b > a || d > c) || g[a][c]) all.push([a, b, c, d, s]); }
      const op = ti < 2 ? '=' : ['=', '≤', '≥'][I(3)], t = op === '=' ? 6 + I(14 + lv * 8) : op === '≤' ? 5 + I(5) : Math.round(sum(all.map(x => x[4])) / all.length * 2.2) + I(20), hit = all.filter(x => op === '=' ? x[4] === t : op === '≤' ? x[4] <= t : x[4] >= t);
      if (hit.length >= 3 && hit.length <= [9, 12, 16][lv]) return { n, g, op, t, hit: hit.map(x => x.slice(0, 4)) };
    }
  }
  DP.add({
    id: 'rect', name: '네모세기', min: 1, max: 8, kind: 'race',
    opts: [{ k: 'count', t: '문제 수', v: [[5, '5문제'], [7, '7문제'], [10, '10문제']], d: 5 }, { k: 'ms', t: '한 문제 시간', v: mins([3, 5, 7]), d: 5 }, { k: 'lv', t: '난이도', v: LV, d: 1 }],
    rules: [['찾기', '판 위에 그릴 수 있는 네모 가운데, 안에 든 숫자를 모두 더한 값이 목표 숫자와 같은 것을 찾는다. 그런 네모가 몇 개인지 센다'], ['한 칸도 네모', '숫자가 있는 한 칸도 네모다. 빈칸은 0으로 센다'], ['답은 한 번', '문제마다 답은 한 번만 낼 수 있다'], ['순위', '많이 맞힌 사람이 이긴다. 맞힌 수가 같으면 다시 겨루어 먼저 맞힌 사람이 앞선다']],
    * play(T) {
      const S = T.S, N = T.n; S.pt = Array(N).fill(0); S.t = 0; S.round = 0;
      const one = function* (who, tie) { Object.assign(S, { q: makeRect(T.o.lv, T.rnd, S.round), open: false, got: {}, who, tie }); S.round++; const order = []; yield T.ask({ k: 'solve', who, ms: T.o.ms * MIN, quiet: true, think: [45e3, 130e3], ok: (i, a) => Number.isInteger(a) && a >= 0 && a < 1000, bot: () => T.rnd() < .7 ? S.q.hit.length : S.q.hit.length + 1 + T.int(2), on: (i, a) => { S.got[i] = a; if (a === S.q.hit.length) { order.push(i); if (tie) return 'end'; } return 'done'; } }); S.open = true; return order; };
      for (let r = 0; r < T.o.count; r++) { T.say(`${r + 1} / ${T.o.count} 문제`); const o = yield* one(range(N)); o.forEach(i => S.pt[i]++); T.pop(`정답 ${S.q.hit.length}개`, o.length ? `맞힌 사람 ${o.map(T.nm, T).join(', ')}` : '맞힌 사람이 없습니다', ''); yield T.wait(7000); }
      const out = []; for (const g of ranks(N, i => S.pt[i])) { let left = g.slice(), k = 0; while (left.length > 1 && k++ < 6) { T.pop('재대결', left.map(T.nm, T).join(', '), ''); yield T.wait(3000); T.pop(''); T.say('먼저 맞힌 사람이 앞섭니다'); const o = yield* one(left, true); if (o.length) { out.push([o[0]]); left = left.filter(i => i !== o[0]); } T.pop(`정답 ${S.q.hit.length}개`, o.length ? T.nm(o[0]) : '맞힌 사람이 없습니다', ''); yield T.wait(5000); } if (left.length) out.push(left); } return out;
    },
    seat: (T, j) => T.S.pt ? `${T.S.pt[j]}문제${T.S.got && j in T.S.got && !T.S.open ? ', 냈음' : ''}` : '',
    view: (T, i) => ({ q: { n: T.S.q.n, g: T.S.q.g, op: T.S.q.op, t: T.S.q.t, hit: T.S.open ? T.S.q.hit : null }, mine: T.S.got[i], open: T.S.open, in: T.S.who.includes(i) }),
    draw(U) {
      const v = U.v, q = v.q, u = U.ui; u.in = u.in || ''; u.m = u.m || []; const show = v.open ? q.hit : u.m, k = v.open ? (u.k || 0) % Math.max(1, q.hit.length) : u.sel, r = show[k], p = u.p, w = 100 / q.n, box = (r, c) => `<i class="rc ${c}" style="left:${r[2] * w}%;top:${r[0] * w}%;width:${(r[3] - r[2] + 1) * w}%;height:${(r[1] - r[0] + 1) * w}%"></i>`, s = r ? sum(range(r[1] - r[0] + 1).flatMap(y => range(r[3] - r[2] + 1).map(x => q.g[r[0] + y][r[2] + x]))) : null;
      return `<p class="target">숫자의 합이 <b>${q.t}</b>${q.op === '=' ? '인' : q.op === '≤' ? ' 이하인' : ' 이상인'} 네모는 몇 개일까요</p><div class="grid sq" style="--n:${q.n}">${q.g.map((row, y) => row.map((x, c) => `<button class="cell${p && p[0] === y && p[1] === c ? ' on' : ''}" data-ui="mark" data-v="${y},${c}"${v.open ? ' disabled' : ''}>${x || ''}</button>`).join('')).join('')}${show.map((r, i) => i === k ? '' : box(r, 'thin')).join('')}${r ? box(r, 'hot') : ''}</div>`
        + (v.open ? `<div class="row tight">${K.ui('이전 네모', 'see', -1)}<b class="mid">${q.hit.length ? k + 1 : 0} / ${q.hit.length}</b>${K.ui('다음 네모', 'see', 1)}</div>${v.mine != null ? `<p class="hint">내 답 ${v.mine}개</p>` : ''}` : `<div class="row tight"><span class="mid">표시 ${u.m.length}개${s != null ? `, 합 ${s}` : ''}</span>${K.ui('하나 지우기', 'undo', '', '', !u.m.length)}</div><p class="hint">두 칸을 누르면 그 사이가 네모로 표시됩니다.</p>${v.mine != null ? `<p class="hint">${v.mine}개로 냈습니다.</p>` : U.can ? `<output class="pad-out">${u.in || '<i>모두 몇 개</i>'}</output>${K.pad('num')}${K.do('답 내기', u.in ? +u.in : null, 'go', !u.in)}` : ''}`);
    },
    tap: { num: (U, a) => { const u = U.ui; u.in = a === '<' ? u.in.slice(0, -1) : (u.in + a).slice(0, 3); }, see: (U, a) => { const n = U.v.q.hit.length || 1; U.ui.k = ((U.ui.k || 0) + +a + n) % n; }, undo: U => { const u = U.ui; u.m.splice(u.sel == null ? -1 : u.sel, 1); u.sel = u.m.length ? u.m.length - 1 : null; u.p = null; }, mark: (U, a) => { const u = U.ui, c = a.split(',').map(Number); if (!u.p) { u.p = c; return; } const r = [Math.min(u.p[0], c[0]), Math.max(u.p[0], c[0]), Math.min(u.p[1], c[1]), Math.max(u.p[1], c[1])]; u.p = null; const i = u.m.findIndex(x => x.join() === r.join()); if (i >= 0) u.sel = i; else { u.m.push(r); u.sel = u.m.length - 1; } } }
  });

  /* ---------- 대칭 퍼즐 ----------
     조각을 끌면 옮겨지고, 둘레의 고리를 잡고 돌리면 돌아간다. 두 손가락으로 비틀어도 돌아간다. 판 밖으로 끌어내면 빠진다. */
  const symUI = { N: 9, get: (u, f, q) => { u.pos = u.pos || {}; return u.pos[f] || (u.pos[f] = q.p.map(() => null)); } }, size = c => [Math.max(...c.map(p => p[0])) + 1, Math.max(...c.map(p => p[1])) + 1];
  const shape = (c, i, x, y) => c.map(([a, b]) => `<rect class="p${i}" x="${x + a + .03}" y="${y + b + .03}" width=".94" height=".94" rx=".1"/>`).join('');
  function symDraw(U, qs, o) {
    const u = U.ui; u.f = u.f || 0; if (u.pc == null) u.pc = 0; const q = qs[u.f], pos = symUI.get(u, u.f, q), N = symUI.N, sol = o.sol, use = sol ? q.at.map(a => ({ x: a.x + 1, y: a.y + 1, r: a.r })) : pos, at = {}, bad = new Set(); Sym.cells(q, use).forEach(([x, y, i]) => { const k = x + ',' + y; if (at[k] != null) bad.add(k); at[k] = i; }); const n = pos.filter(Boolean).length, me = !sol && pos[u.pc]; let ring = '';
    if (me) { const [w, h] = size(Sym.rot(q.p[u.pc], me.r)), cx = me.x + w / 2, cy = me.y + h / 2, R = Math.hypot(w, h) / 2 + .55, a = Math.atan2(N / 2 - cy, N / 2 - cx) || 0; ring = `<g class="ring" data-ring="1"><circle class="hit" cx="${cx}" cy="${cy}" r="${R}"/><circle class="ln" cx="${cx}" cy="${cy}" r="${R}"/><circle class="kn" cx="${(cx + R * Math.cos(a)).toFixed(2)}" cy="${(cy + R * Math.sin(a)).toFixed(2)}" r=".36"/></g>`; }
    return `${qs.length > 1 ? `<div class="tabs">${qs.map((_, i) => K.ui(`${i + 1}번`, 'fig', i, `${u.f === i ? 'on' : ''}${!sol && u.pos[i] && u.pos[i].every(Boolean) ? ' full' : ''}`)).join('')}</div>` : ''}<div class="symw col${u.f % 5}"><svg class="symb" viewBox="-.12 -.12 ${N + .24} ${N + .24}"${sol ? '' : ' data-sym="1"'}><g class="ce">${range(N * N, k => `<rect x="${k % N + .03}" y="${(k / N | 0) + .03}" width=".94" height=".94" rx=".08"${sol ? '' : ` data-ui="put" data-v="${k % N},${k / N | 0}"`}/>`).join('')}</g>${use.map((a, i) => a ? `<g class="pz${i === u.pc && !sol ? ' sel' : ''}" data-pz="${i}">${shape(Sym.rot(q.p[i], a.r), i, a.x, a.y)}</g>` : '').join('')}${sol ? `<path class="axs" d="M${Sym.fold(q, 1).join(' ')}"/>` : ''}${[...bad].map(k => { const [x, y] = k.split(',').map(Number); return `<rect class="bad" x="${x + .03}" y="${y + .03}" width=".94" height=".94" rx=".1"/>`; }).join('')}${ring}</svg></div>`
      + (sol ? '' : `<div class="tray col${u.f % 5}">${q.p.map((p, i) => { const r = Sym.rot(p, pos[i] ? pos[i].r : (u.rr || {})[u.f + '.' + i] || 0), [w, h] = size(r), z = Math.max(w, h, 3); return `<button class="pc${u.pc === i ? ' on' : ''}${pos[i] ? ' used' : ''}" data-ui="sel" data-v="${i}" data-tray="${i}" aria-label="조각 ${i + 1}"><svg viewBox="${(w - z) / 2 - .1} ${(h - z) / 2 - .1} ${z + .2} ${z + .2}">${shape(r, i, 0, 0)}</svg></button>`; }).join('')}</div><p class="hint${o.why ? ' why' : ''}">${o.why ? o.why : n ? '조각을 끌면 옮겨지고, <b>둘레의 고리</b>를 잡고 돌리면 돌아갑니다.' : '조각을 판으로 끌어다 놓으세요.'}</p>`);
  }
  const symFit = (q, i, o) => { const [w, h] = size(Sym.rot(q.p[i], o.r)); return { r: o.r, x: Math.max(0, Math.min(symUI.N - w, o.x)), y: Math.max(0, Math.min(symUI.N - h, o.y)) }; };
  const symTap = qsOf => {
    const get = U => { const u = U.ui, q = qsOf(U)[u.f]; return [u, q, symUI.get(u, u.f, q)]; };
    return {
      fig: (U, a) => { U.ui.f = +a; U.ui.pc = 0; }, sel: (U, a) => { U.ui.pc = +a; },
      /* 판을 누르면: 고른 조각이 아직 밖에 있을 때만 그 자리에 놓는다 */
      put: (U, a) => { const [u, q, pos] = get(U), [x, y] = a.split(',').map(Number); if (pos[u.pc]) return; const r = (u.rr || {})[u.f + '.' + u.pc] || 0, [w, h] = size(Sym.rot(q.p[u.pc], r)); pos[u.pc] = symFit(q, u.pc, { r, x: x - (w - 1 >> 1), y: y - (h - 1 >> 1) }); },
      /* 끌어서 옮기기: 조각|왼쪽|위쪽 */
      move: (U, a) => { const [u, q, pos] = get(U), [i, x, y] = a.split('|').map(Number); u.pc = i; if (pos[i]) pos[i] = symFit(q, i, { r: pos[i].r, x, y }); },
      nud: (U, a) => { const [u, q, pos] = get(U), [x, y] = a.split('|').map(Number), o = pos[u.pc]; if (o) pos[u.pc] = symFit(q, u.pc, { r: o.r, x: o.x + x, y: o.y + y }); },
      off: (U, a) => { const [u, , pos] = get(U); u.pc = +a; if (pos[+a]) { u.rr = u.rr || {}; u.rr[u.f + '.' + a] = pos[+a].r; } pos[+a] = null; },
      spin: (U, a) => { const [u, q, pos] = get(U), o = pos[u.pc], k = u.f + '.' + u.pc; if (!o) { u.rr = u.rr || {}; u.rr[k] = ((u.rr[k] || 0) + +a + 4) % 4; return; } const A = size(Sym.rot(q.p[u.pc], o.r)), r = (o.r + +a + 4) % 4, B = size(Sym.rot(q.p[u.pc], r)); pos[u.pc] = symFit(q, u.pc, { r, x: Math.round(o.x + (A[0] - B[0]) / 2 - .01), y: Math.round(o.y + (A[1] - B[1]) / 2 - .01) }); }
    };
  };
  /* 잡고 끌기와 돌리기. 손을 떼면 K.tap(이름, 값)으로 알린다. 화면을 다시 그리는 일은 부르는 쪽이 한다. */
  if (typeof document !== 'undefined') {
    let d = null; const pts = new Map(), ang = (x, y, cx, cy) => Math.atan2(y - cy, x - cx) * 180 / Math.PI, wrap = a => ((a + 540) % 360) - 180, svgAt = () => document.querySelector('svg[data-sym]');
    const scale = s => { const r = s.getBoundingClientRect(), z = r.width / s.viewBox.baseVal.width; return { z, x: r.left - s.viewBox.baseVal.x * z, y: r.top - s.viewBox.baseVal.y * z, r }; };
    const box = g => { const b = g.getBBox(); return { x: Math.round(b.x - .03), y: Math.round(b.y - .03), w: Math.round(b.width + .06), h: Math.round(b.height + .06) }; };
    function begin(i, g, svg, mode, e) { const S = scale(svg), b = box(g); d = { i, g, svg, S, b, mode, id: e.pointerId, x0: e.clientX, y0: e.clientY, dx: 0, dy: 0, a: 0, moved: false, cx: S.x + (b.x + b.w / 2) * S.z, cy: S.y + (b.y + b.h / 2) * S.z }; d.last = ang(e.clientX, e.clientY, d.cx, d.cy); g.classList.add('hold'); }
    addEventListener('pointerdown', e => {
      const svg = svgAt(); if (!svg || !K.tap || e.button > 0) return; pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (d && !d.ghost && pts.size === 2) { d.mode = 'twist'; const [a, b] = [...pts.values()]; d.last = ang(b[0], b[1], a[0], a[1]); d.moved = true; e.preventDefault(); return; } if (d) return;
      const ring = e.target.closest('[data-ring]'), pz = e.target.closest('[data-pz]'), tr = e.target.closest('[data-tray]');
      if (pz && svg.contains(pz)) { begin(+pz.dataset.pz, pz, svg, 'move', e); e.preventDefault(); } else if (ring) { const g = svg.querySelector('.pz.sel'); if (g) { begin(+g.dataset.pz, g, svg, 'turn', e); e.preventDefault(); } }
      else if (tr && !tr.classList.contains('used')) { d = { tray: tr, i: +tr.dataset.tray, svg, id: e.pointerId, x0: e.clientX, y0: e.clientY, moved: false }; }
    }, { passive: false });
    addEventListener('pointermove', e => {
      if (pts.has(e.pointerId)) pts.set(e.pointerId, [e.clientX, e.clientY]); if (!d) return; if (d.mode !== 'twist' && e.pointerId !== d.id) return; const far = Math.hypot(e.clientX - d.x0, e.clientY - d.y0) > 6;
      if (d.tray && !d.ghost) { if (!far) return; const S = scale(d.svg), v = d.tray.querySelector('svg'), g = document.createElement('div'); g.className = `symg ${d.tray.parentNode.className}`; const n = d.svg.ownerDocument, bb = v.getBBox(); d.w = Math.round(bb.width + .06); d.h = Math.round(bb.height + .06); g.innerHTML = `<svg viewBox="0 0 ${d.w} ${d.h}" width="${d.w * S.z}" height="${d.h * S.z}">${v.innerHTML}</svg>`; n.body.append(g); d.ghost = g; d.S = S; d.moved = true; }
      if (d.ghost) { d.gx = e.clientX - d.w * d.S.z / 2; d.gy = e.clientY - d.h * d.S.z / 2 - (e.pointerType === 'touch' ? 34 : 0); d.ghost.style.transform = `translate(${d.gx}px,${d.gy}px)`; return; }
      if (d.mode === 'move') { if (!d.moved && !far) return; d.moved = true; d.dx = (e.clientX - d.x0) / d.S.z; d.dy = (e.clientY - d.y0) / d.S.z; } else { d.moved = true; let a; if (d.mode === 'twist') { const [p, q] = [...pts.values()]; if (!q) return; a = ang(q[0], q[1], p[0], p[1]); } else a = ang(e.clientX, e.clientY, d.cx, d.cy); d.a += wrap(a - d.last); d.last = a; }
      const t = `translate(${d.dx} ${d.dy}) rotate(${d.a} ${d.b.x + d.b.w / 2} ${d.b.y + d.b.h / 2})`; d.g.setAttribute('transform', t); const R = d.svg.querySelector('.ring'); if (R) { if (d.g.classList.contains('sel')) R.setAttribute('transform', t); else R.style.opacity = 0; }
    });
    const end = e => {
      pts.delete(e.pointerId); if (!d || (d.mode !== 'twist' && e.pointerId !== d.id)) return; const c = d; d = null; if (c.ghost) c.ghost.remove(); if (c.g) { c.g.classList.remove('hold'); }
      const quiet = () => { const f = x => { x.stopPropagation(); x.preventDefault(); }; addEventListener('click', f, { capture: true, once: true }); setTimeout(() => removeEventListener('click', f, true), 60); }; if (e.type === 'pointercancel') { if (c.g) { c.g.removeAttribute('transform'); K.tap('sel', c.i); } return; }
      if (c.tray) { if (!c.ghost) return; quiet(); const x = Math.round((c.gx - c.S.x) / c.S.z), y = Math.round((c.gy - c.S.y) / c.S.z), N = symUI.N; if (x > -c.w && y > -c.h && x < N && y < N) { K.tap('sel', c.i); K.tap('put', `${x + (c.w - 1 >> 1)},${y + (c.h - 1 >> 1)}`); } return; }
      if (!c.moved) return K.tap('sel', c.i); quiet(); c.g.removeAttribute('transform'); const R = c.svg.querySelector('.ring'); if (R) { R.removeAttribute('transform'); R.style.opacity = ''; } K.tap('sel', c.i); if (c.mode !== 'move') return K.tap('spin', Math.round(c.a / 90) % 4); const x = c.b.x + c.dx, y = c.b.y + c.dy, N = symUI.N; if (x + c.b.w / 2 < -.3 || y + c.b.h / 2 < -.3 || x + c.b.w / 2 > N + .3 || y + c.b.h / 2 > N + .3) K.tap('off', c.i); else K.tap('move', `${c.i}|${Math.round(x)}|${Math.round(y)}`);
    };
    addEventListener('pointerup', end); addEventListener('pointercancel', end);
    addEventListener('keydown', e => { if (!svgAt() || !K.tap || /INPUT/.test(e.target.tagName)) return; const m = { ArrowLeft: '-1|0', ArrowRight: '1|0', ArrowUp: '0|-1', ArrowDown: '0|1' }[e.key]; if (m) { e.preventDefault(); K.tap('nud', m); } else if (e.key === 'r' || e.key === 'R') K.tap('spin', 1); });
  }
  DP.add({
    id: 'symmetry', name: '대칭 퍼즐', min: 1, max: 8, kind: 'race',
    opts: [{ k: 'fig', t: '도형 개수', v: [[1, '1개'], [3, '3개'], [5, '5개']], d: 3 }, { k: 'ms', t: '제한 시간', v: mins([10, 20, 30]), d: 20 }, { k: 'lv', t: '난이도', v: [[3, '섞기'], ...LV], d: 3 }, { k: 'mode', t: '승리 방식', v: MODES.slice(0, 2), d: 'single', many: true }],
    rules: [['붙이기', '같은 색 조각을 모두 써서 한 덩어리로 붙인다'], ['대칭', '만든 모양을 반으로 접었을 때 양쪽이 정확히 겹쳐야 한다. 세로, 가로, 대각선 어느 쪽으로 접어도 된다'], ['돌리기', '조각 둘레의 고리를 잡고 돌린다. 조각을 뒤집을 수는 없다'], ['틀리면', '20초 동안 다시 낼 수 없다. 혼자 할 때는 기록에 20초가 더해진다']],
    play: T => race(T, { make: () => { const seen = []; return range(T.o.fig, i => Sym.gen(T.o.lv === 3 ? Math.min(2, Math.round(i * 2 / Math.max(1, T.o.fig - 1))) : T.o.lv, T.rnd, seen)); }, why: (qs, a) => { const w = qs.map((q, i) => a && Sym.check(q, a[i]) ? 0 : i + 1).filter(Boolean); return qs.length > 1 ? `방금 낸 답에서 ${w.join('번, ')}번 도형이 대칭이 아닙니다.` : '방금 낸 도형은 어느 쪽으로 접어도 겹치지 않습니다.'; }, ok: (qs, a) => Array.isArray(a) && a.length === qs.length && qs.every((q, i) => Sym.check(q, a[i])), right: qs => qs.map(q => q.at), ms: T.o.ms * MIN, think: [60e3 * T.o.fig, 170e3 * T.o.fig], lock: 20000, pen: 20000, max: 0, sudden: 120000 }),
    seat, view: (T, i) => base(T, i, { q: T.S.q.map(q => T.S.open ? { p: q.p, at: q.at, ax: q.ax } : { p: q.p }), why: T.S.open || !T.S.why ? '' : T.S.why[i] || '' }),
    draw(U) { const v = U.v, u = U.ui; const h = symDraw(U, v.q, { sol: v.open, why: v.why }), all = !v.open && v.q.map((q, i) => symUI.get(u, i, q)), full = all && all.every(p => p.every(Boolean)), k = full ? v.q.findIndex((q, i) => Sym.flaw(q, all[i])) : -1; return h + (v.open ? '<p class="hint">이렇게 놓고 점선으로 접으면 양쪽이 겹칩니다.</p>' : after(U) || (U.me < 0 ? '' : send(U, all, k >= 0 ? `${v.q.length > 1 ? `${k + 1}번 도형의 ` : ''}${Sym.flaw(v.q[k], all[k])}` : '완성했습니다', !full || k >= 0))); },
    tap: symTap(U => U.v.q)
  });

  /* ---------- 울타리 치기 ---------- */
  const eid = { H: (n, y, x) => y * n + x, V: (n, y, x) => (n + 1) * n + y * (n + 1) + x };
  function fenceOk(q, a) {
    const n = q.n; if (typeof a !== 'string' || a.length !== 2 * n * (n + 1)) return false; const on = i => a[i] === '1', deg = {}, adj = {}; let m = 0, first = null;
    const add = (e, p, r) => { if (!on(e)) return; m++; (adj[p] = adj[p] || []).push(r); (adj[r] = adj[r] || []).push(p); first = p; };
    for (let y = 0; y <= n; y++) for (let x = 0; x < n; x++) add(eid.H(n, y, x), y * (n + 1) + x, y * (n + 1) + x + 1); for (let y = 0; y < n; y++) for (let x = 0; x <= n; x++) add(eid.V(n, y, x), y * (n + 1) + x, (y + 1) * (n + 1) + x);
    if (!m || Object.values(adj).some(l => l.length !== 2)) return false; for (let i = 0; i < n * n; i++) { const c = q.c[i]; if (c === '.') continue; const y = i / n | 0, x = i % n; if (on(eid.H(n, y, x)) + on(eid.H(n, y + 1, x)) + on(eid.V(n, y, x)) + on(eid.V(n, y, x + 1)) !== +c) return false; }
    let p = first, prev = null, k = 0; do { const nx = adj[p][0] === prev && adj[p][1] !== prev ? adj[p][1] : adj[p][0] !== prev ? adj[p][0] : adj[p][1]; prev = p; p = nx; k++; } while (p !== first && k <= m); return k === m;
  }
  /* 완성한 고리를 한 붓으로 잇는 길 */
  function fenceRing(n, e, px) { const adj = {}, add = (a, b) => { (adj[a] = adj[a] || []).push(b); (adj[b] = adj[b] || []).push(a); }, w = n + 1; for (let y = 0; y <= n; y++) for (let x = 0; x < n; x++) if (e[eid.H(n, y, x)] === '1') add(y * w + x, y * w + x + 1); for (let y = 0; y < n; y++) for (let x = 0; x <= n; x++) if (e[eid.V(n, y, x)] === '1') add(y * w + x, y * w + w + x); const s = +Object.keys(adj)[0], o = [s]; let p = s, q = -1; for (let k = 0; k < 600; k++) { const x = adj[p].find(z => z !== q); q = p; p = x; if (p === s || p == null) break; o.push(p); } return 'M' + o.map(i => `${px(i % w)} ${px(i / w | 0)}`).join('L') + 'Z'; }
  /* 판을 만지는 법: 점에서 점으로 끌면 울타리가 이어지고, 두 점 사이를 누르면 하나씩 긋거나 지운다. 오른쪽 단추는 막힘 표시. 두 손가락으로 크게 보고 옮긴다. */
  const fenceUI = { z: 1, x: 0, y: 0, W: 0, r: null, view(n, W, r) { if (this.W !== W || this.r !== r) { this.z = 1; this.x = this.y = 0; this.W = W; this.r = r; } const w = W / this.z; this.x = Math.max(0, Math.min(W - w, this.x)); this.y = Math.max(0, Math.min(W - w, this.y)); return `${this.x.toFixed(1)} ${this.y.toFixed(1)} ${w.toFixed(1)} ${w.toFixed(1)}`; }, zoom(n) { const to = this.z > 1 ? 1 : n > 11 ? 2 : 1.7, c = this.W / this.z / 2; const cx = this.x + c, cy = this.y + c; this.z = to; this.x = cx - this.W / to / 2; this.y = cy - this.W / to / 2; } };
  if (typeof document !== 'undefined') {
    const S = 60, G = 24, ps = new Map(); let c = null, pin = null; const svg = () => document.querySelector('svg[data-fen]'), at = (s, e) => { const r = s.getBoundingClientRect(), b = s.viewBox.baseVal, k = Math.min(r.width / b.width, r.height / b.height); return [(b.x + (e.clientX - r.left - (r.width - b.width * k) / 2) / k - G) / S, (b.y + (e.clientY - r.top - (r.height - b.height * k) / 2) / k - G) / S]; };
    const dot = (p, n, tol) => { const x = Math.round(p[0]), y = Math.round(p[1]); return x >= 0 && y >= 0 && x <= n && y <= n && Math.hypot(p[0] - x, p[1] - y) < tol ? [x, y] : null; };
    const edge = (p, n, tol) => { let best = null, d = tol; const t = (id, x0, y0, h) => { const q = h ? Math.hypot(Math.max(0, Math.abs(p[0] - x0 - .5) - .3), p[1] - y0) : Math.hypot(p[0] - x0, Math.max(0, Math.abs(p[1] - y0 - .5) - .3)); if (q < d) { d = q; best = id; } }, X = Math.floor(p[0]), Y = Math.floor(p[1]); for (let y = Y - 1; y <= Y + 2; y++) for (let x = X - 1; x <= X + 2; x++) { if (y >= 0 && y <= n && x >= 0 && x < n) t(eid.H(n, y, x), x, y, true); if (y >= 0 && y < n && x >= 0 && x <= n) t(eid.V(n, y, x), x, y, false); } return best; };
    const path = (a, b, n) => { const o = []; if (a[1] === b[1]) for (let x = Math.min(a[0], b[0]); x < Math.max(a[0], b[0]); x++) o.push(eid.H(n, a[1], x)); else if (a[0] === b[0]) for (let y = Math.min(a[1], b[1]); y < Math.max(a[1], b[1]); y++) o.push(eid.V(n, y, a[0])); return o; };
    const put = ids => { K.tap('fen', `${ids.join()}|${c.alt}|${c.n0 ? 0 : 1}`); c.n0 = 1; }, rub = p => { const s = svg(), l = s && s.querySelector('.rub'); if (!l) return; if (!p || !c || !c.dot) return l.setAttribute('visibility', 'hidden'); for (const [k, v] of [['x1', G + c.dot[0] * S], ['y1', G + c.dot[1] * S], ['x2', G + p[0] * S], ['y2', G + p[1] * S]]) l.setAttribute(k, v); l.setAttribute('visibility', 'visible'); };
    document.addEventListener('pointerdown', e => { const s = e.target.closest && e.target.closest('svg[data-fen]'); if (!s || !K.tap) return; e.preventDefault(); ps.set(e.pointerId, e); if (ps.size === 2) { if (c && c.n0) K.tap('undo', ''); c = null; const [a, b] = [...ps.values()], r = s.getBoundingClientRect(); pin = { d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), z: fenceUI.z, m: at(s, { clientX: (a.clientX + b.clientX) / 2, clientY: (a.clientY + b.clientY) / 2 }), r }; return; } if (ps.size > 2) return;
      const n = +s.dataset.fen, p = at(s, e); c = { n, alt: e.button === 2 ? 1 : 0, id: e.pointerId, last: null }; if (s.dataset.tool !== 'er' && (c.dot = dot(p, n, .2))) return rub(p); const i = edge(p, n, .48); if (i != null) { c.last = i; put([i]); } });
    addEventListener('pointermove', e => { if (!ps.has(e.pointerId)) return; ps.set(e.pointerId, e); const s = svg(); if (!s) return; if (pin && ps.size === 2) { const [a, b] = [...ps.values()], z = Math.max(1, Math.min(3, pin.z * Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) / pin.d)), w = fenceUI.W / z, k = w / pin.r.width; fenceUI.z = z; fenceUI.x = G + pin.m[0] * S - ((a.clientX + b.clientX) / 2 - pin.r.left) * k; fenceUI.y = G + pin.m[1] * S - ((a.clientY + b.clientY) / 2 - pin.r.top) * k; s.setAttribute('viewBox', fenceUI.view(c, fenceUI.W, fenceUI.r)); return; } if (!c || c.id !== e.pointerId) return;
      const p = at(s, e); if (c.dot) { const d = dot(p, c.n, .35); if (d && (d[0] !== c.dot[0] || d[1] !== c.dot[1])) { const o = path(c.dot, d, c.n); if (o.length) { put(o); c.dot = d; } } return rub(p); } const i = edge(p, c.n, .26); if (i != null && i !== c.last) { c.last = i; put([i]); } }, { passive: true });
    const end = e => { if (!ps.delete(e.pointerId)) return; if (pin) { if (!ps.size) { pin = null; K.tap('nop', ''); } return; } if (c && c.id === e.pointerId) { rub(); c = null; } }; addEventListener('pointerup', end); addEventListener('pointercancel', end); document.addEventListener('contextmenu', e => { if (e.target.closest && e.target.closest('svg[data-fen]')) e.preventDefault(); });
  }
  const FS = [[5, 15], [7, 15], [10, 30], [12, 99], [15, 99]];
  DP.add({
    id: 'fence', name: '울타리 치기', min: 1, max: 8, kind: 'race',
    opts: [{ k: 'lv', t: '크기', v: [[0, '5×5'], [1, '7×7'], [2, '10×10'], [3, '12×12'], [4, '15×15']], d: 1 }, { k: 'mode', t: '승리 방식', v: MODES, d: 'single', many: true }, { k: 'pen', t: '틀리면', v: [['out', '탈락'], ['lock', '20초 잠금']], d: 'out', many: true }],
    rules: [['선을 긋는다', '점에서 점으로 끌면 울타리가 이어진다. 두 점 사이를 눌러 하나씩 긋거나 지울 수도 있다'], ['숫자', '칸 안의 숫자는 그 칸을 둘러싼 선의 개수다'], ['고리 하나', '모든 선은 끊기지 않는 고리 하나로 이어져야 한다. 갈라지거나 둘로 나뉘면 안 된다'], ['제출', '완성하면 낸다. 틀리면 그 문제에서 탈락하거나 20초 동안 잠긴다']],
    play: T => race(T, { make: () => { const n = FS[T.o.lv][0], c = Fences.pick(n, T.rnd); return { n, c: c.c, a: c.a }; }, ok: fenceOk, right: q => q.a, ms: FS[T.o.lv][1] * MIN, think: [[60e3, 180e3], [150e3, 400e3], [400e3, 1000e3], [600e3, 1500e3], [900e3, 2400e3]][T.o.lv], lock: 20000, pen: 30000, max: 3, sudden: [60, 90, 180, 240, 300][T.o.lv] * 1000 }),
    seat, view: (T, i) => base(T, i, { q: { n: T.S.q.n, c: T.S.q.c }, a: T.S.open ? T.S.q.a : null }),
    draw(U) {
      const v = U.v, u = U.ui, n = v.q.n, E = 2 * n * (n + 1), S = 60, G = 24, W = n * S + 2 * G, px = k => G + k * S; u.e = u.e || '0'.repeat(E); u.t = u.t || 'ln'; const me = U.me >= 0, solved = v.solved, how = v.open ? me && /1/.test(u.e) && !solved ? u.cmp || 'all' : 'ans' : 'mine';
      const seg = i => { const h = i < (n + 1) * n, y = h ? i / n | 0 : (i - (n + 1) * n) / (n + 1) | 0, x = h ? i % n : (i - (n + 1) * n) % (n + 1); return h ? [x, y, x + 1, y] : [x, y, x, y + 1]; }, line = (i, c, st) => { const p = seg(i); return `<path class="ln ${c}" data-k="${c[0]}${i}"${st || ''} d="M${px(p[0])} ${px(p[1])}L${px(p[2])} ${px(p[3])}"/>`; };
      const L = [], on = (e, i) => e && e[i] === '1'; for (let i = 0; i < E; i++) { const p = seg(i), mx = (px(p[0]) + px(p[2])) / 2, my = (px(p[1]) + px(p[3])) / 2; if (how === 'all') { if (on(v.a, i)) L.push(line(i, on(u.e, i) ? 'gold' : 'miss')); else if (on(u.e, i)) L.push(line(i, 'bad')); } else if (how === 'mine') { if (on(u.e, i)) L.push(line(i, solved ? 'gold' : 'mine')); else if (u.e[i] === '2' && !v.open) L.push(`<path class="xx" data-k="x${i}" d="M${mx - 6} ${my - 6}l12 12M${mx + 6} ${my - 6}l-12 12"/>`); } }
      const loop = how === 'ans' ? v.a : solved && !v.open ? u.e : '', ring = loop && /1/.test(loop) ? fenceRing(n, loop, px) : '';
      const ends = {}; if (how === 'mine' && !solved && !v.open) for (let i = 0; i < E; i++) if (on(u.e, i)) { const p = seg(i); for (const k of [p[0] + ',' + p[1], p[2] + ',' + p[3]]) ends[k] = (ends[k] || 0) + 1; }
      const open = Object.keys(ends).filter(k => ends[k] === 1).map(k => { const [x, y] = k.split(','); return `<circle class="end" data-k="e${k}" cx="${px(+x)}" cy="${px(+y)}" r="8"/>`; }).join(''), dots = range((n + 1) * (n + 1), i => `<circle cx="${px(i % (n + 1))}" cy="${px(i / (n + 1) | 0)}" r="4.5"/>`).join(''), num = [...v.q.c].map((c, i) => c === '.' ? '' : `<text x="${px(i % n) + 30}" y="${px(i / n | 0) + 31}">${c}</text>`).join('');
      const live = U.can && !v.open && !solved && !v.dead && me, tool = (k, t) => K.ui(t, 'tool', k, u.t === k ? 'on' : '');
      return `<div class="fwrap${ring ? ' won' : ''}"><svg class="fence" viewBox="${fenceUI.view(n, W, v.round)}"${live ? ` data-fen="${n}" data-tool="${u.t}"` : ''}>${ring ? `<path class="fill" d="${ring}"/>` : ''}<g class="num">${num}</g>${ring ? '' : L.join('')}${ring ? `<path class="trace" pathLength="1" d="${ring}"/><path class="head" pathLength="1" d="${ring}"/>` : ''}<line class="rub" visibility="hidden"/><g class="dots">${dots}</g>${open}</svg></div>` + (v.open ? me && /1/.test(u.e) && !solved ? `<div class="tabs3">${[['all', '겹쳐 보기'], ['ans', '정답'], ['mine', '내 선']].map(([k, t]) => K.ui(t, 'cmp', k, how === k ? 'on' : '')).join('')}</div>` : '<p class="hint">정답입니다.</p>' : after(U) || (!me ? '' : `<div class="tools"><div class="tabs3">${tool('ln', '선 긋기')}${tool('xx', '막힘 표시')}${tool('er', '지우개')}</div><div class="row tight">${K.ui('되돌리기', 'undo', '', '', !(u.h && u.h.length))}${n > 7 ? K.ui(fenceUI.z > 1 ? '전체 보기' : '크게 보기', 'zoom', n) : ''}${K.ui('초기화', 'clear', '', '', !/[12]/.test(u.e))}</div></div>${send(U, u.e.replace(/2/g, '0'), '울타리 완성', !/1/.test(u.e))}`));
    },
    tap: {
      nop: () => {},
      /* 한 번 긋는 동안은 처음 칸에서 정한 값으로만 칠한다: 비어 있으면 긋고, 이미 있으면 지운다 */
      fen: (U, a) => { const u = U.ui, [ids, alt, first] = a.split('|'), k = +alt ? 'xx' : u.t; if (+first) { (u.h = u.h || []).push(u.e); u.p = null; } for (const i of ids.split(',').map(Number)) { if (u.p == null) u.p = k === 'er' ? '0' : k === 'xx' ? u.e[i] === '2' ? '0' : '2' : u.e[i] === '1' ? '0' : '1'; u.e = u.e.slice(0, i) + u.p + u.e.slice(i + 1); } },
      edge: (U, a) => { const u = U.ui; (u.h = u.h || []).push(u.e); const i = +a; u.e = u.e.slice(0, i) + (u.e[i] === '1' ? 0 : 1) + u.e.slice(i + 1); }, tool: (U, a) => { U.ui.t = a; }, cmp: (U, a) => { U.ui.cmp = a; }, undo: U => { if (U.ui.h && U.ui.h.length) U.ui.e = U.ui.h.pop(); }, clear: U => { const u = U.ui; (u.h = u.h || []).push(u.e); u.e = '0'.repeat(u.e.length); }, zoom: (U, n) => fenceUI.zoom(+n)
    }
  });

  /* ---------- 비밀코드 ---------- */
  DP.add({
    id: 'code', name: '비밀코드', min: 1, max: 4, kind: 'race',
    opts: [{ k: 'lv', t: '난이도', v: [[4, '단계별'], [3, '무작위'], ...LV], d: 4 }, { k: 'win', t: '승리 조건', v: [['order', '선착순 점수'], ['first', '선승제']], d: 'order', many: true }, { k: 'rounds', t: '라운드', v: [[3, '3라운드'], [5, '5라운드'], [7, '7라운드']], d: 3 }, { k: 'ms', t: '풀이 시간', v: mins([5, 10]), d: 10 }],
    rules: [['카드 26장', 'A는 1, B는 2, Z는 26이다. 카드마다 색과 모양이 있다'], ['코드', '조건을 모두 만족하는 네 글자를 찾아 알파벳 순서로 놓는다. 모든 조건에 맞는 답은 하나뿐이다'], ['버저', '버저를 먼저 누른 사람만 10초 안에 답할 수 있다. 틀리면 이번 문제에는 다시 답할 수 없다'], ['점수', '먼저 맞힐수록 점수를 많이 얻는다']],
    * play(T) {
      const S = T.S, N = T.n, solo = N === 1, lvOf = r => T.o.lv === 4 ? Math.min(2, Math.round(r * 2 / Math.max(1, T.o.rounds - 1))) : T.o.lv === 3 ? T.int(3) : T.o.lv; S.pt = Array(N).fill(0); S.pen = 0; const target = Math.ceil(T.o.rounds / 2) + (T.o.rounds > 3 ? 0 : 0);
      for (let r = 0; r < (solo ? 1 : T.o.rounds); r++) {
        Object.assign(S, { q: Code.gen(lvOf(r), T.rnd), round: r + 1, done: [], out: [], turn: null, open: false, miss: 0, said: null }); T.pop(''); T.say(solo ? '' : `${r + 1} / ${T.o.rounds} 라운드`); let left = T.o.ms * MIN; const t0 = T.now();
        while (left > 0) {
          const who = range(N).filter(i => !S.done.includes(i) && !S.out.includes(i)); if (!who.length) break; const last = !solo && who.length === 1 && S.done.length + S.out.length > 0; if (last && left > 60000) left = 60000; if (last) T.say(`${T.nm(who[0])}만 남았습니다. 60초 안에 풀어야 합니다`);
          let buz = null; S.turn = null;
          if (solo) buz = 0; else { const s = T.now(); const g = yield T.ask({ k: 'think', who, ms: left, race: true, quiet: true, think: [60e3, 220e3], ok: (i, a) => a === 'buzz', bot: () => 'buzz' }); left -= T.now() - s; buz = Object.keys(g)[0]; if (buz == null) break; buz = +buz; }
          S.turn = buz; const g = yield T.ask({ k: 'think' + (solo ? '' : 'say'), who: [buz], ms: solo ? left : 10000, think: solo ? [1e3, 2e3] : [2000, 6000], ok: (i, a) => typeof a === 'string' && /^[A-Z]{4}$/.test(a), bot: () => T.rnd() < .8 ? S.q.ans : 'ABCD' }); const a = g[buz]; S.said = a || '';
          if (solo) { const used = T.now() - t0; if (a === S.q.ans) { S.done.push(0); S.time = used + S.pen; break; } if (!a) break; S.miss++; S.pen += 30000; left -= T.now() - t0; T.say('틀렸습니다. 30초가 더해집니다'); if (S.miss >= 3) break; continue; }
          if (a === S.q.ans) { S.done.push(buz); T.say(`${T.nm(buz)} 정답, ${S.done.length}위`); if (T.o.win === 'first') break; } else { S.out.push(buz); T.say(`${T.nm(buz)} 오답`); }
        }
        S.open = true; S.turn = null;
        if (solo) { T.pop(S.done.length ? '해독 성공' : S.miss >= 3 ? '실패' : '시간 초과', S.done.length ? clock(S.time) : `정답은 ${S.q.ans}`, S.done.length ? 'good' : 'bad'); yield T.wait(6500); S.sum = S.done.length ? `기록 ${clock(S.time)}` : ''; return [[0]]; }
        if (T.o.win === 'first') { if (S.done.length) S.pt[S.done[0]]++; } else S.done.forEach((i, k) => { S.pt[i] += N - k; }); T.pop(`정답 ${S.q.ans}`, S.done.length ? `1위 ${T.nm(S.done[0])}` : '맞힌 사람이 없습니다', ''); yield T.wait(7500); if (T.o.win === 'first' && S.pt.some(p => p >= target)) break;
      }
      return ranks(N, i => S.pt[i]);
    },
    seat: (T, j) => T.S.pt ? T.S.done.includes(j) ? `${T.S.done.indexOf(j) + 1}위, ${T.S.pt[j]}점` : T.S.out.includes(j) ? `오답, ${T.S.pt[j]}점` : `${T.S.pt[j]}점` : '',
    view: (T, i) => ({ C: T.S.q.C, qs: T.S.q.qs.map(q => q.s), ans: T.S.open ? T.S.q.ans : null, turn: T.S.turn, out: T.S.out.includes(i), ok: T.S.done.includes(i), sum: T.S.sum }),
    draw(U) {
      const v = U.v, u = U.ui; u.m = u.m || ''; const say = U.k === 'thinksay', solo = U.n === 1, a = v.ans ? [...v.ans] : [...u.m];
      return `<ol class="conds">${v.qs.map(q => `<li>${q}</li>`).join('')}</ol>${Code.board(v.C).replace(/<div class="k (c\d)"><b>(\w)<\/b>/g, (_, c, l) => `<button class="k ${c}${a.includes(l) ? ' on' : ''}" data-ui="pick" data-v="${l}"><b>${l}</b>`).replace(/<\/i><\/div>/g, '</i></button>')}<div class="slots">${range(4, i => `<b class="${a[i] ? 'f' : ''}">${a[i] || ''}</b>`).join('')}</div>` + (v.ans ? '' : v.ok ? '<p class="hint">정답입니다.</p>' : v.out ? '<p class="hint">이번 문제에는 더 답할 수 없습니다.</p>' : U.me < 0 ? '' : say && !U.can ? `<p class="hint">${U.nm(v.turn)}이 답하는 중입니다.</p>` : solo || say ? K.do('이 코드로 답하기', a.join(''), 'go', !U.can || a.length !== 4) : K.do('버저 누르기', 'buzz', 'go', !U.can) + '<p class="hint">카드를 눌러 네 글자를 미리 골라 두세요. 버저를 누르면 10초 안에 답해야 합니다.</p>');
    },
    keep: true, tap: { pick: (U, l) => { const u = U.ui; u.m = u.m.includes(l) ? u.m.replace(l, '') : u.m.length < 4 ? [...u.m + l].sort().join('') : u.m; } }
  });

  /* ---------- 만국기 ---------- */
  DP.add({
    id: 'flags', name: '만국기', min: 1, max: 4, kind: 'race',
    opts: [{ k: 'rounds', t: '라운드', v: [[3, '3라운드'], [5, '5라운드']], d: 3, many: true }, { k: 'lv', t: '난이도', v: [[4, '단계별'], ...LV], d: 4 }],
    rules: [['보기', '국기 10개가 1초씩 지나간다. 같은 순서로 세 번 반복된다'], ['찾기', '국기 25개 가운데 방금 본 것 5개를 60초 안에 고른다'], ['점수', '맞힌 국기 하나에 1점을 얻는다'], ['혼자 할 때', '목숨 5개로 시작한다. 국기 하나를 놓칠 때마다 목숨을 하나 잃는다']],
    * play(T) {
      const S = T.S, N = T.n, solo = N === 1; Object.assign(S, { pt: Array(N).fill(0), life: 5, used: [], round: 0, q: null, pick: {} });
      for (let r = 0; solo ? S.life > 0 && r < 40 : r < T.o.rounds; r++) {
        const lv = solo ? Math.min(2, r >> 1) : T.o.lv === 4 ? Math.min(2, Math.round(r * 2 / Math.max(1, T.o.rounds - 1))) : T.o.lv; if (S.used.length > 60) S.used = S.used.slice(-30); S.round = r + 1; S.q = Flags.round(lv, T.rnd, S.used); S.used.push(...S.q.show); S.pick = {}; S.st = 'ready'; T.pop(`${r + 1}라운드`, '국기 10개가 세 번 지나갑니다', ''); T.say(solo ? `목숨 ${S.life}` : `${r + 1} / ${T.o.rounds} 라운드`); yield T.wait(2500); T.pop('');
        S.st = 'show'; for (let k = 0; k < 30; k++) { S.at = k; yield T.wait(1000); }
        S.st = 'pick'; const know = i => S.q.ans.filter(() => T.rnd() < .72); const g = yield T.ask({ k: 'pick', ms: 60000, think: [14e3, 38e3], ok: (i, a) => Array.isArray(a) && a.length <= 5 && a.every(x => S.q.grid.includes(x)) && new Set(a).size === a.length, auto: i => S.pick[i] || [], bot: i => { const a = know(i), rest = T.mix(S.q.grid.filter(x => !S.q.ans.includes(x))); while (a.length < 5) a.push(rest.pop()); return a; } });
        S.st = 'open'; S.got = {}; for (let i = 0; i < N; i++) { S.pick[i] = g[i] || []; S.got[i] = S.pick[i].filter(x => S.q.ans.includes(x)).length; S.pt[i] += S.got[i]; } if (solo) S.life = Math.max(0, S.life - (5 - S.got[0])); T.say(solo ? `목숨 ${S.life}` : ''); yield T.wait(8000);
      }
      if (solo) S.sum = `${S.round - 1}라운드를 버텼습니다`; return ranks(N, i => S.pt[i]);
    },
    seat: (T, j) => T.S.pt ? T.n === 1 ? `목숨 ${T.S.life}` : `${T.S.pt[j]}점${T.S.st === 'open' ? ` (+${T.S.got[j]})` : ''}` : '',
    view: (T, i) => { const S = T.S, q = S.q; return { st: S.st, f: S.st === 'show' ? q.show[S.at % 10] : null, at: S.at, grid: S.st === 'pick' || S.st === 'open' ? q.grid : null, ans: S.st === 'open' ? q.ans : null, pick: S.st === 'open' ? S.pick[i] : null, sum: S.sum }; },
    draw(U) {
      const v = U.v, u = U.ui; u.m = u.m || []; if (v.st === 'show') return `<div class="bigflag">${Flags.svg(v.f)}</div><p class="hint">${v.at % 10 + 1} / 10, ${(v.at / 10 | 0) + 1}번째</p>`; if (!v.grid) return '<div class="bigflag empty"></div>'; const m = v.pick || u.m;
      return `<div class="flags">${v.grid.map(i => `<button class="${m.includes(i) ? 'on' : ''}${v.ans ? v.ans.includes(i) ? ' ok' : m.includes(i) ? ' no' : ' dim' : ''}" data-ui="pick" data-v="${i}"${v.ans || !U.can ? ' disabled' : ''}>${Flags.svg(i)}${v.ans && v.ans.includes(i) ? `<small>${Flags.list[i].name}</small>` : ''}</button>`).join('')}</div>` + (v.ans ? '' : U.can ? K.do(`고르기 끝 (${m.length} / 5)`, m, 'go', !m.length) : '');
    },
    tap: { pick: (U, a) => { const m = U.ui.m, i = m.indexOf(+a); if (i >= 0) m.splice(i, 1); else if (m.length < 5) m.push(+a); } }
  });
  return { symDraw, symTap, symUI, race, clock };
});
