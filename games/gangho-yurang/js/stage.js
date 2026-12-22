'use strict';
// =====================================================================
//  강호유랑 — stage: 이미지 배경 레이어 (원경 · 중경 · 근경 · 전경) 시차 스크롤
//  G.STAGE_META (tools/process-images.ps1 이 생성) 의 바닥선으로 위치를 맞춘다.
// =====================================================================
(function (G) {
  const { rand, lerp } = G;

  // 무대마다 빛과 떠다니는 것이 다르다 (색은 먹 · 종이 · 진홍만)
  const MOOD = {
    ch1: { sun: [0.72, 0.24], rays: 0.5, tint: 'rgba(70,24,14,0.16)', amb: 'petal', n: 26, birds: 1, vig: 0.5 },
    ch2: { sun: [0.92, 0.1], rays: 0.3, tint: 'rgba(84,18,8,0.2)', amb: 'ember', n: 34, fire: 1, vig: 0.62 },
    ch3: { sun: [0.6, 0.34], rays: 0.55, tint: 'rgba(24,26,34,0.24)', amb: 'ash', n: 30, birds: 1, vig: 0.64 },
    ch4: { sun: [0.56, 0.46], rays: 0.62, tint: 'rgba(96,10,14,0.2)', amb: 'petal', n: 34, birds: 1, vig: 0.68 },
    hidden: { sun: [0.5, 0.3], rays: 0.36, tint: 'rgba(60,8,10,0.24)', amb: 'ember', n: 26, vig: 0.72 },
  };
  // 물에 번진 안개 결 (한 번만 굽는다)
  let FOG = null;
  function fogTex() {
    if (FOG) return FOG;
    const w = 512, h = 128, c = G.makeCanvas(w, h), x = c.getContext('2d');
    for (let i = 0; i < 90; i++) {
      const r = rand(18, 70), px = rand(r, w - r), py = h * 0.5 + rand(-1, 1) * (h * 0.5 - 20) * Math.random(), a = rand(0.04, 0.13);
      const g = x.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, `rgba(243,236,220,${a})`); g.addColorStop(1, 'rgba(243,236,220,0)');
      x.save(); x.translate(px, py); x.scale(1.5, 0.5); x.fillStyle = g; x.fillRect(-r, -r, r * 2, r * 2); x.restore();
    }
    return (FOG = c);
  }

  G.Stage = class {
    constructor(key = 'ch1', name = '저잣거리') {
      this.key = key; this.name = name; this.t = 0;
      const M = G.STAGE_META || {}, im = (n) => G.img['bg_' + key + '_' + n], mt = (n) => M['bg_' + key + '_' + n] || { w: 2560, h: 1080, top: 900, bottom: 900 };
      const nearM = mt('near'), ns = G.WORLD_W / nearM.w;
      this.near = { n: 'bg_' + key + '_near', c: im('near'), w: G.WORLD_W, h: nearM.h * ns, gy: nearM.top * ns + 34, p: 1 };
      const midM = mt('mid');
      this.mid = { n: 'bg_' + key + '_mid', c: im('mid'), w: midM.w * 1.05, h: midM.h * 1.05, gy: (midM.bottom + 70) * 1.05, p: 0.5 };
      const farM = mt('far');
      this.far = { n: 'bg_' + key + '_far', c: im('far'), w: farM.w * 1.15, h: farM.h * 1.15, gy: (farM.bottom + 300) * 1.15, p: 0.2 };
      this.front = im('front'); this.frontN = 'bg_' + key + '_front';
      this.imgs = ['near', 'mid', 'far', 'front'].map((n) => 'bg_' + key + '_' + n);
      this.mood = MOOD[key] || MOOD.ch1;
      this.buildSky(); this.buildLight();
      this.petals = []; const pn = G.isTouch ? this.mood.n * 0.6 | 0 : this.mood.n; for (let i = 0; i < pn; i++) this.petals.push(this.newPetal(true));
      this.birds = this.mood.birds ? this.newBirds(true) : null;
      this.mists = []; for (let i = 0; i < 6; i++) this.mists.push({ x: rand(0, G.WORLD_W), y: rand(-90, 6), w: rand(1100, 1900), v: rand(0.25, 0.8) * (i % 2 ? 1 : -0.7), a: rand(0.5, 0.95), f: i % 2 ? 1 : -1, near: i > 3 });
    }
    buildSky() {
      const sc = G.isTouch ? 0.6 : 1, c = G.makeCanvas(G.W * sc, G.H * sc), s = c.getContext('2d'); s.scale(sc, sc);
      const gr = s.createLinearGradient(0, 0, 0, G.H);
      gr.addColorStop(0, '#d8c9ab'); gr.addColorStop(0.5, '#e9dec4'); gr.addColorStop(1, '#efe6cf');
      s.fillStyle = gr; s.fillRect(0, 0, G.W, G.H);
      if (G.img.tex_paper) { s.globalAlpha = 0.5; s.globalCompositeOperation = 'multiply'; s.drawImage(G.img.tex_paper, 0, 0, G.W, G.W); s.globalCompositeOperation = 'source-over'; s.globalAlpha = 1; }
      const v = s.createRadialGradient(G.W / 2, G.H / 2, G.H * 0.3, G.W / 2, G.H / 2, G.H * 1.05);
      v.addColorStop(0, 'rgba(60,40,20,0)'); v.addColorStop(1, 'rgba(60,40,20,0.35)');
      s.fillStyle = v; s.fillRect(0, 0, G.W, G.H);
      this.sky = c;
    }
    // 햇살 · 테두리 어둠 · 땅 아래 먹: 한 장씩 구워 두고 얹기만 한다
    buildLight() {
      const M = this.mood, q = 0.25, w = Math.ceil(G.W * q), h = Math.ceil(G.H * q);
      const L = this.light = G.makeCanvas(w, h), x = L.getContext('2d'), sx = M.sun[0] * w, sy = M.sun[1] * h;
      const g = x.createRadialGradient(sx, sy, 0, sx, sy, w * 0.62);
      g.addColorStop(0, 'rgba(255,244,220,0.75)'); g.addColorStop(0.18, 'rgba(255,238,208,0.34)'); g.addColorStop(1, 'rgba(255,236,206,0)');
      x.fillStyle = g; x.fillRect(0, 0, w, h);
      const R = this.rays = G.makeCanvas(w, h), r = R.getContext('2d');
      for (let i = 0; i < 15; i++) { // 해에서 뻗는 빛줄기
        const a = 0.25 + i / 14 * 2.65 + rand(-0.07, 0.07), wd = rand(0.012, 0.055), len = w * rand(0.6, 1.1);
        const gr = r.createRadialGradient(sx, sy, 8, sx, sy, len); const al = rand(0.1, 0.34);
        gr.addColorStop(0, `rgba(255,243,216,${al})`); gr.addColorStop(1, 'rgba(255,243,216,0)');
        r.fillStyle = gr; r.beginPath(); r.moveTo(sx, sy); r.lineTo(sx + Math.cos(a - wd) * len, sy + Math.sin(a - wd) * len); r.lineTo(sx + Math.cos(a + wd) * len, sy + Math.sin(a + wd) * len); r.closePath(); r.fill();
      }
      const B = this.raysB = G.makeCanvas(w >> 1, h >> 1); B.getContext('2d').drawImage(R, 0, 0, w >> 1, h >> 1); // 작게 줄여 가장자리를 부드럽게
      const V = this.vig = G.makeCanvas(w, h), v = V.getContext('2d');
      v.save(); v.translate(w / 2, h * 0.52); v.scale(w / 2, h / 2);
      const vg = v.createRadialGradient(0, 0, 0.62, 0, 0, 1.45);
      vg.addColorStop(0, 'rgba(18,11,8,0)'); vg.addColorStop(0.55, `rgba(18,11,8,${M.vig * 0.36})`); vg.addColorStop(1, `rgba(12,7,6,${M.vig})`);
      v.fillStyle = vg; v.fillRect(-1, -1.1, 2, 2.2); v.restore();
      v.globalCompositeOperation = 'source-over'; const tg = v.createLinearGradient(0, h * 0.45, 0, h);
      tg.addColorStop(0, 'rgba(0,0,0,0)'); tg.addColorStop(1, M.tint); v.fillStyle = tg; v.fillRect(0, 0, w, h);
      // 땅 그림 아래로 이어지는 먹
      const D = this.deep = G.makeCanvas(700, 90), d = D.getContext('2d');
      for (let px = 0; px < 700; px += 2) { const y0 = 13 + Math.sin(px * 0.021) * 5 + Math.sin(px * 0.083 + 2) * 3; const dg = d.createLinearGradient(0, y0 - 13, 0, y0 + 13); dg.addColorStop(0, 'rgba(24,18,13,0)'); dg.addColorStop(1, 'rgba(24,18,13,1)'); d.fillStyle = dg; d.fillRect(px, y0 - 13, 2, 90); }
    }
    newBirds(init) {
      const d = Math.random() < 0.5 ? 1 : -1, y = rand(210, 380), list = [];
      for (let i = 0; i < 7; i++) list.push({ dx: -d * (i * 34 + rand(-8, 8)), dy: Math.abs(i - 2) * 11 + rand(-7, 7), ph: rand(0, 6), s: rand(8, 13) });
      return { x: init ? rand(300, 1500) : d > 0 ? -300 : G.W + 300, y, v: d * rand(0.55, 0.95), list, wait: 0 };
    }
    newPetal(init) {
      const K = this.mood.amb;
      if (K === 'ember') { // 불티: 아래에서 피어오른다
        const big = Math.random() < 0.16; return { k: 'ember', x: this.key === 'ch2' && Math.random() < 0.55 ? 1872 + rand(-120, 120) : rand(0, G.WORLD_W), y: init ? rand(-900, 0) : rand(-20, 20), vx: rand(-0.5, 0.9), vy: rand(-2.1, -0.8), r: 0, vr: 0, s: big ? rand(5, 8) : rand(2, 4.4), front: Math.random() < 0.25, ph: rand(0, 6), l: rand(0.5, 1) };
      }
      if (K === 'ash' && Math.random() < 0.72) return { k: 'ash', x: rand(0, G.WORLD_W), y: init ? rand(-1100, 0) : rand(-1200, -1050), vx: rand(-1.8, -0.5), vy: rand(0.4, 1.1), r: rand(0, 6), vr: rand(-0.04, 0.04), s: rand(3, 8), front: Math.random() < 0.2, ph: rand(0, 6), l: rand(0.35, 0.8) };

      const front = Math.random() < 0.2;
      return { x: rand(0, G.WORLD_W), y: init ? rand(-1100, 0) : rand(-1300, -1050), vx: rand(-1.4, -0.3), vy: rand(0.7, 1.5), r: rand(0, 6), vr: rand(-0.05, 0.05), s: front ? rand(34, 50) : rand(16, 26), front, ph: rand(0, 6), im: 'fx_petal_0' + (1 + ((Math.random() * 4) | 0)) };
    }
    update() {
      this.t++;
      for (const p of this.petals) { p.ph += 0.03; p.x += p.vx + Math.sin(p.ph) * 0.6; p.y += p.vy; p.r += p.vr; if (p.y > 40 || p.x < -50 || (p.vy < 0 && p.y < -980)) Object.assign(p, { k: 0 }, this.newPetal(false)); }
      const B = this.birds; if (B) { if (B.wait > 0) { if (--B.wait === 0) this.birds = this.newBirds(false); } else { B.x += B.v; if (B.x < -400 || B.x > G.W + 400) B.wait = 500 + (Math.random() * 700 | 0); } }
      for (const m of this.mists) { m.x += m.v; if (m.x - m.w > G.WORLD_W) m.x = -m.w; else if (m.x + m.w < 0) m.x = G.WORLD_W + m.w; }
    }
    drawLayer(ctx, k, cam, L) {
      if (!L.c) { L.c = G.img[L.n]; if (!L.c) return; } // 뒤쪽 장 배경은 나중에 받아 온다
      const s = lerp(1, cam.z, L.p), dx = -(cam.x - G.WORLD_W / 2) * L.p * cam.z;
      const gy = G.SCREEN_GROUND - cam.y * cam.z * L.p;
      ctx.setTransform(k * s, 0, 0, k * s, k * (G.W / 2 + dx + cam.sx * L.p), k * (gy + cam.sy * L.p));
      ctx.drawImage(L.c, -L.w / 2, -L.gy, L.w, L.h);
    }
    drawBirds(ctx, cam) {
      const B = this.birds; if (!B || B.wait > 0) return;
      const ox = -(cam.x - G.WORLD_W / 2) * 0.12, d = Math.sign(B.v);
      ctx.strokeStyle = 'rgba(38,31,26,0.62)'; ctx.lineCap = 'round';
      for (const b of B.list) { const f = Math.sin(this.t * 0.11 + b.ph), x = B.x + b.dx + ox, y = B.y + b.dy + Math.sin(this.t * 0.02 + b.ph) * 5, s = b.s; ctx.lineWidth = s * 0.2; ctx.beginPath(); ctx.moveTo(x - s, y - f * s * 0.62); ctx.quadraticCurveTo(x - s * 0.35, y - s * 0.32 - f * s * 0.2, x, y); ctx.quadraticCurveTo(x + s * 0.35, y - s * 0.32 - f * s * 0.2, x + s, y - f * s * 0.62); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x - d * s * 0.3, y); ctx.lineTo(x + d * s * 0.34, y); ctx.stroke(); }
    }
    drawFog(ctx, near) {
      const F = fogTex();
      for (const m of this.mists) { if (!!m.near !== near) continue; const h = m.w * (near ? 0.15 : 0.12); ctx.globalAlpha = m.a * (near ? 0.5 : 0.72); ctx.save(); ctx.translate(m.x, m.y + (near ? 60 : -18)); ctx.scale(m.f, 1); ctx.drawImage(F, -m.w / 2, -h / 2, m.w, h); ctx.restore(); }
      ctx.globalAlpha = 1;
    }
    drawPetal(ctx, p) {
      if (p.k === 'ember') { const a = (0.55 + 0.45 * Math.sin(p.ph * 5)) * p.l * Math.min(1, (p.y + 980) / 400); if (a < 0.03) return; const im = this.emberTex(); const s = p.s * 5; ctx.globalAlpha = a; ctx.drawImage(im, p.x - s / 2, p.y - s / 2, s, s); ctx.globalAlpha = 1; return; }
      if (p.k === 'ash') { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.scale(1, 0.3 + 0.6 * Math.abs(Math.sin(p.ph * 1.7))); ctx.fillStyle = `rgba(30,25,22,${p.l})`; ctx.beginPath(); ctx.moveTo(-p.s, 0); ctx.lineTo(-p.s * 0.2, -p.s * 0.55); ctx.lineTo(p.s, -p.s * 0.1); ctx.lineTo(p.s * 0.3, p.s * 0.6); ctx.closePath(); ctx.fill(); ctx.restore(); return; }
      const im = G.img[p.im]; if (!im) return;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.scale(1, 0.55 + 0.45 * Math.sin(p.ph * 2));
      ctx.drawImage(im, -p.s / 2, -p.s / 2, p.s, p.s); ctx.restore();
    }
    emberTex() {
      if (this.emb) return this.emb;
      const c = this.emb = G.makeCanvas(32, 32), x = c.getContext('2d'), g = x.createRadialGradient(16, 16, 0, 16, 16, 16);
      g.addColorStop(0, 'rgba(255,214,176,1)'); g.addColorStop(0.14, 'rgba(240,84,48,1)'); g.addColorStop(0.32, 'rgba(190,28,24,0.55)'); g.addColorStop(1, 'rgba(160,16,20,0)'); x.fillStyle = g; x.fillRect(0, 0, 32, 32); return c;
    }
    drawBack(ctx, k, cam) {
      ctx.setTransform(k, 0, 0, k, 0, 0);
      ctx.drawImage(this.sky, 0, 0, G.W, G.H);
      this.drawLayer(ctx, k, cam, this.far);
      ctx.setTransform(k, 0, 0, k, 0, 0); this.drawBirds(ctx, cam);
      // 원경과 중경 사이 안개
      ctx.setTransform(k, 0, 0, k, 0, 0);
      const mg = ctx.createLinearGradient(0, G.SCREEN_GROUND - 520, 0, G.SCREEN_GROUND - 120);
      mg.addColorStop(0, 'rgba(236,228,210,0)'); mg.addColorStop(1, 'rgba(236,228,210,0.55)');
      ctx.fillStyle = mg; ctx.fillRect(0, G.SCREEN_GROUND - 520, G.W, 400);
      this.drawLayer(ctx, k, cam, this.mid);
      ctx.setTransform(k, 0, 0, k, 0, 0); ctx.fillStyle = 'rgba(236,228,210,0.22)'; ctx.fillRect(0, 0, G.W, G.SCREEN_GROUND);
      // 햇살: 건물 위로 번지는 빛 + 천천히 숨 쉬는 빛줄기
      { const M = this.mood, lx = -(cam.x - G.WORLD_W / 2) * 0.2; ctx.setTransform(k, 0, 0, k, k * lx, 0); ctx.globalAlpha = 0.62; ctx.drawImage(this.light, -120, -30, G.W + 240, G.H + 60);
        if (G.lv) { ctx.globalAlpha = M.rays * (0.75 + 0.25 * Math.sin(this.t * 0.012)); ctx.drawImage(this.raysB, -120, -30, G.W + 240, G.H + 60); } ctx.globalAlpha = 1; }
      ctx.setTransform(k, 0, 0, k, 0, 0);
      const ng = ctx.createLinearGradient(0, G.SCREEN_GROUND - 260, 0, G.SCREEN_GROUND);
      ng.addColorStop(0, 'rgba(236,228,210,0)'); ng.addColorStop(1, 'rgba(236,228,210,0.5)');
      ctx.fillStyle = ng; ctx.fillRect(0, G.SCREEN_GROUND - 260, G.W, 260);
      this.drawLayer(ctx, k, cam, this.near);
      cam.apply(ctx, k);
      if (this.near.c) { const by = this.near.h - this.near.gy; ctx.drawImage(this.deep, 0, by - 118, G.WORLD_W, 330); } // 땅 그림이 끝나는 곳은 먹으로 잠긴다
      if (this.mood.fire) { const fl = 0.75 + 0.14 * Math.sin(this.t * 0.31) + 0.11 * Math.sin(this.t * 0.83 + 1); ctx.globalAlpha = 0.36 * fl; ctx.drawImage(this.emberTex(), 1872 - 420, 6 - 250, 840, 500); ctx.globalAlpha = 1; } // 모닥불 빛
      this.drawFog(ctx, false);
      for (const p of this.petals) if (!p.front) this.drawPetal(ctx, p);
    }
    drawFront(ctx, k, cam) {
      cam.apply(ctx, k);
      if (G.lv > 1) this.drawFog(ctx, true);
      for (const p of this.petals) if (p.front) this.drawPetal(ctx, p);
      if (!this.front) this.front = G.img[this.frontN];
      if (this.front) {
        ctx.setTransform(k, 0, 0, k, 0, 0);
        const w = G.W * 1.12, h = w * this.front.height / this.front.width;
        const x = (G.W - w) / 2 - (cam.x - G.WORLD_W / 2) * 0.12 + cam.sx * 1.3, y = -20 + cam.sy * 1.3 - cam.y * 0.2;
        ctx.drawImage(this.front, x, y, w, h);
      }
      ctx.setTransform(k, 0, 0, k, 0, 0); ctx.drawImage(this.vig, 0, 0, G.W, G.H); // 가장자리 어둠
    }
  };
})(window.G);
