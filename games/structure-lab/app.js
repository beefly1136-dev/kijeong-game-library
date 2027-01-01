/* 화면 흐름: 탈출하기, 수업 모드 */
(function () {
  'use strict';
  const C = CORE, { B, ROUNDS, CHAPTERS, PIECES } = C, ui = document.getElementById('ui'), KEY = 'structure-lab-v2';
  const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const I = { back: '<path d="M15 5l-7 7 7 7"/>', undo: '<path d="M9 7L4 12l5 5M4 12h10a5 5 0 010 10"/>', sound: '<path d="M4 9v6h4l5 4V5L8 9zM17 9a4 4 0 010 6"/>', mute: '<path d="M4 9v6h4l5 4V5L8 9zM17 9l5 6M22 9l-5 6"/>', nomus: '<path d="M9 18V6l10-2v11"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.500" cy="15" r="2.5"/><path d="M4 4l16 17"/>', save: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>', lock: '<path d="M7 11V8a5 5 0 0110 0v3M5.500 11h13v9h-13z"/>', full: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>', small: '<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/>' };
  const icon = (n, label, act) => `<button class="icon" data-a="${act || n}" aria-label="${label}"><svg viewBox="0 0 24 24">${I[n]}</svg></button>`;
  const stars = n => `<span class="stars" aria-label="별 ${n}개">${[0, 1, 2].map(i => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>`;
  const img = id => `assets/${id}.webp`;
  let store = { best: {}, why: {}, town: {}, open: {}, fail: {}, got: {}, dead: 0, soft: 0, area: 0, stage: 0 }; try { store = Object.assign(store, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (_) {}
  const save = () => { if (admin) return; try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (_) {} };

  Object.entries(store.town).forEach(([i, o]) => { if (!B[o.id] || !C.valid(B[o.id], o.placed)) delete store.town[i]; }); if (!STORY.areas[store.area] || !(store.stage < STORY.areas[store.area].rounds.length)) store.area = store.stage = 0;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  let admin = null, eye = null, chaseT = null, chain = 0, view = null, acts = {}, keys = null, epoch = 0;
  const cbs = { place() {}, remove() {}, tap() {}, miss() {}, land() { SFX.put(chain); }, thud() { SFX.thud(); }, step() { SFX.foot(); }, hero() { SFX.hop(); }, stomp(u) { SFX.step(0.25 + 0.75 * u); } };
  try { view = new View(document.getElementById('gl'), Object.fromEntries(Object.keys(cbs).map(k => [k, (...a) => cbs[k](...a)]))); }
  catch (e) { ui.innerHTML = '<div class="scr join"><div class="wait"><h2>3D 화면을 열 수 없어요</h2><p>크롬이나 웨일 최신 버전에서 다시 열어 주세요.</p></div></div>'; return; }

  /* 화면 바꾸기 */
  function screen(html, a, o) {
    epoch++; o = o || {}; if (walk && (walk.active || walk.title)) walk.stop(); if (eye) { eye.stop(); eye = null; } document.body.classList.toggle('flat', !!o.flat); view.paused = !!o.flat; view.auto = !!o.auto; view.shift = o.shift === undefined ? 0 : o.shift; view.fit = 1; view.side = o.side || 0; view.tapOnly = !!o.tapOnly; view.enabled = !!o.edit; if (view.armed) view.arm(null); if (view.held) view.drop();
    Object.assign(cbs, { place() {}, remove() {}, tap() {}, miss() {} }); keys = o.keys || null; acts = a || {}; ui.innerHTML = html; view.frame = null;
    MUS.play(o.mus || 'main'); clearInterval(chaseT); MUS.level(o.lv === undefined ? 1 : o.lv);
    const root = ui.firstElementChild, t = root.querySelector('.tr') || root.querySelector('.bar') || (root.querySelector('.tl') ? root.appendChild(Object.assign(document.createElement('div'), { className: 'tr' })) : null); if (t) { if (admin && !root.classList.contains('adm')) { const b = document.createElement('button'); b.className = 'chip on'; b.textContent = '관리자'; b.onclick = () => { SFX.pick(); adminPanel(); }; t.insertBefore(b, t.firstChild); } tools(root, t); }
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
  const shut = (on, slow) => { jaws.className = on ? slow ? 'on slow' : 'on' : ''; };
  /* 덜 무섭게에서는 갑자기 지르는 소리 대신 낮게 그르렁거려요 */
  const howl = (v, p) => { if (store.soft) SFX.growl(0.45 * (v || 1), p); else SFX.roar(v, p); }, sting = v => { if (!store.soft) SFX.sting(v); };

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
    shut(false); view.soft = !!store.soft; view.lamp(0); view.dark = 'stone'; view.load(B.arch, B.arch.good); view.pitch = 0.03; view.yaw = 0.3; view.zoom = 1.16; Object.values(view.env).forEach(g => { if (g.userData.frame) g.visible = false; });
    const root = screen(`<div class="scr home"><h1 aria-label="DEAD BUILDING"><em>DEAD</em><span>BUILDING</span></h1><div class="tr"><button class="chip" data-a="soft">${store.soft ? '덜 무섭게 켜짐' : '덜 무섭게'}</button></div>
      <div class="row"><button class="btn main go" data-a="solo">${going() ? '이어서 도망치기' : '게임 시작'}</button>${going() ? '<button class="btn again" data-a="again">처음부터</button>' : ''}<button class="btn" data-a="cls">수업 모드</button></div>${begun() ? '<button class="btn sub" data-a="map">구역과 기록</button>' : ''}</div>`,
    { map: () => rounds(), solo: () => wipe(() => begun() || store.stage || store.here ? explore(store.area, store.stage) : store.pro ? arrive(0, 0) : opening()),
      again: () => ask('처음부터 다시 할까요? 지금까지 모은 기록과 별이 지워져요', [['처음부터', () => { anew(); wipe(opening); }], ['취소', null]]), cls: classHome, soft: (v, b) => { store.soft = store.soft ? 0 : 1; save(); view.soft = !!store.soft; b.textContent = store.soft ? '덜 무섭게 켜짐' : '덜 무섭게'; b.classList.toggle('on', !!store.soft); if (walk && walk.title) walk.poster(calm || store.soft); toast(store.soft ? '괴물이 느려지고 놀라는 장면이 줄어요' : '원래대로 무서워요'); } }, { shift: 0.42 });
    root.querySelector('[data-a=soft]').classList.toggle('on', !!store.soft); const e = epoch, w = walker(); root.classList.add('dim');
    w.build({ theme: 'lab', seed: 7, short: true, i: 0, key: 'home', stages: [{ id: 'beam', free: true }] }, { has: () => true, soft: 1 }).then(() => { if (alive(e)) w.poster(calm || store.soft); }).catch(() => {}).then(() => root.classList.remove('dim'));
    const lurk = () => { if (!alive(e)) return; if (!document.hidden) { SFX.growl(); } setTimeout(lurk, 15000); }; setTimeout(lurk, 5200);
  }
  /* ───────── 구역 고르기 ───────── */
  const tile = (a, v, id, name, extra) => `<button class="tile" data-a="${a}" data-v="${v}"><img src="${img(id)}" alt="" loading="lazy"><b>${esc(name)}${extra || ''}</b></button>`;
  const AR = STORY.areas, cleared = i => !!store.town[i], doneIn = i => AR[i].rounds.filter(cleared).length, openArea = i => i === 0 || doneIn(i - 1) === AR[i - 1].rounds.length || (store.area || 0) >= i || !!store.open[i];
  function rounds() {
    const go = i => { i = +i; const f = () => { const k = AR[i].rounds.findIndex(r => !cleared(r)); store.here = 0; wipe(() => arrive(i, Math.max(0, k))); }; if (openArea(i)) return f(); SFX.no(); ask('앞 구역을 지나면 열려요', [['그래도 열기', () => { store.open[i] = 1; f(); }], ['닫기', null]]); };
    screen(`<div class="scr pickpage"><div class="bar">${icon('back', '뒤로')}<h2>어디로 갈까요?</h2><button class="chip" data-a="notes">모은 기록</button></div><div class="tiles a6">${AR.map((a, i) => `<button class="tile ${openArea(i) ? '' : 'shutd'}" data-a="go" data-v="${i}"><img src="${img(a.pic)}" alt=""><b>${esc(a.name)}</b><span class="prog">${a.rounds.map(r => `<i class="${cleared(r) ? 'on' : ''}"></i>`).join('')}</span></button>`).join('')}</div></div>`, { back: home, notes: () => journal(), go }, { flat: true });
  }

  /* ───────── 모은 기록: 소장의 쪽지, 안내지, 설계도 ───────── */
  const leafBody = i => { const [t, s, pics] = STORY.leaf[i], l = s.split('/'); return `<h2 class="stamp">${esc(t)}</h2><div class="pics">${pics.map(p => `<span class="photo"><img src="${img(p)}" alt=""></span>`).join('')}</div>${l.length > 1 ? `<ol class="steps">${l.map(x => `<li>${esc(x)}</li>`).join('')}</ol>` : `<p>${esc(s)}</p>`}`; };
  const blues = {}, blueOf = id => blues[id] || (blues[id] = View.blue(B[id])), blueBody = id => { const q = blueOf(id); return `<figure class="blue"><img src="${q.url}" alt="">${q.tags.map(t => `<span style="left:${(t.x * 100).toFixed(1)}%;top:${(t.y * 100).toFixed(1)}%">${esc(t.label)}</span>`).join('')}<em>하나도 빼지 마라</em></figure><h2>${esc(nameOf(id))}</h2><p>${esc(B[id].idea)}</p>`; };
  const nameOf = id => B[id].name.replace('단순교와 ', '');
  function journal(tab) {
    tab = tab || 'N'; PAPER.dress(store.soft); const has = i => store.got[tab + i], none = '<li class="none">아직 찾지 못했다</li>';
    const body = tab === 'N' ? `<ol>${STORY.note.map((t, i) => has(i) ? `<li>${esc(t)}</li>` : none).join('')}</ol>` : `<div class="cards">${ROUNDS.map(r => { const n = tab === 'L' ? STORY.leaf[r.i][0] : r.name; if (tab === 'P' && r.i === 16) return ''; return `<button class="lcard ${tab === 'P' ? 'bp' : 'lf'} ${has(r.i) ? '' : 'none'}" data-a="see" data-v="${r.i}" ${has(r.i) ? '' : 'disabled'}><img src="${img(tab === 'L' ? STORY.leaf[r.i][2][0] : r.ids[0])}" alt=""><b>${has(r.i) ? esc(n) : '?'}</b></button>`; }).join('')}</div>`;
    const root = screen(`<div class="scr pickpage notes"><div class="bar">${icon('back', '뒤로')}<div class="seg">${[['N', '소장의 기록'], ['L', '안내지'], ['P', '설계도']].map(([k, n]) => `<button data-a="tab" data-v="${k}" class="${k === tab ? 'on' : ''}">${n}</button>`).join('')}</div>${Object.keys(store.best).length ? icon('save', '기록 저장', 'rec') : ''}</div>${body}</div>`, { back: () => rounds(), rec: saveRecord, tab: k => journal(k), see: i => sheet(root, tab === 'L' ? leafBody(+i) : ROUNDS[i].ids.map(blueBody).join(''), tab === 'L' ? 'leaf' : 'plan' + (ROUNDS[i].ids.length > 1 ? ' duo' : '')) }, { flat: true });
  }
  /* 종이 한 장 펼쳐 보기 */
  function sheet(root, html, cls, then) {
    PAPER.dress(store.soft); const d = document.createElement('div'); d.className = 'sheet ' + (cls || ''); d.innerHTML = `<div class="pg">${html}</div>`; const x = document.createElement('button'); x.className = 'btn main'; x.textContent = '닫기'; d.firstChild.appendChild(x); root.appendChild(d); SFX.page(); const old = keys; let gone = false, t0 = performance.now();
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
    /* 모은 기록은 남지만, 길에 들어설 때마다 다시 찾아야 해요 */ const opt = { has: () => false, stage: si, soft, at: o.at || (store.here ? 'site' : '') };
    await new Promise(r => setTimeout(r, 30)); if (!alive(e)) return; if (still) { w.o = opt; w.enter(si, true); } else { try { await w.build(areaCfg(ai), opt); } catch (err) { if (!alive(e)) return; hold.innerHTML = '<div class="wait"><h2>불러오지 못했어요</h2><button class="btn main" data-a="re">다시 시도</button></div>'; acts = { re: () => explore(ai, si, { ...o, fresh: true }) }; return; } if (!alive(e)) return; }
    const ri = () => a.rounds[w.stage]; if (store.here && !w.sites[si].done) { const t = store.town[ri()]; if (t) { w.raise(si, t.id, t.placed); w.peace = true; } else store.here = 0; }
    if (admin && !admin.beast) w.peace = true;
    roam(w, {
      goal: () => { const r = ri(), last = w.stage === a.rounds.length - 1; return w.sites[w.stage].done ? last ? '문을 여세요' : '열린 길로 나가세요' : { note: '쪽지를 찾으세요', leaf: '안내지를 찾으세요', plan: '설계도를 찾으세요' }[w.want] || (w.seen ? '길을 뚫으세요' : '출구로 가세요'); },
      ready: () => !!admin || ri() === 16 || !!store.got['P' + ri()], back: () => wipe(home), start: !store.here && !o.at,
      note: f => { store.got[f.key] = 1; save(); const k = f.key[0], i = +f.key.slice(1); return [k === 'P' ? ROUNDS[i].ids.map(blueBody).join('') : k === 'L' ? leafBody(i) : `<p>${esc(STORY.note[i])}</p>`, { P: 'plan' + (ROUNDS[i].ids.length > 1 ? ' duo' : ''), L: 'leaf', N: 'memo' }[k]]; },
      stage: i => { store.stage = i; store.here = 0; save(); if (admin && !admin.beast) w.peace = true; }, build: () => { const r = ROUNDS[ri()]; r.ids.length > 1 ? variants(r, id => wipe(() => solo(id, r.i)), () => explore(ai, w.stage, { at: 'site' })) : wipe(() => solo(r.ids[0], r.i)); },
      gate: root => lockBox(root, a.lock, () => { SFX.door(); wipe(() => arrive(ai + 1, 0)); }), eaten: () => { store.dead++; save(); gameOver(() => explore(ai, w.stage)); }
    });
  }
  /* 걸어 다니는 화면. 규칙은 q에 담아 받아요 */
  function roam(w, q) {
    const root = screen(`<div class="scr fp"><div class="slats"></div><div class="dread"></div><div class="tl">${q.back ? icon('back', '나가기') : ''}</div><div class="ask goal"></div><div class="tr"></div><i class="dot"></i><p class="cap"></p><div class="stam"><i></i></div><button class="use" data-a="use"></button>${coarse ? '<div class="stick"><i></i></div><button class="run" data-a="run">뛰기</button>' : ''}</div>`,
      { back: q.back, use: () => w.use(), run: () => runSet(!w.runBtn) }, { mus: 'amb', fp: true }), e = epoch, $ = s => root.querySelector(s), useB = $('.use'), runB = $('.run'), goalE = $('.goal'), stam = $('.stam i'), dread = $('.dread'), stick = $('.stick');
    /* 한 손가락으로 막대를 누른 채 다른 손가락으로 누르면 click이 오지 않는 휴대폰이 있어서, 닿는 순간 바로 받아요 */
    [[useB, () => w.use()], [runB, () => runSet(!w.runBtn)]].forEach(([b, f]) => { if (!b) return; let t0 = -1e9; b.addEventListener('pointerdown', ev => { if (ev.pointerType === 'mouse') return; ev.preventDefault(); t0 = performance.now(); f(); }); b.addEventListener('click', ev => { if (performance.now() - t0 < 900) { ev.stopPropagation(); ev.preventDefault(); } }); });
    const runSet = v => { w.runBtn = v; if (runB) runB.classList.toggle('on', v); };
    let capT = 0, beat = 0, br = 0, lastS = 1, lastD = 0; w.runBtn = false; w.seen = false;
    const goal = () => { const t = q.goal(), k = /^(쪽지|안내지|설계도)를/.exec(t); if (goalE.textContent !== t) { goalE.innerHTML = (k ? `<i class="pp ${{ 쪽지: 'n', 안내지: 'l', 설계도: 'p' }[k[1]]}"></i>` : '') + esc(t); goalE.classList.remove('new'); void goalE.offsetWidth; goalE.classList.add('new'); } };
    const say = (t, ms) => { const c = $('.cap'); c.textContent = t; c.classList.toggle('sys', ms > 6000); c.classList.remove('on'); void c.offsetWidth; c.classList.add('on'); clearTimeout(capT); capT = setTimeout(() => c.classList.remove('on'), ms || 4200); };
    /* 자막은 꼭 필요한 때만. 규칙을 알려 주는 말은 기기마다 처음 한 번만 하고, 잇달아 나오지 않게 해요. 나머지는 소리와 화면으로 알려요 */
    let tipT = -1e9; const tip = (k, t, now) => { const o = store.tip || (store.tip = {}), n = performance.now(); if (o[k] || (!now && n - tipT < 15000)) return; o[k] = 1; tipT = n; save(); say(t); }, quiet = t => { if (!SFX.vol() && w.room) say(t, 2600); };
    const hold = on => { w.frozen = on; if (on && document.pointerLockElement) document.exitPointerLock(); };
    const LB = { plan: '설계도 줍기', note: '쪽지 줍기', leaf: '안내지 줍기', hide: '숨기', out: '나가기', gate: '문 열기', door: '문 열기' };
    w.start({
      near(f) { if (!alive(e)) return; if (f && f.kind === 'site' && !w.seen) { w.seen = true; goal(); } const t = !f ? '' : f.kind === 'site' ? q.ready() ? '쌓기' : '막힌 길' : LB[f.kind]; useB.innerHTML = t ? (coarse ? '' : '<kbd>E</kbd>') + t : ''; useB.classList.toggle('on', !!t); },
      use(f) {
        if (!alive(e) || w.frozen) return; if (f.kind === 'site') { if (!q.ready()) { SFX.no(); return say('설계도가 있어야 쌓을 수 있다.'); } return q.build(); } if (f.kind === 'gate') { hold(true); return q.gate(root); }
        w.take(f); SFX.pick(); const [h, c] = q.note(f); hold(true); let tm = 0; const sh = sheet(root, h, c, () => { clearTimeout(tm); hold(false); goal(); }); tm = setTimeout(() => { if (alive(e) && sh.isConnected) { SFX.growl(0.5); sh.click(); tip('idle', '멈추면 잡힌다. 움직여!', 1); } }, 45000);
      },
      place(t, out) { if (!alive(e)) return; let c = root.querySelector('.place'); if (!c) { c = document.createElement('div'); c.className = 'place'; root.appendChild(c); } c.textContent = t; c.classList.remove('on'); void c.offsetWidth; c.classList.add('on'); if (out && SFX.gust) SFX.gust(); },
      omen(end) { if (!alive(e)) return; if (end) { SFX.buzz(); SFX.whisper(0); } else { SFX.breath(0.7); } },
      wake() { SFX.growl(0.6); }, idle(hid) { if (!alive(e)) return; SFX.growl(0.55); hid ? tip('found', '들켰다. 어서 나가!', 1) : tip('idle', '멈추면 잡힌다. 움직여!', 1); }, chase(on) { if (!alive(e)) return; if (on) { sting(); howl(1, 0); root.classList.add('hunt'); MUS.play('test'); MUS.level(1); MUS.tense(1); if (!store.hid) tip('chase', '뛰어! 문을 지나거나 장롱에 숨어.', 1); } else { root.classList.remove('hunt'); MUS.play('amb'); SFX.growl(0.5); } },
      /* 문: 등 뒤에서 닫히고(slam), 괴물이 두드리다(bang) 부숴요(burst) */
      door(k, d, pan, x) {
        if (!alive(e)) return; const v = Math.max(0.18, 1 - d / 26); if (k === 'slam') { SFX.door(); SFX.thud(); if (!w.peace) tip('slam', '문이 닫혔다. 이 방에서 찾아야 한다.'); }
        else if (k === 'bang') { SFX.bang(v, pan); if (x > 0.72 && w.crack !== w.stage + '_' + (w.room && w.room.k)) { w.crack = w.stage + '_' + (w.room && w.room.k); SFX.growl(0.8, pan); } }
        else if (k === 'burst') { SFX.bang(1.25 * v, pan); SFX.crash(); if (!store.soft) SFX.sting(0.8 * v); setTimeout(() => alive(e) && SFX.roar(v, pan), 260); quiet('들어왔다. 도망쳐!'); }
        else if (k === 'hush') { MUS.level(0.35); setTimeout(() => alive(e) && MUS.level(1), 5200); }
        else if (k === 'plank') { SFX.bang(v, pan); SFX.creak(); if (x === 1) SFX.growl(0.8, pan); }
        else if (k === 'smash') { SFX.bang(1.25 * v, pan); SFX.crash(); if (!store.soft) SFX.sting(0.9 * v); setTimeout(() => alive(e) && SFX.roar(v, pan), 220); quiet('창문으로 들어왔다. 도망쳐!'); }
        else if (k === 'bars') { SFX.bang(Math.min(1.2, v * 1.2), pan); SFX.metal(pan); if (x === 1) { SFX.growl(1, pan); if (!store.soft) SFX.sting(0.5); } }
        else if (k === 'lock') { SFX.latch(); say(`문이 잠겼다. 이 방 어딘가에 ${{ note: '쪽지가', leaf: '안내지가', plan: '설계도가' }[x]} 있다.`); }
        else if (k === 'pull') { SFX.latch(); SFX.creak(); useB.classList.add('pull'); }
        else if (k === 'open') { SFX.door(); goal(); }
      },
      open(p) { useB.classList.toggle('pull', p >= 0); if (p >= 0) { useB.style.setProperty('--p', p); if (useB.dataset.p !== 'y') { useB.dataset.p = 'y'; useB.textContent = '여는 중'; } } else if (useB.dataset.p) { delete useB.dataset.p; useB.innerHTML = (coarse ? '' : '<kbd>E</kbd>') + '문 열기'; } },
      stage(i) { SFX.door(); w.peace = false; q.stage && q.stage(i); root.classList.remove('hunt'); goal(); }, foot(run) { SFX.walk(run); }, stomp(d, p) { const v = Math.pow(Math.max(0, 1 - d / 26), 1.6); if (v > 0.03) SFX.stomp(v, p * 0.8); },
      scare(k) { if (k === 'dark') { SFX.buzz(); setTimeout(() => { SFX.breath(1.2); SFX.growl(0.5, 0.7); }, 1500); } else if (k === 'whisper') SFX.whisper(Math.random() < 0.5 ? -0.9 : 0.9); else if (k === 'metal') { SFX.metal(-0.6); setTimeout(() => SFX.growl(0.35, 0.6), 1500); } },
      /* 장롱 앞에 와서 들여다볼 때(0)와 돌아설 때(1) */
      peek(i) { if (!alive(e)) return; if (i) { SFX.growl(0.35); setTimeout(() => alive(e) && MUS.level(1), 2500); } else { MUS.level(0.15); SFX.growl(0.9); setTimeout(() => alive(e) && w.hid && SFX.breath(1), 1300); } },
      hide(on) { root.classList.toggle('hid', on); SFX.latch(); if (on && !store.hid) { store.hid = 1; save(); } },
      stick(x, y, dx, dy) { if (!stick) return; stick.classList.toggle('on', x !== null); if (x === null) { stick.style.transform = stick.firstChild.style.transform = ''; return; } stick.style.transform = `translate(${x}px,${y}px)`; stick.firstChild.style.transform = `translate(${dx}px,${dy}px)`; },
      hud(o) { if (o.tired && o.runBtn) runSet(false); const now = performance.now(), d = o.mdist(), hot = o.state !== 'off', k = hot ? Math.max(0, Math.min(1, 1 - d / (o.state === 'chase' ? 15 : 11))) : 0; if (Math.abs(o.stam - lastS) > 0.02 || (o.stam === 1 && lastS !== 1)) { lastS = o.stam; stam.style.transform = `scaleX(${lastS})`; stam.parentNode.classList.toggle('on', lastS < 0.99); stam.parentNode.classList.toggle('low', !!o.tired); } if (Math.abs(k - lastD) > 0.03) { lastD = k; dread.style.opacity = k * 0.7; } if (k > 0.25 && now - beat > 1150 - 650 * k) { beat = now; SFX.beat(); } if ((o.stam < 0.45 || (o.hid && hot)) && now - br > 1700) { br = now; SFX.breath(o.stam < 0.45 ? 1 : 0.6); } },
      caught(c, slow) { root.classList.remove('hid', 'hunt'); root.classList.add('eaten'); MUS.level(0.3); if (slow) SFX.growl(0.5); else { sting(); howl(1.1); } setTimeout(() => { if (alive(e)) { shut(true, slow); SFX.bite(slow ? 0.5 : 1); } }, c.bite * 1000); setTimeout(() => { if (alive(e)) q.eaten(); }, c.end * 1000); }
    });
    goal(); if (q.start) { if (!store[coarse ? 'howtoM' : 'howto']) { store[coarse ? 'howtoM' : 'howto'] = 1; save(); w.wake = coarse ? 15 : 12; say(coarse ? '왼쪽 막대를 앞으로 밀면 길을 따라 걸어요. 오른쪽을 밀면 둘러봐요.' : 'W A S D로 걷고, 마우스로 둘러봐요. Shift를 누르면 뛰어요.', 7500); } } return root;
  }
  function gameOver(then) { const over = screen('<div class="scr over"><h1>게임 오버</h1><p>괴물에게 먹혔다</p></div>', {}, { flat: true, lv: 0.4 }), e = epoch; SFX.sad(); shut(false); let gone = false; const go = () => { if (gone || !alive(e)) return; gone = true; then(); }; setTimeout(() => { over.addEventListener('click', go); keys = { Enter: go, ' ': go }; }, 500); setTimeout(go, 2600); }
  /* 모양 자물쇠: 설명에 맞는 모양을 골라야 문이 열려요 */
  function lockBox(root, list, open) {
    let k = 0; const d = document.createElement('div'); d.className = 'sheet lockb'; root.appendChild(d); const draw = () => { const [t, l] = list[k], o = l.map((v, i) => [v, i]).sort(() => Math.random() - 0.5); d.innerHTML = `<div class="pg"><div class="lamps">${list.map((x, i) => `<i class="${i < k ? 'on' : ''}"></i>`).join('')}</div><h2>${esc(t)}</h2><div class="opts">${o.map(([v, i]) => `<button data-i="${i}"><img src="${img(v)}" alt="${esc(B[v] ? nameOf(v) : '모형')}"></button>`).join('')}</div></div>`; }; draw();
    d.onclick = ev => { const b = ev.target.closest('[data-i]'); if (!b || d.classList.contains('wait')) return; d.classList.add('wait'); if (b.dataset.i === '0') { b.classList.add('ok'); SFX.latch(); SFX.star(k); k++; setTimeout(() => { d.classList.remove('wait'); if (k < list.length) draw(); else open(); }, 750); } else { b.classList.add('bad'); SFX.buzz(); howl(0.6); d.classList.add('err'); setTimeout(() => { d.classList.remove('wait', 'err'); b.classList.remove('bad'); }, 1300); } };
  }
  /* 막힌 길 앞에서 쌓기 */
  function solo(id, ri, keep, show) {
    const ai = AR.findIndex(a => a.rounds.includes(ri)), si = AR[ai].rounds.indexOf(ri); let ok = false;
    const ctx = { no: ri + 1, chase: !admin || admin.beast, fails: () => store.fail[ri] || 0, back: () => wipe(() => explore(ai, si, { at: 'site' })), done(res, placed) {
      const o = store.best[id] || { stars: 0, held: 0 }, had = !!store.best[id], out = { rec: had && res.ok && res.held > o.held }; ok = res.ok;
      if (res.ok) { store.town[ri] = { id, placed: { ...placed } }; store.here = 1; } else { store.dead++; store.fail[ri] = (store.fail[ri] || 0) + 1; }
      store.best[id] = { stars: Math.max(res.stars, o.stars), held: Math.max(res.held, o.held) }; save(); return out; },
    next: () => { if (ok && ri === 16) { store.here = 0; save(); return ending(); } wipe(() => explore(ai, si, ok ? { built: 1, at: 'site' } : { at: 'site' })); }, nextName: '지나가기' };
    /* 완성 보기: 바르게 쌓은 모습으로 괴물의 공격부터 보여 줘요 */
    if (!show) return play(id, ctx, keep); view.lamp(0); view.dark = themeOf(id); view.load(B[id], B[id].good); test(id, ctx, { ...B[id].good });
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
    const root = screen(`<div class="scr"><div class="tl">${ctx.back ? icon('back', '나가기') : ''}${ctx.chase ? '<span class="pill far">괴물까지 <b></b>m</span>' : ''}</div><div class="ask">${esc(b.ask)}</div><div class="danger"></div><div class="tr"></div>
      <div class="tray"><div class="parts">${b.tray.map(([t]) => `<div class="part tap" role="button" tabindex="0" data-t="${t}" aria-label="${PIECES[t]}"><img src="${thumbs[t]}" alt="" draggable="false"><span>${PIECES[t]}</span><i></i></div>`).join('')}</div>
      <div class="side">${icon('undo', '되돌리기')}<button class="btn main" data-a="test">버티기</button></div></div></div>`,
    { back: ctx.back, undo: () => { for (let i = order.length - 1; i >= 0; i--) if (view.placed[order[i]] && C.canRemove(b, view.placed, order[i])) { view.take(order[i]); order.splice(i, 1); break; } sync(); },
      test: () => { if (!C.isReady(b, view.placed)) { SFX.no(); return toast(b.mainMsg); } predict(id, ctx, { ...view.placed }); } }, { edit: true, shift: 0.5, mus: 'battle' }); MUS.tense(0);
    /* 부재 상자에 구조물이 가리지 않게 낮은 화면에서는 조금 물러나요 */
    const fit = () => { if (root.isConnected) { const h = innerHeight || 1; view.fit = Math.max(1, Math.min(1.45, 0.77 / Math.max(0.3, root.querySelector('.tray').getBoundingClientRect().top / h - 0.11))); } }; const near = () => { if (!root.isConnected) return; fit(); const h = innerHeight; if (coarse || innerWidth < h) view.snug(root.querySelector('.ask').getBoundingClientRect().bottom, root.querySelector('.tray').getBoundingClientRect().top); }; near(); view.onSize = near;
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
          if (drag) { mark(null); const r = p.parentElement.getBoundingClientRect(); if (ev.type === 'pointercancel' || (ev.clientY > r.top + (touch && view.held && view.held.slot ? view.touchLift : 0) && ev.clientX > r.left && ev.clientX < r.right)) { view.drop(); } else view.release(); }
          else if (view.armed === t) stop(); else { stop(); SFX.pick(); view.arm(t); mark(t); } };
        addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up);
      });
      p.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); const s = view.openSlots(t)[0]; if (s && left(t) > 0) { view.put(s.id, t, 'drop'); cbs.place(s.id); } } });
    });
    sync(); let hand = null; const hideHand = () => { if (hand) { hand.remove(); hand = null; store.seen = 1; save(); } };
    const begin = () => { if (!alive(e)) return; if (!store.seen && !order.length && !ctx.peek) handHint(root, parts.find(p => view.openSlots(p.dataset.t).length), h => { hand = h; }); if (ctx.peek) { ctx.peek = false; Object.keys(b.good || {}).filter(s => !view.placed[s]).forEach(s => view.showHint(s, b.good[s])); toast('설계도를 외우세요'); setTimeout(() => { if (alive(e)) { view.clearHint(); chase && chase.go(); } }, 3600); return; } chase && chase.go(); };
    begin(); if (ctx.chase && !keep) { view.roar(); howl(0.8); }
  }
  /* 쫓기는 시계. 남은 시간이 괴물과의 거리예요. 잘못 놓으면 소리를 듣고 더 빨리 와요 */
  function hunt(root, id, ctx) {
    APP.run = ctx; const b = B[id], e = epoch, need = b.good ? Object.keys(b.good).length : 12, far = root.querySelector('.far'), num = far.querySelector('b'), dg = root.querySelector('.danger');
    if (!ctx.full) { ctx.full = Math.round((60 + 8 * need) * (1 + 0.2 * Math.min(3, ctx.fails ? ctx.fails() : 0)) * (coarse ? 1.25 : 1)) * 1000; ctx.left = ctx.full; }
    let last = 0, beat = 0, act = 0, lazy = false, half = ctx.left < ctx.full / 2, on = false; const draw = () => { const k = ctx.left / ctx.full; num.textContent = Math.max(1, Math.ceil(ctx.left / 1000 * 0.5)); far.classList.toggle('hot', lazy || k < 0.3); dg.style.opacity = k < 0.3 ? (0.3 - k) * 2.6 : 0; view.approach(1 - k); MUS.tense(1 - k); };
    if (view.beast) { view.stand(Math.floor((1 - ctx.left / ctx.full) * 9) / 9 * 0.94); } draw();
    const tick = () => { if (!alive(e)) return clearInterval(chaseT); const now = performance.now(), dt = Math.min(1000, now - last); last = now; if (document.hidden || document.querySelector('.askbox')) { act = now; return; } const z = now - act > 18000; if (z && !lazy) { SFX.growl(0.6); toast('멈추면 더 빨리 와요'); } if (z !== lazy) { lazy = z; far.classList.toggle('hot', z); } ctx.left -= z ? dt * 6 : dt; const k = ctx.left / ctx.full; if (!half && k < 0.5) { half = true; view.roar(); howl(0.9); } if (k < 0.3 && now - beat > 620 + 1500 * k) { beat = now; SFX.beat(); } draw(); if (ctx.left <= 0) { clearInterval(chaseT); caught(id, ctx, { ...view.placed }, { held: 0, ok: false, stars: 0, weak: [], used: 0, why: '녀석이 먼저 도착했어요.', late: true }); } };
    return { go() { if (on || !alive(e)) return; on = true; last = act = performance.now(); ['pointerdown', 'pointerup', 'keydown'].forEach(t => root.addEventListener(t, () => { act = performance.now(); }, true)); const po = view.cv; po.addEventListener('pointerdown', function f() { if (!alive(e)) return po.removeEventListener('pointerdown', f); act = performance.now(); }); clearInterval(chaseT); chaseT = setInterval(tick, 200); }, noise() { if (!on) return; ctx.left = Math.max(1500, ctx.left - 3000); far.classList.remove('hit'); void far.offsetWidth; far.classList.add('hit'); SFX.growl(0.5); draw(); } };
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
    screen(`<div class="scr"><div class="tl">${icon('back', '쌓기로')}</div><div class="ask">${esc(b.q)}</div><div class="tr"></div></div>`, { back: () => play(id, ctx, placed) }, { shift: 0.1, edit: true, tapOnly: true, mus: 'battle' });
    let done = false; if (ctx.chase) { const e = epoch; setTimeout(() => { if (!alive(e) || done) return; done = true; SFX.growl(0.6); toast('녀석이 왔다'); setTimeout(() => { if (alive(e)) test(id, ctx, placed); }, 1200); }, 25000); }
    cbs.tap = sid => { if (!sid || done) return; done = true; const e = epoch, ok = b.key(sid, placed[sid]), all = Object.keys(placed).filter(i => b.key(i, placed[i])); if (ok) { SFX.star(0); toast('맞았어요'); } else { SFX.no(); toast(all.length ? '노란 곳이에요' : '이 구조에는 없어요'); } view.tint(ok ? [sid] : all, '#ffb400', 0.6); setTimeout(() => { if (alive(e)) { view.tint(null); test(id, ctx, placed, sid); } }, ok ? 650 : 1500); };
  }

  /* 괴물이 돌덩이를 던져요. 목표만큼 버티면 도망치고, 못 버티면 먹혀요 */
  async function test(id, ctx, placed, guess) {
    const b = B[id], r = C.judge(b, placed, guess); let n = 0, calmN = 0, hit = false, over = false;
    const root = screen(`<div class="scr test"><div class="danger"></div><div class="tl"></div><div class="count"><b>0</b><small>/ ${b.goal}</small></div><div class="gauge"><i></i></div><div class="tr"></div><div class="foot"><button class="btn main" data-a="up">숨 참기</button></div></div>`, { up: () => tap() }, { shift: 0.16, tapOnly: true, mus: 'test', keys: { ' ': () => tap(), Enter: () => tap() } });
    const e = epoch, foot = root.querySelector('.foot'), danger = root.querySelector('.danger'), c = root.querySelector('.count'); cbs.tap = () => tap(); view.zoom = Math.max(view.zoom, 1.1);
    /* 돌이 닿는 순간에 맞춰 누르면 침착함이 올라요. 틀려도 불리하지 않아요 */
    function tap() { if (over || hit || !view.landAt) return; const d = performance.now() - view.landAt; if (Math.abs(d) < 190) { hit = true; calmN++; store.calm = 1; SFX.perfect(calmN); const q = view.project(view.hero.position.clone().add(new THREE.Vector3(0, 1.9, 0))); pop('침착해!', q.x, q.y, 'gold'); } }
    view.startTest(r); view.takeCover(); howl(); view.charge(); if (view.beast) setTimeout(() => alive(e) && view.quake(500), 900); await view.wait(1500); if (!alive(e)) return; if (!store.calm) toast('돌이 닿는 순간에 누르세요');
    const total = r.held + 1;
    while (n < total) {
      const k = n, fast = n >= b.goal, end = k === r.held; if (r.ok && end && n >= b.goal) break; hit = false; await view.hurl(k, fast); if (!alive(e)) return; n++; SFX.rock(); view.quake(fast ? 160 : 260);
      if (end) { over = true; foot.remove(); danger.style.opacity = 1; view.stress(1); SFX.creak(); view.act('fear'); await view.wait(420); if (!alive(e)) return; SFX.crash(); view.collapse(); await view.wait(1500); if (!alive(e)) return; return caught(id, ctx, placed, r); }
      const f = r.ok ? Math.min(0.68, 0.68 * n / b.goal) : n / (r.held + 0.4); c.querySelector('b').textContent = n; c.classList.remove('hit'); void c.offsetWidth; c.classList.add('hit'); root.querySelector('.gauge i').style.width = Math.min(1, n / b.goal) * 100 + '%'; view.stress(f); MUS.tense(f); danger.style.opacity = f < 0.7 ? 0 : (f - 0.5) * 1.5; if (f >= 0.7) SFX.creak();
      if (n < b.goal && b.set === 'river') view.dash(view.deck(n / b.goal), 420, 'fear', 1.2);
      if (n === b.goal) { foot.remove(); c.classList.add('ok'); root.querySelector('.gauge').classList.add('ok'); SFX.good(); banner('지금이야!', '', '', 1200); view.flee(); await view.wait(950); if (!alive(e)) return; }
      else await view.wait(fast ? 60 : 330); if (!alive(e)) return;
    }
    /* 제대로 쌓은 구조물은 무너지지 않아요. 괴물이 들이받고 튕겨 나가요 */
    over = true; danger.style.opacity = 0; view.stress(0); howl(); await view.ram(() => { SFX.rock(); SFX.metal(0); }); if (!alive(e)) return; banner('끄떡없다!', '', 'low', 1700); SFX.growl(0.5); await view.skulk(); if (alive(e)) result(id, ctx, placed, r, { calm: calmN >= Math.ceil(b.goal * 0.75) });
  }

  /* 먹힘 → 게임 오버 */
  async function caught(id, ctx, placed, r) {
    const root = screen('<div class="scr"><div class="tl"></div></div>', {}, { shift: 0.16, tapOnly: true, mus: 'test', lv: 0.5 }), e = epoch; if (r.late) { view.info = null; view.act('fear'); }
    const slow = !!store.soft || calm; if (slow) SFX.growl(0.6); else SFX.roar(); await view.bite(slow); if (!alive(e)) return; shut(true, slow); SFX.bite(slow ? 0.5 : 1); await new Promise(q => setTimeout(q, slow ? 1500 : 900)); if (!alive(e)) return;
    const over = screen('<div class="scr over"><h1>게임 오버</h1><p>괴물에게 먹혔다</p></div>', { }, { flat: true, lv: 0.4 }), e2 = epoch; SFX.sad(); shut(false); let gone = false; const go = () => { if (gone || !alive(e2)) return; gone = true; result(id, ctx, placed, r, {}); }; over.addEventListener('click', go); keys = { Enter: go, ' ': go }; setTimeout(go, 2300);
  }

  function result(id, ctx, placed, r, x) {
    const b = B[id], got = ctx.done && ctx.done(r, placed, x) || {}, fails = ctx.fails ? ctx.fails() : 0; shut(false); ctx.full = 0;
    view.load(b, placed); if (view.beast) { view.stage.remove(view.beast.g); view.beast = null; } Object.values(view.env).forEach(g => { if (g.userData.frame) g.visible = false; }); view.info = r; view.zoom = 1.22; const weak = r.weak.some(i => view.placed[i] && view.placed[i] !== 'roof'); if (!r.ok) view.tint(r.weak, '#ff2a10', 0.4); view.act(r.ok ? 'cheer' : 'dizzy');
    const real = r.ok && b.real, tags = [r.hit && '모양을 알아봤다', x.calm && '침착했다', got.rec && '신기록'].filter(Boolean), peek = !r.ok && ctx.chase && fails > 1 && b.good && Object.keys(b.good).length; view.strip();
    const root = screen(`<div class="scr">${weak && !r.ok ? '<div class="ask legend"><span class="weak">가장 약한 곳</span></div>' : ''}<div class="names3"></div><div class="tr"></div>
      <div class="res ${r.ok ? 'win' : 'lose'}"><div class="top">${r.ok ? '버텼다!' : '먹혔다'} ${r.ok ? stars(r.stars) : ''}</div>${tags.length ? `<div class="tags">${tags.map(t => `<span>${t}</span>`).join('')}</div>` : ''}<p>${esc(r.ok ? b.idea || '나만의 구조를 완성했어요' : r.style || r.why)}</p>${real ? `<p class="sm">${esc(real[0])} · ${esc(real[1])}</p>` : ''}
      ${b.free && r.ok ? `<input id="why" maxlength="60" placeholder="이 구조를 고른 까닭" value="${esc(store.why[id] || '')}">` : ''}
      <div class="row">${peek ? '<button class="btn" data-a="peek">설계도 보기</button>' : ''}<button class="btn ${r.ok ? '' : 'main'}" data-a="again">${r.ok ? '고쳐 쌓기' : '다시 도전'}</button>${ctx.next ? `<button class="btn ${r.ok ? 'main' : ''}" data-a="next">${r.ok ? ctx.nextName : '돌아가기'}</button>` : ''}</div></div></div>`,
    { again: () => play(id, ctx, placed), peek: () => { ctx.peek = true; play(id, ctx, {}); }, next: ctx.next }, { shift: 0.95, lv: r.ok ? 1 : 0.7 }); const e = epoch; if (r.ok) labels(root.querySelector('.names3'), b, placed);
    if (r.ok) { SFX.win(); confetti(46); [0, 1, 2].slice(0, r.stars).forEach(i => setTimeout(() => alive(e) && SFX.star(i), 500 + i * 170)); }
    const w = document.getElementById('why'); if (w) w.addEventListener('input', () => { store.why[id] = w.value; save(); });
  }

  /* 부재 이름표. 구조물을 돌려도 제자리를 따라다녀요 */
  function labels(box, b, placed) {
    const on = Object.fromEntries(Object.entries(placed).filter(([, t]) => !C.TEMP[t])), l = View.tagsOf(b, on), bb = new THREE.Box3(); box.innerHTML = '<svg>' + l.map(() => '<path/>').join('') + '</svg>' + l.map(t => `<span>${esc(t.label)}</span>`).join(''); View.bake(b, on).parts.forEach(([g]) => { g.computeBoundingBox(); bb.union(g.boundingBox); g.dispose(); });
    const el = [...box.querySelectorAll('span')], ln = [...box.querySelectorAll('path')], wd = el.map(e => e.offsetWidth), hh = (el[0] || {}).offsetHeight || 30, W = box.clientWidth, foot = [...box.parentNode.querySelectorAll('.res,.say')].map(e => { let t = 0; for (let q = e; q && q !== box.parentNode; q = q.offsetParent) t += q.offsetTop; return t; }).filter(t => t > innerHeight * 0.4), hi = Math.min(box.clientHeight - 8, ...foot) - 8;
    view.frame = () => { const f = v => view.project(v); View.callout(l.map((t, i) => ({ i, ...f(t.v.clone()), w: wd[i], h: hh })), View.area(bb, f), Math.min(64, hi * 0.12), hi, W, 18).forEach(q => { el[q.i].style.transform = `translate(-50%,-50%) translate(${q.xc.toFixed(1)}px,${q.yc.toFixed(1)}px)`; ln[q.i].setAttribute('d', `M${q.ex.toFixed(1)} ${q.ey.toFixed(1)}L${q.x.toFixed(1)} ${q.y.toFixed(1)}m-3.5 0a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0-7 0`); }); };
  }

  /* 기록 한 장 */
  async function saveRecord() {
    const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 1400; c.height = 1000; await document.fonts.ready; g.fillStyle = '#fffdf7'; g.fillRect(0, 0, 1400, 1000); g.fillStyle = '#1d2b36'; g.font = '64px "Do Hyeon"'; g.fillText('DEAD BUILDING', 60, 100); g.font = '600 26px Pretendard'; g.fillStyle = '#4d606d'; g.fillText(new Date().toLocaleDateString('ko-KR') + '   이름', 60, 150); g.fillRect(292, 154, 260, 2); g.fillText(`소장의 기록 ${notes()}/17   먹힌 횟수 ${store.dead}번`, 640, 150);
    const list = ROUNDS.flatMap(r => r.ids).map(i => [B[i], store.best[i]]).filter(o => o[1]); const star = (x, y, on) => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? 6 : 14; g.lineTo(x + q * Math.cos(a), y + q * Math.sin(a)); } g.fillStyle = on ? '#f5a800' : '#d7e0e3'; g.fill(); };
    const rows = 11; list.forEach(([b, s], i) => { const x = 60 + Math.floor(i / rows) * 650, y = 225 + (i % rows) * 50; g.fillStyle = '#1d2b36'; g.font = '34px "Do Hyeon"'; g.fillText(b.name, x, y); g.font = '600 26px Pretendard'; g.fillText(s.held + '개', x + 380, y); [0, 1, 2].forEach(k => star(x + 480 + k * 34, y - 11, k < s.stars)); });
    let y = 830; g.font = '600 26px Pretendard'; Object.entries(store.why).filter(o => o[1] && B[o[0]]).slice(0, 3).forEach(([i, t]) => { g.fillStyle = '#4d606d'; g.fillText(B[i].name, 60, y); g.fillStyle = '#1d2b36'; g.fillText(t, 380, y); y += 48; });
    c.toBlob(q => { const a = document.createElement('a'), u = URL.createObjectURL(q); a.download = 'structure-lab.png'; a.href = u; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); toast('기록을 저장했어요'); }, 'image/png');
  }

  /* ───────── 수업 모드 ───────── */
  const CLS = CHAPTERS.map((c, i) => ({ ...c, i })).filter(c => c.lessons.length);
  function classHome() {
    screen(`<div class="scr pickpage"><div class="bar">${icon('back', '뒤로')}<h2>수업 모드</h2></div><div class="tiles c4">${CLS.map(c => tile('go', c.i, c.lessons[c.lessons.length - 1], c.name)).join('')}${tile('leaf', 0, 'x-tunnel', '핵심 카드')}</div></div>`,
      { back: home, leaf: () => leaves(0), go: i => classList(+i) }, { flat: true, lv: 0.45 });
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
    PAPER.dress(store.soft); const n = STORY.leaf.length, go = d => leaves((k + d + n) % n); screen(`<div class="scr pickpage leaves"><div class="bar">${icon('back', '뒤로')}<h2>핵심 카드 ${k + 1}/${n}</h2></div><div class="pg leaf">${leafBody(k)}</div><div class="row"><button class="btn" data-a="prev">이전</button><button class="btn main" data-a="next">다음</button></div></div>`, { back: classHome, prev: () => go(-1), next: () => go(1) }, { flat: true, lv: 0.3, keys: { ArrowRight: () => go(1), ' ': () => go(1), PageDown: () => go(1), ArrowLeft: () => go(-1), PageUp: () => go(-1) } });
    /* 화면이 낮아도 글과 단추가 다 보이게 종이를 줄여요 */
    const s = document.querySelector('.leaves'), pg = s.querySelector('.pg'), row = s.querySelector('.row'), fit = () => { let f = 1; pg.style.fontSize = ''; while (row.getBoundingClientRect().bottom > innerHeight - 6 && f > 0.5) pg.style.fontSize = (f -= 0.04) + 'em'; }; fit(); document.fonts.ready.then(fit); new ResizeObserver(fit).observe(document.documentElement);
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
      if (n > r.held && r.ok && !weak) { over = true; const u = root.querySelector('[data-a=up]'); u.disabled = true; await view.ram(() => { SFX.rock(); SFX.metal(0); }); if (!alive(e)) return; say.textContent = '돌덩이 ' + r.held + '개를 버텼고, 들이받아도 끄떡없어요.'; await view.skulk(); if (!alive(e)) return; busy = false; u.disabled = false; u.textContent = '다시 하기'; return; }
      if (n > r.held) { root.querySelector('.names3').remove(); view.frame = null; view.showPaths(false); path = false; view.stress(1); SFX.creak(); await view.wait(420); if (!alive(e)) return; SFX.crash(); say.textContent = (r.held ? r.held + '개까지 버텼어요. ' : '하나도 버티지 못했어요. ') + r.why; view.roar(); await view.collapse(); if (!alive(e)) return; over = true; busy = false; root.querySelector('[data-a=up]').textContent = '다시 하기'; root.querySelector('[data-a=path]').disabled = true; return; }
      const c = root.querySelector('.count'); c.querySelector('b').textContent = n; c.classList.remove('hit'); void c.offsetWidth; c.classList.add('hit'); const f = r.ok && !weak ? 0.68 * n / Math.max(1, r.held) : n / (r.held + 0.4); view.stress(f); if (f >= 0.7) SFX.creak(); busy = false;
    }
  }

  /* ───────── 관리자 모드 ───────── Ctrl+Shift+A. 선생님이 어느 판이든 바로 열어 봐요. 학생 기록은 건드리지 않아요 */
  const seal = t => { let a = 0x9e3779b9, b = 0x85ebca6b; for (let n = 0; n < 4000; n++) for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i) + n; a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); a ^= b >>> 13; b ^= a >>> 16; } return (a >>> 0).toString(36) + (b >>> 0).toString(36); }, SEAL = 'rvwp3blb2fxw';
  function adminAsk() {
    if (ui.querySelector('.askbox')) return; if (document.pointerLockElement) document.exitPointerLock(); const w = walk && walk.active && !walk.frozen ? walk : null; if (w) { w.frozen = true; Object.keys(w.key).forEach(k => { w.key[k] = 0; }); }
    const d = document.createElement('div'); d.className = 'askbox'; d.innerHTML = '<form><h2>관리자 비밀번호</h2><input type="password" autocomplete="off" aria-label="관리자 비밀번호"><div class="row"><button type="button" class="btn">취소</button><button class="btn main">열기</button></div></form>'; const f = d.firstChild, i = f.querySelector('input'), off = () => { d.remove(); if (w) w.frozen = false; };
    f.onsubmit = e => { e.preventDefault(); if (seal(i.value) === SEAL) { SFX.good(); d.remove(); admin = { keep: JSON.stringify(store), beast: false }; adminPanel(); } else { SFX.no(); i.value = ''; i.placeholder = '비밀번호가 달라요'; i.focus(); } }; f.querySelector('button').onclick = off; d.onkeydown = e => { e.stopPropagation(); if (e.key === 'Escape') off(); }; ui.appendChild(d); i.focus();
  }
  function adminPanel() {
    shut(false); store = { ...JSON.parse(admin.keep), town: {}, got: {}, fail: {}, best: {}, here: 0, howto: 1, hid: 1, seen: 1 }; const at = v => { const [r, id] = v.split('|'), ai = AR.findIndex(a => a.rounds.includes(+r)); return { r: +r, id, ai, si: AR[ai].rounds.indexOf(+r) }; };
    screen(`<div class="scr pickpage adm"><div class="bar"><h2>관리자</h2><button class="chip ${admin.beast ? 'on' : ''}" data-a="beast">${admin.beast ? '괴물 켜짐' : '괴물 꺼짐'}</button><button class="chip" data-a="out">관리자 끝내기</button></div><div class="admin">${AR.map((a, i) => `<section><h3>${i + 1}구역 ${esc(a.name)}</h3><div>${a.rounds.map(r => ROUNDS[r].ids.map(id => `<article><img src="${img(id)}" alt=""><b>${r + 1}. ${esc(nameOf(id))}</b><p><button data-a="build" data-v="${r}|${id}">쌓기</button>${B[id].good && Object.keys(B[id].good).length ? `<button data-a="show" data-v="${r}|${id}">완성</button>` : ''}<button data-a="walk" data-v="${r}|${id}">맵</button></p></article>`).join('')).join('')}</div></section>`).join('')}</div></div>`, {
      beast: () => { admin.beast = !admin.beast; adminPanel(); }, out: () => { store = JSON.parse(admin.keep); admin = null; wipe(home); },
      build: v => { const q = at(v); store.area = q.ai; store.stage = q.si; wipe(() => solo(q.id, q.r)); }, walk: v => { const q = at(v); wipe(() => explore(q.ai, q.si, { fresh: true })); },
      show: v => { const q = at(v); store.area = q.ai; store.stage = q.si; wipe(() => solo(q.id, q.r, null, true)); } }, { flat: true });
  }
  addEventListener('keydown', e => { if (!(e.ctrlKey || e.metaKey) || !e.shiftKey || e.code !== 'KeyA') return; e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat) return; SFX.unlock(); admin ? adminPanel() : adminAsk(); }, true);

  window.APP = { home, solo, rounds, journal, explore, arrive, leaves, compare, get walk() { return walk; }, get eye() { return eye; }, ending, story, get store() { return store; }, lesson, play, get view() { return view; } };
  const e0 = epoch, boot = () => { setTimeout(WORLD.rest, 2500); if (e0 !== epoch) return; home(); };
  Promise.race([Promise.all([WORLD.ready, WORLD.load('stone')]).catch(() => {}), new Promise(r => setTimeout(r, 15000))]).then(boot);
})();
