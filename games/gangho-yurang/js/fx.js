'use strict';
// =====================================================================
//  강호유랑 — fx: 이펙트 조각의 수명 · 움직임 관리 + 문파별 구성
//  그리는 일은 vfx.js 의 셰이더가 하고, 여기서는 「언제 · 어디에 · 어떤 획을」만 정한다.
//  WebGL2 가 없는 기기에서는 같은 조각을 2D 붓획으로 간단히 그린다.
// =====================================================================
(function (G) {
  const { rand, clamp, lerp } = G, C = G.rgb, PI = Math.PI;

  // ------------------------------------------------------------- 문파 색 (먹 · 물든 색 · 날빛)
  //  ink: 획의 몸통, acc: 번지는 색, core: 가장 밝은 날. 대부분은 먹과 진홍만 쓴다 (아미 · 제갈 · 청허자는 제 색)
  const PAL = {
    hwasan: { ink: C('#17100f'), acc: C('#c4142b'), core: C('#fff1ec') },
    jongnam: { ink: C('#1d2126'), acc: C('#8d959c'), core: C('#ffffff') },
    paeng: { ink: C('#0f0b0a'), acc: C('#a3130f'), core: C('#ffe3c8') },
    sorim: { ink: C('#1c1712'), acc: C('#b9a988'), core: C('#fffaf0') },
    dang: { ink: C('#0d0c0f'), acc: C('#8e1022'), core: C('#f3f1f4') },
    emei: { ink: C('#34406b'), acc: C('#8fb0f0'), core: C('#ffffff') },
    jegal: { ink: C('#0d2f31'), acc: C('#c9a24a'), core: C('#fff3cf') },
    binggung: { ink: C('#2f6fa8'), acc: C('#9fdcf5'), core: C('#ffffff') },
    gwisu: { ink: C('#0e0e11'), acc: C('#6d6b74'), core: C('#f2eef0') },
    hyeoldo: { ink: C('#24060a'), acc: C('#c60f16'), core: C('#ffd9cf') },
    muhyeong: { ink: C('#3b3c40'), acc: C('#c9ccd2'), core: C('#ffffff') },
    rujoo: { ink: C('#060507'), acc: C('#9d0f1d'), core: C('#ff9a80') },
    heukmak: { ink: C('#1a0d18'), acc: C('#b3122a'), core: C('#ffc9d4') },
  };
  const RED = { ink: C('#5c0b0c'), acc: C('#c81a1c'), core: C('#ffe6dc') };
  const DARKDUST = { ink: C('#2e2a24'), acc: C('#8d8472'), core: C('#b9ae98') };
  const DUST = { ink: C('#6f6350'), acc: C('#cdbf9f'), core: C('#efe6cf') };
  const PETAL = { ink: C('#7d0a18'), acc: C('#cf1a30'), core: C('#ff9a9a') };
  const LOTUS = { ink: C('#7f9be0'), acc: C('#dfe8ff'), core: C('#ffffff') };
  const FEATHER = { ink: C('#0e3b3c'), acc: C('#bcd0cc'), core: C('#fbfaf2') };
  const LOW = { heukdo: 'paeng', nokrim: 'paeng', salsu: 'dang', elite: 'jongnam' };
  const spr = (f) => { const s = f && f.sect ? f.sect.sprite || f.sect.key : 'jongnam'; return LOW[s] || (PAL[s] ? s : 'jongnam'); };
  G.fxPal = (f) => PAL[spr(f)];
  const isFist = (sp) => sp === 'sorim';

  G.FX = class {
    constructor() { this.parts = []; this.stains = []; this.big = []; this.list = []; this.seed = 1; this.dim = 0; this.dimT = 0; this.dimMax = 0; this.dimCol = [14, 11, 10]; this.amb = 0; G.vfx.init(); G.morph.init(); this.bakeAll(); }
    clear() { this.parts.length = 0; this.stains.length = 0; this.big.length = 0; this.list.length = 0; this.dim = this.dimT = 0; }
    roundClear() { this.parts.length = 0; this.big.length = 0; this.list.length = 0; this.dim = this.dimT = 0; }
    // 늘 나오는 작은 것(바닥 얼룩 · 떠다니는 꽃잎)은 한 번 구워 두고 쓴다
    bakeAll() {
      const V = G.vfx; this.spl = [[], []];
      if (!V.ok && !V.soft) { for (let i = 0; i < 4; i++) { const c = G.makeCanvas(64, 64), x = c.getContext('2d'); x.fillStyle = '#b8182b'; x.beginPath(); x.ellipse(32, 32, 26, 12 + i * 3, 0.3, 0, 7); x.fill(); G.img['fx_petal_0' + (i + 1)] = c; } return; }
      for (let i = 0; i < 6; i++) { const p = { k: 'splat', sd: i * 0.37 + 0.11, K: [0, 0, 0], A: [0, 0, 0] }; this.spl[0].push(V.bake({ ...p, I: [0.07, 0.055, 0.045] }, 128, 128)); if (i < 3) this.spl[1].push(V.bake({ ...p, I: [0.42, 0.04, 0.04] }, 128, 128)); }
      for (let i = 0; i < 4; i++) G.img['fx_splatter_0' + (i + 1)] = V.bake({ k: 'splat', sd: i * 0.23 + 0.4, I: [0.07, 0.055, 0.045], A: [0, 0, 0], K: [0, 0, 0] }, 384, 384);
      for (let i = 0; i < 2; i++) G.img['fx_splatter_red_0' + (i + 1)] = V.bake({ k: 'splat', sd: i * 0.31 + 0.2, I: [0.5, 0.05, 0.05], A: [0, 0, 0], K: [0, 0, 0] }, 384, 384);
      for (let i = 0; i < 4; i++) G.img['fx_petal_0' + (i + 1)] = V.bake({ k: 'part', P: [1, i === 2 ? 2.4 : 0.35 + i * 0.3, 0, 0], sd: i * 0.21 + 0.1, I: PETAL.ink, A: PETAL.acc, K: PETAL.core }, 96, 96);
    }

    // ----------------------------------------------------------- 조각 하나 더하기
    add(k, x, y, w, h, o = {}) {
      const c = o.c || PAL.jongnam;
      const p = { k, x, y, w, h, px: x, py: y, rot: o.rot || 0, pr: o.rot || 0, fx: !!o.fx, life: o.life || 20, age: -(o.delay || 0), P: o.P || [0, 0, 0, 0], Q: o.Q || [0, 0, 0, 0], I: o.ink || c.ink, A: o.acc || c.acc, K: o.core || c.core,
        a: o.a ?? 1, aa: o.aa ?? 1, ka: o.ka || 0, sd: o.sd ?? Math.random(), vx: o.vx || 0, vy: o.vy || 0, g: o.g || 0, vr: o.vr || 0, drag: o.drag || 1, grow: o.grow || 0, w0: w, h0: h, L: o.L || 0, tick: o.tick, floor: o.floor, stain: o.stain, hold: o.hold };
      if (this.list.length > 900) this.list.splice(0, 60);
      this.list.push(p); return p;
    }
    // 바라보는 쪽 기준으로 놓는 획 (o.L: 0 앞 · 1 뒤)
    arc(f, x, y, w, h, a0, sw, o = {}) { return this.add('slash', f.x + f.facing * x, f.y + y, w, h, { life: 17, c: G.fxPal(f), P: [a0, sw, o.th ?? 0.34, o.fr ?? 1.5], Q: [o.mist ?? 0, o.sp ?? 0.26, o.ed ?? 1, o.ro ?? 0.5], ...o, rot: (o.rot || 0) * f.facing, fx: f.facing < 0 }); }
    stab(f, x, y, w, h, o = {}) { return this.add('thrust', f.x + f.facing * x, f.y + y, w, h, { life: 15, c: G.fxPal(f), P: [o.sp ?? 0.24, o.th ?? 0.8, o.fr ?? 1.2, o.heli ?? 0], Q: [0, o.ed ?? 1, 0, 0], ...o, rot: (o.rot || 0) * f.facing, fx: f.facing < 0 }); }
    cut(x, y, len, w, ang, o = {}) { return this.add('gash', x, y, len, w, { life: 24, c: o.c, P: [o.bend || 0, o.ro ?? 0.9, o.sp ?? 0.16, o.root ? 1 : 0], Q: [o.ed ?? 1, o.keep ?? 0.35, o.hair ?? 0.6, 0], ...o, rot: ang }); }
    smoke(x, y, w, h, o = {}) { return this.add('smoke', x, y, w, h, { life: 46, P: [o.den ?? 0.75, o.fr ?? 1, o.flow ?? 0.25, o.shade ?? 1], ...o }); }
    glow(x, y, r, kind, o = {}) { return this.add('glow', x, y, r * 2, r * 2, { life: 14, P: [kind, o.pa ?? Math.random() * 3, o.pow ?? 1, 0], ...o }); }
    bit(shape, x, y, s, o = {}) { return this.add('part', x, y, s, s * (o.asp ?? 1), { life: 50, ...o, P: [shape, o.tilt ?? rand(0, 6), o.v ?? 0, o.fade ?? 0.6] }); }
    ringAt(x, y, r, o = {}) { return this.add('ring', x, y, r * 2, r * 2 * (o.flat ?? 1), { life: 20, P: [o.th ?? 0.22, o.ro ?? 0.7, o.ray ?? 0, o.r0 ?? 0.15], Q: [o.ed ?? 0.8, 0, 0, 0], ...o }); }
    burst(x, y, r, o = {}) { return this.add('burst', x, y, r * 2, r * 2, { life: 17, P: [o.n ?? 8, o.vary ?? 1, o.bias ?? 0, o.hole ?? 0.8], Q: [o.star ?? 1, o.ri ?? 0.5, 1, 0], ...o }); }

    // ----------------------------------------------------------- 두루 쓰는 것 (예전 이름 그대로)
    ink(x, y, dir, n, opt = {}) {
      const m = G.isTouch ? 0.6 : 1;
      for (let i = 0; i < n * 0.8 * m; i++) {
        const sp = rand(3, (opt.power || 14) * 1.25), an = rand(-1.2, 0.75) * (opt.up || 1), red = opt.red && Math.random() < opt.red, s = rand(6, opt.big ? 26 : 17);
        const vx = dir * Math.cos(an) * sp + rand(-1.5, 1.5), vy = Math.sin(an) * sp - rand(0, 4);
        this.add('part', x + rand(-14, 14), y + rand(-14, 14), s * 2, s * 1.1, { life: 70, P: [0, 0, 1, 0], ink: red ? RED.ink : PAL.paeng.ink, vx, vy, g: 0.62, drag: 0.985, stain: red ? 2 : 1, tick: orient });
      }
    }
    petals(x, y, n, spread = 1, dir = 0) {
      for (let i = 0; i < n; i++) this.bit(1, x + rand(-24, 24) * spread, y + rand(-24, 24) * spread, rand(18, 38), { c: PETAL, asp: 0.8, vx: dir * rand(3, 15) + rand(-10, 10) * spread, vy: rand(-12, 4) * spread, g: 0.09, drag: 0.965, vr: rand(-0.14, 0.14), rot: rand(0, 6), life: rand(60, 115) | 0, tick: flutter, floor: 10 });
    }
    mist(x, y, n, size = 60, dir = 0) { for (let i = 0; i < n; i++) this.smoke(x + rand(-40, 40), y + rand(-26, 26), size * rand(2.6, 4.4), size * rand(1.8, 3), { ink: C('#9b978c'), acc: C('#f1ebdb'), a: 0.6, vx: dir * rand(0.5, 3) + rand(-0.6, 0.6), vy: rand(-0.5, 0.1), life: rand(40, 72) | 0, grow: 0.008 }); }
    dust(x, y, n = 3, dir = 0) {
      n = Math.min(n, 10);
      for (let i = 0; i < n; i++) this.smoke(x + rand(-36, 36), y - rand(6, 30), rand(130, 240), rand(70, 120), { c: this.dimT > 0 ? DARKDUST : DUST, a: 0.72, vx: dir * rand(1, 5) + rand(-2.4, 2.4), vy: rand(-1.1, -0.1), drag: 0.95, life: rand(24, 40) | 0, grow: 0.012 });
      for (let i = 0; i < n; i++) this.bit(11, x + rand(-30, 30), y - 6, rand(5, 12), { c: DUST, ink: C('#4d4437'), vx: dir * rand(1, 7) + rand(-4, 4), vy: rand(-7, -2), g: 0.55, vr: rand(-0.3, 0.3), life: 30, floor: 8 });
    }
    ring(x, y, r0, grow, life = 18) { this.ringAt(x, y, r0 + grow * 9, { flat: 0.34, life: life + 4, r0: 0.2, c: PAL.jongnam }); }
    slash(x, y, ang, len, w, opt = {}) { this.cut(x, y, len * 1.5, Math.max(60, w * 5), ang, { c: opt.red ? RED : PAL.paeng, life: (opt.life || 14) + 8, bend: rand(-0.25, 0.25) }); }
    impact(x, y, size, red) { this.burst(x, y, size * 1.15, { c: red ? { ...PAL.paeng } : PAL.jongnam, rot: rand(0, 6), star: red ? 1 : 0.7 }); }
    sparks(x, y, dir) {
      this.glow(x, y, 190, 1, { c: { ink: PAL.paeng.ink, acc: C('#ffb98a'), core: C('#ffffff') }, life: 11, pow: 1.2 });
      this.ringAt(x, y, 120, { life: 13, th: 0.12, c: PAL.jongnam, r0: 0.3 });
      for (let i = 0; i < 16; i++) { const a = (dir > 0 ? 0 : PI) + rand(-1.25, 1.25), sp = rand(8, 24); this.add('part', x, y, rand(46, 110), rand(5, 9), { life: rand(9, 18) | 0, P: [2, 0, 0, 0], ink: C('#3a1a0c'), acc: C('#e8622a'), core: C('#fff6df'), rot: a, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: 0.5, drag: 0.92, tick: orient }); }
    }
    text(x, y, str, color, size = 70) { this.parts.push({ t: 'text', x, y, str, color, size, life: 60, max: 60 }); }
    afterimage(canvas, ox, oy, w, h) { this.big.push({ t: 'after', c: canvas, ox, oy, w, h, life: 16, max: 16 }); }

    // ----------------------------------------------------------- 싸움에서 부르는 것
    // 휘두른 순간 (빗나가도 나온다)
    swoosh(f, sw, key, i = 0) {
      const sp = spr(f), S = STYLE[sp] || {}, K = (key || f.moveKey || 'L1');
      const own = S[K] || (f.sect.boss && BOSS[sp] && BOSS[sp][K]); if (own && own(this, f, i, sw) !== false) return;
      (NORMAL[K] || NORMAL.L2)(this, f, S, i, sw); if (S.after) S.after(this, f, K);
    }
    // 한기 든 몸에서 떨어지는 서리
    frostBite(f) { const c = PAL.binggung, y = f.y - rand(30, 340); this.bit(13, f.x + rand(-70, 70), y, rand(16, 28), { c, vx: rand(-1, 1), vy: rand(0.4, 2), vr: rand(-0.06, 0.06), life: 44, L: Math.random() < 0.5 ? 1 : 0 }); if (Math.random() < 0.5) this.smoke(f.x + rand(-50, 50), f.y - 24, 170, 70, { ink: C('#8fbcd8'), acc: C('#eaf8ff'), a: 0.5, life: 34, vx: rand(-1, 1) }); }
    styleOf(f) { return STYLE[spr(f)] || STYLE.jongnam; }
    castFrame(f, fr) { const S = STYLE[spr(f)]; if (S && S.frame) S.frame(this, f, f.moveKey, fr); }
    // 맞은 순간
    hit(a, d, x, y, dir, ang, heavy, counter, o = {}) {
      const sp = spr(a), c = PAL[sp], S = STYLE[sp] || {}, r = heavy ? 250 : 150;
      if (isFist(sp)) { this.ringAt(x, y, r * 0.95, { c, life: 17, th: 0.3, ray: 1, r0: 0.1 }); this.burst(x, y, r * 0.95, { c, n: 14, vary: 0.5, star: 1.2, hole: 0.95, rot: ang }); }
      else {
        this.burst(x, y, r, { c: { ink: c.ink, acc: heavy || counter ? RED.acc : c.acc, core: c.core }, rot: ang, bias: 0.75, n: heavy ? 10 : 7, star: heavy ? 1.15 : 0.95 });
        if (!S.noCut) this.cut(x, y, heavy ? 560 : 380, heavy ? 120 : 76, ang + rand(-0.2, 0.2), { c: counter ? RED : c, life: heavy ? 24 : 18, bend: rand(-0.3, 0.3), ed: 1.2 });
      }
      this.glow(x, y, heavy ? 210 : 120, 0, { c: { ink: c.ink, acc: c.core, core: c.core }, life: heavy ? 9 : 7, pow: 0.55 });
      for (let i = 0; i < (heavy ? 13 : 7); i++) { const q = ang + rand(-0.75, 0.75), v = rand(9, heavy ? 30 : 20); this.add('part', x, y, rand(50, heavy ? 150 : 95), rand(4, 9), { life: rand(9, 17) | 0, P: [2, 0, 0, 0], ink: c.ink, acc: c.acc, core: c.core, rot: q, vx: Math.cos(q) * v, vy: Math.sin(q) * v, drag: 0.88, g: 0.25, tick: orient }); }
      this.ink(x, y, dir, heavy ? 15 : 7, { red: heavy ? 0.6 : 0.35, power: heavy ? 18 : 12, big: heavy });
      if (S.hit) S.hit(this, a, x, y, dir, heavy);
    }
    // 막은 순간: 칼날 불꽃 + 몸 앞의 둥근 기막
    block(d, x, y, dir) {
      const c = G.fxPal(d); this.sparks(x, y, -dir);
      this.add('slash', d.x - dir * 26, d.y - 215, 250, 460, { c: { ink: c.ink, acc: c.acc, core: c.core }, life: 14, fx: dir > 0, P: [-1.25, 2.5, 0.16, 1.2], Q: [0.2, 0.2, 1, 0.2], a: 0.85 });
    }
    // 필살 시작: 무대가 먹빛으로 가라앉는다
    ultStart(f) { const c = PAL[spr(f)]; this.dimT = 92; this.dimMax = 0.66; this.dimCol = [c.ink[0] * 120 + 6, c.ink[1] * 120 + 5, c.ink[2] * 120 + 6]; }
    ultSlash(me, v, last) {
      const S = STYLE[spr(me)], x = v.x, y = v.y - 200; this.dimT = Math.max(this.dimT, 50);
      (S.link || STYLE.hwasan.link)(this, me, x, y, last); this.ink(x, y, me.facing, 10, { red: 0.5, power: 18, big: true });
    }
    plumBloom(x, y, me) { this.dimT = Math.max(this.dimT, 62); (STYLE[spr(me)].bloom || STYLE.hwasan.bloom)(this, me, x, y); }
    mountainSword(x, y, me) { this.dimT = 74; (STYLE[spr(me)].drop || STYLE.jongnam.drop)(this, me, x); }
    ultLand(me, x) { this.dimT = Math.max(this.dimT, 46); (STYLE[spr(me)].land || STYLE.jongnam.land)(this, me, x); if (!STYLE[spr(me)].noShock) this.groundShock(x, PAL[spr(me)]); }
    groundShock(x, c) {
      this.ringAt(x, -6, 620, { c, flat: 0.26, life: 30, th: 0.24, ray: 0.7, r0: 0.08, ed: 1.2 }); this.ringAt(x, -6, 400, { c, flat: 0.28, life: 22, delay: 4, th: 0.16, r0: 0.08 });
      for (let i = 0; i < 7; i++) { const s = i % 2 ? 1 : -1, a = rand(-0.05, 0.05); this.cut(x + s * rand(90, 200), rand(6, 46), rand(240, 460), rand(20, 40), a + (s < 0 ? PI : 0), { c: { ink: C('#0d0a09'), acc: c.acc, core: c.core }, life: 70, keep: 0.6, root: 1, ed: 0.5, sp: 0.1, bend: rand(-0.4, 0.4), L: 1 }); }
      for (let i = 0; i < 22; i++) this.bit(11, x + rand(-120, 120), -10, rand(9, 30), { ink: C('#2a251f'), c: DUST, vx: rand(-13, 13), vy: rand(-25, -8), g: 0.95, vr: rand(-0.4, 0.4), life: 60, floor: 12 });
      this.dust(x, 0, 10); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) this.smoke(x + s * 60, -40, rand(260, 380), rand(130, 190), { c: DARKDUST, a: 0.75, vx: s * rand(6, 17), vy: rand(-2, 0), drag: 0.93, life: rand(34, 54) | 0, grow: 0.014 });
    }

    // ----------------------------------------------------------- 날아가는 것 · 장판
    projTick(p) {
      const c = G.fxPal(p.owner), k = projKind(p), dir = Math.sign(p.vx) || p.owner.facing; p.age2 = (p.age2 || 0) + 1; if (p.life < 6) return;
      if (k === 'knife') { if (p.age2 % 2 === 0) this.add('part', p.x - dir * 30, p.y, 120, 6, { life: 9, P: [2, 0, 0, 0], ink: c.ink, acc: c.acc, core: c.core, rot: p.rot + (dir < 0 ? PI : 0), a: 0.55 }); }
      else if (k === 'fist') { if (p.age2 % 3 === 0) this.ringAt(p.x - dir * 30, p.y, 105, { c, life: 15, th: 0.12, r0: 0.45, flat: 1.5, a: 0.75 }); if (p.age2 % 2 === 0) this.smoke(p.x - dir * 60, p.y + rand(-40, 40), 150, 110, { ink: C('#8c8372'), acc: C('#f4eedd'), a: 0.5, life: 20, vx: -dir * 2 }); }
      else if (k === 'poison') { if (p.age2 % 6 === 1 && p.life > 34) this.smoke(p.x + rand(-130, 130), p.y + rand(-60, 110), rand(300, 430), rand(210, 300), { ink: C('#0b0a0c'), acc: C('#54434b'), core: C('#7b1024'), ka: 0.5, den: 0.8, a: 0.72, life: 62, vx: rand(-0.6, 0.6), vy: rand(-0.7, 0), flow: 0.5, fr: 1.3 }); if (p.age2 % 4 === 0) this.bit(0, p.x + rand(-150, 150), p.y + rand(-20, 130), rand(6, 13), { ink: C('#7b1024'), life: 40, vy: rand(-2, -0.6), vx: rand(-0.5, 0.5), v: 0, fade: 0.3 }); }
      else if (k === 'fan') { if (p.age2 % 2 === 0) this.add('slash', p.x, p.y, 260, 230, { c, life: 11, rot: p.rot * 1.4, P: [0, 2.6, 0.2, 1.4], Q: [0.4, 0.2, 0.9, 0.3], a: 0.6 }); if (p.age2 % 5 === 0) this.bit(4, p.x, p.y, rand(34, 56), { c: FEATHER, asp: 0.5, vx: rand(-3, 3), vy: rand(-3, 2), g: 0.06, vr: rand(-0.1, 0.1), life: 44, rot: rand(0, 6) }); }
      else if (k === 'bagua') { if (p.arm <= 0 && p.age2 % 7 === 0) this.bit(4, p.x + rand(-170, 170), -6, rand(26, 44), { c: FEATHER, asp: 0.5, vy: rand(-3.4, -1.6), vx: rand(-0.5, 0.5), life: 46, rot: -PI / 2 + rand(-0.4, 0.4), fade: 0.3 }); }
      else if (k === 'ice') { // 얼음창: 지나간 자리에 서리 고리와 눈가루가 남는다
        const K = G.iceKit; if (p.age2 % 3 === 1) this.ringAt(p.x - dir * 90, p.y, 120, { c, ink: C('#a9d8f2'), life: 18, th: 0.10, flat: 1.8, r0: 0.4 });
        if (p.age2 % 2 === 0) K.fog(this, p.x - dir * 170, p.y + rand(-16, 16), rand(260, 360), rand(120, 170), { life: 34, vx: dir * 4, drag: 0.92, den: 0.5 });
        K.chips(this, p.x - dir * rand(20, 200), p.y, 1, 9, { a: dir > 0 ? 0 : PI, fan: 0.9, s: 34, r: 30, g: 0.2 }); if (p.age2 % 2) K.flakes(this, p.x - dir * rand(60, 220), p.y, 1, 20, 34, { vx: dir * 3 }); K.dustIce(this, p.x - dir * 120, p.y, 2, 60, 26, 3);
        if (p.age2 % 4 === 0) K.ice(this, p.age2 % 8 ? 'tallA' : 'tallB', p.x - dir * 60, rand(110, 170), { life: 38, rot: dir * 0.25 });
      }
      else if (k === 'needle') { if (p.age2 % 2 === 0) this.cut(p.x - dir * 90, p.y, 260, 12, dir > 0 ? 0 : PI, { c, life: 12, ro: 0.2, a: 0.6 }); }
      else if (k === 'flame') { if (p.age2 % 2 === 0) this.add('flame', p.x - dir * 50 + rand(-20, 20), p.y - 20, rand(150, 230), rand(220, 330), { c, life: 26, P: [0.75, 0.055, 1.1, 1], a: 0.9 }); if (p.age2 % 3 === 0) this.bit(0, p.x + rand(-60, 60), p.y, rand(5, 11), { ink: c.acc, vy: rand(-6, -2), life: 26, fade: 0.2 }); }
      else if (p.age2 % 2 === 0) this.smoke(p.x, p.y, 150, 110, { c, a: 0.5, life: 18 });
    }
    projPrims(p, out) {
      const c = G.fxPal(p.owner), k = projKind(p), dir = p.flip ? -1 : 1, a = p.alpha * (p.zone || p.trap ? Math.min(1, p.life / 24, (p.max - p.life) / 10) : Math.min(1, p.life / 6)), ag = p.max - p.life;
      const add = (kd, w, h, o) => out.push(Object.assign({ k: kd, x: p.x, y: p.y, w, h, rot: 0, fx: dir < 0, t: 0.3, sd: 0.37, a, I: c.ink, A: c.acc, K: c.core }, o));
      if (k === 'knife') add('part', 150, 44, { P: [5, 0, 0, 0], rot: p.rot });
      else if (k === 'fist') { add('vortex', 340, 340, { P: [3, 0.42, 2.6, 0.5], Q: [1.1, 0, 0, 0] }); add('palm', 130, 150, { P: [0.1, 0.8, 0, 0], rot: dir * 1.45, a: a * 0.9, x: p.x + dir * 12 }); }
      else if (k === 'fan') { add('glow', 260, 260, { P: [0, 0, 0.5, 0], t: 0.2 }); add('part', 190, 190, { P: [10, 0, 0, 0], rot: p.rot * 1.5 }); }
      else if (k === 'bagua') { const on = p.arm <= 0, rv = clamp(ag / 14, 0, 1.2); add('sigil', 470, 120, { P: [0, G.vfx.T * 0.012, rv, on ? 0.75 : 0.25], t: p.done ? 0.85 : 0.3, y: p.y + 6, fx: false }); if (on) add('beam', 420, 210, { P: [1, 0.95, 0.9, 0], a: a * 0.22, y: p.y - 96, fx: false }); }
      else if (k === 'ice') { const T = G.vfx.T, E = G.ICECELL; add('glow', 460, 280, { P: [0, 0, 0.5, 0], t: 0.2, a: a * 0.8 }); add('fog', 520, 190, { P: [0.7, 1.2, 0, 0], t: 0.3 + 0.05 * Math.sin(T * 0.2), x: p.x - dir * 190, sd: (T * 0.004) % 1, a: a * 0.9 }); for (let i = 0; i < 3; i++) { const q = T * 0.16 + i * 2.094; add('ice', 46, 250, { P: [E.spike, 0.02, 0.99, 1], Q: [0, 0, 0, 0], t: 0.4, rot: dir * PI / 2, fx: false, x: p.x - dir * 60, y: p.y + Math.sin(q) * 46, sd: 0.2 * i, a: a * (0.75 + 0.25 * Math.cos(q)) }); } add('ice', 128, 470, { P: [E.spear, 0.02, 0.99, 1.4], Q: [0, 0, 0, 0], t: 0.4, rot: dir * PI / 2, fx: false, sd: 0.5 }); add('flake', 250, 250, { P: [T * 0.06, 1.1, 0.8, 1], t: 0.3, x: p.x - dir * 190, a: a * 0.9 }); }
      else if (k === 'needle') add('part', 340, 30, { P: [3, 0, 0, 0] });
      else if (k === 'flame') { add('flame', 330, 420, { P: [0.8, 0.06, 1.2, 1], y: p.y - 70, t: 0.3 }); add('flame', 210, 280, { P: [0.7, 0.08, 1, 1], y: p.y - 30, x: p.x + dir * 80, t: 0.3, sd: 0.8 }); }
      else if (k !== 'poison') add('vortex', 220, 220, { P: [3, 0.4, 2, 0.6], Q: [0.8, 0, 0, 0] });
    }

    // ----------------------------------------------------------- 갱신
    update(rate = 1) {
      G.vfx.T += rate;
      for (const p of this.list) {
        p.age += rate; if (p.age < 0) continue;
        if (p.vx || p.vy || p.g) { const d = Math.pow(p.drag, rate); p.vx *= d; p.vy = p.vy * d + p.g * rate; p.x += p.vx * rate; p.y += p.vy * rate; }
        p.rot += p.vr * rate; if (p.grow) { p.w *= 1 + p.grow * rate; p.h *= 1 + p.grow * rate; } if (p.tick) p.tick(p, rate, this);
        if (p.stain && p.y >= 4 && p.vy > 0) { p.age = p.life; if (Math.random() < 0.6) this.addStain(p.x, rand(6, 62), p.w * 0.24, p.stain === 2); }
        if (p.floor != null && p.y > p.floor && p.vy > 0) { p.y = p.floor; p.vx *= 0.6; p.vy = 0; p.g = 0; p.vr = 0; p.tick = null; }
      }
      let n = 0; for (const p of this.list) if (p.age < p.life) this.list[n++] = p; this.list.length = n;
      if (rate < 1) return;
      for (const p of this.parts) { p.life--; p.py = p.y; p.y -= p.life > 48 ? 3.2 : 0.6; }
      this.parts = this.parts.filter((p) => p.life > 0);
      for (const b of this.big) b.life--; this.big = this.big.filter((b) => b.life > 0);
      for (const s of this.stains) s.life--; if (this.stains.length && this.stains[0].life <= 0) this.stains.shift();
      if (this.dimT > 0) this.dimT--; this.dim = lerp(this.dim, this.dimT > 0 ? this.dimMax : 0, this.dimT > 0 ? 0.13 : 0.07); if (this.dim < 0.004) this.dim = 0;
    }
    snap() { for (const p of this.list) { p.px = p.x; p.py = p.y; p.pr = p.rot; p.pa = p.age; } }
    addStain(x, y, r, red) { this.stains.push({ x, y, w: r * rand(9, 15), a: rand(0.3, 0.55), life: 1500, im: G.pick(this.spl[red ? 1 : 0].length ? this.spl[red ? 1 : 0] : [null]), red, rot: rand(0, 6) }); if (this.stains.length > 160) this.stains.shift(); }

    // ----------------------------------------------------------- 그리기
    drawStains(ctx) {
      for (const s of this.stains) { ctx.save(); ctx.translate(s.x, s.y); ctx.scale(1, 0.22); ctx.rotate(s.rot); ctx.globalAlpha = s.a * Math.min(1, s.life / 200);
        if (s.im) ctx.drawImage(s.im, -s.w / 2, -s.w / 2, s.w, s.w); else { ctx.fillStyle = s.red ? '#6b0d0c' : '#16120e'; G.inkBlob(ctx, 0, 0, s.w * 0.3, 7); } ctx.restore(); }
    }
    drawAfter(ctx, k) {
      for (const b of this.big) if (b.t === 'after') { ctx.save(); ctx.setTransform(k, 0, 0, k, 0, 0); ctx.globalAlpha = Math.pow(b.life / b.max, 1.4) * 0.4; ctx.drawImage(b.c, b.ox, b.oy, b.w, b.h); ctx.restore(); }
    }
    // 필살 때 무대를 어둡게 (무인과 이펙트는 그 위에서 또렷하다)
    drawDim(ctx, k) {
      if (this.dim <= 0) return; const [r, g, b] = this.dimCol.map((v) => v | 0); ctx.setTransform(k, 0, 0, k, 0, 0);
      const gr = ctx.createRadialGradient(G.W / 2, G.H * 0.62, 160, G.W / 2, G.H * 0.62, G.W * 0.72); gr.addColorStop(0, `rgba(${r},${g},${b},${this.dim * 0.72})`); gr.addColorStop(1, `rgba(${r},${g},${b},${Math.min(1, this.dim * 1.35)})`);
      ctx.fillStyle = gr; ctx.fillRect(0, 0, G.W, G.H);
    }
    prims(L, al, projs) {
      const out = [];
      for (const p of this.list) if (p.L === L && p.age >= 0) out.push({ k: p.k, x: lerp(p.px, p.x, al), y: lerp(p.py, p.y, al), w: p.w, h: p.h, rot: p.pr + (p.rot - p.pr) * al, fx: p.fx, t: clamp((p.pa >= 0 ? lerp(p.pa, p.age, al) : p.age) / p.life, 0, 1), sd: p.sd, a: p.a, aa: p.aa, ka: p.ka, P: p.P, Q: p.Q, I: p.I, A: p.A, K: p.K });
      if (projs) for (const p of projs) this.projPrims(p, out);
      return out;
    }
    layer(ctx, k, cam, L, projs) {
      const V = G.vfx, list = this.prims(L, G.game && G.game.alpha != null ? G.game.alpha : 1, projs);
      if (!list.length) return;
      if (!V.ok && V.soft) {
        cam.apply(ctx, k); V.left = 12; V.until = performance.now() + 9;
        for (const p of list) {
          if (p.a < 0.02) continue; if (p.k === 'ice' || p.k === 'icefrag') { if (!G.vfxart.tx.ice) G.vfxart.warm('ice'); flat2d(ctx, p); continue; } const im = V.tile(p); if (!im) continue;
          const fade = p.k === 'part' ? Math.min(1, (1 - p.t) * 3) : 1;
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); if (p.fx) ctx.scale(-1, 1); ctx.globalAlpha = Math.min(1, p.a) * fade; ctx.drawImage(im, -p.w / 2, -p.h / 2, p.w, p.h); ctx.restore();
        }
        return;
      }
      if (!V.ok) { cam.apply(ctx, k); for (const p of list) flat2d(ctx, p); return; }
      const q = Math.min(1, (G.isTouch ? 1100 : 1700) * [0.5, 0.7, 1][G.lv] / ctx.canvas.width); V.size(ctx.canvas.width * q, ctx.canvas.height * q);
      const z = cam.z; V.draw(list, [G.W / 2 - cam.x * z + cam.sx, G.SCREEN_GROUND - cam.y * z + cam.sy, z], G.W, G.H);
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.drawImage(V.cv, 0, 0, ctx.canvas.width, ctx.canvas.height);
    }
    draw(ctx) { // 글자
      for (const p of this.parts) { const e = 60 - p.life, s = e < 7 ? 1 + (1 - e / 7) * 0.7 : 1; G.text(ctx, p.str, p.x, p.y, p.size * s, p.color, { stroke: 'rgba(240,232,214,0.95)', strokeW: 9, alpha: Math.min(1, p.life / 15, (e + 1) / 3) }); }
    }
    drawImgP(ctx, im, x, y, w, rot, fx, fy, a) { const h = w * im.height / im.width; ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(fx ? -1 : 1, fy ? -1 : 1); ctx.globalAlpha = a; ctx.drawImage(im, -w / 2, -h / 2, w, h); ctx.restore(); }
  };

  // ------------------------------------------------------------- 조각 움직임
  function orient(p) { if (p.vx || p.vy) p.rot = Math.atan2(p.vy, p.vx); }
  function flutter(p, r) { p.P = [p.P[0], p.P[1] + 0.13 * r, p.P[2], p.P[3]]; p.vx += Math.sin(p.age * 0.09 + p.sd * 9) * 0.10 * r; if (p.vy > 2.2) p.vy = 2.2; }
  function projKind(p) {
    const n = p.img || ''; if (/ice/.test(n)) return 'ice'; if (p.trap) return 'bagua'; if (p.zone) return 'poison'; if (p.boomer) return 'fan'; if (/dang_knife/.test(n)) return 'knife'; if (/needle|muhyeong/.test(n)) return 'needle'; if (/flame|rujoo/.test(n)) return 'flame'; if (/impact/.test(n)) return 'fist'; return 'etc';
  }
  // WebGL2 가 없을 때: 모양만 간단히
  function flat2d(ctx, p) {
    if (p.k === 'fog' || p.k === 'focus' || p.k === 'shard' || p.k === 'wave' || p.k === 'helix' || p.k === 'palm' || p.k === 'palmc' || p.k === 'blizz' || (p.k === 'part' && p.w > 400)) return; // 화면을 덮는 것은 간단히 그리면 답답하다
    const col = (c, a) => `rgba(${c[0] * 255 | 0},${c[1] * 255 | 0},${c[2] * 255 | 0},${a})`, a = p.a * (1 - p.t); ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); if (p.fx) ctx.scale(-1, 1); ctx.fillStyle = col(p.I, a); ctx.strokeStyle = col(p.I, a);
    if (p.k === 'slash') { const pts = [], ws = [], n = 14; for (let i = 0; i <= n; i++) { const u = i / n, an = p.P[0] + p.P[1] * u; pts.push([Math.cos(an) * p.w * 0.43, Math.sin(an) * p.h * 0.43]); ws.push(p.w * 0.10 * Math.sin(PI * Math.pow(u, 1.5)) * (1 - p.t * 0.7)); } ctx.beginPath(); G.taperPath(ctx, pts, ws); ctx.fill(); }
    else if (p.k === 'ice' || p.k === 'icefrag') { // 구워 둔 수정 그림: 땅에서 솟고, 끝에 스러진다
      const F = G.iceFlat, frag = p.k === 'icefrag', [sx, sy, sw, sh] = F.cell(frag ? 8 + ((p.sd * 97 + p.P[1] * 3 + p.P[2]) | 0) % 10 : p.P[0]), s = Math.min(1, p.t / Math.max(0.02, p.P[1])), q = s - 1, gr = frag ? 1 : Math.max(0.02, 1 + 2.2 * q * q * q + 1.2 * q * q), end = frag || p.P[2] >= 0.985 ? 1 : Math.min(1, (1 - p.t) * 4);
      ctx.globalAlpha = Math.min(1, p.a) * end * (frag ? Math.min(1, (1 - p.t) * 2.6) : 1 - p.Q[0] * 0.62); if (!frag && p.Q[1]) { const v = Math.min(1, gr); ctx.drawImage(F.ice(), sx, sy, sw, sh * v, -p.w / 2, p.h / 2 - p.h * gr, p.w, p.h * gr); } else ctx.drawImage(F.ice(), sx, sy, sw, sh, -p.w / 2, -p.h / 2, p.w, p.h); }
    else if (p.k === 'icearc') { // 궤적을 따라 얼어붙은 수정 갈기
      const F = G.iceFlat, im = F.ice(), n = 20, sg = Math.sign(p.P[1]) || 1, on = Math.min(1, p.t * 5); for (let i = 0; i < n; i++) { const u = (i + 0.5) / n; if (u > on) break; const an = p.P[0] + p.P[1] * u, e = Math.sin(PI * Math.pow(u, 1.3)), l = p.w * 0.25 * p.P[2] * (0.25 + e) * (0.8 + 0.4 * ((i * 0.618) % 1)), r = 0.44, [sx, sy, sw, sh] = F.cell(6 + i % 2); ctx.save(); ctx.translate(Math.cos(an) * p.w * r, Math.sin(an) * p.h * r); ctx.rotate(Math.atan2(Math.cos(an) * p.h * sg, -Math.sin(an) * p.w * sg) - PI / 2 + sg * 0.30); ctx.globalAlpha = p.a * Math.min(1, (1 - p.t) * 2.2) * Math.min(1, 0.25 + e); ctx.drawImage(im, sx, sy, sw, sh, -l * 0.13, -l * 0.15, l * 0.26, l); ctx.restore(); } }
    else if (p.k === 'icefloor') { const g = ctx.createRadialGradient(0, 0, 0, 0, 0, p.w / 2); g.addColorStop(0, 'rgba(214,244,255,0.85)'); g.addColorStop(0.6, 'rgba(120,196,232,0.65)'); g.addColorStop(1, 'rgba(120,196,232,0)'); ctx.globalAlpha = p.a * Math.min(1, (1 - p.t) * 3) * Math.min(1, p.t * 8); ctx.fillStyle = g; ctx.scale(1, p.h / p.w); ctx.fillRect(-p.w / 2, -p.w / 2, p.w, p.w); }
    else if (p.k === 'moon') { ctx.beginPath(); ctx.arc(-p.w * 0.1, 0, p.h * 0.46, -1.1, 1.1); ctx.quadraticCurveTo(p.w * 0.12, 0, -p.w * 0.1 + Math.cos(1.1) * p.h * 0.46, -Math.sin(1.1) * p.h * 0.46); ctx.fill(); }
    else if (p.k === 'flake' || p.k === 'snow') { ctx.rotate(p.P[0]); ctx.globalAlpha = Math.min(p.w > 300 ? 0.55 : 1, p.a * (1 - p.t) * 1.6); ctx.drawImage(G.iceFlat.flake(), -p.w / 2, -p.h / 2, p.w, p.h); }
    else if (p.k === 'bolt') G.brushStroke(ctx, 0, -p.h / 2, rand(-20, 20), p.h / 2, p.w * 0.05, 1);
    else if (p.k === 'thrust' || p.k === 'gash') G.brushStroke(ctx, -p.w / 2, 0, p.w / 2, 0, p.h * 0.3 * (1 - p.t), p.h * 0.1);
    else if (p.k === 'burst') for (let i = 0; i < 9; i++) { const an = i * 0.7 + p.sd * 6, r = p.w * 0.5 * (0.5 + (i * 0.37 % 0.5)) * Math.min(1, p.t * 4); G.brushStroke(ctx, 0, 0, Math.cos(an) * r, Math.sin(an) * r, p.w * 0.05, 0); }
    else if (p.k === 'ring') { ctx.lineWidth = 10 * (1 - p.t) + 1; ctx.beginPath(); ctx.ellipse(0, 0, p.w * 0.45 * Math.min(1, 0.2 + p.t * 1.4), p.h * 0.45 * Math.min(1, 0.2 + p.t * 1.4), 0, 0, PI * 2); ctx.stroke(); }
    else if (p.k === 'smoke' || p.k === 'glow' || p.k === 'flame' || p.k === 'beam') { const g = ctx.createRadialGradient(0, 0, 0, 0, 0, p.w / 2); g.addColorStop(0, col(p.k === 'smoke' || p.k === 'flame' ? p.I : p.K, a * 0.5)); g.addColorStop(1, col(p.I, 0)); ctx.fillStyle = g; ctx.scale(1, p.h / p.w); ctx.fillRect(-p.w / 2, -p.w / 2, p.w, p.w); }
    else if (p.k === 'part') { ctx.fillStyle = col(p.P[0] === 0 || p.P[0] === 11 ? p.I : p.A, p.a * Math.min(1, (1 - p.t) * 2)); ctx.beginPath(); ctx.ellipse(0, 0, p.w * 0.4, p.h * 0.3, 0, 0, PI * 2); ctx.fill(); }
    else { ctx.lineWidth = 6; ctx.strokeStyle = col(p.A, a); ctx.beginPath(); ctx.ellipse(0, 0, p.w * 0.4, p.h * 0.4, 0, 0, PI * 2); ctx.stroke(); }
    ctx.restore();
  }
  G.fxKit = { PAL, RED, DUST, PETAL, LOTUS, FEATHER, C, orient, flutter };

  // ============================================================= 기본 공격 (문파 색 · 굵기만 다르다)
  //  S.th 굵기 · S.fr 결 · S.ro 거칠기 · S.mist 번짐 · S.n 겹 수(발톱)
  const st = (S, o) => ({ th: 0.42 * (S.th ?? 1), fr: S.fr ?? 1.5, ro: S.ro ?? 0.5, mist: S.mist ?? 0, ed: S.ed ?? 1, ...o });
  const multi = (S, fn) => { const n = S.n || 1; for (let i = 0; i < n; i++) fn(n > 1 ? 1 - i * 0.17 : 1, i, n > 1 ? 0.52 : 1); };
  const NORMAL = {
    L1(X, f, S) { const r = S.reach || 1; if (S.fist) return fistHit(X, f, 200, -258, 1); X.stab(f, 285 * r, -284, 640 * r, 150 * (S.th ?? 1), { ed: S.ed ?? 1, heli: S.heli ?? 0.35 }); if ((S.n || 1) > 1) for (const y of [-34, 34]) X.stab(f, 250 * r, -284 + y, 480 * r, 70, { delay: 1 }); },
    L2(X, f, S) { if (S.fist) return fistHit(X, f, 205, -246, 1.15); multi(S, (z, i, t) => X.arc(f, 60, -232 + i * 26, 760 * z, 360 * z, 3.0, -3.35, st(S, { rot: -0.09, th: 0.50 * (S.th ?? 1) * t, delay: i }))); },
    HI(X, f, S) { if (S.fist) { X.arc(f, 60, -270, 560, 720, 1.3, -2.6, st(S, { th: 0.26, mist: 0.5 })); return fistHit(X, f, 170, -350, 1.3, -1.1); } multi(S, (z, i, t) => X.arc(f, 10 - i * 14, -262, 700 * z, 800 * z, 1.35, -2.95, st(S, { th: 0.44 * (S.th ?? 1) * t, delay: i, life: 19 }))); },
    LO(X, f, S) { multi(S, (z, i, t) => X.arc(f, 70, -84 - i * 14, 760 * z, 270 * z, 3.05, -3.3, st(S, { th: 0.52 * (S.th ?? 1) * t, delay: i, rot: 0.03 }))); X.dust(f.x + f.facing * 180, 0, 2, f.facing); },
    A(X, f, S) { if (S.fist) { X.arc(f, 20, -190, 520, 560, -1.9, 2.3, st(S, { th: 0.25, mist: 0.5 })); return fistHit(X, f, 150, -120, 1.05, 0.9); } multi(S, (z, i, t) => X.arc(f, 14, -196, 640 * z, 660 * z, -2.2, 2.75, st(S, { th: 0.44 * (S.th ?? 1) * t, delay: i }))); },
    FIN(X, f, S) { // 한 바퀴: 몸 뒤로 도는 획(뒤층) + 몸 앞으로 나오는 획(앞층)
      X.arc(f, 40, -236, 820, 330, 0.1, -3.2, st(S, { L: 1, a: 0.85, rot: -0.14, life: 20, th: 0.42 * (S.th ?? 1) })); multi(S, (z, i, t) => X.arc(f, 50, -232 + i * 24, 860 * z, 430 * z, 3.1, -3.55, st(S, { delay: 3 + i, rot: -0.14, life: 22, th: 0.54 * (S.th ?? 1) * t })));
      if (S.fist) fistHit(X, f, 210, -230, 1.7); else X.ringAt(f.x + f.facing * 60, f.y - 220, 420, { c: G.fxPal(f), flat: 0.42, life: 18, delay: 4, th: 0.10, a: 0.6 }); },
    FINU(X, f, S) { multi(S, (z, i, t) => X.arc(f, 10 - i * 16, -290, 780 * z, 960 * z, 1.5, -3.15, st(S, { th: 0.48 * (S.th ?? 1) * t, delay: i, life: 23 }))); X.stab(f, 120, -420, 640, 120, { rot: -1.25, heli: 0.6, life: 18, a: 0.8 }); if (S.fist) fistHit(X, f, 170, -370, 1.6, -1.2); X.dust(f.x + f.facing * 90, 0, 4, f.facing); },
    FIND(X, f, S) { multi(S, (z, i, t) => X.arc(f, 70, -84 - i * 14, 900 * z, 310 * z, 3.1, -3.5, st(S, { th: 0.56 * (S.th ?? 1) * t, delay: i, life: 22 }))); X.ringAt(f.x + f.facing * 160, -8, 330, { c: G.fxPal(f), flat: 0.22, life: 20, th: 0.2 }); X.dust(f.x + f.facing * 200, 0, 6, f.facing); },
    RIP(X, f, S) { X.arc(f, 60, -240, 1000, 1000, -2.35, 3.05, st(S, { th: 0.42 * (S.th ?? 1), life: 26, ed: 1.3 })); X.ringAt(f.x + f.facing * 180, -10, 380, { c: G.fxPal(f), flat: 0.24, life: 22, delay: 3 }); },
  };
  NORMAL.S1 = NORMAL.FIN; NORMAL.S2 = NORMAL.L1;
  // 주먹: 앞으로 뚫고 나가는 권풍 + 겹고리
  function fistHit(X, f, x, y, s = 1, rot = 0) {
    const c = G.fxPal(f), wx = f.x + f.facing * x, wy = f.y + y;
    X.stab(f, x - 20, y, 420 * s, 190 * s, { rot, th: 0.95, fr: 0.8, heli: 0.55, life: 13, ed: 0.8 }); X.ringAt(wx + f.facing * 40, wy, 125 * s, { c, life: 14, flat: 1.55, th: 0.2, r0: 0.25, rot: rot * f.facing }); X.ringAt(wx - f.facing * 30, wy, 80 * s, { c, life: 12, delay: 2, flat: 1.6, th: 0.16, r0: 0.3, a: 0.7, rot: rot * f.facing });
    X.burst(wx + f.facing * 30, wy, 120 * s, { c, n: 14, vary: 0.4, star: 0.8, hole: 1, life: 12, bias: 0.5, fx: f.facing < 0 });
  }
  G.fistHit = fistHit;

  const STYLE = G.FXSTYLE = {}, BOSS = {};
  G.fxFn = { st, multi, NORMAL };
})(window.G);
