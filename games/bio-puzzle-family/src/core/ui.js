/* 공통 UI 그리기 도우미 — 2000년대 캐주얼 게임풍 굵은 외곽선·바운스 */
(function () {
  'use strict';
  const BPF = window.BPF;
  const I = BPF.Input;
  const ui = BPF.ui = {};

  ui.path = function (ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  };
  ui.round = function (ctx, x, y, w, h, r, fill, stroke, lw) {
    ui.path(ctx, x, y, w, h, r);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.lineWidth = lw || 3; ctx.strokeStyle = stroke; ctx.stroke(); }
  };
  ui.grad = function (ctx, y0, y1, c0, c1) { const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, c0); g.addColorStop(1, c1); return g; };

  /* 굵은 패널: 아래로 살짝 떨어진 그림자 + 안쪽 흰 테두리(번짐 그림자는 느려서 쓰지 않는다) */
  ui.panel = function (ctx, x, y, w, h, opt) {
    opt = opt || {};
    const r = opt.r || 22;
    ui.round(ctx, x + 1, y + 7, w - 2, h, r, 'rgba(30,16,70,.24)');
    ui.round(ctx, x, y, w, h, r, opt.fill || '#fffaf0');
    ui.round(ctx, x + 5, y + 5, w - 10, h - 10, Math.max(4, r - 5), null, 'rgba(255,255,255,.95)', 4);
    ui.round(ctx, x, y, w, h, r, null, opt.stroke || '#3a2a6b', opt.lw || 4);
    if (opt.title) ui.pill(ctx, x + w / 2, y, opt.title, opt.titleColor || '#7b5cff', { size: 23, h: 44, min: 160 });
  };
  /* 제목 리본(가운데 기준) */
  ui.pill = function (ctx, cx, cy, txt, color, o) {
    o = o || {};
    const size = o.size || 20, h = o.h || 36, w = Math.max(o.min || 0, ui.measure(txt, size) + size * 2.2);
    ui.round(ctx, cx - w / 2, cy - h / 2 + 4, w, h, h / 2, 'rgba(30,16,70,.28)');
    ui.round(ctx, cx - w / 2, cy - h / 2, w, h, h / 2, ui.grad(ctx, cy - h / 2, cy + h / 2, ui.lighten(color, 0.22), color), '#3a2a6b', o.lw || 4);
    ui.round(ctx, cx - w / 2 + h * 0.35, cy - h / 2 + 5, w - h * 0.7, h * 0.24, h * 0.12, 'rgba(255,255,255,.38)');
    ui.text(ctx, txt, cx, cy + 1, { size, color: o.textColor || '#fff', outline: '#3a2a6b', ow: Math.max(3, size / 5.5) });
    return w;
  };

  /* 글꼴: 굵은 글(제목·버튼·숫자)은 주아체, weight:'normal'인 설명은 기본 고딕 */
  const fontOf = (weight, size) => weight === 'normal' ? `500 ${size}px ${BPF.FONT}` : `${size}px ${BPF.FONT_D}`;
  const mCache = new Map();
  ui.measure = function (s, size, weight) {
    const ctx = BPF.ctx, f = fontOf(weight || 'bold', size), key = f + '|' + s;
    let w = mCache.get(key); if (w != null) return w;
    ctx.save(); ctx.font = f; w = ctx.measureText(s).width; ctx.restore();
    if (mCache.size > 3000) mCache.clear(); mCache.set(key, w); return w;
  };
  if (document.fonts && document.fonts.ready) { document.fonts.ready.then(() => mCache.clear()); if (document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', () => mCache.clear()); }
  /* 외곽선 텍스트. maxW를 주면 넘치지 않게 글자를 줄인다 */
  ui.text = function (ctx, s, x, y, o) {
    o = o || {};
    let size = o.size || 20;
    if (o.maxW) while (size > 9 && ui.measure(s, size, o.weight) > o.maxW) size--;
    ctx.save();
    ctx.font = fontOf(o.weight, size);
    ctx.textAlign = o.align || 'center'; ctx.textBaseline = o.base || 'middle';
    if (o.alpha != null) ctx.globalAlpha *= o.alpha;
    if (o.outline) { ctx.lineJoin = 'round'; ctx.lineWidth = o.ow || Math.max(3, size / 6); ctx.strokeStyle = o.outline; ctx.strokeText(s, x, y); }
    ctx.fillStyle = o.color || '#2d2350';
    ctx.fillText(s, x, y);
    ctx.restore();
  };
  /* 줄바꿈 텍스트 — 반환: 사용한 높이 */
  ui.wrap = function (ctx, s, x, y, maxW, o) {
    o = o || {};
    const size = o.size || 18, lh = o.lh || size * 1.45;
    ctx.save();
    ctx.font = o.display ? `${size}px ${BPF.FONT_D}` : `${o.weight === 'bold' ? 'bold' : '500'} ${size}px ${BPF.FONT}`;
    ctx.fillStyle = o.color || '#2d2350'; ctx.textAlign = o.align || 'left'; ctx.textBaseline = 'top';
    const paras = String(s).split('\n');
    let yy = y;
    paras.forEach(p => {
      let line = '';
      const chars = p.split(/(\s+)/);
      // 한글은 공백 단위가 길 수 있으므로 글자 단위로도 자름
      const tokens = [];
      chars.forEach(c => { if (ctx.measureText(c).width > maxW) tokens.push(...c.split('')); else tokens.push(c); });
      tokens.forEach(t => {
        const test = line + t;
        if (ctx.measureText(test).width > maxW && line) { if (!o.dry) ctx.fillText(line.trimEnd(), x, yy); yy += lh; line = t.trimStart(); }
        else line = test;
      });
      if (!o.dry) ctx.fillText(line, x, yy); yy += lh;
    });
    ctx.restore();
    return yy - y;
  };
  /* 상자 높이 안에 들어갈 때까지 글자 크기를 줄여 줄바꿈 (넘치면 잘라냄) */
  ui.fitWrap = function (ctx, s, x, y, maxW, maxH, o) {
    o = Object.assign({}, o || {});
    let size = o.size || 16;
    const ratio = (o.lh || size * 1.35) / size;
    for (; size > 10; size--) {
      if (ui.wrap(ctx, s, x, y, maxW, Object.assign({}, o, { size, lh: size * ratio, dry: true })) <= maxH + 1) break;
    }
    ctx.save(); ctx.beginPath(); ctx.rect(o.align === 'center' ? x - maxW / 2 - 2 : x - 2, y - 2, maxW + 4, maxH + 4); ctx.clip();
    let ty = y;
    if (o.valign === 'middle') { // 세로 가운데 정렬
      const th = ui.wrap(ctx, s, x, y, maxW, Object.assign({}, o, { size, lh: size * ratio, dry: true }));
      ty = y + Math.max(0, (maxH - th) / 2);
    }
    const h = ui.wrap(ctx, s, x, ty, maxW, Object.assign({}, o, { size, lh: size * ratio }));
    ctx.restore();
    return h;
  };

  /* 즉시모드 버튼. 반환 true = 이번 프레임 클릭 */
  ui.button = function (ctx, x, y, w, h, label, o) {
    o = o || {};
    const r = { x, y, w, h };
    const disabled = !!o.disabled;
    const blocked = ui.modal && !ui._inModal;
    const hover = !disabled && !blocked && BPF.inRect(I.mx, I.my, r);
    const pressed = hover && I.mdown && BPF.inRect(I.px, I.py, r);
    const focus = !!o.focus;
    const base = o.color || '#ffb648';
    const bob = (focus && !disabled) ? Math.sin(BPF.time * 6) * 2 : 0;
    const yy = y + (pressed ? 5 : 0) + bob;
    ctx.save();
    if (!pressed) ui.round(ctx, x, yy + 6, w, h, o.r || 16, disabled ? '#8f88a8' : ui.darken(base, 0.42), '#3a2a6b', 4); // 두께가 있는 버튼
    const g = ctx.createLinearGradient(0, yy, 0, yy + h);
    const c = disabled ? '#b9b3c9' : base;
    g.addColorStop(0, ui.lighten(c, hover ? 0.35 : 0.22)); g.addColorStop(1, c);
    ui.round(ctx, x, yy, w, h, o.r || 16, g, focus ? '#ffffff' : '#3a2a6b', focus ? 5 : 4);
    if (focus) ui.round(ctx, x - 4, yy - 4, w + 8, h + 8, (o.r || 16) + 4, null, '#3a2a6b', 3);
    // 광택
    ctx.globalAlpha = 0.35; ui.round(ctx, x + 6, yy + 5, w - 12, h * 0.32, 10, '#fff'); ctx.globalAlpha = 1;
    let tx = x + w / 2;
    if (o.icon) {
      const isz = o.isz || Math.min(h - 12, 40);
      const lw = label ? Math.min(w - 24 - isz, ui.measure(label, o.size || 20)) : 0;
      const total = isz + (label ? 8 + lw : 0);
      const ix = x + w / 2 - total / 2;
      BPF.drawImg(ctx, o.icon, ix, yy + (h - isz) / 2, isz, isz, { noFallback: true });
      tx = ix + isz + 8 + lw / 2;
    }
    if (label) ui.text(ctx, label, tx, yy + h / 2 + 1, { size: o.size || 20, maxW: w - 16 - (o.icon ? (o.isz || Math.min(h - 12, 40)) + 8 : 0), color: disabled ? '#6d6780' : (o.textColor || '#fff'), outline: disabled ? null : (o.outline || '#3a2a6b') });
    if (o.badge) { ui.round(ctx, x + w - 26, yy - 10, 34, 24, 12, '#ff4d6d', '#3a2a6b', 3); ui.text(ctx, o.badge, x + w - 9, yy + 2, { size: 14, color: '#fff' }); }
    ctx.restore();
    if (hover && !disabled) BPF.canvas.style.cursor = 'pointer';
    if (!disabled && !blocked && I.clicked && BPF.inRect(I.cx, I.cy, r) && BPF.inRect(I.px, I.py, r) && !I.consumed) {
      I.consume(); BPF.audio.sfx('click'); return true;
    }
    return false;
  };
  ui.hit = function (r) { return !(ui.modal && !ui._inModal) && I.clicked && !I.consumed && BPF.inRect(I.cx, I.cy, r) && BPF.inRect(I.px, I.py, r); };
  ui.hover = function (r) { return BPF.inRect(I.mx, I.my, r); };

  ui.darken = function (hex, a) {
    const n = parseInt(hex.slice(1), 16);
    return `rgb(${Math.round((n >> 16) * (1 - a))},${Math.round(((n >> 8) & 255) * (1 - a))},${Math.round((n & 255) * (1 - a))})`;
  };
  ui.lighten = function (hex, a) {
    const n = parseInt(hex.slice(1), 16);
    let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    r = Math.round(r + (255 - r) * a); g = Math.round(g + (255 - g) * a); b = Math.round(b + (255 - b) * a);
    return `rgb(${r},${g},${b})`;
  };

  /* 게이지 */
  ui.gauge = function (ctx, x, y, w, h, v, max, color, label) {
    ui.round(ctx, x, y, w, h, h / 2, '#3b3165', '#3a2a6b', 3);
    const t = BPF.clamp(v / max, 0, 1);
    if (t > 0) {
      ctx.save(); ui.path(ctx, x + 3, y + 3, w - 6, h - 6, (h - 6) / 2); ctx.clip();
      const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, ui.lighten(color, 0.4)); g.addColorStop(1, color);
      ctx.fillStyle = g; ctx.fillRect(x + 3, y + 3, (w - 6) * t, h - 6);
      ctx.restore();
    }
    if (label) ui.text(ctx, label, x + w / 2, y + h / 2 + 1, { size: Math.max(12, h * 0.55), color: '#fff', outline: '#2a1f55' });
  };

  /* 자원 칩 */
  ui.chip = function (ctx, x, y, icon, txt, color) {
    const w = ui.measure(txt, 18) + 52;
    ui.round(ctx, x, y, w, 34, 17, color || 'rgba(255,255,255,.92)', '#3a2a6b', 3);
    if (icon.length <= 2) ui.text(ctx, icon, x + 19, y + 18, { size: 18 });
    else BPF.drawImg(ctx, icon, x + 4, y + 3, 28, 28, { noFallback: true });
    ui.text(ctx, txt, x + 36, y + 18, { size: 18, align: 'left' });
    return w;
  };

  /* 별·반짝이 */
  ui.star = function (ctx, x, y, r, fill, stroke) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r;
      ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    ctx.closePath(); ctx.fillStyle = fill || '#ffd84d'; ctx.fill();
    if (stroke !== false) { ctx.lineWidth = 3; ctx.strokeStyle = stroke || '#3a2a6b'; ctx.stroke(); }
  };

  /* 기본 배경: 밝은 그라데이션 + 떠다니는 방울 */
  ui.bg = function (ctx, c0, c1, bgKey) {
    const g = ctx.createLinearGradient(0, 0, 0, BPF.H);
    g.addColorStop(0, c0 || '#8fd3ff'); g.addColorStop(1, c1 || '#c9b8ff');
    ctx.fillStyle = g; ctx.fillRect(0, 0, BPF.W, BPF.H);
    if (bgKey) {
      ctx.save(); ctx.globalAlpha = 0.28; BPF.drawImg(ctx, bgKey, 0, 0, BPF.W, BPF.H, { stretch: true, noFallback: true }); ctx.restore();
    }
    ctx.save(); ctx.globalAlpha = 0.18; ctx.fillStyle = '#fff';
    for (let i = 0; i < 14; i++) {
      const x = (i * 197 + BPF.time * (10 + i % 5 * 6)) % (BPF.W + 80) - 40;
      const y = (i * 131) % BPF.H + Math.sin(BPF.time + i) * 12;
      ctx.beginPath(); ctx.arc(x, y, 10 + (i % 4) * 9, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  };

  /* 파티클·화면 효과 */
  ui.particles = [];
  const calm = () => BPF.save.data.settings.reduceMotion;
  const push = p => { if (ui.particles.length < 420) ui.particles.push(p); };
  ui.burst = function (x, y, color, n, opt) {
    if (BPF.silent) return;
    n = n || 12; if (calm()) n = Math.ceil(n / 3);
    opt = opt || {};
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, s = BPF.rand(80, opt.speed || 320);
      push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 60, life: BPF.rand(0.45, 0.95), t: 0, color: color || '#ffd84d', r: BPF.rand(3, 7), star: opt.star && Math.random() < 0.5, rot: Math.random() * 6 });
    }
    if (n >= 10) ui.ring(x, y, color || '#ffd84d', 26 + n * 2);
  };
  ui.ring = function (x, y, color, r) { if (!BPF.silent && !calm()) push({ x, y, vx: 0, vy: 0, life: 0.42, t: 0, ring: r || 60, color }); };
  ui.confetti = function (n, x0, x1) {
    if (BPF.silent) return; if (calm()) n = Math.ceil(n / 4);
    for (let i = 0; i < n; i++) push({ x: BPF.rand(x0 || 40, x1 || 980), y: BPF.rand(-60, 60), vx: BPF.rand(-60, 60), vy: BPF.rand(60, 220), life: BPF.rand(1.6, 2.8), t: 0, paper: 1, w: BPF.rand(7, 13), h: BPF.rand(5, 9), rot: Math.random() * 6, vr: BPF.rand(-7, 7), color: BPF.pick(['#ff5fa0', '#ffd84d', '#47c46b', '#3f8cff', '#b06bff', '#ff9a4d']) });
  };
  ui.bubbles = function (x, y, color, n) {
    if (BPF.silent) return;
    for (let i = 0; i < (calm() ? 2 : n || 6); i++) push({ x: x + BPF.rand(-22, 22), y: y + BPF.rand(-10, 14), vx: BPF.rand(-14, 14), vy: BPF.rand(-90, -40), life: BPF.rand(0.5, 1), t: 0, bub: BPF.rand(3, 8), color: color || '#bff5ff' });
  };
  ui.floatText = function (x, y, txt, color, size) {
    if (BPF.silent) return;
    // 같은 자리에 글자가 겹치지 않게 살짝 위로 밀어 준다
    const near = ui.particles.filter(p => p.text && p.t < 0.35 && Math.abs(p.x - x) < 120 && Math.abs(p.y - y) < 26).length;
    push({ x, y: y - near * 28, vx: 0, vy: -52, life: 1.15, t: 0, text: String(txt), color: color || '#fff', size: size || 26 });
  };
  ui.drawParticles = function (ctx) {
    const dt = BPF.dt;
    for (let i = ui.particles.length - 1; i >= 0; i--) {
      const p = ui.particles[i]; p.t += dt;
      if (p.t > p.life) { ui.particles.splice(i, 1); continue; }
      const k = p.t / p.life;
      if (p.paper) { p.vx += Math.sin(p.t * 5 + p.rot) * 40 * dt; p.vy = Math.min(200, p.vy + 60 * dt); p.rot += p.vr * dt; }
      p.x += p.vx * dt; p.y += p.vy * dt;
      ctx.save(); ctx.globalAlpha = p.paper ? Math.min(1, (1 - k) * 4) : p.text ? Math.min(1, (1 - k) * 2.6) : 1 - k;
      if (p.text) {
        const sc = calm() ? 1 : p.t < 0.22 ? 0.4 + 0.6 * BPF.back(p.t / 0.22) : 1;
        ctx.translate(p.x, p.y); ctx.scale(sc, sc);
        ui.text(ctx, p.text, 0, 0, { size: p.size, color: p.color, outline: '#2a1f55', ow: Math.max(5, p.size / 4) });
      } else if (p.ring) { ctx.lineWidth = 9 * (1 - k) + 1; ctx.strokeStyle = p.color; ctx.beginPath(); ctx.arc(p.x, p.y, p.ring * BPF.ease(k), 0, 7); ctx.stroke(); }
      else if (p.paper) { ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.scale(1, Math.cos(p.t * 8 + p.rot)); ctx.fillStyle = p.color; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); }
      else if (p.bub) { ctx.lineWidth = 2; ctx.strokeStyle = '#fff'; ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, p.y, p.bub, 0, 7); ctx.globalAlpha *= 0.7; ctx.fill(); ctx.stroke(); }
      else {
        p.vy += 500 * dt;
        if (p.star) { ctx.translate(p.x, p.y); ctx.rotate(p.rot + p.t * 4); ui.star(ctx, 0, 0, p.r * 1.7 * (1 - k * 0.5), p.color, false); }
        else { ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (1 - k * 0.6), 0, 7); ctx.fill(); }
      }
      ctx.restore();
    }
  };
  ui.clearParticles = function () { ui.particles.length = 0; };

  /* 모달(확인 팝업) */
  ui.modal = null;
  ui.confirm = function (title, msg, onYes, opt) { BPF.audio.sfx('open'); ui.modal = { title, msg, onYes, opt: opt || {}, t: 0 }; };
  ui.alert = function (title, msg, onOk) { BPF.audio.sfx('open'); ui.modal = { title, msg, onYes: onOk, opt: { okOnly: true }, t: 0 }; };
  ui.drawModal = function (ctx, dt) {
    const m = ui.modal; if (!m) return false;
    m.t += BPF.dt; ui._inModal = true;
    ctx.save(); ctx.fillStyle = 'rgba(20,12,45,.6)'; ctx.fillRect(0, 0, BPF.W, BPF.H); ctx.restore();
    const s = BPF.back(Math.min(1, m.t * 4.5));
    // 글 길이에 맞춰 창 크기를 정한다(긴 글이 버튼과 겹치지 않게)
    const w = m.msg.length > 130 ? 760 : 640, th = ui.wrap(ctx, m.msg, 0, 0, w - 90, { size: 20, lh: 30, dry: true });
    const h = BPF.clamp(th + 172, 250, 640), x = BPF.W / 2 - w / 2, y = BPF.H / 2 - h / 2 + (1 - s) * 40;
    ui.panel(ctx, x, y, w, h, { title: m.title });
    ui.fitWrap(ctx, m.msg, x + 45, y + 48, w - 90, h - 150, { size: 20, lh: 30, weight: 'bold', valign: 'middle' });
    const yes = m.opt.yes || (m.opt.okOnly ? '확인' : '예');
    let done = false;
    if (m.opt.okOnly) {
      if (ui.button(ctx, x + w / 2 - 90, y + h - 80, 180, 56, yes, { color: '#47c46b', focus: true }) || (m.t > 0.25 && I.confirm())) { done = true; I.pressed = {}; ui.modal = null; m.onYes && m.onYes(); }
    } else {
      if (ui.button(ctx, x + w / 2 - 200, y + h - 80, 180, 56, yes, { color: '#47c46b', focus: true }) || (m.t > 0.25 && I.confirm())) { done = true; I.pressed = {}; ui.modal = null; m.onYes && m.onYes(); }
      else if (ui.button(ctx, x + w / 2 + 20, y + h - 80, 180, 56, m.opt.no || '아니오', { color: '#ff7a7a' }) || I.key('Escape')) { done = true; ui.modal = null; m.opt.onNo && m.opt.onNo(); }
    }
    if (done) BPF.audio.sfx('close'); else I.consume(); // 아래 화면으로 클릭이 새지 않게
    ui._inModal = false;
    return true;
  };

  /* 이름 입력용 DOM input */
  const inp = document.getElementById('nameInput');
  let inpRect = null;
  ui.showInput = function (x, y, w, h, val, opt) {
    opt = opt || {};
    inp.type = opt.password ? 'password' : 'text'; inp.maxLength = opt.password ? 20 : 8;
    ui.onInputEnter = opt.onEnter || null;
    inpRect = { x, y, w, h }; inp.value = val || ''; inp.style.display = 'block'; ui.layoutInput(); setTimeout(() => inp.focus(), 50);
  };
  ui.hideInput = function () { inp.style.display = 'none'; inp.type = 'text'; inp.maxLength = 8; ui.onInputEnter = null; inpRect = null; BPF.canvas.focus(); setTimeout(() => window.dispatchEvent(new Event('resize')), 60); };
  inp.addEventListener('keydown', e => { if (e.key === 'Enter' && ui.onInputEnter) { e.preventDefault(); ui.onInputEnter(); } });
  ui.inputValue = function () { return inp.value.trim(); };
  ui.layoutInput = function () {
    if (!inpRect) return;
    const r = BPF.canvas.getBoundingClientRect(), s = r.width / BPF.W;
    inp.style.left = (r.left + inpRect.x * s) + 'px'; inp.style.top = (r.top + inpRect.y * s) + 'px';
    inp.style.width = (inpRect.w * s - 28) + 'px'; inp.style.height = (inpRect.h * s - 20) + 'px';
    inp.style.fontSize = Math.max(14, 26 * s) + 'px';
  };

  /* 상단 공통 바(마을·농장 등) */
  ui.topBar = function (ctx, title, reserve) {
    const d = BPF.save.data;
    ui.round(ctx, 8, 8, BPF.W - 16, 56, 18, 'rgba(255,250,240,.94)', '#3a2a6b', 4);
    BPF.drawImg(ctx, `face_${BPF.save.player}_idle`, 14, 10, 52, 52);
    ui.text(ctx, title, 76, 36, { size: 22, align: 'left', color: '#3a2a6b' });
    let x = BPF.W - 20 - (reserve || 0);
    ui._res = ui._res || {};
    ['bp', 'food', 'research', 'decor'].forEach(k => { if (ui._res[k] != null && ui._res[k] !== d.res[k]) ui._res[k + 'T'] = 0.5; ui._res[k] = d.res[k]; ui._res[k + 'T'] = Math.max(0, (ui._res[k + 'T'] || 0) - BPF.dt); });
    const chips = [['ic_star', `${d.res.bp.toLocaleString()} BP`], ['res_food', `먹이 ${d.res.food}`], ['res_research', `연구 ${d.res.research}`], ['res_decor', `장식 ${d.res.decor}`]];
    for (let i = chips.length - 1; i >= 0; i--) {
      const w = ui.measure(chips[i][1], 18) + 52; x -= w + 6;
      const bt = ui._res[['bp', 'food', 'research', 'decor'][i] + 'T'] || 0; // 값이 바뀌면 통통 튄다
      ui.chip(ctx, x, 19 - Math.sin(bt * 12) * 5 * (bt > 0 ? 1 : 0), chips[i][0], chips[i][1], bt > 0 ? '#fff3a8' : null);
    }
  };
})();
