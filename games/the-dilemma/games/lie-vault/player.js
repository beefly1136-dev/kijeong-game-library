/* 학생 화면: 지금 할 일 하나만 보여 준다. 받은 것은 내 금고와 상대가 한 말뿐이다. */
(function () {
  'use strict';
  const { $, params, esc, sg, LS, SS, toast, sheet, acts, put, safe, WORD, rules } = App, S = Sound;
  const N = { net: null, room: '', name: '', tries: 0, last: 0, dead: false, busy: false, wait: 0 }, L = { key: '', at: 0, seen: false };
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
    const k = s.phase + s.round + s.prac + (s.beat == null ? '' : s.beat); if (k !== L.key) { L.key = k; L.seen = false; L.step = 0; sheet(''); if (['claim', 'doubt'].includes(s.phase)) { S.play('beat'); try { navigator.vibrate && navigator.vibrate(40); } catch (_) {} } }
    draw(); clearInterval(timer); timer = setInterval(tick, 150); tick();
  }
  const past = () => s.paused ? (L.past = L.past || Date.now() - L.at) : Date.now() - L.at;
  function tick() { if (!s) return; if (!s.paused) L.past = 0; if (s.phase === 'reveal' && s.in) reveal(); const t = $('#ph time'); if (t) { const x = Math.ceil((L.end - Date.now()) / 1000); t.textContent = L.left && !s.paused && ['claim', 'doubt'].includes(s.phase) && x <= 5 && x > 0 ? x : ''; } }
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
    if (P === 'claim') return claim(); if (P === 'doubt') return doubt();
  }
  /* 1. 금고를 꾹 눌러 보고, 상대에게 할 말을 고른다 */
  function claim() {
    if (s.say !== null) return show('said', mid(`“${WORD(s.say)}입니다”`, '이렇게 말했습니다. 태연하게 기다리세요.', 'mine'));
    const no = L.seen ? '' : ' disabled'; if (show('look', `<div class="vault"><h1>${L.seen ? `${esc(s.foe)}에게 뭐라고 할까요?` : '금고를 꾹 누르세요'}</h1><div class="safe hold" tabindex="0" role="button" aria-label="꾹 눌러 내 금고 보기"></div><div class="words"><button class="big" data-a="say" data-v="1"${no}>“보석입니다”</button><button class="big" data-a="say" data-v="0"${no}>“함정입니다”</button></div></div>`)) safe($('.hold'));
  }
  function peek(on) { const e = $('.hold'); if (!e || !s || !e._safe) return; if (on) { e._safe.open(s.gem ? 'gem' : 'trap'); S.play('open'); L.seen = true; document.querySelectorAll('.words button').forEach(b => { b.disabled = false; }); const h = $('.vault h1'); if (h) h.textContent = s.gem ? '보석입니다. 지키세요' : '함정입니다. 열게 만드세요'; } else if (L.seen) { e._safe.close(); const h = $('.vault h1'); if (h) h.textContent = `${s.foe}에게 뭐라고 할까요?`; } }
  document.addEventListener('pointerdown', e => { if (e.target.closest('.hold')) { e.preventDefault(); peek(true); } }); ['pointerup', 'pointercancel', 'blur'].forEach(t => addEventListener(t, () => peek(false)));
  document.addEventListener('keydown', e => { if (!e.repeat && e.target.matches && e.target.matches('.hold') && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); peek(true); } }); document.addEventListener('keyup', () => peek(false));
  document.addEventListener('contextmenu', e => { if (e.target.closest('.hold')) e.preventDefault(); });
  /* 2. 상대의 말을 듣고, 코인을 걸고 열지 지나칠지 고른다 */
  function doubt() {
    const x = s.last ? 2 : 1; if (s.word === null) return show('gone', mid('상대가 나갔습니다', '이번에는 금고가 열릴 때까지 기다리세요.'));
    if (s.done) return show('done', s.stake ? mid(`${s.stake * x}코인`, `${esc(s.foe)}의 금고에 걸었습니다.`, 'huge') : mid('지나쳤습니다', `${esc(s.foe)}의 금고를 열지 않습니다.`));
    show('judge', `<div class="stake"><p>${esc(s.foe)}의 말</p><h1>“${WORD(s.word)}입니다”</h1><div>${Engine.STAKES.map(k => `<button data-a="judge" data-v="${k}"><img src="img/coins${k}.webp" alt=""><b>${k * x}</b><small>걸고 열기</small></button>`).join('')}</div><button class="big" data-a="judge" data-v="0">열지 않기</button></div>`);
  }
  /* 3. 상대의 금고가 열리고, 바로 내 결과가 나온다 */
  function reveal() {
    const p = past(), q = s.res; if (!q) return;
    if (p < s.openMs && q.box !== null) {
      if (show('rv', `<div class="open"><h1>${esc(q.foe)}의 금고</h1><p>${q.stake ? `${q.stake * (s.last ? 2 : 1)}코인을 걸었습니다` : '열지 않고 지나쳤습니다'}</p><div class="safe"></div><strong></strong></div>`)) { safe($('.open .safe')).shut(); L.step = 0; }
      if (p > 700 && L.step < 1) { L.step = 1; safe($('.open .safe')).open(q.box ? 'gem' : 'trap'); S.play('open'); }
      if (p > 1500 && L.step < 2) { L.step = 2; const e = $('.open strong'); e.textContent = q.box ? '보석' : '함정'; e.className = q.box ? 'true' : 'lie'; S.play(q.stake ? (q.box ? 'coin' : 'bad') : 'tap'); }
      return;
    }
    const by = esc(q.by) || '상대', mine = q.mine ? (q.opened ? `${by}에게 보석을 들켰다` : '보석을 지켰다') : (q.opened ? `${by}, 함정에 걸렸다` : `${by}, 함정을 피했다`);
    if (show('res', `<div class="mid huge res"><h1 class="${q.total < 0 ? 'lie' : 'ice'}">${sg(q.total)}</h1><ul><li><span>상대 금고</span><b>${sg(q.open)}</b></li><li><span>${mine}</span><b>${sg(q.own)}</b></li></ul></div>`)) S.play(q.total < 0 ? 'bad' : q.total ? 'coin' : 'tap');
  }
  Object.assign(acts, {
    rules: () => sheet(`${rules()}<button class="go" data-a="close">닫기</button>`),
    quiz: v => { s.mine = +v; N.net.send({ k: 'quiz', b: s.beat, a: +v }); draw(); },
    say: v => { if (!L.seen) return; s.say = v === '1'; N.net.send({ k: 'say', gem: s.say }); draw(); },
    judge: v => { s.done = true; s.stake = +v; N.net.send({ k: 'judge', stake: +v }); if (+v) S.play('coin'); draw(); }
  });
  window.Player = { join };
})();
