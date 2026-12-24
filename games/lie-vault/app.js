/* 거짓말 금고 — 화면과 연결
   ?teacher : 선생님(방장) / ?room=1234&stage : TV / ?room=1234 : 학생
   선생님 브라우저만 전체 상태를 가지고, 학생에게는 자기 카드와 단서만 보낸다. */
(function () {
  'use strict';
  const E = LVEngine, SC = LVScenes, SND = LVSound, C = SC.COLORS;
  const $ = s => document.querySelector(s);
  /* window.LV는 한 화면 미리보기(tools/lie-vault-preview)에서만 있다 */
  const params = window.LV ? LV.params : new URLSearchParams(location.search);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const sg = v => v < 0 ? '−' + -v : '+' + v;
  const store = (S) => ({ get(k) { try { return JSON.parse(S.getItem('kjlv.' + k)); } catch (_) { return null; } }, set(k, v) { try { S.setItem('kjlv.' + k, JSON.stringify(v)); } catch (_) {} }, del(k) { try { S.removeItem('kjlv.' + k); } catch (_) {} } });
  const LS = store(window.LV ? LV.ls : localStorage), SS = store(window.LV ? LV.ss : sessionStorage);
  const PH = { lobby: '입장', tut: '게임 안내', pdone: '연습 끝', seat: '내 방으로 이동', talk: '작전과 대화', claim: '선언 고르기', bet: '설득하고 코인 걸기', reveal: '금고 공개', rank: '지금까지의 순위', final: '최종 결과' };
  const AW = { liar: ['최고의 거짓말쟁이', v => `안 들킨 거짓말 ${v}번`], eye: ['명탐정', v => `맞힌 걸기 ${v}번`], poker: ['포커페이스', v => `진실인데 의심받기 ${v}번`], climb: ['역전왕', v => `${v}계단 상승`] };
  const roomName = n => n < 16 ? E.ROOMS[n] : E.ROOMS[n % 16] + ' ' + (Math.floor(n / 16) + 1);
  const color = n => C[((n % 16) + 16) % 16];
  const base = () => { const u = new URL(location.href); u.search = ''; u.hash = ''; return u.href; };
  const keep = params.has('demo') ? '&demo' : params.get('peerhost') ? '&peerhost=' + encodeURIComponent(params.get('peerhost')) : '';
  const stuLink = room => `${base()}?room=${room}${keep}`;
  function toast(t) { const e = $('#toast'); e.textContent = t; e.className = 'on'; clearTimeout(toast.t); toast.t = setTimeout(() => { e.className = ''; }, 3200); }
  /* 바뀐 부분만 다시 그린다 */
  function put(sel, html) { const e = $(sel); if (e && e._h !== html) { e._h = html; e.innerHTML = html; return true; } return false; }
  const acts = {};
  document.addEventListener('click', ev => {
    const b = ev.target.closest('[data-a]'); if (!b || b.disabled) return;
    const f = acts[b.dataset.a]; if (f) { SND.play('click'); f(b.dataset.v, b, ev); }
  });
  function modal(html) { const m = $('#modal'); m.hidden = !html; m.innerHTML = html ? `<div class="mbox">${html}</div>` : ''; }
  acts.close = () => modal('');
  $('#modal').addEventListener('click', e => { if (e.target.id === 'modal') modal(''); });
  addEventListener('keydown', e => { if (e.key === 'Escape') modal(''); });

  /* 남은 시간: 상태와 함께 받은 left(ms)로 각자 계산 */
  const T = { end: 0, left: 0, paused: false, sec: -1 };
  function setTimer(s) { T.paused = s.paused; T.left = s.left; T.end = s.left > 0 && !s.paused ? Date.now() + s.left : 0; T.sec = -1; tick(); }
  function tick() {
    const ms = T.paused ? T.left : T.end ? Math.max(0, T.end - Date.now()) : 0, sec = Math.ceil(ms / 1000), run = T.end || (T.paused && T.left);
    document.querySelectorAll('.tm').forEach(e => { const t = run ? `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}` : ''; if (e.textContent !== t) e.textContent = t; e.classList.toggle('hot', !!T.end && sec <= 5); e.classList.toggle('pz', T.paused); });
    if (T.end && sec !== T.sec) { T.sec = sec; if (sec > 0 && sec <= 5 && document.body.dataset.r === 'stage') SND.play('tick'); }
  }
  setInterval(tick, 200);

  /* ==================== 첫 화면 ==================== */
  function landing(msg) {
    document.body.dataset.r = 'home';
    const room = (params.get('room') || '').replace(/\D/g, '').slice(0, 4), sv = LS.get('host'), fresh = sv && Date.now() - sv.at < 12 * 3600e3;
    $('#app').innerHTML = `<main class="home"><div class="hero">${[4, 9, 7].map((n, i) => SC.vault({ n, c: C[[0, 2, 1][i]], cls: i === 1 ? 'open' : '', d: .6 })).join('')}</div>
      <h1>거짓말 금고</h1><p class="lead">비밀 카드를 받고, 속이고, 서로의 말에 코인을 거는 반 전체 개인전</p>
      <form id="join"><label>방 번호<input id="iR" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="4자리" value="${room}"></label>
      <label>이름<input id="iN" maxlength="8" autocomplete="off" placeholder="8글자까지" value="${esc(params.has('new') ? '' : LS.get('name') || '')}"></label>
      <button class="btn gold" id="go">입장하기</button><p class="err" id="err">${esc(msg || '')}</p></form>
      ${room ? '' : `<div class="tch"><b>선생님</b>${fresh ? `<button class="btn" data-a="resume">방 ${sv.room} 이어서 열기</button>` : ''}<button class="btn line" data-a="host">새 방 만들기</button></div>`}</main>`;
    $('#join').onsubmit = e => { e.preventDefault(); const r = $('#iR').value.trim(), n = $('#iN').value.trim().replace(/\s+/g, ' ').slice(0, 8); if (!/^\d{4}$/.test(r)) return $('#err').textContent = '방 번호 4자리를 입력하세요.'; if (!n) return $('#err').textContent = '이름을 입력하세요.'; joinRoom(r, n); };
  }
  acts.host = () => openHost(null);
  acts.resume = () => openHost(LS.get('host'));

  /* ==================== 선생님(방장) ==================== */
  const H = { G: null, room: '', net: null, conns: new Map(), tok: {}, sent: new Map(), tk: 0, st: '', botAt: {} };
  async function openHost(sv) {
    $('#app').innerHTML = '<main class="wait"><div class="spin"></div><p>방을 여는 중이에요</p></main>';
    let err = '';
    for (let i = 0; i < 6; i++) {
      const room = sv ? sv.room : String(1000 + Math.floor(Math.random() * 9000)), net = LVNet.host();
      net.onMessage(onMsg); net.onLeave(k => { const c = H.conns.get(k); H.conns.delete(k); H.sent.delete(k); if (c && c.pid) offline(c.pid); push(); });
      net.onStatus(s => { H.st = s; renderHost(); });
      try { await net.open(room); H.net = net; H.room = room; break; } catch (e) { err = e; if (e !== 'unavailable-id') break; if (sv) await new Promise(r => setTimeout(r, 2500)); }
    }
    if (!H.net) { landing(err === 'unavailable-id' ? '같은 방이 다른 탭에 열려 있어요. 그 탭을 닫고 다시 시도하세요.' : '방을 열지 못했어요. 인터넷 연결을 확인하고 다시 시도하세요.'); return; }
    if (sv) { H.G = sv.G; H.tok = sv.tok || {}; for (const p of E.list(H.G)) p.on = p.bot; if (H.G.endAt) { H.G.left = Math.max(5000, H.G.endAt - sv.at); H.G.endAt = 0; H.G.paused = true; } }
    else H.G = E.create(LS.get('set') || {});
    SS.set('host', H.room); document.body.dataset.r = 'teacher';
    $('#app').innerHTML = `<div class="tw"><header id="tHead"></header><section id="tCtl"></section><section id="tRos"></section><section id="tSet"></section></div>`;
    startClock(); push();
    if (sv) toast('이어서 열었어요. 학생들이 다시 연결되면 [계속]을 누르세요.');
  }
  /* 탭이 가려져도 늦어지지 않게 Worker로 시간을 잰다 */
  function startClock() {
    try { const w = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),250)'], { type: 'text/javascript' }))); w.onmessage = beat; w.onerror = () => setInterval(beat, 250); } catch (_) { setInterval(beat, 250); }
    addEventListener('beforeunload', e => { save(true); if (H.G.phase !== 'lobby' && H.G.phase !== 'final') { e.preventDefault(); e.returnValue = ''; } });
  }
  let saveAt = 0;
  function save(now) { if (!H.G) return; if (!now && Date.now() - saveAt < 1500) { save.q = true; return; } save.q = false; saveAt = Date.now(); LS.set('host', { room: H.room, G: H.G, tok: H.tok, at: Date.now() }); }
  function offline(pid) { const p = H.G.players[pid]; if (p && ![...H.conns.values()].some(c => c.pid === pid)) p.on = false; }
  function beat() {
    const G = H.G, now = Date.now(); if (!G) return;
    for (const [k, c] of H.conns) if (now - c.last > 13000) { H.conns.delete(k); H.sent.delete(k); H.net.drop(k); if (c.pid) offline(c.pid); H.dirty = true; }
    if (!G.paused && (G.phase === 'claim' || G.phase === 'bet')) for (const id of E.inRound(G)) {
      const p = G.players[id], h = G.hand[id]; if (!p || !p.bot || !h) continue;
      const key = G.phase + G.round + G.practice + id; if (!H.botAt[key]) H.botAt[key] = now + 1500 + Math.random() * 9000;
      if (now < H.botAt[key]) continue;
      if (G.phase === 'claim' && !h.locked) { E.botClaim(G, id, Math.random); H.dirty = true; } else if (G.phase === 'bet' && !h.done) { E.botBets(G, id, Math.random); H.dirty = true; }
    }
    if (G.endAt && !G.paused) {
      const pr = E.progress(G);
      if (pr && pr.all && pr.done === pr.all && G.endAt - now > 2500) { G.endAt = now + 2000; H.tk++; H.dirty = true; }
      if (now >= G.endAt) step();
    }
    if (H.dirty) { H.dirty = false; push(); } else if (save.q) save();
  }
  function arm() {
    const G = H.G, s = G.set.times[G.phase]; G.paused = false; G.left = 0;
    G.endAt = s && (G.set.auto || !['reveal', 'rank'].includes(G.phase)) ? Date.now() + s * 1000 : 0; H.tk++;
  }
  function step() {
    const G = H.G, r = E.next(G); H.botAt = {};
    if (r === null) { G.paused = true; G.left = 0; G.endAt = 0; H.tk++; toast('참가자가 3명보다 적어요. 다시 연결되면 [다음]을 누르세요.'); push(); return; }
    arm(); push();
  }
  /* --- 받은 메시지 --- */
  function onMsg(k, m) {
    if (!m || typeof m !== 'object') return; const G = H.G; let c = H.conns.get(k); if (c) c.last = Date.now();
    if (m.k === 'pi') { H.net.send(k, c ? { k: 'po' } : { k: 'who' }); return; }
    if (m.k === 'bye') { H.conns.delete(k); H.sent.delete(k); if (c && c.pid) offline(c.pid); H.dirty = true; return; }
    if (m.k === 'stage') { H.conns.set(k, { stage: true, last: Date.now() }); push(); return; }
    if (m.k === 'join') {
      const name = String(m.name || '').replace(/[<>&"'`]/g, '').trim().slice(0, 8), tok = String(m.tok || '').slice(0, 40); if (!name || !tok) return;
      let id = H.tok[tok], p = id && G.players[id];
      if (!p) { p = E.list(G).find(x => x.name === name && !x.on && !x.bot); }    /* 다른 기기로 돌아온 학생 */
      if (!p) { if (E.list(G).length >= 60) { H.net.send(k, { k: 'no', r: '방이 가득 찼어요.' }); return; } p = E.addPlayer(G, name); }
      for (const t in H.tok) if (H.tok[t] === p.id && t !== tok) delete H.tok[t];
      H.tok[tok] = p.id; p.on = true;
      for (const [ok, oc] of H.conns) if (oc.pid === p.id && ok !== k) { H.net.send(ok, { k: 'no', r: '다른 화면에서 같은 이름으로 들어왔어요.' }); H.conns.delete(ok); H.sent.delete(ok); H.net.drop(ok); }
      H.conns.set(k, { pid: p.id, last: Date.now() }); H.sent.delete(k); push(); return;
    }
    if (!c || !c.pid || !G.players[c.pid]) return; const id = c.pid;
    if (m.k === 'claim') E.setClaim(G, id, m.n);
    else if (m.k === 'bets') E.setBets(G, id, m.b, m.done);
    else if (m.k === 'quiz' && G.phase === 'tut') { const q = G.quiz[id] || (G.quiz[id] = []); const i = m.i | 0; if (i >= 0 && i < 3 && q[i] == null) q[i] = m.a ? 1 : 0; }
    else if (m.k === 'ready') G.ready[id] = 1;
    else return;
    H.dirty = true;
  }
  /* --- 보여 줄 상태 만들기 --- */
  const nm = id => (H.G.players[id] || {}).name || '(나간 사람)';
  const inPlay = p => ['seat', 'talk', 'claim', 'bet', 'reveal'].includes(p);
  function common() {
    const G = H.G, pl = E.plan(G);
    return { phase: G.phase, round: G.round, rounds: G.set.rounds, prac: G.practice, last: !!G.cfg && G.cfg.mul > 1 && inPlay(G.phase), cfg: G.cfg && G.phase !== 'lobby' && G.phase !== 'tut' && G.phase !== 'pdone' ? G.cfg : pl.cfg, plan: { n: pl.n, sizes: pl.sizes, shuffle: G.set.shuffle }, tut: G.tut, note: G.note, tk: H.tk };
  }
  const left = () => { const G = H.G; return G.paused ? G.left : G.endAt ? Math.max(1, G.endAt - Date.now()) : 0; };
  function ranksFor(all) { const G = H.G; return (all ? G.ranks : G.ranks.filter(r => r.rank <= 10)).map(r => Object.assign({ name: nm(r.id) }, r)); }
  function rowsFor(ids) { const G = H.G; return ids.filter(i => G.res[i]).map(i => { const r = G.res[i]; return { id: i, name: nm(i), card: r.card, claim: r.claim, lie: r.lie, doubt: r.doubt, T: r.T, F: r.F, pay: r.pay, bet: r.bet, total: r.total }; }); }
  function playerView(id) {
    const G = H.G, p = G.players[id], s = common(), h = G.hand[id], t = G.tables.find(t => t.ids.includes(id));
    s.me = { id, name: p.name, coins: p.coins, rank: p.rank, rest: p.rest, refill: p.refill || 0 }; s.total = E.list(G).length;
    if (G.phase === 'tut') { s.quiz = G.quiz[id] || []; s.ready = !!G.ready[id]; }
    if (h && t) {
      s.rm = t.n; s.mates = t.ids.filter(x => x !== id).map(x => ({ id: x, name: nm(x), claim: G.phase === 'bet' ? G.hand[x].claim : 0 }));
      if (G.phase !== 'seat') s.hand = { card: h.card, clue: E.clueText(G, h.clue), claim: h.claim, locked: h.locked, bets: h.bets, done: h.done };
      if (G.phase === 'reveal' && G.res) { s.res = rowsFor(t.ids); s.myBets = (G.res[id] ? G.res[id].bets : []).map(b => Object.assign({ name: nm(b.id) }, b)); }
    }
    if (G.phase === 'rank' || G.phase === 'final') {
      s.ranks = ranksFor(G.set.rankAll); const i = G.ranks.findIndex(r => r.id === id), r = G.ranks[i];
      if (r) { let u = i - 1; while (u >= 0 && G.ranks[u].coins === r.coins) u--; s.mine = { rank: r.rank, prev: r.prev, d: r.d, up: u >= 0 ? { name: nm(G.ranks[u].id), gap: G.ranks[u].coins - r.coins } : null }; }
      if (G.phase === 'final') { s.st = p.st; s.aw = E.awards(G).filter(a => a.id === id).map(a => a.k); }
    }
    return s;
  }
  function stageView() {
    const G = H.G, s = common(), pr = E.progress(G); s.room = H.room;
    s.prog = pr ? [pr.done, pr.all] : null;
    if (G.phase === 'lobby') s.names = E.active(G).map(p => p.name);
    if (G.phase === 'tut') { const ids = E.active(G).filter(p => !p.bot).map(p => p.id); s.prog = G.tut.list[G.tut.i] === 7 ? [ids.filter(i => G.ready[i]).length, ids.length] : null; }
    if (['seat', 'talk', 'claim', 'bet', 'reveal'].includes(G.phase)) s.tables = G.tables.map(t => ({ n: t.n, ids: t.ids.map(i => ({ id: i, name: nm(i), claim: G.phase === 'bet' || G.phase === 'reveal' ? G.hand[i].claim : null, r: G.phase === 'reveal' && G.res && G.res[i] ? rowsFor([i])[0] : null })) }));
    if (G.phase === 'reveal') s.hi = G.hi.map(h => Object.assign({ name: nm(h.id) }, h));
    if (G.phase === 'rank' || G.phase === 'final') { s.ranks = ranksFor(G.set.rankAll); s.all = G.set.rankAll; s.total = G.ranks.length; }
    if (G.phase === 'final') s.aw = E.awards(G).map(a => Object.assign({ name: nm(a.id) }, a));
    return s;
  }
  function push() {
    const G = H.G; if (!G || !H.net) return; let stage = null;
    if (['lobby', 'tut', 'pdone'].includes(G.phase)) { const c = E.plan(G).cfg.start; for (const p of E.list(G)) p.coins = c; }   /* 시작 전 코인은 현재 인원에 맞춘다 */
    for (const [k, c] of H.conns) {
      if (c.pid && !G.players[c.pid]) { H.net.send(k, { k: 'no', r: '선생님이 방에서 내보냈어요.' }); H.conns.delete(k); H.sent.delete(k); H.net.drop(k); continue; }
      const s = c.stage ? (stage || (stage = stageView())) : playerView(c.pid), j = JSON.stringify(s);
      if (H.sent.get(k) === j) continue; H.sent.set(k, j); H.net.send(k, { k: 'st', s, left: left(), paused: G.paused });
    }
    renderHost(); save();
  }
  /* --- 선생님 화면 --- */
  function renderHost() {
    const G = H.G; if (!G || document.body.dataset.r !== 'teacher') return;
    setTimer({ left: left(), paused: G.paused });
    const pl = E.plan(G), stage = [...H.conns.values()].some(c => c.stage), ppl = E.list(G), pr = E.progress(G), ph = G.phase;
    put('#tHead', `<div class="logo">거짓말 금고</div><div class="code"><span>방 번호</span><b>${H.room}</b></div><button class="btn line sm" data-a="copy">학생 주소 복사</button><button class="btn ${stage ? 'line' : 'gold'} sm" data-a="openStage">${stage ? 'TV 화면 연결됨' : 'TV 화면 열기'}</button>${H.st === 'server' ? '<em class="bad">연결 서버와 다시 잇는 중</em>' : ''}`);
    let big = '', tip = '', b = [];
    const B = (a, t, c, v, dis) => `<button class="btn ${c || ''}" data-a="${a}"${v != null ? ` data-v="${v}"` : ''}${dis ? ' disabled' : ''}>${t}</button>`;
    const few = pl.n < E.MIN_PLAYERS;
    if (ph === 'lobby') { big = `${pl.n}명 입장`; tip = few ? '3명부터 시작할 수 있어요. 혼자 시험할 때는 아래에서 가상 학생을 넣으세요.' : `지금 시작하면 방 ${pl.sizes.length}개, 보석 카드 1~${pl.cfg.M}`; b = [B('tut', '게임 안내 시작 (8장면)', 'gold', 'full', few), B('tut', '빠른 안내 (3장면)', '', 'fast', few), B('prac', '연습 라운드', '', null, few), B('start', '바로 본게임', 'line', null, few)]; }
    else if (ph === 'tut') {
      const i = G.tut.list[G.tut.i], end = G.tut.i === G.tut.list.length - 1; big = `${G.tut.i + 1} / ${G.tut.list.length} · ${SC.NAMES[i]}`;
      if (i === 7) { const qs = SC.quiz(pl.cfg), w = qs.map((q, j) => { const a = Object.values(G.quiz).filter(x => x[j] != null); return a.length ? a.filter(x => x[j] !== q.a).length / a.length : 0; }), m = w.indexOf(Math.max(...w)), hum = E.active(G).filter(p => !p.bot); tip = `준비 완료 ${hum.filter(p => G.ready[p.id]).length} / ${hum.length}명` + (w[m] >= .3 ? ` · ${m + 1}번 문제를 ${Math.round(w[m] * 100)}%가 틀렸어요. ${qs[m].at + 1}장면을 다시 보여 주세요.` : ''); if (w[m] >= .3) b.push(B('scene', `${qs[m].at + 1}장면 다시 보기`, '', qs[m].at)); }
      else tip = 'TV 그림이 끝나면 학생들이 기기로 따라 해 볼 시간을 주고 넘어가세요.';
      b = [B('tprev', '이전', 'line', null, !G.tut.i), B('treplay', '다시 재생', '')].concat(b, end ? [B('prac', '연습 라운드 시작', 'gold'), B('start', '바로 본게임', 'line')] : [B('tnext', '다음 장면', 'gold'), B('prac', '안내 건너뛰기', 'line')]);
    } else if (ph === 'pdone') { big = '연습이 끝났어요'; tip = '연습 점수는 지웠어요. 질문을 받고 본게임을 시작하세요.'; b = [B('start', '본게임 시작', 'gold', null, few), B('prac', '연습 한 번 더', '', null, few)]; }
    else if (ph === 'final') { big = '게임 끝'; tip = 'TV에 시상식이 나오고 있어요. 같은 학생들로 다시 시작할 수 있어요.'; b = [B('again', '같은 학생으로 새 게임', 'gold')]; }
    else {
      big = `${G.practice ? '연습' : `${G.round} / ${G.set.rounds} 라운드`} · ${PH[ph]}`;
      tip = { seat: '학생 기기에 뜬 방으로 모이게 해 주세요.', talk: '카드와 단서를 보고 같은 방 친구들과 이야기해요. 선언을 미리 골라도 돼요.', claim: '기기로 선언 숫자나 침묵을 골라요.', bet: '선언이 공개됐어요. 한 명씩 돌아가며 설득하고 코인을 걸어요.', reveal: 'TV에서 금고가 열려요.', rank: G.round >= G.set.rounds ? '다음은 최종 결과예요.' : '다음 라운드로 이어져요.' }[ph];
      if (pr) tip += ` <b>${pr.done} / ${pr.all}명 완료</b>`;
      b = [B('next', '다음 단계', 'gold')]; if (G.endAt || G.paused) b.push(B('pause', G.paused ? '계속' : '일시정지', G.paused ? 'gold' : ''), B('more', '+30초', ''));
      if (!G.practice && G.round + 1 < G.set.rounds) b.push(B('nextR', '다음 라운드를 마지막으로', 'line')); if (!G.practice && G.round < G.set.rounds) b.push(B('lastR', '이번 라운드로 끝내기', 'line'));
    }
    put('#tCtl', `<div class="ph"><h2>${big}</h2><div class="tm"></div></div><p>${tip}</p><div class="bs">${b.join('')}</div>`); tick();
    if (!(document.activeElement && document.activeElement.matches('#tRos select'))) put('#tRos', `<h3>참가자 ${ppl.length}명<span>${ppl.filter(p => !p.on && !p.bot).length ? `연결 끊김 ${ppl.filter(p => !p.on && !p.bot).length}명` : '모두 연결됨'}</span></h3>
      <div class="bs">${B('bot', '가상 학생 +1', 'line sm', 1)}${B('bot', '+5', 'line sm', 5)}${ppl.some(p => p.bot) ? B('nobot', '가상 학생 빼기', 'line sm') : ''}</div>
      <ul>${ppl.map(p => { const wait = pr && pr.wait.includes(p.id); return `<li class="${p.rest ? 'rest' : p.on || p.bot ? '' : 'off'}"><i style="background:${p.table >= 0 ? color(p.table) : 'transparent'}"></i><b>${esc(p.name)}</b><span>${p.rest ? '쉬는 중' : p.bot ? '가상' : !p.on ? '끊김' : wait ? '고르는 중' : ''}</span>${!G.set.shuffle && G.tables.length ? `<select data-mv="${p.id}" aria-label="${esc(p.name)} 방 옮기기">${G.tables.map(t => `<option value="${t.n}"${t.n === p.table ? ' selected' : ''}>${roomName(t.n)}</option>`).join('')}</select>` : ''}<span class="cn">${p.coins}</span><button data-a="coin" data-v="${p.id}|-1" aria-label="${esc(p.name)} 코인 빼기">−</button><button data-a="coin" data-v="${p.id}|1" aria-label="${esc(p.name)} 코인 더하기">+</button><button class="tx" data-a="rest" data-v="${p.id}">${p.rest ? '참가' : '쉬기'}</button><button class="tx" data-a="kick" data-v="${p.id}">내보내기</button></li>`; }).join('') || '<li class="none">학생이 들어오면 여기에 이름이 떠요.</li>'}</ul>`);
    const S = G.set, st = (k, label, val, help) => `<div class="st"><span>${label}<small>${help || ''}</small></span><button data-a="set" data-v="${k}|-1" aria-label="${label} 줄이기">−</button><b>${val}</b><button data-a="set" data-v="${k}|1" aria-label="${label} 늘리기">+</button></div>`;
    const tg = (k, label, on, a, z) => `<div class="st"><span>${label}</span><div class="seg"><button class="${on ? 'on' : ''}" data-a="tog" data-v="${k}|1">${a}</button><button class="${on ? '' : 'on'}" data-a="tog" data-v="${k}|0">${z}</button></div></div>`;
    const lo = Math.min(...pl.sizes), hi = Math.max(...pl.sizes);
    put('#tSet', `<h3>인원 맞춤 설정${S.rooms || S.gems || S.start || S.cap ? '<button class="tx" data-a="autoAll">모두 자동으로</button>' : ''}</h3>
      <p class="now">${pl.n ? `지금 <b>${pl.n}명</b> → 방 <b>${pl.sizes.length}개</b>(${lo === hi ? lo : lo + '~' + hi}명), 보석 <b>1~${pl.cfg.M}</b>, 선언 <b>${pl.cfg.min}~${pl.cfg.M}</b>` : '학생이 들어오면 자동으로 계산해요.'}${ph !== 'lobby' && ph !== 'final' ? '<br>바꾼 값은 다음 라운드부터 적용돼요.' : ''}</p>
      ${st('size', '한 방 인원', S.rooms ? '방 수에 맞춤' : S.size + '명쯤', '이 인원에 가장 가깝게 나눠요')}${st('rooms', '방(모둠) 수', S.rooms ? S.rooms + '개' : `자동 (${pl.sizes.length})`, '한 방은 최소 3명')}${st('gems', '보석 최대 수', S.gems ? S.gems + '개' : `자동 (${pl.cfg.M})`, '점수도 함께 커지고 작아져요')}
      ${st('cap', '한 라운드에 걸 코인', S.cap ? S.cap + '개' : `자동 (${pl.cfg.cap})`)}${st('start', '시작 코인', S.start ? S.start + '개' : `자동 (${pl.cfg.start})`, '게임을 시작할 때 적용')}${st('rounds', '라운드 수', S.rounds, `본게임 약 ${Math.round(S.rounds * Object.values(S.times).reduce((a, b) => a + b, 0) / 60)}분`)}
      ${tg('shuffle', '방 배정', S.shuffle, '라운드마다 섞기', '자리 고정')}${tg('rankAll', '순위 공개', S.rankAll, '전체', '10위까지')}${tg('auto', '공개·순위 넘기기', S.auto, '자동', '직접')}
      <details${H.times ? ' open' : ''}><summary data-a="times">단계별 시간</summary>${Object.keys(E.TIMES).map(k => st('t.' + k, PH[k], S.times[k] + '초')).join('')}</details>`);
  }
  document.addEventListener('change', e => { const id = e.target.dataset && e.target.dataset.mv; if (id && H.G.players[id]) { H.G.players[id].table = +e.target.value; e.target.blur(); toast('다음 라운드부터 그 방으로 가요.'); push(); } });
  const go = f => (v, b) => { if (H.G) { f(v, b); push(); } };
  Object.assign(acts, {
    copy: () => { const u = stuLink(H.room); (navigator.clipboard ? navigator.clipboard.writeText(u) : Promise.reject()).then(() => toast('학생 주소를 복사했어요.'), () => modal(`<h3>학생 주소</h3><p class="url">${esc(u)}</p><button class="btn" data-a="close">닫기</button>`)); },
    openStage: () => window.open(stuLink(H.room) + '&stage', 'lvstage'),
    tut: go(v => { H.G.phase = 'tut'; H.G.tut = { list: v === 'fast' ? SC.FAST : SC.FULL, i: 0, rep: 0 }; H.G.quiz = {}; H.G.ready = {}; H.G.endAt = 0; H.tk++; }),
    tnext: go(() => { const t = H.G.tut; if (t && t.i < t.list.length - 1) { t.i++; t.rep = 0; } }), tprev: go(() => { const t = H.G.tut; if (t && t.i) { t.i--; t.rep = 0; } }), treplay: go(() => { if (H.G.tut) H.G.tut.rep++; }),
    scene: go(v => { const t = H.G.tut, i = t.list.indexOf(+v); if (i >= 0) { t.i = i; t.rep = 0; } }),
    prac: go(() => { const G = H.G; if (!['lobby', 'tut', 'pdone'].includes(G.phase)) return; E.resetScores(G); if (E.startRound(G, true)) arm(); else toast('3명부터 시작할 수 있어요.'); }),
    start: go(() => { const G = H.G; if (!['lobby', 'tut', 'pdone'].includes(G.phase)) return; E.resetScores(G); if (E.startRound(G, false)) arm(); else toast('3명부터 시작할 수 있어요.'); }),
    next: () => step(),
    pause: go(() => { const G = H.G; if (G.paused) { G.paused = false; if (G.left) G.endAt = Date.now() + G.left; else { step(); return; } G.left = 0; } else { G.left = Math.max(1000, G.endAt - Date.now()); G.endAt = 0; G.paused = true; } H.tk++; }),
    more: go(() => { const G = H.G; if (G.paused) G.left += 30000; else if (G.endAt) G.endAt += 30000; H.tk++; }),
    lastR: go(() => { H.G.set.rounds = Math.max(1, H.G.round); toast('이번 라운드가 끝나면 최종 결과로 가요.'); }),
    nextR: go(() => { H.G.set.rounds = H.G.round + 1; toast('다음 라운드가 마지막이에요. 점수가 2배가 돼요.'); }),
    again: go(() => { const G = H.G; if (G.phase !== 'final') return; for (const p of E.list(G)) if (!p.on && !p.bot) E.removePlayer(G, p.id); E.resetScores(G); G.phase = 'lobby'; G.tables = []; G.hand = {}; G.cfg = null; G.reseat = true; G.endAt = 0; E.list(G).forEach(p => { p.table = -1; }); if (G.set.rounds < 3) G.set.rounds = E.DEFAULTS.rounds; H.tk++; }),
    bot: go(v => { const N = ['가온', '나래', '다온', '라온', '마루', '바다', '새벽', '아라', '자람', '찬솔', '하늘', '해솔', '보람', '이든', '윤슬', '도담']; for (let i = 0; i < +v; i++) E.addPlayer(H.G, N[Math.floor(Math.random() * N.length)], true); }),
    nobot: go(() => { for (const p of E.list(H.G)) if (p.bot) E.removePlayer(H.G, p.id); }),
    coin: go(v => { const [id, d] = v.split('|'), p = H.G.players[id]; if (p) { p.coins = Math.max(0, p.coins + +d); if (H.G.phase === 'rank') { const r = H.G.ranks; E.rank(H.G); H.G.ranks.forEach(x => { const o = r.find(y => y.id === x.id); if (o) { x.prev = o.prev; x.from = o.from; } }); } } }),
    rest: go(v => { const p = H.G.players[v]; if (p) { p.rest = !p.rest; toast(p.rest ? '다음 라운드부터 쉬어요. 코인은 그대로예요.' : '다음 라운드부터 다시 참가해요.'); } }),
    kick: v => { const p = H.G.players[v]; if (p) modal(`<h3>${esc(p.name)} 내보내기</h3><p>이 학생의 코인과 기록이 사라져요. 잠깐 빠지는 거라면 [쉬기]를 쓰세요.</p><div class="bs"><button class="btn red" data-a="kick2" data-v="${p.id}">내보내기</button><button class="btn line" data-a="close">취소</button></div>`); },
    kick2: go(v => { E.removePlayer(H.G, v); modal(''); }),
    autoAll: go(() => { Object.assign(H.G.set, { rooms: 0, gems: 0, start: 0, cap: 0 }); H.G.reseat = true; saveSet(); }),
    times: () => { H.times = !H.times; },
    tog: go(v => { const [k, x] = v.split('|'); H.G.set[k] = x === '1'; if (k === 'auto') H.tk++; saveSet(); }),
    set: go(v => {
      const [k, d0] = v.split('|'), d = +d0, G = H.G, S = G.set, pl = E.plan(G), cl = (x, a, b) => Math.max(a, Math.min(b, x));
      if (k.startsWith('t.')) { const q = k.slice(2); S.times[q] = cl(S.times[q] + d * 5, 5, 300); }
      else if (k === 'rounds') S.rounds = cl(S.rounds + d, Math.max(1, G.round), 12);
      else if (k === 'size') { S.rooms = 0; S.size = cl(S.size + d, 3, 8); G.reseat = true; }
      else if (k === 'rooms') { const max = Math.max(1, Math.floor(pl.n / 3)), x = (S.rooms || pl.sizes.length) + d; S.rooms = x < 1 ? 0 : Math.min(max, x); G.reseat = true; }
      else if (k === 'gems') { const lo = Math.max(...pl.sizes, 3) + 1, min = Math.max(6, lo + lo % 2), x = (S.gems || pl.cfg.M) + d * 2; S.gems = x < min ? 0 : Math.min(30, x); }
      else if (k === 'cap') { const x = (S.cap || pl.cfg.cap) + d; S.cap = x < 1 ? 0 : Math.min(60, x); }
      else if (k === 'start') { const x = (S.start || pl.cfg.start) + d * 5; S.start = x < 5 ? 0 : Math.min(200, x); if (G.phase === 'lobby') E.resetScores(G); }
      saveSet();
    })
  });
  function saveSet() { const s = Object.assign({}, H.G.set); delete s.rooms; if (H.G.phase !== 'lobby') delete s.rounds; if (H.G.phase === 'lobby') { E.resetScores(H.G); } LS.set('set', s); }

  /* ==================== 접속(학생·TV 공통) ==================== */
  const N = { net: null, room: '', name: '', stage: false, S: null, tries: 0, last: 0, dead: false };
  const L = { claim: null, bets: null, key: '', ev: 0, open: false };
  function token() { let t = SS.get('tok'); if (!t) { t = (!params.has('new') && LS.get('tok')) || Math.random().toString(36).slice(2) + Date.now().toString(36); SS.set('tok', t); } if (!params.has('new')) LS.set('tok', t); return t; }
  async function joinRoom(room, name) {
    N.room = room; N.name = name; N.dead = false; if (!params.has('new')) LS.set('name', name); SS.set('stu', { room, name });
    $('#app').innerHTML = '<main class="wait"><div class="spin"></div><p>방에 들어가는 중이에요</p></main>'; await dial();
  }
  async function dial() {
    if (N.busy || N.dead) return; N.busy = true; if (N.net) N.net.dispose(); const net = N.net = LVNet.client();
    net.onMessage(onState); net.onClose(() => again());
    try { await net.connect(N.room); N.tries = 0; N.last = Date.now(); hello(); N.busy = false; badge(''); }
    catch (e) { N.busy = false; N.tries++; if (!N.S && !N.stage && (e === 'noroom' || N.tries >= 3)) { SS.del('stu'); landing(e === 'noroom' ? '그 번호의 방이 없어요. 번호를 다시 확인하세요.' : '연결하지 못했어요. 와이파이를 확인하고 다시 눌러 보세요.'); $('#iR').value = N.room; return; } again(); }
  }
  const hello = () => N.net.send(N.stage ? { k: 'stage' } : { k: 'join', name: N.name, tok: token() });
  function again() { if (N.dead || N.wait) return; badge('다시 연결하는 중'); N.wait = setTimeout(() => { N.wait = 0; dial(); }, Math.min(6000, 1000 + N.tries * 1000)); }
  function badge(t) { let e = $('#link'); if (!e) { e = document.createElement('div'); e.id = 'link'; document.body.appendChild(e); } e.textContent = t; e.hidden = !t; }
  setInterval(() => { if (!N.net || N.dead) return; if (N.net.connected()) { N.net.send({ k: 'pi' }); if (N.last && Date.now() - N.last > 14000) { N.last = 0; N.net.dispose(); again(); } } }, 4000);
  addEventListener('pagehide', () => { if (N.net && !N.dead) N.net.send({ k: 'bye' }); });
  addEventListener('pageshow', e => { if (e.persisted && N.net && N.net.connected()) hello(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && N.net && !N.dead && !N.busy && !N.net.connected()) { clearTimeout(N.wait); N.wait = 0; dial(); } });
  function onState(m) {
    N.last = Date.now(); if (m.k === 'who') return hello();
    if (m.k === 'no') { N.dead = true; N.net.dispose(); SS.del('stu'); badge(''); N.S = null; landing(m.r); return; }
    if (m.k !== 'st') return; const old = N.S; N.S = m.s; const k = m.s.phase + m.s.round + m.s.prac + (m.s.tut ? m.s.tut.i : ''), fresh = L.key !== k;
    if (fresh) { L.key = k; L.at = Date.now(); if (m.s.phase === 'talk' || m.s.phase === 'seat') { L.claim = null; } if (m.s.phase === 'bet' && m.s.hand) L.bets = Object.assign({}, m.s.hand.bets); L.tr = {}; }
    if (N.stage) { renderStage(m.s, fresh, old); } else renderStu(fresh);
    setTimer(m);
  }

  /* ==================== TV 화면 ==================== */
  const seats = (n) => { const col = n <= 2 ? n : n <= 4 ? 2 : n <= 9 ? 3 : 4; return `--col:${col};--row:${Math.ceil(n / col)}`; };
  function renderStage(s, fresh) {
    if (document.body.dataset.r !== 'stage') { document.body.dataset.r = 'stage'; document.documentElement.classList.add('stage'); $('#app').innerHTML = '<div class="sg"><header id="sBar"></header><main id="sMain"></main></div>'; }
    const rd = s.phase === 'lobby' || s.phase === 'final' ? '' : s.phase === 'tut' ? `안내 ${s.tut.i + 1}/${s.tut.list.length}` : s.phase === 'pdone' || s.prac ? '연습' : `${s.round}/${s.rounds} 라운드`;
    put('#sBar', `<div class="logo">거짓말 금고</div>${rd ? `<div class="rd${s.last && s.phase !== 'final' ? ' x2' : ''}">${rd}${s.last && s.phase !== 'final' ? ' · 모두 2배' : ''}</div>` : ''}<div class="pg">${s.prog && s.prog[1] ? `<i><u style="width:${s.prog[0] / s.prog[1] * 100}%"></u></i><b>${s.prog[0]} / ${s.prog[1]}명</b>` : ''}</div>${s.phase !== 'lobby' ? `<div class="cd4">방 ${s.room}</div>` : ''}<div class="tm"></div><button class="mute" data-a="mute">${SND.isOn() ? '소리 끄기' : '소리 켜기'}</button><button class="mute" data-a="full">전체 화면</button>`);
    const c = s.cfg; let h = '';
    if (s.phase === 'lobby') {
      const link = stuLink(s.room); let qr = ''; try { const q = qrcode(0, 'M'); q.addData(link); q.make(); qr = q.createDataURL(8, 8); } catch (_) {}
      h = `<div class="lob"><div class="qr"><img src="${qr}" alt="입장 QR 코드"><p>카메라로 찍거나 방 번호 입력</p><b>${s.room}</b></div><div class="in"><h1>금고의 주인을 기다립니다</h1><p>${s.plan.n ? `<b>${s.plan.n}명</b> 입장${s.plan.n >= 3 ? ` · 방 ${s.plan.sizes.length}개 · 보석 1~${c.M}` : ''}` : '기기로 입장하면 이름이 나타나요'}</p><div class="nms n${Math.ceil(s.names.length / 18)}">${s.names.map((n, i) => `<span style="--c:${color(i)}">${esc(n)}</span>`).join('')}</div></div></div>`;
      const m = $('#sMain'); if (m._lob && m._lob.qr === link && $('.lob .in')) { const a = document.createElement('div'); a.innerHTML = h; $('.lob .in').innerHTML = a.querySelector('.in').innerHTML; m._h = h; return; } m._lob = { qr: link };
    } else if (s.phase === 'tut') {
      const i = s.tut.list[s.tut.i];
      h = `<div class="tu" data-rep="${s.tut.rep}"><h1><i>${s.tut.i + 1}</i>${SC.NAMES[i]}</h1>${i === 7 ? `<ol class="qz">${SC.quiz(c).map(q => `<li>${q.q}<span><b>O</b><b>X</b></span></li>`).join('')}</ol><p class="vow">약속: 거짓말은 <b>금고 숫자와 단서</b>에만. 친구의 외모나 성격은 말하지 않아요.</p>` : SC.scene(i, c, { n: s.plan.n, sizes: s.plan.sizes, rounds: s.rounds, shuffle: s.plan.shuffle })}</div>`;
    } else if (s.phase === 'pdone') h = `<div class="mid"><h1>연습 끝!</h1><p>연습 점수는 지웠어요. 이제 모두 <b>${c.start}코인</b>으로 다시 시작합니다.</p></div>`;
    else if (s.tables) {
      const small = s.tables.length > 6, tt = { seat: ['내 방을 찾아가세요', s.note || '기기에 나온 방 이름을 확인하세요'], talk: ['카드를 보고, 친구를 떠보세요', `단서는 진짜예요. 그대로 말할지는 내 마음 · 보석 1~${c.M}`], claim: ['선언할 숫자를 고르세요', `${c.min}~${c.M} 중 하나, 또는 침묵`], bet: ['누가 거짓말을 할까요?', '한 명씩 돌아가며 설득하고, 두 사람까지 코인을 거세요'], reveal: ['금고를 엽니다', ''] }[s.phase];
      if (s.phase === 'reveal') tt[1] = s.hi.length ? s.hi.map(x => x.k === 'lie' ? `<b>${esc(x.name)}</b> ${x.card}개를 ${x.claim}개로 속이기 성공` : x.k === 'poker' ? `<b>${esc(x.name)}</b> 진실인데 의심받아 ${sg(x.v)}` : `<b>${esc(x.name)}</b> 걸기로 ${sg(x.v)}`).join('<s></s>') : '모두 침묵했어요';
      h = `<div class="ti"><h1>${tt[0]}</h1><p class="${s.phase === 'reveal' ? 'late' : ''}">${s.phase === 'reveal' ? tt[1] : esc(tt[1])}</p></div><div class="tbs${small ? ' sm' : ''} p-${s.phase}" style="${seats(s.tables.length)}">${s.tables.map(t => { const dup = {}; t.ids.forEach(x => { if (x.claim) dup[x.claim] = (dup[x.claim] || 0) + 1; }); return `<section style="--c:${color(t.n)};--k:${t.ids.length}"><h2>${roomName(t.n)} 방</h2><div>${t.ids.map((x, i) => {
        if (s.phase === 'seat') return `<span class="nmc">${esc(x.name)}</span>`;
        const r = x.r, say = x.claim == null ? '' : `<em class="${x.claim ? dup[x.claim] > 1 ? 'dup' : '' : 'hush'}">${x.claim || '침묵'}</em>`;
        return `<figure class="${r ? !r.claim ? 'sil' : r.lie ? 'lie' : 'tru' : ''}">${say || '<em class="q">?</em>'}${SC.vault({ n: r ? r.card : '', c: color(t.n), cls: r ? 'open' : '', d: (.8 + i * 1.1).toFixed(1) })}<figcaption>${esc(x.name)}</figcaption>${r ? `<strong style="--d:${(1.5 + i * 1.1).toFixed(1)}s" class="${r.pay < 0 ? 'mn' : 'pl'}">${sg(r.pay)}</strong>` : ''}</figure>`; }).join('')}</div></section>`; }).join('')}</div>`;
    } else if (s.phase === 'rank') h = rankBoard(s);
    else if (s.phase === 'final') {
      const top = s.ranks.filter(r => r.rank <= 3).slice(0, 5), P = [1, 0, 2].map(i => s.ranks[i]).filter(Boolean);
      h = `<div class="fin"><div class="pod">${P.map(r => `<div class="p${r.rank}"><b>${esc(r.name)}</b><span>${r.coins}코인</span><i>${r.rank}</i></div>`).join('')}</div><div class="aws">${s.aw.map(a => `<div><small>${AW[a.k][0]}</small><b>${esc(a.name)}</b><span>${AW[a.k][1](a.v)}</span></div>`).join('')}</div><ol class="all">${s.ranks.slice(3).map(r => `<li><i>${r.rank}</i>${esc(r.name)}<b>${r.coins}</b></li>`).join('')}</ol><p class="ask">거짓말을 믿은 까닭은 <b>말의 내용</b>이었나요, <b>말하는 태도</b>였나요? 광고에서 부풀린 숫자를 만나면 무엇을 확인해야 할까요?</p></div>`;
    }
    const ch = put('#sMain', h);
    if (fresh && ch) { SND.play(s.phase === 'reveal' ? 'dial' : s.phase === 'rank' ? 'rank' : s.phase === 'final' ? 'win' : 'phase'); if (s.phase === 'reveal') { const k = Math.max(...s.tables.map(t => t.ids.length)); for (let i = 0; i < k; i++) setTimeout(() => { if (N.S.phase === 'reveal') SND.play('open'); }, 800 + i * 1100); } }
    if (s.phase === 'rank' && ch) moveRanks();
  }
  function rankBoard(s) {
    const n = s.ranks.length, col = n <= 10 ? 1 : n <= 20 ? 2 : n <= 36 ? 3 : 4, row = Math.max(5, Math.ceil(n / col)), pos = i => `--x:${Math.floor(i / row)};--y:${i % row}`;
    const up = s.ranks.filter(r => r.prev && r.prev > r.rank).sort((a, b) => (b.prev - b.rank) - (a.prev - a.rank))[0], best = s.ranks.slice().sort((a, b) => b.d - a.d)[0];
    const sub = [best && best.d > 0 ? `이번 라운드 최고 수입 <b>${esc(best.name)}</b> ${sg(best.d)}` : '', up ? `가장 많이 오른 사람 <b>${esc(up.name)}</b> ${up.prev - up.rank}계단` : ''].filter(Boolean).join('<s></s>');
    return `<div class="ti"><h1>${s.round}라운드까지의 순위${s.all ? '' : ' (10위까지)'}</h1><p>${sub}</p></div><ol class="rk" style="--cols:${col};--rows:${row}">${s.ranks.map((r, i) => { const mv = r.prev ? r.prev - r.rank : 0, from = r.from >= 0 && r.from < n ? r.from : i; return `<li class="${r.rank === 1 ? 'top' : r.rank <= 3 ? 'hi' : ''}" style="${pos(from)}" data-x="${Math.floor(i / row)}" data-y="${i % row}"><i>${r.rank}</i><b>${esc(r.name)}</b><em class="${mv > 0 ? 'up' : mv < 0 ? 'dn' : ''}">${mv > 0 ? '▲' + mv : mv < 0 ? '▼' + -mv : ''}</em><small class="${r.d < 0 ? 'mn' : 'pl'}">${r.d ? sg(r.d) : ''}</small><strong data-to="${r.coins}">${r.coins - r.d}</strong></li>`; }).join('')}</ol>`;
  }
  /* 지난 순위 자리에서 새 순위 자리로 옮기며 코인을 센다 */
  function moveRanks() {
    setTimeout(() => { document.querySelectorAll('.rk li').forEach(li => { li.style.setProperty('--x', li.dataset.x); li.style.setProperty('--y', li.dataset.y); }); }, 1300);
    const t0 = performance.now(), els = [...document.querySelectorAll('.rk strong')].map(e => [e, +e.textContent.replace('−', '-'), +e.dataset.to]);
    (function f(t) { const k = Math.min(1, Math.max(0, (t - t0 - 300) / 1000)); els.forEach(([e, a, b]) => { e.textContent = Math.round(a + (b - a) * k); }); if (k < 1) requestAnimationFrame(f); })(t0);
    setTimeout(() => els.forEach(([e, , b]) => { e.textContent = b; }), 1600);
  }
  acts.mute = () => { SND.toggle(); if (N.stage) renderStage(N.S); };
  acts.full = () => { if (document.fullscreenElement) document.exitFullscreen(); else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => toast('이 화면에서는 전체 화면을 쓸 수 없어요.')); };

  /* ==================== 학생 화면 ==================== */
  const peekCard = (n, big) => `<div class="pk${big ? ' big' : ''}" data-peek tabindex="0" role="button" aria-label="꾹 눌러 내 카드 보기"><div class="cd back"><i></i><span>꾹 누르면 보여요</span></div><div class="cd hot">${n}</div></div>`;
  document.addEventListener('pointerdown', e => { if (e.target.closest('[data-peek]')) { document.body.classList.add('peek'); L.tr.peek = 1; } });
  ['pointerup', 'pointercancel', 'blur'].forEach(t => addEventListener(t, () => document.body.classList.remove('peek')));
  document.addEventListener('keydown', e => { if (e.target.matches && e.target.matches('[data-peek]') && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); document.body.classList.add('peek'); } }); document.addEventListener('keyup', () => document.body.classList.remove('peek'));
  document.addEventListener('contextmenu', e => { if (e.target.closest('[data-peek]')) e.preventDefault(); });
  const picker = (c, sel, a) => `<div class="pick" style="--n:${c.M - c.min + 1}">${Array.from({ length: c.M - c.min + 1 }, (_, i) => c.min + i).map(n => `<button class="${sel === n ? 'on' : ''}" data-a="${a}" data-v="${n}">${n}</button>`).join('')}<button class="hush ${sel === 0 ? 'on' : ''}" data-a="${a}" data-v="0">침묵 (+${c.silence * c.mul})</button></div>`;
  function betRow(o, b, a, room) {
    const side = b ? b[0] : null, amt = b ? b[1] : 0;
    return `<div class="br ${side === 1 ? 't' : side === 0 ? 'f' : ''}"><div class="bn"><b>${esc(o.name)}</b><span>"${o.claim}개!"</span></div><div class="bs2"><button class="t ${side === 1 ? 'on' : ''}" data-a="${a}S" data-v="${o.id}|1">진실</button><button class="f ${side === 0 ? 'on' : ''}" data-a="${a}S" data-v="${o.id}|0">거짓</button></div>${b ? `<div class="amt"><button data-a="${a}A" data-v="${o.id}|-1" aria-label="줄이기">−</button><b>${amt}코인</b><button data-a="${a}A" data-v="${o.id}|1" aria-label="늘리기"${room ? '' : ' disabled'}>+</button><button class="mx" data-a="${a}A" data-v="${o.id}|99"${room ? '' : ' disabled'}>최대</button></div>` : ''}</div>`;
  }
  const spent = b => Object.values(b || {}).reduce((a, x) => a + x[1], 0);
  function editBets(bets, cap, id, op, v) {
    const b = bets[id], left = cap - spent(bets);
    if (op === 'S') { if (b && b[0] === v) delete bets[id]; else if (b) b[0] = v; else if (Object.keys(bets).length >= 2) return '두 사람까지만 걸 수 있어요.'; else if (left < 1) return '걸 수 있는 코인을 다 썼어요.'; else bets[id] = [v, Math.min(left, Math.max(1, Math.round(cap / 4)))]; }
    else if (b) b[1] = Math.max(1, Math.min(b[1] + left, b[1] + v));
    return '';
  }
  function renderStu(fresh) {
    const s = N.S, c = s.cfg, me = s.me; if (!s) return;
    if (document.body.dataset.r !== 'stu') { document.body.dataset.r = 'stu'; $('#app').innerHTML = '<div class="sw"><header id="uBar"></header><main id="uMain"></main></div>'; }
    put('#uBar', `<div><b>${esc(me.name)}</b>${me.rank && s.phase !== 'rank' ? `<span>${me.rank}위</span>` : ''}</div><div class="tm"></div><button data-a="rules">규칙</button><div class="coin">${me.coins}</div>`);
    let h = ''; const rdt = s.prac ? '연습 라운드' : `${s.round}/${s.rounds} 라운드${s.last ? ' · 모두 2배' : ''}`;
    if (me.rest) h = `<div class="msg"><h1>쉬는 중</h1><p>선생님이 다시 참가시키면 다음 라운드부터 함께해요. 코인은 그대로예요.</p></div>`;
    else if (s.phase === 'lobby') h = `<div class="msg">${SC.vault({ c: C[(+me.id.slice(1)) % 16] })}<h1>${esc(me.name)}의 금고</h1><p>입장 완료! TV를 보며 기다려 주세요.</p></div>`;
    else if (s.phase === 'tut') h = tryIt(s);
    else if (s.phase === 'pdone') h = `<div class="msg"><h1>연습 끝!</h1><p>연습 점수는 지웠어요. ${c.start}코인으로 다시 시작해요.</p></div>`;
    else if (s.phase === 'rank') h = `<div class="msg rkme"><small>${s.round}라운드까지</small><h1>${s.mine ? s.mine.rank : '-'}<span>위 / ${s.total}명</span></h1>${s.mine ? `<p>${!s.mine.prev ? '' : s.mine.prev > s.mine.rank ? `<b class="pl">▲ ${s.mine.prev - s.mine.rank}계단 올랐어요</b>` : s.mine.prev < s.mine.rank ? `<b class="mn">▼ ${s.mine.rank - s.mine.prev}계단 내려갔어요</b>` : '순위 그대로'}</p><p>${s.mine.up ? `바로 위 ${esc(s.mine.up.name)}까지 <b>${s.mine.up.gap}코인</b>` : '가장 앞에 있어요. 모두가 노리고 있어요!'}</p>` : ''}</div>${ranksMini(s)}`;
    else if (s.phase === 'final') h = `<div class="msg rkme"><small>최종 결과</small><h1>${s.mine ? s.mine.rank : '-'}<span>위 / ${s.total}명</span></h1>${s.aw.map(k => `<p class="aw">${AW[k][0]}</p>`).join('')}</div><dl class="stat"><div><dt>안 들킨 거짓말</dt><dd>${s.st.lieOk} / ${s.st.lies}</dd></div><div><dt>맞힌 걸기</dt><dd>${s.st.betOk} / ${s.st.bets}</dd></div><div><dt>진실인데 의심받기</dt><dd>${s.st.poker}</dd></div><div><dt>걸어서 번 코인</dt><dd>${s.st.betGain < 0 ? '−' + -s.st.betGain : s.st.betGain}</dd></div></dl>${ranksMini(s)}`;
    else if (!s.mates) h = `<div class="msg"><h1>다음 라운드부터!</h1><p>지금 라운드가 끝나면 자동으로 방에 들어가요. 그동안 TV를 보세요.</p></div>`;
    else {
      const rm = `<div class="rm" style="--c:${color(s.rm)}"><b>${roomName(s.rm)} 방</b><span>${rdt}</span></div>`, hd = s.hand;
      if (s.phase === 'seat') h = `<div class="go" style="--c:${color(s.rm)}"><small>${rdt}</small><h1>${roomName(s.rm)} 방</h1><p>이 친구들과 모이세요</p><ul>${s.mates.map(x => `<li>${esc(x.name)}</li>`).join('')}</ul></div>${me.refill ? `<p class="tip">코인이 부족해서 ${me.refill}코인을 채워 드렸어요.</p>` : ''}${s.note ? `<p class="tip">${esc(s.note)}</p>` : ''}`;
      else if (s.phase === 'talk' || s.phase === 'claim') {
        const sel = L.claim != null ? L.claim : hd.locked ? hd.claim : null;
        h = rm + `<div class="two">${peekCard(hd.card)}<div class="clue"><small>나만 아는 진짜 단서</small><p>${esc(hd.clue)}</p><small>그대로 알려 줘도, 바꿔 말해도 돼요</small></div></div><h2>${s.phase === 'talk' ? '이야기하면서 선언을 정해요' : '무엇이라고 선언할까요?'}</h2>${picker(c, sel, 'claim')}<p class="tip">${hd.locked && L.claim == null || sel != null ? `<b>${sel ? `"${sel}개"로 선언` : '침묵'}하기로 했어요.</b> 시간이 끝날 때까지 바꿀 수 있어요.` : `진짜 숫자가 아니어도 돼요. 고르지 않으면 침묵이에요.`}</p>`;
      } else if (s.phase === 'bet') {
        const cap = Math.min(c.cap, me.coins), b = L.bets || (L.bets = {}), left = cap - spent(b), cl = s.mates.filter(x => x.claim), sil = s.mates.filter(x => !x.claim);
        h = rm + `<div class="mine"><div><small>내 선언</small><b>${hd.claim ? hd.claim + '개' : '침묵'}</b></div>${peekCard(hd.card)}<div class="cl2"><small>내 단서</small><span>${esc(hd.clue)}</span></div></div>${cl.length ? `<h2>누구의 말에 걸까요? <span>남은 코인 ${left}</span></h2>${cl.map(o => betRow(o, b[o.id], 'bet', left > 0)).join('')}<button class="btn ${hd.done ? 'line' : 'gold'} wide" data-a="betOk">${hd.done ? '걸기 완료 (누르면 다시 고치기)' : Object.keys(b).length ? '이대로 걸기' : '이번엔 걸지 않기'}</button>` : '<p class="tip">다른 친구가 모두 침묵했어요. 이번에는 걸 곳이 없어요.</p>'}${sil.length ? `<p class="tip">침묵: ${sil.map(x => esc(x.name)).join(', ')}</p>` : ''}`;
      } else if (s.phase === 'reveal' && s.res) {
        const wait = L.at + (s.res.length * 1.1 + 1.2) * 1000 - Date.now();
        if (wait > 0) { h = rm + '<div class="msg"><h1>TV를 보세요!</h1><p>금고가 하나씩 열리고 있어요.</p></div>'; clearTimeout(L.t); L.t = setTimeout(() => renderStu(), wait + 30); }
        else {
          const m = s.res.find(r => r.id === me.id), why = !m.claim ? '침묵했어요' : m.lie ? m.doubt ? `거짓말을 들켰어요` : '거짓말 성공!' : m.doubt ? '진실인데 의심받아 더 받았어요' : '진실을 믿어 줬어요';
          h = rm + `<div class="tot ${m.total < 0 ? 'mn' : 'pl'}"><b>${sg(m.total)}</b><span>코인</span></div><ul class="ln"><li><span>${why}</span><b class="${m.pay < 0 ? 'mn' : 'pl'}">${sg(m.pay)}</b></li>${s.myBets.map(b => `<li><span>${esc(b.name)}에게 "${b.side ? '진실' : '거짓'}" ${b.amt}코인 → ${b.win ? '맞힘' : '틀림'}</span><b class="${b.win ? 'pl' : 'mn'}">${sg(b.win ? b.amt : -b.amt)}</b></li>`).join('')}</ul><h2>우리 방의 진실</h2><table class="tr"><tr><th>이름</th><th>선언</th><th>진짜</th><th>진실·거짓에 건 코인</th></tr>${s.res.map(r => `<tr class="${r.claim ? r.lie ? 'lie' : 'tru' : ''}"><td>${esc(r.name)}</td><td>${r.claim || '침묵'}</td><td><b>${r.card}</b></td><td>${r.claim ? `${r.T} · ${r.F}` : '-'}</td></tr>`).join('')}</table>`;
        }
      }
    }
    put('#uMain', h); if (fresh) { const m = $('#uMain'); m.classList.remove('enter'); void m.offsetWidth; m.classList.add('enter'); scrollTo(0, 0); }
  }
  const ranksMini = s => `<ol class="mini">${s.ranks.map(r => `<li class="${r.id === s.me.id ? 'me' : ''}"><i>${r.rank}</i><b>${esc(r.name)}</b><span>${r.coins}</span></li>`).join('')}</ol>`;
  acts.claim = v => { L.claim = +v; N.net.send({ k: 'claim', n: +v }); if (N.S.hand) { N.S.hand.locked = true; N.S.hand.claim = +v; } renderStu(); };
  const sendBets = done => { N.S.hand.done = done; N.net.send({ k: 'bets', b: L.bets, done }); renderStu(); };
  const betAct = op => v => { const [id, x] = v.split('|'), e = editBets(L.bets, Math.min(N.S.cfg.cap, N.S.me.coins), id, op, +x); if (e) toast(e); else SND.play('coin'); sendBets(false); };
  acts.betS = betAct('S'); acts.betA = betAct('A'); acts.betOk = () => sendBets(!N.S.hand.done);

  /* 안내 장면마다 직접 해 보기 */
  function tryIt(s) {
    const i = s.tut.list[s.tut.i], c = s.cfg, t = L.tr || (L.tr = {}), H1 = c.M - 1, hd = `<div class="try"><small>해 보기 ${s.tut.i + 1}/${s.tut.list.length}</small><h1>${SC.NAMES[i]}</h1></div>`; let b = '';
    if (i === 0) b = `<div class="msg">${SC.vault({ c: C[(+s.me.id.slice(1)) % 16] })}<h2>${esc(s.me.name)}의 금고</h2><p>오른쪽 위 노란 동전이 내 코인이에요. <b>${c.start}코인</b>으로 시작해요.</p></div>`;
    if (i === 1) b = `<div class="go" style="--c:${color(0)}"><small>예시</small><h1>루비 방</h1><p>라운드가 시작되면 이렇게 방 이름과 함께할 친구가 나와요. 그 자리로 모이세요.</p></div>`;
    if (i === 2) b = `<p class="tip">연습 카드예요. 꾹 눌러 보세요.</p>${peekCard(7, true)}<p class="tip">손을 떼면 바로 숨겨져요. 숫자는 내 금고에 든 보석 수예요.</p>`;
    if (i === 3) b = `<p class="tip">내 카드가 <b>3</b>이라고 해 볼게요. 무엇이라고 할까요?</p>${picker(c, t.c == null ? null : t.c, 'tClaim')}<p class="tip">${t.c == null ? `${c.min}보다 작은 숫자는 선언할 수 없어요.` : t.c ? `<b>"${t.c}개!"</b> 거짓말이네요. 안 들키면 +${t.c}, 들키면 −${c.penalty}.` : `<b>침묵.</b> 안전하게 +${c.silence}.`}</p>`;
    if (i === 4) b = `<div class="clue"><small>나만 아는 진짜 단서</small><p>${t.o ? '민준의 카드는 짝수예요.' : '눌러서 열어 보세요'}</p></div><button class="btn gold wide" data-a="tOpen">${t.o ? '단서 닫기' : '단서 열기'}</button>${t.o ? `<p class="tip">민준이가 "${H1}개!"라고 선언하면? ${H1}은 홀수니까 <b>거짓말</b>이에요. 이 사실을 알릴지, 숨길지, 바꿔 말할지는 내 마음!</p>` : ''}`;
    if (i === 5) { t.b = t.b || {}; const cap = c.cap, left = cap - spent(t.b); b = `<p class="tip">두 친구에게 걸어 보세요. <b>남은 코인 ${left}</b></p>${[{ id: 'a', name: '민준', claim: H1 }, { id: 'b', name: '서연', claim: H1 }, { id: 'c', name: '하준', claim: c.min }].map(o => betRow(o, t.b[o.id], 'tBet', left > 0)).join('')}`; }
    if (i === 6) b = scoreTable(c) + `<p class="tip">거짓에 걸린 코인이 진실보다 많아야 "의심"이에요. 같으면 믿어 준 거예요.</p>`;
    if (i === 7) { const qs = SC.quiz(c), n = qs.findIndex((_, j) => s.quiz[j] == null); b = qs.map((q, j) => s.quiz[j] != null || j === n ? `<div class="qq ${s.quiz[j] == null ? '' : s.quiz[j] === q.a ? 'ok' : 'no'}"><p>${q.q}</p>${s.quiz[j] == null ? `<div class="ox"><button data-a="quiz" data-v="${j}|1">O</button><button data-a="quiz" data-v="${j}|0">X</button></div>` : `<small>${s.quiz[j] === q.a ? '맞았어요.' : `정답은 ${q.a ? 'O' : 'X'}예요.`} ${q.why}</small>`}</div>` : '').join('') + (n < 0 ? `<div class="vow">거짓말은 <b>금고 숫자와 단서</b>에만 할게요. 친구의 외모나 성격은 말하지 않을게요.</div><button class="btn ${s.ready ? 'line' : 'gold'} wide" data-a="ready"${s.ready ? ' disabled' : ''}>${s.ready ? '준비 완료! 친구들을 기다려요' : '약속하고 준비 완료'}</button>` : ''); }
    return hd + b;
  }
  acts.tClaim = v => { L.tr.c = +v; renderStu(); }; acts.tOpen = () => { L.tr.o = !L.tr.o; renderStu(); };
  const tBet = op => v => { const [id, x] = v.split('|'), e = editBets(L.tr.b, N.S.cfg.cap, id, op, +x); if (e) toast(e); renderStu(); }; acts.tBetS = tBet('S'); acts.tBetA = tBet('A');
  acts.quiz = v => { const [i, a] = v.split('|').map(Number); if (N.S.quiz[i] != null) return; N.S.quiz[i] = a; N.net.send({ k: 'quiz', i, a }); renderStu(); };
  acts.ready = () => { N.S.ready = true; N.net.send({ k: 'ready' }); renderStu(); };
  const scoreTable = c => `<table class="sco"><tr><th></th><th>믿어 줄 때</th><th>의심할 때</th></tr><tr><th>진실</th><td class="pl">+선언한 수${c.mul > 1 ? ' ×2' : ''}</td><td class="pl">+선언한 수 +${c.bonus}${c.mul > 1 ? ' (×2)' : ''}</td></tr><tr><th>거짓</th><td class="pl">+선언한 수${c.mul > 1 ? ' ×2' : ''}</td><td class="mn">−${c.penalty * c.mul}</td></tr><tr><th>침묵</th><td colspan="2" class="pl">+${c.silence * c.mul}</td></tr></table>`;
  acts.rules = v => {
    const s = N.S; if (!s) return; const i = +v || 0, x = { n: s.plan.n, sizes: s.plan.sizes, rounds: s.rounds, shuffle: s.plan.shuffle };
    modal(`<h3>${i + 1}. ${SC.NAMES[i]}</h3>${SC.scene(i, s.cfg, x)}<div class="dots">${[0, 1, 2, 3, 4, 5, 6].map(k => `<button class="${k === i ? 'on' : ''}" data-a="rules" data-v="${k}" aria-label="${SC.NAMES[k]}">${k + 1}</button>`).join('')}</div>${scoreTable(s.cfg)}<button class="btn wide" data-a="close">닫기</button>`);
  };

  /* ==================== 시작 ==================== */
  L.tr = {};
  if (window.LV) LV.app = { H, N, E, acts, step, arm, push, toast };
  const room = params.get('room');
  if (typeof Peer !== 'function' && !LVNet.DEMO) landing('연결 기능을 불러오지 못했어요. 새로고침해 주세요.');
  else if (params.has('stage') && /^\d{4}$/.test(room || '')) { N.stage = true; N.room = room; $('#app').innerHTML = '<main class="wait"><div class="spin"></div><p>선생님 방에 연결하는 중이에요</p></main>'; dial(); }
  else if (SS.get('host') && !room && LS.get('host') && LS.get('host').room === SS.get('host')) openHost(LS.get('host'));
  else { const st = SS.get('stu'); if (st && (!room || room === st.room)) joinRoom(st.room, st.name); else landing(); }
})();
