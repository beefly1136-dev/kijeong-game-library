// 테크스토리 사냥 시제품 (제작 1단계): 톱니 초원 한 곳에서 사냥, 레벨 업, 전직, 직업 교체를 해 봐요.
// 좌표: 땅이 y=0 이고 위로 갈수록 작아져요. 한 칸이 도트 하나예요.
(() => {
  const cv = document.getElementById('c'), g = cv.getContext('2d'), HS = SHEETS.hero, MS = SHEETS.mon;
  const { rnd } = FX, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sgn = v => v < 0 ? -1 : 1, one = a => a[Math.random() * a.length | 0];
  const WORLD = 1800, FLOOR = 62, GRAV = 1150, MAXLV = 8, NEED = [0, 50, 90, 150, 220, 300, 380, 460, 1e9];
  const PLATS = [[250, -66, 192], [560, -112, 144], [820, -66, 240], [1180, -112, 144], [1420, -66, 192]];
  const INK = '#1b1220', JC = { hunter: '#ff8a6a', mech: '#ffb734', arch: '#4fdcff' }, JN = { hunter: '헌터', mech: '메카닉', arch: '아키텍트' }, WEAPON = { hunter: 'sword', mech: 'hammer', arch: 'gun' }, PAL = { hunter: 'slash', mech: 'hot', arch: 'cyan' };
  const img = {}; let vw = 640, vh = 360, S = 2, ready = false, now = 0, touch = matchMedia('(pointer:coarse)').matches;

  // ───── 그림 도구 ─────
  const tmp = document.createElement('canvas'); tmp.width = HS.w; tmp.height = HS.h; const tg = tmp.getContext('2d');
  function sprite(sheet, i, x, y, f, tint) {   // 발끝이 (x,y)에 오게 그려요
    const D = sheet === 'hero' ? HS : MS, sx = i % D.cols * D.w, sy = (i / D.cols | 0) * D.h; x = Math.round(x); y = Math.round(y); let src = img[sheet], ox = sx, oy = sy;
    if (tint) { tg.globalCompositeOperation = 'copy'; tg.drawImage(src, sx, sy, D.w, D.h, 0, 0, D.w, D.h); tg.globalCompositeOperation = 'source-in'; tg.fillStyle = tint; tg.fillRect(0, 0, D.w, D.h); src = tmp; ox = oy = 0; }
    g.save(); g.translate(x, y); g.scale(f, 1); g.drawImage(src, ox, oy, D.w, D.h, -D.ox, -D.oy, D.w, D.h); g.restore();
  }
  const box = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  function text(s, x, y, o = {}) {
    const z = o.z || 12; g.font = `${o.b ? 700 : 400} ${z}px Galmuri11, sans-serif`; g.textBaseline = 'top'; g.textAlign = 'left'; const w = Math.round(g.measureText(s).width); x = Math.round(x - (o.a === 'c' ? w / 2 : o.a === 'r' ? w : 0)); y = Math.round(y);
    if (o.o !== 0) { g.fillStyle = o.o || INK; const d = z / 12; for (const [a, b] of [[-d, 0], [d, 0], [0, -d], [0, d]]) g.fillText(s, x + a, y + b); } g.fillStyle = o.c || '#fff'; g.fillText(s, x, y); return w;
  }
  function panel(x, y, w, h, c1 = '#2a2140', c2 = '#6d5aa0') { x = Math.round(x); y = Math.round(y); box(x + 1, y, w - 2, h, INK); box(x, y + 1, w, h - 2, INK); box(x + 2, y + 2, w - 4, h - 4, c2); box(x + 3, y + 3, w - 6, h - 6, c1); box(x + 3, y + 3, w - 6, 1, '#ffffff22'); }
  // 아이콘: 선, 원, 네모로 16×16 도트를 찍고 어두운 테두리를 둘러요
  const icons = {}, ICON = {
    sword: d => { d.l(4, 12, 13, 3, 2, '#cfe6f5'); d.l(5, 12, 13, 4, 1, '#7fa6c8'); d.l(3, 9, 7, 13, 1, '#ffd23e'); d.l(2, 14, 4, 12, 1, '#a8622a'); },
    dash: d => { d.l(3, 13, 13, 3, 2, '#fff'); d.l(1, 11, 9, 3, 1, '#8fd8ff'); d.l(6, 15, 14, 7, 1, '#4a90e8'); d.l(1, 7, 5, 3, 1, '#4a90e8'); },
    hammer: d => { d.l(3, 14, 9, 7, 2, '#b9c6d6'); d.l(5, 2, 13, 10, 5, '#e2a23c'); d.l(5, 2, 13, 10, 2, '#ffe08a'); d.b(4, 1, 4, 5, '#c96f42'); d.b(12, 9, 4, 5, '#c96f42'); },
    gun: d => { d.b(2, 5, 9, 4, '#dfe6ee'); d.b(11, 5, 4, 4, '#22c0f0'); d.b(14, 5, 1, 4, '#fff'); d.l(3, 9, 2, 13, 3, '#474a68'); d.b(4, 6, 3, 1, '#22c0f0'); },
    slam: d => { d.b(4, 1, 9, 6, '#e2a23c'); d.b(4, 1, 9, 2, '#ffe08a'); d.b(2, 1, 2, 6, '#c96f42'); d.b(13, 1, 2, 6, '#c96f42'); d.b(7, 7, 2, 4, '#b9c6d6'); d.l(1, 14, 5, 11, 1, '#ff9420'); d.l(14, 14, 10, 11, 1, '#ff9420'); d.b(3, 14, 10, 1, '#ffd23e'); },
    whirl: d => { for (let a = 0; a < 5.2; a += .12) d.b(8 + Math.cos(a) * 6, 8 + Math.sin(a) * 6, 2, 2, a > 3.6 ? '#fff6b0' : a > 1.8 ? '#ffb734' : '#e2481c'); d.c(8, 8, 2.4, '#ffe08a'); },
    ultM: d => { d.c(8, 8, 7, '#e2a23c'); for (let i = 0; i < 8; i++) d.b(7.5 + Math.cos(i * .785) * 7, 7.5 + Math.sin(i * .785) * 7, 2, 2, '#ffe08a'); d.c(8, 8, 4, '#e2481c'); d.c(8, 8, 2.3, '#fff6b0'); },
    wall: d => { for (let y = 0; y < 4; y++) for (let x = 0; x < 3; x++) d.b(1 + x * 5 - (y % 2) * 2, 1 + y * 4, 4, 3, (x + y) % 2 ? '#22c0f0' : '#6ff4ff'); },
    turret: d => { d.b(3, 4, 7, 5, '#dfe6ee'); d.b(10, 5, 5, 3, '#22c0f0'); d.b(4, 5, 2, 2, '#22c0f0'); d.l(6, 9, 2, 14, 1, '#a9b2c6'); d.l(7, 9, 11, 14, 1, '#a9b2c6'); },
    ultA: d => { d.b(2, 1, 3, 14, '#6ff4ff'); d.b(11, 1, 3, 14, '#6ff4ff'); d.l(4, 2, 11, 8, 1, '#22c0f0'); d.l(11, 8, 4, 14, 1, '#22c0f0'); d.b(1, 1, 14, 2, '#fff'); },
    swap: d => { d.l(2, 5, 12, 5, 2, '#a8f060'); d.l(9, 1, 13, 5, 2, '#a8f060'); d.l(3, 10, 13, 10, 2, '#ffd23e'); d.l(2, 10, 6, 14, 2, '#ffd23e'); },
    jump: d => { d.l(8, 2, 3, 7, 2, '#fff'); d.l(8, 2, 12, 7, 2, '#fff'); d.b(7, 4, 3, 10, '#fff'); },
    heart: d => { d.c(5, 6, 3.6, '#ff5a5a'); d.c(11, 6, 3.6, '#ff5a5a'); for (let i = 0; i < 7; i++) d.b(2 + i, 7 + i, 13 - i * 2, 1, '#ff5a5a'); d.b(4, 4, 2, 2, '#fff'); },
    boot: d => { d.b(4, 2, 5, 9, '#bd7f48'); d.b(4, 9, 10, 4, '#8f5532'); d.b(4, 13, 10, 1, '#ffd23e'); d.b(1, 5, 2, 1, '#fff'); d.b(0, 8, 3, 1, '#fff'); },
    crit: d => { for (let i = 0; i < 4; i++) { const a = i * 1.571; d.l(8, 8, 8 + Math.cos(a) * 7, 8 + Math.sin(a) * 7, 2, '#ffd23e'); d.l(8, 8, 8 + Math.cos(a + .785) * 4, 8 + Math.sin(a + .785) * 4, 2, '#ff9420'); } d.c(8, 8, 2.4, '#fff'); },
  };
  function icon(n, x, y, al = 1) {
    if (!icons[n]) {
      const c = document.createElement('canvas'), q = c.getContext('2d'); c.width = c.height = 20; const b = (x, y, w, h, k) => { q.fillStyle = k; q.fillRect(Math.round(x) + 2, Math.round(y) + 2, w, h); };
      ICON[n]({ b, l: (x0, y0, x1, y1, t, k) => { const m = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)); for (let i = 0; i <= m; i++) b(x0 + (x1 - x0) * i / m, y0 + (y1 - y0) * i / m, t, t, k); }, c: (cx, cy, r, k) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (Math.hypot(x + .5 - cx, y + .5 - cy) < r) b(x, y, 1, 1, k); } });
      const o = document.createElement('canvas'), p = o.getContext('2d'); o.width = o.height = 20; for (const [a, d] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) p.drawImage(c, a, d); p.globalCompositeOperation = 'source-in'; p.fillStyle = INK; p.fillRect(0, 0, 20, 20); p.globalCompositeOperation = 'source-over'; p.drawImage(c, 0, 0); icons[n] = o;
    }
    g.globalAlpha = al; g.drawImage(icons[n], Math.round(x) - 10, Math.round(y) - 10); g.globalAlpha = 1;
  }

  // ───── 게임 상태 ─────
  const SK = {   // 직업별 기술: 여는 레벨, 다시 쓰기까지 걸리는 시간
    hunter: [{ id: 'dash', ic: 'dash', lv: 1, cd: 2.6 }],
    mech: [{ id: 'slam', ic: 'slam', lv: 3, cd: 3.6 }, { id: 'whirl', ic: 'whirl', lv: 5, cd: 6.5 }, { id: 'ultM', ic: 'ultM', lv: 6, cd: 22 }],
    arch: [{ id: 'wall', ic: 'wall', lv: 4, cd: 5.5 }, { id: 'turret', ic: 'turret', lv: 5, cd: 5 }, { id: 'ultA', ic: 'ultA', lv: 6, cd: 22 }],
  };
  const KIND = { snail: { hp: 44, sp: 24, dmg: 9, xp: 10, w: 20, h: 40, weak: 'mech' }, mush: { hp: 24, sp: 46, dmg: 7, xp: 8, w: 16, h: 50, weak: 'arch' }, boar: { hp: 78, sp: 34, dmg: 16, xp: 18, w: 30, h: 38, weak: 'arch' } };
  const CARDS = [
    { ic: 'sword', t: '공격력이 세져요', d: '피해 +15%', on: b => b.atk += .15 }, { ic: 'heart', t: '체력이 늘어요', d: '최대 체력 +30', on: b => { b.hp += 30; p.hp += 30; } }, { ic: 'crit', t: '치명타가 잦아져요', d: '치명타 +12%', on: b => b.crit += .12 }, { ic: 'boot', t: '발이 빨라져요', d: '이동 속도 +12%', max: 3, on: b => b.sp += .12 },
    { ic: 'slam', j: 'mech', t: '망치 충격파가 넓어져요', d: '강타 범위 +35%', max: 3, on: b => b.slam += .35 }, { ic: 'whirl', j: 'mech', lv: 5, t: '더 오래 회전해요', d: '회전 시간 +0.4초', max: 2, on: b => b.whirl += .4 },
    { ic: 'turret', j: 'arch', lv: 5, t: '포탑을 하나 더 세워요', d: '포탑 최대 수 +1', max: 2, on: b => b.tur++ }, { ic: 'wall', j: 'arch', t: '방벽이 오래 버텨요', d: '방벽 시간 +3초', max: 2, on: b => b.wall += 3 },
  ];
  let mode = 'title', p, B, mobs, shots, walls, turs, orbs, nums, wave, combo, comboT, best, kills, stop = 0, shake = 0, slow = 0, camx = 0, dark = 0, flash = 0, queue = [], scene = null, menu = null, ended = false, hint = {}, sel = 0;
  const other = () => p.jobs.length > 1 ? p.jobs.find(j => j !== p.job) : null, maxhp = () => 80 + p.lv * 12 + B.hp, skills = () => SK[p.job], skOpen = s => p.lv >= s.lv;
  function reset(all) {
    B = { atk: 1, hp: 0, crit: .08, sp: 1, slam: 1, whirl: 0, tur: 1, wall: 0, got: {} }; p = { x: 160, y: 0, vx: 0, vy: 0, f: 1, job: 'hunter', jobs: ['hunter'], lv: 1, xp: 0, hp: 1, act: null, inv: 0, cd: {}, swapCd: 0, fresh: 0, air: false, t: 0, chain: 0, hurt: 0 };
    if (all) { p.lv = 6; p.jobs = ['mech', 'arch']; p.job = 'mech'; }
    p.hp = maxhp(); mobs = []; shots = []; walls = []; turs = []; orbs = []; nums = []; wave = { n: 0, t: .6 }; combo = comboT = best = kills = 0; queue = []; scene = menu = null; ended = false; hint = {}; dark = flash = slow = stop = 0; FX.clear(); camx = 0; mode = 'play';
  }

  // ───── 피해와 보상 ─────
  function num(x, y, v, o = {}) { let k = 0; for (const n of nums) if (n.t < .3 && Math.abs(n.x - x) < 34) k++; nums.push({ x: x + rnd(-6, 6), y: y - (k % 6) * 13, v, t: 0, vx: rnd(-14, 14), ...o }); }
  function hurtMob(m, mul, o = {}) {
    if (m.dead || m.born > 0) return false; const job = o.job || p.job, weak = m.k.weak === job; let d = (10 + p.lv * 2.2) * B.atk * mul * (weak ? 1.6 : 1), crit = Math.random() < B.crit;
    if (m.kind === 'snail' && job !== 'mech') d *= .6; if (m.stun > 0) d *= 1.4; if (p.fresh > 0 && !o.dot) d *= 1.3; if (crit) d *= 1.8; d = Math.max(1, Math.round(d * rnd(.92, 1.08)));
    m.hp -= d; m.white = .09; m.hurt = .22; m.bar = 2; const dir = o.dir || sgn(m.x - p.x); m.vx = dir * (o.kb ?? 90) * (m.kind === 'boar' ? .5 : 1); if (o.up && !m.air) { m.vy = -o.up; m.air = true; } if (m.st === 'warn' && (o.heavy || weak)) { m.st = 'walk'; m.cool = 2; }
    const hx = m.x - dir * m.k.w * .3, hy = m.y - m.k.h * .5; num(m.x, m.y - m.k.h - 6, d, { c: crit ? '#ffe066' : weak ? JC[job] : '#fff', big: crit, pop: weak });
    // 약점을 맞히면 이펙트가 달라져요: 망치는 껍데기가 깨지고, 설계도는 상자에 갇혀요
    if (weak && job === 'mech') { FX.add('star', { x: hx, y: hy, r: 25, n: 7, pal: 'hot', life: .22 }); FX.many(5, 'shard', () => ({ x: hx, y: hy, vx: rnd(-120, 120), vy: rnd(-190, -40), g: 520, r: rnd(2, 5), spin: rnd(-14, 14), rot: rnd(0, 6), pal: 'green', life: rnd(.4, .7) })); FX.sparks(hx, hy, 9, 'hot', 230); }
    else if (weak && job === 'arch') { FX.add('wire', { x: m.x - 17, y: m.y - m.k.h - 1, w: 30, h: m.k.h, life: .42 }); FX.add('star', { x: hx, y: hy, r: 18, n: 4, pal: 'cyan', life: .2 }); FX.sparks(hx, hy, 7, 'cyan', 190); }
    else { FX.add('star', { x: hx, y: hy, r: o.heavy ? 20 : 14, n: 6, pal: PAL[job], life: .18 }); FX.sparks(hx, hy, 5, PAL[job], 170); }
    combo++; comboT = 3.2; best = Math.max(best, combo); stop = Math.max(stop, o.heavy ? .075 : o.dot ? 0 : .03); if (o.heavy) shake = Math.max(shake, 4); else if (!o.dot) shake = Math.max(shake, 1.5); SND.play(weak && job === 'mech' ? 'clang' : 'hit');
    if (m.hp <= 0) killMob(m, dir); return true;
  }
  function killMob(m, dir) {
    m.dead = .5; m.vy = -210; m.vx = dir * 130; m.air = true; kills++; const y = m.y - m.k.h / 2; SND.play('dead'); FX.steam(m.x, y, 8, 60, 11); FX.add('ring', { x: m.x, y, r0: 4, r: m.gold ? 44 : 24, th: 5, pal: m.gold ? 'gold' : 'steam', life: .25 });
    FX.many(m.gold ? 9 : 3, 'gear', () => ({ x: m.x, y, vx: rnd(-130, 130), vy: rnd(-260, -120), g: 700, r: rnd(3, 5.5), rot: 0, spin: rnd(-12, 12), pal: 'gold', floor: -3, life: .9 }));
    const xp = m.k.xp * (1 + Math.min(combo, 50) * .02) * (m.gold ? 2 : 1), n = m.gold ? 10 : 4; for (let i = 0; i < n; i++) orbs.push({ x: m.x, y, vx: rnd(-110, 110), vy: rnd(-200, -60), t: rnd(-.15, 0), xp: xp / n });
    if (Math.random() < .12) orbs.push({ x: m.x, y, vx: rnd(-60, 60), vy: -160, t: -.4, hp: 14 }); if (m.gold) queue.push({ type: 'card', gold: true, wait: .9 });
  }
  function area(x0, x1, y0, y1, mul, o) { let n = 0; if (x0 > x1) [x0, x1] = [x1, x0]; for (const m of mobs) if (m.x + m.k.w * .5 > x0 && m.x - m.k.w * .5 < x1 && m.y > y0 && m.y - m.k.h < y1 && hurtMob(m, mul, o)) n++; return n; }
  function gainXp(v) {
    if (p.lv >= MAXLV) return; p.xp += v; while (p.xp >= NEED[p.lv] && p.lv < MAXLV) {
      p.xp -= NEED[p.lv]; p.lv++; p.hp = maxhp(); SND.play('level'); FX.add('beam', { x: p.x, y: p.y, r: 30, pal: 'gold', life: .9, front: false, follow: p }); FX.add('ring', { x: p.x, y: p.y - 2, r0: 10, r: 90, th: 12, sy: .25, pal: 'gold', life: .55 }); FX.many(16, 'spark', () => ({ x: p.x + rnd(-24, 24), y: p.y, vx: 0, vy: rnd(-220, -80), g: -40, len: 7, pal: 'gold', life: rnd(.4, .9) })); num(p.x, p.y - 78, 'LEVEL UP', { c: '#ffe066', big: true, up: true });
      area(p.x - 90, p.x + 90, p.y - 80, p.y + 10, .8, { kb: 220, dot: true }); if (p.lv === 3) queue.push({ type: 'job', job: 'mech', wait: 1 }); if (p.lv === 4) queue.push({ type: 'job', job: 'arch', wait: 1 }); queue.push({ type: 'card', wait: p.lv === 3 || p.lv === 4 ? .5 : 1 }); if (p.lv === 7) queue.push({ type: 'end', wait: .6 });
    }
  }
  function hurtMe(d, dir) { if (p.inv > 0 || scene || p.dead || (p.act && p.act.safe)) return; p.hp -= d; p.inv = 1.1; p.hurt = .25; p.act = null; p.vx = dir * 150; p.vy = -150; p.air = true; shake = 5; SND.play('hurt'); FX.add('star', { x: p.x, y: p.y - 28, r: 18, n: 5, pal: 'red', life: .2 }); num(p.x, p.y - 66, d, { c: '#ff6a6a' }); if (p.hp <= 0) { p.hp = 0; p.dead = 1.5; FX.steam(p.x, p.y - 20, 14, 70, 13); } }

  // ───── 주인공 동작 ─────
  const reach = { hunter: [40, 16, 1], mech: [52, 23, 1.55] };
  function attack() {
    const j = p.job, n = p.chain++ % 2, A = n ? 'atk2' : 'atk1'; SND.play(j === 'mech' ? 'heavy' : j === 'arch' ? 'shoot' : 'swing');
    if (j === 'arch') { p.act = { a: A, ft: [.05, .06, .08, .06], ev: { 1: () => { const x = p.x + p.f * 32, y = p.y - 29; shots.push({ x, y, vx: p.f * 430, t: 0, life: .75, mul: .8, r: n ? 9 : 7 }); FX.add('star', { x: x + p.f * 3, y, r: 13, n: 4, pal: 'cyan', life: .14 }); FX.add('ring', { x, y, r0: 2, r: 14, th: 4, pal: 'cyan', life: .2 }); p.vx -= p.f * 40; } } }; return; }
    const [r, th, mul] = reach[j], m = j === 'mech', [a0, a1] = n ? [160, 2] : [-58, 122];
    p.act = { a: A, ft: m ? [.11, .05, .1, .1] : [.05, .04, .07, .07], ev: { 1: () => {
      FX.add('smear', { x: p.x + p.f * 4, y: p.y - 30, r, th, a0, a1, f: p.f, pal: m ? 'hot' : 'slash', life: m ? .3 : .22, follow: p, ox: p.f * 4, oy: -30 }); if (m) { FX.add('smear', { x: p.x, y: p.y - 30, r: r + 6, th: 5, a0: a0 + (n ? 10 : -10), a1, f: p.f, pal: 'steam', life: .36, front: false }); FX.steam(p.x - p.f * 12, p.y - 44, 3, 40, 7); }
      p.vx += p.f * (m ? 110 : 90); const hit = area(p.x - p.f * 14, p.x + p.f * (r + 6), p.y - 72, p.y + 6, mul, { heavy: m, kb: m ? 170 : 90, up: m && n ? 190 : 0 });
      if (m && !n && !p.air) { FX.add('crack', { x: p.x + p.f * 42, y: p.y, r: 20, pal: 'hot', life: .4, front: false }); FX.sparks(p.x + p.f * 42, p.y - 2, 6, 'hot', 190, -1.57, 2.4); FX.steam(p.x + p.f * 42, p.y - 4, 3, 40, 8); if (!hit) shake = Math.max(shake, 2); } } } };
  }
  const cast = {
    dash() { SND.play('swing'); const d = p.f, hit = new Set(); p.act = { a: 'dash', ft: [.24], safe: true, move: () => { p.vx = d * 470; p.vy = 0; for (const m of mobs) if (!hit.has(m) && Math.abs(m.x - p.x) < 32 && Math.abs(m.y - p.y) < 44) { hit.add(m); hurtMob(m, 1.5, { kb: 40, up: 130, dir: d }); } if (Math.random() < .7) FX.steam(p.x - d * 12, p.y - 6, 1, 20, 6); }, end: () => { p.vx = d * 120; } }; const x = p.x; for (let i = 0; i < 4; i++) FX.add('smear', { x: x + d * (24 + i * 26), y: p.y - 24, r: 38 - i, th: 19, sy: .66, a0: i % 2 ? 175 : 0, a1: i % 2 ? 5 : 175, f: d, pal: 'slash', life: .26, delay: i * .045 }); FX.add('ring', { x, y: p.y - 20, r0: 6, r: 26, th: 6, pal: 'slash', life: .25 }); },
    slam() {
      SND.play('heavy'); if (p.air) p.vy = Math.min(p.vy, -120); FX.add('orbit', { x: p.x, y: p.y - 34, n: 5, r: 44, s: 6, spin: 9, inn: true, pal: 'gold', life: .26, follow: p, oy: -34 });
      p.act = { a: 'slam', ft: [.1, .15, .05, .14, .1], safe: true, ev: { 2: () => { p.vy = 700; const x = p.x + p.f * 40, R = 92 * B.slam, y = groundAt(p.x, p.y); p.y = y; SND.play('boom'); SND.play('steam'); shake = 9; stop = .06; FX.add('smear', { x: p.x + p.f * 2, y: y - 30, r: 60, th: 30, a0: -50, a1: 120, f: p.f, pal: 'hot', life: .34 }); FX.add('star', { x, y: y - 6, r: 40, n: 9, pal: 'hot', life: .26 }); FX.add('ring', { x, y, r0: 12, r: R + 14, th: 20, sy: .24, pal: 'hot', life: .5 }); FX.add('ring', { x, y, r0: 4, r: R * .7, th: 10, sy: .24, pal: 'steam', life: .6, delay: .06 }); FX.add('crack', { x, y, r: R, pal: 'hot', life: 1, front: false }); FX.sparks(x, y - 4, 22, 'hot', 330, -1.57, 2.6);
        for (let i = 0; i < 6; i++) { const s = i % 2 ? -1 : 1, q = (i >> 1) + 1; FX.add('pillar', { x: x + s * q * R / 3.3, y, h: 84 - q * 15, r: 9 - q, pal: q > 2 ? 'steam' : 'hot', life: .5, delay: q * .06 }); } FX.many(5, 'gear', () => ({ x, y: y - 6, vx: rnd(-180, 180), vy: rnd(-330, -160), g: 800, r: rnd(3, 6), rot: 0, spin: rnd(-14, 14), pal: 'gold', floor: y - 3, life: .9 })); area(x - R, x + R, y - 74, y + 8, 2.4, { heavy: true, kb: 210, up: 260 }); } } };
    },
    whirl() {
      const L = .95 + B.whirl; let tk = 0; p.act = { a: 'whirl', ft: [L], safe: true, slow: .95, move: (dt, t) => { if ((tk -= dt) > 0) return; tk = .12; SND.play('swing'); const k = Math.round(t / .12), d = k % 2 ? 1 : -1; FX.add('smear', { x: p.x, y: p.y - 24, r: 60, th: 26, sy: .36, a0: d > 0 ? -90 : 90, a1: d > 0 ? 200 : -200, f: 1, pal: k % 3 ? 'hot' : 'gold', life: .28, follow: p, oy: -24, half: 1 }); FX.add('smear', { x: p.x, y: p.y - 24, r: 60, th: 26, sy: .36, a0: d > 0 ? -90 : 90, a1: d > 0 ? 200 : -200, f: 1, pal: 'hot', life: .28, follow: p, oy: -24, half: -1, front: false }); FX.add('smear', { x: p.x, y: p.y - 24, r: 66, th: 9, sy: .36, a0: d > 0 ? 80 : -80, a1: d > 0 ? 330 : -330, f: 1, pal: 'steam', life: .34, follow: p, oy: -24, front: false }); FX.steam(p.x + rnd(-40, 40), p.y - 8, 2, 50, 9); FX.sparks(p.x + d * 48, p.y - 24, 3, 'hot', 220); area(p.x - 64, p.x + 64, p.y - 66, p.y + 6, .75, { kb: 60, up: 60 }); shake = Math.max(shake, 2); } };
    },
    ultM() {
      SND.play('charge'); dark = 1.9; const f = p.f, x = clamp(p.x + f * 105, 60, WORLD - 60); FX.add('beam', { x: p.x, y: p.y, r: 24, pal: 'hot', life: .75, front: false }); FX.add('orbit', { x: p.x, y: p.y - 34, n: 8, r: 74, s: 9, spin: 7, inn: true, pal: 'gold', life: .55 }); FX.many(24, 'spark', i => ({ x: p.x + rnd(-60, 60), y: p.y + rnd(-10, 0), vx: 0, vy: rnd(-260, -90), g: -60, len: 9, pal: 'hot', life: rnd(.4, .8), delay: i * .02 })); FX.add('hammer', { x, y: 0, life: 1.5, delay: .42 }); FX.add('grid', { x, y: 0, r: 0, life: .1 });
      p.act = { a: 'pose', ft: [1.35], safe: true, still: true, at: [[.96, () => { const R = 270; SND.play('boom'); SND.play('clang'); SND.play('steam'); shake = 17; stop = .1; flash = .12; FX.add('star', { x, y: -8, r: 96, n: 13, pal: 'hot', life: .34 }); FX.add('ring', { x, y: 0, r0: 40, r: R, th: 40, sy: .22, pal: 'hot', life: .7 }); FX.add('ring', { x, y: 0, r0: 20, r: R * .75, th: 22, sy: .22, pal: 'gold', life: .8, delay: .1 }); FX.add('ring', { x, y: -30, r0: 30, r: 150, th: 16, pal: 'steam', life: .45 }); FX.add('crack', { x, y: 0, r: R, pal: 'hot', life: 1.6, front: false }); FX.sparks(x, -6, 46, 'hot', 520, -1.57, 2.8); for (let i = 1; i < 8; i++) for (const s of [-1, 1]) FX.add('pillar', { x: x + s * (58 + i * 28), y: 0, h: 150 - i * 11, r: 13 - i * .8, pal: i % 2 ? 'hot' : 'steam', life: .7, delay: i * .055 }); FX.many(16, 'gear', () => ({ x: x + rnd(-50, 50), y: -20, vx: rnd(-330, 330), vy: rnd(-520, -200), g: 850, r: rnd(4, 10), rot: 0, spin: rnd(-14, 14), pal: 'gold', floor: -4, life: 1.3 })); FX.steam(x, -10, 20, 150, 20); area(x - R, x + R, -300, 10, 7, { heavy: true, kb: 260, up: 330 }); }]] };
    },
    wall() {
      p.act = { a: 'slam', ft: [.06, .08, .05, .1, .06], ev: { 2: () => { const y = groundAt(p.x, p.y), x = p.x + p.f * 44; walls.push({ x, y, t: 0, life: 6 + B.wall, tk: 0, hit: 0 }); if (walls.length > 2) walls.shift(); SND.play('build'); shake = 3; FX.add('grid', { x, y, r: 74, life: .7, front: false }); FX.add('wire', { x: x - 13, y: y - 68, w: 26, h: 68, d: 7, life: .5 }); FX.sparks(x, y - 30, 14, 'cyan', 230); FX.add('ring', { x, y, r0: 8, r: 70, th: 12, sy: .24, pal: 'cyan', life: .4 }); area(x - 34, x + 34, y - 76, y + 6, 1.5, { kb: 260, up: 150, heavy: true }); } } };
    },
    turret() {
      p.act = { a: 'slam', ft: [.06, .08, .05, .1, .06], ev: { 2: () => { const y = groundAt(p.x, p.y), x = p.x + p.f * 26; turs.push({ x, y, t: 0, life: 14, cd: .5, f: p.f, kick: 0 }); while (turs.length > B.tur) { const o = turs.shift(); FX.steam(o.x, o.y - 14, 5); } SND.play('build'); FX.add('grid', { x, y, r: 46, life: .6, front: false }); FX.add('wire', { x: x - 13, y: y - 32, w: 24, h: 32, life: .5 }); FX.sparks(x, y - 16, 10, 'cyan', 200); } } };
    },
    ultA() {
      SND.play('charge'); dark = 2.3; const cx = camx + vw / 2; FX.add('beam', { x: p.x, y: p.y, r: 24, pal: 'cyan', life: .8, front: false }); FX.add('grid', { x: cx, y: 6, r: vw * .56, life: 2, front: false });
      for (let i = 0; i < 6; i++) { const w = rnd(38, 60), h = rnd(80, 170); FX.add('wire', { x: cx - vw * .46 + i * vw * .155, y: -h, w, h, d: 14, life: 1.7, delay: i * .06, front: false }); } const near = mobs.filter(m => !m.dead && Math.abs(m.x - cx) < vw / 2 + 20).map(m => m.x); const xs = []; for (let i = 0; i < 7; i++) xs.push(i < near.length ? near[i] : cx + (i - 3) * vw * .13);
      p.act = { a: 'pose', ft: [1.9], safe: true, still: true, at: xs.map((x, i) => [.55 + i * .13, () => { FX.add('girder', { x, y: 0, life: .64 }); }]).concat(xs.map((x, i) => [.87 + i * .13, () => { SND.play('boom'); shake = 9; stop = .025; FX.add('star', { x, y: -6, r: 46, n: 8, pal: 'cyan', life: .26 }); FX.add('ring', { x, y: 0, r0: 10, r: 96, th: 18, sy: .24, pal: 'cyan', life: .45 }); FX.add('pillar', { x: x - 26, y: 0, h: 70, r: 8, pal: 'cyan', life: .45 }); FX.add('pillar', { x: x + 26, y: 0, h: 70, r: 8, pal: 'cyan', life: .45 }); FX.sparks(x, -6, 14, 'cyan', 380, -1.57, 2.6); FX.many(5, 'shard', () => ({ x, y: -30, vx: rnd(-220, 220), vy: rnd(-320, -60), g: 600, r: rnd(3, 7), spin: rnd(-12, 12), rot: 0, pal: 'cyan', life: .7 })); area(x - 74, x + 74, -240, 10, 2.1, { heavy: true, kb: 50, up: 170 }); }])) };
      p.act.at.sort((a, b) => a[0] - b[0]);
    },
  };
  function skill(i) { const s = skills()[i]; if (!s || !skOpen(s) || p.cd[s.id] > 0) { if (s) SND.play('no'); return false; } p.cd[s.id] = s.cd; cast[s.id](); return true; }
  function swap() {
    const o = other(); if (!o || p.swapCd > 0) return false; p.job = o; p.swapCd = .7; p.act = null; p.fresh = 3; p.chain = 0; hint.swap = true; SND.play('swap'); const c = PAL[o], y = p.y - 28; FX.add('beam', { x: p.x, y: p.y, r: 17, pal: c, life: .32, front: false, follow: p }); FX.add('ring', { x: p.x, y, r0: 6, r: 56, th: 12, pal: c, life: .3 });
    if (o === 'mech') { FX.add('smear', { x: p.x, y, r: 54, th: 22, sy: .5, a0: -90, a1: 250, f: p.f, pal: 'hot', life: .32, follow: p, oy: -26 }); FX.steam(p.x, y, 8, 80, 10); SND.play('heavy'); } else { FX.add('wire', { x: p.x - 22, y: p.y - 60, w: 42, h: 60, d: 9, life: .42 }); FX.sparks(p.x, y, 12, 'cyan', 260); }
    area(p.x - 58, p.x + 58, p.y - 74, p.y + 8, .9, { kb: 200 }); return true;
  }
  const groundAt = (x, y) => { let r = 0; for (const [a, b, w] of PLATS) if (x > a - 4 && x < a + w + 4 && b >= y - 2 && b < r) r = b; return r; };
  function body(o, dt, w = 8) { o.vy += GRAV * dt; const y0 = o.y; o.x = clamp(o.x + o.vx * dt, 24, WORLD - 24); o.y += o.vy * dt; o.air = true; if (o.vy >= 0) { for (const [a, b, l] of PLATS) if (!(o.drop > 0) && y0 <= b + 1 && o.y >= b && o.x > a - w && o.x < a + l + w) { o.y = b; o.vy = 0; o.air = false; break; } if (o.y >= 0) { o.y = 0; o.vy = 0; o.air = false; } } if (o.drop > 0) o.drop -= dt; }

  // ───── 입력 ─────
  const key = {}, want = { atk: 0, jump: 0, s0: 0, s1: 0, s2: 0, swap: 0 }, MAP = { ArrowLeft: 'l', ArrowRight: 'r', ArrowDown: 'd', ArrowUp: 'jump', Space: 'jump', KeyZ: 'atk', KeyX: 's0', KeyC: 's1', KeyV: 's2', KeyA: 'swap' };
  const press = k => { key[k] = true; if (k in want) want[k] = .16; };
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; touch = false; SND.start(); if (MAP[e.code] || e.code === 'Enter') e.preventDefault(); if (e.repeat) return; if (e.code === 'KeyM') { SND.toggle(); return; }
    const m = menuNow(); if (m) { const n = m.items.length; if (e.code === 'ArrowLeft' || e.code === 'ArrowUp') sel = (sel + n - 1) % n; else if (e.code === 'ArrowRight' || e.code === 'ArrowDown') sel = (sel + 1) % n; else if (/^Digit[1-9]$/.test(e.code) && +e.code[5] <= n) choose(+e.code[5] - 1); else if (e.code === 'Enter' || e.code === 'Space' || e.code === 'KeyZ') choose(sel); return; }
    if (MAP[e.code]) press(MAP[e.code]);
  });
  addEventListener('keyup', e => { if (MAP[e.code]) key[MAP[e.code]] = false; }); const letGo = () => { for (const k in key) key[k] = false; ptr.clear(); stick = null; };
  addEventListener('blur', letGo); document.addEventListener('visibilitychange', () => { SND.hush(document.hidden); if (document.hidden) letGo(); });
  const ptr = new Map(); let stick = null, btns = [];
  const pos = e => [e.clientX * devicePixelRatio / S, e.clientY * devicePixelRatio / S];
  cv.addEventListener('pointerdown', e => {
    e.preventDefault(); cv.focus(); try { cv.setPointerCapture(e.pointerId); } catch { } SND.start(); const [x, y] = pos(e); touch = e.pointerType !== 'mouse' || touch && e.pointerType === 'touch'; if (Math.hypot(x - (vw - 16), y - 16) < 15) { SND.toggle(); return; }
    const m = menuNow(); if (m) { const i = m.items.findIndex(r => r.r && x > r.r[0] && x < r.r[0] + r.r[2] && y > r.r[1] && y < r.r[1] + r.r[3]); if (i >= 0) { sel = i; choose(i); } return; }
    let hit = null, bd = 1e9; for (const b of btns) { const d = Math.hypot(b.x - x, b.y - y) - b.r; if (d < 7 && d < bd) { bd = d; hit = b; } } if (hit) { ptr.set(e.pointerId, hit.k); press(hit.k); } else if (touch && x < vw * .45) { stick = { id: e.pointerId, x, y, dx: 0 }; } else if (!touch) { ptr.set(e.pointerId, 'atk'); press('atk'); }
  });
  cv.addEventListener('pointermove', e => { const [x, y] = pos(e), m = menuNow(); if (m && e.pointerType === 'mouse') { const i = m.items.findIndex(r => r.r && x > r.r[0] && x < r.r[0] + r.r[2] && y > r.r[1] && y < r.r[1] + r.r[3]); if (i >= 0) sel = i; } if (stick && stick.id === e.pointerId) { stick.dx = clamp(x - stick.x, -22, 22); if (Math.abs(x - stick.x) > 30) stick.x = x - sgn(x - stick.x) * 30; key.l = stick.dx < -6; key.r = stick.dx > 6; key.d = y - stick.y > 20; } });
  const up = e => { const k = ptr.get(e.pointerId); if (k) { key[k] = false; ptr.delete(e.pointerId); } if (stick && stick.id === e.pointerId) { stick = null; key.l = key.r = key.d = false; } }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('contextmenu', e => e.preventDefault());

  // ───── 고르는 화면 ─────
  const titleMenu = { items: [{ t: '처음부터 사냥하기', on: () => reset(false) }, { t: '기술 모두 열고 시작하기', on: () => reset(true) }] };
  const menuNow = () => mode === 'title' ? titleMenu : menu && menu.t > .25 ? menu : null;
  function choose(i) { const m = menuNow(), it = m && m.items[i]; if (!it) return; SND.play('pick'); menu = null; sel = 0; for (const k in want) want[k] = 0; it.on(); }
  function openCards(gold) {
    const pool = CARDS.filter(c => (!c.j || p.jobs.includes(c.j)) && p.lv >= (c.lv || 1) && (B.got[c.ic] || 0) < (c.max || 9)), mine = pool.filter(c => c.j), pickd = []; if (mine.length) pickd.push(one(mine)); while (pickd.length < 3) { const c = one(pool); if (!pickd.includes(c)) pickd.push(c); } pickd.sort(() => Math.random() - .5); sel = 1;
    menu = { type: 'card', gold, t: 0, items: pickd.map(c => ({ c, on: () => { B.got[c.ic] = (B.got[c.ic] || 0) + 1; c.on(B); FX.add('ring', { x: p.x, y: p.y - 28, r0: 50, r: 8, th: 8, pal: 'gold', life: .3 }); FX.many(12, 'spark', () => ({ x: p.x + rnd(-20, 20), y: p.y, vx: 0, vy: rnd(-200, -80), g: 0, len: 6, pal: 'gold', life: .5 })); } })) };
  }
  function openEnd() { ended = true; sel = 0; menu = { type: 'end', t: 0, items: [{ t: '계속 사냥하기', on: () => { } }, { t: '처음부터 다시', on: () => reset(false) }] }; SND.play('job'); }

  // ───── 몬스터 ─────
  function spawn(kind, x, gold) { const k = KIND[kind], hp = k.hp * (1 + (p.lv - 1) * .16) * (gold ? 1.6 : 1); mobs.push({ kind, k, x, y: 0, vx: 0, vy: 0, f: x > p.x ? -1 : 1, hp, max: hp, t: rnd(0, 5), born: .55, st: 'walk', cool: rnd(1, 2.5), stun: 0, white: 0, hurt: 0, bar: 0, gold, hop: 0 }); FX.add('orbit', { x, y: -22, n: 5, r: 26, s: 5, spin: 8, inn: true, pal: gold ? 'gold' : 'steam', life: .5 }); FX.add('ring', { x, y: 0, r0: 4, r: 34, th: 8, sy: .25, pal: gold ? 'gold' : 'steam', life: .5, delay: .3 }); FX.steam(x, -14, 5, 30, 10); }
  function nextWave() {
    wave.n++; const L = p.lv, C = L < 2 ? ['mush', 'mush', 'snail', 'mush', 'snail'] : L < 3 ? ['mush', 'mush', 'mush', 'snail', 'snail', 'mush'] : L < 4 ? ['snail', 'snail', 'snail', 'mush', 'mush', 'boar'] : one([['mush', 'mush', 'mush', 'mush', 'mush', 'boar', 'snail'], ['snail', 'snail', 'snail', 'snail', 'mush', 'mush', 'boar'], ['boar', 'boar', 'mush', 'mush', 'mush', 'snail', 'snail', 'mush']]);
    const side = p.x < 420 ? 1 : p.x > WORLD - 420 ? -1 : one([-1, 1]), gi = wave.n % 3 === 0 ? Math.random() * C.length | 0 : -1; C.forEach((k, i) => { const s = i % 4 === 3 ? -side : side; let x = p.x + s * (105 + i * 36 + rnd(-10, 10)); if (x < 40 || x > WORLD - 40) x = p.x - s * (105 + i * 34); spawn(k, clamp(x, 40, WORLD - 40), i === gi); });
  }
  function stepMob(m, dt) {
    m.t += dt; m.white -= dt; m.hurt -= dt; m.bar -= dt; if (m.born > 0) { m.born -= dt; return; } if (m.dead) { m.dead -= dt; m.x += m.vx * dt; m.vy += GRAV * .7 * dt; m.y += m.vy * dt; return; }
    const dx = p.x - m.x, ad = Math.abs(dx); if (m.stun > 0) { m.stun -= dt; m.vx *= .86; } else if (m.hurt > 0) m.vx *= .93;
    else if (m.kind === 'mush') { if (!m.air) { m.hop -= dt; m.vx *= .7; if (m.hop <= 0) { m.f = sgn(dx); m.vx = m.f * m.k.sp * rnd(1.2, 2); m.vy = -rnd(170, 250); m.hop = rnd(.35, .8); m.air = true; } } }
    else if (m.kind === 'snail') { m.f = sgn(dx); m.vx = ad > 14 ? m.f * m.k.sp : 0; }
    else { m.cool -= dt; if (m.st === 'walk') { m.f = sgn(dx); m.vx = ad > 70 ? m.f * m.k.sp : 0; if (m.cool <= 0 && ad < 230) { m.st = 'warn'; m.cool = .7; SND.play('warn'); } } else if (m.st === 'warn') { m.vx = 0; if (Math.random() < .3) FX.steam(m.x - m.f * 4, m.y - 46, 1, 30, 7); if (m.cool <= 0) { m.st = 'run'; m.cool = 1.05; FX.steam(m.x - m.f * 20, m.y - 8, 5, 60, 9); } } else { m.vx = m.f * 235; if (Math.random() < .5) FX.steam(m.x - m.f * 22, m.y - 5, 1, 20, 7); if (m.cool <= 0) { m.st = 'walk'; m.cool = rnd(1.6, 3); } } }
    for (const o of mobs) if (o !== m && !o.dead && o.born <= 0 && m.st !== 'run' && Math.abs(o.x - m.x) < 30 && Math.abs(o.y - m.y) < 30) m.x += (m.x < o.x || (m.x === o.x && m.t < o.t) ? -1 : 1) * 48 * dt;   // 겹치지 않게 서로 밀어요
    const x0 = m.x; body(m, dt);
    for (const w of walls) if (Math.abs(m.y - w.y) < 50 && (x0 - w.x) * (m.x - w.x) <= 0 || (Math.abs(m.x - w.x) < m.k.w * .5 + 8 && Math.abs(m.y - w.y) < 50)) {   // 방벽에 막혀요. 돌진하던 멧돼지는 부딪혀 멍해져요
      const s = sgn(x0 - w.x); m.x = w.x + s * (m.k.w * .5 + 9); if (m.st === 'run') { m.st = 'walk'; m.cool = 3; m.stun = 2.2; m.vx = s * 120; w.hit = .2; shake = 6; stop = .06; SND.play('clang'); FX.add('star', { x: w.x + s * 8, y: w.y - 24, r: 32, n: 8, pal: 'cyan', life: .24 }); FX.sparks(w.x + s * 8, w.y - 24, 14, 'cyan', 260); FX.add('ring', { x: w.x, y: w.y - 24, r0: 8, r: 46, th: 9, pal: 'cyan', life: .3 }); }
      if (w.tk <= 0) { w.touch = true; hurtMob(m, .55, { job: 'arch', kb: 70, dir: s, dot: true }); }
    }
    if (m.stun <= 0 && !m.dead && ad < m.k.w * .5 + 8 && Math.abs(p.y - 20 - (m.y - m.k.h / 2)) < m.k.h * .5 + 14 && (m.kind !== 'boar' || m.st === 'run')) hurtMe(m.k.dmg + p.lv, sgn(dx));
  }

  // ───── 한 걸음 ─────
  function step(dt) {
    now += dt; if (mode === 'title') { FX.step(dt); return; }
    if (menu) { menu.t += dt; FX.step(dt * .25); return; } if (scene) { stepScene(dt); FX.step(dt); return; }
    if (stop > 0) { stop -= dt; return; } dark = Math.max(0, dark - dt); flash = Math.max(0, flash - dt); shake = Math.max(0, shake - dt * 26);
    if (queue.length && !(p.act && p.act.still)) { const q = queue[0]; if ((q.wait -= dt) <= 0 && !p.air) { queue.shift(); if (q.type === 'card') openCards(q.gold); else if (q.type === 'job') startScene(q.job); else if (!ended) openEnd(); return; } }
    FX.step(dt); for (const k in want) want[k] = Math.max(0, want[k] - dt); for (const k in p.cd) p.cd[k] = Math.max(0, p.cd[k] - dt); p.swapCd -= dt; p.fresh -= dt; p.inv -= dt; p.hurt -= dt; p.t += dt; if ((comboT -= dt) <= 0) combo = 0;
    if (p.dead) { p.dead -= dt; if (p.dead <= 0) { p.dead = 0; p.hp = maxhp(); p.x = 100; p.y = 0; p.inv = 2; mobs = []; wave.t = 1; FX.add('beam', { x: p.x, y: 0, r: 22, pal: 'slash', life: .6, front: false }); } }
    else {
      const a = p.act, dir = (key.r ? 1 : 0) - (key.l ? 1 : 0), free = !a && p.hurt <= 0; if (a && !a.still && want.swap && other() && p.swapCd <= 0 && !a.safe) p.act = null;
      if (!p.act && p.hurt <= 0) { if (want.swap) { want.swap = 0; swap(); } for (let i = 0; i < 3; i++) if (want['s' + i]) { want['s' + i] = 0; if (dir) p.f = dir; if (skill(i)) { hint['s' + i + p.job] = true; break; } } if (!p.act && (want.atk || key.atk)) { want.atk = 0; if (dir) p.f = dir; attack(); hint.atk = true; } }
      if (want.jump && !p.air && !(p.act && p.act.still)) { want.jump = 0; if (key.d && p.y < 0) { p.drop = .22; p.air = true; } else { p.vy = -(key.d ? 0 : 430); p.air = true; SND.play('jump'); FX.steam(p.x, p.y - 2, 3, 30, 6); } } if (key.d && p.y < 0 && !p.air && want.jump) p.drop = .2; if (!key.jump && p.vy < -190 && p.air && !p.act) p.vy = -190;
      const sp = 158 * B.sp * (p.act ? (p.act.slow || (p.air ? .7 : .2)) : 1); if (p.hurt <= 0 && !(p.act && p.act.still)) { p.vx += (dir * sp - p.vx) * Math.min(1, dt * (p.act && !p.act.slow ? 9 : 16)); if (free && dir) p.f = dir; } if (p.act && p.act.still) p.vx = 0;
      if (p.act) { const c = p.act; c.t = (c.t || 0) + dt; if (c.move) c.move(dt, c.t); if (c.at) while (c.at.length && c.t >= c.at[0][0]) c.at.shift()[1](); let s = 0, i = 0; while (i < c.ft.length && c.t >= s + c.ft[i]) s += c.ft[i++]; if (c.ev) for (const k in c.ev) if (i >= +k) { const f = c.ev[k]; delete c.ev[k]; f(); } if (i >= c.ft.length) { if (c.end) c.end(); if (p.act === c) p.act = null; } else c.i = i; }
      const was = p.air, v = p.vy; body(p, dt); if (was && !p.air && v > 200) { SND.play('land'); FX.steam(p.x - 7, p.y - 1, 1, 26, 5); FX.steam(p.x + 7, p.y - 1, 1, 26, 5); p.land = .08; } p.land = Math.max(0, (p.land || 0) - dt); if (!p.air && Math.abs(p.vx) > 90 && !p.act && (p.dust = (p.dust || 0) - dt) <= 0) { p.dust = .19; FX.steam(p.x - p.f * 7, p.y - 1, 1, 14, 4); }
      if (p.fresh > 0 && Math.random() < .25) FX.add('spark', { x: p.x + rnd(-14, 14), y: p.y - rnd(0, 20), vx: 0, vy: rnd(-120, -50), g: 0, len: 4, pal: PAL[p.job], life: .35 });
    }
    for (const m of mobs) stepMob(m, dt); mobs = mobs.filter(m => m.dead === undefined || m.dead > 0 || !('dead' in m)); mobs = mobs.filter(m => !(m.dead <= 0)); if (mobs.filter(m => !m.dead).length <= 1 && !p.dead && !queue.some(q => q.type !== 'end') && (wave.t -= dt) <= 0) { wave.t = .7; nextWave(); }
    for (const s of shots) { s.t += dt; s.x += s.vx * dt; if (Math.random() < .8) FX.add('spark', { x: s.x - sgn(s.vx) * 6, y: s.y + rnd(-4, 4), vx: -s.vx * .15, vy: rnd(-20, 20), g: 0, len: 5, pal: 'cyan', life: .22 }); for (const m of mobs) if (!m.dead && m.born <= 0 && Math.abs(m.x - s.x) < m.k.w * .5 + 7 && s.y > m.y - m.k.h - 6 && s.y < m.y + 6) { s.t = 9; const R = s.small ? 16 : 34; FX.add('ring', { x: s.x, y: s.y, r0: 4, r: R, th: 8, pal: 'cyan', life: .26 }); for (const n of mobs) if (Math.abs(n.x - s.x) < R + 4 && Math.abs(n.y - n.k.h / 2 - s.y) < 44) hurtMob(n, n === m ? s.mul : s.mul * .6, { job: 'arch', kb: 60, dir: sgn(s.vx), dot: s.small }); break; } } shots = shots.filter(s => s.t < s.life);
    for (const w of walls) { w.t += dt; w.hit -= dt; if (w.touch) { w.tk = .5; w.touch = false; } w.tk -= dt; } walls = walls.filter(w => { if (w.t < w.life) return true; FX.many(9, 'shard', () => ({ x: w.x, y: w.y - rnd(4, 60), vx: rnd(-90, 90), vy: rnd(-120, 0), g: 500, r: rnd(2, 5), spin: 9, rot: 0, pal: 'cyan', life: .5 })); return false; });
    for (const t of turs) { t.t += dt; t.kick = Math.max(0, t.kick - dt * 20); if ((t.cd -= dt) <= 0) { let b = null, d = 230; for (const m of mobs) if (!m.dead && m.born <= 0 && Math.abs(m.x - t.x) < d && Math.abs(m.y - t.y) < 40) { d = Math.abs(m.x - t.x); b = m; } if (b) { t.f = sgn(b.x - t.x); t.cd = .42; t.kick = 3; shots.push({ x: t.x + t.f * 18, y: t.y - 23, vx: t.f * 400, t: 0, life: .7, mul: .6, small: true, r: 4 }); FX.add('star', { x: t.x + t.f * 19, y: t.y - 23, r: 9, n: 4, pal: 'cyan', life: .12 }); SND.play('shoot'); } else t.cd = .1; } } turs = turs.filter(t => { if (t.t < t.life) return true; FX.steam(t.x, t.y - 12, 6); return false; });
    for (const o of orbs) { o.t += dt; if (o.t < .25) { o.vy += 700 * dt; o.x += o.vx * dt; o.y = Math.min(-4, o.y + o.vy * dt); if (o.y >= -4) o.vy *= -.5; } else { const dx = p.x - o.x, dy = p.y - 28 - o.y, d = Math.hypot(dx, dy) || 1, v = 160 + o.t * 620; o.x += dx / d * v * dt; o.y += dy / d * v * dt; if (d < 14) { o.gone = true; if (o.hp) { p.hp = Math.min(maxhp(), p.hp + o.hp); num(p.x, p.y - 66, '+' + o.hp, { c: '#8cf07a' }); } else { gainXp(o.xp); SND.play('orb', combo); FX.add('spark', { x: p.x, y: p.y - 28, vx: rnd(-60, 60), vy: -80, g: 0, len: 3, pal: 'gold', life: .2 }); } } } } orbs = orbs.filter(o => !o.gone);
    for (const n of nums) n.t += dt; nums = nums.filter(n => n.t < (n.up ? 1.1 : .75));
    const tx = clamp(p.x + p.f * 26 - vw / 2, 0, WORLD - vw); camx += (tx - camx) * Math.min(1, dt * 5);
  }
  // 전직 장면
  function startScene(job) { scene = { job, t: 0 }; p.act = null; p.vx = 0; SND.play('charge'); shots = []; nums = []; FX.clear(); FX.add('orbit', { x: p.x, y: p.y - 32, n: 10, r: 120, s: 11, spin: 5, inn: true, pal: job === 'mech' ? 'gold' : 'cyan', life: 1.15 }); FX.add('beam', { x: p.x, y: p.y, r: 32, pal: PAL[job], life: 1.6, front: false }); FX.many(40, 'spark', i => ({ x: p.x + rnd(-50, 50), y: p.y, vx: 0, vy: rnd(-300, -100), g: -60, len: 9, pal: PAL[job], life: .7, delay: i * .025 })); }
  function stepScene(dt) {
    const s = scene; s.t += dt; shake = Math.max(0, shake - dt * 26); flash = Math.max(0, flash - dt); if (s.t > 1.15 && !s.done) { s.done = true; if (p.jobs[0] === 'hunter') p.jobs = [s.job]; else p.jobs.push(s.job); p.job = s.job; SND.play('job'); SND.play('boom'); shake = 11; flash = .12; const c = PAL[s.job], x = p.x, y = p.y - 30; FX.add('star', { x, y, r: 84, n: 12, pal: c, life: .4, front: false }); FX.add('ring', { x, y, r0: 10, r: 150, th: 24, pal: c, life: .6, front: false }); FX.add('ring', { x, y: p.y, r0: 20, r: 200, th: 26, sy: .22, pal: c, life: .8, front: false }); FX.sparks(x, y, 40, c, 380); if (s.job === 'mech') { FX.many(14, 'gear', () => ({ x, y, vx: rnd(-280, 280), vy: rnd(-380, -80), g: 700, r: rnd(4, 9), rot: 0, spin: rnd(-12, 12), pal: 'gold', floor: p.y - 4, life: 1.4 })); FX.steam(x, y, 16, 140, 16); } else { for (let i = 0; i < 4; i++) FX.add('wire', { x: x - 90 + i * 50, y: p.y - 60 - i % 2 * 40, w: 32, h: 60 + i % 2 * 40, d: 10, life: 1.5, delay: i * .08, front: false }); } }
    if (s.t > 3.6 || (s.t > 2 && (want.atk || want.jump))) { scene = null; p.inv = 1.2; dark = .2; for (const k in want) want[k] = 0; }
  }

  // ───── 그리기 ─────
  function heroFrame() {
    const A = HS.anim[p.job], fr = (n, i) => A[n][0] + clamp(i, 0, A[n][1] - 1); if (scene) return fr(scene.done ? 'pose' : 'idle', (now * 6 | 0) % (scene.done ? 1 : 4)); if (mode === 'title') return fr('idle', (now * 5 | 0) % 4); const a = p.act;
    if (p.hurt > 0 || p.dead) return fr('hurt', 0); if (a) return a.a === 'whirl' ? fr('atk2', 1) : fr(a.a, a.i || 0); if (p.air) return fr(p.vy < 0 ? 'jump' : 'fall', 0); if (Math.abs(p.vx) > 26) return fr('run', (p.t * 13 | 0) % 8); return fr('idle', (p.t * 5 | 0) % 4);
  }
  const tile = (im, x, y) => { x = Math.round(x); const w = im.width; for (let X = ((x % w) - w) % w; X < vw; X += w) g.drawImage(im, X, Math.round(y)); };
  function world(ox, oy) {
    const cx = Math.round(camx) + ox, gy = vh - FLOOR + oy, W = x => Math.round(x - cx); FX.cam(cx, -gy);
    box(0, 0, vw, vh, '#3f7fd6'); tile(img.sky, 0, gy - 470); tile(img.cloud, -cx * .08 - now * 5, gy - 330); tile(img.far, -cx * .15, gy - 208); const mx = -cx * .32; tile(img.mid, mx, gy - 186);
    for (const [x, y] of SHEETS.mills) for (const o of [0, 1280]) { const X = Math.round(mx + x + o), Y = Math.round(gy - 186 + y); if (X < -70 || X > vw + 70) continue; g.drawImage(img.mill, X - 28, Y - 78); blades(X, Y - 62); }
    tile(img.near, -cx * .62, gy - 236); if (dark > 0 || scene) shade(scene ? .68 : Math.min(.62, dark * 2));
    for (const [x, y, w] of PLATS) for (let i = 0; i < w; i += 48) g.drawImage(img.plat, W(x + i), gy + y - 5); tile(img.ground, -cx, gy - 7); if (vh - gy > 89) box(0, gy + 89, vw, vh, '#24141c');
    FX.draw(g, false); for (const w of walls) drawWall(w); for (const t of turs) drawTurret(t, W, gy); FX.draw(g, false);
    const sh = (x, y, w) => { box(W(x) - w, gy + y, w * 2, 2, '#1b122055'); box(W(x) - w + 3, gy + y + 2, w * 2 - 6, 1, '#1b122055'); };
    for (const m of mobs) {
      if (m.born > .2 || scene) continue; const A = MS.anim[m.kind], w = A.walk, X = W(m.x), Y = gy + m.y; if (!m.dead) sh(m.x, 0, m.k.w * .55); if (m.dead && (now * 24 | 0) % 2) continue;
      let i = m.dead || m.stun > 0 || m.hurt > 0 ? A.hurt[0] : m.st === 'warn' ? A.atk[0] : m.kind === 'mush' ? w[0] + (m.air ? (m.vy < 0 ? 3 : 4) : m.hop < .1 ? 6 : 0) : w[0] + ((m.t * (m.st === 'run' ? 20 : 8)) | 0) % 8; if (m.gold) i += MS.gold; const jx = m.st === 'warn' ? (now * 30 | 0) % 2 : 0; sprite('mon', i, X + jx, Y, m.f, m.white > 0 || m.born > 0 ? '#ffffff' : null);
      if (m.dead) continue; const top = Y - m.k.h - (m.kind === 'mush' ? 22 : 16); if (m.bar > 0) { box(X - 14, top, 28, 5, INK); box(X - 13, top + 1, 26 * clamp(m.hp / m.max, 0, 1), 3, m.hp / m.max > .4 ? '#7ee04a' : '#ff6a4a'); } if (p.jobs.includes(m.k.weak) && m.bar > 0) icon(WEAPON[m.k.weak], X, top - 10);
      if (m.st === 'warn') { box(X - 2, top - 20, 5, 11, INK); box(X - 1, top - 19, 3, 6, '#ff5a3a'); box(X - 1, top - 12, 3, 2, '#ff5a3a'); } if (m.stun > 0) for (let k = 0; k < 3; k++) { const a = now * 6 + k * 2.1; box(X + m.f * 12 + Math.cos(a) * 13, top + 2 + Math.sin(a) * 4, 3, 3, '#ffe066'); }
      if (m.gold && Math.random() < .06) FX.add('star', { x: m.x + rnd(-14, 14), y: m.y - rnd(8, 40), r: 6, n: 4, pal: 'gold', life: .3 });
    }
    if (!p.dead) { sh(p.x, groundAt(p.x, p.y), 11); if (!(p.inv > 0 && p.hurt <= 0 && !scene && (now * 16 | 0) % 2)) { const sc = scene && !scene.done && scene.t > .35, wf = p.act && p.act.a === 'whirl' ? ((p.act.t || 0) * 14 | 0) % 2 ? 1 : -1 : p.f; if (p.act && p.act.a === 'dash') for (let i = 3; i > 0; i--) { g.globalAlpha = .5 - i * .12; sprite('hero', heroFrame(), W(p.x - p.f * i * 13), gy + p.y, p.f, '#6fc8ff'); g.globalAlpha = 1; } sprite('hero', heroFrame(), W(p.x), gy + p.y + (p.land > 0 ? 1 : 0), wf, sc && (scene.t * 14 | 0) % 2 || (scene && !scene.done && scene.t > .85) ? '#ffffff' : p.hurt > .15 ? '#ffffff' : null); } }
    for (const s of shots) drawShot(s); for (const o of orbs) { const X = W(o.x), Y = Math.round(gy + o.y); if (o.hp) { icon('heart', X, Y); continue; } FX.gear(X, Y, 3.6, 6, now * 8, 'gold'); FX.mark(); } FX.draw(g, true);
    for (const n of nums) { const big = n.big || (n.pop && n.t < .11), y = gy + n.y - (n.up ? n.t * 22 : 26 * Math.sin(Math.min(1, n.t * 2.6) * 1.57)), pop = n.big && n.t < .09; if (n.t > .6 && !n.up && (now * 30 | 0) % 2) continue; text(n.v, W(n.x + n.vx * n.t), y - (big ? 10 : 0), { a: 'c', b: 1, c: pop ? '#fff' : n.c, z: big ? 24 : 12 }); }
    if (flash > 0) { g.globalAlpha = Math.min(.35, flash * 4); box(0, 0, vw, vh, '#fff'); g.globalAlpha = 1; }
  }
  function shade(v) { g.globalAlpha = v; box(0, 0, vw, vh, '#16122a'); g.globalAlpha = 1; }   // 궁극기 때 배경을 어둡게
  function blades(x, y) { for (let i = 0; i < 4; i++) { const a = now * .7 + i * 1.571, c = Math.cos(a), s = Math.sin(a); for (let r = 3; r < 40; r++) { box(x + c * r, y + s * r, 2, 2, '#4d2c22'); if (r > 9) for (let k = 2; k < 9; k++) if (r % 6 && k !== 5) box(x + c * r - s * k, y + s * r + c * k, 1, 1, (r + k) % 7 ? '#fff2d0' : '#dcb888'); } } box(x - 3, y - 3, 7, 7, '#5e3018'); box(x - 2, y - 2, 5, 5, '#e2a23c'); box(x - 1, y - 1, 2, 2, '#ffe08a'); }
  let cam = { x: 0, y: 0 };
  function drawWall(w) {   // 청사진 방벽: 아래에서 위로 벽돌이 쌓여요
    const x = Math.round(w.x - cam.x), y = Math.round(w.y - cam.y), H = 66 * Math.min(1, w.t * 7), k = FX.PAL.cyan, end = w.life - w.t; if (end < 1 && (now * 14 | 0) % 2) return;
    FX.each(x - 11, y - H, x + 11, y, (X, Y) => { const u = X - x + 11, v = y - Y, row = v / 11 | 0, bu = (u + (row & 1) * 6) % 12, ed = u < 2 || u > 19 || v > H - 2; if (w.hit > 0) return k[(X + Y) & 1 ? 0 : 1]; if (ed) return k[v > H - 2 || u < 1 ? 0 : 1]; if (v % 11 < 1 || bu < 1) return k[4]; const scan = Math.abs(((v - now * 46) % 33 + 33) % 33) < 3; return FX.dith(X, Y) < .72 ? k[scan ? 1 : bu < 3 || v % 11 > 8 ? 2 : 3] : k[4]; }); FX.mark();
  }
  function drawTurret(t, W, gy) { const f = t.f, x = W(t.x), y = Math.round(gy + t.y) + Math.round(Math.max(0, .2 - t.t) * 60), r = (a, b, w, h, c) => box(f > 0 ? x + a : x - a - w, y + b, w, h, c), k = Math.round(t.kick); if (t.life - t.t < 1.5 && (now * 12 | 0) % 2) return; for (const [a, b] of [[-9, -7], [6, 4], [-2, -1]]) { r(a - 1, -12, 5, 12, INK); r(a, -12, 3, 11, '#77859f'); r(a, -12, 1, 11, '#b9c6d6'); } r(-10, -31, 19, 18, INK); r(-9, -30, 17, 16, '#dfe6ee'); r(-9, -19, 17, 5, '#a9b2c6'); r(-9, -30, 17, 2, '#fff'); r(-6, -26, 7, 7, INK); r(-5, -25, 5, 5, '#22c0f0'); r(-5, -25, 2, 2, '#fff'); r(-4, -36, 3, 6, INK); r(-3, -38, 2, 4, (now * 4 | 0) % 2 ? '#ff5a3a' : '#ffd23e'); r(8 - k, -27, 13, 8, INK); r(8 - k, -26, 12, 6, '#35426a'); r(8 - k, -26, 12, 2, '#7c94bd'); r(18 - k, -27, 3, 8, '#6ff4ff'); }
  function drawShot(s) { const x = Math.round(s.x - cam.x), y = Math.round(s.y - cam.y), k = FX.PAL.cyan, r = s.r, a = s.t * 14, P = i => [x + Math.cos(a + i * 1.571) * r, y + Math.sin(a + i * 1.571) * r]; if (!s.small) { FX.each(x - r, y - r, x + r, y + r, (X, Y) => Math.hypot(X - x, Y - y) < r * .75 && FX.dith(X, Y) < .5 ? k[3] : 0); for (let i = 0; i < 4; i++) FX.line(...P(i), ...P(i + 1), k[i % 2 ? 1 : 2], 2); } FX.each(x - 3, y - 3, x + 4, y + 4, (X, Y) => Math.abs(X - x) + Math.abs(Y - y) < 4 ? k[Math.abs(X - x) + Math.abs(Y - y) < 2 ? 0 : 1] : 0); if (s.small) FX.line(x, y, x - sgn(s.vx) * 11, y, k[2], 2); FX.mark(); }

  function slot(s, x, y, r, label) {
    const open = skOpen(s), cd = p.cd[s.id] || 0, rdy = open && cd <= 0; panel(x - r, y - r, r * 2, r * 2, rdy ? '#3a2f5c' : '#241c34', rdy ? JC[p.job] : '#4a4064'); icon(s.ic, x, y, open ? 1 : .25); if (cd > 0 && open) { const h = Math.round((r * 2 - 6) * cd / s.cd); g.globalAlpha = .72; box(x - r + 3, y + r - 3 - h, r * 2 - 6, h, '#120c1c'); g.globalAlpha = 1; text(Math.ceil(cd), x, y - 6, { a: 'c', b: 1 }); } else if (!open) text('Lv.' + s.lv, x, y - 5, { a: 'c', c: '#c9bfe0' }); if (label) text(label, x, y + r + 1, { a: 'c', c: '#fff' });
  }
  function goal() {
    const K = touch ? { a: '공격 버튼', s: '교체 버튼' } : { a: 'Z', s: 'A' }; if (!hint.atk) return touch ? '왼쪽을 밀어 움직이고 큰 버튼으로 공격해요' : '방향키로 움직이고 Z로 공격, 스페이스로 점프해요'; if (p.job === 'hunter') return `레벨 3이 되면 메카닉으로 전직해요`; if (p.jobs.length > 1 && !hint.swap) return `${K.s}${touch ? '을 눌러' : ' 키로'} 직업을 바꿔요`; if (p.jobs.length < 2) return '단단한 달팽이는 망치로 부숴요'; const b = mobs.some(m => m.kind === 'boar' && !m.dead); return b ? '멧돼지 돌진은 아키텍트 방벽으로 막아요' : ended ? '새 기술을 마음껏 써 봐요' : `레벨 7까지 올려 봐요`;
  }
  function hud() {
    const j = p.job; panel(6, 6, 38, 38, '#4a6a94', JC[j]); g.save(); g.beginPath(); g.rect(9, 9, 32, 32); g.clip(); sprite('hero', HS.anim[j].idle[0], 23, 71, 1); g.restore(); const o = other(); if (o) { panel(30, 32, 22, 22, '#33405e', JC[o]); icon(WEAPON[o], 41, 43); }
    text('Lv.' + p.lv, 50, 5, { b: 1, c: '#ffe066' }); text(JN[j], 88, 5, { c: '#fff' }); const w = 118, m = maxhp(); box(50, 19, w, 10, INK); box(51, 20, w - 2, 8, '#4a1f33'); const q = Math.round((w - 2) * p.hp / m); box(51, 20, q, 8, '#e8404a'); box(51, 20, q, 3, '#ff8a6a'); const bx = o ? 55 : 50; box(bx, 31, w - (bx - 50), 6, INK); const e = p.lv >= MAXLV ? 1 : p.xp / NEED[p.lv]; box(bx + 1, 32, (w - (bx - 50) - 2) * clamp(e, 0, 1), 4, '#ffd23e'); box(bx + 1, 32, (w - (bx - 50) - 2) * clamp(e, 0, 1), 1, '#fff8c4');
    const s = goal(); g.font = '400 12px Galmuri11, sans-serif'; const gw = Math.round(g.measureText(s).width) + 18, gx = clamp(Math.round(vw / 2 - gw / 2), 176, vw - gw - 34); g.globalAlpha = .8; box(gx, 7, gw, 19, INK); g.globalAlpha = 1; box(gx, 7, 3, 19, '#ffd23e'); text(s, gx + 11, 10, { o: 0 });
    if (combo > 1) { const z = comboT > 3.08 ? 36 : 24, x = vw - 14; text(combo, x, 44 - (z - 24) / 2, { a: 'r', b: 1, z, c: combo >= 30 ? '#ff8a6a' : combo >= 10 ? '#ffd23e' : '#fff' }); text('콤보', x, 71, { a: 'r', c: '#fff' }); box(x - 40, 86, 40, 4, INK); box(x - 39, 87, 38 * clamp(comboT / 3.2, 0, 1), 2, '#ffd23e'); }
    btns = []; const sk = skills(), sw = p.jobs.length > 1; if (touch) {
      const X = vw - 48, Y = vh - 46; btns.push({ k: 'atk', x: X, y: Y, r: 27 }); panel(X - 27, Y - 27, 54, 54, '#5c2f46', JC[j]); icon(WEAPON[j], X, Y); btns.push({ k: 'jump', x: X - 60, y: vh - 32, r: 20 }); panel(X - 80, vh - 52, 40, 40, '#2f4668', '#8fb6e0'); icon('jump', X - 60, vh - 32);
      const at = [[X - 48, Y - 38], [X - 4, Y - 56], [X - 50, Y - 82]]; sk.forEach((s, i) => { btns.push({ k: 's' + i, x: at[i][0], y: at[i][1], r: 19 }); slot(s, at[i][0], at[i][1], 19); }); if (sw) { btns.push({ k: 'swap', x: X + 2, y: Y - 104, r: 19 }); panel(X - 17, Y - 123, 38, 38, '#2c4a38', JC[o]); icon('swap', X + 2, Y - 104, p.swapCd > 0 ? .4 : 1); }
      const x = stick ? stick.x : 62, y = stick ? stick.y : vh - 52; g.globalAlpha = .35; for (let a = 0; a < 6.28; a += .05) box(x + Math.cos(a) * 32, y + Math.sin(a) * 32, 2, 2, '#fff'); g.globalAlpha = .75; const d = stick ? stick.dx : 0; for (let i = -11; i <= 11; i++) { const h = Math.round(Math.sqrt(132 - i * i)); box(x + d + i, y - h, 1, h * 2, i < -4 ? '#fff' : '#d5dcf0'); } g.globalAlpha = 1;
    } else { const n = sk.length + 1 + (sw ? 1 : 0), x0 = vw / 2 - n * 20 + 20, y = vh - 30; let i = 0; const nm = ['X', 'C', 'V']; const X = () => x0 + 40 * i++, a = X(); btns.push({ k: 'atk', x: a, y, r: 14 }); panel(a - 15, y - 15, 30, 30, '#5c2f46', JC[j]); icon(WEAPON[j], a, y); text('Z', a, y + 16, { a: 'c' }); sk.forEach((s, q) => { const x = X(); btns.push({ k: 's' + q, x, y, r: 14 }); slot(s, x, y, 15, nm[q]); }); if (sw) { const x = X(); btns.push({ k: 'swap', x, y, r: 14 }); panel(x - 15, y - 15, 30, 30, '#2c4a38', JC[o]); icon('swap', x, y, p.swapCd > 0 ? .4 : 1); text('A', x, y + 16, { a: 'c' }); } }
    if (p.hp / m < .3 && !p.dead && (now * 3 | 0) % 2) { box(0, 0, vw, 2, '#e8404a'); box(0, vh - 2, vw, 2, '#e8404a'); }
  }
  function speaker() { const x = vw - 25, y = 8; panel(x, y, 18, 17, '#241c34', '#6d5aa0'); box(x + 5, y + 7, 2, 3, '#fff'); box(x + 7, y + 6, 1, 5, '#fff'); box(x + 8, y + 5, 1, 7, '#fff'); if (SND.on) { box(x + 10, y + 7, 1, 3, '#fff'); box(x + 12, y + 6, 1, 5, '#fff'); } else FX.PAL && (box(x + 10, y + 7, 1, 1, '#ff6a6a'), box(x + 11, y + 8, 1, 1, '#ff6a6a'), box(x + 12, y + 9, 1, 1, '#ff6a6a'), box(x + 12, y + 7, 1, 1, '#ff6a6a'), box(x + 10, y + 9, 1, 1, '#ff6a6a')); }
  function buttons(m, y, w) { m.items.forEach((it, i) => { const x = Math.round(vw / 2 - w / 2), Y = y + i * 34; it.r = [x, Y, w, 28]; const on = i === sel; panel(x, Y, w, 28, on ? '#c2542e' : '#2a2140', on ? '#ffe08a' : '#6d5aa0'); text(it.t, vw / 2, Y + 8, { a: 'c', c: '#fff' }); }); }
  function menus() {
    if (mode === 'title') { const y = Math.max(34, vh * .17); text('테크스토리', vw / 2, y, { a: 'c', b: 1, z: 48, c: '#ffe066', o: '#5e2318' }); text('사냥 시제품', vw / 2, y + 58, { a: 'c', z: 12 }); buttons(titleMenu, Math.round(y + 88), 176); return; }
    if (scene && scene.done && scene.t > 1.5) { const y = Math.max(40, vh * .16), c = JC[scene.job]; text(JN[scene.job], vw / 2, y, { a: 'c', b: 1, z: 36, c }); text(scene.job === 'mech' ? '증기 망치로 단단한 몬스터를 부숴요' : '방벽과 포탑으로 몰려드는 무리를 막아요', vw / 2, y + 46, { a: 'c' }); }
    if (!menu) return; shade(.62 * Math.min(1, menu.t * 5));
    if (menu.type === 'end') { const y = Math.round(vh / 2 - 92); panel(vw / 2 - 130, y, 260, 176, '#2a2140', '#ffd23e'); text('1단계 시제품은 여기까지예요', vw / 2, y + 16, { a: 'c', c: '#ffe066', b: 1 }); text(`잡은 몬스터 ${kills}마리`, vw / 2, y + 44, { a: 'c' }); text(`최고 콤보 ${best}`, vw / 2, y + 62, { a: 'c' }); buttons(menu, y + 92, 170); return; }
    const W = Math.min(156, Math.floor((vw - 40) / 3)), H = 122, y = Math.round(vh / 2 - H / 2 + 8), k = Math.min(1, menu.t * 5); text(menu.gold ? '황금 몬스터 보너스! 하나를 골라요' : `레벨 ${p.lv}! 강화 하나를 골라요`, vw / 2, y - 30, { a: 'c', c: '#ffe066', b: 1 });
    menu.items.forEach((it, i) => { const x = Math.round(vw / 2 + (i - 1) * (W + 8) - W / 2), on = i === sel, Y = Math.round(y + (1 - k) * (40 + i * 20) - (on ? 4 : 0)), c = it.c.j ? JC[it.c.j] : '#ffd23e'; it.r = [x, y - 6, W, H + 10]; panel(x, Y, W, H, on ? '#4a3a72' : '#2a2140', on ? '#fff' : c); box(x + 3, Y + 3, W - 6, 3, c); panel(x + W / 2 - 17, Y + 16, 34, 34, '#171022', c); icon(it.c.ic, x + W / 2, Y + 33); text(it.c.t, x + W / 2, Y + 62, { a: 'c', b: 0 }); text(it.c.d, x + W / 2, Y + 84, { a: 'c', c }); if (!touch) text(i + 1, x + 10, Y + 10, { c: '#c9bfe0' }); });
  }
  function draw() { const s = Math.ceil(shake), ox = s ? Math.round(rnd(-s, s) * .6) : 0, oy = s ? Math.round(rnd(-s, s) * .6) : 0; cam = { x: Math.round(camx) + ox, y: -(vh - FLOOR + oy) }; g.imageSmoothingEnabled = false; world(ox, oy); if (mode !== 'title' && !scene) hud(); menus(); speaker(); }

  // ───── 화면 크기와 반복 ─────
  function fit() { const d = devicePixelRatio || 1, w = innerWidth * d, h = innerHeight * d; S = Math.max(1, Math.min(w / 520 | 0, h / 330 | 0)); vw = Math.ceil(w / S); vh = Math.ceil(h / S); cv.width = vw; cv.height = vh; cv.style.width = vw * S / d + 'px'; cv.style.height = vh * S / d + 'px'; FX.size(vw, vh); if (p) camx = clamp(camx, 0, Math.max(0, WORLD - vw)); }
  addEventListener('resize', fit); fit(); let last = 0, acc = 0;
  function loop(t) { requestAnimationFrame(loop); if (!ready || api.hold) return; acc += Math.min(.1, (t - last) / 1000 || 0); last = t; let n = 0; while (acc >= 1 / 60 && n++ < 5) { step(1 / 60); acc -= 1 / 60; } if (n) draw(); }
  const api = window.techstory = { hold: false, step, draw, reset, key, press, choose, get s() { return { mode, p, B, mobs, menu, scene, combo, walls, turs, queue, kills, vw, vh, S, btns, fx: FX.count }; } };   // 점검용
  reset(false); mode = 'title'; Promise.all([...['hero', 'mon', 'sky', 'cloud', 'far', 'mid', 'near', 'ground', 'plat', 'mill'].map(n => new Promise((ok, no) => { const i = img[n] = new Image(); i.onload = ok; i.onerror = no; i.src = `assets/${n}.png`; })), document.fonts.load('12px Galmuri11', '가'), document.fonts.load('700 12px Galmuri11', '가')].map(q => q.catch(() => { }))).then(() => { ready = true; requestAnimationFrame(loop); });
})();
