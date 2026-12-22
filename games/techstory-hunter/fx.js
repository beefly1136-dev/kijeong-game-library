// 도트 이펙트 엔진: 모든 이펙트를 게임 화면과 같은 도트 격자에 한 점씩 직접 찍어요.
// 색은 정해진 팔레트만 쓰고, 색과 색 사이나 사라지는 모습은 바둑판 무늬(디더)로 나타내요.
const FX = (() => {
  const c = s => s.split(' ').map(h => { const n = parseInt(h, 16); return (255 << 24 | (n & 255) << 16 | (n & 0xff00) | n >> 16) >>> 0; });
  const PAL = {   // 밝은 색 → 어두운 색
    slash: c('ffffff e2fbff a4e6ff 5ab4f4 2f6fd0 1f3c8c'), hot: c('ffffff fff6b0 ffd23e ff9420 e2481c 8a1c2c'), steam: c('ffffff eef5fb cfdcea a3b7cf 7189ab 4b5c80'),
    cyan: c('ffffff c9ffff 6ff4ff 22c0f0 1572cc 14357c'), gold: c('ffffff fff8c4 ffe066 f0a72c b0641a 5e3018'), red: c('ffffff ffd0b0 ff8a6a e8404a a01c40 541030'), fire: c('ffffff fff0c0 ffc060 ff8a2a d84a1a 6a1c2c'), pink: c('ffffff ffd3ea ff9dcf ff66b4 d8389c 8a1f7a'), wood: c('fff2d0 f3d7a0 e2b571 c58a48 8f5532 4c2a1a'), green: c('ffffff e6ffc0 a8f060 4cc850 1e8a50 14503c'),
    violet: c('ffffff f0deff cda0ff 9a5cf4 5c2cc0 2e1670'), leaf: c('fffff0 e8ff9c a0f050 44c04c 167a48 0e4434'),
  };
  const B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16);
  let w = 1, h = 1, buf, img, cv, g, list = [], cx = 0, cy = 0, dirty = false;
  const size = (W, H) => { w = W; h = H; cv = document.createElement('canvas'); cv.width = w; cv.height = h; g = cv.getContext('2d'); img = g.createImageData(w, h); buf = new Uint32Array(img.data.buffer); };
  const px = (x, y, k) => { x |= 0; y |= 0; if (x >= 0 && y >= 0 && x < w && y < h) buf[y * w + x] = k; };
  const dith = (x, y) => B[(y & 3) * 4 + (x & 3)];
  const rnd = (a, b) => a + Math.random() * (b - a), hash = n => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
  const pick = (pal, v, x, y) => { const p = PAL[pal], i = v * p.length + dith(x, y) - .5; return p[i < 0 ? 0 : i >= p.length ? p.length - 1 : i | 0]; };
  const each = (x0, y0, x1, y1, fn) => { x0 = Math.max(0, Math.floor(x0)); y0 = Math.max(0, Math.floor(y0)); x1 = Math.min(w, Math.ceil(x1)); y1 = Math.min(h, Math.ceil(y1)); for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const k = fn(x, y); if (k) buf[y * w + x] = k; } };
  const line = (x0, y0, x1, y1, k, th = 1) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); for (let i = 0; i <= n; i++) { const x = Math.round(x0 + (x1 - x0) * i / n), y = Math.round(y0 + (y1 - y0) * i / n); for (let a = 0; a < th; a++) for (let b = 0; b < th; b++) px(x + a, y + b, k); } };

  // ── 모양들 (t 는 0→1 진행) ──
  const S = {
    // 무기가 지나간 초승달 궤적. a0→a1 은 위쪽이 0도, 앞쪽이 90도
    smear(e, t) {
      const { r, th, a0, a1, f, pal } = e, x0 = e.x - cx, y0 = e.y - cy, head = Math.min(1, .45 + t * 3), fade = Math.max(0, (t - .3) / .7), sy = e.sy || 1;
      each(x0 - r - 2, y0 - r * sy - 2, x0 + r + 2, y0 + r * sy + 2, (x, y) => {
        const dx = (x + .5 - x0) * f, dy = (y + .5 - y0) / sy, d = Math.hypot(dx, dy); if (e.half * dy < 0 || d > r || d < r - th) return 0;
        let a = Math.atan2(dx, -dy) * 57.296, u = (a - a0) / (a1 - a0); if (u < 0 || u > 1) { u = (a + 360 - a0) / (a1 - a0); if (u < 0 || u > 1) { u = (a - 360 - a0) / (a1 - a0); if (u < 0 || u > 1) return 0; } }
        if (u > head) return 0; const q = u / head, thick = th * Math.pow(q, .7) * (1 - fade * .75), ed = (r - d) / Math.max(.01, thick); if (ed > 1) return 0;
        const streak = hash(Math.floor(d / 2) + e.seed) * .22; if (q + streak < fade * 1.15 + dith(x, y) * .25) return 0;
        return pick(pal, (1 - q) * .62 + ed * .38 + fade * .3 - .06, x, y);
      });
    },
    ring(e, t) {
      const k = 1 - Math.pow(1 - t, 3), rx = e.r0 + (e.r - e.r0) * k, ry = rx * (e.sy || 1), th = Math.max(1, e.th * (1 - t)), x0 = e.x - cx, y0 = e.y - cy;
      each(x0 - rx - 1, y0 - ry - 1, x0 + rx + 1, y0 + ry + 1, (x, y) => { const d = Math.hypot(x + .5 - x0, (y + .5 - y0) * rx / ry); if (d > rx || d < rx - th * (e.sy ? 1.6 : 1)) return 0; if (dith(x, y) < (t - .55) * 2) return 0; return pick(e.pal, (rx - d) / th * .45 + t * .5, x, y); });
    },
    // 맞은 자리의 뾰족한 별
    star(e, t) {
      const x0 = e.x - cx, y0 = e.y - cy, R = e.r * (t < .3 ? .55 + t * 1.5 : 1), inn = e.r * Math.max(0, t - .25) * 1.25;
      each(x0 - R, y0 - R, x0 + R, y0 + R, (x, y) => { const dx = x + .5 - x0, dy = y + .5 - y0, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx) + e.seed, m = Math.abs(((a / 6.2832 * e.n) % 1 + 1) % 1 - .5) * 2, L = R * (.28 + .72 * Math.pow(m, 3.2) * (.6 + .4 * hash(Math.floor(a / 6.2832 * e.n + 9) + e.seed))); if (d > L || d < inn) return 0; return pick(e.pal, d / L * .75 + t * .35 - .1, x, y); });
    },
    // 뭉게뭉게 증기
    puff(e, t) {
      const x = e.x + e.vx * t * e.life, y = e.y + e.vy * t * e.life, r = e.r * (.45 + .55 * Math.sqrt(t)) * (t > .8 ? 1.1 - (t - .8) : 1), x0 = x - cx, y0 = y - cy;
      each(x0 - r, y0 - r, x0 + r, y0 + r, (X, Y) => { const dx = (X + .5 - x0) / r, dy = (Y + .5 - y0) / r, d = dx * dx + dy * dy; if (d > 1) return 0; if (dith(X, Y) < (t - .4) * 1.7 + d * .15 * t) return 0; return pick(e.pal, .36 + (dx * .32 + dy * .46) + t * .3 + (d > .72 ? .16 : 0), X, Y); });
    },
    spark(e, t) {
      const s = t * e.life, x = e.x + e.vx * s, y = e.y + e.vy * s + e.g * s * s / 2, vy = e.vy + e.g * s, L = e.len * (1 - t), v = Math.hypot(e.vx, vy) || 1, k = PAL[e.pal][Math.min(5, t * 4.6 | 0)];
      line(x - cx, y - cy, x - cx - e.vx / v * L, y - cy - vy / v * L, k, e.th || 1); if (t < .5) px(x - cx, y - cy, PAL[e.pal][0]);
    },
    gear(e, t) {
      const s = t * e.life, x = e.x + e.vx * s, y = Math.min(e.floor ?? 1e9, e.y + e.vy * s + e.g * s * s / 2); if (t > .65 && ((t * 40) | 0) & 1) return; gear(x - cx, y - cy, e.r, e.teeth || 8, e.rot + s * e.spin, e.pal);
    },
    // 땅에서 솟는 증기 기둥
    pillar(e, t) {
      const H = e.h * Math.min(1, t * 5) * (t > .7 ? 1 - (t - .7) * .5 : 1), x0 = e.x - cx, y0 = e.y - cy, tm = t * e.life * 34;
      each(x0 - e.r * 1.6, y0 - H, x0 + e.r * 1.6, y0, (x, y) => { const v = (y0 - y) / H, wob = Math.sin(y * .22 + tm + e.seed) * 2 * v, R = e.r * (.55 + .75 * v * v + .25 * hash(Math.floor((y + tm * 2.2) / 4) + e.seed)) * (1 - Math.max(0, t - .5) * 1.3), d = Math.abs(x + .5 - x0 - wob) / Math.max(.5, R); if (d > 1) return 0; if (dith(x, y) < (v - .55) * 1.5 + (t - .55) * 1.5) return 0; return pick(e.pal, d * .5 + v * .35 + hash(Math.floor((y + tm * 3) / 3) * 7 + Math.floor((x - x0) / 3) + e.seed) * .22 - .08, x, y); });
    },
    // 갈라지며 달아오른 땅
    crack(e, t) {
      const n = Math.min(1, t * 4) * e.r, k = PAL[e.pal], y0 = e.y - cy; for (const s of [-1, 1]) { let y = 0; for (let i = 0; i < n; i++) { if (i % 5 === 0) y = (hash(i + e.seed * s) - .4) * 7; const X = e.x - cx + s * i, w2 = Math.max(1, 5 * (1 - i / e.r)); for (let j = 0; j < w2; j++) if (dith(X | 0, j) > (t - .5) * 2) px(X, y0 + y * (i / e.r + .3) + j + 2, k[Math.min(5, 1 + (t * 3 + Math.abs(j - w2 / 2)) | 0)]); } }
    },
    // 청사진 선으로 그려지는 상자
    wire(e, t) {
      const x = e.x - cx, y = e.y - cy, k = PAL.cyan, n = Math.min(1, t * 3), gone = Math.max(0, t - .6) / .4, d = e.d || 5, L = [[0, 0, e.w, 0], [e.w, 0, e.w, e.h], [e.w, e.h, 0, e.h], [0, e.h, 0, 0], [0, 0, d, -d], [e.w, 0, e.w + d, -d], [d, -d, e.w + d, -d], [e.w + d, -d, e.w + d, e.h - d], [e.w, e.h, e.w + d, e.h - d], [0, 0, e.w, e.h], [e.w, 0, 0, e.h]];
      L.forEach(([a, b, c2, d2], i) => { if (hash(i + e.seed) < gone) return; const m = Math.max(0, Math.min(1, n * 1.6 - i * .06)); line(x + a, y + b, x + a + (c2 - a) * m, y + b + (d2 - b) * m, i > 8 ? k[4] : gone ? k[3] : k[t < .3 ? 1 : 2]); if (m < 1) S0(x + a + (c2 - a) * m, y + b + (d2 - b) * m, k); });
    },
    // 바닥에 펼쳐지는 모눈
    grid(e, t) {
      const x0 = e.x - cx, y0 = e.y - cy, R = e.r * Math.min(1, t * 3), k = PAL.cyan;
      each(x0 - R, y0 - e.r * .16, x0 + R, y0 + e.r * .16, (x, y) => { const v = (y - y0 + e.r * .16) / (e.r * .32), u = (x - x0) / (.55 + v * .75), q = Math.hypot((x - x0) / R, (v - .5) * 2); if (q > 1) return 0; const gl = Math.abs(((u % 14) + 14) % 14) < 1.4 || [.06, .2, .38, .62, .9].some(s => Math.abs(v - s) < .5 / (e.r * .32) + .012); if (dith(x, y) < (t - .6) * 2.5) return 0; if (gl) return k[q > .8 ? 1 : 3]; return dith(x, y) < .28 ? k[4] : 0; });
    },
    bolt(e, t) { const x = e.x - cx, y = e.y - cy; for (let j = 0; j < 2; j++) { let X = x, Y = y - e.h; for (let i = 0; i < 8; i++) { const nx = x + (hash(i + e.seed + j * 9 + (t * 9 | 0)) - .5) * 16 * (i < 7), ny = y - e.h + (i + 1) * e.h / 8; line(X, Y, nx, ny, PAL[e.pal][j ? 3 : 0], j ? 1 : 2); X = nx; Y = ny; } } },
    // 두 점 사이를 잇는 번개
    zap(e, t) { const n = Math.max(3, Math.hypot(e.x1 - e.x, e.y1 - e.y) / 14 | 0), f = t * 12 | 0, k = PAL[e.pal]; if (t > .6 && f & 1) return; for (let j = 0; j < 3; j++) { let X = e.x, Y = e.y; for (let i = 1; i <= n; i++) { const u = i / n, w = i === n ? 0 : (j ? 24 : 13), nx = e.x + (e.x1 - e.x) * u + (hash(i * 3 + e.seed + j * 7 + f) - .5) * w, ny = e.y + (e.y1 - e.y) * u + (hash(i * 5 + e.seed + j * 11 + f) - .5) * w; if (!j) line(X - cx, Y - cy - 1, nx - cx, ny - cy - 1, k[3], t < .5 ? 5 : 3); line(X - cx, Y - cy, nx - cx, ny - cy, k[j ? 2 : 0], j ? 1 : 2); X = nx; Y = ny; } } },
    // 전파: 부채꼴로 퍼지는 물결
    wave(e, t) { const x0 = e.x - cx, y0 = e.y - cy, R = e.r * (.25 + .75 * t); each(x0 - R, y0 - R, x0 + R, y0 + R, (x, y) => { const dx = (x + .5 - x0) * e.f, dy = y + .5 - y0, d = Math.hypot(dx, dy); if (d > R || Math.abs(Math.atan2(dy, dx)) > e.w) return 0; const u = ((R - d) / 11) % 1; if (u > .36 || R - d > 34 || dith(x, y) < (t - .5) * 2) return 0; return pick(e.pal, u + (R - d) / 60 + t * .2, x, y); }); },
    // 땅에서 감겨 올라오는 덩굴
    vine(e, t) {
      const H = e.h * Math.min(1, t * 6) * (t > .8 ? 1 - (t - .8) * 5 : 1), k = PAL.leaf; for (const s of [-1, 1]) for (let i = 0; i < H; i++) { const u = i / e.h, x = e.x - cx + s * Math.sin(i * .16 + e.seed) * e.r * (1 - u * .5), y = e.y - cy - i, w = 4 - u * 2.4; for (let q = 0; q < w; q++) px(x + q, y, k[q < 1 ? 2 : q < w - 1 ? 3 : 4]); if (i % 9 === 4) { const d = i % 2 ? 1 : -1; for (let q = 0; q < 6; q++) for (let b = 0; b < 4 - Math.abs(q - 2); b++) px(x + d * (q + 1), y - b - (q >> 1), k[b ? 2 : 1]); } if (i % 11 === 8) { px(x - 2, y, PAL.red[2]); px(x - 3, y - 1, PAL.red[1]); } }
    },
    // 떨어지는 잎
    leaf(e, t) { const s = t * e.life, x = e.x + e.vx * s + Math.sin(s * 7 + e.seed) * 6 - cx, y = e.y + e.vy * s + e.g * s * s / 2 - cy, k = PAL[e.pal], a = s * 5 + e.seed, c1 = Math.cos(a), s1 = Math.sin(a), r = e.r * (1 - t * .4); for (let i = -r; i <= r; i++) { const w = Math.sqrt(1 - (i / r) ** 2) * r * .45; for (let j = -w; j <= w; j++) px(x + c1 * i - s1 * j, y + s1 * i + c1 * j, k[Math.abs(j) < .6 ? 1 : j < 0 ? 2 : 3]); } },
    // 순식간에 자라는 거대한 나무
    tree(e, t) {
      const g = Math.min(1, t * 3.2), e1 = 1 - Math.pow(1 - g, 3), x0 = e.x - cx, y0 = e.y - cy, H = e.h * e1, gone = Math.max(0, t - .75) * 4, P = PAL.wood; each(x0 - 90, y0 - H, x0 + 90, y0, (x, y) => { const v = (y0 - y) / e.h, w = 15 + Math.pow(1 - Math.min(1, v * 1.7), 3) * 46 - v * 5, u = (x + .5 - x0 - Math.sin(v * 5) * 7) / w; if (Math.abs(u) > 1 || dith(x, y) < gone) return 0; if (Math.abs(u) > .9) return P[5]; return pick('wood', .5 + u * .3 + Math.sin(u * 14 + v * 12) * .1 + v * .1, x, y); });
      const B2 = 13; for (let i = 0; i < B2; i++) { const a = i / B2 * 6.283, q = i % 3 === 0 ? .35 : 1, R = (26 + hash(i + e.seed) * 24) * Math.max(0, Math.min(1, t * 4.5 - .5 - hash(i) * .4)), X = x0 + Math.cos(a) * 88 * q * e1, Y = y0 - e.h * e1 - 6 + Math.sin(a) * 40 * q; if (R > 2) each(X - R, Y - R, X + R, Y + R, (x, y) => { const dx = (x + .5 - X) / R, dy = (y + .5 - Y) / R, d = dx * dx + dy * dy; if (d > 1 || dith(x, y) < gone) return 0; if (d > .92) return PAL.leaf[5]; return pick('leaf', .42 + dx * .22 + dy * .34 + (hash((x >> 1) * 7 + (y >> 1) * 31) - .5) * .26, x, y); }); }
    },
    // 레벨 업·전직의 빛기둥
    beam(e, t) {
      const x0 = e.x - cx, R = e.r * Math.sin(Math.min(1, t * 1.15) * 3.1416) ** .5, y1 = e.y - cy; if (!(R > 0)) return;
      each(x0 - R, 0, x0 + R, y1, (x, y) => { const d = Math.abs(x + .5 - x0) / R, s = hash(Math.floor((x - x0) / 2) + e.seed) * .4 + .6 * hash(Math.floor((y + t * 500) / 11) * 3 + Math.floor((x - x0) / 3)); const v = d * .8 + s * .3; if (dith(x, y) < v * .95 - .1 + Math.max(0, t - .6)) return 0; return pick(e.pal, v * .85 - .1, x, y); });
    },
    orbit(e, t) { for (let i = 0; i < e.n; i++) { const a = i / e.n * 6.283 + t * e.life * e.spin, r = e.r * (e.inn ? 1 - t * t : Math.min(1, t * 3)); gear(e.x - cx + Math.cos(a) * r, e.y - cy + Math.sin(a) * r * .55, e.s * (e.inn ? 1 - t * .4 : 1), 8, a * 2, e.pal); } },
    girder(e, t) {   // 하늘에서 떨어지는 철골
      const k = PAL.cyan, y = e.y - cy - (t < .5 ? (1 - t * t * 4) * 330 : 0), x = e.x - cx, W = 11, H = 92; if (t > .5 && dith(x | 0, (t * 30) | 0) < 0) return;
      each(x - W, y - H, x + W, y, (X, Y) => { if (dith(X, Y) < (t - .62) * 2.7) return 0; const u = X - (x - W | 0), v = Y - (y - H | 0), edge = u < 3 || u > W * 2 - 4, dgl = Math.abs((v % 20) - u * 20 / (W * 2)) < 1.8 || Math.abs((v % 20) - 20 + u * 20 / (W * 2)) < 1.8; if (!edge && !dgl && v > 3 && v < H - 4) return dith(X, Y) < .3 ? k[5] : 0; return k[u < 1 || v < 1 ? 0 : u < 3 || v < 4 ? 1 : dgl ? 3 : 2]; });
      if (t < .5) for (let i = 0; i < 6; i++) line(x - W + i * 4, y - H - 6, x - W + i * 4, y - H - 20 - hash(i + e.seed) * 40, k[3 + (i & 1)]);
    },
    crate(e, t) {   // 낙하산을 단 보급 상자
      const y = e.y - cy - (1 - Math.min(1, t * 1.1)) ** 1 * 170, x = e.x - cx, k = PAL.wood; if (t < .9) each(x - 20, y - 46, x + 20, y - 28, (X, Y) => { const u = (X + .5 - x) / 20, v = (Y - y + 28) / 18; return u * u + v * v < 1 ? PAL.fire[((X - x + 20) / 8 | 0) % 2 ? 0 : 3] : 0; }); if (t < .9) for (const s of [-1, 1]) line(x + s * 18, y - 28, x + s * 8, y - 18, PAL.steam[2]); each(x - 10, y - 19, x + 10, y, (X, Y) => Math.abs(X + .5 - x) > 8.6 || Y < y - 17.6 || Y > y - 2 ? k[5] : Math.abs(X + .5 - x) < 1.5 ? k[4] : (Y | 0) % 6 ? k[2] : k[3]);
    },
    blade(e, t) {   // 돌아가는 톱날
      const x0 = e.x - cx, y0 = e.y - cy, r = e.r, a0 = t * 5 + e.seed; each(x0 - r - 3, y0 - r - 3, x0 + r + 3, y0 + r + 3, (x, y) => { const dx = x + .5 - x0, dy = y + .5 - y0, d = Math.hypot(dx, dy), a = ((Math.atan2(dy, dx) + a0) / 6.2832 * 14 % 1 + 1) % 1, R = r + (1 - a) * 4; if (d > R) return 0; if (d > R - 1.2) return PAL.steam[5]; if (d < 3) return PAL.steam[5]; if (d < 6) return PAL.gold[2]; return PAL.steam[d > r - 3 ? 0 : hash(Math.floor(a * 3 + d / 4)) > .6 ? 1 : 2]; });
    },
    hammer(e, t) {   // 하늘에서 내려오는 거대한 증기 망치
      const y = e.y - cy - (t < .36 ? (1 - (t / .36) ** 3) * 420 : 0), x = e.x - cx, P = [PAL.gold, PAL.hot], W = 74, H = 66; if (t > .6 && dith((t * 99) | 0, 0) < 0) return;
      each(x - W, y - H - 330, x + W, y, (X, Y) => { if (dith(X, Y) < (t - .66) * 3) return 0; const u = X + .5 - x, v = y - Y, a = Math.abs(u); if (v > H) { if (a > 8) return 0; return PAL.steam[a > 6.6 ? 5 : u < -3 ? 1 : u < 2 ? 2 : 4]; } const cap = a > 54, rx = cap ? W : 56; if (cap && (v < 1 || v > H - 2 || a > W - 1.4)) return PAL.gold[5]; if (!cap && (v < 5 || v > H - 5)) return 0; if (!cap && (v < 6.5 || v > H - 6.5)) return PAL.gold[5]; if (Math.abs(a - 55) < 1.4 || Math.abs(a - 34) < 1) return PAL.gold[5];
        const d = Math.hypot(u, v - H / 2); if (d < 22) { if (d > 19.5) return PAL.gold[5]; const an = Math.atan2(v - H / 2, u) + t * 9, tooth = d < 15 + (Math.cos(an * 8) > 0 ? 3 : 0); return tooth ? (d < 6 ? PAL.hot[0] : pick('hot', d / 24, X, Y)) : PAL.gold[5]; }
        if (a > 40 && a < 48 && Math.abs(((v + 4) % 14) - 7) < 2.3) return PAL.gold[1]; return pick('gold', .3 + (1 - v / H) * .55 + (cap ? .08 : 0) + (u / W) * .1 + (v > H - 14 ? -.18 : 0), X, Y); });
    },
    shard(e, t) { const s = t * e.life, x = e.x + e.vx * s - cx, y = e.y + e.vy * s + e.g * s * s / 2 - cy, a = e.rot + s * e.spin, r = e.r * (1 - t * .5), k = PAL[e.pal], p = [0, 2.2, 4.1].map(o => [x + Math.cos(a + o) * r, y + Math.sin(a + o) * r]); for (let i = 0; i < 3; i++) line(...p[i], ...p[(i + 1) % 3], k[Math.min(5, 1 + t * 4 | 0)]); },
  };
  const S0 = (x, y, k) => { for (let i = -2; i <= 2; i++) { px(x + i, y, k[0]); px(x, y + i, k[0]); } };
  function gear(x0, y0, r, n, rot, pal) {
    each(x0 - r, y0 - r, x0 + r, y0 + r, (x, y) => { const dx = x + .5 - x0, dy = y + .5 - y0, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx) + rot, R = Math.cos(a * n) > 0 ? r : r * .78; if (d > R || d < r * .26) return 0; if (d > R - 1.1) return PAL[pal][5]; if (r > 9 && d < r * .62 && d > r * .4 && Math.cos(a * 4) > .1) return PAL[pal][5]; return pick(pal, .42 + (dx + dy) / r * .28, x, y); });
  }
  const add = (type, o) => { const e = { type, t: 0, life: .4, seed: Math.random() * 99, delay: 0, front: true, ...o }; list.push(e); return e; };
  const many = (n, type, fn) => { for (let i = 0; i < n; i++) add(type, fn(i, i / n)); };
  return {
    PAL, size, add, many, rnd, hash, dith, px, line, each, gear, pick, get buf() { return buf; }, get count() { return list.length; }, clear() { list = []; },
    cam(x, y) { cx = x; cy = y; }, mark() { dirty = true; },
    step(dt) { for (const e of list) if (e.delay > 0) e.delay -= dt; else { if (e.follow) { e.x = e.follow.x + (e.ox || 0); e.y = e.follow.y + (e.oy || 0); } e.t += dt / e.life; } list = list.filter(e => e.t < 1); },
    draw(ctx, front) { for (const e of list) if (e.delay <= 0 && e.front === front) { S[e.type](e, e.t); dirty = true; } if (dirty) { g.putImageData(img, 0, 0); ctx.drawImage(cv, 0, 0); buf.fill(0); dirty = false; } },
    // 자주 쓰는 묶음
    sparks(x, y, n, pal, sp = 170, dir = null, wide = 6.28) { many(n, 'spark', () => { const a = dir === null ? rnd(0, 6.28) : dir + rnd(-wide / 2, wide / 2), v = rnd(.35, 1) * sp; return { x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 420, len: rnd(3, 8), pal, life: rnd(.22, .5) }; }); },
    steam(x, y, n, sp = 40, r = 9, pal = 'steam') { many(n, 'puff', () => { const a = rnd(0, 6.28); return { x: x + rnd(-4, 4), y: y + rnd(-3, 3), vx: Math.cos(a) * sp * rnd(.3, 1), vy: Math.sin(a) * sp * .5 - sp * .35, r: rnd(.5, 1) * r, pal, life: rnd(.35, .75), front: Math.random() < .7 }; }); },
  };
})();
