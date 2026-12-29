/* 내려가는 잠수정: 세로로 긴 협곡 그림 위에 잠수정, 탈출 캡슐, 공기 방울을 실제 수심과 인원에 맞춰 그린다 */
(function () {
  'use strict';
  const W = 1280, H = 720, STEP = 860, BX = 850, BY = 318, BH = 430, pic = {}; let asked = false;
  const load = () => { if (asked) return; asked = true; for (const n of ['wall', 'bell', 'bellx', 'pod']) { const m = pic[n] = new Image(); m.src = `img/${n}.webp`; } };
  const ok = m => m && m.complete && m.naturalWidth, R = Math.random, ease = x => x * x * (3 - 2 * x);
  window.dive = function (el) {
    if (el._dive) return el._dive; load(); el.innerHTML = '<canvas width="1280" height="720"></canvas>';
    const g = el.firstChild.getContext('2d'), S = { at: 2, from: 2, to: 2, t0: 0, ms: 1, broke: 0, pods: [], bub: [], last: 0, run: false };
    const air = (x, y, n, v, sp) => { for (let i = 0; i < n && S.bub.length < 260; i++) S.bub.push({ x: x + (R() - .5) * sp, y: y + (R() - .5) * sp, r: 1.5 + R() * R() * 8, v: v * (.6 + R() * .8), w: R() * 6 }); };
    function wall(y) {                                       /* 그림을 위아래로 뒤집어 가며 이어 붙인다 */
      const m = pic.wall; if (!ok(m)) { g.fillStyle = '#0C2A33'; g.fillRect(0, 0, W, H); return; } const h = m.naturalHeight * W / m.naturalWidth;
      for (let k = Math.floor(y / h); k * h < y + H; k++) { const top = k * h - y; g.save(); if (k % 2) { g.translate(0, top + h); g.scale(1, -1); g.drawImage(m, 0, 0, W, h); } else g.drawImage(m, 0, top, W, h); g.restore(); }
    }
    function draw(t) {
      const dt = Math.min(.06, (t - S.last) / 1000 || .016); S.last = t;
      const x = Math.min(1, Math.max(0, t - S.t0) / S.ms), was = S.at; S.at = S.from + (S.to - S.from) * ease(x); const vy = (S.at - was) * STEP / dt, y = S.at * STEP, b = S.broke ? (t - S.broke) / 1000 : 0;
      g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
      const sh = S.broke ? Math.max(0, 1 - b / 1.3) * 26 : Math.min(3, Math.abs(vy) / 260); g.translate((R() - .5) * sh, (R() - .5) * sh);
      wall(y);
      /* 깊을수록 어두워지고, 잠수정 불빛이 닿는 곳만 보인다 */
      const deep = Math.min(1, (S.at - 1.5) / 7), by = BY + Math.sin(t / 1400) * 6 + (S.broke ? Math.max(0, b - .9) ** 2 * 70 : 0), dead = S.broke ? Math.min(1, b * 3) : 0;
      let q = g.createRadialGradient(BX, by + 40, 60, BX, by + 40, 900 - deep * 300); const c = (k, a) => `rgba(${k},${a})`;
      q.addColorStop(0, S.broke ? c('60,4,0', .5) : c('0,12,16', .02 + deep * .1)); q.addColorStop(.45, c('0,9,13', .22 + deep * .34)); q.addColorStop(1, c('0,4,7', .5 + deep * .4)); g.fillStyle = q; g.fillRect(-40, -40, W + 80, H + 80);
      /* 수심 눈금 */
      g.textBaseline = 'middle'; g.font = '400 54px "Do Hyeon", sans-serif';
      for (let d = Math.floor(S.at) - 1; d <= S.at + 2; d++) { if (d < 1) continue; const yy = by + (d - S.at) * STEP; if (yy < -40 || yy > H + 40) continue; g.fillStyle = 'rgba(190,232,236,.5)'; g.fillRect(W - 118, yy - 1, 60, 2); g.textAlign = 'right'; g.fillText(d, W - 134, yy + 4); for (let i = 1; i < 5; i++) { g.globalAlpha = .5; g.fillRect(W - 88, yy + i * STEP / 5, 30, 1.5); g.globalAlpha = 1; } }
      /* 앞등 */
      if (!S.broke) { g.globalCompositeOperation = 'screen'; for (const s of [-1, 1]) { q = g.createLinearGradient(BX + s * 95, by - 80, BX + s * 250, H + 60); q.addColorStop(0, 'rgba(190,240,250,.42)'); q.addColorStop(1, 'rgba(120,210,230,0)'); g.fillStyle = q; g.beginPath(); g.moveTo(BX + s * 88, by - 118); g.lineTo(BX + s * 112, by - 118); g.lineTo(BX + s * 420, H + 60); g.lineTo(BX + s * 130, H + 60); g.fill(); } g.globalCompositeOperation = 'source-over'; }
      /* 줄과 잠수정 */
      if (!S.broke) { g.strokeStyle = '#1B2A2D'; g.lineWidth = 5; g.beginPath(); g.moveTo(BX + 4, by - 196); g.lineTo(BX + 4, -40); g.stroke(); }
      const m = S.broke ? pic.bellx : pic.bell; if (ok(m)) { const w = BH * m.naturalWidth / m.naturalHeight, k = S.broke ? 1 - .1 * Math.min(1, b * 7) : 1; g.save(); g.translate(BX, by); g.rotate(S.broke ? .3 * Math.min(1, b / 2.4) : Math.sin(t / 1900) * .018 + Math.min(.02, vy / 40000)); g.scale(k, k); g.drawImage(m, -w / 2, -BH / 2, w, BH); g.restore(); }
      /* 탈출 캡슐 */
      S.pods = S.pods.filter(p => p.y > -140); for (const p of S.pods) { const a = (t - p.t0) / 1000; if (a < 0) continue; p.y = by - 20 - 120 * a - 260 * a * a; p.x = BX + p.dx * Math.min(1, a * 1.5) + Math.sin(a * 4 + p.dx) * 6; const s = p.s * Math.min(1, .35 + a * 1.6), i = pic.pod; if (ok(i)) { const h = 122 * s, w = h * i.naturalWidth / i.naturalHeight; g.drawImage(i, p.x - w / 2, p.y - h / 2, w, h); } if (R() < .5) air(p.x, p.y + 60 * s, 1, 40, 16); }
      /* 공기 방울 */
      if (R() < .12) air(BX + 90, by - 150, 1, 90, 20); if (R() < .1) air(R() * W, H + 10, 1, 50, 60);
      if (S.broke && b < 1.6) air(BX, by, 6, 260, 220);
      S.bub = S.bub.filter(o => o.y > -20 && o.y < H + 80); for (const o of S.bub) { o.y -= (o.v + vy) * dt; o.x += Math.sin(t / 300 + o.w) * .5; g.strokeStyle = 'rgba(200,240,245,.55)'; g.fillStyle = 'rgba(190,235,242,.12)'; g.lineWidth = 1.3; g.beginPath(); g.arc(o.x, o.y, o.r, 0, 7); g.fill(); g.stroke(); }
      if (dead) { const f = Math.max(0, 1 - b * 2.2); if (f) { g.fillStyle = `rgba(255,120,90,${f * .8})`; g.fillRect(-40, -40, W + 80, H + 80); } }
    }
    const loop = t => { if (!el.isConnected || el.hidden) { S.run = false; return; } draw(t); requestAnimationFrame(loop); };
    const wake = () => { if (!S.run) { S.run = true; S.last = performance.now(); requestAnimationFrame(loop); } };
    return el._dive = { wake,
      set(d) { S.at = S.from = S.to = d; S.broke = 0; S.pods = []; wake(); },
      go(d, ms) { S.from = S.at; S.to = d; S.t0 = performance.now(); S.ms = ms || 3000; air(BX, BY + 210, 16, 120, 180); wake(); },
      pods(n) { const k = Math.min(n, 24), t = performance.now(); for (let i = 0; i < k; i++) S.pods.push({ t0: t + i * 1300 / Math.max(6, k), dx: (i % 2 ? 1 : -1) * (60 + R() * 330), s: .7 + R() * .4, y: BY, x: BX }); wake(); },
      crush() { if (!S.broke) { S.broke = performance.now(); wake(); } }, at: () => S.to, broke: () => !!S.broke };
  };
  window.dive.load = load;
})();
