'use strict';
// =====================================================================
//  강호유랑 — fxsects: 문파 · 원수마다 다른 초식 · 필살 이펙트 구성
//  화산=매화, 종남=산과 구름, 팽가=호랑이, 소림=불수와 법륜, 당가=암기와 독, 아미=달과 연꽃, 제갈=팔괘와 깃털
//  귀수=귀신 발톱, 혈도=핏빛 초승달, 무형검=보이지 않는 칼날, 루주=검은 불, 청허자=천마의 손
// =====================================================================
(function (G) {
  const { rand } = G, { PAL, RED, DUST, PETAL, LOTUS, FEATHER, C, orient, flutter } = G.fxKit, { st, NORMAL } = G.fxFn, ST = G.FXSTYLE, PI = Math.PI;
  const lite = () => (G.isTouch ? 0.55 : 1);
  // 휘두른 궤적을 따라 꽃잎 같은 것을 흩뿌린다
  function along(f, n, cx, cy, rx, ry, a0, sw, fn) { for (let i = 0; i < n * lite(); i++) { const a = a0 + sw * Math.random(), s = Math.sign(sw), x = f.x + f.facing * (cx + Math.cos(a) * rx), y = f.y + cy + Math.sin(a) * ry; fn(x, y, f.facing * -Math.sin(a) * s, Math.cos(a) * s); } }
  // 필살 뒤 하늘에서 떨어지는 것의 높이 (0 → 1)
  // 하늘에서 내리누르는 손: 붓 자국을 길게 끌며 떨어지고, 닿는 순간 짓눌리며 땅이 갈라진다
  const press = (X, p, y0, y1, dur, c) => {
    const w = p.w, h = p.h, x0 = p.x; p.y = p.py = y0; p.tick = (q) => {
      const t = G.clamp(q.age / dur, 0, 1), k = q.age - dur; q.y = y0 + (y1 - y0) * t * t * t; q.w = w * (0.80 + 0.20 * t); q.h = h * (1.16 - 0.16 * t);
      if (t > 0.45 && t < 1 && q.age % 2 === 0) for (let i = 0; i < 2; i++) X.cut(x0 + rand(-0.46, 0.46) * w, q.y - h * rand(0.25, 0.75), h * rand(0.5, 1.1), rand(16, 46), PI / 2 + rand(-0.05, 0.05), { c, ed: 0, keep: 0.2, ro: 1.3, hair: 1, life: 16, a: 0.8 });
      if (k >= 0) { const s = Math.exp(-k * 0.16) * Math.cos(k * 0.55); q.w = w * (1 + 0.10 * s); q.h = h * (1 - 0.13 * s); q.y = y1 + h * 0.065 * s + Math.min(10, k * 0.5); }
      if (k === 0) for (let i = 0; i < 11; i++) { const a = PI * (i + rand(0.1, 0.9)) / 11, L = w * rand(0.45, 0.95); X.cut(x0 + Math.cos(a) * L * 0.55, 8 + Math.sin(a) * L * 0.09, L, rand(20, 44), Math.atan2(Math.sin(a) * 0.17, Math.cos(a)), { c, ed: 0.2, keep: 0.7, ro: 1.6, root: 1, life: 60 }); }
    }; return p;
  };
  const fall = (p, y0, y1, dur) => { p.y = p.py = y0; p.tick = (q) => { const t = G.clamp(q.age / dur, 0, 1); q.y = y0 + (y1 - y0) * t * t * t; }; return p; };
  const BC = [['#7d0d20', '#c91a34', '#ff9aa0'], ['#8a0f22', '#d9213a', '#ffb3b0'], ['#a81f38', '#ea5a6c', '#ffd8d2'], ['#c25a6a', '#f3a3a8', '#fff2ea']].map(([a, b, c]) => ({ ink: C(a), acc: C(b), core: C(c) }));
  const blossom = (X, x, y, s, delay, o = {}) => X.bit(7, x, y, s, { c: BC[Math.floor(Math.pow(Math.random(), 1.3) * 4)], rot: rand(0, 6.28), asp: rand(0.62, 1), life: 80, delay, v: 0, fade: 0.8, tilt: rand(0, 6), tick: (p, r) => { const g = Math.min(1, p.age / 9), b = 1 + Math.sin(Math.min(1, p.age / 9) * PI) * 0.25; p.P = [7, p.P[1] + 0.004 * r, g * b * 0.95, p.P[3]]; }, ...o });

  // ------------------------------------------------------------------ 화산파: 매화
  ST.hwasan = {
    th: 0.86, fr: 2.1, ro: 0.35, ed: 1.15, heli: 0.5,
    after(X, f, K) { if (K === 'L1') { for (let i = 0; i < 3; i++) X.petals(f.x + f.facing * rand(160, 460), f.y - 285, 1, 0.5, f.facing); return; }
      const A = { L2: [70, -232, 360, 140, 2.6, -2.8], HI: [60, -262, 350, 400, 1.2, -2.6], LO: [80, -76, 350, 90, 2.6, -2.8], A: [24, -196, 300, 310, -2, 2.4], FIN: [60, -232, 420, 170, 2.8, -3.2], FINU: [50, -290, 410, 480, 1.3, -2.9], FIND: [90, -72, 440, 110, 2.8, -3.2] }[K];
      if (A) along(f, K.startsWith('FIN') ? 14 : 6, ...A, (x, y, vx, vy) => X.petals(x, y, 1, 0.5, 0) || Object.assign(X.list[X.list.length - 1], { vx: vx * rand(3, 9), vy: vy * rand(3, 7) - 1 })); },
    S1(X, f, i) { // 매화낙영: 몸을 감도는 세 겹 꽃잎 소용돌이
      const c = PAL.hwasan;
      if (i === 0) { X.arc(f, 20, -170, 760, 300, 0.2, -3.2, st(this_(), { L: 1, life: 20, th: 0.40 })); X.arc(f, 30, -190, 820, 380, 3.1, -3.5, st(this_(), { life: 20, th: 0.46, rot: 0.08 })); X.arc(f, 30, -270, 660, 320, 3.1, -3.4, st(this_(), { life: 20, th: 0.34, rot: -0.2, delay: 3 })); }
      else { X.arc(f, 20, -250, 860, 820, 1.9, -3.7, st(this_(), { life: 26, th: 0.42, ed: 1.3 })); X.arc(f, 20, -250, 640, 580, 1.7, -3.4, st(this_(), { life: 24, th: 0.3, delay: 3 })); X.glow(f.x + f.facing * 80, f.y - 250, 330, 3, { c, life: 22, pow: 0.55, L: 1 }); }
      along(f, i ? 26 : 16, 40, -230, 380, i ? 330 : 130, 0, 6.28, (x, y, vx, vy) => { X.petals(x, y, 1, 0.3, 0); Object.assign(X.list[X.list.length - 1], { vx: vx * -rand(8, 15), vy: vy * -rand(4, 9) - 1.5 }); });
      if (i) for (let j = 0; j < 5; j++) { const a = -2.6 + j * 0.62; blossom(X, f.x + f.facing * (50 + Math.cos(a) * 400), f.y - 250 + Math.sin(a) * 330, rand(56, 84), 2 + j * 2, { life: 46 }); } },
    S2(X, f) { // 암향부동: 지나온 길을 따라 매화가 차례로 핀다
      const d = f.facing, x0 = f.x - d * 260; X.stab(f, 250, -284, 1080, 190, { life: 22, heli: 0.8, th: 0.8, ed: 1.4 }); X.stab(f, -60, -250, 760, 46, { life: 18, delay: 1, a: 0.7 }); X.stab(f, -40, -320, 700, 40, { life: 18, delay: 2, a: 0.6 });
      for (let i = 0; i < 6; i++) blossom(X, x0 + d * i * 145, f.y - 284 + rand(-46, 46), rand(52, 88), 2 + i * 2.4, { life: 42, L: i % 2 }); X.petals(f.x + d * 200, f.y - 280, 14, 2.4, d); },
    hit(X, a, x, y, dir, heavy) { X.petals(x, y, heavy ? 14 : 5, 1.3, dir); if (heavy) blossom(X, x, y, 120, 1, { life: 30 }); },
    link(X, me, x, y, last) { const a = [-0.55, 0.5, -0.05][(X.lk = ((X.lk || 0) + 1) % 3)] + rand(-0.12, 0.12); X.cut(x, y, 1500, 150, a, { c: PAL.hwasan, life: 34, ed: 1.6, keep: 0.45, bend: rand(-0.2, 0.2), sp: 0.12 }); X.cut(x, y + 30, 1100, 40, a + 0.05, { c: RED, life: 28, delay: 2 }); X.burst(x, y, 270, { c: { ...PAL.hwasan, acc: RED.acc }, star: 1.5, rot: a, bias: 0.4 }); X.petals(x, y, last ? 30 : 16, 2.4); for (let i = -2; i < 3; i++) blossom(X, x + Math.cos(a) * i * 170, y + Math.sin(a) * i * 170 + rand(-30, 30), rand(56, 96), 3 + Math.abs(i) * 2, { life: 40 }); },
    bloom(X, me, x, y) { // 매화만개: 먹 가지가 뻗고 꽃이 차례로 터진다
      const s = me.facing, tip = [], branch = (bx, by, a, len, w, d, lv) => { const ex = bx + Math.cos(a) * len, ey = by + Math.sin(a) * len; X.cut((bx + ex) / 2, (by + ey) / 2, len * 1.12, w * 2.6, a, { c: { ink: C('#120d0c'), acc: C('#3a2320'), core: C('#5a4038') }, life: 92 - d, delay: d, sp: 0.10, keep: 0.75, root: 1, ed: 0, bend: rand(-0.35, 0.35), ro: 1.5, L: lv < 1 || Math.random() < 0.55 ? 1 : 0 });
        if (lv < 3) { const n = lv === 0 ? 4 : 2; for (let i = 0; i < n; i++) { const q = 0.35 + 0.65 * (i + 1) / n; branch(bx + Math.cos(a) * len * q, by + Math.sin(a) * len * q, a + (i % 2 ? 1 : -1) * rand(0.35, 0.85), len * rand(0.42, 0.6), w * 0.5, d + 3 + i, lv + 1); } } tip.push([ex, ey, d + 5, lv], [(bx + ex) / 2, (by + ey) / 2, d + 4, lv]); };
      X.glow(x, y - 40, 900, 3, { c: PAL.hwasan, life: 90, pow: 0.8, L: 1 }); X.glow(x, y - 40, 620, 0, { c: { ...PAL.hwasan, core: C('#ffd9d4') }, life: 70, pow: 0.55, L: 1 });
      branch(x - s * 620, y + 250, s > 0 ? -0.36 : PI + 0.36, 640, 62, 0, 0); branch(x + s * 560, y + 150, s > 0 ? PI + 0.5 : -0.5, 430, 38, 5, 1);
      for (const [tx, ty, d, lv] of tip) { const n = lv && Math.random() < 0.35 ? 2 : 1; for (let i = 0; i < n; i++) blossom(X, tx + rand(-34, 34), ty + rand(-30, 30), rand(40, 104), d + rand(2, 12) | 0, { life: 78, L: Math.random() < 0.45 ? 1 : 0 }); }
      X.burst(x, y, 460, { c: { ...PAL.hwasan, acc: RED.acc }, star: 1.7, life: 26 }); X.ringAt(x, y, 640, { c: PAL.hwasan, life: 32, th: 0.14, ray: 1 }); X.petals(x, y, 60 * lite(), 3.6); for (let i = 0; i < 34 * lite(); i++) X.bit(1, x + rand(-900, 900), y - rand(300, 720), rand(18, 44), { c: PETAL, asp: 0.8, vx: -s * rand(1, 4), vy: rand(2, 5), g: 0.02, vr: rand(-0.1, 0.1), delay: rand(6, 46) | 0, life: 120, tick: flutter }); },
  };
  function this_() { return ST.hwasan; }

  // ------------------------------------------------------------------ 종남파: 산과 구름
  const cloud = (X, x, y, w, h, o = {}) => X.smoke(x, y, w, h, { ink: C('#8b9196'), acc: C('#f7f6f1'), core: C('#ffffff'), a: 0.8, life: 50, fr: 0.9, ...o });
  ST.jongnam = {
    th: 1.12, fr: 1.0, ro: 0.55, mist: 0.35, ed: 1.0, heli: 0,
    after(X, f, K) { if (K === 'L1' || K === 'S1') return; const A = { L2: [70, -232, 340, 130, 2.4, -2.4], HI: [60, -262, 320, 370, 0.9, -2.2], LO: [80, -76, 340, 80, 2.4, -2.4], A: [24, -196, 280, 290, -1.8, 2], FIN: [60, -232, 400, 160, 2.8, -3], FINU: [50, -290, 390, 450, 1.1, -2.6], FIND: [90, -72, 420, 100, 2.6, -2.8], RIP: [60, -240, 420, 420, -2, 2.6] }[K];
      if (A) along(f, K.length > 2 ? 7 : 3, ...A, (x, y, vx, vy) => cloud(X, x, y, rand(150, 240), rand(90, 130), { vx: vx * 3, vy: vy * 2, life: 32, a: 0.6 })); },
    frame(X, f, K, fr) { if (K !== 'S1') return; const c = PAL.jongnam; // 간파 자세: 발밑 태극이 돌고 구름이 몸을 감싼다
      if (fr === 2) { X.add('sigil', f.x, f.y - 4, 460, 116, { c: { ink: C('#23282e'), acc: C('#eef1f2'), core: C('#ffffff') }, life: 40, P: [0, 0, 1.2, 0.35], a: 0.85, L: 1, tick: (p) => { p.P = [0, p.age * 0.05, Math.min(1.2, p.age / 7), 0.35]; } }); X.add('vortex', f.x, f.y - 210, 640, 520, { c, life: 38, P: [2, -0.12, 1.5, 0.8], Q: [0, 0, 0, 0], a: 0.45, L: 1 }); }
      if (fr > 2 && fr < 30 && fr % 5 === 0) { const a = fr * 0.7; cloud(X, f.x + Math.cos(a) * 190, f.y - 130 + Math.sin(a * 1.3) * 90, 230, 130, { vx: -Math.sin(a) * 4, L: Math.sin(a) > 0 ? 0 : 1 }); X.arc(f, 0, -220, 520, 150, 3.0, -3.2, { th: 0.12, life: 14, a: 0.6, rot: rand(-0.3, 0.3) }); } },
    S2(X, f) { // 운해검류: 구름바다를 가르며 길게 벤다
      X.arc(f, 40, -150, 1180, 300, 3.05, -3.4, st(ST.jongnam, { life: 28, th: 0.44, rot: -0.05, ed: 1.3 })); X.arc(f, -30, -170, 1000, 260, 3.05, -3.2, st(ST.jongnam, { life: 26, th: 0.26, delay: 3, a: 0.7 }));
      for (let i = 0; i < 9; i++) cloud(X, f.x + f.facing * rand(-420, 330), f.y - rand(20, 130), rand(300, 470), rand(110, 190), { vx: f.facing * rand(2, 9), drag: 0.95, delay: i, life: 54, L: i % 3 ? 0 : 1 }); X.stab(f, 180, -170, 900, 60, { life: 20, delay: 2, heli: 0.4 }); },
    hit(X, a, x, y, dir, heavy) { if (heavy) for (let i = 0; i < 4; i++) cloud(X, x + rand(-40, 40), y + rand(-50, 50), rand(150, 240), rand(100, 150), { vx: dir * rand(3, 10), vy: rand(-2, 2), drag: 0.92, life: 30 }); },
    drop(X, me, x) { // 태을검강: 산이 솟고 하늘에서 산만 한 검이 꽂힌다
      const c = { ink: C('#20242a'), acc: C('#aab2b8'), core: C('#ffffff') };
      for (let i = 0; i < 2; i++) X.add('mount', x + (i ? 250 : -170), -260 - i * 60, 1900 - i * 300, 1000, { c: { ink: C('#15181c'), acc: C('#9ba3a8'), core: C('#ffffff') }, life: 96, sd: 0.21 + i * 0.4, P: [0, 1.6, 1, 0], a: 0.95 - i * 0.3, L: 1, tick: (p) => { p.P = [0.35 + 0.75 * G.ease.out(Math.min(1, p.age / 22)), 1.6 + i * 0.6, 1, 0]; } });
      X.glow(x, -900, 700, 3, { c, life: 40, pow: 1, L: 1 }); X.add('beam', x, -760, 260, 1640, { c, life: 34, P: [1, 0.5, 1, 0.2], a: 0.5, L: 1 });
      const sw = X.add('sword', x, -2300, 330, 1500, { c, life: 92, P: [1, 1, 0, 0] }); fall(sw, -2300, -640, 24); for (let i = 0; i < 9; i++) cloud(X, x + rand(-620, 620), -rand(500, 900), rand(420, 700), rand(180, 280), { life: 70, delay: i * 2, vx: rand(-2, 2), L: 1, a: 0.7 }); },
    land(X, me, x) { const c = PAL.jongnam; X.glow(x, -120, 820, 1, { c, life: 18, pow: 1.4 }); X.add('beam', x, -700, 620, 1500, { c, life: 26, P: [1, 0.55, 1, 0.3], a: 0.85 }); X.burst(x, -70, 560, { c, n: 14, star: 1.4, life: 26, ri: 0.8 }); for (let i = 0; i < 12; i++) { const s = i % 2 ? 1 : -1; cloud(X, x + s * rand(60, 180), -rand(20, 120), rand(380, 620), rand(170, 280), { vx: s * rand(8, 24), drag: 0.93, life: 62, grow: 0.008 }); } },
  };

  // ------------------------------------------------------------------ 하북팽가: 호랑이
  const claws = (X, x, y, s, ang, n, o = {}) => { for (let i = 0; i < n; i++) { const k = i - (n - 1) / 2, nx = -Math.sin(ang), ny = Math.cos(ang); X.cut(x + nx * k * 74 * s, y + ny * k * 74 * s, (760 - Math.abs(k) * 130) * s, 116 * s, ang + k * 0.035, { c: PAL.paeng, life: 32, delay: i * 0.8, bend: 0.28, ro: 1.5, ed: 1.0, keep: 0.4, sp: 0.13, ...o }); } };
  const TC = { ink: C('#0c0909'), acc: C('#6f5f50'), core: C('#f7eedd') };
  // 호랑이 한 마리: d 쪽으로 몸을 날린다. (x, y) 는 머리께
  const tiger = (X, x, y, s, d, o = {}) => { const x0 = x - d * 340 * s, L = o.life || 44, run = o.run ?? 260; return X.add('tiger', x0 - d * run, y + 150 * s, 1480 * s, 567 * s, { c: TC, life: L, P: [1, 1, 0, 0], fx: d < 0, L: 1, tick: (q) => { const t = q.age / L, k = 1 - Math.pow(1 - Math.min(1, t * 1.7), 3); q.x = x0 + d * run * (k - 1 + t * 0.55); q.y = y + 150 * s - Math.sin(Math.min(1, t * 1.25) * PI) * 60 * s; q.rot = d * (-0.13 + 0.22 * t); }, ...o }); };
  ST.paeng = {
    th: 1.3, fr: 0.9, ro: 1.1, ed: 0.8, n: 1, reach: 1.08, heli: 0,
    after(X, f, K) { const A = { L2: [70, -232, 370, 140, 0.9, -1.0], HI: [60, -262, 350, 410, -0.9, -0.9], LO: [80, -76, 360, 90, 0.9, -1], A: [24, -196, 300, 310, -0.4, 0.9], FIN: [60, -232, 420, 170, 1.2, -1.4], FINU: [50, -290, 420, 490, -0.9, -1], FIND: [90, -72, 440, 110, 1.2, -1.4], S1: [90, -260, 480, 500, -0.6, 1.4] }[K];
      if (A) along(f, 9, ...A, (x, y, vx, vy) => X.add('part', x, y, rand(40, 90), rand(5, 10), { life: rand(14, 26) | 0, P: [2, 0, 0, 0], ink: C('#4a0a06'), acc: C('#d8391b'), core: C('#ffd9a0'), vx: vx * rand(8, 18), vy: vy * rand(8, 18), g: 0.3, drag: 0.92, tick: orient })); if (K === 'FIN' || K === 'FINU') claws(X, f.x + f.facing * 230, f.y - 240, 0.62, f.facing > 0 ? -0.5 : PI + 0.5, 3, { life: 24, delay: 4 }); },
    S1(X, f) { // 맹호출림: 뛰어들며 호랑이 발톱 세 줄로 내려 찢는다
      const d = f.facing; X.arc(f, 70, -250, 1060, 1080, -2.3, 3.0, st(ST.paeng, { th: 0.46, life: 28, ed: 1.0 })); claws(X, f.x + d * 270, f.y - 230, 0.95, d > 0 ? 0.95 : PI - 0.95, 3, { delay: 2 }); tiger(X, f.x + d * 330, f.y - 400, 0.82, d, { life: 38, run: 380 }); X.ringAt(f.x + d * 260, -8, 420, { c: PAL.paeng, flat: 0.25, delay: 3, life: 24 }); X.dust(f.x + d * 260, 0, 7, d); },
    S2(X, f) { ST.paeng.roar(X, f); },
    roar(X, f) { // 호포산하: 포효하는 호랑이와 세 겹 충격파
      const x = f.x + f.facing * 40, y = f.y - 270; tiger(X, x + f.facing * 480, y - 150, 1.15, f.facing, { life: 50, run: 420 }); for (let i = 0; i < 3; i++) X.ringAt(x + f.facing * 60, y + 40, 520 + i * 110, { c: PAL.paeng, delay: i * 4, life: 24, th: 0.2, ray: 1, ro: 1.2 }); X.burst(x + f.facing * 80, y + 50, 330, { c: PAL.paeng, n: 16, vary: 0.6, star: 0.8, L: 1 });
      for (let i = 0; i < 18; i++) { const a = rand(0, 6.28); X.add('part', x + Math.cos(a) * 90, y + Math.sin(a) * 90, rand(80, 170), rand(5, 9), { life: 18, P: [2, 0, 0, 0], ink: C('#1a0c08'), acc: C('#a3130f'), core: C('#f7e6cf'), rot: a, vx: Math.cos(a) * rand(14, 26), vy: Math.sin(a) * rand(14, 26), drag: 0.92, tick: orient }); } X.ringAt(x, -8, 560, { c: PAL.paeng, flat: 0.24, life: 28 }); },
    hit(X, a, x, y, dir, heavy) { if (heavy) claws(X, x, y, 0.5, dir > 0 ? 0.7 : PI - 0.7, 3, { life: 22, c: { ...PAL.paeng, acc: RED.acc } }); },
    link(X, me, x, y, last) { X.lk = ((X.lk || 0) + 1) % 3; const a = [0.75, -0.7, 0.1][X.lk]; claws(X, x, y, last ? 1.7 : 1.35, a, last ? 5 : 3, { life: 40, ed: 1.2, c: { ...PAL.paeng, acc: RED.acc } }); const d = X.lk % 2 ? 1 : -1; tiger(X, x + d * 200, y + rand(-150, -40), 0.85, d, { life: 30, run: 520 }); X.burst(x, y, 340, { c: { ...PAL.paeng, acc: RED.acc }, star: 1.3, n: 9 }); },
    bloom(X, me, x, y) { // 오호단혼도: 다섯 호랑이가 차례로 덮친다
      const d = me.facing || 1, k = 0.88, L = 84; X.glow(x, y - 100, 900, 3, { c: { ...PAL.paeng, core: C('#ffb27a') }, life: 80, pow: 0.75, L: 1 });
      // 필살 그림의 구도 그대로: 뒤의 네 마리와 앞의 한 마리가 속도를 달리해 몰려와, 멈칫했다가 그대로 덮쳐 지나간다
      const pack = (key, ix, iy, w, h, lag, amp, o) => { const px = x + d * (ix - 1400) * k, py = -10 + (iy - 940) * k; X.add(key, px - d * 2100, py, w * k, h * k, { c: TC, life: L, P: [1, o, 0, 0], fx: d < 0, L: 1, tick: (q) => { const t = G.clamp((q.age - lag) / 20, 0, 1), e = 1 - Math.pow(1 - t, 3), out = Math.max(0, q.age - 50); q.x = px - d * 2100 * (1 - e) + d * (q.age * 1.6 + out * out * 0.55); q.y = py - Math.sin(t * PI) * amp; q.rot = d * (-0.05 + 0.05 * e); } }); };
      pack('tigers', 1031, 345, 1710, 558, 0, 70, 0); pack('tiger', 930, 669, 1520, 582, 5, 110, 1);
      for (let i = 0; i < 8; i++) X.smoke(x - d * rand(-300, 900), -rand(0, 160), rand(560, 820), rand(200, 300), { ink: C('#120d0c'), acc: C('#5a5048'), a: 0.6, delay: 4 + i * 2, life: 56, L: 1, vx: d * rand(3, 9) });
      for (const [dx, dy, dl] of [[-240, -60, 12], [220, -120, 15], [60, 80, 18]]) claws(X, x + dx, y + dy, 1.0, d > 0 ? 0.7 : PI - 0.7, 3, { delay: dl, life: 34, c: { ...PAL.paeng, acc: RED.acc } });
      claws(X, x, y, 2.1, 0.9, 5, { delay: 20, life: 50, ed: 1.4, c: { ...PAL.paeng, acc: RED.acc } }); X.burst(x, y, 560, { c: { ...PAL.paeng, acc: RED.acc }, star: 1.7, n: 12, life: 28 }); X.ringAt(x, y, 820, { c: PAL.paeng, delay: 20, life: 26, ray: 1, th: 0.08 }); X.groundShock(x, PAL.paeng); },
  };

  // ------------------------------------------------------------------ 소림사: 불수와 법륜
  const PALE = { ink: C('#4a3a26'), acc: C('#e7d3a4'), core: C('#fffdf4') };
  ST.sorim = {
    fist: true, th: 0.9, fr: 1.1, ro: 0.4,
    S1(X, f, i) { const y = [-290, -220, -300, -235, -258][i] ?? -250; if (i < 4) { G.fistHit(X, f, 190 + rand(-10, 40), y, 0.92, rand(-0.14, 0.14)); return; } G.fistHit(X, f, 220, -258, 1.8); X.add('sigil', f.x + f.facing * 230, f.y - 258, 360, 360, { c: PALE, life: 24, P: [1, 0.2, 1.3, 0.8], a: 0.9, tick: (p) => { p.P = [1, p.age * 0.06, Math.min(1.3, p.age / 5), 0.8]; } }); },
    frame(X, f, K, fr) { if (K === 'S2') { const x = f.x + f.facing * 60, y = f.y - 250; if (fr === 1) { X.add('vortex', x, y, 380, 380, { c: PAL.sorim, life: 12, P: [3, -0.5, 3, 0.4], Q: [0.8, 0, 0, 0] }); for (let i = 0; i < 12; i++) { const a = rand(0, 6.28); X.add('part', x + Math.cos(a) * 230, y + Math.sin(a) * 230, 90, 6, { c: PAL.sorim, life: 9, P: [2, 0, 0, 0], rot: a + PI, vx: -Math.cos(a) * 22, vy: -Math.sin(a) * 22 }); } } if (fr === 8) { G.fistHit(X, f, 190, -250, 1.6); X.ringAt(f.x + f.facing * 160, y, 330, { c: PAL.sorim, flat: 1.4, th: 0.16, ray: 1 }); } } },
    hit(X, a, x, y, dir, heavy) { if (heavy) { X.ringAt(x, y, 210, { c: PAL.sorim, life: 18, th: 0.1, ray: 1 }); for (let i = 0; i < 5; i++) X.bit(11, x, y, rand(8, 16), { ink: C('#2a211a'), vx: dir * rand(4, 14), vy: rand(-9, 2), g: 0.5, vr: 0.2, life: 34 }); } },
    drop(X, me, x) { // 금강복마: 하늘에 법륜이 걸리고 불수가 내려친다
      X.add('sigil', x, -820, 1050, 1050, { c: PALE, life: 92, P: [1, 0, 0, 1], a: 0.9, L: 1, tick: (p) => { p.P = [1, p.age * 0.018, Math.min(1.3, p.age / 14), 1]; } }); X.glow(x, -820, 980, 3, { c: PALE, life: 92, pow: 0.9, L: 1 }); X.add('beam', x, -640, 760, 1500, { c: PALE, life: 60, P: [1, 0.6, 1, 0], a: 0.45, L: 1 });
      const h = X.add('palm', x, -2000, 1440, 813, { c: { ink: C('#14110e'), acc: C('#a8987c'), core: C('#f6eedd') }, life: 88, P: [1, 1, 0, 0] }); press(X, h, -2000, -350, 22, PAL.sorim); for (let i = 0; i < 9; i++) X.smoke(x + rand(-560, 560), -rand(520, 1000), rand(420, 640), rand(190, 280), { ink: C('#2c2722'), acc: C('#d9cfb9'), life: 60, delay: i * 2, L: 1, a: 0.7, vx: rand(-2, 2) }); for (let i = 0; i < 18 * lite(); i++) X.bit(6, x + rand(-600, 600), -rand(700, 1100), rand(26, 46), { c: { ink: C('#b9a988'), acc: C('#f3e8cc'), core: C('#ffffff') }, asp: 0.6, vy: rand(2, 6), vx: rand(-1, 1), life: 110, delay: rand(0, 30) | 0, tick: flutter, vr: 0.03 }); },
    land(X, me, x) { X.glow(x, -160, 860, 1, { c: PALE, life: 18, pow: 1.3 }); X.burst(x, -60, 600, { c: PAL.sorim, n: 16, vary: 0.6, star: 1.3, life: 26 }); for (let i = 0; i < 3; i++) X.ringAt(x, -200, 480 + i * 170, { c: PAL.sorim, delay: i * 4, life: 26, ray: 1, th: 0.16 }); X.add('sigil', x, -4, 1000, 250, { c: PALE, life: 54, P: [1, 0.3, 1.3, 1], L: 1, tick: (p) => { p.P = [1, p.age * 0.03, Math.min(1.3, p.age / 6), 1]; } }); },
  };

  // ------------------------------------------------------------------ 사천당가: 암기와 독
  const poison = (X, x, y, w, h, o = {}) => X.smoke(x, y, w, h, { ink: C('#0b0a0c'), acc: C('#54434b'), core: C('#8e1022'), ka: 0.6, den: 0.85, fr: 1.3, life: 54, ...o });
  ST.dang = {
    th: 0.62, fr: 2.8, ro: 0.2, ed: 1.3, reach: 0.9, heli: 0,
    after(X, f, K) { const n = K.startsWith('FIN') ? 5 : 2; for (let i = 0; i < n; i++) { const a = rand(-0.35, 0.35); X.bit(3, f.x + f.facing * rand(120, 260), f.y - rand(150, 340), rand(90, 130), { asp: 0.16, c: PAL.dang, rot: f.facing > 0 ? a : PI - a, vx: f.facing * rand(24, 38) * Math.cos(a), vy: Math.sin(a) * 30, life: 13, fade: 0.5 }); } },
    frame(X, f, K, fr) { if (K === 'S1' && fr === 5) { for (let i = -3; i < 4; i++) X.stab(f, 260, -280 + i * 16, 560, 34, { rot: i * 0.07, life: 13, a: 0.8 }); X.glow(f.x + f.facing * 130, f.y - 280, 150, 1, { c: PAL.dang, life: 9 }); }
      if (K === 'S2' && fr === 6) { X.arc(f, 90, -200, 720, 420, 2.4, -2.9, { th: 0.4, mist: 1, ed: 0.2, life: 24 }); for (let i = 0; i < 7; i++) poison(X, f.x + f.facing * (120 + i * 34), f.y - rand(110, 230), rand(170, 280), rand(120, 190), { vx: f.facing * rand(4, 11), drag: 0.93, delay: i }); } },
    hit(X, a, x, y, dir, heavy) { poison(X, x, y, heavy ? 260 : 150, heavy ? 180 : 110, { life: 30, vx: dir * 3 }); for (let i = 0; i < (heavy ? 7 : 3); i++) X.bit(0, x, y, rand(6, 13), { ink: C('#7b1024'), vx: dir * rand(2, 10), vy: rand(-8, 2), g: 0.4, life: 34 }); },
    drop(X, me, x) { // 만천화우: 하늘을 덮은 독구름에서 암기가 비처럼 쏟아진다
      const s = me.facing; for (let i = 0; i < 12; i++) poison(X, x + rand(-760, 760), -rand(820, 1040), rand(560, 860), rand(240, 360), { life: 92, delay: i, L: i % 2, vx: s * rand(0, 2), a: 0.9 }); X.glow(x, -820, 760, 3, { c: { ...PAL.dang, core: C('#b04055') }, life: 70, pow: 0.7, L: 1 });
      const n = 150 * lite(); for (let i = 0; i < n; i++) { const d = i / n * 40 + 2, tx = x + rand(-420, 420) * (0.4 + 0.6 * Math.random()), a = PI / 2 - s * 0.32, sp = rand(44, 58), k = i % 6 === 0 ? 5 : 3, fl = 1000 / (sp * Math.sin(a)); X.bit(k, tx - Math.cos(a) * sp * fl, -1010, k === 5 ? 160 : rand(170, 250), { asp: k === 5 ? 0.3 : 0.15, c: PAL.dang, rot: a, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, delay: d, life: fl + rand(8, 30), fade: 0.92, L: i % 3 ? 0 : 1, floor: rand(-6, 40), tick: (p) => { if (p.y > -30 && !p.z) { p.z = 1; X.ringAt(p.x, 0, 70, { c: PAL.dang, flat: 0.3, life: 12 }); } } }); } },
    land(X, me, x) { X.glow(x, -140, 640, 1, { c: PAL.dang, life: 16, pow: 1.2 }); X.burst(x, -80, 520, { c: PAL.dang, n: 22, vary: 1.6, star: 1.3, life: 26 }); for (let i = 0; i < 16; i++) { const a = -PI / 2 + rand(-1.3, 1.3); X.bit(3, x, -60, rand(110, 170), { asp: 0.15, c: PAL.dang, rot: a, vx: Math.cos(a) * rand(18, 36), vy: Math.sin(a) * rand(18, 36), g: 0.5, life: 26, tick: orient }); } for (let i = 0; i < 9; i++) poison(X, x + rand(-260, 260), -rand(30, 160), rand(380, 560), rand(220, 330), { vx: rand(-5, 5), vy: -rand(0, 2), life: 76, a: 0.9 }); },
  };

  // ------------------------------------------------------------------ 아미파: 달빛과 연꽃
  const lotus = (X, x, y, s, delay = 0, o = {}) => X.bit(9, x, y, s, { c: LOTUS, life: 60, delay, fade: 0.75, tilt: rand(0, 1), tick: (p) => { p.P = [9, p.P[1], Math.min(1, p.age / 14), p.P[3]]; }, ...o });
  const lpetal = (X, x, y, n, sp = 1, dir = 0) => { for (let i = 0; i < n; i++) X.bit(6, x + rand(-24, 24) * sp, y + rand(-24, 24) * sp, rand(24, 44), { c: LOTUS, asp: 0.6, vx: dir * rand(1, 8) + rand(-5, 5) * sp, vy: rand(-6, 1) * sp, g: 0.05, drag: 0.97, vr: rand(-0.08, 0.08), rot: rand(0, 6), life: rand(50, 90) | 0, tick: flutter }); };
  const moonmist = (X, x, y, w, h, o = {}) => X.smoke(x, y, w, h, { ink: C('#7d95d6'), acc: C('#f4f8ff'), a: 0.6, life: 46, ...o });
  ST.emei = {
    th: 0.85, fr: 1.5, ro: 0.3, mist: 0.45, ed: 1.4, heli: 0.7,
    after(X, f, K) { if (K === 'L1') return lpetal(X, f.x + f.facing * 300, f.y - 285, 2, 1, f.facing); const A = { L2: [70, -232, 360, 140, 2.6, -2.8], HI: [60, -262, 350, 400, 1.2, -2.6], LO: [80, -76, 350, 90, 2.6, -2.8], A: [24, -196, 300, 310, -2, 2.4], FIN: [60, -232, 420, 170, 2.8, -3.2], FINU: [50, -290, 410, 480, 1.3, -2.9], FIND: [90, -72, 440, 110, 2.8, -3.2] }[K]; if (A) along(f, K.length > 2 ? 10 : 4, ...A, (x, y, vx, vy) => { lpetal(X, x, y, 1, 0.4); Object.assign(X.list[X.list.length - 1], { vx: vx * rand(2, 7), vy: vy * rand(2, 5) }); }); },
    S1(X, f, i) { // 불광보조: 불진이 그리는 빛의 원
      const c = PAL.emei, x = f.x + f.facing * 70, y = f.y - 235; if (i === 0) { X.add('sigil', x, y, 620, 620, { c: { ink: C('#5f7ccc'), acc: C('#dbe6ff'), core: C('#ffffff') }, life: 34, L: 1, P: [2, 0, 1.3, 1], a: 0.9, tick: (p) => { p.P = [2, p.age * 0.05, Math.min(1.3, p.age / 7), 1]; } }); X.arc(f, 70, -235, 760, 760, 0, -5.8, st(ST.emei, { th: 0.24, life: 28, mist: 0.8, sp: 0.5 })); X.glow(x, y, 420, 3, { c, life: 30, pow: 0.7 }); }
      else { X.arc(f, 70, -235, 900, 860, 1.8, -4.4, st(ST.emei, { th: 0.3, life: 28, mist: 0.6 })); X.ringAt(x, y, 480, { c, life: 24, th: 0.12, ray: 0.6 }); lpetal(X, x, y, 16, 3); } moonmist(X, x, y, 520, 360); },
    S2(X, f) { // 월영섬: 초승달을 등지고 미끄러진다
      const c = PAL.emei, d = f.facing; X.stab(f, 260, -276, 1100, 200, { life: 22, heli: 1, ed: 1.5, th: 0.85 }); X.arc(f, 200, -276, 560, 760, -1.5, 3.0, { th: 0.2, life: 24, mist: 0.2, ed: 1.6 }); X.glow(f.x - d * 180, f.y - 330, 250, 2, { c: { ink: c.ink, acc: C('#b9cdfb'), core: C('#ffffff') }, life: 32, pow: 0.9, L: 1 }); for (let i = 0; i < 5; i++) moonmist(X, f.x - d * i * 110, f.y - rand(60, 220), 300, 160, { vx: -d * 2, delay: i }); lpetal(X, f.x + d * 220, f.y - 270, 9, 2, d); },
    hit(X, a, x, y, dir, heavy) { lpetal(X, x, y, heavy ? 9 : 3, 1.3, dir); if (heavy) lotus(X, x, y, 190, 0, { life: 28 }); },
    drop(X, me, x) { // 금정월광: 보름달이 뜨고 달빛 기둥이 내려온다
      const c = { ink: C('#5a74c4'), acc: C('#a9c2fb'), core: C('#ffffff') }; X.glow(x, -850, 520, 2, { c: { ink: c.ink, acc: C('#b9cdfb'), core: C('#ffffff') }, life: 100, pow: 1, L: 1 }); X.glow(x, -850, 1000, 3, { c, life: 96, pow: 0.7, L: 1 });
      X.add('beam', x, -480, 640, 1000, { c, life: 92, P: [0, 0.75, 1, 0.5], a: 0.95, tick: (p) => { p.P = [G.ease.in(Math.min(1, p.age / 24)), 0.75, 1, 0.5]; } }); for (let i = 0; i < 6; i++) moonmist(X, x + rand(-560, 560), -rand(620, 980), rand(420, 640), rand(150, 230), { life: 80, delay: i * 2, L: 1 }); for (let i = 0; i < 26 * lite(); i++) { const a = rand(0, 6.28); lpetal(X, x + Math.cos(a) * rand(120, 420), -rand(300, 1000), 1); Object.assign(X.list[X.list.length - 1], { age: -rand(0, 40), vy: rand(2, 5), life: 110, g: 0.02 }); }
      for (let i = 0; i < 5; i++) X.arc({ x, y: 0, facing: i % 2 ? 1 : -1, sect: me.sect }, 0, -120 - i * 170, 760 - i * 70, 190, 3.1, -3.3, { th: 0.2, delay: 14 + i * 3, life: 34, mist: 0.5, ed: 1.3 }); },
    land(X, me, x) { const c = PAL.emei; X.glow(x, -140, 820, 1, { c, life: 20, pow: 1.4 }); X.burst(x, -80, 520, { c, n: 10, star: 1.4, life: 26 }); X.add('sigil', x, -4, 1040, 260, { c: { ink: C('#5f7ccc'), acc: C('#dbe6ff'), core: C('#ffffff') }, life: 60, P: [2, 0, 1.3, 1], L: 1, tick: (p) => { p.P = [2, p.age * 0.02, Math.min(1.3, p.age / 8), 1]; } }); lotus(X, x, -90, 460, 0, { life: 56 }); for (const s of [-1, 1]) for (let i = 1; i < 3; i++) lotus(X, x + s * i * 250, -40, 230 - i * 40, i * 4, { life: 50 }); lpetal(X, x, -160, 34 * lite(), 4.5); for (let i = 0; i < 8; i++) moonmist(X, x, -60, 460, 220, { vx: rand(-18, 18), drag: 0.93, life: 56 }); },
  };

  // ------------------------------------------------------------------ 제갈세가: 팔괘와 깃털
  const feathers = (X, x, y, n, sp = 1, dir = 0) => { for (let i = 0; i < n; i++) X.bit(4, x + rand(-24, 24) * sp, y + rand(-24, 24) * sp, rand(38, 68), { c: FEATHER, asp: 0.5, vx: dir * rand(2, 10) + rand(-6, 6) * sp, vy: rand(-7, 1) * sp, g: 0.08, drag: 0.96, vr: rand(-0.12, 0.12), rot: rand(0, 6), life: rand(50, 84) | 0 }); };
  const jade = (X, x, y, w, h, o = {}) => X.smoke(x, y, w, h, { ink: C('#15494a'), acc: C('#cfe3dc'), a: 0.6, life: 44, ...o });
  const bagua = (X, x, y, w, h, o = {}) => X.add('sigil', x, y, w, h, { c: PAL.jegal, life: 40, P: [0, 0, 1.3, 1], tick: (p) => { p.P = [0, p.age * (o.spin || 0.05), Math.min(1.3, p.age / (o.open || 8)), 1]; }, ...o });
  ST.jegal = {
    th: 1.0, fr: 0.8, ro: 0.35, mist: 0.3, ed: 0.9, heli: 0.6, reach: 0.95,
    after(X, f, K) { const A = { L1: [280, -285, 200, 10, 0, 1], L2: [70, -232, 360, 140, 2.6, -2.8], HI: [60, -262, 350, 400, 1.2, -2.6], LO: [80, -76, 350, 90, 2.6, -2.8], A: [24, -196, 300, 310, -2, 2.4], FIN: [60, -232, 420, 170, 2.8, -3.2], FINU: [50, -290, 410, 480, 1.3, -2.9], FIND: [90, -72, 440, 110, 2.8, -3.2] }[K]; if (A) along(f, K.length > 2 ? 8 : 3, ...A, (x, y, vx, vy) => { feathers(X, x, y, 1, 0.4); Object.assign(X.list[X.list.length - 1], { vx: vx * rand(3, 9), vy: vy * rand(3, 6), rot: Math.atan2(vy, vx) }); }); if (K === 'FIN' || K === 'FINU') X.add('vortex', f.x + f.facing * 180, f.y - 240, 520, 520, { c: PAL.jegal, life: 22, P: [4, 0.3, 2.2, 0.6], Q: [0.3, 0, 0, 0], a: 0.6 }); },
    frame(X, f, K, fr) { if (K === 'S1' && fr === 5) { X.arc(f, 60, -270, 760, 520, 2.6, -3.3, st(ST.jegal, { th: 0.32, life: 22 })); X.add('vortex', f.x + f.facing * 170, f.y - 280, 420, 420, { c: PAL.jegal, life: 20, P: [4, 0.4, 2.4, 0.5], Q: [0.6, 0, 0, 0] }); feathers(X, f.x + f.facing * 160, f.y - 280, 6, 1.4, f.facing); }
      if (K === 'S2') { if (fr === 7) { bagua(X, f.x + f.facing * 40, f.y - 200, 480, 480, { life: 30, L: 1, open: 4, a: 0.85 }); } if (fr === 8) { const x = f.x + f.facing * 330; X.ringAt(x, -6, 330, { c: PAL.jegal, flat: 0.26, life: 22 }); X.add('beam', x, -230, 460, 470, { c: PAL.jegal, life: 20, P: [1, 0.9, 1, 0.3], a: 0.6 }); X.glow(x, -20, 260, 0, { c: PAL.jegal, life: 16 }); } } },
    hit(X, a, x, y, dir, heavy) { feathers(X, x, y, heavy ? 8 : 3, 1.3, dir); if (heavy) bagua(X, x, y, 330, 330, { life: 22, open: 3, L: 1, a: 0.8 }); },
    drop(X, me, x) { // 천기신산: 하늘에 팔괘가 열리고 깃털 칼날이 쏟아진다
      bagua(X, x, -800, 1240, 620, { life: 100, L: 1, open: 14, spin: 0.03 }); bagua(X, x, -800, 820, 410, { life: 96, L: 1, delay: 8, open: 10, spin: -0.05 }); X.glow(x, -800, 960, 3, { c: PAL.jegal, life: 96, pow: 0.75, L: 1 }); X.add('beam', x, -420, 700, 860, { c: PAL.jegal, life: 70, P: [1, 0.8, 1, 0.4], a: 0.5, L: 1 }); for (let i = 0; i < 3; i++) X.add('vortex', x, -160 - i * 200, 700 - i * 90, 260, { c: PAL.jegal, delay: 6 + i * 4, life: 60, P: [3, 0.25, 2, 0.6], a: 0.6, L: i % 2 });
      const n = 64 * lite(); for (let i = 0; i < n; i++) { const a = PI / 2 + rand(-0.12, 0.12), sp = rand(34, 48), fl = 800 / sp; X.bit(4, x + rand(-430, 430), -800, rand(90, 150), { asp: 0.34, c: FEATHER, rot: a, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, delay: 6 + i / n * 36, life: fl + rand(8, 24), fade: 0.9, floor: rand(-6, 40), L: i % 3 ? 0 : 1 }); } },
    land(X, me, x) { X.glow(x, -140, 800, 1, { c: PAL.jegal, life: 18, pow: 1.3 }); X.burst(x, -80, 520, { c: PAL.jegal, n: 16, star: 1.3, life: 26 }); bagua(X, x, -4, 1060, 270, { life: 64, L: 1, open: 6, spin: 0.03 }); feathers(X, x, -160, 34 * lite(), 4.6); for (let i = 0; i < 8; i++) jade(X, x, -60, 480, 230, { vx: rand(-18, 18), drag: 0.93, life: 54 }); for (let i = 0; i < 2; i++) X.ringAt(x, -200, 520 + i * 180, { c: PAL.jegal, delay: i * 4, life: 26, th: 0.12 }); },
  };

  // ------------------------------------------------------------------ 귀수: 귀신 발톱
  const wraith = (X, x, y, w, h, o = {}) => X.smoke(x, y, w, h, { ink: C('#0c0c0f'), acc: C('#8f8d97'), a: 0.75, life: 48, fr: 1.4, flow: 0.5, ...o });
  ST.gwisu = {
    th: 0.7, fr: 1.8, ro: 1.2, n: 3, ed: 0.6, mist: 0.35,
    after(X, f, K) { for (let i = 0; i < (K.startsWith('FIN') ? 6 : 2); i++) wraith(X, f.x + f.facing * rand(60, 330), f.y - rand(100, 340), rand(150, 260), rand(110, 170), { vx: f.facing * rand(1, 5), vy: -rand(0, 2) }); },
    hit(X, a, x, y, dir, heavy) { claws(X, x, y, heavy ? 0.55 : 0.34, dir > 0 ? 0.5 : PI - 0.5, 4, { c: PAL.gwisu, life: 22 }); if (heavy) wraith(X, x, y, 300, 210, { vx: dir * 4 }); },
    drop(X, me, x) { // 귀조쇄혼: 허공에서 귀신의 손이 여러 개 내려온다
      for (let i = 0; i < 9; i++) wraith(X, x + rand(-700, 700), -rand(700, 1000), rand(520, 760), rand(260, 360), { life: 88, delay: i, L: i % 2, a: 0.95 }); X.glow(x, -780, 700, 3, { c: PAL.gwisu, life: 66, pow: 0.7, L: 1 }); for (const [dx, s, d] of [[-320, 0.62, 0], [330, 0.62, 3], [0, 1.05, 6]]) { const p = X.add('palmc', x + dx, -1700, 900 * s, 640 * s, { c: { ink: C('#060608'), acc: C('#26252b'), core: C('#7d7a86') }, life: 78, delay: d, P: [2.2, 0.7, 0.5, 1], rot: dx * -0.0008 }); press(X, p, -1700, -290 * s, 20, PAL.gwisu); } for (let i = 0; i < 5; i++) claws(X, x + rand(-260, 260), -rand(200, 700), 0.9, 1.45 + rand(-0.15, 0.15), 3, { c: PAL.gwisu, delay: 10 + i * 4, life: 28 }); },
    land(X, me, x) { claws(X, x, -260, 1.8, 1.2, 5, { c: PAL.gwisu, life: 50, ed: 1.4 }); X.burst(x, -80, 540, { c: PAL.gwisu, n: 14, vary: 1.6, star: 1.1, life: 28 }); for (let i = 0; i < 10; i++) wraith(X, x + rand(-240, 240), -rand(20, 200), rand(360, 560), rand(240, 360), { vx: rand(-6, 6), vy: -rand(1, 5), life: 70 }); for (let i = 0; i < 5; i++) X.add('flame', x + rand(-300, 300), -170, rand(170, 280), rand(320, 520), { c: { ink: C('#0b0b0e'), acc: C('#8f8d97'), core: C('#ffffff') }, delay: i * 2, life: 44, P: [0.7, 0.06, 1.2, 1] }); },
  };

  // ------------------------------------------------------------------ 혈도: 핏빛 초승달
  const blood = (X, x, y, n, dir, p = 16) => { for (let i = 0; i < n; i++) { const s = rand(9, 26); X.add('part', x, y, s * 2, s, { life: 70, P: [0, 0, 1, 0], ink: C('#8c0a0e'), vx: dir * rand(1, p) + rand(-3, 3), vy: rand(-p, 3), g: 0.62, stain: 2, tick: orient }); } };
  ST.hyeoldo = {
    th: 1.35, fr: 0.9, ro: 0.9, ed: 0.9, mist: 0.1, n: 1,
    after(X, f, K) { blood(X, f.x + f.facing * 280, f.y - 230, K.startsWith('FIN') ? 12 : 5, f.facing); },
    S1(X, f) { X.arc(f, 80, -260, 1140, 1140, -2.35, 3.1, st(ST.hyeoldo, { th: 0.5, life: 30 })); X.arc(f, 80, -260, 900, 900, -2.2, 2.9, st(ST.hyeoldo, { th: 0.26, delay: 3, life: 26 })); X.dust(f.x + f.facing * 260, 0, 6, f.facing); blood(X, f.x + f.facing * 300, f.y - 200, 14, f.facing, 20); },
    frame(X, f, K, fr) { if (K === 'S2' && fr === 10) { const c = PAL.hyeoldo; for (let i = 0; i < 3; i++) X.ringAt(f.x, f.y - 200, 480 + i * 120, { c, delay: i * 3, life: 24, ray: 1 }); X.burst(f.x, f.y - 210, 420, { c, n: 12, star: 0.9 }); blood(X, f.x, f.y - 210, 20, 1, 22); blood(X, f.x, f.y - 210, 20, -1, 22); } },
    hit(X, a, x, y, dir, heavy) { blood(X, x, y, heavy ? 16 : 7, dir, 20); },
    link(X, me, x, y, last) { X.lk = ((X.lk || 0) + 1) % 3; X.add('slash', x, y, last ? 1300 : 1050, last ? 1300 : 1050, { c: PAL.hyeoldo, life: 32, rot: [0.3, 2.4, -1.2][X.lk], P: [-2, 3.6, 0.44, 0.9], Q: [0, 0.25, 1.2, 0.8] }); X.burst(x, y, 330, { c: PAL.hyeoldo, star: 1.4 }); blood(X, x, y, 22, rand(-1, 1), 24); },
    bloom(X, me, x, y) { X.glow(x, y - 260, 560, 2, { c: { ink: C('#3a0508'), acc: C('#6a0a0c'), core: C('#e02a20') }, life: 88, pow: 1, L: 1 }); X.glow(x, y - 260, 1000, 3, { c: PAL.hyeoldo, life: 84, pow: 0.7, L: 1 }); for (let i = 0; i < 4; i++) X.add('slash', x, y - 20, 1500 - i * 190, 1500 - i * 190, { c: PAL.hyeoldo, delay: i * 5, life: 46, rot: i * 1.6, P: [-2.2, 4.1, 0.36, 0.9], Q: [0, 0.28, 1.3, 0.9], L: i % 2 }); X.burst(x, y, 600, { c: PAL.hyeoldo, star: 1.6, n: 11, life: 30 }); for (let i = 0; i < 70 * lite(); i++) { const s = rand(10, 26); X.add('part', x + rand(-900, 900), y - rand(500, 900), s * 3, s, { life: 80, delay: rand(4, 50) | 0, P: [0, 0, 1, 0], ink: C('#8c0a0e'), vx: rand(-1, 1), vy: rand(10, 20), g: 0.4, stain: 2, tick: orient }); } X.groundShock(x, PAL.hyeoldo); },
  };

  // ------------------------------------------------------------------ 무형검: 보이지 않는 칼날
  const glass = { ink: C('#26272b'), acc: C('#eef1f5'), core: C('#ffffff') }, thin = { ink: C('#aab0b8'), acc: C('#eef1f5'), core: C('#ffffff') };
  const hair = (X, x, y, len, a, o = {}) => { X.cut(x, y, len, 17, a, { c: thin, life: 26, bend: rand(-0.6, 0.6), ro: 0.1, hair: 0.1, ed: 1.6, keep: 0.5, sp: 0.08, ...o }); };
  ST.muhyeong = {
    th: 0.34, fr: 3.4, ro: 0.1, ed: 1.7, mist: 0,
    after(X, f, K) { const a = { L1: 0, L2: -0.12, HI: -1.1, LO: 0.1, A: 0.9 }[K] ?? rand(-0.8, 0.8); hair(X, f.x + f.facing * 260, f.y - 240, 900, f.facing > 0 ? a : PI - a, { delay: 2 }); },
    S1(X, f) { for (let i = 0; i < 4; i++) hair(X, f.x + f.facing * 270, f.y - 210 + (i - 1.5) * 46, 1300, (f.facing > 0 ? 0 : PI) + (i - 1.5) * 0.05, { delay: i * 1.5 }); X.stab(f, 280, -230, 1200, 70, { ed: 1.8, life: 20 }); X.ringAt(f.x + f.facing * 280, f.y - 230, 330, { c: glass, th: 0.06, life: 18 }); },
    frame(X, f, K, fr) { if (K === 'S2' && fr === 8) { X.stab(f, 300, -270, 900, 80, { ed: 1.8, heli: 0.6 }); X.ringAt(f.x + f.facing * 170, f.y - 270, 150, { c: glass, flat: 1.6, th: 0.1, life: 14 }); } },
    hit(X, a, x, y, dir, heavy) { for (let i = 0; i < (heavy ? 4 : 2); i++) hair(X, x, y, rand(420, 760), rand(0, 3.1), { delay: i }); },
    drop(X, me, x) { // 무형무적: 보이지 않던 칼금이 허공에 하나씩 드러난다
      for (let i = 0; i < 18; i++) hair(X, x + rand(-260, 260), -rand(100, 700), rand(700, 1700), rand(-0.9, 0.9) + (i % 2 ? PI : 0), { delay: i * 1.2, life: 58 - i, keep: 0.8, L: i % 3 ? 0 : 1 }); for (let i = 0; i < 9; i++) { const p = X.add('sword', x + (i - 4) * 115, -1600, 80, 540, { c: glass, life: 74, delay: i % 3 * 2, P: [1, 1, 1, 0] }); fall(p, -1600, -235 + Math.abs(i - 4) * -18, 22); } },
    land(X, me, x) { X.glow(x, -200, 940, 1, { c: glass, life: 18, pow: 1.6 }); for (let i = 0; i < 9; i++) X.cut(x, -230, rand(900, 1700), rand(30, 70), i / 9 * PI + rand(-0.1, 0.1), { c: glass, life: 30, ed: 1.7, keep: 0.3, sp: 0.08, ro: 0.3 }); for (let i = 0; i < 26; i++) { const a = rand(0, 6.28); X.bit(11, x + Math.cos(a) * 120, -230 + Math.sin(a) * 120, rand(16, 46), { ink: C('#aeb4bc'), vx: Math.cos(a) * rand(8, 26), vy: Math.sin(a) * rand(8, 26), drag: 0.95, g: 0.3, vr: rand(-0.4, 0.4), life: 44 }); } X.ringAt(x, -230, 760, { c: glass, th: 0.06, life: 26 }); },
  };

  // ------------------------------------------------------------------ 루주: 검은 불
  const bfire = (X, x, y, w, h, o = {}) => X.add('flame', x, y - h / 2 + 20, w, h, { c: PAL.rujoo, life: 34, P: [0.75, 0.06, 1.2, 1], ...o });
  ST.rujoo = {
    th: 1.05, fr: 1.2, ro: 0.9, ed: 0.7, mist: 0.2,
    after(X, f, K) { const A = { L2: [70, -232, 340, 130, 1.4, -1.8], HI: [60, -262, 330, 390, 0.4, -1.8], LO: [80, -76, 340, 80, 1.4, -1.8], A: [24, -196, 280, 300, -1.4, 1.8], FIN: [60, -232, 400, 160, 2, -2.6], FINU: [50, -290, 390, 460, 0.8, -2.4], FIND: [90, -72, 420, 100, 2, -2.6] }[K]; if (A) along(f, K.length > 2 ? 9 : 4, ...A, (x, y) => bfire(X, x, y + 40, rand(80, 140), rand(130, 230), { life: rand(18, 30) | 0 })); },
    S2(X, f) { NORMAL.HI(X, f, ST.rujoo, 0); X.arc(f, 40, -250, 1000, 900, 1.8, -3.9, st(ST.rujoo, { th: 0.4, life: 26 })); for (let i = 0; i < 7; i++) bfire(X, f.x + f.facing * rand(-120, 340), f.y, rand(120, 200), rand(240, 420), { delay: i, life: 32, L: i % 2 }); },
    frame(X, f, K, fr) { if (K === 'S2' && (fr === 2 || fr === 11)) for (let i = 0; i < 6; i++) { X.smoke(f.x + rand(-70, 70), f.y - rand(40, 360), 240, 200, { c: PAL.rujoo, ink: C('#050406'), acc: C('#3a2027'), life: 30, vy: -1 }); if (i < 3) bfire(X, f.x + rand(-80, 80), f.y, 150, 380); } if (K === 'S1' && fr === 8) for (let i = 0; i < 5; i++) bfire(X, f.x + f.facing * (110 + i * 40), f.y, 150, 260, { delay: i, life: 26 }); },
    hit(X, a, x, y, dir, heavy) { for (let i = 0; i < (heavy ? 5 : 2); i++) bfire(X, x + rand(-60, 60), y + 90, rand(110, 180), rand(170, 300), { life: 24 }); },
    link(X, me, x, y, last) { X.lk = ((X.lk || 0) + 1) % 3; X.add('slash', x, y, 1150, 1000, { c: PAL.rujoo, life: 32, rot: [0.2, 2.2, -1.4][X.lk], P: [-2, 3.8, 0.4, 1.2], Q: [0.1, 0.25, 1.1, 0.9] }); X.cut(x, y, 1300, 120, [0.5, -0.6, 0][X.lk], { c: { ...PAL.rujoo, acc: RED.acc }, life: 34 }); for (let i = 0; i < 6; i++) bfire(X, x + rand(-200, 200), y + 200, rand(160, 260), rand(300, 500), { delay: i, life: 34, L: i % 2 }); },
    bloom(X, me, x, y) { X.glow(x, y - 120, 960, 3, { c: { ...PAL.rujoo, core: C('#ff5a45') }, life: 80, pow: 0.8, L: 1 }); X.add('sigil', x, -4, 1060, 270, { c: { ink: C('#0a0608'), acc: C('#b01624'), core: C('#ff8a70') }, life: 86, P: [3, 0, 1.3, 1], L: 1, tick: (p) => { p.P = [3, p.age * 0.03, Math.min(1.3, p.age / 7), 1]; } }); for (let i = 0; i < 17; i++) { const k = i - 8, h = 1100 - Math.abs(k) * 85; bfire(X, x + k * 78, 20, rand(260, 360), h * rand(0.8, 1.1), { delay: Math.abs(k), life: 74 - Math.abs(k) * 2, L: i % 2 }); } X.burst(x, y, 560, { c: { ...PAL.rujoo, acc: RED.acc }, star: 1.4, n: 10, life: 28 }); for (let i = 0; i < 40 * lite(); i++) X.bit(0, x + rand(-560, 560), -rand(0, 200), rand(7, 16), { ink: C('#c2281f'), vy: -rand(4, 14), vx: rand(-2, 2), delay: rand(0, 34) | 0, life: 60, fade: 0.3 }); X.groundShock(x, PAL.rujoo); },
  };

  // ------------------------------------------------------------------ 청허자(흑막): 천마의 손
  const demon = { ink: C('#12060c'), acc: C('#34101c'), core: C('#6d2030') };
  const evil = (X, x, y, w, h, o = {}) => X.smoke(x, y, w, h, { ink: C('#1a0f1c'), acc: C('#8a7a90'), core: C('#b3122a'), ka: 0.5, a: 0.8, life: 52, ...o });
  ST.heukmak = {
    th: 1.15, fr: 1.0, ro: 0.8, ed: 0.9, mist: 0.3,
    after(X, f, K) { for (let i = 0; i < (K.startsWith('FIN') ? 6 : 2); i++) evil(X, f.x + f.facing * rand(80, 360), f.y - rand(90, 340), rand(170, 280), rand(120, 180), { vx: f.facing * 3 }); },
    S1(X, f) { const x = f.x + f.facing * 260, y = f.y - 240; X.add('palmc', x, y, 620, 440, { c: demon, life: 34, P: [1.5, 1, 1, 0.55], rot: f.facing * 0.5, fx: f.facing < 0, vx: f.facing * 5, grow: 0.012 }); X.burst(x, y, 400, { c: PAL.heukmak, n: 14, star: 1.2, L: 1 }); X.ringAt(x, y, 460, { c: PAL.heukmak, life: 24, ray: 1 }); for (let i = 0; i < 8; i++) evil(X, x + rand(-120, 120), y + rand(-130, 130), 320, 230, { vx: f.facing * rand(3, 12), drag: 0.94, L: i % 2 }); },
    frame(X, f, K, fr) { if (K === 'S2' && fr === 8) X.stab(f, 300, -270, 860, 110, { heli: 0.7 }); if (K === 'S1' && fr === 2) X.add('vortex', f.x + f.facing * 90, f.y - 240, 420, 420, { c: PAL.heukmak, life: 12, P: [4, -0.4, 3, 0.6], Q: [0.6, 0, 0, 0] }); },
    hit(X, a, x, y, dir, heavy) { evil(X, x, y, heavy ? 300 : 170, heavy ? 210 : 120, { vx: dir * 4, life: 30 }); },
    drop(X, me, x) { X.add('sigil', x, -780, 1180, 1180, { c: { ink: C('#160a14'), acc: C('#b8182c'), core: C('#e8606a') }, life: 100, P: [3, 0, 0, 1], L: 1, tick: (p) => { p.P = [3, p.age * -0.02, Math.min(1.3, p.age / 14), 1]; } }); X.glow(x, -780, 1040, 3, { c: PAL.heukmak, life: 96, pow: 0.8, L: 1 }); for (let i = 0; i < 12; i++) evil(X, x + rand(-760, 760), -rand(640, 1020), rand(520, 800), rand(240, 360), { life: 92, delay: i, L: i % 2, a: 0.95 }); const h = X.add('palmc', x, -2100, 1340, 950, { c: demon, life: 86, P: [1.6, 1, 1, 0.55] }); press(X, h, -2100, -420, 22, PAL.heukmak); },
    land(X, me, x) { X.glow(x, -160, 900, 1, { c: PAL.heukmak, life: 20, pow: 1.4 }); X.burst(x, -70, 640, { c: { ...PAL.heukmak, acc: RED.acc }, n: 15, star: 1.4, life: 28 }); for (let i = 0; i < 9; i++) X.add('flame', x + (i - 4) * 120, -260, 280, rand(480, 760), { c: PAL.rujoo, delay: Math.abs(i - 4), life: 56, P: [0.75, 0.06, 1.2, 1], L: i % 2 }); for (let i = 0; i < 10; i++) evil(X, x, -80, 560, 300, { vx: rand(-20, 20), drag: 0.93, life: 66 }); X.add('sigil', x, -4, 1100, 280, { c: { ink: C('#160a14'), acc: C('#b8182c'), core: C('#e8606a') }, life: 66, P: [3, 0, 1.3, 1], L: 1, tick: (p) => { p.P = [3, p.age * 0.03, 1.3, 1]; } }); },
  };
})(window.G);
