/* 데블스 플랜 원작 규칙 게임의 화면과 방 나누기.
   로비(hub.js)가 iframe으로 열고 frame.name으로 역할을 알려 준다. 통신은 모두 로비를 지난다.
     host     판을 나누고 진행한다. 판의 상태는 여기에만 있다. 원하면 진행자도 한 자리를 맡는다.
     student  자기 자리에서 볼 수 있는 것만 받아 그린다.
     solo     가상 상대와 이 기기 안에서만 한다. */
(function () {
  'use strict';
  let cfg = {}; try { cfg = JSON.parse(window.name) || {}; } catch (_) {} const q0 = new URLSearchParams(location.search); if (!cfg.role) cfg = { role: 'solo', g: q0.get('g') };
  const def = DP.G[cfg.g] || DP.G[DP.order[0]], $ = s => document.querySelector(s), now = () => performance.now(), esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const post = m => { if (parent !== window) parent.postMessage(Object.assign({ mc: 1 }, m), '*'); }, put = (el, h) => { if (el && el._h !== h) { el._h = h; el.innerHTML = h; return true; } }, { range, cl } = DP, role = cfg.role, NM = ['도윤', '서연', '하준', '지우', '은호', '수아', '이안', '유나'];
  /* 바뀐 곳만 고쳐 그린다. 통째로 다시 그리면 움직임이 끊기고 깜빡인다. data-k가 있으면 같은 물건으로 보고 짝을 맞춘다. */
  function sync(a, b) {
    const key = n => n.nodeType === 1 ? n.getAttribute('data-k') : null; let o = [...a.childNodes]; const by = {}; for (const n of o) if (key(n)) by[key(n)] = n; let i = 0;
    for (const n of [...b.childNodes]) {
      const k = key(n); let c = k ? by[k] : null; if (!k) { while (o[i] && (key(o[i]) || !o[i].parentNode)) i++; c = o[i]; if (c) i++; }
      if (!c || c.nodeType !== n.nodeType || c.nodeName !== n.nodeName) { if (c && !k) { a.replaceChild(n, c); o[i - 1] = n; n._u = 1; } else { a.insertBefore(n, null); n._u = 1; } continue; }
      c._u = 1; if (k || a.lastChild !== c) a.appendChild(c); if (n.nodeType === 3) { if (c.data !== n.data) c.data = n.data; continue; }
      for (const x of [...c.attributes]) if (!n.hasAttribute(x.name)) c.removeAttribute(x.name); for (const x of [...n.attributes]) if (c.getAttribute(x.name) !== x.value) c.setAttribute(x.name, x.value); sync(c, n);
    }
    for (const n of [...a.childNodes]) { if (!n._u) n.remove(); else n._u = 0; }
  }
  const morph = (el, h) => { if (!el || el._h === h) return false; el._h = h; const t = el.cloneNode(false); t.innerHTML = h; sync(el, t); return true; };
  /* 게임마다 다른 천의 색 */
  const FELT = { cube: '#4A3516,#140E06', rect: '#2B3264,#0B0D20', memory: '#14573A,#051A12', heavy: '#3A3540,#0E0D12', roulette: '#6B1518,#1D0506', code: '#5A3A1A,#1A0F06', fence: '#38225F,#0F081D', piggy: '#5A3326,#190D09', symmetry: '#125154,#04191A', wall: '#54371E,#170E07', word: '#4A1F70,#150722', flags: '#20405C,#081320', tower: '#3E2C55,#110B1A', hitstay: '#3B2387,#0F0826', omok: '#5B3D1E,#1A1007', gradation: '#333C46,#0C0F13', janggi: '#6A1B2A,#1C060A', link: '#2A3A4C,#0A1017', light: '#1F3B3A,#081211', sniper: '#164C86,#051628', hilow: '#0D6A66,#032322' };
  { const [a, b] = (FELT[def.id] || '#2A3A4C,#0A1017').split(','); document.documentElement.style.setProperty('--f1', a); document.documentElement.style.setProperty('--f2', b); }
  const LS = { get(k) { try { return JSON.parse(localStorage.getItem('mc.' + k)); } catch (_) { return null; } }, set(k, v) { try { localStorage.setItem('mc.' + k, JSON.stringify(v)); } catch (_) {} } };
  document.title = `${def.name}, 더 딜레마`; const toast = t => { const e = $('#toast'); e.textContent = t; e.className = 'on'; clearTimeout(toast.t); toast.t = setTimeout(() => { e.className = ''; }, 2600); };
  const sheet = h => { const e = $('#sheet'); e.hidden = !h; e.innerHTML = h ? `<div class="paper">${h}</div>` : ''; };

  /* ---------- 소리 ---------- */
  let ac = null, snd = LS.get('dpsnd') !== false; const wake = () => { if (!snd) return; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch (_) {} };
  function tone(f, t, d, v, ty) { if (!snd || !ac || ac.state !== 'running') return; const o = ac.createOscillator(), g = ac.createGain(), s = ac.currentTime + t; o.type = ty || 'sine'; o.frequency.setValueAtTime(f, s); g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(v || .12, s + .012); g.gain.exponentialRampToValueAtTime(.0001, s + d); o.connect(g).connect(ac.destination); o.start(s); o.stop(s + d + .02); }
  const FX = { tap: () => tone(520, 0, .05, .05, 'triangle'), turn: () => { tone(294, 0, .5, .14); tone(440, .11, .7, .12); }, good: () => [392, 494, 587, 784].forEach((f, i) => tone(f, i * .09, .6, .1)), bad: () => { tone(147, 0, .8, .2, 'triangle'); tone(98, .08, 1, .2, 'triangle'); }, pop: () => { tone(220, 0, .5, .13); tone(330, .06, .5, .08); }, tick: () => tone(880, 0, .04, .05, 'square') };
  document.addEventListener('pointerdown', wake, true);

  /* ---------- 판 하나를 그리는 화면 ----------
     V 받은 상태, ui 이 기기에서만 쓰는 고르는 중인 값. ui는 단계가 바뀌면 비운다. */
  const P = { V: null, ui: {}, seq: -1, at: 0, act: null, again: null, tail: null };
  function U() { const V = P.V, v = V.v; return { me: V.me, n: V.n, k: V.k, can: V.mine && !V.paused, wait: V.wait, ui: P.ui, v, esc, nm: i => V.seats[i] ? esc(V.seats[i].n) : '', act: P.act }; }
  const left = () => { const V = P.V; return !V || V.paused ? V ? V.left : 0 : Math.max(0, V.left - (now() - P.at)); }, clock = ms => { const s = Math.ceil(ms / 1000); return `${s / 60 | 0}:${String(s % 60).padStart(2, '0')}`; };
  function show(V) {
    const o = P.V; P.V = V; P.at = now(); const sameQ = o && (def.keep || def.kind === 'race') && JSON.stringify(o.v.q || o.v.C || o.v.grid || 0) === JSON.stringify(V.v.q || V.v.C || V.v.grid || 0);
    if (V.seq !== P.seq) { P.seq = V.seq; if (!sameQ) P.ui = {}; } if (o && o.v && V.v.lock) V.v.lockAt = now() + V.v.lock;
    if (V.over && !(o && o.over)) FX[V.me >= 0 && V.over[0].includes(V.me) ? 'good' : 'pop'](); else if (V.big && (!o || !o.big || o.big.h !== V.big.h)) FX[V.big.tone === 'good' ? 'good' : V.big.tone === 'bad' ? 'bad' : 'pop'](); else if (V.mine && !V.show && !(o && o.mine && o.seq === V.seq)) FX.turn(); draw();
  }
  function shell() { $('#app').innerHTML = `<div class="table"><header id="hd"></header><div id="bar"><i></i></div><ul id="seats"></ul><div id="note" aria-live="polite"></div><div class="frame"><div id="bd" class="bd"></div></div><form id="ty" hidden><label><span></span><input autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="11"></label><button class="go"></button><p role="alert"></p></form><div id="tail"></div></div><div id="pop" aria-hidden="true"></div>`; $('#ty').onsubmit = say; }
  function draw() {
    if (!P.V) return; if (!$('#bd')) shell(); const V = P.V, u = U(), f = document.activeElement, key = f && f.dataset && (f.dataset.ui || f.dataset.do) ? [f.dataset.ui, f.dataset.v, f.dataset.do] : null;
    if (V.v.lock) V.v.lock = Math.max(0, V.v.lockAt ? V.v.lockAt - now() : V.v.lock);
    put($('#hd'), `<b>${def.name}</b><span id="ck"></span>${P.head || ''}<button data-a="rules">규칙</button><button data-a="snd">소리 ${snd ? '끄기' : '켜기'}</button><button data-a="out">${role === 'host' ? P.spec ? '전체 판' : '진행' : '나가기'}</button>`);
    $('#seats').style.setProperty('--n', V.n < 5 ? V.n : V.n < 7 ? 3 : 4); morph($('#seats'), V.seats.map((s, i) => `<li class="${V.wait.includes(i) ? 'on' : ''}${i === V.me ? ' me' : ''}${s.a ? ' off' : ''} ${s.c || ''}"><i class="md">${esc([...s.n][0] || '')}</i><b>${esc(s.n)}${i === V.me ? '<em>나</em>' : ''}</b><span>${s.a ? '연결 끊김, 대신 두는 중' : esc(s.t).replace(/-(\d)/g, '−$1')}</span></li>`).join(''));
    if (V.over) { put($('#note'), ''); $('#ty').hidden = true; let r = 0; morph($('#bd'), `<div class="res"><p class="crown">우승</p><h1>${V.over[0].map(i => esc(V.seats[i].n)).join(', ')}</h1><ol>${V.over.map(g => { const k = r + 1; r += g.length; return g.map(i => `<li class="${i === V.me ? 'me' : ''}"><b>${k}위</b><strong>${esc(V.seats[i].n)}</strong><span>${esc(V.seats[i].t)}</span></li>`).join(''); }).join('')}</ol></div>`); put($('#tail'), P.tail ? P.tail(V) : ''); tick(); return; }
    put($('#note'), V.paused ? '<p class="b">잠시 멈췄습니다</p>' : V.big ? `<p class="b ${V.big.tone}">${esc(V.big.h)}</p>${V.big.p ? `<p>${esc(V.big.p)}</p>` : ''}` : `<p>${esc(V.note)}</p>`); if (!V.big) P.pop = ''; else if (P.pop !== V.big.h + V.big.p) { P.pop = V.big.h + V.big.p; const e = $('#pop'); e.className = ''; e.innerHTML = `<div><b>${esc(V.big.h)}</b>${V.big.p ? `<span>${esc(V.big.p)}</span>` : ''}</div>`; void e.offsetWidth; e.className = 'on ' + V.big.tone; } if (morph($('#bd'), DP.josa(def.draw(u), V.seats.map(s => esc(s.n)))) && key) { const e = [...document.querySelectorAll('#bd button')].find(b => b.dataset.ui === key[0] && b.dataset.v === key[1] && b.dataset.do === key[2]); if (e) e.focus({ preventScroll: true }); }
    const t = def.type ? def.type(u) : null, F = $('#ty'); if (F.hidden !== !t) { F.hidden = !t; F.querySelector('input').value = ''; } if (t) { F.querySelector('span').textContent = t.ph; F.querySelector('button').textContent = t.b; if (F._k !== V.k) { F._k = V.k; F.querySelector('input').value = ''; F.querySelector('p').textContent = ''; } } put($('#tail'), P.tail ? P.tail(V) : ''); tick();
  }
  function say(e) { e.preventDefault(); const t = def.type && def.type(U()), F = $('#ty'), I = F.querySelector('input'), w = I.value.normalize('NFC').trim(); if (!t || !w) return; if (!t.ok(w)) { F.querySelector('p').textContent = t.bad || ''; I.select(); return; } F.querySelector('p').textContent = ''; I.value = ''; FX.tap(); P.act(w); }
  let lastS = -1; function tick() {
    const V = P.V, e = $('#ck'); if (!V || !e) return; if (V.over || V.show) { e.textContent = ''; $('#bar i').style.width = '0'; $('#bar').className = ''; return; } const l = left(), s = Math.ceil(l / 1000); e.textContent = clock(l); e.className = V.mine && s <= 10 ? 'low' : ''; $('#bar').className = V.mine ? 'my' : ''; $('#bar i').style.width = `${cl(l / (V.span || 1), 0, 1) * 100}%`; if (s !== lastS && V.mine && s <= 5 && s > 0 && !V.paused) FX.tick(); lastS = s;
    const k = $('[data-lock]'); if (k && V.v.lockAt) { const z = V.v.lockAt - now(); if (z <= 0) { V.v.lock = 0; draw(); } else k.textContent = `${Math.ceil(z / 1000)}초 뒤에 다시 낼 수 있습니다`; }
  }
  setInterval(tick, 250); function paint(t) { requestAnimationFrame(paint); if (!P.V || P.V.over || !def.paint || !$('#bd')) return; for (const c of document.querySelectorAll('#bd canvas[data-cv]')) { const f = def.paint[c.dataset.cv]; if (f) f(c.getContext('2d'), c.width, c.height, U(), t); } } requestAnimationFrame(paint);

  /* ---------- 단추 ---------- */
  const gen = { set: (u, a) => { const i = a.indexOf('|'), k = a.slice(0, i), v = a.slice(i + 1); u.ui[k] = v; }, inc: (u, a) => { const [k, d, lo, hi] = a.split('|'); u.ui[k] = cl((u.ui[k] || 0) + +d, +lo, +hi); } }, acts = {};
  document.addEventListener('click', e => {
    if (e.target.id === 'sheet') return sheet(''); const b = e.target.closest('[data-a],[data-do],[data-ui],[data-pt]'); if (!b || b.disabled) return;
    if (b.dataset.a) { FX.tap(); if (acts[b.dataset.a]) acts[b.dataset.a](b.dataset.v, b); return; } if (!P.V || P.V.over || !b.closest('#bd')) return;
    if (b.dataset.do) { if (P.V.mine && !P.V.paused) { FX.tap(); P.act(JSON.parse(b.dataset.do)); } return; }
    const u = U(); if (b.dataset.pt) { const r = b.getBoundingClientRect(), n = +b.dataset.n, vb = b.viewBox.baseVal, s = Math.min(r.width / vb.width, r.height / vb.height), x = Math.round((e.clientX - r.left - (r.width - vb.width * s) / 2) / s + vb.x), y = Math.round((e.clientY - r.top - (r.height - vb.height * s) / 2) / s + vb.y); if (x >= 0 && y >= 0 && x < n && y < n && def.tap[b.dataset.pt]) def.tap[b.dataset.pt](u, `${x},${y}`); }
    else { const f = (def.tap || {})[b.dataset.ui] || gen[b.dataset.ui]; if (!f) return; f(u, b.dataset.v); } FX.tap(); draw();
  });
  const rules = i => { const n = def.rules.length, r = def.rules[i]; return `<div class="rule"><div class="pic" style="background-image:url(img/${def.id}.webp)"><i>${range(n, k => `<u class="${k <= i ? 'on' : ''}"></u>`).join('')}</i></div><p class="no">${i + 1} / ${n}</p><h2>${r[0]}</h2><p>${r[1]}.</p><div class="row"><button data-a="rl" data-v="-1"${i ? '' : ' disabled'}>이전 설명</button><button data-a="rl" data-v="1"${i < n - 1 ? ' class="go"' : ' disabled'}>다음 설명</button></div></div>`; };
  let ri = 0; const seenAll = () => ri >= def.rules.length - 1;
  Object.assign(acts, { rules: () => sheet(`<h1>${def.name}</h1><dl>${def.rules.map(([t, s]) => `<dt>${t}</dt><dd>${s}.</dd>`).join('')}</dl><button class="go" data-a="close">닫기</button>`), close: () => sheet(''), snd: () => { snd = !snd; LS.set('dpsnd', snd); wake(); if (snd) setTimeout(FX.turn, 60); if ($('#hd')) { draw(); } else menu(); }, rl: v => { ri = cl(ri + +v, 0, def.rules.length - 1); menu(); }, full: () => { try { parent.Hub.full(); } catch (_) {} } });
  let menu = () => {};

  /* ---------- 설정: 인원과 규칙 고르기 ---------- */
  const set = Object.assign({ size: cl(4, def.min, def.max), o: {} }, LS.get('dp.' + def.id) || {}); set.size = cl(set.size, def.min, def.max); const keepSet = () => LS.set('dp.' + def.id, set), optv = x => set.o[x.k] != null && x.v.some(v => v[0] === set.o[x.k]) ? set.o[x.k] : typeof x.d === 'function' ? x.d(set.size) : x.d;
  const options = (one) => `${def.min < def.max ? `<div class="opt"><span>${one ? '함께하는 인원' : '한 판의 인원'}</span><div>${range(def.max - def.min + 1, i => i + def.min).map(n => `<button data-a="size" data-v="${n}" class="${set.size === n ? 'on' : ''}">${n === 1 ? '혼자' : n + '명'}</button>`).join('')}</div></div>` : ''}${(def.opts || []).filter(x => !(x.many && set.size === 1)).map(x => `<div class="opt"><span>${x.t}</span><div>${x.v.map(([v, l], i) => `<button data-a="opt" data-v="${x.k}|${i}" class="${optv(x) === v ? 'on' : ''}">${l}</button>`).join('')}</div></div>`).join('')}`;
  Object.assign(acts, { size: v => { set.size = +v; keepSet(); menu(); }, opt: v => { const [k, i] = v.split('|'), x = def.opts.find(x => x.k === k); set.o[k] = x.v[+i][0]; keepSet(); menu(); } });
  const table = seats => { const o = {}; for (const x of def.opts || []) o[x.k] = x.many && seats.length === 1 ? undefined : optv(x); return new DP.Table(def.id, seats, o, Math.random, now); };
  const top = (x) => `<header class="mh"><b>${def.name}</b><span>${def.line}</span><button data-a="snd">소리 ${snd ? '끄기' : '켜기'}</button>${x || ''}</header>`, clear = () => { P.V = null; P.seq = -1; P.ui = {}; };

  /* ---------- 혼자 ---------- */
  function solo() {
    let T = null, rev = -1; set.size = cl(set.size, def.min, def.max);
    menu = () => { clear(); $('#app').innerHTML = `<div class="menu">${top('<button data-a="out">다른 게임</button>')}<div class="cols2">${rules(ri)}<section class="set">${options(true)}<p class="hint">${set.size > 1 ? `가상 상대 ${set.size - 1}명과 겨룹니다.` : '혼자 풉니다.'}</p><button class="go big" data-a="play">${seenAll() ? '시작하기' : '설명을 봤습니다. 시작하기'}</button></section></div></div>`; };
    const go = () => { const nm = DP.mix(NM, Math.random); T = table(range(set.size, i => i ? { name: nm[i], bot: true } : { name: LS.get('name') || '플레이어', bot: false })); rev = -1; clear(); shell(); };
    P.act = a => { if (T && T.act(0, a)) step(); }; P.head = '<button data-a="pause">멈춤</button>'; P.tail = V => V.over ? '<div class="row"><button class="go" data-a="play">한 판 더</button><button data-a="set">설정</button><button data-a="out">다른 게임</button></div>' : '';
    const step = () => { if (!T) return; T.beat(); if (T.rev !== rev) { rev = T.rev; show(T.view(0)); } }; setInterval(step, 150); window.__dp = () => T;
    Object.assign(acts, { play: go, set: () => { T = null; menu(); }, pause: () => { if (T) { T.pause(); step(); } }, out: () => { if (T && !T.over && P.V) { sheet('<h1>그만둘까요?</h1><div class="row"><button class="go" data-a="close">계속하기</button><button data-a="bye">그만두기</button></div>'); } else acts.bye(); }, bye: () => { sheet(''); if (T && !T.over) { T = null; menu(); } else post({ t: 'exit' }); } }); menu(); post({ t: 'ready' });
  }

  /* ---------- 학생 ---------- */
  function student() {
    let up = false, L = { n: 0 }, voted = false; const send = d => post({ t: 'send', d });
    menu = () => { if (P.V) return; $('#app').innerHTML = `<div class="menu">${top('<button data-a="full">전체 화면</button>')}${rules(ri)}<p class="hint">${up ? `${esc(cfg.name)}, 들어왔습니다. 진행자가 시작하면 판이 열립니다.` : '연결하는 중입니다.'}</p></div>`; };
    P.act = a => { const V = P.V; send({ a, s: V.seq }); V.sent = 1; }; P.tail = V => V.over ? `<div class="row"><button class="go" data-a="more"${voted ? ' disabled' : ''}>${voted ? '다른 사람을 기다립니다' : '한 판 더'}</button></div>` : '';
    addEventListener('message', e => { const m = e.data; if (!m || !m.mc) return; if (m.t === 'up') { up = true; send({ h: 'j', tok: cfg.tok, name: cfg.name }); menu(); } else if (m.t === 'down') { up = false; menu(); } else if (m.t === 'msg' && m.d) { if (m.d.v) { if (!m.d.v.over) voted = false; show(m.d.v); } else if (m.d.lob) { clear(); menu(); } } });
    Object.assign(acts, { more: () => { voted = true; send({ h: 'm' }); draw(); }, out: () => sheet('<h1>방에서 나갈까요?</h1><p>나가면 가상 상대가 대신 둡니다.</p><div class="row"><button class="go" data-a="close">계속하기</button><button data-a="bye">나가기</button></div>'), bye: () => post({ t: 'home', msg: '' }) }); menu(); post({ t: 'hello' });
  }

  /* ---------- 진행자 ---------- */
  function host() {
    const M = new Map(); let Ts = [], look = -1, playing = false, mine = !!cfg.play; const ME = 'host'; /* tok → {tok,name,k,t,i} */ const people = () => [...M.values()].filter(p => p.k), to = (p, d) => { if (p.k && p.k !== ME) post({ t: 'send', k: p.k, d }); };
    const join = () => { if (mine) M.set(ME, { tok: ME, name: cfg.me || '진행자', k: ME }); else M.delete(ME); }; join();
    const mk = ps => { const seats = ps.map(p => ({ name: p.name, bot: false, tok: p.tok, away: !p.k })), nm = DP.mix(NM, Math.random); while (seats.length < def.min) seats.push({ name: nm[seats.length], bot: true }); const t = { T: table(DP.mix(seats, Math.random)), rev: -1, vote: new Set() }; return t; }, seat = (t, k) => t.T.seats.forEach((s, i) => { if (s.tok && M.has(s.tok)) Object.assign(M.get(s.tok), { t: k, i }); });
    function start() { const ps = DP.mix(people(), Math.random); if (!ps.length) return toast('들어온 사람이 없습니다.'); const s = Math.max(1, set.size), n = Math.ceil(ps.length / s); Ts = range(n, k => mk(ps.filter((_, i) => i % n === k))); Ts.forEach(seat); playing = true; look = -1; post({ t: 'phase', p: 'play' }); const h = M.get(ME); if (h) look = h.t; clear(); step(true); if (look < 0) menu(); }
    const viewAll = t => { t.T.seats.forEach((s, i) => { if (s.tok && s.tok !== ME && M.has(s.tok)) to(M.get(s.tok), { v: t.T.view(i) }); }); }, meAt = k => { const h = M.get(ME); return h && h.t === k ? h.i : -1; };
    function step(all) { if (!playing) return; let ch = false; Ts.forEach((t, k) => { t.T.beat(); if (all || t.T.rev !== t.rev) { t.rev = t.T.rev; viewAll(t); ch = true; if (k === look) show(t.T.view(meAt(k))); } }); if ((ch || all) && look < 0) menu(); } setInterval(step, 200); window.__dp = () => Ts.map(t => t.T);
    const again = k => { const o = Ts[k], ps = o.T.seats.filter(s => s.tok && M.has(s.tok)).map(s => M.get(s.tok)).filter(p => p.k); if (!ps.length) return; Ts[k] = mk(ps); seat(Ts[k], k); if (look === k) clear(); };
    const vote = (k, tok) => { const t = Ts[k]; if (!t || !t.T.over) return; t.vote.add(tok); if (t.T.seats.every(s => !s.tok || !M.has(s.tok) || !M.get(s.tok).k || t.vote.has(s.tok))) again(k); };
    /* 늦게 온 사람은 가상 상대의 자리에 앉는다. 빈자리가 없으면 새 판을 연다. */
    const late = p => { const k = Ts.findIndex(t => !t.T.over && t.T.seats.some(s => s.bot)); if (k >= 0) { const i = Ts[k].T.seats.findIndex(s => s.bot), s = Ts[k].T.seats[i]; Object.assign(s, { name: p.name, bot: false, tok: p.tok, away: false }); Object.assign(p, { t: k, i }); Ts[k].T.rev++; } else { Ts.push(mk([p])); seat(Ts[Ts.length - 1], Ts.length - 1); } };
    addEventListener('message', e => {
      const m = e.data; if (!m || !m.mc) return; if (m.t === 'leave') { for (const p of M.values()) if (p.k === m.k) { p.k = null; if (playing && Ts[p.t] && Ts[p.t].T.seats[p.i]) { Ts[p.t].T.seats[p.i].away = true; Ts[p.t].T.rev++; } } menu(); return; }
      if (m.t !== 'msg' || !m.d) return; const d = m.d, p = [...M.values()].find(p => p.k === m.k);
      if (d.h === 'j') { const tok = String(d.tok || m.k); let q = M.get(tok); if (!q) M.set(tok, q = { tok, name: String(d.name || '').slice(0, 8) }); q.k = m.k; if (playing) { const t = Ts[q.t]; if (t && t.T.seats[q.i] && t.T.seats[q.i].tok === tok) { t.T.seats[q.i].away = false; t.T.rev++; } else late(q); } else { to(q, { lob: 1 }); menu(); } return; }
      if (!p || !playing || !Ts[p.t]) return; const t = Ts[p.t]; if (d.h === 'm') return vote(p.t, p.tok); if ('a' in d && t.T.seq === d.s) { if (!t.T.act(p.i, d.a)) to(p, { v: t.T.view(p.i) }); step(); }
    });
    menu = () => {
      if (playing && look >= 0) return; clear(); const n = people().length, hold = Ts.some(t => t.T.paused);
      if (!playing) { const k = Math.ceil(n / Math.max(1, set.size)); put2(`<div class="menu host">${top('<button data-a="full">전체 화면</button><button data-a="exit">다른 게임</button>')}<div class="cols2">${rules(ri)}<section class="set">${options()}<div class="opt"><span>진행자</span><div><button data-a="me" class="${mine ? 'on' : ''}">나도 함께 하기</button><button data-a="me" class="${mine ? '' : 'on'}">보기만 하기</button></div></div><p class="hint">${n ? `${n}명이 ${k}판으로 나뉘어 겨룹니다.${def.min > 1 && n < k * def.min ? ' 모자란 자리는 가상 상대가 채웁니다.' : ''}` : '학생이 들어오면 이름이 나옵니다.'}</p><div class="who">${people().map(p => `<span>${esc(p.name)}</span>`).join('')}</div><button class="go big" data-a="play"${n ? '' : ' disabled'}>시작하기</button></section></div></div>`); return; }
      put2(`<div class="menu host">${top(`<button data-a="hold">${hold ? '이어서 하기' : '모두 멈춤'}</button><button data-a="t" data-v="-30">− 30초</button><button data-a="t" data-v="30">+ 30초</button><button data-a="redo">처음으로</button><button data-a="exit">다른 게임</button>`)}<div class="tabs2">${Ts.map((t, i) => { const T = t.T, w = T.waiting(); return `<button data-a="look" data-v="${i}" class="${T.over ? 'end' : ''}"><strong>${i + 1}번 판<em>${T.over ? '끝남' : T.paused ? '멈춤' : ''}</em></strong><ul>${T.over ? T.over.map((g, r) => g.map(j => `<li><b>${T.over.slice(0, r).reduce((a, x) => a + x.length, 1)}위</b> ${esc(T.nm(j))}</li>`).join('')).join('') : T.seats.map((s, j) => `<li class="${w.includes(j) && !T.req.quiet ? 'on' : ''}${s.away ? ' off' : ''}">${esc(s.name)}<small>${esc(T.view(-1).seats[j].t)}</small></li>`).join('')}</ul><span>${esc(T.over ? '' : T.note)}</span></button>`; }).join('')}</div><p class="hint">판을 누르면 크게 볼 수 있습니다.</p></div>`);
    };
    const put2 = h => { const a = $('#app'); if (a._m !== h || !a.querySelector('.menu')) { a._m = h; a._h = null; a.innerHTML = h; } };
    P.act = a => { const k = look, i = meAt(k); if (k >= 0 && i >= 0 && Ts[k].T.act(i, a)) step(); }; P.tail = V => { const k = look, i = meAt(k); return `<div class="row">${V.over ? `<button class="go" data-a="more"${i >= 0 && Ts[k].vote.has(ME) ? ' disabled' : ''}>${i >= 0 ? '한 판 더' : '이 판 다시 하기'}</button>` : i < 0 ? '<button data-a="t" data-v="-30">− 30초</button><button data-a="t" data-v="30">+ 30초</button><button data-a="skip">이 단계 넘기기</button>' : ''}</div>`; };
    Object.assign(acts, { play: start, me: () => { mine = !mine; join(); menu(); }, look: v => { look = +v; clear(); shell(); show(Ts[look].T.view(meAt(look))); }, out: () => { look = -1; menu(); }, hold: () => { const h = Ts.some(t => t.T.paused); Ts.forEach(t => { if (!!t.T.paused === h) t.T.pause(); }); step(true); }, t: v => { (look >= 0 ? [Ts[look]] : Ts).forEach(t => t.T.shift(+v * 1000)); step(); }, skip: () => { if (look >= 0) { Ts[look].T.skip(); step(); } }, more: () => { const i = meAt(look); if (i >= 0) { vote(look, ME); step(); draw(); } else { again(look); step(true); } }, redo: () => sheet('<h1>처음으로 돌아갈까요?</h1><p>지금 하는 판은 모두 끝납니다.</p><div class="row"><button class="go" data-a="close">계속하기</button><button data-a="redo2">처음으로</button></div>'), redo2: () => { sheet(''); playing = false; Ts = []; look = -1; for (const [k, p] of M) { if (!p.k) M.delete(k); to(p, { lob: 1 }); } post({ t: 'phase', p: 'lobby' }); clear(); menu(); }, exit: () => { if (playing && Ts.some(t => !t.T.over)) sheet('<h1>다른 게임을 고를까요?</h1><p>지금 하는 판은 모두 끝납니다.</p><div class="row"><button class="go" data-a="close">계속하기</button><button data-a="exit2">나가기</button></div>'); else acts.exit2(); }, exit2: () => post({ t: 'exit' }) });
    menu(); post({ t: 'ready' });
  }
  ({ host, student }[role] || solo)();
})();
