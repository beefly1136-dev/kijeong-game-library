/* 오래된 종이: 소장의 쪽지, 안내지, 설계도의 바탕을 그려요. 찢긴 가장자리, 구김, 접힌 자국, 얼룩, 핏자국까지 모두 여기서 만들어요 */
(function () {
  'use strict';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647, sm = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
  const TB = (() => { const r = rng(9173), t = new Float32Array(65536); for (let i = 0; i < 65536; i++) t[i] = r(); return t; })();
  const no = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const a = i & 255, b = (i + 1) & 255, c = (j & 255) << 8, d = ((j + 1) & 255) << 8; return (TB[c + a] * (1 - u) + TB[c + b] * u) * (1 - v) + (TB[d + a] * (1 - u) + TB[d + b] * u) * v; };
  const fb = (x, y, n) => { let s = 0, a = 0.5; for (let i = 0; i < n; i++) { s += a * no(x, y); x = x * 2.03 + 17; y = y * 2.03 + 5; a *= 0.5; } return s / (1 - Math.pow(0.5, n)); };
  const KIND = {
    memo: { w: 760, h: 560, seed: 11, a: [196, 172, 122], b: [139, 109, 66], burn: 1, crease: [], crump: 1, tear: 15 },
    leaf: { w: 840, h: 620, seed: 29, a: [181, 172, 140], b: [116, 102, 68], burn: 0.55, crease: [['x', 1 / 3], ['x', 2 / 3], ['y', 0.5]], crump: 0.4, tear: 8 },
    plan: { w: 760, h: 760, seed: 47, a: [24, 47, 66], b: [9, 20, 31], burn: 0.7, crease: [['x', 0.5], ['y', 1 / 3], ['y', 2 / 3]], crump: 0.55, tear: 11 }
  };
  const C = {}, U = {};
  function canvas(kind, soft) {
    const id = kind + (soft ? 1 : 0); if (C[id]) return C[id]; const K = KIND[kind], { w, h, seed } = K, r = rng(seed * 131), c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), im = g.createImageData(w, h), d = im.data;
    /* 구겨진 면: 점마다 기울기가 다른 조각 */
    const P = Array.from({ length: 26 }, () => [r() * w, r() * h, r() - 0.5, r() - 0.5]), cut = kind === 'memo' ? [w, h, 120, 86] : kind === 'leaf' ? [w, 0, 92, 70] : [0, h, 130, 104];
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) {
      const n = fb(x / 90 + seed, y / 90, 4), f = no(x / 1.7, y / 1.4), ed = Math.min(x, y, w - 1 - x, h - 1 - y), rag = K.tear * (fb(x / 26 + 40, y / 26 + seed, 3) * 1.5 + 0.35 * no(x / 5, y / 5) - 0.35);
      const cx = Math.abs(x - cut[0]) / cut[2] + Math.abs(y - cut[1]) / cut[3], e = Math.min(ed - rag, (cx - 1 - 0.22 * (fb(x / 22, y / 22, 3) - 0.5)) * 70);
      const rim = 1 - sm(20, 0.30 * Math.min(w, h), ed); let l = 0.90 + 0.24 * (f - 0.5) + 0.10 * (no(x / 40, y / 3) - 0.5), a1 = 1e9, a2 = 1e9, p1 = P[0]; for (const p of P) { const q = Math.abs(x - p[0]) + 1.25 * Math.abs(y - p[1]) + 60 * (n - 0.5); if (q < a1) { a2 = a1; a1 = q; p1 = p; } else if (q < a2) a2 = q; }
      l += K.crump * (0.24 * (p1[2] + p1[3]) - (0.09 + 0.10 * rim) * (1 - sm(0, 7, a2 - a1)) + 0.08 * (1 - sm(0, 3, Math.abs(a2 - a1 - 7))));
      for (const [ax, v] of K.crease) { const q = (ax === 'x' ? x - v * w : y - v * h) + 3 * (no(ax === 'x' ? y / 60 : x / 60, 3) - 0.5); l += Math.abs(q) < 26 ? (q > 0 ? -0.12 : 0.05) * (1 - Math.abs(q) / 26) : 0; if (Math.abs(q) < 1.4) l += (kind === 'plan' ? 0.55 : 0.28) * no(x / 6, y / 6); }
      let k = sm(0.36, 0.74, n) * (0.55 + 0.45 * rim); const mold = (0.12 + 0.88 * rim) * sm(0.60, 0.74, fb(x / 34 + 9, y / 34 + 70, 4)), wet = fb(x / 150 + 3, y / 150 + 60, 4), ring = Math.exp(-Math.pow((wet - 0.52) * 46, 2)); let R = K.a[0] + (K.b[0] - K.a[0]) * k, G = K.a[1] + (K.b[1] - K.a[1]) * k, B = K.a[2] + (K.b[2] - K.a[2]) * k;
      const dk = 1 - (0.10 + 0.26 * rim) * ring - 0.42 * mold * (kind === 'plan' ? 0.6 : 1), bn = K.burn * (1 - sm(0, 46, e + 14 * (n - 0.5))), q = l * dk * (1 - 0.80 * bn); R = R * q + 16 * bn; G = G * q * (1 - 0.12 * bn) + 5 * bn; B = B * q * (1 - 0.25 * bn);
      d[i] = R; d[i + 1] = G; d[i + 2] = B; d[i + 3] = 255 * sm(-0.8, 0.9, e);
    }
    g.putImageData(im, 0, 0); g.globalCompositeOperation = 'source-atop'; const bl = (a, k) => soft ? `rgba(18,15,12,${a * 0.8})` : k ? `rgba(38,3,2,${a})` : `rgba(92,10,6,${a})`;
    const drop = (x, y, s) => { g.fillStyle = bl(0.78); g.beginPath(); for (let i = 0; i <= 22; i++) { const a = i / 22 * 6.2832, q = s * (0.82 + 0.36 * no(Math.cos(a) * 2 + x, Math.sin(a) * 2 + y)); g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.fill(); g.strokeStyle = bl(0.55, 1); g.lineWidth = Math.max(1, s * 0.12); g.stroke(); }, spray = (x, y, R_, n) => { for (let i = 0; i < n; i++) { const a = r() * 6.28, q = Math.pow(r(), 1.7) * R_; drop(x + Math.cos(a) * q, y + Math.sin(a) * q, 1 + r() * r() * 7); } }, run = (x, y, l, t) => { g.strokeStyle = bl(0.74); g.lineCap = 'round'; g.lineWidth = t; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + (r() - 0.5) * 8, y + l / 2, x + (r() - 0.5) * 5, y + l); g.stroke(); drop(x, y + l, t * 0.85); };
    /* 손바닥 자국 */
    const hand = (x, y, s, rot) => { const o = document.createElement('canvas'); o.width = o.height = 300; const q = o.getContext('2d'); q.translate(150, 178); q.fillStyle = q.strokeStyle = soft ? '#14110e' : '#5e0a06'; q.lineCap = 'round'; const pad = (a, b, e, f, t) => { q.beginPath(); q.ellipse(a, b, e, f, t || 0, 0, 7); q.fill(); }; pad(-4, 34, 46, 40); pad(-30, 30, 24, 40, 0.3); pad(20, 14, 32, 22, -0.2); [[-40, -14, -66, -74, 19], [-15, -30, -23, -112, 20], [12, -30, 17, -116, 20], [38, -18, 55, -90, 18], [-52, 30, -100, -6, 22]].forEach(([a, b, e, f, t]) => { for (const [u, v] of [[0.12, 0.42], [0.55, 0.72], [0.86, 1]]) { q.lineWidth = t; q.beginPath(); q.moveTo(a + (e - a) * u, b + (f - b) * u); q.lineTo(a + (e - a) * v, b + (f - b) * v); q.stroke(); } }); q.setTransform(1, 0, 0, 1, 0, 0); const m = q.getImageData(0, 0, 300, 300), z = m.data; for (let i = 0; i < z.length; i += 4) { const X = (i / 4) % 300, Y = Math.floor(i / 1200); z[i + 3] *= clamp(1.5 * fb(X / 9 + s, Y / 9, 3) - 0.18, 0, 1) * (0.55 + 0.45 * no(X / 2, Y / 2)); } q.putImageData(m, 0, 0); g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s); g.globalAlpha = 0.9; g.drawImage(o, -150, -150); g.restore(); };
    if (kind === 'memo') { spray(w * 0.86, h * 0.16, 92, 26); drop(w * 0.88, h * 0.13, 21); run(w * 0.885, h * 0.15, 118, 7); run(w * 0.855, h * 0.14, 56, 5); hand(w * 0.13, h * 0.87, 0.62, 0.5); }
    if (kind === 'leaf') { drop(w * 0.055, h * 0.72, 15); spray(w * 0.06, h * 0.72, 70, 18); run(w * 0.056, h * 0.74, 84, 6); g.fillStyle = 'rgba(70,40,20,.75)'; [[0.045, 0.075], [0.93, 0.93]].forEach(([a, b]) => { g.beginPath(); g.arc(w * a, h * b, 6, 0, 7); g.fill(); }); }
    if (kind === 'plan') { hand(w * 0.88, h * 0.80, 0.86, -0.38); spray(w * 0.80, h * 0.92, 90, 18); run(w * 0.90, h * 0.86, 66, 6); }
    return (C[id] = c);
  }
  /* CSS에서 쓰는 바탕 그림으로 등록해요 */
  function dress(soft) { const s = soft ? 1 : 0; Object.keys(KIND).forEach(k => { const id = k + s; if (!U[id]) U[id] = canvas(k, soft).toDataURL('image/webp', 0.82); document.documentElement.style.setProperty('--pg-' + k, `url(${U[id]})`); }); }
  window.PAPER = { canvas, dress };
})();
