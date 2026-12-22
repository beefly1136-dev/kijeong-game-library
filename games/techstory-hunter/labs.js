// 손으로 푸는 문제 세 가지: 신호 잇기(정보통신), 작물 키우기(생명), 현수교 놓기(건설).
// 화면 가운데 판에서 풀고, 정해 둔 정답 자리 없이 계산한 결과로 되는지 안 되는지 갈려요.
function makeLabs(E) {
  const { box, text, panel, shade, key, FX, SND } = E, INK = '#1b1220', W = 300, HH = 168, clamp = (v, a, b) => Math.max(a, Math.min(b, v)); let L = null, X = 0, Y = 0;
  const at = () => { X = Math.round(E.vw / 2 - W / 2); Y = Math.max(46, Math.round(E.vh / 2 - 84)); };
  const line = (x0, y0, x1, y1, c, t = 1) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); for (let i = 0; i <= n; i++) box(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, t, t, c); };
  const disc = (x, y, r, c) => { for (let i = -r; i <= r; i++) { const h = Math.sqrt(r * r - i * i); box(x + i, y - h, 1, h * 2 + 1, c); } };
  const title = (a, b, c) => { text(a, E.vw / 2, Y - 34, { a: 'c', b: 1, c: '#ffe066' }); text(b, E.vw / 2, Y - 17, { a: 'c' }); if (c) text(c, E.vw / 2, Y + HH + 6, { a: 'c', b: 1, c: L.good ? '#a8ff8a' : '#ffc7a8' }); };
  const win = () => { L.end = .01; L.good = true; SND.play('level'); };

  // ───── 신호 잇기: 산에 막히지 않고, 너무 멀지 않게 중계기를 옮겨요 ─────
  const PTS = [[0, 30], [26, 30], [44, 56], [66, 24], [102, 82], [130, 28], [150, 46], [168, 22], [200, 90], [228, 26], [250, 52], [272, 30], [300, 30]], RANGE = 108;
  const hill = x => { let i = 0; while (i < PTS.length - 2 && x > PTS[i + 1][0]) i++; const [a, h] = PTS[i], [b, k] = PTS[i + 1], u = clamp((x - a) / (b - a), 0, 1); return h + (k - h) * u * u * (3 - 2 * u); };
  const link = (a, b) => { if (Math.hypot(a[0] - b[0], a[1] - b[1]) > RANGE) return { far: true }; for (let i = 1; i < 60; i++) { const x = a[0] + (b[0] - a[0]) * i / 60, y = a[1] + (b[1] - a[1]) * i / 60; if (hill(x) > y) return { x, y }; } return null; };
  const chain = r => { const s = r.slice().sort((a, b) => a - b), P = [[16, hill(16) + 32], ...s.map(x => [x, hill(x) + 16]), [284, hill(284) + 32]]; return { P, bad: P.slice(1).map((q, i) => link(P[i], q)) }; };
  const sig = {
    open: () => ({ r: [68, 150], cur: 0, ok: 0 }),
    step(o, dt) { const c = chain(o.r); o.c = c; if (o.end) return; const d = (key.r ? 1 : 0) - (key.l ? 1 : 0); if (d) { o.r[o.cur] = clamp(o.r[o.cur] + d * 62 * dt, 34, 266); o.ok = 0; } if (c.bad.every(b => !b) && !o.drag && !d) { if ((o.ok += dt) > .5) win(); } else o.ok = 0; },
    key(o, k) { if (k === 'atk') { o.cur ^= 1; SND.play('pop'); } },
    ptr(o, x, y, s) { x -= X; if (s === 2) { o.drag = false; return; } if (s === 0) { if (y < Y - 10 || y > Y + HH + 10) return; o.cur = Math.abs(o.r[0] - x) < Math.abs(o.r[1] - x) ? 0 : 1; o.drag = true; SND.play('pop'); } if (o.drag) o.r[o.cur] = clamp(x, 34, 266); },
    draw(o) {
      const c = o.c || chain(o.r), by = Y + HH - 6, y = h => by - h; for (let i = 0; i < 9; i++) box(X + 4, Y + 4 + i * 18, W - 8, 18, ['#241c58', '#2c2468', '#372c78', '#443688', '#544296', '#6650a4', '#7a62b0', '#927abc', '#aa94c8'][i]); for (let i = 0; i < 26; i++) box(X + 8 + FX.hash(i) * 284, Y + 8 + FX.hash(i + 50) * 60, 1, 1, '#fff');
      for (let x = 4; x < W - 4; x++) { const h = hill(x); box(X + x, y(h), 1, h + 2, '#2c4a50'); box(X + x, y(h) + 14, 1, Math.max(0, h - 12), '#223a44'); box(X + x, y(h), 1, 4, '#5cb04a'); box(X + x, y(h) - 1, 1, 2, '#a8e05a'); }
      const all = c.bad.every(b => !b); c.bad.forEach((b, i) => { const [x0, y0] = c.P[i], [x1, y1] = c.P[i + 1], n = Math.hypot(x1 - x0, y1 - y0), m = b && !b.far ? Math.hypot(b.x - x0, b.y - y0) / n : b ? RANGE / n : 1; for (let q = 0; q < n * m; q += 4) { const u = q / n, on = (q / 4 - E.now * 14 | 0) % 5 === 0; box(X + x0 + (x1 - x0) * u - 1, y(y0 + (y1 - y0) * u) - 1, on ? 3 : 2, on ? 3 : 2, b ? '#ff8a7a' : on ? '#fff' : '#d8b8ff'); } if (b) { const u = m, x = X + x0 + (x1 - x0) * u, Q = y(y0 + (y1 - y0) * u); for (let q = -4; q <= 4; q++) { box(x + q, Q + q, 2, 2, '#ff5a4a'); box(x + q, Q - q, 2, 2, '#ff5a4a'); } } });
      for (const k of [0, c.P.length - 1]) { const [x, h] = c.P[k], g = y(hill(x)); line(X + x - 7, g, X + x, y(h), '#d0d8ea', 2); line(X + x + 7, g, X + x, y(h), '#8c9bb6', 2); for (let q = 6; q < 30; q += 8) box(X + x - 6 + q / 6, g - q, 13 - q / 3, 1, '#d8403f'); disc(X + x, y(h), 3, all || k === 0 ? '#fff' : '#77859f'); if (all || k === 0) disc(X + x, y(h), 1, '#8a5ce0'); }
      o.r.forEach((x, i) => { const g = y(hill(x)), sel = i === o.cur; box(X + x - 6, g - 5, 13, 6, INK); box(X + x - 5, g - 4, 11, 4, '#77859f'); box(X + x - 1, g - 16, 3, 12, '#cfdcea'); disc(X + x, g - 16, 5, INK); disc(X + x, g - 16, 4, sel ? '#ffe066' : '#cda8ff'); disc(X + x, g - 16, 1, '#5230a8'); if (sel && !o.end) for (const d of [-1, 1]) for (let q = 0; q < 4; q++) box(X + x + d * (12 + q) - (d < 0 ? 0 : 0), g - 16 - (3 - q), 1, 7 - q * 2, '#fff'); });
      const b = c.bad.find(b => b); title('중계기를 옮겨 신호를 건너편까지 이어요', E.touch ? '중계기를 끌어서 옮겨요' : '중계기를 끌거나, 방향키로 옮기고 Z로 바꿔 골라요', o.end ? '신호가 건너편에 닿았어요' : b ? b.far ? '너무 멀어서 신호가 약해져요' : '산에 막혀 신호가 끊겨요' : '');
    },
  };

  // ───── 작물 키우기: 잎과 줄기의 모습을 보고 빛, 물, 온도를 맞춰요 ─────
  const NEED = [[.4, .74, .6], [.8, .55, .62], [.72, .26, .5]], NAME = ['빛', '물', '온도'], STAGE = ['싹이 틀 때', '잎이 자랄 때', '거두기 전'], TOL = .15;
  const SICK = [['줄기만 길고 색이 옅어요', '잎 끝이 갈색으로 탔어요'], ['잎이 축 처졌어요', '뿌리가 물에 잠겨 잎이 노래요'], ['잎이 얼어 파래졌어요', '더위에 잎이 말렸어요']];
  const farm = {
    open: () => ({ v: [.12, .2, .2], cur: 0, st: 0, grow: 0 }),
    step(o, dt) {
      if (o.end) return; const u = (key.jump ? 1 : 0) - (key.d ? 1 : 0); if (u) o.v[o.cur] = clamp(o.v[o.cur] + u * dt * .5, 0, 1); let w = -1, m = TOL; o.v.forEach((v, i) => { const d = Math.abs(v - NEED[o.st][i]); if (d > m) { m = d; w = i; } }); o.sick = w < 0 ? null : [w, o.v[w] > NEED[o.st][w] ? 1 : 0]; if (w < 0) { o.grow += dt * .42; if (Math.random() < .1) SND.play('orb', o.grow * 12 | 0); if (o.grow >= 1) { if (o.st === 2) { o.grow = 1; win(); } else { o.st++; o.grow = 0; SND.play('pick'); } } }
    },
    key(o, k) { if (k === 'l' || k === 'r') { o.cur = (o.cur + (k === 'r' ? 1 : 2)) % 3; SND.play('pop'); } },
    ptr(o, x, y, s) { if (s === 2) { o.drag = false; return; } if (s === 0) { const i = Math.floor((x - X - 176) / 38); if (i < 0 || i > 2 || y < Y - 4 || y > Y + HH + 8) return; o.cur = i; o.drag = true; } if (o.drag) o.v[o.cur] = clamp((Y + 134 - y) / 104, 0, 1); },
    draw(o) {
      const [li, wa, te] = o.v, gx = X + 6, gw = 162, by = Y + 136, sk = o.sick, is = (i, k) => sk && sk[0] === i && sk[1] === k; for (let i = 0; i < 8; i++) { g8(i); } function g8(i) { const q = Math.min(7, Math.floor(li * 5 + (7 - i) * .4)); box(gx, Y + 6 + i * 17, gw, 17, ['#1c2440', '#26325a', '#324a76', '#436a92', '#5c8eac', '#82b4c0', '#b4d8c4', '#e8f0c0'][q]); }
      for (let i = 0; i < 5; i++) { const a = X + 22 + i * 32; box(a, Y + 6, 14, 4, '#77859f'); box(a + 1, Y + 10, 12, 3, li > .1 ? '#fff6b0' : '#4a4064'); for (let q = 0; q < li * 60; q += 3) if ((q / 3 + i) % 2 < 1) box(a - q * .12, Y + 13 + q, 14 + q * .24, 1, '#fff6b0'); }
      box(gx, by, gw, 26, '#4a2a20'); box(gx, by, gw, 4, wa > .5 ? '#3a2430' : '#8a5a3a'); for (let i = 0; i < 24; i++) box(gx + 4 + FX.hash(i) * 152, by + 5 + FX.hash(i + 9) * 18, 2, 1, wa > .4 ? '#2a1a24' : '#a87850'); if (wa > .78) { box(gx, by - 3, gw, 5, '#3f8fd0'); box(gx, by - 3, gw, 1, '#c8f0ff'); } for (let i = 0; i < wa * 16; i++) { const t = (E.now * 1.4 + FX.hash(i)) % 1; box(gx + 6 + FX.hash(i + 30) * 150, Y + 20 + t * 112, 1, 4, '#a8e4ff'); }
      if (te < .32) for (let i = 0; i < 16; i++) box(gx + (FX.hash(i) * 160 + E.now * 9) % 160, Y + 10 + (FX.hash(i + 3) * 120 + E.now * 22) % 120, 2, 2, '#fff'); if (te > .84) for (let i = 0; i < 6; i++) for (let q = 0; q < 26; q++) box(gx + 14 + i * 26 + Math.sin(q * .5 + E.now * 5) * 2, by - 6 - q, 1, 1, '#ffb060');
      const S = o.st + o.grow, tall = 14 + S * 26 + (is(0, 0) ? 16 : 0), col = is(0, 0) ? ['#7a9a50', '#b8d08a', '#dcecb0'] : is(1, 1) ? ['#8a7a1c', '#d0b83a', '#f4e47a'] : is(2, 0) ? ['#2a5a78', '#5a9ab8', '#b8e8f4'] : is(2, 1) || is(0, 1) ? ['#3a6a2a', '#7a9a3a', '#b87838'] : ['#1f6a34', '#3fa040', '#9ce05a'], droop = is(1, 0) ? 1 : is(2, 1) ? .55 : 0;
      for (let k = 0; k < 3; k++) { const x0 = X + 40 + k * 46, H = tall * (1 - k % 2 * .08), sw = Math.sin(E.now * 2 + k) * 2 * (1 - droop), n = 2 + Math.floor(S * 1.7); for (let q = 0; q < H; q++) { const x = x0 + sw * (q / H) ** 2; box(x - 1, by - q, is(0, 0) ? 2 : 3, 1, INK); box(x, by - q, is(0, 0) ? 1 : 2, 1, col[1]); } for (let j = 0; j < n; j++) { const f = (j + 1) / n, y0 = by - H * f, x1 = x0 + sw * f * f, len = (7 + S * 3.2) * (1 - f * .35), d = j % 2 ? 1 : -1; for (let q = 0; q < len; q++) { const u = q / len, h = Math.sin(u * 3.1) * (2.2 + S * .5) + .6, yy = y0 - q * (.6 - droop * 1.5) + u * u * len * (.35 + droop * .5); box(x1 + d * q, yy - h / 2 - 1, 1, h + 2, INK); box(x1 + d * q, yy - h / 2, 1, h, u > .72 && is(0, 1) ? '#8a4a20' : col[u < .3 ? 0 : 1]); box(x1 + d * q, yy - h / 2, 1, 1, col[2]); } } if (S > 2) { const r = 3 + (S - 2) * 4; disc(x0 + sw, by - H, r + 1, INK); disc(x0 + sw, by - H, r, '#fff2d0'); disc(x0 + sw - 1, by - H - 1, r * .5, '#fff'); } }
      box(X + 6, Y + 160, gw, 3, '#4a4064'); box(X + 6, Y + 160, gw * (o.st + o.grow) / 3, 3, '#a8ff8a'); for (const q of [1, 2]) box(X + 6 + gw * q / 3, Y + 159, 1, 5, '#fff');
      const C = [['#fff6b0', '#ffc23c'], ['#a8e4ff', '#3f8fd0'], ['#ffb0a0', '#e8504a']]; o.v.forEach((v, i) => { const x = X + 185 + i * 38, on = i === o.cur, H = 104; box(x - 1, Y + 29, 20, H + 3, INK); box(x, Y + 30, 18, H + 1, '#3a3054'); box(x, Y + 131 - H * v, 18, H * v, C[i][1]); box(x, Y + 131 - H * v, 6, H * v, C[i][0]); box(x - 4, Y + 128 - H * v, 26, 7, INK); box(x - 3, Y + 129 - H * v, 24, 5, on ? '#ffe066' : '#fff'); text(NAME[i], x + 9, Y + 140, { a: 'c', b: on, c: on ? '#ffe066' : '#fff' }); });
      text(STAGE[o.st], X + 232, Y + 10, { a: 'c', c: '#c8f884' }); title('작물이 잘 자라는 환경을 맞춰요', E.touch ? '막대를 위아래로 밀어 빛, 물, 온도를 바꿔요' : '막대를 끌거나, 좌우로 고르고 위아래로 바꿔요', o.end ? '질긴 섬유 작물을 거뒀어요' : sk ? SICK[sk[0]][sk[1]] : '');
    },
  };

  // ───── 현수교: 주케이블을 알맞게 당기고, 행어를 고르게 달아 길을 매달아요 ─────
  const TX = [52, 248], SL = 9, sx = i => TX[0] + (TX[1] - TX[0]) * i / (SL + 1), sagY = (x, T) => { const u = (x - TX[0]) / (TX[1] - TX[0]) * 2 - 1; return 24 + (1 - u * u) * (104 - T * 74); }, DECK = 112;
  const gapAt = (o, x) => { let a = 0, b = SL + 1; for (let i = 1; i <= SL; i++) if (o.h[i]) { if (sx(i) <= x) a = i; else { b = i; break; } } return [a, b]; };
  const cable = {
    open: () => ({ st: 'pull', T: .1, h: {}, cur: 5, tr: 0, bad: null }),
    step(o, dt) {
      if (o.end) return; o.tm = (o.tm || 0) + dt; if (o.st === 'pull') { const on = key.atk || key.jump || o.hold; o.T = clamp(o.T + (on ? .34 : 0) * dt, .1, 1.1); if (on) { o.note = ''; o.wait = 0; if (Math.random() < .12) SND.play('pourS'); } if (o.T > 1.02) { o.T = .1; o.note = '너무 팽팽하게 당겨서 케이블이 끊어졌어요'; SND.play('boom'); key.atk = key.jump = o.hold = false; } else if (!on && o.T > .2 && (o.wait = (o.wait || 0) + dt) > .5) { if (o.T >= .62 && o.T <= .84) { o.st = 'hang'; o.note = ''; SND.play('clang'); } else if (!o.note) { o.note = o.T < .62 ? '아직 너무 처졌어요. 더 당겨요' : '너무 팽팽해요. 처음부터 다시 당겨요'; if (o.T > .84) { o.T = .1; SND.play('thud'); } } } }
      else if (o.st === 'test') { o.tr += dt * 62; const x = o.tr, [a, b] = gapAt(o, x); if (x > TX[0] && x < TX[1] && b - a > 2 && x > (sx(a) + sx(b)) / 2 - 4) { o.st = 'fall'; o.tm = 0; o.bad = [a, b]; o.note = '매달지 않은 곳이 무게를 못 견디고 휘었어요'; SND.play('boom'); } else if (x > 292) win(); }
      else if (o.st === 'fall' && o.tm > 1.9) { o.st = 'hang'; o.tr = 0; }
    },
    left: o => 5 - Object.values(o.h).filter(Boolean).length,
    tog(o, i) { if (o.h[i]) { o.h[i] = false; SND.play('pop'); } else if (cable.left(o) > 0) { o.h[i] = true; SND.play('build'); } else SND.play('no'); o.bad = null; o.note = ''; },
    go(o) { if (o.st === 'hang') { o.st = 'test'; o.tr = 6; o.note = ''; o.bad = null; SND.play('pick'); } },
    key(o, k) { if (o.st !== 'hang') return; if (k === 'l' || k === 'r') o.cur = clamp(o.cur + (k === 'r' ? 1 : -1), 1, SL); else if (k === 'atk') cable.tog(o, o.cur); else if (k === 's0') cable.go(o); },
    ptr(o, x, y, s) { if (s === 2) { o.hold = false; return; } if (s) return; if (o.st === 'pull') { o.hold = true; return; } if (o.st !== 'hang') return; if (y > Y + HH + 20) { if (Math.abs(x - E.vw / 2) < 60) cable.go(o); return; } const i = Math.round((x - X - TX[0]) / (TX[1] - TX[0]) * (SL + 1)); if (i >= 1 && i <= SL && y > Y) { o.cur = i; cable.tog(o, i); } },
    draw(o) {
      for (let i = 0; i < 9; i++) box(X + 4, Y + 4 + i * 18, W - 8, 18, ['#5aa8ec', '#6fbdf2', '#8bd0f5', '#a9dff6', '#c6ebf4', '#a8ccd8', '#7ca8b8', '#507c94', '#345a78'][i]); for (let i = 0; i < 8; i++) { const x = (FX.hash(i) * 300 + E.now * 6) % 160; box(X + 59 + x, Y + 128 + (i % 3) * 9, 24, 5, '#e8f4fa'); }
      for (const [a, b] of [[4, 58], [242, 296]]) { box(X + a, Y + DECK + 3, b - a, HH - DECK - 7, '#54483c'); box(X + a, Y + DECK + 3, b - a, 5, '#5cb04a'); box(X + a, Y + DECK + 2, b - a, 2, '#a8e05a'); }
      for (const t of TX) { box(X + t - 6, Y + 18, 13, 110, INK); box(X + t - 5, Y + 19, 4, 108, '#a89fae'); box(X + t + 2, Y + 19, 4, 108, '#81788a'); for (const q of [20, 56, 92]) box(X + t - 5, Y + q, 11, 5, '#e2a23c'); }
      const red = o.T > .84 ? '#ff6a5a' : '#fff2d0', cy = x => Y + sagY(x, o.T); for (let x = TX[0]; x <= TX[1]; x++) { box(X + x, cy(x) - 1, 1, 4, INK); box(X + x, cy(x), 1, 2, red); } line(X + 8, Y + DECK, X + TX[0], Y + 23, red, 2); line(X + 292, Y + DECK, X + TX[1], Y + 23, red, 2);
      if (o.st === 'pull') { box(X + 112, Y + 48, 76, 1, '#a8ff8a'); box(X + 112, Y + 48 + 19, 76, 1, '#a8ff8a'); for (let q = 0; q < 76; q += 6) box(X + 112 + q, Y + 57, 2, 1, '#a8ff8a88'); }
      else {
        const f = o.st === 'fall' ? Math.min(1, o.tm * 1.6) : 0, dy = x => { if (!o.bad || o.st !== 'fall') { if (o.st === 'test') { const [a, b] = gapAt(o, o.tr); if (x > sx(a) && x < sx(b) && b - a > 1) return Math.sin((x - sx(a)) / (sx(b) - sx(a)) * 3.14) * (b - a - 1) * 3; } return 0; } const [a, b] = o.bad; return x > sx(a) && x < sx(b) ? Math.sin((x - sx(a)) / (sx(b) - sx(a)) * 3.14) * 34 * f : 0; };
        for (let x = TX[0]; x <= TX[1]; x++) { const d = dy(x), hot = o.bad && x > sx(o.bad[0]) && x < sx(o.bad[1]); box(X + x, Y + DECK + d - 1, 1, 6, INK); box(X + x, Y + DECK + d, 1, 4, hot ? '#ff7a6a' : x % 6 < 1 ? '#5e3018' : '#c58a48'); }
        for (let i = 1; i <= SL; i++) { const x = X + sx(i), y0 = cy(sx(i)); if (o.h[i]) { box(x - 1, y0 + 2, 3, Y + DECK - y0 - 2, INK); box(x, y0 + 2, 1, Y + DECK - y0 - 2, '#fff'); } else if (o.st === 'hang') for (let y = y0 + 5; y < Y + DECK - 3; y += 6) box(x, y, 1, 2, '#ffffff'); if (o.st === 'hang' && i === o.cur) { const y = Y + DECK + 12 + Math.round(Math.sin(E.now * 5)); for (let q = 0; q < 5; q++) box(x - q, y + q, q * 2 + 1, 1, '#ffe066'); } }
        if (o.tr) { const x = X + o.tr, y = Y + DECK + dy(o.tr) + (o.st === 'fall' ? f * 2 : 0); box(x - 13, y - 17, 27, 13, INK); box(x - 12, y - 16, 16, 11, '#e8794a'); box(x + 5, y - 13, 8, 8, '#cfdcea'); for (const q of [-7, 7]) { disc(x + q, y - 4, 3, INK); disc(x + q, y - 4, 1, '#cfdcea'); } }
        if (o.st === 'hang') { text('행어', X + 116, Y + 150, { a: 'r' }); for (let i = 0; i < 5; i++) box(X + 124 + i * 9, Y + 151, 5, 11, i < cable.left(o) ? '#fff' : '#33405e'); const y = Y + HH + 24; panel(E.vw / 2 - 52, y, 104, 28, '#c2542e', '#ffe08a'); text(E.touch ? '건너 보기' : '건너 보기 X', E.vw / 2, y + 8, { a: 'c' }); }
      }
      title(o.st === 'pull' ? '주케이블을 당겨 알맞게 걸어요' : '행어로 길을 케이블에 매달아요', o.st === 'pull' ? E.touch ? '화면을 눌러 당기고, 초록 선 사이에서 떼요' : 'Z를 눌러 당기고, 초록 선 사이에서 떼요' : E.touch ? '매달 곳을 눌러요. 트럭이 건너야 해요' : '매달 곳을 누르거나, 좌우로 고르고 Z를 눌러요', o.end ? '트럭이 무사히 건넜어요' : o.note);
    },
  };

  const ALL = { sig, farm, cable };
  return {
    open(id, then) { L = { id, then, ...ALL[id].open() }; for (const k in key) key[k] = false; SND.play('build'); at(); }, get on() { return !!L; }, get s() { return L; },
    step(dt) { ALL[L.id].step(L, dt); if (L.end && (L.end += dt) > 1.7) { const f = L.then; L = null; for (const k in key) key[k] = false; f(); } },
    key(k) { if (!L.end) ALL[L.id].key(L, k); }, ptr(x, y, s) { if (L && (!L.end || s === 2)) ALL[L.id].ptr(L, x, y, s); },
    draw() { at(); shade(.7); panel(X, Y, W, HH, '#241a2a', { sig: '#b48cff', farm: '#8cf07a', cable: '#4fdcff' }[L.id]); ALL[L.id].draw(L); },
    chain, link, hill,
  };
}
