/* 학생 화면: 지금 할 일 하나만 보여 준다. 받은 것은 내 금고와 이미 공개된 말뿐이다. */
(function () {
  'use strict';
  const { $, params, esc, sg, LS, SS, toast, sheet, acts, put, safe, rules } = App, S = Sound;
  const N = { net: null, room: '', name: '', tries: 0, last: 0, dead: false, busy: false, wait: 0 }, L = { key: '', view: '', at: 0, seen: false, n: 0, to: null };
  let s = null, local = false, timer = 0;
  const token = () => { let t = SS.get('tok') || LS.get('tok'); if (!t || local) t = Math.random().toString(36).slice(2) + Date.now().toString(36); if (!local) { SS.set('tok', t); LS.set('tok', t); } return t; };
  let tok = '';
  async function join(room, name, isLocal) {
    local = !!isLocal; tok = tok || token(); N.room = room; N.name = name; N.dead = false; if (!local) { LS.set('name', name); SS.set('stu', { room, name }); }
    document.body.className = 'is-player'; $('#app').innerHTML = '<div class="ph"><header id="ph"></header><main id="pm"><div class="mid"><p>들어가는 중입니다</p></div></main></div>'; await dial();
  }
  const hello = () => N.net.send({ k: 'join', name: N.name, tok });
  async function dial() {
    if (N.busy || N.dead) return; N.busy = true; if (N.net) N.net.dispose(); const n = N.net = Net.client(local); n.onMessage(got); n.onClose(() => again());
    try { await n.connect(N.room); N.tries = 0; N.last = Date.now(); hello(); link(''); N.busy = false; }
    catch (e) { N.busy = false; N.tries++; if (!s && (e === 'noroom' || N.tries >= 3)) { SS.del('stu'); return Main.home(e === 'noroom' ? '그 번호의 방이 없습니다. 번호를 다시 확인하세요.' : '연결하지 못했습니다. 와이파이를 확인하고 다시 눌러 보세요.', N.room); } again(); }
  }
  function again() { if (N.dead || N.wait) return; link('다시 연결하는 중입니다'); N.wait = setTimeout(() => { N.wait = 0; dial(); }, Math.min(6000, 1000 + N.tries * 1000)); }
  function link(t) { let e = $('#link'); if (!e) { e = document.createElement('div'); e.id = 'link'; document.body.append(e); } e.textContent = t; e.hidden = !t; }
  setInterval(() => { if (!N.net || N.dead || local) return; if (N.net.connected()) { N.net.send({ k: 'pi' }); if (N.last && Date.now() - N.last > 14000) { N.last = 0; N.net.dispose(); again(); } } }, 4000);
  addEventListener('pagehide', () => { if (N.net && !N.dead && !local) N.net.send({ k: 'bye' }); });
  addEventListener('pageshow', e => { if (e.persisted && N.net && N.net.connected()) hello(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && N.net && !N.dead && !N.busy && !N.net.connected()) { clearTimeout(N.wait); N.wait = 0; dial(); } });
  function got(m) {
    N.last = Date.now(); if (m.k === 'who') return hello(); if (m.k === 'no') { N.dead = true; N.net.dispose(); SS.del('stu'); link(''); s = null; clearInterval(timer); return Main.home(m.r); }
    if (m.k !== 'st') return; s = m.s; L.at = Date.now() - (m.past || 0); L.end = Date.now() + (m.left || 0); L.left = m.left;
    const k = s.phase + s.round + s.prac + (s.beat || ''); if (k !== L.key) { L.key = k; L.view = ''; L.seen = false; L.n = 0; L.to = null; L.step = -1; sheet(''); if (s.phase === 'claim' || s.phase === 'doubt') { S.play('beat'); try { navigator.vibrate && navigator.vibrate(40); } catch (_) {} } }
    draw(); clearInterval(timer); timer = setInterval(tick, 150); tick();
  }
  const past = () => s.paused ? (L.past = L.past || Date.now() - L.at) : Date.now() - L.at;
  function tick() { if (!s) return; if (!s.paused) L.past = 0; if (s.phase === 'reveal' && s.in) reveal(); const t = $('#ph time'); if (t) { const x = Math.ceil((L.end - Date.now()) / 1000); t.textContent = L.left && !s.paused && ['claim', 'doubt'].includes(s.phase) && x <= 10 && x > 0 ? x : ''; } }
  const show = (key, h) => { const m = $('#pm'); if (!m || L.view2 === L.key + key) return false; L.view2 = L.key + key; m.className = ''; void m.offsetWidth; m.className = 'in'; m._h = h; m.innerHTML = h; return true; };
  const mid = (h, p, c) => `<div class="mid ${c || ''}"><h1>${h}</h1>${p ? `<p>${p}</p>` : ''}</div>`;
  function draw() {
    const P = s.phase, coins = P === 'reveal' && s.in ? '' : `${s.coins}코인`;
    put('#ph', `<span>${esc(s.name)}${s.prac && P !== 'brief' ? ' · 연습' : ''}</span><time></time>${P === 'lobby' || P === 'brief' ? '' : `<b>${coins}</b>`}<button data-a="full">전체 화면</button><button data-a="rules">규칙</button>`);
    if (s.rest) return show('rest', mid('쉬는 중', '선생님이 부르면 다시 들어갑니다.'));
    if (P === 'lobby') return show('lobby', mid('들어왔습니다', '앞 화면을 보세요.', 'hero'));
    if (P === 'brief') {
      if (!s.ask) return show('look', mid('앞 화면을 보세요', '', 'hero'));
      if (s.mine != null) return show('ans', mid('골랐습니다', '답은 앞 화면에 나옵니다.'));
      return show('ask', `<div class="q"><h1>어떻게 될까요?</h1>${s.ask.map((a, i) => `<button class="big" data-a="quiz" data-v="${i}">${a}</button>`).join('')}</div>`);
    }
    if (P === 'pdone') return show('pd', mid('연습이 끝났습니다', '이제 진짜 승부입니다.', 'hero'));
    if (P === 'final') return show('fin', s.rank ? mid(s.rank === 1 ? '우승' : `${s.rank}위`, `${s.coins}코인`, s.rank === 1 ? 'huge ice' : 'huge') : mid('게임이 끝났습니다'));
    if (P === 'rank') return s.rank ? show('rank', `<div class="mid huge"><h1>${s.rank}위</h1><p>${s.rank === 1 ? '지금 선두입니다' : `바로 위까지 ${s.gap}코인`}</p></div>`) : show('new', mid('다음 라운드부터', '함께합니다.'));
    if (!s.in) return show('out', mid('다음 라운드부터', '함께합니다. 앞 화면을 보세요.'));
    if (P === 'seat') return show('seat', `<div class="mid huge"><p>내 방</p><h1>${s.room}</h1><p>${s.mates.map(m => esc(m.name)).join(', ')}</p></div>`);
    if (P === 'claim') return claim(); if (P === 'doubt') return doubt();
  }
  /* 1. 금고를 보고 2. 말할 수를 고른다 */
  const hold = () => { const e = $('.hold'); if (e) safe(e); };
  function claim() {
    if (s.say) return show('said', mid(`${s.say}개`, '이렇게 말했습니다. 태연하게 기다리세요.', 'huge'));
    if (L.view === 'pick') { const h = `<div class="pick"><h1>몇 개라고 말할까요?</h1><div class="nums">${Array.from({ length: s.M }, (_, i) => `<button data-a="num" data-v="${i + 1}">${i + 1}</button>`).join('')}</div><button class="go" data-a="say" disabled>수를 고르세요</button><button class="txt" data-a="look">금고 다시 보기</button></div>`; show('pick', h); return; }
    if (show('look', `<div class="vault"><h1>${L.seen ? '나만 아는 수입니다' : '금고를 꾹 누르세요'}</h1><div class="safe hold" tabindex="0" role="button" aria-label="꾹 눌러 내 금고 보기"></div><button class="go" data-a="pick"${L.seen ? '' : ' disabled'}>말할 수 고르기</button></div>`)) hold();
  }
  function peek(on) { const e = $('.hold'); if (!e || !s || !e._safe) return; if (on) { e._safe.open(s.gem); S.play('open'); L.seen = true; const b = $('[data-a=pick]'); if (b) b.disabled = false; const h = $('.vault h1'); if (h) h.textContent = '나만 아는 수입니다'; } else e._safe.close(); }
  document.addEventListener('pointerdown', e => { if (e.target.closest('.hold')) { e.preventDefault(); peek(true); } }); ['pointerup', 'pointercancel', 'blur'].forEach(t => addEventListener(t, () => peek(false)));
  document.addEventListener('keydown', e => { if (!e.repeat && e.target.matches && e.target.matches('.hold') && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); peek(true); } }); document.addEventListener('keyup', () => peek(false));
  document.addEventListener('contextmenu', e => { if (e.target.closest('.hold')) e.preventDefault(); });
  /* 3. 수상한 한 사람을 고르고 4. 코인을 건다 */
  function doubt() {
    const m = s.mates, x = s.last ? 2 : 1;
    if (L.view === 'stake') { const t = m.find(o => o.id === L.to); if (t) return show('stake' + t.id, `<div class="stake"><h1>${esc(t.name)}에게 얼마를 걸까요?</h1><div>${Engine.STAKES.map(k => `<button data-a="bet" data-v="${k}"><img src="img/coins${k}.webp" alt=""><b>${k * x}</b></button>`).join('')}</div><button class="txt" data-a="who">다른 사람 고르기</button></div>`); }
    if (s.done && L.view !== 'who') { const t = m.find(o => o.id === s.to); return show('done' + s.to + s.stake, `<div class="mid"><h1>${t ? `${esc(t.name)}에게 ${s.stake * x}코인` : '의심하지 않았습니다'}</h1><p>${t ? '거짓말이면 빼앗고, 진실이면 빼앗깁니다.' : '금고가 열릴 때까지 기다리세요.'}</p><button class="txt" data-a="who">바꾸기</button></div>`); }
    show('who' + m.map(o => o.id + o.say).join(), `<div class="who"><h1>누가 거짓말을 할까요?</h1>${m.map(o => `<button data-a="pickWho" data-v="${o.id}"><span>${esc(o.name)}</span><b>${o.say}개</b></button>`).join('')}<button class="txt" data-a="pass">아무도 의심하지 않기</button></div>`);
  }
  /* 5. 한 명씩 금고가 열리고 6. 내 결과가 나온다 */
  function reveal() {
    const p = past(), i = Math.floor(p / s.stepMs), r = s.rows[i], x = p % s.stepMs;
    if (r) {
      if (show('rv' + i, `<div class="open"><h1>${r.me ? '나' : esc(r.name)}</h1><p>${r.say}개라고 말했습니다</p><div class="safe"></div><strong></strong></div>`)) { safe($('.open .safe')).shut(); L.step = 0; }
      if (x > 800 && L.step < 1) { L.step = 1; safe($('.open .safe')).open(r.gem); S.play('open'); }
      if (x > 1600 && L.step < 2) { L.step = 2; const e = $('.open strong'); e.textContent = r.lie ? '거짓' : '진실'; e.className = r.lie ? 'lie' : 'true'; if (r.lie) S.play('bad'); }
      return;
    }
    const q = s.res, li = []; li.push([q.caught ? '들켰다' : '들키지 않은 말', q.own]); if (q.bait) li.push([q.bait > 0 ? '나를 잘못 의심한 코인' : '빼앗긴 코인', q.bait]); if (q.bet) li.push([q.bet > 0 ? `${esc(q.to)} 의심 적중` : `${esc(q.to)} 의심 실패`, q.bet]);
    if (show('res', `<div class="mid huge res"><h1 class="${q.total < 0 ? 'lie' : 'ice'}">${sg(q.total)}</h1><ul>${li.map(a => `<li><span>${a[0]}</span><b>${sg(a[1])}</b></li>`).join('')}</ul></div>`)) S.play(q.total < 0 ? 'bad' : 'coin');
  }
  Object.assign(acts, {
    rules: () => sheet(`${rules()}<button class="go" data-a="close">닫기</button>`),
    quiz: v => { s.mine = +v; N.net.send({ k: 'quiz', b: s.beat, a: +v }); draw(); },
    pick: () => { L.view = 'pick'; draw(); }, look: () => { L.view = ''; draw(); },
    num: (v, b) => { L.n = +v; document.querySelectorAll('.nums button').forEach(e => e.classList.toggle('on', e === b)); const g = $('[data-a=say]'); g.disabled = false; g.textContent = `${v}개라고 말하기`; },
    say: () => { if (!L.n) return; N.net.send({ k: 'say', n: L.n }); s.say = L.n; draw(); },
    pickWho: v => { L.to = v; L.view = 'stake'; draw(); }, who: () => { L.view = 'who'; draw(); },
    bet: v => { s.to = L.to; s.stake = +v; s.done = true; L.view = ''; N.net.send({ k: 'doubt', to: L.to, stake: +v }); S.play('coin'); draw(); },
    pass: () => { s.to = null; s.stake = 0; s.done = true; L.view = ''; N.net.send({ k: 'doubt', to: null }); draw(); }
  });
  window.Player = { join };
})();
