/* 직접 걸어 다니는 1인칭 공간: 미로, 손전등, 쪽지, 숨을 곳, 쫓아오는 괴물 */
(function () {
  'use strict';
  const T = THREE, C = CORE, P = PIECE, W = WORLD, V3 = (a, b, c) => new T.Vector3(a, b, c), lin = c => new T.Color(c).convertSRGBToLinear();
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const S = 4, N = 5, rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
  const cx = c => (c - 2) * S, cz = r => -r * S, colOf = x => clamp(Math.round(x / S) + 2, 0, N - 1), rowOf = z => Math.round(-z / S);

  /* 구역마다 다른 벽, 바닥, 하늘, 불빛 */
  const THEME = {
    lab: { wall: ['concrete', 'concrete'], floor: 'tile', ceil: 'ceil', h: 4, hall: 7, fog: '#0a0e10', dens: 0.062, sky: 0, lamp: '#ffd9a0', amb: ['#26313a', '#0a0a08'], tint: '#ffffff' },
    old: { wall: ['rock', 'rock'], floor: 'soil', ceil: 'rock', h: 4.2, hall: 7.5, fog: '#0c0a07', dens: 0.062, sky: 6, lamp: '#ff9a4a', amb: ['#2a251d', '#0c0805'], tint: '#ffffff' },
    stone: { wall: ['ashlar', 'ashlar'], floor: 'cobble', ceil: 'ashlar', h: 4, hall: 8, fog: '#080b0b', dens: 0.066, sky: 1, lamp: '#ff9440', amb: ['#1e2a2c', '#080806'], tint: '#ffffff' },
    holy: { wall: ['ashlar', 'flag'], floor: 'flag', ceil: null, h: 5.2, hall: 7, fog: '#0b0d18', dens: 0.05, sky: 2, lamp: '#ffb060', amb: ['#3a4468', '#0c0c10'], tint: '#d8dcec' },
    han: { wall: ['hanwall', 'handoor'], floor: 'bakseok', ceil: null, h: 3.6, hall: 3.6, fog: '#0d0b16', dens: 0.048, sky: 3, lamp: '#ff7a3a', amb: ['#3c3f60', '#100c0c'], tint: '#f0e4dc' },
    river: { wall: ['metal', 'concrete'], floor: 'asphalt', ceil: null, h: 3.8, hall: 3.8, fog: '#07111a', dens: 0.045, sky: 4, lamp: '#ffe2ac', amb: ['#2f4a60', '#0a0d10'], tint: '#e0ecf4' }
  };
  /* 구조물이 놓일 자리: w 반 너비, x 지나갈 길, off 옆으로 비킨 거리, turn 다리처럼 길을 따라 놓기, gap 끊어진 길이의 반 */
  const PASS = {
    beam: { w: 5 }, rc: { w: 3.5, x: 0 }, frame: { w: 3.5 }, hut: { w: 3.6, off: -4.6, x: 2.4 }, ondol: { w: 2, off: -5, x: 1.8, turn: 1, ice: 1 }, arch: { w: 3.6, x: 0 }, aqueduct: { w: 5.4, x: 0 }, dome: { w: 3.5, x: 0 }, roman: { w: 3.6, x: 0 }, gothic: { w: 5.4, x: 0 }, freehall: { w: 5.8, x: 0 },
    jusimpo: { w: 3.5, x: 0 }, dapo: { w: 5.4, x: 2 }, ikgong: { w: 4.3, x: 1.5 }, freeeave: { w: 5.4, x: 2 },
    rahmen: { gap: 5.2, h: 2.4, d: 0.32 }, truss: { gap: 4.3, h: 2.3, d: 0.35 }, archbridge: { gap: 4.5, h: 3.1, d: 0.42 }, suspension: { gap: 5.5, h: 2.1, d: 0.25 }, cablestay: { gap: 5.6, h: 2.1, d: 0.25 }, freebridge: { gap: 4.5, h: 3.1, d: 0.42 }
  };

  /* ───── 무늬 ───── */
  const texs = {}, tl = new T.TextureLoader();
  const tex = (n, col) => texs[n] || (texs[n] = new Promise(ok => tl.load('world/tex/' + n + '.webp', t => { t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; if (col) t.encoding = T.sRGBEncoding; ok(t); }, undefined, () => { delete texs[n]; ok(null); })));
  const uL = { value: 1 }, grime = (() => { let t = null; return () => { if (t) return t; const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), r = rng(91); g.fillStyle = '#e8e6e0'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 1500; i++) { g.globalAlpha = 0.03 + r() * 0.1; g.fillStyle = r() < 0.75 ? '#3a342a' : '#fff'; const q = 1 + r() * r() * 22; g.beginPath(); g.ellipse(r() * 256, r() * 256, q, q * (0.3 + r()), r() * 3, 0, 7); g.fill(); } t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.encoding = T.sRGBEncoding; return t; }; })();
  /* 등불 빛은 정점에 미리 재어 두고(lit), 손전등만 실시간으로 비춰요. 어두운 곳일수록 젖어 번들거려요 */
  function patch(m, wet) {
    m.onBeforeCompile = s => { s.uniforms.uL = uL; s.vertexShader = 'attribute vec3 lit; varying vec3 vLit;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vLit = lit;'); s.fragmentShader = 'uniform float uL; varying vec3 vLit;\n' + s.fragmentShader.replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n roughnessFactor = mix(${wet.toFixed(2)}, .96, smoothstep(.015, .16, dot(diffuseColor.rgb, vec3(.333))));`).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * vLit * uL;'); };
    m.customProgramCacheKey = () => 'walk' + wet; return m;
  }
  const surf = async (n, wet, tint) => { const [a, b] = await Promise.all([tex(n, true), tex(n + '_n')]), m = new T.MeshStandardMaterial({ map: a, normalMap: b, vertexColors: true, metalness: 0, color: lin(tint || '#fff') }); if (!a) m.color = lin('#77756c'); m.normalScale.set(1.15, 1.15); return patch(m, wet); };

  /* ───── 모양 모으기 ───── */
  class Geo {
    constructor(lit) { this.p = []; this.n = []; this.u = []; this.c = []; this.l = []; this.lit = lit; }
    v(x, y, z, nx, ny, nz, u, v, r, g, b) { this.p.push(x, y, z); this.n.push(nx, ny, nz); this.u.push(u, v); this.c.push(r, g, b); const q = this.lit(x, y, z, nx, ny, nz); this.l.push(q[0], q[1], q[2]); }
    /* 네모 판을 잘게 나눠요. o 시작점, a와 b 두 변, ao(s,t) 구석 그늘 */
    pane(o, a, b, n, na, nb, uv, ao) {
      const f = (s, t) => { const k = ao ? ao(s, t) : 1, U = uv(s, t); this.v(o[0] + a[0] * s + b[0] * t, o[1] + a[1] * s + b[1] * t, o[2] + a[2] * s + b[2] * t, n[0], n[1], n[2], U[0], U[1], k, k, k); };
      const cr = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], flip = cr[0] * n[0] + cr[1] * n[1] + cr[2] * n[2] < 0;
      for (let i = 0; i < na; i++) for (let j = 0; j < nb; j++) { const s0 = i / na, s1 = (i + 1) / na, t0 = j / nb, t1 = (j + 1) / nb, q = [[s0, t0], [s1, t0], [s1, t1], [s0, t0], [s1, t1], [s0, t1]]; (flip ? q.reverse() : q).forEach(w => f(w[0], w[1])); }
    }
    /* 물건: 다른 모양을 자리와 색을 정해 넣어요 */
    put(geo, m4, col, dark) {
      const g = geo.index ? geo.toNonIndexed() : geo, a = g.attributes.position, b = g.attributes.normal, u = g.attributes.uv, p = V3(), n = V3(), nm = new T.Matrix3().getNormalMatrix(m4), c = lin(col), d = dark === undefined ? 0.35 : dark;
      for (let i = 0; i < a.count; i++) { p.fromBufferAttribute(a, i).applyMatrix4(m4); n.fromBufferAttribute(b, i).applyMatrix3(nm).normalize(); const k = 1 - d * clamp(1 - p.y / 1.2, 0, 1) * 0.8; this.v(p.x, p.y, p.z, n.x, n.y, n.z, u ? u.getX(i) * 0.7 : p.x, u ? u.getY(i) * 0.7 : p.y, c.r * k, c.g * k, c.b * k); }
    }
    box(x, y, z, w, h, d, col, ry, rx, rz) { this.put(BOX, M4(x, y, z, w, h, d, rx || 0, ry || 0, rz || 0), col); }
    cyl(x, y, z, r, h, col, k, rx, rz, n) { this.put(CYL(k === undefined ? 1 : k, n || 10), M4(x, y, z, r, h, r, rx || 0, 0, rz || 0), col); }
    rock(x, y, z, s, col, i, sq) { this.put(ROCKS[i % ROCKS.length], M4(x, y, z, s, s * (sq || 0.8), s, i * 1.3, i * 2.1, i * 0.7), col); }
    mesh(m) { const g = new T.BufferGeometry(), f = (k, a, n) => g.setAttribute(k, new T.Float32BufferAttribute(a, n)); f('position', this.p, 3); f('normal', this.n, 3); f('uv', this.u, 2); f('color', this.c, 3); f('lit', this.l, 3); const o = new T.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o; }
  }
  const BOX = new T.BoxGeometry(1, 1, 1), CY = {}, CYL = (k, n) => CY[k + '_' + n] || (CY[k + '_' + n] = new T.CylinderGeometry(k, 1, 1, n, 1));
  const M4 = (() => { const o = new T.Object3D(); return (x, y, z, a, b, c, rx, ry, rz) => { o.position.set(x, y, z); o.scale.set(a, b, c); o.rotation.set(rx, ry, rz, 'YXZ'); o.updateMatrix(); return o.matrix.clone(); }; })();
  const ROCKS = [0, 1, 2, 3].map(k => { const g = new T.IcosahedronGeometry(1, 1).toNonIndexed(), p = g.attributes.position, r = rng(500 + k * 31), h = [r() * 6, r() * 6, r() * 6]; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), d = 1 + 0.22 * Math.sin(x * 3 + h[0]) * Math.sin(y * 3.4 + h[1]) + 0.16 * Math.sin(z * 4.3 + h[2]); p.setXYZ(i, x * d, y * d, z * d); } g.computeVertexNormals(); return g; });

  /* 구역마다 놓는 물건 */
  const kits = (th, pr, gw, r, solid) => {
    const kit = {
        lab: [(x, z, y) => { pr.box(x, 0.95, z, 0.9, 1.9, 0.5, '#4d5c5a', y); pr.box(x + Math.sin(y) * 0.26, 0.95, z + Math.cos(y) * 0.26, 0.02, 1.8, 0.02, '#1c2221', y); solid(x, z, 0.8, 0.8); }, (x, z, y) => { [[0, 0.3, 0, 0.6], [0.35, 0.22, 0.4, 0.44], [0.02, 0.82, 0.03, 0.42]].forEach(([a, b, c, s]) => pr.box(x + a, b, z + c, s, s, s, '#7a5b34', y + a)); solid(x, z, 0.7, 0.7); }, (x, z) => { pr.cyl(x, 0.45, z, 0.3, 0.9, '#5b3a22', 1, 0, 0, 14); pr.cyl(x, 0.3, z, 0.315, 0.04, '#2c2019', 1, 0, 0, 14); pr.cyl(x, 0.6, z, 0.315, 0.04, '#2c2019', 1, 0, 0, 14); solid(x, z, 0.6, 0.6); }, (x, z, y) => { pr.box(x, 0.2, z, 0.45, 0.05, 0.45, '#39424a', y, 1.3); pr.box(x + 0.2, 0.3, z, 0.45, 0.5, 0.05, '#39424a', y + 0.4, 0.9); }],
        old: [(x, z) => { for (let i = 0; i < 3; i++) { const a = i * 2.1, u = x + Math.cos(a) * 0.32 * (i > 0), v = z + Math.sin(a) * 0.32 * (i > 0), k = 1 - i * 0.18; pr.cyl(u, 0.3 * k, v, 0.12 * k, 0.6 * k, '#8d5a36', 2.3, 0, 0, 14); pr.cyl(u, 0.6 * k, v, 0.28 * k, 0.05, '#6e4226', 1, 0, 0, 14); } solid(x, z, 0.8, 0.8); }, (x, z, y) => { pr.rock(x, 0.5, z, 0.55, '#6b6256', 1, 1.3); pr.rock(x + 0.45, 0.25, z + 0.2, 0.35, '#5c5348', 2); solid(x, z, 1, 1); }, (x, z) => { for (let i = 0; i < 7; i++) { const a = i * 0.9; pr.cyl(x + Math.cos(a) * 0.1, 0.75, z + Math.sin(a) * 0.1, 0.09, 1.5, i % 2 ? '#a98744' : '#8c6d34', 0.6, Math.sin(a) * 0.16, -Math.cos(a) * 0.16, 7); } pr.cyl(x, 0.8, z, 0.2, 0.08, '#4c3712', 1, 0, 0, 10); solid(x, z, 0.5, 0.5); }],
        stone: [(x, z) => { pr.cyl(x, 0.18, z, 0.5, 0.36, '#8a8271', 1, 0, 0, 14); const h = 0.8 + r() * 1.2; pr.cyl(x, 0.36 + h / 2, z, 0.36, h, '#9a917d', 0.95, 0, 0, 14); pr.rock(x + 0.6, 0.16, z + 0.4, 0.22, '#8a8271', 1); solid(x, z, 0.9, 0.9); }, (x, z) => { pr.cyl(x, 0.35, z, 0.1, 0.7, '#8a5233', 2.4, 0, 0, 14); pr.cyl(x, 0.78, z, 0.24, 0.18, '#8a5233', 0.45, 0, 0, 14); pr.cyl(x, 0.95, z, 0.1, 0.18, '#6e3f25', 1.3, 0, 0, 12); solid(x, z, 0.5, 0.5); }, (x, z) => { for (let i = 0; i < 6; i++) pr.rock(x + (r() - 0.5) * 0.9, 0.14, z + (r() - 0.5) * 0.9, 0.16 + r() * 0.2, '#7c7463', i); }],
        /* 두건을 쓴 석상. 어둠 속에서 사람처럼 보여요 */
        holy: [(x, z, y) => { pr.box(x, 0.2, z, 0.8, 0.4, 0.8, '#6f6b62', y); pr.cyl(x, 1.15, z, 0.36, 1.5, '#8d8a82', 0.55, 0, 0, 14); pr.cyl(x, 1.95, z, 0.24, 0.3, '#8d8a82', 0.7, 0, 0, 12); pr.rock(x, 2.16, z, 0.2, '#94918a', 1, 1.2); pr.box(x + Math.sin(y) * 0.16, 2.14, z + Math.cos(y) * 0.16, 0.18, 0.24, 0.1, '#0c0b0c', y); [-1, 1].forEach(s => pr.cyl(x + Math.sin(y) * 0.24 + Math.cos(y) * s * 0.12, 1.45, z + Math.cos(y) * 0.24 - Math.sin(y) * s * 0.12, 0.07, 0.6, '#85827a', 1, 0.5, 0, 8)); solid(x, z, 0.8, 0.8); }, (x, z, y) => { [0, 0.8].forEach(k => { const u = x + Math.sin(y) * k * 0.4, v = z + Math.cos(y) * k * 0.4; pr.box(u, 0.45, v, 1.8, 0.07, 0.4, '#4a3020', y); pr.box(u - Math.sin(y) * 0.2, 0.8, v - Math.cos(y) * 0.2, 1.8, 0.7, 0.06, '#432b1c', y, 0.1); }); solid(x, z, 1.2, 1.2); }, (x, z) => { for (let i = 0; i < 5; i++) { const a = i * 1.26, h = 0.2 + r() * 0.3, u = x + Math.cos(a) * 0.25, v = z + Math.sin(a) * 0.25; pr.cyl(u, h / 2, v, 0.05, h, '#d8cfb4', 1, 0, 0, 8); gw.cyl(u, h + 0.06, v, 0.022, 0.12, '#ffcf70', 0.1, 0, 0, 6); } }],
        han: [(x, z) => { [[0, 0, 1], [0.6, 0.3, 0.75], [-0.2, 0.6, 0.6]].forEach(([a, b, k]) => { pr.cyl(x + a, 0.36 * k, z + b, 0.24 * k, 0.72 * k, '#4a2c1e', 1.5, 0, 0, 16); pr.cyl(x + a, 0.8 * k, z + b, 0.36 * k, 0.18 * k, '#4a2c1e', 0.7, 0, 0, 16); pr.cyl(x + a, 0.92 * k, z + b, 0.32 * k, 0.09, '#5d3a28', 0.4, 0, 0, 14); }); solid(x, z, 1, 1); }, (x, z) => { pr.box(x, 0.15, z, 0.7, 0.3, 0.7, '#7d786e'); pr.cyl(x, 0.7, z, 0.13, 0.9, '#8b867b', 1, 0, 0, 8); pr.box(x, 1.2, z, 0.55, 0.14, 0.55, '#7d786e'); pr.box(x, 1.45, z, 0.4, 0.38, 0.4, '#8b867b'); gw.box(x, 1.45, z, 0.41, 0.2, 0.2, '#ff9a50'); gw.box(x, 1.45, z, 0.2, 0.2, 0.41, '#ff9a50'); pr.cyl(x, 1.78, z, 0.44, 0.28, '#6f6a61', 0.25, 0, 0, 4); solid(x, z, 0.7, 0.7); }, (x, z, y, w) => { const u = x + w[0] * 0.38, v = z + w[1] * 0.38; pr.cyl(u, 1.95, v, 0.2, 0.09, '#b0532f', 1, w[1] ? Math.PI / 2 : 0, w[0] ? Math.PI / 2 : 0, 16); [-0.07, 0.07].forEach(s => pr.box(u - w[0] * 0.05 + (w[1] ? s : 0), 2.0, v - w[1] * 0.05 + (w[0] ? s : 0), 0.06, 0.03, 0.06, '#0b0807')); pr.box(u - w[0] * 0.05, 1.86, v - w[1] * 0.05, w[1] ? 0.16 : 0.05, 0.04, w[0] ? 0.16 : 0.05, '#0b0807'); }],
        river: [(x, z) => { pr.cyl(x, 0.35, z, 0.2, 0.7, '#c8501e', 0.15, 0, 0, 12); pr.box(x, 0.03, z, 0.5, 0.06, 0.5, '#7a3214'); pr.cyl(x, 0.4, z, 0.13, 0.12, '#d8d2c2', 0.8, 0, 0, 12); }, (x, z, y) => { for (let i = 0; i < 4; i++) pr.box(x, 0.1 + i * 0.17, z, 1.1, 0.12, 0.8, i % 2 ? '#6d5434' : '#7d6340', y); solid(x, z, 0.9, 0.9); }, (x, z) => { [[0, 0.3, 0], [0.64, 0.3, 0.1], [0.32, 0.82, 0.05]].forEach(([a, b, c]) => pr.cyl(x + a * 0.6, b, z + c, 0.28, 0.85, '#39434a', 1, Math.PI / 2, 0, 14)); solid(x, z, 0.9, 0.9); }, (x, z, y) => { pr.box(x, 0.5, z, 1.5, 0.28, 0.06, '#d8d2c2', y); [-0.5, 0, 0.5].forEach(k => pr.box(x + Math.cos(y) * k, 0.5, z - Math.sin(y) * k, 0.2, 0.3, 0.07, '#b5301f', y, 0, 0.5)); [-0.6, 0.6].forEach(k => pr.box(x + Math.cos(y) * k, 0.3, z - Math.sin(y) * k, 0.06, 0.6, 0.3, '#c98a22', y)); solid(x, z, 0.8, 0.8); }]
      }[th];
    return kit;
  };
  /* ───── 지도 만들기 ───── 다섯 칸 너비의 미로와 빈터가 번갈아 이어져요 */
  function plan(area) {
    const r = rng(area.seed), segs = [], hw = {}, vw = {}, key = (a, b) => a + '_' + b; let row = 0;
    const wall = (o, a, b, on) => { if (on) o[key(a, b)] = 1; else delete o[key(a, b)]; };
    area.stages.forEach((st, si) => {
      const m = area.short ? 3 : st.rows || 4, h = PASS[st.id].gap ? 6 : 4, r0 = row, r1 = row + m, r2 = r1 + h, out = area.short ? 2 : [4, 0, 3, 1][si % 4];
      for (let a = r0; a < r1; a++) for (let c = 0; c < N; c++) { wall(hw, a, c, true); wall(vw, a, c, true); } for (let a = r0; a < r2; a++) { wall(vw, a, 0, true); wall(vw, a, N, true); } for (let c = 0; c < N; c++) { wall(hw, r1, c, true); wall(hw, r2, c, true); }
      const seen = new Set([key(r0, 2)]), stk = [[r0, 2]];
      while (stk.length) { const [a, c] = stk[stk.length - 1], o = [[a - 1, c], [a + 1, c], [a, c - 1], [a, c + 1]].filter(([y, x]) => y >= r0 && y < r1 && x >= 0 && x < N && !seen.has(key(y, x))); if (!o.length) { stk.pop(); continue; } const [y, x] = o[Math.floor(r() * o.length)]; if (y !== a) wall(hw, Math.max(a, y), c, false); else wall(vw, a, Math.max(c, x), false); seen.add(key(y, x)); stk.push([y, x]); }
      const deg = (a, c) => (!hw[key(a, c)]) + (!hw[key(a + 1, c)]) + (!vw[key(a, c)]) + (!vw[key(a, c + 1)]), ends = [];
      wall(hw, r1, out, false);
      /* 막다른 곳 몇 군데는 뚫어서 괴물을 따돌리는 고리를 만들어요 */
      let cut = 0; for (let a = r0; a < r1; a++) for (let c = 0; c < N; c++) if (deg(a, c) < 2 && !(a === r0 && c === 2)) { if (cut < (area.short ? 6 : 3) && r() < 0.62) { const o = [[a - 1, c, 'h', a], [a + 1, c, 'h', a + 1], [a, c - 1, 'v', c], [a, c + 1, 'v', c + 1]].filter(([y, x, k, i]) => y >= r0 && y < r1 && x >= 0 && x < N && (k === 'h' ? hw[key(i, c)] : vw[key(a, i)])); if (o.length) { const [, , k, i] = o[Math.floor(r() * o.length)]; if (k === 'h') wall(hw, i, c, false); else wall(vw, a, i, false); cut++; } } }
      for (let a = r0; a < r1; a++) for (let c = 0; c < N; c++) if (deg(a, c) < 2 && !(a === r0 && c === 2)) ends.push([a, c]);
      if (si) wall(hw, r0, 2, false); segs.push({ i: si, pk: st.plan || 'plan' + si, free: st.free, r0, r1, r2, out, ends, id: st.id, mid: cz(r1) + S / 2 - h * S / 2, h }); row = r2;
    });
    const open = (a, c, b, d) => { if (c < 0 || c >= N || d < 0 || d >= N || a < 0 || b < 0 || a >= row || b >= row) return false; return a === b ? !vw[key(a, Math.max(c, d))] : !hw[key(Math.max(a, b), c)]; };
    return { segs, hw, vw, rows: row, open, r, key };
  }

  const TILT = new T.Quaternion().setFromEuler(new T.Euler(0.05, 0.1, 0.12, 'YXZ'));
  class Walk {
    constructor(view) {
      this.v = view; this.on = {}; this.pos = V3(0, 1.62, 0); this.yaw = 0; this.pitch = 0; this.key = {}; this.joy = [0, 0]; this.cam = new T.PerspectiveCamera(66, 1, 0.08, 220); this.scene = new T.Scene(); const s = this.scene;
      this.hemi = new T.HemisphereLight('#fff', '#000', 1); s.add(this.hemi); this.sky = new T.Mesh(W.sky.geometry, W.sky.material); this.sky.renderOrder = -10; this.sky.frustumCulled = false; s.add(this.sky);
      const f = this.torch = new T.SpotLight('#fff0d2', 2.6, 30, 0.52, 0.75, 1.35); f.castShadow = true; f.shadow.mapSize.set(1024, 1024); f.shadow.bias = -0.0012; f.shadow.normalBias = 0.03; f.shadow.camera.near = 0.35; f.shadow.camera.far = 24; s.add(f, f.target);
      this.near = new T.PointLight('#ffdcb0', 0.32, 6, 1.6); s.add(this.near); this.red = new T.PointLight('#ff3a1a', 0, 9, 1.4); s.add(this.red);
      this.aim = new T.Quaternion(); this.world = new T.Group(); s.add(this.world); this.dustUp(); this.arm = this.hand(); this.cam.add(this.arm); s.add(this.cam); this.bind();
    }
    /* 손전등을 쥔 장갑 */
    hand() {
      const g = new T.Group(), std = (c, r, m) => { const o = new T.MeshStandardMaterial({ color: lin(c), roughness: r, metalness: m || 0 }); o.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_begin>', T.ShaderChunk.lights_fragment_begin.replace(/NUM_SPOT_LIGHTS/g, '0')); }; o.customProgramCacheKey = () => 'hand'; return o; }, a = std('#23272b', 0.45, 0.5), b = std('#e0a21a', 0.7), gl = std('#4a3d30', 0.9), sl = std('#24344a', 0.95), rod = (r, l, m, x, y, z, rx, ry, k) => { const o = new T.Mesh(new T.CylinderGeometry(r * (k || 1), r, l, 14), m); o.position.set(x, y, z); o.rotation.set(rx, ry || 0, 0, 'YXZ'); g.add(o); return o; };
      const dk = std('#0c0e10', 0.8), sk = std('#5a4a38', 0.95), pd = std('#2f2c28', 0.85), end = (r, z, m, f) => { const o = new T.Mesh(new T.CircleGeometry(r, 20), m); o.position.z = z; if (f) o.rotation.y = Math.PI; g.add(o); };
      rod(0.0185, 0.19, a, 0, 0, 0.01, -Math.PI / 2); for (let i = 0; i < 9; i++) rod(0.0197, 0.004, dk, 0, 0, -0.05 + i * 0.014, -Math.PI / 2); rod(0.021, 0.012, dk, 0, 0, 0.1, -Math.PI / 2); rod(0.0195, 0.045, a, 0, 0, -0.1, -Math.PI / 2, 0, 1.5); rod(0.031, 0.03, b, 0, 0, -0.135, -Math.PI / 2); end(0.028, -0.151, new T.MeshBasicMaterial({ color: '#fff6dc', toneMapped: false }), 1); end(0.0212, 0.1075, dk);
      const cap = (x, y, z, x2, y2, z2, r, m, r2) => { const p = V3(x, y, z), q = V3(x2, y2, z2), d = q.clone().sub(p), o = new T.Mesh(new T.CylinderGeometry(r2 || r, r, d.length(), 14), m); o.position.copy(p).addScaledVector(d, 0.5); o.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize()); g.add(o); [[p, r], [q, r2 || r]].forEach(([k, v]) => { const s = new T.Mesh(new T.SphereGeometry(v, 14, 10), m); s.position.copy(k); g.add(s); }); };
      /* 손등과 네 손가락, 엄지 */
      cap(0.024, -0.022, -0.035, 0.026, -0.03, 0.05, 0.024, sk, 0.026); cap(0.03, -0.004, -0.03, 0.032, -0.012, 0.045, 0.018, pd, 0.019);
      [-0.047, -0.021, 0.005, 0.03].forEach((z, i) => { const r = 0.0122 - (i === 3) * 0.0015; cap(0.034, 0.004, z, 0.018, 0.026, z - 0.004, r, sk, r * 0.96); cap(0.018, 0.026, z - 0.004, -0.008, 0.0265, z - 0.002, r * 0.96, sk, r * 0.9); cap(-0.008, 0.0265, z - 0.002, -0.024, 0.012, z, r * 0.9, sk, r * 0.82); }); cap(0.012, -0.03, 0.03, -0.018, -0.02, -0.005, 0.0145, sk, 0.0135); cap(-0.018, -0.02, -0.005, -0.027, 0.002, -0.046, 0.0132, sk, 0.0115);
      cap(0.026, -0.036, 0.06, 0.032, -0.062, 0.115, 0.027, sk, 0.031); cap(0.031, -0.058, 0.105, 0.034, -0.068, 0.128, 0.034, pd, 0.034); cap(0.035, -0.07, 0.13, 0.075, -0.19, 0.42, 0.038, sl, 0.058);
      g.position.set(0.17, -0.17, -0.4); g.rotation.set(0, 0, 0); g.traverse(o => { o.frustumCulled = false; }); return g;
    }
    dustUp() { const n = 130, a = new Float32Array(n * 3), r = rng(3); for (let i = 0; i < n * 3; i++) a[i] = (r() - 0.5) * 9; const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(a, 3)); this.dust = new T.Points(g, new T.PointsMaterial({ color: lin('#c9bfa6'), size: 0.022, transparent: true, opacity: 0.35, depthWrite: false, blending: T.AdditiveBlending })); this.dust.frustumCulled = false; this.scene.add(this.dust); }

    /* ───── 구역 짓기 ───── */
    async build(area, o) {
      if (document.fonts && document.fonts.load && !BT) await Promise.race([Promise.all([document.fonts.load('80px "East Sea Dokdo"', '쪽지안내설계도출구'), document.fonts.load('84px "Do Hyeon"', '쪽지안내설계도')]).catch(() => {}), new Promise(r => setTimeout(r, 1500))]); this.clear(); const th = this.th = THEME[area.theme], m = this.map = plan(area); this.area = area; this.o = o; const [wa, wb, fl, ce] = await Promise.all([surf(th.wall[0], 0.42, th.tint), surf(th.wall[1], 0.42, th.tint), surf(th.floor, 0.12, th.tint), th.ceil ? surf(th.ceil, 0.6, th.tint) : null]);
      const pm = patch(new T.MeshStandardMaterial({ vertexColors: true, map: grime(), roughness: 0.8 }), 0.5), gm = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); gm.onBeforeCompile = s => { s.uniforms.uL = uL; s.fragmentShader = 'uniform float uL;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb *= .12 + .88 * uL;'); }; this.gm = gm;
      this.scene.fog = new T.FogExp2(lin(th.fog), th.dens); this.scene.background = lin(th.fog); this.hemi.color.copy(lin(th.amb[0])); this.hemi.groundColor.copy(lin(th.amb[1])); this.hemi.intensity = 1.15; this.sky.visible = !th.ceil; W.hue(th.sky); this.solids = []; this.items = []; this.hides = []; this.events = []; this.lamps = []; this.groups = []; this.sites = []; this.shut = 0; m.segs.forEach(g => this.spots(g));
      m.segs.forEach(g => this.lampsFor(g)); m.segs.forEach(g => this.segment(g, { wa, wb, fl, ce, pm })); this.stage = o.stage || 0; this.enter(this.stage, true);
    }
    /* 등: 미로에는 띄엄띄엄, 빈터에는 작업등 */
    lampsFor(g) {
      const th = this.th, r = rng(77 + g.r0 * 13), c = lin(th.lamp), add = (x, y, z, k, R, kind) => this.lamps.push({ x, y, z, k, R, c: [c.r * k, c.g * k, c.b * k], kind, seg: g.i });
      for (let a = g.r0; a < g.r1; a++) for (let q = 0; q < N; q++) if (r() < 0.2 || (a === g.r1 - 1 && q === g.out)) { const w = this.sides(a, q).filter(d => !g.pins.some(p => p.a === a && p.q === q && p.d[0] === d[0] && p.d[1] === d[1])); if (th.ceil && this.area.theme === 'lab') add(cx(q), th.h - 0.32, cz(a), 0.85, 7.5, 'tube'); else if (w.length) { const s = w[Math.floor(r() * w.length)]; add(cx(q) + s[0] * 1.62, this.area.theme === 'han' ? 2.45 : 2.3, cz(a) + s[1] * 1.62, 0.95, 7.5, 'torch'); } }
      [-1, 1].forEach(s => add(s * 7.6, 3.1, cz(g.r1) + 0.4, 1.5, 17, 'flood')); this.o.ready;
    }
    sides(a, q) { const m = this.map, o = []; if (m.hw[m.key(a, q)]) o.push([0, 1]); if (m.hw[m.key(a + 1, q)]) o.push([0, -1]); if (m.vw[m.key(a, q)]) o.push([-1, 0]); if (m.vw[m.key(a, q + 1)]) o.push([1, 0]); return o; }
    /* 두 점 사이를 벽이 가리는지 */
    clearLine(x0, z0, x1, z1) {
      const m = this.map, dx = x1 - x0, dz = z1 - z0; const f = (t0, d, vert) => { if (Math.abs(d) < 1e-6) return true; const lo = Math.min(t0, t0 + d), hi = Math.max(t0, t0 + d); for (let k = Math.ceil((lo - S / 2) / S); k * S + S / 2 < hi; k++) { const q = k * S + S / 2; if (q <= lo) continue; const t = (q - t0) / d; if (vert) { const c = k + 3, r = rowOf(z0 + dz * t); if (c < 0 || c > N || m.vw[m.key(r, c)]) return false; } else { const r = -k, c = colOf(x0 + dx * t); if (m.hw[m.key(r, c)] || (this.shut && r === this.shut)) return false; } } return true; };
      return f(x0, dx, true) && f(z0, dz, false);
    }
    lit(g) {
      const L = this.lamps.filter(l => Math.abs(l.seg - g.i) < 2); const o = [0, 0, 0];
      return (x, y, z, nx, ny, nz) => { let r = 0, a = 0, b = 0; for (const l of L) { const dx = l.x - x, dy = l.y - y, dz = l.z - z, d = Math.hypot(dx, dy, dz); if (d > l.R) continue; const k = (nx * dx + ny * dy + nz * dz) / (d + 0.01), q = Math.pow(1 - d / l.R, 2) * (Math.max(0, k) * 0.85 + 0.15) / (0.35 + d * 0.22); if (q < 0.004 || !this.clearLine(l.x, l.z, x + nx * 0.12, z + nz * 0.12)) continue; r += l.c[0] * q; a += l.c[1] * q; b += l.c[2] * q; } o[0] = r; o[1] = a; o[2] = b; return o; };
    }
    segment(g, M) {
      const m = this.map, th = this.th, G = new T.Group(), L = this.lit(g), wa = new Geo(L), wb = new Geo(L), fl = new Geo(L), ce = new Geo(L), pr = new Geo(L), gw = new Geo(() => [0, 0, 0]); this.world.add(G); this.groups[g.i] = G; const D = 0.15, r = rng(900 + g.r0 * 7 + this.area.seed), pas = PASS[g.id];
      const wall = (x0, z0, x1, z1, nx, nz, h, k) => { const w = k ? wb : wa, len = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(len)), e = s => { const a = s * len, q = Math.min(a, len - a); return 0.45 + 0.55 * clamp(q / 0.9, 0, 1); }; w.pane([x0, 0, z0], [x1 - x0, 0, z1 - z0], [0, h, 0], [nx, 0, nz], n * 1, Math.round(h), (s, t) => [s * len / 4 * (nx + nz > 0 ? 1 : -1), t * h / 4], (s, t) => e(s) * (0.5 + 0.5 * clamp(t * h / 0.8, 0, 1)) * (th.ceil ? 0.6 + 0.4 * clamp((1 - t) * h / 0.8, 0, 1) : 1)); };
      const H = a => a >= g.r1 ? th.hall : th.h, solid = (x, z, w, d) => this.solids.push([x - w / 2, x + w / 2, z - d / 2, z + d / 2, g.i]);
      const cap = (x, z, w, d, h) => { if (th.ceil) return; if (this.area.theme === 'han') { pr.box(x, h + 0.1, z, w + (w > d ? 0 : 0.7), 0.16, d + (w > d ? 0.7 : 0), '#2a3036'); pr.box(x, h + 0.26, z, w + (w > d ? 0 : 0.3), 0.2, d + (w > d ? 0.3 : 0), '#39424a'); for (let i = 0; i < 8; i++) { const t = -1.75 + i * 0.5, q = w > d; [-1, 1].forEach(s => pr.cyl(x + (q ? t : s * 0.32), h + 0.2, z + (q ? s * 0.32 : t), 0.07, 0.62, '#434d55', 1, q ? s * 1.35 : 0, q ? 0 : -s * 1.35, 6)); } } else pr.box(x, h + 0.06, z, w + 0.12, 0.14, d + 0.12, '#4c4a46'); };
      for (let a = g.r0; a <= g.r2; a++) for (let c = 0; c < N; c++) if (m.hw[m.key(a, c)]) {   /* 가로 벽. 구역은 따로 보이므로 둘째 구역부터도 출발하는 쪽 벽을 직접 지어요 */
        const x = cx(c), z = cz(a) + S / 2, k = (a * 3 + c * 5) % 3 === 1, h0 = a > g.r1 ? th.hall : th.h, h1 = a >= g.r1 && a < g.r2 ? th.hall : th.h; const big = Math.max(h0, h1); if (a > g.r0 || !g.i) wall(x - 2, z + D, x + 2, z + D, 0, 1, a === g.r1 ? th.h : h0, k); if (a < g.r2) wall(x - 2, z - D, x + 2, z - D, 0, -1, h1, k); solid(x, z, S + 0.3, 0.3); cap(x, z, S + 0.3, 0.3, big);
      }
      for (let c = 0; c < N; c++) if (!m.hw[m.key(g.r1, c)] && th.hall > th.h) { const x = cx(c), z = cz(g.r1) + S / 2 - D; wa.pane([x - 2, th.h, z], [4, 0, 0], [0, th.hall - th.h, 0], [0, 0, -1], 4, 3, (s, t) => [s, (t * (th.hall - th.h) + th.h) / 4], () => 0.8); }
      for (let a = g.r0; a < g.r2; a++) for (let c = 0; c <= N; c++) if (m.vw[m.key(a, c)]) { const x = cx(c) - 2, z = cz(a), k = (a * 5 + c * 3) % 3 === 1, h = H(a); if (c < N) wall(x + D, z + 2, x + D, z - 2, 1, 0, h, k); if (c > 0) wall(x - D, z + 2, x - D, z - 2, -1, 0, h, k); solid(x, z, 0.3, S + 0.3); cap(x, z, 0.3, S + 0.3, h); }
      /* 벽 끝을 막는 기둥 */
      for (let a = g.r0; a <= g.r1; a++) for (let c = 0; c <= N; c++) { const n = !!m.hw[m.key(a, c - 1)] + !!m.hw[m.key(a, c)] + !!m.vw[m.key(a, c)] + !!m.vw[m.key(a - 1, c)]; if (!n) continue; const x = cx(c) - 2, z = cz(a) + S / 2, h = th.h; if (this.area.theme === 'han') { pr.cyl(x, h / 2 + 0.1, z, 0.24, h + 0.2, '#6d2518', 1, 0, 0, 12); pr.cyl(x, 0.12, z, 0.36, 0.24, '#77726a', 0.9, 0, 0, 8); } else if (this.area.theme === 'holy') { pr.box(x, 0.25, z, 0.8, 0.5, 0.8, '#7f7a70'); pr.cyl(x, h / 2, z, 0.3, h, '#8d887c', 1, 0, 0, 12); pr.box(x, h - 0.2, z, 0.76, 0.4, 0.76, '#7f7a70'); } else pr.box(x, h / 2, z, 0.46, h, 0.46, { lab: '#6f706a', old: '#4f4334', stone: '#6d675a', river: '#5a4a3c' }[this.area.theme]); solid(x, z, 0.5, 0.5); }
      /* 바닥과 천장 */
      const pave = (x0, x1, z0, z1) => { const nx = Math.round(x1 - x0), nz = Math.max(1, Math.round(z0 - z1)); fl.pane([x0, 0, z0], [x1 - x0, 0, 0], [0, 0, z1 - z0], [0, 1, 0], nx, nz, (s, t) => [(x0 + (x1 - x0) * s) / 4, -(z0 + (z1 - z0) * t) / 4], (s, t) => this.edge(x0 + (x1 - x0) * s, z0 + (z1 - z0) * t)); };
      const zA = cz(g.r0) + S / 2, zB = cz(g.r1) + S / 2, zC = cz(g.r2) + S / 2;
      if (pas.gap) { pave(-10, 10, zA, g.mid + pas.gap); pave(-10, 10, g.mid - pas.gap, zC); this.chasm(G, g, pas, wa, pr); } else pave(-10, 10, zA, zC);
      if (th.ceil) { const cl = (z0, z1, h) => ce.pane([-10, h, z0], [20, 0, 0], [0, 0, z1 - z0], [0, -1, 0], 20, Math.round(z0 - z1), (s, t) => [s * 5, (z0 + (z1 - z0) * t) / 4], (s, t) => 0.9 * this.edge(-10 + 20 * s, z0 + (z1 - z0) * t)); cl(zA, zB, th.h); cl(zB, zC, th.hall); }
      this.dress(g, pr, gw, r, solid); this.site(G, g, pas, pr, r);
      [[wa, M.wa], [wb, M.wb], [fl, M.fl], [ce, M.ce], [pr, M.pm]].forEach(([q, mt]) => { if (q.p.length) G.add(q.mesh(mt)); }); if (gw.p.length) { const o = gw.mesh(this.gm); o.castShadow = o.receiveShadow = false; G.add(o); } this.pm = M.pm; this.lamps.filter(l => l.seg === g.i).forEach(l => glow(G, l.x, l.y + (l.kind === 'torch' ? 0.15 : 0), l.z, l.kind === 'flood' ? 3.6 : l.kind === 'tube' ? 1.8 : 2.2)); this.props(G, g, r);
    }
    edge(x, z) { let q = 1; for (const s of this.solids) { const dx = Math.max(s[0] - x, 0, x - s[1]), dz = Math.max(s[2] - z, 0, z - s[3]); if (dx > 0.9 || dz > 0.9) continue; q = Math.min(q, 0.42 + 0.58 * clamp(Math.hypot(dx, dz) / 0.9, 0, 1)); } return q; }

    /* ───── 꾸미기 ───── */
    dress(g, pr, gw, r, solid) {
      const th = this.area.theme, m = this.map, col = lin(this.th.lamp).convertLinearToSRGB().getStyle();
      this.lamps.filter(l => l.seg === g.i).forEach(l => {
        if (l.kind === 'tube') { pr.box(l.x, l.y + 0.16, l.z, 0.34, 0.12, 1.7, '#5b605e'); gw.box(l.x, l.y + 0.07, l.z, 0.16, 0.06, 1.5, '#fff0c8'); }
        else if (l.kind === 'flood') { pr.cyl(l.x, 1.5, l.z, 0.045, 3, '#d49a22', 1, 0, 0, 8); [0, 2.1, 4.2].forEach(a => pr.cyl(l.x + Math.cos(a) * 0.32, 0.3, l.z + Math.sin(a) * 0.32, 0.03, 0.9, '#d49a22', 1, Math.sin(a) * 0.8, -Math.cos(a) * 0.8, 6)); pr.box(l.x, 3.1, l.z + 0.06, 0.62, 0.42, 0.16, '#2b2f31'); gw.box(l.x, 3.1, l.z - 0.04, 0.52, 0.32, 0.06, '#fff2cf'); solid(l.x, l.z, 0.5, 0.5); }
        else if (th === 'han') { const s = Math.sign(Math.round((l.x - cx(colOf(l.x))) * 10)) || 0; gw.cyl(l.x, l.y, l.z, 0.2, 0.42, '#ff8a48', 1, 0, 0, 12); pr.cyl(l.x, l.y + 0.25, l.z, 0.21, 0.09, '#1c3a5e', 0.8, 0, 0, 12); pr.cyl(l.x, l.y - 0.25, l.z, 0.17, 0.08, '#7c1d18', 1, 0, 0, 12); pr.cyl(l.x, l.y - 0.5, l.z, 0.03, 0.4, '#a5281f', 2.2, 0, 0, 8); }
        else { pr.cyl(l.x, l.y - 0.32, l.z, 0.05, 0.6, '#4a3420', 1.4, 0, 0, 8); pr.cyl(l.x, l.y - 0.04, l.z, 0.09, 0.1, '#2b2a2a', 1.3, 0, 0, 10); gw.cyl(l.x, l.y + 0.16, l.z, 0.09, 0.34, '#ffb24e', 0.1, 0, 0, 8); gw.cyl(l.x, l.y + 0.1, l.z, 0.05, 0.2, '#fff1b0', 0.2, 0, 0, 8); }
      });
      const used = new Set(g.pins.map(p => p.a + '_' + p.q + p.d)), place = (a, q, f) => { const s = this.sides(a, q); if (!s.length) return; const w = s[Math.floor(r() * s.length)], k = a + '_' + q + w; if (used.has(k)) return; used.add(k); f(cx(q) + w[0] * 1.38, cz(a) + w[1] * 1.38, Math.atan2(-w[0], -w[1]), w); };
      const kit = kits(th, pr, gw, r, solid);
      for (let a = g.r0; a < g.r1; a++) for (let q = 0; q < N; q++) { if (a === g.r0 && q === 2) continue; if (r() < 0.55) place(a, q, kit[Math.floor(r() * kit.length)]); if (r() < 0.3) for (let i = 0; i < 4; i++) pr.rock(cx(q) + (r() - 0.5) * 3, 0.04, cz(a) + (r() - 0.5) * 3, 0.05 + r() * 0.1, '#6d675c', i); }
      if (th === 'lab') for (let a = g.r0; a < g.r1; a++) [0, 1].forEach(k => { pr.cyl(-6 + k * 12 + 1.5 * (k ? -1 : 1), 3.72, cz(a), 0.09, 4, k ? '#7b3a22' : '#59635f', 1, Math.PI / 2, 0, 8); });
      if (th === 'holy') for (let a = g.r0; a < g.r2; a += 2) [0, N].forEach(c => { const x = cx(c) - 2 + (c ? -0.17 : 0.17), z = cz(a); ['#7a2c34', '#2c4a8a', '#8a6a24', '#2f6b4a'].forEach((k, i) => gw.box(x, 2.6 + (i % 2) * 0.75, z + (i < 2 ? -0.24 : 0.24), 0.02, 0.68, 0.42, k)); });
      if (th === 'river') for (let a = g.r1; a < g.r2; a++) [-1, 1].forEach(s => pr.box(s * 9.4, 0.55, cz(a), 0.08, 0.26, 4, '#8b9296'));
    }
    /* 끊어진 다리 아래의 물 */
    chasm(G, g, pas, wa, pr) {
      const d = 5, z0 = g.mid + pas.gap, z1 = g.mid - pas.gap; wa.pane([-10, -d, z0], [20, 0, 0], [0, d, 0], [0, 0, -1], 20, 5, (s, t) => [s * 5, t * d / 4], (s, t) => 0.35 + 0.5 * t); wa.pane([-10, -d, z1], [20, 0, 0], [0, d, 0], [0, 0, 1], 20, 5, (s, t) => [s * 5, t * d / 4], (s, t) => 0.35 + 0.5 * t);
      [-9.85, 9.85].forEach(x => wa.pane([x, -d, z0], [0, 0, z1 - z0], [0, d, 0], [-Math.sign(x), 0, 0], 10, 5, (s, t) => [s * 2.6, t * d / 4], (s, t) => 0.35 + 0.5 * t));
      const w = new T.Mesh(new T.PlaneGeometry(60, z0 - z1), new T.MeshStandardMaterial({ color: lin('#07131b'), roughness: 0.12, metalness: 0 })); w.rotation.x = -Math.PI / 2; w.position.set(0, -pas.h + 0.1, g.mid); w.receiveShadow = true; G.add(w);
      [z0 - 0.12, z1 + 0.12].forEach((z, k) => { for (let i = 0; i < 9; i++) { const x = -9 + i * 2.25; if (Math.abs(x) < 2.0) continue; pr.box(x, -0.12, z, 2.2, 0.26, 0.4, '#5b5f5e', 0, 0, (i % 3 - 1) * 0.02); pr.box(x, 0.5, z + (k ? -0.1 : 0.1), 0.1, 1.0, 0.1, '#c98a22'); if (i % 2) pr.box(x, 0.82, z + (k ? -0.1 : 0.1), 2.2, 0.08, 0.06, '#b5301f'); } });
      this.solids.push([-10, -1.9, z1, z0 + 0.25, g.i], [1.9, 10, z1, z0 + 0.25, g.i]); this.solids.push([-10, -1.9, z1 - 0.25, z1, g.i], [1.9, 10, z1 - 0.25, z1, g.i]);
    }
    /* 막힌 길. 구조물을 지으면 가운데 더미가 사라지고 길이 열려요 */
    site(G, g, pas, pr, r) {
      const st = { g, pas, done: false, block: null, z: g.mid }; this.sites[g.i] = st; const shutter = q => { if (g.i === this.map.segs.length - 1) return; const z = cz(g.r2) + S / 2, h = this.th.hall; for (let i = 0, n = Math.ceil(h / 0.44); i < n; i++) q.box(0, 0.2 + i * 0.44, z, 4, 0.4, 0.1, i % 2 ? '#454c50' : '#3a4145'); q.box(0, 0.06, z, 4, 0.12, 0.2, '#c98a22'); }; const heap = (geo, x0, x1, hi, dz) => { const c = { lab: ['#77786f', '#5f605a', '#8a8b83'], old: ['#5e5141', '#4b4033', '#75654f'], stone: ['#857d6c', '#6a6457', '#9a917d'], holy: ['#7f7c74', '#646159', '#95928a'], han: ['#6d5a48', '#4c3a2e', '#3c454d'], river: ['#5d6265', '#474c50', '#70665a'] }[this.area.theme]; for (let x = x0; x < x1; x += 0.55) for (let k = 0; k < 5; k++) { const h = hi * (0.6 + 0.4 * Math.sin(x * 1.7 + g.i)) * (1 - k * 0.17); geo.rock(x + r() * 0.5, h * (0.12 + 0.2 * k) * 1.05, st.z + (r() - 0.5) * dz * (1 - k * 0.16), 0.42 + r() * 0.42 - k * 0.04, c[Math.floor(r() * 3)], Math.floor(r() * 4), 0.75); } for (let i = 0; i < (x1 - x0) / 1.6; i++) { const x = x0 + (i + 0.5) * 1.6; geo.box(x, hi * 0.6, st.z + (r() - 0.5) * 1.4, 0.32, 0.3, 2.6 + r() * 1.4, c[2], r() * 3, 0.5 + r() * 0.5, r()); if (r() < 0.7) geo.cyl(x, hi * 0.95, st.z, 0.025, 1.6, '#8a4526', 1, r() - 0.5, r() - 0.5, 5); } };
      const D = 1.9; if (pas.gap) { st.block = new T.Group(); this.solids.push(st.solid = [-1.9, 1.9, st.z - pas.gap, st.z + pas.gap + 0.1, g.i]); const q = new Geo(this.lit(g)); [-1.2, 0.1, 1.3].forEach((x, i) => q.box(x, 0.5, st.z + pas.gap + 0.35, 1.25, 0.24, 0.06, i % 2 ? '#d8d2c2' : '#b5301f', 0.1 * (i - 1))); shutter(q); st.block.userData.geo = q; G.add(st.block); }
      else {
        const o = pas.off || 0, L = o - pas.w, R = o + pas.w; if (pas.turn) { heap(pr, -9.8, L - 0.6, 3.2, 3); } else heap(pr, -9.8, L - 0.1, 3.6, 3.2);
        const keep = pas.off ? pas.x + 1.7 : R + 0.2; heap(pr, keep, 9.8, 3.6, 3.2); this.solids.push([-10, L, st.z - D, st.z + D, g.i], [keep - 0.3, 10, st.z - D, st.z + D, g.i]); st.block = new T.Group(); st.L = L; st.R = pas.off ? keep - 0.3 : R; const q = new Geo(this.lit(g));
        if (pas.ice) { st.ice = 1; for (let x = L; x < keep - 0.3; x += 0.8) for (let k = 0; k < 3; k++) q.rock(x + r() * 0.4, 0.5 + k * 0.95, st.z + (r() - 0.5) * 0.7, 0.75 + r() * 0.3, ['#9ec4d6', '#7da9c2', '#c4dde6'][k], k + 1, 1.2); } else heap(q, L, pas.off ? keep : R, 3.1, 3.0);
        shutter(q); st.block.userData.geo = q; G.add(st.block); this.solids.push(st.solid = [L, st.R, st.z - D, st.z + D, g.i]);
      }
    }
    /* 막힌 길에 완성한 구조물을 세워요 */
    raise(i, id, placed) {
      const st = this.sites[i], pas = PASS[id] || st.pas, G = this.groups[i]; if (st.done) return; st.done = true; G.remove(st.block); this.solids.splice(this.solids.indexOf(st.solid), 1); const b = C.B[id], bk = View.bake(b, placed), o = new T.Group(); bk.parts.forEach(([geo, mt]) => { const q = P.mesh(geo, mt); o.add(q); });
      if (pas.gap) { o.rotation.y = Math.PI / 2; const k = st.pas.gap / pas.gap; o.scale.set(k, k, k); o.position.set(0, -pas.h * k, st.z); st.deck = pas.d * k; this.solids.push([-3, -0.78, st.z - st.pas.gap + 0.2, st.z + st.pas.gap - 0.2, i], [0.78, 3, st.z - st.pas.gap + 0.2, st.z + st.pas.gap - 0.2, i]); st.x = 0; }
      else {
        o.position.set(pas.off || 0, 0, st.z); if (pas.turn) o.rotation.y = Math.PI / 2; let x = pas.x;
        if (x === undefined) { const q = []; Object.entries(placed).forEach(([s, t]) => { if (t === 'pillar') q.push(+s.slice(1)); if (t === 'brace' && s[2] === '0') q.push(s[1] === '0' ? -1.53 : 1.53); }); if (id === 'frame') q.push(-3.06, 0, 3.06); let bd = -1; x = 0; for (let u = -2.6; u <= 2.61; u += 0.1) { const d = Math.min(...q.map(v => Math.abs(v - u))); if (d > bd + 0.01) { bd = d; x = u; } } }
        else if (id === 'dapo' || id === 'freeeave') x = 2; st.x = x; const w = 0.62, D = 1.9; this.solids.push([st.L, x - w, st.z - D, st.z + D, i], [x + w, st.R, st.z - D, st.z + D, i]);
      } G.add(o); st.obj = o;
      if (i === this.stage && this.seg) this.trail();
    }
    /* 쪽지와 설계도를 붙일 벽을 먼저 정해요. 들어오면서 바로 보이는 벽을 고르고, 그 앞은 비워 둬요 */
    spots(g) {
      const st = this.area.stages[g.i], far = this.dist(g.r0, 2), D = (a, q) => far[this.map.key(a, q)] || 0, cells = []; g.pins = []; g.cells = cells; for (let a = g.r0; a < g.r1; a++) for (let q = 0; q < N; q++) if (!(a === g.r0 && q === 2) && !(a === g.r1 - 1 && q === g.out)) cells.push([a, q, g.ends.some(e => e[0] === a && e[1] === q) ? 5 : 0]); cells.sort((a, b) => D(b[0], b[1]) + b[2] - D(a[0], a[1]) - a[2]); if (this.area.short) return;
      const open = cells.filter(([a, q]) => this.sides(a, q).length), free = c => !g.pins.some(p => p.a === c[0] && p.q === c[1]), wide = c => !g.pins.some(p => Math.abs(p.a - c[0]) + Math.abs(p.q - c[1]) < 2);
      ['P', ...(st.notes || [])].forEach(k => { const c = open.find(o => free(o) && wide(o)) || open.find(free), w = this.path(g.r0, 2, c[0], c[1]) || [], f = w.length > 1 ? w[w.length - 2] : [g.r0, 2], go = [c[1] - f[1], f[0] - c[0]], l = this.sides(c[0], c[1]); g.pins.push({ key: k, a: c[0], q: c[1], d: l.find(o => o[0] === go[0] && o[1] === go[1]) || l.find(o => o[0] !== -go[0] || o[1] !== -go[1]) || l[0] }); });
    }
    /* 쪽지, 설계도, 숨을 곳, 문 */
    props(G, g, r) {
      const st = this.area.stages[g.i], far = this.dist(g.r0, 2), D = (a, q) => far[this.map.key(a, q)] || 0, cells = g.cells;
      const site = this.sites[g.i]; const mt = new T.Mesh(new T.BufferGeometry(), this.pm); if (site.block.userData.geo) { const o = site.block.userData.geo.mesh(site.ice ? new T.MeshStandardMaterial({ color: lin('#bfe6f5'), roughness: 0.12, transparent: true, opacity: 0.8 }) : this.pm); site.block.add(o); }
      this.items.push({ kind: 'site', seg: g.i, x: 0, z: site.pas.gap ? site.z + site.pas.gap + 0.9 : site.z + 2.6, r: 3.4, wide: 1 });
      if (this.area.short) return; const taken = g.pins.map(p => [p.a, p.q]);
      const pin = ({ a, q, d }, kind, key, color, w, h) => {
        const o = new T.Group(), tx = sheet(kind), m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map: tx, color: lin({ leaf: '#8dffc4', note: '#ffdf9a', plan: '#ffffff' }[kind]), roughness: 0.9, emissive: lin(color), emissiveMap: tx, emissiveIntensity: 0.45 })), hl = new T.Sprite(halo(color)), nm = new T.Sprite(tag(kind, color)); hl.scale.setScalar(3); hl.position.z = 0.02; hl.renderOrder = 2; m.position.z = 0.06; m.renderOrder = 3; m.material.transparent = true; m.material.depthWrite = true; nm.scale.set(2.1, 0.7, 1); nm.position.set(0, h / 2 + 0.46, 0.25); m.rotation.z = (r() - 0.5) * 0.08; o.add(m, hl, nm);
        const fl = new T.Mesh(new T.PlaneGeometry(2.6, 2.6), pool(color)); fl.rotation.x = -Math.PI / 2; fl.position.set(0, -1.51, 0.95); o.add(fl); o.position.set(cx(q) + d[0] * 1.8, 1.55, cz(a) + d[1] * 1.8); o.rotation.y = Math.atan2(-d[0], -d[1]); G.add(o); this.items.push({ kind, key, seg: g.i, x: o.position.x - d[0] * 0.3, z: o.position.z - d[1] * 0.3, r: 2.4, obj: o, hl, nm, ny: nm.position.y, cell: [a, q] });
      };
      const [p0, ...ps] = g.pins; if (!g.free && !this.o.has(g.pk)) pin(p0, 'plan', g.pk, '#5fa8ff', 1.35, 0.94); g.plan = [p0.a, p0.q];
      ps.forEach(p => { if (!this.o.has(p.key)) pin(p, p.key[0] === 'L' ? 'leaf' : 'note', p.key, p.key[0] === 'L' ? '#5dffa6' : '#ffd070', 0.72, 0.98); });
      /* 숨을 수 있는 장 */
      const lock = new Geo(this.lit(g)); let n = 0; for (const [a, q] of cells.slice().reverse()) { if (n >= 2) break; if (taken.some(([b, p]) => b === a && p === q)) continue; const s = this.sides(a, q); if (!s.length || D(a, q) < 2) continue; const d = s[s.length - 1], x = cx(q) + d[0] * 1.42, z = cz(a) + d[1] * 1.42, y = Math.atan2(-d[0], -d[1]), c = { lab: '#3f5a52', old: '#4a3823', stone: '#3d3427', holy: '#3a2418', han: '#4a1f17', river: '#2f4a5c' }[this.area.theme]; if (this.solids.some(o => o[0] < x + 0.2 && o[1] > x - 0.2 && o[2] < z + 0.2 && o[3] > z - 0.2 && o[1] - o[0] < 1.5 && o[3] - o[2] < 1.5)) continue; n++;
        const bx = (u, v, w, W_, H_, D_, k) => lock.box(x + Math.cos(y) * u + Math.sin(y) * w, v, z - Math.sin(y) * u + Math.cos(y) * w, W_, H_, D_, k, y); bx(0, 1.1, 0, 1.05, 2.2, 0.75, c); bx(-0.255, 1.1, 0.385, 0.48, 2.05, 0.04, c); bx(0.255, 1.1, 0.385, 0.48, 2.05, 0.04, c); for (let i = 0; i < 6; i++) [-0.255, 0.255].forEach(u => bx(u, 1.45 + i * 0.085, 0.41, 0.34, 0.03, 0.02, '#0a0a0a')); bx(0.05, 1.05, 0.42, 0.04, 0.2, 0.04, '#b9a66a'); this.solids.push([x - 0.5, x + 0.5, z - 0.5, z + 0.5, g.i]); this.items.push({ kind: 'hide', seg: g.i, x: x - d[0] * 0.75, z: z - d[1] * 0.75, r: 1.8, at: [x, z, y], cell: [a, q] }); }
      if (lock.p.length) G.add(lock.mesh(this.pm));
      /* 놀라는 장면이 숨어 있는 칸 */
      const ev = cells.filter(([a, q]) => !taken.some(([b, p]) => b === a && p === q)); (this.o.soft ? [] : st.scares || []).forEach((k, i) => { const c = ev[Math.floor((i + 0.5) * ev.length / (st.scares.length + 0.2))]; if (c) this.events.push({ k, cell: [c[0], c[1]], seg: g.i }); });
      if (g.i === this.map.segs.length - 1) this.gate(G, g);
    }
    /* 구역 끝의 모양 자물쇠 */
    gate(G, g) {
      const z = cz(g.r2) + S / 2, q = new Geo(this.lit(g)), c = '#3b4246'; [-1, 1].forEach(s => { q.box(s * 0.95, 1.7, z + 0.2, 1.86, 3.4, 0.12, c); for (let i = 0; i < 3; i++) q.box(s * 0.95, 0.5 + i * 1.2, z + 0.28, 1.8, 0.14, 0.08, '#23282b'); }); q.box(0, 1.5, z + 0.32, 0.9, 0.9, 0.12, '#17191b'); G.add(q.mesh(this.pm)); const w = new Geo(() => [0, 0, 0]); [[-0.2, 1.7], [0.2, 1.7], [0, 1.35]].forEach(([x, y]) => w.box(x, y, z + 0.39, 0.22, 0.22, 0.03, '#ff5a3c')); const o = w.mesh(this.gm); G.add(o); this.items.push({ kind: 'gate', seg: g.i, x: 0, z: z + 1.1, r: 2.6 });
    }

    /* ───── 길 찾기 ───── */
    gapAt(r) { const s = this.map && this.map.segs.find(g => r >= g.r1 && r < g.r2); return !!s && this.sites[s.i] && r >= s.r1 + Math.floor(s.h / 2) - (this.sites[s.i].pas.gap ? 1 : 0); }
    path(a, q, b, p, by) { const m = this.map, d = by || this.dist(b, p), o = []; let k = d[m.key(a, q)]; if (k === undefined) return null; while (k > 0) { const n = [[a - 1, q], [a + 1, q], [a, q - 1], [a, q + 1]].find(([u, v]) => m.open(a, q, u, v) && d[m.key(u, v)] === k - 1); if (!n) return null; [a, q] = n; o.push(n); k--; } return o; }

    /* ───── 들어가기 ───── */
    enter(i, first) {
      this.stage = i; const g = this.map.segs[i]; this.seg = g; this.shut = i ? g.r0 : 0; this.groups.forEach((G, k) => { G.visible = k === i; }); this.state = 'off'; this.t = 0; this.stam = 1; this.hid = null; this.power = 1; this.fired = new Set(); this.dead = false; this.found = 0; this.outage = 0; this.anc = null; this.idle = 0; this.been = new Set(); this.hidT = 0; this.away = 0; this.warned = false; this.limit = 10; this.told = false; this.peace = this.sites[i].done; this.seen = false; this.fo = undefined; this.wake = i || this.area.i ? 3 : 7; this.rushAt = i || this.area.i ? 34 : 48; this.pos.y = 1.62; this.py = 0; this.shake = 0;
      if (first) { const s = this.o.at === 'site' ? this.sites[i] : null; this.pos.set(s ? 0 : 0, 1.62, s ? s.z + (s.pas.gap || 1.9) + 3 : cz(g.r0) + (i ? 0.4 : 0.6)); if (this.area.short) this.pos.z = cz(g.r0) + 0.6; this.yaw = s ? 0 : this.face(g.r0, 2); this.pitch = 0; this.aim.setFromEuler(new T.Euler(0, this.yaw, 0, 'YXZ')); }
      if (i && !g.door) g.door = this.door(g); const mo = W.monster(); if (mo && mo.parent) mo.parent.remove(mo); this.mo = mo; this.vel = 0; this.trail();
    }
    /* 벽을 보지 않고 트인 쪽을 보게 해요 */
    face(a, q) { const m = this.map, o = [[a + 1, q, 0], [a, q - 1, Math.PI / 2], [a, q + 1, -Math.PI / 2]].find(([y, x]) => m.open(a, q, y, x)); return o ? o[2] : 0; }
    /* 지나온 길은 셔터가 내려와 막혀요 */
    door(g) { const z = cz(g.r0) + S / 2, q = new Geo(this.lit(g)); for (let i = 0, n = Math.ceil(this.th.h / 0.44); i < n; i++) q.box(0, 0.2 + i * 0.44, z, 4, 0.4, 0.1, i % 2 ? '#454c50' : '#3a4145'); q.box(0, 0.06, z, 4, 0.12, 0.2, '#c98a22'); const o = q.mesh(this.pm); this.groups[g.i].add(o); this.solids.push([-2.1, 2.1, z - 0.2, z + 0.2, g.i]); return o; }
    /* 벽에 피로 그린 화살표: 갈림길과 꺾이는 곳에만 드문드문 있어요. 길에서 벗어나면 그 자리부터 다시 그려요. 덜 무섭게에서는 흰 페인트예요 */
    trail(fade) {
      if (this.marks) this.marks.forEach(o => { if (o.parent) o.parent.remove(o); o.geometry.dispose(); }); this.marks = []; const g = this.seg, st = this.sites[this.stage]; if (!st) return;
      const P = [], U = [], Nn = [], I = [], quad = (c, r, u, w, h, t, flip, n) => { const b = P.length / 3; [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, v]) => { P.push(c[0] + r[0] * a * w / 2 + u[0] * v * h / 2, c[1] + r[1] * a * w / 2 + u[1] * v * h / 2, c[2] + r[2] * a * w / 2 + u[2] * v * h / 2); U.push(t[0] + t[2] * ((flip ? -a : a) + 1) / 2, 1 - t[1] - t[3] * (1 - v) / 2); Nn.push(...n); }); I.push(b, b + 1, b + 2, b, b + 2, b + 3); };
      const soft = !!this.o.soft;
      const used = this.items.filter(o => o.seg === g.i && !o.gone && o.kind !== 'site' && o.kind !== 'gate'), wall = (a, q, d, dir, label, any) => { const x = cx(q) + d[0] * 1.8, z = cz(a) + d[1] * 1.8; const by = used.filter(o => rowOf(o.z) === a && colOf(o.x) === q && Math.hypot(o.x - x, o.z - z) < 1.3); if (by.some(o => o.kind !== 'hide') || (by.length && !any)) return false; const r = [-d[1], 0, d[0]], n = [-d[0], 0, -d[1]], back = dir[0] * r[0] + dir[1] * r[2] < 0; if (by.length) { quad([cx(q) + d[0] * 0.995, 1.42, cz(a) + d[1] * 0.995], r, [0, 1, 0], 0.98, 0.8, TL.wall[0], back, n); return true; } quad([x, 1.3, z], r, [0, 1, 0], 1.9, 1.42, TL.wall[(a + q) % 2], back, n); if (label && TL[label]) quad([x, 2.06, z], r, [0, 1, 0], 0.95, 0.95, TL[label], false, n); return true; };
      this.signs = null; this.mark = [g.r1, g.out]; if (st.done) this.want = 'out';
      else {
        const me = [clamp(rowOf(this.pos.z), g.r0, g.r1), colOf(this.pos.x)], d0 = this.dist(me[0], me[1]), m = this.map, near = l => l.map(o => [d0[m.key(o.cell[0], o.cell[1])], o]).filter(o => o[0] !== undefined).sort((a, b) => a[0] - b[0])[0], plan = used.filter(o => o.kind === 'plan'), rest = used.filter(o => o.kind === 'note' || o.kind === 'leaf'), to = plan.length ? near(rest) || near(plan) : null, it = to && to[1]; this.want = it ? it.kind : 'site';
        const end = it ? it.cell : [g.r1, g.out], d = this.dist(end[0], end[1]), way = [me, ...(this.path(me[0], me[1], end[0], end[1]) || [])], open = (a, q) => 4 - this.sides(a, q).length;
        this.signs = way; this.mark = end;
        const label = this.want === 'site' ? 'exit' : this.want, draw = any => {
          let last = -9, din = [Math.round(-Math.sin(this.yaw)), Math.round(-Math.cos(this.yaw))]; way.forEach((c, i) => {
            const n = way[i + 1]; if (!n || c[0] >= g.r1 || (any && last >= 0)) return; const dir = [n[1] - c[1], c[0] - n[0]], turn = dir[0] !== din[0] || dir[1] !== din[1], fork = open(c[0], c[1]) > 2, side = this.sides(c[0], c[1]).filter(o => o[0] * dir[0] + o[1] * dir[1] === 0), front = side.find(o => o[0] === din[0] && o[1] === din[1]);
            if (any || (last < 0 ? turn || fork || i > 1 : i - last > 3 && (turn || fork))) { const l = (front ? [front] : []).concat(side.filter(o => o !== front)), put = hide => l.find(o => wall(c[0], c[1], o, dir, label, hide)); if ((front && wall(c[0], c[1], front, dir, label, true)) || put(false) || put(true)) last = i; } din = dir;
          });
        }; draw(false); if (!P.length) draw(true);
      }
      if (!P.length) return; const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new T.Float32BufferAttribute(Nn, 3)); G.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); G.setIndex(I); const mt = blood(soft), o = new T.Mesh(G, mt); o.receiveShadow = true; o.renderOrder = 1; this.groups[g.i].add(o); this.marks.push(o); this.ink = { m: mt, t: fade && !calm ? 0 : 1 }; mt.opacity = this.ink.t;
    }

    /* 화살표가 있는 길에서 두 칸 넘게 벗어나면 지금 자리에서 새로 안내해요 */
    stray() {
      const a = rowOf(this.pos.z), q = colOf(this.pos.x), k = a * N + q; if (k === this.cell) return; this.cell = k; const g = this.seg; if (!this.signs || a < g.r0 || a >= g.r1) return;
      const d = this.dist(a, q); if (Math.min(...this.signs.map(c => { const v = d[this.map.key(c[0], c[1])]; return v === undefined ? 99 : v; })) > 1) this.trail(true);
    }

    /* ───── 조작 ───── */
    bind() {
      const cv = this.v.cv, k = this.key, set = (e, v) => { if (!this.active || e.target.tagName === 'INPUT') return; const m = { KeyW: 'f', ArrowUp: 'f', KeyS: 'b', ArrowDown: 'b', KeyA: 'l', KeyD: 'r', ArrowLeft: 'tl', ArrowRight: 'tr', ShiftLeft: 'run', ShiftRight: 'run' }[e.code]; if (m) { k[m] = v; e.preventDefault(); } };
      addEventListener('keydown', e => { if (e.repeat || e.defaultPrevented) return; set(e, 1); if (this.active && !this.frozen && (e.code === 'KeyE' || e.code === 'Space' || e.code === 'Enter')) { e.preventDefault(); this.use(); } }); addEventListener('keyup', e => set(e, 0)); addEventListener('blur', () => { Object.keys(k).forEach(q => { k[q] = 0; }); });
      let drag = null, moved = 0; const look = (dx, dy, s) => { if (this.frozen || this.dead) return; this.yaw -= dx * s; this.pitch = clamp(this.pitch - dy * s, -1.1, 1.0); };
      cv.addEventListener('pointerdown', e => { if (!this.active || e.pointerType === 'touch') return; drag = [e.clientX, e.clientY]; moved = 0; if (!document.pointerLockElement && cv.requestPointerLock) { try { const p = cv.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (_) {} } });
      addEventListener('pointermove', e => { if (!this.active || e.pointerType === 'touch') return; if (document.pointerLockElement === cv) look(clamp(e.movementX, -120, 120), clamp(e.movementY, -120, 120), 0.0022); else if (drag) { moved += Math.abs(e.clientX - drag[0]) + Math.abs(e.clientY - drag[1]); look(e.clientX - drag[0], e.clientY - drag[1], 0.0045); drag = [e.clientX, e.clientY]; } });
      addEventListener('pointerup', () => { if (drag && moved < 6 && this.active && !this.frozen && (document.pointerLockElement === cv || !cv.requestPointerLock)) this.use(); drag = null; });
      /* 손가락: 왼쪽은 걷기, 오른쪽은 둘러보기 */
      const t = new Map(); cv.addEventListener('touchstart', e => { if (!this.active) return; for (const q of e.changedTouches) { const left = q.clientX < innerWidth * 0.42; t.set(q.identifier, { left, x: q.clientX, y: q.clientY, sx: q.clientX, sy: q.clientY }); if (left && this.on.stick) this.on.stick(q.clientX, q.clientY, 0, 0); } }, { passive: true });
      cv.addEventListener('touchmove', e => { if (!this.active) return; for (const q of e.changedTouches) { const o = t.get(q.identifier); if (!o) continue; if (o.left) { const R = Math.min(70, innerHeight * 0.16), dx = q.clientX - o.sx, dy = q.clientY - o.sy, l = Math.hypot(dx, dy) || 1, m = Math.min(1.35, l / R); this.joy = [dx / l * m, -dy / l * m]; if (this.on.stick) this.on.stick(o.sx, o.sy, dx / l * Math.min(l, R * 1.2), dy / l * Math.min(l, R * 1.2)); } else { look(q.clientX - o.x, q.clientY - o.y, 0.0062); o.x = q.clientX; o.y = q.clientY; } } }, { passive: true });
      const end = e => { for (const q of e.changedTouches) { const o = t.get(q.identifier); t.delete(q.identifier); if (o && o.left) { this.joy = [0, 0]; if (this.on.stick) this.on.stick(null); } } }; cv.addEventListener('touchend', end); cv.addEventListener('touchcancel', end);
    }
    /* 첫 화면: 긴 복도 끝에 녀석이 서 있고, 불이 꺼질 때마다 다가와 있어요 */
    poster(still) {
      this.enter(0, true); const m = this.map, g = this.seg; let best = null; for (let r = g.r0; r < g.r1; r++) for (let q = 0; q < N; q++) [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dr, dq]) => { let y = r, x = q, n = 0; while (n < 3 && y + dr >= g.r0 && y + dr < g.r1 && m.open(y, x, y + dr, x + dq)) { y += dr; x += dq; n++; } if (!best || n > best.n) best = { n, r, q, dr, dq }; }); if (!best || !best.n || !this.mo) return;
      this.pos.x = cx(best.q) - best.dq * 1.2; this.pos.z = cz(best.r) + best.dr * 1.2; this.yaw = Math.atan2(-best.dq, best.dr); this.pitch = 0.05; this.aim.setFromEuler(new T.Euler(0.03, this.yaw, 0, 'YXZ')); this.groups.forEach((G, i) => { G.visible = !i; });
      const o = this.mo, far = Math.min(best.n * 4 + 0.6, 9.4), put = d => { o.visible = d > 0; o.position.set(this.pos.x + best.dq * d, 0, this.pos.z - best.dr * d); o.rotation.y = Math.atan2(-best.dq, best.dr); }; o.scale.setScalar(1); o.userData.veil(0.05); this.world.add(o); W.mood(o, 'look', 0); put(far); this.title = true; let t = 0, was = 0;
      this.v.over = (now, dt) => { t += dt; const c = still ? 0 : t % 15, k = c < 7 ? 0 : c < 11 ? 1 : 2; if (k !== was) { was = k; put([far, Math.min(far, 5.2), 0][k]); W.mood(o, k ? 'idle' : 'look', 0); } const e = Math.min(Math.abs(c - 7), Math.abs(c - 11), c, still ? 9 : 15 - c), off = e < 0.28, fl = Math.sin(now * 0.031) + Math.sin(now * 0.077) + Math.sin(now * 0.013) > (k === 1 ? 1.2 : 2.1); const v = off ? 0.03 : fl ? 0.4 : 1; uL.value = 0.5 * v; this.torch.intensity = 2.6 * v; this.near.intensity = 0.2 * v; this.arm.visible = true; o.userData.mx.update(dt); const W0 = this.v.w, H0 = this.v.h; if (W0 > H0) this.cam.setViewOffset(W0, H0, -W0 * 0.2, 0, W0, H0); else this.cam.clearViewOffset(); this.shot(now, dt); };
    }
    start(on) { this.on = on || {}; this.active = true; this.frozen = false; this.v.over = (n, dt) => this.tick(n, dt); this.joy = [0, 0]; Object.keys(this.key).forEach(q => { this.key[q] = 0; }); }
    stop() { this.active = this.title = false; this.cam.clearViewOffset(); if (this.mo) this.mo.visible = true; this.v.over = null; if (document.pointerLockElement && document.exitPointerLock) document.exitPointerLock(); if (this.mo && this.mo.parent === this.world) this.world.remove(this.mo); this.red.intensity = 0; uL.value = 1; }
    clear() { this.world.traverse(o => { if (o.isMesh && o.geometry && !(this.mo && this.isMo(o))) o.geometry.dispose(); }); while (this.world.children.length) this.world.remove(this.world.children[0]); this.marks = []; }
    isMo(o) { while (o) { if (o === this.mo) return true; o = o.parent; } return false; }

    /* 가까이 있는 것 */
    focus() {
      if (this.hid) return { kind: 'out' }; const fx = -Math.sin(this.yaw), fz = -Math.cos(this.yaw); let b = null, bd = 9;
      for (const i of this.items) { if (i.seg !== this.stage || i.gone) continue; if (i.kind === 'site' && this.sites[i.seg].done) continue; if (i.kind === 'gate' && !this.sites[i.seg].done) continue; const dx = i.x - this.pos.x, dz = i.z - this.pos.z, d = i.wide ? Math.abs(dz) + Math.max(0, Math.abs(dx) - 6) : Math.hypot(dx, dz); if (d > i.r) continue; const c = i.wide ? -fz : d < 0.7 ? 1 : (dx * fx + dz * fz) / d; if (c < 0.35) continue; const s = d - c; if (s < bd) { bd = s; b = i; } } return b;
    }
    use() { const f = this.focus(); if (!f || this.dead) return; if (f.kind === 'out') { this.hid = null; this.found = 0; this.anc = null; this.idle = 0; this.pos.set(this.back[0], 1.62, this.back[1]); if (this.on.hide) this.on.hide(false); return; } if (f.kind === 'hide') { const seen = this.state === 'chase' && this.sees(); this.hidT = 0; this.warned = false; this.back = [f.x, f.z]; this.hid = f; this.pos.set(f.at[0] + Math.sin(f.at[2]) * 0.52, 1.55, f.at[1] + Math.cos(f.at[2]) * 0.52); this.yaw = f.at[2] + Math.PI; this.pitch = 0; if (seen && this.mdist() < 9) this.found = this.t + 1.6; else { this.found = 0; this.lose(); } if (this.on.hide) this.on.hide(true); return; } if (this.on.use) this.on.use(f); }
    take(f) { f.gone = true; if (f.obj) f.obj.visible = false; if (f.obj) this.trail(true); this.anc = null; this.idle = 0; if (this.state === 'chase') this.lose(); if (this.state === 'stalk') { this.look(); if (this.ahead || this.front) this.slip(); } }

    /* ───── 괴물 ───── */
    mdist() { return this.mo && this.mo.parent ? Math.hypot(this.mo.position.x - this.pos.x, this.mo.position.z - this.pos.z) : 99; }
    sees() { return !!this.mo && this.clearLine(this.mo.position.x, this.mo.position.z, this.pos.x, this.pos.z); }
    /* 여러 칸에서 한꺼번에 퍼져 나가며 잰 거리. no 칸은 지나가지 못해요 */
    flood(from, no) { const m = this.map, o = {}, l = []; from.forEach(c => { o[m.key(c[0], c[1])] = 0; l.push(c); }); while (l.length) { const [y, x] = l.shift(), d = o[m.key(y, x)]; for (const [u, v] of [[y - 1, x], [y + 1, x], [y, x - 1], [y, x + 1]]) { const k = m.key(u, v); if (m.open(y, x, u, v) && !(k in o) && k !== no && !(this.shut && Math.min(y, u) < this.shut && Math.max(y, u) >= this.shut) && !this.gapAt(u)) { o[k] = d + 1; l.push([u, v]); } } } return o; }
    dist(a, q) { return this.flood([[a, q]]); }
    me() { return [rowOf(this.pos.z), colOf(this.pos.x)]; }
    /* 학생이 갈 길과 괴물까지의 길을 다시 재요. ahead: 괴물이 학생이 갈 길 위에 있어요 */
    look() {
      const [pr, pc] = this.me(), p = this.mo.position, a = rowOf(p.z), q = colOf(p.x), t = this.mark, key = this.map.key; this.way = [[pr, pc], ...(this.path(pr, pc, t[0], t[1]) || [])]; const w1 = this.way[1], all = this.dist(pr, pc), rear = w1 ? this.flood([[pr, pc]], key(w1[0], w1[1])) : all; this.route = this.path(a, q, pr, pc, rear[key(a, q)] === all[key(a, q)] ? rear : all);
      this.off = this.flood(this.way.slice(1).length ? this.way.slice(1) : this.way); this.ahead = this.way.length > 1 && this.off[key(a, q)] < 1; this.front = this.ahead || (!!this.route && this.route.some(c => (c[0] !== pr || c[1] !== pc) && this.way.slice(1).some(v => v[0] === c[0] && v[1] === c[1]))); const n = this.route ? this.route.length : 0, d = this.mdist(); this.gap = !this.route ? 99 : n < 2 ? d : Math.max(d, n * S - 2); const m = this.flood([[a, q]]); this.tail = this.way.length > 3 && this.way.slice(1, 6).every((c, i) => m[key(c[0], c[1])] >= n + i + 1);
    }
    /* 학생이 갈 쪽을 막고 재서, 등 뒤로만 이어지는 안 보이는 칸을 골라요. 없으면 null */
    lair() {
      const [pr, pc] = this.me(), key = this.map.key, d = this.dist(pr, pc), g = this.seg, t = this.mark, way = [[pr, pc], ...(this.path(pr, pc, t[0], t[1]) || [])], n = way[1], back = this.flood([[pr, pc]], n && key(n[0], n[1])), off = this.flood(way.slice(1).length ? way.slice(1) : way); let best = null, bs = -1e9;
      for (let a = g.r0; a < g.r1; a++) for (let q = 0; q < N; q++) { const k = back[key(a, q)]; if (k === undefined || k < 2 || k > d[key(a, q)] || off[key(a, q)] < 1 || this.clearLine(cx(q), cz(a), this.pos.x, this.pos.z)) continue; const s = -Math.abs(k - 3) + (this.been.has(a * N + q) ? 2 : 0); if (s > bs) { bs = s; best = [a, q]; } } return best;
    }
    /* 등 뒤로 자리를 옮겨요. 마땅한 곳이 없으면 잠시 사라졌다가 뒤에서 다시 나타나요 */
    slip() { const c = this.lair(); if (!c) { this.world.remove(this.mo); if (this.state === 'chase') this.lose(); this.state = 'off'; this.wake = this.t + 0.6; return false; } this.mo.position.set(cx(c[1]), 0, cz(c[0])); this.look(); return true; }
    /* 지나온 길 뒤쪽, 보이지 않는 곳에서 따라오기 시작해요 */
    spawn() { const c = this.mo && this.lair(); if (!c) return false; this.mo.scale.setScalar(1); this.mo.position.set(cx(c[1]), 0, cz(c[0])); this.mo.rotation.y = 0; this.mo.userData.veil(0.15); this.world.add(this.mo); this.state = 'stalk'; this.think = 0; this.look(); this.gait('look', 0); return true; }
    chase() { if (this.state === 'chase' || !this.mo.parent) return; this.state = 'chase'; this.until = this.t + 6.5; this.think = 0; if (this.on.chase) this.on.chase(true); }
    /* 놓치면 한동안 멀찍이 떨어져요 */
    lose() { const was = this.state; this.away = this.t + 9; this.rushAt = this.t + 26 + Math.random() * 10; if (was !== 'chase') return; this.state = 'stalk'; if (this.on.chase) this.on.chase(false); }
    gait(m, sp) { const u = this.mo.userData; W.mood(this.mo, m, 0.22); if (u.now && sp) u.now.timeScale = m === 'run' ? clamp(sp / 4.3, 0.7, 1.15) : clamp(sp / 1.9, 0.6, 1.7); }
    /* 늘 뒤에서 거리를 두고 따라와요. 멈춰 있으면 다가와 먹고, 가끔 달려들어요. 앞길에는 서지 않아요 */
    beast(dt) {
      const o = this.mo; if (!o || !o.parent) return; o.userData.mx.update(dt); if (this.dead) return; const p = o.position, d = this.mdist(), see = this.sees();
      if (this.found && this.t > this.found) { this.found = 0; return this.caught(); } this.think -= dt; if (this.think <= 0) { this.think = 0.2; this.look(); }
      if (this.hid) {   /* 장롱: 앞까지 왔다가 돌아가요. 너무 오래 있으면 들켜요 */
        this.hidT += dt; if (this.found) return this.go(this.pos.x, this.pos.z, 3.4, dt, 2.2); if (this.hidT > 11) { if (!this.warned) { this.warned = true; if (this.on.idle) this.on.idle(true); } if (d < 3 && see) return this.caught(); return this.follow(3.1, dt); }
        return this.hidT < 5 ? (this.gap > 6.5 ? this.follow(2.2, dt) : this.rest(dt)) : !see ? void (this.front && this.slip()) : this.gap < 10 ? this.retreat(2.4, dt) : this.rest(dt);
      }
      if (d < 2.6 && see) return this.caught();   /* 마주치면 끝 */
      if (this.state === 'chase') { if (this.t > this.until || d > 15) this.lose(); else return this.follow(this.t < this.until - 5.7 ? 1.6 : 3.8 + 0.05 * (this.area.i || 0), dt); }
      if (this.front && !see && (this.ahead || this.gap < 7)) return void this.slip();
      if (this.ahead || (d < 3.7 && this.nearing > 1)) if (see && d < 14) return this.chase();   /* 눈앞에서 만나면 달려들어요 */
      if (this.idle > this.limit - 4.5 && !this.front) { if (d < 3.3 && see) return this.caught(); return this.follow(this.idle > this.limit + 2 ? 4 : 2.7, dt); }
      if (this.front && this.off[this.map.key(rowOf(p.z), colOf(p.x))] < 2) return this.retreat(3, dt);   /* 돌아 나올 길목은 비워 둬요 */
      const want = this.t < this.away ? 13 : 9.5 - 2.5 * Math.min(1, this.t / 100);
      if (this.t > this.rushAt && this.gap > 8 && this.gap < 17 && this.tail) return this.chase();
      const n = this.route && this.route[0]; if (this.gap > want && !(this.front && n && this.off[this.map.key(n[0], n[1])] < 2)) return this.follow(clamp(Math.max(this.vel, 1.3) + (this.gap - want) * 0.55, 1.4, 4.8), dt); this.rest(dt);
    }
    rest(dt) { const p = this.mo.position, w = Math.atan2(this.pos.x - p.x, this.pos.z - p.z); let r = w - this.mo.rotation.y; r = Math.atan2(Math.sin(r), Math.cos(r)); this.mo.rotation.y += r * Math.min(1, dt * 3); this.gait('look', 0); }
    follow(sp, dt) { const p = this.mo.position, r = this.route; if (!r) return this.rest(dt); while (r.length && Math.hypot(cx(r[0][1]) - p.x, cz(r[0][0]) - p.z) < 0.5) r.shift(); if (r.length < 2 && this.sees()) return this.go(this.pos.x, this.pos.z, sp, dt, 1); if (!r.length) return this.rest(dt); this.go(cx(r[0][1]), cz(r[0][0]), sp, dt); }
    go(x, z, sp, dt, near) { const p = this.mo.position; if (near && Math.hypot(x - p.x, z - p.z) < near) return this.rest(dt); this.gait(sp > 3.3 ? 'run' : 'walk', sp); this.step(x, z, sp, dt); }
    /* 장롱 앞에서 돌아가거나 길목을 비울 때 물러나는 길 */
    retreat(sp, dt) {
      const p = this.mo.position, a = rowOf(p.z), q = colOf(p.x), [pr, pc] = this.me(), key = this.map.key; if (a === pr && q === pc) return this.rest(dt); const d = this.dist(pr, pc), mine = this.flood([[a, q]], key(pr, pc)); let best = null, bs = -1e9;
      for (const k in mine) { const s = 4 * Math.min(2, this.off[k] === undefined ? 2 : this.off[k]) + 2.5 * Math.min(3, d[k] || 0) - mine[k]; if (s > bs) { bs = s; best = k; } } if (!best || best === key(a, q)) { const w = [cx(q), cz(a)]; return Math.hypot(w[0] - p.x, w[1] - p.z) > 0.3 ? this.go(w[0], w[1], sp, dt) : this.rest(dt); }
      const [b, c] = best.split('_').map(Number), back = this.flood([[b, c]], key(pr, pc)); let n = [a, q]; [[a - 1, q], [a + 1, q], [a, q - 1], [a, q + 1]].forEach(([u, v]) => { if (this.map.open(a, q, u, v) && back[key(u, v)] < back[key(n[0], n[1])]) n = [u, v]; }); this.go(cx(n[1]), cz(n[0]), sp, dt);
    }
    /* 2미터 남짓 안에서만 맴돌면 멈춘 것으로 봐요 */
    still(dt) { const p = this.pos; if (!this.anc || Math.hypot(p.x - this.anc[0], p.z - this.anc[1]) > 2.3) { this.anc = [p.x, p.z]; this.idle = 0; } else this.idle += dt; const m = this.mdist(); this.nearing = dt ? ((this.md || m) - m) / dt : 0; this.md = m; this.been.add(rowOf(p.z) * N + colOf(p.x)); }
    step(x, z, sp, dt) { const p = this.mo.position, dx = x - p.x, dz = z - p.z, l = Math.hypot(dx, dz) || 1, w = Math.atan2(dx, dz); let r = w - this.mo.rotation.y; r = Math.atan2(Math.sin(r), Math.cos(r)); this.mo.rotation.y += r * Math.min(1, dt * 7); const m = Math.min(l, sp * dt * (Math.abs(r) > 1.2 ? 0.35 : 1)); p.x += dx / l * m; p.z += dz / l * m; this.pace = (this.pace || 0) + m; const L = this.state === 'chase' ? 1.75 : 1.15; if (this.pace > L) { this.pace = 0; const d = this.mdist(); if (this.on.stomp) this.on.stomp(d, this.bearing(p.x, p.z)); if (d < 9 && !this.o.soft && !calm) this.shake = Math.max(this.shake || 0, 0.05 * (1 - d / 9)); } }
    bearing(x, z) { const a = Math.atan2(-(x - this.pos.x), -(z - this.pos.z)) - this.yaw; return -Math.sin(a); }
    /* rear: 멈춰 있다가 등 뒤에서 붙잡혀요. 어디를 보고 있었든 고개가 돌아가고, 다가온 얼굴이 코앞까지 와요. 덜 무섭게에서는 천천히 */
    caught(rear) {
      if (this.dead) return; this.dead = true; this.deadT = 0; const o = this.mo, p = this.pos, slow = this.slow = !!this.o.soft || calm, hid = this.hid; this.cut = slow ? { turn: 1.1, walk: 1.5, bite: 2.7, end: 4 } : { turn: 0.42, walk: 0.4, bite: 1.05, end: 1.9 };
      if (!o.parent) this.world.add(o); o.userData.veil(0); let a = Math.atan2(o.position.x - p.x, o.position.z - p.z) || 0; if (hid) a = hid.at[2]; else if (rear) a = this.yaw; else if (!this.sees()) { const [r, q] = this.me(), l = [[1, 0, Math.PI], [-1, 0, 0], [0, 1, Math.PI / 2], [0, -1, -Math.PI / 2]].filter(([b, c]) => this.map.open(r, q, r + b, q + c)).map(v => v[2]); l.sort((x, y) => Math.cos(y - a) - Math.cos(x - a)); if (l.length) a = l[0]; }
      this.ba = a; this.hid = null; p.y = 1.62; this.from = { yaw: this.yaw, pitch: this.pitch, d: clamp(this.mdist(), 2.6, 3.6) }; this.gait(slow ? 'walk' : 'run', slow ? 1.7 : 4.6); this.ate = false; if (this.on.caught) this.on.caught(this.cut, slow, !!hid);
    }

    /* ───── 갑자기 나는 소리와 정전. 덜 무섭게에는 없어요 ───── */
    fire(e) { if (this.on.scare) this.on.scare(e.k); if (e.k === 'dark') this.outage = this.t + 4.5; }

    /* ───── 매 순간 ───── */
    move(dt) {
      const k = this.key, j = this.joy; if (k.tl) this.yaw += 2.1 * dt; if (k.tr) this.yaw -= 2.1 * dt; if (this.hid) { this.vel = 0; return; }
      let f = (k.f || 0) - (k.b || 0) + j[1], s = (k.r || 0) - (k.l || 0) + j[0]; const l = Math.hypot(f, s), tch = Math.hypot(j[0], j[1]); let run = (k.run && l > 0) || tch > 1.12 || (this.runBtn && tch > 0.2); if (l > 1) { f /= l; s /= l; }
      if (this.tired && this.stam > 0.35) this.tired = false; if (run && (this.stam <= 0 || this.tired)) { run = false; this.tired = true; } this.stam = clamp(this.stam + (run && l ? -dt / (this.state === 'chase' ? 7 : 5) : dt / 5.5), 0, 1); const sp = (run ? 5.0 : 3.0) * Math.min(1, Math.max(l, 0.001));
      const c = Math.cos(this.yaw), n = Math.sin(this.yaw), vx = (-n * f + c * s) * sp, vz = (-c * f - n * s) * sp, p = this.pos; this.sx = (this.sx || 0) + (vx - (this.sx || 0)) * Math.min(1, dt * 11); this.sz = (this.sz || 0) + (vz - (this.sz || 0)) * Math.min(1, dt * 11); if (l < 0.01 && Math.hypot(this.sx, this.sz) < 0.05) this.sx = this.sz = 0;
      const R = 0.34, x0 = p.x, z0 = p.z; p.x += this.sx * dt; this.push(R); p.z += this.sz * dt; this.push(R); const d = Math.hypot(p.x - x0, p.z - z0); this.vel = d / Math.max(dt, 1e-4); this.walked = (this.walked || 0) + d; const st = run ? 1.55 : 1.15; if (this.walked > st) { this.walked = 0; if (this.on.foot) this.on.foot(run); } this.phase = (this.phase || 0) + d / st * Math.PI;
      const s0 = this.sites[this.stage]; let y = 0; if (s0.done && s0.pas.gap) { const u = s0.pas.gap - Math.abs(p.z - s0.z); y = s0.deck * clamp(u / 0.7 + 0.4, 0, 1); } this.py = (this.py || 0) + (y - (this.py || 0)) * Math.min(1, dt * 9);
    }
    push(R) { const p = this.pos; for (const s of this.solids) { if (s[4] !== this.stage && s[4] !== this.stage + 1) continue; const nx = clamp(p.x, s[0], s[1]), nz = clamp(p.z, s[2], s[3]), dx = p.x - nx, dz = p.z - nz, d = Math.hypot(dx, dz); if (d >= R) continue; if (d > 1e-5) { p.x = nx + dx / d * R; p.z = nz + dz / d * R; } else { const a = [p.x - s[0], s[1] - p.x, p.z - s[2], s[3] - p.z], i = a.indexOf(Math.min(...a)); if (i === 0) p.x = s[0] - R; else if (i === 1) p.x = s[1] + R; else if (i === 2) p.z = s[2] - R; else p.z = s[3] + R; } } p.x = clamp(p.x, -9.6, 9.6); }
    tick(now, dt) {
      if (!this.map || !this.seg) return; const live = !this.frozen && !this.dead; if (live) { this.t += dt; this.move(dt); this.still(dt); this.stray(); if (this.ink && this.ink.t < 1) { this.ink.t = Math.min(1, this.ink.t + dt / 1.8); this.ink.m.opacity = this.ink.t; } }
      const g = this.seg, a = rowOf(this.pos.z), q = colOf(this.pos.x);
      if (live) {
        const next = this.map.segs[this.stage + 1]; this.groups.forEach((G, i) => { G.visible = i === this.stage || (i === this.stage + 1 && this.sites[this.stage].done); });
        if (next && this.sites[this.stage].done && this.pos.z < cz(next.r0) + S / 2 - 0.75) { this.enter(this.stage + 1); if (this.on.stage) this.on.stage(this.stage); return; }
        for (const e of this.events) if (e.seg === this.stage && !this.fired.has(e) && e.cell[0] === a && e.cell[1] === q && this.t > 2) { this.fire(e); this.fired.add(e); }
        if (this.state === 'off' && !this.sites[this.stage].done && !this.peace && this.t > this.wake && this.been.size > 2) { if (this.spawn()) { if (this.on.wake && !this.told) { this.told = true; this.on.wake(); } } else this.wake = this.t + 1; }
        if (!this.sites[this.stage].done && !this.peace && !this.hid) { if (this.idle < 1) this.warned = false; if (this.idle > this.limit - 6 && !this.warned) { this.warned = true; if (this.on.idle) this.on.idle(false); } if (this.idle > this.limit && this.mo && (this.idle > this.limit + 4 || this.state === 'off' || !this.sees())) this.caught(true); }
        this.beast(dt); const f = this.focus(); if (this.on.near && f !== this.fo) { this.fo = f; this.on.near(f); } if (this.on.hud) this.on.hud(this);
      } else if (this.mo && this.mo.parent && this.dead) this.mo.userData.mx.update(dt);
      for (const i of this.items) if (i.hl && i.seg === this.stage && !i.gone) { i.hl.scale.setScalar(3 + 0.5 * Math.sin(now * 0.004)); i.nm.position.y = i.ny + 0.05 * Math.sin(now * 0.003); }
      /* 괴물이 가까우면 등불이 꺼질 듯 떨려요 */
      const d = this.mdist(), near = this.state !== 'off' ? clamp(1 - d / (this.state === 'chase' ? 16 : 11), 0, 1) : 0; let pw = 1 - 0.55 * near; if (near > 0.2 && Math.sin(now * 0.031) + Math.sin(now * 0.077) + Math.sin(now * 0.013) > 1.4 - near) pw *= 0.35; if (this.outage > this.t) pw = 0.02; if (Math.random() < 0.004) this.blip = now + 90; if (now < (this.blip || 0)) pw *= 0.5; this.power += (pw - this.power) * Math.min(1, dt * 14); uL.value = this.power;
      let tk = 1; if (near > 0.45 && Math.sin(now * 0.05) + Math.sin(now * 0.113) > 1.35) tk = 0.25; if (this.outage > this.t && this.outage - this.t > 3.6) tk = 0.05; this.torch.intensity = 2.6 * tk; this.near.intensity = 0.32 * tk; this.arm.visible = !this.hid && !this.dead;
      this.shot(now, dt);
    }
    shot(now, dt) {
      const c = this.cam, asp = this.v.w / this.v.h, fv = asp < 1 ? 80 : 66; if (c.aspect !== asp || c.fov !== fv) { c.aspect = asp; c.fov = fv; c.updateProjectionMatrix(); } const m = Math.min(1, this.vel / 3), ph = this.phase || 0, k = calm || this.o.soft ? 0.4 : 1, run = this.vel > 3.8 ? 1.6 : 1; let by = Math.sin(ph * 2) * 0.028 * m * k * run, bx = Math.cos(ph) * 0.018 * m * k * run, br = Math.sin(now * 0.0016) * 0.006; const sk = (this.shake = (this.shake || 0) * (1 - Math.min(1, dt * 7)));
      if (this.dead) {
        this.deadT += dt; const o = this.mo, t = this.deadT, C = this.cut, F = this.from, ez = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }, e = ez((t - C.turn * 0.7) / C.walk), u = ez(t / C.turn); let y = this.ba + Math.PI - F.yaw; y = Math.atan2(Math.sin(y), Math.cos(y)); this.yaw = F.yaw + y * u; if (e > 0.55 && !this.ate) { this.ate = true; W.mood(o, 'eat', 0.12, this.slow ? 0.7 : 1.1); }
        o.updateMatrixWorld(true); const h = o.userData.head.getWorldPosition(V3()), dd = F.d + (0.95 - F.d) * e, up = Math.atan2(h.y - this.pos.y, dd); this.pitch = F.pitch + (up * 0.8 - F.pitch) * u; o.position.x += this.pos.x + Math.sin(this.ba) * dd - h.x; o.position.z += this.pos.z + Math.cos(this.ba) * dd - h.z; o.position.y = Math.max(-1.2, o.position.y + (this.pos.y + 0.02 - h.y) * Math.min(1, dt * 14) * e); o.rotation.y = this.ba + Math.PI; if (!this.slow) { bx += Math.sin(now * 0.09) * 0.03 * e; by += Math.sin(now * 0.12) * 0.03 * e; } this.red.position.set(this.pos.x, 1.3, this.pos.z); this.red.intensity = (this.slow ? 0.7 : 1.4) * e;
      }
      else this.red.intensity = 0; const py = this.pos.y + (this.py || 0); c.position.set(this.pos.x + Math.cos(this.yaw) * bx + (Math.random() - 0.5) * sk, py + by + br + (Math.random() - 0.5) * sk, this.pos.z - Math.sin(this.yaw) * bx); c.rotation.set(this.pitch + br * 0.6, this.yaw, bx * 0.25, 'YXZ'); c.updateMatrixWorld();
      this.aim.slerp(c.quaternion, Math.min(1, dt * 9)); const off = V3(0.22, -0.18, -0.1).applyQuaternion(c.quaternion), dir = V3(0, -0.02, -1).applyQuaternion(this.aim); this.torch.position.copy(c.position).add(off); this.torch.target.position.copy(this.torch.position).addScaledVector(dir, 8); this.torch.target.updateMatrixWorld(); this.near.position.copy(c.position).addScaledVector(dir, 0.8);
      this.arm.position.set(0.21 * Math.min(1, asp) + bx * 0.35, -0.175 - Math.abs(by) * 0.4, -0.42); this.arm.quaternion.copy(c.quaternion).invert().multiply(this.aim).multiply(TILT); this.sky.position.copy(c.position); const D = this.dust; D.position.set(Math.round(c.position.x / 9) * 0 + c.position.x, 1.8, c.position.z); D.rotation.y = now * 0.00003; W.flow(now);
      const sm = this.v.r.shadowMap; sm.autoUpdate = !this.v.level; if (this.v.level) sm.needsUpdate = !!(this.odd = !this.odd); this.torch.castShadow = (this.v.level || 0) < 3; this.v.r.render(this.scene, c); if (this.dead) W.front(this.v.r, this.scene, c, this.mo);
    }
  }
  /* 종이와 빛무리, 핏자국 */
  const SH = {}, sheet = k => { if (SH[k]) return SH[k]; const c = document.createElement('canvas'), w = k === 'plan' ? 256 : 160, h = k === 'plan' ? 176 : 220; c.width = w; c.height = h; const g = c.getContext('2d'), r = rng(k.length * 97); g.fillStyle = k === 'plan' ? '#1f4f86' : k === 'leaf' ? '#c9d8c4' : '#cdbb92'; g.fillRect(0, 0, w, h);
    if (k === 'plan') { g.strokeStyle = 'rgba(200,225,255,.25)'; for (let i = 0; i < w; i += 16) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); } g.strokeStyle = '#e6f2ff'; g.lineWidth = 4; g.beginPath(); g.arc(w / 2, h * 0.72, 56, Math.PI, 0); g.moveTo(w / 2 + 78, h * 0.72); g.arc(w / 2, h * 0.72, 78, 0, Math.PI, true); g.moveTo(24, h * 0.72); g.lineTo(w - 24, h * 0.72); g.stroke(); } else { g.strokeStyle = k === 'leaf' ? '#2c4a3a' : '#3a2616'; g.lineWidth = 3; for (let y = 34; y < h - 24; y += 20) { g.beginPath(); g.moveTo(18, y); for (let x = 18; x < w - 18 - r() * 50; x += 9) g.lineTo(x, y + (r() - 0.5) * 7); g.stroke(); } }
    for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(40,25,10,${r() * 0.12})`; g.beginPath(); g.arc(r() * w, r() * h, r() * 22, 0, 7); g.fill(); } const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return (SH[k] = t); };
  const HL = {}, halo = col => { if (HL[col]) return HL[col]; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), q = g.createRadialGradient(32, 32, 1, 32, 32, 31); q.addColorStop(0, col + 'aa'); q.addColorStop(0.35, col + '44'); q.addColorStop(1, col + '00'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); return (HL[col] = new T.SpriteMaterial({ map: new T.CanvasTexture(c), blending: T.AdditiveBlending, transparent: true, depthWrite: false, fog: false, opacity: 0.7 })); };
  /* 물건 위에 뜨는 이름과 바닥에 번지는 빛 */
  const TG = {}, tag = (k, col) => TG[k] || (TG[k] = (() => { const c = document.createElement('canvas'); c.width = 384; c.height = 128; const g = c.getContext('2d'); g.font = '84px "Do Hyeon"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 14; g.lineJoin = 'round'; g.strokeStyle = 'rgba(0,0,0,.85)'; const t = { plan: '설계도', leaf: '안내지', note: '쪽지' }[k]; g.strokeText(t, 192, 66); g.fillStyle = col; g.fillText(t, 192, 66); return new T.SpriteMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false, fog: false }); })());
  const PO = {}, pool = col => PO[col] || (PO[col] = new T.MeshBasicMaterial({ map: halo(col).map, blending: T.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.55 }));
  const glow = (G, x, y, z, k) => { const o = new T.Sprite(halo(GLOW)); o.position.set(x, y, z); o.scale.setScalar(k); G.add(o); }, GLOW = '#ffcf8a';
  /* 피 그림 한 장: 벽 화살표 둘, 글씨 넷 */
  const A = (x, y, w, h) => [x / 1024, y / 1024, w / 1024, h / 1024], TL = { wall: [A(0, 0, 512, 384), A(512, 0, 512, 384)], note: A(0, 400, 256, 256), leaf: A(256, 400, 256, 256), plan: A(512, 400, 256, 256), exit: A(768, 400, 256, 256) };
  let BT = null; const BM = {}, blood = soft => {
    if (!BT) {
      const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d'), r = rng(4711), R = (a, b) => a + r() * (b - a); g.lineCap = g.lineJoin = 'round';
      /* 손가락으로 문지른 획 */
      const stroke = (x0, y0, x1, y1, w, al) => { const n = 26, L = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / L, uy = (y1 - y0) / L; if (al > 0.5) { g.strokeStyle = 'rgba(190,190,190,1)'; g.lineWidth = w * 0.86; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1 - ux * w * 0.3, y1 - uy * w * 0.3); g.stroke(); } for (let k = 0; k < n; k++) { const o = (k / (n - 1) - 0.5) * w, a = R(-0.03, 0.05) * L, b = R(-0.12, 0.05) * L, v = Math.floor(R(110, 255)); g.strokeStyle = `rgba(${v},${v},${v},${al * R(0.5, 1)})`; g.lineWidth = R(w * 0.06, w * 0.2); g.beginPath(); g.moveTo(x0 + ux * a - uy * o, y0 + uy * a + ux * o); g.quadraticCurveTo((x0 + x1) / 2 - uy * o + R(-5, 5), (y0 + y1) / 2 + ux * o + R(-5, 5), x1 + ux * b - uy * o, y1 + uy * b + ux * o); g.stroke(); } };
      const spat = (x, y, d, n, al) => { for (let k = 0; k < n; k++) { const a = r() * 6.28, q = Math.pow(r(), 1.6) * d, s = R(0.8, 5.5) * (1 - q / d * 0.6), v = Math.floor(R(170, 255)); g.fillStyle = `rgba(${v},${v},${v},${al})`; g.beginPath(); g.ellipse(x + Math.cos(a) * q, y + Math.sin(a) * q, s * R(1, 1.8), s, a, 0, 6.29); g.fill(); } };
      const drip = (x, y, l, w) => { const v = Math.floor(R(180, 245)), q = g.createLinearGradient(0, y, 0, y + l); q.addColorStop(0, `rgba(${v},${v},${v},.95)`); q.addColorStop(1, `rgba(${v},${v},${v},.8)`); g.strokeStyle = g.fillStyle = q; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(x + R(-1.5, 1.5), y + l); g.stroke(); g.beginPath(); g.ellipse(x, y + l, w * 0.8, w * 1.25, 0, 0, 6.29); g.fill(); };
      const box = (x, y, w, h, f) => { g.save(); g.beginPath(); g.rect(x + 3, y + 3, w - 6, h - 6); g.clip(); g.translate(x, y); f(); g.restore(); };
      [0, 512].forEach(x => box(x, 0, 512, 384, () => { stroke(36, 130, 462, 122 + R(-10, 10), 46, 0.95); stroke(334, 28, 476, 120, 42, 0.95); stroke(334, 220, 476, 124, 42, 0.95); spat(300, 130, 190, 90, 0.9); for (let k = 0; k < 11; k++) drip(R(50, 440), 142, Math.pow(r(), 1.7) * 190 + 18, R(4, 9)); drip(350, 214, R(60, 130), 9); drip(472, 128, R(90, 190), 8); }));
      [['쪽지', 0], ['안내지', 256], ['설계도', 512], ['출구', 768]].forEach(([t, x]) => box(x, 400, 256, 256, () => { g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `${t.length > 2 ? 118 : 150}px "East Sea Dokdo","Do Hyeon",sans-serif`; g.lineWidth = 5; for (let k = 0; k < 3; k++) { g.fillStyle = g.strokeStyle = `rgba(240,240,240,.7)`; g.fillText(t, 128 + R(-2, 2), 118 + R(-2, 2)); g.strokeText(t, 128, 118); } spat(128, 120, 120, 34, 0.85); for (let k = 0; k < 5; k++) drip(R(50, 206), 150, R(14, 78), R(3, 6)); }));
      BT = new T.CanvasTexture(c); BT.anisotropy = 4;
    }
    const k = soft ? 1 : 0; return BM[k] || (BM[k] = new T.MeshPhongMaterial({ map: BT, color: lin(soft ? '#b9b4a6' : '#7a0805'), specular: 0x000000, emissive: lin(soft ? '#8f8c82' : '#a00a05'), emissiveMap: BT, emissiveIntensity: soft ? 0.12 : 0.3, transparent: true, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
  };

  /* 쌓기 화면의 어두운 방. 같은 벽과 바닥으로 지어, 막힌 길 앞에 서 있는 느낌을 이어 가요 */
  const rooms = {};
  Walk.room = (name, wet) => rooms[name + wet] || (rooms[name + wet] = (async () => {
    const th = THEME[name], [ma, mf, mc] = await Promise.all([surf(th.wall[0], 0.42, th.tint), surf(th.floor, 0.12, th.tint), th.ceil ? surf(th.ceil, 0.6, th.tint) : null]), G = new T.Group(), y0 = wet ? -1.1 : 0, X = 16, Zb = -15, Zf = 13, H = th.ceil ? 9.5 : name === 'han' ? 4.4 : 6, L = [], c = lin(th.lamp), o3 = [0, 0, 0];
    const lamp = (x, y, z, k, R) => L.push([x, y, z, k, R]); lamp(-8.4, 3.3, -8.5, 1.5, 13); lamp(9.4, 3.3, -9.5, 1.3, 12); lamp(-15, 3, 2, 1.0, 10); lamp(15, 3, 1, 1.0, 10);
    const lit = (x, y, z, nx, ny, nz) => { let v = 0; for (const l of L) { const dx = l[0] - x, dy = l[1] - y, dz = l[2] - z, d = Math.hypot(dx, dy, dz); if (d > l[4]) continue; v += l[3] * Math.pow(1 - d / l[4], 2) * (Math.max(0, (nx * dx + ny * dy + nz * dz) / (d + 0.01)) * 0.85 + 0.15) / (0.35 + d * 0.2); } o3[0] = c.r * v; o3[1] = c.g * v; o3[2] = c.b * v; return o3; };
    const wa = new Geo(lit), fl = new Geo(lit), ce = new Geo(lit), pr = new Geo(lit), gw = new Geo(() => [0, 0, 0]), r = rng(77), no = () => {}, ao = (s, t) => 0.5 + 0.5 * clamp(t * 6, 0, 1), W2 = 2.2, h = H - y0;
    const wall = (x0, z0, x1, z1, nx, nz) => { const l = Math.hypot(x1 - x0, z1 - z0); wa.pane([x0, y0, z0], [x1 - x0, 0, z1 - z0], [0, h, 0], [nx, 0, nz], Math.round(l), Math.round(h), (s, t) => [s * l / 4, t * h / 4], ao); };
    wall(-X, Zb, -W2, Zb, 0, 1); wall(W2, Zb, X, Zb, 0, 1); wall(-X, Zf, -X, Zb, 1, 0); wall(X, Zb, X, Zf, -1, 0); wall(-W2, Zb - 9, -W2, Zb, 1, 0); wall(W2, Zb, W2, Zb - 9, -1, 0); wall(-W2, Zb - 9, W2, Zb - 9, 0, 1); if (H > 4.6) wa.pane([-W2, 4.4, Zb], [2 * W2, 0, 0], [0, H - 4.4, 0], [0, 0, 1], 4, 3, (s, t) => [s, t], () => 0.7);
    if (!wet) fl.pane([-X, 0, 45], [2 * X, 0, 0], [0, 0, Zf - 45], [0, 1, 0], 16, 16, (s, t) => [s * 8, -8 + t * 8]); if (!wet) fl.pane([-X, 0, Zf], [2 * X, 0, 0], [0, 0, Zb - 9 - Zf], [0, 1, 0], 32, 37, (s, t) => [s * 8, t * 9.25], (s, t) => { const x = Math.abs(-X + 2 * X * s), z = Zf + (Zb - 9 - Zf) * t; return 0.5 + 0.5 * clamp(Math.min(X - x, z < Zb ? W2 - x : 9) / 1.4, 0, 1); });
    if (th.ceil) ce.pane([-X, H, Zf], [2 * X, 0, 0], [0, 0, Zb - Zf], [0, -1, 0], 32, 28, (s, t) => [s * 8, t * 7], () => 0.8);
    const col = { lab: '#6f706a', old: '#4f4334', stone: '#6d675a', holy: '#8d887c', han: '#6d2518', river: '#5a4a3c' }[name], post = (x, z, k) => { if (name === 'han' || name === 'holy') { pr.cyl(x, y0 + h / 2, z, 0.34 * k, h, col, 1, 0, 0, 14); pr.box(x, y0 + 0.2, z, 1.0 * k, 0.4, 1.0 * k, '#7d786e'); if (name === 'holy') pr.box(x, H - 0.3, z, 1.0, 0.6, 1.0, '#7f7a70'); } else pr.box(x, y0 + h / 2, z, 0.6 * k, h, 0.6 * k, col); };
    [-X + 0.3, -11, -6.6, -W2 - 0.3, W2 + 0.3, 6.6, 11, X - 0.3].forEach(x => post(x, Zb + 0.3, 1)); [-9, -3, 3, 9].forEach(z => { post(-X + 0.3, z, 1); post(X - 0.3, z, 1); }); pr.box(0, 4.4, Zb + 0.25, 5.2, 0.4, 0.7, col);
    if (!th.ceil) { if (name === 'han') { pr.box(0, H + 0.1, Zb, 33, 0.2, 1.3, '#2a3036'); pr.box(0, H + 0.34, Zb, 33, 0.34, 0.8, '#39424a'); for (let x = -16; x <= 16; x += 0.5) pr.cyl(x, H + 0.28, Zb + 0.45, 0.09, 1.0, '#434d55', 1, 1.25, 0, 6); [-X, X].forEach(x => { pr.box(x, H + 0.1, -1, 1.3, 0.2, 29, '#2a3036'); pr.box(x, H + 0.34, -1, 0.8, 0.34, 29, '#39424a'); }); } else { pr.box(0, H + 0.08, Zb, 33, 0.2, 0.6, '#4c4a46'); [-X, X].forEach(x => pr.box(x, H + 0.08, -1, 0.6, 0.2, 29, '#4c4a46')); } }
    const tone = { lab: ['#77786f', '#5f605a', '#8a8b83'], old: ['#5e5141', '#4b4033', '#75654f'], stone: ['#857d6c', '#6a6457', '#9a917d'], holy: ['#7f7c74', '#646159', '#95928a'], han: ['#6d5a48', '#4c3a2e', '#3c454d'], river: ['#5d6265', '#474c50', '#70665a'] }[name];
    const pile = (x, z, R, n) => { for (let i = 0; i < n; i++) { const a = r() * 6.3, d = Math.sqrt(r()) * R, q = 1 - d / R; pr.rock(x + Math.cos(a) * d, y0 + q * R * 0.42 * r() + 0.15, z + Math.sin(a) * d * 0.8, 0.35 + r() * 0.5, tone[Math.floor(r() * 3)], i, 0.75); } for (let i = 0; i < 3; i++) pr.box(x + (r() - 0.5) * R, y0 + R * 0.4, z + (r() - 0.5) * R * 0.6, 0.3, 0.3, 2.6 + r() * 1.6, tone[2], r() * 3, 0.45 + r() * 0.6, r()); };
    pile(-13, -10.5, 3.0, 26); pile(12.6, -11.5, 3.2, 26); pile(14.2, 5.5, 2.4, 16); pile(-14.4, 6.5, 2.2, 14); [[-8.4, -8.5], [9.4, -9.5]].forEach(([x, z]) => { pr.cyl(x, y0 + (3.1 - y0) / 2, z, 0.05, 3.1 - y0, '#d49a22', 1, 0, 0, 8); [0, 2.1, 4.2].forEach(a => pr.cyl(x + Math.cos(a) * 0.32, y0 + 0.3, z + Math.sin(a) * 0.32, 0.03, 0.9, '#d49a22', 1, Math.sin(a) * 0.8, -Math.cos(a) * 0.8, 6)); pr.box(x, 3.2, z - 0.05, 0.8, 0.52, 0.2, '#2b2f31'); gw.box(x, 3.2, z + 0.07, 0.66, 0.4, 0.06, '#fff2cf'); });
    if (!wet) { const kit = kits(name, pr, gw, r, no); [[-10.6, -13.6, 0], [-4.4, -13.8, 0], [4.7, -13.8, 0], [8.7, -13.7, 0], [-14.8, -5.6, 1.57], [14.8, -5, -1.57], [-14.7, 0.4, 1.57], [14.6, -1, -1.57]].forEach(([x, z, y], i) => kit[i % kit.length](x, z, y, y ? [Math.sign(x), 0] : [0, -1])); }
    const pm = patch(new T.MeshStandardMaterial({ vertexColors: true, map: grime(), roughness: 0.8 }), 0.5), gm = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false, fog: false }); [[wa, ma], [fl, mf], [ce, mc], [pr, pm], [gw, gm]].forEach(([q, m]) => { if (q.p.length) { const o = q.mesh(m); if (q === gw) o.castShadow = false; G.add(o); } }); [[-8.4, -8.4], [9.4, -9.4]].forEach(([x, z]) => glow(G, x, 3.2, z, 5.5)); G.userData.th = th; return G;
  })().catch(() => { delete rooms[name + wet]; return null; })); Walk.theme = n => THEME[n]; Walk.power = uL;
  Walk.warm = n => { const t = THEME[n]; if (t) [...new Set([...t.wall, t.floor, t.ceil].filter(Boolean))].forEach(k => { tex(k, true); tex(k + '_n'); }); }; Walk.PASS = PASS; window.Walk = Walk;
})();
