/* 원작 규칙, 심리전: 러시안 룰렛, 돼지 저금통, 히든워드, 수식 신호등 */
(function (root, make) { if (typeof module === 'object' && module.exports) make(require('../core.js'), require('../lib/hands.js'), require('../lib/words.js')); else make(root.DP, root.Hands, root.Words); })(typeof self !== 'undefined' ? self : this, function (DP, Hands, Words) {
  'use strict';
  const { range, ranks, sum, cl } = DP;

  /* ---------- 러시안 룰렛 ----------
     약실은 자리 수만큼 있다. ch[자리]가 지금 그 자리 앞에 온 약실이다. 회전하면 모든 약실과 총구가 다음 자리로 옮겨 간다. */
  const COST = { pub: 1, pri: 2, r1: 3, r2: 4 };
  DP.add({
    id: 'roulette', name: '러시안 룰렛', line: '총알의 자리를 끝까지 쫓아라', min: 4, max: 6,
    opts: [{ k: 'ms', t: '차례 시간', v: [[30, '30초'], [60, '60초']], d: 60 }],
    rules: [['약실', '약실은 총알이 들어가는 칸이다. 사람 수만큼 있다. 네 명이면 총알이 한 개, 다섯 명이나 여섯 명이면 두 개다'], ['조사', '나란히 붙은 약실 두 개를 본다. 모두 함께 보면 크레딧 1개, 나 혼자 보면 2개를 쓴다'], ['회전', '약실과 총구를 시계 방향으로 함께 돌린다. 한 칸 돌리면 크레딧 3개, 두 칸 돌리면 4개를 쓴다'], ['조작', '크레딧을 한 번에 3개까지 몰래 넣는다. 모두가 넣은 크레딧이 6개가 되면, 마지막에 넣은 사람이 붙어 있는 약실 두 개를 몰래 맞바꾼다'], ['격발', '크레딧을 다 쓴 사람이 정해진 인원만큼 나오면 바로 방아쇠를 당긴다. 총알이 든 약실 앞에 앉은 사람이 진다']],
    * play(T) {
      const S = T.S, N = T.n; Object.assign(S, { b: T.mix(range(N, i => i < (N === 4 ? 1 : 2))), c: Array(N).fill(16), mz: T.int(N), pot: 0, log: [], fire: null, look: {}, turn: 0, lead: 0, know: range(N, () => Array(N).fill(null)), end: N === 4 ? 2 : 3 });
      const spin = k => { const r = a => { a = a.slice(); for (let q = 0; q < k; q++) a.unshift(a.pop()); return a; }; S.b = r(S.b); S.mz = (S.mz + k) % N; S.know = S.know.map(r); }, log = t => { S.log.unshift(t); S.log = S.log.slice(0, 14); T.say(t); }, broke = () => S.c.filter(x => x <= 0).length >= S.end;
      /* 고른 행동을 먼저 화면 가득 보여 주고, 그다음에 실제로 움직인다. 비공개 행동은 고른 사람에게만 내용이 보인다 */
      const card = function* (i, k, x) { T.say(''); S.card = { i, k, x }; T.fx('card'); yield T.wait(2700); };
      T.pop('자리를 정했습니다', `${T.nm(0)}부터 시작합니다`, ''); T.fx('cock'); yield T.wait(3000); T.pop('');
      main: for (let r = 0; r < 60; r++) {
        S.lead = r % N; S.round = r + 1; for (let k = 0; k < N; k++) {
          const p = (S.lead + k) % N; S.turn = p; S.look = {}; if (S.c[p] <= 0) { yield* card(p, 'none'); log(`${T.nm(p)} 비공개 행동`); S.card = null; yield T.wait(700); continue; }
          const K = S.know[p], a = (yield T.ask({
            k: 'turn', who: [p], ms: T.o.ms * 1000, think: [1800, 4800], auto: () => 'late',
            ok: (_, a) => a === 'late' ? false : a === 'pass' || (a && ((['pub', 'pri'].includes(a.k) && Number.isInteger(a.at) && a.at >= 0 && a.at < N && S.c[p] >= COST[a.k]) || (['r1', 'r2'].includes(a.k) && S.c[p] >= COST[a.k]) || (a.k === 'mod' && [1, 2, 3].includes(a.v) && S.c[p] >= a.v))),
            bot: () => { const c = S.c[p], hot = K[p] === true, cold = K[p] === false; const o = []; if (hot) { if (c >= 3) o.push({ k: 'r1' }, { k: 'r1' }); if (c >= 4) o.push({ k: 'r2' }); o.push({ k: 'mod', v: Math.min(3, c) }); } else if (!cold) { if (c >= 2) o.push({ k: 'pri', at: p }, { k: 'pri', at: (p + N - 1) % N }); o.push({ k: 'pub', at: p }); } else o.push('pass', { k: 'mod', v: 1 }, { k: 'pub', at: T.int(N) }, { k: 'mod', v: Math.min(2, c) }); return T.pick(o); }
          }))[p];
          if (a === 'late') yield* card(p, 'late'); else if (a === 'pass') yield* card(p, 'pass'); else yield* card(p, a.k, a.k === 'mod' ? a.v : ['pub', 'pri'].includes(a.k) ? [a.at, (a.at + 1) % N] : null); S.card = null;
          if (a === 'late') { S.c[p]--; log(`${T.nm(p)} 시간 초과, 크레딧 1개를 잃음`); }
          else if (a === 'pass') { log(`${T.nm(p)} 비공개 행동`); }
          else if (a.k === 'pub' || a.k === 'pri') { S.c[p] -= COST[a.k]; const q = [a.at, (a.at + 1) % N], seen = q.map(x => [x, S.b[x]]); T.fx('look'); if (a.k === 'pub') { S.look = { all: seen }; for (const m of S.know) for (const [x, v] of seen) m[x] = v; log(`${T.nm(p)} 공개 조사: ${q.map(x => T.nm(x)).join('·')} 앞, ${seen.filter(x => x[1]).length ? `총알 ${seen.filter(x => x[1]).length}개` : '총알 없음'}`); } else { S.look = { [p]: seen }; for (const [x, v] of seen) K[x] = v; log(`${T.nm(p)} 비공개 행동`); } yield T.wait(4200); }
          else if (a.k === 'r1' || a.k === 'r2') { const k = a.k === 'r1' ? 1 : 2; S.c[p] -= COST[a.k]; spin(k); S.spin = (S.spin || 0) + k; T.fx('spin'); log(`${T.nm(p)} 약실을 ${k === 1 ? '한 칸' : '두 칸'} 회전`); yield T.wait(2600); }
          else { S.c[p] -= a.v; S.pot += a.v; if (S.pot >= 6) { S.pot = 0; S.quiet = true; const at = (yield T.ask({ k: 'swap', quiet: true, who: [p], ms: 20000, think: [500, 900], ok: (_, a) => a && Number.isInteger(a.at) && a.at >= 0 && a.at < N, auto: () => ({ at: T.int(N) }), bot: () => ({ at: K[p] === true ? T.rnd() < .5 ? p : (p + N - 1) % N : T.int(N) }) }))[p].at, z = (at + 1) % N; [S.b[at], S.b[z]] = [S.b[z], S.b[at]]; [K[at], K[z]] = [K[z], K[at]]; S.quiet = false; } log(`${T.nm(p)} 비공개 행동`); }
          S.look = {}; if (broke()) break main; yield T.wait(1100);
        }
      }
      S.turn = null; S.fire = { at: -1, seen: {} }; T.say(''); T.pop('격발', `총구는 ${T.nm(S.mz)} 앞에 있습니다`, 'bad'); T.fx('spin'); yield T.wait(3600); T.pop('');
      for (let k = 0; k < N; k++) { const i = (S.mz + k) % N; S.fire.at = i; S.fire.st = 'aim'; T.fx('cock'); yield T.wait(2200); S.fire.seen[i] = S.b[i]; S.fire.st = S.b[i] ? 'bang' : 'dry'; T.fx(S.b[i] ? 'shot' : 'dry'); yield T.wait(S.b[i] ? 3400 : 1700); } S.fire.st = 'end';
      const lose = range(N).filter(i => S.b[i]); return [range(N).filter(i => !S.b[i]), lose];
    },
    seat: (T, j, me) => { const S = T.S; return S.fire && j in S.fire.seen ? S.fire.seen[j] ? '패배' : '생존' : j === me && S.c ? `크레딧 ${S.c[j]}` : ''; },
    view: (T, i) => { const S = T.S; const cd = S.card, hid = cd && !['pub', 'r1', 'r2', 'late'].includes(cd.k); return { mz: S.mz, card: cd ? hid && cd.i !== i ? { i: cd.i, k: 'x' } : cd : null, lead: S.lead, c: i >= 0 ? S.c[i] : null, turn: S.turn, look: S.look.all || S.look[i] || null, log: S.log, fire: S.fire, spin: S.spin || 0, end: S.end, nb: T.n === 4 ? 1 : 2, swap: S.quiet && S.turn === i }; },
    draw(U) {
      const v = U.v, u = U.ui, N = U.n, ang = i => (i / N) * 360, me = Math.max(0, U.me), sel = u.k && u.at != null ? [+u.at, (+u.at + 1) % N] : [], look = Object.fromEntries((v.look || []).map(x => x)), pick = U.can && (['pub', 'pri'].includes(u.k) || U.k === 'swap');
      const Q = { 4: [23.9, 26.6], 5: [27.8, 24], 6: [30, 20.9] }[N], cham = range(N, i => { const a = (ang(i) - ang(me) + 180) * Math.PI / 180, q = .7, x = 50 + Q[0] * q * Math.sin(a), y = 50 - Q[0] * q * Math.cos(a), X = 50 + 44 * Math.sin(a), Y = 50 - 44 * Math.cos(a), f = v.fire && i in v.fire.seen ? v.fire.seen[i] : look[i]; return `<button class="ch${sel.includes(i) ? ' on' : ''}${f === true ? ' bul' : f === false ? ' emp' : ''}${v.mz === i ? ' mz' : ''}${v.fire && v.fire.at === i ? ' at' : ''}" style="left:${x}%;top:${y}%;width:${Q[1] * q}%" data-ui="at" data-v="${i}"${pick ? '' : ' disabled'} aria-label="${U.nm(i)} 앞 약실"><i></i></button><span class="st${v.turn === i ? ' on' : ''}${v.fire && v.fire.seen[i] === true ? ' dead' : v.fire && v.fire.seen[i] === false ? ' safe' : ''}" style="left:${X}%;top:${Y}%">${U.nm(i)}${i === U.me ? '<em>나</em>' : ''}${v.lead === i && !v.fire ? '<u>선</u>' : ''}</span>`; }).join('');
      let act = ''; const go = u.at != null; if (U.can && U.k === 'swap') act = `<p class="hint">여섯 개가 찼습니다. 맞바꿀 이웃 약실을 고르세요. 누른 약실과 그다음 약실이 바뀝니다.</p>${K.do('몰래 맞바꾸기', { at: +u.at }, 'go', !go)}`;
      else if (U.can) act = `<div class="acts">${[['pub', '공개 조사', 1], ['pri', '비공개 조사', 2], ['r1', '한 칸 회전', 3], ['r2', '두 칸 회전', 4], ['mod', '조작에 넣기', 1]].map(([k, t, c]) => K.ui(`${t}<small>${k === 'mod' ? '1~3개' : c + '개'}</small>`, 'set', 'k|' + k, u.k === k ? 'on' : '', v.c < c)).join('')}${K.ui('넘기기<small>0개</small>', 'set', 'k|pass', u.k === 'pass' ? 'on' : '')}</div>` + (u.k === 'pub' || u.k === 'pri' ? `<p class="hint">약실을 누르면 그다음 약실과 함께 봅니다.</p>${K.do('두 약실 보기', { k: u.k, at: +u.at }, 'go', !go)}` : u.k === 'r1' || u.k === 'r2' ? K.do(u.k === 'r1' ? '한 칸 돌리기' : '두 칸 돌리기', { k: u.k }, 'go') : u.k === 'mod' ? `<div class="row">${[1, 2, 3].map(n => K.do(`${n}개 넣기`, { k: 'mod', v: n }, '', v.c < n)).join('')}</div>` : u.k === 'pass' ? K.do('행동하지 않고 넘기기', 'pass', 'go') : '<p class="hint">할 행동을 고르세요.</p>');
      else act = v.fire ? '' : `<p class="hint">${v.turn != null && v.turn !== U.me ? `${U.nm(v.turn)}의 차례입니다.` : ''}</p>`;
      const C = v.card, W = { pub: ['공개 조사', '모두가 두 약실을 함께 봅니다'], pri: ['비공개 조사', '나만 두 약실을 봅니다'], r1: ['한 칸 회전', '약실과 총구가 시계 방향으로 돕니다'], r2: ['두 칸 회전', '약실과 총구가 시계 방향으로 돕니다'], mod: ['조작에 넣기', `크레딧 ${C && C.x}개를 몰래 넣습니다`], pass: ['넘기기', '아무것도 하지 않습니다'], late: ['시간 초과', '크레딧 1개를 잃습니다'], none: ['넘기기', '남은 크레딧이 없습니다'], x: ['비공개 행동', '무엇을 했는지는 본인만 압니다'] };
      const pic = C && (Array.isArray(C.x) ? `<div class="two">${C.x.map(i => `<span><i class="hole"></i>${U.nm(i)}</span>`).join('')}</div>` : C.k === 'r1' || C.k === 'r2' ? `<div class="turn t${C.k[1]}"><img src="obj/cyl${N}.webp" alt=""></div>` : C.k === 'mod' ? `<div class="cr">${'<img src="obj/shell.webp" alt="">'.repeat(C.x)}</div>` : C.k === 'x' ? '<div class="veil"><i></i></div>' : '');
      const choice = C ? `<div class="choice c-${C.k}" data-k="c${C.i}.${v.log.length}.${C.k}"><p>${U.nm(C.i)}${C.i === U.me ? ' (나)' : ''}의 선택</p>${pic}<h1>${W[C.k][0]}</h1><small>${W[C.k][1]}</small></div>` : '';
      const F = v.fire && v.fire.at >= 0 && v.fire.st !== 'end' ? `<div class="shoot ${v.fire.st}" data-k="g${v.fire.at}"><p>${U.nm(v.fire.at)} 앞의 약실</p><div class="gun"><img src="obj/gun.webp" alt=""><i class="fl"></i><i class="sm"></i></div><h1>${v.fire.st === 'bang' ? '탕' : v.fire.st === 'dry' ? '찰칵' : '&nbsp;'}</h1><small>${v.fire.st === 'bang' ? '총알이 있었습니다' : v.fire.st === 'dry' ? '비어 있었습니다' : '방아쇠를 당깁니다'}</small></div>` : '';
      return `<p class="nbar">총알 <b>${v.nb}</b>개<small>약실 ${N}개 가운데</small></p><div class="drum n${N}"><div class="hub" style="transform:rotate(${v.spin * 360 / N}deg)"><img src="obj/cyl${N}.webp" alt=""></div><div class="mzl" style="transform:rotate(${ang(v.mz) - ang(me) + 180}deg)"><i></i></div>${cham}</div>${choice}${F}${v.c != null && !v.fire ? `<p class="cred"><u>내 크레딧<b>${v.c}</b></u><u><b>${v.end}</b> 명이 바닥나면 격발</u></p>` : ''}${act}${v.fire ? '' : `<ul class="log">${v.log.slice(0, 6).map(t => `<li>${t}</li>`).join('')}</ul>`}`;
    },
    tap: { at: (U, a) => { U.ui.at = +a; } }
  });

  /* ---------- 돼지 저금통 ---------- */
  DP.add({
    id: 'piggy', name: '돼지 저금통', line: '동전을 세고, 말을 의심하라', min: 3, max: 4,
    opts: [{ k: 'goal', t: '목표 승점', v: [[3, '3점'], [5, '5점'], [0, '생존']], d: 5 }],
    rules: [['저금통', '모두 흰 동전 하나와 검은 동전 하나가 든 저금통을 가진다. 선은 저금통을 하나 더 가진다'], ['넣고 넘기기', '저금통이 둘인 사람이 아래 저금통에 동전을 1개에서 5개까지 넣고, 원하는 사람에게 넘긴다. 넣은 동전은 모두가 본다'], ['말하기', '받은 사람은 20초 안에, 그 저금통에 흰 동전이나 검은 동전이 몇 개 들었는지 말한다. 한 색만 말한다'], ['의심', '말한 수가 틀렸다고 생각하면 10초 안에 버저를 누른다. 먼저 누른 한 사람만 의심할 수 있다. 정말 틀렸으면 의심한 사람이 1점을 얻고 말한 사람이 1점을 잃는다. 맞았으면 의심한 사람이 1점을 잃는다'], ['초기화', '한 명만 빼고 모두 신청하면 저금통이 처음 상태로 돌아간다. 신청하지 않은 한 명은 모든 저금통의 동전 수를 맞히는 도전을 할 수 있다. 성공하면 3점을 얻고, 실패하면 2점을 잃는다']],
    * play(T) {
      const S = T.S, N = T.n, surv = T.o.goal === 0; Object.assign(S, { pt: Array(N).fill(0), id: 0, bk: {}, low: Array(N).fill(null), up: null, col: 0, say: null, req: new Set(), out: [], open: null, last: null, hist: [], mem: range(N, () => ({})) });
      const live = () => range(N).filter(i => !S.out.includes(i)), nb = () => { const k = ++S.id; S.bk[k] = [1, 1]; return k; }, fresh = L => { S.bk = {}; S.id = 0; S.low = range(N, i => S.out.includes(i) ? null : nb()); S.up = [L, nb()]; S.req = new Set(); S.hist = []; }; let p = T.int(N); fresh(p); T.pop('시작', `선은 ${T.nm(p)}입니다`, ''); yield T.wait(2600); T.pop('');
      const done = () => surv ? live().length < 2 : S.pt.some(x => x >= T.o.goal);
      /* 초기화 신청은 어느 단계에서나 받는다 */
      const reset = (i) => { if (S.req.has(i)) S.req.delete(i); else S.req.add(i); return S.req.size >= live().length - 1; }; const doReset = function* () { const rest = live().find(i => !S.req.has(i)); let a = null; if (rest != null) { T.say(`${T.nm(rest)}은 모든 저금통을 맞히는 도전을 할 수 있습니다`); const ks = Object.keys(S.bk); a = (yield T.ask({ k: 'dare', who: [rest], ms: 90000, think: [2000, 5000], ok: (_, a) => a === 'no' || (a && typeof a === 'object' && ks.every(k => Array.isArray(a[k]) && a[k].length === 2 && a[k].every(Number.isInteger))), auto: () => 'no', bot: () => T.rnd() < .7 ? 'no' : Object.fromEntries(ks.map(k => [k, T.rnd() < .85 ? S.bk[k].slice() : [1, 2]])) }))[rest]; if (a !== 'no') { const ok = ks.every(k => a[k][0] === S.bk[k][0] && a[k][1] === S.bk[k][1]); S.pt[rest] += ok ? 3 : -2; T.pop(ok ? '도전 성공' : '도전 실패', `${T.nm(rest)} ${ok ? '+3' : '−2'}`, ok ? 'good' : 'bad'); yield T.wait(3800); if (surv && !ok) S.out.push(rest); } } if (done()) return; if (S.out.includes(p)) p = live()[0]; fresh(p); T.pop('초기화', '모든 저금통이 새것이 되었습니다', ''); yield T.wait(2600); T.pop(''); };
      for (let g = 0; g < 600 && !done(); g++) {
        S.act = p; S.say = null; S.open = null; S.last = null; let mv = null, rs = false; T.say(`${T.nm(p)}이 동전을 넣습니다`);
        const others = () => live().filter(i => i !== p); yield T.ask({ k: 'put', who: live(), ms: 60000, quiet: true, think: [1800, 4600], ok: (i, a) => a === 'reset' || (i === p && a && Number.isInteger(a.b) && Number.isInteger(a.w) && a.b >= 0 && a.w >= 0 && a.b + a.w >= 1 && a.b + a.w <= 5 && others().includes(a.to)), bot: i => i === p ? { b: T.int(3), w: 1 + T.int(3), to: T.pick(others()) } : T.rnd() < .03 && !S.req.has(i) ? 'reset' : null, on: (i, a) => { if (a === 'reset') { if (reset(i)) { rs = true; return 'end'; } return; } mv = a; return 'end'; } });
        if (rs) { yield* doReset(); continue; } if (!mv) mv = { b: 1, w: 0, to: T.pick(others()) };
        const k = S.low[p]; S.bk[k][0] += mv.b; S.bk[k][1] += mv.w; S.last = { k, b: mv.b, w: mv.w, f: p, to: mv.to }; S.hist.push([k, mv.b, mv.w]); S.ph = 'in'; T.fx('drop'); T.say(`${T.nm(p)}이 ${k}번 저금통에 동전을 넣었습니다`); yield T.wait(3600); S.ph = 'go'; T.fx('slide'); T.say(`${k}번 저금통이 ${T.nm(mv.to)}에게 갑니다`); S.low[p] = S.up[1]; const q = mv.to; S.up = [q, S.low[q]]; S.low[q] = k; [S.up[1], S.low[q]] = [k, S.up[1]]; S.recv = k; yield T.wait(1900); S.ph = '';
        S.act = q; S.col = 1 - S.col; const real = S.bk[k][S.col], cn = S.col ? '하양' : '검정'; T.say(`${T.nm(q)}은 ${k}번의 ${cn} 동전이 몇 개인지 말하세요`); const c = (yield T.ask({ k: 'say', who: [q], ms: 20000, think: [2500, 7000], ok: (_, a) => a && Number.isInteger(a.n) && a.n >= 0 && a.n < 200, auto: () => ({ n: 0 }), bot: () => ({ n: T.rnd() < .58 ? real : Math.max(0, real + (T.rnd() < .5 ? 1 : -1)) }) }))[q].n; S.say = { i: q, k, c: S.col, n: c };
        let d = null; T.say(`${T.nm(q)}: "${cn} ${c}개"`); yield T.ask({ k: 'doubt', who: live().filter(i => i !== q), ms: 10000, think: [2000, 8000], ok: (i, a) => a === 'doubt' || a === 'ok', auto: () => 'ok', bot: () => (c !== real ? T.rnd() < .5 : T.rnd() < .1) ? 'doubt' : 'ok', on: (i, a) => { if (a === 'doubt') { d = i; return 'end'; } return 'done'; } });
        if (d != null) { T.fx('buzz'); T.pop('의심', `${T.nm(d)}이 버저를 눌렀습니다`, 'bad'); yield T.wait(2400); T.pop(''); T.fx('coin'); S.open = { k, b: S.bk[k][0], w: S.bk[k][1] }; const ok = c !== real; let lose; if (ok) { S.pt[d]++; S.pt[q]--; lose = q; } else { S.pt[d]--; lose = d; } T.pop(ok ? '의심 성공' : '의심 실패', `${cn} 동전은 ${real}개. ${ok ? `${T.nm(d)} +1, ${T.nm(q)} −1` : `${T.nm(d)} −1`}`, ok ? 'good' : 'bad'); yield T.wait(5200); T.pop(''); delete S.bk[k]; S.up[1] = nb(); if (surv) { S.out.push(lose); if (done()) break; if (S.out.includes(q)) { const nx = live()[0]; const kk = S.up[1]; delete S.bk[S.low[q]]; S.low[q] = null; S.up = [nx, kk]; p = nx; continue; } S.low[lose] && delete S.bk[S.low[lose]]; S.low[lose] = null; } }
        p = q;
      }
      return surv ? live().map(i => [i]).slice(0, 1).concat(S.out.slice().reverse().map(i => [i]), live().slice(1).map(i => [i])) : ranks(N, i => S.pt[i]);
    },
    seat: (T, j) => { const S = T.S; return S.pt ? S.out.includes(j) ? '탈락' : `${S.pt[j]}점${S.req.has(j) ? ', 초기화 신청' : ''}` : ''; },
    view: (T, i) => { const S = T.S; return { low: S.low, up: S.up, act: S.act, col: S.col, say: S.say, last: S.last, ph: S.ph || '', pt: S.pt, open: S.open, req: S.req.size, my: S.req.has(i), out: S.out, ks: Object.keys(S.bk).map(Number), need: T.n - S.out.length - 1 }; },
    draw(U) {
      const v = U.v, u = U.ui, live = range(U.n).filter(i => !v.out.includes(i)), coin = (c, n, x) => `<i class="cn ${c}"${x || ''}></i>`.repeat(n); let act = '';
      /* 자리마다 높이가 다른 받침대 두 개: 왼쪽 앞이 낮은 칸, 오른쪽 뒤가 높은 칸. 받은 저금통은 늘 높은 칸에 놓이고, 넘긴 사람의 높은 칸 저금통은 낮은 칸으로 내려온다 */
      const hot = v.last && v.ph === 'in' ? v.last.k : U.k === 'say' || U.k === 'doubt' ? v.up && v.up[1] : v.open ? v.open.k : U.k === 'put' ? v.low[v.act] : null;
      const slot = (k, c) => `<div class="slot ${c}${hot && k === hot ? ' hot' : ''}"><i class="box"></i>${k ? `<div class="pg" data-k="p${k}"><img src="obj/pig.webp" alt=""><b>${k}</b></div>` : ''}${c === 'lo' && v.ph === 'in' && k === v.last.k ? `<span class="pour" data-k="pour${k}.${v.last.b}.${v.last.w}">${[...'b'.repeat(v.last.b) + 'w'.repeat(v.last.w)].map((x, i) => coin(x, 1, ` style="--i:${i}"`)).join('')}</span>` : ''}</div>`;
      if (U.k === 'put' && U.can && v.act === U.me) { u.b = u.b || 0; u.w = u.w || 0; const t = u.b + u.w; act = `<p class="hint big"><b>${v.low[U.me]}</b>번 저금통에 넣을 동전</p><div class="mint">${K.ui(`${coin('b', 1)}<span>검정 넣기</span>`, 'coin', 'b|1', '', t >= 5)}${K.ui(`${coin('w', 1)}<span>하양 넣기</span>`, 'coin', 'w|1', '', t >= 5)}</div><div class="tray">${range(5, i => i < u.b ? K.ui(coin('b', 1), 'coin', 'b|-1') : i < t ? K.ui(coin('w', 1), 'coin', 'w|-1') : '<em></em>').join('')}<strong>${t}<small>/ 5</small></strong></div><p class="hint">누구에게 넘길까요</p><div class="chipset">${live.filter(i => i !== U.me).map(i => K.ui(U.nm(i), 'set', 'to|' + i, +u.to === i && u.to != null ? 'on' : '')).join('')}</div>${K.do(t ? `${t}개 넣고 넘기기` : '동전을 고르세요', { b: u.b, w: u.w, to: +u.to }, 'go', !t || u.to == null)}`; }
      else if (U.k === 'say' && U.can) { u.n = u.n == null ? 1 : u.n; act = `<p class="hint big"><b>${v.up[1]}</b>번 저금통의 ${coin(v.col ? 'w' : 'b', 1)} ${v.col ? '하얀' : '검은'} 동전은 몇 개일까요</p>${K.step('개수', u.n, 'n|-1|0|99', 'n|1|0|99')}${K.do(`"${v.col ? '하양' : '검정'} ${u.n}개"라고 말하기`, { n: u.n }, 'go')}`; }
      else if (U.k === 'doubt' && U.can) act = `<div class="row">${K.do('의심한다', 'doubt', 'go')}${K.do('넘어간다', 'ok')}</div>`;
      else if (U.k === 'dare' && U.can) { u.d = u.d || Object.fromEntries(v.ks.map(k => [k, [1, 1]])); act = `<p class="hint">모든 저금통의 동전을 맞히면 3점, 틀리면 −2점입니다.</p>${v.ks.map(k => `<div class="dare"><b>${k}번</b><span>검정</span>${K.ui('−', 'dare', k + '|0|-1', 'sq')}<i>${u.d[k][0]}</i>${K.ui('+', 'dare', k + '|0|1', 'sq')}<span>하양</span>${K.ui('−', 'dare', k + '|1|-1', 'sq')}<i>${u.d[k][1]}</i>${K.ui('+', 'dare', k + '|1|1', 'sq')}</div>`).join('')}<div class="row">${K.do('도전한다', u.d, 'go')}${K.do('도전하지 않는다', 'no')}</div>`; }
      else if (U.k === 'put' && v.act !== U.me) act = `<p class="hint">${U.nm(v.act)}이 동전을 넣고 있습니다.</p>`;
      const rs = U.k === 'put' && U.me >= 0 && !v.out.includes(U.me) ? K.do(`${v.my ? '초기화 신청 취소' : '초기화 신청'} (${v.req} / ${v.need})`, 'reset', 'thin') : '';
      return `<div class="pens n${U.n}">${range(U.n, i => `<div class="pen${v.act === i ? ' on' : ''}${v.out.includes(i) ? ' off' : ''}${i === U.me ? ' me' : ''}"><div class="steps">${slot(v.up && v.up[0] === i ? v.up[1] : 0, 'up')}${slot(v.low[i], 'lo')}</div><p><b>${U.nm(i)}</b></p></div>`).join('')}</div>${v.say ? `<p class="quote">${U.nm(v.say.i)}<b>"${v.say.c ? '하양' : '검정'} ${v.say.n}개"</b></p>` : v.last && v.ph ? `<p class="putc"><b>${v.last.k}번</b>${coin('b', v.last.b)}${coin('w', v.last.w)}<span>${[v.last.b ? `검정 ${v.last.b}` : '', v.last.w ? `하양 ${v.last.w}` : ''].filter(Boolean).join(', ')}</span></p>` : ''}${v.open ? `<p class="putc open"><b>${v.open.k}번 안</b>${coin('b', Math.min(9, v.open.b))}<span>${v.open.b}</span>${coin('w', Math.min(9, v.open.w))}<span>${v.open.w}</span></p>` : ''}${act}${rs}`;
    },
    tap: { coin: (U, a) => { const [k, d] = a.split('|'), u = U.ui; u[k] = Math.max(0, (u[k] || 0) + +d); }, dare: (U, a) => { const [k, c, d] = a.split('|').map(Number), x = U.ui.d[k]; x[c] = Math.max(0, x[c] + d); } }
  });

  /* ---------- 히든워드 ---------- */
  const clean = a => typeof a === 'string' ? (a.normalize('NFC').replace(/\s+/g, '').slice(0, 12).match(/^(?=.*[가-힣a-z0-9]).+$/i) || [''])[0] : '';
  const GOAL = 95, HMAX = 10;   /* 이만큼 가까우면 정답을 맞힌다. 힌트 열 개 안에 나오지 않으면 AI가 하나 공개한다 */
  DP.add({
    id: 'word', ai: true, name: '히든워드', line: '들키지 않게, 그러나 가깝게', min: 2, max: 6,
    opts: [{ k: 'ms', t: '힌트 시간', v: [[60, '1분'], [120, '2분']], d: 120 }],
    rules: [['숨기기', '봉투에서 명사 다섯 개가 나온다. 라운드마다 그 가운데 하나를 골라 숨긴다. 고유명사는 나오지 않는다'], ['힌트', '출제자가 힌트를 말하면 AI가 숨긴 단어와 얼마나 가까운지 알려 준다. 힌트는 명사만 쓸 수 있고, 고유명사도 된다. 정답이 들어간 말은 쓸 수 없다'], ['힌트 10개', '95% 이상이 나오면 바로 정답을 맞힌다. 힌트 10개를 내도 95% 이상이 나오지 않으면, AI가 95% 이상인 힌트를 하나 공개하고 정답 맞히기로 넘어간다'], ['맞히기', '나머지는 30초 안에 정답을 적어 함께 공개한다. 맞힌 사람은 1점을 얻는다'], ['아무도 못 맞히면', '출제자가 점수를 얻는다. 시간이 다 되어 95% 이상이 나오지 않았다면 힌트를 더 준다. 점수는 2점, 3점으로 커진다'], ['2라운드', '모든 점수가 두 배다']],
    * play(T) {
      const S = T.S, N = T.n; Object.assign(S, { pt: Array(N).fill(0), env: Words.envelopes(N, T.rnd), word: Array(N).fill(null), old: Array(N).fill(null), hints: [], stage: 0, who: null, ans: null }); const order = T.mix(range(N));
      for (let r = 0; r < 2; r++) {
        S.round = r + 1; S.who = null; S.hints = []; S.ans = null; T.say(`${r + 1}라운드, 숨길 단어를 고르세요`); const g = yield T.ask({ k: 'pick', ms: 60000, think: [2e3, 6e3], ok: (i, a) => S.env[i].includes(a) && a !== S.old[i], auto: i => S.env[i].find(w => w !== S.old[i]), bot: i => T.pick(S.env[i].filter(w => w !== S.old[i])) }); for (let i = 0; i < N; i++) { S.word[i] = g[i]; S.old[i] = g[i]; }
        for (const p of order) {
          /* 한 낱말에 힌트는 10개까지이고, 95% 이상이 나오면 바로 맞힌다. 10개를 다 써도 없으면 95% 이상인 단어를 하나 공개하고 맞힌다. 시간이 다 되면 가까운 단어를 하나 공개하고 맞힌 뒤, 95%가 아직이면 다음 차로 가서 힌트를 더 준다. 3차에도 시간이 다 되면 95% 이상인 단어를 공개한다 */
          S.who = p; S.hints = []; const w = S.word[p], near = Words.near(w, 200), sims = near.map(x => [x, Words.sim(w, x)]), full = () => S.hints.some(h => h[1] >= GOAL), left = f => sims.filter(([x, s]) => !S.hints.some(h => h[0] === x) && f(s)); let solved = false, cnt = 0; S.cnt = 0; for (let st = 1; st <= 6 && !solved && !full(); st++) {
            S.stage = st; S.ans = null; T.pop(`${st}차 힌트`, `출제자 ${T.nm(p)}`, ''); yield T.wait(2200); T.pop(''); T.say(`${GOAL}% 이상이 나올 때까지, 힌트를 ${HMAX}개까지 줍니다`); const len = 8 + T.int(5); let n = 0;
            yield T.ask({ k: 'hint', who: [p], ms: T.o.ms * 1000, think: [2200, 4600], ok: (_, a) => { const x = clean(a); return x && Words.noun(x) && !x.includes(w) && !S.hints.some(h => h[0] === x) && Words.sim(w, x) != null ? x : false; },
              bot: () => { const goal = 42 + 53 * Math.min(1, n / len), go = n >= len ? left(s => s >= GOAL) : [], L = go.length ? go : left(s => s < GOAL).map(x => [x[0], Math.abs(x[1] - goal)]).sort((a, b) => a[1] - b[1]).slice(0, 5); return L.length ? T.pick(L)[0] : Words.pick(T.rnd); }, on: (_, a) => { const s = Words.sim(w, a); n++; S.hints.push([a, s, st]); S.cnt = ++cnt; if (s >= GOAL || cnt >= HMAX) return 'end'; } });
            if (!full()) { const ten = cnt >= HMAX, z = left(s => ten ? s >= GOAL : st > 2 || s < GOAL)[0]; if (z) { S.hints.push([z[0], z[1], st, 1]); T.say(ten ? `힌트 ${HMAX}개를 모두 썼습니다. AI가 공개한 힌트는 '${z[0]}', ${z[1]}%입니다` : `시간이 끝났습니다. AI가 공개한 힌트는 '${z[0]}', ${z[1]}%입니다`); yield T.wait(3600); } }
            T.say('정답을 적으세요'); const who = range(N).filter(i => i !== p), top = Math.max(...S.hints.map(h => h[1]), 0), a = yield T.ask({ k: 'guess', who, ms: 30000, think: [4e3, 14e3], ok: (i, a) => typeof a === 'string' && a.trim().length > 0 && a.length < 12 ? a.trim() : false, auto: () => '', bot: () => T.rnd() < (top - 40) / 90 ? w : T.pick(near.slice(0, 12)) });
            S.ans = who.map(i => [i, a[i] || '', a[i] === w]); const hit = who.filter(i => a[i] === w), v = (1 + r) * Math.min(st, 3); if (hit.length) { solved = true; for (const i of hit) S.pt[i] += v; } else S.pt[p] += v; T.pop(hit.length ? `정답 '${w}'` : '아무도 맞히지 못했습니다', hit.length ? `${hit.map(i => T.nm(i)).join(', ')} +${v}` : `${T.nm(p)} +${v}`, hit.length ? 'good' : ''); S.show = hit.length || full() || st === 6 ? w : null; yield T.wait(6000); T.pop(''); S.show = null;
          }
        }
      }
      return ranks(N, i => S.pt[i]);
    },
    /* 모르는 말이면 AI가 먼저 읽는다 */
    pre: (T, i, a) => T.req && T.req.k === 'hint' && clean(a) ? [clean(a), T.S.word[i]] : null,
    seat: (T, j) => T.S.pt ? `${T.S.pt[j]}점${T.S.who === j ? ', 출제자' : ''}` : '',
    view: (T, i) => { const S = T.S; return { env: i >= 0 && S.who == null ? S.env[i] : null, old: i >= 0 ? S.who == null ? S.old[i] : null : null, my: S.word[i] || null, who: S.who, hints: S.hints, cnt: S.cnt || 0, st: S.stage, r: S.round, ans: S.ans, show: S.show || null, miss: S.miss || null }; },
    draw(U) {
      const v = U.v, u = U.ui; if (v.who == null) return U.me < 0 || !U.can ? '<p class="hint">숨길 단어를 고르고 있습니다.</p>' : `<div class="env">${v.env.map(w => K.do(w, w, 'big' + (v.old === w ? ' gone' : ''), v.old === w)).join('')}</div><p class="hint">하나는 이번 라운드에, 다른 하나는 다음 라운드에 씁니다.</p>`;
      const mine = v.who === U.me, bar = v.hints.map(([w, s, st, ai]) => `<li class="${s >= 95 ? 'top' : st === v.st ? '' : 'old'}"><span>${U.esc(w)}${ai ? '<small>AI</small>' : ''}</span><i style="--p:${s}%"></i><b>${s}%</b></li>`).reverse().join('');
      const wait = U.k === 'hint' && U.can && u.sent && u.sent !== v.miss && !v.hints.some(h => h[0] === u.sent);
      return `${mine ? `<p class="target">내 단어 <b>${v.my}</b></p>` : v.show ? `<p class="target">정답 <b>${v.show}</b></p>` : `<p class="target">${v.st}차, 맞히면 <b>${Math.min(v.st, 3) * v.r}점</b></p>`}<p class="aih">AI가 잰 유사도${U.k === 'hint' ? `, 힌트 ${v.cnt}/${HMAX}개` : ''}</p><ul class="sims">${wait ? `<li class="wait"><span>${U.esc(u.sent)}</span><em>AI가 재고 있습니다</em></li>` : ''}${bar || (wait ? '' : '<li class="none">아직 힌트가 없습니다</li>')}</ul>${mine && v.miss ? `<p class="hint">'${U.esc(v.miss)}'은(는) 지금 잴 수 없습니다. 다른 말을 써 보세요.</p>` : ''}${v.ans ? `<ul class="hands">${v.ans.map(([i, w, ok]) => `<li class="${ok ? 'win' : ''}"><span>${U.nm(i)}</span><b>${U.esc(w) || '쓰지 못함'}</b></li>`).join('')}</ul>` : ''}${U.k === 'hint' ? `<p class="hint">${v.hints.length ? `지금까지 가장 높은 유사도는 ${Math.max(...v.hints.map(h => h[1]))}%입니다. ` : ''}95% 이상이 나오거나 힌트 ${HMAX}개를 모두 쓰면 정답을 맞힙니다.</p>` : ''}`;
    },
    type(U) { return U.can && U.k === 'hint' ? { ph: '힌트 (명사만, 고유명사도 됨)', b: '말하기', bad: w => Words.noun(w) ? '정답이 들어간 말이나 이미 쓴 말은 힌트로 쓸 수 없습니다.' : `명사만 쓸 수 있습니다. '${w}'은(는) 명사가 아닙니다.`, norm: clean, ok: w => w && Words.noun(w) && !w.includes(U.v.my) && !U.v.hints.some(h => h[0] === w) } : U.can && U.k === 'guess' ? { ph: '정답이라고 생각하는 단어', b: '내기', ok: w => w.length > 0 } : null; }
  });

  /* ---------- 수식 신호등 ---------- */
  const SY = ['+', '−', '×', '÷', '=', '²'], KEYS = [...'1234567890', ...SY];
  function eqValid(s) {
    if (!/^\d/.test(s) || !s.includes('=')) return false; const vals = []; for (const side of s.split('=')) { const m = side.match(/\d+|[+−×÷²]/g); if (!m || m.join('') !== side) return false; const t = []; for (let i = 0; i < m.length; i++) { const x = m[i]; if (/\d/.test(x)) { if (x.length > 1 && x[0] === '0') return false; if (m[i - 1] && /\d|²/.test(m[i - 1])) return false; t.push(+x); } else if (x === '²') { if (!m[i - 1] || !/\d/.test(m[i - 1])) return false; t[t.length - 1] = t[t.length - 1] ** 2; } else t.push(x); } if (/²\d/.test(side)) return false; const v = Hands.calc(t); if (v === null || !isFinite(v)) return false; vals.push(v); } return vals.length > 1 && vals.every(v => Math.abs(v - vals[0]) < 1e-9);
  }
  /* 제곱 다음에는 숫자가 올 수 없고 기호가 이어질 수 있다는 원작 설명에 맞춰, 제곱 뒤의 +, − 같은 기호는 허락한다 */
  const light = (g, a) => { const r = [...g].map((c, i) => c === a[i] ? 2 : 0), n = {}; [...a].forEach((c, i) => { if (r[i] !== 2) n[c] = (n[c] || 0) + 1; }); [...g].forEach((c, i) => { if (!r[i] && n[c]) { r[i] = 1; n[c]--; } }); return r; };
  function randEq(n, rnd) { const D = () => 1 + Math.floor(rnd() * 98); for (let t = 0; t < 60000; t++) { const o = '+−×÷'[Math.floor(rnd() * 4)], a = D(), b = rnd() < .5 ? D() : 1 + Math.floor(rnd() * 9), o2 = rnd() < .5 ? '+−×÷'[Math.floor(rnd() * 4)] + (1 + Math.floor(rnd() * 9)) : '', l = `${a}${o}${b}${o2}`, m = l.match(/\d+|[+−×÷]/g).map(x => /\d/.test(x) ? +x : x), v = Hands.calc(m); if (!Number.isInteger(v) || v < 0) continue; const s = `${l}=${v}`; if (s.length === n && eqValid(s)) return s; } return n === 7 ? '12+3=15' : '120+3=123'; }
  DP.add({
    id: 'light', name: '수식 신호등', line: '세 가지 색으로 상대의 식을 읽어라', min: 2, max: 2,
    opts: [{ k: 'len', t: '칸 수', v: [[7, '7칸'], [9, '9칸']], d: 9 }, { k: 'ms', t: '회차 시간', v: [[1, '1분'], [3, '3분'], [5, '5분']], d: 5 }],
    rules: [['숨기기', '숫자와 +, −, ×, ÷, =, 제곱을 써서 계산이 맞는 식을 3분 안에 만들어 숨긴다'], ['맞히기', '상대의 식을 짐작해 칸을 모두 채운다. 이때는 계산이 맞지 않는 식을 써도 된다'], ['신호등', '초록은 숫자와 자리가 모두 맞다는 뜻이다. 노랑은 식에 들어 있지만 자리가 다르다는 뜻이다. 빨강은 식에 들어 있지 않다는 뜻이다'], ['승부', '상대의 식을 먼저 맞히면 이긴다. 같은 회차에 둘 다 맞히면 새 식으로 다시 겨룬다']],
    * play(T) {
      const S = T.S, n = T.o.len; for (let g = 0; g < 20; g++) {
        Object.assign(S, { sec: [null, null], gs: [[], []], round: 0, show: false }); T.pop(''); T.say('숨길 식을 만드세요'); const a = yield T.ask({ k: 'make', ms: 180000, think: [3e3, 9e3], ok: (i, a) => typeof a === 'string' && a.length === n && eqValid(a), auto: () => randEq(n, T.rnd), bot: () => randEq(n, T.rnd) }); S.sec = [a[0], a[1]]; const pool = [null, null];
        for (let r = 0; r < 40; r++) {
          S.round = r + 1; T.say(`${r + 1}회차`); const q = yield T.ask({ k: 'guess', ms: T.o.ms * 60000, think: [5e3, 16e3], ok: (i, a) => typeof a === 'string' && a.length === n && [...a].every(c => KEYS.includes(c)), auto: () => '', bot: i => { if (!pool[i]) pool[i] = range(500, () => randEq(n, T.rnd)); const ans = S.sec[1 - i]; let ok = pool[i].filter(e => S.gs[i].every(([g, l]) => !g || light(g, e).join() === l.join())); if (r > 5 && T.rnd() < .22) return ans; if (T.rnd() < .35) ok = pool[i]; return ok.length ? T.pick(ok) : randEq(n, T.rnd); } });
          for (const i of [0, 1]) S.gs[i].push([q[i] || '', q[i] ? light(q[i], S.sec[1 - i]) : []]); const w = [0, 1].filter(i => q[i] === S.sec[1 - i]); if (w.length === 2) { S.show = true; T.pop('둘 다 맞혔습니다', '새 식으로 다시 겨룹니다', ''); yield T.wait(5000); break; } if (w.length) { S.show = true; T.pop(`${T.nm(w[0])} 승리`, `${r + 1}회차에 맞혔습니다`, 'good'); yield T.wait(6000); return [[w[0]], [1 - w[0]]]; } yield T.wait(1500);
        }
        if (!S.show) return [[0, 1]];
      } return [[0, 1]];
    },
    seat: (T, j) => T.S.gs ? `${T.S.gs[j].length}번 시도` : '',
    view: (T, i) => { const S = T.S, me = Math.max(0, i); return { n: T.o.len, my: i >= 0 ? S.sec[i] : null, g: S.gs[me], o: S.gs[1 - me], ans: S.show ? S.sec[1 - me] : null, r: S.round }; },
    draw(U) {
      const v = U.v, u = U.ui; u.s = u.s || ''; const cells = (s, l, c) => `<div class="eqr ${c || ''}">${range(v.n, i => `<i class="${l && l.length ? ['r', 'y', 'g'][l[i]] : ''}">${s[i] || ''}</i>`).join('')}</div>`, best = {}; v.g.forEach(([s, l]) => [...s].forEach((c, i) => { best[c] = Math.max(best[c] == null ? -1 : best[c], l[i]); })); const mk = U.k === 'make', ok = u.s.length === v.n && (!mk || eqValid(u.s));
      return `${mk ? '' : `<div class="tries">${v.g.map(([s, l]) => s ? cells(s, l) : '<p class="hint">시간이 지나 힌트가 없습니다.</p>').join('')}</div>`}${v.ans ? `<p class="hint">상대의 식</p>${cells(v.ans, null, 'ans')}` : U.can ? cells(u.s, null, 'cur') + `<div class="keys">${KEYS.map(k => K.ui(k, 'k', k, ['r', 'y', 'g'][best[k]] || '')).join('')}${K.ui('지우기', 'del', '', 'wide')}</div>${K.do(mk ? u.s.length < v.n ? `${v.n}칸을 채우세요` : ok ? '이 식을 숨기기' : '성립하지 않는 식입니다' : '이 식으로 맞히기', u.s, 'go', !ok)}` : U.me < 0 ? '' : '<p class="hint">냈습니다. 상대를 기다립니다.</p>'}${v.my && !mk ? `<div class="two"><p class="hint">내가 숨긴 식</p>${cells(v.my, null, 'sm')}${v.o.length ? `<p class="hint">상대의 시도</p>${v.o.slice(-3).map(([s, l]) => cells(s, l, 'sm')).join('')}` : ''}</div>` : ''}`;
    },
    tap: { k: (U, a) => { if (U.ui.s.length < U.v.n) U.ui.s += a; }, del: U => { U.ui.s = U.ui.s.slice(0, -1); } }
  });
  return { eqValid, light };
});
