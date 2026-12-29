/* 풍경과 캐릭터. 미리 빛을 구워 둔 모형을 불러와 가볍게 그려요 */
(function () {
  'use strict';
  const T = THREE, lin = c => new T.Color(c).convertSRGBToLinear(), got = {}, bar = {}, ld = new T.GLTFLoader();
  const SIZE = { beaver: 663776, river: 1148168 };
  const show = () => { const i = document.querySelector('.loadbar i'); if (i) i.style.width = 8 + 46 * ((bar.beaver || 0) + (bar.river || 0)) + '%'; };
  async function pull(n) {
    const r = await fetch('world/' + n + '.glb'); if (!r.ok) throw new Error(n + ' ' + r.status); if (!SIZE[n] || !r.body) return r.arrayBuffer();
    const rd = r.body.getReader(), l = []; let k = 0; for (;;) { const { done, value } = await rd.read(); if (done) break; l.push(value); k += value.length; bar[n] = Math.min(1, k / SIZE[n]); show(); } return new Blob(l).arrayBuffer();
  }
  const load = n => got[n] || (got[n] = pull(n).then(b => new Promise((ok, no) => ld.parse(b, '', ok, no))).catch(e => { delete got[n]; throw e; }));
  const FILE = { wood: 'yard', stone: 'stone', han: 'han', river: 'river', town: 'town' };

  /* 구운 색은 sRGB로 담겨 있어 그릴 때만 되돌려요 */
  const baked = new T.MeshBasicMaterial({ vertexColors: true }); baked.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <color_vertex>', 'vColor.xyz = pow(color.xyz, vec3(2.2));'); };

  /* 하늘. 단원마다 빛깔이 조금씩 달라요 */
  const HUE = [['#3f97e8', '#a9dcf7', '#eaf6f4'], ['#4a9be6', '#b9e0f3', '#fbf1da'], ['#4d8fe2', '#bcdcf6', '#fbeadf'], ['#3f9fd8', '#b4e2ec', '#f8f1da'], ['#3493ea', '#a2dbf8', '#e6f6f2'], ['#5a8fe6', '#c0d8f8', '#ffe9d4'], ['#46a4ee', '#b4e2f8', '#e8f7f6']];
  const sky = new T.Mesh(new T.SphereGeometry(190, 32, 20), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, toneMapped: false, uniforms: { a: { value: new T.Color() }, b: { value: new T.Color() }, c: { value: new T.Color() } },
    vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'uniform vec3 a, b, c; varying vec3 p; void main(){ float h = normalize(p).y; vec3 k = mix(c, b, smoothstep(-.02, .2, h)); gl_FragColor = vec4(mix(k, a, smoothstep(.12, .75, h)), 1.); }' })); sky.renderOrder = -10; sky.frustumCulled = false;
  const hue = i => ['a', 'b', 'c'].forEach((k, j) => sky.material.uniforms[k].value.set((HUE[i] || HUE[0])[j]));

  /* 구름 */
  const cm = new T.TextureLoader().load('world/clouds.webp'); cm.encoding = T.sRGBEncoding;
  function clouds(g) {
    for (let i = 0; i < 12; i++) { const t = cm.clone(), m = new T.SpriteMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false, fog: false }), s = new T.Sprite(m), k = 30 + (i * 13 % 20); cm.image && (t.needsUpdate = true); t.repeat.set(0.5, 0.5); t.offset.set((i % 2) * 0.5, i % 4 > 1 ? 0 : 0.5); t.wait = 1; s.scale.set(k, k / 2, 1); s.renderOrder = -9; s.userData = { a: i / 12 * 6.283 + (i % 3) * 0.1, y: 30 + (i * 17 % 34), r: 150 }; g.add(s); }
    const fix = () => { if (!cm.image || !cm.image.width) return setTimeout(fix, 120); g.children.forEach(s => { s.material.map.image = cm.image; s.material.map.needsUpdate = true; }); }; fix();
  }

  /* 부재에 비치는 하늘빛 */
  function light(r, scene, size) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d'), q = g.createLinearGradient(0, 0, 0, 128); [[0, '#5f9fdc'], [0.46, '#bcd3dd'], [0.5, '#a9b083'], [1, '#6e7350']].forEach(([a, b]) => q.addColorStop(a, b)); g.fillStyle = q; g.fillRect(0, 0, 256, 128); g.fillStyle = 'rgba(255,255,255,.75)'; for (let i = 0; i < 8; i++) { g.globalAlpha = 0.16; g.beginPath(); g.ellipse(52, 32, 34 - i * 3, 18 - i * 1.6, 0, 0, 7); g.ellipse(180, 30, 26 - i * 2, 20 - i * 2, 0, 0, 7); g.fill(); }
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
    const sh = new T.Mesh(new T.PlaneGeometry(n === 'town' ? 31 : 26, n === 'town' ? 18 : 24), new T.ShadowMaterial({ opacity: 0.34, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); sh.rotation.x = -Math.PI / 2; sh.position.y = n === 'river' ? -0.09 : n === 'town' ? 0.075 : 0.014; sh.receiveShadow = true; sh.renderOrder = 2; g.add(sh);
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
    const t = wn.clone(); t.needsUpdate = true; t.repeat.set(n === 'town' ? 40 : 30, n === 'town' ? 40 : 30); const m = new T.MeshStandardMaterial({ color: lin(n === 'town' ? '#2c9fc6' : '#2b93b4'), roughness: 0.14, metalness: 0, normalMap: t, transparent: true, opacity: 0.74 }); m.normalScale.set(0.32, 0.32);
    const o = new T.Mesh(new T.PlaneGeometry(190, 190), m); o.rotation.x = -Math.PI / 2; o.position.y = n === 'town' ? -0.38 : -0.1; o.receiveShadow = false; o.renderOrder = 1; g.add(o); waters.length = 0; waters.push(t); return o;
  }
  const flow = now => waters.forEach(t => { t.offset.set(now * 0.000012, now * 0.00005); });

  /* 풍경을 무대에 놓기. 아직 못 받았으면 받는 대로 나타나요 */
  function place(g, set, list) {
    const n = FILE[set] ? set : 'wood', hold = new T.Group(); hold.userData.still = true; g.add(hold); if (n === 'river' || n === 'town') water(g, n); const f = floor(g, n); if (f && list) f(list);
    return load(FILE[n]).then(q => { q.scene.traverse(o => { if (o.isMesh) { o.material = baked; o.castShadow = o.receiveShadow = false; } }); hold.add(q.scene); }).catch(() => { const o = new T.Mesh(new T.CircleGeometry(60, 48), new T.MeshBasicMaterial({ color: lin('#8cc45a') })); o.rotation.x = -Math.PI / 2; o.position.y = n === 'river' ? -1.1 : -0.01; hold.add(o); });
  }

  /* 비버 목수 */
  let BV = null; const NAMES = { idle: '대기', watch: '지켜보기', hop: '폴짝', cheer: '환호', fear: '겁먹음', dizzy: '어지러움', wave: '손 흔들기', walk: '걷기' };
  function beaver(hat) {
    const g = new T.Group(); g.userData.mx = null; if (!BV) return g; const o = BV.scene.clone(true); o.scale.setScalar(0.78); g.add(o); const at = n => o.getObjectByName(n);
    o.traverse(m => { if (!m.isMesh) return; const p = m.parent.name + m.parent.parent.name; m.castShadow = !/eye|brow|mouth|badge/.test(p); m.receiveShadow = m.castShadow; });
    at('gat').visible = hat === 'gat'; at('hat').visible = at('badge').visible = hat !== 'gat'; if (hat !== 'gat') at('hat').traverse(m => { if (m.isMesh) { m.material = m.material.clone(); m.material.color.copy(lin(hat || '#ffb80f')); } });
    const mx = new T.AnimationMixer(o); g.userData.mx = mx; g.userData.act = {}; Object.entries(NAMES).forEach(([k, n]) => { const c = BV.animations.find(a => a.name === n); if (c) g.userData.act[k] = mx.clipAction(c); }); g.userData.act.hop.setLoop(T.LoopOnce); g.userData.act.hop.clampWhenFinished = true;
    const f = ['Open', 'Happy', 'X'].flatMap(k => [at('eye' + k + 'R'), at('eye' + k + 'L')]).concat(at('mouthSmile'), at('mouthOpen'), at('mouthOh')); g.userData.face = () => f.forEach(e => { e.visible = e.scale.x > 0.05; }); return g;
  }
  function mood(g, m, fade) { const u = g.userData; if (!u.mx || !u.act[m] || u.now === u.act[m] && m !== 'hop') return; const a = u.act[m]; a.reset().play(); if (u.now && u.now !== a && fade !== 0) u.now.crossFadeTo(a, fade || 0.14); else if (u.now && u.now !== a) u.now.stop(); u.now = a; }

  const ready = load('beaver').then(b => { BV = b; b.scene.traverse(m => { if (m.isMesh) m.geometry.computeBoundingSphere(); }); }).catch(() => {});
  /* 나머지 풍경은 한가할 때 차례로 받아 둬요 */
  const rest = () => ['town', 'yard', 'stone', 'han', 'river'].reduce((p, n) => p.then(() => load(n)).catch(() => {}), Promise.resolve());
  window.WORLD = { sky, hue, clouds, light, place, flow, beaver, mood, ready, rest, load: s => load(FILE[s] || 'yard'), baked };
})();
