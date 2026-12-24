/* 진행 화면: 교실 TV에 띄우는 화면이자 선생님이 넘기는 화면. 게임의 모든 상태를 가진다.
   누가 빼돌렸는지는 이 화면 어디에도 이름으로 나오지 않는다. */
(function () {
  'use strict';
  const { $, params, esc, LS, SS, toast, sheet, acts, put, gate, rules } = App, E = Engine, S = Sound;
  const OPEN = 7000, DOOR = 8500, COUNT = 6500, LAST = 15500, TOLL = 5500;   /* 학생 기기에서 열리는 시간, 문 장면, 마지막 세기, 마지막 문 장면, 대가를 치르는 장면(ms) */
  const NAMES = ['가온', '나래', '다온', '라온', '마루', '바다', '새벽', '아라', '자람', '찬솔', '하늘', '해솔', '보람', '이든', '윤슬', '도담', '슬기', '한결', '가람', '누리', '은별', '소담', '예솔', '태오', '시우', '채운', '하람', '미르', '단비', '초롱'];
  const KEY = { lobby: '게임 설명 시작', brief: '다음', pdone: '1라운드 시작', pick: '짝 정하기', talk: '이야기 마감', choose: '선택 마감', reveal: '건너뛰기', rank: '다음 라운드', final: '다음' };
  let G, net, room = '', solo = false, dirty = false, saveAt = 0, savedAs = '', tab = 0, voice = LS.get('voice') !== 0, last = {}, okAt = 0;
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
    $('#app').innerHTML = `<div class="stage"><div id="bg"></div><div id="gate" hidden></div><div class="veil"></div><header id="top"></header><main id="scene"></main></div>${solo ? '<aside><p>학생 기기</p><iframe name="s1" title="학생 기기 화면" src="' + 'student.html' + '"></iframe></aside>' : ''}<nav id="bar"></nav>`;
    App.loadGate(); if (solo) addBots(11);
    clock(); idle(); push(); if (sv) toast('이어서 열었습니다. 학생들이 다시 연결되면 계속을 누르세요.');
  }
  function clock() {                                        /* 창이 가려져도 늦어지지 않게 Worker로 시간을 잰다 */
    try { const w = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),200)'], { type: 'text/javascript' }))); w.onmessage = beat; w.onerror = () => setInterval(beat, 200); } catch (_) { setInterval(beat, 200); }
    addEventListener('beforeunload', e => { if (solo) return; save(true); if (!['lobby', 'final'].includes(G.phase)) { e.preventDefault(); e.returnValue = ''; } });
  }
  /* 단계가 바뀌면 바로, 그 밖에는 1.5초마다 저장한다. 바뀐 직후 나가도 그 단계에서 이어진다 */
  function save(now) { if (solo || !G) return; const k = [G.phase, G.round, G.practice, G.beat, G.step].join(); if (!now && k === savedAs && Date.now() - saveAt < 1500) return; savedAs = k; saveAt = Date.now(); LS.set('host', { room, G, tok, at: saveAt }); }
  function away(pid) { const p = G.players[pid]; if (p && ![...conns.values()].some(c => c.pid === pid)) p.on = false; }
  const addBots = n => { for (let i = 0; i < n; i++) { const used = E.list(G).map(p => p.name), f = NAMES.filter(x => !used.includes(x)); const p = E.addPlayer(G, (f.length ? f : NAMES)[Math.floor(Math.random() * (f.length || NAMES.length))], true); E.joinRound(G, p.id); } };

  /* ---------- 시간 ---------- */
  const now = () => Date.now(), leftMs = () => G.paused ? G.left : G.endAt ? Math.max(0, G.endAt - now()) : 0;
  const pages = () => G.set.all ? Math.ceil(G.ranks.length / 10) : 1;
  const dur = () => ({ reveal: OPEN + (G.last ? LAST + (G.out && G.out.toll ? TOLL : 0) : DOOR), rank: G.set.all ? pages() * 4500 + 6000 : 12000 }[G.phase] || (G.set.times[G.phase] || 0) * 1000);
  function arm() { const d = dur(); G.paused = false; G.left = 0; G.span = d; G.endAt = d ? now() + d : 0; G.step = 0; G.hold = false; okAt = 0; }
  const TIMED = ['pick', 'talk', 'choose'], STEP = 10000, LOW = 5000, HIGH = 600000;
  /* 선생님이 남은 시간을 늘리고 줄인다. 늘린 뒤에는 모두 골라도 저절로 마감하지 않는다(G.hold) */
  function addTime(d) {
    if (!TIMED.includes(G.phase) || !(G.endAt || G.paused)) return; const a = leftMs(), b = d > 0 ? Math.max(a, Math.min(HIGH, a + STEP)) : Math.min(a, Math.max(LOW, a - STEP));
    if (a === b) return toast(d > 0 ? '10분까지 늘릴 수 있습니다.' : `바로 끝내려면 ${KEY[G.phase]} 단추를 누르세요.`);
    if (d > 0) G.hold = true; G.span += b - a; if (G.paused) G.left = b; else G.endAt = now() + b; push();
  }
  const passed = () => (G.span || 0) - leftMs();
  function beat() {
    const t = now();
    for (const [k, c] of conns) if (!solo && t - c.last > 13000) { conns.delete(k); sent.delete(k); net.drop(k); away(c.pid); dirty = true; }
    if (!G.paused && ['pick', 'talk', 'choose'].includes(G.phase)) botTurn(t);
    if (G.endAt && !G.paused) {
      const pr = E.progress(G), full = !G.hold && pr && pr[1] && pr[0] === pr[1];
      if (full && (G.phase !== 'pick' || E.settled(G))) { if (G.endAt - t > 2600) { G.endAt = t + 2000; dirty = true; } }
      else if (full && G.phase === 'pick') { okAt = okAt || t; if (t - okAt > 4000 && G.endAt - t > 10500) { G.endAt = t + 10000; dirty = true; } }   /* 모두 골랐지만 엇갈린 사람이 있으면 다시 고를 시간을 준다 */
      else okAt = 0;
      if (t >= G.endAt) step();
    }
    if (dirty) push(); else { frame(); save(); }
  }
  function botTurn(t) {
    for (const id of E.inRound(G)) {
      const p = G.players[id], h = G.hand[id]; if (!p || !p.bot) continue; const key = G.phase + G.round + G.practice + id, w = { pick: [2500, 12000], talk: [5000, 9000], choose: [2500, 7000] }[G.phase];
      if (!bots[key]) bots[key] = t + w[0] + Math.random() * w[1]; if (t < bots[key]) continue;
      if (G.phase === 'pick') { if (!h.any && !E.mutual(G, id)) { const was = h.to; E.botPick(G, id, Math.random); if (h.to !== was || h.any) dirty = true; } bots[key] = t + 2500 + Math.random() * 3000; }
      else if (G.phase === 'talk' && !h.talk) { E.talked(G, id); dirty = true; } else if (G.phase === 'choose' && !h.act) { E.botAct(G, id, Math.random); dirty = true; }
    }
  }

  /* ---------- 진행 ---------- */
  function step() {
    const r = E.next(G); if (r === null) { G.paused = true; G.left = 1000; G.endAt = 0; toast('참가자가 4명보다 적습니다.'); return push(); }
    if (r === 'reveal') E.botLearn(G, Math.random); arm(); push();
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
    if (m.k === 'pick') E.pick(G, id, m.to == null ? null : String(m.to)); else if (m.k === 'talk') E.talked(G, id); else if (m.k === 'act') E.act(G, id, m.a);
    else if (m.k === 'quiz' && G.phase === 'brief') { const q = G.quiz[G.beat] || (G.quiz[G.beat] = {}); if (m.b === G.beat && q[id] == null) q[id] = m.a ? 1 : 0; } else return;
    dirty = true;
  }

  /* ---------- 학생에게 보낼 것: 자기 선택과, 공개된 뒤 자기 짝의 선택만 ---------- */
  function forPlayer(id) {
    const P = G.phase, p = G.players[id], s = { phase: P, round: G.round, prac: G.practice, last: G.last, name: p.name, rest: p.rest, paused: G.paused }, h = G.hand[id], nm = i => G.players[i] ? G.players[i].name : '';
    if (P === 'brief') { const b = briefing(G.set)[G.beat]; s.beat = G.beat; if (b.ask) { s.ask = b.ask; s.mine = (G.quiz[G.beat] || {})[id]; } return s; }
    if (P !== 'reveal') { s.coins = p.coins; s.loot = p.loot; s.steals = p.steals; }     /* 공개 중에는 점수를 미리 보내지 않는다 */
    s.limit = E.limit(G);
    s.in = !!h;
    if (h && P === 'pick') {
      const rec = G.last && G.set.record; s.to = h.to; s.toName = h.to ? nm(h.to) : ''; s.any = h.any; s.both = E.mutual(G, id);
      s.who = E.choices(G, id).filter(i => G.players[i].on || G.players[i].bot).map(i => ({ id: i, name: nm(i), rec: rec ? G.players[i].steals : -1 })).sort((a, b) => a.name.localeCompare(b.name, 'ko')); if (rec) s.rec = p.steals;
    }
    if (h && ['talk', 'choose', 'reveal'].includes(P)) {
      const g = E.group(G, id), m = E.mates(G, id); if (!g) { s.in = false; return s; } s.mates = m.map(nm); s.box = g.box; s.share = g.share;
      if (P === 'talk') s.talk = h.talk; if (P === 'choose') s.act = h.act; if (P === 'choose' && G.last) s.need = E.need(G, E.inRound(G).length);
      if (P === 'reveal' && G.res && G.res[id]) { const r = G.res[id]; s.res = { act: r.act, got: r.got, alone: r.alone, mates: m.filter(i => G.res[i]).map(i => ({ name: nm(i), act: G.res[i].act })) }; }
    }
    if ((P === 'rank' || P === 'final') && G.ranks.length) { const r = G.ranks.find(r => r.id === id); if (r) { s.rank = r.rank; s.n = G.ranks.length; } if (P === 'final') { s.ok = G.out && G.out.ok; s.lost = p.lost || 0; } }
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
    const gt = $('#gate'); gt.hidden = name !== 'gate'; if (last.bg === name) return; last.bg = name; if (name === 'gate') { gate(gt); return; }
    const w = $('#bg'), old = [...w.children], d = document.createElement('div'); d.style.backgroundImage = `url(img/${name}.webp)`; w.append(d); requestAnimationFrame(() => requestAnimationFrame(() => d.classList.add('on'))); setTimeout(() => old.forEach(x => x.remove()), 1200);
  }
  const line = (h1, p) => `<div class="msg"><h1>${h1}</h1>${p ? `<p>${p}</p>` : ''}</div>`;
  const enter = (h, snd) => { const s = $('#scene'); s._h = null; s.className = ''; void s.offsetWidth; s.className = 'in'; s.innerHTML = h; if (snd) S.play(snd); };
  function render() {
    const P = G.phase, inR = ['pick', 'talk', 'choose', 'reveal', 'rank'].includes(P), pr = E.progress(G);
    document.body.dataset.p = P; if (P !== 'brief') S.hush();
    put('#top', `<span>${P === 'lobby' || P === 'final' || P === 'pdone' ? '' : P === 'brief' ? '게임 설명' : G.practice ? '연습' : inR ? (G.last ? '마지막 라운드' : `${G.round} / ${G.set.rounds} 라운드`) : ''}</span>${pr ? `<span class="cnt">${pr[0]} / ${pr[1]}명</span>` : ''}<time></time>`);
    bar(); const key = P + G.round + G.practice + G.beat + G.step; if (last.key !== key) { last.key = key; last.sub = ''; last.fresh = true; }
    const say = (img, h, snd) => { bg(img); if (last.fresh || last.h !== h) { const f = last.fresh; last.fresh = false; last.h = h; if (f) enter(h, snd); else put('#scene', h); } };
    const L = G.last;
    if (P === 'lobby') {
      const n = E.active(G).length;
      if (solo) say('hero', `<div class="name"><h1>두 개의 열쇠</h1><p>오른쪽 학생 기기로 직접 해 보세요.</p></div>`);
      else { if (last.link !== link()) { last.link = link(); const q = qrcode(0, 'M'); q.addData(last.link); q.make(); last.qr = q.createDataURL(8, 0); } say('hero', `<div class="lobby"><div class="name"><h1>두 개의 열쇠</h1><p>${n ? `${n}명이 들어왔습니다` : '기기로 들어오세요'}</p></div><div class="qr"><img src="${last.qr}" alt="입장 QR 코드"><b>${room}</b><small>${esc((window.HUB && HUB.site || location.host + location.pathname).replace(/\/(index\.html)?$/, ''))}</small></div></div>`); }
    } else if (P === 'brief') { if (last.fresh) { last.fresh = false; brief(); } }
    else if (P === 'pdone') say('hero', line('이제 진짜입니다', '모두 0코인에서 다시 시작합니다.'), 'beat');
    else if (P === 'pick') L && G.set.record ? say('wall', line('기록이 공개되었습니다', '누가 몇 번 빼돌렸는지 내 기기에서 확인하고 짝을 고르세요.'), 'ice') : say('crowd', line(L ? '마지막 짝을 찾으세요' : '짝을 찾으세요', '직접 찾아가 이야기하고, 기기에서 서로를 고르세요.'), 'beat');
    else if (P === 'talk') say('pair', line('약속하세요', L ? '마지막 상자는 두 배입니다.' : '지켜도 되고, 어겨도 됩니다.'), 'beat');
    else if (P === 'choose') { const n = E.inRound(G).length; say('box', L ? line(`${n}명 중 ${E.need(G, n)}명이 돌려야 합니다`, '모자라면 문은 열리지 않습니다.') : line('몰래 고르세요', '함께 돌릴까요, 빼돌릴까요?'), 'ask'); }
    frame();
  }
  /* 더빙: 장면이 바뀌면 앞 소리를 끊고 처음부터 읽는다 */
  const dub = () => { if (!voice) return S.hush(); const all = briefing(G.set); S.say(all[G.beat].v, (all[G.beat + 1] || {}).v); };
  function brief() {
    const all = briefing(G.set), b = all[G.beat], prev = all[G.beat - 1], pq = G.quiz[G.beat - 1]; let res = '';
    if (prev && prev.ask && pq) { const v = Object.values(pq); if (v.length) res = `<small>${v.length}명 중 ${v.filter(x => x === prev.ok).length}명이 맞혔습니다</small>`; }
    S.play(b.fx || (b.ask ? 'ask' : 'beat')); dub();
    const cap = `<div class="cap${b.ask ? ' ask' : ''}">${res}<p>${b.say}</p></div>`;
    bg(b.gate ? 'gate' : b.img); if (b.gate) { const g = gate($('#gate')); g.set(b.gate[0]); setTimeout(() => g.go(b.gate[1], 3200), 500); }
    enter(`${b.recap ? rules(E.count(E.limit(G))) : ''}${b.keys ? '<div class="duo"><figure><img src="img/ktrue.webp" alt=""><figcaption>함께 돌린다</figcaption></figure><figure><img src="img/kfalse.webp" alt=""><figcaption>빼돌린다</figcaption></figure></div>' : ''}${(b.on || []).map(([t, x, y, k]) => `<b class="ov ${k}" style="left:${x}%;top:${y}%">${t}</b>`).join('')}${cap}`);
    $('.stage').classList.toggle('dark', !!(b.recap || b.keys));
  }
  /* 시간에 따라 바뀌는 장면 */
  function frame() {
    const t = $('#top time'), sec = Math.ceil(leftMs() / 1000), timed = TIMED.includes(G.phase), tx = timed && (G.endAt || G.paused) ? `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}` : '';
    const bt = $('#bar time'); if (bt && bt.textContent !== tx) bt.textContent = tx;
    if (t && t.textContent !== tx) { t.textContent = tx; t.className = sec <= 5 && !G.paused ? 'hot' : G.paused ? 'pz' : ''; if (timed && sec <= 5 && sec > 0 && !G.paused) S.play('tick'); }
    if (G.phase !== 'brief') $('.stage').classList.toggle('dark', ['lobby', 'rank'].includes(G.phase) && !(solo && G.phase === 'lobby') || (G.phase === 'final' && (G.step === 1 || !(G.out && G.out.ok))));
    if (G.phase === 'reveal') reveal(); if (G.phase === 'rank') ranks(); if (G.phase === 'final') final();
  }
  const swap = (key, h, snd) => { if (last.sub === key) return false; last.sub = key; enter(h, snd); return true; };
  const PART = .8, pct = v => Math.round(v * PART * 100) + '%';   /* 문은 마지막 라운드에야 다 열리므로 그 전에는 80%까지만 보여 준다 */
  function reveal() {
    const t = passed(), o = G.out, g = gate($('#gate')), gone = o.takes ? `빼돌린 사람 ${o.takes}명` : '아무도 빼돌리지 않았습니다';
    if (t < OPEN) { bg('box'); return swap('open', line('열쇠가 돌아갑니다', '내 기기를 보세요.'), 'key'); }
    if (!G.last) {
      bg('gate'); if (swap('door', line(gone, G.practice ? '진짜 판에서는 함께 돌린 만큼 이 문이 열립니다.' : `모두의 문이 ${pct(o.to)} 열렸습니다.`), 'door')) { g.set(o.from * PART); setTimeout(() => g.go(o.to * PART, 2600), 300); } return;
    }
    const x = t - OPEN, k = Math.min(1, x / COUNT), n = Math.floor(o.turns * (1 - (1 - k) ** 1.6) + 1e-6);
    if (x < COUNT + 800) { bg('gate'); if (swap('count', line('', ''), 'ask')) g.set(o.from * PART); if (last.n !== n) { last.n = n; if (n) S.play('tick'); } const s = $('#scene .msg'); if (s) put(s, `<h1 class="num">${k < 1 ? n : o.turns}<i>명이 돌렸습니다</i></h1><p>${o.need}명이면 문이 열립니다.</p>`); return; }
    if (o.toll && x > LAST - 1500) { bg('toll'); return swap('toll', line('대가를 두고 나갑니다', `${E.count(o.limit)} 이상 빼돌린 ${o.toll}명은 빼돌린 코인의 절반을 잃습니다.`), 'bad'); }
    if (o.ok) { bg('gate'); if (swap('win', line('문이 열렸습니다', `함께 돌린 ${o.turns}명이 모두를 살렸습니다.`), 'door')) g.go(1, 4200); }
    else { bg('shut'); swap('shut', line('문은 열리지 않았습니다', '빼돌린 코인은 전부, 나머지는 절반을 잃습니다.'), 'ice'); }
  }
  const nm = r => r && G.players[r.id] ? esc(G.players[r.id].name) : '';
  const row = (r, k) => { const mv = r.prev ? r.prev - r.rank : 0; return `<li style="--i:${k}"><i>${r.rank}</i><b>${nm(r)}</b><em>${mv ? `${Math.abs(mv)}계단 ${mv > 0 ? '상승' : '하락'}` : ''}</em><strong>${r.coins}</strong></li>`; };
  function ranks() {
    bg('hero'); const all = G.set.all, pg = all ? Math.min(pages() - 1, Math.floor(passed() / 4500)) : 0, a = all ? G.ranks.slice(pg * 10, pg * 10 + 10) : G.ranks.slice(0, 5);
    swap('r' + pg, `<div class="board${all ? ' two' : ''}"><h1>${G.round}라운드까지의 순위</h1><ol>${a.map(row).join('')}</ol></div>`, 'rank');
  }
  function final() {
    const ok = G.out && G.out.ok, T = G.ranks.slice(0, 3);
    if (G.step === 1) { bg('hero'); return swap('f1', `<div class="aw">${E.awards(G).map(x => `<div><span>${x[0]}</span><b>${esc(x[1])}</b><small>${x[2]}</small></div>`).join('')}</div>`, 'rank'); }
    if (G.step === 2) { bg('pair'); return swap('f2', line('무엇이 약속을 지키게 했나요?', '무엇이 약속을 어기게 했나요?'), 'ask'); }
    if (ok) { bg('exit'); swap('f0', `<div class="pod">${[1, 0, 2].map(i => T[i] ? `<div class="s${i}"><b>${nm(T[i])}</b><span>${T[i].coins}코인</span></div>` : '').join('')}</div>`, 'win'); }
    else { bg('shut'); swap('f0', `<div class="board"><h1>갇힌 채 남은 코인</h1><ol>${T.map((r, k) => row(Object.assign({}, r, { prev: 0 }), k)).join('')}</ol></div>`, 'rank'); }
  }

  /* ---------- 아래쪽 조작 줄 ---------- */
  function bar() {
    const P = G.phase, few = P === 'lobby' && E.active(G).length < E.MIN, b = (a, t, c) => `<button data-a="${a}"${c || ''}>${t}</button>`;
    const end = P === 'brief' && G.beat === briefing(G.set).length - 1, nx = end ? '연습 시작' : P === 'final' && G.step === 2 ? '처음으로' : P === 'reveal' && G.last ? '최종 결과' : KEY[P];
    put('#bar', `${b('set', '설정')}${b('leave', '게임 고르기')}${b('full', '전체 화면')}${b('mute', S.isOn() ? '소리 끄기' : '소리 켜기')}${P === 'brief' ? b('voice', voice ? '더빙 끄기' : '더빙 켜기') : ''}<span></span>${P === 'lobby' ? b('skip', '설명 없이 시작', few ? ' disabled' : '') : ''}${P === 'brief' ? b('skip', '설명 건너뛰기') + b('back', '이전 설명', ` class="bk"${G.beat ? '' : ' disabled'}`) : ''}${G.paused || G.endAt ? b('pause', G.paused ? '계속' : '멈추기') : ''}${TIMED.includes(P) && (G.endAt || G.paused) ? `<div class="tm">${b('less', '−10초', ' aria-label="남은 시간 10초 빼기"')}<time></time>${b('more', '+10초', ' aria-label="남은 시간 10초 추가"')}</div>` : ''}${b('next', nx, ` class="go"${few ? ' disabled' : ''}`)}`);
  }
  function idle() { let t; const f = () => { document.body.classList.remove('idle'); clearTimeout(t); t = setTimeout(() => document.body.classList.add('idle'), 4000); }; ['pointermove', 'pointerdown', 'keydown'].forEach(e => addEventListener(e, f)); f(); }
  addEventListener('keydown', e => { if (!G || e.target.tagName === 'INPUT' || (e.target.tagName === 'BUTTON' && e.key === ' ')) return; if (!$('#sheet').hidden) { if (e.key === 'Escape') sheet(''); return; } if (e.key === ' ' || e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); next(); } if (e.key === 'ArrowLeft' || e.key === 'PageUp') back(); if (e.key === '-') addTime(-1); if (e.key === '+' || e.key === '=') addTime(1); });

  addEventListener('click', e => { const b = e.detail && e.target.closest && e.target.closest('#bar button'); if (b) b.blur(); });   /* 누른 단추에 스페이스바가 남지 않게 */

  /* ---------- 설정: 인원에 맞춘 조절 ---------- */
  const LV = ['쉬움', '보통', '어려움'];
  function settings() {
    const s = G.set, n = E.active(G).length, st = (k, t, v) => `<div class="st"><span>${t}</span><button data-a="adj" data-v="${k}|-1" aria-label="${t} 줄이기">−</button><b>${v}</b><button data-a="adj" data-v="${k}|1" aria-label="${t} 늘리기">+</button></div>`, tg = (k, t, a, b) => `<div class="st"><span>${t}</span><button class="w" data-a="tog" data-v="${k}">${s[k] ? a : b}</button></div>`;
    const need = v => { const [a, b] = E.LEVEL[s.level]; return Math.ceil(n * (a - b * v) - 1e-9); }, tri = n % 2 ? `두 명씩 ${(n - 3) / 2}조와 세 명 1조` : `두 명씩 ${n / 2}조`;
    const body = tab === 0 ? `<p class="now">지금 ${n}명${n >= E.MIN ? `, ${tri}. 마지막에 ${need(1)}~${need(0)}명이 함께 돌리면 문이 열립니다.` : ''}</p>${st('rounds', '라운드 수', s.rounds)}${st('level', '문 난이도', LV[s.level])}${st('box', '상자 속 코인', s.box === 1 ? '보통' : s.box + '배')}${st('pick', '짝 찾는 시간', s.times.pick + '초')}${st('talk', '이야기 시간', s.times.talk + '초')}${tg('record', '마지막 기록 공개', '공개', '숨김')}${tg('all', '순위 공개', '전체', '5위까지')}<p class="fine">인원이 바뀌면 조와 문은 저절로 맞춰집니다. 바꾼 값은 다음 라운드부터 적용됩니다. 지금은 ${E.count(E.limit(G))} 이상 빼돌리면 문이 열려도 빼돌린 코인의 절반을 잃습니다.</p>`
      : `<div class="bots"><button data-a="bot" data-v="1">가상 학생 1명 추가</button><button data-a="bot" data-v="5">5명 추가</button><button data-a="nobot">모두 빼기</button></div><ul class="ros">${E.list(G).map(x => `<li class="${x.rest || !(x.on || x.bot) ? 'off' : ''}"><b>${esc(x.name)}</b><small>${x.rest ? '쉬는 중' : x.bot ? '가상' : x.on ? '' : '끊김'}</small><button data-a="rest" data-v="${x.id}">${x.rest ? '참가' : '쉬기'}</button><button data-a="kick" data-v="${x.id}">내보내기</button></li>`).join('') || '<li>아직 아무도 없습니다</li>'}</ul>`;
    sheet(`<div class="tabs"><button data-a="tab" data-v="0" class="${tab ? '' : 'on'}">인원과 규칙</button><button data-a="tab" data-v="1" class="${tab ? 'on' : ''}">참가자</button><button data-a="close" class="x">닫기</button></div>${body}`);
  }
  const chg = f => (v, b) => { if (!G) return; f(v, b); push(); settings(); };
  const keep = () => { if (!solo) LS.set('set', JSON.parse(JSON.stringify(G.set))); };
  Object.assign(acts, {
    next: () => G && next(), back: () => back(), pause: () => pause(), less: () => addTime(-1), more: () => addTime(1), leave: () => { if (window.TK_PREVIEW) location.reload(); else location.href = location.pathname; }, set: () => settings(), tab: v => { tab = +v; settings(); },
    skip: () => round(false), mute: () => { if (S.toggle() && G.phase === 'brief') dub(); bar(); }, voice: () => { voice = !voice; LS.set('voice', voice ? 1 : 0); dub(); bar(); },
    bot: chg(v => addBots(Math.min(+v, E.MAX - G.order.length))), nobot: chg(() => E.list(G).filter(p => p.bot).forEach(p => E.removePlayer(G, p.id))),
    rest: chg(v => { const p = G.players[v]; if (p) { p.rest = !p.rest; E.joinRound(G, v); } }), kick: chg(v => E.removePlayer(G, v)), tog: chg(k => { G.set[k] = !G.set[k]; keep(); }),
    adj: chg(v => {
      const [k, d0] = v.split('|'), d = +d0, s = G.set, cl = (x, a, b) => Math.max(a, Math.min(b, x));
      if (k === 'rounds') s.rounds = cl(s.rounds + d, Math.max(2, G.round), 10); if (k === 'level') s.level = cl(s.level + d, 0, 2); if (k === 'box') s.box = cl(s.box + d, 1, 5);
      if (k === 'pick') s.times.pick = cl(s.times.pick + d * 15, 30, 300); if (k === 'talk') s.times.talk = cl(s.times.talk + d * 15, 15, 300); keep();
    })
  });
  window.Host = { open, saved: () => { const s = LS.get('host'); return s && Date.now() - s.at < 8 * 3600e3 ? s : null; }, state: () => G };
})();
