'use strict';
// =====================================================================
//  강호유랑 — stage: 이미지 배경 레이어 (원경 · 중경 · 근경 · 전경) 시차 스크롤
//  G.STAGE_META (tools/process-images.ps1 이 생성) 의 바닥선으로 위치를 맞춘다.
// =====================================================================
(function (G) {
  const { rand, lerp } = G;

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
      this.buildSky();
      this.petals = []; for (let i = 0; i < 26; i++) this.petals.push(this.newPetal(true));
      this.mists = []; for (let i = 0; i < 5; i++) this.mists.push({ x: rand(0, G.WORLD_W), y: rand(-60, -10), w: rand(600, 1000), v: rand(0.2, 0.6), a: rand(0.1, 0.18) });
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
    newPetal(init) {
      const front = Math.random() < 0.2;
      return { x: rand(0, G.WORLD_W), y: init ? rand(-1100, 0) : rand(-1300, -1050), vx: rand(-1.4, -0.3), vy: rand(0.7, 1.5), r: rand(0, 6), vr: rand(-0.05, 0.05), s: front ? rand(34, 50) : rand(16, 26), front, ph: rand(0, 6), im: 'fx_petal_0' + (1 + ((Math.random() * 4) | 0)) };
    }
    update() {
      this.t++;
      for (const p of this.petals) { p.ph += 0.03; p.x += p.vx + Math.sin(p.ph) * 0.6; p.y += p.vy; p.r += p.vr; if (p.y > 40 || p.x < -50) Object.assign(p, this.newPetal(false)); }
      for (const m of this.mists) { m.x += m.v; if (m.x - m.w > G.WORLD_W) m.x = -m.w; }
    }
    drawLayer(ctx, k, cam, L) {
      if (!L.c) { L.c = G.img[L.n]; if (!L.c) return; } // 뒤쪽 장 배경은 나중에 받아 온다
      const s = lerp(1, cam.z, L.p), dx = -(cam.x - G.WORLD_W / 2) * L.p * cam.z;
      const gy = G.SCREEN_GROUND - cam.y * cam.z * L.p;
      ctx.setTransform(k * s, 0, 0, k * s, k * (G.W / 2 + dx + cam.sx * L.p), k * (gy + cam.sy * L.p));
      ctx.drawImage(L.c, -L.w / 2, -L.gy, L.w, L.h);
    }
    drawPetal(ctx, p) {
      const im = G.img[p.im]; if (!im) return;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.scale(1, 0.55 + 0.45 * Math.sin(p.ph * 2));
      ctx.drawImage(im, -p.s / 2, -p.s / 2, p.s, p.s); ctx.restore();
    }
    drawBack(ctx, k, cam) {
      ctx.setTransform(k, 0, 0, k, 0, 0);
      ctx.drawImage(this.sky, 0, 0, G.W, G.H);
      this.drawLayer(ctx, k, cam, this.far);
      // 원경과 중경 사이 안개
      ctx.setTransform(k, 0, 0, k, 0, 0);
      const mg = ctx.createLinearGradient(0, G.SCREEN_GROUND - 520, 0, G.SCREEN_GROUND - 120);
      mg.addColorStop(0, 'rgba(236,228,210,0)'); mg.addColorStop(1, 'rgba(236,228,210,0.55)');
      ctx.fillStyle = mg; ctx.fillRect(0, G.SCREEN_GROUND - 520, G.W, 400);
      this.drawLayer(ctx, k, cam, this.mid);
      ctx.setTransform(k, 0, 0, k, 0, 0); ctx.fillStyle = 'rgba(236,228,210,0.22)'; ctx.fillRect(0, 0, G.W, G.SCREEN_GROUND);
      ctx.setTransform(k, 0, 0, k, 0, 0);
      const ng = ctx.createLinearGradient(0, G.SCREEN_GROUND - 260, 0, G.SCREEN_GROUND);
      ng.addColorStop(0, 'rgba(236,228,210,0)'); ng.addColorStop(1, 'rgba(236,228,210,0.5)');
      ctx.fillStyle = ng; ctx.fillRect(0, G.SCREEN_GROUND - 260, G.W, 260);
      this.drawLayer(ctx, k, cam, this.near);
      cam.apply(ctx, k);
      for (const m of this.mists) {
        const gr = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, m.w / 2);
        gr.addColorStop(0, `rgba(240,232,214,${m.a})`); gr.addColorStop(1, 'rgba(240,232,214,0)');
        ctx.save(); ctx.translate(m.x, m.y); ctx.scale(1, 0.12); ctx.translate(-m.x, -m.y);
        ctx.fillStyle = gr; ctx.fillRect(m.x - m.w / 2, m.y - m.w / 2, m.w, m.w); ctx.restore();
      }
      for (const p of this.petals) if (!p.front) this.drawPetal(ctx, p);
    }
    drawFront(ctx, k, cam) {
      cam.apply(ctx, k);
      for (const p of this.petals) if (p.front) this.drawPetal(ctx, p);
      if (!this.front) this.front = G.img[this.frontN];
      if (this.front) {
        ctx.setTransform(k, 0, 0, k, 0, 0);
        const w = G.W * 1.12, h = w * this.front.height / this.front.width;
        const x = (G.W - w) / 2 - (cam.x - G.WORLD_W / 2) * 0.12 + cam.sx * 1.3, y = -20 + cam.sy * 1.3 - cam.y * 0.2;
        ctx.drawImage(this.front, x, y, w, h);
      }
    }
  };
})(window.G);
