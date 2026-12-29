/* 거짓말 금고의 장면. 금고에 무엇이 있는지는 열리기 전까지 진행 화면 어디에도 나오지 않는다. 누가 무슨 말을 했는지는 모두 나온다. */
(function () {
  'use strict';
  /* 금고 문이 열리는 그림: 연속 렌더링 17장을 이어 보여 준다. 닫힌 모습은 보석과 함정이 똑같다. */
  const N = 17, frames = { gem: [], trap: [] };
  function load() { if (frames.gem.length) return; for (let i = 0; i < N; i++) { const a = new Image(), b = i ? new Image() : a; a.src = `img/safe${i}.webp`; if (i) b.src = `img/trap${i}.webp`; frames.gem.push(a); frames.trap.push(b); } }
  function safe(el, px) {
    if (!el) return { open() {}, close() {}, shut() {}, set() {} }; if (el._safe) return el._safe; load(); px = px || 720; el.innerHTML = `<canvas width="${px}" height="${px}"></canvas>`; const g = el.firstChild.getContext('2d'); let kind = 'gem', at = 0, to = 0, t0 = 0, run = false;
    const draw = () => { const m = frames[kind][Math.round(at)]; if (m.complete && m.naturalWidth) g.drawImage(m, 0, 0, px, px); else m.addEventListener('load', draw, { once: true }); };
    const step = t => { if (!el.isConnected) { run = false; return; } const d = Math.max(0, Math.min(300, t - t0)); t0 = t; const v = (to > at ? 16 / 650 : 16 / 260) * d; at = to > at ? Math.min(to, at + v) : Math.max(to, at - v); draw(); if (at !== to) requestAnimationFrame(step); else run = false; };
    const go = x => { to = x ? N - 1 : 0; if (!run && at !== to) { run = true; t0 = performance.now(); requestAnimationFrame(step); } };
    draw(); return el._safe = { open(k) { kind = k ? 'gem' : 'trap'; go(true); }, close() { go(false); }, shut() { at = to = 0; draw(); }, set(k) { kind = k ? 'gem' : 'trap'; at = to = N - 1; draw(); } };
  }
  const WORD = g => g ? '보석' : '함정', TW = { count: ['거짓말의 수', '주인들이 거짓말을 몇 번 했는지 공개합니다'], gold: ['황금 금고', `얻는 코인도 잃는 코인도 두 배입니다. 주인은 ${Engine.GOLD[0]}코인에서 ${Engine.GOLD[1]}코인을 받습니다`], flip: ['말 바꾸기', '이야기하는 동안 말을 바꿀 수 있습니다'], last: ['마지막 라운드', '모든 코인이 두 배입니다'] };
  const cols = n => n < 5 ? n : n < 7 ? 3 : n < 9 ? 4 : 5;
  const grid = (n, c, gold, k) => `<div class="safes ${k || ''}" style="--c:${cols(n)};--r:${Math.ceil(n / cols(n))}">${Array.from({ length: n }, (_, i) => `<div class="sf${i === gold ? ' gold' : ''}"><div class="safe"></div><b>${i + 1}</b><p>${c ? c(i) : ''}</p></div>`).join('')}</div>`;
  const head = (h, p) => `<div class="hd"><h1>${h}</h1>${p ? `<p>${p}</p>` : ''}</div>`, many = G => Object.keys(G.hand).length > 28 ? 'lots' : '';
  /* 금고마다 누가 무슨 말을 했는지 */
  const said = (a, b) => `${a.length ? `<span><i>보석</i>${a.join(' ')}</span>` : ''}${b.length ? `<span class="r"><i>함정</i>${b.join(' ')}</span>` : ''}`, says = (G, i, T) => said(...[true, false].map(v => Engine.view(G, i, v).map(T.nm)));
  const tw = G => G.tw === 'count' && G.lies >= 0 ? `주인들의 거짓말은 모두 ${G.lies}번` : G.tw ? `${TW[G.tw][0]}. ${G.tw === 'gold' ? `${G.gold + 1}번은 ` : ''}${TW[G.tw][1]}` : '', gems = G => `금고 ${G.safes.length}개 중 보석은 ${G.gems}개`;
  /* 여는 차례: 사람이 적게 건 금고부터 하나씩 크게 연다. 아무도 걸지 않은 금고는 마지막에 한꺼번에 보인다 */
  function plan(G) { const q = G.res.safes.filter(x => x.n), st = Math.max(2800, Math.min(4400, 24000 / Math.max(1, q.length))); return { q: q.map((x, k) => ({ x, at: 600 + k * st })), st, open: st * .42, end: 600 + q.length * st }; }
  const outcome = x => x.gem ? [`보석`, x.gold ? `황금 금고의 주인은 ${x.each}코인씩 받습니다` : x.left ? `남은 ${x.left}코인은 주인들이 나눕니다` : '주인들은 한 코인도 남기지 못했습니다', 'g'] : ['함정', x.gold ? `황금 금고의 주인은 ${x.each}코인씩 받습니다` : `건 ${x.left}코인을 주인들이 나눕니다`, 'r'];
  function best(G) {   /* 가장 많은 사람을 속인 금고 */
    const f = G.res.safes.filter(x => !x.gem && x.n && Engine.view(G, x.i, true).length).sort((a, b) => b.n - a.n || b.left - a.left)[0]; if (f) return [`${f.i + 1}번 금고가 ${f.n}명을 속였습니다`, `주인들이 ${f.each}코인씩 가져갑니다`];
    const h = G.res.safes.filter(x => x.gem && x.left && Engine.view(G, x.i, false).length).sort((a, b) => a.n - b.n)[0]; return h ? [`${h.i + 1}번 금고가 보석을 숨겼습니다`, `주인들이 ${h.each}코인씩 남겼습니다`] : ['거짓말이 통하지 않았습니다', '모두의 눈이 날카로웠습니다'];
  }
  const B = (say, o) => Object.assign({ say }, o), sf = c => `<div class="bsafe safe ${c || ''}"></div>`, demo = [[['가온', '나래'], ['다온']], [['라온', '마루', '바다'], []], [['새벽'], ['아라', '자람']]];
  const open1 = k => (T, on) => { const s = safe(T.$('.bsafe')); s.shut(); setTimeout(() => { if (on()) { T.S.play('open'); s.open(k); } }, 700); }, boards = () => document.querySelectorAll('#scene .sf .safe').forEach(e => safe(e, 300));
  const BRIEF = [
    B('금고 여러 개가 놓입니다. 절반은 보석, 나머지는 함정입니다.', { img: 'vaults' }),
    B('금고마다 주인이 있습니다. 무엇이 들었는지는 주인만 압니다.', { img: '', html: sf(), go: open1(true) }),
    B('그리고 모두에게 말합니다. 보석입니다, 혹은 함정입니다. 거짓말을 해도 좋습니다.', { img: 'claim', on: [['보석입니다', 55, 15, 'say'], ['함정입니다', 81, 15, 'say']] }),
    B('앞 화면에는 누가 무슨 말을 했는지 모두 나옵니다. 주인끼리 말이 다르다면, 누군가는 속이고 있는 것입니다.', { img: '', html: `<div class="mini">${grid(3, i => said(...demo[i]))}</div>`, go: boards }),
    B('한 사람에게만 귓속말을 보낼 수도 있습니다. 모두에게 한 말과 달라도 됩니다.', { img: 'whisper' }),
    B('이제 일어나십시오. 묻고, 설득하고, 속이십시오. 그리고 금고 하나에 코인을 거십시오.', { img: 'talks' }),
    B('내 금고에는 걸 수 없습니다. 다른 사람의 금고 가운데 하나를 골라야 합니다.', { img: 'duel', on: [['내 금고', 36, 34, 's mutd'], ['다른 금고', 60, 34, 's num']], veil: 'none' }),
    B('보석이 나오면 건 만큼 코인을 더 얻습니다. 건 코인이 적을수록, 그 금고의 주인들이 코인을 많이 얻습니다.', { img: '', html: sf(), on: [['건 사람 +5', 20, 38, 'num s'], ['적게 걸면 주인이 더', 81, 38, 's']], fx: 'coin', go: open1(true) }),
    B('함정이 든 금고에 사람들이 코인을 걸었습니다. 그 코인은 어떻게 될까요?', { img: 'duel', on: [['보석입니다', 74, 9, 'say']], ask: ['금고의 주인들이 나눠 가진다', '건 사람에게 그대로 돌아간다'], ok: 0 }),
    B('건 코인은 모두 빼앗깁니다. 그 코인은 금고의 주인들이 나눠 가집니다.', { img: '', html: sf(), on: [['건 사람 −5', 20, 38, 'red s'], ['주인들 +5', 81, 38, 'num s']], fx: 'bad', go: open1(false) }),
    B('그래서 주인은 보석이 들었으면 숨기고, 함정이 들었으면 코인을 걸게 하려 합니다. 누구의 말도 그대로 믿지 마십시오.', { img: 'claim' }),
    B('라운드마다 새로운 규칙이 하나씩 더해집니다. 마지막 라운드는 모든 코인이 두 배입니다.', { img: 'vaults' }),
    B('누구를 부르고, 누구를 속일 것인가. 이제 연습을 시작합니다.', { img: 'hero', recap: true })
  ]; BRIEF.forEach((b, i) => { b.v = 'b' + i; });

  window.GAME = {
    key: 'lv', title: '거짓말 금고', podium: 'podium', real: '모두 20코인으로 다시 시작합니다.', ask: ['무엇을 보고 믿었나요?', '말이었나요, 표정이었나요, 숫자였나요?'],
    rules: [['내 금고', '보석인지 함정인지 나만 보고 모두에게 말한다. 거짓말을 해도 된다'], ['걸기', '다른 사람의 금고 하나를 골라 코인을 건다'], ['보석', '건 만큼 코인을 더 얻는다. 건 코인이 적을수록 금고의 주인들이 코인을 많이 얻는다'], ['함정', '건 코인을 잃는다. 그 코인은 금고의 주인들이 나눠 가진다']],
    times: [['look', '내 금고를 보는 시간'], ['bet', '이야기하고 거는 시간']], auto: '금고와 주인의 수가', size: n => `금고 ${Engine.count(n)}개, 주인은 ${Math.floor(n / Engine.count(n))}명 안팎`,
    brief: () => BRIEF, dur: G => plan(G).end + 10000,
    tv: {
      look(G, ms, T) { T.bg(''); T.veil('none'); if (T.swap('look', head('내 금고를 들여다보세요', tw(G) || '그리고 보석인지 함정인지 말하세요') + grid(G.safes.length, i => `<span><i>주인</i>${Engine.own(G, i).map(T.nm).join(' ')}</span>`, G.gold, many(G)), 'beat')) boards(); },
      bet(G, ms, T) { T.bg(''); T.veil('none'); if (T.swap('bet', head('누구의 말을 믿겠습니까', '') + grid(G.safes.length, null, G.gold, many(G)), 'beat')) boards(); if (!T.$('.hd p')) T.$('.hd').append(document.createElement('p')); T.put('.hd p', gems(G) + (G.tw === 'gold' ? `. 황금 금고는 ${G.gold + 1}번` : tw(G) ? `. ${tw(G)}` : '')); document.querySelectorAll('#scene .sf p').forEach((e, i) => T.put(e, says(G, i, T))); },
      open(G, ms, T) {
        T.bg(''); T.veil('none'); const P = plan(G), c = P.q.find((c, k) => ms < c.at + P.st || (k === P.q.length - 1 && ms < P.end));
        if (c) {
          const x = c.x, o = outcome(x), t = ms - c.at; if (T.swap('c' + x.i, `<div class="cu ${x.n > 9 ? 'lots' : ''}${x.i === G.gold ? ' gold' : ''}"><div class="safe"></div><div><h1>${x.i + 1}번 금고</h1><p class="sd">${says(G, x.i, T)}</p><h2>${x.n}명이 걸었습니다</h2><ul>${x.bet.map(([id, v]) => `<li>${T.nm(id)}<b></b></li>`).join('')}</ul><strong></strong><em></em></div></div>`, 'beat')) safe(T.$('.cu .safe'), 720).shut();
          if (t > P.open) T.once('o', () => { safe(T.$('.cu .safe')).open(x.gem); T.S.play('open'); const e = T.$('.cu'); setTimeout(() => { if (!e.isConnected) return; e.classList.add(o[2]); e.querySelectorAll('li b').forEach((b, i) => { b.textContent = T.sg(x.bet[i][1]); }); e.querySelector('strong').textContent = o[0]; e.querySelector('em').textContent = o[1]; T.S.play(x.gem ? 'coin' : 'bad'); }, 550); }); return;
        }
        const b = best(G); if (T.swap('sum', head(b[0], b[1]) + grid(G.safes.length, null, G.gold, 'sm ' + many(G)), 'rank')) { boards(); const e = document.querySelectorAll('#scene .sf'); G.res.safes.forEach(x => { const k = e[x.i]; safe(k.firstChild).set(x.gem); k.classList.add('done', x.gem ? 'g' : 'r'); T.put(k.querySelector('p'), `<strong>${WORD(x.gem)}</strong><span>${x.bet.length ? x.bet.map(([id, v]) => `${T.nm(id)} <u>${T.sg(v)}</u>`).join(' ') : '아무도 걸지 않았다'}</span>`); }); }
      }
    },
    /* 학생에게는 자기 금고의 내용과 모두에게 공개된 말, 자기가 받은 귓속말만 보낸다 */
    mine(G, p, h, s) {
      const x = Engine.pay2(G), nm = id => G.players[id] ? G.players[id].name : ''; s.see = h.see; s.gold = G.gold; s.mates = Engine.own(G, h.see).filter(id => id !== p.id).map(nm); s.x = x; if (G.phase === 'look') { s.gem = G.safes[h.see].gem; s.say = h.say; return; }
      if (G.phase === 'bet') { s.on = h.on; s.stake = h.stake; s.say = h.say; s.who = G.safes.map((_, i) => [true, false].map(v => Engine.view(G, i, v).map(nm))); s.box = h.box.filter(b => G.players[b.f]).map(b => ({ f: nm(b.f), s: b.s, v: b.v })); s.sent = h.sent.length; s.to = Engine.inRound(G).filter(id => G.hand[id].see !== h.see && !h.sent.includes(id)).map(id => [id, nm(id)]); return; }
      const P = plan(G), w = G.res.who[p.id], q = P.q.find(q => q.x.i === h.on); s.on = h.on; s.at = q ? q.at + P.open : 0; s.end = P.end; s.bet = q ? { gem: q.x.gem, n: q.x.n, st: h.stake * Engine.times(G, h.on) } : null; s.w = w; s.box = h.box.filter(b => G.players[b.f]).map(b => ({ f: nm(b.f), ok: b.v === G.safes[b.s].gem })); const m = G.res.safes.find(a => a.i === h.see); s.my = { gem: m.gem, n: m.n, gold: m.gold };
    },
    stu: {
      look(s, U) {
        if (s.say !== null) return U.show('said', U.mid(`“${WORD(s.say)}입니다”`, `${s.see + 1}번 금고를 두고 이렇게 말했습니다.${s.mates.length ? `<br>함께 주인인 사람은 ${s.mates.map(U.esc).join(', ')}입니다.` : ''}`, 'mine')); const no = U.L.v.seen ? '' : ' disabled';
        if (U.show('look', `<div class="vault${s.see === s.gold ? ' gold' : ''}"><h1>${s.see + 1}번 ${s.see === s.gold ? '황금 ' : ''}금고의 주인입니다</h1><p>${s.see === s.gold ? `${Engine.GOLD[0]}코인에서 ${Engine.GOLD[1]}코인을 받습니다.<br>` : ''}꾹 눌러 안을 확인하세요</p><div class="safe hold" data-h tabindex="0" role="button" aria-label="꾹 눌러 금고 안 보기"></div><div class="words"><button class="big" data-a="say" data-v="1"${no}>“보석입니다”</button><button class="big" data-a="say" data-v="0"${no}>“함정입니다”</button></div></div>`)) safe(U.$('.hold'));
      },
      bet(s, U) {
        const n = s.box.length, st = s.stake ? `${s.on + 1}번에 ${s.stake * s.x * (s.on === s.gold ? 2 : 1)}코인` : '어느 금고에 걸까요?', left = Engine.WHISPER - s.sent; if (U.L.v.box != null && n > U.L.v.box) U.S.play('ask'); U.L.v.box = n;
        U.show('bet' + [s.on, s.stake, n, s.sent, s.say, JSON.stringify(s.who).length, s.who.map(a => a[0].length)].join(), `<div class="bets"><h1>${st}</h1><div class="tiles${s.who.length > 6 ? ' sm' : ''}">${s.who.map(([a, b], i) => `<button data-a="tile" data-v="${i}" class="${s.on === i && s.stake ? 'on' : ''}${i === s.gold ? ' gold' : ''}"${i === s.see ? ' disabled' : ''}><b>${i + 1}</b>${i === s.see ? '<small>내 금고</small>' : `<span>보석 ${a.length}</span><span class="r">함정 ${b.length}</span>`}</button>`).join('')}</div>${n ? `<ul class="box"><li class="t">받은 귓속말</li>${s.box.slice(s.who.length > 6 ? -2 : -3).map(b => `<li><b>${U.esc(b.f)}</b><span class="${b.v ? '' : 'r'}">“${b.s + 1}번은 ${WORD(b.v)}입니다”</span></li>`).join('')}</ul>` : ''}<div class="two"><button class="big" data-a="tell"${left ? '' : ' disabled'}>귓속말 보내기<small>${left}번 남음</small></button>${s.tw === 'flip' ? `<button class="big" data-a="flip">말 바꾸기<small>지금은 “${WORD(s.say)}입니다”</small></button>` : ''}</div></div>`);
      },
      open(s, U, ms) {
        const { S } = U; if (!s.bet) { if (ms < s.end) return U.show('no', U.mid('걸지 않았습니다', '앞 화면을 보세요.')); }
        else if (ms < s.end) {
          if (U.show('rv', `<div class="open"><h1>${s.on + 1}번 금고</h1><p>${s.bet.st}코인을 걸었습니다</p><div class="safe"></div><strong></strong></div>`)) safe(U.$('.open .safe')).shut();
          if (ms > s.at) U.once('o', () => { safe(U.$('.open .safe')).open(s.bet.gem); S.play('open'); setTimeout(() => { const e = U.$('.open strong'); if (e) { e.textContent = `${WORD(s.bet.gem)} ${U.sg(s.w.got)}`; e.className = s.bet.gem ? 'hi' : 'lie'; } S.play(s.bet.gem ? 'coin' : 'bad'); }, 700); }); return;
        }
        const w = s.w, a = []; if (s.bet) a.push([`${s.on + 1}번 금고에 걸어서`, U.sg(w.got)]); a.push([s.my.gold ? `황금 금고의 주인, ${s.my.n}명이 걸었다` : s.my.gem ? `내 보석, ${s.my.n}명이 걸었다` : `내 함정, ${s.my.n}명이 걸었다`, U.sg(w.own)]); s.box.slice(0, 3).forEach(b => a.push([`${U.esc(b.f)}의 귓속말`, b.ok ? '진실' : '거짓말']));
        if (U.show('res', `<div class="mid huge res"><h1 class="${w.total < 0 ? 'lie' : 'hi'}">${U.sg(w.total)}</h1>${U.list(a)}</div>`)) S.play(w.total < 0 ? 'bad' : w.total ? 'coin' : 'tap');
      }
    },
    hold(on, e) {
      const U = Player.U, s = U.s(); if (!e._safe || !s) return; const h = U.$('.vault h1'), p = U.$('.vault p');
      if (on) { e._safe.open(s.gem); Sound.play('open'); U.L.v.seen = true; document.querySelectorAll('.words button').forEach(b => { b.disabled = false; }); if (h) { h.textContent = s.gem ? '보석입니다' : '함정입니다'; p.textContent = s.gem ? '적게 걸수록 내 몫이 커집니다' : '많이 걸수록 내 몫이 커집니다'; } } else { e._safe.close(); if (h) { h.textContent = '모두에게 뭐라고 할까요?'; p.textContent = `${s.see + 1}번 금고의 주인입니다`; } }
    },
    acts: U => {
      const names = a => a.length ? `<small>${a.map(U.esc).join(', ')}</small>` : '';
      return {
        say: v => { const s = U.s(); if (!U.L.v.seen) return; s.say = v === '1'; U.send({ k: 'say', v: s.say }); U.redraw(); },
        tile: v => { const i = +v, s = U.s(), [a, b] = s.who[i], w = s.box.filter(x => x.s === i), m = s.x * (i === s.gold ? 2 : 1); U.sheet(`<h1>${i + 1}번 금고</h1><p class="tl"><span>보석 ${a.length}명${names(a)}</span><span class="r">함정 ${b.length}명${names(b)}</span></p>${w.map(x => `<p class="wh">${U.esc(x.f)}의 귓속말 “${WORD(x.v)}입니다”</p>`).join('')}<div class="stake">${Engine.STAKES.map(v => `<button data-a="bet" data-v="${i}|${v}"${v * s.x > s.coins ? ' disabled' : ''}><img src="img/coins${v}.webp" alt=""><b>${v * m}</b><small>코인 걸기</small></button>`).join('')}</div><button data-a="close">닫기</button>`); },
        bet: v => { const [i, n] = v.split('|').map(Number), s = U.s(); s.on = i; s.stake = n; U.send({ k: 'bet', on: i, v: n }); U.S.play('coin'); U.sheet(''); U.redraw(); },
        tell: () => { const s = U.s(); U.sheet(`<h1>누구에게 말할까요?</h1><div class="names">${s.to.map(([id, n]) => `<button data-a="to" data-v="${id}">${U.esc(n)}</button>`).join('')}</div><button data-a="close">닫기</button>`); },
        to: v => { const s = U.s(), t = s.to.find(x => x[0] === v); if (!t) return U.sheet(''); U.sheet(`<h1>${U.esc(t[1])}에게만 보냅니다</h1><p>${s.see + 1}번, 내 금고에 대해 말합니다. 거짓말이었는지는 라운드가 끝나면 그 사람도 알게 됩니다.</p><div class="words"><button class="big" data-a="wh" data-v="${v}|1">“보석입니다”</button><button class="big" data-a="wh" data-v="${v}|0">“함정입니다”</button></div><button data-a="tell">다른 사람 고르기</button>`); },
        wh: v => { const [id, g] = v.split('|'), s = U.s(); s.sent++; s.to = s.to.filter(x => x[0] !== id); U.send({ k: 'tell', id, v: g === '1' }); U.sheet(''); U.S.play('key'); U.redraw(); },
        flip: () => { const s = U.s(); s.say = !s.say; U.send({ k: 'say', v: s.say }); U.redraw(); }
      };
    }
  };
})();
