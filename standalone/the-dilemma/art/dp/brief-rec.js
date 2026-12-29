/* 규칙 설명에 쓸 실제 게임 화면을 모아 dp/brief-data.js로 만든다.  node art/dp/brief-rec.js
   가상 상대끼리 게임을 돌려 0번 자리(나)에서 보이는 화면을 차례로 모으고, 장면마다 알맞은 순간을 고른다.
   장면 하나는 [화면, 고르는 중인 값, 강조할 곳] 을 한두 개 담고, 두 개면 번갈아 보인다. */
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '../../dp/'), DP = require(R + 'core.js'); fs.readdirSync(R + 'g').forEach(f => require(R + 'g/' + f));
const Brief = require(R + 'brief.js'), NM = ['나', '서연', '하준', '지우', '은호', '수아'], sum = a => a.reduce((x, y) => x + y, 0);
function rec(id, n, seed, o) {
  const d = DP.G[id], op = Object.assign({}, o); for (const x of d.opts || []) if (op[x.k] == null) op[x.k] = typeof x.d === 'function' ? x.d(n) : x.d;
  let now = 1e6, rev = -1, k = 0; const T = new DP.Table(id, Array.from({ length: n }, (_, i) => ({ name: NM[i], bot: true })), op, DP.seeded(seed), () => now), out = [], snap = () => { rev = T.rev; out.push(JSON.parse(JSON.stringify(T.view(0)))); };
  snap(); while (!T.over && k++ < 200000 && out.length < 500) { now += T.req && T.req.show ? Math.max(200, T.left()) : 300; T.beat(); if (T.rev !== rev) snap(); } return out;
}
const G = {}, D = {};
/* get(게임, 인원, 씨앗) → 조건에 맞는 첫 화면을 찾는 함수 */
const src = (id, n, seed, o) => { const F = rec(id, n, seed, o); return (f, nth = 0) => { let c = 0; for (let i = 0; i < F.length; i++) if (f(F[i], i, F) && c++ === nth) return F[i]; throw Error(`${id}: 화면을 찾지 못함 ${f}`); }; };
const big = t => V => V.big && V.big.h.includes(t), mine = k => V => V.k === k && V.mine, any = k => V => V.k === k;
const set = (id, a) => { if (a.length !== Brief[id].length) throw Error(`${id}: 장면 수 ${a.length} / ${Brief[id].length}`); D[id] = a.map(s => (Array.isArray(s[0]) ? s : [s]).map(([V, ui, hi]) => ({ n: V.n, me: V.me, k: V.k, mine: V.mine, wait: V.wait, seats: V.seats.map(s => ({ n: s.n, t: s.t, c: s.c })), v: V.v, ui: ui || {}, hi: hi || '' }))); };

{ const f = src('omok', 2, 1); set('omok', [
  [f(V => V.v.five.length), {}, '.sts .five'],
  [[f(mine('pick')), { sel: [181] }, '.pt'], [f(mine('pick')), { sel: [181, 163] }, '.pt'], [f(mine('pick')), { sel: [181, 163, 145] }, '.pt']],
  [[f(mine('bid')), { b: [1, 1, 1] }, '.step'], [f(mine('bid')), { b: [6, 3, 1] }, '.step']],
  [f((V, i, F) => V.show && i && V.v.last.length === 3), {}, '.sts .new'],
  [f(mine('bid'), 1), { b: [2, 2, 1] }, '.target,.step+.hint'] ]); }
{ const f = src('wall', 3, 1), p = V => { const i = V.v.P.findIndex(q => q.o === 0 && !q.t); return V.v.P[i]; }, g = mine('go'), V0 = f(g, 2); const wg = V0.v.P.map((q, i) => [q, i]).filter(x => x[0].o === 0), sq = wg.find(x => !x[0].t), ro = wg.find(x => x[0].t);
  const step = (q) => [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => [q.x + a, q.y + b]).find(([x, y]) => x >= 0 && y >= 0 && x < 7 && y < 7 && !V0.v.P.some(r => r.x === x && r.y === y) && !Object.keys(V0.v.W).some(k => k === `v,${Math.min(x, q.x)},${y}` || k === `h,${x},${Math.min(y, q.y)}`));
  set('wall', [
  [f(big('승리')), {}, ''],
  [[V0, { p: sq[1] }, '.hi,.sel'], [V0, { p: ro[1] }, '.hi,.sel']],
  [V0, { p: sq[1], to: step(sq[0]).join() }, '.can'],
  [f((V, i, F) => V.k === 'go' && V.mine, 5), {}, '.w'],
  [f(big('승리')), {}, '#none'],
  [f(any('go'), 60), {}, ''] ]); }
{ const f = src('janggi', 2, 1), m = f(mine('move')), c = m.v; set('janggi', [
  [f(any('move')), {}, 'g.o1:has(.in)'],
  [f(any('move')), {}, 'g.o0'],
  [[2], [2, 0, 4], [2, 0, 4, 1, 3]].map(o => [f(V => mine('order')(V) && V.v.n === 5), { o }, '.acs']),
  [[m, { p: c.P.findIndex(q => q.o === 0 && !q.big && q.x >= 0) }, '.hi,.now'], [m, { p: c.P.findIndex(q => q.o === 0 && q.big) }, '.hi,.now']],
  [f(mine('order'), 1), { o: [1, 3] }, '.acs'] ]); }
{ const f = src('link', 2, 1); set('link', [
  [f(big('증명 성공')), {}, 'polyline'],
  [[f(mine('put'), 1), {}, '.cols'], [f(mine('put'), 1), { c: 5 }, '.cols']],
  [f(big('증명 성공')), {}, 'polyline'],
  [f(mine('put'), 3), {}, '.warn'],
  [[f(mine('prove')), {}, '.pcs circle'], [f(big('증명 성공')), {}, 'polyline']],
  [f(mine('who')), {}, '.row'] ]); }
{ const f = src('tower', 4, 1), s = src('tower', 1, 1), m = f(mine('move')), t = m.v.Q.findIndex(x => x.length > 2); set('tower', [
  [f(big('완성')), {}, '.tws'],
  [f(mine('solve')), {}, '.goal'],
  [[m, { f: t, n: 2, t: (t + 1) % m.v.Q.length }, '.up,.to.on'], [m, { f: t, n: 2, t: (t + 1) % m.v.Q.length, r: 1 }, '.up,.to.on']],
  [[f(mine('solve')), {}, '.go'], [f(mine('under')), {}, '.ten']],
  [m, {}, '.target'],
  [f(big('완성')), {}, '.goal'],
  [s(mine('move')), {}, '.target,.goal'] ]); }
{ const f = src('memory', 4, 1), p = f(mine('pick')); set('memory', [
  [f(V => V.big && /스트레이트|풀 하우스|트리플/.test(V.big.p)), {}, '.on'],
  [[f((V, i) => i === 0), {}, ''], [p, {}, '.pk16']],
  [p, {}, '.shared'],
  [[p, { m: [5] }, '.on,.shared'], [p, { m: [5, 10] }, '.on,.shared']],
  [p, { book: 1 }, ''],
  [f(V => V.big && /스트레이트|풀 하우스|트리플/.test(V.big.p)), {}, '.on,.shared'] ]); }
{ const f = src('hitstay', 4, 2); cmp = V => V.v.show && V.v.win.length === 1 && V.v.live.length > 2 && Object.values(V.v.h).every(h => h.length < 6); set('hitstay', [
  [f(cmp), {}, ''],
  [f(mine('reveal')), {}, '.sign'],
  [f(mine('reveal')), { c: 0 }, '=.pc.my'],
  [f(V => V.k === 'bet' && V.mine && !V.v.b.cur), {}, '.three'],
  [f(V => V.k === 'bet' && V.mine && V.v.b.paid[V.me] === 0 && V.v.b.cur > 1 && V.v.b.cur < 6), {}, '.three'],
  [f(mine('hit')), {}, '.hand'],
  [f(cmp), {}, ''],
  [f(V => V.seats.some(s => /탈락/.test(s.t))), {}, ''] ]); }
{ const f = src('sniper', 4, 1); set('sniper', [
  [f(big('생존')), {}, ''],
  [f(mine('bet')), {}, '=.pc.my,.pc.com'],
  [f(mine('bet')), {}, '.hand'],
  [f(V => V.k === 'snipe' && !V.mine), {}, '=.pc.my,.pc.com'],
  [[f(mine('snipe')), { a: 1 }, '.chipset'], [f(mine('snipe')), { a: 1, n: 9 }, '.chipset']],
  [f(mine('give')), {}, '.step'] ]); }
{ const f = src('hilow', 4, 1), e = f(mine('eq')); set('hilow', [
  [f(big('하이')), {}, '.win'],
  [f(mine('bet'), 1), {}, '.mine'],
  [f(V => V.v.h && Object.values(V.v.h).some(h => h.r) && V.k === 'bet'), {}, 'em'],
  [f(mine('bet')), {}, '.bet,.pot'],
  [[e, { m: 'hi' }, '.eqn,.tight'], [e, { m: 'hi', x: { e: [[0, 0], e.v.h[0].o[0], [1, 0]], f: [] } }, '.eqn,.tight']],
  [e, { m: 'sw' }, '.chipset .on'] ]); }
{ const f = src('heavy', 4, 1), p = f(mine('put')), fall = f(big('무너졌')); set('heavy', [
  [fall, {}, ''],
  [[p, { v: 4 }, '.seven,.tok'], [p, { v: 4, c: 1 }, '.seven,.tok']],
  [f(V => V.v.all && V.k !== 'put'), {}, '.ord'],
  [f(mine('place')), {}, '.do,.ord'],
  [fall, {}, '=.pl'] ]); }
{ const f = src('gradation', 2, 1), p = f(mine('put')); set('gradation', [
  [f(big('1점')), {}, '.vs'],
  [p, { a: [1, 2, 3, 4, 5, 6, 9] }, '.fill .cup'],
  [[p, { a: [1, 2, 3, 4, 5, 6, 9] }, '.fill'], [p, { a: [0, 1, 1, 6, 7, 7, 8] }, '.fill']],
  [p, { a: [1, 2, 3, 5, 6, 7, 9] }, '.target'],
  [f(V => V.k === 'cup' && V.mine && V.v.cur.length), {}, '.vs .cup'],
  [src('gradation', 3, 1)(big('대결 승리')), {}, ''] ]); }
{ const f = src('roulette', 4, 1), t = f(mine('turn')); set('roulette', [
  [f(V => V.v.fire && V.v.fire.st === 'aim'), {}, ''],
  [t, {}, '.ch'],
  [[t, { k: 'pub', at: 1 }, '.ch.on,.acts .on'], [t, { k: 'pri', at: 2 }, '.ch.on,.acts .on']],
  [[t, { k: 'r1' }, '.acts .on'], [t, { k: 'r2' }, '.acts .on']],
  [t, { k: 'mod' }, '.acts .on,.do'],
  [[f(V => V.v.fire && V.v.fire.st === 'dry'), {}, ''], [f(V => V.v.fire && V.v.fire.st === 'bang'), {}, '']] ]); }
{ const f = src('piggy', 4, 1), p = f(V => mine('put')(V) && V.v.act === V.me); set('piggy', [
  [f(V => V.v.ph === 'in'), {}, '.pens'],
  [p, {}, '.pens'],
  [[p, { b: 2, w: 1 }, '.tray'], [p, { b: 2, w: 2, to: 1 }, '.tray,.chipset .on']],
  [[p, {}, '.pen.on'], [f(V => V.v.ph === 'go'), {}, '.slot.up:has(img)']],
  [f(mine('say')), { n: 3 }, '.step,.go'],
  [[f(mine('doubt')), {}, '.quote,.row'], [f(big('의심 성공')), {}, '.quote,.open']],
  [p, {}, '.thin'] ]); }
{ const f = src('word', 4, 1), h = f(mine('hint'), 3); set('word', [
  [f(big("정답 '")), {}, '.win'],
  [f(mine('pick')), {}, '.env'],
  [[h, {}, '.sims li'], [f(mine('hint'), 5), {}, '.sims li']],
  [f(V => V.v.hints.length > 9 && V.k !== 'hint'), {}, '.sims .top'],
  [f(mine('guess')), {}, '.sims'],
  [f(big('아무도 맞히지')), {}, '.hands,.sims'],
  [f(V => V.v.r === 2 && V.k === 'hint'), {}, '.target'] ]); }
{ const f = src('light', 2, 1), m = f(mine('make')); set('light', [
  [f(big('승리')), {}, '.eqr.ans'],
  [[m, { s: '6×12' }, '.cur'], [m, { s: '6×12+3' }, '.cur'], [m, { s: '6×12+3=75' }, '.cur']],
  [f(mine('guess')), { s: '12+34' }, '.cur'],
  [f(mine('guess'), 2), {}, '.tries'],
  [m, {}, '.cur'] ]); }
{ const f = src('cube', 4, 1), s = src('cube', 1, 1), a = f(mine('solve')); set('cube', [
  [a, {}, '.pad-out'], [a, { in: '' }, '.cube'],
  [f(V => V.v.open), {}, '.layers'], [a, { a: .7, in: '12' }, '.pad-out'], [s(mine('solve')), { a: .7, in: '12' }, '.pad-out'] ]); }
{ const f = src('rect', 4, 1), a = f(mine('solve')), o = f(V => V.v.open); set('rect', [
  [[o, { k: 0 }, '.rc.hot'], [o, { k: 1 }, '.rc.hot'], [o, { k: 2 }, '.rc.hot']],
  [[o, { k: 0 }, '.rc.hot'], [o, { k: 3 }, '.rc.hot']], [a, { in: '7' }, '.pad-out,.go'], [f(V => V.v.open, 1), {}, '.ans'] ]); }
{ const f = src('symmetry', 4, 1), s = src('symmetry', 1, 1), a = f(mine('solve')), o = f(V => V.v.open); put = (x, r) => ({ pc: 0, pos: { 0: a.v.q[0].p.map((_, i) => i ? { x: 5, y: 5, r: 0 } : { x: 2, y: 2, r }) } }); set('symmetry', [
  [[a, put(1, 1), ''], [o, {}, '']], [[o, { f: 0 }, ''], [o, { f: 1 }, ''], [o, { f: 2 }, '']], [[a, put(1, 0), ''], [a, put(1, 1), ''], [a, put(1, 2), '']], [a, put(1, 1), '.go'], [s(mine('solve')), {}, '.go'] ]); }
{ const f = src('fence', 4, 1), a = f(mine('solve')), A = [...f(V => V.v.open).v.a], part = k => { let c = 0; const n = A.filter(x => x === '1').length; return A.map(x => x === '1' && c++ < n * k ? '1' : '0').join(''); }; set('fence', [
  [f(V => V.v.open), {}, '.trace'], [[a, { e: part(.3) }, '.ln'], [a, { e: part(.6) }, '.ln']], [a, { e: part(.6) }, '.num text'], [f(V => V.v.open), {}, '.trace'], [a, { e: part(.8) }, '.go'], [a, { e: part(.8) }, '.go'] ]); }
{ const f = src('code', 4, 1), s = src('code', 1, 1), a = f(mine('think')), o = f(V => V.v.ans); set('code', [
  [a, {}, '.conds'], [a, {}, '.deck26'], [[a, {}, '.slots'], [o, {}, '.slots']], [a, { m: '' }, '.go'], [s(V => V.mine), { m: '' }, '.go'] ]); }
{ const f = src('flags', 4, 1), s = src('flags', 1, 1), p = f(mine('pick')); set('flags', [
  [p, { m: p.v.grid.slice(3, 5) }, '.on'], [[f(V => V.v.st === 'show' && V.v.at === 2), {}, ''], [f(V => V.v.st === 'show' && V.v.at === 3), {}, ''], [f(V => V.v.st === 'show' && V.v.at === 4), {}, '']],
  [[p, { m: p.v.grid.slice(6, 7) }, '.on'], [p, { m: [p.v.grid[6], p.v.grid[13]] }, '.on'], [p, { m: [p.v.grid[6], p.v.grid[13], p.v.grid[17]] }, '.on']],
  [f(V => V.v.ans), {}, '.ok'], [s(V => V.v.ans), {}, '.ok'] ]); }
for (const id of DP.order) if (!D[id]) throw Error(id + ': 없음');
const out = path.join(R, 'brief-data.js'); fs.writeFileSync(out, `/* art/dp/brief-rec.js가 만든 파일. 규칙 설명에 나오는 실제 게임 화면 */\nwindow.BriefData=${JSON.stringify(D)};\n`); console.log(Object.keys(D).length, '게임', (fs.statSync(out).size / 1024 | 0) + 'KB');
