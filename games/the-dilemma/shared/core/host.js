/* 진행 화면의 뼈대: 교실 TV에 띄우고 선생님이 넘긴다. 게임의 모든 상태를 가진다. 장면은 games/이름/game.js가 그린다. */
(function () {
  'use strict';
  const { $, esc, LS, toast, sheet, acts, put, rules } = App, E = Engine, S = Sound, now = () => Date.now();
  const NAMES = ['가온', '나래', '다온', '라온', '마루', '바다', '새벽', '아라', '자람', '찬솔', '하늘', '해솔', '보람', '이든', '윤슬', '도담', '슬기', '한결', '가람', '누리', '은별', '소담', '예솔', '태오', '시우', '채운', '하람', '미르', '단비', '초롱'];
  let G, net, room = '', solo = false, dirty = false, saveAt = 0, saveKey = '', tab = 0, last = {}, flat = ''; const conns = new Map(), sent = new Map(), tok = {}, bots = {};
  const inFlow = () => E.FLOW.includes(G.phase), FIN = GAME.finals || [], HERO = GAME.hero || 'hero', UN = GAME.unit || '코인';

  async function open(sv, isSolo) {
    if (GAME.load) GAME.load(() => { dirty = true; }); solo = !!isSolo; $('#app').innerHTML = '<main class="wait"><p>문을 여는 중입니다</p></main>'; room = sv ? sv.room : (window.HUB && HUB.room) || ''; net = Net.host(solo); net.onMessage(onMsg); net.onLeave(k => { const c = conns.get(k); conns.delete(k); sent.delete(k); if (c) away(c.pid); dirty = true; }); await net.open(room);
    if (sv) { G = sv.G; Object.assign(tok, sv.tok); for (const p of E.list(G)) p.on = p.bot; if (G.endAt) { G.left = Math.max(5000, G.endAt - sv.at); G.endAt = 0; G.paused = true; } } else G = E.create(solo ? {} : LS.get('set'));
    document.body.className = 'is-host' + (solo ? ' solo' : '');
    $('#app').innerHTML = `<div class="stage"><div id="bg"></div><div class="veil"></div><header id="top"></header><main id="scene"></main></div>${solo ? '<aside><p>학생 기기</p><iframe name="s1" title="학생 기기 화면" src="student.html"></iframe></aside>' : ''}<nav id="bar"></nav>`;
    if (solo) addBots(11); clock(); idle(); push(); if (sv) toast('이어서 열었습니다. 학생들이 다시 연결되면 계속을 누르세요.');
  }
  function clock() {                                        /* 창이 가려져도 늦어지지 않게 Worker로 시간을 잰다 */
    try { const w = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),200)'], { type: 'text/javascript' }))); w.onmessage = beat; w.onerror = () => setInterval(beat, 200); } catch (_) { setInterval(beat, 200); }
    addEventListener('beforeunload', e => { if (solo) return; save(true); if (!['lobby', 'final'].includes(G.phase)) { e.preventDefault(); e.returnValue = ''; } }); addEventListener('pagehide', () => save(true));
  }
  /* 단계가 바뀌면 바로, 아니면 1.5초에 한 번 저장한다 */
  function save(force) { if (solo || !G) return; const k = G.phase + G.round + G.practice + G.beat + '.' + G.step; if (!force && k === saveKey && now() - saveAt < 1500) return; saveKey = k; saveAt = now(); LS.set('host', { room, G, tok, at: saveAt }); }
  function away(pid) { const p = G.players[pid]; if (p && ![...conns.values()].some(c => c.pid === pid)) p.on = false; }
  const addBots = n => { for (let i = 0; i < n; i++) { const used = E.list(G).map(p => p.name), f = NAMES.filter(x => !used.includes(x)); E.addPlayer(G, (f.length ? f : NAMES)[Math.floor(Math.random() * (f.length || NAMES.length))], true); } };

  /* ---------- 시간 ---------- */
  const leftMs = () => G.paused ? G.left : G.endAt ? Math.max(0, G.endAt - now()) : 0, pages = () => G.set.all ? Math.ceil(G.ranks.length / 10) : 1, passed = () => (G.span || 0) - leftMs();
  const dur = () => E.timed(G) ? G.set.times[G.phase] * 1000 : inFlow() ? GAME.dur(G) : G.phase === 'rank' ? (G.set.all ? pages() * 4000 + 3000 : 7000) : 0;
  function arm() { const d = dur(); G.paused = G.hold = false; G.left = 0; G.span = d; G.endAt = d ? now() + d : 0; G.step = 0; }
  function beat() {
    const t = now(); for (const [k, c] of conns) if (!solo && t - c.last > (window.HUB ? 60000 : 30000)) { conns.delete(k); sent.delete(k); net.drop(k); away(c.pid); dirty = true; }
    if (!G.paused && E.timed(G)) for (const id of E.inRound(G)) {
      if (!G.players[id].bot) continue; const key = G.phase + G.round + G.practice + id; if (!bots[key]) bots[key] = t + (GAME.botms ? GAME.botms(G) : 1500 + Math.random() * Math.min(9000, G.span * .5)); if (bots[key] < 0 || t < bots[key]) continue; bots[key] = -1; E.bot(G, id); dirty = true;
    }
    if (G.endAt && !G.paused) { const pr = E.progress(G); if (!G.hold && pr && pr[1] && pr[0] === pr[1] && G.endAt - t > 3200) { G.endAt = t + 3000; G.span = passed() + 3000; dirty = true; } if (t >= G.endAt) step(); }
    if (dirty) push(); else { frame(); save(); }
  }
  /* 남은 시간 늘리기와 줄이기. 늘리면 모두 끝내도 저절로 넘어가지 않고 그 시간을 지킨다. */
  function shift(d) { if (!E.timed(G) || !(G.endAt || G.paused)) return; const a = leftMs(), z = Math.max(Math.min(a, 5000), Math.min(600000, a + d)); if (d > 0) G.hold = true; if (G.paused) G.left = z; else G.endAt = now() + z; G.span += z - a; push(); }
  function pause() { if (G.paused) { G.paused = false; G.endAt = now() + G.left; G.left = 0; } else if (G.endAt) { G.left = Math.max(1000, G.endAt - now()); G.endAt = 0; G.paused = true; } push(); }

  /* ---------- 진행 ---------- */
  const few = () => `${E.MIN}명부터 시작할 수 있습니다.`, clear = () => { for (const k in bots) delete bots[k]; };
  function step() { const r = E.next(G); if (r === null) { G.paused = true; G.left = 1000; G.endAt = 0; toast(few()); return push(); } arm(); push(); }
  let skipT = 0;   /* 설명 → 연습 → 본 게임. 두 번 잇달아 눌려 두 단계를 건너뛰지 않게 잠깐 막는다 */
  function round(practice) { clear(); E.reset(G); if (E.startRound(G, practice)) arm(); else toast(few()); push(); }
  function next() {
    const p = G.phase;
    if (p === 'lobby') { if (E.active(G).length < E.MIN) return toast(few()); G.phase = 'brief'; G.beat = 0; G.quiz = {}; Dub.ready(GAME.brief(G).map(b => b.v)); }
    else if (p === 'brief') { if (G.beat < GAME.brief(G).length - 1) G.beat++; else return round(true); }
    else if (p === 'pdone') return round(false); else if (p === 'final') { if (G.step < FIN.length + 2) G.step++; else return again(); } else return step(); push();
  }
  function back() { if (G.phase === 'brief' && G.beat) G.beat--; else if (G.phase === 'final' && G.step) G.step--; push(); }
  const quiet = { endAt: 0, left: 0, paused: false, step: 0, practice: false };
  function review() { if (!G.practice && G.phase !== 'pdone') return; clear(); E.reset(G); Object.assign(G, quiet, { phase: 'brief', beat: GAME.brief(G).length - 1 }); push(); }   /* 연습을 멈추고 설명으로 돌아간다 */
  function again() { clear(); for (const p of E.list(G)) if (!p.on && !p.bot) E.removePlayer(G, p.id); E.reset(G); Object.assign(G, quiet, { phase: 'lobby' }); push(); }

  /* ---------- 받은 것 ---------- */
  function onMsg(k, m) {
    if (!m || typeof m !== 'object') return; const c = conns.get(k); if (c) c.last = now(); if (m.k === 'pi') return net.send(k, { k: c ? 'po' : 'who' });
    if (m.k === 'bye') { conns.delete(k); sent.delete(k); if (c) away(c.pid); dirty = true; return; }
    if (m.k === 'join') {
      const name = String(m.name || '').replace(/[<>&"'`]/g, '').trim().slice(0, 8), t = String(m.tok || '').slice(0, 40); if (!name || !t) return; let p = tok[t] && G.players[tok[t]]; if (!p) p = E.list(G).find(x => x.name === name && !x.on && !x.bot);   /* 다른 기기로 돌아온 학생 */
      if (!p) { if (E.list(G).length >= E.MAX) return net.send(k, { k: 'no', r: '방이 가득 찼습니다.' }); p = E.addPlayer(G, name); } for (const x in tok) if (tok[x] === p.id && x !== t) delete tok[x]; tok[t] = p.id; p.on = true;
      for (const [o, oc] of conns) if (oc.pid === p.id && o !== k) { net.send(o, { k: 'no', r: '다른 기기에서 같은 이름으로 들어왔습니다.' }); conns.delete(o); sent.delete(o); net.drop(o); } conns.set(k, { pid: p.id, last: now() }); sent.delete(k); dirty = true; return;
    }
    if (!c || !G.players[c.pid]) return; const id = c.pid;
    if (m.k === 'quiz') { if (G.phase === 'brief' && m.b === G.beat) { const q = G.quiz[G.beat] || (G.quiz[G.beat] = {}); if (q[id] == null) q[id] = m.a ? 1 : 0; dirty = true; } return; } const ph = G.phase, wait = GAME.pre && GAME.pre(G, m); if (wait) { wait.then(() => { if (G && G.phase === ph && G.players[id] && E.act(G, id, m)) dirty = true; }); return; } if (E.act(G, id, m)) dirty = true;
  }

  /* ---------- 학생에게 보낼 것: 자기가 알아야 하는 것만 ---------- */
  function forPlayer(id) {
    const p = G.players[id], h = G.hand[id], s = { phase: G.phase, round: G.round, prac: G.practice, last: G.last, tw: G.tw, name: p.name, coins: p.coins, rest: p.rest, paused: G.paused, in: !!h };
    if (G.phase === 'brief') { const b = GAME.brief(G)[G.beat]; s.beat = G.beat; if (b.ask) { s.ask = b.ask; s.mine = (G.quiz[G.beat] || {})[id]; } }
    if (!h && inFlow() && GAME.out) s.out = GAME.out(G, p);
    if (h && inFlow()) GAME.mine(G, p, h, s);
    if (G.phase === 'final' && G.step < FIN.length) { s.coins = null; s.wait = true; return s; }
    if ((G.phase === 'rank' || G.phase === 'final') && G.ranks.length) { const i = G.ranks.findIndex(r => r.id === id), r = G.ranks[i]; if (r) { const up = G.ranks.slice(0, i).reverse().find(x => x.coins > r.coins); s.rank = r.rank; s.gap = up ? up.coins - r.coins : 0; if (G.phase === 'final' && GAME.mineEnd) s.end = GAME.mineEnd(G, p); } }
    return s;
  }
  function push() {
    dirty = false; const left = leftMs();
    for (const [k, c] of conns) { if (!G.players[c.pid]) { net.send(k, { k: 'no', r: '선생님이 방에서 내보냈습니다.' }); conns.delete(k); sent.delete(k); net.drop(k); continue; } const s = forPlayer(c.pid), j = JSON.stringify(s) + G.endAt + G.paused + G.left; if (sent.get(k) === j) continue; sent.set(k, j); net.send(k, { k: 'st', s, left, past: passed() }); }
    render(); save();
  }

  /* ---------- 화면 ---------- */
  function bg(name) {
    if (last.bg === name) return; last.bg = name; const w = $('#bg'), old = [...w.children].filter(x => x.id !== 'cv'), cv = $('#cv'); if (name === 'cv') { if (!cv) { const c = document.createElement('div'); c.id = 'cv'; w.append(c); } $('#cv').hidden = false; } else if (cv) cv.hidden = true;
    const d = document.createElement('div'); if (name && name !== 'cv') d.style.backgroundImage = `url(img/${name}.webp)`; if (name !== 'cv') w.append(d); requestAnimationFrame(() => requestAnimationFrame(() => d.classList.add('on'))); setTimeout(() => old.forEach(x => x.remove()), name === 'cv' ? 0 : 1300);
  }
  const veil = k => { if (flat !== k) { flat = k; $('.stage').className = 'stage ' + (k || ''); } }, line = (h1, p, c) => `<div class="say ${c || ''}"><h1>${h1}</h1>${p ? `<p>${p}</p>` : ''}</div>`;
  /* 장면을 새로 연다. 같은 열쇠면 아무 일도 하지 않는다 */
  const swap = (key, h, snd) => { key = G.phase + G.round + G.practice + key; if (last.sub === key) return false; last.sub = key; const s = $('#scene'); s._h = null; s.className = ''; void s.offsetWidth; s.className = 'in'; s.innerHTML = h; if (snd) S.play(snd); return true; };
  const once = (k, f) => { if (last.did !== last.sub) { last.did = last.sub; last.set = new Set(); } if (!last.set.has(k)) { last.set.add(k); f(); } };
  const nm = id => G.players[id] ? esc(G.players[id].name) : '', T = { $, esc, put, bg, veil, line, swap, once, nm, S, E, passed, sg: App.sg };
  function top() {
    const P = G.phase, pr = E.progress(G), cnt = pr ? `<span class="cnt">${pr[0]} / ${pr[1]}명</span>` : '';
    put('#top', `<span>${P === 'brief' ? '게임 설명' : inFlow() || P === 'rank' ? (G.practice ? '연습' : G.tie ? '동점자 재대결' : G.last ? '마지막 라운드' : `${G.round} / ${G.set.rounds} 라운드`) : ''}</span>${cnt}${E.timed(G) && (G.endAt || G.paused) ? '<span class="clk"><button data-a="minus" aria-label="남은 시간 10초 줄이기">−</button><time></time><button data-a="plus" aria-label="남은 시간 10초 늘리기">+</button></span>' : ''}`);
  }
  function render() {
    const P = G.phase; document.body.dataset.p = P; top(); bar(); const key = P + G.round + G.practice + G.beat + '.' + G.step; if (last.key !== key) { last.key = key; if (P !== 'brief') { speak(); if (P === 'pdone') S.play('beat'); } }
    if (P === 'lobby') {
      const n = E.active(G).length; bg(HERO); veil(solo ? '' : 'dark');
      if (solo) swap('lobby', `<div class="title"><h1>${GAME.title}</h1><p>오른쪽 학생 기기로 직접 해 보세요.</p><p class="ais"></p></div>`);
      else { if (!last.qr) { const q = qrcode(0, 'M'); q.addData(HUB.link); q.make(); last.qr = q.createDataURL(8, 0); } swap('lobby', `<div class="lobby"><div class="title"><h1>${GAME.title}</h1><p id="ln"></p><p class="ais"></p><ul id="who" aria-label="들어온 학생"></ul></div><div class="qr"><img src="${last.qr}" alt="입장 QR 코드"><b>${room}</b><small>${esc(HUB.site)}</small></div></div>`); put('#ln', n ? `${n}명이 들어왔습니다` : '기기로 들어오세요'); $('#who').className = n > 40 ? 'xs' : n > 24 ? 'sm' : n > 12 ? 'md' : ''; put('#who', E.active(G).map(p => `<li>${esc(p.name)}</li>`).join('')); }
      if (GAME.status) put('.ais', esc(GAME.status()) + (GAME.link ? GAME.link() : ''));
    } else if (P === 'brief') return brief(key); else if (P === 'pdone') { bg(HERO); veil(''); swap('pd', line('이제 진짜입니다', GAME.real || '점수를 처음부터 다시 셉니다.')); } frame();
  }
  function brief(key) {
    const all = GAME.brief(G), b = all[G.beat], prev = all[G.beat - 1], pq = G.quiz[G.beat - 1]; if (last.br === key && last.sub === null) return frame(); last.br = key; last.sub = null; last.did = 0; S.play(b.fx || (b.ask ? 'ask' : 'beat')); Dub.say(b.v); if (all[G.beat + 1]) Dub.ready([all[G.beat + 1].v]);
    let res = ''; if (prev && prev.ask && pq) { const v = Object.values(pq); if (v.length) res = `<small>${v.length}명 중 ${v.filter(x => x === prev.ok).length}명이 맞혔습니다</small>`; }
    bg(b.img || ''); veil(b.recap ? 'dark' : b.veil || 'low'); const s = $('#scene'); s._h = null; s.className = ''; void s.offsetWidth; s.className = 'in';
    s.innerHTML = `${b.recap ? rules() : ''}${b.html || ''}${(b.on || []).map(([t, x, y, k]) => `<b class="ov ${k}" style="left:${x}%;top:${y}%">${t}</b>`).join('')}<div class="cap${b.ask ? ' ask' : ''}">${res}<p>${b.say.split(/(?<=[.?]) /).map(x => `<span>${x}</span>`).join(' ')}</p></div>`; fitCap(s, b); if (b.go) b.go(T, () => last.br === key && G.phase === 'brief'); frame();
  }
  /* 설명 문장이 길면 글자를 조금씩 줄여 그림과 겹치지 않게 한다. 크기는 화면 너비에 대한 비율로 적는다 */
  function fitCap(s, b) {
    const c = s.querySelector('.cap'), p = c && c.querySelector('p'), st = $('.stage'), W = st.clientWidth, H = st.clientHeight, r = b.recap && s.querySelector('.rules'); if (!p || !W) return; const size = e => parseFloat(getComputedStyle(e).fontSize) / W * 100, lim = H * (b.recap ? .17 : b.html ? .165 : .32);
    let z = size(p); while (p.offsetHeight > lim && z > 1.9) { z -= .1; p.style.fontSize = z + 'cqw'; }
    if (r) { let k = 1; const it = [...r.querySelectorAll('b,span')].map(e => [e, size(e)]), g = parseFloat(getComputedStyle(r).rowGap) / W * 100; while (r.offsetTop + r.offsetHeight > c.offsetTop - H * .02 && k > .6) { k -= .03; it.forEach(([e, v]) => { e.style.fontSize = v * k + 'cqw'; }); r.style.gap = g * k * k + 'cqw'; } }
  }
  /* 시간에 따라 바뀌는 장면 */
  function frame() {
    const t = $('#top time'), sec = Math.ceil(leftMs() / 1000), tx = `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`; if (t && t.textContent !== tx) { t.textContent = tx; t.className = sec <= 5 && !G.paused ? 'hot' : G.paused ? 'pz' : ''; if (sec <= 5 && sec > 0 && !G.paused) S.play('tick'); }
    if (inFlow()) GAME.tv[G.phase](G, passed(), T); else if (G.phase === 'rank') ranks(); else if (G.phase === 'final') final();
  }
  const row = (r, k) => { const mv = r.prev ? r.prev - r.rank : 0; return `<li class="${r.rank === 1 ? 'one' : ''}" style="--i:${k}"><i>${r.rank}</i><b>${nm(r.id)}</b><em class="${mv > 0 ? 'up' : ''}">${mv ? `${Math.abs(mv)}계단 ${mv > 0 ? '상승' : '하락'}` : ''}</em><strong>${r.coins}${UN === '코인' ? '' : `<small>${UN}</small>`}</strong></li>`; };
  function ranks() {
    bg(GAME.rankImg || HERO); veil('dark'); const all = G.set.all, pg = all ? Math.min(pages() - 1, Math.floor(passed() / 4000)) : 0, a = all ? G.ranks.slice(pg * 10, pg * 10 + 10) : G.ranks.slice(0, 5); swap('r' + pg, `<div class="board${all ? ' wide' : ''}"><h1>${G.round}라운드까지의 순위</h1><ol>${a.map(row).join('')}</ol></div>`, 'rank');
  }
  function final() {
    const i = G.step - FIN.length; if (i < 0) return FIN[G.step](G, T);
    if (i === 0) { bg(GAME.podium); veil('low'); const W = G.ranks.slice(0, 3); swap('f' + G.step, `<div class="pod">${[1, 0, 2].map(k => W[k] ? `<div class="s${k}"><b>${nm(W[k].id)}</b><span>${W[k].coins}${UN}</span></div>` : '').join('')}</div>`, 'win'); }
    else if (i === 1) { bg(GAME.podium); veil('dark'); swap('f' + G.step, `<div class="aw">${E.awards(G).map(x => `<div><span>${x[0]}</span><b>${esc(x[1])}</b><small>${x[2]}</small></div>`).join('')}</div>`, 'rank'); }
    else { bg(HERO); veil(''); swap('f' + G.step, line(GAME.ask[0], GAME.ask[1]), 'ask'); }
  }
  /* 연습에서는 단계마다, 본 게임에서는 새 규칙이 붙는 라운드에만 더빙이 나온다 */
  function speak() { const P = G.phase; Dub.say(P === 'pdone' ? 'pdone' : P === 'final' ? (G.step === 0 && GAME.finalVoice) || '' : G.practice || (GAME.loud || []).includes(P) ? (inFlow() ? P : '') : P === E.FLOW[0] ? G.tw : ''); }

  const revoice = () => { if (G.phase === 'brief') { const b = GAME.brief(G); Dub.ready(b.map(x => x.v)); Dub.say(b[G.beat].v); } else speak(); };   /* 소리나 더빙을 다시 켜면 지금 장면부터 들려준다 */

  /* ---------- 아래쪽 조작 줄 ---------- */
  function bar() {
    const P = G.phase, no = P === 'lobby' && E.active(G).length < E.MIN, b = (a, t, c) => `<button data-a="${a}"${c || ''}>${t}</button>`, all = GAME.brief(G).length;
    const nx = P === 'lobby' ? '게임 설명 시작' : P === 'brief' ? (G.beat === all - 1 ? '연습 시작' : '다음') : P === 'pdone' ? '1라운드 시작' : P === 'rank' ? '다음 라운드' : P === 'final' ? (G.step === FIN.length + 2 ? '처음으로' : '다음') : E.timed(G) ? '바로 다음' : P === 'tie' ? '재대결 시작' : G.last && !GAME.out ? '최종 결과' : '다음';
    put('#bar', `${b('set', '인원과 설정')}${b('leave', '게임 고르기')}${solo ? '' : b('qr', 'QR 코드')}${b('full', '전체 화면')}${b('mute', S.isOn() ? '소리 끄기' : '소리 켜기')}${window.Music ? b('music', Music.isOn() ? '음악 끄기' : '음악 켜기') : ''}${b('voice', Dub.live() ? '더빙 끄기' : '더빙 켜기')}<span></span>${P === 'brief' ? b('skip', G.beat === all - 1 ? '연습 없이 시작' : '설명 건너뛰기') + b('back', '이전 설명', ` class="prev"${G.beat ? '' : ' disabled'}`) : ''}${G.practice && P !== 'pdone' ? b('skip', '연습 건너뛰기') : ''}${G.practice || P === 'pdone' ? b('review', '설명 다시 보기', ' class="prev"') : ''}${G.paused || G.endAt ? b('pause', G.paused ? '계속' : '멈추기') : ''}${b('next', nx, ` class="go"${no ? ' disabled' : ''}`)}`);
  }
  function idle() { let t; const f = () => { document.body.classList.remove('idle'); clearTimeout(t); t = setTimeout(() => document.body.classList.add('idle'), 4000); }; ['pointermove', 'pointerdown', 'keydown'].forEach(e => addEventListener(e, f)); f(); }
  addEventListener('keydown', e => { if (!G || /INPUT|BUTTON/.test(e.target.tagName)) return; if (!$('#sheet').hidden) { if (e.key === 'Escape') sheet(''); return; } if (e.key === ' ' || e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); next(); } if (e.key === 'ArrowLeft' || e.key === 'PageUp') back(); if (e.key === '+' || e.key === '=') shift(10000); if (e.key === '-') shift(-10000); });

  /* ---------- 설정: 인원에 맞춘 조절 ---------- */
  function settings() {
    const s = G.set, n = E.active(G).length, st = (k, t, v) => `<div class="st"><span>${t}</span><button data-a="adj" data-v="${k}|-1" aria-label="${t} 줄이기">−</button><b>${v}</b><button data-a="adj" data-v="${k}|1" aria-label="${t} 늘리기">+</button></div>`;
    const body = tab === 0 ? `<p class="now">지금 ${n}명${n >= E.MIN ? `, ${GAME.size(n, s)}` : ''}</p>${st('bots', '가상 학생', E.list(G).filter(p => p.bot).length + '명')}${(GAME.nums || []).map(x => st(x.k, x.t, x.v(n, s))).join('')}${st('rounds', '라운드 수', s.rounds)}${GAME.times.map(([k, t]) => st('t.' + k, t, s.times[k] + '초')).join('')}${GAME.level ? st('level', GAME.level[0], GAME.level[1][s.level]) : ''}<div class="st"><span>순위 공개</span><button class="w" data-a="tog" data-v="all">${s.all ? '전체' : '5위까지'}</button></div><p class="fine">인원이 바뀌면 ${GAME.auto} 라운드마다 저절로 다시 맞춰집니다.${GAME.fine ? ` ${GAME.fine}` : ''}</p>`
      : `<div class="bots"><button data-a="bot" data-v="1">가상 학생 1명 추가</button><button data-a="bot" data-v="5">5명 추가</button><button data-a="nobot">모두 빼기</button></div><ul class="ros">${E.list(G).map(x => `<li class="${x.rest || !(x.on || x.bot) ? 'off' : ''}"><b>${esc(x.name)}</b><small>${x.rest ? '쉬는 중' : x.bot ? '가상' : x.on ? '' : '끊김'}</small><span>${x.coins}</span><button data-a="rest" data-v="${x.id}">${x.rest ? '참가' : '쉬기'}</button><button data-a="kick" data-v="${x.id}">내보내기</button></li>`).join('') || '<li>아직 아무도 없습니다</li>'}</ul>`;
    sheet(`<div class="tabs"><button data-a="tab" data-v="0" class="${tab ? '' : 'on'}">인원과 규칙</button><button data-a="tab" data-v="1" class="${tab ? 'on' : ''}">참가자</button><button data-a="close" class="x">닫기</button></div>${body}`);
  }
  const chg = f => (v, b) => { if (!G) return; f(v, b); push(); settings(); }, keep = () => { if (solo) return; const s = JSON.parse(JSON.stringify(G.set)); if (G.phase !== 'lobby') s.rounds = E.DEFAULTS.rounds; LS.set('set', s); };
  Object.assign(acts, {
    next: () => G && next(), back, review, minus: () => shift(-10000), plus: () => shift(10000), pause, set: settings, tab: v => { tab = +v; settings(); }, skip: () => { if (!G || now() - skipT < 700) return; const br = G.phase === 'brief'; if (!br && !G.practice) return; skipT = now(); round(br && G.beat < GAME.brief(G).length - 1); }, qr: () => { try { parent.Hub.qr(); } catch (_) {} }, mute: () => { if (S.toggle()) revoice(); if (window.Music) Music.sync(); bar(); }, music: () => { Music.toggle(); bar(); }, voice: () => { const v = !Dub.live(); Dub.set(v); parent.postMessage({ mc: 1, t: 'dub', v }, '*'); if (v) { if (!S.isOn()) S.toggle(); revoice(); } bar(); },
    bot: chg(v => addBots(Math.min(+v, E.MAX - G.order.length))), nobot: chg(() => E.list(G).filter(p => p.bot).forEach(p => E.removePlayer(G, p.id))), rest: chg(v => { const p = G.players[v]; if (p) p.rest = !p.rest; }), kick: chg(v => E.removePlayer(G, v)), tog: chg(k => { G.set[k] = !G.set[k]; keep(); }),
    adj: chg(v => { const [k, d0] = v.split('|'), d = +d0, s = G.set, cl = Base.cl; if (k === 'rounds') s.rounds = cl(s.rounds + d, Math.max(2, G.round), GAME.maxr || 10); else if (k === 'bots') { if (d > 0) addBots(E.list(G).length < E.MAX ? 1 : 0); else { const b = E.list(G).filter(p => p.bot).pop(); if (b) E.removePlayer(G, b.id); } } else if ((GAME.nums || []).some(x => x.k === k)) s[k] = GAME.nums.find(x => x.k === k).to(E.active(G).length, s, d); else if (k === 'level') s.level = cl(s.level + d, 0, 2); else { const t = k.slice(2), q = GAME.times.find(x => x[0] === t); s.times[t] = cl(s.times[t] + d * (q[2] || 5), 10, 300); } keep(); })
  });
  window.Host = { open, state: () => G, next: () => next(), saved: () => { const s = LS.get('host'); return s && s.G && now() - s.at < 8 * 3600e3 ? s : null; } };
})();
