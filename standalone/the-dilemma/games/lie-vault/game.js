/* 거짓말 금고의 장면. 금고에 무엇이 있는지는 열리기 전까지 진행 화면 어디에도 나오지 않는다. */
(function () {
  'use strict';
  /* 금고 문이 열리는 그림: 연속 렌더링 17장을 이어 보여 준다. 닫힌 모습은 보석과 함정이 똑같다. */
  const N = 17, frames = { gem: [], trap: [] };
  function load() { if (frames.gem.length) return; for (let i = 0; i < N; i++) { const a = new Image(), b = i ? new Image() : a; a.src = `img/safe${i}.webp`; if (i) b.src = `img/trap${i}.webp`; frames.gem.push(a); frames.trap.push(b); } }
  function safe(el, px) {
    if (!el) return { open() {}, close() {}, shut() {} }; if (el._safe) return el._safe; load(); px = px || 720; el.innerHTML = `<canvas width="${px}" height="${px}"></canvas>`; const g = el.firstChild.getContext('2d'); let kind = 'gem', at = 0, to = 0, t0 = 0, run = false;
    const draw = () => { const m = frames[kind][Math.round(at)]; if (m.complete && m.naturalWidth) g.drawImage(m, 0, 0, px, px); else m.addEventListener('load', draw, { once: true }); };
    const step = t => { if (!el.isConnected) { run = false; return; } const d = Math.max(0, Math.min(300, t - t0)); t0 = t; const v = (to > at ? 16 / 650 : 16 / 260) * d; at = to > at ? Math.min(to, at + v) : Math.max(to, at - v); draw(); if (at !== to) requestAnimationFrame(step); else run = false; };
    const go = x => { to = x ? N - 1 : 0; if (!run && at !== to) { run = true; t0 = performance.now(); requestAnimationFrame(step); } };
    draw(); return el._safe = { open(k) { kind = k ? 'gem' : 'trap'; go(true); }, close() { go(false); }, shut() { at = to = 0; draw(); } };
  }
  const WORD = g => g ? '보석' : '함정', TW = { gold: ['황금 금고', i => `${i + 1}번 금고가 보석이면 두 배입니다`], names: ['이름 공개', () => '누가 무슨 말을 했는지 기기에서 볼 수 있습니다'], eye: ['두 번째 눈', () => '금고 하나를 더 공짜로 볼 수 있습니다'], last: ['마지막 라운드', () => '모든 코인이 두 배입니다'] };
  const cols = n => n < 5 ? n : n < 7 ? 3 : n < 9 ? 4 : 5;
  const grid = (n, c, gold) => `<div class="safes" style="--c:${cols(n)};--r:${Math.ceil(n / cols(n))}">${Array.from({ length: n }, (_, i) => `<div class="sf${i === gold ? ' gold' : ''}"><div class="safe"></div><b>${i + 1}</b><p>${c ? c(i) : ''}</p></div>`).join('')}</div>`;
  const tally = ([a, b]) => `<span>보석 <i>${a}</i></span><span class="r">함정 <i>${b}</i></span>`, head = (h, p) => `<div class="hd"><h1>${h}</h1>${p ? `<p>${p}</p>` : ''}</div>`;
  const tw = G => G.tw ? `${TW[G.tw][0]}. ${TW[G.tw][1](G.gold)}` : '';
  /* 여는 차례: 아무도 걸지 않은 금고는 한꺼번에, 나머지는 사람이 적은 것부터 하나씩 */
  function plan(G) { const a = G.res.safes, z = a.filter(x => !x.n), q = a.filter(x => x.n), st = Math.min(3000, 20000 / Math.max(1, q.length)), t0 = z.length ? 2400 : 900; return { z, q: q.map((x, k) => ({ x, at: t0 + k * st })), st, end: t0 + q.length * st + 500 }; }
  const out = x => x.gem ? (x.open ? [`보석`, `${x.pot}코인을 나눈다`, 'g'] : ['열리지 않았다', `보석이었지만 ${x.n}명뿐`, '']) : ['함정', x.liars ? `속인 ${x.liars}명이 ${x.each}코인씩` : `${x.sum}코인이 사라진다`, 'r'];
  const B = (say, o) => Object.assign({ say }, o), sf = c => `<div class="bsafe safe ${c || ''}"></div>`, demo = [[1, 3], [4, 1], [2, 2], [3, 0], [0, 4], [2, 2]];
  const open1 = k => (T, on) => { const s = safe(T.$('.bsafe')); s.shut(); setTimeout(() => { if (on()) { T.S.play('open'); s.open(k); } }, 700); }, boards = T => document.querySelectorAll('#scene .sf .safe').forEach(e => safe(e, 300));
  const BRIEF = [
    B('금고 여러 개가 놓입니다. 절반은 보석, 나머지는 함정입니다.', { img: 'vaults' }),
    B('각자 금고 하나를 몰래 들여다봅니다. 무엇이 들었는지는 본 사람만 압니다.', { img: '', html: sf(), go: open1(true) }),
    B('그리고 모두에게 말합니다. 보석입니다, 혹은 함정입니다. 거짓말을 해도 좋습니다.', { img: 'claim', on: [['보석입니다', 55, 15, 'say'], ['함정입니다', 81, 15, 'say']] }),
    B('앞 화면에는 몇 명이 어떤 말을 했는지만 나옵니다. 누가 말했는지는 나오지 않습니다.', { img: '', html: `<div class="mini">${grid(6, i => tally(demo[i]))}</div>`, go: boards }),
    B('이제 일어나십시오. 묻고, 설득하고, 속이십시오. 그리고 금고 하나에 코인을 거십시오.', { img: 'talks' }),
    B('보석 금고는 혼자 열 수 없습니다. 정해진 인원이 함께 걸어야 열립니다.', { img: '', html: sf(), on: [['1명', 27, 38, 'mutd'], ['4명', 75, 38, 'num']], go: open1(true) }),
    B('열린 보석은 건 만큼 나눠 줍니다. 사람이 많을수록 한 사람이 얻는 코인은 줄어듭니다.', { img: '', html: sf(), on: [['4명이면 +8', 20, 38, 'num s'], ['8명이면 +4', 81, 38, 'num s']], go: open1(true) }),
    B('함정을 본 사람이 보석이라고 거짓말했습니다. 사람들이 그 금고에 코인을 걸면 어떻게 될까요?', { img: 'duel', on: [['보석입니다', 74, 9, 'say']], ask: ['거짓말한 사람이 그 코인을 가진다', '건 코인을 모두 돌려받는다'], ok: 0 }),
    B('건 코인은 모두 빼앗깁니다. 그 코인은 속인 사람들이 나눠 가집니다.', { img: '', html: sf(), on: [['−5', 78, 36, 'red']], fx: 'bad', go: open1(false) }),
    B('코인을 내면 금고 하나를 더 들여다볼 수 있습니다.', { img: '', html: sf(), on: [['−3', 78, 36, 'num']], fx: 'coin', go: open1(false) }),
    B('라운드마다 새로운 규칙이 하나씩 더해집니다. 마지막 라운드는 모든 코인이 두 배입니다.', { img: 'vaults' }),
    B('누구를 부르고, 누구를 속일 것인가. 이제 연습을 시작합니다.', { img: 'hero', recap: true })
  ]; BRIEF.forEach((b, i) => { b.v = 'b' + i; });

  window.GAME = {
    key: 'lv', title: '거짓말 금고', podium: 'podium', real: '모두 20코인으로 다시 시작합니다.', ask: ['무엇을 보고 믿었나요?', '말이었나요, 표정이었나요, 숫자였나요?'],
    rules: [['본다', '금고 하나를 몰래 보고, 보석인지 함정인지 모두에게 말한다'], ['건다', '금고 하나에 코인을 건다. 보석은 여럿이 걸어야 열린다'], ['보석', '건 만큼 나눠 가진다'], ['함정', '건 코인을 잃고, 보석이라고 속인 사람이 가진다']],
    times: [['look', '들여다보는 시간'], ['bet', '이야기하고 거는 시간']], auto: '금고 수와 여는 인원이', size: n => `금고 ${Engine.count(n)}개, 보석은 ${Engine.need(n)}명부터 열림`,
    brief: () => BRIEF, dur: G => plan(G).end + 4200,
    tv: {
      look(G, ms, T) { T.bg(''); T.veil('none'); if (T.swap('look', head('금고 하나를 들여다보세요', tw(G) || '그리고 보석인지 함정인지 말하세요') + grid(G.safes.length, null, G.gold), 'beat')) boards(T); },
      bet(G, ms, T) { T.bg(''); T.veil('none'); const c = Engine.says(G); if (T.swap('bet', head('코인을 걸 금고를 고르세요', tw(G) || `보석은 ${G.need}명 이상이 걸어야 열립니다`) + grid(c.length, i => tally(c[i]), G.gold), 'beat')) boards(T); },
      open(G, ms, T) {
        T.bg(''); T.veil('none'); const P = plan(G), c = Engine.says(G); if (T.swap('open', head('금고가 열립니다', '') + grid(c.length, i => tally(c[i]), G.gold), 'beat')) boards(T);
        if (T.$('.safes') && ms < P.end + 700) {
          const e = document.querySelectorAll('.sf'), set = x => { const o = out(x), k = e[x.i]; k.classList.add('done', o[2] || 'no'); T.put(k.querySelector('p'), x.n ? `<strong>${o[0]}</strong><em>${o[1]}</em>` : `<strong>${WORD(x.gem)}</strong><em>아무도 걸지 않았다</em>`); };
          if (P.z.length && ms > 900) T.once('z', () => { T.S.play('open'); P.z.forEach(x => { safe(e[x.i].firstChild).open(x.gem); set(x); }); });
          for (const { x, at } of P.q) { if (ms > at) T.once('a' + x.i, () => { e.forEach(k => k.classList.remove('now')); e[x.i].classList.add('now'); T.put(e[x.i].querySelector('p'), `<strong>${x.n}명</strong><em>${x.sum}코인</em>`); T.S.play('beat'); }); if (ms > at + P.st * .42) T.once('b' + x.i, () => { if (x.open) { safe(e[x.i].firstChild).open(x.gem); T.S.play('open'); setTimeout(() => T.S.play(x.gem ? 'coin' : 'bad'), 500); } set(x); }); }
          if (ms > P.end) T.once('e', () => e.forEach(k => k.classList.remove('now')));
        }
        if (ms > P.end + 700) { const lost = P.q.filter(q => !q.x.gem), sum = lost.reduce((s, q) => s + q.x.sum, 0), who = lost.reduce((s, q) => s + q.x.liars, 0); T.bg('duel'); T.veil('low'); T.swap('sum', sum ? T.line(`함정에 빠진 코인 ${sum}개`, who ? `보석이라고 속인 ${who}명이 나눠 가졌습니다.` : '속인 사람이 없어 코인은 사라졌습니다.') : T.line('아무도 함정에 빠지지 않았습니다', '모두가 속임수를 피했습니다.'), sum ? 'bad' : 'good'); }
      }
    },
    /* 학생에게는 자기가 본 금고와 모두에게 공개된 숫자만 보낸다 */
    mine(G, p, h, s) {
      const x = Engine.pay2(G); s.see = h.see; if (G.phase === 'look') { s.gem = G.safes[h.see].gem; s.say = h.say; return; }
      if (G.phase === 'bet') { s.says = Engine.says(G); s.on = h.on; s.stake = h.stake; s.pass = h.pass; s.x = x; s.need = G.need; s.gold = G.gold; s.cost = G.tw === 'eye' ? 0 : Engine.PEEK; s.more = h.more; s.known = { [h.see]: G.safes[h.see].gem }; if (h.more >= 0) s.known[h.more] = G.safes[h.more].gem; if (G.tw === 'names') s.who = G.safes.map((_, i) => [true, false].map(v => Engine.view(G, i, v).map(id => G.players[id].name))); return; }
      const P = plan(G), w = G.res.who[p.id], q = P.q.find(q => q.x.i === h.on); s.on = h.on; s.stake = h.stake * x; s.at = q ? q.at + P.st * .42 : 0; s.end = P.end; s.box = q ? { gem: q.x.gem, open: q.x.open, n: q.x.n } : null; s.w = { got: w.got, bait: w.bait, cost: w.cost, total: w.total };
    },
    stu: {
      look(s, U) {
        if (s.say !== null) return U.show('said', U.mid(`“${WORD(s.say)}입니다”`, `${s.see + 1}번 금고를 두고 이렇게 말했습니다.`, 'mine')); const no = U.L.v.seen ? '' : ' disabled';
        if (U.show('look', `<div class="vault"><h1>${s.see + 1}번 금고를 꾹 누르세요</h1><div class="safe hold" data-h tabindex="0" role="button" aria-label="꾹 눌러 금고 안 보기"></div><div class="words"><button class="big" data-a="say" data-v="1"${no}>“보석입니다”</button><button class="big" data-a="say" data-v="0"${no}>“함정입니다”</button></div></div>`)) safe(U.$('.hold'));
      },
      bet(s, U) {
        const st = s.stake ? `${s.on + 1}번에 ${s.stake * s.x}코인` : s.pass ? '걸지 않습니다' : '금고를 고르세요';
        U.show('bet' + s.on + s.stake + s.pass + s.more, `<div class="bets"><h1>${st}</h1><div class="tiles">${s.says.map(([a, b], i) => `<button data-a="tile" data-v="${i}" class="${s.on === i && s.stake ? 'on' : ''}${i === s.gold ? ' gold' : ''}"><b>${i + 1}</b><span>보석 ${a}</span><span class="r">함정 ${b}</span><small>${i in s.known ? '내가 본 금고' : ''}</small></button>`).join('')}</div><button class="big" data-a="pass"${s.pass ? ' disabled' : ''}>걸지 않기</button></div>`);
      },
      open(s, U, ms) {
        const { S } = U; if (!s.box) { if (ms < s.end) return U.show('no', U.mid('걸지 않았습니다', '앞 화면을 보세요.')); }
        else if (ms < s.end) {
          if (U.show('rv', `<div class="open"><h1>${s.on + 1}번 금고</h1><p>${s.stake}코인을 걸었습니다</p><div class="safe"></div><strong></strong></div>`)) safe(U.$('.open .safe')).shut();
          if (ms > s.at) U.once('o', () => { if (s.box.open) { safe(U.$('.open .safe')).open(s.box.gem); S.play('open'); } setTimeout(() => { const e = U.$('.open strong'); if (e) { e.textContent = s.box.open ? (s.box.gem ? `보석 ${U.sg(s.w.got)}` : `함정 ${U.sg(s.w.got)}`) : `${s.box.n}명뿐, 열리지 않았다`; e.className = s.box.open ? (s.box.gem ? 'hi' : 'lie') : 'small'; } S.play(s.box.open ? (s.box.gem ? 'coin' : 'bad') : 'tap'); }, s.box.open ? 700 : 0); }); return;
        }
        const w = s.w, a = []; if (s.box) a.push([`${s.on + 1}번 금고`, U.sg(w.got)]); if (w.bait) a.push([`속여서 얻은 코인`, U.sg(w.bait)]); if (w.cost) a.push(['더 들여다본 값', U.sg(-w.cost)]); const t = w.total - w.cost;
        if (U.show('res', `<div class="mid huge res"><h1 class="${t < 0 ? 'lie' : 'hi'}">${U.sg(t)}</h1>${U.list(a)}</div>`)) S.play(t < 0 ? 'bad' : t ? 'coin' : 'tap');
      }
    },
    hold(on, e) {
      const U = Player.U, s = U.s(); if (!e._safe || !s) return; const h = U.$('.vault h1');
      if (on) { e._safe.open(s.gem); Sound.play('open'); U.L.v.seen = true; document.querySelectorAll('.words button').forEach(b => { b.disabled = false; }); if (h) h.textContent = s.gem ? '보석입니다' : '함정입니다'; } else { e._safe.close(); if (h) h.textContent = '모두에게 뭐라고 할까요?'; }
    },
    acts: U => {
      const tile = i => {
        const s = U.s(), [a, b] = s.says[i], k = s.known[i], w = s.who && s.who[i], c = s.coins; U.sheet(`<h1>${i + 1}번 금고</h1><p class="tl"><span>보석 ${a}명${w && w[0].length ? `<small>${w[0].map(U.esc).join(', ')}</small>` : ''}</span><span class="r">함정 ${b}명${w && w[1].length ? `<small>${w[1].map(U.esc).join(', ')}</small>` : ''}</span></p>${k == null ? '' : `<p class="kn ${k ? '' : 'r'}">내가 본 것은 ${WORD(k)}</p>`}<div class="stake">${Engine.STAKES.map(v => `<button data-a="bet" data-v="${i}|${v}"${v * s.x > c ? ' disabled' : ''}><img src="img/coins${v}.webp" alt=""><b>${v * s.x}</b><small>코인 걸기</small></button>`).join('')}</div>${k == null && s.more < 0 ? `<button class="big" data-a="peek" data-v="${i}"${s.cost && c < s.cost + 1 ? ' disabled' : ''}>${s.cost ? `${s.cost}코인 내고 들여다보기` : '공짜로 들여다보기'}</button>` : ''}<button data-a="close">닫기</button>`);
      };
      return {
        say: v => { const s = U.s(); if (!U.L.v.seen) return; s.say = v === '1'; U.send({ k: 'say', v: s.say }); U.redraw(); }, tile: v => { U.L.tile = +v; tile(+v); },
        bet: v => { const [i, n] = v.split('|').map(Number), s = U.s(); s.on = i; s.stake = n; s.pass = false; U.send({ k: 'bet', on: i, v: n }); U.S.play('coin'); U.sheet(''); U.redraw(); }, pass: () => { const s = U.s(); s.on = -1; s.stake = 0; s.pass = true; U.send({ k: 'pass' }); U.redraw(); },
        peek: v => { U.send({ k: 'peek', on: +v }); const w = setInterval(() => { const s = U.s(); if (s.phase !== 'bet') return clearInterval(w); if (s.more === +v) { clearInterval(w); U.sheet(`<h1>${+v + 1}번 금고</h1><div class="safe pk"></div><p class="kn ${s.known[v] ? '' : 'r'}">${WORD(s.known[v])}입니다</p><button class="go" data-a="tile" data-v="${v}">닫기</button>`); safe(U.$('.pk')).open(s.known[v]); U.S.play('open'); } }, 80); setTimeout(() => clearInterval(w), 4000); }
      };
    }
  };
})();
