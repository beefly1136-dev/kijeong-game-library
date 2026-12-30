/* 화면 흐름: 혼자 탈출하기, 수업 모드, 실시간 대결 */
(function () {
  'use strict';
  const C = CORE, { B, ROUNDS, CHAPTERS, PIECES } = C, ui = document.getElementById('ui'), KEY = 'structure-lab-v2';
  const params = new URLSearchParams(location.search), esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const I = { back: '<path d="M15 5l-7 7 7 7"/>', undo: '<path d="M9 7L4 12l5 5M4 12h10a5 5 0 010 10"/>', sound: '<path d="M4 9v6h4l5 4V5L8 9zM17 9a4 4 0 010 6"/>', mute: '<path d="M4 9v6h4l5 4V5L8 9zM17 9l5 6M22 9l-5 6"/>', nomus: '<path d="M9 18V6l10-2v11"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.500" cy="15" r="2.5"/><path d="M4 4l16 17"/>', save: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>', lock: '<path d="M7 11V8a5 5 0 0110 0v3M5.500 11h13v9h-13z"/>', full: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>', small: '<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/>' };
  const icon = (n, label, act) => `<button class="icon" data-a="${act || n}" aria-label="${label}"><svg viewBox="0 0 24 24">${I[n]}</svg></button>`;
  const stars = n => `<span class="stars" aria-label="별 ${n}개">${[0, 1, 2].map(i => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>`;
  const img = id => `assets/${id}.webp`;
  let store = { best: {}, why: {}, town: {}, open: {}, fail: {}, got: {}, dead: 0, soft: 0, area: 0, stage: 0 }; try { store = Object.assign(store, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (_) {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (_) {} };

  Object.entries(store.town).forEach(([i, o]) => { if (!B[o.id] || !C.valid(B[o.id], o.placed)) delete store.town[i]; }); if (!STORY.areas[store.area] || !(store.stage < STORY.areas[store.area].rounds.length)) store.area = store.stage = 0;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  let eye = null, chaseT = null, chain = 0, view = null, acts = {}, keys = null, epoch = 0;
  const cbs = { place() {}, remove() {}, tap() {}, miss() {}, land() { SFX.put(chain); }, thud() { SFX.thud(); }, step() { SFX.foot(); }, hero() { SFX.hop(); }, stomp(u) { SFX.step(0.25 + 0.75 * u); } };
  try { view = new View(document.getElementById('gl'), Object.fromEntries(Object.keys(cbs).map(k => [k, (...a) => cbs[k](...a)]))); }
  catch (e) { ui.innerHTML = '<div class="scr join"><div class="wait"><h2>3D 화면을 열 수 없어요</h2><p>크롬이나 웨일 최신 버전에서 다시 열어 주세요.</p></div></div>'; return; }

  /* 화면 바꾸기 */
  function screen(html, a, o) {
    epoch++; o = o || {}; if (walk && (walk.active || walk.title)) walk.stop(); if (eye) { eye.stop(); eye = null; } document.body.classList.toggle('flat', !!o.flat); view.paused = !!o.flat; view.auto = !!o.auto; view.shift = o.shift === undefined ? 0 : o.shift; view.fit = 1; view.side = o.side || 0; view.tapOnly = !!o.tapOnly; view.enabled = !!o.edit; if (view.armed) view.arm(null); if (view.held) view.drop();
    Object.assign(cbs, { place() {}, remove() {}, tap() {}, miss() {} }); keys = o.keys || null; acts = a || {}; ui.innerHTML = html; view.frame = null;
    MUS.play(o.mus || 'main'); clearInterval(chaseT); MUS.fast(false); MUS.level(me ? 0 : o.lv === undefined ? 1 : o.lv); /* 대결 중인 학생 기기는 음악을 끄고, 선생님 화면에서만 나와요 */
    const root = ui.firstElementChild, t = root.querySelector('.tr') || root.querySelector('.bar') || (root.querySelector('.tl') ? root.appendChild(Object.assign(document.createElement('div'), { className: 'tr' })) : null); if (t) tools(root, t);
    return root;
  }
  /* 화면마다 붙는 전체 화면과 소리 단추. 소리 단추를 누르면 음량을 고를 수 있어요 */
  function tools(root, t) {
    const add = (k, label, f) => { const b = document.createElement('button'); b.className = 'icon ' + k; b.setAttribute('aria-label', label); b.onclick = () => f(b); t.appendChild(b); return b; }, svg = n => `<svg viewBox="0 0 24 24">${I[n]}</svg>`;
    const fb = add('fsc', '전체 화면', () => FULL()); fb.innerHTML = svg(document.fullscreenElement || document.webkitFullscreenElement ? 'small' : 'full');
    const sb = add('snd', '음량 조절', () => { const p = root.querySelector('.volume'); if (p) { p.remove(); return; } if (document.pointerLockElement) document.exitPointerLock(); const d = document.createElement('div'); d.className = 'volume'; d.innerHTML = `<input type="range" min="0" max="100" step="5" value="${Math.round(SFX.vol() * 100)}" aria-label="음량"><button class="chip ${SFX.music() ? 'on' : ''}">배경음악</button>`; const q = sb.getBoundingClientRect(); d.style.top = q.bottom + 8 + 'px'; d.style.right = Math.max(8, innerWidth - q.right) + 'px'; root.appendChild(d);
      const i = d.firstChild, c = d.lastChild; i.style.setProperty('--v', i.value + '%'); i.oninput = () => { SFX.setVol(i.value / 100); i.style.setProperty('--v', i.value + '%'); draw(); }; i.onchange = () => SFX.star(0); c.onclick = () => { SFX.setMusic(!SFX.music()); c.classList.toggle('on', SFX.music()); }; ['keydown', 'pointerdown', 'click'].forEach(k => d.addEventListener(k, e => e.stopPropagation())); });
    const draw = () => { sb.innerHTML = svg(SFX.vol() ? 'sound' : 'mute'); }; draw(); root.addEventListener('pointerdown', e => { const p = root.querySelector('.volume'); if (p && !p.contains(e.target) && !sb.contains(e.target)) p.remove(); });
  }
  document.getElementById('gl').addEventListener('pointerdown', () => { const p = ui.querySelector('.volume'); if (p) p.remove(); });
  ['fullscreenchange', 'webkitfullscreenchange'].forEach(k => document.addEventListener(k, () => { const b = ui.querySelector('.fsc'); if (b) b.innerHTML = `<svg viewBox="0 0 24 24">${I[document.fullscreenElement || document.webkitFullscreenElement ? 'small' : 'full']}</svg>`; }));
  /* 어둠이 덮였다 걷혀요 */
  let wiping = false;
  function wipe(f) { if (wiping) return; if (calm) return f(); wiping = true; const w = document.getElementById('wipe'), e = epoch; w.className = 'in'; SFX.whoosh(); setTimeout(() => { wiping = false; try { if (alive(e)) f(); } finally { setTimeout(() => { w.className = 'out'; }, 90); } }, 330); }
  function pop(text, x, y, c) { const p = document.createElement('div'); p.className = 'pop ' + (c || ''); p.textContent = text; p.style.left = x + 'px'; p.style.top = y + 'px'; ui.appendChild(p); setTimeout(() => p.remove(), 1000); }
  function banner(text, sub, c, ms) { const b = document.createElement('div'); b.className = 'banner ' + (c || ''); b.innerHTML = `<b>${esc(text)}</b>${sub ? `<span>${esc(sub)}</span>` : ''}`; b.style.animationDuration = (ms || 1500) + 'ms'; ui.appendChild(b); setTimeout(() => b.remove(), ms || 1500); }
  function confetti(n) { if (calm) return; const b = document.createElement('div'); b.className = 'confetti'; ui.appendChild(b); const col = ['#ffc233', '#ff8a3c', '#ffe3a6', '#e8a51e', '#fff3d0', '#ff6a3a'];
    for (let i = 0; i < n; i++) { const p = document.createElement('i'), s = i % 2 ? 1 : -1, x0 = s < 0 ? 8 : 92, dx = -s * (10 + Math.random() * 60), up = 45 + Math.random() * 45; p.style.cssText = `left:${x0}%;top:70%;background:${col[i % 6]};${i % 3 ? '' : 'border-radius:50%;'}`; b.appendChild(p); p.animate([{ transform: 'translate(0,0) rotate(0)' }, { transform: `translate(${dx * 0.6}vw,${-up}vh) rotate(${400 * s}deg)`, offset: 0.35, easing: 'ease-in' }, { transform: `translate(${dx}vw,45vh) rotate(${1100 * s}deg)` }], { duration: 1900 + Math.random() * 1200, delay: Math.random() * 160, easing: 'cubic-bezier(.1,.8,.4,1)', fill: 'both' }); }
    setTimeout(() => b.remove(), 3500); }
  /* 셋, 둘, 하나 */
  function count3(root, loud, f) { const d = document.createElement('div'); d.className = 'three'; root.appendChild(d); let n = 3; const e = epoch, go = () => { if (!alive(e)) return; if (n) { d.innerHTML = `<b>${n}</b>`; if (loud) SFX.tick(); n--; setTimeout(go, 800); } else { d.innerHTML = '<b>시작!</b>'; d.classList.add('go'); if (loud) SFX.go(); f && f(); setTimeout(() => d.remove(), 600); } }; go(); }
  ui.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; SFX.unlock(); const f = acts[b.dataset.a]; if (f) { SFX.pick(); f(b.dataset.v, b); } });
  addEventListener('keydown', e => { if (e.target.tagName === 'INPUT' || e.repeat) return; if (keys && keys[e.key]) { e.preventDefault(); keys[e.key](); } });
  let tt; const toast = m => { if (!m) return; const t = document.getElementById('toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 1900); };
  const alive = e => e === epoch;

  /* 괴물의 입. 화면 위아래에서 닫혀요 */
  const jaws = document.getElementById('jaws'); {
    const row = up => { const W = [70, 104, 62, 78, 128, 74, 60, 96, 132, 70, 64, 110, 82], H = [150, 300, 170, 205, 345, 180, 150, 235, 330, 190, 160, 290, 175], sum = W.reduce((p, v) => p + v), k = 1080 / sum; let x = -40, back = '', front = '', gum = '';
      W.forEach((w0, i) => { const j = up ? i : W.length - 1 - i, w = W[j] * k, h = H[j] * (up ? 1 : 0.94), c = x + w / 2, l = (i % 2 ? 1 : -1) * w * 0.12, r = 96 + (i * 37 % 22), t = (cx, ww, hh, f) => `<path d="M${cx - ww / 2} ${r - 30}C${cx - ww * 0.52} ${r + hh * 0.42} ${cx - ww * 0.2 + l} ${r + hh * 0.8} ${cx + l} ${r + hh}C${cx + ww * 0.26 + l} ${r + hh * 0.76} ${cx + ww * 0.54} ${r + hh * 0.4} ${cx + ww / 2} ${r - 30}Z" fill="${f}"/>`;
        back += t(x + w, w * 0.8, h * 0.55, 'url(#tb)'); front += t(c, w * 0.94, h, 'url(#tf)') + `<path d="M${c - w * 0.2} ${r + 8}Q${c - w * 0.24} ${r + h * 0.4} ${c - w * 0.04 + l * 0.7} ${r + h * 0.72}" fill="none" stroke="#fff8e2" stroke-opacity=".5" stroke-width="${w * 0.07}" stroke-linecap="round"/>`; gum += `<path d="M${x - 3} -10V${r - 8}Q${c} ${r - 62} ${x + w + 3} ${r - 8}V-10Z" fill="url(#gm)"/><ellipse cx="${c}" cy="${r - 62}" rx="${w * 0.24}" ry="9" fill="#d98a86" opacity=".28"/>`; x += w; });
      return `<svg viewBox="0 0 1000 480" preserveAspectRatio="none"><defs><linearGradient id="tf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6b4a2a"/><stop offset=".22" stop-color="#b99a62"/><stop offset=".6" stop-color="#e4d5a8"/><stop offset="1" stop-color="#f7efd4"/></linearGradient><linearGradient id="tb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b1a12"/><stop offset="1" stop-color="#7d6a48"/></linearGradient><linearGradient id="gm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#12060a"/><stop offset=".65" stop-color="#4d1a22"/><stop offset="1" stop-color="#7a2f35"/></linearGradient></defs>${back}${front}${gum}</svg>`; };
    jaws.innerHTML = row(1) + row(0);
  }
  const shut = on => { jaws.className = on ? 'on' : ''; };

  /* 이야기 한 장씩. 눌러서 넘기고, 건너뛸 수 있어요 */
  function story(lines, then, o) {
    o = o || {}; let k = -1, t0 = 0; const root = screen(`<div class="scr tale ${o.cls || ''}"><div class="tr"><button class="chip" data-a="skip">건너뛰기</button></div>${o.title ? `<h2>${esc(o.title)}</h2>` : ''}<p></p><i class="more"></i></div>`, { skip: () => end() }, { flat: !o.world, mus: o.mus || 'main', lv: o.lv, keys: { ' ': () => next(), Enter: () => next(), ArrowRight: () => next() } }), e = epoch, p = root.querySelector('p'); let gone = false;
    const end = () => { if (gone || !alive(e)) return; gone = true; then(); };
    const next = () => { if (gone || performance.now() - t0 < 350) return; t0 = performance.now(); k++; if (k >= lines.length) { if (o.last && !gone) { gone = true; return o.last(root, then); } return end(); } p.classList.remove('show'); void p.offsetWidth; p.textContent = lines[k]; p.classList.add('show'); SFX.page(); if (o.each) o.each(k); };
    root.addEventListener('click', ev => { if (!ev.target.closest('button')) { SFX.unlock(); next(); } }); next();
  }
  /* 어둠 속에서 눈을 뜨는 괴물 */
function eyes(root, then) { const e = epoch; root.classList.add('eyes'); root.querySelector('p').textContent = ''; document.body.classList.remove('flat'); MUS.level(0.35); eye = Eye(view, { soft: !!store.soft || calm, on: k => { if (!alive(e)) return; if (k === 'beat') SFX.beat(); else if (k === 'open') { SFX.breath(1.6); SFX.whisper(0.5); } else if (k === 'dart') SFX.rub(); else if (k === 'snap') SFX.sting(0.55); else { SFX.roar(1.15); SFX.sting(); } }, then: () => { if (alive(e)) then(); } }); }

  /* ───────── 첫 화면 ───────── */
  const FULL = () => { const d = document, r = d.documentElement, no = () => toast('이 화면에서는 전체 화면을 켤 수 없어요'), on = d.fullscreenElement || d.webkitFullscreenElement, f = on ? d.exitFullscreen || d.webkitExitFullscreen : r.requestFullscreen || r.webkitRequestFullscreen; if (!f) return no(); try { const p = f.call(on ? d : r); if (p && p.catch) p.catch(no); } catch (_) { no(); } };
  const notes = () => ROUNDS.filter(r => store.got['N' + r.i]).length, begun = () => Object.keys(store.got).length || Object.keys(store.town).length, going = () => begun() || store.pro;
  /* 처음부터: 진행과 기록만 비우고 덜 무섭게, 음량 설정은 남겨요 */
  const anew = () => { store = { best: {}, why: {}, town: {}, open: {}, fail: {}, got: {}, dead: 0, soft: store.soft, calm: store.calm, area: 0, stage: 0 }; save(); }, opening = () => story(STORY.start, () => { store.pro = 1; save(); arrive(0, 0); }, { last: eyes });
  function home() {
    leaveNet(); me = null; shut(false); view.soft = !!store.soft; view.lamp(0); view.dark = 'stone'; view.load(B.arch, B.arch.good); view.pitch = 0.03; view.yaw = 0.3; view.zoom = 1.16; Object.values(view.env).forEach(g => { if (g.userData.frame) g.visible = false; });
    const root = screen(`<div class="scr home"><h1><em>버텨라!</em><span>구조물 실험실</span></h1><div class="tr"><button class="chip" data-a="soft">${store.soft ? '덜 무섭게 켜짐' : '덜 무섭게'}</button></div>
      <div class="row"><button class="btn" data-a="join">대결 참가</button><button class="btn main go" data-a="solo">${going() ? '이어서 도망치기' : '게임 시작'}</button>${going() ? '<button class="btn again" data-a="again">처음부터</button>' : ''}<button class="btn" data-a="teach">선생님</button></div>${begun() ? '<button class="btn sub" data-a="map">구역과 기록</button>' : ''}</div>`,
    { map: () => rounds(), solo: () => wipe(() => begun() || store.stage || store.here ? explore(store.area, store.stage) : store.pro ? arrive(0, 0) : opening()),
      again: () => ask('처음부터 다시 할까요? 지금까지 모은 기록과 별이 지워져요', [['처음부터', () => { anew(); wipe(opening); }], ['취소', null]]), join: () => join(), teach, soft: (v, b) => { store.soft = store.soft ? 0 : 1; save(); view.soft = !!store.soft; b.textContent = store.soft ? '덜 무섭게 켜짐' : '덜 무섭게'; b.classList.toggle('on', !!store.soft); if (walk && walk.title) walk.poster(calm || store.soft); toast(store.soft ? '괴물이 느려지고 놀라는 장면이 줄어요' : '원래대로 무서워요'); } }, { shift: 0.42 });
    root.querySelector('[data-a=soft]').classList.toggle('on', !!store.soft); const e = epoch, w = walker(); root.classList.add('dim');
    w.build({ theme: 'lab', seed: 7, short: true, i: 0, key: 'home', stages: [{ id: 'beam', free: true }] }, { has: () => true, soft: 1 }).then(() => { if (alive(e)) w.poster(calm || store.soft); }).catch(() => {}).then(() => root.classList.remove('dim'));
    const lurk = () => { if (!alive(e)) return; if (!document.hidden) { SFX.growl(); } setTimeout(lurk, 15000); }; setTimeout(lurk, 5200);
  }
  function teach() {
    screen(`<div class="scr pickpage"><div class="bar">${icon('back', '뒤로')}<h2>선생님</h2></div><div class="tiles c2">
      <button class="tile" data-a="cls"><img src="${img('roman')}" alt=""><b>수업 모드</b></button><button class="tile" data-a="host"><img src="${img('truss')}" alt=""><b>실시간 대결</b></button></div></div>`,
    { back: home, cls: classHome, host: () => host() }, { flat: true, lv: 0.6 });
  }

  /* ───────── 구역 고르기 ───────── */
  const tile = (a, v, id, name, extra) => `<button class="tile" data-a="${a}" data-v="${v}"><img src="${img(id)}" alt="" loading="lazy"><b>${esc(name)}${extra || ''}</b></button>`;
  const AR = STORY.areas, cleared = i => !!store.town[i], doneIn = i => AR[i].rounds.filter(cleared).length, openArea = i => i === 0 || doneIn(i - 1) === AR[i - 1].rounds.length || (store.area || 0) >= i || !!store.open[i];
  function rounds() {
    const go = i => { i = +i; const f = () => { const k = AR[i].rounds.findIndex(r => !cleared(r)); store.here = 0; wipe(() => arrive(i, Math.max(0, k))); }; if (openArea(i)) return f(); SFX.no(); ask('앞 구역을 지나면 열려요', [['그래도 열기', () => { store.open[i] = 1; f(); }], ['닫기', null]]); };
    screen(`<div class="scr pickpage"><div class="bar">${icon('back', '뒤로')}<h2>어디로 갈까요?</h2><button class="chip" data-a="notes">모은 기록</button></div><div class="tiles a6">${AR.map((a, i) => `<button class="tile ${openArea(i) ? '' : 'shutd'}" data-a="go" data-v="${i}"><img src="${img(a.pic)}" alt=""><b>${esc(a.name)}</b><span class="prog">${a.rounds.map(r => `<i class="${cleared(r) ? 'on' : ''}"></i>`).join('')}</span></button>`).join('')}</div></div>`, { back: home, notes: () => journal(), go }, { flat: true });
  }

  /* ───────── 모은 기록: 소장의 쪽지, 안내지, 설계도 ───────── */
  const leafBody = i => { const [t, s, pics] = STORY.leaf[i], l = s.split('/'); return `<h2>${esc(t)}</h2><div class="pics">${pics.map(p => `<img src="${img(p)}" alt="">`).join('')}</div>${l.length > 1 ? `<ol class="steps">${l.map(x => `<li>${esc(x)}</li>`).join('')}</ol>` : `<p>${esc(s)}</p>`}`; };
  const blues = {}, blueOf = id => blues[id] || (blues[id] = View.blue(B[id])), blueBody = id => { const q = blueOf(id); return `<figure class="blue"><img src="${q.url}" alt="">${q.tags.map(t => `<span style="left:${(t.x * 100).toFixed(1)}%;top:${(t.y * 100).toFixed(1)}%">${esc(t.label)}</span>`).join('')}</figure><h2>${esc(nameOf(id))}</h2><p>${esc(B[id].idea)}</p>`; };
  const nameOf = id => B[id].name.replace('단순교와 ', '');
  function journal(tab) {
    tab = tab || 'N'; const has = i => store.got[tab + i], none = '<li class="none">아직 찾지 못했다</li>';
    const body = tab === 'N' ? `<ol>${STORY.note.map((t, i) => has(i) ? `<li>${esc(t)}</li>` : none).join('')}</ol>` : `<div class="cards">${ROUNDS.map(r => { const n = tab === 'L' ? STORY.leaf[r.i][0] : r.name; if (tab === 'P' && r.i === 16) return ''; return `<button class="lcard ${has(r.i) ? '' : 'none'}" data-a="see" data-v="${r.i}" ${has(r.i) ? '' : 'disabled'}><img src="${img(tab === 'L' ? STORY.leaf[r.i][2][0] : r.ids[0])}" alt=""><b>${has(r.i) ? esc(n) : '?'}</b></button>`; }).join('')}</div>`;
    const root = screen(`<div class="scr pickpage notes"><div class="bar">${icon('back', '뒤로')}<div class="seg">${[['N', '소장의 기록'], ['L', '안내지'], ['P', '설계도']].map(([k, n]) => `<button data-a="tab" data-v="${k}" class="${k === tab ? 'on' : ''}">${n}</button>`).join('')}</div>${Object.keys(store.best).length ? icon('save', '기록 저장', 'rec') : ''}</div>${body}</div>`, { back: () => rounds(), rec: saveRecord, tab: k => journal(k), see: i => sheet(root, tab === 'L' ? leafBody(+i) : ROUNDS[i].ids.map(blueBody).join(''), tab === 'L' ? 'leaf' : 'plan' + (ROUNDS[i].ids.length > 1 ? ' duo' : '')) }, { flat: true });
  }
  /* 종이 한 장 펼쳐 보기 */
  function sheet(root, html, cls, then) {
    const d = document.createElement('div'); d.className = 'sheet ' + (cls || ''); d.innerHTML = `<div class="pg">${html}</div>`; const x = document.createElement('button'); x.className = 'btn main'; x.textContent = '닫기'; d.firstChild.appendChild(x); root.appendChild(d); SFX.page(); const old = keys; let gone = false, t0 = performance.now();
    const off = () => { if (gone || performance.now() - t0 < 300) return; gone = true; d.remove(); keys = old; then && then(); }; d.onclick = e => { if (e.target === d || e.target === x) off(); }; keys = { Escape: off, Enter: off, ' ': off, e: off, E: off, 'ㄷ': off }; return d;
  }
  /* 짧은 물음 */
  function ask(t, l) { const d = document.createElement('div'); d.className = 'askbox'; d.innerHTML = `<div><h2>${esc(t)}</h2><div class="row">${l.map((o, i) => `<button class="btn ${i === l.length - 1 ? 'main' : ''}">${o[0]}</button>`).join('')}</div></div>`; d.querySelectorAll('button').forEach((b, i) => { b.onclick = () => { SFX.pick(); d.remove(); l[i][1] && l[i][1](); }; }); d.onclick = e => { if (e.target === d) d.remove(); }; ui.appendChild(d); }
  function variants(r, done, back) {
    screen(`<div class="scr pickpage"><div class="bar">${icon('back', '뒤로')}<h2>무엇으로 지을까요?</h2></div><div class="tiles c${r.ids.length}">${r.ids.map(i => tile('go', i, i, B[i].name)).join('')}</div></div>`, { back, go: id => done(id) }, { flat: true });
  }

  /* ───────── 1인칭 탐험 ───────── */
  const coarse = matchMedia('(pointer: coarse)').matches; let walk = null;
  /* 구역에 처음 들어설 때는 한 줄 이야기부터 */
  function arrive(ai, si) { if (si) return explore(ai, si); Walk.warm(AR[ai].theme); store.area = ai; store.stage = 0; store.here = 0; save(); story([AR[ai].open], () => explore(ai, 0), { title: `${ai + 1}구역 ${AR[ai].name}`, mus: 'amb' }); }
  const areaCfg = ai => { const a = AR[ai]; return { ...a, i: ai, key: 'a' + ai, stages: a.rounds.map((r, k) => ({ id: ROUNDS[r].ids[0], plan: 'P' + r, free: r === 16, notes: ['N' + r, 'L' + r], scares: a.scares[k] })) }; };
  const walker = () => walk || (walk = new Walk(view));
  async function explore(ai, si, o) {
    o = o || {}; const a = AR[ai]; Object.assign(store, { area: ai, stage: si }); save(); const w = walker(), soft = !!store.soft; if (o.built) store.here = 1; save();
    const hold = screen('<div class="scr load"><div class="loadbar"><i></i></div></div>', {}, { flat: true, mus: 'amb' }), e = epoch; let still = !!w.map && w.area.key === 'a' + ai && w.stage === si && !o.fresh;
    const opt = { has: k => !!store.got[k], stage: si, soft, at: o.at || (store.here ? 'site' : ''), wake: i => (soft ? 60 : i || ai ? 34 : 48) };
    await new Promise(r => setTimeout(r, 30)); if (!alive(e)) return; if (still) { w.o = opt; w.enter(si, true); } else { try { await w.build(areaCfg(ai), opt); } catch (err) { if (!alive(e)) return; hold.innerHTML = '<div class="wait"><h2>불러오지 못했어요</h2><button class="btn main" data-a="re">다시 시도</button></div>'; acts = { re: () => explore(ai, si, { ...o, fresh: true }) }; return; } if (!alive(e)) return; }
    const ri = () => a.rounds[w.stage]; if (store.here && !w.sites[si].done) { const t = store.town[ri()]; if (t) { w.raise(si, t.id, t.placed); w.peace = true; } else store.here = 0; }
    roam(w, {
      goal: () => { const r = ri(), last = w.stage === a.rounds.length - 1; return w.sites[w.stage].done ? last ? '문을 여세요' : '열린 길로 나가세요' : r === 16 || store.got['P' + r] ? w.seen ? '길을 뚫으세요' : '출구를 찾으세요' : { note: '쪽지를 찾으세요', leaf: '안내지를 찾으세요' }[w.want] || '설계도를 찾으세요'; },
      ready: () => ri() === 16 || !!store.got['P' + ri()], line: () => STORY.site[ri()], back: () => wipe(home), start: !store.here && !o.at,
      note: f => { store.got[f.key] = 1; save(); const k = f.key[0], i = +f.key.slice(1); return [k === 'P' ? ROUNDS[i].ids.map(blueBody).join('') : k === 'L' ? leafBody(i) : `<p>${esc(STORY.note[i])}</p>`, { P: 'plan' + (ROUNDS[i].ids.length > 1 ? ' duo' : ''), L: 'leaf', N: 'memo' }[k]]; },
      stage: i => { store.stage = i; store.here = 0; save(); }, build: () => { const r = ROUNDS[ri()]; r.ids.length > 1 ? variants(r, id => wipe(() => solo(id, r.i)), () => explore(ai, w.stage, { at: 'site' })) : wipe(() => solo(r.ids[0], r.i)); },
      gate: root => lockBox(root, a.lock, () => { SFX.door(); wipe(() => arrive(ai + 1, 0)); }), eaten: () => { store.dead++; save(); gameOver(() => explore(ai, w.stage)); }
    });
  }
  /* 걸어 다니는 화면. 규칙은 q에 담아 받아요 */
  function roam(w, q) {
    const root = screen(`<div class="scr fp"><div class="slats"></div><div class="dread"></div><div class="tl">${q.back ? icon('back', '나가기') : ''}</div><div class="ask goal"></div><div class="tr">${q.clock ? '<span class="pill" id="clk"></span>' : ''}</div><i class="dot"></i><p class="cap"></p><div class="stam"><i></i></div><button class="use" data-a="use"></button>${coarse ? '<div class="stick"><i></i></div><button class="run" data-a="run">뛰기</button>' : ''}</div>`,
      { back: q.back, use: () => w.use(), run: (v, b) => { w.runBtn = !w.runBtn; b.classList.toggle('on', w.runBtn); } }, { mus: 'amb', fp: true }), e = epoch, $ = s => root.querySelector(s), useB = $('.use'), goalE = $('.goal'), stam = $('.stam i'), dread = $('.dread'), stick = $('.stick');
    let capT = 0, beat = 0, br = 0, lastS = 1, lastD = 0; w.runBtn = false; w.seen = false; if (q.clock && q.tick) q.tick();
    const goal = () => { const t = q.goal(); if (goalE.textContent !== t) { goalE.textContent = t; goalE.classList.remove('new'); void goalE.offsetWidth; goalE.classList.add('new'); } };
    const say = (t, ms) => { const c = $('.cap'); c.textContent = t; c.classList.toggle('sys', ms > 6000); c.classList.remove('on'); void c.offsetWidth; c.classList.add('on'); clearTimeout(capT); capT = setTimeout(() => c.classList.remove('on'), ms || 4200); };
    const hold = on => { w.frozen = on; if (on && document.pointerLockElement) document.exitPointerLock(); };
    const LB = { plan: '설계도 줍기', note: '쪽지 줍기', leaf: '안내지 줍기', hide: '숨기', out: '나가기', gate: '문 열기' };
    w.start({
      near(f) { if (!alive(e)) return; if (f && f.kind === 'site' && !w.seen) { w.seen = true; say(q.line()); goal(); } const t = !f ? '' : f.kind === 'site' ? q.ready() ? '쌓기' : '막힌 길' : LB[f.kind]; useB.innerHTML = t ? (coarse ? '' : '<kbd>E</kbd>') + t : ''; useB.classList.toggle('on', !!t); },
      use(f) {
        if (!alive(e) || w.frozen) return; if (f.kind === 'site') { if (!q.ready()) { SFX.no(); return say('설계도가 있어야 쌓을 수 있다.'); } return q.build(); } if (f.kind === 'gate') { hold(true); return q.gate(root); }
        w.take(f); SFX.pick(); const [h, c] = q.note(f); hold(true); sheet(root, h, c, () => { hold(false); goal(); if (f.kind === 'plan') say('화살표가 새로 번진다. 출구 쪽이다.'); if (f.kind === 'plan' && w.state === 'off') { w.wake = w.t + 2.5; } });
      },
      wake() { SFX.roar(0.75, Math.random() < 0.5 ? -0.8 : 0.8); say('녀석이 냄새를 맡았다.'); }, chase(on) { if (!alive(e)) return; if (on) { SFX.sting(); SFX.roar(1, 0); root.classList.add('hunt'); MUS.play('test'); MUS.level(1); MUS.tense(1); if (!store.hid) say('도망쳐! 장롱에 숨거나 막힌 길로 가.'); } else { root.classList.remove('hunt'); MUS.play('amb'); SFX.growl(0.5); } },
      stage(i) { SFX.door(); w.peace = false; q.stage && q.stage(i); root.classList.remove('hunt'); goal(); say('뒤에서 문이 내려왔다. 돌아갈 수 없다.'); }, foot(run) { SFX.walk(run); }, stomp(d, p) { const v = Math.pow(Math.max(0, 1 - d / 26), 1.6); if (v > 0.03) SFX.stomp(v, p * 0.8); },
      scare(k) { if (k === 'cross') { setTimeout(() => SFX.sting(0.75), 120); } else if (k === 'dark') { SFX.buzz(); setTimeout(() => { SFX.breath(1.2); SFX.growl(0.5, 0.7); }, 1500); } else if (k === 'whisper') SFX.whisper(Math.random() < 0.5 ? -0.9 : 0.9); else if (k === 'metal') { SFX.metal(-0.6); setTimeout(() => SFX.growl(0.35, 0.6), 1500); } else if (k === 'eyes') { SFX.metal(0.3); } else if (k === 'gone') SFX.whisper(0); },
      hide(on) { root.classList.toggle('hid', on); SFX.latch(); if (on && !store.hid) { store.hid = 1; save(); } },
      stick(x, y, dx, dy) { if (!stick) return; stick.classList.toggle('on', x !== null); if (x === null) return; stick.style.transform = `translate(${x}px,${y}px)`; stick.firstChild.style.transform = `translate(${dx}px,${dy}px)`; },
      hud(o) { const now = performance.now(), d = o.mdist(), hot = o.state === 'chase' || o.state === 'roam' || o.state === 'seek', k = hot ? Math.max(0, Math.min(1, 1 - d / 15)) : 0; if (Math.abs(o.stam - lastS) > 0.02 || (o.stam === 1 && lastS !== 1)) { lastS = o.stam; stam.style.transform = `scaleX(${lastS})`; stam.parentNode.classList.toggle('on', lastS < 0.99); stam.parentNode.classList.toggle('low', !!o.tired); } if (Math.abs(k - lastD) > 0.03) { lastD = k; dread.style.opacity = k * 0.7; } if (k > 0.25 && now - beat > 1150 - 650 * k) { beat = now; SFX.beat(); } if ((o.stam < 0.45 || (o.hid && hot)) && now - br > 1700) { br = now; SFX.breath(o.stam < 0.45 ? 1 : 0.6); } },
      caught() { SFX.sting(); SFX.roar(1.1); MUS.level(0.3); setTimeout(() => { if (alive(e)) { shut(true); SFX.bite(); } }, 760); setTimeout(() => { if (alive(e)) q.eaten(); }, 1560); }
    });
    goal(); if (q.intro) say(q.intro, 3200); else if (q.start) { if (!store.howto) { store.howto = 1; save(); say(coarse ? '왼쪽을 밀어 걷고, 오른쪽을 밀어 둘러봐요.' : 'W A S D로 걷고, 마우스로 둘러봐요. Shift를 누르면 뛰어요.', 7500); } else say('' + (store.soft ? '화살표를 따라가 보자.' : '피로 그린 화살표다. 따라가 보자.') + ''); } return root;
  }
  function gameOver(then) { const over = screen('<div class="scr over"><h1>게임 오버</h1><p>괴물에게 먹혔다</p></div>', {}, { flat: true, lv: 0.4 }), e = epoch; SFX.sad(); shut(false); let gone = false; const go = () => { if (gone || !alive(e)) return; gone = true; then(); }; setTimeout(() => { over.addEventListener('click', go); keys = { Enter: go, ' ': go }; }, 500); setTimeout(go, 2600); }
  /* 모양 자물쇠: 설명에 맞는 모양을 골라야 문이 열려요 */
  function lockBox(root, list, open) {
    let k = 0; const d = document.createElement('div'); d.className = 'sheet lockb'; root.appendChild(d); const draw = () => { const [t, l] = list[k], o = l.map((v, i) => [v, i]).sort(() => Math.random() - 0.5); d.innerHTML = `<div class="pg"><div class="lamps">${list.map((x, i) => `<i class="${i < k ? 'on' : ''}"></i>`).join('')}</div><h2>${esc(t)}</h2><div class="opts">${o.map(([v, i]) => `<button data-i="${i}"><img src="${img(v)}" alt="${esc(B[v] ? nameOf(v) : '모형')}"></button>`).join('')}</div></div>`; }; draw();
    d.onclick = ev => { const b = ev.target.closest('[data-i]'); if (!b || d.classList.contains('wait')) return; d.classList.add('wait'); if (b.dataset.i === '0') { b.classList.add('ok'); SFX.latch(); SFX.star(k); k++; setTimeout(() => { d.classList.remove('wait'); if (k < list.length) draw(); else open(); }, 750); } else { b.classList.add('bad'); SFX.buzz(); SFX.roar(0.6); d.classList.add('err'); setTimeout(() => { d.classList.remove('wait', 'err'); b.classList.remove('bad'); }, 1300); } };
  }
  /* 대결: 짧은 미로를 달려 막힌 길까지 간 뒤에 쌓아요. 두 번 잡히거나 오래 헤매면 바로 도착해요 */
  async function sprint(id, no, then) {
    screen('<div class="scr load"><span class="pill" id="clk" hidden></span><div class="loadbar"><i></i></div></div>', {}, { flat: true }); const e = epoch, w = walker(), ri = ROUNDS.findIndex(r => r.ids.includes(id)), a = AR.find(q => q.rounds.includes(ri)) || AR[0]; let n = 0;
    try { await w.build({ theme: a.theme, seed: 1000 + no * 37, short: true, i: 1, key: 's' + no, stages: [{ id, free: true }] }, { has: () => true, soft: !!store.soft, wake: () => 3 }); } catch (_) { if (alive(e)) then(); return; } if (!alive(e)) return;
    const t0 = performance.now(), run = () => { if (n > 1 || performance.now() - t0 > 60000) return then(); const root = roam(w, { clock: true, tick: tickStudent, goal: () => '막힌 길까지 달려요', ready: () => true, line: () => '여기다. 쌓아야 한다.', build: then, eaten: () => { shut(false); n++; w.enter(0, true); run(); }, intro: n ? '다시 달려!' : '' }); if (!n) { w.frozen = true; count3(root, false, () => { w.frozen = false; }); } }; run();
  }
  /* 막힌 길 앞에서 쌓기 */
  function solo(id, ri, keep) {
    const ai = AR.findIndex(a => a.rounds.includes(ri)), si = AR[ai].rounds.indexOf(ri); let ok = false;
    play(id, { no: ri + 1, chase: true, fails: () => store.fail[ri] || 0, back: () => wipe(() => explore(ai, si, { at: 'site' })), done(res, placed) {
      const o = store.best[id] || { stars: 0, held: 0 }, had = !!store.best[id], out = { rec: had && res.ok && res.held > o.held }; ok = res.ok;
      if (res.ok) { store.town[ri] = { id, placed: { ...placed } }; store.here = 1; } else { store.dead++; store.fail[ri] = (store.fail[ri] || 0) + 1; }
      store.best[id] = { stars: Math.max(res.stars, o.stars), held: Math.max(res.held, o.held) }; save(); return out; },
    next: () => { if (ok && ri === 16) { store.here = 0; save(); return ending(); } wipe(() => explore(ai, si, ok ? { built: 1, at: 'site' } : { at: 'site' })); }, nextName: '지나가기' }, keep);
  }
  /* 끝: 동이 트고 이야기가 끝나요 */
  function ending() {
    wipe(() => { const t = store.town[16] || { id: 'archbridge', placed: B.archbridge.good }; view.dark = null; view.load(B[t.id], t.placed); view.strip(); if (view.beast) { view.stage.remove(view.beast.g); view.beast = null; } view.sky('dawn'); view.lamp(2); view.pitch = 0.03; view.act('idle');
      story(STORY.end, () => { const root = screen(`<div class="scr home fin"><h1><em>탈출</em><span>${store.dead ? `먹힌 횟수 ${store.dead}번` : '한 번도 먹히지 않았다'}</span></h1><div class="row"><button class="btn main" data-a="map">모은 기록</button><button class="btn" data-a="home">처음으로</button></div></div>`, { map: () => wipe(() => journal()), home: () => wipe(home) }, {}); root.classList.add('dawn'); view.act('wave'); SFX.win(); confetti(60); }, { world: true, cls: 'dawn', lv: 0.6 }); });
  }

  /* ───────── 쌓기(쫓기는 중) → 약한 곳 찾기 → 버티기 → 탈출 또는 먹힘 ───────── */
  const themeOf = id => { const i = ROUNDS.findIndex(r => r.ids.includes(id)), a = AR.find(q => q.rounds.includes(i)); return i === 16 ? { river: 'river', han: 'han' }[B[id].set] || 'stone' : a ? a.theme : 'river'; }, thumbs = {};
  function play(id, ctx, keep) {
    const b = B[id], order = Object.keys(keep || {}), need = b.tray.map(t => t[0]).filter(t => !thumbs[t]);
    if (need.length) Object.assign(thumbs, View.thumbs(need.map(t => [t, b])));
    shut(false); view.lamp(0); view.dark = themeOf(id); view.load(b, keep); chain = 0; let combo = 0;
    const left = t => b.tray.find(o => o[0] === t)[1] - Object.values(view.placed).filter(v => v === t).length;
    const root = screen(`<div class="scr"><div class="tl">${ctx.back ? icon('back', '나가기') : ''}${ctx.clock ? '<span class="pill" id="clk"></span>' : ctx.chase ? '<span class="pill far">괴물까지 <b></b>m</span>' : ''}</div><div class="ask">${esc(b.ask)}</div><div class="danger"></div><div class="tr"></div>
      <div class="tray"><div class="parts">${b.tray.map(([t]) => `<div class="part tap" role="button" tabindex="0" data-t="${t}" aria-label="${PIECES[t]}"><img src="${thumbs[t]}" alt="" draggable="false"><span>${PIECES[t]}</span><i></i></div>`).join('')}</div>
      <div class="side">${icon('undo', '되돌리기')}<button class="btn main" data-a="test">버티기</button></div></div></div>`,
    { back: ctx.back, undo: () => { for (let i = order.length - 1; i >= 0; i--) if (view.placed[order[i]] && C.canRemove(b, view.placed, order[i])) { view.take(order[i]); order.splice(i, 1); break; } sync(); },
      test: () => { if (!C.isReady(b, view.placed)) { SFX.no(); return toast(b.mainMsg); } predict(id, ctx, { ...view.placed }); } }, { edit: true, shift: 0.5, mus: 'battle' }); MUS.tense(0);
    /* 부재 상자에 구조물이 가리지 않게 낮은 화면에서는 조금 물러나요 */
    const fit = () => { if (root.isConnected) { const h = innerHeight || 1; view.fit = Math.max(1, Math.min(1.45, 0.77 / Math.max(0.3, root.querySelector('.tray').getBoundingClientRect().top / h - 0.11))); } }; fit(); view.onSize = fit;
    if (ctx.tick) ctx.tick(); if (ctx.count) { ctx.count = false; count3(root, false); }
    const e = epoch, chase = ctx.chase ? hunt(root, id, ctx) : null;
    const parts = [...root.querySelectorAll('.part')], mark = t => parts.forEach(p => p.classList.toggle('on', p.dataset.t === t));
    const sync = () => { parts.forEach(p => { const n = left(p.dataset.t); p.querySelector('i').textContent = n; p.classList.toggle('out', n < 1); }); root.querySelector('[data-a=test]').disabled = !Object.keys(view.placed).length; };
    const stop = () => { view.arm(null); mark(null); };
    cbs.place = sid => { order.push(sid); chain = combo++; sync(); hideHand(); if (combo % 5 === 0) { const q = view.project(view.anchor(sid)); pop(combo + '연속!', q.x, q.y - 30, 'gold'); view.act('cheer', [900, 'back']); } }; cbs.remove = sid => { const i = order.indexOf(sid); if (i >= 0) order.splice(i, 1); sync(); }; cbs.miss = why => { sync(); if (why) { combo = 0; SFX.no(); toast(why); if (chase) chase.noise(); } else SFX.drop(); };
    view.onArmed = t => { left(t) > 0 ? view.arm(t) : stop(); };
    parts.forEach(p => {
      const t = p.dataset.t; let drag = false, sx, sy;
      const at = e => { const r = view.cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
      p.addEventListener('pointerdown', e => {
        if (left(t) < 1) return; e.preventDefault(); SFX.unlock(); sx = e.clientX; sy = e.clientY; drag = false; const touch = e.pointerType === 'touch';
        const mv = ev => { if (ev.pointerId !== e.pointerId) return; if (!drag && Math.hypot(ev.clientX - sx, ev.clientY - sy) > 8) { drag = true; stop(); SFX.pick(); view.hold(t, touch); mark(t); } if (drag) view.moveHeld(...at(ev)); };
        const up = ev => { if (ev.pointerId !== e.pointerId) return; removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
          if (drag) { mark(null); const r = p.parentElement.getBoundingClientRect(); if (ev.type === 'pointercancel' || (ev.clientY > r.top && ev.clientX > r.left && ev.clientX < r.right)) { view.drop(); } else view.release(); }
          else if (view.armed === t) stop(); else { stop(); SFX.pick(); view.arm(t); mark(t); } };
        addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up);
      });
      p.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); const s = view.openSlots(t)[0]; if (s && left(t) > 0) { view.put(s.id, t, 'drop'); cbs.place(s.id); } } });
    });
    sync(); let hand = null; const hideHand = () => { if (hand) { hand.remove(); hand = null; store.seen = 1; save(); } };
    const begin = () => { if (!alive(e)) return; if (!store.seen && !order.length && !ctx.peek) handHint(root, parts.find(p => view.openSlots(p.dataset.t).length), h => { hand = h; }); if (ctx.peek) { ctx.peek = false; Object.keys(b.good || {}).filter(s => !view.placed[s]).forEach(s => view.showHint(s, b.good[s])); toast('설계도를 외우세요'); setTimeout(() => { if (alive(e)) { view.clearHint(); chase && chase.go(); } }, 3600); return; } chase && chase.go(); };
    begin(); if (ctx.chase && !keep) { view.roar(); SFX.roar(0.8); }
  }
  /* 쫓기는 시계. 남은 시간이 괴물과의 거리예요. 잘못 놓으면 소리를 듣고 더 빨리 와요 */
  function hunt(root, id, ctx) {
    APP.run = ctx; const b = B[id], e = epoch, need = b.good ? Object.keys(b.good).length : 12, far = root.querySelector('.far'), num = far.querySelector('b'), dg = root.querySelector('.danger');
    if (!ctx.full) { ctx.full = Math.round((60 + 8 * need) * (1 + 0.2 * Math.min(3, ctx.fails ? ctx.fails() : 0)) * (store.soft ? 1.5 : 1)) * 1000; ctx.left = ctx.full; }
    let last = 0, beat = 0, half = ctx.left < ctx.full / 2, on = false; const draw = () => { const k = ctx.left / ctx.full; num.textContent = Math.max(1, Math.ceil(ctx.left / 1000 * 0.5)); far.classList.toggle('hot', k < 0.3); dg.style.opacity = k < 0.3 ? (0.3 - k) * 2.6 : 0; view.approach(1 - k); MUS.tense(1 - k); };
    if (view.beast) { view.stand(Math.floor((1 - ctx.left / ctx.full) * 9) / 9 * 0.94); } draw();
    const tick = () => { if (!alive(e)) return clearInterval(chaseT); const now = performance.now(), dt = Math.min(1000, now - last); last = now; if (document.hidden || root.querySelector('.askbox')) return; ctx.left -= dt; const k = ctx.left / ctx.full; if (!half && k < 0.5) { half = true; view.roar(); SFX.roar(0.9); } if (k < 0.3 && now - beat > 620 + 1500 * k) { beat = now; SFX.beat(); } draw(); if (ctx.left <= 0) { clearInterval(chaseT); caught(id, ctx, { ...view.placed }, { held: 0, ok: false, stars: 0, pts: 0, weak: [], used: 0, why: '녀석이 먼저 도착했어요.', late: true }); } };
    return { go() { if (on || !alive(e)) return; on = true; last = performance.now(); clearInterval(chaseT); chaseT = setInterval(tick, 200); }, noise() { if (!on) return; ctx.left = Math.max(1500, ctx.left - 3000); far.classList.remove('hit'); void far.offsetWidth; far.classList.add('hit'); SFX.growl(0.5); draw(); } };
  }
  /* 처음 한 번만: 끌어다 놓는 손 */
  function handHint(root, part, set) {
    if (!part) return;
    const h = document.createElement('div'); h.className = 'hand'; h.innerHTML = '<svg viewBox="0 0 24 24" fill="#fffdf7" stroke="#1d2b36" stroke-width="1.4" stroke-linejoin="round"><path d="M9 11V4.5a1.5 1.5 0 013 0V10l5.6 1.3A2.6 2.6 0 0119.6 14l-.9 5.2A3.4 3.4 0 0115.4 22H12a4 4 0 01-3-1.4L4.8 15.7a1.6 1.6 0 012.4-2.1L9 15z"/></svg>'; root.appendChild(h); set(h);
    setTimeout(() => { if (!h.isConnected) return; const a = part.getBoundingClientRect(), t = part.dataset.t, s = view.openSlots(t)[1] || view.openSlots(t)[0]; if (!s) return; const q = view.project(new THREE.Vector3(...PIECE.anchorOf(s, t))), p0 = `translate(${a.left + a.width / 2 - 14}px,${a.top + 18}px)`, p1 = `translate(${q.x - 14}px,${q.y}px)`;
      h.animate([{ transform: p0, opacity: 0 }, { transform: p0, opacity: 1, offset: 0.15 }, { transform: p1, opacity: 1, offset: 0.7 }, { transform: p1, opacity: 0 }], { duration: 2000, iterations: Infinity, easing: 'ease-in-out' }); }, 350);
  }

  function predict(id, ctx, placed) {
    const b = B[id];
    screen(`<div class="scr"><div class="tl">${icon('back', '쌓기로')}</div><div class="ask">${esc(b.q)}</div><div class="tr">${ctx.clock ? '<span class="pill" id="clk"></span>' : ''}</div></div>`, { back: () => play(id, ctx, placed) }, { shift: 0.1, edit: true, tapOnly: true, mus: 'battle' });
    if (ctx.tick) ctx.tick(); let done = false;
    cbs.tap = sid => { if (!sid || done) return; done = true; const e = epoch, ok = b.key(sid, placed[sid]), all = Object.keys(placed).filter(i => b.key(i, placed[i])); if (ok) { SFX.star(0); toast('맞았어요'); } else { SFX.no(); toast(all.length ? '노란 곳이에요' : '이 구조에는 없어요'); } view.tint(ok ? [sid] : all, '#ffb400', 0.6); setTimeout(() => { if (alive(e)) { view.tint(null); test(id, ctx, placed, sid); } }, ok ? 650 : 1500); };
  }

  /* 괴물이 돌덩이를 던져요. 목표만큼 버티면 도망치고, 못 버티면 먹혀요 */
  async function test(id, ctx, placed, guess) {
    const b = B[id], r = C.judge(b, placed, guess); let n = 0, calmN = 0, hit = false, over = false; ctx.begin && ctx.begin(r, placed);
    const root = screen(`<div class="scr test"><div class="danger"></div><div class="tl"></div><div class="count"><b>0</b><small>/ ${b.goal}</small></div><div class="gauge"><i></i></div><div class="tr">${ctx.clock ? '<span class="pill" id="clk"></span>' : ''}</div><div class="foot"><button class="btn main" data-a="up">숨 참기</button></div></div>`, { up: () => tap() }, { shift: 0.16, tapOnly: true, mus: 'test', keys: { ' ': () => tap(), Enter: () => tap() } });
    const e = epoch, foot = root.querySelector('.foot'), danger = root.querySelector('.danger'), c = root.querySelector('.count'); cbs.tap = () => tap(); if (ctx.tick) ctx.tick(); view.zoom = Math.max(view.zoom, 1.1);
    /* 돌이 닿는 순간에 맞춰 누르면 침착함이 올라요. 틀려도 불리하지 않아요 */
    function tap() { if (over || hit || !view.landAt) return; const d = performance.now() - view.landAt; if (Math.abs(d) < 190) { hit = true; calmN++; store.calm = 1; SFX.perfect(calmN); const q = view.project(view.hero.position.clone().add(new THREE.Vector3(0, 1.9, 0))); pop('침착해!', q.x, q.y, 'gold'); } }
    view.startTest(r); view.takeCover(); SFX.roar(); view.charge(); if (view.beast) setTimeout(() => alive(e) && view.quake(500), 900); await view.wait(1500); if (!alive(e)) return; if (!store.calm) toast('돌이 닿는 순간에 누르세요');
    const total = r.held + 1;
    while (n < total) {
      const k = n, fast = n >= b.goal, end = k === r.held; if (r.ok && end && n >= b.goal) break; hit = false; await view.hurl(k, fast); if (!alive(e)) return; n++; SFX.rock(); view.quake(fast ? 160 : 260);
      if (end) { over = true; foot.remove(); danger.style.opacity = 1; view.stress(1); SFX.creak(); view.act('fear'); await view.wait(420); if (!alive(e)) return; SFX.crash(); view.collapse(); await view.wait(1500); if (!alive(e)) return; return caught(id, ctx, placed, r); }
      const f = n / (r.held + 0.4); c.querySelector('b').textContent = n; c.classList.remove('hit'); void c.offsetWidth; c.classList.add('hit'); root.querySelector('.gauge i').style.width = Math.min(1, n / b.goal) * 100 + '%'; view.stress(f); MUS.tense(f); danger.style.opacity = f < 0.7 ? 0 : (f - 0.5) * 1.5; if (f >= 0.7) SFX.creak();
      if (n < b.goal && b.set === 'river') view.dash(view.deck(n / b.goal), 420, 'fear', 1.2);
      if (n === b.goal) { foot.remove(); c.classList.add('ok'); root.querySelector('.gauge').classList.add('ok'); SFX.good(); banner('지금이야!', '', '', 1200); view.flee(); await view.wait(950); if (!alive(e)) return; }
      else await view.wait(fast ? 60 : 330); if (!alive(e)) return;
    }
    /* 구조물은 끝까지 버티다가 괴물이 올라탄 순간 함께 무너져요 */
    over = true; danger.style.opacity = 0; SFX.roar(); await view.leap(); if (!alive(e)) return; SFX.rock(); view.stress(1); await view.wait(260); if (!alive(e)) return; SFX.crash(); view.sink(); await view.collapse(); if (alive(e)) result(id, ctx, placed, r, { calm: calmN >= Math.ceil(b.goal * 0.75) });
  }

  /* 먹힘 → 게임 오버 */
  async function caught(id, ctx, placed, r) {
    const root = screen('<div class="scr"><div class="tl"></div></div>', {}, { shift: 0.16, tapOnly: true, mus: 'test', lv: 0.5 }), e = epoch; if (r.late) { view.info = null; view.act('fear'); }
    SFX.roar(); await view.bite(); if (!alive(e)) return; shut(true); SFX.bite(); await view.wait(ctx.score ? 700 : 900); if (!alive(e)) return;
    const over = screen('<div class="scr over"><h1>게임 오버</h1><p>괴물에게 먹혔다</p></div>', { }, { flat: true, lv: 0.4 }), e2 = epoch; SFX.sad(); shut(false); let gone = false; const go = () => { if (gone || !alive(e2)) return; gone = true; result(id, ctx, placed, r, {}); }; over.addEventListener('click', go); keys = { Enter: go, ' ': go }; setTimeout(go, ctx.score ? 1100 : 2300);
  }

  function result(id, ctx, placed, r, x) {
    const b = B[id], got = ctx.done && ctx.done(r, placed, x) || {}, fails = ctx.fails ? ctx.fails() : 0; shut(false); ctx.full = 0;
    view.load(b, placed); if (view.beast) { view.stage.remove(view.beast.g); view.beast = null; } Object.values(view.env).forEach(g => { if (g.userData.frame) g.visible = false; }); view.info = r; view.zoom = 1.22; const weak = r.weak.some(i => view.placed[i] && view.placed[i] !== 'roof'); if (!r.ok) view.tint(r.weak, '#ff2a10', 0.4); view.act(r.ok ? 'cheer' : 'dizzy');
    const real = r.ok && b.real, tags = [r.hit && '모양을 알아봤다', x.calm && '침착했다', got.rec && '신기록'].filter(Boolean), peek = !r.ok && ctx.chase && fails > 1 && b.good && Object.keys(b.good).length; view.strip();
    const root = screen(`<div class="scr">${weak && !r.ok ? '<div class="ask legend"><span class="weak">가장 약한 곳</span></div>' : ''}<div class="names3"></div><div class="tr">${ctx.clock ? '<span class="pill" id="clk"></span>' : ''}</div>
      <div class="res ${r.ok ? 'win' : 'lose'}"><div class="top">${r.ok ? '탈출!' : '먹혔다'} ${ctx.score ? `<span>${r.pts}점</span>` : r.ok ? stars(r.stars) : ''}</div>${tags.length ? `<div class="tags">${tags.map(t => `<span>${t}</span>`).join('')}</div>` : ''}<p>${esc(r.ok ? b.idea || '나만의 구조를 완성했어요' : r.style || r.why)}</p>${real ? `<p class="sm">${esc(real[0])} · ${esc(real[1])}</p>` : ''}
      ${b.free && r.ok && !ctx.score ? `<input id="why" maxlength="60" placeholder="이 구조를 고른 까닭" value="${esc(store.why[id] || '')}">` : ''}
      <div class="row">${peek ? '<button class="btn" data-a="peek">설계도 보기</button>' : ''}<button class="btn ${r.ok ? '' : 'main'}" data-a="again">${r.ok ? '고쳐 쌓기' : '다시 도전'}</button>${ctx.next ? `<button class="btn ${r.ok ? 'main' : ''}" data-a="next">${r.ok ? ctx.nextName : '돌아가기'}</button>` : ''}</div></div></div>`,
    { again: () => play(id, ctx, placed), peek: () => { ctx.peek = true; play(id, ctx, {}); }, next: ctx.next }, { shift: 0.95, lv: r.ok ? 1 : 0.7 }); const e = epoch; if (r.ok) labels(root.querySelector('.names3'), b, placed);
    if (ctx.tick) ctx.tick(); if (r.ok) { SFX.win(); confetti(46); [0, 1, 2].slice(0, r.stars).forEach(i => setTimeout(() => alive(e) && SFX.star(i), 500 + i * 170)); }
    const w = document.getElementById('why'); if (w) w.addEventListener('input', () => { store.why[id] = w.value; save(); });
  }

  /* 부재 이름표. 구조물을 돌려도 제자리를 따라다녀요 */
  function labels(box, b, placed) {
    const l = View.tagsOf(b, Object.fromEntries(Object.entries(placed).filter(([, t]) => !C.TEMP[t]))); box.innerHTML = l.map(t => `<span>${esc(t.label)}</span>`).join(''); const el = [...box.children];
    const wd = el.map(e => e.offsetWidth), hh = (el[0] || {}).offsetHeight || 30; view.frame = () => View.spread(l.map((t, i) => ({ ...view.project(t.v), w: wd[i], h: hh }))).forEach((q, i) => { el[i].style.transform = `translate(-50%,-50%) translate(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px)`; });
  }

  /* 기록 한 장 */
  async function saveRecord() {
    const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 1400; c.height = 1000; await document.fonts.ready; g.fillStyle = '#fffdf7'; g.fillRect(0, 0, 1400, 1000); g.fillStyle = '#1d2b36'; g.font = '64px "Do Hyeon"'; g.fillText('버텨라! 구조물 실험실', 60, 100); g.font = '600 26px Pretendard'; g.fillStyle = '#4d606d'; g.fillText(new Date().toLocaleDateString('ko-KR') + '   이름', 60, 150); g.fillRect(292, 154, 260, 2); g.fillText(`소장의 기록 ${notes()}/17   먹힌 횟수 ${store.dead}번`, 640, 150);
    const list = ROUNDS.flatMap(r => r.ids).map(i => [B[i], store.best[i]]).filter(o => o[1]); const star = (x, y, on) => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? 6 : 14; g.lineTo(x + q * Math.cos(a), y + q * Math.sin(a)); } g.fillStyle = on ? '#f5a800' : '#d7e0e3'; g.fill(); };
    const rows = 11; list.forEach(([b, s], i) => { const x = 60 + Math.floor(i / rows) * 650, y = 225 + (i % rows) * 50; g.fillStyle = '#1d2b36'; g.font = '34px "Do Hyeon"'; g.fillText(b.name, x, y); g.font = '600 26px Pretendard'; g.fillText(s.held + '개', x + 380, y); [0, 1, 2].forEach(k => star(x + 480 + k * 34, y - 11, k < s.stars)); });
    let y = 830; g.font = '600 26px Pretendard'; Object.entries(store.why).filter(o => o[1] && B[o[0]]).slice(0, 3).forEach(([i, t]) => { g.fillStyle = '#4d606d'; g.fillText(B[i].name, 60, y); g.fillStyle = '#1d2b36'; g.fillText(t, 380, y); y += 48; });
    c.toBlob(q => { const a = document.createElement('a'), u = URL.createObjectURL(q); a.download = 'structure-lab.png'; a.href = u; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); toast('기록을 저장했어요'); }, 'image/png');
  }

  /* ───────── 수업 모드 ───────── */
  const CLS = CHAPTERS.map((c, i) => ({ ...c, i })).filter(c => c.lessons.length);
  function classHome() {
    screen(`<div class="scr pickpage"><div class="bar">${icon('back', '뒤로')}<h2>수업 모드</h2></div><div class="tiles c4">${CLS.map(c => tile('go', c.i, c.lessons[c.lessons.length - 1], c.name)).join('')}${tile('leaf', 0, 'x-tunnel', '핵심 카드')}</div></div>`,
      { back: teach, leaf: () => leaves(0), go: i => classList(+i) }, { flat: true, lv: 0.45 });
  }
  function classList(i) {
    const c = CHAPTERS[i]; if (c.lessons.length === 1) return lesson(c.lessons[0], classHome);
    screen(`<div class="scr pickpage"><div class="bar">${icon('back', '뒤로')}<h2>${c.name}</h2></div><div class="tiles c${Math.min(3, c.lessons.length)}">${c.lessons.map(id => tile('go', id, id, nameOf(id))).join('')}</div>${c.lessons.length > 1 ? '<button class="btn main cmp" data-a="cmp">모양 비교</button>' : ''}</div>`,
      { back: classHome, cmp: () => compare(i), go: id => lesson(id, () => classList(i)) }, { flat: true, lv: 0.45 });
  }
  /* 같은 갈래의 구조물을 나란히 놓고 모양이 어떻게 다른지 봐요 */
  function compare(i) {
    const c = CHAPTERS[i], l = c.lessons; screen(`<div class="scr pickpage"><div class="bar">${icon('back', '뒤로')}<h2>무엇이 다를까요?</h2></div><div class="cmpr c${l.length > 4 ? 3 : l.length}">${l.map(id => `<button data-a="see"><img src="${img(id)}" alt=""><b>${esc(nameOf(id))}</b><p>${esc(B[id].idea)}</p></button>`).join('')}</div></div>`, { back: () => classList(i), see: (v, b) => { b.classList.toggle('on'); } }, { flat: true, lv: 0.3 });
  }
  /* 중학교 건설 기술의 핵심 내용을 한 장씩 */
  function leaves(k) {
    const n = STORY.leaf.length, go = d => leaves((k + d + n) % n); screen(`<div class="scr pickpage leaves"><div class="bar">${icon('back', '뒤로')}<h2>핵심 카드 ${k + 1}/${n}</h2></div><div class="pg leaf">${leafBody(k)}</div><div class="row"><button class="btn" data-a="prev">이전</button><button class="btn main" data-a="next">다음</button></div></div>`, { back: classHome, prev: () => go(-1), next: () => go(1) }, { flat: true, lv: 0.3, keys: { ArrowRight: () => go(1), ' ': () => go(1), PageDown: () => go(1), ArrowLeft: () => go(-1), PageUp: () => go(-1) } });
  }
  function lesson(id, back) {
    const b = B[id], steps = b.say.flatMap(([ids, t]) => ids.map(s => [s, t])); let k = 0;
    const draw = () => {
      const st = steps[k];
      screen(`<div class="scr"><div class="tl">${icon('back', '나가기')}</div><div class="ask">${esc(nameOf(id))}</div><div class="say">${esc(st[1])}</div><div class="foot">${icon('undo', '하나 빼기')}<button class="btn main" data-a="next">쌓기</button></div></div>`,
        { back, next: go, undo }, { shift: 0.85, edit: true, tapOnly: true, lv: 0.35, keys: { ' ': go, Enter: go, ArrowRight: go, PageDown: go, ArrowLeft: undo, PageUp: undo } });
      cbs.tap = go; view.clearHint(); view.showHint(st[0], b.good[st[0]]);
    };
    const go = () => { if (k >= steps.length) return; const [s] = steps[k]; view.clearHint(); chain = k; view.put(s, b.good[s], 'fly'); k++; if (k < steps.length) { const same = steps[k][1] === steps[k - 1][1]; if (same) { view.showHint(steps[k][0], b.good[steps[k][0]]); } else draw(); } else setTimeout(() => lessonTest(id, back, false), 620); };
    const undo = () => { if (!k) return; k--; view.take(steps[k][0]); draw(); };
    view.lamp(1); view.dark = null; view.load(b); view.zoom = 1.22; if (view.beast) { view.stand(0.35); view.beast.goal = 0.35; } draw();
  }
  function lessonTest(id, back, weak) {
    const b = B[id], pl = weak ? b.alt : b.good, r = C.judge(b, pl); let n = 0, busy = false, over = false, path = false;
    if (weak || view.bodies || Object.keys(view.placed).length !== Object.keys(pl).length || view.loads.length) view.load(b, pl); view.lamp(1); view.zoom = b.ch === 2 ? 1.4 : 1.22; view.safe = true; if (view.beast) view.stand(1);
    const root = screen(`<div class="scr test two"><div class="names3"></div><div class="tl">${icon('back', '나가기')}</div><div class="count"><b>0</b><small>개</small></div><div class="say">${esc(weak ? b.altName + '. 얼마나 버틸까요?' : b.idea)}</div>
      <div class="foot"><button class="btn on" data-a="tag">이름표</button><button class="btn" data-a="path">${b.id === 'ondol' ? '공기 길' : '힘의 길'}</button><button class="btn main" data-a="up">공격 받기</button><button class="btn" data-a="alt">${weak ? '처음 구조로' : esc(b.altName)}</button></div></div>`,
    { back, up: () => add(), alt: () => lessonTest(id, back, !weak), tag: (v, q) => { q.classList.toggle('on', root.querySelector('.names3').classList.toggle('off') === false); }, path: () => { path = !path; view.showPaths(path && !view.bodies); legend(); } }, { shift: 0.8, lv: 0.35, keys: { ' ': () => add(), Enter: () => add(), ArrowRight: () => add(), PageDown: () => add() } });
    const e = epoch, say = root.querySelector('.say'), base = say.textContent, legend = () => { const q = view.kinds(); if (path) say.innerHTML = `<div class="legend">${q.includes('push') ? '<span>누르는 힘</span>' : ''}${q.includes('pull') ? `<span class="pull">${b.id === 'ondol' ? '더운 공기' : '당기는 힘'}</span>` : ''}</div>`; else say.textContent = base; };
    view.startTest(r); labels(root.querySelector('.names3'), b, pl);
    async function add() {
      if (busy) return; if (over) return lessonTest(id, back, weak); busy = true; const i = n; n++; await view.hurl(i, true); if (!alive(e)) return; SFX.rock();
      if (n > r.held) { root.querySelector('.names3').remove(); view.frame = null; view.showPaths(false); path = false; view.stress(1); SFX.creak(); await view.wait(420); if (!alive(e)) return; SFX.crash(); say.textContent = (r.held ? r.held + '개까지 버텼어요. ' : '하나도 버티지 못했어요. ') + r.why; view.roar(); await view.collapse(); if (!alive(e)) return; over = true; busy = false; root.querySelector('[data-a=up]').textContent = '다시 하기'; root.querySelector('[data-a=path]').disabled = true; return; }
      const c = root.querySelector('.count'); c.querySelector('b').textContent = n; c.classList.remove('hit'); void c.offsetWidth; c.classList.add('hit'); view.stress(n / Math.max(1, r.held + 0.4)); if (n / (r.held + 0.4) >= 0.7) SFX.creak(); busy = false;
    }
  }

  /* ───────── 실시간 대결: 선생님 ───────── */
  let net = null, room = null, timer = null;
  function leaveNet() { clearInterval(timer); timer = null; if (net) { try { net.dispose ? net.dispose() : net.close(); } catch (_) {} } net = null; room = null; }
  const link = code => { const u = new URL(location.href.split('?')[0].split('#')[0]); if (params.has('demo')) u.searchParams.set('demo', ''); if (params.has('peerhost')) u.searchParams.set('peerhost', params.get('peerhost')); u.searchParams.set('room', code); return u.href; };
  const HK = 'structure-lab-host', keepHost = () => { try { sessionStorage.setItem(HK, JSON.stringify({ code: room.code, n: room.n, mins: room.mins, at: Date.now(), players: [...room.players.values()].map(p => ({ uid: p.uid, name: p.name, total: p.total })) })); } catch (_) {} };
  const order = f => [...room.players.values()].sort((a, b) => f(b) - f(a) || (a.at || 9e15) - (b.at || 9e15));
  const tell = (p, m) => { if (p.k && net) net.send(p.k, m); }, tellAll = m => net && net.broadcast(m);

  async function host() {
    let old = null; try { old = JSON.parse(sessionStorage.getItem(HK) || 'null'); if (old && Date.now() - old.at > 7200e3) old = null; } catch (_) {}
    screen('<div class="scr join"><div class="wait"><h2>방을 여는 중</h2></div></div>', {}, { flat: true }); const e = epoch;
    if (!NET.available()) return failHost();
    for (let i = 0; i < 9; i++) { const c = old && i < 5 ? old.code : String(1000 + Math.floor(Math.random() * 9000)), h = NET.host(); if (old && i && i < 5) await new Promise(q => setTimeout(q, 2000)); try { await h.open(c); if (!alive(e)) { h.close(); return; } net = h; room = { code: c, players: new Map(), state: 'lobby', mins: 5, n: 0 }; break; } catch (_) {} if (!alive(e)) return; }
    if (!net) return failHost();
    if (old && old.code === room.code) { room.n = old.n || 0; room.mins = old.mins || 5; } if (old && old.code === room.code) old.players.forEach(p => room.players.set(p.uid, { ...p, k: null, pts: 0 }));
    net.onMessage(onHost); net.onLeave(k => { const p = [...room.players.values()].find(q => q.k === k); if (p) { p.k = null; refresh(); } }); keepHost(); lobby();
  }
  function failHost() { screen('<div class="scr join"><div class="wait"><h2>방을 열지 못했어요</h2><p>인터넷 연결을 확인해 주세요.</p><button class="btn main" data-a="re">다시 열기</button><button class="btn" data-a="back">뒤로</button></div></div>', { re: () => host(), back: teach }, { flat: true }); }
  function onHost(k, m) {
    if (!room || !m || typeof m !== 'object') return; const by = () => [...room.players.values()].find(p => p.k === k);
    if (m.k === 'hi') {
      const uid = String(m.uid || '').slice(0, 24), raw = String(m.name || '').replace(/\s+/g, ' ').trim().slice(0, 8); if (!uid || !raw) return; let p = room.players.get(uid);
      if (!p) { if (room.players.size >= 40) { net.send(k, { k: 'full' }); return; } const used = new Set([...room.players.values()].map(q => q.name)); let name = raw, i = 2; while (used.has(name)) name = raw.slice(0, 6) + i++; p = { uid, name, total: 0, pts: 0 }; room.players.set(uid, p); }
      if (p.k && p.k !== k) net.drop(p.k); p.k = k; tell(p, { k: 'ok', name: p.name }); if (room.state === 'live') tell(p, startMsg()); keepHost(); refresh(); return;
    }
    const p = by(); if (!p) return;
    if (m.k === 'try' && room.state === 'live' && m.round === room.n) {
      const b = B[room.build]; if (!C.valid(b, m.placed)) return; const r = C.judge(b, m.placed, String(m.guess || '')); p.tries = (p.tries || 0) + 1;
      if (!p.done || r.pts > p.pts) { p.pts = r.pts; p.held = r.held; p.placed = m.placed; p.ok = r.ok; p.at = Date.now(); } p.done = true; ranks(); refresh();
    }
  }
  const ranks = () => order(p => p.done ? p.pts : -1).forEach((p, i) => { p.rank = i + 1; if (p.done) tell(p, { k: 'rank', rank: p.rank, n: room.players.size, pts: p.pts }); });
  const startMsg = go => ({ k: 'start', go: !!go, build: room.build, round: room.n, ms: Math.max(0, room.ends - Date.now()) });
  const refresh = () => { if (room && room.draw) room.draw(); };

  function lobby() {
    room.state = 'lobby'; clearInterval(timer); let qr = ''; try { const q = qrcode(0, 'M'); q.addData(link(room.code)); q.make(); qr = q.createDataURL(8, 0); } catch (_) {}
    const root = screen(`<div class="scr lobby"><div class="tl">${icon('back', '방 닫기')}</div><div class="tr"></div><div class="qr"><img src="${qr}" alt="참가 QR"></div><div><div class="code">${room.code}</div><div class="names"></div><button class="btn main" data-a="pick">판 고르기</button></div></div>`,
      { back: () => { room.draw = null; try { sessionStorage.removeItem(HK); } catch (_) {} tellAll({ k: 'bye' }); const n = net; net = null; room = null; setTimeout(() => n && n.close(), 300); teach(); }, pick: hostPick, kick: uid => { const p = room.players.get(uid); if (!p) return; if (p.k) { tell(p, { k: 'kick' }); net.drop(p.k); } room.players.delete(uid); keepHost(); refresh(); } }, { flat: true });
    room.draw = () => { const l = [...room.players.values()].filter(p => p.k); root.querySelector('.names').innerHTML = l.map(p => `<button data-a="kick" data-v="${esc(p.uid)}" title="누르면 내보내요">${esc(p.name)}</button>`).join(''); const b = root.querySelector('[data-a=pick]'); b.disabled = !l.length; b.textContent = l.length ? l.length + '명과 시작하기' : '학생을 기다려요'; }; refresh();
  }
  function hostPick() {
    room.draw = null; room.state = 'lobby';
    const show = () => screen(`<div class="scr pickpage"><div class="bar">${icon('back', '뒤로')}<h2>무엇으로 겨룰까요?</h2><div class="seg">${[3, 5, 7].map(m => `<button data-a="min" data-v="${m}" class="${m === room.mins ? 'on' : ''}">${m}분</button>`).join('')}</div></div><div class="tiles">${ROUNDS.map(r => tile('go', r.i, r.ids[0], r.name)).join('')}</div></div>`,
      { back: lobby, min: m => { room.mins = +m; show(); }, go: i => { const r = ROUNDS[i]; r.ids.length > 1 ? variants(r, startRound, hostPick) : startRound(r.ids[0]); } }, { flat: true }); show();
  }
  function startRound(id) {
    Object.assign(room, { build: id, state: 'live', n: room.n + 1, ends: Date.now() + room.mins * 60000 + 3000 }); room.players.forEach(p => Object.assign(p, { pts: 0, held: 0, done: false, ok: false, placed: null, at: 0, tries: 0 })); keepHost(); tellAll(startMsg(true)); live(true);
  }
  /* 점수판. 순위가 바뀌면 줄이 움직여요 */
  function board(root, score, label) {
    const box = root.querySelector('.rows'), els = new Map();
    return () => {
      const l = order(score), n = l.length, W = box.clientWidth, H = box.clientHeight, cols = n <= 10 || W < 700 ? 1 : n <= 20 ? 2 : 3, rows = Math.max(8, Math.ceil(n / cols)), gap = 6, h = Math.min(74, H / rows - gap), w = (W - (cols - 1) * 14) / cols, top = Math.max(1, ...l.map(score));
      els.forEach((e, u) => { if (!room.players.has(u)) { e.remove(); els.delete(u); } });
      l.forEach((p, i) => { let e = els.get(p.uid); if (!e) { e = document.createElement('div'); e.innerHTML = '<em></em><b></b><span class="bar2"><u></u></span><s></s>'; box.appendChild(e); els.set(p.uid, e); }
        const v = score(p), on = v >= 0; e.className = 'rk' + (i === 0 && on ? ' t1' : '') + (p.k ? '' : ' off') + (on ? '' : ' none'); e.style.cssText = `width:${w}px;height:${h}px;font-size:${Math.max(12, Math.min(26, h * 0.42))}px;transform:translate(${Math.floor(i / rows) * (w + 14)}px,${(i % rows) * (h + gap)}px)`;
        e.children[0].textContent = on ? i + 1 : ''; e.children[1].textContent = p.name; e.children[2].firstChild.style.width = Math.max(0, v) / top * 100 + '%'; e.children[3].textContent = on ? v : label; if (label) { e.classList.toggle('safe', !!p.ok); e.classList.toggle('dead', !!p.done && !p.ok); } });
    };
  }
  const mmss = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  function live(first) {
    const root = screen(`<div class="scr board"><div class="bar"><h2>${esc(B[room.build].name)}</h2><span class="clock"></span><button class="btn" data-a="stop" style="font-size:1em">끝내기</button></div><div class="rows"></div></div>`, { stop: finish }, { flat: true, mus: 'battle' }); if (first) count3(root, true);
    const paint = board(root, p => p.done ? p.pts : -1, '쌓는 중'); let lead = null; room.draw = () => { paint(); const l = order(p => p.done ? p.pts : -1)[0]; if (l && l.done && l.uid !== lead) { lead = l.uid; SFX.star(2); banner(l.name, '1위!', 'lead', 1500); } }; refresh(); const c = root.querySelector('.clock');
    const t = () => { if (!room) return; const ms = room.ends - Date.now(); c.textContent = mmss(Math.min(ms, room.mins * 60000)); c.classList.toggle('hot', ms < 30000); MUS.fast(ms < 30000); const s = Math.ceil(ms / 1000); if (s <= 5 && s > 0 && s !== last) { last = s; SFX.tick(); } if (ms <= 0) finish(); }; let last = 0; clearInterval(timer); timer = setInterval(t, 250); t();
  }
  async function finish() {
    if (!room || room.state !== 'live') return; clearInterval(timer); room.state = 'end'; room.draw = null; const l = order(p => p.done ? p.pts : -1);
    l.forEach((p, i) => { p.total += p.done ? p.pts : 0; tell(p, { k: 'end', rank: p.done ? i + 1 : 0, n: l.length, pts: p.done ? p.pts : 0, ok: !!p.ok }); }); keepHost();
    const b = B[room.build], w = l.find(p => p.done && p.placed), top = l.filter(p => p.done).slice(0, 3); view.lamp(1); view.load(b, w ? w.placed : {}); view.zoom = 1.3; view.safe = true; const safe = l.filter(p => p.ok).length;
    const root = screen(`<div class="scr"><div class="tl"></div><div class="ask">${w ? `${l.length}명 가운데 ${safe}명 탈출` : '모두 먹혔다'}</div><div class="podium">${top.map((p, i) => `<div style="animation-delay:${1000 + (top.length - 1 - i) * 550}ms"><span>${i + 1}</span>${esc(p.name)}<small>${p.pts}</small></div>`).join('')}</div>${w ? '<div class="count" style="top:auto;bottom:1.5em"><b>0</b><small>개</small></div>' : ''}
      <div class="foot"><button class="btn" data-a="all">전체 순위</button><button class="btn main" data-a="next">다음 판</button></div></div>`, { all: totals, next: hostPick }, { shift: 0.55, side: 0.16 }); const e = epoch; if (!w) { SFX.roar(); view.roar(); return; }
    SFX.drum(); const r = C.judge(b, w.placed); await view.wait(1000 + top.length * 550); if (!alive(e)) return; SFX.win(); confetti(70); view.act('cheer'); await view.wait(1500); if (!alive(e)) return; view.startTest(r); SFX.roar(); await view.charge(); if (!alive(e)) return;
    for (let i = 0; i <= r.held; i++) { if (!alive(e)) return; await view.hurl(i, true); if (!alive(e)) return; SFX.rock(); if (i < r.held) { root.querySelector('.count b').textContent = i + 1; view.stress((i + 1) / (r.held + 0.4)); await view.wait(90); } }
    view.stress(1); await view.wait(400); if (alive(e)) { SFX.crash(); view.collapse(); }
  }
  function totals() {
    const root = screen(`<div class="scr board"><div class="bar"><h2>전체 순위</h2><button class="btn main" data-a="next" style="font-size:1em">다음 판</button><button class="btn" data-a="lob" style="font-size:1em">QR 보기</button></div><div class="rows"></div></div>`, { next: hostPick, lob: lobby }, { flat: true }); room.draw = board(root, p => p.total, ''); refresh();
  }

  /* ───────── 실시간 대결: 학생 ───────── */
  let me = null;
  function join(msg) {
    leaveNet(); me = null; let nm = '', code = params.get('room') || ''; try { nm = sessionStorage.getItem('structure-lab-name') || ''; } catch (_) {}
    const root = screen(`<div class="scr join"><div class="tl">${icon('back', '뒤로')}</div><form><h2>${esc(msg || '대결 참가')}</h2><input name="c" inputmode="numeric" pattern="[0-9]{4}" maxlength="4" placeholder="방 번호" aria-label="방 번호" value="${esc(code.slice(0, 4))}" autocomplete="off" required><input name="n" maxlength="8" placeholder="이름" aria-label="이름" value="${esc(nm)}" autocomplete="off" required><button class="btn main">들어가기</button></form></div>`, { back: () => { history.replaceState(null, '', location.pathname + (params.has('demo') ? '?demo' : '')); params.delete('room'); home(); } }, { flat: true });
    const f = root.querySelector('form'); f.addEventListener('submit', ev => { ev.preventDefault(); SFX.unlock(); const n = f.n.value.trim(); if (!n) return; try { sessionStorage.setItem('structure-lab-name', n); } catch (_) {} enter(f.c.value, n); }); (code ? f.n : f.c).focus();
  }
  const myId = () => { let u = null; try { u = sessionStorage.getItem('structure-lab-uid'); if (!u) { u = Math.random().toString(36).slice(2) + Date.now().toString(36); sessionStorage.setItem('structure-lab-uid', u); } } catch (_) {} return u || Math.random().toString(36).slice(2); };
  const wait = (t, s) => screen(`<div class="scr join"><div class="wait"><h2>${esc(t)}</h2>${s ? `<p>${esc(s)}</p>` : ''}</div></div>`, {}, { flat: true });
  async function enter(code, name) {
    wait('들어가는 중'); const c = NET.client(); net = c; me = { code, name, uid: myId(), offset: 0, state: 'lobby', lock: false }; const mine = me;
    const hello = () => c.send({ k: 'hi', uid: mine.uid, name: mine.name }); c.onMessage(m => { if (me === mine) onStudent(m); });
    c.onClose(async () => { for (let i = 0; i < 40 && me === mine && net === c; i++) { if (i === 1) toast('다시 연결하는 중이에요'); try { await c.connect(code); if (me !== mine) return; hello(); return; } catch (_) { await new Promise(r => setTimeout(r, 2500)); } } if (me === mine) join('연결이 끊겼어요'); });
    try { await c.connect(code); if (me !== mine) return; hello(); } catch (e) { if (me === mine) join(e === 'noroom' ? '방을 찾지 못했어요' : '연결하지 못했어요'); }
  }
  function tickStudent() { const c = document.getElementById('clk'); if (!me || !c) return; const ms = me.ends - Date.now(); if (view.enabled) view.approach(1 - ms / me.span); c.textContent = mmss(ms); c.classList.toggle('hot', ms < 30000); }
  function onStudent(m) {
    if (!m) return; const bye = t => { leaveNet(); me = null; join(t); };
    if (m.k === 'ok') { me.name = m.name; if (me.state === 'lobby') wait(m.name, '선생님 화면을 보세요'); }
    else if (m.k === 'full') bye('방이 가득 찼어요'); else if (m.k === 'kick') bye('방에서 나왔어요'); else if (m.k === 'bye') bye('대결이 끝났어요');
    else if (m.k === 'start') {
      if (!B[m.build]) return; const go = m.go && me.round !== m.round; me.ends = Date.now() + m.ms; clearInterval(timer); timer = setInterval(tickStudent, 250); if (me.round === m.round && me.state === 'live') return tickStudent(); me.state = 'live'; me.round = m.round; me.rank = 0; me.shown = false; me.span = Math.max(60000, m.ms);
      const run = () => play(m.build, { clock: true, no: m.round, score: true, tick: tickStudent, begin(r, placed) { me.shown = false; me.rank = 0; net && net.send({ k: 'try', round: me.round, placed, guess: r.guess }); }, done() { if (me) { me.shown = true; if (me.rank) toast(`지금 ${me.rank}등`); } return {}; } }); go ? sprint(m.build, m.round, run) : run();
    } else if (m.k === 'rank') { const ch = m.rank !== me.rank; me.rank = m.rank; if (me.shown && ch) toast(`지금 ${m.rank}등`); }
    else if (m.k === 'end') { clearInterval(timer); me.state = 'lobby'; const e = epoch, tell = () => wait(m.ok ? `${m.rank}등으로 탈출` : '괴물에게 먹혔다', m.rank ? (m.ok ? '' : `${m.rank}등 · `) + `${m.pts}점` : '다음 판에 다시 도전해요'); shut(false); if (m.ok) { SFX.end(); return tell(); } shut(true); SFX.bite(); setTimeout(() => { shut(false); if (alive(e)) tell(); }, 800); }
  }

  window.APP = { home, solo, rounds, journal, explore, arrive, sprint, leaves, compare, get walk() { return walk; }, get eye() { return eye; }, ending, story, get store() { return store; }, lesson, play, get view() { return view; }, get room() { return room; }, get me() { return me; } };
  const e0 = epoch, boot = () => { setTimeout(WORLD.rest, 2500); if (e0 !== epoch) return; if (params.get('room')) join(); else home(); };
  Promise.race([Promise.all([WORLD.ready, WORLD.load('stone')]).catch(() => {}), new Promise(r => setTimeout(r, 15000))]).then(boot);
})();
