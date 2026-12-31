/* 구조물 자료와 판정. 화면과 무관한 순수 계산이라 어느 기기에서나 같은 결과가 나와요.
   좌표: x 좌우, y 높이, z 앞뒤. 무게는 돌덩이 개수로만 나타내요. */
(function (root) {
  'use strict';
  const S = (id, types, p, o) => Object.assign({ id, types: [].concat(types), p, r: [0, 0, 0], need: () => true }, o || {});
  const has = (p, ...ids) => ids.every(i => p[i]);
  const range = (a, b, st) => { const o = []; for (let x = a; x <= b + 1e-9; x += st) o.push(+x.toFixed(3)); return o; };
  const clampCap = v => Math.max(0, Math.min(12, Math.floor(v + 1e-9)));

  /* 받치는 점들 사이의 가장 넓은 구간 */
  function widest(xs) {
    const a = [...new Set(xs)].sort((m, n) => m - n); let g = 0, c = 0;
    for (let i = 1; i < a.length; i++) if (a[i] - a[i - 1] > g + 1e-6) { g = a[i] - a[i - 1]; c = (a[i] + a[i - 1]) / 2; }
    return { gap: g, mid: c };
  }

  /* 벽이 천장을 버티는지: 옆으로 미는 힘 = 무게 × 폭 ÷ (8 × 아치 높이) */
  function wallCap(o) {
    const sides = ['L', 'R'].map(sd => {
      const t = o.t[sd], share = o.share[sd];
      for (let n = 0; n <= 14; n++) {
        const W = n + o.roof, H = W * o.span / (8 * o.rise) * (1 - share);
        let above = 0;
        for (let i = t.length - 1; i >= 0; i--) {
          above += t[i] * o.h * o.rho;
          if (H * (t.length - i) * o.h > (W / 2 + above) * t[i] / 2) return { cap: n - 1, level: i };
        }
      }
      return { cap: 14, level: 0 };
    });
    const w = sides[0].cap <= sides[1].cap ? 0 : 1;
    return { cap: Math.max(0, sides[w].cap), side: 'LR'[w], level: sides[w].level, both: sides[0].cap === sides[1].cap };
  }

  /* 평면 뼈대 계산: 상판(휘는 보)과 막대(당기고 누르는 힘만)의 강성을 더해 풀어요 */
  function solveTruss(nodes, bars, deck, fixed, loads) {
    const N = nodes.length, D = N * 3, K = Array.from({ length: D }, () => new Float64Array(D)), F = new Float64Array(D);
    const EA = 4000, EAd = 4000, EI = 60;
    const add = (ids, k) => { for (let a = 0; a < 6; a++) for (let b = 0; b < 6; b++) K[ids[a]][ids[b]] += k[a][b]; };
    const elem = (i, j, ea, ei) => {
      const dx = nodes[j][0] - nodes[i][0], dy = nodes[j][1] - nodes[i][1], L = Math.hypot(dx, dy), c = dx / L, s = dy / L;
      const a = ea / L, b = 12 * ei / L ** 3, d = 6 * ei / L ** 2, e = 4 * ei / L, f = 2 * ei / L;
      const k = [[a, 0, 0, -a, 0, 0], [0, b, d, 0, -b, d], [0, d, e, 0, -d, f], [-a, 0, 0, a, 0, 0], [0, -b, -d, 0, b, -d], [0, d, f, 0, -d, e]];
      const T = [[c, s, 0, 0, 0, 0], [-s, c, 0, 0, 0, 0], [0, 0, 1, 0, 0, 0], [0, 0, 0, c, s, 0], [0, 0, 0, -s, c, 0], [0, 0, 0, 0, 0, 1]];
      const m = (A, B) => A.map(r => B[0].map((_, j2) => r.reduce((q, v, k2) => q + v * B[k2][j2], 0)));
      const Tt = T[0].map((_, j2) => T.map(r => r[j2]));
      add([i * 3, i * 3 + 1, i * 3 + 2, j * 3, j * 3 + 1, j * 3 + 2], m(m(Tt, k), T));
      return { L, c, s };
    };
    const g = bars.map(b => elem(b[0], b[1], EA, 0)); const gd = deck.map(b => elem(b[0], b[1], EAd, EI));
    for (let i = 0; i < D; i++) K[i][i] += 1e-3;
    fixed.forEach(d => { K[d][d] += 1e9; });
    loads.forEach(([n, w]) => { F[n * 3 + 1] -= w; });
    const A = K.map((r, i) => [...r, F[i]]);
    for (let i = 0; i < D; i++) {
      let p = i; for (let r = i + 1; r < D; r++) if (Math.abs(A[r][i]) > Math.abs(A[p][i])) p = r;
      [A[i], A[p]] = [A[p], A[i]];
      for (let r = i + 1; r < D; r++) { const q = A[r][i] / A[i][i]; if (q) for (let c = i; c <= D; c++) A[r][c] -= q * A[i][c]; }
    }
    const u = new Float64Array(D);
    for (let i = D - 1; i >= 0; i--) { let v = A[i][D]; for (let c = i + 1; c < D; c++) v -= A[i][c] * u[c]; u[i] = v / A[i][i]; }
    const force = bars.map((b, k) => { const { L, c, s } = g[k]; return EA / L * ((u[b[1] * 3] - u[b[0] * 3]) * c + (u[b[1] * 3 + 1] - u[b[0] * 3 + 1]) * s); });
    let mom = 0, at = 0;
    deck.forEach((b, k) => {
      const { L } = gd[k], v1 = u[b[0] * 3 + 1], t1 = u[b[0] * 3 + 2], v2 = u[b[1] * 3 + 1], t2 = u[b[1] * 3 + 2];
      const m1 = Math.abs(EI * (6 * (v1 - v2) / L ** 2 + (4 * t1 + 2 * t2) / L)), m2 = Math.abs(EI * (6 * (v2 - v1) / L ** 2 - (2 * t1 + 4 * t2) / L));
      if (m1 > mom) { mom = m1; at = b[0]; } if (m2 > mom) { mom = m2; at = b[1]; }
    });
    return { force, mom, at };
  }

  const xsRow = [0, -1, 1, -2, 2, -0.5, 0.5, -1.5, 1.5, -2.5, 2.5, 0];
  const row = (y, k, z) => i => [xsRow[i % 12] * (k || 1) , y + (i >= 5 && i < 11 && (k || 1) < 1 ? 0.52 : i === 11 ? (k < 1 ? 1.04 : 0.52) : 0), z || 0];
  /* 용마루를 따라 앞뒤로 한 줄 */
  const ridge = y => i => [0, y + Math.floor(i / 4) * 0.52, (i % 4 - 1.5) * 0.6];
  const stack = (y, per, z) => i => { const l = Math.floor(i / per), c = i % per; return [(c - (per - 1) / 2) * 0.56, y + l * 0.52, z || 0]; };

  /* 마음대로 놓는 줄: 부재 이름 뒤에 자리(x)를 붙여 p-2.4처럼 적어요. on이 있으면 그 부재 위에만 얹혀요 */
  const R1 = v => +v.toFixed(1) || 0;
  const xsOf = (p, k) => Object.keys(p).filter(i => i[0] === k && /^-?\d/.test(i.slice(1))).map(i => +i.slice(1)).sort((a, b) => a - b);
  const inRail = (r, x) => r.on ? true : r.span.some(([a, b]) => x >= a - 1e-6 && x <= b + 1e-6);
  function railSlot(b, id) {
    const r = b.rails && b.rails.find(q => q.k === id[0]), x = r && /^-?\d+(\.\d)?$/.test(id.slice(1)) ? +id.slice(1) : NaN; if (!(Math.abs(x) < 20) || id !== r.k + R1(x) || !inRail(r, x)) return null;
    const free = p => r.on ? !!p[r.on + x] : xsOf(p, r.k).every(v => v === x || Math.abs(v - x) >= r.gap - 1e-6);
    return S(id, r.types, [x, r.y, 0], { ...r.o, x, rail: r, need: (p, t) => free(p) && (!r.need || r.need(p, x, t)), base: p => free(p) && (!(r.base || r.need) || (r.base || r.need)(p, x)), hint: r.hint });
  }

  const B = {};
  const add = b => { B[b.id] = Object.assign({ goal: 8, load: '돌덩이', env: [], groundY: 0 }, b); };

  /* ───────── 연습. 기둥과 보 ───────── */
  const under = (p, d) => xsOf(p, 'p').filter(x => Math.abs(x - d) <= 4.8);   /* 보 아래에 있는 기둥 */
  add({
    id: 'beam', ch: 0, no: '연습', name: '기둥과 보', ask: '기둥을 세우고 보를 얹으세요', goal: 6, limit: 5, set: 'wood',
    cam: { t: [0, 1.7, 0], d: 13 }, tray: [['pillar', 4], ['beam', 1]],
    slots: [], rails: [{ k: 'p', types: ['pillar'], y: 1.2, span: [[-6, 6]], gap: 0.7, hint: '기둥끼리 너무 붙었어요' },
      { k: 'd', types: ['beam'], y: 2.6, span: [[-2, 2]], gap: 99, o: { flex: true }, need: (p, x) => { const a = under(p, x); return a.some(v => v < x) && a.some(v => v > x); }, hint: '양쪽에서 받쳐야 해요' }],
    main: p => xsOf(p, 'd').length > 0, mainMsg: '보를 올려 주세요', loadAt: (i, p) => [xsOf(p, 'd')[0] + [0, -2, 2, -4, 4, -1, 1, -3, 3, 0, -2, 2][i], 2.81 + (i > 8 ? 0.52 : 0), 0],
    eval(p) {
      const d = xsOf(p, 'd')[0], xs = under(p, d), { gap, mid } = widest(xs), l = xs[0] - d + 4.8, r = d + 4.8 - xs[xs.length - 1], a = Math.max(l, r);
      const q1 = gap * gap / 8, q2 = a * a / 2, over = q2 > q1;
      return { cap: clampCap(13.2 / Math.max(q1, q2)), weak: ['d' + d], mode: 'bend', cx: over ? (l > r ? d - 4.8 : d + 4.8) : mid, w: over ? a * 2 : gap,
        why: over ? '보의 끝이 받침에서 너무 멀었어요.' : '기둥 사이가 넓어서 보가 휘었어요.' };
    },
    paths: p => under(p, xsOf(p, 'd')[0] || 0).map(x => ({ k: 'push', pts: [[x, 2.5, 0], [x, 0, 0]] })),
    good: { 'p-3': 'pillar', p0: 'pillar', p3: 'pillar', d0: 'beam' }, alt: { 'p-4': 'pillar', p4: 'pillar', d0: 'beam' }, altName: '가운데 기둥 빼기',
    say: [[['p-3', 'p3'], '기둥을 세워요'], [['p0'], '가운데도 받쳐요'], [['d0'], '보를 올려요']], idea: '받침이 가까울수록 튼튼해요', real: ['기둥과 보', '가장 기본이 되는 구조예요']
  });

  /* ───────── 1장. 아치 ───────── */
  const AR = { c: [0, 1.2], r1: 1.8, r2: 2.7, n: 7 };
  const stoneSlots = (() => {
    const o = [], A = Math.PI / AR.n, rm = (AR.r1 + AR.r2) / 2;
    const need = { 0: () => true, 6: () => true, 1: p => p.s0, 2: p => p.s1, 5: p => p.s6, 4: p => p.s5, 3: p => p.s2 && p.s4 };
    for (let i = 0; i < 7; i++) { const a = Math.PI - A * (i + 0.5); o.push(S('s' + i, ['wedge', 'block'], [rm * Math.cos(a), AR.c[1] + rm * Math.sin(a), 0], { r: [0, 0, a - Math.PI / 2], need: need[i], hint: '아래쪽 돌부터 쌓아요', s: { key: i === 3 } })); }
    return o;
  })();
  add({
    id: 'arch', ch: 1, no: '1-1', name: '반원 아치', ask: '쐐기 모양 돌로 반원을 만드세요', limit: 7, set: 'stone',
    cam: { t: [0, 2.3, 0], d: 13 }, tray: [['wedge', 7], ['block', 4]],
    env: [{ t: 'abut', p: [-2.6, 0.6, 0], id: 'e1' }, { t: 'abut', p: [2.6, 0.6, 0], id: 'e2' }, { t: 'center', p: [0, 1.2, 0], s: { r: 1.76 }, frame: true }],
    slots: stoneSlots,
    main: p => !!(p.s2 && p.s4), mainMsg: '돌을 끝까지 쌓아 주세요', allFall: true,
    loadAt: i => { const x = [0, -0.62, 0.62, -1.2, 1.2][i % 5]; return [x, 1.2 + (i % 5 ? Math.sqrt(2.72 ** 2 - x * x) : 2.94) + 0.02 + Math.floor(i / 5) * 0.52, 0]; },
    eval(p) {
      if (!p.s3) return { cap: 0, weak: ['s2', 's4'], mode: 'drop', why: '이맛돌이 없어 서로 밀어 주지 못했어요.' };
      const rect = [0, 1, 2, 3, 4, 5, 6].filter(i => p['s' + i] === 'block').map(i => 's' + i);
      if (rect.length) return { cap: rect.length > 1 ? 1 : rect[0] === 's3' ? 2 : 4, weak: rect, mode: 'drop', why: '네모난 돌이 사이에서 미끄러졌어요.' };
      return { cap: 12, weak: ['s2', 's3', 's4'], mode: 'drop', why: '무게가 한계를 넘었어요.' };
    },
    paths: () => [-1, 1].map(s => ({ k: 'push', pts: [[0, 4.3, 0], ...range(0.1, 1.5, 0.2).map(a => [s * 2.25 * Math.sin(a), 1.2 + 2.25 * Math.cos(a), 0]), [s * 2.3, 0, 0]] })),
    good: { s0: 'wedge', s1: 'wedge', s2: 'wedge', s3: 'wedge', s4: 'wedge', s5: 'wedge', s6: 'wedge' },
    alt: { s0: 'wedge', s1: 'wedge', s2: 'wedge', s4: 'wedge', s5: 'wedge', s6: 'wedge' }, altName: '이맛돌 빼기',
    say: [[['s0', 's6'], '쐐기 모양 돌을 양쪽에 놓아요'], [['s1', 's5'], '틀을 따라 쌓아 올려요'], [['s2', 's4'], '꼭대기만 남았어요'], [['s3'], '한가운데에 이맛돌을 끼워요']],
    idea: '돌끼리 서로 밀며 버텨요', real: ['아치', '쐐기 모양 돌을 반원으로 쌓은 구조예요']
  });
  const px = [-4.5, -1.5, 1.5, 4.5];
  add({
    id: 'aqueduct', ch: 1, no: '1-2', name: '로마 수도교', ask: '아치를 이어 물길을 놓으세요', limit: 12, set: 'stone',
    cam: { t: [0, 2.6, 0], d: 16 }, tray: [['thin', 8], ['thick', 4], ['archunit', 3], ['channel', 1]],
    slots: [...px.flatMap((x, i) => [S('a' + i, ['thin', 'thick'], [x, 0.55, 0]), S('b' + i, ['thin', 'thick'], [x, 1.65, 0], { need: (p, t) => p['a' + i] && (t !== 'thick' || p['a' + i] === 'thick'), hint: '넓은 돌을 아래에 놓아요' })]),
      ...[0, 1, 2].map(i => S('v' + i, 'archunit', [px[i] + 1.5, 3.05, 0], { need: p => p['b' + i] && p['b' + (i + 1)], hint: '기둥이 양쪽에 있어야 해요' })),
      S('deck', 'channel', [0, 4.1, 0], { need: p => p.v0 && p.v1 && p.v2, hint: '아치 세 개가 먼저예요' })],
    main: 'deck', mainMsg: '물길을 올려 주세요', loadAt: i => [[0, -3, 3, -1.5, 1.5, -4.2, 4.2, -2.2, 2.2, 0, -3, 3][i], 4.5 + (i > 8 ? 0.52 : 0), 0],
    eval(p) {
      const k = i => (p['a' + i] === 'thick') + (p['b' + i] === 'thick'), L = k(0), R = k(3), m = Math.min(L, R);
      const e = L < R ? [0] : R < L ? [3] : [0, 3];
      return { cap: [2, 5, 11][m], weak: e.flatMap(i => ['a' + i, 'b' + i]), mode: 'lean', side: e.length > 1 ? 0 : e[0] ? 1 : -1, y0: 0, H: 2.2, x0: 3.5,
        why: m === 2 ? '무게가 한계를 넘었어요.' : '아치가 옆으로 밀어 끝 기둥이 넘어졌어요.' };
    },
    paths: () => [0, 1, 2].flatMap(i => [-1, 1].map(s => { const c = px[i] + 1.5; return { k: 'push', pts: [[c, 3.8, 0], [c + s * 0.8, 3.4, 0], [c + s * 1.35, 2.5, 0], [c + s * 1.5, 0, 0]] }; })),
    good: { a0: 'thick', b0: 'thick', a1: 'thin', b1: 'thin', a2: 'thin', b2: 'thin', a3: 'thick', b3: 'thick', v0: 'archunit', v1: 'archunit', v2: 'archunit', deck: 'channel' },
    alt: { a0: 'thin', b0: 'thin', a1: 'thin', b1: 'thin', a2: 'thin', b2: 'thin', a3: 'thin', b3: 'thin', v0: 'archunit', v1: 'archunit', v2: 'archunit', deck: 'channel' }, altName: '끝 기둥을 얇게',
    say: [[['a1', 'b1', 'a2', 'b2'], '가운데 기둥을 쌓아요'], [['a0', 'b0', 'a3', 'b3'], '끝 기둥은 두껍게 쌓아요'], [['v0', 'v1', 'v2'], '아치를 이어요'], [['deck'], '물길을 올려요']],
    idea: '아치는 옆으로도 밀어요', real: ['로마 수도교', '도시로 물을 보내려고 세운 아치 다리예요']
  });

  /* ───────── 2장. 성당 ───────── */
  const TH = { thinw: 0.6, thickw: 1.4 };
  const walls = (inner, h, win) => ['L', 'R'].flatMap(sd => [0, 1, 2].map(i => S('w' + sd + i, ['thinw', 'thickw'], [(sd === 'L' ? -1 : 1) * inner, h * (i + 0.5), 0],
    { edge: sd === 'L' ? -1 : 1, s: { h, i, win: win || 'R' }, need: (p, t) => i === 0 || (p['w' + sd + (i - 1)] && (t !== 'thickw' || p['w' + sd + (i - 1)] === 'thickw')), hint: '아래부터 쌓아요. 두꺼운 벽이 아래예요' })));
  const wt = (p, sd) => [0, 1, 2].map(i => TH[p['w' + sd + i]] || 0);
  const tops = p => p.wL2 && p.wR2;
  const wallWeak = (r, extra) => (r.both ? ['L', 'R'] : [r.side]).flatMap(s => [0, 1, 2].map(i => 'w' + s + i)).concat(extra || []);
  add({
    id: 'roman', ch: 2, no: '2-1', name: '로마네스크 성당', ask: '두꺼운 벽에 배럴 볼트를 올리세요', limit: 10, set: 'stone',
    cam: { t: [0, 3.9, 0], d: 18.5, yaw: 0.52, pitch: 0.1 }, tray: [['thinw', 6], ['thickw', 6], ['vault', 3], ['gable', 1]],
    env: [{ t: 'center', p: [0, 3.9, 0], s: { r: 1.96, legs: 3.9 }, frame: true }],
    slots: [...walls(2, 1.3),
      ...[0, 1, 2].map(i => { const a = Math.PI * (5 - 2 * i) / 6; return S('c' + i, 'vault', [2.25 * Math.cos(a), 3.9 + 2.25 * Math.sin(a), 0], { r: [0, 0, a - Math.PI / 2], need: i === 0 ? p => p.wL2 : i === 2 ? p => p.wR2 : p => p.c0 && p.c2, hint: '벽을 다 쌓고 양쪽부터 놓아요' }); }),
      S('deck', 'gable', [0, 3.9, 0], { need: p => tops(p) && p.c1, hint: '천장이 먼저예요', s: { w: 7.1, cut: 2.52, h: 3.7 } })],
    main: 'deck', mainMsg: '지붕을 올려 주세요', loadAt: ridge(7.72),
    eval(p) {
      const r = wallCap({ t: { L: wt(p, 'L'), R: wt(p, 'R') }, share: { L: 0, R: 0 }, span: 4, rise: 2, h: 1.3, rho: 1.62, roof: 1 });
      return { cap: clampCap(r.cap), weak: wallWeak(r), mode: 'lean', side: r.both ? 0 : r.side === 'L' ? -1 : 1, y0: 0, H: 3.9, x0: 1.9,
        why: r.cap >= 8 ? '무게가 한계를 넘었어요.' : '천장이 옆으로 밀어 얇은 벽이 넘어졌어요.' };
    },
    paths: () => [-1, 1].map(s => ({ k: 'push', pts: [[0, 7.4, 0], [0, 6.2, 0], [s * 1.2, 5.8, 0], [s * 2, 4.9, 0], [s * 2.5, 3.6, 0], [s * 2.8, 0, 0]] })),
    good: { wL0: 'thickw', wL1: 'thickw', wL2: 'thickw', wR0: 'thickw', wR1: 'thickw', wR2: 'thickw', c0: 'vault', c1: 'vault', c2: 'vault', deck: 'gable' },
    alt: { wL0: 'thinw', wL1: 'thinw', wL2: 'thinw', wR0: 'thinw', wR1: 'thinw', wR2: 'thinw', c0: 'vault', c1: 'vault', c2: 'vault', deck: 'gable' }, altName: '벽을 얇게',
    say: [[['wL0', 'wR0', 'wL1', 'wR1', 'wL2', 'wR2'], '두꺼운 벽을 쌓아요'], [['c0', 'c2'], '벽 위에 배럴 볼트를 놓아요'], [['c1'], '가운데를 이어 반원을 만들어요'], [['deck'], '지붕을 올려요']],
    idea: '두꺼운 벽이 미는 힘을 버텨요', real: ['로마네스크 양식', '반원 아치, 배럴 볼트, 두꺼운 벽과 작은 창이 특징이에요']
  });
  const gothicSlots = (inner, h, roofS, ceil) => {
    const top = 3 * h, bx2 = inner + 2.6;
    return [...walls(inner, h, 'L'),
      S('ceil', ceil, [0, top - h, 0], { need: tops, hint: '양쪽 벽을 먼저 쌓아요', s: { inner, h } }),
      S('deck', 'gable', [0, top, 0], { need: p => tops(p) && p.ceil, hint: '천장이 먼저예요', s: roofS }),
      ...['L', 'R'].flatMap(sd => { const s = sd === 'L' ? -1 : 1; return [
        S('pier' + sd, 'buttress', [s * bx2, 0, 0], { s: { h: top - 0.7 } }),
        S('hi' + sd, 'flying', [s * bx2, top - 0.7, 0], { flip: s, need: p => p['pier' + sd] && p['w' + sd + 2] && !p['lo' + sd], hint: '바깥 기둥과 벽이 먼저예요', s: { run: 2.6 } }),
        S('lo' + sd, 'flying', [s * bx2, top - 0.7 - h * 1.5, 0], { flip: s, need: p => p['pier' + sd] && p['w' + sd + 1] && !p['hi' + sd], hint: '바깥 기둥과 벽이 먼저예요', s: { run: 2.6 } })]; })];
  };
  const shareOf = (p, sd) => p['hi' + sd] ? 0.86 : p['lo' + sd] ? 0.45 : 0;
  add({
    id: 'gothic', ch: 2, no: '2-2', name: '고딕 성당', ask: '리브 볼트와 플라잉 버트레스를 만드세요', limit: 12, set: 'stone',
    cam: { t: [0, 4.4, 0], d: 20.5, yaw: 0.52, pitch: 0.1 }, tray: [['thinw', 6], ['round', 1], ['pointed', 1], ['gable', 1], ['buttress', 2], ['flying', 2]],
    slots: gothicSlots(1.8, 1.6, { w: 5.1, h: 3.7, pointed: 1.8, lift: 1.6 }, ['round', 'pointed']).map(s => { if (s.id[0] === 'w') s.types = ['thinw']; return s; }),
    main: 'deck', mainMsg: '지붕을 올려 주세요', loadAt: ridge(8.62),
    eval(p) {
      const pt = p.ceil === 'pointed', r = wallCap({ t: { L: wt(p, 'L'), R: wt(p, 'R') }, share: { L: shareOf(p, 'L'), R: shareOf(p, 'R') }, span: 3.6, rise: pt ? 3 : 1.8, h: 1.6, rho: 2.1, roof: 1 });
      const hi = p.hiL && p.hiR, lo = p.loL || p.loR;
      return { cap: hi && pt ? 11 : clampCap(Math.min(r.cap, 7)), weak: wallWeak(r, (r.both ? ['L', 'R'] : [r.side]).flatMap(s => ['hi' + s, 'lo' + s])), mode: 'lean', side: r.both ? 0 : r.side === 'L' ? -1 : 1, y0: 0, H: 4.8, x0: 1.7,
        why: hi ? (pt ? '무게가 한계를 넘었어요.' : '배럴 볼트는 옆으로 더 세게 밀어요.') : lo ? '버팀이 너무 낮아 벽 위쪽이 벌어졌어요.' : '얇은 벽을 밖에서 받쳐 주지 못했어요.' };
    },
    paths: p => ['L', 'R'].flatMap(sd => { const s = sd === 'L' ? -1 : 1, o = [{ k: 'push', pts: [[0, 8.2, 0], [0, 6.4, 0], [s * 0.9, 5.6, 0], [s * 1.7, 4.2, 0], [s * 2.1, 3.2, 0], [s * 2.1, 0, 0]] }]; if (p['hi' + sd]) o.push({ k: 'push', pts: [[s * 2.1, 4.9, 0], [s * 3.4, 4.7, 0], [s * 4.4, 4.0, 0], [s * 4.5, 0, 0]] }); return o; }),
    good: { wL0: 'thinw', wL1: 'thinw', wL2: 'thinw', wR0: 'thinw', wR1: 'thinw', wR2: 'thinw', ceil: 'pointed', deck: 'gable', pierL: 'buttress', pierR: 'buttress', hiL: 'flying', hiR: 'flying' },
    alt: { wL0: 'thinw', wL1: 'thinw', wL2: 'thinw', wR0: 'thinw', wR1: 'thinw', wR2: 'thinw', ceil: 'pointed', deck: 'gable' }, altName: '플라잉 버트레스 빼기',
    say: [[['wL0', 'wR0', 'wL1', 'wR1', 'wL2', 'wR2'], '큰 창이 난 얇고 높은 벽을 쌓아요'], [['ceil'], '첨두아치로 짠 리브 볼트를 올려요'], [['pierL', 'pierR'], '벽 바깥에 버트레스를 세워요'], [['hiL', 'hiR'], '플라잉 버트레스로 벽을 받쳐요'], [['deck'], '지붕을 올려요']],
    idea: '밖에서 받치니 벽이 얇아도 돼요', real: ['고딕 양식', '첨두아치, 리브 볼트, 플라잉 버트레스가 특징이에요']
  });

  /* ───────── 3장. 공포 ───────── */
  const T0 = 2.2, TT = [0.42, 0.46, 0.46];
  const lvY = k => T0 + TT.slice(0, k).reduce((a, b) => a + b, 0);
  const tiers = (cols, kinds) => cols.flatMap((x, c) => kinds.map((t, k) => S('t' + c + k, t, [x, lvY(k) + TT[k] / 2, 0], { s: { k }, need: p => (k === 0 || p['t' + c + (k - 1)]) && !roofOn(p), base: p => k === 0 || !!p['t' + c + (k - 1)], hint: roofHint })));
  const roofOn = p => [0, 1, 2, 3].some(k => p['roof' + k]), roofHint = '아래부터 차례로 쌓아요';
  const height = (p, c, n) => { let k = 0; while (k < n && p['t' + c + k]) k++; return k; };
  const roofSlots = (cols, n, s) => range(0, n, 1).map(k => S('roof' + k, 'roof', [0, lvY(k), 0], { s, need: p => !roofOn(p) && cols.every((_, c) => height(p, c, n) === k), hint: '기둥마다 높이를 똑같이 맞춰요' }));
  const roofLoad = (y, xs) => i => [xs[i % xs.length], y + 0.52 * Math.floor(i / xs.length), 2.0];
  const lv = p => [0, 1, 2, 3].find(k => p['roof' + k]) ?? -1;
  const bracketPath = (cols, k) => cols.flatMap(x => [-1, 1].map(s => ({ k: 'push', pts: [[x, lvY(k) + 0.25, s * 2], [x, lvY(k) - 0.05, s * 1.3], [x, T0 + 0.5, s * 0.35], [x, T0, 0], [x, 0, 0]] })));
  add({
    id: 'jusimpo', ch: 3, no: '3-1', name: '주심포', ask: '기둥 위에 주두, 소첨차, 대첨차를 쌓으세요', limit: 7, set: 'han',
    cam: { t: [0, 2.3, 0], d: 13, yaw: 0.6, pitch: 0.03 }, tray: [['dugong', 2], ['armS', 2], ['armL', 2], ['roof', 1]],
    env: [{ t: 'hcol', p: [-2, 0, 0], id: 'e1' }, { t: 'hcol', p: [2, 0, 0], id: 'e2' }, { t: 'tie', p: [0, 2.0, 0], s: { w: 4 } }],
    slots: [...tiers([-2, 2], ['dugong', ['armS', 'armL'], ['armS', 'armL']]), ...roofSlots([-2, 2], 3, { w: 6.4 })],
    main: p => lv(p) >= 0, mainMsg: '지붕을 올려 주세요', loadAt: (i, p) => roofLoad(lvY(lv(p)) + 0.47, [0, -1, 1, -2, 2])(i),
    eval(p) {
      const k = lv(p);
      if (k < 2) return { cap: [1, 2][k], weak: ['roof' + k], mode: 'droop', y0: lvY(k), why: '첨차와 살미가 없어 처마 끝이 처졌어요.' };
      const f = c => { const a = p['t' + c + 1], b = p['t' + c + 2]; return !b ? (a === 'armL' ? 5 : 4) : a === 'armS' && b === 'armL' ? 11 : a === 'armL' && b === 'armL' ? 7 : a === 'armL' ? 5 : 4; };
      const v = [f(0), f(1)], m = Math.min(...v), w = [0, 1].filter(c => v[c] === m);
      return { cap: m, weak: w.flatMap(c => ['t' + c + 1, 't' + c + 2]).concat('roof' + k), mode: 'droop', y0: lvY(k), why: m > 8 ? '무게가 한계를 넘었어요.' : k === 2 ? '공포가 한 단뿐이라 살미가 처마 끝까지 닿지 못했어요.' : '소첨차 위에 대첨차를 놓아야 멀리 받쳐요.' };
    },
    paths: p => bracketPath([-2, 2], Math.max(1, lv(p))),
    good: { t00: 'dugong', t10: 'dugong', t01: 'armS', t11: 'armS', t02: 'armL', t12: 'armL', roof3: 'roof' }, alt: { roof0: 'roof' }, altName: '공포 빼기',
    say: [[['t00', 't10'], '기둥머리에 주두를 놓아요'], [['t01', 't11'], '소첨차와 살미를 십자로 짜요'], [['t02', 't12'], '소로를 끼우고 대첨차와 살미를 한 단 더 짜요'], [['roof3'], '도리와 서까래를 얹은 지붕을 올려요']],
    idea: '공포가 기둥 위에만 있어요', real: ['부석사 무량수전', '고려 시대 주심포 양식 건물이에요']
  });
  const gongRail = types => ({ k: 'g', types, y: 2.5, span: [[-4.4, 4.4]], gap: 0.8, need: p => !p.deck, base: () => true, hint: '서로 겹치지 않게 놓아요' });
  const trib = xs => { const a = [...xs].sort((m, n) => m - n); return a.map((x, i) => ({ x, t: (i ? (x - a[i - 1]) / 2 : x + 4.5) + (i < a.length - 1 ? (a[i + 1] - x) / 2 : 4.5 - x) })); };
  add({
    id: 'dapo', ch: 3, no: '3-2', name: '다포', ask: '주상포 사이에 주간포를 놓으세요', limit: 8, set: 'han',
    cam: { t: [0, 2.6, 0], d: 16, yaw: 0.5, pitch: 0.04 }, tray: [['gongpo', 8], ['roof', 1]],
    env: [-4, 0, 4].map((x, i) => ({ t: 'hcol', p: [x, 0, 0], id: 'e' + i })).concat({ t: 'plate', p: [0, 2.35, 0], s: { w: 9.4 } }),
    rails: [gongRail(['gongpo'])], slots: [S('deck', 'roof', [0, 3.75, 0], { s: { w: 10.4, big: true }, need: p => xsOf(p, 'g').some(x => x <= -3) && xsOf(p, 'g').some(x => x >= 3), hint: '양쪽 끝을 먼저 받쳐요' })],
    main: 'deck', mainMsg: '지붕을 올려 주세요', loadAt: roofLoad(4.22, [0, -2, 2, -4, 4, -1, 1, -3, 3]),
    eval(p) {
      const t = trib(xsOf(p, 'g')), m = Math.max(...t.map(o => o.t)), w = t.filter(o => o.t > m - 0.01);
      return { cap: Math.min(11, clampCap(3.25 * 9 / m - 4)), weak: w.map(o => 'g' + o.x), mode: 'droop', y0: 3.75, why: m <= 2 ? '무게가 한계를 넘었어요.' : '공포 하나에 무게가 몰렸어요.' };
    },
    paths: p => xsOf(p, 'g').map(x => ({ k: 'push', pts: [[x, 4.0, 1.9], [x, 3.4, 1], [x, 2.6, 0], [x, 2.35, 0], [Math.round(x / 4) * 4, 2.2, 0], [Math.round(x / 4) * 4, 0, 0]] })),
    good: { 'g-4': 'gongpo', g0: 'gongpo', g4: 'gongpo', 'g-2': 'gongpo', g2: 'gongpo', deck: 'roof' }, alt: { 'g-4': 'gongpo', g0: 'gongpo', g4: 'gongpo', deck: 'roof' }, altName: '주간포 빼기',
    say: [[['g-4', 'g0', 'g4'], '기둥 위에 주상포를 놓아요'], [['g-2', 'g2'], '평방 위, 기둥 사이에 주간포를 놓아요'], [['deck'], '무거운 지붕을 올려요']],
    idea: '공포가 기둥 사이에도 있어요', real: ['경복궁 근정전', '조선 시대 다포 양식 건물이에요']
  });
  add({
    id: 'ikgong', ch: 3, no: '3-3', name: '익공', ask: '새 날개 모양 익공을 끼우세요', goal: 6, limit: 10, set: 'han',
    cam: { t: [0, 2.1, 0], d: 13.5, yaw: 0.62, pitch: 0.03 }, tray: [['wing', 6], ['dugong', 3], ['armS', 3], ['roof', 1]],
    env: [-3, 0, 3].map((x, i) => ({ t: 'hcol', p: [x, 0, 0], id: 'e' + i })).concat({ t: 'tie', p: [0, 2.0, 0], s: { w: 6 } }),
    slots: [...tiers([-3, 0, 3], [['wing', 'armS'], 'dugong', ['wing', 'armS']]), ...roofSlots([-3, 0, 3], 3, { w: 8, inner: true })],
    main: p => lv(p) >= 0, mainMsg: '지붕을 올려 주세요', loadAt: (i, p) => roofLoad(lvY(lv(p)) + 0.47, [0, -1.5, 1.5, -3, 3, -0.75, 0.75])(i),
    eval(p) {
      const k = lv(p), n = [0, 1, 2].filter(c => p['t' + c + 0] === 'wing' && p['t' + c + 2] === 'wing').length;
      return { cap: k < 3 ? [1, 2, 4][k] : 8, weak: k < 3 ? ['roof' + k] : ['t02', 't12', 't22', 'roof3'], mode: 'droop', y0: lvY(k), style: k === 3 && n < 3 ? '새 날개 모양 부재를 끼워야 익공이에요.' : '',
        why: k < 3 ? '익공과 주두가 모자라 처마 끝이 처졌어요.' : n < 3 ? '버텼지만 익공이 빠졌어요.' : '무게가 한계를 넘었어요.' };
    },
    paths: p => bracketPath([-3, 0, 3], Math.max(1, lv(p))),
    good: { t00: 'wing', t10: 'wing', t20: 'wing', t01: 'dugong', t11: 'dugong', t21: 'dugong', t02: 'wing', t12: 'wing', t22: 'wing', roof3: 'roof' }, alt: { roof0: 'roof' }, altName: '익공 빼기',
    say: [[['t00', 't10', 't20'], '기둥머리에 첫 번째 익공, 초익공을 끼워요'], [['t01', 't11', 't21'], '그 위에 주두를 놓아요'], [['t02', 't12', 't22'], '두 번째 익공, 이익공을 얹어요'], [['roof3'], '지붕을 올려요']],
    idea: '새 날개 모양 부재, 익공을 끼워요', real: ['서원과 향교', '소박한 건물에 익공 양식을 많이 썼어요']
  });

  /* ───────── 4장. 교량 ───────── */
  const road = (y, k) => i => [[0, -1, 1, -2, 2, 0, -1, 1, -2, 2, 0, 0][i] * (k || 1) + 0, y + [0, 0, 0, 0, 0, 0.5, 0.5, 0.5, 0.5, 0.5, 1, 1.5][i], 0];
  const boat = '가운데는 배가 지나가요. 한쪽에 하나씩 세워요';
  const pierRails = [{ k: 'q', types: ['pierb'], y: 0.6, span: [[-4.4, -2.5], [2.5, 4.4]], gap: 1.1, need: (p, x) => !xsOf(p, 'q').some(v => v !== x && v * x > 0), hint: boat },
    { k: 'u', on: 'q', types: ['pierb'], y: 1.8, hint: '아래부터 쌓아요' }, { k: 'j', on: 'u', types: ['joint'], y: 2.4, need: p => !!p.deck, hint: '상판을 먼저 놓아요' }];
  const simpleEval = p => {
    const xs = xsOf(p, 'u'), { gap, mid } = widest([-5.2, ...xs, 5.2]), j = xs.filter(x => p['j' + x]).length;
    const c = 132 / (gap * gap) * (xs.length === 2 ? 1 + 0.55 * j : 1);
    return { cap: clampCap(c), weak: ['deck'], mode: 'bend', cx: mid, w: gap, why: c >= 8 ? '무게가 한계를 넘었어요.' : xs.length < 2 ? '받치는 기둥이 모자랐어요.' : j < 2 ? '얹기만 한 상판이 가운데서 휘었어요.' : '기둥 사이가 너무 넓었어요.' };
  };
  const simple = {
    ch: 4, limit: 7, set: 'river', cam: { t: [0, 1.7, 0], d: 14.5 }, tray: [['pierb', 4], ['bdeck', 1], ['joint', 2]],
    env: [{ t: 'bank', p: [-6.7, 0, 0], s: { w: 3, h: 2.4 } }, { t: 'bank', p: [6.7, 0, 0], s: { w: 3, h: 2.4 } }],
    rails: pierRails, slots: [S('deck', 'bdeck', [0, 2.55, 0], { flex: true, s: { w: 10.8 } })], main: 'deck', mainMsg: '상판을 놓아 주세요', loadAt: road(2.72, 0.95), eval: simpleEval,
    paths: p => xsOf(p, 'u').map(x => ({ k: 'push', pts: [[0, 2.55, 0], [x * 0.9, 2.5, 0], [x, 2.2, 0], [x, 0, 0]] }))
  };
  const simpleGood = { 'q-2.5': 'pierb', 'u-2.5': 'pierb', 'q2.5': 'pierb', 'u2.5': 'pierb', deck: 'bdeck' };
  add({ ...simple, id: 'rahmen', no: '4-1', name: '단순교와 라멘교', ask: '기둥과 상판을 한 몸으로 이으세요', good: { ...simpleGood, 'j-2.5': 'joint', 'j2.5': 'joint' }, alt: simpleGood, altName: '이음 빼기',
    say: [[['q-2.5', 'u-2.5', 'q2.5', 'u2.5'], '기둥을 세워요'], [['deck'], '상판을 얹어요'], [['j-2.5', 'j2.5'], '기둥과 상판을 하나로 이어요']], idea: '하나로 이으면 덜 휘어요', real: ['라멘교', '상판과 기둥을 하나로 이은 다리예요'] });
  add({ ...simple, id: 'simple', lessonOnly: true, goal: 4, no: '', name: '단순교', ask: '상판을 얹으세요', good: simpleGood, alt: { deck: 'bdeck' }, altName: '기둥 빼기',
    say: [[['q-2.5', 'u-2.5', 'q2.5', 'u2.5'], '기둥을 세워요'], [['deck'], '상판을 얹기만 해요']], idea: '얹기만 해서 만들기 쉬워요', real: ['단순교', '기둥 위에 상판을 얹은 가장 단순한 다리예요'] });

  const TN = { L2: [-4, 2.7], L1: [-2, 2.7], C: [0, 2.7], R1: [2, 2.7], R2: [4, 2.7], TL: [-2, 4.7], TC: [0, 4.7], TR: [2, 4.7] }, TK = Object.keys(TN);
  const TM = [['barH', 'TL', 'TC'], ['barH', 'TC', 'TR'], ['barV', 'L1', 'TL'], ['barV', 'C', 'TC'], ['barV', 'R1', 'TR'], ['barD', 'L2', 'TL'], ['barD', 'TL', 'C'], ['barD', 'L1', 'TC'], ['barD', 'TC', 'R1'], ['barD', 'C', 'TR'], ['barD', 'TR', 'R2']];
  /* 엇갈린 빗막대를 구분해 집도록 위쪽 끝 가까이를 잡는 자리로 써요 */
  const grab = m => { const [a, b] = TN[m[1]][1] > TN[m[2]][1] ? [m[1], m[2]] : [m[2], m[1]], k = m[0] === 'barD' ? 0.3 : 0.5; return [TN[a][0] + (TN[b][0] - TN[a][0]) * k, TN[a][1] + (TN[b][1] - TN[a][1]) * k, 0]; };
  const mid = (a, b) => [(TN[a][0] + TN[b][0]) / 2, (TN[a][1] + TN[b][1]) / 2, 0];
  const mId = m => m[1] + m[2];
  /* 돌덩이가 가운데, 왼쪽, 오른쪽에 몰린 경우를 모두 따져요 */
  const trussForces = (p, n, only) => {
    const on = TM.filter(m => p[mId(m)]), ix = k => TK.indexOf(k), nodes = TK.map(k => TN[k]), bars = on.map(m => [ix(m[1]), ix(m[2])]);
    const cases = [[[1, 1 / 3], [2, 1 / 3], [3, 1 / 3]], [[1, 0.65], [2, 0.35]], [[3, 0.65], [2, 0.35]]].slice(0, only ? 1 : 3)
      .map(c => solveTruss(nodes, bars, [[0, 1], [1, 2], [2, 3], [3, 4]], [0, 1, 13], c.map(([i, w]) => [i, w * n])));
    return { on, mom: Math.max(...cases.map(c => c.mom)), force: on.map((_, i) => cases.map(c => c.force[i]).reduce((a, v) => Math.abs(v) > Math.abs(a) ? v : a, 0)) };
  };
  add({
    id: 'truss', ch: 4, allFall: true, no: '4-2', pick: '트러스교', name: '트러스교', ask: '막대를 삼각형으로 이으세요', limit: 11, set: 'river',
    cam: { t: [0, 2.6, 0], d: 13.5 }, tray: [['barH', 2], ['barV', 3], ['barD', 6]],
    env: [{ t: 'bank', p: [-5.8, 0, 0], s: { w: 3, h: 2.3 } }, { t: 'bank', p: [5.8, 0, 0], s: { w: 3, h: 2.3 } }, { t: 'sdeck', p: [0, 2.5, 0], s: { w: 8.9 }, id: 'deck', flex: true }],
    slots: TM.map(m => S(mId(m), m[0], mid(m[1], m[2]), { at: grab(m), r: [0, 0, Math.atan2(TN[m[2]][1] - TN[m[1]][1], TN[m[2]][0] - TN[m[1]][0])], hint: '상판이나 다른 막대에 이어요',
      need: p => ['L2', 'L1', 'C', 'R1', 'R2'].some(k => m[1] === k || m[2] === k) || TM.some(o => o !== m && p[mId(o)] && (o[1] === m[1] || o[2] === m[1] || o[1] === m[2] || o[2] === m[2])) })),
    main: () => true, loadAt: road(2.68),
    eval(p) {
      const f = trussForces(p, 1); let cap = 2.1 / Math.max(f.mom, 1e-6), weak = ['deck'], why = '빗막대가 모자라 상판이 휘었어요.', mode = 'bend';
      const ends = p.L2TL && p.TRR2; if (!ends) why = '양 끝까지 이어지지 않아 상판이 휘었어요.'; else if (p.TLC && p.CTR && !(p.L1TL && p.R1TR)) why = '세로 막대가 없어 상판이 처졌어요.'; else if (p.TLTC && p.TCTR && cap < 8) why = '네모 칸이 찌그러졌어요. 삼각형을 만들어요.';
      f.on.forEach((m, i) => { const c = 9.4 / Math.max(Math.abs(f.force[i]), 1e-6); if (c < cap - 1e-6) { cap = c; weak = [mId(m)]; mode = 'snap'; } });
      if (mode === 'snap') { const g = f.on.filter((m, i) => 9.4 / Math.abs(f.force[i]) < cap * 1.03).map(mId); weak = g; why = cap >= 8 ? '무게가 한계를 넘었어요.' : '막대 하나에 힘이 몰렸어요.'; }
      return { cap: Math.min(11, clampCap(cap)), weak, mode, cx: 0, w: 8, why };
    },
    paths: p => { const f = trussForces(p, 6, true); return f.on.map((m, i) => ({ k: f.force[i] < 0 ? 'push' : 'pull', f: Math.abs(f.force[i]), pts: [[...TN[m[1]], 1], [...TN[m[2]], 1]] })).filter(o => o.f > 0.15); },
    good: { L2TL: 'barD', TRR2: 'barD', TLTC: 'barH', TCTR: 'barH', L1TL: 'barV', CTC: 'barV', R1TR: 'barV', TLC: 'barD', CTR: 'barD' }, alt: { L2TL: 'barD', TRR2: 'barD', TLTC: 'barH', TCTR: 'barH', L1TL: 'barV', CTC: 'barV', R1TR: 'barV' }, altName: '안쪽 빗막대 빼기',
    say: [[['L2TL', 'TRR2'], '양 끝에 빗막대를 세워요'], [['L1TL', 'CTC', 'R1TR'], '세로 막대를 세워요'], [['TLTC', 'TCTR'], '위를 이어요'], [['TLC', 'CTR'], '빗막대로 삼각형을 만들어요']],
    idea: '삼각형은 모양이 변하지 않아요', real: ['트러스교', '막대를 삼각형으로 이은 다리예요']
  });

  const AX = [-4.4, -2.2, 0, 2.2, 4.4], ay = x => 0.8 + 2.4 * (1 - (x / 4.4) ** 2), PX = [-3.1, -1.6, 1.6, 3.1];
  const archSlots = deckY => [...[0, 1, 2, 3].map(i => { const a = AX[i], b = AX[i + 1]; return S('g' + i, 'rib', [(a + b) / 2, (ay(a) + ay(b)) / 2, 0], { s: { a: [a, ay(a)], b: [b, ay(b)] }, need: p => i === 0 || i === 3 || (i === 1 ? p.g0 : p.g3), hint: '강가에서 가운데로 이어요' }); }),
    ...PX.map(x => S('k' + x, 'post', [x, (ay(x) + deckY) / 2, 0], { s: { h: deckY - ay(x) - 0.1 }, need: p => p[x < -2.2 ? 'g0' : x < 0 ? 'g1' : x < 2.2 ? 'g2' : 'g3'], hint: '아치 위에 세워요' }))];
  const archOn = p => has(p, 'g0', 'g1', 'g2', 'g3');
  const archPath = p => [-1, 1].map(s => ({ k: 'push', pts: [[0, 3.3, 0], ...range(0.4, 4.4, 0.5).map(x => [s * x, ay(x), 0]), [s * 4.7, 0.5, 0]] })).concat(PX.filter(x => p['k' + x]).map(x => ({ k: 'push', pts: [[x, 3.3, 0], [x, ay(x), 0]] })));
  const spanCap = g => clampCap(28.5 / (g * g));
  add({
    id: 'archbridge', ch: 4, no: '4-2', pick: '아치교', name: '아치교', ask: '아치로 상판을 받치세요', limit: 9, set: 'river',
    cam: { t: [0, 2, 0], d: 13.5 }, tray: [['rib', 4], ['post', 4], ['bdeck', 1]],
    env: [{ t: 'bank', p: [-6.1, 0, 0], s: { w: 3.2, h: 3.1, seat: 1 } }, { t: 'bank', p: [6.1, 0, 0], s: { w: 3.2, h: 3.1, seat: -1 } }],
    slots: [...archSlots(3.2), S('deck', 'bdeck', [0, 3.35, 0], { flex: true, s: { w: 9.6 }, need: archOn, hint: '아치를 먼저 이어요' })], main: 'deck', mainMsg: '상판을 놓아 주세요', loadAt: road(3.52, 1.2),
    eval(p) { const { gap, mid } = widest([-4.4, 0, 4.4, ...PX.filter(x => p['k' + x])]), c = spanCap(gap); return c >= 8 ? { cap: c, weak: ['g1', 'g2'], mode: 'snap', cx: 0, w: 8, why: '무게가 한계를 넘었어요.' } : { cap: c, weak: ['deck'], mode: 'bend', cx: mid, w: gap, why: '받침이 빠진 곳에서 상판이 휘었어요.' }; },
    paths: archPath, good: { g0: 'rib', g1: 'rib', g2: 'rib', g3: 'rib', 'k-3.1': 'post', 'k-1.6': 'post', 'k1.6': 'post', 'k3.1': 'post', deck: 'bdeck' }, alt: { g0: 'rib', g1: 'rib', g2: 'rib', g3: 'rib', deck: 'bdeck' }, altName: '세로 받침 빼기',
    say: [[['g0', 'g3'], '강가에서 시작해요'], [['g1', 'g2'], '가운데에서 만나요'], [['k-3.1', 'k-1.6', 'k1.6', 'k3.1'], '세로 받침을 세워요'], [['deck'], '상판을 올려요']],
    idea: '무게가 아치를 따라 땅으로 가요', real: ['아치교', '아치가 상판을 받치는 다리예요']
  });

  const HX = [-2, -1, 0, 1, 2], SC = { tx: 3, ty: 4.9, sag: 2.75, ax: 5.9, ay: 2.35 };
  const cabY = x => SC.sag + (SC.ty - SC.sag) * (x / SC.tx) ** 2;
  add({
    id: 'suspension', ch: 4, no: '4-3', pick: '현수교', name: '현수교', ask: '케이블에 상판을 매다세요', limit: 12, set: 'river',
    cam: { t: [0, 2.6, 0], d: 14.5 }, tray: [['tower', 4], ['anchor', 2], ['cable', 1], ['hanger', 5]],
    env: [{ t: 'bank', p: [-7, 0, 0], s: { w: 3, h: 2.1 } }, { t: 'bank', p: [7, 0, 0], s: { w: 3, h: 2.1 } }, { t: 'sdeck', p: [0, 2.2, 0], s: { w: 11.4 }, id: 'deck', flex: true }],
    slots: [...[-1, 1].flatMap((s, i) => [S('l' + i, 'tower', [s * 3, 0, 0], { s: { h: 2.45, low: true } }), S('m' + i, 'tower', [s * 3, 2.45, 0], { s: { h: 2.45 }, need: p => p['l' + i], hint: '아래부터 쌓아요' }), S('an' + i, 'anchor', [s * 5.95, 2.1, 0])]),
      S('cable', 'cable', [0, 0, 0], { at: [0, 3.4, 0], s: SC, need: p => p.m0 && p.m1, hint: '주탑 두 개가 먼저예요' }),
      ...HX.map(x => S('h' + x, 'hanger', [x, (cabY(x) + 2.3) / 2, 0], { s: { h: cabY(x) - 2.3 }, need: p => p.cable, hint: '주케이블이 먼저예요' }))],
    main: () => true, loadAt: road(2.38, 0.9),
    eval(p) {
      if (!p.cable) return { cap: 1, weak: ['deck'], mode: 'bend', cx: 0, w: p.l0 && p.l1 ? 6 : 11, why: '상판을 매달 케이블이 없었어요.' };
      const an = [0, 1].filter(i => !p['an' + i]); if (an.length) return { cap: 2, weak: an.flatMap(i => ['m' + i, 'l' + i]).concat('cable'), mode: 'inward', side: an.length > 1 ? 0 : an[0] ? 1 : -1, x0: 2.4, y0: 0, H: 4.9, why: '케이블 끝을 땅에 묶지 않아 주탑이 기울었어요.' };
      const { gap, mid } = widest([-3, 3, ...HX.filter(x => p['h' + x])]), c = Math.max(1, Math.min(11, clampCap(18 / (gap * gap))));
      return c >= 8 ? { cap: c, weak: ['cable', ...HX.map(x => 'h' + x)], mode: 'snap', cx: 0, w: 6, why: '무게가 한계를 넘었어요.' } : { cap: c, weak: ['deck'], mode: 'bend', cx: mid, w: gap, why: '매단 줄이 모자란 곳에서 상판이 휘었어요.' };
    },
    paths: p => HX.filter(x => p['h' + x]).map(x => ({ k: 'pull', pts: [[x, 2.3, 1], [x, cabY(x), 1]] })).concat(p.cable ? [-1, 1].flatMap(s => [{ k: 'pull', pts: range(0, 3, 0.5).map(x => [s * x, cabY(x), 1]).concat([[s * SC.ax, SC.ay, 1]]) }, { k: 'push', pts: [[s * 3, 4.8, 1], [s * 3, 0, 1]] }]) : []),
    good: { l0: 'tower', m0: 'tower', l1: 'tower', m1: 'tower', an0: 'anchor', an1: 'anchor', cable: 'cable', 'h-2': 'hanger', 'h-1': 'hanger', h0: 'hanger', h1: 'hanger', h2: 'hanger' },
    alt: { l0: 'tower', m0: 'tower', l1: 'tower', m1: 'tower', cable: 'cable', 'h-2': 'hanger', 'h-1': 'hanger', h0: 'hanger', h1: 'hanger', h2: 'hanger' }, altName: '땅에 묶지 않기',
    say: [[['l0', 'l1', 'm0', 'm1'], '주탑을 세워요'], [['an0', 'an1'], '케이블 끝을 묶을 앵커를 놓아요'], [['cable'], '주케이블을 걸어요'], [['h-2', 'h-1', 'h0', 'h1', 'h2'], '행어 케이블로 상판을 매달아요']],
    idea: '큰 케이블에 상판을 매달아요', real: ['현수교', '주케이블에 상판을 매단 긴 다리예요']
  });
  const CX = [1.5, 3, 4.5], CY = { 1.5: 4.3, 3: 4.9, 4.5: 5.4 };
  add({
    id: 'cablestay', ch: 4, no: '4-3', pick: '사장교', name: '사장교', ask: '주탑에서 상판을 바로 당기세요', limit: 9, set: 'river',
    cam: { t: [0, 2.8, 0], d: 14.5 }, tray: [['tower', 3], ['stay', 6]],
    env: [{ t: 'bank', p: [-7.1, 0, 0], s: { w: 3, h: 2.1 } }, { t: 'bank', p: [7.1, 0, 0], s: { w: 3, h: 2.1 } }, { t: 'sdeck', p: [0, 2.2, 0], s: { w: 11.6 }, id: 'deck', flex: true }],
    slots: [S('c0', 'tower', [0, 0, 0], { s: { h: 2.45, low: true } }), S('c1', 'tower', [0, 2.45, 0], { s: { h: 1.6 }, need: p => p.c0, hint: '아래부터 쌓아요' }), S('c2', 'tower', [0, 4.05, 0], { s: { h: 1.6 }, need: p => p.c1, hint: '아래부터 쌓아요' }),
      ...[-1, 1].flatMap(s => CX.map(x => S('y' + s * x, 'stay', [0, 0, 0], { at: [s * x * 0.6, 2.3 + (CY[x] - 2.3) * 0.4, 0], s: { x: s * x, y0: 2.3, y1: CY[x] }, need: p => p.c2, hint: '주탑을 다 세워요' })))],
    main: () => true, loadAt: road(2.38, 1.6),
    eval(p) {
      const sup = s => CX.filter(x => p['y' + s * x]).map(x => s * x), L = sup(-1), R = sup(1);
      if (!p.c0) return { cap: 1, weak: ['deck'], mode: 'bend', cx: 0, w: 11, why: '상판을 받칠 주탑이 없었어요.' };
      if (Math.abs(L.length - R.length) >= 2) { const s = L.length > R.length ? -1 : 1; return { cap: 2, weak: ['c1', 'c2', ...CX.map(x => 'y' + s * x)], mode: 'tilt', side: s, y0: 2.2, H: 5.6, why: '한쪽만 당겨 주탑이 기울었어요.' }; }
      const { gap, mid } = widest([-5.6, 0, 5.6, ...L, ...R]), c = Math.max(1, Math.min(11, clampCap(26 / (gap * gap))));
      return c >= 8 ? { cap: c, weak: ['c2', ...[-1, 1].flatMap(s => CX.map(x => 'y' + s * x))], mode: 'snap', cx: 0, w: 9, why: '무게가 한계를 넘었어요.' } : { cap: c, weak: ['deck'], mode: 'bend', cx: mid, w: gap, why: '케이블이 모자란 곳에서 상판이 휘었어요.' };
    },
    paths: p => [-1, 1].flatMap(s => CX.filter(x => p['y' + s * x]).map(x => ({ k: 'pull', pts: [[s * x, 2.3, 0.9], [0, CY[x], 0.35]] }))).concat(p.c0 ? [{ k: 'push', pts: [[0, 5.3, 0.6], [0, 0, 0.6]] }] : []),
    good: { c0: 'tower', c1: 'tower', c2: 'tower', 'y-1.5': 'stay', 'y1.5': 'stay', 'y-3': 'stay', y3: 'stay', 'y-4.5': 'stay', 'y4.5': 'stay' }, alt: { c0: 'tower', c1: 'tower', c2: 'tower', 'y-1.5': 'stay', 'y-3': 'stay', 'y-4.5': 'stay' }, altName: '한쪽 케이블 빼기',
    say: [[['c0', 'c1', 'c2'], '주탑을 세워요'], [['y-1.5', 'y1.5'], '양쪽을 똑같이 당겨요'], [['y-3', 'y3'], '더 멀리 당겨요'], [['y-4.5', 'y4.5'], '끝까지 당겨요']],
    idea: '주탑에서 상판을 바로 당겨요', real: ['사장교', '주탑과 상판을 케이블로 바로 이은 다리예요']
  });

  /* ───────── 뼈대. 철근 콘크리트와 철골 ───────── */
  const two = f => [0, 1].flatMap(f);
  add({
    id: 'rc', ch: 0, no: '1-2', name: '철근 콘크리트', ask: '철근을 세우고 콘크리트를 부으세요', limit: 9, set: 'wood',
    cam: { t: [0, 1.9, 0], d: 14, yaw: 0.36 }, tray: [['foot', 2], ['rebar', 2], ['form', 2], ['pour', 2], ['rcslab', 1]],
    slots: [...two(i => { const x = i ? 2.2 : -2.2; return [S('f' + i, 'foot', [x, 0, 0]),
      S('r' + i, 'rebar', [x, 1.9, 0], { need: p => p['f' + i] && !p['m' + i], base: p => !!p['f' + i], hint: '기초 위에, 거푸집보다 먼저 세워요' }),
      S('m' + i, 'form', [x, 1.79, 0], { need: p => p['f' + i], hint: '기초를 먼저 놓아요' }), S('c' + i, 'pour', [x, 1.79, 0], { need: p => p['m' + i], hint: '거푸집이 있어야 부을 수 있어요' })]; }),
      S('deck', 'rcslab', [0, 3.36, 0], { s: { w: 6.6 }, need: p => p.c0 && p.c1, hint: '기둥 두 개를 먼저 만들어요' })],
    main: 'deck', mainMsg: '바닥판을 올려 주세요', loadAt: row(3.71, 0.9),
    eval(p) { const no = [0, 1].filter(i => !p['r' + i]); return no.length ? { cap: no.length > 1 ? 2 : 4, weak: no.map(i => 'c' + i), mode: 'drop', why: '속에 철근이 없어 기둥이 갈라졌어요.' } : { cap: 11, weak: ['c0', 'c1'], mode: 'drop', why: '무게가 한계를 넘었어요.' }; },
    paths: () => [-2.2, 2.2].map(x => ({ k: 'push', pts: [[x * 0.4, 3.5, 0.4], [x * 0.9, 3.4, 0.4], [x, 2.9, 0.4], [x, 0, 0.4]] })),
    good: { f0: 'foot', f1: 'foot', r0: 'rebar', r1: 'rebar', m0: 'form', m1: 'form', c0: 'pour', c1: 'pour', deck: 'rcslab' }, alt: { f0: 'foot', f1: 'foot', m0: 'form', m1: 'form', c0: 'pour', c1: 'pour', deck: 'rcslab' }, altName: '철근 빼기',
    say: [[['f0', 'f1'], '기초를 놓아요'], [['r0', 'r1'], '철근 뼈대를 세워요'], [['m0', 'm1'], '거푸집으로 감싸요'], [['c0', 'c1'], '콘크리트를 부어 굳혀요'], [['deck'], '바닥판을 올려요']],
    idea: '콘크리트 속에 철근 뼈대가 들어 있어요', real: ['철근 콘크리트 구조', '아파트와 학교를 이렇게 지어요']
  });
  const FX = [-3.06, 0, 3.06];
  add({
    id: 'frame', ch: 0, no: '1-3', name: '철골 구조', ask: '철골 뼈대를 짜고 빗막대로 묶으세요', limit: 13, set: 'wood',
    cam: { t: [0, 2.3, 0], d: 15.5, yaw: 0.34 }, tray: [['scol', 6], ['sbeam', 4], ['brace', 4]],
    slots: [0, 1].flatMap(k => [...FX.map((x, i) => S('c' + i + k, 'scol', [x, 1.1 + 2.2 * k, 0], { need: p => !k || p['c' + i + '0'], hint: '아래층 기둥부터 세워요' })),
      ...FX.slice(1).map((x, j) => S('b' + j + k, 'sbeam', [x - 1.53, 2.0 + 2.2 * k, 0], { need: p => p['c' + j + k] && p['c' + (j + 1) + k], hint: '양쪽 기둥이 먼저예요' })),
      ...FX.slice(1).map((x, j) => S('x' + j + k, 'brace', [x - 1.53, 0.95 + 2.2 * k, 0], { need: p => p['b' + j + k], hint: '기둥과 보로 네모를 먼저 만들어요' }))]),
    main: p => !!(p.b01 && p.b11), mainMsg: '위층 보까지 올려 주세요', loadAt: row(4.41, 1.1),
    eval(p) {
      const n = [0, 1].map(k => +!!p['x0' + k] + +!!p['x1' + k]), w = [0, 1].filter(k => !n[k]);
      return { cap: w.length > 1 ? 3 : w.length ? 5 : 10, weak: (w.length ? w : [0]).flatMap(k => ['c0', 'c1', 'c2', 'b0', 'b1'].map(q => q + k)), mode: 'sway', y0: w[0] === 1 && w.length === 1 ? 2.2 : 0, H: 4.4, why: w.length ? '빗막대가 없는 층의 네모가 옆으로 찌그러졌어요.' : '무게가 한계를 넘었어요.' };
    },
    paths: p => FX.map(x => ({ k: 'push', pts: [[x, 4.3, 0.4], [x, 0, 0.4]] })).concat([0, 1].flatMap(k => [0, 1].filter(j => p['x' + j + k]).map(j => ({ k: 'pull', pts: [[FX[j] + 0.2, 0.05 + 2.2 * k, 0.4], [FX[j + 1] - 0.2, 1.85 + 2.2 * k, 0.4]] })))),
    good: { c00: 'scol', c10: 'scol', c20: 'scol', b00: 'sbeam', b10: 'sbeam', x00: 'brace', c01: 'scol', c11: 'scol', c21: 'scol', b01: 'sbeam', b11: 'sbeam', x11: 'brace' },
    alt: { c00: 'scol', c10: 'scol', c20: 'scol', b00: 'sbeam', b10: 'sbeam', c01: 'scol', c11: 'scol', c21: 'scol', b01: 'sbeam', b11: 'sbeam' }, altName: '빗막대 빼기',
    say: [[['c00', 'c10', 'c20'], '철골 기둥을 세워요'], [['b00', 'b10'], '보로 이어 네모를 만들어요'], [['x00'], '빗막대로 삼각형을 만들어요'], [['c01', 'c11', 'c21'], '한 층 더 올려요'], [['b01', 'b11'], '위층 보를 이어요'], [['x11'], '위층도 빗막대로 묶어요']],
    idea: '네모 뼈대에 빗막대를 대면 삼각형이 생겨요', real: ['철골 구조와 내진 설계', '빗막대는 지진에 흔들릴 때 뼈대를 잡아 줘요']
  });

  /* ───────── 옛집. 움집과 온돌 ───────── */
  const Q90 = Math.PI / 2, QA = [[0, 1], [1, 0], [0, -1], [-1, 0]];
  add({
    id: 'hut', ch: 6, no: '2-1', name: '움집', ask: '움집을 지어 몸을 숨기세요', limit: 12, set: 'wood',
    cam: { t: [0, 1.7, 0], d: 15, yaw: 0.5, pitch: 0.3 }, tray: [['hearth', 1], ['hpost', 4], ['hring', 1], ['rafter', 4], ['thatchA', 1], ['thatchB', 1]],
    env: [{ t: 'pit', p: [0, 0, 0] }],
    slots: [S('h', 'hearth', [0, 0.05, 0], { need: p => !p.ta, base: () => true, hint: '지붕을 덮기 전에 놓아요' }), ...[[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([a, b], i) => S('p' + i, 'hpost', [a * 1.12, 1.0, b * 1.12], { need: p => !p.ta, base: () => true })),
      S('g', 'hring', [0, 2.06, 0], { need: p => p.p0 && p.p1 && p.p2 && p.p3, hint: '기둥 네 개가 먼저예요' }),
      ...QA.map(([a, b], i) => S('r' + i, 'rafter', [0, 0, 0], { r: [0, i * Q90, 0], s: { door: i === 0 }, at: [a * 2.3, 1.3, b * 2.3], need: p => !p.ta, base: () => true, hint: '지붕을 덮기 전에 세워요' })),
      S('ta', 'thatchA', [0, 0, 0], { s: { b: [3.36, 0.1, 1.76, 2.15], door: 1 }, at: [0, 1.1, 2.4], need: p => p.r0 && p.r1 && p.r2 && p.r3, hint: '서까래를 빙 둘러 세워요' }), S('tb', 'thatchB', [0, 0, 0], { s: { b: [1.78, 2.12, 0.26, 4.02], top: 1 }, at: [0, 3.0, 0.8], need: p => p.ta, hint: '아래쪽부터 덮어요' })],
    main: 'tb', mainMsg: '이엉을 끝까지 덮어 주세요', loadAt: i => { const r = [1.5, 1.9, 2.3][i % 3], a = 0.4 + (i * 2.4) % 2.4; return [r * Math.cos(a), 0.36 + (3.5 - r) / 0.786, r * Math.sin(a)]; },
    eval(p) {
      if (!p.g) return { cap: 2, weak: ['r0', 'r1', 'r2', 'r3'], mode: 'drop', why: '기둥과 도리가 없어 서까래가 주저앉았어요.' };
      if (!p.h) return { cap: 6, weak: ['ta'], mode: 'drop', why: '한가운데 화덕이 빠져 움집이 아니에요.' };
      return { cap: 10, weak: ['r0', 'r1', 'r2', 'r3'], mode: 'drop', why: '무게가 한계를 넘었어요.' };
    },
    paths: () => [0.5, 1.8, 3.4, 4.6, 5.8].map(a => ({ k: 'push', pts: [[0.2 * Math.cos(a), 4, 0.2 * Math.sin(a)], [3.4 * Math.cos(a), 0, 3.4 * Math.sin(a)]] })),
    good: { h: 'hearth', p0: 'hpost', p1: 'hpost', p2: 'hpost', p3: 'hpost', g: 'hring', r0: 'rafter', r1: 'rafter', r2: 'rafter', r3: 'rafter', ta: 'thatchA', tb: 'thatchB' }, alt: { h: 'hearth', r0: 'rafter', r1: 'rafter', r2: 'rafter', r3: 'rafter', ta: 'thatchA', tb: 'thatchB' }, altName: '기둥 빼기',
    say: [[['h'], '땅을 파고 가운데에 화덕을 놓아요'], [['p0', 'p1', 'p2', 'p3'], '기둥 네 개를 세워요'], [['g'], '기둥 위를 도리로 이어요'], [['r0', 'r1', 'r2', 'r3'], '서까래를 빙 둘러 세워요'], [['ta', 'tb'], '이엉을 덮어요']],
    idea: '땅을 파고 서까래를 둥글게 세워 이엉을 덮었어요', real: ['신석기 시대 움집', '한곳에 머물러 살면서 지은 집이에요']
  });
  /* 온돌: 왼쪽 아궁이에서 오른쪽 굴뚝까지 불길이 곧게 지나가요. 앞쪽을 잘라 속이 보이게 했어요.
     아궁이 → 부넘기 → 고래(고래둑 사이) → 개자리 → 연도 → 굴뚝 */
  const OZ = [-1.0, -0.2, 0.6], OX = [-1.9, 0.1, 2.1], OT = [0.24, 0.17, 0.12], ridges = p => p.k0 && p.k1 && p.k2;
  add({
    id: 'ondol', ch: 6, no: '2-2', name: '온돌', ask: '아궁이에서 굴뚝까지 불길을 이으세요', limit: 11, set: 'han',
    cam: { t: [-0.2, 1.1, 0], d: 14, yaw: -0.52, pitch: 0.24 }, tray: [['agungi', 1], ['bunumgi', 1], ['gorae', 3], ['gaejari', 1], ['gudeul', 3], ['jangpan', 1], ['chimney', 1]],
    env: [{ t: 'obase', p: [0, 0, 0], id: 'e1' }],
    slots: [S('a', 'agungi', [-3.95, 0, 0]), S('n', 'bunumgi', [-2.72, 0.3, 0]), ...OZ.map((z, i) => S('k' + i, 'gorae', [0, 0.3, z], { at: [0, 0.8, z] })), S('j', 'gaejari', [2.72, 0, 0]),
      ...OX.map((x, i) => S('g' + i, 'gudeul', [x, 1.0, 0], { s: { t: OT[i] }, need: p => ridges(p) && (i < 2 || p.j), hint: i < 2 ? '고래둑을 먼저 쌓아요' : '고래둑과 개자리가 먼저예요' })),
      S('deck', 'jangpan', [0.1, 1.0, 0], { at: [0.1, 1.36, 0], s: { w: 6.1 }, need: p => p.g0 && p.g1 && p.g2, hint: '구들장을 빈틈없이 깔아요' }), S('z', 'chimney', [3.95, 0, 0])],
    main: 'deck', mainMsg: '방바닥을 덮어 주세요', loadAt: row(1.44, 0.85),
    eval(p) {
      const no = !p.a ? '아궁이가 없어 불을 땔 수 없어요.' : !p.n ? '부넘기가 없어 불길이 고래로 넘어가지 못했어요.' : !p.z ? '굴뚝이 없어 연기가 방으로 들어왔어요.' : '';
      return no ? { cap: 4, weak: ['g0', 'g1', 'g2', 'deck'], mode: 'drop', why: no } : { cap: 10, weak: ['g1', 'deck'], mode: 'drop', why: '무게가 한계를 넘었어요.' };
    },
    flow: '더운 공기', nook: [1.6, 0, 2.1], paths: () => [-0.6, 0.2, 0.95].map(z => ({ k: 'pull', pts: [[-5.3, 0.35, z * 0.3], [-4.0, 0.42, z * 0.4], [-3.1, 0.62, z * 0.7], [-2.6, 0.88, z], [-1.5, 0.84, z], [0, 0.82, z], [1.4, 0.84, z], [2.3, 0.8, z], [2.7, 0.45, z * 0.7], [3.2, 0.55, z * 0.2], [3.95, 0.8, 0], [3.95, 3.9, 0]] })),
    good: { a: 'agungi', n: 'bunumgi', k0: 'gorae', k1: 'gorae', k2: 'gorae', j: 'gaejari', g0: 'gudeul', g1: 'gudeul', g2: 'gudeul', deck: 'jangpan', z: 'chimney' }, alt: { a: 'agungi', n: 'bunumgi', k0: 'gorae', k1: 'gorae', k2: 'gorae', j: 'gaejari', g0: 'gudeul', g1: 'gudeul', g2: 'gudeul', deck: 'jangpan' }, altName: '굴뚝 빼기',
    say: [[['a'], '불을 때는 아궁이를 만들어요'], [['n'], '불길이 넘어가는 턱, 부넘기를 놓아요'], [['k0', 'k1', 'k2'], '고래둑을 나란히 쌓아 불길이 지나갈 고래를 만들어요'], [['j'], '고래 끝에 재와 그을음이 떨어지는 개자리를 파요'], [['g0', 'g1', 'g2'], '고래둑 위에 구들장을 깔아요'], [['deck'], '흙을 바르고 장판을 깔아요'], [['z'], '연기가 나갈 굴뚝을 세워요']],
    idea: '열기가 고래를 지나며 구들장을 데우고, 연기는 굴뚝으로 나가요', real: ['온돌', '방바닥 전체를 데우는 우리나라 난방이에요']
  });

  /* ───────── 돔 ───────── */
  add({
    id: 'dome', ch: 1, no: '3-3', name: '돔', ask: '둥근 벽 위에 돔을 올리세요', limit: 9, set: 'stone',
    cam: { t: [0, 2.3, 0], d: 15, yaw: 0.42, pitch: 0.3 }, tray: [['drumq', 4], ['drumt', 4], ['shell', 4], ['crown', 1]],
    slots: [...QA.map(([a, b], i) => S('d' + i, ['drumq', 'drumt'], [0, 0, 0], { r: [0, i * Q90, 0], s: { door: i % 2 === 0 }, at: [a * 2.8, 1.2, b * 2.8] })), ...QA.map(([a, b], i) => S('s' + i, 'shell', [0, 2.4, 0], { r: [0, i * Q90, 0], at: [a * 2.1, 3.6, b * 2.1], need: p => p['d' + i], hint: '둥근 벽을 먼저 쌓아요' })),
      S('deck', 'crown', [0, 4.5, 0], { need: p => p.s0 && p.s1 && p.s2 && p.s3, hint: '돔을 한 바퀴 이어요' })],
    main: 'deck', mainMsg: '꼭대기까지 올려 주세요', loadAt: i => { const r = [1.7, 2.1, 2.4][i % 3], a = 0.5 + (i * 2.4) % 2.2; return [r * Math.cos(a), 2.55 + Math.sqrt(Math.max(0.1, 2.75 ** 2 - r * r)), r * Math.sin(a)]; },
    eval(p) { const t = [0, 1, 2, 3].filter(i => p['d' + i] === 'drumt'); return { cap: t.length > 1 ? 2 : t.length ? 4 : 11, weak: t.length ? t.map(i => 'd' + i) : ['deck', 's0'], mode: 'drop', why: t.length ? '돔이 사방으로 밀어 얇은 벽이 벌어졌어요.' : '무게가 한계를 넘었어요.' }; },
    paths: () => [0.3, 1.2, 2.0, 2.9].map(a => ({ k: 'push', pts: [[0.9, 5.0], [1.7, 4.45], [2.35, 3.5], [2.65, 2.4], [2.8, 0]].map(([r, y]) => [r * Math.cos(a), y, r * Math.sin(a)]) })),
    good: { d0: 'drumq', d1: 'drumq', d2: 'drumq', d3: 'drumq', s0: 'shell', s1: 'shell', s2: 'shell', s3: 'shell', deck: 'crown' }, alt: { d0: 'drumt', d1: 'drumt', d2: 'drumt', d3: 'drumt', s0: 'shell', s1: 'shell', s2: 'shell', s3: 'shell', deck: 'crown' }, altName: '벽을 얇게',
    say: [[['d0', 'd1', 'd2', 'd3'], '두꺼운 벽을 둥글게 쌓아요'], [['s0', 's1', 's2', 's3'], '돌을 안쪽으로 기울여 올려요'], [['deck'], '꼭대기에 둥근 창을 남겨요']],
    idea: '아치를 한 바퀴 돌린 둥근 지붕이에요', real: ['로마 판테온', '꼭대기의 둥근 창으로 빛이 들어와요']
  });

  /* ───────── 종합. 자유 건축 ───────── */
  const FC = { tx: 4.6, ty: 5.8, sag: 3.75, ax: 7.1, ay: 3.3 }, FH = [-3.1, -1.6, 0, 1.6, 3.1], fy = x => FC.sag + (FC.ty - FC.sag) * (x / FC.tx) ** 2;
  add({
    id: 'freebridge', ch: 5, no: '종합', pick: '깊은 계곡 다리', free: true, name: '깊은 계곡 다리', ask: '원하는 방법으로 다리를 놓으세요', limit: 13, set: 'river',
    cam: { t: [0, 2.7, 0], d: 16 }, tray: [['bdeck', 1], ['rib', 4], ['post', 4], ['tower', 4], ['anchor', 2], ['cable', 1], ['hanger', 5]],
    env: [{ t: 'bank', p: [-6.7, 0, 0], s: { w: 4.4, h: 3.1, seat: 1 } }, { t: 'bank', p: [6.7, 0, 0], s: { w: 4.4, h: 3.1, seat: -1 } }],
    slots: [...archSlots(3.2), S('deck', 'bdeck', [0, 3.35, 0], { flex: true, s: { w: 9.6 } }),
      ...[-1, 1].flatMap((s, i) => [S('l' + i, 'tower', [s * 4.75, 3.1, 0], { s: { h: 1.35, w: 0.42 } }), S('m' + i, 'tower', [s * 4.75, 4.45, 0], { s: { h: 1.35, w: 0.42 }, need: p => p['l' + i], hint: '아래부터 쌓아요' }), S('an' + i, 'anchor', [s * 7.15, 3.1, 0])]),
      S('cable', 'cable', [0, 0, 0], { at: [0, 4.4, 0], s: FC, need: p => p.m0 && p.m1, hint: '주탑 두 개가 먼저예요' }),
      ...FH.map(x => S('h' + x, 'hanger', [x, (fy(x) + 3.45) / 2, 0], { s: { h: fy(x) - 3.45 }, need: p => p.cable && p.deck, hint: '케이블과 상판이 먼저예요' }))],
    main: 'deck', mainMsg: '상판을 놓아 주세요', loadAt: road(3.52, 1.2),
    eval(p) {
      const arch = archOn(p), hang = p.cable && FH.some(x => p['h' + x]), tied = p.an0 && p.an1;
      if (hang && !tied && !arch) return { cap: 2, weak: ['m0', 'm1', 'l0', 'l1', 'cable'], mode: 'inward', side: 0, x0: 4, y0: 3.1, H: 2.7, why: '케이블 끝을 땅에 묶지 않아 주탑이 기울었어요.' };
      const { gap, mid } = widest([-4.6, 4.6, ...(arch ? [0, ...PX.filter(x => p['k' + x])] : []), ...(p.cable && tied ? FH.filter(x => p['h' + x]) : [])]), c = Math.max(1, spanCap(gap));
      return c >= 8 ? { cap: c, weak: arch ? ['g1', 'g2'] : ['cable', ...FH.map(x => 'h' + x)], mode: 'snap', cx: 0, w: 8, why: '무게가 한계를 넘었어요.' } : { cap: c, weak: ['deck'], mode: 'bend', cx: mid, w: gap, why: '받침이나 줄이 모자란 곳에서 상판이 휘었어요.' };
    },
    paths: p => (archOn(p) ? archPath(p) : []).concat(p.cable ? FH.filter(x => p['h' + x]).map(x => ({ k: 'pull', pts: [[x, 3.45, 1], [x, fy(x), 1]] })).concat([-1, 1].map(s => ({ k: 'pull', pts: range(0, 4.6, 0.92).map(x => [s * x, fy(x), 1]).concat([[s * FC.ax, FC.ay, 1]]) }))) : [])
  });
  add({
    id: 'freehall', ch: 5, no: '종합', pick: '기둥 없는 넓은 천장', free: true, name: '기둥 없는 넓은 천장', ask: '원하는 방법으로 천장을 받치세요', limit: 14, set: 'stone', cost: { thickw: 2 },
    cam: { t: [0, 5, 0], d: 22 }, tray: [['thinw', 6], ['thickw', 6], ['round', 1], ['pointed', 1], ['gable', 1], ['buttress', 2], ['flying', 2]],
    slots: gothicSlots(2.3, 1.4, { w: 6.1, h: 4.2, pointed: 2.3, lift: 1.4 }, ['round', 'pointed']), main: 'deck', mainMsg: '지붕을 올려 주세요', loadAt: ridge(8.52),
    eval(p) {
      const pt = p.ceil === 'pointed', r = wallCap({ t: { L: wt(p, 'L'), R: wt(p, 'R') }, share: { L: shareOf(p, 'L'), R: shareOf(p, 'R') }, span: 4.6, rise: pt ? 3.8 : 2.3, h: 1.4, rho: 1.5, roof: 1 });
      return { cap: Math.min(12, clampCap(r.cap)), weak: wallWeak(r, (r.both ? ['L', 'R'] : [r.side]).flatMap(s => ['hi' + s, 'lo' + s])), mode: 'lean', side: r.both ? 0 : r.side === 'L' ? -1 : 1, y0: 0, H: 4.2, x0: 2.2, why: r.cap >= 8 ? '무게가 한계를 넘었어요.' : '천장이 옆으로 밀어 벽이 벌어졌어요.' };
    },
    paths: p => ['L', 'R'].flatMap(sd => { const s = sd === 'L' ? -1 : 1, o = [{ k: 'push', pts: [[0, 7.6, 0], [s * 1.3, 6.4, 0], [s * 2.2, 4.8, 0], [s * 2.6, 3.8, 0], [s * 2.6, 0, 0]] }]; if (p['hi' + sd]) o.push({ k: 'push', pts: [[s * 2.6, 4.3, 0], [s * 3.9, 4.1, 0], [s * 4.8, 3.4, 0], [s * 4.9, 0, 0]] }); return o; })
  });
  add({
    id: 'freeeave', ch: 5, no: '종합', pick: '무거운 기와지붕', free: true, name: '무거운 기와지붕', ask: '공포를 골라 지붕을 받치세요', limit: 10, set: 'han', cost: { gongpo: 2 },
    cam: { t: [0, 2.6, 0], d: 16, yaw: 0.5, pitch: 0.04 }, tray: [['minigong', 5], ['gongpo', 5], ['roof', 1]],
    env: [-4, 0, 4].map((x, i) => ({ t: 'hcol', p: [x, 0, 0], id: 'e' + i })).concat({ t: 'plate', p: [0, 2.35, 0], s: { w: 9.4 } }),
    rails: [gongRail(['gongpo', 'minigong'])], slots: [S('deck', 'roof', [0, 3.75, 0], { s: { w: 10.4, big: true }, need: p => xsOf(p, 'g').some(x => x <= -3.5) && xsOf(p, 'g').some(x => x >= 3.5), hint: '양쪽 끝을 먼저 받쳐요' })],
    main: 'deck', mainMsg: '지붕을 올려 주세요', loadAt: roofLoad(4.22, [0, -2, 2, -4, 4, -1, 1, -3, 3]),
    eval(p) {
      const t = trib(xsOf(p, 'g')).map(o => ({ x: o.x, c: (p['g' + o.x] === 'gongpo' ? 3.4 : 2.0) * 9 / o.t - 4 })), m = Math.min(...t.map(o => o.c));
      return { cap: Math.max(1, clampCap(m)), weak: t.filter(o => o.c < m + 0.01).map(o => 'g' + o.x), mode: 'droop', y0: 3.75, why: m >= 8 ? '무게가 한계를 넘었어요.' : '작은 공포 하나에 무게가 몰렸어요.' };
    },
    paths: p => xsOf(p, 'g').map(x => ({ k: 'push', pts: [[x, 4.0, 1.9], [x, 3.4, 1], [x, 2.6, 0], [x, 2.35, 0], [Math.round(x / 4) * 4, 2.2, 0], [Math.round(x / 4) * 4, 0, 0]] }))
  });

  /* ───────── 모양 ───────── q 특징이 되는 부재 찾기, key 정답, tags 이름표, idea 모양 한 줄 */
  const re = x => (id, t) => x.test(id), off = id => { const x = +id.slice(1); return id[0] === 'g' && Math.min(...[-4, 0, 4].map(c => Math.abs(x - c))) > 0.6; };
  const SHAPE = {
    beam: ['가로로 누운 보를 누르세요', re(/^d/), [['p', '기둥'], ['d', '보']], '세로로 선 기둥이 가로로 누운 보를 받쳐요'],
    rc: ['콘크리트를 부을 틀, 거푸집을 누르세요', re(/^m/), [['c1', '콘크리트'], ['r1', '철근'], ['f0', '기초']]],
    frame: ['비스듬한 빗막대를 누르세요', re(/^x/), [['c01', '기둥'], ['b1', '보'], ['x', '빗막대']]],
    hut: ['지붕을 덮은 이엉을 누르세요', re(/^t/), [['tb', '이엉'], ['r1', '서까래'], ['h', '화덕']]],
    ondol: ['불길이 지나가는 고래를 누르세요', re(/^k/), [['a', '아궁이', -0.4, -0.5, 0], ['n', '부넘기', 0, 0.1, 1], ['k2', '고래', 0, 0, 0.6], ['g1', '구들장', 0, 0.1, 1], ['j', '개자리', 0, -0.2, 1], ['z', '굴뚝']]],
    arch: ['꼭대기에 끼운 이맛돌을 누르세요', re(/^s3$/), [['s3', '이맛돌'], ['s1', '쐐기돌']], '쐐기 모양 돌이 맞물려 반원을 이뤄요'],
    aqueduct: ['반원 모양 아치를 누르세요', re(/^v/), [['v1', '아치'], ['deck', '물길'], ['b0', '기둥']], '똑같은 아치를 옆으로 줄지어 이은 모양이에요'],
    dome: ['둥근 지붕, 돔을 누르세요', re(/^(s\d|deck)/), [['deck', '둥근 창'], ['s1', '돔'], ['d1', '두꺼운 벽']]],
    roman: ['굵고 두꺼운 벽을 누르세요', re(/^w/), [['c1', '배럴 볼트'], ['c0', '반원 아치', 0, 0.1, 1.5], ['wR1', '두꺼운 벽'], ['wL1', '작은 창', 0, 0, 1.2]], '반원 아치를 이은 배럴 볼트를 두꺼운 벽이 받쳐요'],
    gothic: ['플라잉 버트레스를 누르세요', re(/^(hi|lo)/), [['ceil', '리브 볼트', 0, 1.3, 0], ['ceil', '첨두아치', -0.95, 0.8, 1.4], ['hiR', '플라잉 버트레스'], ['loR', '플라잉 버트레스'], ['pierL', '버트레스', 0, -1.2, 0], ['wL1', '얇고 높은 벽']], '첨두아치와 리브 볼트를 플라잉 버트레스가 밖에서 받쳐요'],
    jusimpo: ['기둥 위의 공포를 누르세요', re(/^t/), [['t00', '주두'], ['t02', '대첨차', 0.5, 0.1, 0], ['t01', '소첨차', 0.4, -0.05, 0], ['t12', '살미', 0, 0, 1.3], ['e', '창방', 0, 2.0, 0]], '공포가 기둥 위에만 있어요'],
    dapo: ['기둥 사이에 놓인 주간포를 누르세요', off, [['g0', '주상포'], ['g2', '주간포'], ['e', '평방', -3, 2.45, 0.4], ['e', '창방', -1.6, 2.1, 0]], '공포가 기둥 사이에도 있어요'],
    ikgong: ['새 날개 모양 부재, 익공을 누르세요', re(/^t.[02]/), [['t20', '초익공', 0, 0, 1.4], ['t11', '주두'], ['t22', '이익공', 0, 0.1, 1.4], ['e', '창방', -1.5, 2.0, 0]], '새 날개 모양 부재, 익공이 기둥 위에 있어요'],
    rahmen: ['한 몸으로 이은 곳을 누르세요', re(/^j/), [['j', '한 몸으로 이음'], ['deck', '상판'], ['q', '기둥']], '기둥과 상판이 한 몸으로 이어진 모양이에요'],
    simple: ['', re(/^deck/), [['deck', '상판'], ['u', '기둥']], '기둥 위에 상판을 얹기만 한 모양이에요'],
    truss: ['비스듬한 빗막대를 누르세요', (id, t) => t === 'barD', [['L2TL', '삼각형 뼈대'], ['deck', '상판']], '곧은 막대를 삼각형으로 이은 모양이에요'],
    archbridge: ['상판을 받치는 아치를 누르세요', re(/^g/), [['g1', '아치'], ['deck', '상판'], ['k3.1', '세로 받침']], '둥근 아치가 상판을 아래에서 받쳐요'],
    suspension: ['굽은 주케이블을 누르세요', re(/^cable/), [['m0', '주탑'], ['cable', '주케이블'], ['h1', '행어 케이블'], ['an1', '앵커']], '굽은 주케이블에 세로 줄로 상판을 매달아요'],
    cablestay: ['주탑에서 뻗은 케이블을 누르세요', re(/^y/), [['c2', '주탑'], ['y3', '케이블']], '주탑에서 뻗은 빗줄이 상판을 바로 당겨요'],
    freebridge: ['상판을 받치거나 매다는 것을 누르세요', re(/^(g|k|cable|h)/), [['cable', '주케이블'], ['g1', '아치'], ['deck', '상판']]],
    freehall: ['천장을 받치는 것을 누르세요', re(/^(w|pier|hi|lo)/), [['ceil', '볼트', 0, 1.3, 0], ['hiR', '플라잉 버트레스'], ['wL1', '벽']]],
    freeeave: ['지붕을 받치는 공포를 누르세요', re(/^g/), [['g', '공포']]]
  };
  Object.entries(SHAPE).forEach(([i, [q, key, tags, idea]]) => Object.assign(B[i], { q, key, tags }, idea ? { idea } : {}));

  /* ───────── 공통 규칙 ───────── */
  const slotOf = (b, id) => b.slots.find(s => s.id === id) || railSlot(b, id);
  const railsOf = (b, t) => (b.rails || []).filter(r => r.types.includes(t));
  /* 지금 놓을 수 있는 자리. 마음대로 놓는 줄은 step 간격으로 보여 줘요 */
  function openFor(b, p, t, step) {
    const l = b.slots.filter(s => canPlace(b, p, s.id, t)); railsOf(b, t).forEach(r => { const xs = r.on ? xsOf(p, r.on) : r.span.flatMap(([a, c]) => { const o = []; for (let x = Math.ceil(a / step - 1e-6) * step; x <= c + 1e-6; x += step) o.push(R1(x)); return o; }); xs.forEach(x => { if (canPlace(b, p, r.k + x, t)) l.push(slotOf(b, r.k + x)); }); }); return l;
  }
  const anySlot = (b, t) => b.slots.find(s => s.types.includes(t)) || railsOf(b, t).map(r => railSlot(b, r.k + R1(r.on ? 0 : r.span[0][1])))[0];
  const costOf = (b, t) => (b.cost && b.cost[t]) || 1;
  const usedOf = (b, p) => Object.values(p).reduce((a, t) => a + costOf(b, t), 0);
  const isReady = (b, p) => typeof b.main === 'function' ? b.main(p) : !!p[b.main];
  /* 이 자리에 이 부재를 놓을 수 있는지 */
  const canPlace = (b, p, id, t) => { const s = slotOf(b, id); return !!s && !p[id] && s.types.includes(t) && !!s.need(p, t); };
  /* 빼도 남은 부재가 그대로 서 있는지 */
  const canRemove = (b, p, id) => { const q = { ...p }; delete q[id]; return standing(b, q).length === Object.keys(q).length; };
  /* 받침이 사라진 부재를 차례로 걸러 내고 남는 것 */
  function standing(b, p) {
    const q = { ...p }; let again = true;
    while (again) { again = false; for (const id of Object.keys(q)) { const rest = { ...q }; delete rest[id]; const s = slotOf(b, id); if (!s || !(s.base || s.need)(rest, q[id])) { delete q[id]; again = true; } } }
    return Object.keys(q);
  }
  /* 선생님 화면에서 받은 자료가 규칙에 맞는지 확인 */
  function valid(b, p) {
    if (!p || typeof p !== 'object') return false;
    const n = {}; for (const [id, t] of Object.entries(p)) { const s = slotOf(b, id); if (!s || !s.types.includes(t)) return false; n[t] = (n[t] || 0) + 1; }
    if (Object.entries(n).some(([t, k]) => k > ((b.tray.find(o => o[0] === t) || [0, 0])[1]))) return false;
    return standing(b, p).length === Object.keys(p).length && isReady(b, p);
  }
  function judge(b, p, guess) {
    const r = b.eval(p), used = usedOf(b, p), ok = r.cap >= b.goal && !r.style, hit = !!guess && !!p[guess] && !!b.key(guess, p[guess]), lean = ok && used <= b.limit;
    return { ...r, guess: guess || '', held: r.cap, used, ok, hit, stars: (ok ? 1 : 0) + (lean ? 1 : 0) + (ok && hit ? 1 : 0) };
  }

  const CHAPTERS = [
    { name: '기둥과 뼈대', lessons: ['beam', 'rc', 'frame'] }, { name: '아치와 돔', lessons: ['arch', 'aqueduct', 'dome'] }, { name: '성당', lessons: ['roman', 'gothic'] },
    { name: '공포', lessons: ['jusimpo', 'dapo', 'ikgong'] }, { name: '교량', lessons: ['simple', 'rahmen', 'truss', 'archbridge', 'suspension', 'cablestay'] }, { name: '자유 건축', lessons: [] }, { name: '옛집', lessons: ['hut', 'ondol'] }
  ];
  /* 열일곱 판. 여러 개가 묶인 판은 시작할 때 하나를 골라요 */
  const ROUNDS = [['beam'], ['rc'], ['frame'], ['hut'], ['ondol'], ['arch'], ['aqueduct'], ['dome'], ['roman'], ['gothic'], ['jusimpo'], ['dapo'], ['ikgong'], ['rahmen'], ['truss', 'archbridge'], ['suspension', 'cablestay'], ['freebridge', 'freehall', 'freeeave']]
    .map((ids, i, all) => ({ i, ids, ch: B[ids[0]].ch, name: i === all.length - 1 ? '자유 건축' : ids.length > 1 ? B[ids[0]].name + '·' + B[ids[1]].name : B[ids[0]].name }));
  const PIECES = { pillar: '기둥', beam: '보', wedge: '쐐기돌', block: '네모돌', slab: '상판', thin: '좁은 돌', thick: '넓은 돌', archunit: '아치', channel: '물길', thinw: '얇은 벽', thickw: '두꺼운 벽', vault: '배럴 볼트', gable: '지붕', round: '배럴 볼트', pointed: '리브 볼트', buttress: '버트레스', flying: '플라잉 버트레스', dugong: '주두', armS: '소첨차', armL: '대첨차', wing: '익공', roof: '지붕', gongpo: '공포', minigong: '작은 공포', pierb: '기둥돌', bdeck: '상판', joint: '이음', barH: '가로 막대', barV: '세로 막대', barD: '빗막대', rib: '아치', post: '세로 받침', tower: '주탑', anchor: '앵커', cable: '주케이블', hanger: '행어 케이블', stay: '케이블',
    foot: '기초', rebar: '철근', form: '거푸집', pour: '콘크리트', rcslab: '바닥판', scol: '철골 기둥', sbeam: '철골 보', brace: '빗막대', hearth: '화덕', hpost: '기둥', hring: '도리', rafter: '서까래', thatchA: '아래 이엉', thatchB: '위 이엉', agungi: '아궁이', bunumgi: '부넘기', gorae: '고래둑', gaejari: '개자리', gudeul: '구들장', jangpan: '장판', chimney: '굴뚝', drumq: '두꺼운 벽', drumt: '얇은 벽', shell: '돔', crown: '둥근 창' };

  const TEMP = { form: 1 }; /* 다 지으면 떼어 내는 부재 */
  const api = { TEMP, B, xsOf, railsOf, openFor, anySlot, CHAPTERS, ROUNDS, PIECES, slotOf, usedOf, costOf, isReady, canPlace, canRemove, standing, valid, judge, cabY, solveTruss };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.CORE = api;
})(typeof self !== 'undefined' ? self : this);
