// 손으로 푸는 문제: 신호 잇기와 등대 불빛(정보통신), 유전자 재조합(생명), 현수교 놓기(건설), 배달 길 찾기(수송).
// 화면 가운데 판에서 풀고, 정해 둔 정답 자리 없이 계산한 결과로 되는지 안 되는지 갈려요.
function makeLabs(E) {
  const { box, text, panel, shade, key, FX, SND } = E, INK = '#1b1220', W = 300, HH = 168, clamp = (v, a, b) => Math.max(a, Math.min(b, v)); let L = null, X = 0, Y = 0;
  const at = () => { X = Math.round(E.vw / 2 - W / 2); Y = Math.max(46, Math.round(E.vh / 2 - 84)); };
  const line = (x0, y0, x1, y1, c, t = 1) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); for (let i = 0; i <= n; i++) box(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, t, t, c); };
  const disc = (x, y, r, c) => { for (let i = -r; i <= r; i++) { const h = Math.sqrt(r * r - i * i); box(x + i, y - h, 1, h * 2 + 1, c); } };
  const title = (a, b, c) => { text(a, E.vw / 2, Y - 34, { a: 'c', b: 1, c: '#ffe066' }); text(b, E.vw / 2, Y - 17, { a: 'c' }); if (c) text(c, E.vw / 2, Y + HH + 6, { a: 'c', b: 1, c: L.good || L.ok ? '#a8ff8a' : '#ffc7a8' }); };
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

  // ───── 유전자 재조합: 효소로 거미줄 유전자를 잘라 고리 DNA에 잇고 세균에 넣어요 ─────
  // 효소마다 자르는 무늬가 달라요. 자른 조각과 끝 모양은 무늬의 자리로 계산해요. 어느 효소가 맞는지는 열 때마다 바뀌어요
  const EC = [['#ff8a6a', '#b8382c'], ['#6ff4ff', '#1880b0'], ['#ffe066', '#b0781c']], G0 = 112, G1 = 190, CUTS = [[94, 208], [66, 150], [236]], TILE = i => 94 + i * 56, TY = 140, RX = 150, RY = 84;
  const mark = (i, x, y, r = 4) => { for (const [k, c] of [[r + 1, INK], [r, EC[i][0]]]) { if (i === 0) for (let q = -k; q <= k; q++) box(x - (q + k) / 2, y + q, q + k + 1, 1, c); else if (i === 1) box(x - k, y - k, k * 2 + 1, k * 2 + 1, c); else disc(x, y, k, c); } };
  const BASE = ['#5aa8ec', '#e2a23c', '#74b83c', '#d8605a'], snips = (x, y, i, open) => { for (const s of [-1, 1]) { line(x, y, x + s * open, y - 9, '#fff', 2); disc(x - s * 4, y + 7, 3, EC[i][1]); disc(x - s * 4, y + 7, 1, '#1b1220'); } };
  const strand = (a, b, x0, y, col) => { for (let x = a; x < b; x++) { const w = Math.round(Math.sin(x * .09 + E.now * 1.6) * 1.2), on = x >= G0 && x < G1, X1 = X + x0 + x, Y1 = Y + y + w; if (x % 5 === 2) { box(X1, Y1 - 6, 2, 6, on ? '#fff' : BASE[FX.hash(x) * 4 | 0]); box(X1, Y1, 2, 7, on ? '#cda8ff' : BASE[FX.hash(x + 7) * 4 | 0]); } box(X1, Y1 - 9, 1, 3, on ? '#e8d8ff' : col); box(X1, Y1 + 7, 1, 3, on ? '#a07af0' : col); } };
  const web = (x, y, r) => { for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3, b = a + Math.PI / 3; line(x, y, x + Math.cos(a) * r, y + Math.sin(a) * r, '#fff'); for (const k of [.5, .9]) line(x + Math.cos(a) * r * k, y + Math.sin(a) * r * k, x + Math.cos(b) * r * k, y + Math.sin(b) * r * k, '#d8c8ff'); } };
  const ringOf = (cx, cy, r, gap, full, k = 1) => { for (let a = 0; a < 6.283; a += .55 / r) { const d = Math.abs(((a + 1.571 + 3.1416) % 6.283) - 3.1416), inG = d < .62, c = Math.cos(a), s = Math.sin(a); if (inG && !full && gap > 0 && d < gap) continue; const g = inG && full; for (const q of [0, -8 * k]) box(cx + c * (r + q), cy + s * (r + q), 2, 2, g ? '#e8d8ff' : '#58d8b8'); if ((a * r / 5 | 0) !== ((a - .55 / r) * r / 5 | 0)) line(cx + c * r, cy + s * r, cx + c * (r - 7 * k), cy + s * (r - 7 * k), g ? '#cda8ff' : BASE[(a * 9 | 0) % 4]); } };
  const cell = (x, y, w, h, t) => { for (let i = -w; i <= w; i++) { const u = Math.max(0, Math.abs(i) - (w - h)) / h, q = Math.sqrt(Math.max(0, 1 - u * u)) * h; box(x + i, y - q - 1, 1, q * 2 + 2, INK); box(x + i, y - q, 1, q * 2, '#3f9a5a'); box(x + i, y - q, 1, Math.max(1, q * .5), '#8cdc6a'); box(x + i, y + q * .6, 1, q * .4, '#2c6b4a'); } for (let i = 0; i < w * 1.1; i++) box(x - w * .5 + i, y + h * .2 + Math.sin(i * .7 + t) * h * .28, 2, 1, '#e2f6a8'); };
  const gene = {
    open() { const m = [0, 1, 2].sort(() => Math.random() - .5), a = [-90, 28, 146].sort(() => Math.random() - .5); return { st: 'cut', cur: 1, tm: 0, sites: m.map(i => CUTS[i]), ring: a, cut: null, ringCut: null, note: '', px: 0, py: 0 }; },
    split(o, i) { const S = o.sites[i], a = S.filter(x => x <= G0), b = S.filter(x => x >= G1); return S.some(x => x > G0 && x < G1) ? 'split' : a.length && b.length ? 'ok' : 'half'; },
    use(o, i) { o.cur = i; if (o.busy) return; if (o.st === 'cut') { o.cut = i; o.busy = 'snip'; o.tm = 0; o.note = ''; SND.play('swing'); } else if (o.st === 'ring') { o.ringCut = i; o.busy = 'snip'; o.tm = 0; o.note = ''; SND.play('swing'); } },
    to(o, st) { o.st = st; o.busy = null; o.tm = 0; o.px = o.py = 0; },
    drop(o) { const y = o.st === 'join' ? 34 : 0; if (o.st === 'join') { if (Math.hypot(o.px, o.py - y) > 24) { o.px = o.py = 0; return; } o.tm = 0; o.busy = o.cut === o.ringCut ? 'fit' : 'miss'; o.px = 0; o.py = y; SND.play(o.busy === 'fit' ? 'clang' : 'no'); if (o.busy === 'miss') o.note = '끝 모양이 서로 달라 이어지지 않아요'; } else if (o.st === 'cell') { if (Math.hypot(o.px - 130, o.py) > 44) { o.px = o.py = 0; return; } gene.to(o, 'grow'); SND.play('job'); } },
    step(o, dt) {
      if (o.end) return; o.tm += dt; o.ok = o.busy === 'good' || o.busy === 'fit'; if (o.auto) { const [tx, ty] = o.st === 'join' ? [0, 34] : [130, 0], d = Math.hypot(tx - o.px, ty - o.py), v = 190 * dt; if (d <= v) { o.px = tx; o.py = ty; o.auto = false; gene.drop(o); } else { o.px += (tx - o.px) / d * v; o.py += (ty - o.py) / d * v; } }
      if (o.st === 'cut' && o.busy) { const r = gene.split(o, o.cut); if (o.busy === 'snip' && o.tm > .7) { o.busy = r === 'ok' ? 'good' : 'bad'; o.tm = 0; if (r !== 'ok') { SND.play('no'); o.note = r === 'split' ? '거미줄 유전자가 둘로 잘렸어요' : '한쪽만 잘려서 조각이 떨어지지 않아요'; } else { SND.play('pick'); o.note = '거미줄 유전자가 통째로 나왔어요'; } } else if (o.busy === 'good' && o.tm > 1.4) { gene.to(o, 'ring'); o.note = ''; } else if (o.busy === 'bad' && o.tm > 1.7) { o.busy = null; o.cut = null; } }
      else if (o.st === 'ring' && o.busy && o.tm > 1.1) { gene.to(o, 'join'); }
      else if (o.st === 'join') { if (o.busy === 'miss' && o.tm > 1.6) { gene.to(o, 'ring'); o.ringCut = null; } else if (o.busy === 'fit') { if (!o.note.includes('연결') && o.tm > .3) { o.note = '연결 효소가 이음새를 붙였어요'; SND.play('build'); } if (o.tm > 1.7) { gene.to(o, 'cell'); o.note = ''; } } }
      else if (o.st === 'grow') { const n = Math.min(3, o.tm / 1.1 | 0); if (n !== o.n) { o.n = n; if (n) SND.play('orb', n * 4); } if (o.tm > 5) win(); }
    },
    key(o, k) { if (o.busy) return; if (o.st === 'cut' || o.st === 'ring') { if (k === 'l' || k === 'r') { o.cur = (o.cur + (k === 'r' ? 1 : 2)) % 3; SND.play('pop'); } else if (k === 'atk') gene.use(o, o.cur); } else if ((o.st === 'join' || o.st === 'cell') && k === 'atk') { o.px = o.py = 0; o.auto = true; } },
    ptr(o, x, y, s) {
      if (s === 2) { if (!o.drag) return; const d = o.drag; o.drag = null; if (d.i === undefined) gene.drop(o); else if (d.my < Y + 116 && d.my > Y - 4 || !d.moved) gene.use(o, d.i); return; } if (o.busy || o.auto) return;
      if (s === 0) { if (o.st === 'cut' || o.st === 'ring') { const i = [0, 1, 2].find(i => Math.abs(x - X - TILE(i)) < 25 && Math.abs(y - Y - TY) < 22); if (i !== undefined) { o.cur = i; o.drag = { i, mx: x, my: y, x, y }; SND.play('pop'); } } else if (o.st === 'join' ? Math.abs(x - X - RX) < 62 && Math.abs(y - Y - 20) < 22 : o.st === 'cell' && Math.hypot(x - X - 78, y - Y - RY) < 40) o.drag = { x, y, mx: x, my: y }; return; }
      const d = o.drag; if (!d) return; d.mx = x; d.my = y; if (Math.hypot(x - d.x, y - d.y) > 8) d.moved = true; if (d.i === undefined) { o.px = x - d.x; o.py = y - d.y; }
    },
    piece(o, x, y) { strand(o.sites[o.cut].filter(q => q <= G0).pop(), o.sites[o.cut].find(q => q >= G1), x - 151, y, '#58d8b8'); const w = 57; mark(o.cut, X + x - w - 2, Y + y, 4); mark(o.cut, X + x + w + 2, Y + y, 4); },
    tiles(o) { for (const i of [0, 1, 2]) { if (o.drag && o.drag.i === i && o.drag.moved) continue; const x = X + TILE(i), y = Y + TY, on = i === o.cur; panel(x - 23, y - 18, 46, 36, on ? '#4a3a72' : '#2a2444', on ? '#fff' : EC[i][1]); snips(x - 9, y + 1, i, 5); mark(i, x + 11, y, 5); } if (o.drag && o.drag.i !== undefined && o.drag.moved) { snips(o.drag.mx, o.drag.my, o.drag.i, 6 + Math.sin(E.now * 12) * 2); mark(o.drag.i, o.drag.mx + 15, o.drag.my, 4); } },
    draw(o) {
      for (let i = 0; i < 8; i++) box(X + 4, Y + 4 + i * 20, W - 8, 20, ['#142c3c', '#163244', '#18384a', '#1a3e50', '#1c4456', '#1a3c4e', '#183444', '#162c3a'][i]); for (let i = 0; i < 18; i++) { const t = (E.now * .06 + FX.hash(i)) % 1; box(X + 8 + FX.hash(i + 40) * 282, Y + 160 - t * 150, 2, 2, '#2f6a78'); }
      const t = o.tm; let a = '', b = '';
      if (o.st === 'cut') {
        a = '거미줄 유전자만 통째로 잘라 내요'; b = E.touch ? '가위를 DNA로 끌어요. 가위는 같은 무늬만 잘라요' : '가위를 DNA로 끌거나, 좌우로 고르고 Z를 눌러요. 가위는 같은 무늬만 잘라요';
        const y = 58, S = o.cut === null ? [] : o.sites[o.cut], open = o.busy === 'snip' ? Math.max(0, t - .35) * 20 : o.busy ? 7 : 0, E0 = [10, ...S, 290]; for (let i = 0; i < E0.length - 1; i++) { const off = (i - (E0.length - 2) / 2) * open, up = o.busy === 'good' && i === 1 ? -Math.min(1, t * 1.6) * 14 : 0; const c = '#58d8b8'; strand(E0[i] + (off ? 1 : 0), E0[i + 1] - (off ? 1 : 0), off, y + up, c); if (E0[i] <= G0 && E0[i + 1] >= G1) { web(X + 151 + off, Y + y + up - 21, 8); } }
        o.sites.forEach((L, i) => L.forEach(x => { const off = open && i === o.cut ? 0 : S.length ? (E0.findIndex(e => e > x) - 1 - (E0.length - 2) / 2) * open : 0; mark(i, X + x + off, Y + y + 21, 4); box(X + x + off, Y + y - 10, 1, 27, EC[i][0]); if (o.busy === 'snip' && i === o.cut) snips(X + x, Y + y - 14 + Math.min(1, t * 3) * 10, i, t < .4 ? 7 : 2); })); gene.tiles(o);
      } else if (o.st === 'ring' || o.st === 'join') {
        const cut = o.ringCut !== null, k = cut ? o.st === 'join' ? 1 : clamp((t - .35) / .6, 0, 1) : 0, rot = cut ? (-90 - o.ring[o.ringCut]) * k : 0; a = o.st === 'ring' ? '세균의 고리 DNA를 잘라 자리를 만들어요' : '유전자를 빈자리에 끼워요'; b = o.st === 'ring' ? E.touch ? '어떤 가위로 잘라야 끝 모양이 맞을까요?' : '어떤 가위로 잘라야 끝 모양이 맞을까요? 좌우로 고르고 Z를 눌러요' : E.touch ? '유전자를 고리로 끌어요' : '유전자를 고리로 끌거나 Z를 눌러요';
        const y0 = o.st === 'join' ? RY + 10 : RY - 4, fit = o.busy === 'fit' && t > .25, R = o.st === 'join' ? 42 : 30; ringOf(X + RX, Y + y0, R, k * .62, fit); o.ring.forEach((d, i) => { if (cut && i === o.ringCut) { for (const s of [-1, 1]) { const q = (d + rot) * Math.PI / 180 + s * .66 * k; if (!fit) mark(i, X + RX + Math.cos(q) * (R - 3), Y + y0 + Math.sin(q) * (R - 3), 4); } } else { const q = (d + rot) * Math.PI / 180; mark(i, X + RX + Math.cos(q) * (R - 3), Y + y0 + Math.sin(q) * (R - 3), 4); } });
        if (cut && o.st === 'ring' && t < .5) { const q = o.ring[o.ringCut] * Math.PI / 180; snips(X + RX + Math.cos(q) * R, Y + y0 + Math.sin(q) * R - 8, o.ringCut, 6); } if (o.st === 'ring') { gene.piece(o, RX, 17); gene.tiles(o); } else if (!fit) gene.piece(o, RX + o.px + (o.busy === 'miss' ? Math.sin(t * 50) * 3 * Math.max(0, 1 - t * 2) : 0), 20 + o.py); else { web(X + RX, Y + y0 - R - 11, 7); for (let i = 0; i < 10; i++) { const q = i * .63 + t; box(X + RX + Math.cos(q) * (R + 6 + t * 12), Y + y0 + Math.sin(q) * (R + 6 + t * 12), 2, 2, '#fff6b0'); } }
      } else if (o.st === 'cell') {
        a = '완성한 고리를 세균에 넣어요'; b = E.touch ? '고리를 세균으로 끌어요' : '고리를 세균으로 끌거나 Z를 눌러요'; cell(X + 212, Y + RY, 50, 28, E.now * 3); if (!o.px && !o.py) for (let i = 0; i < 3; i++) for (let q = 0; q < 5; q++) box(X + 122 + i * 10 + q + (E.now * 8 | 0) % 4, Y + RY - 4 + q, 1, 9 - q * 2, '#ffe066'); ringOf(X + 78 + o.px, Y + RY + o.py, 28, 0, true); web(X + 78 + o.px, Y + RY + o.py, 8);
      } else {
        a = '세균이 늘어나며 거미줄 실을 만들어요'; const n = Math.min(3, t / 1.1 | 0), u = Math.min(1, t / 1.1 - n), m = 2 ** n, cols = [1, 2, 2, 4][n], rows = m / cols, w = [50, 32, 30, 20][n], h = [28, 18, 17, 12][n], cw = [0, 74, 72, 48][n], ch = [0, 0, 48, 62][n], pop = n ? .7 + .3 * Math.min(1, u * 4) : 1;
        for (let i = 0; i < m; i++) { const x = X + 104 + (i % cols - (cols - 1) / 2) * cw, y = Y + 84 + ((i / cols | 0) - (rows - 1) / 2) * ch; cell(x, y, Math.round(w * pop), Math.round(h * pop), E.now * 3 + i); ringOf(x + w * .3, y - 1, Math.max(5, h * .42), 0, true, .35); if (n > 1) { const L = clamp((t - 2.2) / 1.6, 0, 1); for (let q = 0; q < 70 * L; q++) { const v = q / 70; box(x + (X + 246 - x) * v, y + (Y + 84 - y) * v + Math.sin(v * 9 + i + E.now * 3) * 5 * (1 - v), 1, 1, '#fff'); } } }
        const L = clamp((t - 2.4) / 2.4, 0, 1); box(X + 231, Y + 54, 31, 6, INK); box(X + 232, Y + 55, 29, 4, '#c58a48'); box(X + 231, Y + 108, 31, 6, INK); box(X + 232, Y + 109, 29, 4, '#c58a48'); box(X + 244, Y + 60, 5, 48, '#8f5532'); const z = Math.round(12 * L); if (z) { box(X + 246 - z - 1, Y + 62, z * 2 + 3, 44, INK); for (let q = 0; q < 42; q++) box(X + 246 - z, Y + 63 + q, z * 2 + 1, 1, ['#fff', '#e8e0ff', '#c8b8f0'][(q + (E.now * 10 | 0)) % 3]); }
      }
      title(a, b, o.end ? '거미줄처럼 질긴 실을 얻었어요' : o.note);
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

  // ───── 등대 불빛: 약속한 부호로 말을 보내고, 잡음 섞인 답장을 기준선으로 읽어요 ─────
  // 부호표와 잡음은 열 때마다 바뀌어요. 보낸 부호는 부호표로 그대로 풀어서 건너편이 읽은 말을 보여 줘요
  const WORDS = ['전차', '배', '출발', '멈춤'], WX = 12, WY = 16, WH = 86, SLOT = 46, LX = i => 136 + i * 24 + (i > 2 ? 14 : 0), LY = 98;
  const glyph = (k, x, y) => {
    if (k === 0) { box(x - 11, y - 7, 23, 13, INK); box(x - 10, y - 6, 21, 11, '#e8794a'); box(x - 10, y - 6, 21, 3, '#ffb68a'); for (const q of [-7, -1, 5]) box(x + q, y - 2, 4, 4, '#d9ffff'); box(x - 8, y + 6, 5, 2, '#cfdcea'); box(x + 4, y + 6, 5, 2, '#cfdcea'); }
    else if (k === 1) { box(x - 1, y - 9, 2, 10, '#cfdcea'); for (let i = 0; i < 8; i++) box(x + 1, y - 9 + i, i, 1, '#fff'); for (let i = 0; i < 6; i++) box(x - 11 + i, y + 1 + i, 23 - i * 2, 1, i < 2 ? '#8fd4ff' : '#3f8fd6'); }
    else if (k === 2) { box(x - 9, y - 2, 10, 5, '#8cf07a'); for (let i = 0; i < 9; i++) box(x + 1 + i, y - 8 + i, 1, 17 - i * 2, '#8cf07a'); }
    else if (k === 3) for (let i = -8; i <= 8; i++) { const w = 8 - Math.max(0, Math.abs(i) - 4); box(x - w, y + i, w * 2 + 1, 1, Math.abs(i) < 2 && 1 ? '#fff' : '#ff6a5a'); }
    else text('?', x, y - 7, { a: 'c', b: 1, c: '#ff8a7a' });
  };
  const bulb = (x, y, on, r = 7) => { if (on) for (const [k, a] of [[r + 6, '#ffe06622'], [r + 3, '#ffe06644']]) disc(x, y, k, a); disc(x, y, r + 1, INK); disc(x, y, r, on ? '#ffe066' : '#3a3f63'); disc(x - 2, y - 2, Math.max(1, r / 3 | 0), on ? '#fff' : '#5c628c'); box(x - 3, y + r + 1, 7, 4, '#77859f'); };
  const lamp = {
    open() {
      const all = [1, 2, 3, 4, 5, 6].sort(() => Math.random() - .5).slice(0, 4).map(n => [n >> 2 & 1, n >> 1 & 1, n & 1]), back = [...all[1], ...all[3]], r = (a, b) => a + Math.random() * (b - a); let one = 0, zero = 0; const lv = back.map(b => b ? (one++ ? r(.68, .88) : .6) : zero++ ? r(.12, .3) : .39);
      return { st: 'send', code: all, bit: [0, 0, 0, 0, 0, 0], cur: 0, back, lv, wave: lv.map(v => Array.from({ length: SLOT }, () => clamp(v + (Math.random() - .5) * .26, .02, .98))), T: .2, tm: 0, ok: 0, note: '' };
    },
    read: (o, b) => [0, 3].map(i => o.code.findIndex(c => c.every((v, k) => v === b[i + k]))), bits: o => o.lv.map(v => v > o.T ? 1 : 0),
    tog(o, i) { o.bit[i] ^= 1; o.cur = i; o.note = ''; SND.play(o.bit[i] ? 'pick' : 'pop'); },
    go(o) { if (o.st !== 'send') return; o.st = 'flash'; o.tm = 0; o.n = -1; o.note = ''; SND.play('charge'); },
    step(o, dt) {
      if (o.end) return; o.tm += dt;
      if (o.st === 'flash') { const n = Math.min(6, o.tm / .3 | 0); if (n !== o.n) { o.n = n; if (o.bit[n]) SND.play('orb', n * 2); } if (o.tm > 2 && !o.got) { o.got = lamp.read(o, o.bit); const ok = o.got[0] === 0 && o.got[1] === 2; SND.play(ok ? 'level' : 'no'); o.good = ok; o.note = ok ? '건너편이 우리 말을 알아들었어요' : o.got.includes(-1) ? '부호표에 없는 부호가 있어요' : `건너편에는 '${WORDS[o.got[0]]} ${WORDS[o.got[1]]}'으로 읽혔어요`; } if (o.tm > 3.9) { const ok = o.good; o.good = false; o.got = null; o.st = ok ? 'read' : 'send'; o.tm = 0; o.note = ''; } }
      else if (o.st === 'read') { const d = (key.jump ? 1 : 0) - (key.d ? 1 : 0); if (d) o.T = clamp(o.T + d * .42 * dt, .04, .96); const b = lamp.bits(o), ok = b.every((v, i) => v === o.back[i]); if (d || o.drag) { o.ok = 0; o.note = ''; o.moved = true; } else if (ok) { o.note = ''; if ((o.ok += dt) > .8) win(); } else if (o.moved) o.note = b.some((v, i) => v && !o.back[i]) ? '잡음까지 켜짐으로 읽었어요' : '약한 빛을 꺼짐으로 읽었어요'; }
    },
    key(o, k) { if (o.st !== 'send') return; if (k === 'l' || k === 'r') { o.cur = (o.cur + (k === 'r' ? 1 : 5)) % 6; SND.play('pop'); } else if (k === 'atk') lamp.tog(o, o.cur); else if (k === 's0') lamp.go(o); },
    ptr(o, x, y, s) { if (s === 2) { o.drag = false; return; } if (o.st === 'send' && s === 0) { if (y > Y + HH + 20) { if (Math.abs(x - E.vw / 2) < 60) lamp.go(o); return; } const i = [0, 1, 2, 3, 4, 5].find(i => Math.abs(x - X - LX(i)) < 12 && Math.abs(y - Y - LY) < 24); if (i !== undefined) lamp.tog(o, i); } else if (o.st === 'read') { if (s === 0 && y > Y - 6 && y < Y + HH) o.drag = true; if (o.drag) o.T = clamp((Y + WY + WH - y) / WH, .04, .96); } },
    draw(o) {
      box(X + 4, Y + 4, W - 8, HH - 8, '#15143a'); let a, b;
      if (o.st !== 'read') {
        a = '불빛으로 전차를 불러요'; b = o.st === 'flash' ? '' : E.touch ? '부호표를 보고 전구를 눌러 켜고 꺼요' : '부호표를 보고 전구를 누르거나, 좌우로 고르고 Z를 눌러요'; panel(X + 9, Y + 9, 98, HH - 18, '#241d4c', '#8a7ad8');
        o.code.forEach((c, i) => { const y = Y + 30 + i * 36; glyph(i, X + 27, y); c.forEach((v, k) => bulb(X + 54 + k * 18, y - 1, v, 5)); });
        [0, 2].forEach((k, i) => { const x = X + 160 + i * 86; glyph(k, x, Y + 26); text(WORDS[k], x, Y + 40, { a: 'c', b: 1 }); if (o.got) { const ok = o.got[i] === k; panel(x - 20, Y + 122, 40, 32, ok ? '#1e4a34' : '#4a1e2c', ok ? '#8cf07a' : '#ff8a7a'); glyph(o.got[i], x, Y + 138); } });
        for (const x of [124, 210]) { box(X + x, Y + 74, 72, 1, '#6a60b4'); box(X + x, Y + 74, 1, 4, '#6a60b4'); box(X + x + 71, Y + 74, 1, 4, '#6a60b4'); }
        o.bit.forEach((v, i) => { const on = o.st === 'flash' ? v && (o.tm > 1.8 || i === o.n) : v; bulb(X + LX(i), Y + LY, on); if (o.st === 'send' && i === o.cur) { const y = Y + LY + 18 + Math.round(Math.sin(E.now * 5)); for (let q = 0; q < 5; q++) box(X + LX(i) - q, y + q, q * 2 + 1, 1, '#ffe066'); } });
        if (o.st === 'send') { const y = Y + HH + 24; panel(E.vw / 2 - 52, y, 104, 28, '#c2542e', '#ffe08a'); text(E.touch ? '불빛 보내기' : '불빛 보내기 X', E.vw / 2, y + 8, { a: 'c' }); }
      } else {
        a = '흔들리는 답장을 읽어요'; b = E.touch ? '기준선을 끌어 켜짐과 꺼짐을 갈라요' : '기준선을 끌거나 위아래로 옮겨 켜짐과 꺼짐을 갈라요'; const y = v => Y + WY + WH - v * WH, bits = lamp.bits(o), got = lamp.read(o, bits); box(X + WX, Y + WY, SLOT * 6, WH, '#0d0c26'); for (let i = 1; i < 6; i++) box(X + WX + i * SLOT, Y + WY, 1, WH, i === 3 ? '#6a60b4' : '#2c2860');
        o.wave.forEach((w, i) => w.forEach((v, q) => { const j = (q + (E.now * 16 | 0)) % SLOT, h = w[j] * WH, x = X + WX + i * SLOT + q; if (q > 1) { box(x, Y + WY + WH - h, 1, h, bits[i] ? '#6a5414' : '#1f2550'); box(x, Y + WY + WH - h, 1, 3, bits[i] ? '#ffe066' : '#8fa4e0'); } }));
        const ty = Math.round(y(o.T)); for (let q = 0; q < SLOT * 6; q += 8) box(X + WX + q, ty, 5, 2, '#fff'); for (const x of [X + WX - 5, X + WX + SLOT * 6 - 3]) panel(x, ty - 6, 10, 14, '#c2542e', '#ffe08a');
        bits.forEach((v, i) => { bulb(X + WX + i * SLOT + 23, Y + 114, v, 5); }); got.forEach((k, i) => { const x = X + WX + SLOT * (1.5 + i * 3), ok = o.end; panel(x - 40, Y + 130, 80, 28, ok ? '#1e4a34' : '#241d4c', ok ? '#8cf07a' : '#6a60b4'); if (k >= 0) glyph(k, x - 20, Y + 144); text(k < 0 ? '없는 부호' : WORDS[k], k < 0 ? x : x + 12, Y + 138, { a: 'c', c: k < 0 ? '#c9bfe0' : '#fff' }); });
      }
      title(a, b, o.end ? '배가 멈췄대요. 이제 전차가 와요' : o.note);
    },
  };

  // ───── 배달 길 찾기: 끊긴 길을 피해, 정해진 연료로 세 곳을 모두 들러요 ─────
  // 지도는 열 때마다 바뀌어요. 가장 가까운 곳부터 가면 연료가 모자라는 지도만 골라요
  const NC = 5, NR = 3, NX = i => 34 + (i % NC) * 50, NY = i => 32 + (i / NC | 0) * 52, NB = i => [i % NC > 0 && i - 1, i % NC < NC - 1 && i + 1, i >= NC && i - NC, i < NC * (NR - 1) && i + NC].filter(q => q !== false), EK = (a, b) => Math.min(a, b) * 100 + Math.max(a, b);
  const far = (cut, s) => { const d = { [s]: 0 }, q = [s]; for (const a of q) for (const b of NB(a)) if (!cut.has(EK(a, b)) && d[b] === undefined) { d[b] = d[a] + 1; q.push(b); } return d; };
  const orders = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
  function cityMap() {
    const E0 = []; for (let i = 0; i < NC * NR; i++) for (const b of NB(i)) if (b > i) E0.push(EK(i, b));
    for (let t = 0; t < 4000; t++) {
      const cut = new Set(E0.slice().sort(() => Math.random() - .5).slice(0, 7)), s = 10, ds = far(cut, s); if (Object.keys(ds).length < NC * NR) continue; const G = [...Array(15).keys()].filter(i => i !== s).sort(() => Math.random() - .5).slice(0, 3), D = G.map(q => far(cut, q)), len = o => ds[G[o[0]]] + D[o[0]][G[o[1]]] + D[o[1]][G[o[2]]], best = Math.min(...orders.map(len));
      const near = Math.min(...orders.filter(o => ds[G[o[0]]] === Math.min(...G.map(g => ds[g])) && D[o[0]][G[o[1]]] <= D[o[0]][G[o[2]]]).map(len)); if (best >= 8 && best <= 11 && near > best) return { cut, s, G, fuel: best };
    } return { cut: new Set(), s: 10, G: [2, 9, 14], fuel: 8 };
  }
  const box1 = (x, y, z = 5) => { box(x - z - 1, y - z - 1, z * 2 + 3, z * 2 + 3, INK); box(x - z, y - z, z * 2 + 1, z * 2 + 1, '#8cf07a'); box(x - z, y - z, z * 2 + 1, 3, '#d8ffc8'); box(x - 1, y - z + 4, 3, 4, '#1e4a34'); box(x - 2, y - z - 3, 5, 2, '#cfdcea'); };
  const route = {
    open: () => { const m = cityMap(); return { ...m, way: [m.s], x: NX(m.s), y: NY(m.s), out: 0, note: '' }; }, left: o => o.fuel - o.way.length + 1, need: o => o.G.filter(q => !o.way.includes(q)),
    move(o, n) {
      const a = o.way[o.way.length - 1]; if (n === a || !NB(a).includes(n)) return false; if (o.cut.has(EK(a, n))) { o.note = '길이 끊겨 지나갈 수 없어요'; o.bump = n; SND.play('no'); return false; } if (route.left(o) <= 0) { SND.play('no'); return false; } const was = route.need(o).length; o.way.push(n); o.note = ''; const now = route.need(o).length; SND.play(now < was ? 'level' : 'pop');
      if (!now) { o.wait = .5; } else if (route.left(o) <= 0) { o.out++; SND.play('thud'); o.note = o.out > 1 ? '가까운 곳부터 가면 늘 짧을까요? 순서를 바꿔 봐요' : '연료가 떨어졌어요. 다른 길을 찾아봐요'; } return true;
    },
    undo(o) { if (o.way.length > 1 && !o.wait) { o.way.pop(); o.note = ''; SND.play('pop'); } }, clear(o) { if (!o.wait) { o.way = [o.s]; o.note = ''; SND.play('build'); } },
    step(o, dt) { const n = o.way[o.way.length - 1], k = Math.min(1, dt * 14); o.x += (NX(n) - o.x) * k; o.y += (NY(n) - o.y) * k; if (o.wait && !o.end && (o.wait -= dt) <= 0) win(); },
    key(o, k) { const a = o.way[o.way.length - 1], d = { l: a % NC > 0 ? -1 : 0, r: a % NC < NC - 1 ? 1 : 0, jump: a >= NC ? -NC : 0, d: a < NC * (NR - 1) ? NC : 0 }[k]; if (o.wait) return; if (d) route.move(o, a + d); else if (k === 'atk') route.undo(o); else if (k === 's0') route.clear(o); },
    ptr(o, x, y, s) {
      if (s === 2) { o.drag = false; return; } if (o.wait) return; if (s === 0 && y > Y + HH + 20) { if (x < E.vw / 2 && x > E.vw / 2 - 112) route.undo(o); else if (x < E.vw / 2 + 112) route.clear(o); return; } if (s === 0) o.drag = true; if (!o.drag) return;
      for (let i = 0; i < NC * NR; i++) if (Math.hypot(x - X - NX(i), y - Y - NY(i)) < (s ? 14 : 22) && i !== o.way[o.way.length - 1]) { if (s && i === o.bump && o.note) return; route.move(o, i); return; }
    },
    draw(o) {
      box(X + 4, Y + 4, W - 8, HH - 8, '#17163c'); for (let i = 0; i < NC - 1; i++) for (let j = 0; j < NR - 1; j++) for (let q = 0; q < 4; q++) { const x = X + 34 + i * 50 + 11 + (q % 2) * 15, y = Y + 32 + j * 52 + 11 + (q >> 1) * 16, h = FX.hash(i * 9 + j * 31 + q) * 5 | 0; box(x, y, 13, 13, '#0d0c26'); box(x + 1, y + 1, 11, 11, ['#2c2860', '#332e70', '#28245a', '#3a3480', '#2c2860'][h]); if (h % 2) box(x + 3, y + 3, 3, 3, '#ffb45a'); if (h > 2) box(x + 8, y + 7, 2, 3, '#4fe8ff'); }
      for (let i = 0; i < NC * NR; i++) for (const b of NB(i)) if (b > i) { const x0 = X + NX(i), y0 = Y + NY(i), x1 = X + NX(b), y1 = Y + NY(b), h = y0 === y1, c = o.cut.has(EK(i, b)), Q = (a, z, k, t) => h ? box(x0 + a, y0 - t, z - a, t * 2 + 1, k) : box(x0 - t, y0 + a, t * 2 + 1, z - a, k), L = h ? 50 : 52; if (!c) { Q(0, L, '#6a64a0', 4); for (let q = 9; q < L - 8; q += 9) Q(q, q + 4, '#c8c4ec', 0); } else { Q(0, 15, '#6a64a0', 4); Q(L - 15, L, '#6a64a0', 4); const x = (x0 + x1) / 2, y = (y0 + y1) / 2; for (let q = -3; q <= 3; q++) { box(x + q, y + q, 2, 2, '#ff6a5a'); box(x + q, y - q, 2, 2, '#ff6a5a'); } } }
      for (let i = 1; i < o.way.length; i++) { const a = o.way[i - 1], b = o.way[i]; line(X + NX(a) - 1, Y + NY(a) - 1, X + NX(b) - 1, Y + NY(b) - 1, '#ff9a4a', 3); }
      for (let i = 0; i < NC * NR; i++) { disc(X + NX(i), Y + NY(i), 5, '#0d0c26'); disc(X + NX(i), Y + NY(i), 4, o.way.includes(i) ? '#ff9a4a' : '#8c86bc'); }
      const a = o.way[o.way.length - 1]; if (!o.wait && !o.end && route.left(o) > 0) for (const b of NB(a)) if (!o.cut.has(EK(a, b)) && (E.now * 3 | 0) % 2) disc(X + NX(b), Y + NY(b), 2, '#fff');
      for (const q of o.G) { const x = X + NX(q), y = Y + NY(q), ok = o.way.includes(q); box(x - 1, y - 20, 3, 18, '#cfdcea'); disc(x, y - 22, 6, INK); disc(x, y - 22, 5, ok ? '#8cf07a' : '#4a4470'); disc(x, y - 22, 2, ok ? '#fff' : '#1b1220'); if (!ok) { const Y1 = y - 11 + Math.round(Math.sin(E.now * 4 + q)); text('!', x + 11, Y1 - 16, { a: 'c', b: 1, c: '#ffe066' }); } }
      { const x = Math.round(X + o.x), y = Math.round(Y + o.y); box(x - 12, y - 9, 25, 14, INK); box(x - 11, y - 8, 15, 12, '#e8794a'); box(x - 11, y - 8, 15, 3, '#ffb68a'); box(x + 5, y - 5, 7, 9, '#cfdcea'); box(x + 7, y - 3, 5, 3, '#3f7fd6'); for (const q of [-7, 6]) { disc(x + q, y + 5, 3, INK); disc(x + q, y + 5, 1, '#cfdcea'); } }
      const n = route.left(o), gx = X + 262, st = Math.min(12, 124 / o.fuel); text('연료', gx + 8, Y + 9, { a: 'c' }); box(gx - 4, Y + 26, 24, o.fuel * st + 4, INK); for (let i = 0; i < o.fuel; i++) box(gx - 2, Y + 28 + (o.fuel - 1 - i) * st, 20, st - 2, i < n ? n < 3 ? '#ff8a5a' : '#ffc23c' : '#3a3560');
      if (!o.end) { const y = Y + HH + 24; [['한 칸 되돌리기', 'Z', '#2f4668', '#8fb6e0'], ['처음부터', 'X', '#c2542e', '#ffe08a']].forEach(([t, k, c, e], i) => { panel(E.vw / 2 - 112 + i * 116, y, 108, 28, c, e); text(E.touch ? t : t + ' ' + k, E.vw / 2 - 58 + i * 116, y + 8, { a: 'c' }); }); }
      title('신호 기둥 세 곳에 축전지를 배달해요', E.touch ? '옆 칸을 누르거나 길을 따라 끌어요' : '방향키로 가거나 길을 따라 끌어요', o.end ? '세 곳에 모두 도착했어요' : o.note);
    },
  };

  const ALL = { sig, gene, cable, lamp, route, ...makeLabs2({ box, text, panel, key, FX, SND, E, INK, clamp, line, disc, title, win, get X() { return X; }, get Y() { return Y; } }) };
  return {
    open(id, then) { L = { id, then, ...ALL[id].open() }; for (const k in key) key[k] = false; SND.play('build'); at(); }, get on() { return !!L; }, get s() { return L; },
    step(dt) { ALL[L.id].step(L, dt); if (L.end && (L.end += dt) > 1.7) { const f = L.then; L = null; for (const k in key) key[k] = false; f(); } },
    key(k) { if (!L.end) ALL[L.id].key(L, k); }, ptr(x, y, s) { if (L && (!L.end || s === 2)) ALL[L.id].ptr(L, x, y, s); },
    draw() { at(); shade(.7); panel(X, Y, W, HH, '#241a2a', { sig: '#b48cff', gene: '#8cf07a', cable: '#4fdcff', lamp: '#ffe066', route: '#ff9a4a', clone: '#cda0ff', clean: '#7fe0c0' }[L.id]); ALL[L.id].draw(L); },
    chain, link, hill, far, need: o => route.need(o), pick: i => gene.use(L, i),
  };
}
