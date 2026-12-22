'use strict';
// =====================================================================
//  강호유랑 — vfxart: 붓으로 그리는 큰 그림들 (호랑이 얼굴 · 내리누르는 손)
//  획을 코드로 그려 한 번 구워 두고, 이펙트 셰이더(vfx.js 의 tiger · palm 조각)가 먹빛을 입혀 쓴다.
//  손은 handart.js 의 획 데이터를, 호랑이는 아래 붓질 목록을 따라 그린다.
// =====================================================================
(function (G) {
  const V = G.vfx, H = () => G.HANDART;
  const NEED = { peng: ['tiger'], shaolin: ['palm'], gwisu: ['palmc'], heukmak: ['palmc'] }; // 이 문파가 나오는 판에서만 만든다
  const RECT = { palm: [0, 0, 1275, 720], palmc: [125, -80, 1055, 750] }; // 손 그림에서 쓰는 부분
  // 손톱: [끝, 방향, 길이, 굵기]
  const CLAW = [[222, 338, -0.85, -0.52, 92, 25], [434, 104, -0.16, -0.99, 104, 30], [619, 40, 0.10, -0.99, 108, 31], [822, 77, 0.44, -0.90, 104, 30], [1066, 420, 0.93, -0.36, 100, 32]];

  // ------------------------------------------------------------- 호랑이 붓질
  //  두 눈 사이가 (0,0), 볼까지가 ±0.95. 오른쪽만 적고 왼쪽은 손맛을 달리해 뒤집어 그린다: [굵기, x,y, x,y, …]
  const FACE = [[0, -0.95], [0.24, -0.945], [0.48, -0.88], [0.68, -0.70], [0.82, -0.44], [0.91, -0.14], [0.97, 0.16], [0.95, 0.40], [0.80, 0.64], [0.61, 0.83], [0.41, 0.99], [0.20, 1.10], [0, 1.13]];
  const MID = [[0.062, 0.0, -0.86, 0.012, -0.72, -0.006, -0.60], [0.034, 0.006, -0.58, -0.010, -0.42, 0.006, -0.22], [0.018, -0.004, -0.20, 0.010, -0.10, 0.0, 0.02]];
  const STR = [
    // 정수리를 덮는 획
    [0.030, 0.0, -0.985, 0.24, -0.972, 0.47, -0.885], [0.052, 0.05, -0.895, 0.22, -0.895, 0.41, -0.815, 0.49, -0.755],
    // 이마 가운데에서 겹겹이 벌어지는 줄
    [0.078, 0.012, -0.775, 0.15, -0.765, 0.30, -0.685, 0.405, -0.545], [0.066, 0.040, -0.655, 0.115, -0.555, 0.235, -0.575, 0.345, -0.455], [0.058, 0.035, -0.500, 0.120, -0.415, 0.235, -0.440, 0.325, -0.330], [0.040, 0.028, -0.400, 0.075, -0.290, 0.100, -0.130],
    // 눈썹 사이로 흘러내리는 줄
    [0.040, 0.150, -0.420, 0.172, -0.280, 0.120, -0.080], [0.040, 0.300, -0.400, 0.290, -0.270, 0.205, -0.140],
    // 눈꼬리 위 · 관자놀이
    [0.056, 0.440, -0.600, 0.478, -0.430, 0.430, -0.300, 0.310, -0.215], [0.082, 0.480, -0.700, 0.575, -0.520, 0.622, -0.320, 0.612, -0.120],
    // 얼굴을 감싸는 긴 획
    [0.080, 0.520, -0.790, 0.670, -0.590, 0.785, -0.330, 0.850, -0.040, 0.845, 0.230, 0.770, 0.480, 0.640, 0.660], [0.074, 0.720, -0.190, 0.752, 0.020, 0.728, 0.220, 0.655, 0.375],
    // 볼: 눈 밑으로 감겨드는 줄
    [0.058, 0.640, 0.020, 0.610, 0.135, 0.505, 0.185, 0.400, 0.165], [0.054, 0.655, 0.190, 0.585, 0.290, 0.480, 0.310, 0.395, 0.270], [0.064, 0.645, 0.395, 0.565, 0.455, 0.470, 0.440, 0.405, 0.375],
    // 눈물샘에서 볼로 흐르는 획
    [0.052, 0.295, 0.075, 0.318, 0.230, 0.385, 0.400, 0.470, 0.575],
    // 아래 볼
    [0.054, 0.725, 0.505, 0.615, 0.585, 0.480, 0.625], [0.060, 0.660, 0.660, 0.500, 0.710, 0.350, 0.755, 0.265, 0.800], [0.056, 0.560, 0.800, 0.420, 0.885, 0.235, 0.935], [0.030, 0.355, 0.500, 0.395, 0.590, 0.365, 0.665],
    // 찌푸린 미간 · 콧등 주름
    [0.070, 0.165, 0.060, 0.215, -0.060, 0.330, -0.165, 0.500, -0.245], [0.034, 0.085, 0.030, 0.120, -0.070, 0.195, -0.150], [0.026, 0.060, 0.165, 0.130, 0.120, 0.215, 0.135], [0.024, 0.055, 0.255, 0.130, 0.215, 0.225, 0.245], [0.020, 0.060, 0.345, 0.125, 0.315, 0.205, 0.350],
    // 굵은 획 사이를 잇는 가는 붓선
    [0.022, 0.10, -0.700, 0.21, -0.690, 0.33, -0.600, 0.385, -0.480], [0.020, 0.14, -0.480, 0.26, -0.505, 0.375, -0.385], [0.018, 0.205, -0.405, 0.215, -0.290, 0.190, -0.180], [0.020, 0.52, -0.600, 0.555, -0.440, 0.540, -0.270], [0.018, 0.350, -0.300, 0.330, -0.220, 0.275, -0.140],
    [0.022, 0.690, -0.330, 0.722, -0.180, 0.690, -0.020], [0.020, 0.560, 0.090, 0.500, 0.128, 0.430, 0.128], [0.020, 0.640, 0.300, 0.550, 0.375, 0.440, 0.350], [0.020, 0.345, 0.230, 0.415, 0.390, 0.520, 0.530], [0.018, 0.330, 0.330, 0.385, 0.470, 0.455, 0.600], [0.020, 0.800, 0.330, 0.745, 0.470, 0.640, 0.560], [0.018, 0.620, 0.750, 0.480, 0.790, 0.340, 0.835],
  ];
  const LINE = [[0.034, 0.262, 0.500, 0.268, 0.640, 0.222, 0.770], [0.042, 0.222, 0.762, 0.170, 0.838, 0.082, 0.868, 0.0, 0.935], [0.044, 0.0, 1.005, 0.105, 0.998, 0.200, 1.030, 0.285, 1.060]];
  const EYE = { x: 0.395, y: 0.012, w: 0.150, h: 0.064, tilt: -0.42 };

  const A = G.vfxart = {
    tx: {}, job: {}, has: (k) => k === 'tiger' || k === 'palm' || k === 'palmc',
    put(k, src) { // 그림 하나를 이펙트 셰이더가 읽을 텍스처로 올린다
      const gl = V.gl, t = gl.createTexture(); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.activeTexture(gl.TEXTURE0); this.tx[k] = t;
    },
    // ----------------------------------------------------------- 손
    path(b64) { // 획 데이터 → 윤곽선. 점은 0.5픽셀 단위 차이값으로 적혀 있다
      const s = atob(b64), p = new Path2D(); let i = 0; const v = () => { let r = 0, sh = 0, b; do { b = s.charCodeAt(i++); r |= (b & 127) << sh; sh += 7; } while (b > 127); return (r >>> 1) ^ -(r & 1); };
      while (i < s.length) { const n = v(); let x = 0, y = 0; for (let k = 0; k < n; k++) { x += v(); y += v(); if (k) p.lineTo(x / 2, y / 2); else p.moveTo(x / 2, y / 2); } p.closePath(); }
      return p;
    },
    *palm() { yield* this.hand('palm'); }, *palmc() { yield* this.hand('palmc'); },
    *hand(key) {
      const D = H(), [rx, ry, rw, rh] = RECT[key], k = V.soft ? 0.62 : 1.2, c = G.makeCanvas(rw * k, rh * k), x = c.getContext('2d'), L = D.L, n = L.length; x.scale(k, k); x.translate(-rx, -ry);
      const lay = function* (list, col) { let last = 0; for (let i = 0; i < list.length; i++) { const d = i + 1 < n ? (L[i] + L[i + 1]) / 2 : 0.96, a = (d - last) / (1 - last); last = d; x.fillStyle = `rgba(${col},${a})`; x.fill(A.path(list[i]), 'evenodd'); yield; } };
      x.fillStyle = 'rgb(250,250,250)'; x.fill(this.path(D.hand), 'evenodd'); yield;
      yield* lay(D.ink, '6,6,6');
      if (key === 'palmc') for (const [X, Y, dx, dy, len, w] of CLAW) { // 손끝에서 휘어 나온 손톱
        const nx = -dy, ny = dx, bx = X - dx * 26, by = Y - dy * 26, tx = X + dx * len + nx * len * 0.16, ty = Y + dy * len + ny * len * 0.16;
        x.fillStyle = 'rgb(16,16,16)'; x.beginPath(); x.moveTo(bx + nx * w, by + ny * w); x.quadraticCurveTo(X + dx * len * 0.5 + nx * w * 1.15, Y + dy * len * 0.5 + ny * w * 1.15, tx, ty); x.quadraticCurveTo(X + dx * len * 0.45 - nx * w * 0.45, Y + dy * len * 0.45 - ny * w * 0.45, bx - nx * w, by - ny * w); x.quadraticCurveTo(X + dx * 6, Y + dy * 6, bx + nx * w, by + ny * w); x.fill();
        x.lineCap = 'round'; for (let i = 0; i < 6; i++) { const f = -0.55 + i * 0.2; x.strokeStyle = `rgba(190,190,190,${0.16 + (i % 3) * 0.14})`; x.lineWidth = 1 + (i % 2) * 1.2; x.beginPath(); x.moveTo(X + nx * w * f, Y + ny * w * f); x.quadraticCurveTo(X + dx * len * 0.4 + nx * w * (f * 0.8 + 0.2), Y + dy * len * 0.4 + ny * w * (f * 0.8 + 0.2), X + dx * len * (0.6 + (i % 3) * 0.1) + nx * w * (0.2 + f * 0.3), Y + dy * len * (0.6 + (i % 3) * 0.1) + ny * w * (0.2 + f * 0.3)); x.stroke(); }
      }
      if (key === 'palm') { yield* lay(D.cl, '6,6,6'); D.red.forEach((q, i) => { x.fillStyle = ['rgba(200,30,30,0.6)', 'rgba(215,16,16,0.75)', 'rgba(230,0,0,0.9)'][i]; x.fill(this.path(q), 'evenodd'); }); }
      yield; this.put(key, c);
    },
    // ----------------------------------------------------------- 호랑이: 정면을 노려보는 얼굴
    *tiger() {
      const w = V.soft ? 520 : 940, U = w / 2.56, cx = w / 2, cy = w * 0.482, c = G.makeCanvas(w, w), x = c.getContext('2d', { willReadFrequently: true });
      let s = 23; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }, rr = (a, b) => a + (b - a) * rnd();
      const NT = V.nt.out, NS = V.nt.S, nz = (X, Y, ch) => { X = ((X % NS) + NS) % NS; Y = ((Y % NS) + NS) % NS; const a = X | 0, b = Y | 0, f = X - a, g = Y - b, a1 = (a + 1) % NS, b1 = (b + 1) % NS, q = (i, j) => NT[(j * NS + i) * 4 + ch]; return ((q(a, b) * (1 - f) + q(a1, b) * f) * (1 - g) + (q(a, b1) * (1 - f) + q(a1, b1) * f) * g) / 255; };
      const P = (X, Y) => [cx + X * U, cy + Y * U];
      // 점들을 지나는 매끄러운 선
      const curve = (p, st = 14, kq = 0) => { const o = [], q = [p[0], ...p, p[p.length - 1]]; for (let i = 1; i < q.length - 2; i++) for (let k = 0; k < st; k++) { const t = k / st, t2 = t * t, t3 = t2 * t, f = (j) => 0.5 * (2 * q[i][j] + (q[i + 1][j] - q[i - 1][j]) * t + (2 * q[i - 1][j] - 5 * q[i][j] + 4 * q[i + 1][j] - q[i + 2][j]) * t2 + (3 * q[i][j] - q[i - 1][j] - 3 * q[i + 1][j] + q[i + 2][j]) * t3); const kk = kq, l = (j) => q[i][j] + (q[i + 1][j] - q[i][j]) * t; o.push([f(0) * (1 - kk) + l(0) * kk, f(1) * (1 - kk) + l(1) * kk]); } o.push(p[p.length - 1]); return o; };
      // 붓 한 획: 눌러 시작해 뾰족하게 빼고, 가장자리가 종이결에 뜯기고, 끝에 마른 붓 자국이 남는다
      const brush = (pts, wd, o = {}) => {
        const q = curve(pts, 14, o.wet ? 0 : 0.22), n = q.length, L = [], R = [], ph = rnd() * 60, pk = o.pk ?? rr(0.26, 0.42), W = wd * U * 0.50; let len = 0;
        for (let i = 0; i < n; i++) { const f = i / (n - 1), a = q[Math.max(0, i - 1)], b = q[Math.min(n - 1, i + 1)], m = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / m, ny = (b[0] - a[0]) / m; if (i) len += Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]);
          const pr = (f < pk ? Math.pow(f / pk, 0.95) * (1.9 - 0.9 * f / pk) / 1.0 : Math.pow(1 - (f - pk) / (1 - pk), 1.12) * (1 + 0.35 * (f - pk) / (1 - pk))) * (o.wet ? 1 : 0.62 + 0.80 * nz(len * 0.13 / (U / 400) + ph, 44, 1)), g = W * pr, ed = (r) => ((nz(len * 0.30 / (U / 400) + ph, r, 0) - 0.5) * 0.30 + (nz(len * 1.1 / (U / 400) + ph, r + 6, 3) - 0.5) * 0.08) * W, e1 = ed(3), e2 = ed(90);
          L.push([q[i][0] + nx * (g + e1 * pr), q[i][1] + ny * (g + e1 * pr)]); R.push([q[i][0] - nx * (g + e2 * pr), q[i][1] - ny * (g + e2 * pr)]); }
        x.fillStyle = `rgba(${o.ink || '7,7,7'},${o.a ?? 0.97})`; x.beginPath(); x.moveTo(L[0][0], L[0][1]); for (const p of L) x.lineTo(p[0], p[1]); for (let i = n - 1; i >= 0; i--) x.lineTo(R[i][0], R[i][1]); x.fill();
        if (!o.wet && wd > 0.03) for (let t = 0; t < 2; t++) { // 갈라져 삐치는 끝
          const z = rnd() < 0.5 ? 1 : -1, i0 = (n - 1) * rr(0.45, 0.72) | 0, i1 = Math.min(n - 1, i0 + n * 0.12 | 0), a = z > 0 ? L[i0] : R[i0], b = z > 0 ? L[i1] : R[i1], dx = b[0] - a[0], dy = b[1] - a[1], m = Math.hypot(dx, dy) || 1, l = W * rr(1.6, 3.0), nx = -dy / m * z, ny = dx / m * z, h = W * rr(0.20, 0.34);
          x.beginPath(); x.moveTo(a[0] - nx * h, a[1] - ny * h); x.lineTo(a[0] + dx / m * l + nx * l * 0.24, a[1] + dy / m * l + ny * l * 0.24); x.lineTo(a[0] + dx / m * l * 0.42 - nx * h, a[1] + dy / m * l * 0.42 - ny * h); x.fill(); }
        if (!o.wet) { x.lineCap = 'round'; for (let t = 0; t < wd * 60; t++) { const z = rr(-0.06, 1.06), f0 = rr(0.6, 0.9) * (n - 1) | 0, f1 = Math.min(n - 1, f0 + rr(0.1, 0.4) * n | 0), out = z < 0 || z > 1; x.strokeStyle = out ? 'rgba(7,7,7,0.75)' : `rgba(90,90,90,${rr(0.15, 0.5)})`; x.lineWidth = rr(0.5, 1.5) * U / 400; x.beginPath(); for (let i = f0; i <= f1; i++) { const X = L[i][0] * z + R[i][0] * (1 - z), Y = L[i][1] * z + R[i][1] * (1 - z); if (i === f0) x.moveTo(X, Y); else x.lineTo(X, Y); } x.stroke(); } }
      };
      const both = (st, fn) => { for (const sg of [1, -1]) { const p = []; const jx = rr(-0.012, 0.012), jy = rr(-0.014, 0.014); for (let i = 1; i < st.length; i += 2) p.push(P(sg * (st[i] + (Math.abs(st[i]) < 0.01 ? 0 : jx + rr(-0.008, 0.008))), st[i + 1] + jy + rr(-0.008, 0.008))); fn(p, st[0] * rr(0.88, 1.12), sg); } };
      // 1) 귀 (얼굴 뒤)
      for (const sg of [1, -1]) {
        const E = [[0.45, -0.86], [0.56, -1.01], [0.72, -1.125], [0.875, -1.150], [0.935, -1.02], [0.925, -0.86], [0.83, -0.72], [0.70, -0.66]].map(([a, b]) => P(sg * a, b)), q = curve(E); x.fillStyle = 'rgb(9,9,9)'; x.beginPath(); q.forEach((p, i) => { const j = (nz(i * 1.7, 20 + sg * 9, 3) - 0.5) * 0.022 * U; if (i) x.lineTo(p[0] + j, p[1] + j); else x.moveTo(p[0], p[1]); }); x.fill();
        const [ex, ey] = P(sg * 0.745, -0.885); x.save(); x.translate(ex, ey); x.rotate(sg * 0.62); x.scale(0.125 * U, 0.170 * U); const g = x.createRadialGradient(0, 0.35, 0, 0, 0, 1); g.addColorStop(0, 'rgba(205,205,205,1)'); g.addColorStop(0.6, 'rgba(128,128,128,0.95)'); g.addColorStop(0.88, 'rgba(70,70,70,0.7)'); g.addColorStop(1, 'rgba(12,12,12,0)'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 1, 0, 7); x.fill(); x.restore();
        for (let i = 0; i < 9; i++) { const a = -0.5 + i / 8; brush([P(sg * (0.67 + a * 0.05), -0.76), P(sg * (0.70 + a * 0.10), -0.85), P(sg * (0.735 + a * 0.17), -0.93 - rnd() * 0.05)], 0.011, { ink: i % 3 ? '232,232,232' : '30,30,30', a: 0.7, wet: 1 }); }
      }
      yield;
      // 2) 얼굴 바탕: 흰 털 위에 먹이 번진다. 이마 · 콧등은 짙고 주둥이 · 볼은 희다
      const half = curve(FACE.map(([a, b]) => P(a, b))), ring = half.concat(half.slice().reverse().map(([a, b]) => [2 * cx - a, b]));
      const mk = G.makeCanvas(w, w), m = mk.getContext('2d'); m.fillStyle = '#fff'; m.beginPath(); ring.forEach((p, i) => i ? m.lineTo(p[0], p[1]) : m.moveTo(p[0], p[1])); m.fill();
      for (let i = 0; i < 420; i++) { const f = rnd(), e = f * (half.length - 1) | 0, p = half[e], sg = i % 2 ? 1 : -1, low = Math.max(0, f - 0.42) / 0.58, a = 0.05 + (f - 0.30) * 2.0 + rr(-0.16, 0.16), l = (0.025 + low * rr(0.05, 0.17)) * U, h = rr(0.010, 0.026) * U * (0.6 + low), dx = Math.cos(a) * sg, dy = Math.sin(a), X = cx + sg * (p[0] - cx) - dx * 0.02 * U, Y = p[1] - dy * 0.02 * U; if (f < 0.2) continue; m.beginPath(); m.moveTo(X - dy * h, Y + dx * h); m.lineTo(X + dx * l, Y + dy * l); m.lineTo(X + dy * h, Y - dx * h); m.fill(); }
      { const t = G.makeCanvas(w, w), tq = t.getContext('2d'); tq.filter = `blur(${(U * 0.005).toFixed(1)}px)`; tq.drawImage(mk, 0, 0); m.clearRect(0, 0, w, w); m.drawImage(t, 0, 0); } const md = m.getImageData(0, 0, w, w).data; yield;
      const im = new ImageData(w, w), d = im.data, gs = (X, Y, a, b, A0, B0) => Math.exp(-(((X - a) / A0) ** 2 + ((Y - b) / B0) ** 2));
      for (let y = 0; y < w; y++) { if (y % 40 === 0) yield; for (let X = 0; X < w; X++) { const o = (y * w + X) * 4, al = md[o + 3]; if (!al) continue; const fx = (X - cx) / U, fy = (y - cy) / U, n1 = nz(X * 0.16 * 400 / U, y * 0.16 * 400 / U, 0), n2 = nz(X * 0.055 * 400 / U + 40, y * 0.055 * 400 / U, 1), wx = Math.abs(fx) + (n2 - 0.5) * 0.10, wy = fy + (n1 - 0.5) * 0.09;
        let k = 0.10 + 0.64 * gs(wx, wy, 0, -0.52, 0.62, 0.40) + 0.62 * gs(wx, wy, 0, 0.02, 0.30, 0.36) + 0.22 * gs(wx, wy, 0, 0.42, 0.26, 0.22) + 0.30 * gs(wx, wy, 0.62, -0.62, 0.22, 0.26) + 0.58 * gs(wx, wy, 0.56, 0.20, 0.21, 0.26) + 0.30 * gs(wx, wy, 0, 0.72, 0.21, 0.20) + 0.34 * gs(wx, wy, 0, 0.86, 0.15, 0.055) + 0.20 * gs(wx, wy, 0.80, -0.05, 0.08, 0.42);
        k = Math.min(k, 0.60 + 0.10 * n2); k -= 0.62 * gs(wx, wy, 0.475, -0.125, 0.13, 0.055) + 0.26 * gs(wx, wy, 0.40, 0.115, 0.13, 0.035) + 0.16 * gs(wx, wy, 0.32, 0.62, 0.12, 0.18); k = Math.max(k, 0.05 + 0.10 * n2);
        k += (n1 - 0.5) * 0.16 + (n2 - 0.5) * 0.30; const lv = k * 6 + n1 * 0.5, e = lv - Math.floor(lv); k += (e > 0.93 ? 0.016 : 0) + (nz(X * 0.9, y * 0.9, 3) - 0.5) * 0.035; // 번진 먹의 가장자리 · 종이결
        k = k < 0.5 ? 2.2 * k * k * (1 - k * 0.18) : 1 - 2 * (1 - k) * (1 - k) * 0.99; const v = 255 * Math.min(0.985, Math.max(0.13, 1 - k)); d[o] = d[o + 1] = d[o + 2] = v; d[o + 3] = al; } }
      m.globalCompositeOperation = 'source-over'; m.clearRect(0, 0, w, w); m.putImageData(im, 0, 0); x.drawImage(mk, 0, 0); yield;
      // 3) 잔털: 얼굴 결을 따라 가늘게
      for (let i = 0; i < 700; i++) { if (i % 150 === 0) yield; const a = rr(-0.78, 0.78), b = rr(-0.8, 0.98); if (Math.hypot(a / 0.94, (b - 0.1) / 0.98) > 0.95 || (Math.abs(Math.abs(a) - EYE.x) < 0.17 && Math.abs(b - EYE.y) < 0.09)) continue; const vx = a * 1.1 + rr(-0.12, 0.12), vy = b < -0.1 ? -0.7 : (b - 0.1) * 0.9 + 0.15, q = Math.hypot(vx, vy) || 1, l = rr(0.02, 0.055) * (1 + Math.abs(a)); x.strokeStyle = rnd() < 0.52 ? `rgba(255,255,255,${rr(0.08, 0.28)})` : `rgba(20,20,20,${rr(0.08, 0.24)})`; x.lineWidth = rr(0.6, 1.5) * U / 400; const [X, Y] = P(a, b); x.beginPath(); x.moveTo(X, Y); x.quadraticCurveTo(X + vx / q * l * U * 0.5 + rr(-2, 2), Y + vy / q * l * U * 0.5, X + vx / q * l * U, Y + vy / q * l * U + 1); x.stroke(); }
      // 4) 줄무늬
      for (const st of MID) brush([P(st[1], st[2]), P(st[3], st[4]), P(st[5], st[6])], st[0]);
      for (const st of STR) { both(st, (p, wd) => { brush(p, wd); if (rnd() < 0.55) brush(p.map(([a, b]) => [a + rr(4, 11) * U / 400, b + rr(5, 13) * U / 400]), wd * rr(0.16, 0.3), { a: 0.85 }); }); yield; }
      // 5) 눈: 짙은 눈꺼풀 아래 노란 눈동자
      for (const sg of [1, -1]) {
        const [ex, ey] = P(sg * EYE.x, EYE.y); x.save(); x.translate(ex, ey); x.scale(sg, 1); x.rotate(EYE.tilt); const W = EYE.w * U, Hh = EYE.h * U;
        const al = () => { x.beginPath(); x.moveTo(-W * 1.12, Hh * 0.50); x.bezierCurveTo(-W * 0.66, -Hh * 0.30, W * 0.05, -Hh * 0.72, W * 1.12, -Hh * 0.66); x.bezierCurveTo(W * 0.80, Hh * 0.55, W * 0.10, Hh * 1.10, -W * 1.12, Hh * 0.50); x.closePath(); };
        x.save(); x.scale(1.20, 1.34); x.fillStyle = 'rgba(8,8,8,0.97)'; al(); x.fill(); x.restore();
        x.save(); al(); x.clip(); const ix = W * 0.02, iy = Hh * 0.02, ir = Hh * 1.10, g = x.createRadialGradient(ix, iy, ir * 0.2, ix, iy, ir * 1.5); g.addColorStop(0, 'rgb(214,150,20)'); g.addColorStop(0.45, 'rgb(250,212,56)'); g.addColorStop(0.80, 'rgb(238,206,70)'); g.addColorStop(1, 'rgb(150,110,24)'); x.fillStyle = g; x.fillRect(-W * 2, -Hh * 2, W * 4, Hh * 4);
        x.strokeStyle = 'rgba(70,52,8,0.55)'; x.lineWidth = U * 0.006; x.beginPath(); x.arc(ix, iy, ir * 0.94, 0, 7); x.stroke();
        for (let i = 0; i < 60; i++) { const a = rnd() * 6.283; x.strokeStyle = rnd() < 0.5 ? 'rgba(130,100,20,0.20)' : 'rgba(255,250,190,0.25)'; x.lineWidth = rr(0.5, 1.3) * U / 400; x.beginPath(); x.moveTo(ix + Math.cos(a) * ir * 0.36, iy + Math.sin(a) * ir * 0.36); x.lineTo(ix + Math.cos(a) * ir * 0.9, iy + Math.sin(a) * ir * 0.9); x.stroke(); }
        x.fillStyle = 'rgb(4,4,4)'; x.beginPath(); x.arc(ix, iy, ir * 0.28, 0, 7); x.fill(); const sh = x.createLinearGradient(0, -Hh * 0.95, 0, Hh * 0.15); sh.addColorStop(0, 'rgba(0,0,0,0.70)'); sh.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = sh; x.fillRect(-W * 2, -Hh * 2, W * 4, Hh * 2.4);
        x.fillStyle = 'rgba(255,255,255,0.95)'; x.beginPath(); x.arc(ix - sg * ir * 0.26, iy - ir * 0.16, ir * 0.10, 0, 7); x.fill(); x.restore(); x.restore();
        // 무겁게 내리누르는 윗눈꺼풀 · 눈물샘 · 눈 밑 주름
        const R = (a, b) => { const t = EYE.tilt, X = a * W, Y = b * Hh; return [ex + sg * (X * Math.cos(t) - Y * Math.sin(t)), ey + X * Math.sin(t) + Y * Math.cos(t)]; };
        brush([R(-1.80, 1.55), R(-1.05, 0.05), R(-0.10, -0.82), R(0.80, -1.10), R(2.05, -1.25)], 0.080, { pk: 0.42 }); brush([R(-1.50, 0.80), R(-0.55, 1.05), R(0.40, 0.72), R(1.18, -0.45)], 0.030, { pk: 0.3 }); brush([R(-1.10, 1.25), R(-0.25, 1.52), R(0.70, 1.10), R(1.42, 0.10)], 0.017);
      }
      yield;
      // 6) 코 · 입 · 턱
      for (const st of LINE) both(st, (p, wd) => brush(p, wd, { pk: 0.5 }));
      brush([P(0, 0.915), P(0.004, 0.96), P(-0.002, 1.015)], 0.030, { pk: 0.4 });
      for (const sg of [1, -1]) { const [a, b] = P(sg * 0.125, 0.800), g = x.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, 'rgba(8,8,8,0.90)'); g.addColorStop(0.5, 'rgba(20,20,20,0.55)'); g.addColorStop(1, 'rgba(40,40,40,0)'); x.save(); x.translate(a, b); x.rotate(sg * 0.45); x.scale(0.082 * U, 0.044 * U); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 1, 0, 7); x.fill(); x.restore(); } // 콧구멍
      for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) both([0.012, 0.275 + i * 0.045, 0.885 + r * 0.030 - i * 0.014, 0.287 + i * 0.045, 0.883 + r * 0.030 - i * 0.014], (p, wd) => brush([p[0], p[1]], wd, { wet: 1, a: 0.7 }));
      // 7) 얼굴 둘레의 털: 두세 가닥씩 짝지은 가는 붓선
      for (const sg of [1, -1]) for (let i = 0; i < 24; i++) { const f = 0.26 + i / 24 * 0.66 + rr(-0.012, 0.012), p = half[f * (half.length - 1) | 0], a = 0.35 + (f - 0.30) * 1.9 + rr(-0.12, 0.12); for (let j = 0; j < 2 + (rnd() * 2 | 0); j++) { const l = rr(0.09, 0.19) * U, ox = rr(-0.05, 0.015) * U, oy = j * rr(0.018, 0.030) * U, X = cx + sg * (p[0] - cx + ox), Y = p[1] + oy; brush([[X, Y], [X + sg * Math.cos(a) * l * 0.5, Y + Math.sin(a) * l * 0.5 + l * 0.10], [X + sg * Math.cos(a) * l, Y + Math.sin(a) * l]], rr(0.007, 0.015), { a: 0.92, wet: 1, pk: 0.22 }); } }
      yield; this.put('tiger', c);
    },
    // 조금씩 나눠 만든다 (한 번에 6밀리초쯤). 다 되기 전에 쓰이면 그 조각은 그리지 않는다
    warm(k) {
      if (!V.gl || !V.vao || this.tx[k] || this.job[k]) return; const gen = V.tx0;
      const step = () => {
        if (V.gl.isContextLost() || V.tx0 !== gen) { delete this.job[k]; return; }
        try { const it = this.job[k].it || (this.job[k].it = this[k]()), end = performance.now() + 6; let d; do d = it.next().done; while (!d && performance.now() < end); if (d) delete this.job[k]; else setTimeout(step, 4); }
        catch (e) { console.warn('붓 그림을 만들지 못함', e); }
      };
      this.job[k] = {}; setTimeout(step, 0);
    },
    need(sect) { for (const k of NEED[sect.key] || NEED[{ paeng: 'peng', sorim: 'shaolin' }[sect.sprite] || sect.sprite] || []) this.warm(k); },
    reset() { this.tx = {}; this.job = {}; },
  };
})(window.G);
