/* 진행 화면: 교실 TV에 띄우는 화면이자 선생님이 넘기는 화면. 게임의 모든 상태를 가진다.
   학생의 금고에 무엇이 있는지는 공개 전까지 이 화면 어디에도 나오지 않는다. */
(function () {
  'use strict';
  const { $, params, esc, sg, LS, SS, toast, sheet, acts, put, safe, WORD, rules } = App, E = Engine, S = Sound;
  const OPEN = 3400, TALLY = 4000, SHOW = 4600;                         /* 공개: 상대 금고, 반 전체 결과, 돋보인 한마디를 보여 주는 시간(ms) */
  const NAMES = ['가온', '나래', '다온', '라온', '마루', '바다', '새벽', '아라', '자람', '찬솔', '하늘', '해솔', '보람', '이든', '윤슬', '도담', '슬기', '한결', '가람', '누리', '은별', '소담', '예솔', '태오', '시우', '채운', '하람', '미르', '단비', '초롱'];
  const KEY = { lobby: '게임 설명 시작', brief: '다음', pdone: '1라운드 시작', claim: '바로 다음', doubt: '바로 열기', reveal: '건너뛰기', rank: '다음 라운드', final: '다음' };
  let G, net, room = '', solo = false, dirty = false, saveAt = 0, tab = 0, last = {};
  const conns = new Map(), sent = new Map(), tok = {}, bots = {};
  const link = () => { if (window.HUB) return HUB.link; const u = new URL(location.href); u.search = u.hash = ''; const h = params.get('peerhost'); return `${u.href}?room=${room}${h ? '&peerhost=' + encodeURIComponent(h) : ''}`; };

  /* ---------- 열기 ---------- */
  async function open(sv, isSolo) {
    solo = !!isSolo; $('#app').innerHTML = '<main class="wait"><p>문을 여는 중입니다</p></main>'; let err = '';
    for (let i = 0; i < 6; i++) {
      const r = sv ? sv.room : (window.HUB && HUB.room) || String(1000 + Math.floor(Math.random() * 9000)), n = Net.host(solo);
      n.onMessage(onMsg); n.onStatus(() => {}); n.onLeave(k => { const c = conns.get(k); conns.delete(k); sent.delete(k); if (c) away(c.pid); dirty = true; });
      try { await n.open(r); net = n; room = r; break; } catch (e) { err = e; if (e !== 'unavailable-id') break; if (sv) await new Promise(f => setTimeout(f, 2500)); }
    }
    if (!net) { Main.home(err === 'unavailable-id' ? '같은 방이 다른 창에 열려 있습니다. 그 창을 닫고 다시 시도하세요.' : '방을 열지 못했습니다. 인터넷 연결을 확인하고 다시 시도하세요.'); return; }
    if (sv) { G = sv.G; Object.assign(tok, sv.tok); for (const p of E.list(G)) p.on = p.bot; if (G.endAt) { G.left = Math.max(5000, G.endAt - sv.at); G.endAt = 0; G.paused = true; }}
    else G = E.create(solo ? {} : LS.get('set3'));
    if (!solo) SS.set('host', room);
    document.body.className = 'is-host' + (solo ? ' solo' : '');
    $('#app').innerHTML = `<div class="stage"><div id="bg"></div><div class="veil"></div><header id="top"></header><main id="scene"></main></div>${solo ? '<aside><p>학생 기기</p><iframe name="s1" title="학생 기기 화면" src="' + 'student.html' + '"></iframe></aside>' : ''}<nav id="bar"></nav>`;
    if (solo) addBots(11);
    clock(); idle(); push(); if (sv) toast('이어서 열었습니다. 학생들이 다시 연결되면 계속을 누르세요.');
  }
  function clock() {                                        /* 창이 가려져도 늦어지지 않게 Worker로 시간을 잰다 */
    try { const w = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),200)'], { type: 'text/javascript' }))); w.onmessage = beat; w.onerror = () => setInterval(beat, 200); } catch (_) { setInterval(beat, 200); }
    addEventListener('beforeunload', e => { if (solo) return; save(true); if (!['lobby', 'final'].includes(G.phase)) { e.preventDefault(); e.returnValue = ''; } });
  }
  function save(now) { if (solo || !G || (!now && Date.now() - saveAt < 1500)) return; saveAt = Date.now(); LS.set('host', { room, G, tok, at: saveAt }); }
  function away(pid) { const p = G.players[pid]; if (p && ![...conns.values()].some(c => c.pid === pid)) p.on = false; }
  const addBots = n => { for (let i = 0; i < n; i++) { const used = E.list(G).map(p => p.name), f = NAMES.filter(x => !used.includes(x)); E.addPlayer(G, (f.length ? f : NAMES)[Math.floor(Math.random() * (f.length || NAMES.length))], true); } };

  /* ---------- 시간 ---------- */
  const now = () => Date.now(), leftMs = () => G.paused ? G.left : G.endAt ? Math.max(0, G.endAt - now()) : 0;
  const pages = () => G.set.all ? Math.ceil(G.ranks.length / 10) : 1;
  const dur = () => ({ reveal: OPEN + TALLY + (E.digest(G).top ? SHOW : 0), rank: G.set.all ? pages() * 4000 + 3000 : 7000 }[G.phase] || (G.set.times[G.phase] || 0) * 1000);
  function arm() { const d = dur(); G.paused = G.hold = false; G.left = 0; G.span = d; G.endAt = d ? now() + d : 0; G.step = 0; }
  const passed = () => (G.span || 0) - leftMs();
  function beat() {
    const t = now();
    for (const [k, c] of conns) if (!solo && t - c.last > 13000) { conns.delete(k); sent.delete(k); net.drop(k); away(c.pid); dirty = true; }
    if (!G.paused && TIMED.includes(G.phase)) for (const id of E.inRound(G)) {
      const p = G.players[id], h = G.hand[id]; if (!p.bot || (G.phase === 'claim' ? h.say !== null : h.done)) continue; const key = G.phase + G.round + G.practice + id;
      if (!bots[key]) bots[key] = t + 1500 + Math.random() * 6000; if (t < bots[key]) continue; (G.phase === 'claim' ? E.botSay : E.botJudge)(G, id, Math.random); dirty = true;
    }
    if (G.endAt && !G.paused) {
      const pr = E.progress(G); if (!G.hold && pr && pr[1] && pr[0] === pr[1] && G.endAt - t > 1600) { G.endAt = t + 1000; dirty = true; }
      if (t >= G.endAt) step();
    }
    if (dirty) push(); else { frame(); save(); }
  }

  /* ---------- 진행 ---------- */
  function step() {
    const r = E.next(G); if (r === null) { G.paused = true; G.left = 1000; G.endAt = 0; toast('참가자가 2명보다 적습니다.'); return push(); }
    arm(); push();
  }
  function round(practice) { E.reset(G); if (E.startRound(G, practice)) arm(); else toast('2명부터 시작할 수 있습니다.'); push(); }
  function next() {
    const p = G.phase;
    if (p === 'lobby') { if (E.active(G).length < E.MIN) return toast('2명부터 시작할 수 있습니다.'); G.phase = 'brief'; G.beat = 0; Dub.ready([...briefing().map(b => b.dub), ...Object.keys(PRACTICE)]); G.quiz = {}; }
    else if (p === 'brief') { if (G.beat < briefing().length - 1) G.beat++; else return round(true); }
    else if (p === 'pdone') return round(false);
    else if (p === 'final') { if (G.step < 2) { G.step++; } else return again(); }
    else return step();
    push();
  }
  function back() { if (G.phase === 'brief' && G.beat) G.beat--; else if (G.phase === 'final' && G.step) G.step--; push(); }
  /* 남은 시간 늘리기와 줄이기. 늘리면 모두 끝내도 저절로 넘어가지 않고 그 시간을 지킨다. */
  const TIMED = ['claim', 'doubt'];
  function shift(d) {
    if (!TIMED.includes(G.phase) || !(G.endAt || G.paused)) return; const a = leftMs(), z = Math.max(Math.min(a, 5000), Math.min(600000, a + d));
    if (d > 0) G.hold = true; if (G.paused) G.left = z; else G.endAt = now() + z; G.span += z - a; push();
  }
  /* 연습 한 판을 멈추고 설명으로 돌아간다(연습은 원래 점수를 세지 않는다) */
  function review() { if (!G.practice && G.phase !== 'pdone') return; for (const k in bots) delete bots[k]; E.reset(G); Object.assign(G, { phase: 'brief', practice: false, beat: briefing().length - 1, hand: {}, res: null, endAt: 0, left: 0, paused: false, step: 0 }); push(); }
  function again() { for (const p of E.list(G)) if (!p.on && !p.bot) E.removePlayer(G, p.id); E.reset(G); Object.assign(G, { phase: 'lobby', practice: false, pairs: [], hand: {}, res: null, endAt: 0, left: 0, paused: false, step: 0 }); push(); }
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
      for (const x in tok) if (tok[x] === p.id && x !== t) delete tok[x]; tok[t] = p.id; p.on = true;
      for (const [o, oc] of conns) if (oc.pid === p.id && o !== k) { net.send(o, { k: 'no', r: '다른 기기에서 같은 이름으로 들어왔습니다.' }); conns.delete(o); sent.delete(o); net.drop(o); }
      conns.set(k, { pid: p.id, last: now() }); sent.delete(k); dirty = true; return;
    }
    if (!c || !G.players[c.pid]) return; const id = c.pid;
    if (m.k === 'say') E.say(G, id, m.gem === true); else if (m.k === 'judge') E.judge(G, id, m.stake | 0);
    else if (m.k === 'quiz' && G.phase === 'brief') { const q = G.quiz[G.beat] || (G.quiz[G.beat] = {}); if (m.b === G.beat && q[id] == null) q[id] = m.a ? 1 : 0; } else return;
    dirty = true;
  }

  /* ---------- 학생에게 보낼 것: 자기 금고와 상대가 한 말만 ---------- */
  function forPlayer(id) {
    const p = G.players[id], h = G.hand[id], nm = i => G.players[i] ? G.players[i].name : '', s = { phase: G.phase, round: G.round, prac: G.practice, last: G.last, name: p.name, coins: p.coins, rest: p.rest, paused: G.paused, in: !!h };
    if (G.phase === 'brief') { const b = briefing()[G.beat]; s.beat = G.beat; if (b.ask) { s.ask = b.ask; s.mine = (G.quiz[G.beat] || {})[id]; if (s.mine != null) s.ok = b.ok; } }
    if (h && G.phase === 'claim') { s.gem = h.gem; s.say = h.say; s.foe = nm(h.by); }
    if (h && G.phase === 'doubt') { const o = G.hand[h.of]; s.foe = nm(h.of); s.word = o && s.foe ? o.say : null; s.done = h.done; s.stake = h.stake; }
    if (h && G.phase === 'reveal' && G.res[id]) { const r = G.res[id], o = G.res[r.of], b = G.res[r.by]; s.openMs = OPEN; s.res = { foe: nm(r.of), box: o ? o.gem : null, stake: r.stake, open: r.open, by: nm(r.by), mine: r.gem, opened: !!(b && b.stake), own: r.own, total: r.total }; }
    if ((G.phase === 'rank' || G.phase === 'final') && G.ranks.length) { const i = G.ranks.findIndex(r => r.id === id), r = G.ranks[i]; if (r) { const up = G.ranks.slice(0, i).reverse().find(x => x.coins > r.coins); s.rank = r.rank; s.prev = r.prev; s.n = G.ranks.length; s.gap = up ? up.coins - r.coins : 0; s.d = r.d; } }
    return s;
  }
  function push() {
    dirty = false; const left = leftMs();
    for (const [k, c] of conns) {
      if (!G.players[c.pid]) { net.send(k, { k: 'no', r: '선생님이 방에서 내보냈습니다.' }); conns.delete(k); sent.delete(k); net.drop(k); continue; }
      const s = forPlayer(c.pid), j = JSON.stringify(s) + G.endAt + G.paused + G.left; if (sent.get(k) === j) continue; sent.set(k, j); net.send(k, { k: 'st', s, left, past: passed() });
    }
    render(); save();
  }

  /* ---------- 화면 ---------- */
  function bg(name) {
    if (last.bg === name) return; last.bg = name; const w = $('#bg'), old = [...w.children]; const d = document.createElement('div'); if (name) d.style.backgroundImage = `url(img/${name}.webp)`; w.append(d); requestAnimationFrame(() => requestAnimationFrame(() => d.classList.add('on'))); setTimeout(() => old.forEach(x => x.remove()), 1300);
  }
  const line = (h1, p) => `<div class="say"><h1>${h1}</h1>${p ? `<p>${p}</p>` : ''}</div>`;
  function render() {
    const P = G.phase, inR = ['claim', 'doubt', 'reveal', 'rank'].includes(P), pr = E.progress(G);
    document.body.dataset.p = P; if (P !== 'brief') document.body.classList.remove('dim');
    put('#top', `<span>${P === 'lobby' ? '' : P === 'brief' ? '게임 설명' : G.practice ? '연습' : inR ? (G.last ? '마지막 라운드, 모두 2배' : `${G.round} / ${G.set.rounds} 라운드`) : ''}</span>${pr ? `<span class="cnt">${pr[0]} / ${pr[1]}명</span>` : ''}<time></time>`);
    bar(); let h = '', key = P + G.round + G.practice + G.beat + '.' + G.step;
    if (P === 'lobby') {
      const L = E.active(G); bg('hero');
      if (solo) h = `<div class="title"><h1>거짓말 금고</h1><p>오른쪽 학생 기기로 직접 해 보세요.</p></div>`;
      else { if (last.link !== link()) { last.link = link(); const q = qrcode(0, 'M'); q.addData(last.link); q.make(); last.qr = q.createDataURL(8, 0); } h = `<div class="lobby"><div class="title"><h1>거짓말 금고</h1><p>${L.length ? `${L.length}명이 들어왔습니다` : '기기로 들어오세요'}</p></div><div class="qr"><img src="${last.qr}" alt="입장 QR 코드"><b>${room}</b><small>${esc((window.HUB && HUB.site || location.host + location.pathname).replace(/\/(index\.html)?$/, ""))}</small></div></div>`; }
    } else if (P === 'brief') return brief(key);
    else if (P === 'pdone') { bg('hero'); h = line('이제 진짜입니다', '모두 20코인으로 다시 시작합니다.'); }
    else if (P === 'claim') { bg('claim'); h = line('뭐라고 말할까요?', '거짓말해도 됩니다.'); }
    else if (P === 'doubt') { bg('doubt'); h = line('열까요?', '상대의 말을 믿을 수 있습니까?'); }
    else if (P === 'reveal' || P === 'rank' || P === 'final') { if (last.key !== key) { last.key = key; last.sub = ''; speak(); } return frame(); }
    if (last.key !== key) { last.key = key; S.play(P === 'lobby' ? '' : 'beat'); speak(); $('#scene').className = ''; void $('#scene').offsetWidth; $('#scene').className = 'in'; }
    put('#scene', h); frame();
  }
  function brief(key) {
    const all = briefing(), b = all[G.beat], prev = all[G.beat - 1], pq = G.quiz[G.beat - 1];
    if (last.key !== key) {
      last.key = key; document.body.classList.toggle('dim', !!b.recap); S.play(b.fx || (b.ask ? 'ask' : 'beat')); speak();
      const over = (b.on || []).map(([t, x, y, k]) => `<b class="ov ${k}" style="left:${x}%;top:${y}%">${t}</b>`).join('');
      if (b.safe != null) { bg(''); $('#scene')._h = null; $('#scene').className = 'in'; $('#scene').innerHTML = `<div class="bsafe safe"></div>${over}<div class="cap"><p>${b.say}</p></div>`; const s = safe($('.bsafe')); s.shut(); if (b.safe) setTimeout(() => { if (last.key === key) { S.play('open'); s.open(b.safe); } }, 500); }
      else if (b.recap) { bg('hero'); $('#scene')._h = null; $('#scene').className = 'in'; $('#scene').innerHTML = `${rules()}<div class="cap"><p>${b.say}</p></div>`; }
      else {
        bg(b.img); let res = ''; if (prev && prev.ask && pq) { const v = Object.values(pq); if (v.length) res = `<small>${v.length}명 중 ${v.filter(x => x === prev.ok).length}명이 맞혔습니다</small>`; }
        $('#scene')._h = null; $('#scene').className = 'in'; $('#scene').innerHTML = `${over}<div class="cap${b.ask ? ' ask' : ''}">${res}<p>${b.say}</p></div>`;
      }
    }
    frame();
  }
  /* 시간에 따라 바뀌는 장면 */
  function frame() {
    const t = $('#top time'), ms = leftMs(), sec = Math.ceil(ms / 1000), timed = TIMED.includes(G.phase), tx = timed && (G.endAt || G.paused) ? `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}` : '';
    if (t && t.textContent !== tx) { t.textContent = tx; t.className = sec <= 5 && !G.paused ? 'hot' : G.paused ? 'pz' : ''; if (timed && sec <= 5 && sec > 0 && !G.paused) S.play('tick'); }
    if (G.phase === 'reveal') reveal(); if (G.phase === 'rank') ranks(); if (G.phase === 'final') final();
  }
  const swap = (key, h, snd) => { if (last.sub === key) return false; last.sub = key; const s = $('#scene'); s._h = null; s.className = ''; void s.offsetWidth; s.className = 'in'; s.innerHTML = h; if (snd) S.play(snd); return true; };
  function reveal() {
    const d = E.digest(G), ms = passed(), t = d.top;
    if (ms < OPEN) { bg('duel'); return swap('open', line('금고가 열립니다', '내 기기를 보세요.'), 'open'); }
    if (ms < OPEN + TALLY || !t) { bg('duel'); return swap('sum', d.lies ? line(`거짓말 ${d.lies}번`, `${d.ok ? `그중 ${d.ok}번이 통했습니다.` : '하나도 통하지 않았습니다.'}`) : line('모두 진실', '아무도 거짓말하지 않았습니다.'), 'beat'); }
    bg(''); const who = G.players[t.id] ? esc(G.players[t.id].name) : '', say = `“${WORD(t.say)}입니다”`;
    if (swap('top', `<div class="bsafe safe"></div><div class="cap mo"><h1>${who}</h1><p>${t.gem ? (t.lie ? `${say} 한마디로 보석을 지켰습니다.` : '진실을 말하고도 의심받아 보석을 지켰습니다.') : (t.lie ? `${say} 한마디로 ${t.own}코인을 빼앗았습니다.` : `함정이라고 진실을 말하고도 ${t.own}코인을 빼앗았습니다.`)}</p></div>`, 'open')) { const s = safe($('.bsafe')); s.shut(); s.open(t.gem ? 'gem' : 'trap'); }
  }
  const row = (r, k) => { const p = G.players[r.id], mv = r.prev ? r.prev - r.rank : 0; return `<li style="--i:${k}"><i>${r.rank}</i><b>${esc(p ? p.name : '')}</b><em class="${mv > 0 ? 'up' : mv < 0 ? 'dn' : ''}">${mv ? `${Math.abs(mv)}계단 ${mv > 0 ? '상승' : '하락'}` : ''}</em><strong>${r.coins}</strong></li>`; };
  function ranks() {
    bg('hero'); const all = G.set.all, pg = all ? Math.min(pages() - 1, Math.floor(passed() / 4000)) : 0, a = all ? G.ranks.slice(pg * 10, pg * 10 + 10) : G.ranks.slice(0, 5);
    swap('r' + pg, `<div class="board${all ? ' two' : ''}"><h1>${G.round}라운드까지의 순위</h1><ol>${a.map(row).join('')}</ol></div>`, 'rank');
  }
  function final() {
    bg('podium'); const T = G.ranks.slice(0, 3), nm = i => T[i] && G.players[T[i].id] ? esc(G.players[T[i].id].name) : '';
    if (G.step === 0) swap('f0', `<div class="pod">${[[1, 1], [0, 0], [2, 2]].map(([i, c]) => T[i] ? `<div class="s${c}"><b>${nm(i)}</b><span>${T[i].coins}코인</span></div>` : '<div></div>').join('')}</div>`, 'win');
    else if (G.step === 1) { const a = E.awards(G); swap('f1', `<div class="aw">${a.map(x => `<div><span>${x[0]}</span><b>${esc(x[1])}</b><small>${x[2]}</small></div>`).join('')}</div>`, 'rank'); }
    else swap('f2', line('무엇을 보고 믿었나요?', '말이었나요, 표정이었나요?'), 'ask');
  }
  /* 설명과 연습 한 판에서 지금 나올 더빙 */
  function speak() {
    if (G.phase === 'brief') { const b = briefing()[G.beat]; Dub.say(b.dub, b.say, b.safe || b.fx === 'open' ? 900 : 350); }
    else if ((G.practice || G.phase === 'pdone') && PRACTICE[G.phase]) Dub.say(G.phase, PRACTICE[G.phase]); else Dub.stop();
  }

  /* ---------- 아래쪽 조작 줄 ---------- */
  function bar() {
    const P = G.phase, few = P === 'lobby' && E.active(G).length < E.MIN, b = (a, t, c) => `<button data-a="${a}"${c || ''}>${t}</button>`;
    const end = P === 'brief' && G.beat === briefing().length - 1, nx = end ? '연습 시작' : P === 'final' && G.step === 2 ? '처음으로' : P === 'reveal' && !G.practice && G.last ? '최종 결과' : KEY[P];
    put('#bar', `${b('set', '설정')}${b('leave', '게임 고르기')}${b('full', '전체 화면')}${b('mute', S.isOn() ? '소리 끄기' : '소리 켜기')}${P === 'brief' || G.practice ? b('voice', Dub.isOn() ? '더빙 끄기' : '더빙 켜기') : ''}<span></span>${P === 'lobby' ? b('skip', '설명 없이 시작', few ? ' disabled' : '') : ''}${P === 'brief' ? b('skip', '설명 건너뛰기') + b('back', '이전 설명', ` class="prev"${G.beat ? '' : ' disabled'}`) : ''}${G.practice || P === 'pdone' ? b('review', '설명 다시 보기', ' class="prev"') : ''}${TIMED.includes(P) && (G.paused || G.endAt) ? b('minus', '−10초', ' class="tm" aria-label="남은 시간 10초 줄이기"') + b('plus', '+10초', ' class="tm" aria-label="남은 시간 10초 늘리기"') : ''}${G.paused || G.endAt ? b('pause', G.paused ? '계속' : '멈추기') : ''}${b('next', nx, ` class="go"${few ? ' disabled' : ''}`)}`);
  }
  function idle() { let t; const f = () => { document.body.classList.remove('idle'); clearTimeout(t); t = setTimeout(() => document.body.classList.add('idle'), 4000); }; ['pointermove', 'pointerdown', 'keydown'].forEach(e => addEventListener(e, f)); f(); }
  addEventListener('keydown', e => { if (!G || /INPUT|BUTTON/.test(e.target.tagName)) return; if (!$('#sheet').hidden) { if (e.key === 'Escape') sheet(''); return; } if (e.key === ' ' || e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); next(); } if (e.key === 'ArrowLeft' || e.key === 'PageUp') back(); if (e.key === '+' || e.key === '=') shift(10000); if (e.key === '-') shift(-10000); });

  /* ---------- 설정: 인원에 맞춘 조절 ---------- */
  function settings() {
    const s = G.set, n = E.active(G).length, st = (k, n, v) => `<div class="st"><span>${n}</span><button data-a="adj" data-v="${k}|-1" aria-label="${n} 줄이기">−</button><b>${v}</b><button data-a="adj" data-v="${k}|1" aria-label="${n} 늘리기">+</button></div>`, tg = (k, n, a, b) => `<div class="st"><span>${n}</span><button class="w" data-a="tog" data-v="${k}">${s[k] ? a : b}</button></div>`;
    const body = tab === 0 ? `<p class="now">지금 ${n}명${n > 1 ? (n % 2 ? `, 둘씩 만나고 한 조만 셋` : `, 둘씩 ${n / 2}조`) : ''}</p>${st('rounds', '라운드 수', s.rounds)}${st('time', '고르는 시간', s.times.claim + '초')}${tg('all', '순위 공개', '전체', '5위까지')}<p class="fine">인원이 바뀌면 짝은 라운드마다 저절로 다시 맞춰집니다.</p>`
      : `<div class="bots"><button data-a="bot" data-v="1">가상 학생 1명 추가</button><button data-a="bot" data-v="5">5명 추가</button><button data-a="nobot">모두 빼기</button></div><ul class="ros">${E.list(G).map(x => `<li class="${x.rest || !(x.on || x.bot) ? 'off' : ''}"><b>${esc(x.name)}</b><small>${x.rest ? '쉬는 중' : x.bot ? '가상' : x.on ? '' : '끊김'}</small><span>${x.coins}</span><button data-a="rest" data-v="${x.id}">${x.rest ? '참가' : '쉬기'}</button><button data-a="kick" data-v="${x.id}">내보내기</button></li>`).join('') || '<li>아직 아무도 없습니다</li>'}</ul>`;
    sheet(`<div class="tabs"><button data-a="tab" data-v="0" class="${tab ? '' : 'on'}">인원과 규칙</button><button data-a="tab" data-v="1" class="${tab ? 'on' : ''}">참가자</button><button data-a="close" class="x">닫기</button></div>${body}`);
  }
  const chg = f => (v, b) => { if (!G) return; f(v, b); push(); settings(); };
  Object.assign(acts, {
    next: () => G && next(), back: () => back(), review: () => review(), minus: () => shift(-10000), plus: () => shift(10000), pause: () => pause(), leave: () => { if (window.LV_PREVIEW) location.reload(); else location.href = location.pathname; }, set: () => settings(), tab: v => { tab = +v; settings(); },
    skip: () => round(false), mute: () => { S.toggle(); bar(); }, voice: () => { if (Dub.toggle()) speak(); bar(); },
    bot: chg(v => addBots(Math.min(+v, E.MAX - G.order.length))), nobot: chg(() => E.list(G).filter(p => p.bot).forEach(p => E.removePlayer(G, p.id))),
    rest: chg(v => { const p = G.players[v]; if (p) p.rest = !p.rest; }), kick: chg(v => E.removePlayer(G, v)), tog: chg(k => { G.set[k] = !G.set[k]; keep(); }),
    adj: chg(v => {
      const [k, d0] = v.split('|'), d = +d0, s = G.set, cl = (x, a, b) => Math.max(a, Math.min(b, x));
      if (k === 'rounds') s.rounds = cl(s.rounds + d, Math.max(1, G.round), 15); if (k === 'time') s.times.claim = s.times.doubt = cl(s.times.claim + d * 5, 10, 60); keep();
    })
  });
  const keep = () => { if (solo) return; const s = JSON.parse(JSON.stringify(G.set)); if (G.phase !== 'lobby') s.rounds = E.DEFAULTS.rounds; LS.set('set3', s); };
  window.Host = { open, saved: () => { const s = LS.get('host'); return s && s.G && s.G.pairs && Date.now() - s.at < 8 * 3600e3 ? s : null; }, state: () => G };
})();
