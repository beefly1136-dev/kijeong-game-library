/* 어둠 속에서 눈을 뜨는 괴물. 화면 가득한 눈 하나를 셰이더로 그려요 */
(function () {
  'use strict';
  const T = THREE, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k, ease = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
  const FS = `
    precision highp float; uniform vec2 R, G; uniform float t, op, pu, zm, lt, sq, sh; varying vec2 uv;
    float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    vec2 h2(vec2 p){ float n = h(p); return vec2(n, h(p + n + 3.1)); }
    float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
    float fb(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 5; i++) { s += a * n(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= .5; } return s; }
    float ck(vec2 p){ vec2 i = floor(p), f = fract(p); float a = 9., b = 9.; for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 g = vec2(x, y), d = g + h2(i + g) - f; float q = dot(d, d); if (q < a) { b = a; a = q; } else if (q < b) b = q; } return sqrt(b) - sqrt(a); }
    float vein(vec2 p){ vec2 w = p + .35 * vec2(fb(p * 1.7), fb(p * 1.7 + 9.)); float r = 1. - abs(2. * n(w * vec2(1., 3.2)) - 1.); return pow(r, 9.) + .7 * pow(1. - abs(2. * n(w * vec2(2.1, 7.) + 4.) - 1.), 12.); }
    float up(float x){ float a = clamp(1. - x * x, 0., 1.); return op * (.62 * pow(a, .72) * (1. - .12 * x) - .13 * a * smoothstep(-.9, .9, x) * smoothstep(.0, .5, op)) + .05 * x; }
    float lo(float x){ float a = clamp(1. - x * x, 0., 1.); return -op * .40 * pow(a, .85) * (1. + .16 * x) + .05 * x; }
    /* 눈꺼풀 선까지의 거리와 방향 */
    vec3 lid(vec2 p){ float s = step(.05 * clamp(p.x, -1., 1.), p.y), b = 9.; vec2 q = vec2(-1., -.05), n = vec2(1., 0.); for (int i = 1; i < 11; i++) { float x = -cos(float(i) * .314159); vec2 r = vec2(x, s > .5 ? up(x) : lo(x)), e = r - q, v = p - q; v -= e * clamp(dot(v, e) / max(dot(e, e), 1e-6), 0., 1.); float l = dot(v, v); if (l < b) { b = l; n = v; } q = r; } b = sqrt(b); return vec3(b, n / max(b, 1e-4)); }
    /* 살갗 높이: 눈을 감싸는 굵은 주름, 처진 살, 잔주름, 땀구멍, 혹 */
    float ridge(float v){ v = abs(fract(v) - .5) * 2.; return 1. - v * v; }
    float bump(vec2 p, float s, float r){ vec2 q = p * s, i = floor(q), f = fract(q); float o = 0.; for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 g = vec2(x, y), c = h2(i + g); if (c.x > .52) continue; float d = length(g + .2 + .6 * c - f) / (r * (.5 + c.y)); o = max(o, 1. - smoothstep(0., 1., d)); } return o; }
    float ht(vec2 p, float d){
      vec2 w = p + .16 * vec2(fb(p * 1.3 + 2.), fb(p * 1.3 + 8.)); float ang = atan(w.y, abs(w.x) + .02), top = smoothstep(-.1, .25, p.y), side = smoothstep(.75, 1.5, abs(p.x));
      float warp = fb(p * 2.1) * 1.1 + .25 * sin(ang * 3. + p.x), big = ridge(pow(d + .02, .72) * 3.1 - warp * .55), k = exp(-d * 1.25);
      float o = .62 * smoothstep(.0, 1., big) * k * (.65 + .5 * side + .25 * top);
      o += .55 * exp(-pow((d - .20 - .05 * sin(p.x * 2.4)) * 9., 2.)) * (1. - .55 * top);              /* 눈 밑 처진 살 */
      o += .75 * smoothstep(.30, .78, p.y - .10 * p.x * p.x + .10 * fb(p * 2.)) * (1. - .5 * smoothstep(.9, 1.5, p.y));   /* 눈두덩 뼈 */
      float crow = ridge(ang * 5.5 + fb(p * 3.) * 1.6 + d * .8); o += .30 * pow(crow, 3.) * side * exp(-max(d - .1, 0.) * 1.1);   /* 눈꼬리 주름 */
      vec2 a = vec2(ang * 1.7 + p.x * 1.5, d * 9.); o += .20 * fb(a * vec2(1.3, 1.7) + warp) + .035 * fb(a * vec2(4., 6.));                    /* 눈을 따라 도는 잔주름 */
      o += .34 * fb(p * 1.9 + 4.) + .06 * n(p * 34.) - .055 * bump(p, 26., .34) + .26 * bump(p + 3., 3.1, .30) + .10 * bump(p + 9., 9., .36);
      return o; }
    void main(){
      vec2 p = (uv - .5) * vec2(R.x / R.y, 1.) * 2.25 / zm; p += sh * vec2(sin(t * 71.), cos(t * 83.)) * .03; p = mat2(.995, .10, -.10, .995) * p; if (R.x < R.y) p *= 1. ;
      float u = up(p.x), l = lo(p.x), inn = min(u - p.y, p.y - l);
      vec3 c;
      if (abs(p.x) < 1. && inn > 0.) {
        vec2 e = p - vec2(0., .06), q = e - G; float rr = length(e) / 1.08, z = sqrt(max(0., 1. - rr * rr)); vec3 N = normalize(vec3(e * .9, z + .15));
        float a = atan(q.y, q.x), r = length(q * vec2(1., 1. / (.6 + .4 * z)));
        vec3 sc = mix(vec3(.44, .37, .25), vec3(.34, .13, .07), smoothstep(.35, 1.0, length(e * vec2(1., 1.5)))); sc *= .78 + .3 * fb(p * 9.); vec2 vp = vec2(a * 2.6, r * 1.5); float side = smoothstep(.36, .8, r);
        float v = vein(vec2(p.x * 2.2 + sign(p.x) * 3., p.y * 3.4)) * smoothstep(.34, .72, r) + .6 * vein(vec2(p.x * 5. , p.y * 7.) + 7.) * side; sc = mix(sc, vec3(.30, .015, .008), clamp(v * 1.35, 0., .95)); sc = mix(sc, vec3(.40, .06, .03), side * .28);
        float fr = .40; float fib = fb(vec2(a * 13., r * 5.)) * .6 + n(vec2(a * 46., r * 9.)) * .4, cr = fb(vec2(a * 6. + 2., r * 16.)); vec3 ir = mix(vec3(.92, .48, .04), vec3(.55, .09, .01), smoothstep(.10, .38, r + (cr - .5) * .12)); ir *= .35 + 1.35 * pow(fib, 1.25); ir = mix(ir, vec3(1., .82, .25), smoothstep(.10, .0, abs(r - .15 - .05 * (fib - .5))) * .45); ir *= 1. - .85 * smoothstep(.31, .40, r); ir *= .75 + .5 * smoothstep(.2, -.35, q.y);
        float w = pu * .20 * sqrt(max(0., 1. - pow(q.y / .355, 2.))) + .004, pp = smoothstep(.018, -.012, abs(q.x) - w * (1. + .10 * (n(vec2(q.y * 30., 2.)) - .5))) * smoothstep(.36, .33, abs(q.y)); ir = mix(ir, vec3(.0015, .0004, .0004), pp);
        c = mix(ir, sc, smoothstep(fr - .025, fr + .018, r)); float ring = smoothstep(.06, 0., abs(r - fr)); c *= 1. - .55 * ring;
        c *= .30 + .85 * pow(max(dot(N, normalize(vec3(-.25, .35, .9))), 0.), 1.2); c *= 1. - .82 * exp(-(u - p.y) * 7.5); c *= 1. - .5 * exp(-(p.y - l) * 13.); c *= 1. - .5 * smoothstep(.72, 1., abs(p.x));
        vec2 s1 = e - vec2(-.17, .2) - G * .35; float gl = smoothstep(.085, .05, length(s1 * vec2(1., 1.25)) + .02 * n(s1 * 40.)); gl += .35 * smoothstep(.035, .015, length(e - vec2(.21, -.13) - G * .35)); gl += .22 * smoothstep(.03, .0, abs(p.y - l - .028)) * fb(vec2(p.x * 20., 1.)); c += vec3(1., .93, .78) * gl * smoothstep(.02, .10, u - p.y); c *= 1.25;
      } else {
        /* 핏기 없는 잿빛 살. 얇은 눈꺼풀은 붉고, 살 속으로 핏줄이 비치고, 땀에 젖어 번들거려요 */
        vec3 L = lid(p); float d = L.x, e = .005, a = ht(p, d), b = ht(p + vec2(e, 0.), d + e * L.y), g = ht(p + vec2(0., e), d + e * L.z);
        vec3 N = normalize(vec3((a - b) / e * .15, (a - g) / e * .15, 1.)), Ld = normalize(vec3(-.45, .62, .62)); float df = max(dot(N, Ld), 0.), wrap = max((dot(N, Ld) + .35) / 1.35, 0.), sp = pow(max(dot(N, normalize(Ld + vec3(0., 0., 1.))), 0.), 46.), cav = smoothstep(.15, .95, a);
        float mot = fb(p * 2.6 + 1.), v2 = vein(p * vec2(1.1, .8) + 2.) * .8 + vein(p.yx * vec2(1.3, .9) + 6.) * .6;
        c = mix(vec3(.30, .29, .305), vec3(.46, .415, .39), mot); c = mix(c, vec3(.20, .235, .235), smoothstep(.45, .75, fb(p * 1.5 + 11.)) * .6); c = mix(c, vec3(.36, .20, .17), smoothstep(.56, .74, fb(p * 5. + 3.)) * .45);
        c = mix(c, vec3(.17, .06, .15), clamp(v2 * (.60 + .5 * exp(-d * 2.)), 0., .62)); c = mix(c, vec3(.45, .10, .075), exp(-d * 6.5) * .72); c = mix(c, vec3(.17, .10, .13), .55 * exp(-pow((d - .24) * 5.5, 2.)));
        c = mix(c, vec3(.13, .09, .075), .6 * bump(p + 9., 9., .24)); c *= mix(vec3(.30, .16, .16), vec3(1.), cav);
        c = c * (.12 + 1.5 * mix(vec3(df), vec3(wrap, wrap * .82, wrap * .8), .6)); c += vec3(.75, .8, .85) * sp * (.10 + .34 * n(p * 19.)) * (.4 + .9 * exp(-d * 1.8));
        float rim = smoothstep(.05, .0, d); c = mix(c, vec3(.42, .11, .085) * (.45 + .8 * df + .35 * n(p * vec2(30., 9.))), rim * .85); c += vec3(1., .86, .78) * smoothstep(.013, .0, abs(d - .019)) * .30 * n(vec2(p.x * 24., 3.));
        c *= 1. - .62 * exp(-pow((p.y - u - .13 - .05 * p.x * p.x) * 13., 2.)) * smoothstep(1.15, .7, abs(p.x)) * step(0., p.y);   /* 쌍꺼풀처럼 접힌 깊은 골 */
        c *= mix(1.05, .16, smoothstep(.55, 2.0, length(p * vec2(.74, 1.0) - vec2(-.10, .10))));
      }
      float vg = smoothstep(1.75, .25, length((uv - .5) * vec2(R.x / R.y, 1.) * 1.7)); c *= vg * lt; c += (h(uv * R + t) - .5) * .012 * lt; gl_FragColor = vec4(pow(max(c, 0.), vec3(1. / 2.2)), 1.);
    }`;
  /* 천천히 뜨고, 두리번거리다, 이쪽을 보고, 달려들어요 */
  window.Eye = function (view, o) {
    const m = new T.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 uv_; varying vec2 uv; void main(){ uv = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }'.replace('varying vec2 uv_; ', '').replace(/\buv\b/g, 'vv'), fragmentShader: FS.replace(/\buv\b/g, 'vv'), uniforms: { R: { value: new T.Vector2(1, 1) }, G: { value: new T.Vector2() }, t: { value: 0 }, op: { value: 0 }, pu: { value: 1 }, zm: { value: 1 }, lt: { value: 0 }, sq: { value: 0 }, sh: { value: 0 } } });
    const s = new T.Scene(), q = new T.Mesh(new T.PlaneGeometry(2, 2), m), c = new T.Camera(), u = m.uniforms; q.frustumCulled = false; s.add(q); let t = 0, last = 0, done = false, gx = 0, gy = -0.1; const soft = o.soft, fired = {}; const at = (k, w, f) => { if (t >= w && !fired[k]) { fired[k] = 1; f && f(); } };
    const T_ = { end: soft ? 4.6 : 5.7 };
    const draw = () => { const w = view.w, h = view.h, asp = w / h; u.R.value.set(w, h); view.r.render(s, c); return asp; };
    const step = (now, dt) => {
      if (done) return; const T0 = performance.now(); if (!o.hold) { dt = last ? Math.min(0.25, (T0 - last) / 1000) : 0.016; last = T0; } t += dt; u.t.value = t; const beat = Math.pow(Math.max(0, Math.sin(t * 7.2)), 8) * 0.02;
      let op = 0, pu = 0.95, zm = 0.92, lt = ease((t - 0.35) / 0.9) * 0.9, sh = 0, G = [0, -0.12];
      op = 0.05 * ease((t - 0.4) / 0.5) + 0.36 * ease((t - 0.9) / 1.0); if (t > 1.55 && t < 1.68) op *= 0.25; if (t > 1.9) G = [-0.42, 0.0]; if (t > 2.45) G = [0.44, -0.05]; if (t > 3.0) { G = [0, 0]; pu = 0.95 - 0.78 * ease((t - 3.02) / 0.16); op += 0.12 * ease((t - 3.0) / 0.12); } if (t > 3.9 && !soft) { const k = ease((t - 3.9) / 0.14); op += 0.62 * k; pu = 0.17 + 0.09 * Math.sin(t * 40); zm = 0.92 + 0.22 * k + 1.9 * Math.pow(clamp((t - 4.55) / 1.0, 0, 1), 2.4); sh = k * (1 + 2 * clamp(t - 4.5, 0, 1)); lt = 1.1; if (t > 5.42) lt = 0; } else if (soft && t > 4.1) lt = 0.9 * (1 - ease((t - 4.1) / 0.4));
      const k = 1 - Math.exp(-dt * 26); gx = mix(gx, G[0], k); gy = mix(gy, G[1], k); u.G.value.set(gx + Math.sin(t * 31) * 0.004, gy + Math.sin(t * 27) * 0.003); u.op.value = op; u.pu.value = pu + beat; u.zm.value = zm * (1 + beat * 0.4) * (view.w < view.h ? 0.62 : 1); u.lt.value = lt; u.sh.value = soft ? 0 : sh; draw();
      if (o.on) { at('b1', 0.5, () => o.on('beat')); at('open', 0.95, () => o.on('open')); at('b2', 1.6, () => o.on('beat')); at('l', 1.9, () => o.on('dart')); at('r', 2.45, () => o.on('dart')); at('b3', 2.7, () => o.on('beat')); at('snap', 3.0, () => o.on('snap')); if (!soft) at('roar', 3.88, () => o.on('roar')); }
      if (t >= T_.end) { done = true; view.over = null; q.geometry.dispose(); m.dispose(); o.then && o.then(); }
    };
    view.over = step; return { stop() { done = true; if (view.over === step) view.over = null; }, seek(v) { t = v; }, step };
  };
})();
