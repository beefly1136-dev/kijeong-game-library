/* 화면 흐름: 혼자 하기, 수업 모드, 실시간 대결 */
(function () {
  'use strict';
  const C = CORE, { B, ROUNDS, CHAPTERS, PIECES } = C, ui = document.getElementById('ui'), KEY = 'structure-lab-v1';
  const params = new URLSearchParams(location.search), esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const I = { back: '<path d="M15 5l-7 7 7 7"/>', undo: '<path d="M9 7L4 12l5 5M4 12h10a5 5 0 010 10"/>', sound: '<path d="M4 9v6h4l5 4V5L8 9zM17 9a4 4 0 010 6"/>', mute: '<path d="M4 9v6h4l5 4V5L8 9zM17 9l5 6M22 9l-5 6"/>', nomus: '<path d="M9 18V6l10-2v11"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.500" cy="15" r="2.5"/><path d="M4 4l16 17"/>', save: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>', lock: '<path d="M7 11V8a5 5 0 0110 0v3M5.500 11h13v9h-13z"/>', full: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>' };
  const icon = (n, label, act) => `<button class="icon" data-a="${act || n}" aria-label="${label}"><svg viewBox="0 0 24 24">${I[n]}</svg></button>`;
  const stars = n => `<span class="stars" aria-label="별 ${n}개">${[0, 1, 2].map(i => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>`;
  const img = id => `assets/${id}.webp`;
  let store = { best: {}, why: {}, town: {}, open: {}, fail: {}, coin: 0, own: { base: 1, yellow: 1 }, skin: 'base', hat: 'yellow' }; try { store = Object.assign(store, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (_) {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (_) {} };

  /* 무게 모양과 안전모. 모으는 재미일 뿐, 무게와 점수는 같아요 */
  const SKIN = [['base', '기본', 0], ['melon', '수박', 30], ['gold', '금괴', 60], ['piano', '피아노', 90], ['elephant', '코끼리', 150]], HAT = [['yellow', '노랑', 0, '#ffb80f'], ['white', '하양', 20, '#fbf8f0'], ['blue', '파랑', 20, '#3b8ae6'], ['pink', '분홍', 40, '#ff7da6'], ['gat', '갓', 120, 'gat']];
  const hatOf = () => (HAT.find(h => h[0] === store.hat) || HAT[0])[3], RANK = [[0, '견습'], [6, '목수'], [14, '반장'], [22, '소장'], [30, '명장']];
  const total = () => ROUNDS.reduce((n, r) => n + bestOf(r), 0), rankOf = n => RANK.filter(k => n >= k[0]).pop()[1];
  Object.entries(store.town).forEach(([i, o]) => { if (!B[o.id] || !C.valid(B[o.id], o.placed)) delete store.town[i]; }); store.own.yellow = 1; if (!store.v2) { store.v2 = 1; if (store.hat === 'white') store.hat = 'yellow'; }
  ROUNDS.forEach(r => { if (store.town[r.i]) return; const id = r.ids.find(i => (store.best[i] || {}).stars > 1 && B[i].good && C.isReady(B[i], B[i].good)); if (id) store.town[r.i] = { id, placed: B[id].good }; });
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  let chain = 0, view = null, acts = {}, keys = null, epoch = 0;
  const cbs = { place() {}, remove() {}, tap() {}, miss() {}, land() { SFX.put(chain); }, thud() { SFX.thud(); }, step() { SFX.hop(); }, hero() { SFX.hop(); } };
  try { view = new View(document.getElementById('gl'), Object.fromEntries(Object.keys(cbs).map(k => [k, (...a) => cbs[k](...a)]))); }
  catch (e) { ui.innerHTML = '<div class="scr join"><div class="wait"><h2>3D 화면을 열 수 없어요</h2><p>크롬이나 웨일 최신 버전에서 다시 열어 주세요.</p></div></div>'; return; }

  /* 화면 바꾸기 */
  function screen(html, a, o) {
    epoch++; o = o || {}; document.body.classList.toggle('flat', !!o.flat); view.paused = !!o.flat; view.auto = !!o.auto; view.shift = o.shift === undefined ? 0 : o.shift; view.fit = 1; view.side = o.side || 0; view.tapOnly = !!o.tapOnly; view.enabled = !!o.edit; if (view.armed) view.arm(null); if (view.held) view.drop();
    Object.assign(cbs, { place() {}, remove() {}, tap() {}, miss() {} }); keys = o.keys || null; acts = a || {}; ui.innerHTML = html; view.frame = null;
    MUS.play(o.mus || 'main'); MUS.fast(false); MUS.level(me ? 0 : o.lv === undefined ? 1 : o.lv); /* 대결 중인 학생 기기는 음악을 끄고, 선생님 화면에서만 나와요 */
    const root = ui.firstElementChild, t = root.querySelector('.tl') || root.querySelector('.bar') || root.querySelector('.tr'); if (t) { const b = document.createElement('button'); b.className = 'icon snd'; b.onclick = () => { SFX.toggle(); draw(); toast(['소리를 켰어요', '음악만 껐어요', '모두 껐어요'][SFX.mode()]); }; const draw = () => { b.innerHTML = `<svg viewBox="0 0 24 24">${I[['sound', 'nomus', 'mute'][SFX.mode()]]}</svg>`; b.setAttribute('aria-label', '소리 바꾸기'); }; draw(); t.appendChild(b); }
    return root;
  }
  /* 공사장 가림막이 닫혔다 열려요 */
  let wiping = false;
  function wipe(f) { if (wiping) return; if (calm) return f(); wiping = true; const w = document.getElementById('wipe'), e = epoch; w.className = 'in'; SFX.whoosh(); setTimeout(() => { wiping = false; try { if (alive(e)) f(); } finally { setTimeout(() => { w.className = 'out'; }, 90); } }, 330); }
  function pop(text, x, y, c) { const p = document.createElement('div'); p.className = 'pop ' + (c || ''); p.textContent = text; p.style.left = x + 'px'; p.style.top = y + 'px'; ui.appendChild(p); setTimeout(() => p.remove(), 1000); }
  function banner(text, sub, c, ms) { const b = document.createElement('div'); b.className = 'banner ' + (c || ''); b.innerHTML = `<b>${esc(text)}</b>${sub ? `<span>${esc(sub)}</span>` : ''}`; b.style.animationDuration = (ms || 1500) + 'ms'; ui.appendChild(b); setTimeout(() => b.remove(), ms || 1500); }
  function confetti(n) { if (calm) return; const b = document.createElement('div'); b.className = 'confetti'; ui.appendChild(b); const col = ['#ffc233', '#e4573d', '#2f8ee0', '#35b28a', '#fff', '#ff8fb0'];
    for (let i = 0; i < n; i++) { const p = document.createElement('i'), s = i % 2 ? 1 : -1, x0 = s < 0 ? 8 : 92, dx = -s * (10 + Math.random() * 60), up = 45 + Math.random() * 45; p.style.cssText = `left:${x0}%;top:70%;background:${col[i % 6]};${i % 3 ? '' : 'border-radius:50%;'}`; b.appendChild(p); p.animate([{ transform: 'translate(0,0) rotate(0)' }, { transform: `translate(${dx * 0.6}vw,${-up}vh) rotate(${400 * s}deg)`, offset: 0.35, easing: 'ease-in' }, { transform: `translate(${dx}vw,45vh) rotate(${1100 * s}deg)` }], { duration: 1900 + Math.random() * 1200, delay: Math.random() * 160, easing: 'cubic-bezier(.1,.8,.4,1)', fill: 'both' }); }
    setTimeout(() => b.remove(), 3500); }
  /* 셋, 둘, 하나 */
  function count3(root, loud, f) { const d = document.createElement('div'); d.className = 'three'; root.appendChild(d); let n = 3; const e = epoch, go = () => { if (!alive(e)) return; if (n) { d.innerHTML = `<b>${n}</b>`; if (loud) SFX.tick(); n--; setTimeout(go, 800); } else { d.innerHTML = '<b>시작!</b>'; d.classList.add('go'); if (loud) SFX.go(); f && f(); setTimeout(() => d.remove(), 600); } }; go(); }
  ui.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; SFX.unlock(); const f = acts[b.dataset.a]; if (f) { SFX.pick(); f(b.dataset.v, b); } });
  addEventListener('keydown', e => { if (e.target.tagName === 'INPUT' || e.repeat) return; if (keys && keys[e.key]) { e.preventDefault(); keys[e.key](); } });
  let tt; const toast = m => { if (!m) return; const t = document.getElementById('toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 1900); };
  const alive = e => e === epoch;

  /* ───────── 첫 화면 ───────── */
  const FULL = () => { const d = document; d.fullscreenElement ? d.exitFullscreen() : d.documentElement.requestFullscreen && d.documentElement.requestFullscreen().catch(() => {}); };
  let homeNo = 0;
  function home() {
    const show = ['suspension', 'dapo', 'arch', 'gothic'], id = show[homeNo++ % show.length]; leaveNet(); me = null; view.hat = hatOf();
    view.load(B[id], B[id].good); view.zoom = 1.12; Object.values(view.env).forEach(g => { if (g.userData.frame) g.visible = false; }); view.act('wave', [3200, 'idle']);
    screen(`<div class="scr home"><h1><em>버텨라!</em><span>구조물 실험실</span></h1><div class="tr"></div>
      <div class="row"><button class="btn" data-a="join">대결 참가</button><button class="btn main go" data-a="solo">${Object.keys(store.town).length ? '이어 하기' : '게임 시작'}</button><button class="btn" data-a="teach">선생님</button></div></div>`,
    { solo: () => wipe(() => rounds()), join: () => join(), teach }, { auto: true, shift: 0.1 });
  }
  function teach() {
    screen(`<div class="scr pickpage"><div class="bar">${icon('back', '뒤로')}<h2>선생님</h2>${icon('full', '전체 화면')}</div><div class="tiles c2">
      <button class="tile" data-a="cls"><img src="${img('roman')}" alt=""><b>수업 모드</b></button><button class="tile" data-a="host"><img src="${img('truss')}" alt=""><b>실시간 대결</b></button></div></div>`,
    { back: home, full: FULL, cls: classHome, host: () => host() }, { flat: true });
  }

  /* ───────── 판 고르기 ───────── */
  const tile = (a, v, id, name, extra) => `<button class="tile" data-a="${a}" data-v="${v}"><img src="${img(id)}" alt="" loading="lazy"><b>${esc(name)}${extra || ''}</b></button>`;
  const bestOf = r => Math.max(0, ...r.ids.map(i => (store.best[i] || {}).stars || 0));
  const cleared = i => !!store.town[i], opened = i => i === 0 || cleared(i) || cleared(i - 1) || !!store.open[i] || (store.fail[i - 1] || 0) > 2, front = () => { const r = ROUNDS.find(q => !cleared(q.i)); return r ? r.i : 11; };
  const coins = () => `<span class="coin"><i></i>${store.coin}</span>`;
  /* 마을 지도 */
  async function rounds(o) {
    o = o || {}; const any = Object.keys(store.best).length, cur = front(), built = o.built, at = built !== undefined ? built : Math.min(11, store.at === undefined ? cur : store.at); view.hat = hatOf();
    view.loadTown(ROUNDS.map(r => store.town[r.i] && { ...store.town[r.i], hold: built === r.i })); view.heroAt(at);
    const start = i => { store.at = i; save(); const r = ROUNDS[i]; r.ids.length > 1 ? variants(r) : wipe(() => solo(r.ids[0], i)); };
    const go = i => { i = +i; if (opened(i)) return start(i); SFX.no(); ask(`앞 판을 깨면 열려요`, [['그래도 열기', () => { store.open[i] = 1; start(i); }], ['닫기', null]]); };
    const root = screen(`<div class="scr map"><div class="tl">${icon('back', '뒤로')}</div><div class="tr">${any ? icon('save', '기록 저장', 'rec') : ''}<span class="chip rank">${rankOf(total())}</span><button class="chip" data-a="shop" aria-label="가게, 동전 ${store.coin}개">${coins()}</button></div>
      ${ROUNDS.map(r => { const s = bestOf(r), op = opened(r.i); return `<button class="node ${op ? cleared(r.i) ? 'done' : 'open' : 'lock'} ${r.i === cur ? 'cur' : ''}" data-a="go" data-v="${r.i}" aria-label="${r.i + 1}판 ${esc(r.name)}${op ? '' : ' 잠김'}"><i>${op ? r.i + 1 : `<svg viewBox="0 0 24 24">${I.lock}</svg>`}</i><b>${esc(r.name)}</b>${cleared(r.i) ? stars(s) : ''}</button>`; }).join('')}</div>`,
    { back: home, rec: saveRecord, shop, go }, {}); const e = epoch, nodes = [...root.querySelectorAll('.node')];
    view.frame = () => nodes.forEach((n, i) => { const q = view.spot(i); n.style.transform = `translate(-50%,-30%) translate(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px)`; }); view.place(0); view.frame();
    cbs.tap = (sid, x, y) => { let b = -1, bd = Math.max(40, view.h * 0.1); for (let i = 0; i < 12; i++) { const q = view.mid(i), d = Math.hypot(q.x - x, q.y - y); if (d < bd) { bd = d; b = i; } } if (b >= 0) go(b); };
    if (built !== undefined) { nodes[built].classList.add('wait'); await view.wait(750); if (!alive(e)) return; const t = store.town[built]; view.raise(built, t.id, t.placed, true); SFX.crane(); view.act('cheer', [1300, 'idle']); nodes[built].classList.remove('wait'); nodes[built].classList.add('new'); await view.wait(1300); if (!alive(e)) return; }
    if (cur !== view.town.at && (built !== undefined || !cleared(cur)) && opened(cur)) { store.at = cur; save(); await view.heroGo(cur); }
  }
  /* 짧은 물음 */
  function ask(t, l) { const d = document.createElement('div'); d.className = 'askbox'; d.innerHTML = `<div><h2>${esc(t)}</h2><div class="row">${l.map((o, i) => `<button class="btn ${i === l.length - 1 ? 'main' : ''}">${o[0]}</button>`).join('')}</div></div>`; d.querySelectorAll('button').forEach((b, i) => { b.onclick = () => { SFX.pick(); d.remove(); l[i][1] && l[i][1](); }; }); d.onclick = e => { if (e.target === d) d.remove(); }; ui.appendChild(d); }
  /* 가게 */
  let pics = null;
  function shop() {
    if (!pics) { const a = View.snaps([...SKIN.map(k => [PIECE.load('추', 1, k[0]), 0.5]), ...HAT.map(h => [WORLD.beaver(h[3]), 0.35])]); pics = a; }
    const item = (kind, l, off) => l.map(([k, n, c], i) => { const on = store[kind] === k, own = store.own[k]; return `<button class="ware ${on ? 'on' : own ? 'own' : store.coin < c ? 'poor' : ''}" data-a="${kind}" data-v="${k}"><img src="${pics[off + i]}" alt=""><b>${n}</b><span>${on ? '쓰는 중' : own ? '쓰기' : `<span class="coin"><i></i>${c}</span>`}</span></button>`; }).join('');
    const take = (kind, l) => k => { const c = l.find(q => q[0] === k)[2]; if (!store.own[k]) { if (store.coin < c) { SFX.no(); return toast('동전이 모자라요'); } store.coin -= c; store.own[k] = 1; SFX.good(); confetti(24); } store[kind] = k; view.hat = hatOf(); save(); shop(); };
    screen(`<div class="scr pickpage shop"><div class="bar">${icon('back', '뒤로')}<h2>가게</h2><span class="chip">${coins()}</span></div><h3>올릴 무게</h3><div class="wares">${item('skin', SKIN, 0)}</div><h3>비버 모자</h3><div class="wares">${item('hat', HAT, SKIN.length)}</div></div>`, { back: () => rounds(), skin: take('skin', SKIN), hat: take('hat', HAT) }, { flat: true });
  }
  function variants(r, done, back) {
    screen(`<div class="scr pickpage"><div class="bar">${icon('back', '뒤로')}<h2>하나를 고르세요</h2></div><div class="tiles c${r.ids.length}">${r.ids.map(i => tile('go', i, i, B[i].name, done ? '' : stars((store.best[i] || {}).stars || 0))).join('')}</div></div>`,
      { back: back || (() => rounds()), go: id => done ? done(id) : wipe(() => solo(id, r.i)) }, { flat: true });
  }
  function solo(id, ri, keep) {
    let fresh = false;
    play(id, { no: ri + 1, back: () => wipe(() => rounds()), done(res, placed, x) {
      const o = store.best[id] || { stars: 0, held: 0 }, was = rankOf(total()), had = !!store.best[id]; let c = x.perfect * 2 + x.pot; const out = { rec: had && res.held > o.held };
      if (res.ok) { fresh = !store.town[ri]; store.town[ri] = { id, placed: { ...placed } }; c += fresh ? 30 : 5; } else { store.fail[ri] = (store.fail[ri] || 0) + 1; c += 3; if (store.fail[ri] === 3 && !cleared(ri) && ri < 11 && !store.open[ri + 1]) out.open = true; }
      c += Math.max(0, res.stars - o.stars) * 10; store.best[id] = { stars: Math.max(res.stars, o.stars), held: Math.max(res.held, o.held) }; store.coin += c; save(); out.coin = c; const now = rankOf(total()); if (now !== was) out.rank = now; return out; },
      next: () => wipe(() => rounds(fresh ? { built: ri } : {})), nextName: '마을로' }, keep);
  }

  /* ───────── 쌓기 → 예상 → 실험 → 결과 ───────── */
  const thumbs = {};
  function play(id, ctx, keep) {
    const b = B[id], order = Object.keys(keep || {}), need = b.tray.map(t => t[0]).filter(t => !thumbs[t]);
    if (need.length) Object.assign(thumbs, View.thumbs(need.map(t => [t, b])));
    view.hat = hatOf(); view.skin = ctx.lesson ? null : store.skin; view.load(b, keep); chain = 0; let combo = 0;
    const left = t => b.tray.find(o => o[0] === t)[1] - Object.values(view.placed).filter(v => v === t).length;
    const root = screen(`<div class="scr"><div class="tl">${ctx.back ? icon('back', '나가기') : ''}</div><div class="ask">${esc(b.ask)}</div><div class="tr">${ctx.clock ? '<span class="pill" id="clk"></span>' : ''}</div>
      <div class="tray"><div class="parts">${b.tray.map(([t]) => `<div class="part tap" role="button" tabindex="0" data-t="${t}" aria-label="${PIECES[t]}"><img src="${thumbs[t]}" alt="" draggable="false"><span>${PIECES[t]}</span><i></i></div>`).join('')}</div>
      <div class="side">${icon('undo', '되돌리기')}<button class="btn main" data-a="test">실험하기</button></div></div>${keep || ctx.count ? '' : `<div class="mission"><small>${ctx.no}판</small><b>${esc(b.name)}</b><span>${b.load} ${b.goal}개를 버텨라!</span></div>`}</div>`,
    { back: ctx.back, undo: () => { for (let i = order.length - 1; i >= 0; i--) if (view.placed[order[i]] && C.canRemove(b, view.placed, order[i])) { view.take(order[i]); order.splice(i, 1); break; } sync(); },
      test: () => { if (!C.isReady(b, view.placed)) { SFX.no(); return toast(b.mainMsg); } predict(id, ctx, { ...view.placed }); } }, { edit: true, shift: 0.5 });
    /* 부재 상자에 구조물이 가리지 않게 낮은 화면에서는 조금 물러나요 */
    const fit = () => { if (root.isConnected) { const h = innerHeight || 1; view.fit = Math.max(1, Math.min(1.45, 0.77 / Math.max(0.3, root.querySelector('.tray').getBoundingClientRect().top / h - 0.11))); } }; fit(); view.onSize = fit;
    if (ctx.tick) ctx.tick(); if (ctx.count) { ctx.count = false; count3(root, false); }
    const parts = [...root.querySelectorAll('.part')], mark = t => parts.forEach(p => p.classList.toggle('on', p.dataset.t === t));
    const sync = () => { parts.forEach(p => { const n = left(p.dataset.t); p.querySelector('i').textContent = n; p.classList.toggle('out', n < 1); }); root.querySelector('[data-a=test]').disabled = !Object.keys(view.placed).length; };
    const stop = () => { view.arm(null); mark(null); };
    cbs.place = sid => { order.push(sid); chain = combo++; sync(); hideHand(); if (combo % 5 === 0) { const q = view.project(view.anchor(sid)); pop(combo + '연속!', q.x, q.y - 30, 'gold'); view.act('cheer', [900, 'idle']); } }; cbs.remove = sid => { const i = order.indexOf(sid); if (i >= 0) order.splice(i, 1); sync(); }; cbs.miss = why => { sync(); if (why) { combo = 0; SFX.no(); toast(why); } else SFX.drop(); };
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
    if (!store.seen && !order.length) handHint(root, parts.find(p => view.openSlots(p.dataset.t).length), h => { hand = h; });
  }
  /* 처음 한 번만: 끌어다 놓는 손 */
  function handHint(root, part, set) {
    if (!part) return;
    const h = document.createElement('div'); h.className = 'hand'; h.innerHTML = '<svg viewBox="0 0 24 24" fill="#fffdf7" stroke="#1d2b36" stroke-width="1.4" stroke-linejoin="round"><path d="M9 11V4.5a1.5 1.5 0 013 0V10l5.6 1.3A2.6 2.6 0 0119.6 14l-.9 5.2A3.4 3.4 0 0115.4 22H12a4 4 0 01-3-1.4L4.8 15.7a1.6 1.6 0 012.4-2.1L9 15z"/></svg>'; root.appendChild(h); set(h);
    setTimeout(() => { if (!h.isConnected) return; const a = part.getBoundingClientRect(), t = part.dataset.t, s = view.openSlots(t)[1] || view.openSlots(t)[0]; if (!s) return; const q = view.project(new THREE.Vector3(...PIECE.anchorOf(s, t))), p0 = `translate(${a.left + a.width / 2 - 14}px,${a.top + 18}px)`, p1 = `translate(${q.x - 14}px,${q.y}px)`;
      h.animate([{ transform: p0, opacity: 0 }, { transform: p0, opacity: 1, offset: 0.15 }, { transform: p1, opacity: 1, offset: 0.7 }, { transform: p1, opacity: 0 }], { duration: 2000, iterations: Infinity, easing: 'ease-in-out' }); }, 350);
  }

  function predict(id, ctx, placed) {
    const b = B[id]; screen(`<div class="scr"><div class="tl">${icon('back', '쌓기로')}</div><div class="ask">가장 먼저 약해질 곳을 누르세요</div><div class="tr">${ctx.clock ? '<span class="pill" id="clk"></span>' : ''}</div></div>`, { back: () => play(id, ctx, placed) }, { shift: 0.1, edit: true, tapOnly: true });
    if (ctx.tick) ctx.tick(); let done = false;
    cbs.tap = sid => { if (!sid || done) return; done = true; SFX.star(0); view.tint([sid], '#ffb400', 0.5); view.act('watch'); const e = epoch; setTimeout(() => { if (alive(e)) { view.tint(null); test(id, ctx, placed, sid); } }, 520); };
  }

  async function test(id, ctx, placed, guess) {
    const b = B[id], r = C.judge(b, placed, guess), solo = !ctx.score; let n = 0, busy = true, perfect = 0, streak = 0, pot = 0; ctx.begin && ctx.begin(r, placed);
    const root = screen(`<div class="scr test"><div class="danger"></div><div class="tl"></div><div class="count"><b>0</b><small>/ ${b.goal}개</small></div><div class="gauge"><i></i></div><div class="tr">${ctx.clock ? '<span class="pill" id="clk"></span>' : ''}</div><div class="foot"><button class="btn stop" data-a="stop" hidden></button><button class="btn main" data-a="up">떨어뜨리기</button></div></div>`, { up: () => add(), stop: () => halt() }, { shift: 0.22, tapOnly: true, mus: 'test', keys: { ' ': () => add(), Enter: () => add() } });
    const e = epoch, foot = root.querySelector('.foot'), stopB = root.querySelector('.stop'), danger = root.querySelector('.danger'); let heart = 0; cbs.tap = () => add(); if (ctx.tick) ctx.tick(); view.zoom = Math.max(view.zoom, 1.14); view.startTest(r); view.act('watch'); await view.wait(750); if (!alive(e)) return; view.aim(0); busy = false; if (!store.drop) toast('초록불일 때 누르세요');
    const beat = k => { clearTimeout(heart); if (k < 0.7) return; const go = () => { if (!alive(e) || !root.isConnected) return; SFX.beat(); heart = setTimeout(go, 1150 - 500 * k); }; go(); };
    async function add() {
      if (busy) return; busy = true; SFX.drop(); const k = n, d = await view.dropAim(); if (!alive(e)) return; n++; SFX.load(k); store.drop = 1;
      if (n > r.held) { foot.remove(); clearTimeout(heart); danger.style.opacity = 1; view.stress(1); SFX.creak(); await view.wait(520); if (!alive(e)) return; danger.style.opacity = 0; SFX.crash(); banner('와르르!', '', 'bad', 1700); await view.collapse(); if (alive(e)) result(id, ctx, placed, r, { perfect, pot: 0, lost: pot }); return; }
      const q = view.project(d.at), hit = Math.abs(d.dx) < 0.3; if (hit) { perfect++; streak++; SFX.perfect(streak); pop(streak > 1 ? '완벽! x' + streak : '완벽!', q.x, q.y - 40, 'gold'); } else streak = 0;
      const c = root.querySelector('.count'), f = n / (r.held + 0.4); c.querySelector('b').textContent = n; c.classList.remove('hit'); void c.offsetWidth; c.classList.add('hit'); root.querySelector('.gauge i').style.width = Math.min(1, n / b.goal) * 100 + '%'; view.stress(f); MUS.tense(f); danger.style.opacity = f < 0.7 ? 0 : (f - 0.5) * 1.5; beat(f); if (f >= 0.7) SFX.creak();
      if (n === b.goal) { c.classList.add('ok'); root.querySelector('.gauge').classList.add('ok'); SFX.good(); confetti(40); banner('목표 달성!', solo ? '더 올리면 보너스, 무너지면 꽝' : '', '', 1500); view.act('cheer', [1200, 'watch']); }
      if (n >= b.goal && solo) { pot = (n - b.goal) * 4; stopB.hidden = false; stopB.innerHTML = pot ? `그만 <span class="coin"><i></i>+${pot}</span>` : '그만'; root.querySelector('[data-a=up]').textContent = '하나 더!'; }
      view.aim(n); busy = false;
    }
    /* 무너지기 전에 멈추면 보너스 동전을 지켜요 */
    function halt() { if (busy || n < b.goal) return; clearTimeout(heart); const top = n === r.held; result(id, ctx, placed, { ...r, held: n, pts: r.pts }, { perfect, pot: pot + (top ? 10 : 0), top, stop: true }); }
  }

  function result(id, ctx, placed, r, x) {
    const b = B[id], got = ctx.done && ctx.done(r, placed, x) || {};
    view.load(b, placed); Object.values(view.env).forEach(g => { if (g.userData.frame) g.visible = false; }); view.info = r; view.zoom = 1.22; const weak = r.weak.some(i => view.placed[i] && view.placed[i] !== 'roof'); view.tint(r.weak, '#ff2a10', 0.4); view.showPaths(true); view.act(r.ok ? 'cheer' : 'dizzy');
    const kinds = view.kinds(), real = r.ok && b.real, tags = [x.top && '한계까지 딱!', got.rec && '신기록', x.lost && '보너스 놓침', got.open && '다음 판 열림'].filter(Boolean);
    screen(`<div class="scr"><div class="tl"></div>${kinds.length || weak ? `<div class="ask legend">${kinds.includes('push') ? '<span>누르는 힘</span>' : ''}${kinds.includes('pull') ? '<span class="pull">당기는 힘</span>' : ''}${weak ? '<span class="weak">가장 약한 곳</span>' : ''}</div>` : ''}<div class="tr">${ctx.clock ? '<span class="pill" id="clk"></span>' : `<span class="chip">${coins()}</span>`}</div>
      <div class="res ${r.ok ? 'win' : ''}"><div class="top">${r.held}개 ${r.ok ? '성공' : '버팀'} ${ctx.score ? `<span>${r.pts}점</span>` : stars(r.stars)}${got.coin ? `<span class="coin gain"><i></i>+${got.coin}</span>` : ''}</div>${tags.length ? `<div class="tags">${tags.map(t => `<span>${t}</span>`).join('')}</div>` : ''}<p>${esc(r.ok ? b.idea || `부재 ${r.used}개로 ${r.held}개를 버텼어요` : r.style || r.why)}</p>${real ? `<p class="sm">${esc(real[0])} · ${esc(real[1])}</p>` : ''}
      ${b.free && r.ok && !ctx.score ? `<input id="why" maxlength="60" placeholder="이 구조를 고른 까닭" value="${esc(store.why[id] || '')}">` : ''}
      <div class="row"><button class="btn ${r.ok ? '' : 'main'}" data-a="again">${r.ok ? '고쳐 쌓기' : '다시 도전'}</button>${ctx.next ? `<button class="btn ${r.ok ? 'main' : ''}" data-a="next">${ctx.nextName}</button>` : ''}</div></div></div>`,
    { again: () => play(id, ctx, placed), next: ctx.next }, { shift: 0.95 }); const e = epoch;
    if (ctx.tick) ctx.tick(); if (r.ok) { SFX.win(); confetti(70); banner('성공!', '', '', 1300); [0, 1, 2].slice(0, r.stars).forEach(i => setTimeout(() => alive(e) && SFX.star(i), 1150 + i * 170)); } else SFX.sad();
    if (got.coin) setTimeout(() => alive(e) && SFX.coin(), 1750); if (got.rank) setTimeout(() => { if (alive(e)) { SFX.good(); banner('승급!', got.rank, 'rankup', 2000); } }, 2100);
    const w = document.getElementById('why'); if (w) w.addEventListener('input', () => { store.why[id] = w.value; save(); });
  }

  /* 기록 한 장 */
  async function saveRecord() {
    const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 1400; c.height = 1000; await document.fonts.ready; g.fillStyle = '#fffdf7'; g.fillRect(0, 0, 1400, 1000); g.fillStyle = '#1d2b36'; g.font = '64px "Do Hyeon"'; g.fillText('버텨라! 구조물 실험실', 60, 100); g.font = '600 26px Pretendard'; g.fillStyle = '#4d606d'; g.fillText(new Date().toLocaleDateString('ko-KR') + '   이름', 60, 150); g.fillRect(292, 154, 260, 2);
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
    view.hat = hatOf(); view.skin = null; view.load(b); view.zoom = 1.22; draw();
  }
  function lessonTest(id, back, weak) {
    const b = B[id], pl = weak ? b.alt : b.good, r = C.judge(b, pl); let n = 0, busy = false, over = false, path = false;
    if (weak || view.bodies || Object.keys(view.placed).length !== Object.keys(pl).length || view.loads.length) view.load(b, pl); view.zoom = b.ch === 2 ? 1.4 : 1.22;
    const root = screen(`<div class="scr test two"><div class="tl">${icon('back', '나가기')}</div><div class="count"><b>0</b><small>개</small></div><div class="say">${esc(weak ? b.altName + '. 얼마나 버틸까요?' : b.idea)}</div>
      <div class="foot"><button class="btn" data-a="path">힘의 길</button><button class="btn main" data-a="up">${b.load} 올리기</button><button class="btn" data-a="alt">${weak ? '처음 구조로' : esc(b.altName)}</button></div></div>`,
    { back, up: () => add(), alt: () => lessonTest(id, back, !weak), path: () => { path = !path; view.showPaths(path && !view.bodies); legend(); } }, { shift: 0.8, lv: 0.35, keys: { ' ': () => add(), Enter: () => add(), ArrowRight: () => add(), PageDown: () => add() } });
    const e = epoch, say = root.querySelector('.say'), base = say.textContent, legend = () => { const q = view.kinds(); if (path) say.innerHTML = `<div class="legend">${q.includes('push') ? '<span>누르는 힘</span>' : ''}${q.includes('pull') ? '<span class="pull">당기는 힘</span>' : ''}</div>`; else say.textContent = base; };
    view.startTest(r);
    async function add() {
      if (busy) return; if (over) return lessonTest(id, back, weak); busy = true; const i = n; n++; SFX.load(i); await view.addLoad(i); if (!alive(e)) return;
      if (n > r.held) { view.showPaths(false); path = false; view.stress(1); SFX.creak(); await view.wait(420); if (!alive(e)) return; SFX.crash(); say.textContent = (r.held ? r.held + '개까지 버텼어요. ' : '하나도 버티지 못했어요. ') + r.why; await view.collapse(); if (!alive(e)) return; over = true; busy = false; root.querySelector('[data-a=up]').textContent = '다시 하기'; root.querySelector('[data-a=path]').disabled = true; return; }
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
        e.children[0].textContent = on ? i + 1 : ''; e.children[1].textContent = p.name; e.children[2].firstChild.style.width = Math.max(0, v) / top * 100 + '%'; e.children[3].textContent = on ? v : label; });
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
    l.forEach((p, i) => { p.total += p.done ? p.pts : 0; tell(p, { k: 'end', rank: p.done ? i + 1 : 0, n: l.length, pts: p.done ? p.pts : 0 }); }); keepHost();
    const b = B[room.build], w = l.find(p => p.done && p.placed), top = l.filter(p => p.done).slice(0, 3); view.skin = null; view.hat = hatOf(); view.load(b, w ? w.placed : {}); view.zoom = 1.3;
    const root = screen(`<div class="scr"><div class="tl"></div><div class="ask">${w ? esc(w.name) + '의 구조물' : '아직 점수가 없어요'}</div><div class="podium">${top.map((p, i) => `<div style="animation-delay:${1000 + (top.length - 1 - i) * 550}ms"><span>${i + 1}</span>${esc(p.name)}<small>${p.pts}</small></div>`).join('')}</div>${w ? '<div class="count" style="top:auto;bottom:1.5em"><b>0</b><small>개</small></div>' : ''}
      <div class="foot"><button class="btn" data-a="all">전체 순위</button><button class="btn main" data-a="next">다음 판</button></div></div>`, { all: totals, next: hostPick }, { shift: 0.55, side: 0.16 }); const e = epoch; if (!w) { SFX.end(); return; }
    SFX.drum(); const r = C.judge(b, w.placed); await view.wait(1000 + top.length * 550); if (!alive(e)) return; SFX.win(); confetti(110); view.act('cheer'); await view.wait(1700); if (!alive(e)) return; view.startTest(r); await view.wait(700);
    for (let i = 0; i <= r.held; i++) { if (!alive(e)) return; SFX.load(i); await view.addLoad(i); if (!alive(e)) return; if (i < r.held) { root.querySelector('.count b').textContent = i + 1; view.stress((i + 1) / (r.held + 0.4)); await view.wait(160); } }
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
  function tickStudent() { const c = document.getElementById('clk'); if (!me || !c) return; const ms = me.ends - Date.now(); c.textContent = mmss(ms); c.classList.toggle('hot', ms < 30000); }
  function onStudent(m) {
    if (!m) return; const bye = t => { leaveNet(); me = null; join(t); };
    if (m.k === 'ok') { me.name = m.name; if (me.state === 'lobby') wait(m.name, '선생님 화면을 보세요'); }
    else if (m.k === 'full') bye('방이 가득 찼어요'); else if (m.k === 'kick') bye('방에서 나왔어요'); else if (m.k === 'bye') bye('대결이 끝났어요');
    else if (m.k === 'start') {
      if (!B[m.build]) return; const go = m.go && me.round !== m.round; me.ends = Date.now() + m.ms; clearInterval(timer); timer = setInterval(tickStudent, 250); if (me.round === m.round && me.state === 'live') return tickStudent(); me.state = 'live'; me.round = m.round; me.rank = 0; me.shown = false;
      play(m.build, { clock: true, count: go, no: m.round, score: true, tick: tickStudent, begin(r, placed) { me.shown = false; me.rank = 0; net && net.send({ k: 'try', round: me.round, placed, guess: r.guess }); }, done() { if (me) { me.shown = true; if (me.rank) toast(`지금 ${me.rank}등`); } return { coin: 0 }; } });
    } else if (m.k === 'rank') { const ch = m.rank !== me.rank; me.rank = m.rank; if (me.shown && ch) toast(`지금 ${m.rank}등`); }
    else if (m.k === 'end') { clearInterval(timer); me.state = 'lobby'; SFX.end(); wait(m.rank ? `${m.rank}등` : '시간이 끝났어요', m.rank ? `${m.pts}점 · 다음 판을 기다려요` : '다음 판에 다시 도전해요'); }
  }

  window.APP = { home, solo, rounds, shop, get store() { return store; }, lesson, play, get view() { return view; }, get room() { return room; }, get me() { return me; } };
  const e0 = epoch, boot = () => { setTimeout(WORLD.rest, 2500); if (e0 !== epoch) return; if (params.get('room')) join(); else home(); };
  Promise.race([Promise.all([WORLD.ready, WORLD.load('river')]).catch(() => {}), new Promise(r => setTimeout(r, 15000))]).then(boot);
})();
