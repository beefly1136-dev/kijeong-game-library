'use strict';
// =====================================================================
//  강호유랑 — fx: 이미지 기반 수묵 이펙트 (휘두르기 먹선 · 충격 · 먹 튀김 · 꽃잎 · 안개 · 필살)
// =====================================================================
(function (G) {
  const { rand, clamp, lerp } = G;
  const IMG = (n) => G.img[n];

  G.FX = class {
    constructor() { this.parts = []; this.stains = []; this.big = []; this.seed = 1; }
    clear() { this.parts.length = 0; this.stains.length = 0; this.big.length = 0; }

    // 이미지 파티클 공통
    pimg(name, x, y, w, o = {}) {
      const im = IMG(name); if (!im) return;
      this.parts.push(Object.assign({ t: 'img', im, x, y, w, rot: 0, fx: false, fy: false, life: 14, max: 14, grow: 0.12, a: 1, vx: 0, vy: 0, vr: 0, g: 0, comp: null }, o, { max: o.life || 14 }));
    }
    // 휘두르기 먹선: 공격자의 위치 · 방향에 맞춰 붙임
    swoosh(f, sw) {
      const dir = f.facing;
      this.pimg(sw.img, f.x + dir * sw.x, f.y + sw.y, sw.w, { rot: (sw.rot || 0) * G.D2R * dir, fx: (dir < 0) !== !!sw.fx, fy: !!sw.fy, life: sw.life || 13, grow: 0.1, a: sw.a ?? 0.95 });
    }
    ink(x, y, dir, n, opt = {}) {
      for (let i = 0; i < Math.ceil(n / 2); i++) {
        const sp = rand(3, opt.power || 14);
        this.parts.push({ t: 'ink', x, y, vx: dir * sp * rand(0.5, 1) + rand(-2, 2), vy: rand(-12, 2) * (opt.up || 1), r: rand(2, opt.big ? 10 : 6), life: 999, red: opt.red && Math.random() < opt.red, seed: this.seed++ });
      }
      const red = opt.red && Math.random() < opt.red;
      this.pimg(red ? G.pick(['fx_splatter_red_01', 'fx_splatter_red_02']) : G.pick(['fx_splatter_01', 'fx_splatter_02', 'fx_splatter_03', 'fx_splatter_04']),
        x + dir * 50, y, opt.big ? 380 : 250, { rot: (dir > 0 ? 0 : Math.PI) + rand(-0.4, 0.4), life: 20, grow: 0.08, a: 0.9 });
    }
    slash(x, y, ang, len, w, opt = {}) {
      this.pimg(opt.red ? 'fx_slash_01' : 'fx_slash_03', x, y, len * 1.5, { rot: ang, fy: Math.random() < 0.5, life: opt.life || 14, grow: 0.08 });
    }
    impact(x, y, size, red) { this.pimg(red ? 'fx_impact_01' : 'fx_impact_02', x, y, size * 1.6, { rot: rand(0, 6.28), life: 13, grow: 0.18 }); }
    ring(x, y, r0, grow, life = 18) { this.parts.push({ t: 'ring', x, y, r: r0, grow, life, max: life }); }
    sparks(x, y, dir) {
      for (let i = 0; i < 10; i++) this.parts.push({ t: 'spark', x, y, ang: (dir > 0 ? 0 : Math.PI) + rand(-1.2, 1.2), len: rand(30, 90), life: 11, max: 11 });
      this.parts.push({ t: 'flash', x, y, r: 90, life: 8, max: 8 });
      this.pimg('fx_impact_02', x, y, 220, { rot: rand(0, 6.28), life: 9, grow: 0.2, a: 0.45 });
    }
    petals(x, y, n, spread = 1, dir = 0) {
      for (let i = 0; i < n; i++) this.pimg(G.pick(['fx_petal_01', 'fx_petal_02', 'fx_petal_03', 'fx_petal_04']), x + rand(-20, 20) * spread, y + rand(-20, 20) * spread, rand(22, 40),
        { vx: dir * rand(2, 9) + rand(-6, 6) * spread, vy: rand(-8, 1) * spread, g: 0.12, rot: rand(0, 6), vr: rand(-0.2, 0.2), life: rand(60, 100) | 0, grow: 0, fade: 0.3 });
    }
    mist(x, y, n, size = 60, dir = 0) {
      for (let i = 0; i < n; i++) this.pimg(G.pick(['fx_mist_01', 'fx_mist_02']), x + rand(-30, 30), y + rand(-20, 20), size * rand(2.2, 3.4),
        { vx: dir * rand(0.5, 3) + rand(-0.6, 0.6), vy: rand(-0.6, 0.1), life: rand(40, 70) | 0, grow: 0.5, a: 0.55, fx: Math.random() < 0.5 });
    }
    dust(x, y, n = 3, dir = 0) {
      for (let i = 0; i < n; i++) this.pimg('fx_dust_01', x + rand(-40, 40), y - 20, rand(220, 320),
        { vx: dir * rand(1, 4) + rand(-1.5, 1.5), vy: rand(-0.8, -0.1), life: rand(24, 36) | 0, grow: 0.35, a: 0.6, fx: Math.random() < 0.5 });
    }
    text(x, y, str, color, size = 70) { this.parts.push({ t: 'text', x, y, str, color, size, life: 60, max: 60 }); }
    afterimage(canvas, ox, oy, w, h) { this.big.push({ t: 'after', c: canvas, ox, oy, w, h, life: 16, max: 16 }); }
    plumBloom(x, y, img) { this.big.push({ t: 'bloom', x, y, life: 80, max: 80, img: img || 'fx_ult_hwasan' }); }
    mountainSword(x, y, img) { this.big.push({ t: 'msword', x, y, life: 76, max: 76, img: img || 'fx_ult_jongnam' }); }

    update() {
      for (const p of this.parts) {
        p.life--;
        if (p.t === 'ink') {
          p.vy += 0.55; p.x += p.vx; p.y += p.vy; p.vx *= 0.985;
          if (p.y >= 0 && p.vy > 0) { p.life = 0; this.addStain(p.x, rand(4, 60), p.r, p.red); }
        } else if (p.t === 'img') { p.vy += p.g; p.x += p.vx; p.y += p.vy; p.rot += p.vr; if (p.g && p.y > 30) p.life = 0; }
        else if (p.t === 'ring') { p.r += p.grow; p.grow *= 0.9; }
        else if (p.t === 'text') p.y -= 0.9;
      }
      this.parts = this.parts.filter((p) => p.life > 0);
      for (const b of this.big) b.life--;
      this.big = this.big.filter((b) => b.life > 0);
      for (const s of this.stains) s.life--;
      this.stains = this.stains.filter((s) => s.life > 0);
    }
    addStain(x, y, r, red) {
      this.stains.push({ x, y, w: r * rand(9, 15), a: rand(0.25, 0.5), life: 1500, im: red ? 'fx_splatter_red_02' : G.pick(['fx_drop_01', 'fx_drop_02', 'fx_splatter_02']), rot: rand(0, 6) });
      if (this.stains.length > 160) this.stains.shift();
    }
    drawImgP(ctx, im, x, y, w, rot, fx, fy, a) {
      const h = w * im.height / im.width;
      ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(fx ? -1 : 1, fy ? -1 : 1); ctx.globalAlpha = a;
      ctx.drawImage(im, -w / 2, -h / 2, w, h); ctx.restore();
    }
    drawStains(ctx) {
      for (const s of this.stains) {
        const im = IMG(s.im); if (!im) continue;
        ctx.save(); ctx.translate(s.x, s.y); ctx.scale(1, 0.22); ctx.rotate(s.rot);
        ctx.globalAlpha = s.a * Math.min(1, s.life / 200); ctx.drawImage(im, -s.w / 2, -s.w / 2, s.w, s.w); ctx.restore();
      }
    }
    drawAfter(ctx, k) {
      for (const b of this.big) if (b.t === 'after') {
        ctx.save(); ctx.setTransform(k, 0, 0, k, 0, 0); ctx.globalAlpha = (b.life / b.max) * 0.42;
        ctx.drawImage(b.c, b.ox, b.oy, b.w, b.h); ctx.restore();
      }
    }
    drawBigBack(ctx) { for (const b of this.big) if (b.t === 'msword') this.drawMountainSword(ctx, b); }
    draw(ctx) {
      for (const p of this.parts) {
        const a = p.max ? clamp(p.life / p.max, 0, 1) : 1;
        switch (p.t) {
          case 'img': {
            const k = 1 - a, s = 1 + k * p.grow * 3;
            const al = p.a * (p.fade != null ? Math.min(1, a / p.fade) : Math.pow(a, 0.7));
            this.drawImgP(ctx, p.im, p.x, p.y, p.w * s, p.rot, p.fx, p.fy, al);
            break;
          }
          case 'ink': ctx.fillStyle = p.red ? '#7d160e' : '#16120e'; G.inkBlob(ctx, p.x, p.y, p.r, p.seed); break;
          case 'ring': ctx.strokeStyle = `rgba(20,16,12,${a * 0.55})`; ctx.lineWidth = 10 * a + 1; ctx.beginPath(); ctx.ellipse(p.x, p.y, p.r, p.r * 0.35, 0, 0, Math.PI * 2); ctx.stroke(); break;
          case 'spark': {
            const k = 1 - a, c = Math.cos(p.ang), s = Math.sin(p.ang);
            ctx.strokeStyle = `rgba(20,16,12,${a})`; ctx.lineWidth = 4; ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(p.x + c * p.len * k * 0.5, p.y + s * p.len * k * 0.5); ctx.lineTo(p.x + c * p.len * (0.4 + k), p.y + s * p.len * (0.4 + k)); ctx.stroke();
            ctx.strokeStyle = `rgba(255,252,240,${a})`; ctx.lineWidth = 1.6; ctx.stroke(); break;
          }
          case 'flash': {
            const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * (1.4 - a * 0.4));
            g.addColorStop(0, `rgba(255,253,245,${a})`); g.addColorStop(1, 'rgba(255,253,245,0)');
            ctx.fillStyle = g; ctx.fillRect(p.x - p.r * 1.4, p.y - p.r * 1.4, p.r * 2.8, p.r * 2.8); break;
          }
          case 'text': G.text(ctx, p.str, p.x, p.y, p.size, p.color, { stroke: 'rgba(240,232,214,0.95)', strokeW: 9, alpha: Math.min(1, p.life / 15) }); break;
        }
      }
      for (const b of this.big) if (b.t === 'bloom') this.drawBloom(ctx, b);
    }
    drawBloom(ctx, b) {
      const im = IMG(b.img); if (!im) return;
      const k = 1 - b.life / b.max, grow = G.ease.out(Math.min(1, k * 3)), a = b.life < 25 ? b.life / 25 : 1;
      this.drawImgP(ctx, im, b.x + 80, b.y, 1300 * (0.55 + 0.5 * grow), -0.12, false, false, a);
    }
    drawMountainSword(ctx, b) {
      const im = IMG(b.img); if (!im) return;
      const k = 1 - b.life / b.max, fall = G.ease.in(clamp(k / 0.32, 0, 1)), a = b.life < 22 ? b.life / 22 : Math.min(1, k * 8);
      const w = 1500, h = w * im.height / im.width;
      ctx.save(); ctx.globalAlpha = a;
      ctx.drawImage(im, b.x - w / 2, lerp(-1700, -h * 0.92, fall), w, h);
      ctx.restore();
    }
  };
})(window.G);
