/* 학생 화면: 지금 할 일 하나만 보여 준다. 짝의 선택은 공개된 뒤에만 받는다. */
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
    const k = s.phase + s.round + s.prac + (s.beat || ''); if (k !== L.key) { L.key = k; L.view = ''; L.stage = -1; L.y = 0; sheet(''); if (['pick', 'talk', 'choose'].includes(s.phase)) { S.play('beat'); try { navigator.vibrate && navigator.vibrate(40); } catch (_) {} } }
    draw(); clearInterval(timer); timer = setInterval(tick, 150); tick();
  }
  const past = () => s.paused ? (L.past = L.past || Date.now() - L.at) : Date.now() - L.at;
  function tick() { if (!s) return; if (!s.paused) L.past = 0; if (s.phase === 'reveal' && s.in) reveal(); const t = $('#ph time'); if (t) { const x = Math.ceil((L.end - Date.now()) / 1000); t.textContent = L.left && !s.paused && ['pick', 'talk', 'choose'].includes(s.phase) && x <= 10 && x > 0 ? x : ''; } }
  const show = (key, h) => { const m = $('#pm'); if (!m || L.view2 === L.key + key) return false; L.view2 = L.key + key; m.className = ''; void m.offsetWidth; m.className = 'in'; m._h = h; m.innerHTML = h; return true; };
  const mid = (h, p, c) => `<div class="mid ${c || ''}"><h1>${h}</h1>${p ? `<p>${p}</p>` : ''}</div>`;
  const loot = () => s.steals ? `${s.steals}번 빼돌려 얻은 코인 ${s.loot}` : '', cnt = () => Engine.count(s.limit);
  const mates = () => s.mates.length ? s.mates.map(esc).join(', ') : '짝이 나갔습니다';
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
    if (P === 'final') return show('fin', s.rank ? mid(s.rank === 1 ? '우승' : `${s.rank}위`, s.lost && s.ok ? `${cnt()} 이상 빼돌려 ${s.lost}코인을 두고 나왔습니다. ${s.coins}코인이 남았습니다.` : s.lost ? `문이 열리지 않아 ${s.lost}코인을 잃고 ${s.coins}코인이 남았습니다.` : `${s.coins}코인`, s.rank === 1 ? 'huge win' : 'huge') : mid('게임이 끝났습니다'));
    if (P === 'rank') return s.rank ? show('rank', `<div class="mid huge"><h1>${s.rank}위</h1><p>${s.coins}코인</p>${s.steals ? `<p>${loot()}</p>` : ''}</div>`) : show('new', mid('다음 라운드부터', '함께합니다.'));
    if (!s.in) return show('out', mid('다음 라운드부터', '함께합니다. 앞 화면을 보세요.'));
    if (P === 'pick') return pick(); if (P === 'talk') return talk(); if (P === 'choose') return choose();
  }
  /* 1. 짝을 고른다. 이미 짝이 정해진 사람이 누구인지는 보여 주지 않는다 */
  function pick() {
    if (s.both && L.view !== 'list') return show('both' + s.to, `<div class="mid huge name2"><p>서로 골랐습니다</p><h1>${esc(s.toName)}</h1><button class="txt" data-a="list">다른 사람 고르기</button></div>`);
    if (s.any && L.view !== 'list') return show('any', `<div class="mid"><h1>누구든 좋습니다</h1><p>시간이 끝나면 짝이 정해집니다.</p><button class="txt" data-a="list">직접 고르기</button></div>`);
    const o = $('.names'); if (o) L.y = o.scrollTop;
    const h = `<div class="pickw"><h1>누구와 짝이 될까요?</h1><p>${s.toName ? `${esc(s.toName)}도 나를 고르면 짝이 됩니다` : s.rec != null ? `내가 빼돌린 횟수는 ${s.rec}번으로 보입니다` : '먼저 이야기하고, 서로를 고르세요'}</p><div class="names">${s.who.map(w => `<button data-a="who" data-v="${w.id}"${w.id === s.to ? ' class="on" aria-pressed="true"' : ''}><span>${esc(w.name)}</span>${w.rec >= 0 ? `<small>빼돌림 ${w.rec}번</small>` : ''}</button>`).join('')}</div><button class="txt" data-a="any">누구든 좋습니다</button></div>`;
    if (!show('list', h)) put('#pm', h); const e = $('.names'); if (e) e.scrollTop = L.y;
  }
  /* 2. 이야기한다 */
  function talk() {
    show('talk' + s.talk + s.mates.join(), `<div class="mid huge name2"><p>짝이 정해졌습니다</p><h1${s.mates.length > 1 ? ' class="long"' : ''}>${mates()}</h1><dl><div><dt>상자 속 코인</dt><dd>${s.box}</dd></div><div><dt>함께 돌리면 한 사람에</dt><dd>${s.share}</dd></div></dl>${s.talk ? '<p>다른 조를 기다립니다.</p>' : '<button class="go" data-a="talk">이야기를 마쳤습니다</button>'}</div>`);
  }
  /* 3. 몰래 고른다. 고른 것은 화면에 남기지 않는다 */
  function choose() {
    if (s.act && L.view !== 'again') return show('chosen', `<div class="mid"><h1>골랐습니다</h1><p>짝에게 화면을 보여 주지 마세요.</p><button class="txt" data-a="again">다시 고르기</button></div>`);
    show('choose', `<div class="acts"><button data-a="act" data-v="turn"><img src="img/ktrue.webp" alt=""><b>함께 돌린다</b><small>모두 돌리면 ${s.share}코인씩</small></button><button data-a="act" data-v="take" class="hot"><img src="img/kfalse.webp" alt=""><b>빼돌린다</b><small>나만 빼돌리면 ${s.box}코인</small>${!s.prac && s.steals >= s.limit - 1 ? `<small>${cnt()}째부터는 문이 열려도 절반을 잃습니다</small>` : ''}</button></div>`);
  }
  /* 4. 짝의 선택이 열린다 */
  function reveal() {
    const q = s.res; if (!q) return show('nores', mid('앞 화면을 보세요')); const p = past(), st = p < 2200 ? 0 : p < 4000 ? 1 : 2; if (st === L.stage) return; const jump = L.stage < 0 && st > 0; L.stage = st;
    if (st === 0) { show('r0', `<div class="mid huge name2"><p>짝의 선택</p><h1${s.mates.length > 1 ? ' class="long"' : ''}>${mates()}</h1></div>`); return S.play('key'); }
    const th = q.mates.filter(m => m.act === 'take').length + (q.act === 'take' ? 1 : 0), img = q.alone || !th ? 'both' : th === 1 ? 'take' : 'lost';
    if (show('r1', `<div class="open"><img src="img/${img}.webp" alt=""><ul>${q.alone ? '<li><span>짝이 나가서 몫을 그대로 받습니다</span></li>' : q.mates.map(m => `<li class="${m.act}"><span>${esc(m.name)}</span><b>${m.act === 'take' ? '빼돌렸습니다' : '함께 돌렸습니다'}</b></li>`).join('')}</ul><strong hidden></strong></div>`) && !jump) S.play(img === 'both' ? 'good' : img === 'take' ? 'bad' : 'ice');
    if (st === 2) { const e = $('.open strong'); if (e) { e.hidden = false; e.textContent = q.got ? `+${q.got}코인` : '0코인'; e.className = q.got ? 'plus' : ''; } }
  }
  const send = m => N.net.send(m);
  Object.assign(acts, {
    rules: () => sheet(`${rules(s && s.limit && cnt())}<button class="go" data-a="close">닫기</button>`),
    quiz: v => { s.mine = +v; send({ k: 'quiz', b: s.beat, a: +v }); draw(); },
    who: v => { const w = s.who.find(x => x.id === v); if (!w) return; s.to = v; s.toName = w.name; s.any = false; s.both = false; L.view = ''; send({ k: 'pick', to: v }); draw(); },
    any: () => { s.to = null; s.toName = ''; s.any = true; s.both = false; L.view = ''; send({ k: 'pick', to: null }); draw(); }, list: () => { L.view = 'list'; draw(); },
    talk: () => { s.talk = true; send({ k: 'talk' }); draw(); },
    act: v => { s.act = v; L.view = ''; send({ k: 'act', a: v }); draw(); }, again: () => { L.view = 'again'; draw(); }
  });
  window.Player = { join };
})();
