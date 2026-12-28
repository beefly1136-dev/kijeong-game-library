/* 큐브 세기: 바닥부터 빈틈없이 쌓은 큐브 더미를 만들고, 돌려 가며 그린다. h[y][x]는 그 칸에 쌓인 높이다. */
(function (root, make) { if (typeof module === 'object' && module.exports) module.exports = make(); else root.Cubes = make(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const count = h => h.reduce((s, r) => s + r.reduce((a, b) => a + b, 0), 0);
  function gen(n, rnd) {
    const I = k => Math.floor(rnd() * k), lim = { 5: [28, 62], 7: [80, 150], 10: [200, 380] }[n] || [n * n * .9, n * n * n * .45];
    for (let t = 0; ; t++) {
      const h = Array.from({ length: n }, () => Array(n).fill(0)), box = (x, y, w, d, z) => { for (let j = y; j < Math.min(n, y + d); j++) for (let i = x; i < Math.min(n, x + w); i++) h[j][i] = Math.max(h[j][i], z); };
      box(I(2), I(2), n - I(2), n - I(2), 1 + I(2)); const k = 3 + I(3); for (let q = 0; q < k; q++) box(I(n - 1), I(n - 1), 1 + I(Math.ceil(n * .6)), 1 + I(Math.ceil(n * .6)), 2 + I(n - 1));
      for (let q = 0; q < n; q++) { const x = I(n), y = I(n); if (h[y][x] > 1) h[y][x] = Math.max(1, h[y][x] - 1 - I(3)); else if (rnd() < .5) h[y][x] = Math.min(n, h[y][x] + 1 + I(3)); }
      const c = count(h); if ((c >= lim[0] && c <= lim[1]) || t > 400) return { n, h, count: c };
    }
  }
  /* 각도 a(라디안)에서 본 모습. cut이 있으면 그 높이까지만 그린다(정답 설명용). 앞면이 모두 정확한 큐브 크기로 나뉘어 보인다. */
  function paint(g, W, H, q, a, cut, dim) {
    const n = q.n, s = Math.min(W / (n * 1.5), H / (n * 1.62)), ca = Math.cos(a), sa = Math.sin(a), T = .5, U = .86, cx = W / 2, top = Math.max(...q.h.map(r => Math.max(...r))), cy = H / 2 + top * U * s * .5; g.clearRect(0, 0, W, H);
    const px = (x, y, z) => { const X = x - n / 2, Y = y - n / 2; return [cx + (X * ca - Y * sa) * s, cy + (X * sa + Y * ca) * s * T - z * U * s]; };
    const at = (x, y) => x < 0 || y < 0 || x >= n || y >= n ? 0 : Math.min(q.h[y][x], cut == null ? 99 : cut), cells = []; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (at(x, y)) cells.push([x, y, (x + .5 - n / 2) * sa + (y + .5 - n / 2) * ca]); cells.sort((p, r) => p[2] - r[2]);
    /* 금 큐브: 면마다 빛이 흐르고, 모서리를 깎은 자리에 밝은 선이 남는다 */
    const face = (p, c) => { const G = g.createLinearGradient(p[3][0], p[3][1], p[1][0], p[1][1]); G.addColorStop(0, c[0]); G.addColorStop(.55, c[1]); G.addColorStop(1, c[2]); g.beginPath(); p.forEach((v, i) => i ? g.lineTo(v[0], v[1]) : g.moveTo(v[0], v[1])); g.closePath(); g.fillStyle = G; g.fill(); g.stroke(); const mx = (p[0][0] + p[2][0]) / 2, my = (p[0][1] + p[2][1]) / 2, k = v => [v[0] + (mx - v[0]) * .1, v[1] + (my - v[1]) * .1], a = k(p[2]), b = k(p[3]), d = k(p[0]); g.save(); g.strokeStyle = c[3]; g.lineWidth = Math.max(1, s * .028); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(d[0], d[1]); g.stroke(); g.restore(); }, sx = sa > 0 ? 1 : 0, sy = ca > 0 ? 1 : 0;
    const L = [.62, .2, -.76], tone = (nx, ny) => { const v = Math.max(0, (nx * ca - ny * sa) * L[0] + (nx * sa + ny * ca) * -L[2] * .5); const f = (m, o) => `rgb(${Math.round((64 + 168 * v) * m + o)},${Math.round((36 + 128 * v) * m + o)},${Math.round((9 + 52 * v) * m + o)})`; return [f(1.15, 14), f(.92, 0), f(.7, 0), `rgba(255,232,170,${(.22 + .4 * v).toFixed(2)})`]; };
    g.lineWidth = Math.max(1, s * .045); g.lineJoin = 'round'; g.strokeStyle = '#1C0F02';
    g.save(); g.globalAlpha = .5; g.beginPath(); [[-.4, -.4], [n + .4, -.4], [n + .4, n + .4], [-.4, n + .4]].forEach((p, i) => { const v = px(p[0], p[1], 0); i ? g.lineTo(v[0], v[1]) : g.moveTo(v[0], v[1]); }); g.closePath(); g.fillStyle = '#120A03'; g.fill(); g.restore();
    const cX = tone(sx ? 1 : -1, 0), cY = tone(0, sy ? 1 : -1);
    for (const [x, y] of cells) {
      const h = at(x, y), ax = x + sx, ay = y + sy, nx = at(x + (sx ? 1 : -1), y), ny = at(x, y + (sy ? 1 : -1));
      for (let z = nx; z < h; z++) face([px(ax, y, z), px(ax, y + 1, z), px(ax, y + 1, z + 1), px(ax, y, z + 1)], cX);
      for (let z = ny; z < h; z++) face([px(x, ay, z), px(x + 1, ay, z), px(x + 1, ay, z + 1), px(x, ay, z + 1)], cY);
      face([px(x, y, h), px(x + 1, y, h), px(x + 1, y + 1, h), px(x, y + 1, h)], dim && cut === h ? ['#FFFFFF', '#FFF3D2', '#F2D9A0', '#fff'] : ['#FFEDB8', '#EBC468', '#C99639', 'rgba(255,248,220,.85)']);
    }
  }
  return { gen, count, paint };
});
