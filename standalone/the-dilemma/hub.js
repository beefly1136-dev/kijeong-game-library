/* 로비: 방을 열고, 학생을 받고, 게임을 고른다. 게임은 iframe 안에서 돌고 통신은 모두 여기를 지난다.
   방의 상태는 선생님 브라우저에만 있다. 서버나 데이터베이스는 없다. */
(function () {
  'use strict';
  const $ = s => document.querySelector(s), params = new URLSearchParams(location.search), now = () => Date.now();
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const store = S => ({ get(k) { try { return JSON.parse(S().getItem('mc.' + k)); } catch (_) { return null; } }, set(k, v) { try { S().setItem('mc.' + k, JSON.stringify(v)); } catch (_) {} }, del(k) { try { S().removeItem('mc.' + k); } catch (_) {} } });
  const LS = store(() => localStorage), SS = store(() => sessionStorage), rid = () => Math.random().toString(36).slice(2) + now().toString(36);
  const clean = s => String(s || '').replace(/[<>&"'`]/g, '').trim().replace(/\s+/g, ' ').slice(0, 8), put = (el, h) => { if (el && el._h !== h) { el._h = h; el.innerHTML = h; } };
  const acts = { close: () => sheet('') }, view = h => { $('#app').innerHTML = h; }, game = id => GAMES.concat(DEVIL.old, DEVIL.all).find(g => g.id === id);
  function toast(t) { const e = $('#toast'); e.textContent = t; e.className = 'on'; clearTimeout(toast.t); toast.t = setTimeout(() => { e.className = ''; }, 3200); }
  function sheet(h) { const e = $('#sheet'); e.hidden = !h; e.innerHTML = h ? `<div class="paper">${h}</div>` : ''; }
  function banner(t) { const e = $('#link'); e.textContent = t; e.hidden = !t; }
  document.addEventListener('click', e => { if (e.target.id === 'sheet') return sheet(''); const b = e.target.closest('[data-a]'); if (b && !b.disabled && acts[b.dataset.a]) acts[b.dataset.a](b.dataset.v, b); });

  /* 전체 화면은 로비가 맡는다. 그래야 게임이 바뀌어도 풀리지 않는다. 게임 안의 단추도 이 함수를 부른다. */
  const D = document, DE = D.documentElement, FULL = !!(D.fullscreenEnabled || D.webkitFullscreenEnabled);
  function full() {
    if (!FULL) return; const p = D.fullscreenElement || D.webkitFullscreenElement ? (D.exitFullscreen || D.webkitExitFullscreen).call(D) : (DE.requestFullscreen || DE.webkitRequestFullscreen).call(DE);
    if (p && p.catch) p.catch(() => toast('이 기기에서는 전체 화면을 쓸 수 없습니다.'));
  }

  /* ---------- 게임 화면(iframe) ---------- */
  let frame = null, onGame = () => {};
  function openGame(id, cfg) {
    closeGame(); const g = game(id); frame = document.createElement('iframe'); frame.name = JSON.stringify(Object.assign({ key: g.key, g: g.g }, cfg)); frame.title = g.name; frame.allow = 'autoplay; fullscreen';
    frame.src = g.src || `games/${id}/index.html`; frame.onload = () => { try { frame.contentWindow.focus(); } catch (_) {} }; $('#play').hidden = false; $('#play').replaceChildren(frame); document.body.classList.add('playing');
  }
  function closeGame() { trial = false; if (frame) frame.remove(); frame = null; $('#play').hidden = true; document.body.classList.remove('playing'); }
  let trial = false; const tell = m => { if (!trial && frame && frame.contentWindow) frame.contentWindow.postMessage(Object.assign({ mc: 1 }, m), '*'); };
  addEventListener('message', e => { if (frame && e.source === frame.contentWindow && e.data && e.data.mc) onGame(e.data); });

  /* ---------- 첫 화면 ---------- */
  const qroom = (params.get('room') || '').replace(/\D/g, '').slice(0, 4), only = !!window.HUB_PREVIEW;
  const slabs = () => `<div class="slabs" aria-hidden="true">${GAMES.map(g => `<i style="background-image:url(games/${g.id}/img/hero.webp)"></i>`).join('')}</div>`;
  const saved = () => { const s = LS.get('host'); return s && now() - s.at < 8 * 3600e3 ? s : null; };
  function home(msg, r) {
    closeGame(); sheet(''); document.body.className = 'is-home'; const sv = !qroom && saved();
    view(`${slabs()}<main class="home"><h1>더 딜레마</h1><p class="lead">지킬까, 어길까. 믿을까, 의심할까</p>
      ${only ? '' : `<form id="f"><h2>${qroom ? '이름을 적고 들어오세요' : '학생'}</h2><div class="row">${qroom ? '' : `<label>방 번호<input id="fr" inputmode="numeric" maxlength="4" autocomplete="off" value="${esc(r || '')}"></label>`}<label>이름<input id="fn" maxlength="8" autocomplete="off" value="${esc(LS.get('name') || '')}"></label><button class="go">입장</button></div></form>`}
      <p class="err" role="alert">${esc(msg || '')}</p>
      ${qroom ? '' : `<section><h2>${only ? '미리보기' : '선생님'}</h2>${sv && !only ? `<div class="row was"><button data-a="resume">방 ${sv.room} 이어서 열기</button><button data-a="drop">방 ${sv.room} 닫기</button></div>` : ''}<div class="row">${only ? '' : '<button data-a="setup">방 만들기</button>'}<button data-a="solo">혼자 체험하기</button></div></section>`}${only ? '' : '<button class="chk" data-a="check">연결 점검</button>'}</main>`);
    if ($('#f')) $('#f').onsubmit = e => {
      e.preventDefault(); const c = qroom || $('#fr').value.trim(), n = clean($('#fn').value), er = t => { $('.err').textContent = t; };
      if (!/^\d{4}$/.test(c)) return er('방 번호 4자리를 입력하세요.'); if (!n) return er('이름을 입력하세요.'); if (!Peerlink.available()) return er('연결 기능을 불러오지 못했습니다. 새로고침해 주세요.'); join(c, n);
    };
  }

  /* 연결 점검: 이 와이파이에서 게임에 들어올 수 있는지 미리 본다. 바로 잇는 길과 돌아가는 길 가운데 하나만 열려도 된다. */
  function check() {
    if (!Peerlink.available()) return toast('연결 기능을 불러오지 못했습니다. 새로고침해 주세요.'); const v = {}, T = { signal: '방 찾기', direct: '바로 연결', relay: '돌아서 연결' }, id = check.id = rid();
    const show = () => { if (check.id !== id || (check.on && $('#sheet').hidden)) return; const done = 'signal' in v && 'direct' in v && 'relay' in v, good = v.relay || (v.signal && v.direct);
      sheet(`<h1>연결 점검</h1><ul class="ck">${Object.keys(T).map(k => `<li><span>${T[k]}</span><b class="${k in v ? v[k] ? 'y' : 'n' : ''}">${k in v ? v[k] ? `됨 ${(v[k] / 1000).toFixed(1)}초` : '막힘' : '확인 중'}</b></li>`).join('')}</ul><p>${!done ? '지금 쓰는 인터넷을 확인하고 있습니다.' : v.relay ? '이 인터넷에서 게임에 들어올 수 있습니다.' : good ? '들어올 수 있지만, 기기끼리 막힌 와이파이라면 안 될 수 있습니다.' : '이 인터넷에서는 들어오기 어렵습니다. 다른 와이파이나 휴대폰 데이터를 쓰세요.'}</p><button class="go" data-a="close">닫기</button>`); check.on = true; };
    check.on = false; show(); const c = Peerlink.check(); for (const k in c) c[k].then(x => { v[k] = x; show(); });
  }
  acts.check = check;

  /* ---------- 방 설정 ---------- */
  const DEF = { cap: 30, dub: true }, fix = s => Object.assign({}, DEF, s || {});
  let pre = fix(LS.get('set'));
  const opts = s => `<div class="st"><span>학급 정원</span><button data-a="cap" data-v="-1" aria-label="정원 줄이기">−</button><b>${s.cap}명</b><button data-a="cap" data-v="1" aria-label="정원 늘리기">+</button></div><div class="picks">${[12, 20, 24, 28, 30].map(n => `<button data-a="capto" data-v="${n}" class="${s.cap === n ? 'on' : ''}">${n}명</button>`).join('')}</div><div class="st"><span>게임 설명 더빙</span><button class="w" data-a="dub">${s.dub ? '켜짐' : '꺼짐'}</button></div>`;
  function setup() {
    document.body.className = 'is-setup';
    view(`${slabs()}<main class="home"><h1>방 설정</h1><p class="lead">게임은 방을 연 뒤에 고릅니다.</p><div class="opts">${opts(pre)}</div><p class="err" role="alert"></p><div class="row"><button data-a="home">이전</button><button class="go" data-a="host">방 열기</button></div></main>`);
  }
  function tweak(f) { const s = R ? R.set : pre; f(s); s.cap = Math.max(4, Math.min(60, s.cap)); LS.set('set', s); if (R) { save(); room(); people(); } else put($('.opts'), opts(s)); }
  Object.assign(acts, { home: () => home(), setup: () => setup(), cap: v => tweak(s => { s.cap += +v; }), capto: v => tweak(s => { s.cap = +v; }), dub: () => tweak(s => { s.dub = !s.dub; }) });

  /* ---------- 선생님: 방 ---------- */
  let R = null, net = null, ready = false; const conns = new Map();
  const link = () => { const u = new URL(location.href); u.search = u.hash = ''; const h = params.get('peerhost'); return `${u.href.replace(/index\.html$/, '')}?room=${R.room}${h ? '&peerhost=' + encodeURIComponent(h) : ''}${params.get('relay') ? '&relay=' + encodeURIComponent(params.get('relay')) : ''}`; };
  const site = () => (location.host + location.pathname).replace(/\/(index\.html)?$/, '');
  const sig = { v: false, t: 0 };   /* 신호 서버가 오래 끊기면 새로 들어올 수 없다고 알린다. 들어와 있는 학생은 상관없다 */
  const list = () => Object.values(R.ros), on = () => list().filter(p => p.k), save = () => { if (R && !R.solo) LS.set('host', { room: R.room, set: R.set, ros: R.ros, game: R.game, run: R.run, mid: R.mid, at: now() }); };
  async function host(sv) {
    document.body.className = 'is-wait'; view('<main class="wait"><p>방을 여는 중입니다</p></main>'); let err = ''; net = null;
    if (!Peerlink.available()) return home('연결 기능을 불러오지 못했습니다. 새로고침해 주세요.');
    if (sv) await take(sv.room);
    for (let i = 0; i < 6 && !net; i++) {
      const r = sv ? sv.room : String(1000 + Math.floor(Math.random() * 9000)), n = Peerlink.host(); n.onMessage(hear); n.onLeave(gone); n.onStatus(v => { if (v === 'ok') { clearTimeout(sig.t); sig.t = 0; if (sig.v) { sig.v = false; room(); } } else if (!sig.t) sig.t = setTimeout(() => { sig.v = true; room(); }, 6000); });
      try { await n.open(r); net = n; R = sv ? Object.assign({}, sv, { game: sv.game && game(sv.game) ? sv.game : null }) : { room: r, set: pre, ros: {}, game: null, run: 0, mid: {} }; } catch (e) { err = e; if (e !== 'unavailable-id') break; if (sv) await new Promise(f => setTimeout(f, 2500)); }
    }
    if (!net) return home(err === 'unavailable-id' ? sv ? '방을 아직 정리하는 중입니다. 잠시 뒤에 다시 누르거나, 방을 닫고 새로 만드세요.' : '방을 열지 못했습니다. 다시 눌러 주세요.' : '방을 열지 못했습니다. 인터넷 연결을 확인하고 다시 시도하세요.');
    for (const p of list()) p.k = null; SS.set('host', R.room); save(); enterRoom(); if (R.game) start(R.game, true);
  }
  function enterRoom() { document.body.className = 'is-room' + (R.solo ? ' solo' : ''); view('<div id="room"></div><nav id="bar"></nav>'); room(); }
  function gone(k) { const c = conns.get(k); conns.delete(k); if (!c) return; if (c.p.k === k) c.p.k = null; tell({ t: 'leave', k }); room(); }
  function state(k) { const c = conns.get(k); if (c) net.send(k, { h: 'st', name: c.p.name, id: c.p.id, game: R.game ? { id: R.game, run: R.run, ready } : null }); }
  const push = () => { for (const k of conns.keys()) state(k); };
  function hear(k, m) {
    if (!m || typeof m !== 'object') return; const c = conns.get(k); if (c) c.last = now();
    if (m.h === 'pi') return net.send(k, { h: c ? 'po' : 'who' });
    if (m.h === 'join') {
      const name = clean(m.name), t = String(m.tok || '').slice(0, 40); if (!name || !t) return; let p = R.ros[t];
      if (!p) { const o = Object.keys(R.ros).find(x => R.ros[x].name === name && !R.ros[x].k); if (o) { p = R.ros[o]; delete R.ros[o]; R.ros[t] = p; } }   /* 다른 기기로 돌아온 학생 */
      if (!p) {
        if (on().length >= R.set.cap) return net.send(k, { h: 'no', r: '정원이 가득 찼습니다. 선생님께 말씀하세요.' });
        let n = name, i = 2; while (list().some(x => x.name === n)) n = name.slice(0, 7) + i++; p = R.ros[t] = { name: n, id: rid() };
      }
      if (p.k && p.k !== k) { const o = p.k; conns.delete(o); tell({ t: 'leave', k: o }); net.send(o, { h: 'no', r: '다른 창에서 같은 이름으로 들어왔습니다.' }); net.drop(o); }
      p.k = k; conns.set(k, { p, last: now() }); state(k); room(); return save();
    }
    if (!c) return;
    if (m.h === 'bye') return gone(k);
    if (m.h === 'quit') { gone(k); for (const t in R.ros) if (R.ros[t] === c.p) delete R.ros[t]; room(); return save(); }
    if (m.g && m.g === R.run) tell({ t: 'msg', k, d: m.d });
  }
  let beat = now();   /* 이 화면이 잠깐 멈췄다 깨어났으면(창 전환, 절전) 그동안의 침묵은 학생 탓이 아니다 */
  setInterval(() => { const t = now(), slept = t - beat > 9000; beat = t; if (!net || !R) return; for (const [k, c] of conns) if (slept) c.last = t; else if (t - c.last > 30000) { gone(k); net.drop(k); } }, 3000);
  function hostGame(m) {
    if (m.t === 'send') { if (conns.has(m.k)) net.send(m.k, { g: R.run, d: m.d }); }
    else if (m.t === 'ready') { ready = true; push(); }
    else if (m.t === 'phase') { R.mid[R.game] = !/^dp\//.test(R.game) && !['lobby', 'final'].includes(m.p); save(); }
    else if (m.t === 'dub') { R.set.dub = !!m.v; LS.set('set', R.set); save(); }   /* 게임 안에서 바꾼 더빙은 다음 게임에도 이어진다 */
    else if (m.t === 'exit' || m.t === 'home') { R.game = null; ready = false; closeGame(); push(); save(); room(); if (m.msg) toast(m.msg); }
  }
  function start(id, resume) {
    sheet(''); R.game = id; R.run++; ready = false; onGame = hostGame; if (!R.solo) { push(); save(); }
    openGame(id, R.solo ? { role: 'solo', dub: R.set.dub } : { role: 'host', room: R.room, link: link(), site: site(), dub: R.set.dub, resume: !!resume });
  }
  /* 방을 연 채로 선생님만 혼자 체험한다. 학생들은 대기실에 그대로 있고 방의 기록도 바뀌지 않는다. */
  function tryit(id) {
    sheet(''); onGame = m => { if (m.t === 'exit' || m.t === 'home') { closeGame(); room(); if (m.msg) toast(m.msg); } else if (m.t === 'dub') { R.set.dub = !!m.v; LS.set('set', R.set); save(); } };
    openGame(id, { role: 'solo', dub: R.set.dub }); trial = true;
  }
  let qr = '', seen = new Set(), rt = 0, tab = LS.get('tab'); if (!DEVIL[tab]) tab = 'base';
  /* 게임 중에도 언제든 여는 QR 칸. 게임은 그대로 흘러가고, 끊긴 학생의 이름이 함께 보인다. */
  const mkqr = () => { if (!qr) { const q = qrcode(0, 'M'); q.addData(link()); q.make(); qr = q.createDataURL(8, 0); } return qr; };
  function qrbox() {
    const e = $('#qrbox'); if (e.hidden || !R || R.solo) return; const off = list().filter(p => !p.k);
    put(e, `<div class="qp" role="dialog" aria-modal="true" aria-label="다시 들어오기"><img src="${mkqr()}" alt="입장 QR 코드"><div><h1>QR을 비추면<br>다시 들어옵니다</h1><p>방 번호</p><b class="num">${R.room}</b><p class="ad">${esc(site())}</p><p class="cnt"><b>${on().length}</b>명 연결됨</p>${off.length ? `<div class="offs"><p>끊긴 학생</p>${off.slice(0, 12).map(p => `<span>${esc(p.name)}</span>`).join('')}${off.length > 12 ? `<span>외 ${off.length - 12}명</span>` : ''}</div>` : ''}<p class="fine">쓰던 이름 그대로 들어오면 하던 자리로 돌아갑니다.</p><button class="go" data-a="qrx">닫기</button></div></div>`);
  }
  const showqr = v => { const e = $('#qrbox'); e.hidden = !v; if (v) { qrbox(); const b = e.querySelector('button'); if (b) b.focus(); } else if (frame) try { frame.contentWindow.focus(); } catch (_) {} };
  $('#qrbox').addEventListener('click', e => { if (e.target.id === 'qrbox') showqr(false); }); addEventListener('keydown', e => { if (e.key === 'Escape') showqr(false); });
  /* 대기실에 있는 학생에게 지금 모인 이름을 알린다. 여럿이 한꺼번에 들어와도 한 번에 묶어 보낸다. */
  function roster() { if (!R || R.solo || rt) return; rt = setTimeout(() => { rt = 0; if (!R || R.game || !net) return; const n = on().map(p => p.name); for (const k of conns.keys()) net.send(k, { h: 'all', n }); }, 250); }
  function room() {
    if (!R || !$('#room')) return; const n = R.solo ? 0 : on().length; roster();
    if (!$('#rh')) $('#room').innerHTML = `${R.solo ? '' : '<aside></aside>'}<section><div id="rh"></div>${R.solo ? '' : '<div class="names" aria-live="polite" aria-label="들어온 학생"></div>'}<div class="tabs" role="tablist"></div><div class="cards"></div><p class="unof"></p></section>`;
    if (!R.solo) { mkqr(); qrbox(); }
    if (!R.solo) {
      put($('#room aside'), `<img src="${qr}" alt="입장 QR 코드"><p>방 번호</p><b class="num">${R.room}</b><p class="cnt"><b>${n}</b> / ${R.set.cap}명</p>${sig.v ? '<p class="sig">새로 들어오기가 잠시 막혔습니다. 들어온 학생은 그대로입니다.</p>' : ''}`);
      put($('.names'), on().map(p => `<span class="${seen.has(p.id) ? '' : 'new'}">${esc(p.name)}</span>`).join('') || '<em>들어온 학생의 이름이 여기에 나옵니다.</em>');
      $('.names').classList.toggle('many', n > 24); seen = new Set(on().map(p => p.id));
    }
    put($('#rh'), `<h1>${R.solo ? '혼자 체험할 게임을 고르세요' : n ? `${n}명이 대기실에 있습니다` : '기기로 QR을 비추세요'}</h1><p class="lead">${R.solo ? '모든 게임을 가상 학생들과 바로 해 볼 수 있습니다.' : n ? '모두 들어왔으면 시작할 게임을 누르세요.' : `카메라가 안 되면 <b>${esc(site())}</b>에서 방 번호를 입력하세요.`}</p>`);
    const dv = tab !== 'base', T = (k, t, c) => `<button role="tab" data-a="tab" data-v="${k}" aria-selected="${c}" class="${c ? 'on' : ''}">${t}</button>`; document.body.classList.toggle('devil', dv);
    put($('#room .tabs'), `<div>${T('base', '더 딜레마', !dv)}${T('old', '데블스 플랜', dv)}</div>${dv ? `<div class="sub">${T('old', '기존 데블스 플랜', tab === 'old')}${T('all', '반 전체용', tab === 'all')}</div>` : ''}`);
    const card = g => `<div class="card" style="--t:${g.tone || '#F0CF85'}"><button data-a="pick" data-v="${g.id}"><i style="background-image:url(${g.img || `games/${g.id}/img/hero.webp`})"></i><strong>${g.name}</strong><small>${R.mid[g.id] && !R.solo ? '하던 게임이 있습니다' : g.size || `${g.min}명부터`}</small></button>${R.solo ? '' : `<button class="try" data-a="try" data-v="${g.id}" aria-label="${g.name} 혼자 체험하기">혼자 체험하기</button>`}</div>`;
    put($('.cards'), (dv ? DEVIL[tab] : GAMES).map(card).join('')); put($('.unof'), dv ? '넷플릭스 예능 데블스 플랜의 게임을 수업용으로 새로 만든 비공식 콘텐츠입니다. 그림과 코드는 모두 직접 만들었습니다.' : '');
    put($('#bar'), `${R.solo ? '<button data-a="leave">나가기</button>' : '<button data-a="people">설정과 참가자</button><button data-a="quit">방 닫기</button>'}<span></span>${FULL ? '<button data-a="full">전체 화면</button>' : ''}`);
  }
  function people() {
    if ($('#sheet').hidden && !people.open) return; people.open = false;
    sheet(`<h1>설정과 참가자</h1>${opts(R.set)}<ul class="ros">${list().map(p => `<li class="${p.k ? '' : 'off'}"><b>${esc(p.name)}</b><small>${p.k ? /^r:/.test(p.k) ? '돌아서 연결' : '' : '끊김'}</small><button data-a="kick" data-v="${p.id}">내보내기</button></li>`).join('') || '<li>아직 아무도 없습니다</li>'}</ul><button class="go" data-a="close">닫기</button>`);
  }
  /* 같은 브라우저의 다른 창에 방이 열려 있으면 그 창이 방을 놓게 한 뒤에 연다. 그래서 '다른 창에 열려 있다'는 이유로 막히지 않는다. */
  const wire = typeof BroadcastChannel === 'function' ? new BroadcastChannel('dilemma.room') : null, air = m => { if (wire) wire.postMessage(m); }; let freed = null;
  const take = room => new Promise(f => { if (!wire) return f(false); freed = f; air({ t: 'take', room }); setTimeout(() => { freed = null; f(false); }, 700); });
  function letgo(msg) { showqr(false); if (net) net.close(); net = null; conns.clear(); R = null; qr = ''; ready = false; SS.del('host'); home(msg); }
  if (wire) wire.onmessage = e => { const m = e.data || {}, has = R && !R.solo && net && R.room === m.room; if (m.t === 'take' && has) { save(); letgo('이 방을 다른 창에서 이어서 열었습니다.'); setTimeout(() => air({ t: 'freed' }), 250); } else if (m.t === 'freed' && freed) { const f = freed; freed = null; f(true); } else if (m.t === 'shut' && has) { air({ t: 'freed' }); acts.shut(); } else if (m.t === 'gone' && document.body.className === 'is-home' && !qroom) home(); };
  /* 첫 화면에서 방을 닫는다. 다시 이어지기를 기다리던 학생에게도 닫혔다고 알린다. */
  async function drop() {
    const sv = saved(); sheet(''); if (!sv) return home(); LS.del('host'); SS.del('host'); home(); toast(`방 ${sv.room}을 닫았습니다.`); const f = new Promise(f => { if (!wire) return f(false); freed = f; air({ t: 'shut', room: sv.room }); setTimeout(() => { freed = null; f(false); }, 700); }); if (await f) return; air({ t: 'gone' });
    const n = Peerlink.available() && Peerlink.host(); if (!n) return; n.onMessage((k, m) => { if (m && (m.h === 'join' || m.h === 'pi')) { n.send(k, { h: 'no', r: '선생님이 방을 닫았습니다.' }); n.drop(k); } }); try { await n.open(sv.room); setTimeout(() => n.close(), 20000); } catch (_) {}
  }
  function shut() { showqr(false); if (net) net.close(); net = null; conns.clear(); R = null; qr = ''; ready = false; LS.del('host'); SS.del('host'); home(); air({ t: 'gone' }); }
  Object.assign(acts, {
    drop: () => { const s = saved(); sheet(`<h1>방 ${s ? s.room : ''}을 닫을까요?</h1><p>학생들의 연결이 끊어지고, 하던 게임으로 돌아갈 수 없습니다.</p><button class="go" data-a="close">그대로 두기</button><button data-a="dropgo">방 닫기</button>`); }, dropgo: () => drop(),
    host: () => host(null), resume: () => host(saved()), solo: () => { R = { solo: true, room: '', set: pre, ros: {}, game: null, run: 0, mid: {} }; enterRoom(); }, leave: () => { R = null; home(); },
    tab: v => { tab = v; LS.set('tab', v); room(); const b = $(`#room .tabs .on[data-v="${v}"]`); if (b) b.focus(); },
    pick: v => { if (R.mid[v] && !R.solo) sheet(`<h1>하던 게임이 있습니다</h1><p>${game(v).name}</p><button class="go" data-a="again" data-v="${v}">이어서 하기</button><button data-a="fresh" data-v="${v}">처음부터 하기</button>`); else start(v); },
    try: v => tryit(v), again: v => start(v, true), fresh: v => start(v), people: () => { people.open = true; people(); },
    kick: v => { for (const t in R.ros) if (R.ros[t].id === v) { const k = R.ros[t].k; delete R.ros[t]; if (k) { net.send(k, { h: 'no', r: '선생님이 방에서 내보냈습니다.' }); conns.delete(k); net.drop(k); } } room(); save(); people(); },
    quit: () => sheet('<h1>방을 닫을까요?</h1><p>학생들의 연결이 모두 끊어집니다.</p><button class="go" data-a="close">그대로 두기</button><button data-a="shut">방 닫기</button>'), shut: () => { for (const k of conns.keys()) net.send(k, { h: 'no', r: '선생님이 방을 닫았습니다.' }); setTimeout(shut, 300); },
    full, qrx: () => showqr(false)
  });
  addEventListener('beforeunload', e => { if (R && !R.solo) { save(); if (conns.size) { e.preventDefault(); e.returnValue = ''; } } });

  /* ---------- 학생 ---------- */
  const U = { net: null, room: '', name: '', tries: 0, last: 0, dead: true, busy: false, wait: 0, st: null, run: 0 };
  const token = () => { let t = SS.get('tok') || LS.get('tok'); if (!t) t = rid(); SS.set('tok', t); LS.set('tok', t); return t; };
  const hello = () => U.net.send({ h: 'join', name: U.name, tok: U.tok });
  function join(r, name) {
    Object.assign(U, { room: r, name, tok: token(), dead: false, tries: 0, st: null, run: 0 }); LS.set('name', name); SS.set('stu', { room: r, name }); onGame = stuGame;
    document.body.className = 'is-stu'; U.all = []; stay('방에 연결하는 중입니다.'); dial();
  }
  /* 학생 대기실: 연결되기 전에도 이름과 지금 상태가 바로 보인다. */
  function stay(t) {
    if (!$('.stay')) view(`${slabs()}<main class="stay">${FULL ? '<button data-a="full">전체 화면</button>' : ''}<h1></h1><p id="say" role="status"></p><h2 id="cn"></h2><div class="names"></div></main>`);
    put($('.stay h1'), esc(U.name)); put($('#say'), esc(t)); put($('#cn'), U.all.length ? `대기실 ${U.all.length}명` : '');
    put($('.stay .names'), U.all.map(n => `<span class="${n === U.name ? 'me' : ''}">${esc(n)}</span>`).join(''));
  }
  const READY = '들어왔습니다. 선생님이 게임을 고르면 저절로 시작됩니다.';
  async function dial() {
    if (U.busy || U.dead) return; U.busy = true; if (U.net) U.net.dispose(); const n = U.net = Peerlink.client(); n.onMessage(got); n.onClose(lost);
    try { await n.connect(U.room); U.busy = false; U.tries = 0; U.last = now(); hello(); calm(); }
    catch (e) { U.busy = false; U.tries++; if (U.st && e === 'noroom' && U.tries >= 20) return out('방이 닫혔습니다. 선생님께 새 방 번호를 물어보세요.'); if (!U.st && (e === 'noroom' ? U.tries >= 2 : U.tries >= (e === 'direct' ? 2 : 3))) return out(e === 'noroom' ? '그 번호의 방이 없습니다. 번호를 다시 확인하세요.' : e === 'direct' ? '이 인터넷에서는 선생님 화면과 이어지지 않습니다. 다른 와이파이나 휴대폰 데이터로 바꾸고 다시 입장하세요.' : '연결하지 못했습니다. 와이파이를 확인하고 다시 눌러 보세요.'); lost(); }
  }
  function lost() { if (U.dead || U.wait) return; U.up = false; tell({ t: 'down' }); if (!U.st) stay('연결이 늦어지고 있습니다. 잠시만 기다리세요.'); if (U.st && !U.slow) U.slow = setTimeout(() => banner('다시 연결하는 중입니다'), 3000);   /* 금방 이어지면 알리지 않는다 */
    U.wait = setTimeout(() => { U.wait = 0; dial(); }, Math.min(6000, 300 + U.tries * 1200) + Math.random() * 700); }
  const calm = () => { clearTimeout(U.slow); U.slow = 0; banner(''); };
  function out(msg) { U.dead = true; U.up = false; clearTimeout(U.wait); U.wait = 0; if (U.net) { const n = U.net; setTimeout(() => n.dispose(), 300); } U.net = null; SS.del('stu'); calm(); home(msg, U.room); }
  function got(m) {
    if (U.dead) return; U.last = now(); if (m.h === 'who') return hello(); if (m.h === 'no') return out(m.r);
    if (m.g) { if (m.g === U.run) tell({ t: 'msg', d: m.d }); return; }
    if (m.h === 'all') { U.all = m.n || []; if (U.st && !U.st.game) stay(READY); return; } if (m.h !== 'st') return;
    U.st = m; U.name = m.name; const g = m.game;
    if (!g) { U.run = 0; U.up = false; closeGame(); stay(READY); return; }
    if (U.run !== g.run) { U.run = g.run; U.up = false; openGame(g.id, { role: 'student', room: U.room, name: m.name, tok: m.id }); }
    U.up = g.ready; if (U.up) tell({ t: 'up' });
  }
  function stuGame(m) { if (m.t === 'hello') { if (U.up) tell({ t: 'up' }); } else if (m.t === 'send') { if (U.net) U.net.send({ g: U.run, d: m.d }); } else if (m.t === 'home') { if (U.net) U.net.send({ h: 'quit' }); out(m.msg); } }
  let tick = now();   /* 화면이 꺼졌다 켜졌으면 먼저 대답을 기다려 보고, 그래도 없을 때만 다시 잇는다 */
  setInterval(() => { const t = now(), slept = t - tick > 9000; tick = t; if (U.dead || !U.net || !U.net.connected()) return; if (!U.net.relay || slept || t - (U.ping || 0) > 11000) { U.ping = t; U.net.send({ h: 'pi' }); } if (slept) U.last = t - 14000; else if (U.last && t - U.last > 24000) { U.last = 0; U.net.dispose(); lost(); } }, 4000);
  /* 참여하는 동안 화면이 저절로 꺼지지 않게 한다. 꺼지면 기기가 연결을 멈춘다. */
  let lamp = null; const awake = async () => { if (lamp || document.hidden || !navigator.wakeLock || !(!U.dead || (R && !R.solo))) return; try { lamp = await navigator.wakeLock.request('screen'); lamp.addEventListener('release', () => { lamp = null; }); } catch (_) { lamp = null; } };
  document.addEventListener('visibilitychange', awake); document.addEventListener('click', awake); setInterval(awake, 15000);
  addEventListener('pagehide', () => { if (!U.dead && U.net) { U.net.send({ h: 'bye' }); if (U.net.relay && U.net.c) U.net.c.close(); } });
  addEventListener('pageshow', e => { if (e.persisted && !U.dead && U.net && U.net.connected()) hello(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !U.dead && !U.busy && U.net && !U.net.connected()) { clearTimeout(U.wait); U.wait = 0; dial(); } });

  window.Hub = { room: () => R, full, canFull: FULL, qr: () => showqr($('#qrbox').hidden) };
  /* 사이트에서 눌러 들어오면 언제나 첫 화면부터 나온다. 쓰던 중에 새로고침하거나 기기가 창을 되살린 때에만 하던 자리로 바로 돌아간다. */
  const nv = (performance.getEntriesByType && performance.getEntriesByType('navigation')[0]) || {}, back = nv.type === 'reload' || document.wasDiscarded, sv = saved(), st = SS.get('stu');
  if (back && !qroom && sv && SS.get('host') === sv.room) host(sv); else if (back && st && (!qroom || qroom === st.room)) join(st.room, st.name); else home('', st && st.room);

  /* 선생님의 개인 연결 링크로 들어오면 비밀번호를 묻고, 맞으면 이 창에서만 히든워드의 제미나이를 켠다. 창을 닫으면 지워진다. */
  function mylink() {
    if (!window.KeyLink || !KeyLink.has(location.hash)) return;
    const h = location.hash; history.replaceState(null, '', location.pathname + location.search);
    if (!KeyLink.can) toast('이 브라우저에서는 연결 링크를 열 수 없습니다.');
    else {
      sheet('<form id="gm"><h1>제미나이 연결</h1><p>연결 링크를 만들 때 정한 비밀번호를 넣으세요.</p><input type="password" autocomplete="off" aria-label="비밀번호"><p class="err" role="alert"></p><button class="go">연결하기</button><button type="button" data-a="close">나중에 하기</button></form>'); $('#gm input').focus();
      $('#gm').onsubmit = async e => {
        e.preventDefault(); const F = e.target, i = F.querySelector('input'), b = F.querySelector('.go'), er = F.querySelector('.err'); if (!i.value || b.disabled) return; b.disabled = true; b.textContent = '여는 중'; er.textContent = '';
        const k = await KeyLink.open(h, i.value); if (!F.isConnected) return; if (!k) { b.disabled = false; b.textContent = '연결하기'; er.textContent = '비밀번호가 맞지 않습니다.'; i.select(); return; }
        try { sessionStorage.setItem('mc.gemini', k); sheet('<h1>연결되었습니다</h1><p>이 창에서 히든워드를 열면 제미나이가 유사도를 잽니다. 창을 닫으면 연결이 지워집니다.</p><button class="go" data-a="close">확인</button>'); } catch (_) { er.textContent = '이 브라우저가 저장을 막고 있습니다.'; b.disabled = false; b.textContent = '연결하기'; }
      };
    }
  }
  mylink(); addEventListener('hashchange', mylink);
})();
