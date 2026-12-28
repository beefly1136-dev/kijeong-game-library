/* 다리 그림: 협곡, 다리, 사람 그림을 캔버스에 겹쳐 그린다.
   board: 모든 다리를 한 장면에. 말한 무게만큼 자루가 놓인다.
   cross: 한 다리를 건너는 장면. 시각(ms)만으로 그려서 멈추거나 새로고침해도 이어진다. */
(function () {
  'use strict';
  const W = 1600, H = 900, DECK = 140, SAG = 95, KINDS = ['stone', 'iron', 'wood', 'rope'], WALK = 1500, gap = n => Math.min(420, 2600 / Math.max(1, n));   /* 다리 그림에서 바닥의 높이, 밧줄다리가 처지는 깊이 */
  const im = {}, low = {}, man = [], bagc = []; let asked = false;
  const cvs = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  function load() {
    if (asked) return; asked = true; const get = (n, f) => { const m = new Image(); m.onload = () => { m.ok = true; f && f(m); }; m.src = `img/${n}.webp`; return im[n] = m; };
    get('gorge'); for (const k of KINDS) get('b_' + k, m => { const c = cvs(W, 400), g = c.getContext('2d'); g.drawImage(m, 0, 0, W, 400); g.globalCompositeOperation = 'destination-in'; let l = g.createLinearGradient(0, k === 'rope' ? 270 : 180, 0, k === 'rope' ? 360 : 330); l.addColorStop(0, '#000'); l.addColorStop(1, '#0000'); g.fillStyle = l; g.fillRect(0, 0, W, 400); l = g.createLinearGradient(0, 0, W, 0); l.addColorStop(0, '#0000'); l.addColorStop(.05, '#000'); l.addColorStop(.95, '#000'); l.addColorStop(1, '#0000'); g.fillStyle = l; g.fillRect(0, 0, W, 400); low[k] = c; });
    for (let i = 0; i < 6; i++) get('w' + i, m => { man[i] = m; });
    get('sack', m => { bagc[0] = m; const c = cvs(m.width, m.height), g = c.getContext('2d'); g.drawImage(m, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = '#FF3A28C0'; g.fillRect(0, 0, c.width, c.height); bagc[1] = c; });
  }
  const rnd = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }, ease = x => x * x * (3 - 2 * x), clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const coat = i => [0, 1, 0, 2, 1, 0, 1][i % 7];
  /* 바닥 높이(px). load는 무게로 더 처지는 정도 */
  const deck = (k, x, bend) => (k === 'rope' ? SAG : 0) * (1 - (2 * x / W - 1) ** 2) + bend * (1 - (2 * x / W - 1) ** 2);
  function bag(g, x, y, h, a, hot) { const m = bagc[hot ? 1 : 0]; if (!m) return; const w = h * m.width / m.height; g.globalAlpha = a; g.drawImage(m, x - w / 2, y - h, w, h); }
  function person(g, i, pose, x, y, s, a, rot, n) { const m = man[coat(i) * 2 + pose]; if (!m) return; const h = 208 * s, w = h * m.width / m.height; g.save(); g.globalAlpha = a; g.translate(x, y); if (rot) { g.translate(0, -h * .45); g.rotate(rot); g.translate(0, h * .45); } g.drawImage(m, -w / 2, -h * .965, w, h); for (let j = 0; j < (n || 0); j++) bag(g, -w * .3 + (j % 2 ? 5 : 0), -h * (.43 + j * .27), h * .33, a); g.restore(); }
  const back = (g, dim) => { g.globalAlpha = 1; if (im.gorge && im.gorge.ok) g.drawImage(im.gorge, 0, 0, W, H); else { g.fillStyle = '#14161B'; g.fillRect(0, 0, W, H); } if (dim) { g.fillStyle = `rgba(8,9,12,${dim})`; g.fillRect(0, 0, W, H); } };

  /* 무너지는 다리: 톱니 모양으로 잘라 가운데부터 떨어뜨린다. t는 무너진 뒤의 초 */
  const CUT = 17, edge = (i, j) => i / CUT * W + (i && i < CUT ? (rnd(i * 9 + j) - .5) * 60 : 0), delay = x => Math.abs(x / W - .54) * 1.15;
  function pieces(g, src, x0, y0, s, t, bend, k, keep) {
    for (let i = 0; i < CUT; i++) {
      const cx = (i + .5) / CUT * W, d = t - delay(cx) - rnd(i) * .12, stay = keep && (i < 2 || i > CUT - 3); let dx = 0, dy = deck(k, cx, bend) - (k === 'rope' ? deck(k, cx, 0) : 0), r = 0;
      if (d > 0 && !stay) { dy += 820 * d * d; dx = (rnd(i + 40) - .5) * 160 * d; r = (rnd(i + 70) - .5) * 2.6 * d; } else if (stay && d > 0) { r = (i < 2 ? 1 : -1) * Math.min(.22, d * .5) * (i === 1 || i === CUT - 2 ? 1 : .4); dy += Math.min(24, d * 60); }
      if (dy > 1300) continue; g.save(); g.translate(x0 + (cx + dx) * s, y0 + dy * s); g.rotate(r); g.scale(s, s); g.beginPath(); for (let j = 0; j <= 5; j++) g.lineTo(edge(i, j) - cx, j * 80 - DECK); for (let j = 5; j >= 0; j--) g.lineTo(edge(i + 1, j) - cx, j * 80 - DECK); g.closePath(); g.clip(); g.drawImage(src, -cx, -DECK, W, 400); g.restore();
    }
  }
  /* 처지는 다리: 세로로 잘게 나눠 그린다 */
  function whole(g, src, x0, y0, s, bend, dx) { if (!bend) return g.drawImage(src, x0 + (dx || 0), y0 - DECK * s, W * s, 400 * s); const n = 40, w = W / n; for (let i = 0; i < n; i++) g.drawImage(src, i * w, 0, w + 1, 400, x0 + i * w * s + (dx || 0), y0 - DECK * s + bend * s * (1 - (2 * (i + .5) / n - 1) ** 2), (w + 1.4) * s, 400 * s); }
  function dust(g, t, y) { for (let i = 0; i < 16; i++) { const d = t - .25 - rnd(i) * .7; if (d < 0) continue; const x = W * (.08 + .84 * rnd(i + 20)), r = 90 + d * 190 * (.6 + rnd(i + 30)), a = .34 * Math.exp(-d * .75), yy = y + 260 - d * 70; const l = g.createRadialGradient(x, yy, 0, x, yy, r); l.addColorStop(0, `rgba(176,184,202,${a})`); l.addColorStop(1, 'rgba(176,184,202,0)'); g.fillStyle = l; g.fillRect(x - r, yy - r, r * 2, r * 2); } }
  const mist = (g, y, a) => { const l = g.createLinearGradient(0, y, 0, H); l.addColorStop(0, 'rgba(9,10,13,0)'); l.addColorStop(1, `rgba(9,10,13,${a})`); g.globalAlpha = 1; g.fillStyle = l; g.fillRect(0, y, W, H - y); };

  /* ---------- 다리 전체 ---------- */
  const rows = (n, low) => { const h = low ? 158 : n > 3 ? 178 : 226, top = low ? 24 : n > 3 ? 172 : 196; return Array.from({ length: n }, (_, i) => top + i * h + h * .6); };
  const BX = 390, BS = 820 / W;
  function drawBoard(S, t) {
    const g = S.g, d = S.board, ys = rows(d.b.length, d.low), dt = Math.min(.1, (t - S.t0) / 1000); S.t0 = t; back(g, .34); let busy = false;
    d.b.forEach((b, i) => {
      const src = low[b.k], y = ys[i], c = d.cutAt && d.cut === b.k ? (t - d.cutAt) / 1000 : (d.cut === b.k || (d.gone || []).includes(b.k)) ? 9 : -1, f = S.men[b.k] || (S.men[b.k] = []), n = (d.said && d.said[b.k]) || 0; if (!src) { busy = true; return; }
      g.globalAlpha = d.bar === b.k ? .22 : 1;
      while (f.filter(q => !q.out).length < n) f.push({ x: null, a: 0, i: f.length * 3 + i }); let k = f.filter(q => !q.out).length; for (let j = f.length - 1; j >= 0 && k > n; j--) if (!f[j].out) { f[j].out = true; k--; }
      const act = f.filter(q => !q.out), step = Math.min(84, 1330 / Math.max(1, act.length)); act.forEach((q, j) => { q.to = W / 2 + (j - (act.length - 1) / 2) * step; if (q.x == null) q.x = q.to; q.hot = n > b.cap; });
      for (const q of f) { const e = 1 - Math.exp(-dt * 7); q.x += (q.to - q.x) * e; q.a += ((q.out ? 0 : 1) - q.a) * e; if (Math.abs(q.to - q.x) > .5 || Math.abs((q.out ? 0 : 1) - q.a) > .01) busy = true; if (c < 0) bag(g, BX + q.x * BS, y + deck(b.k, q.x, 0) * BS + 3, 48, q.a, q.hot); }
      S.men[b.k] = f.filter(q => !q.out || q.a > .02); g.globalAlpha = d.bar === b.k ? .22 : 1;
      if (c >= 0) { pieces(g, src, BX, y, BS, c, 0, b.k, true); if (c < 4) busy = true; } else { whole(g, src, BX, y, BS, 0); if (d.cutAt && d.cut === b.k) busy = true; } g.globalAlpha = 1;   /* 끊어지기를 기다리는 동안에도 계속 그린다 */
    });
    if (d.low) mist(g, 560, .95); return busy;
  }
  /* ---------- 한 다리 건너기 ---------- */
  /* 몇 번째 사람이 올라설 때 버티는 무게를 넘는가. 넘지 않으면 -1 */
  const tipAt = (a, cap) => { let w = 0; for (let i = 0; i < a.length; i++) { w += a[i]; if (w > cap) return i; } return -1; };
  function drawCross(S, ms) {
    const g = S.g, d = S.cross, n = d.n, sp = gap(n), W0 = d.loads, tip = tipAt(W0, d.cap), Y = 430, at = d.at, t = (ms - at) / 1000, src = im['b_' + d.k], on = i => ms - 700 - i * sp, over = tip < 0 ? 0 : clamp((ms - 700 - tip * sp - WALK * .6) / 900, 0, 1), full = clamp((ms - 700) / Math.max(1, (n - 1) * sp + WALK), 0, 1) * Math.min(1.25, W0.reduce((a, x) => a + x, 0) / d.cap);
    const fell = !d.ok && t > 0, sh = fell ? Math.exp(-t * 2.2) * 16 : over * 3.2, qx = sh * Math.sin(ms * .061), qy = sh * Math.sin(ms * .083 + 1), bend = (d.k === 'rope' ? 46 : d.k === 'wood' ? 9 : d.k === 'iron' ? 6 : 1.5) * full * (n ? 1 : 0) + over * 5 * Math.sin(ms * .05);
    g.save(); back(g, .12); g.translate(qx, qy); if (!src || !src.ok) { g.restore(); return true; } if (!fell) g.globalAlpha = 1;
    const slot = i => { const w = Math.min(118, 1330 / Math.max(1, n)); return W / 2 + ((n - 1) / 2 - i) * w; };
    for (let i = 0; i < n; i++) {
      let p = on(i) / WALK; if (d.stay) p = 1; if (p <= 0) continue; const to = slot(i), x = p < 1 ? -60 + (to + 60) * (1 - (1 - p) ** 1.5) : to, mv = p < 1, pose = mv ? (Math.floor(ms / 150 + i) % 2 ? 0 : 1) : 1; let y = Y + deck(d.k, clamp(x, 0, W), bend) + 5 - (mv ? Math.abs(Math.sin(ms / 95 + i)) * 5 : 0), r = 0, a = 1, xx = x;
      if (fell) { const f = t - delay(x) - .05 - rnd(i + 5) * .1; if (f > 0) { y += 760 * f * f; r = (rnd(i + 11) - .5) * 5 * f; xx += (rnd(i + 17) - .5) * 180 * f; a = clamp(1.4 - f * .9, 0, 1); } }
      person(g, i, pose, xx, y, 1, a, r, W0[i]);
    }
    g.globalAlpha = 1; if (fell) { pieces(g, src, 0, Y, 1, t, bend, d.k, true); dust(g, t, Y); } else whole(g, src, 0, Y, 1, bend); g.restore(); mist(g, 520, .93); return true;
  }
  function on(el) {
    if (el._span) return el._span; load(); el.innerHTML = `<canvas width="${W}" height="${H}"></canvas>`; const S = { g: el.firstChild.getContext('2d'), men: {}, t0: 0 }; let run = false, clock = null;
    const step = t => { if (!el.isConnected || el.hidden) { run = false; return; } let more; if (S.cross) more = drawCross(S, clock()); else if (S.board) more = drawBoard(S, t); if (more) requestAnimationFrame(step); else run = false; }, go = () => { if (!run) { run = true; S.t0 = performance.now(); requestAnimationFrame(step); } };
    return el._span = {
      board(d) { const same = S.board && !S.cross; S.cross = null; if (!same || d.fresh) S.men = {}; S.board = d; go(); },
      cross(d, f) { S.board = null; S.cross = d; clock = f; go(); }
    };
  }
  window.Span = { on, load, rows, gap, WALK };
})();
