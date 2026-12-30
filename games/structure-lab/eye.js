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
    float ht(vec2 p, float d){ float k = exp(-d * 2.1); vec2 q = vec2(atan(p.y, p.x) * 1.7, d); float r = .52 * sin(d * 30. / (1. + d * 2.2) + fb(p * 3.) * 5.) * k; return r * .5 + fb(p * 5.) * .55 + smoothstep(.0, .11, ck(p * 5.5 + fb(p * 3.) * .8)) * .32 + smoothstep(0., .16, ck(p * 15.)) * .13; }
    void main(){
      vec2 p = (uv - .5) * vec2(R.x / R.y, 1.) * 2.25 / zm; p += sh * vec2(sin(t * 71.), cos(t * 83.)) * .03; p = mat2(.995, .10, -.10, .995) * p; if (R.x < R.y) p *= 1. ;
      float u = up(p.x), l = lo(p.x), inn = min(u - p.y, p.y - l), dx = max(abs(p.x) - 1., 0.); float d = abs(p.x) < 1. ? max(-inn, 0.) : length(vec2(dx, p.y - .05 * sign(p.x)));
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
        float e = .006; float a = ht(p, d), b = ht(p + vec2(e, 0.), d + e * sign(p.x) * .4), g = ht(p + vec2(0., e), d + e * sign(p.y)); vec3 N = normalize(vec3((a - b) / e * .05, (a - g) / e * .05, 1.)); float df = max(dot(N, normalize(vec3(-.35, .55, .65))), 0.);
        c = mix(vec3(.105, .10, .11), vec3(.20, .165, .15), fb(p * 2.3)) * (.25 + 1.25 * df); c = mix(c, vec3(.16, .045, .035) * (.5 + df), exp(-d * 9.) * .75); c *= .35 + .75 * smoothstep(.1, .55, a); c += vec3(.55, .5, .45) * pow(df, 22.) * .30 * (.4 + n(p * 30.)); float rim = smoothstep(.045, .0, d); c = mix(c, vec3(.30, .085, .06) * (.7 + .6 * n(p * vec2(26., 9.))), rim * .8); c += vec3(1., .85, .7) * smoothstep(.012, .0, abs(d - .02)) * .22 * n(vec2(p.x * 24., 3.)); float cr = exp(-max(p.y - u, 0.) * 6.) * step(0., p.y); c *= 1. - .35 * smoothstep(.10, .0, abs(d - .17 - .03 * sin(p.x * 3.)));
        c *= mix(.62, .10, smoothstep(.35, 1.35, length(p * vec2(.85, 1.15)))); c *= .7 + .6 * smoothstep(.3, .7, fb(p * 1.4 + 5.));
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
