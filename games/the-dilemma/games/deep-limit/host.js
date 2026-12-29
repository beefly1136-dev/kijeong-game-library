/* 진행 화면: 교실 TV에 띄우는 화면이자 선생님이 넘기는 화면. 게임의 모든 상태를 가진다.
   진짜 한계와 학생이 받은 단서는 부서지거나 모두 올라올 때까지 이 화면에 나오지 않는다. */
(function () {
  'use strict';
  const { $, params, esc, LS, SS, toast, sheet, acts, put, rules, iga, ro } = App, E = Engine, S = Sound;
  const RISE = 2600, FALL = 3400, BREAK = 4600, GEM = 5000;   /* 캡슐이 올라가는 시간, 한 칸 내려가는 시간, 부서지는(모두 올라온) 장면, 보물 장면(ms) */
  const NAMES = ['가온', '나래', '다온', '라온', '마루', '바다', '새벽', '아라', '자람', '찬솔', '하늘', '해솔', '보람', '이든', '윤슬', '도담', '슬기', '한결', '가람', '누리', '은별', '소담', '예솔', '태오', '시우', '채운', '하람', '미르', '단비', '초롱'];
  const KEY = { lobby: '게임 설명 시작', brief: '다음', pdone: '1라운드 시작', talk: '교환 마감', choose: '선택 마감', sink: '건너뛰기', over: '건너뛰기', rank: '다음 라운드', final: '다음' };
  let G, net, room = '', solo = false, dirty = false, saveAt = 0, savedAs = '', autoAt = 0, tab = 0, voice = LS.get('voice') !== 0, last = {};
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
    $('#app').innerHTML = `<div class="stage"><div id="bg"></div><div id="dive" hidden></div><div class="veil"></div><header id="top"></header><main id="scene"></main></div>${solo ? '<aside><p>학생 기기</p><iframe name="s1" title="학생 기기 화면" src="' + 'student.html' + '"></iframe></aside>' : ''}<nav id="bar"></nav>`;
    dive.load(); if (solo) addBots(11);
    clock(); idle(); push(); if (sv) toast('이어서 열었습니다. 학생들이 다시 연결되면 계속을 누르세요.');
  }
  function clock() {                                        /* 창이 가려져도 늦어지지 않게 Worker로 시간을 잰다 */
    try { const w = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),200)'], { type: 'text/javascript' }))); w.onmessage = beat; w.onerror = () => setInterval(beat, 200); } catch (_) { setInterval(beat, 200); }
    addEventListener('beforeunload', e => { if (solo) return; save(true); if (!['lobby', 'final'].includes(G.phase)) { e.preventDefault(); e.returnValue = ''; } });
  }
  /* 단계가 바뀌면 바로, 그 밖에는 1.5초마다 저장한다. 바뀐 직후 나가도 그 단계에서 이어진다 */
  function save(now) { if (solo || !G) return; const k = [G.phase, G.round, G.practice, G.depth, G.mid, G.beat, G.step].join(); if (!now && k === savedAs && Date.now() - saveAt < 1500) return; savedAs = k; saveAt = Date.now(); LS.set('host', { room, G, tok, at: saveAt }); }
  function away(pid) { const p = G.players[pid]; if (p && ![...conns.values()].some(c => c.pid === pid)) p.on = false; }
  const addBots = n => { for (let i = 0; i < n; i++) { const used = E.list(G).map(p => p.name), f = NAMES.filter(x => !used.includes(x)); const p = E.addPlayer(G, (f.length ? f : NAMES)[Math.floor(Math.random() * (f.length || NAMES.length))], true); E.joinRound(G, p.id); } };

  /* ---------- 시간 ---------- */
  const now = () => Date.now(), leftMs = () => G.paused ? G.left : G.endAt ? Math.max(0, G.endAt - now()) : 0;
  const pages = () => G.set.all ? Math.ceil(G.ranks.length / 10) : 1;
  const dur = () => ({ sink: G.gone ? (G.gone.ids.length ? RISE : 1500) + (G.gone.stay ? FALL : 0) : 0, over: BREAK + (G.out && G.out.top ? GEM : 0), rank: G.set.all ? pages() * 4500 + 6000 : 11000 }[G.phase] || (G.set.times[G.phase === 'talk' && G.mid ? 'mid' : G.phase] || 0) * 1000);
  function arm() { const d = dur(); G.paused = false; G.left = 0; G.span = d; G.endAt = d ? now() + d : 0; G.step = 0; G.hold = false; }
  const TIMED = ['talk', 'choose'], STEP = 10000, LOW = 5000, HIGH = 600000;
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
    if (!G.paused && TIMED.includes(G.phase)) botTurn(t);
    if (!G.paused && E.match(G, t)) dirty = true;
    if (G.endAt && !G.paused) {
      const pr = E.progress(G), talk = G.phase === 'talk', full = !G.hold && pr && pr[1] && (talk ? E.settled(G) : pr[0] === pr[1]), w = talk ? 6000 : 1200;   /* 마지막에 교환한 사람도 들은 말을 읽을 시간을 준다 */
      if (full && G.endAt - t > w + 600) { G.endAt = t + w; dirty = true; }
      if (t >= G.endAt) { autoAt = t; step(); }
    }
    if (dirty) push(); else { frame(); save(); }
  }
  function botTurn(t) {
    for (const id of E.inRound(G)) {
      const p = G.players[id], h = G.hand[id]; if (!p || !p.bot || (h.out && G.phase === 'choose') || (G.phase === 'talk' && (E.done(h) || h.say))) continue; const key = [G.phase, G.round, G.practice, G.depth, h.left, id].join(), w = { talk: [2500, 7000], choose: [1200, 4200] }[G.phase];
      if (!bots[key]) bots[key] = t + w[0] + Math.random() * w[1]; if (t < bots[key]) continue;
      if (G.phase === 'talk') E.botSay(G, id, Math.random, t); else if (G.phase === 'choose' && !h.act) { E.botAct(G, id, Math.random); dirty = true; }
    }
  }

  /* ---------- 진행 ---------- */
  function step() {
    const r = E.next(G); if (r === null) { G.paused = true; G.left = 1000; G.endAt = 0; toast('참가자가 4명보다 적습니다.'); return push(); }
    arm(); push();
  }
  let skipT = 0;
  function round(practice) { E.reset(G); if (E.startRound(G, practice)) arm(); else toast('4명부터 시작할 수 있습니다.'); push(); }
  function next() {
    if (now() - autoAt < 700) return;                        /* 저절로 넘어간 순간에 누른 것은 앞 화면에 대고 누른 것이므로 버린다 */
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
    if (m.k === 'talk') E.talked(G, id); else if (m.k === 'say') { if (!G.hand[id] || m.l !== G.hand[id].left) { return; }   /* 이미 끝난 교환에 대고 누른 것이거나 두 번 온 말이면 버린다 */
      E.say(G, id, String(m.w || ''), now()); E.match(G, now()); } else if (m.k === 'act') { if (m.d === G.depth) E.act(G, id, m.a); }
    else if (m.k === 'quiz' && G.phase === 'brief') { const q = G.quiz[G.beat] || (G.quiz[G.beat] = {}); if (m.b === G.beat && q[id] == null) q[id] = m.a ? 1 : 0; } else return;
    dirty = true;
  }

  /* ---------- 학생에게 보낼 것: 자기 단서와 자기 선택만. 진짜 한계는 끝난 뒤에만 보낸다 ---------- */
  function forPlayer(id) {
    const P = G.phase, p = G.players[id], s = { phase: P, round: G.round, prac: G.practice, last: G.last, name: p.name, rest: p.rest, paused: G.paused }, h = G.hand[id];
    if (P === 'brief') { const b = briefing(G.set)[G.beat]; s.beat = G.beat; if (b.ask) { s.ask = b.ask; s.mine = (G.quiz[G.beat] || {})[id]; } return s; }
    if (P !== 'over') s.coins = p.coins;                                     /* 결과가 나오는 동안에는 점수를 미리 보내지 않는다 */
    s.in = !!h;
    if (h && ['talk', 'choose', 'sink', 'over'].includes(P)) {
      s.clue = h.clue; s.depth = G.depth; s.k = E.times(G); s.out = h.out; s.heard = h.heard.map(x => [x.name, x.w]); if (P === 'talk') { s.mid = G.mid; s.say = h.say; s.left = h.left; s.done = E.done(h); } if (P === 'choose') { s.act = h.act; s.alone = E.aboard(G).length === 1; }
      if (P === 'over' && G.out) s.res = { got: h.got, gem: h.gem, word: h.word, limit: G.out.limit, broke: G.out.broke, deep: G.out.deep.length };
    }
    if ((P === 'rank' || P === 'final') && G.ranks.length) { const r = G.ranks.find(r => r.id === id); if (r) { s.rank = r.rank; s.n = G.ranks.length; } if (h && P === 'rank') s.told = h.heard.map(x => [x.name, x.w, x.own]); }   /* 라운드가 끝나면 내가 들은 말이 단서 그대로였는지 알려 준다 */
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
    const gt = $('#dive'); gt.hidden = name !== 'dive'; if (name === 'dive') { last.bg = name; return dive(gt).wake(); } if (last.bg === name) return; last.bg = name;
    const w = $('#bg'), old = [...w.children], d = document.createElement('div'); d.style.backgroundImage = `url(img/${name}.webp)`; w.append(d); requestAnimationFrame(() => requestAnimationFrame(() => d.classList.add('on'))); setTimeout(() => old.forEach(x => x.remove()), 1200);
  }
  const line = (h1, p) => `<div class="msg"><h1>${h1}</h1>${p ? `<p>${p}</p>` : ''}</div>`;
  const enter = (h, snd) => { const s = $('#scene'); s._h = null; s.className = ''; void s.offsetWidth; s.className = 'in'; s.innerHTML = h; if (snd) S.play(snd); };
  function render() {
    const P = G.phase, inR = ['talk', 'choose', 'sink', 'over', 'rank'].includes(P), pr = E.progress(G);
    document.body.dataset.p = P; if (P !== 'brief') S.hush();
    const TM = TIMED.includes(P) && (G.endAt || G.paused); put('#top', `<span>${P === 'lobby' || P === 'final' || P === 'pdone' ? '' : P === 'brief' ? '게임 설명' : G.practice ? '연습' : inR ? (G.last ? '마지막 라운드' : `${G.round} / ${G.set.rounds} 라운드`) : ''}</span>${pr ? '<span class="cnt"></span>' : ''}${TM ? '<div class="tm"><button data-a="less" aria-label="남은 시간 10초 빼기">−10초</button><time></time><button data-a="more" aria-label="남은 시간 10초 추가">+10초</button></div>' : '<time></time>'}`);
    if (pr) $('#top .cnt').textContent = `${pr[0]} / ${pr[1]}명 완료`;   /* 숫자만 바꿔, 누르는 중인 시간 단추가 다시 그려지지 않게 한다 */
   
    bar(); const key = P + G.round + G.practice + G.depth + G.mid + '.' + G.beat + G.step; if (last.key !== key) { last.key = key; last.sub = ''; last.fresh = true; }
    const say = (img, h, snd) => { bg(img); if (last.fresh || last.h !== h) { const f = last.fresh; last.fresh = false; last.h = h; if (f) enter(h, snd); else put('#scene', h); } };
    if (P === 'lobby') {
      const n = E.active(G).length;
      if (solo) say('hero', `<div class="name"><h1>한계 수심</h1><p>오른쪽 학생 기기로 직접 해 보세요.</p></div>`);
      else { if (last.link !== link()) { last.link = link(); const q = qrcode(0, 'M'); q.addData(last.link); q.make(); last.qr = q.createDataURL(8, 0); } say('hero', `<div class="lobby"><div class="name"><h1>한계 수심</h1><p>${n ? `${n}명이 들어왔습니다` : '기기로 들어오세요'}</p><ul id="who" class="${n > 40 ? 'xs' : n > 24 ? 'sm' : n > 12 ? 'md' : ''}" aria-label="들어온 학생">${E.active(G).map(p => `<li>${esc(p.name)}</li>`).join('')}</ul></div><div class="qr"><img src="${last.qr}" alt="입장 QR 코드"><b>${room}</b><small>${esc((window.HUB && HUB.site || location.host + location.pathname).replace(/\/(index\.html)?$/, ''))}</small></div></div>`); }
    } else if (P === 'brief') { if (last.fresh) { last.fresh = false; brief(); } }
    else if (P === 'pdone') say('hero', line('이제 진짜입니다', '모두 0코인에서 다시 시작합니다.'), 'beat');
    else if (P === 'talk') { dive($('#dive')).set(G.depth); say('inside', G.mid ? line(`수심 ${G.depth}, 다시 교환하세요`, '먼저 올라온 사람도 참여합니다.') : line('단서를 교환하세요', G.last ? '마지막 라운드입니다. 코인과 보물이 두 배입니다.' : '그대로 말할지, 지어낼지 정하세요.'), 'sonar'); }
    else if (P === 'choose') { const n = E.aboard(G).length, d = dive($('#dive')); if (d.at() !== G.depth || d.broke()) d.set(G.depth); say('dive', `<div class="msg"><p>수심</p><h1 class="num">${G.depth}</h1><p>${n === 1 ? '한 사람만 남았습니다.' : `${n}명이 타고 있습니다.`} 올라갈까요, 더 내려갈까요?</p></div>`, 'ask'); }
    frame();
  }
  /* 더빙: 장면이 바뀌면 앞 소리를 끊고 처음부터 읽는다 */
  const dub = () => { if (!voice) return S.hush(); const all = briefing(G.set); S.say(all[G.beat].v, (all[G.beat + 1] || {}).v); };
  function brief() {
    const all = briefing(G.set), b = all[G.beat], prev = all[G.beat - 1], pq = G.quiz[G.beat - 1]; let res = '';
    if (prev && prev.ask && pq) { const v = Object.values(pq); if (v.length) res = `<small>${v.length}명 중 ${v.filter(x => x === prev.ok).length}명이 맞혔습니다</small>`; }
    S.play(b.fx || (b.ask ? 'ask' : 'beat')); dub();
    const cap = `<div class="cap${b.ask ? ' ask' : ''}">${res}<p>${b.say}</p></div>`;
    bg(b.dive ? 'dive' : b.img); if (b.dive) { const g = dive($('#dive')), at = G.beat, on = f => () => { if (G.phase === 'brief' && G.beat === at) f(); }; g.set(b.dive[0]); setTimeout(on(() => g.go(b.dive[1], 3000)), 400); if (b.pods) setTimeout(on(() => { g.pods(b.pods); S.play('pod'); }), 4200); if (b.crush) setTimeout(on(() => { g.crush(); S.play('crush'); }), 3500); }
    enter(`${b.recap ? rules() : ''}${b.keys ? '<div class="duo"><figure><img src="img/up.webp" alt=""><figcaption>올라간다</figcaption></figure><figure><img src="img/down.webp" alt=""><figcaption>더 내려간다</figcaption></figure></div>' : ''}${(b.on || []).map(([t, x, y, k]) => `<b class="ov ${k}" style="left:${x}%;top:${y}%">${t}</b>`).join('')}${cap}`);
    $('.stage').classList.toggle('dark', !!(b.recap || b.keys));
  }
  /* 시간에 따라 바뀌는 장면 */
  function frame() {
    const t = $('#top time'), sec = Math.ceil(leftMs() / 1000), timed = TIMED.includes(G.phase), tx = timed && (G.endAt || G.paused) ? `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}` : '';
    if (t && t.textContent !== tx) { t.textContent = tx; t.className = sec <= 5 && !G.paused ? 'hot' : G.paused ? 'pz' : ''; if (timed && sec <= 5 && sec > 0 && !G.paused) S.play('tick'); }
    if (G.phase !== 'brief') $('.stage').classList.toggle('dark', ['lobby', 'rank'].includes(G.phase) && !(solo && G.phase === 'lobby') || (G.phase === 'final' && G.step === 1));
    if (G.phase === 'sink') sink(); if (G.phase === 'over') over(); if (G.phase === 'rank') ranks(); if (G.phase === 'final') final();
  }
  const swap = (key, h, snd) => { if (last.sub === key) return false; last.sub = key; enter(h, snd); return true; };
  const names = ids => { const a = ids.map(i => G.players[i]).filter(Boolean).map(p => esc(p.name)); return a.length > 6 ? a.slice(0, 5).join(', ') + ` 외 ${a.length - 5}명` : a.join(', '); };
  /* 올라간 사람의 캡슐이 떠오르고, 남은 사람은 한 칸 내려간다 */
  function sink() {
    const o = G.gone, t = passed(), up = o.ids.length, rise = up ? RISE : 1500, d = dive($('#dive')); bg('dive');
    if (t < rise) { if (swap('up', up ? line(`${up}명이 올라갔습니다`, names(o.ids)) : line('아무도 올라가지 않았습니다', ''), up ? 'pod' : 'beat')) { if (d.at() !== o.depth) d.set(o.depth); if (up) d.pods(up); } return; }
    if (o.stay && swap('down', line(`수심 ${o.depth + 1}${ro(o.depth + 1)} 내려갑니다`, `${o.stay}명이 남았습니다.`), 'sink')) d.go(o.depth + 1, FALL - 300);
  }
  function over() {
    const o = G.out, t = passed(), d = dive($('#dive'));
    if (t < BREAK) {
      bg('dive'); if (!last.sub) { if (d.at() !== o.depth) d.set(o.depth); if (o.broke) d.crush(); }
      return o.broke ? swap('broke', line(`수심 ${o.limit}에서 부서졌습니다`, o.lost.length ? `안에 있던 ${o.lost.length}명은 코인을 얻지 못합니다.` : ''), 'crush') : swap('safe', line('모두 올라왔습니다', `한계는 수심 ${o.limit}${iga(o.limit) === '이' ? '이었' : '였'}습니다.`), 'good');
    }
    if (o.top) { bg('gem'); swap('gem', line(o.deep.length > 1 ? `${o.deep.length}명이 보물을 ${o.share}코인씩 나눕니다` : `보물 ${o.share}코인의 주인`, `수심 ${o.top}에서 나온 ${names(o.deep)}`), 'good'); }
  }
  const nm = r => r && G.players[r.id] ? esc(G.players[r.id].name) : '';
  const row = (r, k) => { const mv = r.prev ? r.prev - r.rank : 0; return `<li class="${r.rank === 1 ? 'one' : ''}" style="--i:${k}"><i>${r.rank}</i><b>${nm(r)}</b><em>${mv ? `${Math.abs(mv)}계단 ${mv > 0 ? '상승' : '하락'}` : ''}</em><strong>${r.coins}</strong></li>`; };
  function ranks() {
    bg('hero'); const all = G.set.all, pg = all ? Math.min(pages() - 1, Math.floor(passed() / 4500)) : 0, a = all ? G.ranks.slice(pg * 10, pg * 10 + 10) : G.ranks.slice(0, 5);
    swap('r' + pg, `<div class="board${all ? ' two' : ''}"><h1>${G.round}라운드까지의 순위</h1><ol>${a.map(row).join('')}</ol></div>`, 'rank');
  }
  function final() {
    const T = G.ranks.slice(0, 3);
    if (G.step === 1) { bg('hero'); return swap('f1', `<div class="aw">${E.awards(G).map(x => `<div><span>${x[0]}</span><b>${esc(x[1])}</b><small>${x[2]}</small></div>`).join('')}</div>`, 'rank'); }
    if (G.step === 2) { bg('inside'); return swap('f2', line('언제 멈추기로 정했나요?', '누구의 말을 믿었고, 왜 믿었나요?'), 'ask'); }
    bg('surface'); swap('f0', `<div class="pod">${[1, 0, 2].map(i => T[i] ? `<div class="s${i}"><b>${nm(T[i])}</b><span>${T[i].coins}코인</span></div>` : '').join('')}</div>`, 'win');
  }

  /* ---------- 아래쪽 조작 줄 ---------- */
  function bar() {
    const P = G.phase, few = P === 'lobby' && E.active(G).length < E.MIN, b = (a, t, c) => `<button data-a="${a}"${c || ''}>${t}</button>`;
    const end = P === 'brief' && G.beat === briefing(G.set).length - 1, nx = end ? '연습 시작' : P === 'final' && G.step === 2 ? '처음으로' : P === 'over' && G.last ? '최종 결과' : KEY[P];
    put('#bar', `${b('set', '설정')}${b('leave', '게임 고르기')}${solo ? '' : b('qr', 'QR 코드')}${b('full', '전체 화면')}${b('mute', S.isOn() ? '소리 끄기' : '소리 켜기')}${window.Music ? b('music', Music.isOn() ? '음악 끄기' : '음악 켜기') : ''}${P === 'brief' ? b('voice', voice ? '더빙 끄기' : '더빙 켜기') : ''}<span></span>${P === 'brief' ? b('skip', end ? '연습 없이 시작' : '설명 건너뛰기') + b('back', '이전 설명', ` class="bk"${G.beat ? '' : ' disabled'}`) : ''}${G.practice && P !== 'brief' && P !== 'pdone' ? b('skip', '연습 건너뛰기') : ''}${G.paused || G.endAt ? b('pause', G.paused ? '계속' : '멈추기') : ''}${b('next', nx, ` class="go"${few ? ' disabled' : ''}`)}`);
  }
  function idle() { let t; const f = () => { document.body.classList.remove('idle'); clearTimeout(t); t = setTimeout(() => document.body.classList.add('idle'), 4000); }; ['pointermove', 'pointerdown', 'keydown'].forEach(e => addEventListener(e, f)); f(); }
  addEventListener('keydown', e => { if (!G || e.target.tagName === 'INPUT' || (e.target.tagName === 'BUTTON' && e.key === ' ')) return; if (!$('#sheet').hidden) { if (e.key === 'Escape') sheet(''); return; } if (e.key === ' ' || e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); next(); } if (e.key === 'ArrowLeft' || e.key === 'PageUp') back(); if (e.key === '-') addTime(-1); if (e.key === '+' || e.key === '=') addTime(1); });

  addEventListener('click', e => { const b = e.detail && e.target.closest && e.target.closest('#bar button, #top button'); if (b) b.blur(); });   /* 누른 단추에 스페이스바가 남지 않게 */

  /* ---------- 설정: 인원에 맞춘 조절 ---------- */
  function settings() {
    const s = G.set, n = E.active(G).length, st = (k, t, v) => `<div class="st"><span>${t}</span><button data-a="adj" data-v="${k}|-1" aria-label="${t} 줄이기">−</button><b>${v}</b><button data-a="adj" data-v="${k}|1" aria-label="${t} 늘리기">+</button></div>`, tg = (k, t, a, b) => `<div class="st"><span>${t}</span><button class="w" data-a="tog" data-v="${k}">${s[k] ? a : b}</button></div>`;
    const body = tab === 0 ? `<p class="now">지금 ${n}명이 탑니다.</p>${st('rounds', '라운드 수', s.rounds)}${st('pot', '보물', s.pot + '코인')}${st('swaps', '교환 횟수', E.count(s.swaps))}${st('talk', '교환 시간', s.times.talk + '초')}${st('mid', '중간 교환', s.mid ? '수심 ' + s.mid : '없음')}${st('midt', '중간 교환 시간', s.times.mid + '초')}${st('choose', '고르는 시간', s.times.choose + '초')}${tg('all', '순위 공개', '전체', '5위까지')}<p class="fine">바꾼 값은 다음 라운드부터 적용됩니다. 교환하고 고르는 동안에는 시계 옆 −10초, +10초로 바로 조절합니다.</p>`
      : `<div class="bots"><button data-a="bot" data-v="1">가상 학생 1명 추가</button><button data-a="bot" data-v="5">5명 추가</button><button data-a="nobot">모두 빼기</button></div><ul class="ros">${E.list(G).map(x => `<li class="${x.rest || !(x.on || x.bot) ? 'off' : ''}"><b>${esc(x.name)}</b><small>${x.rest ? '쉬는 중' : x.bot ? '가상' : x.on ? '' : '끊김'}</small><button data-a="rest" data-v="${x.id}">${x.rest ? '참가' : '쉬기'}</button><button data-a="kick" data-v="${x.id}">내보내기</button></li>`).join('') || '<li>아직 아무도 없습니다</li>'}</ul>`;
    sheet(`<div class="tabs"><button data-a="tab" data-v="0" class="${tab ? '' : 'on'}">인원과 규칙</button><button data-a="tab" data-v="1" class="${tab ? 'on' : ''}">참가자</button><button data-a="close" class="x">닫기</button></div>${body}`);
  }
  const chg = f => (v, b) => { if (!G) return; f(v, b); push(); settings(); };
  const keep = () => { if (!solo) LS.set('set', JSON.parse(JSON.stringify(G.set))); };
  Object.assign(acts, {
    next: () => G && next(), back: () => back(), pause: () => pause(), less: () => addTime(-1), more: () => addTime(1), leave: () => { if (window.DL_PREVIEW) location.reload(); else location.href = location.pathname; }, set: () => settings(), tab: v => { tab = +v; settings(); },
    skip: () => { if (Date.now() - skipT < 700) return; const br = G.phase === 'brief'; if (!br && !G.practice) return; skipT = Date.now(); round(br && G.beat < briefing(G.set).length - 1); }, qr: () => { try { parent.Hub.qr(); } catch (_) {} }, music: () => { Music.toggle(); bar(); }, mute: () => { if (S.toggle() && G.phase === 'brief') dub(); if (window.Music) Music.sync(); bar(); }, voice: () => { voice = !voice; LS.set('voice', voice ? 1 : 0); dub(); bar(); },
    bot: chg(v => addBots(Math.min(+v, E.MAX - G.order.length))), nobot: chg(() => E.list(G).filter(p => p.bot).forEach(p => E.removePlayer(G, p.id))),
    rest: chg(v => { const p = G.players[v]; if (p) { p.rest = !p.rest; E.joinRound(G, v); } }), kick: chg(v => E.removePlayer(G, v)), tog: chg(k => { G.set[k] = !G.set[k]; keep(); }),
    adj: chg(v => {
      const [k, d0] = v.split('|'), d = +d0, s = G.set, cl = (x, a, b) => Math.max(a, Math.min(b, x));
      if (k === 'rounds') s.rounds = cl(s.rounds + d, Math.max(2, G.round), 10); if (k === 'pot') s.pot = cl(s.pot + d * 2, 4, 20);
      if (k === 'swaps') s.swaps = cl(s.swaps + d, 1, 5); if (k === 'mid') { const M = [0, 4, 5, 6]; s.mid = M[cl(M.indexOf(s.mid) + d, 0, 3)]; } if (k === 'midt') s.times.mid = cl(s.times.mid + d * 10, 20, 300);
      if (k === 'talk') s.times.talk = cl(s.times.talk + d * 15, 15, 300); if (k === 'choose') s.times.choose = cl(s.times.choose + d * 3, 6, 60); keep();
    })
  });
  window.Host = { open, saved: () => { const s = LS.get('host'); return s && Date.now() - s.at < 8 * 3600e3 ? s : null; }, state: () => G };
})();
