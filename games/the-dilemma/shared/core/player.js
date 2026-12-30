/* 학생 화면의 뼈대: 지금 할 일 하나만 보여 준다. 단계별 화면은 games/이름/game.js가 그린다. */
(function () {
  'use strict';
  const { $, esc, sg, LS, SS, sheet, acts, put, rules } = App, S = Sound, UN = GAME.unit || '코인', N = { net: null, tries: 0, last: 0, dead: false, busy: false, wait: 0 }, L = { key: '', at: 0, v: {} }; let s = null, local = false, timer = 0, tok = '';
  async function join(room, name, isLocal) {
    local = !!isLocal; N.room = room; N.name = name; N.dead = false; tok = (!local && SS.get('tok')) || Math.random().toString(36).slice(2) + Date.now().toString(36); if (!local) SS.set('tok', tok);
    document.body.className = 'is-player'; $('#app').innerHTML = '<div class="ph"><header id="ph"></header><main id="pm"><div class="mid"><p>들어가는 중입니다</p></div></main></div>'; await dial();
  }
  const hello = () => N.net.send({ k: 'join', name: N.name, tok }), send = m => N.net && N.net.send(m);
  async function dial() { if (N.busy || N.dead) return; N.busy = true; if (N.net) N.net.dispose(); const n = N.net = Net.client(local); n.onMessage(got); n.onClose(again); try { await n.connect(N.room); N.tries = 0; N.last = Date.now(); hello(); link(''); N.busy = false; } catch (e) { N.busy = false; N.tries++; again(); } }
  function again() { if (N.dead || N.wait) return; if (!window.HUB) link('다시 연결하는 중입니다');   /* 로비 안에서는 연결도 안내도 로비가 맡는다 */
    N.wait = setTimeout(() => { N.wait = 0; dial(); }, Math.min(6000, 1000 + N.tries * 1000)); }
  function link(t) { let e = $('#link'); if (!e) { e = document.createElement('div'); e.id = 'link'; document.body.append(e); } e.textContent = t; e.hidden = !t; }
  setInterval(() => { if (!N.net || N.dead || local) return; if (N.net.connected()) { N.pi = (N.pi || 0) + 1; if (!window.HUB || N.pi % 4 === 0) send({ k: 'pi' }); if (!window.HUB && N.last && Date.now() - N.last > 24000) { N.last = 0; N.net.dispose(); again(); } } }, 4000);
  addEventListener('pagehide', () => { if (N.net && !N.dead && !local) send({ k: 'bye' }); }); addEventListener('pageshow', e => { if (e.persisted && N.net && N.net.connected()) hello(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && N.net && !N.dead && !N.busy && !N.net.connected()) { clearTimeout(N.wait); N.wait = 0; dial(); } });
  function got(m) {
    N.last = Date.now(); if (m.k === 'who') return hello(); if (m.k === 'no') { N.dead = true; N.net.dispose(); link(''); s = null; clearInterval(timer); return Main.home(m.r); }
    if (m.k !== 'st') return; s = m.s; L.at = Date.now() - (m.past || 0); L.end = Date.now() + (m.left || 0); L.left = m.left; L.past = 0;
    const k = s.phase + s.round + s.prac + (s.beat == null ? '' : s.beat); if (k !== L.key) { const f = L.key; L.key = k; L.v = {}; L.fx = new Set(); sheet(''); if (f && Engine.FLOW.includes(s.phase) && Engine.DEFAULTS.times[s.phase]) { S.play('beat'); try { navigator.vibrate && navigator.vibrate(40); } catch (_) {} } }
    draw(); clearInterval(timer); timer = setInterval(tick, 150); tick();
  }
  const past = () => s.paused ? (L.past = L.past || Date.now() - L.at) : Date.now() - L.at, timed = () => !!Engine.DEFAULTS.times[s.phase];
  function tick() { if (!s) return; if (!s.paused) L.past = 0; if (Engine.FLOW.includes(s.phase) && s.in && !s.rest && !timed()) GAME.stu[s.phase](s, U, past()); const t = $('#ph time'); if (t) { const x = Math.ceil((L.end - Date.now()) / 1000); t.textContent = L.left && !s.paused && timed() && x <= 10 && x > 0 ? x : ''; } }
  const show = (key, h) => { const m = $('#pm'); if (!m || L.view === L.key + key) return false; L.view = L.key + key; m.className = ''; void m.offsetWidth; m.className = 'in'; m._h = null; m.innerHTML = h; return true; };
  const mid = (h, p, c) => `<div class="mid ${c || ''}"><h1>${h}</h1>${p ? `<p>${p}</p>` : ''}</div>`, once = (k, f) => { if (!L.fx.has(k)) { L.fx.add(k); f(); } };
  const U = { $, esc, sg, S, L, put, sheet, show, mid, once, send, redraw: () => draw(), s: () => s };
  const C = { v: null, p: 0, d: 0, n: 0 };
  function draw() {
    const P = s.phase, flow = Engine.FLOW.includes(P), hide = ['lobby', 'brief', 'pdone'].includes(P) || s.coins == null || (flow && s.in && !timed());
    if (!hide) { if (C.v != null && C.v !== s.coins && C.p === s.prac) { C.d = s.coins - C.v; C.n++; } C.v = s.coins; C.p = s.prac; }   /* 코인이 바뀌면 바뀐 만큼이 그 옆에 떠오른다 */
    put('#ph', `<span>${esc(s.name)}${s.prac && flow ? ', 연습' : ''}</span><time></time>${hide ? '' : `<b class="coins"><strong>${s.coins}</strong>${UN}${C.n ? `<u class="${C.d > 0 ? 'up' : 'dn'} k${C.n % 2}">${sg(C.d)}</u>` : ''}</b>`}<button data-a="full">전체 화면</button><button data-a="rules">규칙</button>`);
    if (s.rest) return show('rest', mid('쉬는 중', '선생님이 부르면 다시 들어갑니다.')); if (P === 'lobby') return show('lobby', mid('들어왔습니다', '앞 화면을 보세요.', 'hero'));
    if (P === 'brief') { if (!s.ask) return show('look', mid('앞 화면을 보세요', '', 'hero')); if (s.mine != null) return show('ans', mid('골랐습니다', '답은 앞 화면에 나옵니다.')); return show('ask', `<div class="q"><h1>어떻게 될까요?</h1>${s.ask.map((a, i) => `<button class="big" data-a="quiz" data-v="${i}">${a}</button>`).join('')}</div>`); }
    if (P === 'pdone') return show('pd', mid('연습이 끝났습니다', '이제 진짜 승부입니다.', 'hero'));
    if (P === 'final') return s.wait ? show('fw', mid('앞 화면을 보세요', '', 'hero')) : show('fin', s.rank ? `<div class="mid huge res"><h1 class="${s.rank === 1 ? 'hi' : ''}">${s.rank === 1 ? '우승' : `${s.rank}위`}</h1><p>${s.coins}${UN}</p>${s.end ? list(s.end) : ''}</div>` : mid('게임이 끝났습니다'));
    if (P === 'rank') return s.rank ? show('rank', mid(`${s.rank}위`, s.rank === 1 ? '지금 선두입니다' : `바로 위 순위와 ${s.gap}${UN} 차이`, 'huge')) : show('new', mid('다음 라운드부터', '함께합니다.'));
    if (!s.in) return s.out ? show('out' + s.out[0], mid(s.out[0], s.out[1])) : show('out', mid('다음 라운드부터', '함께합니다. 앞 화면을 보세요.')); if (timed()) GAME.stu[P](s, U, past());
  }
  const list = a => `<ul>${a.map(x => `<li><span>${x[0]}</span><b>${x[1]}</b></li>`).join('')}</ul>`; U.list = list;
  Object.assign(acts, { rules: () => sheet(`${rules()}<button class="go" data-a="close">닫기</button>`), quiz: v => { s.mine = +v; send({ k: 'quiz', b: s.beat, a: +v }); draw(); } }); if (GAME.acts) Object.assign(acts, GAME.acts(U));
  window.Player = { join, U };
})();
