/* 학생 화면: 지금 할 일 하나만 보여 준다. 진짜 한계는 이번 라운드가 끝난 뒤에만 받는다. */
(function () {
  'use strict';
  const { $, esc, LS, SS, toast, sheet, acts, put, rules, iga, ro } = App, S = Sound;
  const N = { net: null, room: '', name: '', tries: 0, last: 0, dead: false, busy: false, wait: 0 }, L = { key: '', view: '', at: 0 };
  let s = null, local = false, timer = 0;
  const token = () => { let t = SS.get('tok') || LS.get('tok'); if (!t || local) t = Math.random().toString(36).slice(2) + Date.now().toString(36); if (!local) { SS.set('tok', t); LS.set('tok', t); } return t; };
  let tok = '';
  async function join(room, name, isLocal) {
    local = !!isLocal; tok = tok || token(); N.room = room; N.name = name; N.dead = false; if (!local) { LS.set('name', name); SS.set('stu', { room, name }); }
    document.body.className = 'is-player'; $('#app').innerHTML = '<div class="ph"><header id="ph"></header><main id="pm"><div class="mid"><p>들어가는 중입니다</p></div></main><button id="pk" hidden>누르고 있으면 단서가 보입니다</button></div><div id="peek" hidden></div>'; hold(); await dial();
  }
  /* 단서는 아래쪽 단추를 누르고 있는 동안만 화면에 그린다. 손을 떼거나 다른 앱으로 가면 바로 지운다 */
  const says = w => `한계는 ${Engine.tail(w)}`; let held = false;
  function peek(on) {
    held = on = !!(on && s && s.clue && !$('#pk').hidden); const e = $('#peek'); if (!e) return; e.hidden = !on; $('#pk').classList.toggle('on', on);
    e.innerHTML = on ? `<p>내 단서</p><h1>${says(s.clue)}</h1>${s.heard.length ? `<p>교환한 말</p><ul>${s.heard.map(x => `<li><span>${esc(x[0])}</span><b>${Engine.tail(x[1])}</b></li>`).join('')}</ul>` : ''}` : '';
  }
  function hold() {
    const b = $('#pk'); b.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); peek(true); }); b.addEventListener('contextmenu', e => e.preventDefault());
    b.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); peek(true); } }); b.addEventListener('keyup', () => peek(false)); b.addEventListener('blur', () => peek(false));
  }
  ['pointerup', 'pointercancel', 'blur'].forEach(k => addEventListener(k, () => { if (held) peek(false); })); document.addEventListener('visibilitychange', () => { if (held) peek(false); });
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
    const k = s.phase + s.round + s.prac + (s.depth || '') + (s.mid || '') + '.' + (s.beat || ''); if (k !== L.key) { L.key = k; L.view = L.make = ''; L.stage = -1; L.y = 0; sheet(''); L.seen = s.heard ? s.heard.length : 0; if (['talk', 'choose'].includes(s.phase) && s.in && (!s.out || s.mid)) { S.play('beat'); try { navigator.vibrate && navigator.vibrate(40); } catch (_) {} } }
    draw(); clearInterval(timer); timer = setInterval(tick, 150); tick();
  }
  const past = () => s.paused ? (L.past = L.past || Date.now() - L.at) : Date.now() - L.at;
  function tick() { if (!s) return; if (!s.paused) L.past = 0; if (s.phase === 'over' && s.in) over(); const t = $('#ph time'); if (t) { const x = Math.ceil((L.end - Date.now()) / 1000); t.textContent = L.left && !s.paused && ['talk', 'choose'].includes(s.phase) && s.in && (!s.out || s.mid) && x <= 10 && x > 0 ? x : ''; } }
  const show = (key, h) => { const m = $('#pm'); if (!m || L.view2 === L.key + key) return false; L.view2 = L.key + key; m.className = ''; void m.offsetWidth; m.className = 'in'; m._h = h; m.innerHTML = h; return true; };
  const mid = (h, p, c) => `<div class="mid ${c || ''}"><h1>${h}</h1>${p ? `<p>${p}</p>` : ''}</div>`;
  function draw() {
    const P = s.phase, pk = !!(s.in && s.clue && !s.rest && (P === 'talk' || (P === 'choose' && !s.out))); $('#pk').hidden = !pk; if (held) peek(pk);
    put('#ph', `<span>${esc(s.name)}${s.prac && P !== 'brief' ? ', 연습' : ''}</span><time></time>${P === 'lobby' || P === 'brief' || s.coins == null ? '' : `<b>${s.coins}코인</b>`}<button data-a="full">전체 화면</button><button data-a="rules">규칙</button>`);
    if (s.rest) return show('rest', mid('쉬는 중', '선생님이 부르면 다시 들어갑니다.'));
    if (P === 'lobby') return show('lobby', mid('들어왔습니다', '앞 화면을 보세요.', 'hero'));
    if (P === 'brief') {
      if (!s.ask) return show('look', mid('앞 화면을 보세요', '', 'hero'));
      if (s.mine != null) return show('ans', mid('골랐습니다', '답은 앞 화면에 나옵니다.'));
      return show('ask', `<div class="quiz"><h1>골라 보세요</h1>${s.ask.map((a, i) => `<button data-a="quiz" data-v="${i}">${a}</button>`).join('')}</div>`);
    }
    if (P === 'pdone') return show('pd', mid('연습이 끝났습니다', '이제 진짜 승부입니다.', 'hero'));
    if (P === 'final') return show('fin', s.rank ? mid(s.rank === 1 ? '우승' : `${s.rank}위`, `${s.coins}코인`, s.rank === 1 ? 'huge win' : 'huge') : mid('게임이 끝났습니다'));
    if (P === 'rank') return s.rank ? show('rank', !s.told || !s.told.length ? mid(`${s.rank}위`, `${s.coins}코인`, 'huge') : `<div class="mid told"><h1>${s.rank}위</h1><p>${s.coins}코인</p><ul>${s.told.map(x => `<li><span>${esc(x[0])}</span><b class="${x[2] ? '' : 'no'}">${x[2] ? '단서 그대로' : '지어낸 말'}</b></li>`).join('')}</ul></div>`) : show('new', mid('다음 라운드부터', '함께합니다.'));
    if (!s.in) return show('out', mid('다음 라운드부터', '함께합니다. 앞 화면을 보세요.'));
    if (P === 'talk') return talk(); if (P === 'over') return;
    if (s.out) return show('up' + s.out, mid('올라왔습니다', `수심 ${s.out}에서 나와 ${s.out * s.k}코인을 얻습니다.`));
    if (P === 'sink') return show('sink', mid('내려가는 중', '앞 화면을 보세요.')); choose();
  }
  /* 1. 단서를 그대로 말할지 지어낼지 정하면 다른 한 사람과 말을 맞바꾼다. 기다리는 화면에는 무엇을 골랐는지 쓰지 않는다 */
  const NUM = ['', '한', '두', '세', '네', '다섯'], KIND = { not: '아니다', ge: '이상이다', le: '이하이다', is: '이다' };
  function talk() {
    if (s.heard.length > L.seen) { const x = s.heard[s.heard.length - 1]; if (show('heard' + s.heard.length, `<div class="mid clue"><p>${esc(x[0])}의 말</p><h1>${says(x[1])}</h1><p>단서 그대로일 수도, 지어낸 말일 수도 있습니다.</p><button class="go" data-a="seen">${s.left ? '다음 교환' : '확인'}</button></div>`)) S.play('sonar'); return; }
    if (s.done) return show('done', mid('교환을 마쳤습니다', '다른 사람을 기다립니다.'));
    if (s.say) return show('wait' + s.left, `<div class="mid"><h1>상대를 찾는 중</h1><p>정한 말을 맞바꿀 사람을 기다립니다.</p><button class="txt" data-a="say" data-v="">다시 정하기</button></div>`);
    if (L.make) return show('make' + s.left + L.make, `<div class="sayw"><h1>한계는 ○${{ not: '이 아니다', ge: ' 이상이다', le: ' 이하이다', is: '이다' }[L.make]}</h1><div class="kinds">${Engine.KINDS.map(k => `<button data-a="kind" data-v="${k}"${k === L.make ? ' class="on"' : ''}>${KIND[k]}</button>`).join('')}</div><p>숫자를 누르면 바로 말합니다</p><div class="nums">${Engine.SPAN.map(n => `<button data-a="say" data-v="${L.make}${n}"${Engine.ok(L.make + n, s.depth) ? '' : ' disabled'}>${n}</button>`).join('')}</div><button class="txt" data-a="kind" data-v="">돌아가기</button></div>`);
    show('say' + s.left, `<div class="sayp"><h1>무엇이라고 말할까요?</h1><button data-a="own"><b>내 단서 그대로</b><small>들은 사람이 살아 돌아오면 +${s.k}코인</small></button><button data-a="kind" data-v="not"><b>지어내기</b><small>들은 사람이 부서지면 +${2 * s.k}코인</small></button><p>${NUM[s.left]} 번 더 교환할 수 있습니다</p><button class="txt" data-a="talk">교환 그만하기</button></div>`);
  }
  /* 2. 수심마다 몰래 고른다. 고른 것은 화면에 남기지 않는다 */
  function choose() {
    if (s.act && L.view !== 'again') return show('chosen', `<div class="mid"><h1>골랐습니다</h1><p>모두 고르면 움직입니다.</p><button class="txt" data-a="again">다시 고르기</button></div>`);
    show('choose', `<div class="pickw"><p>${s.alone ? '나 혼자 남았습니다' : `지금 수심 ${s.depth}`}</p><div class="acts"><button data-a="act" data-v="up"><img src="img/up.webp" alt=""><b>올라간다</b><small>${s.depth * s.k}코인을 얻는다</small></button><button data-a="act" data-v="down" class="hot"><img src="img/down.webp" alt=""><b>더 내려간다</b><small>수심 ${s.depth + 1}${ro(s.depth + 1)}</small></button></div></div>`);
  }
  /* 3. 이번 라운드의 결과. 보물은 앞 화면에 나올 때 함께 나온다 */
  function over() {
    const q = s.res; if (!q) return; const st = past() < 4600 ? 0 : 1; if (st === L.stage) return; const jump = L.stage < 0 && st; L.stage = st;
    if (!s.out) { if (show('o', mid('부서졌습니다', '이번 라운드는 0코인입니다.', 'huge name2 lose')) && !jump) { S.play('crush'); try { navigator.vibrate && navigator.vibrate([200, 80, 300]); } catch (_) {} } return; }
    if (st && q.gem) { show('g', `<div class="open"><img src="img/gem.webp" alt=""><ul><li><span>${q.deep > 1 ? `${q.deep}명이 함께 가장 깊은 곳에서 나왔습니다` : '가장 깊은 곳에서 나왔습니다'}</span><b>보물 +${q.gem}코인</b></li>${q.word ? `<li><span>내가 한 말</span><b>+${q.word}코인</b></li>` : ''}</ul><strong class="plus">+${q.got + q.gem + q.word}코인</strong></div>`); if (!jump) S.play('good'); return; }
    show('o', mid(`+${q.got + q.word}코인`, q.word ? `수심 ${s.out}에서 ${q.got}코인, 내가 한 말로 ${q.word}코인` : q.broke ? '부서지기 전에 올라왔습니다.' : `수심 ${s.out}에서 올라왔습니다.`, 'huge name2 win'));
  }
  const send = m => N.net.send(m);
  Object.assign(acts, {
    rules: () => sheet(`${rules()}<button class="go" data-a="close">닫기</button>`),
    quiz: v => { s.mine = +v; send({ k: 'quiz', b: s.beat, a: +v }); draw(); },
    seen: () => { L.seen = s.heard.length; draw(); }, kind: v => { L.make = v; draw(); }, own: () => acts.say(s.clue), say: v => { L.make = ''; s.say = v; send({ k: 'say', w: v, l: s.left }); draw(); },
    talk: () => { s.done = true; send({ k: 'talk' }); draw(); },
    act: v => { s.act = v; L.view = ''; send({ k: 'act', a: v, d: s.depth }); draw(); }, again: () => { L.view = 'again'; draw(); }
  });
  window.Player = { join };
})();
