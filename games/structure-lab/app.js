/* 화면 흐름: 혼자 탈출하기, 수업 모드, 실시간 대결 */
(function () {
  'use strict';
  const C = CORE, { B, ROUNDS, CHAPTERS, PIECES } = C, ui = document.getElementById('ui'), KEY = 'structure-lab-v1';
  const params = new URLSearchParams(location.search), esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const I = { back: '<path d="M15 5l-7 7 7 7"/>', undo: '<path d="M9 7L4 12l5 5M4 12h10a5 5 0 010 10"/>', sound: '<path d="M4 9v6h4l5 4V5L8 9zM17 9a4 4 0 010 6"/>', mute: '<path d="M4 9v6h4l5 4V5L8 9zM17 9l5 6M22 9l-5 6"/>', nomus: '<path d="M9 18V6l10-2v11"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.500" cy="15" r="2.5"/><path d="M4 4l16 17"/>', save: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>', lock: '<path d="M7 11V8a5 5 0 0110 0v3M5.500 11h13v9h-13z"/>', full: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>' };
  const icon = (n, label, act) => `<button class="icon" data-a="${act || n}" aria-label="${label}"><svg viewBox="0 0 24 24">${I[n]}</svg></button>`;
  const stars = n => `<span class="stars" aria-label="별 ${n}개">${[0, 1, 2].map(i => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>`;
  const img = id => `assets/${id}.webp`;
  let store = { best: {}, why: {}, town: {}, open: {}, fail: {}, dead: 0, soft: 0 }; try { store = Object.assign(store, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (_) {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (_) {} };

  /* 예전 판에서 쓰던 동전과 꾸미기 기록은 지우고, 깬 기록만 이어 써요 */
  ['coin', 'own', 'skin', 'hat', 'v2', 'drop'].forEach(k => delete store[k]); store.dead = +store.dead || 0;
  Object.entries(store.town).forEach(([i, o]) => { if (!B[o.id] || !C.valid(B[o.id], o.placed)) delete store.town[i]; });
  ROUNDS.forEach(r => { if (store.town[r.i]) return; const id = r.ids.find(i => (store.best[i] || {}).stars > 1 && B[i].good && C.isReady(B[i], B[i].good)); if (id) store.town[r.i] = { id, placed: B[id].good }; });
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  let chaseT = null, chain = 0, view = null, acts = {}, keys = null, epoch = 0;
  const cbs = { place() {}, remove() {}, tap() {}, miss() {}, land() { SFX.put(chain); }, thud() { SFX.thud(); }, step() { SFX.foot(); }, hero() { SFX.hop(); }, stomp(u) { SFX.step(0.25 + 0.75 * u); } };
  try { view = new View(document.getElementById('gl'), Object.fromEntries(Object.keys(cbs).map(k => [k, (...a) => cbs[k](...a)]))); }
  catch (e) { ui.innerHTML = '<div class="scr join"><div class="wait"><h2>3D 화면을 열 수 없어요</h2><p>크롬이나 웨일 최신 버전에서 다시 열어 주세요.</p></div></div>'; return; }

  /* 화면 바꾸기 */
  function screen(html, a, o) {
    epoch++; o = o || {}; document.body.classList.toggle('flat', !!o.flat); view.paused = !!o.flat; view.auto = !!o.auto; view.shift = o.shift === undefined ? 0 : o.shift; view.fit = 1; view.side = o.side || 0; view.tapOnly = !!o.tapOnly; view.enabled = !!o.edit; if (view.armed) view.arm(null); if (view.held) view.drop();
    Object.assign(cbs, { place() {}, remove() {}, tap() {}, miss() {} }); keys = o.keys || null; acts = a || {}; ui.innerHTML = html; view.frame = null;
    MUS.play(o.mus || 'main'); clearInterval(chaseT); MUS.fast(false); MUS.level(me ? 0 : o.lv === undefined ? 1 : o.lv); /* 대결 중인 학생 기기는 음악을 끄고, 선생님 화면에서만 나와요 */
    const root = ui.firstElementChild, t = root.querySelector('.tl') || root.querySelector('.bar') || root.querySelector('.tr'); if (t) { const b = document.createElement('button'); b.className = 'icon snd'; b.onclick = () => { SFX.toggle(); draw(); toast(['소리를 켰어요', '음악만 껐어요', '모두 껐어요'][SFX.mode()]); }; const draw = () => { b.innerHTML = `<svg viewBox="0 0 24 24">${I[['sound', 'nomus', 'mute'][SFX.mode()]]}</svg>`; b.setAttribute('aria-label', '소리 바꾸기'); }; draw(); t.appendChild(b); }
    return root;
  }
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
    o = o || {}; let k = -1, t0 = 0; const root = screen(`<div class="scr tale ${o.cls || ''}"><div class="tr"><button class="chip" data-a="skip">건너뛰기</button></div><p></p><i class="more"></i></div>`, { skip: () => end() }, { flat: !o.world, mus: o.mus || 'main', lv: o.lv, keys: { ' ': () => next(), Enter: () => next(), ArrowRight: () => next() } }), e = epoch, p = root.querySelector('p'); let gone = false;
    const end = () => { if (gone || !alive(e)) return; gone = true; then(); };
    const next = () => { if (gone || performance.now() - t0 < 350) return; t0 = performance.now(); k++; if (k >= lines.length) { if (o.last && !gone) { gone = true; return o.last(root, then); } return end(); } p.classList.remove('show'); void p.offsetWidth; p.textContent = lines[k]; p.classList.add('show'); SFX.page(); if (o.each) o.each(k); };
    root.addEventListener('click', ev => { if (!ev.target.closest('button')) { SFX.unlock(); next(); } }); next();
  }
  /* 어둠 속에서 눈을 뜨는 괴물 */
  function eyes(root, then) { const e = epoch; root.classList.add('eyes'); root.querySelector('p').textContent = ''; const d = document.createElement('div'); d.className = 'glare'; d.innerHTML = '<b></b><b></b>'; root.appendChild(d); setTimeout(() => { if (alive(e)) { SFX.roar(); if (!store.soft && !calm) root.classList.add('shakes'); } }, 650); setTimeout(() => { if (alive(e)) then(); }, 2300); }

  /* ───────── 첫 화면 ───────── */
  const FULL = () => { const d = document; d.fullscreenElement ? d.exitFullscreen() : d.documentElement.requestFullscreen && d.documentElement.requestFullscreen().catch(() => {}); };
  const notes = () => ROUNDS.filter(r => cleared(r.i)).length;
  function home() {
    leaveNet(); me = null; shut(false); view.soft = !!store.soft; view.lamp(0); view.load(B.arch, B.arch.good); view.pitch = 0.03; view.yaw = 0.3; view.zoom = 1.16; Object.values(view.env).forEach(g => { if (g.userData.frame) g.visible = false; });
    const root = screen(`<div class="scr home"><h1><em>버텨라!</em><span>구조물 실험실</span></h1><div class="tr"><button class="chip" data-a="soft">${store.soft ? '덜 무섭게 켜짐' : '덜 무섭게'}</button></div>
      <div class="row"><button class="btn" data-a="join">대결 참가</button><button class="btn main go" data-a="solo">${notes() ? '이어서 도망치기' : '게임 시작'}</button><button class="btn" data-a="teach">선생님</button></div></div>`,
    { solo: () => wipe(() => store.pro ? rounds() : story(STORY.start, () => { store.pro = 1; save(); wipe(() => rounds()); }, { last: eyes })), join: () => join(), teach, soft: (v, b) => { store.soft = store.soft ? 0 : 1; save(); view.soft = !!store.soft; b.textContent = store.soft ? '덜 무섭게 켜짐' : '덜 무섭게'; b.classList.toggle('on', !!store.soft); toast(store.soft ? '괴물이 느려지고 놀라는 장면이 줄어요' : '원래대로 무서워요'); } }, { shift: 0.42 });
    root.querySelector('[data-a=soft]').classList.toggle('on', !!store.soft); const e = epoch; if (view.beast) { view.beast.goal = 0.55; view.stand(0.4); view.beast.goal = 0.72; } view.dash(view.nook(), 1, 'hide', 0.35);
    const lurk = () => { if (!alive(e)) return; if (!document.hidden) { view.roar(); SFX.growl(); } setTimeout(lurk, 15000); }; setTimeout(lurk, 5200);
  }
  function teach() {
    screen(`<div class="scr pickpage"><div class="bar">${icon('back', '뒤로')}<h2>선생님</h2>${icon('full', '전체 화면')}</div><div class="tiles c2">
      <button class="tile" data-a="cls"><img src="${img('roman')}" alt=""><b>수업 모드</b></button><button class="tile" data-a="host"><img src="${img('truss')}" alt=""><b>실시간 대결</b></button></div></div>`,
    { back: home, full: FULL, cls: classHome, host: () => host() }, { flat: true, lv: 0.6 });
  }

  /* ───────── 탈출 지도 ───────── */
  const tile = (a, v, id, name, extra) => `<button class="tile" data-a="${a}" data-v="${v}"><img src="${img(id)}" alt="" loading="lazy"><b>${esc(name)}${extra || ''}</b></button>`;
  const bestOf = r => Math.max(0, ...r.ids.map(i => (store.best[i] || {}).stars || 0));
  const cleared = i => !!store.town[i], opened = i => i === 0 || cleared(i) || cleared(i - 1) || !!store.open[i] || (store.fail[i - 1] || 0) > 2, front = () => { const r = ROUNDS.find(q => !cleared(q.i)); return r ? r.i : 11; };
  async function rounds(o) {
    o = o || {}; const any = Object.keys(store.best).length, cur = front(), built = o.built, at = built !== undefined ? built : Math.min(11, store.at === undefined ? cur : store.at); shut(false); view.lamp(0);
    view.loadTown(ROUNDS.map(r => store.town[r.i] && { ...store.town[r.i], hold: built === r.i })); view.heroAt(at);
    const start = i => { store.at = i; save(); const r = ROUNDS[i]; r.ids.length > 1 ? variants(r) : wipe(() => solo(r.ids[0], i)); };
    const go = i => { i = +i; if (opened(i)) return start(i); SFX.no(); ask(`앞 구역에서 살아남으면 열려요`, [['그래도 열기', () => { store.open[i] = 1; start(i); }], ['닫기', null]]); };
    const root = screen(`<div class="scr map"><div class="tl">${icon('back', '뒤로')}</div><div class="tr">${any ? icon('save', '기록 저장', 'rec') : ''}<button class="chip" data-a="notes">소장의 기록 ${notes()}/12</button></div>
      ${ROUNDS.map(r => { const s = bestOf(r), op = opened(r.i); return `<button class="node ${op ? cleared(r.i) ? 'done' : 'open' : 'lock'} ${r.i === cur ? 'cur' : ''}" data-a="go" data-v="${r.i}" aria-label="${r.i + 1}구역 ${esc(r.name)}${op ? '' : ' 잠김'}"><i>${op ? r.i + 1 : `<svg viewBox="0 0 24 24">${I.lock}</svg>`}</i><b>${esc(r.name)}</b>${cleared(r.i) ? stars(s) : ''}</button>`; }).join('')}</div>`,
    { back: home, rec: saveRecord, notes: journal, go }, {}); const e = epoch, nodes = [...root.querySelectorAll('.node')];
    view.frame = () => nodes.forEach((n, i) => { const q = view.spot(i); n.style.transform = `translate(-50%,-30%) translate(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px)`; }); view.place(0); view.frame();
    cbs.tap = (sid, x, y) => { let b = -1, bd = Math.max(40, view.h * 0.1); for (let i = 0; i < 12; i++) { const q = view.mid(i), d = Math.hypot(q.x - x, q.y - y); if (d < bd) { bd = d; b = i; } } if (b >= 0) go(b); };
    if (built !== undefined) { nodes[built].classList.add('wait'); await view.wait(650); if (!alive(e)) return; const t = store.town[built]; view.raise(built, t.id, t.placed, true); SFX.rock(); nodes[built].classList.remove('wait'); nodes[built].classList.add('new'); await view.wait(1000); if (!alive(e)) return; }
    if (cur !== view.town.at && (built !== undefined || !cleared(cur)) && opened(cur)) { store.at = cur; save(); if (built !== undefined) SFX.growl(); await view.heroGo(cur); }
  }
  /* 살아남을 때마다 한 장씩 찾는 기록 */
  function journal() { screen(`<div class="scr pickpage notes"><div class="bar">${icon('back', '뒤로')}<h2>소장의 기록</h2></div><ol>${STORY.note.map((t, i) => `<li class="${cleared(i) ? '' : 'none'}">${cleared(i) ? esc(t) : '아직 찾지 못했다'}</li>`).join('')}</ol></div>`, { back: () => rounds() }, { flat: true }); }
  /* 짧은 물음 */
  function ask(t, l) { const d = document.createElement('div'); d.className = 'askbox'; d.innerHTML = `<div><h2>${esc(t)}</h2><div class="row">${l.map((o, i) => `<button class="btn ${i === l.length - 1 ? 'main' : ''}">${o[0]}</button>`).join('')}</div></div>`; d.querySelectorAll('button').forEach((b, i) => { b.onclick = () => { SFX.pick(); d.remove(); l[i][1] && l[i][1](); }; }); d.onclick = e => { if (e.target === d) d.remove(); }; ui.appendChild(d); }
  function variants(r, done, back) {
    screen(`<div class="scr pickpage"><div class="bar">${icon('back', '뒤로')}<h2>하나를 고르세요</h2></div><div class="tiles c${r.ids.length}">${r.ids.map(i => tile('go', i, i, B[i].name, done ? '' : stars((store.best[i] || {}).stars || 0))).join('')}</div></div>`,
      { back: back || (() => rounds()), go: id => done ? done(id) : wipe(() => solo(id, r.i)) }, { flat: true });
  }
  function solo(id, ri, keep) {
    let fresh = false; const first = !cleared(ri);
    play(id, { no: ri + 1, chase: true, fails: () => store.fail[ri] || 0, back: () => wipe(() => rounds()), done(res, placed) {
      const o = store.best[id] || { stars: 0, held: 0 }, had = !!store.best[id], out = { rec: had && res.ok && res.held > o.held };
      if (res.ok) { fresh = first; store.town[ri] = { id, placed: { ...placed } }; } else { store.dead++; store.fail[ri] = (store.fail[ri] || 0) + 1; if (store.fail[ri] === 3 && !cleared(ri) && ri < 11 && !store.open[ri + 1]) out.open = true; }
      store.best[id] = { stars: Math.max(res.stars, o.stars), held: Math.max(res.held, o.held) }; save(); return out; },
    next: () => { const map = () => wipe(() => rounds(fresh ? { built: ri } : {})); if (!fresh) return map(); wipe(() => story([STORY.note[ri].replace(/\. /g, '.\n')], () => ri === 11 ? ending() : map(), { cls: 'paper', no: ri + 1 })); }, nextName: '계속' }, keep);
  }
  /* 끝: 동이 트고 이야기가 끝나요 */
  function ending() {
    wipe(() => { const id = (store.town[11] || { id: 'archbridge' }).id; view.load(B[id], (store.town[11] || { placed: B.archbridge.good }).placed); if (view.beast) { view.stage.remove(view.beast.g); view.beast = null; } view.sky('dawn'); view.lamp(2); view.pitch = 0.03; view.act('idle');
      story(STORY.end, () => { const root = screen(`<div class="scr home fin"><h1><em>탈출</em><span>${store.dead ? `먹힌 횟수 ${store.dead}번` : '한 번도 먹히지 않았다'}</span></h1><div class="row"><button class="btn main" data-a="map">지도로</button><button class="btn" data-a="home">처음으로</button></div></div>`, { map: () => wipe(() => rounds()), home: () => wipe(home) }, {}); root.classList.add('dawn'); view.act('wave'); SFX.win(); confetti(60); }, { world: true, cls: 'dawn', lv: 0.6 }); });
  }

  /* ───────── 쌓기(쫓기는 중) → 약한 곳 찾기 → 버티기 → 탈출 또는 먹힘 ───────── */
  const thumbs = {};
  function play(id, ctx, keep) {
    const b = B[id], order = Object.keys(keep || {}), need = b.tray.map(t => t[0]).filter(t => !thumbs[t]);
    if (need.length) Object.assign(thumbs, View.thumbs(need.map(t => [t, b])));
    shut(false); view.lamp(0); view.load(b, keep); chain = 0; let combo = 0;
    const left = t => b.tray.find(o => o[0] === t)[1] - Object.values(view.placed).filter(v => v === t).length;
    const root = screen(`<div class="scr"><div class="tl">${ctx.back ? icon('back', '나가기') : ''}</div><div class="ask">${esc(b.ask)}</div><div class="danger"></div><div class="tr">${ctx.clock ? '<span class="pill" id="clk"></span>' : ctx.chase ? '<span class="pill far">괴물까지 <b></b>m</span>' : ''}</div>
      <div class="tray"><div class="parts">${b.tray.map(([t]) => `<div class="part tap" role="button" tabindex="0" data-t="${t}" aria-label="${PIECES[t]}"><img src="${thumbs[t]}" alt="" draggable="false"><span>${PIECES[t]}</span><i></i></div>`).join('')}</div>
      <div class="side">${icon('undo', '되돌리기')}<button class="btn main" data-a="test">버티기</button></div></div>${keep || ctx.count || !ctx.chase ? '' : `<div class="mission" role="button" tabindex="0"><small>${ctx.no}구역 · ${esc(b.name)}</small><p>${esc(STORY.stage[ctx.no - 1][0])}</p><b>${esc(STORY.stage[ctx.no - 1][1])}</b><i class="more"></i></div>`}</div>`,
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
    const ms = root.querySelector('.mission'); if (!ms) return begin();
    view.enabled = false; const off = ev => { if (ev && ev.type === 'keydown' && ev.key !== 'Enter' && ev.key !== ' ') return; if (!ms.isConnected || ms.classList.contains('bye')) return; SFX.unlock(); ms.classList.add('bye'); view.enabled = true; setTimeout(() => ms.remove(), 300); view.roar(); SFX.roar(0.8); begin(); }; ms.addEventListener('click', off); ms.addEventListener('keydown', off); keys = { Enter: () => off(), ' ': () => off() }; SFX.growl();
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
    screen(`<div class="scr"><div class="tl">${icon('back', '쌓기로')}</div><div class="ask">가장 먼저 무너질 곳을 누르세요</div><div class="tr">${ctx.clock ? '<span class="pill" id="clk"></span>' : ''}</div></div>`, { back: () => play(id, ctx, placed) }, { shift: 0.1, edit: true, tapOnly: true, mus: 'battle' });
    if (ctx.tick) ctx.tick(); let done = false;
    cbs.tap = sid => { if (!sid || done) return; done = true; SFX.star(0); view.tint([sid], '#ffb400', 0.5); const e = epoch; setTimeout(() => { if (alive(e)) { view.tint(null); test(id, ctx, placed, sid); } }, 480); };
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
    view.load(b, placed); if (view.beast) { view.stage.remove(view.beast.g); view.beast = null; } Object.values(view.env).forEach(g => { if (g.userData.frame) g.visible = false; }); view.info = r; view.zoom = 1.22; const weak = r.weak.some(i => view.placed[i] && view.placed[i] !== 'roof'); view.tint(r.weak, '#ff2a10', 0.4); if (!r.late) view.showPaths(true); view.act(r.ok ? 'cheer' : 'dizzy');
    const kinds = r.late ? [] : view.kinds(), real = r.ok && b.real, tags = [x.calm && '침착했다', got.rec && '신기록', got.open && '다음 구역 열림'].filter(Boolean), peek = !r.ok && ctx.chase && fails > 1 && b.good && Object.keys(b.good).length;
    screen(`<div class="scr"><div class="tl"></div>${kinds.length || weak ? `<div class="ask legend">${kinds.includes('push') ? '<span>누르는 힘</span>' : ''}${kinds.includes('pull') ? '<span class="pull">당기는 힘</span>' : ''}${weak ? '<span class="weak">가장 약한 곳</span>' : ''}</div>` : ''}<div class="tr">${ctx.clock ? '<span class="pill" id="clk"></span>' : ''}</div>
      <div class="res ${r.ok ? 'win' : 'lose'}"><div class="top">${r.ok ? '탈출!' : '먹혔다'} ${r.late ? '' : `<small>${r.held}개 버팀</small>`} ${ctx.score ? `<span>${r.pts}점</span>` : r.ok ? stars(r.stars) : ''}</div>${tags.length ? `<div class="tags">${tags.map(t => `<span>${t}</span>`).join('')}</div>` : ''}<p>${esc(r.ok ? b.idea || `부재 ${r.used}개로 ${r.held}개를 버텼어요` : r.style || r.why)}</p>${real ? `<p class="sm">${esc(real[0])} · ${esc(real[1])}</p>` : ''}
      ${b.free && r.ok && !ctx.score ? `<input id="why" maxlength="60" placeholder="이 구조를 고른 까닭" value="${esc(store.why[id] || '')}">` : ''}
      <div class="row">${peek ? '<button class="btn" data-a="peek">설계도 보기</button>' : ''}<button class="btn ${r.ok ? '' : 'main'}" data-a="again">${r.ok ? '고쳐 쌓기' : '다시 도전'}</button>${ctx.next ? `<button class="btn ${r.ok ? 'main' : ''}" data-a="next">${r.ok ? ctx.nextName : '지도로'}</button>` : ''}</div></div></div>`,
    { again: () => play(id, ctx, placed), peek: () => { ctx.peek = true; play(id, ctx, {}); }, next: ctx.next }, { shift: 0.95, lv: r.ok ? 1 : 0.7 }); const e = epoch;
    if (ctx.tick) ctx.tick(); if (r.ok) { SFX.win(); confetti(46); [0, 1, 2].slice(0, r.stars).forEach(i => setTimeout(() => alive(e) && SFX.star(i), 500 + i * 170)); }
    const w = document.getElementById('why'); if (w) w.addEventListener('input', () => { store.why[id] = w.value; save(); });
  }

  /* 기록 한 장 */
  async function saveRecord() {
    const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 1400; c.height = 1000; await document.fonts.ready; g.fillStyle = '#fffdf7'; g.fillRect(0, 0, 1400, 1000); g.fillStyle = '#1d2b36'; g.font = '64px "Do Hyeon"'; g.fillText('버텨라! 구조물 실험실', 60, 100); g.font = '600 26px Pretendard'; g.fillStyle = '#4d606d'; g.fillText(new Date().toLocaleDateString('ko-KR') + '   이름', 60, 150); g.fillRect(292, 154, 260, 2); g.fillText(`소장의 기록 ${notes()}/12   먹힌 횟수 ${store.dead}번`, 640, 150);
    const list = ROUNDS.flatMap(r => r.ids).map(i => [B[i], store.best[i]]).filter(o => o[1]); const star = (x, y, on) => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? 6 : 14; g.lineTo(x + q * Math.cos(a), y + q * Math.sin(a)); } g.fillStyle = on ? '#f5a800' : '#d7e0e3'; g.fill(); };
    const rows = 8; list.forEach(([b, s], i) => { const x = 60 + Math.floor(i / rows) * 650, y = 230 + (i % rows) * 66; g.fillStyle = '#1d2b36'; g.font = '34px "Do Hyeon"'; g.fillText(b.name, x, y); g.font = '600 26px Pretendard'; g.fillText(s.held + '개', x + 380, y); [0, 1, 2].forEach(k => star(x + 480 + k * 34, y - 11, k < s.stars)); });
    let y = 800; g.font = '600 26px Pretendard'; Object.entries(store.why).filter(o => o[1] && B[o[0]]).slice(0, 3).forEach(([i, t]) => { g.fillStyle = '#4d606d'; g.fillText(B[i].name, 60, y); g.fillStyle = '#1d2b36'; g.fillText(t, 380, y); y += 48; });
    c.toBlob(q => { const a = document.createElement('a'), u = URL.createObjectURL(q); a.download = 'structure-lab.png'; a.href = u; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); toast('기록을 저장했어요'); }, 'image/png');
  }

  /* ───────── 수업 모드 ───────── */
  const CLS = CHAPTERS.map((c, i) => ({ ...c, i })).filter(c => c.lessons.length);
  function classHome() {
    screen(`<div class="scr pickpage"><div class="bar">${icon('back', '뒤로')}<h2>수업 모드</h2>${icon('full', '전체 화면')}</div><div class="tiles c5">${CLS.map(c => tile('go', c.i, c.lessons[c.lessons.length - 1], c.name)).join('')}</div></div>`,
      { back: teach, full: FULL, go: i => classList(+i) }, { flat: true, lv: 0.45 });
  }
  function classList(i) {
    const c = CHAPTERS[i]; if (c.lessons.length === 1) return lesson(c.lessons[0], classHome);
    screen(`<div class="scr pickpage"><div class="bar">${icon('back', '뒤로')}<h2>${c.name}</h2>${icon('full', '전체 화면')}</div><div class="tiles c${Math.min(3, c.lessons.length)}">${c.lessons.map(id => tile('go', id, id, B[id].name.replace('단순교와 ', ''))).join('')}</div></div>`,
      { back: classHome, full: FULL, go: id => lesson(id, () => classList(i)) }, { flat: true, lv: 0.45 });
  }
  function lesson(id, back) {
    const b = B[id], steps = b.say.flatMap(([ids, t]) => ids.map(s => [s, t])); let k = 0;
    const draw = () => {
      const st = steps[k];
      screen(`<div class="scr"><div class="tl">${icon('back', '나가기')}</div><div class="ask">${esc(b.name.replace('단순교와 ', ''))}</div><div class="say">${esc(st[1])}</div><div class="foot">${icon('undo', '하나 빼기')}<button class="btn main" data-a="next">쌓기</button></div></div>`,
        { back, next: go, undo }, { shift: 0.85, edit: true, tapOnly: true, lv: 0.35, keys: { ' ': go, Enter: go, ArrowRight: go, PageDown: go, ArrowLeft: undo, PageUp: undo } });
      cbs.tap = go; view.clearHint(); view.showHint(st[0], b.good[st[0]]);
    };
    const go = () => { if (k >= steps.length) return; const [s] = steps[k]; view.clearHint(); chain = k; view.put(s, b.good[s], 'fly'); k++; if (k < steps.length) { const same = steps[k][1] === steps[k - 1][1]; if (same) { view.showHint(steps[k][0], b.good[steps[k][0]]); } else draw(); } else setTimeout(() => lessonTest(id, back, false), 620); };
    const undo = () => { if (!k) return; k--; view.take(steps[k][0]); draw(); };
    view.lamp(1); view.load(b); view.zoom = 1.22; if (view.beast) { view.stand(0.35); view.beast.goal = 0.35; } draw();
  }
  function lessonTest(id, back, weak) {
    const b = B[id], pl = weak ? b.alt : b.good, r = C.judge(b, pl); let n = 0, busy = false, over = false, path = false;
    if (weak || view.bodies || Object.keys(view.placed).length !== Object.keys(pl).length || view.loads.length) view.load(b, pl); view.lamp(1); view.zoom = b.ch === 2 ? 1.4 : 1.22; view.safe = true; if (view.beast) view.stand(1);
    const root = screen(`<div class="scr test two"><div class="tl">${icon('back', '나가기')}</div><div class="count"><b>0</b><small>개</small></div><div class="say">${esc(weak ? b.altName + '. 얼마나 버틸까요?' : b.idea)}</div>
      <div class="foot"><button class="btn" data-a="path">힘의 길</button><button class="btn main" data-a="up">공격 받기</button><button class="btn" data-a="alt">${weak ? '처음 구조로' : esc(b.altName)}</button></div></div>`,
    { back, up: () => add(), alt: () => lessonTest(id, back, !weak), path: () => { path = !path; view.showPaths(path && !view.bodies); legend(); } }, { shift: 0.8, lv: 0.35, keys: { ' ': () => add(), Enter: () => add(), ArrowRight: () => add(), PageDown: () => add() } });
    const e = epoch, say = root.querySelector('.say'), base = say.textContent, legend = () => { const q = view.kinds(); if (path) say.innerHTML = `<div class="legend">${q.includes('push') ? '<span>누르는 힘</span>' : ''}${q.includes('pull') ? '<span class="pull">당기는 힘</span>' : ''}</div>`; else say.textContent = base; };
    view.startTest(r);
    async function add() {
      if (busy) return; if (over) return lessonTest(id, back, weak); busy = true; const i = n; n++; await view.hurl(i, true); if (!alive(e)) return; SFX.rock();
      if (n > r.held) { view.showPaths(false); path = false; view.stress(1); SFX.creak(); await view.wait(420); if (!alive(e)) return; SFX.crash(); say.textContent = (r.held ? r.held + '개까지 버텼어요. ' : '하나도 버티지 못했어요. ') + r.why; view.roar(); await view.collapse(); if (!alive(e)) return; over = true; busy = false; root.querySelector('[data-a=up]').textContent = '다시 하기'; root.querySelector('[data-a=path]').disabled = true; return; }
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
    const root = screen(`<div class="scr lobby"><div class="tl">${icon('back', '방 닫기')}</div><div class="tr">${icon('full', '전체 화면')}</div><div class="qr"><img src="${qr}" alt="참가 QR"></div><div><div class="code">${room.code}</div><div class="names"></div><button class="btn main" data-a="pick">판 고르기</button></div></div>`,
      { back: () => { room.draw = null; try { sessionStorage.removeItem(HK); } catch (_) {} tellAll({ k: 'bye' }); const n = net; net = null; room = null; setTimeout(() => n && n.close(), 300); teach(); }, full: FULL, pick: hostPick, kick: uid => { const p = room.players.get(uid); if (!p) return; if (p.k) { tell(p, { k: 'kick' }); net.drop(p.k); } room.players.delete(uid); keepHost(); refresh(); } }, { flat: true });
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
      play(m.build, { clock: true, count: go, no: m.round, score: true, tick: tickStudent, begin(r, placed) { me.shown = false; me.rank = 0; net && net.send({ k: 'try', round: me.round, placed, guess: r.guess }); }, done() { if (me) { me.shown = true; if (me.rank) toast(`지금 ${me.rank}등`); } return {}; } });
    } else if (m.k === 'rank') { const ch = m.rank !== me.rank; me.rank = m.rank; if (me.shown && ch) toast(`지금 ${m.rank}등`); }
    else if (m.k === 'end') { clearInterval(timer); me.state = 'lobby'; const e = epoch, tell = () => wait(m.ok ? `${m.rank}등으로 탈출` : '괴물에게 먹혔다', m.rank ? (m.ok ? '' : `${m.rank}등 · `) + `${m.pts}점` : '다음 판에 다시 도전해요'); shut(false); if (m.ok) { SFX.end(); return tell(); } shut(true); SFX.bite(); setTimeout(() => { shut(false); if (alive(e)) tell(); }, 800); }
  }

  window.APP = { home, solo, rounds, journal, ending, story, get store() { return store; }, lesson, play, get view() { return view; }, get room() { return room; }, get me() { return me; } };
  const e0 = epoch, boot = () => { setTimeout(WORLD.rest, 2500); if (e0 !== epoch) return; if (params.get('room')) join(); else home(); };
  Promise.race([Promise.all([WORLD.ready, WORLD.load('stone')]).catch(() => {}), new Promise(r => setTimeout(r, 15000))]).then(boot);
})();
