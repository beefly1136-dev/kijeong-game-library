'use strict';
// =====================================================================
//  강호유랑 — vfxart: 붓으로 그리는 큰 그림들 (뛰어드는 다섯 호랑이 · 내리누르는 손)
//  획을 코드로 그려 한 번 구워 두고, 이펙트 셰이더(vfx.js 의 tiger · palm 조각)가 먹빛을 입혀 쓴다.
//  손은 handart.js, 호랑이는 tigerart.js 의 획 데이터를 따라 그린다.
// =====================================================================
(function (G) {
  const V = G.vfx, H = () => G.HANDART;
  const NEED = { peng: ['tiger', 'tigers'], shaolin: ['palm'], gwisu: ['palmc'], heukmak: ['palmc'], binggung: ['ice', 'flake', 'icefloor'] }; // 이 문파가 나오는 판에서만 만든다
  const RECT = { palm: [0, 0, 1275, 720], palmc: [125, -80, 1055, 750] }; // 손 그림에서 쓰는 부분
  // 손톱: [끝, 방향, 길이, 굵기]
  const CLAW = [[222, 338, -0.85, -0.52, 92, 25], [434, 104, -0.16, -0.99, 104, 30], [619, 40, 0.10, -0.99, 108, 31], [822, 77, 0.44, -0.90, 104, 30], [1066, 420, 0.93, -0.36, 100, 32]];

  const ART = new Set(['tiger', 'tigers', 'palm', 'palmc', 'ice', 'icearc', 'icefrag', 'flake', 'snow', 'icefloor']), SRC = { icearc: 'ice', icefrag: 'ice', snow: 'flake' };
  const A = G.vfxart = {
    tx: {}, ty: {}, job: {}, make: {}, has: (k) => ART.has(k), // tx: 그림, ty: 딸린 그림(면의 방향 따위), make: iceart.js 가 더하는 만드는 법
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
    // 농담 단계별 윤곽을 옅은 먹부터 겹겹이 칠한다
    *lay(x, list, L, col) { let last = 0; for (let i = 0; i < list.length; i++) { const d = i + 1 < L.length ? (L[i] + L[i + 1]) / 2 : 0.96, a = (d - last) / (1 - last); last = d; const p = this.path(list[i]); yield; x.fillStyle = `rgba(${col},${a})`; x.fill(p, 'evenodd'); yield; } },
    *reds(x, list) { for (let i = 0; i < list.length; i++) { x.fillStyle = ['rgba(200,30,30,0.6)', 'rgba(215,16,16,0.75)', 'rgba(230,0,0,0.9)'][i]; x.fill(this.path(list[i]), 'evenodd'); yield; } },
    *palm() { yield* this.hand('palm'); }, *palmc() { yield* this.hand('palmc'); },
    *hand(key) {
      const D = H(), [rx, ry, rw, rh] = RECT[key], k = V.soft ? 0.62 : 1.2, c = G.makeCanvas(rw * k, rh * k), x = c.getContext('2d'); x.scale(k, k); x.translate(-rx, -ry);
      x.fillStyle = 'rgb(250,250,250)'; x.fill(this.path(D.hand), 'evenodd'); yield;
      yield* this.lay(x, D.ink, D.L, '6,6,6');
      if (key === 'palmc') for (const [X, Y, dx, dy, len, w] of CLAW) { // 손끝에서 휘어 나온 손톱
        const nx = -dy, ny = dx, bx = X - dx * 26, by = Y - dy * 26, tx = X + dx * len + nx * len * 0.16, ty = Y + dy * len + ny * len * 0.16;
        x.fillStyle = 'rgb(16,16,16)'; x.beginPath(); x.moveTo(bx + nx * w, by + ny * w); x.quadraticCurveTo(X + dx * len * 0.5 + nx * w * 1.15, Y + dy * len * 0.5 + ny * w * 1.15, tx, ty); x.quadraticCurveTo(X + dx * len * 0.45 - nx * w * 0.45, Y + dy * len * 0.45 - ny * w * 0.45, bx - nx * w, by - ny * w); x.quadraticCurveTo(X + dx * 6, Y + dy * 6, bx + nx * w, by + ny * w); x.fill();
        x.lineCap = 'round'; for (let i = 0; i < 6; i++) { const f = -0.55 + i * 0.2; x.strokeStyle = `rgba(190,190,190,${0.16 + (i % 3) * 0.14})`; x.lineWidth = 1 + (i % 2) * 1.2; x.beginPath(); x.moveTo(X + nx * w * f, Y + ny * w * f); x.quadraticCurveTo(X + dx * len * 0.4 + nx * w * (f * 0.8 + 0.2), Y + dy * len * 0.4 + ny * w * (f * 0.8 + 0.2), X + dx * len * (0.6 + (i % 3) * 0.1) + nx * w * (0.2 + f * 0.3), Y + dy * len * (0.6 + (i % 3) * 0.1) + ny * w * (0.2 + f * 0.3)); x.stroke(); }
      }
      if (key === 'palm') { yield* this.lay(x, D.cl, D.L, '6,6,6'); yield* this.reds(x, D.red); }
      yield; this.put(key, c);
    },
    // ----------------------------------------------------------- 호랑이: tiger = 맨 앞 한 마리, tigers = 뒤따르는 네 마리
    *tiger() { yield* this.beast('tiger'); }, *tigers() { yield* this.beast('tigers'); },
    *beast(key) {
      const D = G.TIGERART[key], k = V.soft ? 0.62 : 1.1, c = G.makeCanvas(D.w * k, D.h * k), x = c.getContext('2d'); x.scale(k, k);
      x.fillStyle = 'rgb(250,250,250)'; x.fill(this.path(D.body), 'evenodd'); yield; yield* this.lay(x, D.ink, D.L, '6,6,6'); yield* this.reds(x, D.red); this.put(key, c);
    },
    // 조금씩 나눠 만든다 (한 번에 6밀리초쯤). 다 되기 전에 쓰이면 그 조각은 그리지 않는다
    warm(k) {
      k = SRC[k] || k; if (!V.gl || !V.vao || this.tx[k] || this.job[k]) return; const gen = V.tx0;
      const step = () => {
        if (V.gl.isContextLost() || V.tx0 !== gen) { delete this.job[k]; return; }
        try { const it = this.job[k].it || (this.job[k].it = (this[k] || this.make[k]).call(this)), end = performance.now() + 6; let d, v; do { const q = it.next(); d = q.done; v = q.value; } while (!d && v !== 1 && performance.now() < end); if (d) delete this.job[k]; else setTimeout(step, 4); }
        catch (e) { console.warn('붓 그림을 만들지 못함', e); }
      };
      this.job[k] = {}; setTimeout(step, 0);
    },
    need(sect) { for (const k of NEED[sect.key] || NEED[{ paeng: 'peng', sorim: 'shaolin' }[sect.sprite] || sect.sprite] || []) this.warm(k); },
    reset() { this.tx = {}; this.ty = {}; this.job = {}; },
  };
})(window.G);
