/* 화면 효과: 불꽃, 별빛, 먼지, 김, 기름, 동전, 하트, 색종이, 충격파 */
const Fx = (() => {
  const cv = document.querySelector('#fx'), c = cv.getContext('2d'), K = 1.5; cv.width = 1280 * K; cv.height = 800 * K;
  const rnd = (a, b) => a + Math.random() * (b - a), tau = 6.2832; let P = [], onCoin = () => { };
  const coin = new Image(); coin.src = 'img/ui_coin.webp';
  const tex = (s, f) => { const e = document.createElement('canvas'); e.width = e.height = s; const x = e.getContext('2d'); x.translate(s / 2, s / 2); f(x, s / 2); return e; };
  const soft = (...st) => (x, r) => { const g = x.createRadialGradient(0, 0, 0, 0, 0, r); st.forEach(([o, k]) => g.addColorStop(o, k)); x.fillStyle = g; x.beginPath(); x.arc(0, 0, r, 0, 7); x.fill(); };
  const T = {
    glow: tex(128, soft([0, 'rgba(255,250,220,1)'], [.22, 'rgba(255,208,96,.75)'], [.55, 'rgba(255,140,40,.2)'], [1, 'rgba(255,120,20,0)'])),
    star: tex(128, (x, r) => { soft([0, 'rgba(255,250,215,.9)'], [.3, 'rgba(255,226,130,.28)'], [1, 'rgba(255,220,120,0)'])(x, r); x.fillStyle = '#fffdf0'; x.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * tau, q = i % 2 ? r * .1 : r * .92; x.lineTo(Math.cos(a) * q, Math.sin(a) * q); } x.fill(); }),
    puff: tex(160, (x, r) => { for (let i = 0; i < 9; i++) { x.save(); const a = i / 8 * tau, d = i ? r * .42 : 0; x.translate(Math.cos(a) * d, Math.sin(a) * d); soft([0, 'rgba(255,250,238,.5)'], [.6, 'rgba(255,248,232,.24)'], [1, 'rgba(255,248,232,0)'])(x, r * .56); x.restore(); } }),
    dust: tex(160, (x, r) => { for (let i = 0; i < 9; i++) { x.save(); const a = i / 8 * tau, d = i ? r * .42 : 0; x.translate(Math.cos(a) * d, Math.sin(a) * d); soft([0, 'rgba(226,196,150,.5)'], [.6, 'rgba(214,180,132,.24)'], [1, 'rgba(214,180,132,0)'])(x, r * .56); x.restore(); } }),
    drop: tex(64, (x, r) => { const g = x.createLinearGradient(-r, -r, r, r); g.addColorStop(0, '#ffe28a'); g.addColorStop(.5, '#f3a91b'); g.addColorStop(1, '#b56a08'); x.fillStyle = g; x.beginPath(); x.moveTo(0, -r * .95); x.bezierCurveTo(r * .2, -r * .4, r * .62, 0, r * .62, r * .36); x.arc(0, r * .36, r * .62, 0, Math.PI); x.bezierCurveTo(-r * .62, 0, -r * .2, -r * .4, 0, -r * .95); x.fill(); x.fillStyle = 'rgba(255,255,255,.75)'; x.beginPath(); x.ellipse(-r * .22, r * .22, r * .1, r * .2, .5, 0, 7); x.fill(); }),
    water: tex(64, (x, r) => { const g = x.createLinearGradient(-r, -r, r, r); g.addColorStop(0, '#f2fdff'); g.addColorStop(1, '#4cb4e0'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, r * .6, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(-r * .2, -r * .22, r * .14, 0, 7); x.fill(); }),
    heart: tex(128, (x, r) => { const p = k => { x.beginPath(); x.moveTo(0, r * .74 * k); x.bezierCurveTo(-r * 1.25 * k, -r * .1 * k, -r * .62 * k, -r * .95 * k, 0, -r * .32 * k); x.bezierCurveTo(r * .62 * k, -r * .95 * k, r * 1.25 * k, -r * .1 * k, 0, r * .74 * k); }; x.shadowColor = 'rgba(90,20,10,.5)'; x.shadowBlur = 8; p(1); x.fillStyle = '#fff'; x.fill(); x.shadowBlur = 0; const g = x.createLinearGradient(0, -r, 0, r); g.addColorStop(0, '#ff8d8d'); g.addColorStop(1, '#df2f3a'); p(.8); x.fillStyle = g; x.fill(); x.fillStyle = 'rgba(255,255,255,.7)'; x.beginPath(); x.ellipse(-r * .3, -r * .32, r * .09, r * .17, .7, 0, 7); x.fill(); }),
  };
  const col = ['#ffc737', '#15a396', '#e8492a', '#fff5dc', '#4a8fd0', '#ff8fb0'];
  const MAKE = {   // (x, y, i) → 입자
    spark: (x, y) => { const a = rnd(0, tau), v = rnd(180, 640); return { x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .8 - 150, g: 1500, life: rnd(.3, .75), r: rnd(1.6, 3.4), fl: y + rnd(60, 100) }; },
    star: (x, y) => { const a = rnd(0, tau), d = rnd(30, 135); return { x: x + Math.cos(a) * d * 1.1, y: y + Math.sin(a) * d * .75, vx: Math.cos(a) * 26, vy: Math.sin(a) * 20 - 16, g: 0, life: rnd(.45, .95), r: rnd(12, 34), wait: rnd(0, .28), w: rnd(-1.5, 1.5) }; },
    puff: (x, y) => ({ x: x + rnd(-62, 62), y: y + rnd(-10, 20), vx: rnd(-16, 16), vy: rnd(-110, -50), g: 0, life: rnd(.8, 1.5), r: rnd(20, 40), a: rnd(0, 6), w: rnd(-.8, .8) }),
    dust: (x, y, i, n) => { const a = i / n * tau, v = rnd(90, 190); return { x: x + Math.cos(a) * 46, y: y + Math.sin(a) * 18, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .32 - 14, g: 0, drag: 3.2, life: rnd(.45, .8), r: rnd(18, 32), a: rnd(0, 6), w: rnd(-1, 1) }; },
    drop: (x, y, i) => ({ x: x + rnd(-5, 5), y, vx: rnd(-16, 10), vy: rnd(40, 140), g: 1300, life: rnd(.3, .42), r: rnd(7, 13), wait: i * .032 }),
    water: (x, y) => ({ x: x + rnd(-50, 50), y: y + rnd(-12, 12), vx: rnd(-90, 90), vy: rnd(-230, -90), g: 900, life: rnd(.4, .65), r: rnd(4, 9) }),
    heart: (x, y, i) => ({ x: x + rnd(-46, 46), y, vx: rnd(-12, 12), vy: rnd(-100, -65), g: 0, life: rnd(1, 1.6), r: rnd(12, 21), wait: i * .13, sway: rnd(0, 6) }),
    coin: (x, y, i) => ({ x: x + rnd(-44, 44), y: y + rnd(-30, 10), life: .8, wait: i * .07, bx: rnd(-190, 190), by: rnd(-280, -110), w: rnd(8, 14), tr: 0 }),
    bit: (x, y) => { const a = rnd(0, tau), v = rnd(.3, 1); return { x, y, vx: Math.cos(a) * v * 620, vy: Math.sin(a) * v * 420 - 320, g: 620, drag: .9, life: rnd(1.4, 2.6), r: rnd(7, 13), c: col[Math.random() * col.length | 0], w: rnd(4, 13), long: Math.random() < .3 }; },
    ring: (x, y) => ({ x, y, life: .42, r: 120 }), rays: (x, y) => ({ x, y, life: .5, r: 150, a: rnd(0, 1) }),
  };
  Object.assign(MAKE, {
    grit: (x, y) => ({ x: x + rnd(-14, 14), y: y + rnd(-10, 10), vx: rnd(-150, 150), vy: rnd(-190, -30), g: 900, life: rnd(.35, .6), r: rnd(2, 5), c: ['#7a3414', '#a24e1d', '#d07a35'][Math.random() * 3 | 0] }),
    zap: (x, y) => { const L = []; let q = x + rnd(-60, 60); for (let v = 0; v <= 1.001; v += .085) { L.push([q, y + v * rnd(400, 420)]); q += rnd(-46, 46); } return { x, y, life: .34, L }; },
    flame: (x, y) => ({ x: x + rnd(-90, 90), y: y + rnd(-10, 30), vx: rnd(-20, 20), vy: rnd(-560, -240), g: -120, life: rnd(.5, 1), r: rnd(34, 84) }),
    burst: (x, y, i, n) => { const a = i / n * tau + rnd(-.1, .1), v = n > 30 ? rnd(330, 460) : rnd(150, 240); return { x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 170, drag: 1.5, life: rnd(.7, 1.15), r: rnd(3, 5) }; },
    rain: (x, y) => ({ x: x + rnd(-120, 120), y: y - rnd(0, 120), vx: rnd(-20, 20), vy: rnd(260, 460), g: 420, life: rnd(1.3, 1.9), r: rnd(16, 27), w: rnd(6, 13) }),
  });
  const spr = (t, p, r, a = 0, sx = 1) => { c.save(); c.translate(p.x, p.y); c.rotate(a); c.scale(sx, 1); c.drawImage(t, -r, -r, r * 2, r * 2); c.restore(); };
  const DRAW = {
    spark(p, k) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = Math.min(1, (1 - k) * 2); spr(T.glow, p, p.r * 4.6); const g = c.createLinearGradient(p.x, p.y, p.x - p.vx * .045, p.y - p.vy * .045); g.addColorStop(0, '#fffbe6'); g.addColorStop(.35, '#ffcf55'); g.addColorStop(1, 'rgba(255,110,20,0)'); c.strokeStyle = g; c.lineWidth = p.r; c.lineCap = 'round'; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - p.vx * .045, p.y - p.vy * .045); c.stroke(); },
    star(p, k) { c.globalCompositeOperation = 'lighter'; const s = Math.sin(k * 3.1416); c.globalAlpha = s; spr(T.star, p, p.r * (.4 + s * .8), p.age * p.w); },
    puff(p, k) { c.globalAlpha = .8 * (1 - k) * Math.min(1, k * 8); spr(T.puff, p, p.r * (1 + k * 1.7), p.a + p.age * p.w); }, dust(p, k) { c.globalAlpha = .85 * (1 - k); spr(T.dust, p, p.r * (1 + k * 1.3), p.a + p.age * p.w); },
    drop(p) { spr(T.drop, p, p.r, Math.atan2(-p.vx, p.vy)); }, water(p, k) { c.globalAlpha = 1 - k * k; spr(T.water, p, p.r); },
    heart(p, k) { c.globalAlpha = Math.min(1, (1 - k) * 3); const s = Math.min(1, p.age * 6); spr(T.heart, { x: p.x + Math.sin(p.age * 4 + p.sway) * 9, y: p.y }, p.r * (s + Math.sin(s * 3.14) * .35), Math.sin(p.age * 5 + p.sway) * .18); },
    coin(p, k) { const e = k * k * (3 - 2 * k), x = p.x + (1048 - p.x) * e + p.bx * Math.sin(k * 3.14), y = p.y + (37 - p.y) * e + p.by * Math.sin(k * 3.14) * .5; const q = { x, y }; c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = .55; spr(T.glow, q, 44); c.restore(); spr(coin, q, 27, 0, Math.cos(p.age * p.w) * .85 + .15); if ((p.tr += 1) % 5 === 0) add('star', x, y, 1, { r: rnd(8, 15), wait: 0, life: .35, x: x + rnd(-10, 10), y: y + rnd(-10, 10) }); },
    bit(p, k) { c.globalAlpha = Math.min(1, (1 - k) * 4); c.translate(p.x, p.y); c.rotate(p.age * p.w); c.scale(1, Math.cos(p.age * p.w * 1.3)); c.fillStyle = p.c; p.long ? c.fillRect(-p.r, -p.r * .16, p.r * 2, p.r * .32) : c.fillRect(-p.r / 2, -p.r / 2, p.r, p.r * .7); c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(-p.r / 2, -p.r / 2, p.r / 2, p.r * .7); },
    ring(p, k) { c.globalCompositeOperation = 'lighter'; const e = 1 - (1 - k) ** 3; c.globalAlpha = (1 - k) * .9; c.strokeStyle = '#ffe9a8'; c.lineWidth = 16 * (1 - k) + 1; c.beginPath(); c.ellipse(p.x, p.y, p.r * e, p.r * e * .62, 0, 0, 7); c.stroke(); c.globalAlpha = (1 - k) ** 2; spr(T.glow, p, p.r * (.7 + e * .5)); },
    rays(p, k) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = (1 - k) * .75; c.translate(p.x, p.y); c.rotate(p.a); const e = 1 - (1 - k) ** 3; for (let i = 0; i < 12; i++) { c.rotate(tau / 12); const a = p.r * (.25 + e * .5), b = p.r * (.55 + e * .75) * (i % 2 ? .8 : 1), w = 9 * (1 - k); c.fillStyle = '#fff0b8'; c.beginPath(); c.moveTo(a, -w); c.lineTo(b, 0); c.lineTo(a, w); c.fill(); } },
  };
  Object.assign(DRAW, {
    grit(p, k) { c.globalAlpha = 1 - k * k; c.fillStyle = p.c; c.fillRect(p.x - p.r / 2, p.y - p.r / 2, p.r, p.r); },
    zap(p, k) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = (1 - k) * (Math.random() < .3 ? .4 : 1); c.lineJoin = 'round'; for (const [w, q] of [[26, 'rgba(120,90,255,.35)'], [11, 'rgba(170,210,255,.8)'], [4.5, '#fff']]) { c.strokeStyle = q; c.lineWidth = w; c.beginPath(); p.L.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); } },
    flame(p, k) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = Math.sin(Math.min(1, k * 1.2) * 3.1416) * .75; spr(T.glow, p, p.r * (1.5 - k)); },
    burst(p, k) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = 1 - k * k; c.strokeStyle = p.c || '#ffd95a'; c.lineWidth = p.r * (1 - k * .6); c.lineCap = 'round'; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - p.vx * .07, p.y - p.vy * .07); c.stroke(); c.globalAlpha *= .8; spr(T.glow, p, p.r * 3); },
    rain(p, k) { c.globalAlpha = Math.min(1, (1 - k) * 5); spr(coin, p, p.r, 0, Math.cos(p.age * p.w) * .85 + .15); },
  });
  function add(kind, x, y, n = 1, o = {}) { if (P.length > 620) return; for (let i = 0; i < n; i++) P.push({ kind, age: 0, ...MAKE[kind](x, y, i, n), ...o }); }
  function step(dt) {
    c.setTransform(K, 0, 0, K, 0, 0); c.clearRect(0, 0, 1280, 800);
    P = P.filter(p => {
      if (p.wait > 0) { p.wait -= dt; return true; } p.age += dt; const k = p.age / p.life; if (k >= 1) { if (p.kind === 'coin') onCoin(); return false; }
      if (p.vx != null) { p.vy += p.g * dt; if (p.drag) { const d = Math.exp(-p.drag * dt); p.vx *= d; p.vy *= d; } p.x += p.vx * dt; p.y += p.vy * dt; if (p.fl && p.y > p.fl && p.vy > 0) { p.y = p.fl; p.vy *= -.42; p.vx *= .7; } }
      c.save(); DRAW[p.kind](p, k); c.restore(); return true;
    });
  }
  return { add, step, set onCoin(f) { onCoin = f; }, get count() { return P.length; } };
})();
