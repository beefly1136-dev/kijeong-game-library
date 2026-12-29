/* 러시안 룰렛, 반 전체용. 사람 수만큼 약실이 있고 모두 한 바퀴로 둘러앉는다. 사람에게 겨누는 장면은 없다.
   peek: 내 약실을 볼지 정한다. 몰래 보면 2, 모두와 함께 보면 1을 낸다. 그리고 오른쪽 사람에게 총알인지 비었는지 반드시 말한다. 거짓말도 된다.
   act : 그대로 둘지, 3을 내고 약실 속을 오른쪽 사람에게 넘길지 정한다. 넘어온 것은 넘기지 않은 사람에게서 멈춘다.
   fire: 총알이 멈춘 자리의 사람은 8을 잃고, 두고 살아남은 사람은 4를 얻는다. 내 총알에 남이 맞으면 5를 더 얻는다. */
(function (root) {
  'use strict';
  const { range } = D, RATE = [.2, .27, .34], PEEK = [0, 1, 2], PUSH = 3, HIT = 8, SAFE = 4, TRAP = 5, SHOW = 4600, x2 = G => G.last ? 2 : 1;
  const bullets = (n, s) => Math.max(1, Math.round(n * RATE[s.level]));
  const E = Base.engine({
    MIN: 4, START: 20, FLOW: ['peek', 'act', 'fire'], TIMES: { peek: 30, act: 30 }, SET: { rounds: 5, level: 1 },
    fresh: () => ({ hits: 0, safe: 0, trap: 0 }),
    open(G, rnd, ids) { D.refill(G, ids, 5); G.ring = ids; const b = new Set(ids.slice().map((id, i) => [rnd(), id]).sort((p, q) => p[0] - q[0]).slice(0, bullets(ids.length, G.set)).map(x => x[1])); for (const id of ids) G.hand[id] = { b: b.has(id), see: null, say: null, push: null }; },
    leave: {
      /* 시간 안에 말하지 못한 사람도 둘 중 하나를 말한 것이 된다. 아무 말이 없는 사람은 없다 */
      peek(G, rnd) { for (const id of E.inRound(G)) { const h = G.hand[id]; if (h.see == null) h.see = 0; if (h.see !== 1 && h.say == null) h.say = rnd() < .5 ? 'e' : 'b'; } },
      act(G) { settle(G); }
    },
    did: (G, h) => G.phase === 'peek' ? h.see === 1 || (h.see != null && h.say != null) : h.push != null,
    act(G, p, h, m) {
      if (G.phase === 'peek') {
        if (m.k === 'see' && h.see == null && PEEK.includes(m.a) && p.coins >= m.a) { h.see = m.a; E.pay(G, p, -m.a); return true; }
        if (m.k === 'say' && h.see != null && h.see !== 1 && h.say == null && (m.a === 'e' || m.a === 'b')) { h.say = m.a; return true; } return false;
      }
      if (G.phase === 'act' && m.k === 'push' && (m.a === 0 || m.a === 1)) { h.push = m.a; return true; } return false;
    },
    bot(G, p, h, rnd) {
      if (G.phase === 'peek') { const r = rnd(); if (h.see == null) { h.see = r < .4 ? 0 : r < .6 ? 1 : 2; E.pay(G, p, -h.see); } if (h.see !== 1) h.say = h.see === 2 ? (rnd() < .6 ? (h.b ? 'e' : 'b') : h.b ? 'b' : 'e') : rnd() < .5 ? 'e' : 'b'; return; }
      const R = ring(G), l = G.hand[R[(R.indexOf(p.id) + R.length - 1) % R.length]], know = h.see ? h.b : null, fear = l.see === 1 ? (l.b ? .8 : 0) : l.say === 'b' ? .4 : .2; h.push = know === true ? +(rnd() < .85) : know === false ? +(rnd() < fear * .7) : +(rnd() < fear + .1);
    },
    api: { bullets, awards: G => { const b = E.list(G), by = k => b.slice().sort((x, y) => y[k] - x[k])[0], s = by('safe'), t = by('trap'), h = by('hits'); return [['강심장', s && s.safe ? s.name : '없음', s && s.safe ? `그대로 두고 살아남음 ${s.safe}번` : ''], ['덫을 놓은 사람', t && t.trap ? t.name : '없음', t && t.trap ? `넘긴 총알에 다른 사람이 맞음 ${t.trap}번` : ''], ['총알이 좋아한 사람', h && h.hits ? h.name : '없음', h && h.hits ? `${h.hits}번 맞음` : '']]; } }
  });
  const ring = G => G.ring.filter(id => G.players[id] && G.hand[id]);
  function settle(G) {
    const R = ring(G), n = R.length, res = G.res = { mv: [], who: {} }, k = x2(G); for (const id of R) res.who[id] = { d: 0, hit: false, trap: 0, from: null };
    R.forEach((id, i) => { if (!G.hand[id].b) return; let j = i, s = 0; while (s < n && G.hand[R[j]].push) { j = (j + 1) % n; s++; } if (s === n) j = i; res.mv.push([i, j, s === n ? n : s]); const w = res.who[R[j]]; w.hit = true; if (w.from == null || w.from === R[j]) w.from = id; if (j !== i) res.who[id].trap++; });
    for (const id of R) { const h = G.hand[id], w = res.who[id], p = G.players[id]; let d = h.push ? -PUSH : 0; if (w.hit) { d -= HIT * k; p.hits++; } else if (!h.push) { d += SAFE * k; p.safe++; } if (w.trap) { d += TRAP * k; p.trap += w.trap; } w.d = E.pay(G, p, d); }
  }
  root.Engine = E; if (typeof document === 'undefined') return;

  /* ---------- 고리 모양 배치: 둥근 네모의 둘레를 같은 길이로 나눈다. 가운데를 보고 앉았을 때 다음 사람이 오른쪽에 오도록 시계 반대 방향으로 돈다 ---------- */
  const W = 1280, H = 720, X0 = 92, X1 = W - 92, Y0 = 158, Y1 = H - 92;
  function spots(n) { const r = (Y1 - Y0) / 2, l = X1 - X0 - 2 * r, P = 2 * l + 2 * Math.PI * r; return range(n, i => { let s = i / n * P; const q = at(s); return [W - q[0], q[1]]; }); function at(s) { if (s < l) return [X0 + r + s, Y0]; s -= l; const a = Math.PI * r; if (s < a) { const t = s / r - Math.PI / 2; return [X1 - r + r * Math.cos(t), Y0 + r + r * Math.sin(t)]; } s -= a; if (s < l) return [X1 - r - s, Y1]; s -= l; const t = s / r + Math.PI / 2; return [X0 + r + r * Math.cos(t), Y0 + r + r * Math.sin(t)]; } }
  const SAY = { e: '비었습니다', b: '총알입니다' }, chm = c => `<i class="chm ${c}"><u></u></i>`;
  function table(ids, nm, f, mid, bul) { const n = ids.length, P = spots(n), z = Math.min(76, Math.max(34, 2300 / n * .62)), fs = n <= 16 ? 21 : n <= 26 ? 17 : n <= 36 ? 14 : 12; return `<div class="ring still" style="--s:${z}px;--fs:${fs}px"><svg class="rail" viewBox="0 0 1280 720"><rect x="${X0}" y="${Y0}" width="${X1 - X0}" height="${Y1 - Y0}" rx="${(Y1 - Y0) / 2}"/><rect class="fl" x="${X0}" y="${Y0}" width="${X1 - X0}" height="${Y1 - Y0}" rx="${(Y1 - Y0) / 2}"/></svg>${ids.map((id, i) => { const [x, y] = P[i], a = f(id, i); return `<div class="nd ${a.c || ''} ${y > Y0 + 24 && y < Y1 - 24 ? x < W / 2 ? 'sl' : 'sr' : ''}" style="left:${x}px;top:${y}px" data-i="${i}">${chm(a.k || 'shut')}<b>${nm(id)}</b>${a.t ? `<em class="${a.tc || ''}">${a.t}</em>` : ''}</div>`; }).join('')}${bul || ''}<div class="core">${mid}</div></div>`; }
  const say = (h, open) => h.see === 1 && open ? { k: h.b ? 'bul' : 'emp', t: h.b ? '공개: 총알' : '공개: 비었음', tc: h.b ? 'r' : 'g' } : h.say ? { t: SAY[h.say], tc: h.say === 'b' ? 'r' : '' } : {};
  const mid = (G, h, p) => `<h1>${h}</h1>${p ? `<p>${p}</p>` : ''}`, nb = G => ring(G).filter(id => G.hand[id].b).length;
  /* 총알이 모두 몇 개인지: 어느 단계에서나 가운데에 크게 보인다 */
  const cntb = (b, n) => `<div class="bcnt"><img src="../dp/obj/shell.webp" alt=""><span>총알</span><b>${b}</b><span>개</span><small>약실 ${n}개 가운데</small></div>`, cnt = G => cntb(nb(G), ring(G).length);
  const tvRing = (G, T, key, h, p) => { D.scene(T, key, '<div id="rg" class="still"></div>'); K.morph(T.$('#rg'), table(ring(G), T.nm, id => say(G.hand[id], true), cnt(G) + mid(G, h, p))); };
  /* 설명에 쓰는 여덟 자리 */
  const DN = ['김하늘', '이도윤', '박서준', '최지우', '정예린', '강민재', '조수아', '윤시우'], demo = (f, h, p, bul) => D.tv(table(range(8), i => DN[i], f, cntb(2, 8) + mid(0, h, p), bul), 'brf ringb');

  root.GAME = {
    key: 'dc-roulette', title: '러시안 룰렛', podium: D.pic('table'), hero: D.pic('roulette'), vp: 'roulette-', ask: ['왼쪽 사람의 말을 믿었나요?', '언제 믿고 언제 의심했는지 이야기해 보세요.'], real: '코인을 20개씩 다시 받습니다.',
    rules: [['약실 보기', '약실은 총알이 들어가는 칸입니다. 한 사람 앞에 하나씩 있습니다. 내 약실을 몰래 보면 2코인, 공개하고 보면 1코인을 냅니다. 보지 않아도 됩니다.'], ['말하기', '오른쪽 사람에게 "총알입니다"와 "비었습니다" 가운데 하나를 반드시 말합니다. 거짓말을 해도 됩니다. 공개하고 본 사람은 결과가 이미 보이므로 말하지 않습니다.'], ['두기와 넘기기', '내 약실에 든 것을 그대로 두거나, 3코인을 내고 오른쪽 사람에게 넘깁니다. 받은 사람도 넘기기를 골랐다면 그다음 사람에게 갑니다.'], ['결과', '내 앞에 총알이 있으면 8코인을 잃습니다. 그대로 두었는데 총알이 없으면 4코인을 얻습니다. 내가 넘긴 총알에 다른 사람이 맞으면 5코인을 더 얻습니다. 마지막 라운드는 두 배입니다.']],
    times: [['peek', '보는 시간'], ['act', '정하는 시간']], auto: '총알 수가', size: (n, s) => `약실 ${n}개에 총알 ${bullets(n, s)}개`, level: ['총알의 양', ['적게', '보통', '많이']],
    brief: () => [
      { say: '한 사람 앞에 약실이 하나씩 있습니다. 약실은 총알이 들어가는 칸입니다. 총알이 든 약실도 있고, 빈 약실도 있습니다.', v: 'b0', img: D.pic('roulette') },
      { say: '먼저, 내 약실을 볼지 정합니다. 몰래 보면 2코인, 모두에게 공개하고 보면 1코인을 냅니다. 보지 않아도 됩니다.', v: 'b1', veil: 'none', html: demo(i => i === 1 ? { k: 'emp', t: '공개: 비었음', tc: 'g' } : i === 5 ? { k: 'bul', c: 'me' } : {}, '약실 보기', '몰래 2코인, 공개 1코인') },
      { say: '그다음, 오른쪽 사람에게 총알인지, 비었는지 반드시 말합니다. 거짓말을 해도 됩니다.', v: 'b2', veil: 'none', html: demo(i => i === 5 ? { k: 'bul', t: '비었습니다', c: 'me' } : i === 6 ? { c: 'me2' } : {}, '"비었습니다"', '사실은 총알이 있습니다') },
      { say: '이제, 그대로 둘지 넘길지 고릅니다. 3코인을 내면 내 약실에 든 것이 오른쪽 사람에게 갑니다. 그 사람도 넘기기를 골랐다면, 그다음 사람에게 갑니다.', v: 'b3', veil: 'none', html: demo(i => i === 5 || i === 6 ? { t: '넘김', c: 'me' } : {}, '넘긴다', '3코인', '<i class="blt" id="bl"></i>'), go(T, on) { const P = spots(8), b = T.$('#bl'); let k = 5; const f = () => { if (!on() || !b.isConnected) return; b.style.left = P[k % 8][0] + 'px'; b.style.top = P[k % 8][1] + 'px'; k = k === 7 ? 5 : k + 1; setTimeout(f, k === 6 ? 700 : k === 5 ? 1800 : 700); }; f(); } },
      { say: '모두 고르면 약실을 엽니다. 내 앞에 총알이 있으면 8코인을 잃습니다. 그대로 두었는데 총알이 없으면 4코인을 얻습니다.', v: 'b4', veil: 'none', html: demo(i => i === 7 ? { k: 'bul', c: 'hit', t: '−8', tc: 'r' } : i === 5 || i === 6 ? { t: '넘김' } : { k: 'emp', c: 'ok', t: '+4', tc: 'g' }, '결과', '내가 넘긴 총알에 다른 사람이 맞으면 5코인을 더 얻습니다') },
      { say: '내 약실은 비어 있어서, 그대로 두었습니다. 그런데 왼쪽 사람이 총알을 나에게 넘겼습니다. 나는 어떻게 될까요?', v: 'b5', ask: ['무사하다', '맞는다'], ok: 1, veil: 'none', html: demo(i => i === 5 ? { k: 'bul', t: '넘김' } : i === 6 ? { k: 'emp', t: '나', c: 'me' } : {}, '') },
      { say: '총알에 맞습니다. 내 약실이 비어 있어도, 왼쪽에서 총알이 넘어올 수 있습니다. 왼쪽 사람의 말을 잘 듣고 판단하세요.', v: 'b6', recap: true, img: D.pic('roulette') }
    ],
    dur: G => 9000 + SHOW + hops(G) * 420,
    tv: {
      peek(G, ms, T) { tvRing(G, T, 'peek', '내 약실을 보고, 오른쪽 사람에게 말하세요', '총알인지 비었는지 반드시 말합니다. 거짓말도 됩니다'); },
      act(G, ms, T) { tvRing(G, T, 'act', '그대로 둘까요, 넘길까요?', '흰색과 빨간색 말은 거짓말일 수도 있습니다'); },
      fire(G, ms, T) {
        /* 먼저 누가 무엇을 골랐는지 크게 보여 주고, 그다음에 약실을 연다 */
        if (ms < SHOW) {
          const R = ring(G), on = R.filter(id => G.hand[id].push), off = R.filter(id => !G.hand[id].push), col = (c, t, L, d) => `<section class="${c}"><h1>${t}<b>${L.length}</b>명</h1><p class="${L.length > 16 ? 'many' : ''}">${L.map((id, i) => `<span style="animation-delay:${d + Math.min(1100, i * 70)}ms">${T.nm(id)}</span>`).join('') || '<em>아무도 없습니다</em>'}</p></section>`;
          if (D.scene(T, 'pick', `<div class="picked">${col('keep', '그대로 둔다', off, 350)}${col('push', '넘긴다', on, 1500)}</div>`)) { FXS.play('spin'); setTimeout(() => FXS.play('cock'), 1500); } return;
        }
        ms -= SHOW; const R = ring(G), P = spots(R.length), hp = hops(G), M = G.res.mv, t1 = 2200, t2 = t1 + hp * 420, end = t2 + 900;
        if (D.scene(T, 'fire', '<div id="rg" class="still"></div>')) { const st = Object.fromEntries(M.map(m => [m[0], 1])); K.morph(T.$('#rg'), table(R, T.nm, (id, i) => ({ k: st[i] ? 'bul0' : 'emp', t: G.hand[id].push ? '넘김' : '' }), cnt(G) + mid(G, '약실을 엽니다'), M.map((m, k) => `<i class="blt" data-k="b${k}" style="left:${P[m[0]][0]}px;top:${P[m[0]][1]}px"></i>`).join(''))); FXS.play('look'); }
        const el = T.$('#rg'); if (!el) return; const b = el.querySelectorAll('.blt'), s = Math.floor((ms - t1) / 420); if (ms > t1 && ms < t2 + 200) M.forEach((m, k) => { const j = (m[0] + Math.min(m[2], s + 1)) % R.length; if (b[k] && b[k]._j !== j) { b[k]._j = j; b[k].style.left = P[j][0] + 'px'; b[k].style.top = P[j][1] + 'px'; } }); if (ms > t1 && ms < t2) T.once('h' + s, () => FXS.play('notch'));
        if (ms > end - 700) T.once('cock', () => FXS.play('cock')); if (ms > end) T.once('bang', () => { FXS.play(M.length ? 'shot' : 'dry'); const to = new Set(M.map(m => m[1])), who = R.filter((_, i) => to.has(i)); K.morph(el, table(R, T.nm, (id, i) => { const w = G.res.who[id]; return { k: to.has(i) ? 'bul' : 'emp', c: w.hit ? 'hit' : w.d > 0 ? 'ok' : '', t: T.sg(w.d), tc: w.d < 0 ? 'r' : 'g' }; }, mid(G, `${who.length}명이 맞았습니다`, who.map(T.nm).slice(0, 12).join(', ') + (who.length > 12 ? ' 외' : '')))); el.classList.add('flash'); });
      }
    },
    mine(G, p, h, s) { const R = ring(G), i = R.indexOf(p.id), n = R.length, L = R[(i + n - 1) % n], N = R[(i + 1) % n], l = G.hand[L]; s.lf = G.players[L].name; s.rt = G.players[N].name; s.see = h.see; s.say = h.say; s.push = h.push; s.b = h.see ? h.b : null; s.nb = nb(G); s.nc = n; if (G.phase !== 'peek') { s.ls = l.see === 1 ? (l.b ? 'B' : 'E') : l.say; } if (G.phase === 'fire') { const w = G.res.who[p.id]; s.r = { d: w.d, hit: w.hit, trap: w.trap, from: w.from && w.from !== p.id && G.players[w.from] ? G.players[w.from].name : '', at: SHOW + 3100 + hops(G) * 420 }; } },
    stu: {
      peek(s, U) {
        const top = `${bar(s)}<div class="mych">${chm(s.b == null ? 'shut' : s.b ? 'bul' : 'emp')}</div>`;
        if (s.see == null) return D.panel(U, 'p', `<h1>내 약실을 볼까요?</h1>${top}${D.btn('see', 2, '몰래 본다<small>2코인. 결과는 나만 압니다</small>', 'big3', s.coins < 2)}${D.btn('see', 1, '공개하고 본다<small>1코인. 결과가 앞 화면에 나옵니다</small>', 'big3', s.coins < 1)}${D.btn('see', 0, '보지 않는다<small>0코인</small>', 'big3')}`);
        const h = s.b == null ? '보지 않았습니다' : s.b ? '총알이 있습니다' : '비어 있습니다'; if (s.see === 1 || s.say != null) return D.panel(U, 'p', `<h1 class="${s.b ? 'lie' : ''}">${h}</h1>${top}<p class="hint">${s.say ? `오른쪽 ${U.esc(s.rt)}에게 "${SAY[s.say]}"라고 말했습니다.` : '앞 화면에 모두 나옵니다.'}</p>`);
        D.panel(U, 'p', `<h1 class="${s.b ? 'lie' : ''}">${h}</h1>${top}<h2>오른쪽 ${U.esc(s.rt)}에게 말하세요</h2><p class="hint">둘 중 하나를 반드시 골라야 합니다. 거짓말을 해도 됩니다.</p><div class="two2">${D.btn('say', 'e', '비었습니다', 'big3')}${D.btn('say', 'b', '총알입니다', 'big3')}</div>`);
      },
      act(s, U) {
        const ls = s.ls, q = ls === 'B' ? ['총알이 있습니다', '모두가 보았습니다'] : ls === 'E' ? ['비어 있습니다', '모두가 보았습니다'] : [`"${SAY[ls]}"`, '거짓말일 수도 있습니다'];
        D.panel(U, 'a', `${bar(s)}<div class="lf"><span>왼쪽 ${U.esc(s.lf)}의 말</span><b class="${ls === 'B' || ls === 'b' ? 'lie' : ''}">${q[0]}</b>${q[1] ? `<small>${q[1]}</small>` : ''}</div><div class="mych">${chm(s.b == null ? 'shut' : s.b ? 'bul' : 'emp')}<span>${s.b == null ? '내 약실은 모릅니다' : s.b ? '내 약실에 총알이 있습니다' : '내 약실은 비었습니다'}</span></div>${D.btn('push', 0, `그대로 둔다<small>총알이 없으면 +${s.last ? 8 : 4}</small>`, 'big3' + (s.push === 0 ? ' on' : ''))}${D.btn('push', 1, `${U.esc(s.rt)}에게 넘긴다<small>3코인을 냅니다</small>`, 'big3' + (s.push === 1 ? ' on' : ''))}`);
      },
      fire(s, U, ms) { const r = s.r; if (ms < r.at) return D.panel(U, 'w', '<h1>앞 화면을 보세요</h1>'); if (D.got(U, 'r', r.d, r.hit ? '맞았습니다' : s.push ? '총알을 피했습니다' : '무사합니다', r.hit && r.from ? `${U.esc(r.from)}의 총알이었습니다` : r.trap ? '내 총알에 다른 사람이 맞았습니다' : '')) U.S.play(r.d > 0 ? 'good' : r.hit ? 'bad' : 'coin'); }
    },
    acts: U => ({ see: v => U.send({ k: 'see', a: +v }), say: v => U.send({ k: 'say', a: v }), push: v => U.send({ k: 'push', a: +v }) }),
    loud: [], mineEnd: (G, p) => [['그대로 두고 살아남음', p.safe + '번'], ['내가 넘긴 총알에 다른 사람이 맞음', p.trap + '번'], ['맞은 횟수', p.hits + '번']]
  };
  const bar = s => `<div class="nbar"><span>총알</span><b>${s.nb}</b><span>개</span><small>약실 ${s.nc}개 가운데</small></div>`;
  const hops = G => Math.min(14, Math.max(0, ...G.res.mv.map(m => m[2])));
})(typeof window !== 'undefined' ? window : globalThis);
