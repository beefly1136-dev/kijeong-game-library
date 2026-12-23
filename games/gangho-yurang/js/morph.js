'use strict';
// =====================================================================
//  강호유랑 — morph: 자세 그림 두 장 사이를 실제로 움직여 이어 준다 (WebGL2)
//  assets/mf/<sprite>.webp : 자세 쌍마다 미리 뽑아 둔 움직임 지도 (어느 점이 어디로 가는지)
//  assets/flow.js          : 쌍 → [지도 번호, 최대 이동량]
//  두 그림을 각자 움직임 방향으로 휘어 겹치므로 t=0.3 같은 중간 자세가 흐려지지 않고 나온다.
// =====================================================================
(function (G) {
  const ICED = { c: [0.50, 0.80, 1.0], hi: 1.3, band: 1, cloth: 0.95 }, CHILL = { c: [0.56, 0.78, 0.94], hi: 1.1, band: 0.35, cloth: 0.34 }; // 얼음에 갇힌 몸 · 한기 든 몸
  const X0 = -640, Y0 = -960, WW = 1280, WH = 1024; // 월드 창 (발밑이 0,0 · 오른쪽을 봄)
  const VS = `#version 300 es
  precision highp float; layout(location=0) in vec2 c; uniform vec2 Y; out vec2 w; out vec2 u;
  void main(){ u=c*.5+.5; w=vec2(${X0}.+u.x*${WW}.,${Y0}.+(1.-u.y)*${WH}.); gl_Position=vec4(c,0.,1.); }`;
  const FS = `#version 300 es
  precision highp float; precision highp int; in vec2 w; in vec2 u; out vec4 o;
  uniform sampler2D TA,TB,FL; uniform vec4 Ra,Rb; uniform vec3 FM; uniform ivec2 FI; uniform vec2 fl; uniform float t,blur,sc,T,sway,lean,sw,mir; uniform vec4 tint; uniform vec3 tc; uniform int nb;
  vec4 smp(sampler2D s,vec4 R,float f,vec2 p){ p.x*=f; vec2 q=(p-R.xy)*R.zw; if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)return vec4(0.); return texture(s,q); }
  float fc(int n,vec2 q){ n+=FI.x*5; ivec2 c=ivec2(n%FI.y,n/FI.y); return texture(FL,(vec2(c)+q)*FM.xy).r; }
  vec4 at(vec2 p,float t){
    if(sc<=0.){ return t<.5?smp(TA,Ra,fl.x,p):smp(TB,Rb,fl.y,p); }
    vec2 q=vec2((p.x*mir-(${X0}.))/${WW}.,(p.y-(${Y0}.))/${WH}.); q=clamp(q,.012,.988);
    vec2 fa=(vec2(fc(0,q),fc(1,q))*255.-128.)/127.*sc,fb=(vec2(fc(2,q),fc(3,q))*255.-128.)/127.*sc; float M=clamp(fc(4,q),.03,.97);
    fa.x*=mir; fb.x*=mir; if(sw>.5){ vec2 z=fa; fa=fb; fb=z; M=1.-M; }
    vec4 ca=smp(TA,Ra,fl.x,p+fa*2.*t),cb=smp(TB,Rb,fl.y,p+fb*2.*(1.-t)); float k=smoothstep(.16,.84,t); float e=(1.-k)*M/((1.-k)*M+k*(1.-M)+1e-5);
    vec4 c=mix(cb,ca,e); float al=smoothstep(.12,.82,c.a); float mx=max(ca.a,cb.a); al=mix(c.a,al,step(.001,c.a)*smoothstep(0.,.12,t)*smoothstep(1.,.88,t)); return c.a>.002?vec4(c.rgb/c.a*al,al):vec4(0.); }
  void main(){ vec2 p=w; float h=clamp(-p.y/440.,0.,1.6);
    // 옷자락 · 머리카락: 몸 중심에서 멀수록 바람에 살짝 흔들리고, 움직이면 늦게 따라온다
    float far=smoothstep(26.,150.,abs(p.x)); float ph=p.y*.021+p.x*.012-T*.075; p.x+=lean*pow(h,1.35)*.32; p.x-=lean*far*max(0.,1.-abs(h-.55)); far*=smoothstep(.02,.22,h); p.y+=sin(ph)*sway*.55*far; p.x+=cos(ph*.8+1.7)*sway*.8*far;
    vec4 c=vec4(0.); if(nb<=1)c=at(p,t); else { float n=0.; for(int i=0;i<5;i++){ if(i>=nb)break; float k=float(i)/float(nb-1); float wt=.35+.65*k; c+=at(p,clamp(t-blur*(1.-k),0.,1.))*wt; n+=wt; } c/=n; }
    if(tint.w>0.&&c.a>.003){ // 같은 문파 2P: 옷과 붉은 띠만 다른 색 옷감으로. 피부 · 흰 칼 · 검은 머리는 그대로
      vec3 r=c.rgb/c.a; float mx=max(r.r,max(r.g,r.b)),mn=min(r.r,min(r.g,r.b)),L=dot(r,vec3(.3,.59,.11)),s=(mx-mn)/max(mx,.02);
      float skin=smoothstep(.42,.6,L)*step(r.b,r.g+.015)*step(r.g,r.r+.01)*smoothstep(.60,.42,s);
      float sat_=smoothstep(.28,.55,s)*smoothstep(.06,.16,mx);           // 원래 색이 있던 천 (붉은 띠 · 청록 · 연푸른 옷)
      float mid=smoothstep(.035,.16,L)*smoothstep(tint.x,tint.x-.22,L)*(1.-sat_); // 먹빛 옷감의 중간 밝기
      vec3 dye=tc*(L*1.55+.05); vec3 band=tc*(.35+1.35*mx); r=mix(r,band,sat_*tint.y*(1.-skin)); r=mix(r,mix(r,dye,.82),mid*tint.z*(1.-skin)); c.rgb=r*c.a; }
    o=c; }`;

  const M = G.morph = {
    ok: false, texs: new Map(), clock: 0, miss: {},
    init() { if (!this.ok && !this.dead) { this.start(); if (!this.ok) for (const n of [...(G.ALL_IMAGES || [])]) if (n.startsWith('mf/')) G.ALL_IMAGES.delete(n); } return this.ok; }, // 못 쓰는 기기에서는 움직임 지도를 받지 않는다
    start() {
      try {
        const cv = this.cv = G.makeCanvas(WW, WH), gl = this.gl = cv.getContext('webgl2', { failIfMajorPerformanceCaveat: !G.softGL, alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false });
        if (!gl || G.slowGL(gl)) { this.dead = true; return false; }
        cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.ok = false; this.texs.clear(); });
        cv.addEventListener('webglcontextrestored', () => this.setup());
        this.setup();
      } catch (e) { console.warn('자세 잇기를 켜지 못함', e); this.dead = true; }
    },
    setup() {
      const gl = this.gl, sh = (ty, s) => { const x = gl.createShader(ty); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(x)); return x; };
      const p = this.p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { this.dead = true; return; }
      gl.useProgram(p); this.u = {}; for (const n of ['TA', 'TB', 'FL', 'Ra', 'Rb', 'FM', 'FI', 'fl', 't', 'blur', 'sc', 'T', 'sway', 'lean', 'sw', 'mir', 'tint', 'tc', 'nb']) this.u[n] = gl.getUniformLocation(p, n);
      gl.uniform1i(this.u.TA, 0); gl.uniform1i(this.u.TB, 1); gl.uniform1i(this.u.FL, 2);
      const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.disable(gl.BLEND); gl.clearColor(0, 0, 0, 0); this.texs.clear(); gl.viewport(0, 0, 2, 2); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); this.ok = true; // 첫 그리기를 미리 해 두어 싸움 중 멈칫하지 않게
    },
    // 그림 한 장을 텍스처로. 오래 안 쓴 것부터 버린다
    tex(key, src, flow) {
      const gl = this.gl; let e = this.texs.get(key);
      if (e && e.src === src) { e.c = ++this.clock; return e.t; }
      if (e) gl.deleteTexture(e.t);
      const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !flow); if (flow) gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
      if (flow) gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, src); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.BROWSER_DEFAULT_WEBGL);
      if (!flow) gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, flow ? gl.LINEAR : gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      this.texs.set(key, { t, src, c: ++this.clock });
      const lim = G.isTouch ? 64 : 124;
      if (this.texs.size > lim) { const old = [...this.texs.entries()].filter((e) => !e[0].startsWith('mf') || !G.img['mf/' + e[0].slice(2)]).sort((a, b) => a[1].c - b[1].c).slice(0, 10); for (const [k, v] of old) { gl.deleteTexture(v.t); this.texs.delete(k); } }
      return t;
    },
    // 싸움이 시작되기 전에 그림을 미리 그래픽카드에 올려 둔다 (첫 동작이 멈칫하지 않게). 한 번에 몇 장씩 나눠서.
    warmQ: [],
    warm(sp) { const im = G.img['atl/' + sp], fi = G.img['mf/' + sp]; if (!im || !im.frames) return; if (fi) this.tex('mf' + sp, fi, true); im.frames.forEach((fr, i) => { if (fr && this.warmQ.length < 120) this.warmQ.push([sp, i]); }); },
    warmStep(n = 2) { while (n-- > 0 && this.warmQ.length) { const [sp, i] = this.warmQ.shift(), im = G.img['atl/' + sp]; if (im && im.frames && im.frames[i] && !this.texs.has(sp + i)) this.tex(sp + i, im.frames[i]); } },
    pair(sp, a, b, rel) {
      const fm = (G.FLOW_META || {})[sp]; if (!fm) return null;
      let e = fm.p[a + ',' + b + ',' + rel]; if (e) return { i: e[0], s: e[1], sw: 0, fm };
      e = fm.p[b + ',' + a + ',' + rel]; if (e) return { i: e[0], s: e[1], sw: 1, fm };
      return null;
    },
    rect(f, m, s) { const S = f.spScale / (f.sect.size || 1) * (m.k || 1), ax = m.wx ?? (s === 3 ? m.cx : m.fx); return [-ax * S, -m.by * S, 1 / (m.w * S), 1 / (m.h * S)]; },
    // 무인의 몸을 그려 캔버스를 돌려준다. q = 화질(월드 1 = 몇 픽셀)
    draw(f, mo, q) {
      const sp = f.sect.sprite || f.sect.key, img = G.img['atl/' + sp]; if (!img || !img.frames) return null;
      const a = f.realS(mo.a), b = f.realS(mo.b), ma = f.meta[a], mb = f.meta[b], ia = img.frames[a], ib = img.frames[b]; if (!ma || !mb || !ia || !ib) return null;
      const gl = this.gl, U = this.u, rel = mo.fa !== mo.fb ? 1 : 0; let t = mo.t;
      const ty = a === b && !rel ? null : this.pair(sp, a, b, rel), fi = ty && G.img['mf/' + sp];
      if (a !== b && !ty && t > 0 && t < 1) { const k = sp + ':' + a + ',' + b + ',' + rel; this.miss[k] = (this.miss[k] || 0) + 1; }
      const w = Math.max(2, Math.min(this.cv.width, Math.round(WW * q))), h = Math.max(2, Math.min(this.cv.height, Math.round(WH * q)));
      gl.viewport(0, this.cv.height - h, w, h);
      gl.useProgram(this.p); const TA = this.tex(sp + a, ia), TB = this.tex(sp + b, ib), TF = fi ? this.tex('mf' + sp, fi, true) : TA;
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, TA); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, TB); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, TF);
      gl.uniform4fv(U.Ra, this.rect(f, ma, a)); gl.uniform4fv(U.Rb, this.rect(f, mb, b)); gl.uniform2f(U.fl, mo.fa ? -1 : 1, mo.fb ? -1 : 1);
      if (fi) { const c = ty.fm.c, tw = ty.fm.w, th = ty.fm.h, W = fi.width, H = fi.height; gl.uniform3f(U.FM, tw / W, th / H, 0); gl.uniform2i(U.FI, ty.i, c); gl.uniform1f(U.sw, ty.sw);
        // 뒤집어 저장된 쌍(sw)은 b 가 기준이므로 거울 여부도 b 를 따른다
        gl.uniform1f(U.mir, (ty.sw ? mo.fb : mo.fa) ? -1 : 1); }
      const live = fi ? 1 : 0; gl.uniform1f(U.sc, live ? ty.s : 0); if (!live && a !== b) t = t < 0.5 ? 0 : 1;
      const bl = live && mo.pt !== t ? mo.blur || 0 : 0; // 멈춘 순간(타격 정지)에는 또렷하게
      gl.uniform1f(U.t, t); gl.uniform1f(U.blur, bl); gl.uniform1i(U.nb, bl > 0.05 ? (G.isTouch ? 3 : 5) : 1);
      gl.uniform1f(U.T, f.swayT ?? f.clock); gl.uniform1f(U.sway, f.swayA || 0); gl.uniform1f(U.lean, f.leanX || 0);
      const d = f.iceT > 0 ? ICED : f.chillT > 0 && !f.dye ? CHILL : f.dye; if (d) { gl.uniform4f(U.tint, d.hi, d.band, d.cloth, 1); gl.uniform3fv(U.tc, d.c); } else gl.uniform4f(U.tint, 0, 0, 0, 0);
      gl.enable(gl.SCISSOR_TEST); gl.scissor(0, this.cv.height - h, w, h); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.disable(gl.SCISSOR_TEST);
      this.warmStep(); this.vw = w; this.vh = h; return this.cv;
    },
    X0, Y0, WW, WH,
  };
})(window.G);
// 같은 문파끼리 붙을 때 2P 옷 색 (hi: 이보다 밝은 곳은 안 물들임 · band: 띠 · cloth: 옷감에 물드는 정도)
(function (G) {
  const D = {
    hwasan: { name: '쪽빛', c: [0.30, 0.42, 0.66], hi: 0.62, band: 1, cloth: 0.75 },
    jongnam: { name: '먹청', c: [0.40, 0.52, 0.62], hi: 0.80, band: 1, cloth: 0.70 },
    paeng: { name: '솔빛', c: [0.36, 0.47, 0.36], hi: 0.60, band: 1, cloth: 0.70 },
    sorim: { name: '황토', c: [0.66, 0.46, 0.24], hi: 0.50, band: 1, cloth: 0.75 },
    dang: { name: '자줏빛', c: [0.44, 0.34, 0.58], hi: 0.60, band: 1, cloth: 0.75 },
    emei: { name: '매화빛', c: [0.80, 0.56, 0.62], hi: 0.97, band: 0.8, cloth: 0.42 },
    binggung: { name: '자줏빛', c: [0.62, 0.52, 0.80], hi: 0.97, band: 0.9, cloth: 0.45 },
    jegal: { name: '밤빛', c: [0.56, 0.32, 0.34], hi: 0.70, band: 0.9, cloth: 0.70 },
  };
  // 원수들
  D.gwisu = { name: '쪽빛', c: [0.30, 0.42, 0.56], hi: 0.60, band: 1, cloth: 0.62 };
  D.hyeoldo = { name: '먹청', c: [0.32, 0.46, 0.60], hi: 0.42, band: 1, cloth: 0.5 };
  D.muhyeong = { name: '쪽빛', c: [0.36, 0.50, 0.68], hi: 0.86, band: 1, cloth: 0.55 };
  D.rujoo = { name: '자줏빛', c: [0.44, 0.34, 0.58], hi: 0.60, band: 1, cloth: 0.7 };
  D.heukmak = { name: '쪽빛', c: [0.36, 0.50, 0.68], hi: 0.80, band: 1, cloth: 0.5 };
  // 큰 그림(대치 · 승리 화면)에도 똑같은 염색을 한 번만 입혀 둔다
  const done = new Map(), ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  G.dyedArt = (name, d) => {
    const im = G.img[name]; if (!im || !d) return im; if (done.has(name)) return done.get(name);
    const h = Math.min(1000, im.height), w = Math.round(im.width * h / im.height), c = G.makeCanvas(w, h), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, w, h);
    try {
      const id = x.getImageData(0, 0, w, h), p = id.data, [tr, tg, tb] = d.c;
      for (let i = 0; i < p.length; i += 4) { if (p[i + 3] < 3) continue; let r = p[i] / 255, g = p[i + 1] / 255, b = p[i + 2] / 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), L = r * 0.3 + g * 0.59 + b * 0.11, s = (mx - mn) / Math.max(mx, 0.02);
        const skin = ss(0.42, 0.6, L) * (b <= g + 0.015 ? 1 : 0) * (g <= r + 0.01 ? 1 : 0) * (1 - ss(0.42, 0.60, s)), sa = ss(0.28, 0.55, s) * ss(0.06, 0.16, mx), mid = ss(0.035, 0.16, L) * (1 - ss(d.hi - 0.22, d.hi, L)) * (1 - sa);
        const k1 = sa * d.band * (1 - skin), q = 0.35 + 1.35 * mx, k2 = mid * d.cloth * (1 - skin) * 0.82, l = L * 1.55 + 0.05;
        r += (tr * q - r) * k1; g += (tg * q - g) * k1; b += (tb * q - b) * k1; r += (tr * l - r) * k2; g += (tg * l - g) * k2; b += (tb * l - b) * k2;
        p[i] = r * 255; p[i + 1] = g * 255; p[i + 2] = b * 255; }
      x.putImageData(id, 0, 0);
    } catch (e) { return im; }
    if (done.size > 3) done.delete(done.keys().next().value);
    done.set(name, c); return c;
  };
  G.dyeOf = (sect) => D[sect.sprite || sect.key] || D.jongnam;
})(window.G);
