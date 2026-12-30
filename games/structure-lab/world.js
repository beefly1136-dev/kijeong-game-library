/* 풍경과 캐릭터. 미리 빛을 구워 둔 모형을 불러와 가볍게 그려요 */
(function () {
  'use strict';
  const T = THREE, lin = c => new T.Color(c).convertSRGBToLinear(), got = {}, bar = {}, ld = new T.GLTFLoader();
  const SIZE = { student: 700000, monster: 700000, stone: 830000 };
  const show = () => { const i = document.querySelector('.loadbar i'); if (i) i.style.width = 8 + 30 * ((bar.student || 0) + (bar.monster || 0) + (bar.stone || 0)) + '%'; };
  async function pull(n) {
    const r = await fetch('world/' + n + '.glb'); if (!r.ok) throw new Error(n + ' ' + r.status); if (!SIZE[n] || !r.body) return r.arrayBuffer();
    const rd = r.body.getReader(), l = []; let k = 0; for (;;) { const { done, value } = await rd.read(); if (done) break; l.push(value); k += value.length; bar[n] = Math.min(1, k / SIZE[n]); show(); } return new Blob(l).arrayBuffer();
  }
  const load = n => got[n] || (got[n] = pull(n).then(b => new Promise((ok, no) => ld.parse(b, '', ok, no))).catch(e => { delete got[n]; throw e; }));
  const FILE = { wood: 'yard', stone: 'stone', han: 'han', river: 'river' };

  /* 구운 색은 sRGB로 담겨 있어 그릴 때만 되돌려요 */
  const baked = new T.MeshBasicMaterial({ vertexColors: true }); baked.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <color_vertex>', 'vColor.xyz = pow(color.xyz, vec3(2.2));'); };

  /* 밤하늘: 달, 별, 흘러가는 구름. 마지막에만 동이 터요 */
  const HUE = [['#060b18', '#1b2a42', '#182333'], ['#070a17', '#212a44', '#1a2333'], ['#080817', '#262a47', '#1c2235'], ['#0b0a16', '#2b2940', '#1d2231'], ['#040d18', '#152f42', '#152633'], ['#12070f', '#3a2030', '#211d2a'], ['#050a16', '#1a2a40', '#152230']], DAWN = ['#6f8fc0', '#f0b48a', '#ffdcae'];
  const sky = new T.Mesh(new T.SphereGeometry(190, 48, 32), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, toneMapped: false, uniforms: { a: { value: new T.Color() }, b: { value: new T.Color() }, c: { value: new T.Color() }, m: { value: new T.Vector3(-0.4, 0.2, -0.89).normalize() }, mk: { value: 1 }, t: { value: 0 } },
    vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform vec3 a, b, c, m; uniform float mk, t; varying vec3 p;
      float h(vec2 q){ return fract(sin(dot(q, vec2(12.9898, 78.233))) * 43758.5453); }
      float n(vec2 q){ vec2 i = floor(q), f = fract(q); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      float fb(vec2 q){ return n(q) * .5 + n(q * 2.1) * .27 + n(q * 4.3) * .15 + n(q * 8.7) * .08; }
      void main(){ vec3 d = normalize(p); float y = d.y; vec3 k = mix(c, b, smoothstep(-.02, .16, y)); k = mix(k, a, smoothstep(.10, .62, y));
        float g = max(dot(d, m), 0.); vec2 u = vec2(atan(d.x, -d.z), y), s = u * 60., i = floor(s); float r = h(i), q = length(fract(s) - .5 - (vec2(h(i + 7.), h(i + 3.)) - .5) * .6);
        k += mk * vec3(.75, .85, 1.) * step(.955, r) * smoothstep(.10, .0, q) * smoothstep(.08, .3, y) * (.35 + .65 * h(i + 1.));
        vec3 e = normalize(cross(m, vec3(0, 1, 0))); vec2 w = vec2(dot(d, e), dot(d, cross(e, m))) * 16.;
        k += mk * (vec3(.30, .38, .52) * pow(g, 40.) * .55 + vec3(.55, .62, .72) * pow(g, 420.) * .5); k = mix(k, vec3(.93, .92, .82) * (.70 + .42 * fb(w * 1.6 + 3.)), smoothstep(.99755, .99785, g) * mk);
        float v = smoothstep(.46, .78, fb(vec2(u.x * 2.3 + t, y * 9.) + fb(u * vec2(3., 7.)))) * smoothstep(.0, .12, y) * smoothstep(.75, .25, y);
        k = mix(k, mix(mix(vec3(1., .86, .74), vec3(.035, .05, .085), mk), vec3(.34, .40, .50), pow(g, 14.) * .85 * mk), v * .82); gl_FragColor = vec4(k, 1.); }` })); sky.renderOrder = -10; sky.frustumCulled = false;
  const hue = i => { ['a', 'b', 'c'].forEach((k, j) => sky.material.uniforms[k].value.set((i === 'dawn' ? DAWN : HUE[i] || HUE[0])[j])); sky.material.uniforms.mk.value = i === 'dawn' ? 0 : 1; };
  /* 구운 풍경의 밝기. 수업 때와 새벽에는 조금 밝혀요 */
  const bright = (r, g, b) => baked.color.setRGB(r, g === undefined ? r : g, b === undefined ? r : b);

  /* 땅에 깔린 안개 */
  function mist(g) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d'); let sd = 11; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 34; i++) { const px = 40 + R() * 176, py = 44 + R() * 40, r = 14 + R() * 26, q = x.createRadialGradient(px, py, 0, px, py, r); q.addColorStop(0, 'rgba(150,176,206,.16)'); q.addColorStop(1, 'rgba(150,176,206,0)'); x.fillStyle = q; x.fillRect(0, 0, 256, 128); }
    const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; for (let i = 0; i < 9; i++) { const s = new T.Sprite(new T.SpriteMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false, opacity: 0.5 })), k = 13 + (i * 7 % 9); s.scale.set(k, k * 0.3, 1); s.userData = { x: -20 + i * 5, y: 1 + (i % 3) * 0.5, z: -8 - (i * 5 % 13), v: 0.25 + (i % 4) * 0.08 }; s.renderOrder = 6; g.add(s); }
  }

  /* 부재에 비치는 하늘빛 */
  function light(r, scene, size) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d'), q = g.createLinearGradient(0, 0, 0, 128); [[0, '#2c4166'], [0.46, '#435a7a'], [0.5, '#3b3b36'], [1, '#2a2723']].forEach(([a, b]) => q.addColorStop(a, b)); g.fillStyle = q; g.fillRect(0, 0, 256, 128); g.fillStyle = '#ffd9a0'; for (let i = 0; i < 6; i++) { g.globalAlpha = 0.14; g.beginPath(); g.ellipse(70, 40, 20 - i * 3, 12 - i * 1.8, 0, 0, 7); g.fill(); }
    const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.mapping = T.EquirectangularReflectionMapping; const p = new T.PMREMGenerator(r); scene.environment = p.fromEquirectangular(t).texture; p.dispose(); t.dispose();
  }

  /* 바닥 무늬는 구운 빛 위에 곱해서 얹어요 */
  const DT = {};
  function detail(n) {
    if (DT[n]) return DT[n]; const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); let sd = 7; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647; g.fillStyle = '#fff'; g.fillRect(0, 0, 512, 512);
    const spk = (k, a) => { for (let i = 0; i < k; i++) { const v = R() < 0.5 ? 0 : 255, s = 1 + R() * 3; g.fillStyle = `rgba(${v},${v},${v},${R() * a})`; g.fillRect(R() * 512, R() * 512, s, s); } };
    const slab = (x, y, w, h) => { const v = 205 + R() * 50 | 0, q = 3, r = 7; g.fillStyle = `rgb(${v},${v - 3},${v - 9})`; g.beginPath(); g.moveTo(x + q + r, y + q); g.arcTo(x + w - q, y + q, x + w - q, y + h - q, r); g.arcTo(x + w - q, y + h - q, x + q, y + h - q, r); g.arcTo(x + q, y + h - q, x + q, y + q, r); g.arcTo(x + q, y + q, x + w - q, y + q, r); g.fill(); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x + q + r, y + q, w - 2 * q - 2 * r, 2); g.fillStyle = 'rgba(0,0,0,.10)'; g.fillRect(x + q + r, y + h - q - 2, w - 2 * q - 2 * r, 2); };
    if (n === 'wood') { spk(2600, 0.1); for (let i = 0; i < 70; i++) { const x = R() * 512, y = R() * 512, s = 2 + R() * 4; g.fillStyle = 'rgba(90,60,30,.28)'; g.beginPath(); g.ellipse(x + 1, y + 2, s, s * 0.8, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x, y, s, s * 0.8, 0, 0, 7); g.fill(); } }
    else {
      g.fillStyle = n === 'han' ? '#a39a86' : '#a89a78'; g.fillRect(0, 0, 512, 512);
      if (n === 'han') for (let j = 0; j < 4; j++) for (let x = j % 2 ? -64 : 0; x < 512; x += 128) slab(x, j * 128, 128, 128);
      else [[84, 104, 78, 120, 126], [112, 92, 130, 70, 108], [70, 128, 96, 116, 102], [124, 80, 110, 98, 100], [92, 118, 74, 124, 104], [106, 86, 122, 90, 108]].forEach((ws, j) => { const o = j * 47 % 80, h = 512 / 6; let x = -o; [...ws, ...ws].forEach(w => { if (x < 512) slab(x, j * h, w, h); x += w; }); });
      spk(1800, 0.09);
    }
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; return (DT[n] = t);
  }
  function floor(g, n) {
    const sh = new T.Mesh(new T.PlaneGeometry(n === 'town' ? 31 : 26, n === 'town' ? 18 : 24), new T.ShadowMaterial({ opacity: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); sh.rotation.x = -Math.PI / 2; sh.position.y = n === 'river' ? -0.09 : n === 'town' ? 0.075 : 0.014; sh.receiveShadow = true; sh.renderOrder = 2; g.add(sh);
    if (n === 'river') return;
    const mt = new T.MeshBasicMaterial({ map: detail(n === 'town' ? 'pad' : n), blending: T.MultiplyBlending, transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
    const add = (geo, k, x, y, z) => { const u = geo.attributes.uv, p = geo.attributes.position; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / k, p.getY(i) / k); const o = new T.Mesh(geo, mt); o.rotation.x = -Math.PI / 2; o.position.set(x, y, z); o.renderOrder = 1; g.add(o); };
    if (n === 'town') return (px => px.forEach(([x, z, k]) => add(new T.PlaneGeometry(3.6 * k, 2.4 * k), 2, x, 0.066, z)));
    add(n === 'han' ? new T.PlaneGeometry(35, 26) : new T.CircleGeometry(n === 'wood' ? 8.7 : 7.7, 64), n === 'han' ? 4 : 5, 0, 0.008, n === 'han' ? -2 : 0);
  }

  /* 물결 */
  let wn = null; const waters = [];
  function water(g, n) {
    if (!wn) { const c = document.createElement('canvas'), N = 128; c.width = c.height = N; const x = c.getContext('2d'), d = x.createImageData(N, N), h = (a, b) => { const u = a / N * 6.2832, v = b / N * 6.2832; return Math.sin(u * 2 + Math.sin(v * 3) * 0.9) + Math.sin(v * 3 + Math.cos(u * 2) * 1.1) * 0.8 + Math.sin(u * 5 + v * 4) * 0.35 + Math.sin(u * 3 - v * 6) * 0.3; };
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = (h(i + 1, j) - h(i - 1, j)) * 1.6, b = (h(i, j + 1) - h(i, j - 1)) * 1.6, l = Math.hypot(a, b, 1), k = (j * N + i) * 4; d.data[k] = 127 - a / l * 127; d.data[k + 1] = 127 - b / l * 127; d.data[k + 2] = 127 + 127 / l; d.data[k + 3] = 255; } x.putImageData(d, 0, 0); wn = new T.CanvasTexture(c); wn.wrapS = wn.wrapT = T.RepeatWrapping; }
    const t = wn.clone(); t.needsUpdate = true; t.repeat.set(n === 'town' ? 40 : 30, n === 'town' ? 40 : 30); const m = new T.MeshStandardMaterial({ color: lin('#10283a'), roughness: n === 'town' ? 0.42 : 0.2, metalness: 0, normalMap: t, transparent: true, opacity: 0.86 }); m.normalScale.set(0.32, 0.32);
    const o = new T.Mesh(new T.PlaneGeometry(190, 190), m); o.rotation.x = -Math.PI / 2; o.position.y = n === 'town' ? -0.38 : -0.1; o.receiveShadow = false; o.renderOrder = 1; g.add(o); waters.length = 0; waters.push(t); return o;
  }
  const flow = now => { sky.material.uniforms.t.value = now * 0.000012; waters.forEach(t => { t.offset.set(now * 0.000012, now * 0.00005); }); };

  /* 풍경을 무대에 놓기. 아직 못 받았으면 받는 대로 나타나요 */
  function place(g, set, list) {
    const n = FILE[set] ? set : 'wood', hold = new T.Group(); hold.userData.still = true; g.add(hold); if (n === 'river' || n === 'town') water(g, n); const f = floor(g, n); if (f && list) f(list);
    return load(FILE[n]).then(q => { q.scene.traverse(o => { if (o.isMesh) { o.material = baked; o.castShadow = o.receiveShadow = false; } }); hold.add(q.scene); }).catch(() => { const o = new T.Mesh(new T.CircleGeometry(60, 48), new T.MeshBasicMaterial({ color: lin('#2a3a33') })); o.rotation.x = -Math.PI / 2; o.position.y = n === 'river' ? -1.1 : -0.01; hold.add(o); });
  }

  /* 주인공. 견학 왔다가 혼자 남은 학생 */
  let ST = null, MO = null; const NAMES = { idle: '대기', watch: '지켜보기', hop: '폴짝', cheer: '환호', fear: '겁먹음', dizzy: '어지러움', wave: '손 흔들기', walk: '걷기', run: '달리기', hide: '웅크리기', back: '뒤돌아보기', down: '쓰러짐' };
  const clips = (o, list, map) => { const mx = new T.AnimationMixer(o), act = {}; Object.entries(map).forEach(([k, n]) => { const c = list.find(a => a.name === n); if (c) act[k] = mx.clipAction(c); }); return { mx, act }; }, once = (u, l) => l.forEach(k => { if (u.act[k]) { u.act[k].setLoop(T.LoopOnce); u.act[k].clampWhenFinished = true; } });
  function hero() {
    const g = new T.Group(); if (!ST) return g; const o = ST.scene.clone(true), at = n => o.getObjectByName(n); o.scale.setScalar(0.8); g.add(o);
    o.traverse(m => { if (!m.isMesh) return; m.castShadow = !/eye|brow|mouth|badge/.test(m.parent.name + m.parent.parent.name); m.receiveShadow = m.castShadow; });
    Object.assign(g.userData, clips(o, ST.animations, NAMES)); once(g.userData, ['hop']);
    const f = ['Open', 'Happy', 'X'].flatMap(k => [at('eye' + k + 'R'), at('eye' + k + 'L')]).concat(at('mouthSmile'), at('mouthOpen'), at('mouthOh')); g.userData.face = () => f.forEach(e => { e.visible = e.scale.x > 0.05; }); return g;
  }
  /* 괴물은 늘 하나뿐이라 한 번만 만들어 두고 다시 써요. 멀리 있으면 어둠에 묻히고 눈만 빛나요 */
  let beast = null; const BEAST = { idle: '숨쉬기', look: '두리번', walk: '걷기', run: '쫓아오기', slam: '내리치기', roar: '포효', eat: '잡아먹기', fall: '쓰러지기' }, dark = lin('#182333');
  function monster() {
    if (beast) return beast; if (!MO) return null; const g = new T.Group(), o = MO.scene, skins = []; g.add(o);
    o.traverse(m => { if (!m.isMesh) return; m.frustumCulled = false; if (m.material.name === 'glow') { m.material = new T.MeshBasicMaterial({ color: lin('#ffe9a0'), toneMapped: false }); return; } m.castShadow = m.receiveShadow = true; if (!skins.includes(m.material)) skins.push(m.material); });
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), q = x.createRadialGradient(32, 32, 1, 32, 32, 31); q.addColorStop(0, 'rgba(255,214,120,.95)'); q.addColorStop(0.3, 'rgba(255,170,60,.35)'); q.addColorStop(1, 'rgba(255,150,40,0)'); x.fillStyle = q; x.fillRect(0, 0, 64, 64); const mt = new T.SpriteMaterial({ map: new T.CanvasTexture(c), blending: T.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false }), head = o.getObjectByName('head');
    [-0.165, 0.165].forEach(e => { const s = new T.Sprite(mt); s.position.set(e, 0.2, 0.64); s.scale.setScalar(0.34); head.add(s); });
    Object.assign(g.userData, clips(o, MO.animations, BEAST), { head, hand: o.getObjectByName('fiR'), halo: mt, veil(k) { skins.forEach(m => { m.color.setScalar(1 - k); m.emissive.copy(dark).multiplyScalar(k); }); } }); once(g.userData, ['slam', 'roar', 'eat', 'fall']); return (beast = g);
  }
  /* 먹히는 장면: 벽이나 물건에 가리지 않게 괴물만 앞에 한 번 더 그려요 */
  function front(r, s, c, o) { s.traverse(q => { if (q.isLight) q.layers.enable(1); }); o.traverse(q => q.layers.enable(1)); const bg = s.background, m = r.shadowMap, au = m.autoUpdate, ac = r.autoClear; s.background = null; r.autoClear = m.autoUpdate = m.needsUpdate = false; r.clearDepth(); c.layers.set(1); r.render(s, c); c.layers.set(0); s.background = bg; r.autoClear = ac; m.autoUpdate = au; }
  function mood(g, m, fade, speed) { const u = g.userData; if (!u.mx || !u.act[m] || (u.now === u.act[m] && u.now.loop === T.LoopRepeat)) return; const a = u.act[m]; a.reset(); a.timeScale = speed || 1; a.play(); if (u.now && u.now !== a && fade !== 0) u.now.crossFadeTo(a, fade || 0.16); else if (u.now && u.now !== a) u.now.stop(); u.now = a; }

  const ready = Promise.all([load('student').then(b => { ST = b; b.scene.traverse(m => { if (m.isMesh) m.geometry.computeBoundingSphere(); }); }), load('monster').then(b => { MO = b; })]).catch(() => {});
  /* 나머지 풍경은 한가할 때 차례로 받아 둬요 */
  const rest = () => ['yard', 'han', 'river', 'stone'].reduce((p, n) => p.then(() => load(n)).catch(() => {}), Promise.resolve());
  window.WORLD = { sky, hue, water, bright, mist, light, place, flow, hero, monster, mood, front, ready, rest, load: s => load(FILE[s] || 'yard'), baked };
})();
