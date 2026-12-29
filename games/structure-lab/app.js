/* 화면 흐름: 혼자 하기, 수업 모드, 실시간 대결 */
(function () {
  'use strict';
  const C = CORE, { B, ROUNDS, CHAPTERS, PIECES } = C, ui = document.getElementById('ui'), KEY = 'structure-lab-v1';
  const params = new URLSearchParams(location.search), esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const I = { back: '<path d="M15 5l-7 7 7 7"/>', undo: '<path d="M9 7L4 12l5 5M4 12h10a5 5 0 010 10"/>', sound: '<path d="M4 9v6h4l5 4V5L8 9zM17 9a4 4 0 010 6"/>', mute: '<path d="M4 9v6h4l5 4V5L8 9zM17 9l5 6M22 9l-5 6"/>', full: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>' };
  const icon = (n, label, act) => `<button class="icon" data-a="${act || n}" aria-label="${label}"><svg viewBox="0 0 24 24">${I[n]}</svg></button>`;
  const stars = n => `<span class="stars" aria-label="별 ${n}개">${[0, 1, 2].map(i => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>`;
  const img = id => `assets/${id}.webp`;
  let store = { best: {}, why: {} }; try { store = Object.assign(store, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (_) {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (_) {} };

  let view = null, acts = {}, keys = null, epoch = 0;
  const cbs = { place() {}, remove() {}, tap() {}, miss() {}, land() { SFX.put(); }, thud() { SFX.thud(); } };
  try { view = new View(document.getElementById('gl'), Object.fromEntries(Object.keys(cbs).map(k => [k, (...a) => cbs[k](...a)]))); }
  catch (e) { ui.innerHTML = '<div class="scr join"><div class="wait"><h2>3D 화면을 열 수 없어요</h2><p>크롬이나 웨일 최신 버전에서 다시 열어 주세요.</p></div></div>'; return; }

  /* 화면 바꾸기 */
  function screen(html, a, o) {
    epoch++; o = o || {}; document.body.classList.toggle('flat', !!o.flat); view.paused = !!o.flat; view.auto = !!o.auto; view.shift = o.shift === undefined ? 0 : o.shift; view.side = o.side || 0; view.tapOnly = !!o.tapOnly; view.enabled = !!o.edit; if (view.armed) view.arm(null); if (view.held) view.drop();
    Object.assign(cbs, { place() {}, remove() {}, tap() {}, miss() {} }); keys = o.keys || null; acts = a || {}; ui.innerHTML = html; return ui.firstElementChild;
  }
  ui.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; SFX.unlock(); const f = acts[b.dataset.a]; if (f) { SFX.pick(); f(b.dataset.v, b); } });
  addEventListener('keydown', e => { if (e.target.tagName === 'INPUT' || e.repeat) return; if (keys && keys[e.key]) { e.preventDefault(); keys[e.key](); } });
  let tt; const toast = m => { if (!m) return; const t = document.getElementById('toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 1900); };
  const alive = e => e === epoch;

  /* ───────── 첫 화면 ───────── */
  const FULL = () => { const d = document; d.fullscreenElement ? d.exitFullscreen() : d.documentElement.requestFullscreen && d.documentElement.requestFullscreen().catch(() => {}); };
  function home() {
    const show = ['suspension', 'dapo', 'arch', 'gothic'], id = show[Math.floor(Math.random() * show.length)]; leaveNet();
    view.load(B[id], B[id].good); view.zoom = 1.12; Object.values(view.env).forEach(g => { if (g.userData.frame) g.visible = false; });
    screen(`<div class="scr home"><h1><em>버텨라!</em> 구조물 실험실</h1><div class="tr">${icon(SFX.muted() ? 'mute' : 'sound', '소리', 'snd')}</div>
      <div class="row"><button class="btn main" data-a="solo">혼자 하기</button><button class="btn" data-a="join">대결 참가</button><button class="btn" data-a="teach">선생님</button></div></div>`,
    { solo: () => rounds(), join: () => join(), teach, snd: () => { SFX.toggle(); home(); } }, { auto: true, shift: 0.1 });
  }
  function teach() {
    screen(`<div class="scr pickpage"><div class="bar">${icon('back', '뒤로')}<h2>선생님</h2>${icon('full', '전체 화면')}</div><div class="tiles c2">
      <button class="tile" data-a="cls"><img src="${img('roman')}" alt=""><b>수업 모드</b></button><button class="tile" data-a="host"><img src="${img('truss')}" alt=""><b>실시간 대결</b></button></div></div>`,
    { back: home, full: FULL, cls: classHome, host: () => host() }, { flat: true });
  }

  /* ───────── 판 고르기 ───────── */
  const tile = (a, v, id, name, extra) => `<button class="tile" data-a="${a}" data-v="${v}"><img src="${img(id)}" alt="" loading="lazy"><b>${esc(name)}${extra || ''}</b></button>`;
  const bestOf = r => Math.max(0, ...r.ids.map(i => (store.best[i] || {}).stars || 0));
  function rounds() {
    const any = Object.keys(store.best).length;
    screen(`<div class="scr pickpage"><div class="bar">${icon('back', '뒤로')}<h2>무엇을 쌓을까요?</h2>${any ? '<button class="btn" data-a="rec" style="font-size:1em">기록 저장</button>' : ''}</div><div class="tiles">${ROUNDS.map(r => tile('go', r.i, r.ids[0], r.name, stars(bestOf(r)))).join('')}</div></div>`,
      { back: home, rec: saveRecord, go: i => { const r = ROUNDS[i]; r.ids.length > 1 ? variants(r) : solo(r.ids[0], r.i); } }, { flat: true });
  }
  function variants(r, done, back) {
    screen(`<div class="scr pickpage"><div class="bar">${icon('back', '뒤로')}<h2>하나를 고르세요</h2></div><div class="tiles c${r.ids.length}">${r.ids.map(i => tile('go', i, i, B[i].name, done ? '' : stars((store.best[i] || {}).stars || 0))).join('')}</div></div>`,
      { back: back || rounds, go: id => done ? done(id) : solo(id, r.i) }, { flat: true });
  }
  function solo(id, ri, keep) {
    const next = ROUNDS[ri + 1];
    play(id, { back: rounds, done(res) { const o = store.best[id]; if (!o || res.stars > o.stars || (res.stars === o.stars && res.held > o.held)) store.best[id] = { stars: res.stars, held: res.held }; save(); },
      next: next ? () => (next.ids.length > 1 ? variants(next) : solo(next.ids[0], next.i)) : rounds, nextName: next ? '다음 판' : '판 고르기' }, keep);
  }

  /* ───────── 쌓기 → 예상 → 실험 → 결과 ───────── */
  const thumbs = {};
  function play(id, ctx, keep) {
    const b = B[id], order = Object.keys(keep || {}), need = b.tray.map(t => t[0]).filter(t => !thumbs[t]);
    if (need.length) Object.assign(thumbs, View.thumbs(need.map(t => [t, b])));
    view.load(b, keep);
    const left = t => b.tray.find(o => o[0] === t)[1] - Object.values(view.placed).filter(v => v === t).length;
    const root = screen(`<div class="scr"><div class="tl">${ctx.back ? icon('back', '나가기') : ''}</div><div class="ask">${esc(b.ask)}</div><div class="tr">${ctx.clock ? '<span class="pill" id="clk"></span>' : ''}</div>
      <div class="tray"><div class="parts">${b.tray.map(([t]) => `<div class="part tap" role="button" tabindex="0" data-t="${t}" aria-label="${PIECES[t]}"><img src="${thumbs[t]}" alt="" draggable="false"><span>${PIECES[t]}</span><i></i></div>`).join('')}</div>
      <div class="side">${icon('undo', '되돌리기')}<button class="btn main" data-a="test">실험하기</button></div></div></div>`,
    { back: ctx.back, undo: () => { for (let i = order.length - 1; i >= 0; i--) if (view.placed[order[i]] && C.canRemove(b, view.placed, order[i])) { view.take(order[i]); order.splice(i, 1); break; } sync(); },
      test: () => { if (!C.isReady(b, view.placed)) { SFX.no(); return toast(b.mainMsg); } predict(id, ctx, { ...view.placed }); } }, { edit: true, shift: 0.5 });
    if (ctx.tick) ctx.tick();
    const parts = [...root.querySelectorAll('.part')], mark = t => parts.forEach(p => p.classList.toggle('on', p.dataset.t === t));
    const sync = () => { parts.forEach(p => { const n = left(p.dataset.t); p.querySelector('i').textContent = n; p.classList.toggle('out', n < 1); }); root.querySelector('[data-a=test]').disabled = !Object.keys(view.placed).length; };
    const stop = () => { view.arm(null); mark(null); };
    cbs.place = sid => { order.push(sid); sync(); hideHand(); }; cbs.remove = sid => { const i = order.indexOf(sid); if (i >= 0) order.splice(i, 1); sync(); }; cbs.miss = why => { sync(); if (why) { SFX.no(); toast(why); } };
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
    cbs.tap = sid => { if (!sid || done) return; done = true; SFX.pick(); view.tint([sid], '#ffb400', 0.5); const e = epoch; setTimeout(() => { if (alive(e)) { view.tint(null); test(id, ctx, placed, sid); } }, 520); };
  }

  async function test(id, ctx, placed, guess) {
    const b = B[id], r = C.judge(b, placed, guess); let n = 0, busy = true; ctx.begin && ctx.begin(r, placed);
    const root = screen(`<div class="scr"><div class="count"><b>0</b><small>/ ${b.goal}개</small></div><div class="tr">${ctx.clock ? '<span class="pill" id="clk"></span>' : ''}</div><div class="foot"><button class="btn main" data-a="up">${b.load} 올리기</button></div></div>`, { up: () => add() }, { shift: 0.22, keys: { ' ': () => add(), Enter: () => add() } });
    const e = epoch; if (ctx.tick) ctx.tick(); view.startTest(r); await view.wait(750); if (!alive(e)) return; busy = false;
    async function add() {
      if (busy) return; busy = true; const k = n; n++; SFX.load(k); await view.addLoad(k); if (!alive(e)) return;
      if (n > r.held) { root.querySelector('.foot').remove(); view.stress(1); SFX.creak(); await view.wait(420); if (!alive(e)) return; SFX.crash(); await view.collapse(); if (alive(e)) result(id, ctx, placed, r); return; }
      const c = root.querySelector('.count'); c.querySelector('b').textContent = n; view.stress(n / Math.max(1, r.held + 0.4)); if (n / (r.held + 0.4) >= 0.7) SFX.creak();
      if (n === b.goal) { c.classList.add('ok'); SFX.good(); } busy = false;
    }
  }

  function result(id, ctx, placed, r) {
    const b = B[id]; ctx.done && ctx.done(r, placed);
    view.load(b, placed); Object.values(view.env).forEach(g => { if (g.userData.frame) g.visible = false; }); view.info = r; view.zoom = 1.22; const weak = r.weak.some(i => view.placed[i] && view.placed[i] !== 'roof'); view.tint(r.weak, '#ff2a10', 0.4); view.showPaths(true);
    const kinds = view.kinds(), real = r.ok && b.real;
    screen(`<div class="scr">${kinds.length || weak ? `<div class="ask legend">${kinds.includes('push') ? '<span>누르는 힘</span>' : ''}${kinds.includes('pull') ? '<span class="pull">당기는 힘</span>' : ''}${weak ? '<span class="weak">가장 약한 곳</span>' : ''}</div>` : ''}<div class="tr">${ctx.clock ? '<span class="pill" id="clk"></span>' : ''}</div>
      <div class="res"><div class="top">${r.held}개 ${r.ok ? '성공' : '버팀'} ${ctx.score ? `<span>${r.pts}점</span>` : stars(r.stars)}</div><p>${esc(r.ok ? b.idea || `부재 ${r.used}개로 ${r.held}개를 버텼어요` : r.style || r.why)}</p>${real ? `<p class="sm">${esc(real[0])} · ${esc(real[1])}</p>` : ''}
      ${b.free && r.ok && !ctx.score ? `<input id="why" maxlength="60" placeholder="이 구조를 고른 까닭" value="${esc(store.why[id] || '')}">` : ''}
      <div class="row"><button class="btn ${r.ok ? '' : 'main'}" data-a="again">고쳐 쌓기</button>${ctx.next ? `<button class="btn ${r.ok ? 'main' : ''}" data-a="next">${ctx.nextName}</button>` : ''}</div></div></div>`,
    { again: () => play(id, ctx, placed), next: ctx.next }, { shift: 0.95 });
    if (ctx.tick) ctx.tick(); if (r.ok) [0, 1, 2].slice(0, r.stars).forEach(i => setTimeout(() => SFX.star(i), 150 + i * 160));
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
      { back: teach, full: FULL, go: i => classList(+i) }, { flat: true });
  }
  function classList(i) {
    const c = CHAPTERS[i]; if (c.lessons.length === 1) return lesson(c.lessons[0], classHome);
    screen(`<div class="scr pickpage"><div class="bar">${icon('back', '뒤로')}<h2>${c.name}</h2>${icon('full', '전체 화면')}</div><div class="tiles c${Math.min(3, c.lessons.length)}">${c.lessons.map(id => tile('go', id, id, B[id].name.replace('단순교와 ', ''))).join('')}</div></div>`,
      { back: classHome, full: FULL, go: id => lesson(id, () => classList(i)) }, { flat: true });
  }
  function lesson(id, back) {
    const b = B[id], steps = b.say.flatMap(([ids, t]) => ids.map(s => [s, t])); let k = 0;
    const draw = () => {
      const st = steps[k];
      screen(`<div class="scr"><div class="tl">${icon('back', '나가기')}</div><div class="ask">${esc(b.name.replace('단순교와 ', ''))}</div><div class="say">${esc(st[1])}</div><div class="foot">${icon('undo', '하나 빼기')}<button class="btn main" data-a="next">쌓기</button></div></div>`,
        { back, next: go, undo }, { shift: 0.85, edit: true, tapOnly: true, keys: { ' ': go, Enter: go, ArrowRight: go, PageDown: go, ArrowLeft: undo, PageUp: undo } });
      cbs.tap = go; view.clearHint(); view.showHint(st[0], b.good[st[0]]);
    };
    const go = () => { if (k >= steps.length) return; const [s] = steps[k]; view.clearHint(); view.put(s, b.good[s], 'fly'); k++; if (k < steps.length) { const same = steps[k][1] === steps[k - 1][1]; if (same) { view.showHint(steps[k][0], b.good[steps[k][0]]); } else draw(); } else setTimeout(() => lessonTest(id, back, false), 620); };
    const undo = () => { if (!k) return; k--; view.take(steps[k][0]); draw(); };
    view.load(b); view.zoom = 1.22; draw();
  }
  function lessonTest(id, back, weak) {
    const b = B[id], pl = weak ? b.alt : b.good, r = C.judge(b, pl); let n = 0, busy = false, over = false, path = false;
    if (weak || view.bodies || Object.keys(view.placed).length !== Object.keys(pl).length || view.loads.length) view.load(b, pl); view.zoom = b.ch === 2 ? 1.4 : 1.22;
    const root = screen(`<div class="scr"><div class="tl">${icon('back', '나가기')}</div><div class="count"><b>0</b><small>개</small></div><div class="say">${esc(weak ? b.altName + '. 얼마나 버틸까요?' : b.idea)}</div>
      <div class="foot"><button class="btn" data-a="path">힘의 길</button><button class="btn main" data-a="up">${b.load} 올리기</button><button class="btn" data-a="alt">${weak ? '처음 구조로' : esc(b.altName)}</button></div></div>`,
    { back, up: () => add(), alt: () => lessonTest(id, back, !weak), path: () => { path = !path; view.showPaths(path && !view.bodies); legend(); } }, { shift: 0.8, keys: { ' ': () => add(), Enter: () => add(), ArrowRight: () => add(), PageDown: () => add() } });
    const e = epoch, say = root.querySelector('.say'), base = say.textContent, legend = () => { const q = view.kinds(); if (path) say.innerHTML = `<div class="legend">${q.includes('push') ? '<span>누르는 힘</span>' : ''}${q.includes('pull') ? '<span class="pull">당기는 힘</span>' : ''}</div>`; else say.textContent = base; };
    view.startTest(r);
    async function add() {
      if (busy) return; if (over) return lessonTest(id, back, weak); busy = true; const i = n; n++; SFX.load(i); await view.addLoad(i); if (!alive(e)) return;
      if (n > r.held) { view.showPaths(false); path = false; view.stress(1); SFX.creak(); await view.wait(420); if (!alive(e)) return; SFX.crash(); say.textContent = (r.held ? r.held + '개까지 버텼어요. ' : '하나도 버티지 못했어요. ') + r.why; await view.collapse(); if (!alive(e)) return; over = true; busy = false; root.querySelector('[data-a=up]').textContent = '다시 하기'; root.querySelector('[data-a=path]').disabled = true; return; }
      root.querySelector('.count b').textContent = n; view.stress(n / Math.max(1, r.held + 0.4)); if (n / (r.held + 0.4) >= 0.7) SFX.creak(); busy = false;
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
  const startMsg = () => ({ k: 'start', build: room.build, round: room.n, ms: Math.max(0, room.ends - Date.now()) });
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
    Object.assign(room, { build: id, state: 'live', n: room.n + 1, ends: Date.now() + room.mins * 60000 + 800 }); room.players.forEach(p => Object.assign(p, { pts: 0, held: 0, done: false, ok: false, placed: null, at: 0, tries: 0 })); keepHost(); tellAll(startMsg()); live();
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
  function live() {
    const root = screen(`<div class="scr board"><div class="bar"><h2>${esc(B[room.build].name)}</h2><span class="clock"></span><button class="btn" data-a="stop" style="font-size:1em">끝내기</button></div><div class="rows"></div></div>`, { stop: finish }, { flat: true });
    room.draw = board(root, p => p.done ? p.pts : -1, '쌓는 중'); refresh(); const c = root.querySelector('.clock');
    const t = () => { if (!room) return; const ms = room.ends - Date.now(); c.textContent = mmss(Math.min(ms, room.mins * 60000)); c.classList.toggle('hot', ms < 30000); if (ms <= 0) finish(); }; clearInterval(timer); timer = setInterval(t, 250); t();
  }
  async function finish() {
    if (!room || room.state !== 'live') return; clearInterval(timer); room.state = 'end'; room.draw = null; const l = order(p => p.done ? p.pts : -1);
    l.forEach((p, i) => { p.total += p.done ? p.pts : 0; tell(p, { k: 'end', rank: p.done ? i + 1 : 0, n: l.length, pts: p.done ? p.pts : 0 }); }); keepHost(); SFX.good();
    const b = B[room.build], w = l.find(p => p.done && p.placed), top = l.filter(p => p.done).slice(0, 3); view.load(b, w ? w.placed : {}); view.zoom = 1.3;
    const root = screen(`<div class="scr"><div class="ask">${w ? esc(w.name) + '의 구조물' : '아직 점수가 없어요'}</div><div class="podium">${top.map((p, i) => `<div><span>${i + 1}</span>${esc(p.name)}<small>${p.pts}</small></div>`).join('')}</div>${w ? '<div class="count" style="top:auto;bottom:1.5em"><b>0</b><small>개</small></div>' : ''}
      <div class="foot"><button class="btn" data-a="all">전체 순위</button><button class="btn main" data-a="next">다음 판</button></div></div>`, { all: totals, next: hostPick }, { shift: 0.55, side: 0.16 }); const e = epoch; if (!w) return;
    const r = C.judge(b, w.placed); await view.wait(900); if (!alive(e)) return; view.startTest(r); await view.wait(700);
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
      if (!B[m.build]) return; me.ends = Date.now() + m.ms; clearInterval(timer); timer = setInterval(tickStudent, 250); if (me.round === m.round && me.state === 'live') return tickStudent(); me.state = 'live'; me.round = m.round; me.rank = 0; me.shown = false;
      play(m.build, { clock: true, score: true, tick: tickStudent, begin(r, placed) { me.shown = false; me.rank = 0; net && net.send({ k: 'try', round: me.round, placed, guess: r.guess }); }, done() { if (me) { me.shown = true; if (me.rank) toast(`지금 ${me.rank}등`); } } });
    } else if (m.k === 'rank') { const ch = m.rank !== me.rank; me.rank = m.rank; if (me.shown && ch) toast(`지금 ${m.rank}등`); }
    else if (m.k === 'end') { clearInterval(timer); me.state = 'lobby'; SFX.end(); wait(m.rank ? `${m.rank}등` : '시간이 끝났어요', m.rank ? `${m.pts}점 · 다음 판을 기다려요` : '다음 판에 다시 도전해요'); }
  }

  window.APP = { home, solo, lesson, play, get view() { return view; }, get room() { return room; }, get me() { return me; } };
  if (params.get('room')) join(); else home();
})();
