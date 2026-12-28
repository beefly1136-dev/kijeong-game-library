/* 학생 화면: 지금 할 일 하나만 보여 준다. 다른 사람은 몇 명인지로만 나온다. */
(function () {
  'use strict';
  const { $, esc, LS, SS, toast, sheet, acts, put, rules } = App, S = Sound;
  const N = { net: null, room: '', name: '', tries: 0, last: 0, dead: false, busy: false, wait: 0 }, L = { key: '', view: '', at: 0 };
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
    const k = s.phase + s.round + s.prac + (s.beat || ''); if (k !== L.key) { L.key = k; L.view = ''; L.stage = -1; sheet(''); if (['talk', 'pick'].includes(s.phase)) { S.play('beat'); try { navigator.vibrate && navigator.vibrate(40); } catch (_) {} } }
    draw(); clearInterval(timer); timer = setInterval(tick, 150); tick();
  }
  const past = () => s.paused ? (L.past = L.past || Date.now() - L.at) : Date.now() - L.at;
  function tick() { if (!s) return; if (!s.paused) L.past = 0; if (s.phase === 'cross' && s.in) cross(); const t = $('#ph time'); if (t) { const x = Math.ceil((L.end - Date.now()) / 1000); t.textContent = L.left && !s.paused && ['talk', 'pick'].includes(s.phase) && x <= 10 && x > 0 ? x : ''; } }
  const show = (key, h) => { const m = $('#pm'); if (!m || L.view2 === L.key + key) return false; L.view2 = L.key + key; m.className = ''; void m.offsetWidth; m.className = 'in'; m._h = h; m.innerHTML = h; return true; };
  const mid = (h, p, c) => `<div class="mid ${c || ''}"><h1>${h}</h1>${p ? `<p>${p}</p>` : ''}</div>`;
  function draw() {
    const P = s.phase;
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
    if (P === 'rank') return s.rank ? show('rank', mid(`${s.rank}위`, `${s.coins}코인`, 'huge')) : show('new', mid('다음 라운드부터', '함께합니다.'));
    if (!s.in) return show('out', mid('다음 라운드부터', '함께합니다. 앞 화면을 보세요.'));
    if (P === 'talk') return talk(); if (P === 'pick') return pick();
  }
  /* 다리 단추: 말한 사람 수, 버티는 인원, 걸린 코인 */
  const spans = (act, on) => `<div class="spans">${s.bs.map(b => { const off = b.cut || b.bar; return `<button data-a="${act}" data-v="${b.k}" class="${b.k}${b.k === on ? ' on' : ''}"${b.k === on ? ' aria-pressed="true"' : ''}${off ? ' disabled' : ''}><b>${b.name}</b><strong>${b.cut ? '' : `${b.pot}코인`}</strong><span>${b.cut ? '끊어졌습니다' : b.bar ? '지난번에 건넌 다리' : `<em${b.said > b.cap ? ' class="hot"' : ''}>${b.said}</em> / ${b.cap}명`}</span><small>${off ? '' : act === 'go' && b.k === s.say ? '내가 말한 다리' : `꽉 차면 ${Math.floor(b.pot / b.cap)}씩`}</small></button>`; }).join('')}</div>`;
  /* 1. 어느 다리로 갈지 말한다. 시간이 끝날 때까지 바꿀 수 있다 */
  function talk() {
    const h = `<div class="pickw"><h1>어디로 간다고 말할까요?</h1><p>${s.say ? '시간이 끝날 때까지 바꿀 수 있습니다.' : '먼저 이야기하고, 다리를 고르세요.'}</p>${spans('say', s.say)}</div>`; if (!show('talk', h)) put('#pm', h);
  }
  /* 2. 몰래 고른다. 고른 것은 화면에 남기지 않는다 */
  function pick() {
    if (s.go && L.view !== 'again') return show('chosen', `<div class="mid"><h1>골랐습니다</h1><p>화면을 보여 주지 마세요.</p><button class="txt" data-a="again">다시 고르기</button></div>`);
    show('pick', `<div class="pickw"><h1>실제로 건널 다리</h1><p>화면을 가리고 고르세요. 아무도 모릅니다.</p>${spans('go', '')}</div>`);
  }
  /* 3. 앞 화면에서 내 다리의 결과가 나오는 순간에 함께 보여 준다 */
  function cross() {
    const q = s.res, p = past(), st = p < q.at ? 0 : q.plus && p >= q.end ? 2 : 1; if (st === L.stage) return; const jump = L.stage < 0 && st > 0; L.stage = st;
    if (st === 0) return show('c0', mid('건너는 중입니다', '앞 화면을 보세요.', 'hero'));
    if (show('c1', `<div class="mid huge fate${q.ok ? '' : ' fell'}"><img src="img/b_${q.k}.webp" alt=""><p>${q.name}</p><h1>${q.ok ? `+${q.each}` : '0'}</h1><p>${q.ok ? '버텼습니다' : '무너졌습니다'}</p><p class="plus" hidden></p></div>`) && !jump) { S.play(q.ok ? 'good' : 'crash'); try { navigator.vibrate && navigator.vibrate(q.ok ? 40 : [90, 60, 160]); } catch (_) {} }
    if (st === 2) { const e = $('.plus'); if (e) { e.hidden = false; e.textContent = `약속을 지켜 +${q.plus}`; } }
  }
  const send = m => N.net.send(m);
  Object.assign(acts, {
    rules: () => sheet(`${rules(s ? s.bonus : 8)}<button class="go" data-a="close">닫기</button>`),
    quiz: v => { s.mine = +v; send({ k: 'quiz', b: s.beat, a: +v }); draw(); },
    say: v => { const o = s.bs.find(b => b.k === s.say), n = s.bs.find(b => b.k === v); if (!n || s.say === v) return; if (o) o.said--; n.said++; s.say = v; send({ k: 'say', b: v }); draw(); },
    go: v => { s.go = v; L.view = ''; send({ k: 'go', b: v }); draw(); }, again: () => { L.view = 'again'; draw(); }
  });
  window.Player = { join };
})();
