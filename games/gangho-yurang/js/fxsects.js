'use strict';
// =====================================================================
//  강호유랑 — fxsects: 문파 · 원수마다 다른 초식 · 필살 이펙트 구성
//  화산=매화, 종남=산과 구름, 팽가=호랑이, 소림=불수와 법륜, 당가=암기와 독, 아미=달과 연꽃, 제갈=팔괘와 깃털
//  북해빙궁=얼음 기둥과 눈꽃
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
  // 검기 초승달: 칼이 지나간 자리에서 먹빛 초승달이 떨어져 나와 앞으로 날아간다 (잔영이 두 겹 따라온다)
  const QI = { ink: C('#0f1014'), acc: C('#c3c7ce'), core: C('#ffffff') }, QIR = { ink: C('#1a0507'), acc: C('#b3101c'), core: C('#ffe9e4') };
  const moonAt = (X, f, x, y, h, o = {}) => X.add('moon', f.x + f.facing * x, f.y + y, h * (o.asp ?? 0.92), h, { c: QI, life: 20, P: [o.th ?? 0.62, o.fr ?? 1.3, o.tear ?? 0.9, o.ice ? 1 : 0], Q: [o.ed ?? 1, o.red ?? 0.85, o.in ?? 0.35, o.open ?? 0], vx: f.facing * Math.cos(o.rot || 0) * (o.v ?? 15), vy: Math.sin(o.rot || 0) * (o.v ?? 15), drag: 0.9, ...o, rot: (o.rot || 0) * f.facing, fx: f.facing < 0 });
  const moons = (X, f, x, y, h, o = {}) => { const r = o.rot || 0, ux = Math.cos(r), uy = Math.sin(r); for (let i = o.n ?? 2; i > 0; i--) moonAt(X, f, x - ux * 54 * i, y - uy * 54 * i, h * (1 - i * 0.13), { ...o, a: 0.42 - i * 0.12, ed: 0.35, red: 0, in: 0.1, tear: 1.4, delay: (o.delay || 0) + i * 2, v: (o.v ?? 15) * (1 - i * 0.16), life: 20 }); return moonAt(X, f, x, y, h, o); };
  // 칼끝에서 튀는 먹방울 · 칼바람 결
  const inkSpray = (X, f, x, y, a, n = 9, v = 20) => { for (let i = 0; i < n * lite(); i++) { const q = a + rand(-0.5, 0.5), u = rand(0.35, 1) * v, s = rand(8, 20); X.add('part', f.x + f.facing * x, f.y + y, s * 2.4, s, { life: 46, P: [0, 0, 1, 0], ink: C(i % 5 ? '#14151a' : '#8a0c14'), vx: f.facing * Math.cos(q) * u, vy: Math.sin(q) * u, g: 0.55, drag: 0.96, stain: i % 5 ? 1 : 2, tick: orient }); } };
  const gust = (X, f, x, y, len, a, n = 3) => { for (let i = 0; i < n; i++) X.cut(f.x + f.facing * (x + rand(-50, 50)), f.y + y + rand(-90, 90), len * rand(0.6, 1), rand(16, 30), f.facing > 0 ? a : PI - a, { c: { ink: C('#3a3c42'), acc: QI.acc, core: QI.core }, life: 18, delay: 1 + i * 2, bend: rand(-0.5, 0.5), ro: 1.2, hair: 1.2, ed: 0.5, a: 0.7, L: 1 }); };
  const inkArc = (X, f, x, y, w, h, a0, sw, o = {}) => { X.arc(f, x, y, w * 1.08, h * 1.08, a0, sw, { c: QI, th: 0.20, fr: 2.6, ro: 1.1, ed: 0.2, mist: 0.6, life: 25, L: 1, a: 0.6, delay: 1, sp: 0.14, ...o }); return X.arc(f, x, y, w, h, a0, sw, { c: QI, th: 0.50, fr: 1.7, ro: 0.55, ed: 1.5, life: 20, sp: 0.13, ...o }); };
  ST.muhyeong = {
    noCut: true,
    th: 0.8, fr: 1.7, ro: 0.5, ed: 1.4, mist: 0,
    // 검화(劍花): 한 번 찌르는데 칼끝이 셋으로 갈라져 보인다
    L1(X, f) { X.stab(f, 300, -284, 820, 210, { c: QI, th: 1, ed: 1.5, heli: 1, life: 18, fr: 1.6 }); for (const s of [-1, 1]) X.stab(f, 250, -284 + s * 46, 640, 110, { c: QI, rot: s * 0.13, th: 0.8, ed: 0.7, heli: 0.5, a: 0.75, life: 17 }); X.ringAt(f.x + f.facing * 420, f.y - 284, 125, { c: QI, flat: 1.9, th: 0.16, life: 15, delay: 1, rot: 0 }); X.ringAt(f.x + f.facing * 300, f.y - 284, 90, { c: QI, flat: 2, th: 0.14, life: 13, delay: 3, a: 0.7 }); moons(X, f, 470, -284, 250, { v: 17, n: 1, open: 0.6, life: 16 }); inkSpray(X, f, 400, -284, 0, 6, 22); },
    L2(X, f) { inkArc(X, f, 60, -236, 860, 420, 3.0, -3.35, { rot: -0.10 }); moons(X, f, 210, -236, 470, { rot: -0.10, v: 16 }); gust(X, f, 280, -240, 620, -0.10); inkSpray(X, f, 340, -230, -0.2, 8); },
    HI(X, f) { inkArc(X, f, 10, -270, 780, 900, 1.35, -2.95, { life: 22 }); moons(X, f, 150, -360, 520, { rot: -0.95, v: 17 }); gust(X, f, 150, -380, 640, -1.1); inkSpray(X, f, 190, -420, -1.1, 9, 22); },
    LO(X, f) { inkArc(X, f, 70, -86, 860, 300, 3.05, -3.3, { rot: 0.03 }); moons(X, f, 250, -96, 260, { asp: 1.7, v: 19, open: 0.68 }); X.dust(f.x + f.facing * 200, 0, 5, f.facing); inkSpray(X, f, 330, -50, -0.35, 8); },
    A(X, f) { inkArc(X, f, 14, -196, 720, 740, -2.2, 2.75); moons(X, f, 150, -120, 430, { rot: 0.85, v: 16 }); inkSpray(X, f, 210, -80, 0.7, 8); },
    FIN(X, f) { X.arc(f, 40, -240, 940, 380, 0.1, -3.2, { c: QI, L: 1, a: 0.85, rot: -0.14, life: 22, th: 0.4, ed: 1 }); inkArc(X, f, 50, -236, 960, 480, 3.1, -3.55, { delay: 3, rot: -0.14, life: 24 }); moons(X, f, 230, -240, 620, { rot: -0.06, v: 21, delay: 4, life: 24, n: 3 }); moonAt(X, f, 190, -240, 470, { rot: 0.32, v: 17, delay: 7, a: 0.7, c: QI }); moonAt(X, f, 190, -260, 470, { rot: -0.46, v: 17, delay: 7, a: 0.7, c: QI }); gust(X, f, 300, -240, 900, -0.05, 5); inkSpray(X, f, 340, -240, -0.1, 14, 26); },
    FINU(X, f) { inkArc(X, f, 10, -300, 860, 1060, 1.5, -3.15, { life: 26 }); moons(X, f, 110, -460, 640, { rot: -1.2, v: 23, life: 24, n: 3 }); gust(X, f, 110, -460, 860, -1.3, 5); X.dust(f.x + f.facing * 90, 0, 5, f.facing); inkSpray(X, f, 130, -480, -1.4, 14, 28); },
    FIND(X, f) { inkArc(X, f, 70, -86, 1000, 340, 3.1, -3.5, { life: 25 }); moons(X, f, 280, -110, 300, { asp: 1.9, v: 23, open: 0.7, life: 24, n: 3 }); X.ringAt(f.x + f.facing * 160, -8, 380, { c: QI, flat: 0.22, life: 22, th: 0.2 }); X.dust(f.x + f.facing * 220, 0, 8, f.facing); inkSpray(X, f, 340, -60, -0.4, 14, 26); },
    RIP(X, f) { inkArc(X, f, 60, -240, 1100, 1100, -2.35, 3.05, { life: 28 }); moons(X, f, 230, -230, 700, { rot: 0.5, v: 22, n: 3 }); inkSpray(X, f, 300, -200, 0.3, 14, 26); },
    // 무영섬: 사라졌던 몸이 드러나는 순간 초승달 세 겹이 한꺼번에 터진다
    S1(X, f) { inkArc(X, f, 160, -230, 1180, 560, 3.0, -3.4, { rot: -0.08, life: 26 }); moons(X, f, 330, -236, 700, { v: 24, delay: 1, life: 26, n: 3, rot: -0.04 }); for (const s of [-1, 1]) moonAt(X, f, 260, -236, 540, { rot: s * 0.42, v: 18, delay: 4, a: 0.8, life: 22 }); X.stab(f, 300, -240, 1300, 190, { c: QI, ed: 1.6, heli: 1, life: 22, delay: 1 }); X.ringAt(f.x + f.facing * 240, f.y - 236, 380, { c: glass, th: 0.08, life: 20 }); gust(X, f, 320, -230, 1000, -0.05, 6); inkSpray(X, f, 420, -230, -0.1, 16, 30); },
    frame(X, f, K, fr) { if (K === 'S2' && fr === 8) { X.stab(f, 320, -270, 1000, 170, { c: QI, ed: 1.6, heli: 1 }); X.ringAt(f.x + f.facing * 190, f.y - 270, 170, { c: QI, flat: 1.8, th: 0.12, life: 16 }); X.ringAt(f.x + f.facing * 330, f.y - 270, 110, { c: QI, flat: 1.9, th: 0.12, life: 14 }); inkSpray(X, f, 330, -270, 0, 8, 24); } },
    // 맞는 자리: 곧은 칼금 대신 살을 타고 휘어 흐르는 검기 두 줄 + 튀는 먹과 피
    hit(X, a, x, y, dir, heavy) { const z = heavy ? 1.45 : 1, r = rand(-0.3, 0.3), fx = dir < 0; X.add('slash', x - dir * 40 * z, y + 10, 430 * z, 330 * z, { c: QIR, life: 22, fx, rot: r, P: [-1.5, 2.6, 0.30, 1.6], Q: [0, 0.12, 1.4, 0.6] }); X.add('slash', x - dir * 10, y - 10, 520 * z, 420 * z, { c: QI, life: 20, fx, rot: r - 0.5 * dir, P: [1.7, -3.0, 0.24, 1.8], Q: [0.1, 0.12, 1.2, 0.8] }); if (heavy) { X.add('moon', x, y, 420, 460, { c: QI, fx, life: 20, rot: r, P: [0.62, 1.3, 1, 0], Q: [1, 0.9, 0.35, 0], vx: dir * 18, drag: 0.9 }); X.ringAt(x, y, 280, { c: QI, th: 0.1, life: 18 }); } inkSpray(X, a, (x - a.x) * a.facing, y - a.y, -0.3, heavy ? 14 : 8, 24); },
    // ---------- 무형무적(無形無跡): 베고 지나가 등 뒤에 착지한 다음에야 칼금이 터진다
    dash(X, me, x0, x1) { // 화면을 가르는 일섬
      const d = Math.sign(x1 - x0) || 1, L = Math.abs(x1 - x0) + 900, mx = (x0 + x1) / 2, an = d > 0 ? 0 : PI; X.cut(mx, -222, L, 150, an, { c: QI, life: 34, sp: 0.10, ed: 2, ro: 0.5, hair: 0.8, keep: 0.45 }); X.cut(mx, -214, L * 0.94, 46, an, { c: QIR, life: 46, delay: 1, sp: 0.10, ed: 1.6, ro: 0.3, hair: 0.4, keep: 0.6 }); X.add('thrust', mx, -222, L * 1.05, 330, { c: QI, fx: d < 0, life: 24, P: [0.16, 0.9, 1.4, 1], Q: [0, 1.8, 0, 0] });
      for (let i = 0; i < 9; i++) X.cut(mx + rand(-300, 300), -222 + rand(-230, 200), rand(500, 1200), rand(10, 22), an, { c: thin, life: 22, delay: rand(0, 5) | 0, ro: 0.6, hair: 1, ed: 0.8, sp: 0.1, L: i % 2 }); for (let i = 1; i < 7; i++) { const px = x0 + (x1 - x0) * i / 7; X.ringAt(px, -222, 150 + 24 * (i % 3), { c: QI, flat: 2.1, th: 0.10, life: 18, delay: i }); X.dust(px, 0, 2, -d); } X.glow(x1, -222, 420, 1, { c: glass, life: 12, pow: 1.3, pa: 0 }); },
    still(X, me, v) { // 멈춘 순간: 상대 몸에 가는 붉은 금이 먼저 하나 그어진다
      X.cut(v.x, v.y - 226, 330, 9, -0.35, { c: QIR, life: 40, sp: 0.5, ro: 0.1, hair: 0, ed: 1.4, keep: 0.9 }); X.ringAt(me.x, -4, 420, { c: QI, flat: 0.2, life: 26, th: 0.12 }); X.dust(me.x + me.facing * 60, 0, 8, me.facing); X.dust(me.x - me.facing * 60, 0, 4, me.facing); },
    slashOn(X, me, v, i, n) { // 뒤늦게 터지는 칼금 하나
      const x = v.x + rand(-26, 26), y = v.y - 210 + rand(-90, 70), a = [-0.5, 0.75, -1.25, 0.18, 1.35, -0.85, 0.45, -0.1][i % 8] + rand(-0.12, 0.12), big = 900 + i * 60; X.cut(x, y, big, 104 + i * 6, a, { c: i % 3 === 1 ? QIR : QI, life: 30, sp: 0.12, ed: 1.7, ro: 0.5, keep: 0.45 }); X.cut(x, y, big * 1.5, 12, a, { c: glass, life: 16, sp: 0.08, ro: 0.1, hair: 0, ed: 2, keep: 0.4 }); X.add('moon', x, y, 460, 500, { c: QI, rot: a, life: 18, delay: 1, P: [0.6, 1.3, 1, 0], Q: [1, 0.9, 0.3, 0], vx: Math.cos(a) * 14, vy: Math.sin(a) * 14, drag: 0.9 }); X.glow(x, y, 210, 1, { c: glass, life: 8, pow: 1.1 });
      for (let k = 0; k < 7 * lite(); k++) { const q = a + (k % 2 ? PI : 0) + rand(-0.35, 0.35), u = rand(12, 32), s = rand(8, 20); X.add('part', x, y, s * 2.6, s, { life: 50, P: [0, 0, 1, 0], ink: C(k % 3 ? '#8a0c14' : '#14151a'), vx: Math.cos(q) * u, vy: Math.sin(q) * u - 3, g: 0.6, drag: 0.97, stain: 2, tick: orient }); } },
    finalBurst(X, me, v) { const x = v.x, y = v.y - 220; X.glow(x, y, 900, 1, { c: glass, life: 20, pow: 1.3, pa: 0.4 }); X.burst(x, y, 620, { c: { ...QI, acc: QIR.acc }, n: 14, star: 1.7, life: 28 }); for (let i = 0; i < 10; i++) { const a = i / 10 * PI + rand(-0.1, 0.1); X.cut(x, y, rand(1300, 2300), rand(60, 130), a, { c: i % 3 ? QI : QIR, life: 40, delay: i * 0.6, sp: 0.08, ed: 1.8, ro: 0.6, keep: 0.4, L: i % 2 }); } for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; X.add('moon', x + Math.cos(a) * 90, y + Math.sin(a) * 90, 560, 600, { c: QI, rot: a, life: 30, delay: 2, P: [0.62, 1.3, 1, 0], Q: [1, 0.9, 0.35, 0], vx: Math.cos(a) * 26, vy: Math.sin(a) * 20, drag: 0.93, L: i % 2 }); } X.ringAt(x, y, 900, { c: QI, th: 0.12, life: 30, ray: 0.8 }); X.ringAt(x, -6, 820, { c: QI, flat: 0.24, th: 0.2, life: 32, ray: 0.7 }); X.dust(x, 0, 10); },
  };

  // ------------------------------------------------------------------ 북해빙궁: 얼음과 눈
  //  얼음은 iceart.js 가 빛줄기를 따라가며 구운 3D 수정, 눈꽃은 실제로 키운 결정이다
  const RIM = { ink: C('#a9d8f2'), acc: C('#e8f8ff'), core: C('#ffffff') }; // 고리 · 띠처럼 납작한 것은 옅은 빛으로만
  const ICE = PAL.binggung, IC = G.ICECELL, ASP = { mount: 1, tallA: 0.667, tallB: 0.667, ridgeA: 2.667, ridgeB: 2.667, block: 0.833, spear: 0.1875, spike: 0.1875, chip: 1 };
  const GRID = { mount: [7, 7], tallA: [5, 7], tallB: [5, 7], ridgeA: [9, 3], ridgeB: [9, 3], block: [5, 6], spear: [2, 9], spike: [2, 7] };
  const few = () => G.vfx.soft || G.lv === 0;
  // 얼음 하나. x: 가운데, h: 높이. 땅에 묻힌 것은 솟아오르고(at: 땅 높이), 깨질 때는 금대로 갈라져 흩어진다
  const ice = (X, kind, x, h, o = {}) => {
    const w = h * ASP[kind] * (o.wide ?? 1), rot = o.rot || 0, up = o.free ? 0 : h / 2, at = o.at ?? 12, sn = Math.sin(rot), cs = Math.cos(rot), crack = !few() && !o.whole && GRID[kind];
    return X.add('ice', x + sn * up, at - cs * up, w, h, { c: ICE, life: 60, fx: Math.random() < 0.5, ...o, P: [IC[kind], o.gr ?? 0.12, crack ? 1 : o.br ?? 0.72, o.gl ?? 0.8], Q: [o.thin ?? 0, o.free ? 0 : 1, o.fl ?? 1, 0], tick: (p, r) => { if (o.tick) o.tick(p, r); if (crack && p.age >= p.life - 1.01 && !p.gone) { p.gone = 1; p.a = 0; split(X, p, kind, o); } } });
  };
  // 얼음 그림을 금대로 갈라 조각조각 날린다
  const split = (X, p, kind, o = {}) => {
    const [gw, gh] = GRID[kind], sn = Math.sin(p.rot), cs = Math.cos(p.rot), cw = p.w / gw, ch = p.h / gh, sd = Math.random(), F = o.force ?? 1, big = Math.min(1.6, p.h / 520), S = p.fx ? -1 : 1;
    for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) { const u = (i + 0.5) / gw - 0.5, v = (j + 0.5) / gh; if (kind !== 'block' && gw > 2 && gh > 3 && Math.abs(u) * 1.5 + v > 1.12) continue; const lx = u * p.w * S, ly = p.h / 2 - v * p.h, x = p.x + lx * cs - ly * sn, y = p.y + lx * sn + ly * cs;
      const an = Math.atan2(y - (p.y + p.h * 0.18), x - p.x) + rand(-0.4, 0.4), sp = rand(3, 13) * F * (0.7 + big * 0.5); X.add('icefrag', x, y, cw * 2.5, ch * 2.5, { c: ICE, fx: p.fx, rot: p.rot, life: rand(30, 52) | 0, L: p.L, P: [IC[kind], i, j, 0], Q: [gw, gh, sd, 0], vx: Math.cos(an) * sp, vy: Math.sin(an) * sp - rand(1, 7) * F, g: 0.62, drag: 0.985, vr: rand(-0.11, 0.11), floor: 14, tick: (q, r) => { q.tl = (q.tl ?? 0) + (q.ts ?? (q.ts = rand(-0.2, 0.2))) * r; q.P = [q.P[0], q.P[1], q.P[2], q.tl]; } }); }
    dustIce(X, p.x, p.y + p.h * 0.1, Math.round(10 * big + 5), p.w * 0.4, p.h * 0.35, 12 * F);
  };
  // 튀는 얼음 파편 · 반짝이 가루 · 눈송이 · 안개
  const chips = (X, x, y, n, v, o = {}) => { for (let i = 0; i < n * lite(); i++) { const a = (o.a ?? -PI / 2) + rand(-1, 1) * (o.fan ?? PI), u = rand(0.3, 1) * v, s = rand(0.35, 1) * (o.s ?? 60) * 1.9; X.add('ice', x + rand(-1, 1) * (o.r ?? 20), y + rand(-1, 1) * (o.r ?? 20), s, s, { c: ICE, rot: rand(0, 6.28), P: [IC.chip + (Math.random() * 10 | 0), 0.02, 0.72, 1.3], Q: [0, 0, 0.4, 0], vx: Math.cos(a) * u, vy: Math.sin(a) * u, g: o.g ?? 0.6, drag: 0.98, vr: rand(-0.26, 0.26), life: rand(34, 62) | 0, floor: o.floor ?? 8, L: i % 3 ? 0 : 1, delay: o.delay || 0 }); } };
  const dustIce = (X, x, y, n, rx, ry, v = 6) => { for (let i = 0; i < n * lite(); i++) X.bit(0, x + rand(-rx, rx), y + rand(-ry, ry), rand(3, 9), { ink: i % 3 ? C('#eefaff') : C('#9fd8f5'), c: ICE, vx: rand(-v, v), vy: rand(-v, v * 0.4), g: rand(0.02, 0.2), drag: 0.95, life: rand(26, 60) | 0, fade: 0.35, L: i % 2 }); };
  const flakes = (X, x, y, n, w, h, o = {}) => { for (let i = 0; i < n * lite(); i++) { const s = Math.random() < 0.2 ? rand(56, 80) : rand(20, 46); X.add('snow', x + rand(-w, w), y + rand(-h, h), s, s, { c: ICE, vx: rand(-2.4, 2.4) + (o.vx || 0), vy: rand(-2.6, 1.2), g: 0.035, drag: 0.972, life: rand(44, 86) | 0, L: i % 2, delay: rand(0, 8) | 0, P: [rand(0, 6), rand(0, 6), Math.random() < 0.75 ? 0 : 1, 0], tick: (p, r) => { p.P = [p.P[0] + p.vx * 0.012 * r, p.P[1] + (0.05 + p.sd * 0.07) * r, p.P[2], 0]; p.vx += Math.sin(p.age * 0.08 + p.sd * 9) * 0.09 * r; } }); } };
  const fog = (X, x, y, w, h, o = {}) => X.add('fog', x, y, w, h, { c: ICE, life: 54, grow: 0.006, ...o, P: [o.den ?? 0.62, o.fr ?? 1, o.flow ?? 0.22, o.up ?? 0.16] });
  const cold = (X, x, y, n, s, dir = 0) => { for (let i = 0; i < n; i++) fog(X, x + rand(-60, 60), y + rand(-24, 14), s * rand(1.7, 2.7), s * rand(0.8, 1.2), { vx: dir * rand(1, 6) + rand(-2, 2), vy: rand(-0.7, 0), drag: 0.95, life: rand(34, 58) | 0, L: i % 2, grow: 0.012 }); };
  const roll = (X, x, r, n = 2) => { for (let i = 0; i < n; i++) for (const s of [-1, 1]) fog(X, x + s * r * (0.25 + i * 0.3), -36 - i * 8, r * rand(0.9, 1.2), r * 0.34, { vx: s * rand(4, 9), drag: 0.95, life: rand(50, 74) | 0, L: i % 2, den: 0.72, delay: i * 3 }); }; // 땅을 타고 양옆으로 밀려나는 냉기
  const rime = (X, x, w, o = {}) => X.add('icefloor', x, 4, w, w * 0.17, { c: ICE, life: 80, L: 1, ...o, P: [o.sp ?? 0.2, o.li ?? 0.8, o.melt ?? 0.62, 0] });
  const snowflake = (X, x, y, s, o = {}) => X.add('flake', x, y, s, s * (o.flat ?? 1), { c: ICE, life: 40, L: 1, ...o, P: [0, 0, o.gl ?? 1, o.v ?? 0], tick: (p) => { p.P = [(o.r0 || 0) + p.age * (o.spin ?? 0.02), Math.min(1.2, p.age / (o.open ?? 7)), o.gl ?? 1, o.v ?? 0]; } });
  // 옆에서 본 눈꽃 진 (창이 뚫고 지나간다)
  const gate = (X, x, y, s, o = {}) => { const p = snowflake(X, x, y, s, { L: 0, spin: 0.12, open: 5, ...o }); p.w = s * 0.32; return p; };
  // 얼음 검기: 겉날 + 뒤따르는 수정 갈기. 뒤층의 한 겹이 두께를 만든다
  const iceArc = (X, f, x, y, w, h, a0, sw, o = {}) => {
    const add = (z, e) => X.add('icearc', f.x + f.facing * x, f.y + y, w * z, h * z, { c: ICE, life: 24, ...o, ...e, P: [a0, sw, e.th, o.fr ?? 1], Q: [e.mi, o.sp ?? 0.20, e.ed ?? 1, 0], rot: (o.rot || 0) * f.facing, fx: f.facing < 0 });
    if (!o.thin) add(1.0, { L: 1, th: 0.60, mi: 1.2, ed: 0, delay: (o.delay || 0) + 1, life: (o.life || 24) + 4, a: 0.62, sd: Math.random() }); add(1.04, { th: o.th ?? 0.42, mi: o.mi ?? 1, L: o.L || 0 });
    const n = Math.round((o.thin ? 5 : 10) * lite()), dl = o.delay || 0; for (let i = 0; i < n; i++) { const a = a0 + sw * (i + 0.5) / n, px = f.x + f.facing * (x + Math.cos(a) * w * 0.46), py = f.y + y + Math.sin(a) * h * 0.46, tx = f.facing * -Math.sin(a) * Math.sign(sw), ty = Math.cos(a) * Math.sign(sw), t = dl + 1 + i * 0.4; if (i % 3 === 2) flakes(X, px, py, 1 / lite(), 10, 10, { vx: tx * 4 }); else { chips(X, px, py, 1 / lite(), 10, { a: Math.atan2(ty, tx), fan: 0.5, s: 34, r: 6, delay: t, g: 0.35 }); } }
  };
  const jab = (X, f, x, y, len, o = {}) => { // 곧게 뻗는 얼음창 (손 앞 → 끝)
    const d = f.facing, a = (o.ang || 0) * d; return ice(X, 'spear', f.x + d * x, len, { free: 1, at: f.y + y, rot: d * PI / 2 + a, wide: o.wide ?? 1, life: 20, whole: 1, br: 0.55, gl: 1.2, fx: false, vx: d * (o.v ?? 9), drag: 0.86, ...o.o });
  };
  const flash = (X, x, y, r, o = {}) => { X.glow(x, y, r, 3, { c: ICE, life: 26, pow: 0.75, L: 1, ...o }); X.glow(x, y, r * 0.7, 1, { c: ICE, life: 12, pow: 0.8, pa: 0, ...o }); };
  // 앞으로 줄지어 솟는 얼음 (작은 것 → 큰 것)
  const march = (X, f, x0, dx, n, h0, dh, o = {}) => { for (let i = 0; i < n; i++) ice(X, i % 2 ? 'tallA' : 'tallB', f.x + f.facing * (x0 + i * dx), h0 + dh * i, { delay: (o.delay || 0) + i * (o.gap ?? 1.4), rot: f.facing * (o.lean ?? 0.22), life: (o.life || 40) - i, L: i % 2, ...o.o }); };
  ST.binggung = {
    th: 0.8, fr: 1.2, ro: 0.3, ed: 1.5, mist: 0.3, noCut: true, noShock: true,
    L1(X, f) { const d = f.facing; jab(X, f, 330, -246, 470); gate(X, f.x + d * 215, f.y - 246, 250, { life: 18 }); fog(X, f.x + d * 270, f.y - 246, 420, 130, { vx: d * 7, drag: 0.9, life: 26, den: 0.55 }); chips(X, f.x + d * 500, f.y - 246, 6, 15, { a: d > 0 ? 0 : PI, fan: 0.6, s: 36 }); flakes(X, f.x + d * 330, f.y - 246, 4, 130, 40, { vx: d * 3 }); dustIce(X, f.x + d * 400, f.y - 246, 9, 120, 20, 7); },
    L2(X, f) { iceArc(X, f, 64, -236, 880, 450, 3.0, -3.45, { rot: -0.09, th: 0.46 }); cold(X, f.x + f.facing * 300, f.y - 200, 2, 150, f.facing); },
    HI(X, f) { iceArc(X, f, 14, -266, 820, 900, 1.35, -3.0, { th: 0.45 }); flakes(X, f.x + f.facing * 170, f.y - 400, 7, 150, 130); },
    LO(X, f) { iceArc(X, f, 70, -86, 840, 290, 3.05, -3.3, { rot: 0.03 }); ice(X, 'ridgeA', f.x + f.facing * 280, 150, { life: 36, fx: f.facing < 0, gr: 0.16 }); rime(X, f.x + f.facing * 250, 620, { life: 56 }); },
    A(X, f) { iceArc(X, f, 14, -196, 720, 740, -2.2, 2.75); },
    FIN(X, f) { const d = f.facing; iceArc(X, f, 40, -240, 920, 380, 0.1, -3.2, { L: 1, rot: -0.14, thin: 1 }); iceArc(X, f, 50, -236, 960, 500, 3.1, -3.6, { delay: 3, rot: -0.14, life: 30, th: 0.52 }); march(X, f, 200, 120, 3, 280, 50, { delay: 2, life: 42, lean: 0.1, o: { L: 1 } }); rime(X, f.x + d * 320, 760); snowflake(X, f.x + d * 260, f.y - 250, 520, { life: 32 }); roll(X, f.x + d * 300, 260, 1); },
    FINU(X, f) { iceArc(X, f, 10, -300, 860, 1040, 1.5, -3.15, { life: 30, th: 0.50 }); ice(X, 'tallA', f.x + f.facing * 200, 640, { life: 44, L: 1 }); ice(X, 'ridgeB', f.x + f.facing * 200, 170, { life: 42, delay: 1 }); rime(X, f.x + f.facing * 190, 700); flakes(X, f.x + f.facing * 150, f.y - 450, 12, 200, 160); },
    FIND(X, f) { iceArc(X, f, 70, -86, 980, 340, 3.1, -3.5, { life: 28 }); march(X, f, 130, 96, 5, 130, 34, { life: 42, gap: 1.6, lean: 0.24 }); ice(X, 'ridgeA', f.x + f.facing * 330, 190, { life: 44, fx: f.facing < 0, delay: 2 }); rime(X, f.x + f.facing * 310, 900); roll(X, f.x + f.facing * 300, 260, 1); },
    frame(X, f, K, fr) {
      const d = f.facing;
      if (K === 'S1') { // 빙백신장: 서리가 먼저 달려가고 그 위로 기둥이 잇달아 솟는다
        if (fr === 2) { snowflake(X, f.x + d * 60, f.y - 250, 360, { L: 0, life: 22, spin: 0.09, open: 5 }); cold(X, f.x + d * 60, f.y - 230, 2, 130); }
        if (fr === 7) { rime(X, f.x + d * 340, 1050, { life: 96, li: 1 }); fog(X, f.x + d * 220, -46, 520, 150, { vx: d * 12, drag: 0.94, life: 40, den: 0.8 }); dustIce(X, f.x + d * 260, -20, 14, 220, 10, 9); }
        if (fr === 9) { ice(X, 'tallB', f.x + d * 200, 440, { life: 42, rot: d * 0.06, L: 1 }); ice(X, 'ridgeA', f.x + d * 210, 150, { life: 46, fx: d < 0, delay: 1 }); ice(X, 'tallA', f.x + d * 120, 260, { delay: 1, life: 46, L: 1, rot: -d * 0.12 }); chips(X, f.x + d * 200, -60, 10, 22, { fan: 0.9 }); roll(X, f.x + d * 200, 240, 1); flash(X, f.x + d * 200, -160, 260); }
        if (fr === 12) ice(X, 'tallA', f.x + d * 330, 380, { life: 42, L: 1, rot: d * 0.1 });
        if (fr === 16) { ice(X, 'mount', f.x + d * 480, 760, { life: 48, gr: 0.10, force: 1.2, L: 1 }); ice(X, 'ridgeB', f.x + d * 480, 170, { life: 50, fx: d < 0, delay: 2 }); ice(X, 'tallB', f.x + d * 620, 400, { delay: 3, life: 44, L: 1, rot: d * 0.22 }); flash(X, f.x + d * 460, -260, 460); snowflake(X, f.x + d * 460, -340, 680, { life: 42 }); X.ringAt(f.x + d * 460, -6, 420, { c: RIM, flat: 0.24, th: 0.10, life: 24, ray: 0.5 }); chips(X, f.x + d * 460, -100, 18, 30, { fan: 0.9, s: 74 }); flakes(X, f.x + d * 440, -330, 16, 260, 230); roll(X, f.x + d * 460, 340, 2); dustIce(X, f.x + d * 460, -260, 22, 160, 240, 10); }
      }
      if (K === 'S2') { // 빙정창: 눈꽃 진에서 얼음창이 자라 튀어나간다
        if (fr === 1) { snowflake(X, f.x + d * 150, f.y - 248, 360, { L: 0, life: 18, spin: 0.10, open: 6, gl: 1.2 }); X.glow(f.x + d * 150, f.y - 248, 210, 1, { c: ICE, life: 14, pow: 0.8, pa: 0 }); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28; jab(X, f, 150 + Math.cos(a) * 130, -248 + Math.sin(a) * 130, 130, { v: 0, o: { life: 16, delay: i, vx: -d * Math.cos(a) * 9, vy: -Math.sin(a) * 9, drag: 0.98, L: i % 2 } }); } }
        if (fr === 9) { gate(X, f.x + d * 260, f.y - 246, 400, { life: 24 }); flash(X, f.x + d * 200, f.y - 246, 260); chips(X, f.x + d * 200, f.y - 246, 10, 22, { a: d > 0 ? 0 : PI, fan: 0.8, s: 50 }); fog(X, f.x + d * 200, f.y - 246, 560, 190, { vx: d * 8, drag: 0.92, life: 36, den: 0.7 }); flakes(X, f.x + d * 200, f.y - 246, 8, 120, 70, { vx: d * 4 }); }
      }
    },
    // 맞는 자리: 몸에서 얼음 가시가 돋았다가 깨진다
    hit(X, a, x, y, dir, heavy) {
      const z = heavy ? 1.45 : 1, n = heavy ? 7 : 4; snowflake(X, x, y, 300 * z, { life: 20, a: 0.9, open: 4, spin: 0.03, v: 1 }); flash(X, x, y, 190 * z, { life: 14 });
      for (let i = 0; i < n; i++) { const q = i / n * PI * 2 + rand(-0.3, 0.3), h = rand(130, 215) * z * (Math.cos(q) * dir > 0 ? 1.2 : 0.85); ice(X, i % 2 ? 'spike' : 'spear', x + Math.cos(q) * h * 0.40, h, { free: 1, at: y + Math.sin(q) * h * 0.40, rot: q + PI / 2, wide: 1.3, life: 22, gr: 0.2, delay: i * 0.4, L: i % 2, force: 1.4, whole: !heavy, br: 0.5 }); }
      chips(X, x, y, heavy ? 16 : 8, 26, { s: heavy ? 64 : 44 }); fog(X, x, y, 330 * z, 230 * z, { life: 30, den: 0.6, vx: dir * 3 }); dustIce(X, x, y, heavy ? 22 : 10, 30, 30, 15); if (heavy) flakes(X, x, y, 7, 60, 60); },
    // ---------- 만년빙옥(萬年氷獄)
    drop(X, me, x) { // 발밑에 눈꽃 진이 열리고 눈보라가 몰려든다
      X.add('flake', x, 0, 1400, 330, { c: ICE, life: 92, L: 1, tick: (p) => { p.P = [p.age * 0.014, Math.min(1.2, p.age / 14), 1.2, 0]; } }); X.add('flake', x, -560, 820, 820, { c: ICE, life: 78, L: 1, a: 0.95, tick: (p) => { p.P = [-p.age * 0.03, Math.min(1.2, p.age / 16), 1.2, 0]; } }); X.add('flake', x, -560, 420, 420, { c: ICE, life: 72, L: 1, delay: 6, tick: (p) => { p.P = [p.age * 0.05, Math.min(1.2, p.age / 12), 1, 1]; } });
      rime(X, x, 1900, { life: 170, delay: 4, sp: 0.16, li: 1.2 }); X.add('blizz', x, -420, 3000, 1500, { c: ICE, life: 130, L: 1, fx: me.facing < 0, P: [0.22, 1.7, 0.50, 1] }); X.glow(x, -560, 560, 3, { c: ICE, life: 60, pow: 0.9, L: 1 });
      for (let i = 0; i < 8; i++) { const s = i % 2 ? 1 : -1, k = i >> 1; ice(X, k % 2 ? 'tallA' : 'tallB', x + s * (190 + k * 110), 130 + k * 46, { delay: 5 + i * 2, life: 46, rot: s * 0.18, L: i % 3 ? 1 : 0 }); }
      roll(X, x, 420, 2); flakes(X, x, -300, 40, 700, 400); },
    land(X, me, x) { // 얼음산이 솟는다
      ice(X, 'mount', x, 1240, { life: 100, gr: 0.07, L: 1, whole: 1, br: 0.80, gl: 1 }); for (const s of [-1, 1]) for (let i = 1; i < 5; i++) ice(X, ['tallA', 'mount', 'tallB', 'tallA'][i - 1], x + s * (230 + i * 175), 880 - i * 130, { delay: i * 2, life: 84 - i * 3, L: 1, rot: s * i * 0.06, gr: 0.09, fx: s < 0 });
      for (const s of [-1, 1]) ice(X, s > 0 ? 'ridgeA' : 'ridgeB', x + s * 430, 250, { delay: 4, life: 82, fx: s < 0, gr: 0.1 });
      X.glow(x, -330, 900, 3, { c: ICE, life: 70, pow: 1, L: 1 }); X.ringAt(x, -6, 900, { c: RIM, flat: 0.24, life: 30, th: 0.09, ray: 0.5 }); rime(X, x, 2600, { life: 130, li: 1.4 }); chips(X, x, -120, 38, 46, { fan: 1, s: 100, r: 120 }); roll(X, x, 620, 3); flakes(X, x, -400, 40, 500, 360); dustIce(X, x, -420, 60, 420, 420, 16); },
    encase(X, me, v, hold) { // 갇힌 몸을 앞에서 감싸는 투명한 얼음
      const x = v.x, at = v.y + 18; ice(X, 'block', x - v.facing * 26, 640, { at, thin: 1, life: hold + 2, gr: 0.07, wide: 1.18, whole: 1, br: 2, fx: false, gl: 1.2 }); ice(X, 'ridgeA', x + 30, 190, { at: at + 4, life: hold + 2, gr: 0.10, whole: 1, br: 2, fx: false }); snowflake(X, x, v.y - 230, 560, { L: 0, life: 26, gl: 1.3 }); X.glow(x, v.y - 230, 420, 1, { c: ICE, life: 14, pow: 1, pa: 0 }); fog(X, x, -40, 900, 210, { life: hold, den: 0.75, flow: 0.4 }); },
    shatter(X, me, v) { // 산산이 부서진다: 감싼 얼음과 뒤의 얼음산이 금대로 갈라져 날아간다
      const x = v.x, y = v.y - 230, L = X.list.filter((p) => p.k === 'ice' && p.w > 200 && !p.gone && p.age >= 0); X.list = X.list.filter((p) => !L.includes(p)); const key = (p) => Object.keys(IC).find((k) => IC[k] === p.P[0]); if (!few()) for (const p of L.sort((p, q) => Math.abs(q.x - x) - Math.abs(p.x - x)).slice(-6)) split(X, p, key(p), { force: Math.abs(p.x - x) < 200 ? 2.5 : 1.5 }); else chips(X, x, y, 40, 50, { s: 130, r: 160 });
      X.glow(x, y, 900, 1, { c: ICE, life: 20, pow: 1.3, pa: 0.3 }); X.glow(x, y, 1000, 3, { c: ICE, life: 44, pow: 0.9, L: 1 });
      for (let i = 0; i < 16; i++) { const a = i / 16 * PI * 2 + rand(-0.1, 0.1), h = rand(420, 820), u = rand(12, 26); ice(X, i % 3 ? 'spear' : 'spike', x + Math.cos(a) * h * 0.36, h, { free: 1, at: y + Math.sin(a) * h * 0.36, rot: a + PI / 2, wide: rand(1, 1.5), life: rand(32, 48) | 0, gr: 0.12, whole: 1, br: 0.5, gl: 1.3, vx: Math.cos(a) * u, vy: Math.sin(a) * u, drag: 0.92, L: i % 2 }); }
      snowflake(X, x, y, 1500, { life: 62, open: 9, gl: 1.3 }); snowflake(X, x, y, 760, { L: 0, life: 32, open: 6, spin: -0.04, v: 1 }); X.ringAt(x, -6, 1000, { c: RIM, flat: 0.24, th: 0.09, life: 30, ray: 0.5 }); chips(X, x, y, 56, 56, { s: 120, r: 90, g: 0.55 }); dustIce(X, x, y, 56, 160, 160, 34); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; fog(X, x + Math.cos(a) * 160, y + Math.sin(a) * 110, 760, 460, { vx: Math.cos(a) * 12, vy: Math.sin(a) * 7, drag: 0.93, life: 52, den: 0.6, L: i % 2 }); } roll(X, x, 640, 2); flakes(X, x, y, 44, 700, 420); X.add('blizz', x, -420, 3000, 1500, { c: ICE, life: 110, L: 0, fx: me.facing < 0, P: [0.18, 1.5, 0.35, 0.5], a: 0.8 }); },
  };
  G.iceKit = { ice, chips, flakes, fog, dustIce };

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
