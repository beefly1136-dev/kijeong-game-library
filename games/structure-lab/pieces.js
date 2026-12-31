/* 3D 부재. 모두 코드로 만들어 내려받을 그림이 없어요. */
(function () {
  'use strict';
  const T = THREE, { cabY } = CORE;
  const rnd = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  /* 재질 */
  function tex(draw, rep, size) {
    const c = document.createElement('canvas'); c.width = c.height = size || 256; draw(c.getContext('2d'), c.width, rnd(4177));
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep, rep); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t;
  }
  const speck = (base, dots, n) => (g, s, r) => {
    g.fillStyle = base; g.fillRect(0, 0, s, s);
    for (let i = 0; i < n; i++) { g.globalAlpha = 0.05 + r() * 0.16; g.fillStyle = dots[Math.floor(r() * dots.length)]; const q = 1 + r() * r() * 9; g.beginPath(); g.ellipse(r() * s, r() * s, q, q * (0.5 + r() * 0.6), r() * 3, 0, 7); g.fill(); }
    g.globalAlpha = 1;
  };
  const grain = (base, line) => (g, s, r) => {
    g.fillStyle = base; g.fillRect(0, 0, s, s); g.strokeStyle = line;
    for (let i = 0; i < 46; i++) { g.globalAlpha = 0.08 + r() * 0.2; g.lineWidth = 0.6 + r() * 2.2; const y = r() * s, a = r() * 7; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(s * 0.3, y + a, s * 0.6, y - a, s, y); g.stroke(); }
    g.globalAlpha = 1;
  };
  /* 돌벽: 크기가 다른 돌을 줄눈으로 나눠요 */
  const ashlar = (g, s, r) => { g.fillStyle = '#8f866f'; g.fillRect(0, 0, s, s); const n = 5, h = s / n; for (let j = 0; j < n; j++) { let x = -(j % 2) * s * 0.12; while (x < s) { const w = s * (0.2 + 0.05 * ((j * 7 + Math.round(x)) % 4)), v = 0.9 + r() * 0.2; g.fillStyle = `rgb(${200 * v | 0},${188 * v | 0},${162 * v | 0})`; g.fillRect(x + 2, j * h + 2, w - 4, h - 4); g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(x + 2, j * h + 2, w - 4, 3); g.fillStyle = 'rgba(60,45,20,.18)'; g.fillRect(x + 2, j * h + h - 6, w - 4, 4); x += w; } } for (let i = 0; i < 500; i++) { g.globalAlpha = r() * 0.12; g.fillStyle = r() < 0.5 ? '#5d5238' : '#fff'; g.fillRect(r() * s, r() * s, 1 + r() * 3, 1 + r() * 3); } g.globalAlpha = 1; };
  /* 색유리창: 납 테두리로 나눈 색 조각 */
  const glassy = (g, s, r) => { g.fillStyle = '#0c0d12'; g.fillRect(0, 0, s, s); const c = ['#23418f', '#8f1f24', '#1f6e5a', '#c08a26', '#4b2a78', '#2b6ba8'], n = 4, k = 8, w = s / n, h = s / k; for (let j = 0; j < k; j++) for (let i = 0; i < n; i++) { g.fillStyle = c[Math.floor(r() * c.length)]; g.beginPath(); g.moveTo(i * w + w / 2, j * h + 3); g.lineTo(i * w + w - 3, j * h + h / 2); g.lineTo(i * w + w / 2, j * h + h - 3); g.lineTo(i * w + 3, j * h + h / 2); g.fill(); [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(([a, b]) => { g.fillStyle = c[Math.floor(r() * c.length)]; const x = i * w + a * w, y = j * h + b * h, p = a ? -1 : 1, q = b ? -1 : 1; g.beginPath(); g.moveTo(x + p * 3, y + q * 3); g.lineTo(x + p * (w / 2 - 3), y + q * 3); g.lineTo(x + p * 3, y + q * (h / 2 - 3)); g.fill(); }); } };
  const turn = t => { t.center.set(0.5, 0.5); t.rotation = Math.PI / 2; return t; };
  let M = null;
  function mats() {
    if (M) return M;
    const lin = c => new T.Color(c).convertSRGBToLinear();
    const m = (o) => new T.MeshStandardMaterial(Object.assign({ roughness: 0.85, metalness: 0 }, o, o.color ? { color: lin(o.color) } : {}));
    M = {
      stone: m({ map: tex(speck('#dccfb4', ['#a8977a', '#f4ead6', '#bba987', '#8f8068'], 900), 0.45) }),
      stone2: m({ map: tex(speck('#c9b48f', ['#9a8560', '#e4d3b1', '#87734f'], 900), 0.45) }),
      wall: m({ map: tex(ashlar, 0.55) }), web: m({ map: tex(speck('#cdbd9c', ['#a8977a', '#e2d3b4', '#8f8068'], 700), 0.5), side: T.DoubleSide }),
      stain: m({ map: tex(glassy, 1), side: T.DoubleSide, roughness: 0.3 }),
      grey: m({ map: tex(speck('#b9bcbb', ['#8d9191', '#dadddc', '#9ea2a1'], 800), 0.4) }),
      wood: m({ map: tex(grain('#c98f52', '#7d4c1e'), 0.5), roughness: 0.7 }),
      wood2: m({ map: tex(grain('#e0b67c', '#a87333'), 0.5), roughness: 0.75 }),
      red: m({ map: tex(grain('#a8432f', '#6d2416'), 0.5), roughness: 0.7 }),
      green: m({ map: tex(grain('#3f8f7b', '#205848'), 0.5), roughness: 0.65 }),
      green2: m({ map: tex(grain('#5fae8e', '#2c6d57'), 0.5), roughness: 0.65 }),
      gold: m({ color: '#e8b64a', roughness: 0.6 }),
      tile: m({ color: '#4a5560', roughness: 0.75 }), tile2: m({ color: '#5d6975', roughness: 0.7 }),
      steel: m({ color: '#d9573a', roughness: 0.45, metalness: 0.25 }), steel2: m({ color: '#e9edf0', roughness: 0.45, metalness: 0.2 }),
      rock: m({ color: '#8f8a84', flatShading: true, roughness: 0.95 }), rock2: m({ color: '#7b6a60', flatShading: true, roughness: 0.95 }),
      road: m({ color: '#5b6670', roughness: 0.9 }), line: m({ color: '#f4f1e6', roughness: 0.9 }),
      slate: m({ color: '#8b4a3a', roughness: 0.8 }),
      water: new T.MeshStandardMaterial({ color: lin('#3f93b8'), roughness: 0.18, metalness: 0.1, transparent: true, opacity: 0.86 }),
      grass: m({ color: '#8dba6a' }), soil: m({ color: '#a98a64' }), leaf: m({ color: '#5f9a57', flatShading: true }),
      rust: m({ color: '#a4532c', roughness: 0.75, metalness: 0.2 }), straw: m({ map: turn(tex(grain('#b8954e', '#5f4517'), 1.6)) }), straw2: m({ map: turn(tex(grain('#99783a', '#4c3712'), 1.6)) }), slab2: m({ color: '#7f7a72', roughness: 0.95 }), paper: m({ color: '#d9b463', roughness: 0.5 }), soot: m({ color: '#17120f' }), fire: new T.MeshBasicMaterial({ color: lin('#ff9a3c'), toneMapped: false }),
      iron: m({ color: '#4a5561', roughness: 0.5, metalness: 0.15 }), brass: m({ color: '#f0b93a', roughness: 0.5, metalness: 0.1 }), glass: m({ color: '#bfe3ee', roughness: 0.2 })
    };
    M.stain.emissiveMap = M.stain.map; M.stain.emissive = new T.Color('#ffffff'); M.stain.emissiveIntensity = 0.34; return M;
  }

  /* 기본 모양 */
  const mesh = (g, m) => { const o = new T.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o; };
  function prism(pts, d, m, bv, holes) {
    const b = bv === undefined ? 0.035 : bv, sh = new T.Shape(pts.map(p => new T.Vector2(p[0], p[1])));
    if (holes) holes.forEach(h => sh.holes.push(new T.Path(h.map(p => new T.Vector2(p[0], p[1])))));
    const g = new T.ExtrudeGeometry(sh, { depth: d - 2 * b, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 2, curveSegments: 12 });
    g.translate(0, 0, -(d - 2 * b) / 2); return mesh(g, m);
  }
  const box = (w, h, d, m, bv) => prism([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], d, m, bv);
  const cyl = (r1, r2, h, m, n) => mesh(new T.CylinderGeometry(r1, r2, h, n || 20), m);
  const at = (o, x, y, z) => { o.position.set(x || 0, y || 0, z || 0); return o; };
  const grp = (...a) => { const g = new T.Group(); a.flat().forEach(o => o && g.add(o)); return g; };
  function rod(a, b, r, m) { const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A), o = cyl(r, r, d.length(), m, 10); o.position.copy(A).addScaledVector(d, 0.5); o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()); return o; }
  const tube = (pts, r, m) => mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), pts.length * 5, r, 8), m);
  const arc = (r, a0, a1, n, cx, cy) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [(cx || 0) + r * Math.cos(a), (cy || 0) + r * Math.sin(a)]; });
  const ringSeg = (r1, r2, half, d, m) => { const rm = (r1 + r2) / 2, n = half > 0.3 ? 10 : 1, H = Math.PI / 2; const f = r => arc(r, H + half * 0.985, H - half * 0.985, n).map(([x, y]) => [x, y - rm]); return prism([...f(r1), ...f(r2).reverse()], d, m); };
  /* 가운데가 휘는 판: x 방향으로 잘게 나눠요 */
  const strip = (w, h, d, m, y, z) => { const o = mesh(new T.BoxGeometry(w, h, d, 48, 1, 1), m); return at(o, 0, y || 0, z || 0); };

  function pointedPts(inner, th) {
    const R = 2 * inner, Ro = R + th, top = Math.sqrt(R * R - inner * inner), to = Math.sqrt(Ro * Ro - inner * inner);
    const aI = Math.atan2(top, inner), aO = Math.atan2(to, inner);
    const right = (r, a, n) => arc(r, 0, a, n, -inner), flip = p => p.map(([x, y]) => [-x, y]);
    return { outer: [...right(Ro, aO, 12), ...flip(right(Ro, aO, 12)).reverse().slice(1)], inner: [...right(R, aI, 12), ...flip(right(R, aI, 12)).reverse().slice(1)] };
  }
  const endBlock = (x, y, z, m) => at(prism([[-0.09, -0.08], [0.09, -0.08], [0.14, 0.08], [-0.14, 0.08]], 0.28, m, 0.015), x, y, z);
  const armShape = (L, h) => [[-L, h * 0.35], [-L * 0.9, -h * 0.15], [-L * 0.62, -h / 2], [L * 0.62, -h / 2], [L * 0.9, -h * 0.15], [L, h * 0.35], [L, h / 2], [-L, h / 2]];
  /* 십자로 짠 공포 한 단: 벽과 나란한 첨차, 앞뒤로 뻗은 살미, 끝마다 얹은 소로. beak가 있으면 살미 끝을 새 부리처럼 치켜 깎아요(쇠서) */
  const beakShape = (L, h) => [[-L - 0.42, h * 0.62], [-L - 0.1, -h * 0.28], [-L * 0.62, -h / 2], [L * 0.62, -h / 2], [L + 0.1, -h * 0.28], [L + 0.42, h * 0.62], [L + 0.06, h * 0.3], [L - 0.1, h / 2], [-L + 0.1, h / 2], [-L - 0.06, h * 0.3]];
  function arm(L, Lx, m, beak) {
    const z = prism(beak ? beakShape(L, 0.3) : armShape(L, 0.3), 0.24, m.green, 0.02); z.rotation.y = Math.PI / 2; z.position.y = -0.08;
    const x = at(prism(armShape(Lx, 0.3), 0.22, m.green2, 0.02), 0, -0.08, 0);
    return grp(z, x, endBlock(0, 0.15, L * 0.88, m.gold), endBlock(0, 0.15, -L * 0.88, m.gold), endBlock(Lx * 0.86, 0.15, 0, m.gold), endBlock(-Lx * 0.86, 0.15, 0, m.gold), endBlock(0, 0.15, 0, m.gold));
  }
  const dugong = (m, k) => prism([[-0.24 * k, -0.21], [0.24 * k, -0.21], [0.36 * k, 0], [0.36 * k, 0.21], [-0.36 * k, 0.21], [-0.36 * k, 0]], 0.68 * k, m.red, 0.02);

  const ribY = x => 0.8 + 2.4 * (1 - (x / 4.4) ** 2);
  const roofY = z => 0.1 + 1.6 * Math.pow(Math.max(0, 1 - Math.abs(z) / 2.55), 1.35);

  /* 앞면을 향해(+z) 놓인 단면을 좌우로 벌려 만든 쐐기 */
  function hexa(q, w, m) { const v = [-1, 1].flatMap(k => q.map(([r, y]) => [k * w(r), y, r])), f = [[0, 1, 2, 3], [7, 6, 5, 4], [0, 4, 5, 1], [1, 5, 6, 2], [2, 6, 7, 3], [3, 7, 4, 0]], a = [], u = []; f.forEach(([i, j, k, l]) => { [i, j, k, i, k, l].forEach(n => { a.push(...v[n]); u.push((v[n][0] + v[n][2]) * 0.5, v[n][1] * 0.5); }); }); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(a, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.computeVertexNormals(); return mesh(g, m); }
  function drum(s, th, mt, m) { const g = grp(), n = 6, q = Math.PI / 2 / n; for (let j = 0; j < 4; j++) for (let i = 0; i < n; i++) { if (s.door && (i === 2 || i === 3) && j < 3) continue; const a = (i + 0.5) * q + Math.PI / 4, o = hexa([[2.4, j * 0.6], [2.4 + th, j * 0.6], [2.4 + th, j * 0.6 + 0.585], [2.4, j * 0.6 + 0.585]], r => r * Math.tan(q / 2) * 0.985, (i + j) % 3 ? mt : m.stone); o.rotation.y = Math.PI / 2 - a; g.add(o); } return g; }

  /* 이맛돌: 아치 한가운데에 마지막으로 끼우는 쐐기돌. 다른 돌보다 조금 크고 앞으로 나와요 */
  const keyStone = m => { const h = Math.PI / 14 * 0.985, f = r => r * Math.tan(h), q = 2.25; return prism([[-f(1.72), 1.72 - q], [f(1.72), 1.72 - q], [f(2.92), 2.92 - q], [-f(2.92), 2.92 - q]], 1.74, m.stone2); };
  /* 뾰족한 아치의 반쪽: 너비 a, 높이 r. 옆에서 꼭대기까지 n칸 */
  const ogive = (a, r, n) => { const R = (a * a + r * r) / (2 * a), t = Math.asin(Math.min(1, r / R)); return Array.from({ length: n + 1 }, (_, i) => { const u = t * i / n; return [R * Math.cos(u) - (R - a), R * Math.sin(u)]; }); };
  const ogiveRing = (a, r, th, n) => { const i = ogive(a, r, n), o = ogive(a + th, r + th * 1.5, n), full = l => [...l, ...l.slice(0, -1).reverse().map(([x, y]) => [-x, y])]; return { inner: full(i), outer: full(o) }; };
  /* 창이 난 벽 한 단. win: 고딕의 길고 뾰족한 색유리창(L), 로마네스크의 작고 둥근 창(R). 앞뒤(z)로 펼친 모양을 두께 w만큼 밀어요 */
  function wallBlock(w, d, s, mt, m) {
    const h = s.h, H = h / 2, D = d / 2, g = grp(), put = (pts, t, k, bv, holes) => { const o = prism(pts, t, k, bv, holes); o.rotation.y = Math.PI / 2; g.add(o); return o; }, solid = [[-D, -H], [D, -H], [D, H], [-D, H]];
    if (s.win === 'L') {
      const c = 0.78, a = 0.34; if (s.i === 0) put([[-D, -H], [D, -H], [D, H], [c + a, H], [c + a, H - 0.5], [c - a, H - 0.5], [c - a, H], [-c + a, H], [-c + a, H - 0.5], [-c - a, H - 0.5], [-c - a, H], [-D, H]], w, mt);
      else if (s.i === 1) [[-D, -c - a], [-c + a, c - a], [c + a, D]].forEach(([p, q]) => put([[p, -H], [q, -H], [q, H], [p, H]], w, mt, 0.02));
      else { const t = z => ogive(a, 0.62, 7).map(([x, y]) => [x, y - 0.3]), arc1 = z => { const l = t(); return [[z + a, -H], ...l.map(([x, y]) => [z + x, y]), ...l.slice(0, -1).reverse().map(([x, y]) => [z - x, y]), [z - a, -H]]; }; put([[D, H], [-D, H], [-D, -H], ...arc1(-c).reverse(), ...arc1(c).reverse(), [D, -H]].reverse(), w, mt, 0.02); }
      const y0 = s.i === 0 ? H - 0.5 : -H, y1 = s.i === 2 ? 0.34 : H; [-c, c].forEach(z => { const o = mesh(new T.PlaneGeometry(a * 2 + 0.04, y1 - y0), m.stain), uv = o.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, (uv.getY(i) * (y1 - y0) + y0 + H + s.i * h) / 1.6); o.rotation.y = Math.PI / 2; g.add(at(o, 0, (y0 + y1) / 2, z), at(box(0.09, y1 - y0, 0.05, m.iron, 0), 0, (y0 + y1) / 2, z)); });
    } else if (s.win === 'R' && s.i === 1) { const r = 0.2, hole = [[r, -0.32], ...arc(r, 0, Math.PI, 8, 0, 0.12), [-r, -0.32]]; put(solid, w, mt, undefined, [-0.72, 0.72].map(z => hole.map(([x, y]) => [x + z, y])));
      [-0.72, 0.72].forEach(z => { put([...arc(r + 0.13, 0, Math.PI, 8, z, 0.12), ...arc(r, Math.PI, 0, 8, z, 0.12)], w + 0.08, m.stone, 0.01); g.add(at(box(0.06, 0.6, 0.38, m.soot, 0), 0, 0, z), at(box(w + 0.1, 0.09, 0.6, m.stone, 0.01), 0, -0.37, z)); }); }
    else put(solid, w, mt);
    return g;
  }
  /* 리브 볼트: 네 귀퉁이에서 솟은 대각선 갈비뼈가 한가운데에서 만나고, 그 사이를 얇은 돌판이 채워요 */
  function ribVault(a, h, m) {
    const g = grp(), Z = 1.22, r1 = a * 1.55, r2 = h * 0.94, r3 = r1 + 0.16, n = 14, ad = Math.hypot(a, Z), F = ogive(a, r1, n), W = ogive(Z, r2, n), D = ogive(ad, r3, n), web = [], uv = [];
    const quad = (A, B, C2, E) => [A, B, C2, A, C2, E].forEach(p => { web.push(...p); uv.push(p[0] * 0.5 + p[2] * 0.5, p[1] * 0.5); });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const dg = i => [sx * D[i][0] * a / ad, D[i][1], sz * D[i][0] * Z / ad], fr = i => [sx * F[i][0], F[i][1], sz * Z], wl = i => [sx * a, W[i][1], sz * W[i][0]]; for (const e of [fr, wl]) for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { const mix = (j, u) => { const p = e(j), q = dg(j); return p.map((v, c) => v + (q[c] - v) * u); }; quad(mix(i, k / 4), mix(i + 1, k / 4), mix(i + 1, (k + 1) / 4), mix(i, (k + 1) / 4)); }
      g.add(tube(Array.from({ length: 8 }, (_, i) => dg(i * 2)), 0.085, m.stone)); }
    const wg = new T.BufferGeometry(); wg.setAttribute('position', new T.Float32BufferAttribute(web, 3)); wg.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); wg.computeVertexNormals(); g.add(mesh(wg, m.web));
    const R = ogiveRing(a, r1, 0.3, n), rib = ogiveRing(a - 0.05, r1 - 0.07, 0.16, n), top = R.outer.filter(p => p[1] > h), sp = [[a + 0.3, 0], [a + 0.3, h], ...top, [-a - 0.3, h], [-a - 0.3, 0], ...[...R.inner].reverse()];
    [-1, 1].forEach(k => { g.add(at(prism(sp, 0.34, m.stone2, 0.02), 0, 0, k * (Z + 0.02)), at(prism([...rib.outer, ...[...rib.inner].reverse()], 0.18, m.stone, 0.02), 0, 0, k * (Z + 0.17))); });
    g.add(at(cyl(0.17, 0.12, 0.2, m.gold, 10), 0, r3 - 0.08, 0)); return g;
  }

  const MAKE = {
    pillar: m => box(0.62, 2.4, 1.3, m.wood), beam: m => grp(strip(9.6, 0.38, 1.6, m.wood2)),
    wedge: (m, s) => s.key ? grp(keyStone(m)) : ringSeg(1.8, 2.7, Math.PI / 14, 1.6, m.stone), block: m => box(0.84, 0.9, 1.6, m.grey), slab: m => box(3.4, 0.3, 1.8, m.stone2),
    thin: m => box(0.72, 1.1, 1.5, m.stone), thick: m => box(1.5, 1.1, 1.6, m.stone2),
    archunit: m => {
      const body = prism([[-1.49, -0.85], ...arc(1.12, Math.PI, 0, 20, 0, -0.85), [1.49, -0.85], [1.49, 0.85], [-1.49, 0.85]], 1.4, m.stone);
      const ring = Array.from({ length: 9 }, (_, i) => { const a = Math.PI * (i + 0.5) / 9, w = ringSeg(1.12, 1.44, Math.PI / 18, 1.52, m.stone2); w.position.set(1.28 * Math.cos(a), -0.85 + 1.28 * Math.sin(a), 0); w.rotation.z = a - Math.PI / 2; return w; }); return grp(body, ring);
    },
    channel: m => grp(box(9.9, 0.18, 1.6, m.stone2), at(box(9.9, 0.32, 0.22, m.stone), 0, 0.2, 0.69), at(box(9.9, 0.32, 0.22, m.stone), 0, 0.2, -0.69), at(mesh(new T.BoxGeometry(9.8, 0.14, 1.16), m.water), 0, 0.2, 0)),
    thinw: (m, s) => wallBlock(0.6, 2.8, s, m.wall, m), thickw: (m, s) => wallBlock(1.4, 2.9, { ...s, win: 'R' }, m.wall, m),
    /* 배럴 볼트 한 조각: 앞뒤로 긴 반원통. 앞뒤 끝에는 쐐기돌로 짠 반원 아치 */
    vault: m => { const g = grp(ringSeg(2, 2.5, Math.PI / 6, 2.6, m.web)), rm = 2.25; for (let i = 0; i < 4; i++) { const a = (i - 1.5) * Math.PI / 12; [-1, 1].forEach(k => { const o = ringSeg(1.94, 2.56, Math.PI / 24, 0.3, i % 2 ? m.stone : m.stone2); o.rotation.z = -a; g.add(at(o, rm * Math.sin(a), rm * Math.cos(a) - rm, k * 1.3)); }); } return g; },
    gable: (m, s) => {
      const w = s.w / 2, h = s.h, cut = s.pointed ? ogiveRing(s.pointed, s.pointed * 1.55, 0.3, 18).outer.map(([x, y]) => [x, y - s.lift]).filter(p => p[1] > 0) : arc(s.cut, 0, Math.PI, 28), c = cut;
      const pts = [[w, 0], [0.3, h], [-0.3, h], [-w, 0], ...[...c].reverse()];
      const sl = s2 => { const a = [s2 * w, 0], b = [s2 * 0.3, h], n = [s2 * 0.13, 0.12]; const o = [a, b, [b[0] + n[0], b[1] + n[1]], [a[0] + n[0], a[1] + n[1]]]; return prism(s2 > 0 ? o.reverse() : o, 3.2, m.slate, 0.02); };
      return grp(prism(pts, 2.8, m.wall), sl(1), sl(-1), at(box(0.78, 0.2, 3.26, m.stone2, 0.02), 0, h + 0.02, 0));
    },
    round: (m, s) => { const a = s.inner, o = arc(a, 0, Math.PI, 24), h = Math.max(s.h, a + 0.35); return grp(prism([[a + 0.02, 0], [a + 0.02, s.h], ...(h > s.h ? arc(a + 0.35, 0, Math.PI, 24).filter(p => p[1] > s.h) : []), [-a - 0.02, s.h], [-a - 0.02, 0], ...[...o].reverse()], 2.6, m.web), ...[-1, 1].map(k => at(prism([...arc(a + 0.02, 0, Math.PI, 24), ...arc(a - 0.12, Math.PI, 0, 24)], 0.22, m.stone, 0.02), 0, 0, k * 1.24))); },
    pointed: (m, s) => grp(ribVault(s.inner, s.h, m)),
    /* 버트레스: 위로 갈수록 좁아지는 버팀벽. 꼭대기에 뾰족한 소첨탑을 얹어 눌러요 */
    buttress: (m, s) => { const g = grp(at(box(1.0, 0.36, 1.5, m.stone2), 0, 0.18, 0), at(box(0.9, s.h * 0.45, 1.3, m.wall), 0, s.h * 0.225, 0), at(box(0.78, s.h * 0.56, 1.1, m.wall), 0, s.h * 0.72, 0), at(box(0.94, 0.12, 1.34, m.stone2, 0.02), 0, s.h * 0.46, 0), at(box(0.9, 0.14, 1.2, m.stone2, 0.02), 0, s.h + 0.02, 0), at(box(0.5, 0.5, 0.5, m.stone, 0.02), 0.08, s.h + 0.3, 0)); const c = mesh(new T.ConeGeometry(0.42, 1.25, 4), m.stone2); c.rotation.y = Math.PI / 4; g.add(at(c, 0.08, s.h + 1.16, 0), at(mesh(new T.SphereGeometry(0.09, 8, 6), m.stone), 0.08, s.h + 1.82, 0)); return g; },
    /* 플라잉 버트레스: 벽 위쪽에서 바깥 버트레스로 건너가는 반쪽 아치 */
    flying: (m, s) => { const r = s.run - 0.6, w = r - 0.38, low = Array.from({ length: 11 }, (_, i) => { const t = Math.PI / 2 * i / 10; return [-r + w * Math.sin(t), -1.0 + 1.38 * Math.cos(t)]; }); return grp(prism([[-0.38, -1.0], [0.3, -0.2], [0.3, 0.1], [-r, 0.86], ...low.slice(0, -1)], 0.56, m.stone, 0.02), (() => { const L = Math.hypot(r + 0.3, 0.76), o = box(L, 0.12, 0.72, m.stone2, 0.02); o.rotation.z = -Math.atan2(0.76, r + 0.3); return at(o, (0.3 - r) / 2, 0.52, 0); })()); },
    dugong: m => dugong(m, 1), armS: m => arm(0.8, 0.6, m), armL: m => arm(1.5, 1.0, m),
    wing: (m, s) => {
      const w = prism([[-1.25, -0.05], [-0.95, -0.24], [0.7, -0.24], [1.2, -0.12], [1.75, 0.3], [1.35, 0.2], [1.15, 0.08], [0.9, 0.08], [-1.25, 0.08]], 0.26, m.green, 0.02); w.rotation.y = -Math.PI / 2;
      const w2 = prism([[0.6, -0.36], [1.1, -0.3], [1.5, 0.02], [1.1, -0.1], [0.6, -0.1]], 0.2, m.gold, 0.02); w2.rotation.y = -Math.PI / 2;
      return grp(w, w2, s.k === 0 ? null : [at(prism(armShape(0.7, 0.3), 0.22, m.green2, 0.02), 0, -0.08, 0), endBlock(0.55, 0.15, 0, m.gold), endBlock(-0.55, 0.15, 0, m.gold)], endBlock(0, 0.15, 0.8, m.gold), endBlock(0, 0.15, -0.8, m.gold), endBlock(0, 0.15, 0, m.gold));
    },
    gongpo: m => { const a = at(arm(0.8, 0.42, m, 1), 0, 0.62, 0), b = at(arm(1.4, 0.62, m, 1), 0, 1.03, 0); a.scale.y = b.scale.y = 0.92; return grp(at(dugong(m, 0.9), 0, 0.2, 0), a, b); },
    minigong: m => { const a = at(arm(0.8, 0.42, m), 0, 0.62, 0); return grp(at(dugong(m, 0.9), 0, 0.2, 0), a, at(box(0.4, 0.42, 0.9, m.red, 0.02), 0, 1.04, 0)); },
    roof: (m, s) => {
      const w = s.w, zs = Array.from({ length: 13 }, (_, i) => -2.55 + 5.1 * i / 12), top = zs.map(z => [z, roofY(z) + 0.16]), bot = [...zs].reverse().map(z => [z, roofY(z)]);
      const skin = prism([...top, ...bot], w, m.tile, 0.02); skin.rotation.y = Math.PI / 2;
      const n = Math.floor(w / 0.36), g = new T.TubeGeometry(new T.CatmullRomCurve3(zs.filter(z => z >= 0).map(z => new T.Vector3(0, roofY(z) + 0.17, z))), 10, 0.075, 6), ribs = new T.InstancedMesh(g, m.tile2, n * 2); ribs.castShadow = true;
      const q = new T.Object3D(); for (let i = 0; i < n; i++) for (const k of [0, 1]) { q.position.set(-w / 2 + (i + 0.5) * w / n, 0, 0); q.rotation.y = k * Math.PI; q.updateMatrix(); ribs.setMatrixAt(i * 2 + k, q.matrix); }
      const rn = Math.floor(w / 0.5), rg = new T.CylinderGeometry(0.07, 0.07, 1.5, 8), raf = new T.InstancedMesh(rg, m.green2, rn * 2); raf.castShadow = true;
      for (let i = 0; i < rn; i++) for (const k of [-1, 1]) { q.position.set(-w / 2 + (i + 0.5) * w / rn, 0.2, k * 1.8); q.rotation.set(Math.PI / 2 + k * 0.17, 0, 0); q.updateMatrix(); raf.setMatrixAt(i * 2 + (k + 1) / 2, q.matrix); }
      const end = x => { const e = prism([[-1.6, 0.3], [1.6, 0.3], [0.2, roofY(0.2) - 0.02], [-0.2, roofY(0.2) - 0.02]], 0.12, m.red, 0.01); e.rotation.y = Math.PI / 2; return at(e, x, 0, 0); };
      const pur = z => { const c = cyl(0.16, 0.16, w - 0.3, m.red, 12); c.rotation.z = Math.PI / 2; return at(c, 0, 0.17, z); };
      return grp(skin, ribs, raf, end(-w / 2 + 0.35), end(w / 2 - 0.35), s.inner ? pur(0) : pur(1.35), s.inner ? null : pur(-1.35), at(box(w - 0.5, 0.34, 1.2, m.wood, 0.02), 0, 0.17, 0), at(box(w + 0.1, 0.34, 0.36, m.tile2), 0, 1.93, 0));
    },
    hcol: m => grp(at(cyl(0.27, 0.31, 2.2, m.red), 0, 1.1, 0), at(cyl(0.44, 0.5, 0.24, m.grey, 8), 0, 0.12, 0)),
    tie: (m, s) => box(s.w, 0.36, 0.26, m.green, 0.02), plate: (m, s) => grp(at(box(s.w, 0.2, 0.8, m.green, 0.02), 0, 0.06, 0), at(box(s.w - 0.6, 0.26, 0.3, m.red, 0.02), 0, -0.2, 0)),
    pierb: m => grp(box(1, 1.18, 1.8, m.grey, 0.07)), joint: m => prism([[-1.15, 0.02], [-0.5, -0.8], [0.5, -0.8], [1.15, 0.02]], 1.95, m.steel, 0.02),
    bdeck: (m, s) => grp(strip(s.w, 0.3, 2.2, m.road), strip(s.w, 0.03, 0.08, m.line, 0.16), strip(s.w, 0.24, 0.1, m.steel2, 0.24, 1.07), strip(s.w, 0.24, 0.1, m.steel2, 0.24, -1.07)),
    sdeck: (m, s) => grp(strip(s.w, 0.26, 2.0, m.road), strip(s.w, 0.03, 0.08, m.line, 0.14), strip(s.w, 0.3, 0.14, m.steel2, 0.02, 1.02), strip(s.w, 0.3, 0.14, m.steel2, 0.02, -1.02)),
    rib: (m, s) => { const [a, b] = [s.a, s.b], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, xs = Array.from({ length: 9 }, (_, i) => a[0] + (b[0] - a[0]) * i / 8), o = (dy) => xs.map(x => [x - mx, ribY(x) - my + dy]); const f = z => at(prism([...o(-0.34), ...o(0).reverse()], 0.42, m.steel, 0.025), 0, 0, z); return grp(f(0.75), f(-0.75), at(box(0.16, 0.2, 1.5, m.steel), 0, -0.15 + ribY(mx) - my, 0)); },
    post: (m, s) => grp(at(box(0.24, s.h, 0.24, m.steel2, 0.02), 0, 0, 0.75), at(box(0.24, s.h, 0.24, m.steel2, 0.02), 0, 0, -0.75)),
    tower: (m, s) => { const w = s.w || 0.55, L = z => at(box(w, s.h, 0.38, m.steel, 0.03), 0, s.h / 2, z * 1.28); return grp(L(1), L(-1), at(box(w * 0.8, 0.3, 2.2, m.steel, 0.02), 0, s.low ? 1.86 : s.h - 0.22, 0), s.low ? at(box(1.3, 0.4, 3.2, m.grey), 0, 0.2, 0) : null); },
    anchor: m => at(grp(at(box(0.95, 0.5, 2.9, m.grey), 0, 0.25, 0), at(box(0.5, 0.3, 0.4, m.iron, 0.02), 0, 0.5, 1.15), at(box(0.5, 0.3, 0.4, m.iron, 0.02), 0, 0.5, -1.15)), 0, 0, 0),
    cable: (m, s) => { const f = z => [tube(Array.from({ length: 13 }, (_, i) => { const x = -s.tx + 2 * s.tx * i / 12; return [x, s.sag + (s.ty - s.sag) * (x / s.tx) ** 2, z]; }), 0.075, m.iron), rod([s.tx, s.ty, z], [s.ax, s.ay + 0.25, z], 0.075, m.iron), rod([-s.tx, s.ty, z], [-s.ax, s.ay + 0.25, z], 0.075, m.iron)]; return grp(f(1.15), f(-1.15)); },
    hanger: (m, s) => grp(at(cyl(0.045, 0.045, s.h, m.iron, 8), 0, 0, 1.15), at(cyl(0.045, 0.045, s.h, m.iron, 8), 0, 0, -1.15), at(box(0.18, 0.16, 0.18, m.gold, 0.02), 0, -s.h / 2, 1.15), at(box(0.18, 0.16, 0.18, m.gold, 0.02), 0, -s.h / 2, -1.15)),
    stay: (m, s) => grp(rod([s.x, s.y0, 1.12], [0, s.y1, 1.2], 0.05, m.iron), rod([s.x, s.y0, -1.12], [0, s.y1, -1.2], 0.05, m.iron)),
    bank: (m, s) => {   // 돌로 쌓은 강둑과 풀밭까지 내려가는 길
      const k = s.side || 1, w = s.w, h = s.h, L = 9, y = h - 2.02, g = grp(at(box(w, h + 1.2, 4.4, m.wall, 0.08), 0, (h - 1.2) / 2 - 0.1, 0), at(box(w + 0.16, 0.22, 4.6, m.stone2, 0.05), 0, h - 0.11, 0));
      const slope = (z, mt, a, b) => { const o = prism([[0, a], [L, a - y], [L, a - y - 0.4], [0, b]], z, mt, 0.02); o.scale.x = k; return at(o, k * w / 2, h, 0); };
      g.add(slope(4.3, m.wall, -0.03, -h - 0.6), slope(2.3, m.road, 0.015, -0.3), at(box(w + 0.18, 0.05, 2.3, m.road, 0.01), 0, h + 0.005, 0)); [-1, 1].forEach(z => { g.add(at(box(w + 0.18, 0.2, 0.16, m.stone, 0.03), 0, h + 0.07, z * 1.24)); [-0.36, 0.36].forEach(x => g.add(at(cyl(0.05, 0.05, 0.62, m.steel2, 8), x * w, h + 0.3, z * 2.0))); g.add(at(box(w * 0.94, 0.07, 0.07, m.steel, 0.02), 0, h + 0.5, z * 2.0)); });
      if (s.seat) g.add(at(box(0.9, 0.9, 2.4, m.grey), s.seat * (w / 2 + 0.05), 0.42, 0)); return g;
    },
    /* ── 새 구조물: 철근 콘크리트, 철골, 움집, 온돌, 돔 ── */
    foot: m => grp(at(box(1.7, 0.4, 1.7, m.grey), 0, 0.2, 0), at(box(1.1, 0.16, 1.1, m.grey, 0.02), 0, 0.46, 0)),
    rebar: m => { const g = grp(), a = 0.27; [-a, 0, a].forEach(x => [-a, 0, a].forEach(z => { if (x || z) g.add(at(cyl(0.035, 0.035, 2.75, m.rust, 6), x, 0, z)); })); for (let i = 0; i < 9; i++) { const y = -1.1 + i * 0.275; [-1, 1].forEach(k => g.add(at(box(0.62, 0.035, 0.035, m.rust, 0), 0, y, k * 0.3), at(box(0.035, 0.035, 0.62, m.rust, 0), k * 0.3, y, 0))); } return g; },
    form: m => { const g = grp(); [[0, 0.5, 0], [0, -0.5, 0], [0.5, 0, 1], [-0.5, 0, 1]].forEach(([x, z, r]) => { const o = at(box(1.06, 2.5, 0.07, m.wood2, 0.01), x, 0, z); if (r) o.rotation.y = Math.PI / 2; g.add(o); }); [-0.8, 0, 0.8].forEach(y => { [-1, 1].forEach(k => g.add(at(box(1.34, 0.12, 0.1, m.wood, 0.01), 0, y, k * 0.6), at(box(0.1, 0.12, 1.34, m.wood, 0.01), k * 0.6, y, 0))); }); return g; },
    /* 앞쪽 한 귀퉁이를 열어 속의 철근이 보이게 했어요 */
    pour: m => grp(at(box(0.88, 1.35, 0.88, m.grey, 0.03), 0, -0.55, 0), at(box(0.88, 1.15, 0.5, m.grey, 0.03), 0, 0.68, -0.19), at(box(0.44, 1.15, 0.4, m.grey, 0.03), -0.22, 0.68, 0.24)),
    rcslab: (m, s) => grp(at(box(s.w, 0.34, 2.4, m.grey), 0, 0.17, 0), at(box(s.w - 0.5, 0.3, 0.6, m.grey), 0, -0.12, 0), ...[-0.9, -0.45, 0, 0.45, 0.9].map(z => { const c = cyl(0.035, 0.035, s.w + 0.5, m.rust, 6); c.rotation.z = Math.PI / 2; return at(c, 0, 0.12, z); })),
    scol: m => { const g = grp(at(box(0.44, 2.2, 0.07, m.steel, 0.01), 0, 0, 0.19), at(box(0.44, 2.2, 0.07, m.steel, 0.01), 0, 0, -0.19), box(0.07, 2.2, 0.36, m.steel, 0), at(box(0.62, 0.07, 0.62, m.iron, 0.01), 0, -1.08, 0)); return g; },
    sbeam: m => grp(at(box(3.02, 0.07, 0.4, m.steel2, 0.01), 0, 0.17, 0), at(box(3.02, 0.07, 0.4, m.steel2, 0.01), 0, -0.17, 0), box(3.02, 0.3, 0.07, m.steel2, 0), at(box(0.1, 0.36, 0.42, m.iron, 0.01), 1.46, 0, 0), at(box(0.1, 0.36, 0.42, m.iron, 0.01), -1.46, 0, 0)),
    brace: m => grp([1, -1].flatMap(k => { const L = Math.hypot(2.7, 1.9), o = box(L, 0.16, 0.1, m.brass, 0.01); o.rotation.z = k * Math.atan2(1.9, 2.7); return [at(o, 0, 0, k * 0.07)]; }).concat([[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => at(box(0.34, 0.34, 0.06, m.iron, 0.01), a * 1.3, b * 0.9, 0)), at(box(0.42, 0.42, 0.24, m.iron, 0.02), 0, 0, 0))),
    pit: m => { const g = grp(), n = 22; for (let i = 0; i < n; i++) { const a = i * 2 * Math.PI / n; if (Math.abs(a - Math.PI / 2) < 0.32) continue; const o = box(0.98, 0.42 + 0.1 * Math.sin(i * 2.3), 0.72, m.soil, 0.12); o.rotation.y = -a + Math.PI / 2; g.add(at(o, 3.2 * Math.cos(a), 0.1, 3.2 * Math.sin(a))); } const f = cyl(3.1, 3.1, 0.06, m.soil, 36); g.add(at(f, 0, 0.02, 0)); return g; },
    hearth: m => { const g = grp(); for (let i = 0; i < 9; i++) { const a = i * 0.698, o = box(0.3, 0.26, 0.22, i % 2 ? m.rock : m.grey, 0.05); o.rotation.y = -a; g.add(at(o, 0.52 * Math.cos(a), 0.13, 0.52 * Math.sin(a))); } [0, 1, 2].forEach(i => { const c = cyl(0.06, 0.07, 0.8, m.wood, 7); c.rotation.z = 1.35; c.rotation.y = i * 1.05; g.add(at(c, 0, 0.12 + i * 0.05, 0)); }); g.add(at(cyl(0.02, 0.22, 0.5, m.fire, 7), 0, 0.4, 0)); return g; },
    hpost: m => grp(cyl(0.11, 0.15, 2.0, m.wood, 9), at(box(0.42, 0.14, 0.2, m.wood, 0.02), 0, 0.97, 0)),
    hring: m => grp([-1.12, 1.12].map(z => { const c = cyl(0.1, 0.1, 2.56, m.wood2, 9); c.rotation.z = Math.PI / 2; return at(c, 0, 0, z); }), [-1.12, 1.12].map(x => { const c = cyl(0.1, 0.1, 2.56, m.wood2, 9); c.rotation.x = Math.PI / 2; return at(c, x, 0.18, 0); })),
    rafter: (m, s) => { const g = grp(); for (const a of s.door ? [-0.7, -0.46, 0.46, 0.7] : [-0.62, -0.31, 0, 0.31, 0.62]) { g.add(rod([3.25 * Math.sin(a), 0.12, 3.25 * Math.cos(a)], [0.16 * Math.sin(a), 4.05, 0.16 * Math.cos(a)], 0.075, m.wood2)); } return g; },
    thatchA: (m, s) => MAKE.thatch(m, s), thatchB: (m, s) => MAKE.thatch(m, s),
    thatch: (m, s) => { const g = grp(), n = 30, [r0, y0, r1, y1] = s.b; for (let k = 0; k < 3; k++) { const t0 = k / 3, t1 = (k + 1) / 3; for (let i = 0; i < n; i++) { const a = i * 2 * Math.PI / n, da = Math.abs(a - Math.PI / 2); if (s.door && da < 0.36) continue; const R0 = r0 + (r1 - r0) * t0 + 0.14, R1 = r0 + (r1 - r0) * t1 + 0.02, Y0 = y0 + (y1 - y0) * t0 - 0.05 * (i % 2), Y1 = y0 + (y1 - y0) * t1 + 0.1, w0 = 2 * Math.PI * R0 / n * 0.56, w1 = 2 * Math.PI * R1 / n * 0.56, L = Math.hypot(R0 - R1, Y1 - Y0), o = prism([[-w0, 0], [w0, 0], [w1, L], [-w1, L]], 0.12, i % 3 ? m.straw : m.straw2, 0.02), h = grp(o); o.rotation.x = -Math.atan2(R0 - R1, Y1 - Y0); h.rotation.y = Math.PI / 2 - a; g.add(at(h, R0 * Math.cos(a), Y0, R0 * Math.sin(a))); } } if (s.top) g.add(at(cyl(0.05, 0.5, 0.5, m.straw2, 12), 0, y1 + 0.2, 0)); return g; },
    /* 아궁이: 부엌 쪽(-x)으로 입을 벌리고, 불길은 방 밑(+x)으로 곧게 들어가요. 위는 솥을 건 부뚜막 */
    agungi: m => { const cut = (pts, d, x) => { const o = prism(pts, d, m.wall, 0.02); o.rotation.y = Math.PI / 2; return at(o, x, 0, 0); }, f = [cut([[-1.25, 0], [-0.46, 0], [-0.46, 0.45], ...arc(0.46, Math.PI, 0, 10, 0, 0.45), [0.46, 0.45], [0.46, 0], [1.25, 0], [1.25, 1.12], [-1.25, 1.12]], 0.42, -0.74), cut([[0.46, 0], [1.25, 0], [1.25, 1.12], [-1.25, 1.12], [-1.25, 0.94], [0.46, 0.94]], 1.48, 0.21)]; const w = grp(); for (let i = 0; i < 4; i++) { const c = cyl(0.07, 0.08, 1.0, m.wood, 7); c.rotation.z = Math.PI / 2 - 0.12; c.rotation.y = (i - 1.5) * 0.24; w.add(at(c, -0.45, 0.12 + (i % 2) * 0.1, (i - 1.5) * 0.15)); }
      const fl = [[-0.3, 0, 0.62], [-0.05, 0.16, 0.5], [0.05, -0.17, 0.46], [0.35, 0.04, 0.42]].map(([x, z, h]) => at(cyl(0.01, 0.15, h, m.fire, 7), x, 0.16 + h / 2, z)); const lid = mesh(new T.SphereGeometry(0.56, 18, 6, 0, 7, 0, Math.PI / 2), m.iron); lid.scale.y = 0.36;
      return grp(f, at(box(2.0, 0.14, 2.62, m.stone2, 0.03), 0, 1.17, 0), at(cyl(0.66, 0.66, 0.1, m.iron, 20), 0, 1.3, 0), at(lid, 0, 1.34, 0), at(cyl(0.08, 0.1, 0.12, m.iron, 10), 0, 1.58, 0), at(box(0.12, 0.2, 1.1, m.stone2, 0.02), -0.98, 0.98, 0), at(box(1.88, 0.05, 1.7, m.soot, 0), 0.0, 0.03, 0.36), w, fl); },
    /* 부넘기: 고래로 들어가는 어귀의 턱. 불길을 구들장 쪽으로 밀어 올리고 재가 넘어가는 것을 막아요 */
    bunumgi: m => { const o = prism([[-0.28, -0.24], [0.28, -0.24], [0.28, 0.06], [0.12, 0.34], [-0.02, 0.36], [-0.28, -0.1]], 2.3, m.soil, 0.03); return grp(o, at(box(0.16, 0.07, 2.3, m.rock, 0.02), 0.04, 0.37, 0)); },
    /* 고래둑: 불길과 나란히 길게 쌓은 돌담. 둑과 둑 사이가 고래예요 */
    gorae: m => { const g = grp(), r = rnd(77); for (let j = 0; j < 2; j++) { let x = -2.4; while (x < 2.26) { const w = Math.min(2.3 - x, 0.42 + r() * 0.3), y = j ? 0.52 : 0.17, h = j ? 0.35 : 0.36; g.add(at(box(w - 0.02, h, 0.24 + r() * 0.05, [m.rock, m.grey, m.stone2][Math.floor(r() * 3)], 0.04), x + w / 2, y, 0)); x += w; } } return g; },
    /* 개자리: 고래 끝에 깊이 판 고랑. 연기가 머물며 재와 그을음을 떨어뜨리고 연도로 빠져요 */
    gaejari: m => grp(at(box(0.86, 0.1, 2.3, m.soil, 0.02), 0, 0.06, 0), at(box(0.18, 1.0, 0.8, m.wall, 0.02), 0.36, 0.5, -0.75), at(box(0.18, 1.0, 0.8, m.wall, 0.02), 0.36, 0.5, 0.75), at(box(0.18, 0.28, 0.72, m.stone2, 0.02), 0.36, 0.86, 0), at(box(0.7, 0.9, 0.14, m.wall, 0.02), -0.06, 0.5, -1.08), at(box(0.62, 0.04, 2.0, m.soot, 0), -0.05, 0.13, 0.06)),
    /* 구들장: 아궁이에 가까운 아랫목은 두껍게, 먼 윗목은 얇게 */
    gudeul: (m, s) => { const t = s.t || 0.17; return grp([[-0.62, 0.62, 0.76], [0.13, 0.62, 0.7], [0.72, 0.5, 0.46]].map(([x, z, w], i) => at(box(w - 0.02, t, 1.2 - i * 0.02, i % 2 ? m.slab2 : m.rock, 0.03), x, t / 2, 0.52)), [[-0.7, 0.6], [0, 0.78], [0.7, 0.58]].map(([x, w], i) => at(box(w - 0.02, t, 1.14, i % 2 ? m.rock : m.slab2, 0.03), x, t / 2, -0.66))); },
    jangpan: (m, s) => { const w = s.w / 2; return grp(prism([[-w, 0.25], [-w + 2.0, 0.25], [-w + 2.02, 0.18], [-w + 4.0, 0.18], [-w + 4.02, 0.13], [w, 0.13], [w, 0.37], [-w, 0.37]], 2.36, m.soil, 0.01), at(box(s.w - 0.02, 0.05, 2.3, m.paper, 0.01), 0, 0.395, 0), at(box(0.12, 0.36, 2.44, m.wood, 0.01), -w, 0.38, 0), at(box(0.12, 0.36, 2.44, m.wood, 0.01), w, 0.38, 0), at(box(s.w, 0.3, 0.1, m.wood, 0.01), 0, 0.42, -1.18)); },
    /* 굴뚝: 땅에 묻은 연도로 개자리와 이어져요 */
    chimney: m => { const g = grp(at(box(1.1, 0.5, 1.4, m.wall, 0.04), 0.1, 0.25, 0), at(box(0.62, 0.16, 0.92, m.stone2, 0.02), -0.62, 0.78, 0), at(box(0.62, 0.7, 0.16, m.wall, 0.02), -0.62, 0.35, -0.38), at(box(0.62, 0.08, 0.7, m.soot, 0), -0.62, 0.05, 0.05)); for (let i = 0; i < 6; i++) g.add(at(box(0.86 - i * 0.03, 0.44, 0.86 - i * 0.03, i % 2 ? m.wall : m.stone2, 0.03), 0.1, 0.72 + i * 0.44, 0)); g.add(at(box(1.1, 0.1, 1.1, m.tile, 0.02), 0.1, 3.2, 0), at(box(0.5, 0.36, 0.5, m.tile2, 0.03), 0.1, 3.42, 0), at(box(1.0, 0.1, 1.0, m.tile, 0.02), 0.1, 3.64, 0)); return g; },
    /* 고래 바닥: 아궁이 쪽이 낮고 개자리 쪽이 높아 연기가 잘 빠져요 */
    obase: m => grp(prism([[-2.98, 0], [2.28, 0], [2.28, 0.46], [-2.98, 0.24]], 2.5, m.soil, 0.02)),
    drumq: (m, s) => drum(s, 0.95, m.stone2, m), drumt: (m, s) => drum(s, 0.32, m.stone, m),
    shell: m => { const g = grp(), n = 6, q = Math.PI / 2 / n; for (let k = 0; k < 4; k++) for (let i = 0; i < n; i++) { const p0 = k * 0.27, p1 = p0 + 0.262, a = (i + 0.5) * q + Math.PI / 4, R = 2.4, th = 0.46 - k * 0.06, P = (r, p) => [r * Math.cos(p), r * Math.sin(p)], w = f => f * Math.tan(q / 2) * 0.985; const [x0, y0] = P(R, p0), [x1, y1] = P(R, p1), [X0, Y0] = P(R + th, p0), [X1, Y1] = P(R + th, p1); const o = hexa([[x0, y0], [X0, Y0], [X1, Y1], [x1, y1]], w, k % 2 ? m.stone : m.stone2); o.rotation.y = Math.PI / 2 - a; const h = grp(o); g.add(h); } return g; },
    crown: m => { const g = grp(), n = 24, q = 2 * Math.PI / n; [[1.085, 1.29], [1.29, 1.45]].forEach(([p0, p1], k) => { for (let i = 0; i < n; i++) { const R = 2.4, th = 0.24, P = (r, p) => [r * Math.cos(p), r * Math.sin(p) - 2.1], o = hexa([P(R, p0), P(R + th, p0), P(R + th, p1), P(R, p1)], f => f * Math.tan(q / 2) * 0.99, k ? m.stone : m.stone2); o.rotation.y = i * q; if (k && p1 > 1.4) { } g.add(o); } }); return g; },
    /* 모양 자물쇠와 전시대에 쓰는 작은 모형 */
    mTunnel: m => { const hill = prism([[-4.6, 0], [-1.5, 0], ...arc(1.5, Math.PI, 0, 16, 0, 0.6), [1.5, 0], [4.6, 0], [3.4, 2.0], [1.6, 3.5], [-0.8, 3.9], [-3.0, 2.4]], 3.4, m.leaf, 0.1), ring = prism([[-1.9, 0], ...arc(1.9, Math.PI, 0, 18, 0, 0.6), [1.9, 0], [1.5, 0], ...arc(1.5, 0, Math.PI, 18, 0, 0.6), [-1.5, 0]], 0.6, m.stone2, 0.03); return grp(hill, at(ring, 0, 0, 1.6), at(box(2.9, 0.08, 5, m.road, 0.01), 0, 0.02, 1.2), at(box(0.1, 0.02, 4.8, m.line, 0), 0, 0.08, 1.3), at(box(3, 3, 0.1, m.soot, 0), 0, 1.2, -1.6)); },
    mDam: m => { const w = prism([[-1.2, 0], [0.5, 0], [0.5, 3.2], [0, 3.2]], 7.4, m.grey, 0.04); w.rotation.y = -Math.PI / 2; const g = grp(w, at(box(2.2, 3.9, 3.4, m.rock, 0.3), -4.5, 1.7, -0.2), at(box(2.2, 3.9, 3.4, m.rock, 0.3), 4.5, 1.7, -0.2), at(box(7.4, 2.6, 2.6, m.water, 0), 0, 1.35, -1.7)); [-2, 0, 2].forEach(x => g.add(at(box(0.8, 0.9, 0.2, m.iron, 0.02), x, 2.6, 0.42), at(box(0.7, 2.4, 0.12, m.steel2, 0.02), x, 1.2, 1.15))); g.add(at(box(7.4, 0.5, 2, m.water, 0), 0, 0.1, 2.2)); return g; },
    mApt: m => { const g = grp(); [-1.7, 1.7].forEach((x, k) => { const h = k ? 5.2 : 4.2; g.add(at(box(2.6, h, 1.5, m.stone, 0.03), x, h / 2, 0)); for (let j = 0; j < h / 0.5 - 1; j++) for (let i = 0; i < 4; i++) g.add(at(box(0.42, 0.26, 0.06, (i * 7 + j * 3) % 5 ? m.iron : m.brass, 0), x - 0.93 + i * 0.62, 0.45 + j * 0.5, 0.76)); }); return g; },
    mSky: m => { const g = grp(); [[2.2, 2.6], [1.8, 2.4], [1.35, 2.2], [0.85, 1.6]].reduce((y, [w, h], k) => { g.add(at(box(w, h, w, m.glass, 0.02), 0, y + h / 2, 0)); for (let i = 1; i < h / 0.35; i++) g.add(at(box(w + 0.05, 0.05, w + 0.05, m.iron, 0), 0, y + i * 0.35, 0)); [-1, 1].forEach(a => [-1, 1].forEach(b => g.add(at(box(0.12, h, 0.12, m.steel2, 0), a * w / 2, y + h / 2, b * w / 2)))); return y + h; }, 0); g.add(at(cyl(0.03, 0.07, 1.6, m.steel2, 8), 0, 9.5, 0)); return g; },
    mPort: m => { const g = grp(at(box(7, 0.8, 2.6, m.grey, 0.04), 0, 0.4, -0.9), at(box(7, 0.4, 2.6, m.water, 0), 0, 0.15, 1.7), at(prism([[-2.4, 1], [2.6, 1], [3.2, 1.9], [-2.6, 1.9]].map(([x, y]) => [x, y - 0.75]), 1.2, m.steel, 0.04), 0.1, 0.1, 1.5)); [['steel', -1.4], ['brass', -0.4], ['green', 0.6], ['steel2', 1.6]].forEach(([k, x], i) => g.add(at(box(0.9, 0.5 + (i % 2) * 0.45, 0.8, m[k], 0.02), x + 0.1, 1.45 + (i % 2) * 0.2, 1.5))); [-1.9, 1.9].forEach(x => { g.add(at(box(0.14, 3, 0.14, m.brass, 0), x - 0.5, 2.2, -0.9), at(box(0.14, 3, 0.14, m.brass, 0), x + 0.5, 2.2, -0.9), at(box(0.2, 0.2, 4.2, m.brass, 0), x, 3.7, 0.2), at(box(1.2, 0.2, 0.2, m.brass, 0), x, 3.7, -0.9)); }); return g; },
    abut: m => box(1.7, 1.2, 1.7, m.grey, 0.05),
    center: (m, s) => { const g = grp(prism([...arc(s.r, 0, Math.PI, 24)], 1.2, m.wood2, 0.01)); if (s.legs) g.add(at(box(0.22, s.legs, 0.22, m.wood), -1.2, -s.legs / 2, 0), at(box(0.22, s.legs, 0.22, m.wood), 1.2, -s.legs / 2, 0)); return g; }
  };
  ['barH', 'barV', 'barD'].forEach(k => { MAKE[k] = m => { const L = k === 'barD' ? Math.SQRT2 * 2 : 2, mt = k === 'barD' ? m.steel : m.steel2; const f = z => [at(box(L - 0.12, 0.17, 0.17, mt, 0.02), 0, 0, z), ...[-1, 1].map(s => { const c = cyl(0.17, 0.17, 0.26, m.iron, 12); c.rotation.x = Math.PI / 2; return at(c, s * L / 2, 0, z); })]; return grp(f(1), f(-1)); }; });

  const FLEX = { beam: 1, bdeck: 1, sdeck: 1 };
  function make(type, s) {
    const g = grp(MAKE[type](mats(), s || {})); g.userData.type = type;
    if (FLEX[type]) g.userData.flex = true; return g;
  }
  /* 부재의 자리 → 그룹 위치 */
  function pose(slot, type) {
    const p = slot.p.slice(); if (slot.edge) p[0] += slot.edge * (type === 'thickw' ? 0.7 : 0.3);
    return { p, r: slot.r || [0, 0, 0], sx: slot.flip ? slot.flip : 1 };
  }
  const BASE_H = { foot: 0.3, rcslab: 0.2, hearth: 0.25, thatch: 0, chimney: 1.6, jangpan: 0.35, gudeul: 0.1, agungi: 0.9, gorae: 0.4, gaejari: 0.4, roof: 1, gongpo: 0.6, minigong: 0.6, gable: 2, round: 1.4, pointed: 1.8, flying: 0.2, anchor: 0.3 };
  function anchorOf(slot, type) { if (slot.at) return slot.at; const q = pose(slot, type).p; q[1] += type === 'tower' || type === 'buttress' ? slot.s.h / 2 : BASE_H[type] || 0; if (type === 'flying') q[0] -= slot.flip * 1.1; return q; }

  /* 여러 조각을 재질별로 한 덩어리로 합쳐 가볍게 그려요 */
  function merge(root) {
    root.updateMatrixWorld(true); const by = new Map();
    root.traverse(o => { if (!o.isMesh) return; if (o.isInstancedMesh) { if (o.material === mats().tile2) for (let i = 0; i < o.count; i++) { const g = o.geometry.toNonIndexed(), m4 = new T.Matrix4(); o.getMatrixAt(i, m4); g.applyMatrix4(m4).applyMatrix4(o.matrixWorld); if (!by.has(o.material)) by.set(o.material, []); by.get(o.material).push(g); } return; } const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); g.applyMatrix4(o.matrixWorld); if (o.matrixWorld.determinant() < 0) ['position', 'normal', 'uv'].forEach(k => { const a = g.attributes[k]; if (!a) return; const n = a.itemSize, r = a.array; for (let i = 0; i < r.length; i += n * 3) for (let j = 0; j < n; j++) { const t = r[i + j]; r[i + j] = r[i + n + j]; r[i + n + j] = t; } }); if (!by.has(o.material)) by.set(o.material, []); by.get(o.material).push(g); });
    return [...by].map(([m, l]) => { const g = new T.BufferGeometry(); [['position', 3], ['normal', 3], ['uv', 2]].forEach(([k, n]) => { const len = l.reduce((s, q) => s + q.attributes.position.count, 0), a = new Float32Array(len * n); let at = 0; l.forEach(q => { if (q.attributes[k]) a.set(q.attributes[k].array, at); at += q.attributes.position.count * n; }); g.setAttribute(k, new T.BufferAttribute(a, n)); }); l.forEach(q => q.dispose()); return [g, m]; });
  }
  /* 괴물이 던지는 돌덩이. 생김새는 달라도 무게는 모두 같아요 */
  const ROCK = [];
  function load(i) {
    const k = i % 4; if (!ROCK[k]) { const g = new T.IcosahedronGeometry(0.3, 1), p = g.attributes.position, r = rnd(311 + k * 97), ph = [r() * 6, r() * 6, r() * 6]; for (let j = 0; j < p.count; j++) { const x = p.getX(j), y = p.getY(j), z = p.getZ(j), d = 1 + 0.2 * Math.sin(x * 9 + ph[0]) * Math.sin(y * 8 + ph[1]) + 0.13 * Math.sin(z * 13 + ph[2]); p.setXYZ(j, x * d * 1.08, y * d * 0.86, z * d); } const f = g.toNonIndexed(); f.computeVertexNormals(); ROCK[k] = f; }
    const o = at(mesh(ROCK[k], k % 2 ? mats().rock2 : mats().rock), 0, 0.24, 0); o.rotation.y = i * 1.7; return grp(o);
  }
  window.PIECE = { make, pose, anchorOf, load, merge, mats, box, cyl, at, grp, mesh };
})();
