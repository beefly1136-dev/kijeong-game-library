/* 원작 규칙, 카드와 칩: 기억 포커, HIT·STAY, 저격 홀덤, 수식 하이 로우, 무거운 13, 그라데이션 */
(function (root, make) { if (typeof module === 'object' && module.exports) make(require('../core.js'), require('../lib/hands.js')); else make(root.DP, root.Hands); })(typeof self !== 'undefined' ? self : this, function (DP, Hands) {
  'use strict';
  const { range, ranks, sum, cl } = DP, { cmp } = Hands, secs = a => a.map(s => [s, s + '초']);

  /* ---------- 베팅: 세 게임이 함께 쓴다 ----------
     c 가진 칩, live 아직 참가 중인 자리, pot 걸린 칩, lead 선. 한 번에 걸 수 있는 칩은 가장 적게 가진 사람의 칩까지다. */
  const cw = (T, from) => range(T.n, k => (from + k) % T.n);
  /* 사람이 모두 탈락하면 남은 가상 상대끼리는 빠르게 끝낸다 */
  const quick = T => !T.seats.some((s, i) => !s.bot && !s.away && !(T.S.gone || []).includes(i)), pace = (T, a) => quick(T) ? a.map(x => x * .3) : a;
  function* bets(T, label, power) {
    const S = T.S, cap = Math.min(...S.live.map(i => S.c[i])), B = S.b = { cur: 0, paid: Array(T.n).fill(0), cap, label }, acted = new Set(); let i = S.lead;
    if (cap < 1) { S.b = null; T.say('칩을 모두 건 사람이 있어 더 걸지 않고 넘어갑니다'); yield T.wait(quick(T) ? 500 : 1800); return; }
    for (let g = 0; g < 400; g++) {
      if (S.live.length < 2) break; const todo = S.live.filter(x => !acted.has(x) || B.paid[x] < B.cur); if (!todo.length) break; if (!todo.includes(i)) { i = (i + 1) % T.n; continue; }
      const p = i, a = (yield T.ask({
        k: 'bet', who: [p], ms: 60000, think: pace(T, [700, 1800]), ok: (_, a) => a && (a.k === 'call' || a.k === 'fold' || (a.k === 'raise' && Number.isInteger(a.v) && a.v > B.cur && a.v <= B.cap)), auto: () => ({ k: B.cur > B.paid[p] ? 'fold' : 'call' }),
        bot: () => { const w = power(p) + (T.rnd() - .5) * .3, up = B.cur + 1 + T.int(Math.max(1, Math.ceil(B.cap * (w > .8 ? .35 : .15)))); if (up <= B.cap && w > .62 && T.rnd() < .5 && g < T.n * 2) return { k: 'raise', v: up }; if (up <= B.cap && T.rnd() < .06 && g < T.n) return { k: 'raise', v: up }; if (B.cur > B.paid[p] && w < .3 + .3 * (B.cur - B.paid[p]) / Math.max(1, S.c[p])) return { k: 'fold' }; return { k: 'call' }; }
      }))[p];
      acted.add(p); if (a.k === 'fold') { S.live = S.live.filter(x => x !== p); S.act[p] = '다이'; T.say(`${T.nm(p)} 다이`); }
      else { const to = a.k === 'raise' ? a.v : B.cur, d = to - B.paid[p]; S.act[p] = a.k === 'raise' ? `레이즈 ${to}개` : d ? '콜' : '체크'; if (a.k === 'raise') B.cur = to; B.paid[p] = to; S.c[p] -= d; S.pot += d; if (d) S.pl.push([p, d, a.k === 'raise' ? 1 : 0]); T.say(`${T.nm(p)} ${S.act[p]}`); }
      i = (i + 1) % T.n;
    }
    S.b = null;
  }
  const betView = S => S.b ? { cur: S.b.cur, paid: S.b.paid, cap: S.b.cap, label: S.b.label } : null;
  function betUI(U) {
    const b = U.v.b, u = U.ui; if (!b) return ''; if (!U.can) return U.v.pl ? waits(U) : `<p class="hint">${U.wait.length ? `${U.nm(U.wait[0])}의 차례입니다.` : ''}</p>`; const me = b.paid[U.me], need = b.cur - me; u.r = cl(u.r || b.cur + 1, b.cur + 1, Math.max(b.cur + 1, b.cap));
const top = b.cur >= b.cap;
    if (U.v.pl) { const th = u.th || [], ex = sum(th.map(x => x.v)), room = b.cap - b.cur; return `<div class="bet tb"><p>${top ? '더 올릴 수 없습니다' : `<span>칩을 판으로 던지세요.</span> <span>한도 ${room}개</span>`}</p><div class="tray">${[1, 5, 10].map(x => `<button type="button" class="tc" data-chip="${x}" data-ui="chip" data-v="${x}" aria-label="칩 ${x}개 올리기"${ex + x > room ? ' disabled' : ''}><i class="v${x}"></i></button>`).join('')}<button type="button" data-ui="back" data-v="" class="bk1"${ex ? '' : ' disabled'}>되돌리기</button></div><div class="three">${K.do(need ? `콜<small>${need}개 내기</small>` : '체크<small>그대로</small>', { k: 'call' }, ex ? '' : 'go')}${K.do(`레이즈<small>${top ? '한도까지 찼음' : ex ? `${need + ex}개 내기` : '칩을 놓으세요'}</small>`, { k: 'raise', v: b.cur + ex }, ex ? 'go' : '', !ex)}${K.do('다이<small>이번 판 포기</small>', { k: 'fold' })}</div></div>`; }
    return `<div class="bet"><p>${need ? `${need}개를 더 내야 따라갑니다` : '아직 아무도 더 걸지 않았습니다'}. 한도 ${b.cap}개</p><div class="three">${K.do(need ? `콜<small>${need}개 내기</small>` : '체크<small>그대로</small>', { k: 'call' })}${K.do(`레이즈<small>${top ? '한도까지 찼음' : `${u.r}개로`}</small>`, { k: 'raise', v: u.r }, '', top)}${K.do('다이<small>이번 판 포기</small>', { k: 'fold' })}</div>${top ? '' : `<div class="rs">${K.ui('−', 'inc', `r|-1|${b.cur + 1}|${b.cap}`, 'sq', u.r <= b.cur + 1)}<span>레이즈할 칩 <b>${u.r}</b></span>${K.ui('+', 'inc', `r|1|${b.cur + 1}|${b.cap}`, 'sq', u.r >= b.cap)}</div>`}</div>`;
  }
  const potLine = v => `<div class="pot">${K.chips(v.pot)}<div><span>걸린 칩</span><b>${v.pot}</b></div></div>`;
  /* 칩을 모두 잃은 순서대로 아래 순위가 정해진다 */
  const outRank = S => S.out.slice().reverse();
  function split(T, who, pot, lead) { const S = T.S, q = Math.floor(pot / who.length); let r = pot - q * who.length; const o = cw(T, lead).filter(i => who.includes(i)); for (const i of o) { S.c[i] += q + (r-- > 0 ? 1 : 0); } }
  const chipSeat = (T, j) => { const S = T.S; return !S.c ? '' : S.gone.includes(j) ? S.safe && S.safe.includes(j) ? '생존' : '탈락' : `칩 ${S.c[j]}${S.act[j] ? `, ${S.act[j]}` : ''}`; };
  const alive = (T, S) => range(T.n).filter(i => !S.gone.includes(i)), nextAlive = (T, S, i) => { do i = (i + 1) % T.n; while (S.gone.includes(i)); return i; };
  const anteAll = (T, S, ante) => { S.pot = 0; S.pl = []; for (const i of S.live) { const a = Math.min(ante, S.c[i]); S.c[i] -= a; S.pot += a; S.pl.push([i, a]); } };

  /* ---------- 기억 포커 ---------- */
  let bookOpen = false;   /* 족보를 펼쳐 두었는지. 라운드가 바뀌어도 그대로 둔다 */
  const PV = v => ({ 11: 'J', 12: 'Q', 13: 'K', 14: 'A' })[v] || v;
  DP.add({
    id: 'memory', name: '기억 포커', min: 2, max: 8,
    opts: [{ k: 'see', t: '외우는 시간', v: secs([10, 20, 30]), d: 20 }, { k: 'mode', t: '승리 방식', v: [['single', '단판 승부'], ['three', '3선승']], d: 'three' }],
    rules: [['외우기', '카드 16장이 정해진 시간 동안 공개된 뒤 뒤집힌다. 어느 자리에 어떤 카드가 있는지 외운다'], ['공유 카드', '모두가 함께 쓰는 카드 세 장이 공개된다'], ['두 장 고르기', '외운 자리에서 두 장을 고른다. 공유 카드 세 장과 합쳐 다섯 장이 된다'], ['승부', '다섯 장으로 만든 조합이 가장 높은 사람이 이긴다. 무늬에는 높고 낮음이 없다'], ['족보', '어떤 조합이 높은지는 게임 화면의 「족보 펼치기」를 누르면 예시 카드와 함께 나온다']],
    * play(T) {
      const S = T.S, N = T.n; S.win = Array(N).fill(0); S.round = 0; let who = range(N);
      for (let g = 0; g < 60; g++) {
        const D = T.mix(range(52, i => [2 + i % 13, i / 13 | 0])); Object.assign(S, { round: S.round + 1, bd: D.slice(0, 16), sh: D.slice(16, 19), st: 'see', pk: {}, who, h: null }); T.pop(''); T.say('카드의 자리를 외우세요'); yield T.wait(T.o.see * 1000);
        S.st = 'pick'; T.say(''); const val = p => Hands.poker(S.sh.concat(p.map(i => S.bd[i]))), top = Hands.comb(range(16), 2).map(p => [p, val(p)]).sort((a, b) => cmp(b[1], a[1]));
        const got = yield T.ask({ k: 'pick', who, ms: 60000, think: [6e3, 22e3], ok: (i, a) => Array.isArray(a) && a.length === 2 && a[0] !== a[1] && a.every(x => Number.isInteger(x) && x >= 0 && x < 16), auto: () => T.mix(range(16)).slice(0, 2), bot: () => top[T.rnd() < .3 ? 0 : T.int(40)][0] });
        S.st = 'open'; S.pk = got; S.h = {}; for (const i of who) S.h[i] = val(got[i]); const o = who.slice().sort((a, b) => cmp(S.h[b], S.h[a])), w = o.filter(i => !cmp(S.h[i], S.h[o[0]]));
        T.pop(w.length > 1 ? '무승부' : `${T.nm(w[0])} 승리`, Hands.PN[S.h[w[0]][0]], w.length > 1 ? '' : 'good'); if (T.o.mode === 'three') { if (w.length === 1) S.win[w[0]]++; yield T.wait(8000); if (S.win.some(x => x >= 3)) return ranks(N, i => S.win[i]); } else { yield T.wait(8000); if (w.length === 1) return [[w[0]], range(N).filter(i => i !== w[0])]; who = w; }
      }
      return ranks(N, i => S.win[i]);
    },
    seat: (T, j) => { const S = T.S; return S.h && S.h[j] ? Hands.PN[S.h[j][0]] : T.o.mode === 'three' ? `${S.win ? S.win[j] : 0}승` : S.who && !S.who.includes(j) ? '탈락' : ''; },
    view: (T, i) => { const S = T.S; return { st: S.st, bd: S.st === 'pick' ? null : S.bd, sh: S.st === 'see' ? null : S.sh, pk: S.st === 'open' ? S.pk : i in S.pk ? { [i]: S.pk[i] } : {}, in: S.who.includes(i), left: T.o.see, h: S.h && S.h[i] ? Hands.PN[S.h[i][0]] : '' }; },
    draw(U) {
      const v = U.v, u = U.ui; u.m = u.m || []; const own = v.st === 'open' ? Object.entries(v.pk) : [];
      if (u.book) return `<div class="mem only">${K.book(true)}</div>`;
      return `<div class="mem"><div class="side"><div class="shared">${v.sh ? v.sh.map(K.play).join('') : '<i class="pc-back"></i>'.repeat(3)}</div>${v.st === 'pick' ? U.can ? K.do('이 두 장으로 하기', u.m, 'go', u.m.length !== 2) : '<p class="hint">골랐습니다. 모두 고르면 공개됩니다.</p>' : v.h ? `<p class="hint">내 조합은 ${v.h}입니다.</p>` : `<p class="hint">공유 카드 세 장</p>`}${K.book(bookOpen)}</div><div class="pk16">${range(16, i => { const w = own.filter(([, p]) => p.includes(i)).map(([j]) => U.nm(+j)); return `<button data-ui="pick" data-v="${i}" class="${u.m.includes(i) && v.st === 'pick' ? 'on' : ''}${w.length ? ' on' : v.st === 'open' ? ' dim' : ''}"${v.st !== 'pick' || !U.can ? ' disabled' : ''}>${v.bd ? K.play(v.bd[i]) : `<i class="pc-back"><b>${i + 1}</b></i>`}${w.length ? `<small>${w.join(', ')}</small>` : ''}</button>`; }).join('')}</div></div>`;
    },
    tap: { book: () => { bookOpen = !bookOpen; }, pick: (U, a) => { const m = U.ui.m, i = m.indexOf(+a); if (i >= 0) m.splice(i, 1); else { if (m.length > 1) m.shift(); m.push(+a); } } }
  });

  /* ---------- 포커 테이블 ----------
     네모난 탁자를 위에서 내려다본다. 다른 사람은 위쪽에 한 줄로(세워 든 전화기에서는 세 명까지 한 줄), 나는 아래 가운데에 앉는다.
     공개된 카드는 크게 앞쪽에, 뒷면 카드는 작게 뒤쪽에 둔다. 걸린 칩과 받은 칩은 카드가 없는 옆쪽에만 놓인다.
     자리의 좌표는 --x, --y(이름표)와 --z(카드)로 적고, 넓은 화면(w)과 세워 든 화면(p)의 값을 따로 둔다(poker.css).
     v.pl은 이번 판에 누가 언제 몇 개를 걸었는지 적은 목록이다. 그대로 칩이 되어 날아간다. */
  const places = n => { const o = [], row = (a, y, z) => a.map((k, i) => [k, Math.round(((i + .5) / a.length * 2 - 1) * .97 * 1000) / 1000, y, z]), L = range(n - 1, i => i + 1), up = L.length > 3 ? [L.slice(0, Math.ceil(L.length / 2)), L.slice(Math.ceil(L.length / 2))] : [L], add = (t, a) => a.forEach(([k, x, y, z]) => o.push(`--x${k}${t}:${x};--y${k}${t}:${y};--z${k}${t}:${z}`)); add('w', row(L, -.84, -.36)); if (up.length > 1) { add('p', row(up[0], -.92, -.57)); add('p', row(up[1], -.25, .1)); } else add('p', row(L, -.86, -.4)); return o.join(';'); };
  const waits = U => `<p class="hint">${U.wait.length && !(U.sent && U.wait[0] === U.me) ? U.nm(U.wait[0]) + '의 차례입니다.' : ''}</p>`,
    /* 내 앞에 칩을 올려 본다. 레이즈를 눌러야 정말로 건다. a: 칩|놓은 자리 x|y|튕겼는지 */
    chipTap = { chip: (U, a) => { const b = U.v.b, u = U.ui, [v, x, y, f] = String(a).split('|'), n = +v; if (!b || !U.can || ![1, 5, 10].includes(n)) return; u.th = u.th || []; if (b.cur + sum(u.th.map(q => q.v)) + n > b.cap) return; u.tn = (u.tn || 0) + 1; u.th.push({ v: n, k: 'g' + U.v.round + '-' + u.tn, p: x == null ? ['0', '1.3'] : [cl(+x, -1.2, 1.2) / .86, cl(+y, -1.2, 1.4) / .86], c: +f ? 'fly' : x == null ? '' : 'set' }); }, back: U => { U.ui.th = []; } }, tableV = S => ({ pl: S.pl || [], cs: S.c, act: S.act, gone: S.gone, safe: S.safe || [], round: S.round, lead: S.lead });
  function pokerTable(U, o) {
    const v = U.v, N = U.n, sl = j => (j - Math.max(0, U.me) + N) % N, at = j => [`var(--x${sl(j)})`, `var(--y${sl(j)})`], ca = j => [`var(--x${sl(j)})`, `var(--z${sl(j)})`], R = 'r' + v.round, order = Object.keys(o.H).map(Number), H = o.H, seatN = N - 1;
    const cards = order.map((j, q) => {
      const c = H[j], bottom = !sl(j), muck = !v.live.includes(j) && j !== U.me, dim = (j === U.me && !v.live.includes(j)) || (o.dim && o.dim(j)), up = c.map((x, k) => k).filter(k => c[k].up), dn = c.map((x, k) => k).filter(k => !c[k].up), all = bottom ? c.length : 0, w = Math.min(1.06, 4.2 / (all || 1)), few = seatN < 4, sc = up.length > 3 ? few ? .85 : .5 : up.length > 2 && !few ? .68 : 1, hid = dn.length ? .5 + (dn.length - 1) * .13 : 0, uw = up.length > 1 ? few ? up.length > 3 ? 2.96 / up.length : .87 : up.length > 2 ? Math.min(.62, 1.74 / up.length) : .87 : 1.05, tot = hid + (dn.length && up.length ? .1 : 0) + uw * up.length;
      return c.map((x, k) => { const u = up.indexOf(k), d = dn.indexOf(k), ox = bottom ? (k - (all - 1) / 2) * w : u >= 0 ? (-tot / 2 + hid + (dn.length ? .1 : 0) + uw * (u + .5)) / sc : (-tot / 2 + .25 + d * .13) / .5;
        return PK.card(`${R}-${j}-${k}`, muck ? PK.DECK : bottom ? ['0', 'var(--my)'] : ca(j), 1, { t: x.t, up: x.up && !muck, c: (muck ? 'muck' : '') + (x.open ? ' open' : '') + (bottom ? ' my' : x.up ? ' big' : ' hid') + (bottom ? '' : ' n' + Math.min(4, up.length)) + (x.sel ? ' sel' : '') + (dim ? ' dim' : ''), ox: muck ? 0 : ox, oy: !muck && bottom && x.open ? -.12 : 0, z: x.up ? 4 + k : k, neat: true, d: k < o.H[order[0]].length && k < 3 ? (k * order.length + q) * 90 : 0, tag: bottom && j === U.me ? 'button' : 'i', at: x.btn ? ` ${x.btn} aria-label="${x.t}"` : bottom && j === U.me ? ' disabled' : '' }); }).join('');
    }).join('');
    let i = 0; const L = []; v.pl.forEach(([j, n, z], e) => PK.den(n).forEach((d, k) => L.push({ k: `${R}p${e}-${k}`, v: d, c: z ? 'rz' : '', p: z && j === U.me ? ['calc(var(--gx)*1.163)', 'calc(var(--gy)*1.163)'] : at(j), d: e < order.length ? e * 110 + k * 90 : k * 110, to: v.win.length ? at(v.win[i++ % v.win.length]) : null })));
    const seats = range(N, j => { const S = U.seat(j) || {}, out = v.gone.includes(j), safe = v.safe.includes(j), T = o.text(j); return PK.seat('s' + j, at(j), 1, { c: `${U.wait.includes(j) ? 'on' : ''}${v.win.includes(j) ? ' win' : ''}${safe ? ' safe' : out || !v.live.includes(j) || S.a ? ' off' : ''}${sl(j) ? '' : ' me'}${o.bad && o.bad(j) ? ' bad' : ''}${v.lead === j && !out ? ' lead' : ''}`, i: U.esc([...(S.n || '')][0] || ''), n: `${U.nm(j)}${j === U.me ? '<em>나</em>' : ''}`, t: safe ? '생존' : out ? '탈락' : S.a ? '연결 끊김' : PK.count(v.cs[j]), h: (safe || out ? '' : PK.stack(v.cs[j])) + (U.df ? U.df(j) : '') + (T || (!out && v.act[j]) ? `<strong class="sy${!T && /^레이즈/.test(v.act[j]) ? ' rs1' : ''}${/<small/.test(T) ? ' two' : ''}" data-k="y${T || v.act[j]}">${T || v.act[j]}</strong>` : '') + (v.lead === j && !out ? '<strong class="ld">선</strong>' : '') }); }).join('');
    const th = v.b && U.can ? U.ui.th || [] : [], mine = th.length ? PK.pile(th, { w: .75, h: .8, at: ['var(--gx)', 'var(--gy)'] }) + `<div class="potl mg" data-k="mg">올릴 칩<b>${sum(th.map(x => x.v))}</b></div>` : '';
    return PK.table(`${PK.deck}${o.mid || ''}${PK.pile(L, { w: 1.3, h: .9 })}${mine}${v.pot && !v.win.length ? `<div class="potl" data-k="pot">걸린 칩<b>${v.pot}</b></div>` : ''}${cards}${seats}`, (o.c || '') + (seatN < 4 ? ' few' : ''), places(N));
  }

  /* ---------- HIT, STAY ---------- */
  const HDECK = [[7, 1], [6, 2], [5, 3], [4, 4], [3, 5], [2, 6], [1, 7], [-1, 7]].flatMap(([v, n]) => Array(n).fill(v)), neg = v => v < 0 ? '−' + -v : v;
  DP.add({
    id: 'hitstay', table: true, name: 'HIT, STAY', min: 4, max: 6,
    opts: [{ k: 'chips', t: '시작 칩', v: [[20, '20개'], [30, '30개'], [50, '50개']], d: 30 }, { k: 'step', t: '기본 베팅 오르는 때', v: [[3, '3라운드마다'], [5, '5라운드마다'], [10, '10라운드마다']], d: 10 }],
    rules: [['한계 숫자', '라운드마다 5부터 12 사이의 한계 숫자가 나온다. 카드의 합이 이 숫자를 넘으면 진다'], ['카드 세 장', '카드 세 장을 받고, 그 가운데 한 장을 골라 모두에게 공개한다'], ['칩 걸기', '체크는 칩을 더 걸지 않는 것, 레이즈는 칩을 더 거는 것, 다이는 이번 판을 포기하는 것이다. 앞사람이 레이즈하면 같은 수의 칩을 내는 콜이나 다이를 고른다'], ['HIT, STAY', '카드를 한 장 더 받으려면 HIT, 그만 받으려면 STAY를 고른다. 더 받은 카드는 모두에게 보인다'], ['승부', '체크, 레이즈, 다이를 한 번 더 고른 뒤 카드를 모두 공개한다. 한계 숫자를 넘지 않고 합이 가장 큰 사람이 걸린 칩을 모두 가져간다. 합이 같으면 카드가 더 많은 사람이 이긴다. 모두 넘으면 걸린 칩을 똑같이 나눈다'], ['탈락', '칩을 모두 잃으면 탈락한다. 마지막까지 남은 사람이 1위다']],
    * play(T) {
      const S = T.S, N = T.n; Object.assign(S, { c: Array(N).fill(T.o.chips), gone: [], out: [], act: {}, round: 0, lead: T.int(N) });
      for (;;) {
        const al = alive(T, S); if (al.length < 2 || S.round >= 150) break; S.round++; S.ante = 1 + Math.floor((S.round - 1) / T.o.step); Object.assign(S, { live: al, h: {}, up: {}, act: {}, show: false, lim: null, b: null, win: [] }); S.lead = S.round === 1 ? S.lead : nextAlive(T, S, S.lead); anteAll(T, S, S.ante); const D = T.mix(HDECK);
        S.lim = 5 + T.int(8); T.pop(`한계 숫자 ${S.lim}`, `기본 베팅 ${S.ante}개`, ''); T.say(`${S.round}라운드`); yield T.wait(quick(T) ? 900 : 2600); T.pop(''); for (const i of al) S.h[i] = D.splice(0, 3);
        const pw = i => { const s = sum(S.h[i]), d = S.lim - s; return d < 0 ? .12 : d === 0 ? .95 : cl(.8 - d * .1, .3, .85); };
        const g = yield T.ask({ k: 'reveal', who: al, ms: 40000, think: pace(T, [1200, 4000]), ok: (i, a) => [0, 1, 2].includes(a), auto: () => 0, bot: () => T.int(3) }); for (const i of al) S.up[i] = [g[i]];
        yield* bets(T, '1차 베팅', pw);
        if (S.live.length > 1) { let st = new Set(), i = S.lead; S.act = {}; T.say('카드를 더 받을지 정합니다'); while (D.length && S.live.some(x => !st.has(x))) { if (S.live.includes(i) && !st.has(i)) { const p = i, a = (yield T.ask({ k: 'hit', who: [p], ms: 30000, think: pace(T, [700, 1700]), ok: (_, a) => a === 'hit' || a === 'stay', auto: () => 'stay', bot: () => { const d = S.lim - sum(S.h[p]); return d >= 3 || (d === 2 && T.rnd() < .7) || (d === 1 && T.rnd() < .3) || (d < 0 && T.rnd() < .25) ? 'hit' : 'stay'; } }))[p]; if (a === 'stay') { st.add(p); S.act[p] = 'STAY'; T.say(`${T.nm(p)} STAY`); } else { const c = D.pop(); S.h[p].push(c); S.up[p].push(S.h[p].length - 1); S.act[p] = 'HIT'; T.say(`${T.nm(p)} HIT, ${neg(c)}`); } } i = (i + 1) % N; } S.act = {}; yield* bets(T, '2차 베팅', pw); }
        let w; const tot = i => sum(S.h[i]); if (S.live.length === 1) { w = S.live; T.pop(`${T.nm(w[0])} 승리`, `${S.pot}개를 가져갑니다`, 'good'); }
        else { S.show = true; const ok = S.live.filter(i => tot(i) <= S.lim); if (!ok.length) w = S.live; else { const o = ok.sort((a, b) => tot(b) - tot(a) || S.h[b].length - S.h[a].length); w = o.filter(i => tot(i) === tot(o[0]) && S.h[i].length === S.h[o[0]].length); } T.pop(!ok.length ? '모두 한계를 넘었습니다' : w.length > 1 ? '무승부' : `${T.nm(w[0])} 승리`, `${S.pot}개를 ${w.length > 1 ? '나눕니다' : '가져갑니다'}`, w.length > 1 ? '' : 'good'); }
        S.win = w; split(T, w, S.pot, S.lead); T.say(''); yield T.wait(quick(T) ? 1500 : 6500); const dead = alive(T, S).filter(i => S.c[i] <= 0); if (dead.length) { S.out.push(dead); S.gone.push(...dead); }
      }
      const al = alive(T, S); return ranks(N, i => al.includes(i) ? S.c[i] : -1).filter(g => al.includes(g[0])).concat(outRank(S));
    },
    seat: chipSeat,
    view: (T, i) => { const S = T.S; return { lim: S.lim, pot: S.pot, ...tableV(S), b: betView(S), live: S.live, win: S.win, show: S.show, h: Object.fromEntries(Object.entries(S.h).map(([j, c]) => [j, c.map((x, k) => +j === i || (S.show && S.live.includes(+j)) || (S.up[j] || []).includes(k) ? x : null)])), up: S.up[i] || [] }; },
    draw(U) {
      const v = U.v, u = U.ui, my = v.h[U.me], pick = U.k === 'reveal' && U.can, tot = c => c && c.length && c.every(x => x !== null) ? sum(c) : null, H = {};
      for (const j of Object.keys(v.h).map(Number)) { const me = j === U.me, c = v.h[j]; H[j] = c.map((x, k) => ({ t: x === null ? '' : neg(x), up: x !== null, open: me ? v.up.includes(k) : !v.show && x !== null, btn: me && pick ? `data-ui="set" data-v="c|${k}"` : '', sel: me && pick && +u.c === k && u.c != null })); }
      const mt = tot(my), act = U.k === 'reveal' ? U.can ? K.do(u.c == null ? '공개할 카드를 고르세요' : '이 카드를 공개', u.c == null ? null : +u.c, 'go', u.c == null) : my ? '<p class="hint">다른 사람이 카드를 고르고 있습니다.</p>' : '' : U.k === 'hit' ? U.can ? `<div class="row">${K.do('HIT, 한 장 더', 'hit', 'go')}${K.do('STAY, 멈춘다', 'stay')}</div>` : waits(U) : betUI(U);
      return pokerTable(U, { H, first: U.k === 'reveal', mid: v.lim ? PK.sign(v.lim) : '', text: j => { const t = tot(v.h[j]); return v.show && t !== null && v.live.includes(j) ? `합 ${neg(t)}${t > v.lim ? ', 넘음' : ''}` : ''; }, bad: j => v.show && tot(v.h[j]) > v.lim }) + `<div class="hand${v.b && U.can ? ' tbh' : ''}">${my ? `<p class="mysum">내 합 <b class="${mt > v.lim ? 'over' : ''}">${neg(mt)}</b></p>` : ''}${act}</div>`;
    },
    tap: chipTap
  });

  /* ---------- 저격 홀덤 ---------- */
  const TW = 75, hname = h => `${h[1]} ${Hands.SN[h[0]]}`;
  DP.add({
    id: 'sniper', table: true, name: '저격 홀덤', min: 4, max: 6,
    opts: [{ k: 'chips', t: '시작 칩', v: [[40, '40개'], [50, '50개'], [60, '60개']], d: 60 }, { k: 'step', t: '기본 베팅 오르는 때', v: [[3, '3라운드마다'], [5, '5라운드마다'], [10, '10라운드마다']], d: 10 }],
    rules: [['카드', '1부터 10까지의 카드를 네 벌 쓴다. 두 장은 나만 보고, 가운데에 공개되는 카드는 모두가 함께 쓴다'], ['칩 걸기', '가운데 카드가 두 장 나왔을 때 한 번, 네 장 나왔을 때 한 번 칩을 건다. 체크, 레이즈, 다이 가운데 하나를 고른다'], ['조합', '포카드, 풀 하우스, 스트레이트, 트리플, 투 페어, 원 페어, 하이 카드 순서로 높다'], ['저격', '상대가 가졌을 것 같은 조합을 차례대로 하나씩 말한다. 그 조합을 가진 사람은 순위가 가장 낮아진다'], ['생존', `칩 ${TW}개를 모은 사람은 그 칩을 내고 순위를 확정한다. 남은 칩은 다른 사람에게 나눠 준다`]],
    * play(T) {
      const S = T.S, N = T.n; Object.assign(S, { c: Array(N).fill(T.o.chips), gone: [], out: [], safe: [], act: {}, round: 0, lead: T.int(N) }); const win = [];
      for (;;) {
        const al = alive(T, S); if (al.length < 2 || S.round >= 150) break; S.round++; S.ante = 1 + Math.floor((S.round - 1) / T.o.step); const D = T.mix(range(40, i => 1 + i % 10)); Object.assign(S, { live: al, h: {}, act: {}, bd: [], sn: [], show: false, res: {}, win: [], b: null }); if (S.round > 1) S.lead = nextAlive(T, S, S.lead); anteAll(T, S, S.ante); for (const i of al) S.h[i] = D.splice(0, 2);
        T.pop(`${S.round}라운드`, `기본 베팅 ${S.ante}개`, ''); yield T.wait(1800); T.pop(''); S.bd = D.splice(0, 2); const est = i => { const c = S.h[i].concat(S.bd); if (c.length < 6) { const g = Hands.group(c); return cl(.25 + (g[0][0] - 1) * .25 + Math.max(...S.h[i]) * .02, 0, .95); } return cl([.12, .3, .5, .66, .8, .9, .97][Hands.best(c)[0]], 0, 1); };
        yield* bets(T, '1차 베팅', est); if (S.live.length > 1) { S.act = {}; S.bd = S.bd.concat(D.splice(0, 2)); T.say('공유 카드 두 장이 더 공개되었습니다'); yield* bets(T, '2차 베팅', est); }
        let w; if (S.live.length === 1) { w = S.live; T.pop(`${T.nm(w[0])} 승리`, `${S.pot}개를 가져갑니다`, 'good'); }
        else {
          S.act = {}; const order = cw(T, S.lead).filter(i => al.includes(i)); T.say('저격할 조합을 정합니다');
          for (const p of order) { const a = (yield T.ask({ k: 'snipe', who: [p], ms: 40000, think: [1500, 4000], ok: (_, a) => a === 'no' || (Array.isArray(a) && a.length === 2 && a[0] >= 0 && a[0] <= 6 && a[1] >= 1 && a[1] <= 10 && Number.isInteger(a[0]) && Number.isInteger(a[1]) && !S.sn.some(s => s[0] === a[0] && s[1] === a[1])), auto: () => 'no', bot: () => { if (T.rnd() < .25) return 'no'; const left = D.concat(S.live.filter(i => i !== p).flatMap(i => S.h[i])), me = S.h[p] ? Hands.best(S.h[p].concat(S.bd)) : [0, 0], cnt = {}; for (let q = 0; q < 60; q++) { const x = T.pick(left), y = T.pick(left), b = Hands.best(S.bd.concat([x, y])), k = b[0] + ',' + b[1]; if (cmp(b, me) > 0 && !S.sn.some(s => s.join() === k)) cnt[k] = (cnt[k] || 0) + 1 + b[0] * .2; } const z = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0]; return z ? z[0].split(',').map(Number) : 'no'; } }))[p]; if (a === 'no') { S.act[p] = '저격 안 함'; T.say(`${T.nm(p)} 저격하지 않음`); } else { S.sn.push([a[0], a[1], p]); S.act[p] = hname(a) + ' 저격'; T.say(`${T.nm(p)}, ${hname(a)} 저격`); } }
          S.show = true; const hit = h => S.sn.some(s => s[0] === h[0] && s[1] === h[1]); for (const i of S.live) { const h = Hands.best(S.h[i].concat(S.bd)); S.res[i] = { h, hit: hit(h), t: hname(h) }; }
          const key = i => [...[S.res[i].h[0], ...(S.res[i].h.slice(1)), 0, 0, 0, 0].slice(0, 6), Math.max(...S.h[i]), sum(S.h[i])], ok = S.live.filter(i => !S.res[i].hit).sort((a, b) => cmp(key(b), key(a))); w = ok.length ? ok.filter(i => !cmp(key(i), key(ok[0]))) : S.live; T.pop(w.length > 1 ? '무승부' : `${T.nm(w[0])} 승리`, w.length > 1 ? '칩을 똑같이 나눕니다' : `${S.res[w[0]].t}, ${S.pot}개를 가져갑니다`, w.length > 1 ? '' : 'good');
        }
        S.win = w; split(T, w, S.pot, S.lead); S.pot = 0; T.say(''); yield T.wait(7500); T.pop('');
        const safe = al.filter(i => S.c[i] >= TW).sort((a, b) => S.c[b] - S.c[a]); for (const p of safe) {
          S.gone.push(p); S.safe.push(p); win.push([p]); let rest = S.c[p] - TW; S.c[p] = 0; const to = () => al.filter(i => !S.gone.includes(i) && !safe.includes(i) && S.c[i] < TW - 1 && S.c[i] > 0); T.pop(`${T.nm(p)} 생존`, `${S.safe.length}위 확정`, 'good'); yield T.wait(3500); T.pop('');
          if (rest > 0 && to().length) { S.rest = rest; const give = (yield T.ask({ k: 'give', who: [p], ms: 40000, ok: (_, a) => a && typeof a === 'object' && !Array.isArray(a) && Object.entries(a).every(([i, v]) => to().includes(+i) && Number.isInteger(v) && v >= 0 && S.c[i] + v < TW) && sum(Object.values(a)) <= rest, auto: () => ({}), bot: () => { const o = {}, t = to(); for (let q = 0, r = rest; q < 200 && r > 0; q++) { const i = T.pick(t); if (S.c[i] + (o[i] || 0) + 1 < TW) { o[i] = (o[i] || 0) + 1; r--; } } return o; } }))[p]; for (const [i, v] of Object.entries(give)) S.c[i] += v; S.rest = 0; }
        }
        const dead = alive(T, S).filter(i => S.c[i] <= 0); if (dead.length) { S.out.push(dead); S.gone.push(...dead); }
      }
      const al = alive(T, S); return win.concat(ranks(N, i => al.includes(i) ? S.c[i] : -1).filter(g => al.includes(g[0])), outRank(S));
    },
    seat: chipSeat,
    view: (T, i) => { const S = T.S; return { ...tableV(S), show: S.show, pot: S.pot, b: betView(S), bd: S.bd, live: S.live, sn: S.sn.map(s => [hname(s), s[2]]), taken: S.sn.map(s => [s[0], s[1]]), h: S.h[i] || null, best: S.h[i] && S.bd.length === 4 ? hname(Hands.best(S.h[i].concat(S.bd))) : '', all: S.show ? S.live.map(j => [j, S.h[j], S.res[j].t, S.res[j].hit]) : null, win: S.win, rest: S.rest || 0, c: U_c(S, i) }; },
    draw(U) {
      const v = U.v, u = U.ui, all = {}; let act = ''; for (const x of v.all || []) all[x[0]] = x;
      if (U.k === 'snipe') { if (U.can) { u.a = u.a == null ? 1 : +u.a; const tk = n => v.taken.some(t => t[0] === u.a && t[1] === n); act = `<p class="hint">어떤 조합을 저격할까요</p><div class="chipset">${Hands.SN.map((t, i) => K.ui(t, 'set', 'a|' + i, u.a === i ? 'on' : '')).reverse().join('')}</div><div class="chipset ten">${range(10, i => K.ui(i + 1, 'set', 'n|' + (i + 1), +u.n === i + 1 ? 'on' : '', tk(i + 1))).join('')}</div><div class="row">${K.do(u.n ? `${u.n} ${Hands.SN[u.a]} 저격` : '숫자를 고르세요', [u.a, +u.n], 'go', !u.n || tk(+u.n))}${K.do('저격하지 않기', 'no')}</div>`; } else act = `<p class="hint">${U.wait.length ? U.nm(U.wait[0]) + '이 저격할 조합을 고릅니다.' : ''}</p>`; }
      else if (U.k === 'give' && U.can) { u.g = u.g || {}; const used = sum(Object.values(u.g)); act = `<p class="hint">남은 칩 ${v.rest - used}개를 나눠 줄 수 있습니다.</p>${v.c.map(([j, c]) => `<div class="step"><span>${U.nm(j)}, ${c}개</span>${K.ui('−', 'give', j + '|-1', 'sq')}<b>${u.g[j] || 0}</b>${K.ui('+', 'give', j + '|1', 'sq')}</div>`).join('')}${K.do('이대로 나눠 주기', u.g, 'go')}`; } else act = betUI(U);
      const H = {}; for (let j = 0; j < U.n; j++) { const c = j === U.me ? v.h : all[j] ? all[j][1] : v.live.includes(j) ? [null, null] : null; if (c) H[j] = c.map(x => ({ t: x === null ? '' : x, up: x !== null })); }
      const mid = v.bd.map((x, k) => PK.card(`r${v.round}b${k}`, [0, 'var(--cs)'], 1, { t: x, up: true, c: 'com', ox: (k - 1.5) * 1.1, z: k, neat: 1, d: k < 2 ? 900 + k * 160 : (k - 2) * 160 })).join('') + (v.bd.length < 4 ? range(4 - v.bd.length, k => `<div class="spot" data-k="q${k + v.bd.length}" style="--c:0;--s:var(--cs);--f:1;--ox:${(k + v.bd.length - 1.5) * 1.1}"></div>`).join('') : '');
      return pokerTable(U, { H, mid, text: j => all[j] ? all[j][2] + (all[j][3] ? '<small>저격당함</small>' : '') : '', bad: j => all[j] && all[j][3], dim: j => all[j] && all[j][3], c: 'five' }) + `<div class="hand${v.b && U.can ? ' tbh' : ''}">${v.sn.length ? `<ul class="snl">${v.sn.map(([t, j]) => `<li><b>${t}</b><span>${U.nm(j)}</span></li>`).join('')}</ul>` : ''}${v.best && !v.show ? `<p class="mysum">지금 조합 <b class="w">${v.best}</b></p>` : ''}${act}</div>`;
    },
    tap: { ...chipTap, give: (U, a) => { const [j, d] = a.split('|').map(Number), u = U.ui, c = U.v.c.find(x => x[0] === j)[1], used = sum(Object.values(u.g)), n = (u.g[j] || 0) + d; if (n >= 0 && (d < 0 || used < U.v.rest) && c + n < TW) u.g[j] = n; } }
  });
  function U_c(S, i) { return S.rest ? S.c.map((c, j) => [j, c]).filter(([j, c]) => j !== i && !S.gone.includes(j) && c > 0 && c < TW - 1) : []; }

  /* ---------- 수식 하이 로우 ---------- */
  const TONE = ['금', '은', '동', '흑'], OPS = ['+', '−', '÷'];
  const evalE = (e, N) => { const t = []; for (const x of e) { if (typeof x === 'string') t.push(x); else t.push(x[1] ? Math.sqrt(N[x[0]][0]) : N[x[0]][0]); } return Hands.calc(t); };
  function eqOk(e, h) { if (!Array.isArray(e) || e.length !== h.n.length * 2 - 1) return false; const ns = e.filter((_, i) => i % 2 === 0), os = e.filter((_, i) => i % 2); return ns.every(x => Array.isArray(x) && h.n[x[0]]) && new Set(ns.map(x => x[0])).size === h.n.length && ns.filter(x => x[1]).length === h.r && os.slice().sort().join() === h.o.slice().sort().join(); }
  const perms = a => a.length < 2 ? [a] : a.flatMap((x, i) => perms(a.filter((_, j) => j !== i)).map(p => [x, ...p]));
  function bestEq(h, goal) { let best = null, bd = 1e9; const os = [...new Set(perms(h.o).map(p => p.join('|')))].map(s => s.split('|')), rs = Hands.comb(range(h.n.length), Math.min(h.r, h.n.length)); for (const p of perms(range(h.n.length))) for (const o of os) for (const r of rs) { const e = p.flatMap((x, i) => i ? [o[i - 1], [x, r.includes(x) ? 1 : 0]] : [[x, r.includes(x) ? 1 : 0]]), v = evalE(e, h.n), d = Math.abs(v - goal); if (d < bd) { bd = d; best = e; } } return best || defEq(h); }
  const defEq = h => h.n.flatMap((_, i) => i ? [h.o[i - 1], [i, i < h.r ? 1 : 0]] : [[0, h.r ? 1 : 0]]), fv = v => v === null ? '' : v === Infinity || v === -Infinity ? '무한' : String(Math.round(v * 1000) / 1000).replace('-', '−'), eqs = (e, n) => e.map(x => typeof x === 'string' ? x : `${x[1] ? '√' : ''}${n[x[0]][0]}`).join(' ');
  DP.add({
    id: 'hilow', name: '수식 하이 로우', min: 4, max: 8,
    opts: [{ k: 'chips', t: '시작 칩', v: [[10, '10개'], [20, '20개'], [30, '30개']], d: 20 }, { k: 'end', t: '끝나는 때', v: [[0, '3명이 남으면'], [10, '10라운드'], [30, '30라운드']], d: 0 }],
    rules: [['카드', '숫자 카드 네 장을 쓴다. 한 장은 나만 보고, 세 장은 모두에게 보인다. 기호 카드는 +, −, ÷를 한 장씩 가진다'], ['특별한 기호', '√ 카드를 받으면 숫자 하나에 √를 씌운다. × 카드를 받으면 +, −, × 가운데 하나를 버린다'], ['칩 걸기', '공개된 숫자 카드가 두 장일 때 한 번, 세 장일 때 한 번 칩을 건다'], ['식 만들기', '가진 카드를 모두 써서 90초 안에 식을 만든다. 하이는 식의 값이 20에 가장 가까운 사람, 로우는 1에 가장 가까운 사람이 이긴다'], ['칩 나누기', '하이에서 이긴 사람과 로우에서 이긴 사람이 칩을 반씩 가진다. 둘 다 노리는 것이 스윙이다. 스윙은 둘 다 이겨야만 칩을 가진다']],
    * play(T) {
      const S = T.S, N = T.n; Object.assign(S, { c: Array(N).fill(T.o.chips), gone: [], out: [], act: {}, round: 0, lead: T.int(N) }); const stop = () => { const a = alive(T, S).length; return T.o.end ? S.round >= T.o.end || a < 2 : a <= Math.min(3, N - 1) || S.round >= 120; };
      while (!stop()) {
        const al = alive(T, S); S.round++; S.ante = 1; let D = T.mix(range(44, i => [i % 11, i / 11 | 0]).concat(['√', '√', '√', '√', '×', '×', '×', '×'])); Object.assign(S, { live: al, h: {}, act: {}, show: null, b: null, win: [] }); if (S.round > 1) S.lead = nextAlive(T, S, S.lead); anteAll(T, S, 1);
        const num = () => { const skip = []; for (;;) { const c = D.shift(); if (Array.isArray(c)) { if (skip.length) D = T.mix(D.concat(skip)); return c; } skip.push(c); } }; for (const i of al) S.h[i] = { n: [num()], o: OPS.slice(), r: 0 }; T.pop(`${S.round}라운드`, '', ''); yield T.wait(1500); T.pop('');
        const open = function* () { const x = []; for (const i of cw(T, S.lead).filter(i => S.live.includes(i))) { const c = D.shift(), h = S.h[i]; if (Array.isArray(c)) h.n.push(c); else { if (c === '√') h.r++; else x.push(i); while (!Array.isArray(D[0])) D.shift(); h.n.push(D.shift()); } } if (x.length) { S.cross = x; T.say('× 카드를 받은 사람은 하나를 버립니다'); const g = yield T.ask({ k: 'drop', who: x, ms: 25000, think: [1500, 5000], ok: (i, a) => a === '×' || (['+', '−'].includes(a) && S.h[i].o.includes(a)), auto: () => '×', bot: i => T.pick(['+', '−', '×'].filter(o => o === '×' || S.h[i].o.includes(o))) }); for (const i of x) if (g[i] !== '×') { const o = S.h[i].o; o[o.indexOf(g[i])] = '×'; } S.cross = null; T.say(''); } };
        yield* open(); yield* open(); const pw = i => { const h = S.h[i]; if (h.n.length < 3) return .5; if (h.n.length < 4) return cl(.35 + h.n.filter(x => x[0] >= 9 || x[0] <= 1).length * .13 + (h.o.includes('×') ? .15 : 0), 0, .9); const a = Math.abs(evalE(bestEq(h, 20), h.n) - 20), b = Math.abs(evalE(bestEq(h, 1), h.n) - 1); return cl(.95 - Math.min(a, b * 6) * .25, .15, .95); };
        yield* bets(T, '1차 베팅', pw); if (S.live.length > 1) { S.act = {}; yield* open(); const cache = {}; yield* bets(T, '최종 베팅', i => cache[i] = cache[i] || pw(i)); }
        if (S.live.length === 1) { S.win = S.live; S.c[S.live[0]] += S.pot; T.pop(`${T.nm(S.live[0])} 승리`, `${S.pot}개를 가져갑니다`, 'good'); yield T.wait(5000); }
        else {
          S.act = {}; T.say('카드를 모두 써서 식을 만드세요'); const g = yield T.ask({ k: 'eq', who: S.live, ms: 90000, think: [9e3, 30e3], ok: (i, a) => a && ['hi', 'lo', 'sw'].includes(a.m) && eqOk(a.e, S.h[i]) && (a.m !== 'sw' || eqOk(a.f, S.h[i])), auto: i => { const e = defEq(S.h[i]), v = evalE(e, S.h[i].n); return { m: v > 10 ? 'hi' : 'lo', e }; }, bot: i => { const h = S.h[i], a = bestEq(h, 20), b = bestEq(h, 1), x = Math.abs(evalE(a, h.n) - 20), y = Math.abs(evalE(b, h.n) - 1); return x < .02 && y < .02 && T.rnd() < .4 ? { m: 'sw', e: a, f: b } : x <= y * 5 ? { m: 'hi', e: a } : { m: 'lo', e: b }; } });
          const R = {}; for (const i of S.live) { const a = g[i], n = S.h[i].n; R[i] = { m: a.m, hi: a.m === 'lo' ? null : evalE(a.e, n), lo: a.m === 'hi' ? null : evalE(a.m === 'sw' ? a.f : a.e, n), t: a.m === 'sw' ? `${eqs(a.e, n)} / ${eqs(a.f, n)}` : eqs(a.e, n) }; }
          const top = (who, k, goal) => who.filter(i => R[i][k] !== null).sort((a, b) => { const x = Math.abs(R[a][k] - goal), y = Math.abs(R[b][k] - goal); if (Math.abs(x - y) > 1e-9 || x !== y && !(isFinite(x) && isFinite(y))) return x < y ? -1 : 1; const s = i => S.h[i].n.map(c => c[0] * 4 - c[1]), p = k === 'hi' ? Math.max(...s(b)) - Math.max(...s(a)) : Math.min(...s(a)) - Math.min(...s(b)); return p; })[0];
          let pool = S.live.slice(), hi, lo; for (;;) { hi = top(pool, 'hi', 20); lo = top(pool, 'lo', 1); const bad = pool.filter(i => R[i].m === 'sw' && !(hi === i && lo === i)); if (!bad.length) break; pool = pool.filter(i => !bad.includes(i)); if (!pool.length) { hi = lo = undefined; break; } }
          S.win = [...new Set([hi, lo].filter(x => x != null))]; if (!S.win.length) { split(T, S.live, S.pot, S.lead); T.pop('무승부', '칩을 나눕니다', ''); } else if (S.win.length === 1) { S.c[S.win[0]] += S.pot; T.pop(`${T.nm(S.win[0])} 승리`, `${S.pot}개를 모두 가져갑니다`, 'good'); } else { const q = S.pot >> 1; S.c[hi] += q; S.c[lo] += q; T.pop(`하이 ${T.nm(hi)}, 로우 ${T.nm(lo)}`, `${q}개씩 가져갑니다`, 'good'); }
          S.show = Object.fromEntries(S.live.map(i => [i, { m: { hi: '하이', lo: '로우', sw: '스윙' }[R[i].m], t: R[i].t, v: [R[i].hi, R[i].lo].filter(x => x !== null).map(fv).join(', ') }])); T.say(''); yield T.wait(11000); T.pop('');
        }
        const dead = alive(T, S).filter(i => S.c[i] <= 0); if (dead.length) { S.out.push(dead); S.gone.push(...dead); }
      }
      const al = alive(T, S); return ranks(N, i => al.includes(i) ? S.c[i] : -1).filter(g => al.includes(g[0])).concat(outRank(S));
    },
    seat: chipSeat,
    view: (T, i) => { const S = T.S; return { pot: S.pot, b: betView(S), live: S.live, win: S.win, show: S.show, h: Object.fromEntries(Object.entries(S.h).map(([j, h]) => [j, { n: h.n.map((c, k) => k || +j === i || (S.show && S.show[j]) ? c : null), o: h.o, r: h.r }])) }; },
    draw(U) {
      const v = U.v, u = U.ui, nc = c => c ? K.cd(c[0], 'num m' + c[1]) : K.cd('', 'back'), me = v.h[U.me]; let act = '';
      if (U.k === 'drop' && U.can) act = `<p class="hint">× 카드를 받았습니다. 하나를 버리세요.</p><div class="row">${['+', '−', '×'].map(o => K.do(`${o} 버리기`, o, '', o !== '×' && !me.o.includes(o))).join('')}</div>`;
      else if (U.k === 'eq' && U.can) {
        u.m = u.m || 'hi'; u.x = u.x || { e: [], f: [] }; const key = u.m === 'sw' ? u.w || 'e' : 'e', e = u.x[key], N = me.n.length, usedN = e.filter(x => Array.isArray(x)).map(x => x[0]), opsLeft = me.o.slice(); e.filter(x => typeof x === 'string').forEach(o => opsLeft.splice(opsLeft.indexOf(o), 1)); const rl = me.r - e.filter(x => Array.isArray(x) && x[1]).length, wantN = e.length % 2 === 0, full = x => eqOk(x, me), val = full(e) ? evalE(e, me.n) : null;
        act = `<div class="chipset">${[['hi', '하이, 20'], ['lo', '로우, 1'], ['sw', '스윙, 둘 다']].map(([k, t]) => K.ui(t, 'set', 'm|' + k, u.m === k ? 'on' : '')).join('')}</div>${u.m === 'sw' ? `<div class="chipset">${K.ui('20 쪽 식', 'set', 'w|e', key === 'e' ? 'on' : '')}${K.ui('1 쪽 식', 'set', 'w|f', key === 'f' ? 'on' : '')}</div>` : ''}<div class="eqn">${e.map((x, i) => `<button data-ui="root" data-v="${i}"${Array.isArray(x) && (x[1] || rl > 0) ? '' : ' disabled'}>${typeof x === 'string' ? x : (x[1] ? '√' : '') + me.n[x[0]][0]}</button>`).join('')}${e.length < N * 2 - 1 ? '<i></i>' : ''}<b>${val === null ? '' : '= ' + fv(val)}</b></div><div class="row tight">${me.n.map((c, i) => K.ui(c[0], 'n', i, 'cd num m' + c[1], !wantN || usedN.includes(i) || e.length > N * 2 - 2)).join('')}</div><div class="row tight">${me.o.map((o, i) => K.ui(o, 'o', o, 'op', wantN || me.o.slice(0, i + 1).filter(x => x === o).length > opsLeft.filter(x => x === o).length)).join('')}${K.ui('지우기', 'del', '')}</div>${rl > 0 ? `<p class="hint">식에 넣은 숫자를 누르면 √가 씌워집니다. 남은 √ ${rl}장</p>` : ''}${K.do('이 식으로 내기', { m: u.m, e: u.x.e, f: u.x.f }, 'go', !full(u.x.e) || (u.m === 'sw' && !full(u.x.f)))}`;
      } else if (U.k === 'eq') act = '<p class="hint">다른 사람이 식을 만들고 있습니다.</p>'; else act = betUI(U);
      const row = j => { const h = v.h[j], s = v.show && v.show[j]; return `<li class="${v.live.includes(j) ? '' : 'off'}${v.win.includes(j) ? ' win' : ''}"><span>${U.nm(j)}</span><div>${h.n.map(nc).join('')}<em>${h.o.join(' ')}${h.r ? ' √'.repeat(h.r) : ''}</em></div>${s ? `<b>${s.m} ${s.v}<small>${s.t}</small></b>` : ''}</li>`; };
      return `${potLine(v)}<ul class="hands hl">${Object.keys(v.h).map(Number).filter(j => j !== U.me).map(row).join('')}</ul>${me ? `<div class="mine"><div class="cards">${me.n.map(nc).join('')}</div><p>기호 <b>${me.o.join(' ')}${me.r ? ' √'.repeat(me.r) : ''}</b></p></div>${v.show && v.show[U.me] ? `<p class="hint">내 식 ${v.show[U.me].t} = ${v.show[U.me].v}</p>` : ''}` : ''}${act}`;
    },
    tap: { n: (U, a) => { eqKey(U).push([+a, 0]); }, o: (U, a) => { eqKey(U).push(a); }, del: U => { eqKey(U).pop(); }, root: (U, a) => { const x = eqKey(U)[+a]; if (Array.isArray(x)) x[1] = x[1] ? 0 : 1; } }
  });
  const eqKey = U => U.ui.x[U.ui.m === 'sw' ? U.ui.w || 'e' : 'e'];

  /* ---------- 무거운 13 ---------- */
  const PED = ['빨강', '초록', '파랑'], CH = ['r', 'g', 'b', 'w'];
  DP.add({
    id: 'heavy', name: '무거운 13', min: 3, max: 8,
    opts: [{ k: 'rounds', t: '라운드', v: [[7, '7라운드'], [14, '14라운드']], d: 14 }, { k: 'ms', t: '고르는 시간', v: [[1, '1분'], [2, '2분'], [3, '3분']], d: 3 }],
    rules: [['고르기', '0부터 6까지의 바위 카드 한 장과 색깔 칩 하나를 몰래 낸다. 칩과 같은 색의 받침대에 바위를 올린다'], ['올리는 순서', '무지개 칩을 낸 사람이 가장 먼저 올리고, 받침대도 마음대로 고른다. 그다음은 숫자가 큰 사람부터 올린다. 숫자가 같으면 선부터 시계 방향이다'], ['미루기', '라운드마다 한 번 차례를 뒤로 미룰 수 있다. 가장 먼저 미룬 사람이 가장 마지막에 올린다'], ['벌점', '내 바위를 올려 받침대의 합이 13 이상이 되면 무너진다. 그 받침대에 먼저 있던 바위의 수만큼 벌점을 받고, 받침대에는 내 바위만 남는다'], ['승부', '벌점이 가장 적은 사람이 이긴다. 벌점이 같으면 더 나중에 벌점을 받은 사람이 진다']],
    * play(T) {
      const S = T.S, N = T.n; Object.assign(S, { pt: Array(N).fill(0), rec: Array(N).fill(0), ped: [[], [], []], lead: T.int(N), round: 0, n: [], c: [], tick: 0 });
      for (let r = 0; r < T.o.rounds; r++) {
        if (r % 7 === 0) { S.n = range(N, () => range(7)); S.c = range(N, () => [2, 2, 2, 1]); } S.round = r + 1; Object.assign(S, { sub: null, ord: [], at: null, pass: [], done: [], hit: null }); T.pop(''); T.say(`${r + 1} / ${T.o.rounds} 라운드, 선 ${T.nm(S.lead)}`);
        const any = i => ({ v: T.pick(S.n[i]), c: T.pick(range(4).filter(k => S.c[i][k])) }), P = yield T.ask({ k: 'put', ms: T.o.ms * 60000, think: [2500, 9000], ok: (i, a) => a && S.n[i].includes(a.v) && [0, 1, 2, 3].includes(a.c) && S.c[i][a.c] > 0, auto: any, bot: i => { const b = range(6, () => any(i)).map(x => { const s = x.c === 3 ? Math.min(...S.ped.map(p => sum(p.map(q => q[0])))) : sum(S.ped[x.c].map(q => q[0])); return [x, (s + x.v >= 13 ? 9 : 0) + (13 - s < 5 ? 3 : 0) + T.rnd() * 3 + x.v * -.2]; }).sort((a, b) => a[1] - b[1]); return b[0][0]; } });
        for (let i = 0; i < N; i++) { S.n[i] = S.n[i].filter(x => x !== P[i].v); S.c[i][P[i].c]--; } S.sub = P; const seat = i => (i - S.lead + N) % N; let q = range(N).sort((a, b) => (P[b].c === 3) - (P[a].c === 3) || P[b].v - P[a].v || seat(a) - seat(b)); S.ord = q.slice(); T.say('올리는 순서가 정해졌습니다'); yield T.wait(3200); let lastHit = null; const late = [];
        while (q.length || late.length) {
          const isLate = !q.length, i = isLate ? late.pop() : q.shift(), x = P[i]; S.at = i; T.say(`${T.nm(i)}의 바위 ${x.v}`);
          const a = (yield T.ask({ k: 'place', who: [i], ms: 30000, think: [1100, 2600], ok: (_, a) => (a === 'pass' && !isLate) || (x.c === 3 ? [0, 1, 2].includes(a) : a === x.c), auto: () => x.c === 3 ? S.ped.map((p, k) => [sum(p.map(z => z[0])), k]).sort((a, b) => a[0] - b[0])[0][1] : x.c, bot: () => { const w = x.c === 3 ? S.ped.map((p, k) => [sum(p.map(z => z[0])) + x.v >= 13 ? 100 + p.length : -sum(p.map(z => z[0])), k]).sort((a, b) => a[0] - b[0])[0][1] : x.c, bad = sum(S.ped[w].map(z => z[0])) + x.v >= 13; return !isLate && ((bad && q.length) || T.rnd() < .06) ? 'pass' : w; } }))[i];
          if (a === 'pass') { late.push(i); S.pass.push(i); T.say(`${T.nm(i)}이 차례를 미뤘습니다`); yield T.wait(1100); continue; }
          const p = S.ped[a], s = sum(p.map(z => z[0])) + x.v; S.done.push(i); if (s >= 13) { const k = p.length; S.pt[i] += k; S.rec[i] = ++S.tick; lastHit = i; S.ped[a] = [[x.v, i]]; S.hit = { i, a, k, s, o: p }; T.fx('fall'); T.pop(`${PED[a]} 받침대가 무너졌습니다`, `합 ${s}. ${T.nm(i)} 벌점 ${k}점`, 'bad'); yield T.wait(3400); T.pop(''); S.hit = null; } else { p.push([x.v, i]); S.last = [a, p.length - 1]; T.fx('thud'); yield T.wait(1300); }
        }
        S.at = null; if (lastHit != null) S.lead = lastHit; yield T.wait(1200);
      }
      return ranks(N, i => [-S.pt[i], -S.rec[i]]);
    },
    seat: (T, j) => T.S.pt ? `벌점 ${T.S.pt[j]}${T.S.lead === j ? ', 선' : ''}` : '',
    view: (T, i) => { const S = T.S; return { ped: S.ped, n: S.n[i] || null, c: S.c[i] || null, all: S.sub ? S.ord.map(j => [j, S.sub[j].v, S.sub[j].c, S.done.includes(j) ? 'd' : S.at === j ? 'a' : S.pass.includes(j) ? 'p' : '']) : null, my: S.sub && S.sub[i] ? S.sub[i] : null, passed: S.pass.includes(i), last: S.last || null, hit: S.hit, r: S.round, left: S.sub ? null : S.c.map(c => c.slice()) }; },
    draw(U) {
      const v = U.v, u = U.ui, rock = (x, i, n, c, id) => `<div class="rk rk${(x[0] * 3 + x[1]) % 4} ${c}" data-k="${id}" style="--i:${i}"><b>${x[0]}</b></div>`;
      /* 바위는 늘 한 줄로 곧게 쌓인다. 여섯 층이 넘으면 탑 전체를 함께 줄여 화면 안에 담는다 */
      const ped = v.ped.map((p, k) => { const s = sum(p.map(x => x[0])), h = v.hit && v.hit.a === k ? v.hit : null, n = Math.max(p.length, h ? h.o.length + 1 : 0), dg = s >= 10 ? 'hot' : s >= 7 ? 'mid' : ''; return `<div class="ped ${CH[k]} ${h ? 'boom' : ''}"><div class="tw" style="--n:${Math.max(4, n)}">${h ? h.o.map((x, i) => rock(x, i, n, 'off f' + i % 4, `f${v.r}.${x[1]}`)).join('') : ''}${p.map((x, i) => rock(x, i, n, v.last && v.last[0] === k && v.last[1] === i && !h ? 'new' : h ? 'new late' : '', `${x[1]}.${x[0]}`)).join('')}</div><div class="pl"><strong class="${dg}">${s}<small>/ 13</small></strong></div><span>${PED[k]}</span></div>`; }).join(''); let act = '';
      if (U.k === 'put' && v.n) act = U.can ? `<p class="hint">바위 카드 한 장과 칩 하나를 고르세요.</p><div class="row tight seven">${range(7, i => K.ui(i, 'set', 'v|' + i, 'stn rk' + i % 4 + (+u.v === i && u.v != null ? ' on' : ''), !v.n.includes(i))).join('')}</div><div class="row tight">${['빨강', '초록', '파랑', '무지개'].map((t, i) => K.ui(`${t}<small>${v.c[i]}개</small>`, 'set', 'c|' + i, 'tok ' + CH[i] + (+u.c === i && u.c != null ? ' on' : ''), !v.c[i])).join('')}</div>${K.do(u.v != null && u.c != null ? `${['빨강', '초록', '파랑', '무지개'][u.c]}에 ${u.v} 내기` : '둘 다 고르세요', { v: +u.v, c: +u.c }, 'go', u.v == null || u.c == null)}` : '<p class="hint">냈습니다. 모두 내면 공개됩니다.</p>';
      else if (U.k === 'place') act = U.can ? `<p class="hint big">내 바위 <b>${v.my.v}</b>을 올릴 차례입니다</p>${v.my.c === 3 ? `<div class="row">${PED.map((t, i) => K.do(t + '에 올리기', i, 'tok ' + CH[i])).join('')}</div>` : K.do(`${PED[v.my.c]} 받침대에 올리기`, v.my.c, 'go')}${v.passed ? '' : K.do('차례 미루기', 'pass')}` : `<p class="hint">${U.wait.length ? U.nm(U.wait[0]) + '의 차례입니다.' : ''}</p>`;
      return `<div class="peds">${ped}</div>${v.all ? `<ol class="ord">${v.all.map(([j, n, c, s]) => `<li class="${CH[c]} ${s}"><span>${U.nm(j)}</span><b>${n}</b></li>`).join('')}</ol>` : ''}${act}`;
    }
  });

  /* ---------- 그라데이션 ---------- */
  const CUP = [0, 1, 2, 3, 2, 1, 0], CN = ['검정', '진회색', '연회색', '하양'], gradOk = a => Array.isArray(a) && a.length === 7 && a.every((x, i) => Number.isInteger(x) && x >= 0 && x <= 9 && (!i || x >= a[i - 1]) && (i < 2 || x > a[i - 2])) && sum(a) <= 30;
  const gradRnd = r => { for (;;) { const a = range(7, () => Math.floor(r() * 10)).sort((x, y) => x - y); if (gradOk(a) && sum(a) >= 26) return a; } };
  DP.add({
    id: 'gradation', name: '그라데이션', min: 2, max: 3,
    opts: [{ k: 'put', t: '나눠 담는 시간', v: [[1, '1분'], [3, '3분']], d: 3 }, { k: 'ms', t: '내는 시간', v: secs([30, 60, 90]), d: 60 }],
    rules: [['통 일곱 개', '검정, 진회색, 연회색, 하양, 연회색, 진회색, 검정 순서로 놓여 있다'], ['숫자 담기', '통마다 숫자를 하나씩 담는다. 오른쪽 통의 숫자는 왼쪽 통의 숫자보다 작으면 안 된다. 일곱 숫자의 합은 30을 넘으면 안 되고, 같은 숫자는 두 번까지 쓸 수 있다'], ['통 내기', '먼저 하는 사람이 통 하나를 낸다. 상대는 통의 색만 볼 수 있고, 숫자는 볼 수 없다'], ['승부', '담긴 숫자가 큰 사람이 1점을 얻는다. 일곱 번 겨루어 점수가 높은 사람이 이긴다'], ['셋이 할 때', '두 번 연달아 이긴 사람이 1위가 된다. 진 사람은 기다리던 사람과 자리를 바꾼다']],
    * play(T) {
      const S = T.S, N = T.n; S.w = Array(N).fill(0);
      const duel = function* (A, B, lead) {
        for (let g = 0; g < 20; g++) {
          Object.assign(S, { p: [A, B], cup: {}, used: { [A]: [], [B]: [] }, pt: { [A]: 0, [B]: 0 }, log: [], cur: {}, st: 'put', lead }); T.pop(''); T.say(`${T.nm(A)} 대 ${T.nm(B)}`); const C = yield T.ask({ k: 'put', who: [A, B], ms: T.o.put * 60000, think: [4e3, 14e3], ok: (i, a) => gradOk(a), auto: () => [1, 2, 3, 4, 5, 6, 9], bot: () => gradRnd(T.rnd) }); S.cup = C; S.st = 'duel';
          for (let r = 0; r < 7; r++) {
            S.cur = {}; for (const i of [lead, lead === A ? B : A]) { const o = i === A ? B : A, x = (yield T.ask({ k: 'cup', who: [i], ms: T.o.ms * 1000, think: [1500, 4500], ok: (_, a) => Number.isInteger(a) && a >= 0 && a < 7 && !S.used[i].includes(a), auto: () => range(7).find(k => !S.used[i].includes(k)), bot: () => { const f = range(7).filter(k => !S.used[i].includes(k)); if (S.cur[o] != null) { const c = CUP[S.cur[o]], g = [1.5, 3, 4.5, 4.5][c] + (c < 3 && T.rnd() < .5 ? [6, 4, 2][c] : 0), w = f.filter(k => C[i][k] > g).sort((a, b) => C[i][a] - C[i][b]); return w.length ? w[0] : f.sort((a, b) => C[i][a] - C[i][b])[0]; } return T.pick(f); } }))[i]; S.cur[i] = x; S.used[i].push(x); T.say(`${T.nm(i)}이 ${CN[CUP[x]]} 통을 냈습니다`); }
            const a = C[A][S.cur[A]], b = C[B][S.cur[B]]; S.open = true; if (a !== b) { const w = a > b ? A : B; S.pt[w]++; lead = S.lead = w; } S.log.push([S.cur[A], a, S.cur[B], b]); T.pop(a === b ? '무승부' : `${T.nm(a > b ? A : B)} 1점`, `${a} 대 ${b}`, a === b ? '' : 'good'); yield T.wait(3600); T.pop(''); S.open = false; if (Math.abs(S.pt[A] - S.pt[B]) > 6 - r) break;
          }
          if (S.pt[A] !== S.pt[B]) { const w = S.pt[A] > S.pt[B] ? A : B; S.w[w]++; T.pop(`${T.nm(w)} 대결 승리`, `${Math.max(S.pt[A], S.pt[B])} 대 ${Math.min(S.pt[A], S.pt[B])}`, 'good'); yield T.wait(4500); return w; } T.pop('동점', '다시 겨룹니다', ''); yield T.wait(3000);
        } S.w[A]++; return A;
      };
      const o = T.mix(range(N)); let a = o[0], b = o[1], c = o[2], lead = a, streak = null; if (N === 2) { const w = yield* duel(a, b, lead); return [[w], [w === a ? b : a]]; }
      for (let g = 0; g < 40; g++) { const w = yield* duel(a, b, lead), l = w === a ? b : a; if (streak === w) { const r = range(3).filter(i => i !== w); if (S.w[r[0]] !== S.w[r[1]]) return [[w], ...r.sort((x, y) => S.w[y] - S.w[x]).map(i => [i])]; T.pop('2위 결정전', `${T.nm(r[0])} 대 ${T.nm(r[1])}`, ''); yield T.wait(3000); const v = yield* duel(r[0], r[1], r[0]); return [[w], [v], [r[0] === v ? r[1] : r[0]]]; } streak = w; a = w; b = c; c = l; lead = w; } return ranks(3, i => S.w[i]);
    },
    seat: (T, j) => { const S = T.S; return S.p ? S.p.includes(j) ? `${S.pt[j]}점${T.n > 2 ? `, ${S.w[j]}승` : ''}${S.lead === j ? ', 선' : ''}` : `${S.w[j]}승, 쉬는 중` : ''; },
    view: (T, i) => { const S = T.S; return { st: S.st, p: S.p, my: S.cup[i] || null, used: S.used, pt: S.pt, log: S.log.map(([x, a, y, b]) => [CUP[x], a, CUP[y], b]), cur: Object.entries(S.cur).map(([j, x]) => [+j, CUP[x], S.open || +j === i ? S.cup[j][x] : null]), lead: S.lead }; },
    draw(U) {
      const v = U.v, u = U.ui, me = v.p.includes(U.me), cup = (c, n, x) => `<i class="cup c${c} ${x || ''}">${n == null ? '' : `<b>${n}</b>`}</i>`, side = j => { const o = v.cur.find(x => x[0] === j); return `<div><span>${U.nm(j)}</span>${o ? cup(o[1], o[2], 'big') : '<i class="cup none big"></i>'}<b>${v.pt[j]}점</b></div>`; };
      if (v.st === 'put') { if (!me || !U.can) return `<div class="cups">${CUP.map(c => cup(c)).join('')}</div><p class="hint">${me ? '담았습니다. 상대를 기다립니다.' : '두 사람이 숫자를 담고 있습니다.'}</p>`; u.a = u.a || [1, 2, 3, 4, 5, 6, 9]; const s = sum(u.a), ok = gradOk(u.a); return `<p class="target">합 <b class="${s > 30 ? 'over' : ''}">${s}</b> / 30</p><div class="fill">${CUP.map((c, i) => `<div>${K.ui('+', 'cup', i + '|1', 'sq', u.a[i] >= 9)}${cup(c, u.a[i])}${K.ui('−', 'cup', i + '|-1', 'sq', u.a[i] <= 0)}</div>`).join('')}</div><div class="chipset">${[['고르게', [2, 3, 4, 4, 5, 6, 6]], ['뒤에 몰기', [0, 0, 1, 2, 8, 9, 9]], ['가운데부터', [0, 1, 1, 6, 7, 7, 8]]].map(([t, a]) => K.ui(t, 'pre', a.join())).join('')}</div>${K.do(ok ? '이대로 담기' : s > 30 ? '합이 30을 넘었습니다' : '같은 숫자는 두 번까지입니다', u.a, 'go', !ok)}`; }
      return `<div class="vs">${side(v.p[0])}${side(v.p[1])}</div>${v.log.length ? `<div class="glog">${v.log.map(([c, a, d, b]) => `<div>${cup(c, a, a > b ? 'w' : '')}${cup(d, b, b > a ? 'w' : '')}</div>`).join('')}</div>` : ''}${me && v.my ? `<p class="hint">${U.can ? '낼 통을 누르세요.' : U.wait.length ? U.nm(U.wait[0]) + '의 차례입니다.' : ''}</p><div class="cups my">${CUP.map((c, i) => `<button data-do="${i}"${v.used[U.me].includes(i) || !U.can ? ' disabled' : ''} class="${v.used[U.me].includes(i) ? 'gone' : ''}">${cup(c, v.my[i])}</button>`).join('')}</div>` : `<p class="hint">${U.wait.length ? U.nm(U.wait[0]) + '의 차례입니다.' : ''}</p>`}`;
    },
    tap: { pre: (U, a) => { U.ui.a = a.split(',').map(Number); }, cup: (U, x) => { const [i, d] = x.split('|').map(Number), a = U.ui.a; a[i] = cl(a[i] + d, 0, 9); for (let k = i + 1; k < 7; k++) if (a[k] < a[k - 1]) a[k] = a[k - 1]; for (let k = i - 1; k >= 0; k--) if (a[k] > a[k + 1]) a[k] = a[k + 1]; } }
  });
  return { CUP, CN, gradOk, gradRnd, HDECK };
});
