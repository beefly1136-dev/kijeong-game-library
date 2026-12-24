/* 진행 화면: 교실 TV에 띄우는 화면이자 선생님이 넘기는 화면. 게임의 모든 상태를 가진다.
   누가 어느 다리를 말했고 건넜는지는 이 화면 어디에도 이름으로 나오지 않는다. */
(function () {
  'use strict';
  const { $, params, esc, LS, SS, toast, sheet, acts, put, sched, gap, rules } = App, E = Engine, S = Sound;
  const NAMES = ['가온', '나래', '다온', '라온', '마루', '바다', '새벽', '아라', '자람', '찬솔', '하늘', '해솔', '보람', '이든', '윤슬', '도담', '슬기', '한결', '가람', '누리', '은별', '소담', '예솔', '태오', '시우', '채운', '하람', '미르', '단비', '초롱'];
  const KEY = { lobby: '게임 설명 시작', brief: '다음', pdone: '1라운드 시작', talk: '약속 마감', pick: '선택 마감', cross: '건너뛰기', rank: '다음 라운드', final: '다음' };
  let G, net, room = '', solo = false, dirty = false, saveAt = 0, tab = 0, last = {};
  const conns = new Map(), sent = new Map(), tok = {}, bots = {};
  const link = () => { if (window.HUB) return HUB.link; const u = new URL(location.href); u.search = u.hash = ''; const h = params.get('peerhost'); return `${u.href}?room=${room}${h ? '&peerhost=' + encodeURIComponent(h) : ''}`; };

  /* ---------- 열기 ---------- */
  async function open(sv, isSolo) {
    solo = !!isSolo; $('#app').innerHTML = '<main class="wait"><p>방을 여는 중입니다</p></main>'; let err = '';
    for (let i = 0; i < 6; i++) {
      const r = sv ? sv.room : (window.HUB && HUB.room) || String(1000 + Math.floor(Math.random() * 9000)), n = Net.host(solo);
      n.onMessage(onMsg); n.onStatus(() => {}); n.onLeave(k => { const c = conns.get(k); conns.delete(k); sent.delete(k); if (c) away(c.pid); dirty = true; });
      try { await n.open(r); net = n; room = r; break; } catch (e) { err = e; if (e !== 'unavailable-id') break; if (sv) await new Promise(f => setTimeout(f, 2500)); }
    }
    if (!net) { Main.home(err === 'unavailable-id' ? '같은 방이 다른 창에 열려 있습니다. 그 창을 닫고 다시 시도하세요.' : '방을 열지 못했습니다. 인터넷 연결을 확인하고 다시 시도하세요.'); return; }
    if (sv) { G = sv.G; Object.assign(tok, sv.tok); for (const p of E.list(G)) p.on = p.bot; if (G.endAt) { G.left = Math.max(5000, G.endAt - sv.at); G.endAt = 0; G.paused = true; } }
    else G = E.create(solo ? {} : LS.get('set'));
    if (!solo) SS.set('host', room);
    document.body.className = 'is-host' + (solo ? ' solo' : '');
    $('#app').innerHTML = `<div class="stage"><div id="bg"></div><div id="cv" hidden></div><div class="veil"></div><header id="top"></header><main id="scene"></main></div>${solo ? '<aside><p>학생 기기</p><iframe name="s1" title="학생 기기 화면" src="' + 'student.html' + '"></iframe></aside>' : ''}<nav id="bar"></nav>`;
    Span.load(); if (solo) addBots(11);
    clock(); idle(); push(); if (sv) toast('이어서 열었습니다. 학생들이 다시 연결되면 계속을 누르세요.');
  }
  function clock() {                                        /* 창이 가려져도 늦어지지 않게 Worker로 시간을 잰다 */
    try { const w = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),200)'], { type: 'text/javascript' }))); w.onmessage = beat; w.onerror = () => setInterval(beat, 200); } catch (_) { setInterval(beat, 200); }
    addEventListener('beforeunload', e => { if (solo) return; save(true); if (!['lobby', 'final'].includes(G.phase)) { e.preventDefault(); e.returnValue = ''; } });
  }
  function save(now) { if (solo || !G || (!now && Date.now() - saveAt < 1500)) return; saveAt = Date.now(); LS.set('host', { room, G, tok, at: saveAt }); }
  function away(pid) { const p = G.players[pid]; if (p && ![...conns.values()].some(c => c.pid === pid)) p.on = false; }
  const addBots = n => { for (let i = 0; i < n; i++) { const used = E.list(G).map(p => p.name), f = NAMES.filter(x => !used.includes(x)); const p = E.addPlayer(G, (f.length ? f : NAMES)[Math.floor(Math.random() * (f.length || NAMES.length))], true); E.joinRound(G, p.id); } };

  /* ---------- 시간 ---------- */
  const now = () => Date.now(), leftMs = () => G.paused ? G.left : G.endAt ? Math.max(0, G.endAt - now()) : 0;
  const pages = () => G.set.all ? Math.ceil(G.ranks.length / 10) : 1;
  const dur = () => G.phase === 'cross' ? sched(G.out).total : { rank: G.set.all ? pages() * 4500 + 6000 : 12000 }[G.phase] || (G.set.times[G.phase] || 0) * 1000;
  function arm() { const d = dur(); G.paused = false; G.left = 0; G.span = d; G.endAt = d ? now() + d : 0; G.step = 0; G.hold = false; }
  const passed = () => (G.span || 0) - leftMs();
  function beat() {
    const t = now();
    for (const [k, c] of conns) if (!solo && t - c.last > 13000) { conns.delete(k); sent.delete(k); net.drop(k); away(c.pid); dirty = true; }
    if (!G.paused && ['talk', 'pick'].includes(G.phase)) botTurn(t);
    if (G.endAt && !G.paused) {
      const pr = E.progress(G), full = pr && pr[1] && pr[0] === pr[1], soon = ms => { if (G.endAt - t > ms + 600) { G.endAt = t + ms; dirty = true; } };
      if (full && G.phase === 'pick') soon(2000);
      if (full && G.phase === 'talk' && !G.hold && t - Math.max(...Object.values(G.hand).map(h => h.at)) > 10000) soon(5000);   /* 모두 말했고 한동안 바꾸는 사람이 없으면 마감한다 */
      if (t >= G.endAt) step();
    }
    if (dirty) push(); else { frame(); save(); }
  }
  function botTurn(t) {
    for (const id of E.inRound(G)) {
      const p = G.players[id], h = G.hand[id]; if (!p || !p.bot) continue; const key = G.phase + G.round + G.practice + id, w = { talk: [2000, 14000], pick: [2500, 7000] }[G.phase];
      if (!bots[key]) bots[key] = t + w[0] + Math.random() * w[1]; if (t < bots[key]) continue;
      if (G.phase === 'talk') { const was = h.say; E.botSay(G, id, Math.random); if (h.say !== was) { h.at = t; dirty = true; } bots[key] = t + 3500 + Math.random() * 4000; }
      else if (!h.go) { E.botGo(G, id, Math.random); dirty = true; }
    }
  }

  /* ---------- 진행 ---------- */
  function step() {
    const r = E.next(G); if (r === null) { G.paused = true; G.left = 1000; G.endAt = 0; toast('참가자가 4명보다 적습니다.'); return push(); }
    arm(); push();
  }
  function round(practice) { E.reset(G); if (E.startRound(G, practice)) arm(); else toast('4명부터 시작할 수 있습니다.'); push(); }
  function next() {
    const p = G.phase;
    if (p === 'lobby') { if (E.active(G).length < E.MIN) return toast('4명부터 시작할 수 있습니다.'); G.phase = 'brief'; G.beat = 0; G.quiz = {}; }
    else if (p === 'brief') { if (G.beat < briefing(G.set).length - 1) G.beat++; else return round(true); }
    else if (p === 'pdone') return round(false);
    else if (p === 'final') { if (G.step < 2) G.step++; else return again(); }
    else return step();
    push();
  }
  function back() { if (G.phase === 'brief' && G.beat) G.beat--; else if (G.phase === 'final' && G.step) G.step--; push(); }
  /* 남은 시간을 10초씩 조절한다. 3초 밑으로는 줄이지 않아 학생이 마지막으로 누를 틈을 둔다.
     약속 시간을 늘리면 모두 말했을 때의 자동 마감도 멈춘다. */
  function addTime(s) {
    if (!['talk', 'pick'].includes(G.phase) || !(G.endAt || G.paused)) return;
    const a = leftMs(), z = s < 0 ? Math.min(a, Math.max(3000, a + s * 1000)) : Math.min(600000, a + s * 1000);
    if (G.paused) G.left = z; else G.endAt = now() + z; G.span += z - a; if (s > 0 && G.phase === 'talk') G.hold = true; push();
  }
  /* 연습 중에 설명 마지막 장면으로 돌아간다. 거기서 '이전 설명'으로 더 앞까지 갈 수 있고, 연습은 처음부터 다시 한다 */
  function rebrief() { if (!G.practice && G.phase !== 'pdone') return; for (const k in bots) delete bots[k]; E.reset(G); Object.assign(G, { phase: 'brief', beat: briefing(G.set).length - 1, practice: false, endAt: 0, left: 0, paused: false }); push(); }
  function again() { for (const p of E.list(G)) if (!p.on && !p.bot) E.removePlayer(G, p.id); E.reset(G); Object.assign(G, { phase: 'lobby', practice: false, endAt: 0, left: 0, paused: false, step: 0 }); push(); }
  function pause() { if (G.paused) { G.paused = false; G.endAt = now() + G.left; G.left = 0; } else if (G.endAt) { G.left = Math.max(1000, G.endAt - now()); G.endAt = 0; G.paused = true; } push(); }

  /* ---------- 받은 것 ---------- */
  function onMsg(k, m) {
    if (!m || typeof m !== 'object') return; let c = conns.get(k); if (c) c.last = now();
    if (m.k === 'pi') return net.send(k, { k: c ? 'po' : 'who' });
    if (m.k === 'bye') { conns.delete(k); sent.delete(k); if (c) away(c.pid); dirty = true; return; }
    if (m.k === 'join') {
      const name = String(m.name || '').replace(/[<>&"'`]/g, '').trim().slice(0, 8), t = String(m.tok || '').slice(0, 40); if (!name || !t) return;
      let p = tok[t] && G.players[tok[t]]; if (!p) p = E.list(G).find(x => x.name === name && !x.on && !x.bot);   /* 다른 기기로 돌아온 학생 */
      if (!p) { if (E.list(G).length >= E.MAX) return net.send(k, { k: 'no', r: '방이 가득 찼습니다.' }); p = E.addPlayer(G, name); }
      for (const x in tok) if (tok[x] === p.id && x !== t) delete tok[x]; tok[t] = p.id; p.on = true; E.joinRound(G, p.id);
      for (const [o, oc] of conns) if (oc.pid === p.id && o !== k) { net.send(o, { k: 'no', r: '다른 기기에서 같은 이름으로 들어왔습니다.' }); conns.delete(o); sent.delete(o); net.drop(o); }
      conns.set(k, { pid: p.id, last: now() }); sent.delete(k); dirty = true; return;
    }
    if (!c || !G.players[c.pid]) return; const id = c.pid;
    if (m.k === 'say') E.say(G, id, String(m.b), now()); else if (m.k === 'go') E.go(G, id, String(m.b));
    else if (m.k === 'quiz' && G.phase === 'brief') { const q = G.quiz[G.beat] || (G.quiz[G.beat] = {}); if (m.b === G.beat && q[id] == null) q[id] = m.a ? 1 : 0; } else return;
    dirty = true;
  }

  /* ---------- 학생에게 보낼 것: 다리마다 말한 사람 수와 자기 자신의 결과만 ---------- */
  function forPlayer(id) {
    const P = G.phase, p = G.players[id], s = { phase: P, round: G.round, prac: G.practice, last: G.last, name: p.name, rest: p.rest, paused: G.paused, bonus: G.set.bonus }, h = G.hand[id];
    if (P === 'brief') { const b = briefing(G.set)[G.beat]; s.beat = G.beat; if (b.ask) { s.ask = b.ask; s.mine = (G.quiz[G.beat] || {})[id]; } return s; }
    if (P !== 'cross') s.coins = p.coins;                            /* 건너는 동안에는 점수를 미리 보내지 않는다 */
    s.in = !!h;
    if (h && (P === 'talk' || P === 'pick')) { const c = E.said(G); s.bs = G.bridges.map(b => ({ k: b.k, name: b.name, cap: b.cap, pot: b.pot, cut: b.cut, bar: !b.cut && !E.can(G, id, b.k), said: c[b.k] })); s.say = h.say; if (P === 'pick') s.go = h.go; }
    if (P === 'cross' && G.res && G.res[id]) { const r = G.res[id], c = sched(G.out), a = c.a.find(x => x.k === r.k); s.res = { k: r.k, name: E.KIND[r.k].name, ok: r.ok, each: r.each, plus: r.plus, at: a.at, end: c.end + 1200 }; } else if (P === 'cross') s.in = false;
    if ((P === 'rank' || P === 'final') && G.ranks.length) { const r = G.ranks.find(r => r.id === id); if (r) { s.rank = r.rank; s.n = G.ranks.length; } }
    return s;
  }
  function push() {
    dirty = false; const left = leftMs();
    for (const [k, c] of conns) {
      if (!G.players[c.pid]) { net.send(k, { k: 'no', r: '선생님이 방에서 내보냈습니다.' }); conns.delete(k); sent.delete(k); net.drop(k); continue; }
      const s = forPlayer(c.pid), j = JSON.stringify(s) + G.endAt + G.paused; if (sent.get(k) === j) continue; sent.set(k, j); net.send(k, { k: 'st', s, left, past: passed() });
    }
    render(); save();
  }

  /* ---------- 화면 ---------- */
  function bg(name) {
    const cv = $('#cv'); cv.hidden = name !== 'cv'; if (last.bg === name) return; last.bg = name; if (name === 'cv') return;
    const w = $('#bg'), old = [...w.children], d = document.createElement('div'); d.style.backgroundImage = `url(img/${name}.webp)`; w.append(d); requestAnimationFrame(() => requestAnimationFrame(() => d.classList.add('on'))); setTimeout(() => old.forEach(x => x.remove()), 1200);
  }
  const span = () => { bg('cv'); return Span.on($('#cv')); };
  const line = (h1, p) => `<div class="msg"><h1>${h1}</h1>${p ? `<p>${p}</p>` : ''}</div>`;
  const enter = (h, snd) => { const s = $('#scene'); s._h = null; s.className = ''; void s.offsetWidth; s.className = 'in'; s.innerHTML = h; if (snd) S.play(snd); };
  /* 다리 전체 장면에 얹는 글자. mid(b)는 이름 아래, end(b)는 오른쪽 */
  function board(bs, head, sub, mid, end, low) {
    const y = Span.rows(bs.length, low); return `${head ? `<div class="hd"><h1>${head}</h1>${sub ? `<p>${sub}</p>` : ''}</div>` : ''}${bs.map((b, i) => `<div class="rw${b.cut ? ' cut' : ''}" style="top:${y[i] / 9}%"><div><b>${b.name}</b><span>${mid(b)}</span></div><strong>${end(b)}</strong></div>`).join('')}`;
  }
  const seat = c => b => b.cut ? '끊어졌습니다' : c ? `<em${c[b.k] > b.cap ? ' class="hot"' : ''}>${c[b.k]}</em> / ${b.cap}명` : `${b.cap}명까지`, pot = b => b.cut ? '' : `${b.pot}<small>코인</small>`;
  function render() {
    const P = G.phase, inR = ['talk', 'pick', 'cross', 'rank'].includes(P), pr = E.progress(G);
    document.body.dataset.p = P;
    put('#top', `<span>${inR ? (G.practice ? '연습' : G.last ? '마지막 라운드' : `${G.round} / ${G.set.rounds} 라운드`) : ''}</span>${pr ? `<span class="cnt">${P === 'talk' ? '말한 사람' : '고른 사람'} ${pr[0]} / ${pr[1]}명</span>` : ''}${['talk', 'pick'].includes(P) ? '<span class="clk"><button data-a="time" data-v="-10" aria-label="10초 빼기">−</button><time></time><button data-a="time" data-v="10" aria-label="10초 더하기">+</button></span>' : '<time></time>'}`);
    if (P !== 'brief') Voice.stop();
    bar(); const key = P + G.round + G.practice + G.beat + G.step; if (last.key !== key) { last.key = key; last.sub = ''; last.fresh = true; }
    const say = (img, h, snd) => { if (img) bg(img); if (last.fresh || last.h !== h) { const f = last.fresh; last.fresh = false; last.h = h; if (f) enter(h, snd); else put('#scene', h); } };
    if (P === 'lobby') {
      const n = E.active(G).length;
      if (solo) say('hero', `<div class="name"><h1>무너지는 다리</h1><p>학생 기기로 직접 해 보세요.</p></div>`);
      else { if (last.link !== link()) { last.link = link(); const q = qrcode(0, 'M'); q.addData(last.link); q.make(); last.qr = q.createDataURL(8, 0); } say('hero', `<div class="lobby"><div class="name"><h1>무너지는 다리</h1><p>${n ? `${n}명이 들어왔습니다` : '기기로 들어오세요'}</p></div><div class="qr"><img src="${last.qr}" alt="입장 QR 코드"><b>${room}</b><small>${esc((window.HUB && HUB.site || location.host + location.pathname).replace(/\/(index\.html)?$/, ''))}</small></div></div>`); }
    } else if (P === 'brief') { if (last.fresh) { last.fresh = false; brief(); } }
    else if (P === 'pdone') say('hero', line('이제 진짜입니다', '모두 0코인에서 다시 시작합니다.'), 'beat');
    else if (P === 'talk' || P === 'pick') {
      const c = E.said(G), n = E.inRound(G).length, cut = (G.bridges.find(b => b.cut) || {}).k, first = P === 'talk' && last.fresh; if (first) last.cutAt = cut && passed() < 1500 ? performance.now() + 900 : 0;
      span().board({ b: G.bridges, said: c, cut, cutAt: last.cutAt, fresh: first }); if (first && last.cutAt) setTimeout(() => S.play('crash'), 900);
      say('', P === 'pick' ? board(G.bridges, '몰래 고르세요', '약속을 지켜도, 어겨도 됩니다.', seat(c), pot) : G.last ? board(G.bridges, `${n}명인데 자리는 ${E.seats(G)}개입니다`, `모두 건널 수는 없습니다. 코인은 ${['', '', '두', '세', '네'][G.set.final]} 배입니다.`, seat(c), pot) : board(G.bridges, '어느 다리로 갈까요?', '직접 이야기하고, 기기에서 말하세요.', seat(c), pot), P === 'pick' ? 'ask' : 'wind');
    }
    frame();
  }
  function brief() {
    const all = briefing(G.set), b = all[G.beat], prev = all[G.beat - 1], pq = G.quiz[G.beat - 1]; let res = '';
    if (prev && prev.ask && pq) { const v = Object.values(pq); if (v.length) res = `<small>${v.length}명 중 ${v.filter(x => x === prev.ok).length}명이 맞혔습니다</small>`; }
    if (!G.beat && Voice.isOn() && S.isOn()) res = '<small>설명 음성은 AI로 만들었습니다</small>';
    S.play(b.fx || (b.ask ? 'ask' : 'beat')); speak(); let over = '';
    if (b.board) { const d = b.board, bs = d.b.map(x => Object.assign({}, x, { cut: x.k === d.cut })); span().board(Object.assign({ low: true, fresh: !(prev && prev.board && prev.board.said), cutAt: d.cut ? performance.now() + 900 : 0 }, d)); if (d.cut) setTimeout(() => S.play('crash'), 900); over = board(bs, '', '', x => x.k === d.bar ? '방금 건넌 다리' : seat(d.said)(x), pot, true); }
    else if (b.cross) { const c = b.cross, a = sched({ list: [c] }).a[0], t0 = performance.now(); span().cross(Object.assign({}, c, { at: c.stay ? 1e9 : a.at }), () => c.stay ? 1e6 : performance.now() - t0); if (b.tag) over = `<div class="tg">${b.tag.map(x => `<b>${x}</b>`).join('')}</div>`; if (!c.stay) setTimeout(() => { if (G.phase === 'brief' && all[G.beat].say === b.say) S.play(c.ok ? 'good' : 'crash'); }, a.at); }
    else bg(b.img);
    enter(`${b.recap ? rules(G.set.bonus) : ''}${over}<div class="cap${b.ask ? ' ask' : ''}">${res}<p>${b.say}</p></div>`); $('.stage').classList.toggle('dark', !!b.recap); $('.stage').classList.toggle('flat', !!b.board);
  }
  /* 시간에 따라 바뀌는 장면 */
  function frame() {
    const t = $('#top time'), sec = Math.ceil(leftMs() / 1000), timed = ['talk', 'pick'].includes(G.phase), tx = timed && (G.endAt || G.paused) ? `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}` : '';
    if (t && t.textContent !== tx) { t.textContent = tx; t.className = sec <= 5 && !G.paused ? 'hot' : G.paused ? 'pz' : ''; if (timed && sec <= 5 && sec > 0 && !G.paused) S.play('tick'); }
    if (G.phase !== 'brief') { $('.stage').classList.toggle('dark', ['lobby', 'rank'].includes(G.phase) && !(solo && G.phase === 'lobby') || (G.phase === 'final' && G.step === 1)); $('.stage').classList.toggle('flat', ['talk', 'pick'].includes(G.phase) || last.sub === 'sum'); }
    if (G.phase === 'cross') cross(); if (G.phase === 'rank') ranks(); if (G.phase === 'final') final();
  }
  const swap = (key, h, snd) => { if (last.sub === key) return false; last.sub = key; enter(h, snd); return true; };
  function cross() {
    const t = passed(), o = G.out, c = sched(o), i = c.a.findIndex(a => t < a.stop), a = c.a[i];
    if (!a) {
      const n = {}, gone = o.list.filter(b => !b.ok).map(b => b.k), cut = (G.bridges.find(b => b.cut) || {}).k, by = k => o.list.find(b => b.k === k); o.list.forEach(b => { n[b.k] = b.ok ? b.n : 0; });
      if (last.sub !== 'sum') span().board({ b: G.bridges, said: n, gone, cut, fresh: true });
      const head = o.whole ? '모두 무사히 건넜습니다' : `다리 ${o.fell}개가 무너졌습니다`, broke = o.broke ? `말한 것과 다른 다리로 간 사람 ${o.broke}명` : '모두 말한 다리로 갔습니다';
      return swap('sum', board(G.bridges, head, o.whole ? `약속을 지킨 사람은 ${o.bonus}코인을 더 받습니다. ${o.broke ? broke : ''}` : broke, b => b.cut ? '끊어졌습니다' : by(b.k).ok ? `${by(b.k).n}명이 건넜습니다` : `<em class="hot">${by(b.k).n}명이 떨어졌습니다</em>`, b => by(b.k) && by(b.k).each ? `+${by(b.k).each}` : ''), o.whole ? 'win' : 'wind');
    }
    const x = t - a.start, done = t >= a.at, name = E.KIND[a.k].name; if (last.on !== G.round + a.k + G.practice) { last.on = G.round + a.k + G.practice; last.cn = 0; span().cross(Object.assign({}, a, { at: a.at - a.start }), () => passed() - a.start); } else bg('cv');
    if (done) return swap('d' + i, `<div class="cr"><h1${a.ok ? '' : ' class="hot"'}>${!a.n ? '아무도 오르지 않았습니다' : a.ok ? '버텼습니다' : '무너졌습니다'}</h1><p>${!a.n ? '&nbsp;' : a.ok ? `한 사람에 ${a.each}코인` : `${a.n}명 모두 0코인`}</p></div>`, !a.n ? 'wind' : a.ok ? 'good' : 'crash');
    const n = Math.min(a.n, Math.max(0, Math.floor((x - 700 - App.WALK * .35) / gap(a.n)) + 1)), h = `<div class="cr num"><h1${n > a.cap ? ' class="hot"' : ''}>${n}<i>명</i></h1><p>${name}, ${a.cap}명까지</p></div>`;
    if (swap('u' + i, h, 'beat')) $('#scene')._h = h; else { const was = last.cn; if (put('#scene', h)) $('#scene').className = ''; if (n > was) S.play(n > a.cap ? 'creak' : 'step'); } last.cn = n;
  }
  const nm = r => r && G.players[r.id] ? esc(G.players[r.id].name) : '';
  const row = (r, k) => { const mv = r.prev ? r.prev - r.rank : 0; return `<li style="--i:${k}"><i>${r.rank}</i><b>${nm(r)}</b><em>${mv ? `${Math.abs(mv)}계단 ${mv > 0 ? '상승' : '하락'}` : ''}</em><strong>${r.coins}</strong></li>`; };
  function ranks() {
    bg('hero'); const all = G.set.all, pg = all ? Math.min(pages() - 1, Math.floor(passed() / 4500)) : 0, a = all ? G.ranks.slice(pg * 10, pg * 10 + 10) : G.ranks.slice(0, 5);
    swap('r' + pg, `<div class="board${all ? ' two' : ''}"><h1>${G.round}라운드까지의 순위</h1><ol>${a.map(row).join('')}</ol></div>`, 'rank');
  }
  function final() {
    const T = G.ranks.slice(0, 3);
    if (G.step === 1) { bg('hero'); return swap('f1', `<div class="aw">${E.awards(G).map(x => `<div><span>${x[0]}</span><b>${esc(x[1])}</b><small>${x[2]}</small></div>`).join('')}</div>`, 'rank'); }
    if (G.step === 2) { bg('broken'); return swap('f2', line('말한 대로 하기 어려웠던 순간은 언제였나요?', '그때 무엇이 마음을 움직였나요?'), 'ask'); }
    bg('far'); swap('f0', `<div class="pod">${[1, 0, 2].map(i => T[i] ? `<div class="s${i}"><b>${nm(T[i])}</b><span>${T[i].coins}코인</span></div>` : '').join('')}</div>`, 'win');
  }
  function speak() { const all = briefing(G.set), b = all[G.beat]; Voice.play(G.beat, b.vo || b.say, all.length); }

  /* ---------- 아래쪽 조작 줄 ---------- */
  function bar() {
    const P = G.phase, few = P === 'lobby' && E.active(G).length < E.MIN, b = (a, t, c) => `<button data-a="${a}"${c || ''}>${t}</button>`;
    const end = P === 'brief' && G.beat === briefing(G.set).length - 1, nx = end ? '연습 시작' : P === 'final' && G.step === 2 ? '처음으로' : P === 'cross' && G.last ? '최종 결과' : KEY[P];
    put('#bar', `${b('set', '설정')}${b('leave', '게임 고르기')}${b('full', '전체 화면')}${b('mute', S.isOn() ? '소리 끄기' : '소리 켜기')}${P === 'brief' && S.isOn() ? b('voice', Voice.isOn() ? '더빙 끄기' : '더빙 켜기') : ''}<span></span>${P === 'lobby' ? b('skip', '설명 없이 시작', few ? ' disabled' : '') : ''}${P === 'brief' ? b('skip', '설명 건너뛰기') + b('back', '이전 설명', ` class="prev"${G.beat ? '' : ' disabled'}`) : ''}${P === 'pdone' || (G.practice && P !== 'brief' && P !== 'lobby') ? b('rebrief', '설명 다시 보기') : ''}${G.paused || G.endAt ? b('pause', G.paused ? '계속' : '멈추기') : ''}${b('next', nx, ` class="go"${few ? ' disabled' : ''}`)}`);
  }
  function idle() { let t; const f = () => { document.body.classList.remove('idle'); clearTimeout(t); t = setTimeout(() => document.body.classList.add('idle'), 4000); }; ['pointermove', 'pointerdown', 'keydown'].forEach(e => addEventListener(e, f)); f(); }
  addEventListener('keydown', e => { if (!G || /INPUT|BUTTON/.test(e.target.tagName)) return; if (!$('#sheet').hidden) { if (e.key === 'Escape') sheet(''); return; } if (e.key === ' ' || e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); next(); } if (e.key === '-') addTime(-10); if (e.key === '+' || e.key === '=') addTime(10); if (e.key === 'ArrowLeft' || e.key === 'PageUp') back(); });

  /* ---------- 설정: 인원에 맞춘 조절 ---------- */
  const LV = ['넉넉함', '보통', '빠듯함'];
  function settings() {
    const s = G.set, n = E.active(G).length, st = (k, t, v) => `<div class="st"><span>${t}</span><button data-a="adj" data-v="${k}|-1" aria-label="${t} 줄이기">−</button><b>${v}</b><button data-a="adj" data-v="${k}|1" aria-label="${t} 늘리기">+</button></div>`, tg = (k, t, a, b) => `<div class="st"><span>${t}</span><button class="w" data-a="tog" data-v="${k}">${s[k] ? a : b}</button></div>`;
    const body = tab === 0 ? `<p class="now">지금 ${n}명${n >= E.MIN ? `, 다리 ${n < 10 ? 3 : 4}개에 자리는 모두 ${n + E.spare(G, n)}개입니다.` : ''}</p>${st('rounds', '라운드 수', s.rounds)}${st('level', '자리 여유', LV[s.level])}${st('bonus', '약속을 지킨 코인', s.bonus)}${st('talk', '약속 시간', s.times.talk + '초')}${st('pick', '고르는 시간', s.times.pick + '초')}${tg('all', '순위 공개', '전체', '5위까지')}<p class="fine">인원이 바뀌면 다리와 코인은 저절로 맞춰집니다. 바꾼 값은 다음 라운드부터 적용됩니다.</p>`
      : `<div class="bots"><button data-a="bot" data-v="1">가상 학생 1명 추가</button><button data-a="bot" data-v="5">5명 추가</button><button data-a="nobot">모두 빼기</button></div><ul class="ros">${E.list(G).map(x => `<li class="${x.rest || !(x.on || x.bot) ? 'off' : ''}"><b>${esc(x.name)}</b><small>${x.rest ? '쉬는 중' : x.bot ? '가상' : x.on ? '' : '끊김'}</small><button data-a="rest" data-v="${x.id}">${x.rest ? '참가' : '쉬기'}</button><button data-a="kick" data-v="${x.id}">내보내기</button></li>`).join('') || '<li>아직 아무도 없습니다</li>'}</ul>`;
    sheet(`<div class="tabs"><button data-a="tab" data-v="0" class="${tab ? '' : 'on'}">인원과 규칙</button><button data-a="tab" data-v="1" class="${tab ? 'on' : ''}">참가자</button><button data-a="close" class="x">닫기</button></div>${body}`);
  }
  const chg = f => (v, b) => { if (!G) return; f(v, b); push(); settings(); };
  const keep = () => { if (!solo) LS.set('set', JSON.parse(JSON.stringify(G.set))); };
  Object.assign(acts, {
    next: () => G && next(), back: () => back(), rebrief: () => rebrief(), time: (v, b) => { if (b) b.blur(); addTime(+v); }, pause: () => pause(), leave: () => { if (window.FB_PREVIEW) location.reload(); else location.href = location.pathname; }, set: () => settings(), tab: v => { tab = +v; settings(); },
    skip: () => round(false), mute: () => { if (!S.toggle()) Voice.stop(); else if (G.phase === 'brief') speak(); bar(); }, voice: () => { if (Voice.toggle()) speak(); bar(); },
    bot: chg(v => addBots(Math.min(+v, E.MAX - G.order.length))), nobot: chg(() => E.list(G).filter(p => p.bot).forEach(p => E.removePlayer(G, p.id))),
    rest: chg(v => { const p = G.players[v]; if (p) { p.rest = !p.rest; E.joinRound(G, v); } }), kick: chg(v => E.removePlayer(G, v)), tog: chg(k => { G.set[k] = !G.set[k]; keep(); }),
    adj: chg(v => {
      const [k, d0] = v.split('|'), d = +d0, s = G.set, cl = (x, a, b) => Math.max(a, Math.min(b, x));
      if (k === 'rounds') s.rounds = cl(s.rounds + d, Math.max(2, G.round), 10); if (k === 'level') s.level = cl(s.level + d, 0, 2); if (k === 'bonus') s.bonus = cl(s.bonus + d * 2, 0, 30);
      if (k === 'talk') s.times.talk = cl(s.times.talk + d * 15, 30, 300); if (k === 'pick') s.times.pick = cl(s.times.pick + d * 5, 10, 120); keep();
    })
  });
  window.Host = { open, push, saved: () => { const s = LS.get('host'); return s && Date.now() - s.at < 8 * 3600e3 ? s : null; }, state: () => G };
})();
