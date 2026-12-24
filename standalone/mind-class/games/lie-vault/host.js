/* 진행 화면: 교실 TV에 띄우는 화면이자 선생님이 넘기는 화면. 게임의 모든 상태를 가진다.
   학생의 보석 수는 공개 전까지 이 화면 어디에도 나오지 않는다. */
(function () {
  'use strict';
  const { $, params, esc, sg, room: RN, LS, SS, toast, sheet, acts, put, safe, rules } = App, E = Engine, S = Sound;
  const STEP = 3200, SHOW = 4600;                          /* 금고 한 개, TV 장면 한 개를 보여 주는 시간(ms) */
  const NAMES = ['가온', '나래', '다온', '라온', '마루', '바다', '새벽', '아라', '자람', '찬솔', '하늘', '해솔', '보람', '이든', '윤슬', '도담', '슬기', '한결', '가람', '누리', '은별', '소담', '예솔', '태오', '시우', '채운', '하람', '미르', '단비', '초롱'];
  const BG = { lobby: 'hero', pdone: 'hero', seat: 'four', claim: 'claim', doubt: 'doubt', reveal: 'hero', rank: 'hero', final: 'podium' };
  const KEY = { lobby: '게임 설명 시작', brief: '다음', pdone: '1라운드 시작', seat: '모두 앉았습니다', claim: '선언 마감', doubt: '의심 마감', reveal: '건너뛰기', rank: '다음 라운드', final: '다음' };
  let G, net, room = '', solo = false, dirty = false, saveAt = 0, tab = 0, last = {}, moments = [], shown = -1, cur = '';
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
    if (sv) { G = sv.G; Object.assign(tok, sv.tok); for (const p of E.list(G)) p.on = p.bot; if (G.endAt) { G.left = Math.max(5000, G.endAt - sv.at); G.endAt = 0; G.paused = true; } if (G.phase === 'reveal') moments = E.moments(G); }
    else G = E.create(solo ? {} : LS.get('set'));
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
  const bigRoom = () => Math.max(3, ...G.tables.map(t => t.ids.length)), openMs = () => bigRoom() * STEP + 2600;
  const pages = () => G.set.all ? Math.ceil(G.ranks.length / 10) : 1;
  const dur = () => ({ reveal: openMs() + moments.length * SHOW, rank: G.set.all ? pages() * 4500 + 6000 : 12000 }[G.phase] || (G.set.times[G.phase] || 0) * 1000);
  function arm() { const d = dur(); G.paused = false; G.left = 0; G.span = d; G.endAt = d ? now() + d : 0; shown = -1; G.step = 0; }
  const passed = () => (G.span || 0) - leftMs();
  function beat() {
    const t = now();
    for (const [k, c] of conns) if (!solo && t - c.last > 13000) { conns.delete(k); sent.delete(k); net.drop(k); away(c.pid); dirty = true; }
    if (!G.paused && (G.phase === 'claim' || G.phase === 'doubt')) for (const id of E.inRound(G)) {
      const p = G.players[id], h = G.hand[id]; if (!p || !p.bot) continue; const key = G.phase + G.round + G.practice + id, wait = G.phase === 'claim' ? [2500, 9000] : [5000, 16000];
      if (!bots[key]) bots[key] = t + wait[0] + Math.random() * wait[1]; if (t < bots[key]) continue;
      if (G.phase === 'claim' && !h.say) { E.botSay(G, id, Math.random); dirty = true; } else if (G.phase === 'doubt' && !h.done) { E.botDoubt(G, id, Math.random); dirty = true; }
    }
    if (G.endAt && !G.paused) {
      const pr = E.progress(G); if (pr && pr[1] && pr[0] === pr[1] && G.endAt - t > 2600) { G.endAt = t + 2000; dirty = true; }
      if (t >= G.endAt) step();
    }
    if (dirty) push(); else { frame(); save(); }
  }

  /* ---------- 진행 ---------- */
  function step() {
    const r = E.next(G); if (r === null) { G.paused = true; G.left = 1000; G.endAt = 0; toast('참가자가 3명보다 적습니다.'); return push(); }
    if (r === 'reveal') moments = E.moments(G); arm(); push();
  }
  function round(practice) { E.reset(G); if (E.startRound(G, practice)) arm(); else toast('3명부터 시작할 수 있습니다.'); push(); }
  function next() {
    const p = G.phase;
    if (p === 'lobby') { if (E.active(G).length < 3) return toast('3명부터 시작할 수 있습니다.'); G.phase = 'brief'; G.beat = 0; Dub.ready([...briefing().map(b => b.dub), ...Object.keys(PRACTICE)]); G.quiz = {}; }
    else if (p === 'brief') { if (G.beat < briefing().length - 1) G.beat++; else return round(true); }
    else if (p === 'pdone') return round(false);
    else if (p === 'final') { if (G.step < 2) { G.step++; } else return again(); }
    else return step();
    push();
  }
  function back() { if (G.phase === 'brief' && G.beat) G.beat--; else if (G.phase === 'final' && G.step) G.step--; push(); }
  /* 연습 한 판을 멈추고 설명으로 돌아간다(연습은 원래 점수를 세지 않는다) */
  function review() { if (!G.practice && G.phase !== 'pdone') return; for (const k in bots) delete bots[k]; E.reset(G); Object.assign(G, { phase: 'brief', practice: false, beat: briefing().length - 1, hand: {}, res: null, endAt: 0, left: 0, paused: false, step: 0 }); push(); }
  function again() { for (const p of E.list(G)) if (!p.on && !p.bot) E.removePlayer(G, p.id); E.reset(G); Object.assign(G, { phase: 'lobby', practice: false, tables: [], hand: {}, reseat: true, endAt: 0, left: 0, paused: false, step: 0 }); if (G.set.rounds < 3) G.set.rounds = E.DEFAULTS.rounds; push(); }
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
    if (m.k === 'say') E.say(G, id, m.n); else if (m.k === 'doubt') E.doubt(G, id, m.to == null ? null : String(m.to), m.stake | 0);
    else if (m.k === 'quiz' && G.phase === 'brief') { const q = G.quiz[G.beat] || (G.quiz[G.beat] = {}); if (m.b === G.beat && q[id] == null) q[id] = m.a ? 1 : 0; } else return;
    dirty = true;
  }

  /* ---------- 학생에게 보낼 것: 자기 금고와 공개된 선언만 ---------- */
  function forPlayer(id) {
    const p = G.players[id], s = { phase: G.phase, round: G.round, prac: G.practice, last: G.last, name: p.name, coins: p.coins, rest: p.rest, M: G.M, paused: G.paused }, h = G.hand[id];
    if (G.phase === 'brief') { const b = briefing()[G.beat]; s.beat = G.beat; if (b.ask) { s.ask = b.ask; s.mine = (G.quiz[G.beat] || {})[id]; if (s.mine != null) s.ok = b.ok; } }
    const t = G.tables.find(x => x.ids.includes(id)); s.in = !!(t && h);
    if (s.in && ['seat', 'claim', 'doubt', 'reveal'].includes(G.phase)) {
      const nm = i => G.players[i] ? G.players[i].name : ''; s.room = RN(t.n); s.fill = p.fill; s.gem = h.gem; s.say = h.say;
      s.mates = t.ids.filter(i => i !== id).map(i => ({ id: i, name: nm(i), say: G.phase === 'doubt' ? G.hand[i].say : 0 }));
      if (G.phase === 'doubt') { s.to = h.to; s.stake = h.stake; s.done = h.done; }
      if (G.phase === 'reveal' && G.res) { s.rows = t.ids.filter(i => G.res[i]).map(i => { const r = G.res[i]; return { id: i, name: nm(i), gem: r.gem, say: r.say, lie: r.lie, by: r.by.length, me: i === id, my: r.by.includes(id) }; }); const r = G.res[id]; s.res = { own: r.own, bait: r.bait, bet: r.bet, total: r.total, caught: r.caught, to: r.to ? nm(r.to) : '' }; s.stepMs = STEP; }
    }
    if ((G.phase === 'rank' || G.phase === 'final') && G.ranks.length) { const i = G.ranks.findIndex(r => r.id === id), r = G.ranks[i]; if (r) { const up = G.ranks.slice(0, i).reverse().find(x => x.coins > r.coins); s.rank = r.rank; s.prev = r.prev; s.n = G.ranks.length; s.gap = up ? up.coins - r.coins : 0; s.d = r.d; } }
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
    if (last.bg === name) return; last.bg = name; const w = $('#bg'), old = [...w.children]; const d = document.createElement('div'); if (name) d.style.backgroundImage = `url(img/${name}.webp)`; w.append(d); requestAnimationFrame(() => requestAnimationFrame(() => d.classList.add('on'))); setTimeout(() => old.forEach(x => x.remove()), 1300);
  }
  const line = (h1, p) => `<div class="say"><h1>${h1}</h1>${p ? `<p>${p}</p>` : ''}</div>`;
  function render() {
    const P = G.phase, inR = ['seat', 'claim', 'doubt', 'reveal', 'rank'].includes(P), pr = E.progress(G);
    document.body.dataset.p = P; if (P !== 'brief') document.body.classList.remove('dim');
    put('#top', `<span>${P === 'lobby' ? '' : P === 'brief' ? '게임 설명' : G.practice ? '연습' : inR ? (G.last ? '마지막 라운드, 모두 2배' : `${G.round} / ${G.set.rounds} 라운드`) : ''}</span>${pr ? `<span class="cnt">${pr[0]} / ${pr[1]}명</span>` : ''}<time></time>`);
    bar(); let h = '', key = P + G.round + G.practice + G.beat + G.step;
    if (P === 'lobby') {
      const L = E.active(G); bg('hero');
      if (solo) h = `<div class="title"><h1>거짓말 금고</h1><p>오른쪽 학생 기기로 직접 해 보세요.</p></div>`;
      else { if (last.link !== link()) { last.link = link(); const q = qrcode(0, 'M'); q.addData(last.link); q.make(); last.qr = q.createDataURL(8, 0); } h = `<div class="lobby"><div class="title"><h1>거짓말 금고</h1><p>${L.length ? `${L.length}명이 들어왔습니다` : '기기로 들어오세요'}</p></div><div class="qr"><img src="${last.qr}" alt="입장 QR 코드"><b>${room}</b><small>${esc((window.HUB && HUB.site || location.host + location.pathname).replace(/\/(index\.html)?$/, ""))}</small></div></div>`; }
    } else if (P === 'brief') return brief(key);
    else if (P === 'pdone') { bg('hero'); h = line('이제 진짜입니다', '모두 20코인으로 다시 시작합니다.'); }
    else if (P === 'seat') { bg('four'); h = line('방으로 모이세요', '내 기기에 나온 글자를 찾아가세요.'); }
    else if (P === 'claim') { bg('claim'); h = line('보석이 몇 개라고 말할까요?', '거짓말해도 됩니다.'); }
    else if (P === 'doubt') { bg('doubt'); h = line('거짓말쟁이를 찾으세요', '서로 묻고, 수상한 한 사람에게 코인을 거세요.'); }
    else if (P === 'reveal' || P === 'rank' || P === 'final') { if (last.key !== key) { last.key = key; last.sub = ''; speak(); } return frame(); }
    if (last.key !== key) { last.key = key; S.play(P === 'lobby' ? '' : 'beat'); speak(); $('#scene').className = ''; void $('#scene').offsetWidth; $('#scene').className = 'in'; }
    put('#scene', h); frame();
  }
  function brief(key) {
    const all = briefing(), b = all[G.beat], prev = all[G.beat - 1], pq = G.quiz[G.beat - 1];
    if (last.key !== key) {
      last.key = key; document.body.classList.toggle('dim', !!b.recap); S.play(b.fx || (b.ask ? 'ask' : 'beat')); speak();
      if (b.safe != null) { bg(''); const el = $('.bsafe'); if (!el) { $('#scene')._h = null; $('#scene').className = 'in'; $('#scene').innerHTML = `<div class="bsafe safe"></div><div class="cap"></div>`; } const s = safe($('.bsafe')); if (b.safe) setTimeout(() => { S.play('open'); s.open(b.safe); }, 500); else s.shut(); $('.cap').innerHTML = `<p>${b.say}</p>`; }
      else if (b.recap) { bg('hero'); $('#scene')._h = null; $('#scene').className = 'in'; $('#scene').innerHTML = `${rules()}<div class="cap"><p>${b.say}</p></div>`; }
      else {
        bg(b.img); let res = ''; if (prev && prev.ask && pq) { const v = Object.values(pq); if (v.length) res = `<small>${v.length}명 중 ${v.filter(x => x === prev.ok).length}명이 맞혔습니다</small>`; }
        $('#scene')._h = null; $('#scene').className = 'in'; $('#scene').innerHTML = `${(b.on || []).map(([t, x, y, k]) => `<b class="ov ${k}" style="left:${x}%;top:${y}%">${t}</b>`).join('')}<div class="cap${b.ask ? ' ask' : ''}">${res}<p>${b.say}</p></div>`;
      }
    }
    frame();
  }
  /* 시간에 따라 바뀌는 장면 */
  function frame() {
    const t = $('#top time'), ms = leftMs(), sec = Math.ceil(ms / 1000), timed = ['seat', 'claim', 'doubt'].includes(G.phase), tx = timed && (G.endAt || G.paused) ? `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}` : '';
    if (t && t.textContent !== tx) { t.textContent = tx; t.className = sec <= 5 && !G.paused ? 'hot' : G.paused ? 'pz' : ''; if (timed && sec <= 5 && sec > 0 && !G.paused) S.play('tick'); }
    if (G.phase === 'reveal') reveal(); if (G.phase === 'rank') ranks(); if (G.phase === 'final') final();
  }
  const swap = (key, h, snd) => { if (last.sub === key) return false; last.sub = key; const s = $('#scene'); s._h = null; s.className = ''; void s.offsetWidth; s.className = 'in'; s.innerHTML = h; if (snd) S.play(snd); return true; };
  function reveal() {
    const i = Math.floor((passed() - openMs()) / SHOW);
    if (passed() < openMs() || !moments.length) { bg('hero'); return swap('open', line('금고가 열립니다', '내 기기를 보세요.'), 'open'); }
    const m = moments[Math.min(i, moments.length - 1)], n = G.players[m.id] ? esc(G.players[m.id].name) : '', x = G.last ? 2 : 1; bg(m.k === 'bait' ? 'truth' : 'lie');
    swap('m' + m.k, `<b class="ov num" style="left:34.5%;top:44%">${m.gem}</b><b class="ov say" style="left:84%;top:18%">${m.say}개</b><div class="cap mo"><h1>${n}</h1><p>${m.k === 'caught' ? `${m.gem}개를 ${m.say}개로 속이려다 들켰습니다.` : m.k === 'bait' ? `진실이었습니다. 의심한 사람에게서 ${m.bait}코인을 빼앗았습니다.` : `${m.gem}개를 ${m.say}개로 완벽하게 속였습니다. ${sg(m.say * x)}`}</p></div>`, m.k === 'caught' ? 'bad' : m.k === 'bait' ? 'coin' : 'open');
  }
  const row = (r, k) => { const p = G.players[r.id], mv = r.prev ? r.prev - r.rank : 0; return `<li style="--i:${k}"><i>${r.rank}</i><b>${esc(p ? p.name : '')}</b><em class="${mv > 0 ? 'up' : mv < 0 ? 'dn' : ''}">${mv ? `${Math.abs(mv)}계단 ${mv > 0 ? '상승' : '하락'}` : ''}</em><strong>${r.coins}</strong></li>`; };
  function ranks() {
    bg('hero'); const all = G.set.all, pg = all ? Math.min(pages() - 1, Math.floor(passed() / 4500)) : 0, a = all ? G.ranks.slice(pg * 10, pg * 10 + 10) : G.ranks.slice(0, 5);
    swap('r' + pg, `<div class="board${all ? ' two' : ''}"><h1>${G.round}라운드까지의 순위</h1><ol>${a.map(row).join('')}</ol></div>`, 'rank');
  }
  function final() {
    bg('podium'); const T = G.ranks.slice(0, 3), nm = i => T[i] && G.players[T[i].id] ? esc(G.players[T[i].id].name) : '';
    if (G.step === 0) swap('f0', `<div class="pod">${[[1, 1], [0, 0], [2, 2]].map(([i, c]) => T[i] ? `<div class="s${c}"><b>${nm(i)}</b><span>${T[i].coins}코인</span></div>` : '<div></div>').join('')}</div>`, 'win');
    else if (G.step === 1) { const a = E.awards(G); swap('f1', `<div class="aw">${a.map(x => `<div><span>${x[0]}</span><b>${esc(x[1])}</b><small>${x[2]}</small></div>`).join('')}</div>`, 'rank'); }
    else swap('f2', line('무엇을 보고 믿었나요?', '말의 내용이었나요, 말하는 태도였나요?'), 'ask');
  }
  /* 설명과 연습 한 판에서 지금 나올 더빙 */
  function speak() {
    if (G.phase === 'brief') { const b = briefing()[G.beat]; Dub.say(b.dub, b.say, b.safe || b.fx === 'open' ? 900 : 350); }
    else if ((G.practice || G.phase === 'pdone') && PRACTICE[G.phase]) Dub.say(G.phase, PRACTICE[G.phase]); else Dub.stop();
  }

  /* ---------- 아래쪽 조작 줄 ---------- */
  function bar() {
    const P = G.phase, few = P === 'lobby' && E.active(G).length < 3, b = (a, t, c) => `<button data-a="${a}"${c || ''}>${t}</button>`;
    const end = P === 'brief' && G.beat === briefing().length - 1, nx = end ? '연습 시작' : P === 'final' && G.step === 2 ? '처음으로' : P === 'reveal' && !G.practice && G.last ? '최종 결과' : KEY[P];
    put('#bar', `${b('set', '설정')}${b('leave', '게임 고르기')}${b('full', '전체 화면')}${b('mute', S.isOn() ? '소리 끄기' : '소리 켜기')}${P === 'brief' || G.practice ? b('voice', Dub.isOn() ? '더빙 끄기' : '더빙 켜기') : ''}<span></span>${P === 'lobby' ? b('skip', '설명 없이 시작', few ? ' disabled' : '') : ''}${P === 'brief' ? b('skip', '설명 건너뛰기') + b('back', '이전 설명', ` class="prev"${G.beat ? '' : ' disabled'}`) : ''}${G.practice || P === 'pdone' ? b('review', '설명 다시 보기', ' class="prev"') : ''}${G.paused || G.endAt ? b('pause', G.paused ? '계속' : '멈추기') : ''}${b('next', nx, ` class="go"${few ? ' disabled' : ''}`)}`);
  }
  function idle() { let t; const f = () => { document.body.classList.remove('idle'); clearTimeout(t); t = setTimeout(() => document.body.classList.add('idle'), 4000); }; ['pointermove', 'pointerdown', 'keydown'].forEach(e => addEventListener(e, f)); f(); }
  addEventListener('keydown', e => { if (!G || /INPUT|BUTTON/.test(e.target.tagName)) return; if (!$('#sheet').hidden) { if (e.key === 'Escape') sheet(''); return; } if (e.key === ' ' || e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); next(); } if (e.key === 'ArrowLeft' || e.key === 'PageUp') back(); });

  /* ---------- 설정: 인원에 맞춘 조절 ---------- */
  function settings() {
    const s = G.set, p = E.plan(G), st = (k, n, v) => `<div class="st"><span>${n}</span><button data-a="adj" data-v="${k}|-1" aria-label="${n} 줄이기">−</button><b>${v}</b><button data-a="adj" data-v="${k}|1" aria-label="${n} 늘리기">+</button></div>`, tg = (k, n, a, b) => `<div class="st"><span>${n}</span><button class="w" data-a="tog" data-v="${k}">${s[k] ? a : b}</button></div>`;
    const z = p.sizes, body = tab === 0 ? `<p class="now">지금 ${p.n}명${z.length ? `, 방 ${z.length}개, 보석 1~${p.M}개` : ''}</p>${st('size', '한 방 인원', s.rooms ? '방 수에 맞춤' : `${s.size}명쯤`)}${st('rooms', '방(모둠) 수', s.rooms ? s.rooms + '개' : '자동')}${st('gems', '보석 최대 수', s.gems ? s.gems + '개' : '자동')}${st('rounds', '라운드 수', s.rounds)}${st('doubt', '의심 시간', s.times.doubt + '초')}${tg('shuffle', '방 배정', '라운드마다 섞기', '자리 고정')}${tg('all', '순위 공개', '전체', '5위까지')}<p class="fine">바꾼 값은 다음 라운드부터 적용됩니다.</p>`
      : `<div class="bots"><button data-a="bot" data-v="1">가상 학생 1명 추가</button><button data-a="bot" data-v="5">5명 추가</button><button data-a="nobot">모두 빼기</button></div><ul class="ros">${E.list(G).map(x => `<li class="${x.rest || !(x.on || x.bot) ? 'off' : ''}"><b>${esc(x.name)}</b><small>${x.rest ? '쉬는 중' : x.bot ? '가상' : x.on ? '' : '끊김'}</small><span>${x.coins}</span><button data-a="rest" data-v="${x.id}">${x.rest ? '참가' : '쉬기'}</button><button data-a="kick" data-v="${x.id}">내보내기</button></li>`).join('') || '<li>아직 아무도 없습니다</li>'}</ul>`;
    sheet(`<div class="tabs"><button data-a="tab" data-v="0" class="${tab ? '' : 'on'}">인원과 규칙</button><button data-a="tab" data-v="1" class="${tab ? 'on' : ''}">참가자</button><button data-a="close" class="x">닫기</button></div>${body}`);
  }
  const chg = f => (v, b) => { if (!G) return; f(v, b); push(); settings(); };
  Object.assign(acts, {
    next: () => G && next(), back: () => back(), review: () => review(), pause: () => pause(), leave: () => { if (window.LV_PREVIEW) location.reload(); else location.href = location.pathname; }, set: () => settings(), tab: v => { tab = +v; settings(); },
    skip: () => round(false), mute: () => { S.toggle(); bar(); }, voice: () => { if (Dub.toggle()) speak(); bar(); },
    bot: chg(v => addBots(Math.min(+v, E.MAX - G.order.length))), nobot: chg(() => E.list(G).filter(p => p.bot).forEach(p => E.removePlayer(G, p.id))),
    rest: chg(v => { const p = G.players[v]; if (p) p.rest = !p.rest; }), kick: chg(v => E.removePlayer(G, v)), tog: chg(k => { G.set[k] = !G.set[k]; keep(); }),
    adj: chg(v => {
      const [k, d0] = v.split('|'), d = +d0, s = G.set, p = E.plan(G), cl = (x, a, b) => Math.max(a, Math.min(b, x));
      if (k === 'size') { s.rooms = 0; s.size = cl(s.size + d, 3, 8); G.reseat = true; } if (k === 'rooms') { const x = (s.rooms || p.sizes.length) + d; s.rooms = x < 1 ? 0 : Math.min(Math.max(1, Math.floor(p.n / 3)), x); G.reseat = true; }
      if (k === 'gems') { const lo = Math.max(6, ...p.sizes.map(x => x + 1)), x = (s.gems || p.M) + d; s.gems = x < lo ? 0 : Math.min(20, x); } if (k === 'rounds') s.rounds = cl(s.rounds + d, Math.max(1, G.round), 10); if (k === 'doubt') s.times.doubt = cl(s.times.doubt + d * 10, 20, 300); keep();
    })
  });
  const keep = () => { if (solo) return; const s = JSON.parse(JSON.stringify(G.set)); s.rooms = 0; if (G.phase !== 'lobby') s.rounds = E.DEFAULTS.rounds; LS.set('set', s); };
  window.Host = { open, saved: () => { const s = LS.get('host'); return s && Date.now() - s.at < 8 * 3600e3 ? s : null; }, state: () => G };
})();
