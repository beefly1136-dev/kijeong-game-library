/* 3D 무대: 끌어서 쌓기, 괴물의 추격과 공격, 휘어짐, 무너짐, 힘의 길 */
(function () {
  'use strict';
  const T = THREE, C = CORE, P = PIECE, W = WORLD;
  const V3 = (a, b, c) => new T.Vector3(a, b, c), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ease = t => 1 - Math.pow(1 - t, 3), clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  const lin = c => new T.Color(c).convertSRGBToLinear();
  /* 구조물 하나를 재질별 덩어리로 합쳐 가볍게 그려요 */
  function bake(b, placed) {
    const root = new T.Group(); b.env.forEach(e => { if (e.t === 'bank' || e.frame) return; const g = P.make(e.t, e.s); g.position.set(...e.p); root.add(g); });
    Object.entries(placed).forEach(([id, t]) => { if (C.TEMP[t]) return; const s = C.slotOf(b, id), g = P.make(t, s.s), q = P.pose(s, t); g.position.set(...q.p); g.rotation.set(...q.r); g.scale.x = q.sx; root.add(g); });
    root.updateMatrixWorld(true); const bb = new T.Box3().setFromObject(root), parts = P.merge(root);
    return { parts, size: bb.getSize(V3()), min: bb.min.y };
  }
  class View {
    constructor(canvas, opt) {
      this.cv = canvas; this.on = Object.assign({ place() {}, remove() {}, tap() {}, miss() {}, land() {}, stomp() {} }, opt || {});
      const r = this.r = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
      r.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); r.outputEncoding = T.sRGBEncoding; r.toneMapping = T.NoToneMapping;
      r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
      const s = this.scene = new T.Scene(); W.light(r, s); s.add(W.sky);
      this.cam = new T.PerspectiveCamera(34, 1, 0.3, 320);
      const d = this.sun = new T.DirectionalLight('#ffd9a6', 1.8); d.position.set(-7, 13, 9); d.castShadow = true; d.shadow.mapSize.set(2048, 2048); d.shadow.bias = -0.0006; d.shadow.normalBias = 0.03;
      Object.assign(d.shadow.camera, { left: -12, right: 12, top: 12, bottom: -8, near: 1, far: 40 }); s.add(d); this.rim = new T.DirectionalLight('#6f9cff', 0.8); this.rim.position.set(6, 7, -9); s.add(this.rim); this.hemi = new T.HemisphereLight('#8fa6c8', '#3a2c20', 0); s.add(this.hemi); s.background = null;
      this.stage = new T.Group(); this.root = new T.Group(); this.fx = new T.Group(); this.air = new T.Group(); s.add(this.stage, this.root, this.fx, this.air); W.mist(this.air); this.sky(0);
      this.ray = new T.Raycaster(); this.items = {}; this.env = {}; this.loads = []; this.anims = []; this.bodies = null; this.ghosts = []; this.paths = null;
      this.touchLift = 46; this.yaw = 0.42; this.pitch = 0.22; this.zoom = 1; this.t0 = performance.now(); this.enabled = true; this.shift = 0;
      this.bind(); this.resize(); new ResizeObserver(() => this.resize()).observe(canvas.parentElement);
      const loop = n => { this.raf = requestAnimationFrame(loop); this.tick(n); }; this.raf = requestAnimationFrame(loop);
    }
    resize() { const e = this.cv.parentElement, w = e.clientWidth || 1, h = e.clientHeight || 1; this.w = w; this.h = h; this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); if (this.onSize) this.onSize(); }

    /* 단원마다 하늘빛이 달라요 */
    sky(i) { if (this.skyNo === i) return; this.skyNo = i; W.hue(i); this.lamp(this.lit || 0); }
    /* 0 밤, 1 수업(조금 밝게), 2 새벽 */
    lamp(k) { this.lit = k; if (k === 2) W.bright(3.4, 2.7, 2.1); else W.bright(k ? 1.55 : 1.12); this.sun.intensity = k === 2 ? 2 : k ? 1.95 : 1.8; this.rim.intensity = k === 2 ? 0.3 : 0.8; this.air.children.forEach(o => { o.material.opacity = k === 2 ? 0.2 : 0.5; }); }
    drift(now) { W.sky.position.copy(this.cam.position); this.air.visible = !this.eat && !this.dark; if (this.dark && window.Walk) { const p = Walk.power, near = this.beast ? this.beast.u : 0; let v = 1 - 0.25 * near; if (Math.sin(now * 0.031) + Math.sin(now * 0.077) + Math.sin(now * 0.013) > 2.1 - 0.7 * near) v *= 0.5; p.value += (v - p.value) * 0.4; this.work.intensity = 1.7 * (0.55 + 0.45 * p.value); if (this.scene.fog) this.scene.fog.density = 0.45 / Math.max(10, this.cam.position.distanceTo(this.target)); } W.flow(now); this.air.children.forEach(o => { const u = o.userData; o.position.set(((u.x + now * 0.001 * u.v + 24) % 48) - 24, u.y + (this.b && this.b.set === 'river' ? 0.4 : 0), u.z); }); }

    /* ───── 판 불러오기 ───── */
    clear(build) {
      this.b = build; this.hero = null; this.beast = null; this.eat = null; this.fell = false; this.safe = false; this.onDeck = false; this.slowmo = 0; this.punch = 0; this.frame = null; this.placed = {}; this.items = {}; this.env = {}; this.loads = []; this.anims = []; this.bodies = null; this.stressR = 0; this.shake = 0; this.info = null;
      [this.root, this.fx].forEach(g => g.traverse(o => { if (o.isMesh) o.geometry.dispose(); }));   /* 판을 오갈 때 그래픽 메모리가 쌓이지 않게 비워요 */
      [this.stage, this.root, this.fx].forEach(g => { while (g.children.length) g.remove(g.children[0]); }); this.ghosts = []; this.paths = null; this.hintG = null;
    }
    load(build, placed) {
      this.clear(build); this.sky(build.ch); this.lamp(this.lit === 2 ? 0 : this.lit || 0);
      this.ground(build.set);
      build.env.forEach((e, i) => { const g = P.make(e.t, e.t === 'bank' ? { ...e.s, side: Math.sign(e.p[0]) } : e.s); g.position.set(...e.p); g.userData.id = e.id || null; g.userData.env = true; g.userData.home = g.position.clone(); this.root.add(g); this.env[e.id || 'env' + i] = g; g.userData.frame = !!e.frame; });
      const c = build.cam; this.yaw = c.yaw === undefined ? 0.42 : c.yaw; this.pitch = c.pitch === undefined ? 0.2 : c.pitch; this.zoom = 1; this.target = V3(...c.t); this.dist = c.d; this.spin = 0;
      Object.entries(placed || {}).forEach(([id, t]) => this.put(id, t)); this.addHero(); this.addBeast(); W.sky.visible = true; this.gloom(!!this.dark); if (this.dark) this.hero.visible = false;
    }
    /* 구조물 옆에 선 주인공 */
    addHero() {
      const b = this.b, g = this.hero = W.hero(), bank = b.env.find(e => e.t === 'bank'), xs = b.slots.map(s => s.p[0] - (s.s && s.s.w ? s.s.w / 2 : 0.5)).concat(b.env.map(e => e.p[0]), (b.rails || []).flatMap(q => q.span ? q.span.map(a => a[0] - 0.4) : [])), s = this.dist / 13.5;
      if (bank) g.position.set(bank.p[0] + bank.s.w / 2 - 0.75, bank.s.h, 2.3); else if (b.id === 'beam') g.position.set(-6.7, 0, -1.7); else g.position.set(Math.max(-7.4, Math.min(...xs) - 0.9 * s), 0, 2);
      g.scale.setScalar(1.05 * s); g.rotation.y = 0.75; g.userData.y = g.position.y; g.userData.x = g.position.x; g.userData.r = 0.75; this.stage.add(g); this.home = g.position.clone(); this.act('back');
    }
    /* ───── 괴물 ───── 멀리서 다가와 구조물 뒤에 서요 */
    addBeast() {
      const b = this.b, g = W.monster(); if (!g) return; const y0 = this.floor, top = (b.loadAt ? b.loadAt(0, this.placed)[1] - y0 || 3 : 3) * (b.set === 'han' ? 1.55 : 1), k = clamp(top / 3.0, 1.35, 2.7) * (1 + (b.ch || 0) * 0.02), w = this.yaw, f = [-Math.sin(w), -Math.cos(w)], r = [Math.cos(w), -Math.sin(w)], q = Math.max(1, k / 1.45), t = this.target;
      const near = [t.x + f[0] * 6.4 * q + r[0] * 3.1 * q, t.z + f[1] * 6.4 * q + r[1] * 3.1 * q], far = this.dark ? [0.2, -20.5] : { wood: [-1.5, -24], stone: [0.5, -24], han: [0.6, -11.6], river: [0.6, -27] }[b.set] || [4, -24]; if (b.set === 'river') near[0] = clamp(near[0], -1, 2.2);
      g.scale.setScalar(k); this.stage.add(g); this.beast = { g, k, u: 0, goal: 0, near, far, y: null, n: 0 }; this.stand(0); W.mood(g, 'look', 0);
    }
    /* 땅 높이를 재어 언덕에서도 발이 묻히지 않게 해요 */
    earth(x, z) { if (this.dark && this.b.set !== 'river') return 0; const h = this.stage.children.find(o => o.userData.still); if (!h || !h.children.length || this.b.set === 'river') return this.b.set === 'river' ? this.floor + 0.15 : 0; h.updateMatrixWorld(true); this.ray.set(V3(x, 30, z), V3(0, -1, 0)); const l = this.ray.intersectObject(h, true).filter(q => q.point.y < 6); return l.length ? Math.max(-0.1, Math.min(...l.map(q => q.point.y))) : 0; }
    way(u) { const o = this.beast; if (!o.y && this.stage.children.some(q => q.userData.still && q.children.length)) o.y = Array.from({ length: 9 }, (_, i) => { const t = i / 8; return i > 5 ? this.floor + (this.b.set === 'river' ? 0.15 : 0) : this.earth(o.far[0] + (o.near[0] - o.far[0]) * t, o.far[1] + (o.near[1] - o.far[1]) * t); }); const t = clamp(u, 0, 1), i = Math.min(7, Math.floor(t * 8)), k = t * 8 - i; return V3(o.far[0] + (o.near[0] - o.far[0]) * t, o.y ? o.y[i] + (o.y[i + 1] - o.y[i]) * k : this.floor, o.far[1] + (o.near[1] - o.far[1]) * t); }
    stand(u) { const o = this.beast; if (!o) return; o.u = u; const p = this.way(u); o.g.position.copy(p); o.g.rotation.set(0, Math.atan2(this.target.x - p.x, this.target.z - p.z), 0); o.g.userData.veil(this.b.set === 'han' ? 0.55 * (1 - u) : 0.88 * Math.pow(1 - u, 0.8)); }
    /* 남은 시간만큼 가까워져요. 서서 두리번거리다가 몇 걸음씩 걸어와요 */
    approach(u) { const o = this.beast; if (o && !o.busy) o.goal = Math.floor(clamp(u, 0, 1) * 9) / 9 * 0.94; }
    prowl(dt) {
      const o = this.beast; if (!o) return; const u = o.g.userData; u.mx.update(dt); if (o.busy) return; const L = Math.hypot(o.near[0] - o.far[0], o.near[1] - o.far[1]);
      if (o.goal > o.u + 0.002) { if (!o.go) { o.go = true; W.mood(o.g, 'walk', 0.25, 1); } this.stand(Math.min(o.goal, o.u + 1.05 * o.k * dt / L)); const st = Math.floor(performance.now() / 625); if (st !== o.st) { o.st = st; this.on.stomp(o.u); } }
      else { if (!o.y) this.stand(o.u); if (o.go || !u.now) { o.go = false; W.mood(o.g, o.n++ % 2 ? 'idle' : 'look', 0.3); } }
    }
    roar(ms) { const o = this.beast; if (!o) return; o.busy = true; W.mood(o.g, 'roar', 0.12); this.quake(900); setTimeout(() => { if (this.beast === o) { o.busy = false; o.go = false; W.mood(o.g, 'idle', 0.3); } }, ms || 2100); }
    quake(ms) { if (calm || this.soft) return; this.kick = 1; this.kickEnd = performance.now() + ms; }
    /* 달려와 구조물 뒤에 버티고 서요 */
    charge() { const o = this.beast; if (!o) return Promise.resolve(); o.busy = true; const u = o.u, ms = 500 + 900 * (1 - u); if (u < 0.97) W.mood(o.g, 'run', 0.12, 1.1); return new Promise(res => this.anim(ms, t => { if (this.beast === o) this.stand(u + (1 - u) * t); }, () => { if (this.beast === o) W.mood(o.g, 'idle', 0.15); res(); })); }
    /* 돌덩이를 집어 던져요. 닿는 순간에 맞춰 약속이 끝나요 */
    hurl(i, fast) {
      const o = this.beast, [x, y, z] = this.b.loadAt(i, this.placed), g = P.load(i), to = V3(x, y, z), k = fast ? 1.75 : 1.15; g.userData.home = to; g.userData.load = true; g.userData.fly = true; g.visible = false; this.root.add(g); this.loads.push(g);
      if (o) { o.busy = true; W.mood(o.g, 'slam', 0.08, k); } const fly = 380 / (fast ? 1.5 : 1), wind = o ? 470 / k : 60; let from = null; this.landAt = performance.now() + (calm ? Math.min(80, wind) + Math.min(80, fly) : wind + fly);
      return new Promise(res => this.anim(wind, () => {}, () => {
        const h = V3(x + 2, y + 5, z - 4); if (o && this.beast === o) { o.g.updateMatrixWorld(true); o.g.userData.hand.getWorldPosition(h); } from = h; g.position.copy(h); g.visible = true;
        this.anim(fly, t => { g.position.lerpVectors(from, to, t); g.position.y += Math.sin(t * Math.PI) * 1.5 + this.warp(to, true).dy * t; g.rotation.x = t < 1 ? t * 9 : 0; }, () => { g.userData.fly = false; this.punch = 0.6; this.puff(to, 5); res(); });
      }));
    }
    /* 숨을 곳: 기둥과 벽에서 가장 먼 자리 */
    nook() {
      if (this.b.nook) return V3(...this.b.nook); const b = this.b, xs = [], own = i => C.slotOf(b, i); b.env.forEach(e => { if (['hcol', 'abut'].includes(e.t)) xs.push(e.p[0]); }); Object.entries(this.placed).forEach(([i, t]) => { const q = own(i).p; if (['pillar', 'thin', 'thick', 'thinw', 'thickw', 'buttress', 'scol', 'pour'].includes(t)) xs.push(P.pose(own(i), t).p[0]); else if (t === 'wedge' && q[1] < 1.4) xs.push(q[0]); });
      let best = 0, bd = -1; for (let x = -3; x <= 3.01; x += 0.25) { const d = Math.min(2, ...xs.map(a => Math.abs(a - x))) - Math.abs(x) * 0.05; if (d > bd) { bd = d; best = x; } } return V3(best, 0, b.set === 'han' ? 0.9 : 0.25);
    }
    /* 주인공이 정해진 자리까지 달려가요 */
    dash(p, ms, then, turn) { const g = this.hero, u = g.userData, a = V3(u.x, u.y, g.position.z), d = Math.hypot(p.x - a.x, p.z - a.z); if (d > 0.05) u.r = Math.atan2(p.x - a.x, p.z - a.z); if (this.mood !== 'run') this.act('run'); return new Promise(res => this.anim(ms || d * 260, t => { if (this.hero !== g || this.fell) return; u.x = a.x + (p.x - a.x) * t; g.position.z = a.z + (p.z - a.z) * t; const y = a.y + (p.y - a.y) * Math.min(1, t * 2.2); u.y = y + (this.info && this.onDeck ? this.warp(V3(u.x, 0, 0), true).dy : 0); }, () => { if (this.hero === g && !this.fell) { if (turn !== undefined) u.r = turn; this.act(then || 'fear'); } res(); })); }
    /* 다리에서는 버틸 때마다 한 걸음씩 건너요 */
    deck(t) { const [l, r] = this.b.env.filter(e => e.t === 'bank'), y = this.b.loadAt(0, this.placed)[1] + 0.01, a = l.p[0] + l.s.w / 2 - 0.5, c = r.p[0] - r.s.w / 2 + 0.5; return V3(a + (c - a) * t, y, 0.62); }
    takeCover() { this.fell = false; this.onDeck = false; if (this.b.set === 'river') return this.dash(this.deck(0), 650, 'fear', 1.2).then(() => { this.onDeck = true; }); return this.dash(this.nook(), 800, 'hide', 0.35); }
    flee() { this.onDeck = false; this.safe = true; if (this.b.set === 'river') { const r = this.b.env.filter(e => e.t === 'bank')[1]; return this.dash(V3(r.p[0] - r.s.w / 2 + 0.7, r.s.h, 1.5), 700, 'cheer', 0.2); } return this.dash(V3(this.home.x, 0, 3.2), 900, 'cheer', 0.6); }
    /* 제대로 쌓았을 때: 달려와 들이받지만 구조물은 끄떡없고, 괴물이 튕겨 나가 쓰러져요 */
    ram(hit) {
      const o = this.beast; if (!o) return this.wait(300); o.busy = true; const bb = new T.Box3(); Object.values(this.items).forEach(g => { if (g.visible) bb.expandByObject(g); }); const a = o.g.position.clone(), back = bb.isEmpty() ? -1 : Math.max(bb.min.z, -4), to = V3(clamp(this.target.x + 0.3, -1, 1), a.y, back - 0.95 * o.k), z0 = this.zoom, away = V3(a.x - to.x, 0, a.z - to.z).normalize(), land = to.clone().addScaledVector(away, 2.1 * o.k); if (this.b.set === 'river') land.y = to.y = a.y;
      o.g.rotation.y = Math.atan2(to.x - a.x, to.z - a.z); o.g.userData.veil(0); W.mood(o.g, 'run', 0.1, 1.3);
      return new Promise(res => this.anim(560, t => { o.g.position.lerpVectors(a, to, t * t); this.zoom = z0 + (Math.max(1.02, z0 * 0.94) - z0) * t; }, () => {
        if (this.beast !== o) return res(); this.quake(600); this.punch = 1.1; const c = V3(to.x, this.floor + 1.5 * o.k, back); for (let i = 0; i < 4; i++) this.puff(c.clone().add(V3((i - 1.5) * 0.7, (i % 2) * 0.6, 0.1)), 6); hit && hit(); this.anim(520, t => { this.root.rotation.z = calm ? 0 : Math.sin(t * 26) * 0.006 * (1 - t); }, () => { this.root.rotation.z = 0; });
        W.mood(o.g, 'fall', 0.08, 1); this.anim(520, t => { if (this.beast !== o) return; o.g.position.lerpVectors(to, land, 1 - (1 - t) * (1 - t)); o.g.position.y += Math.sin(t * Math.PI) * 0.75; }, () => { this.puff(land.clone().add(V3(0, 0.3, 0)), 8); this.quake(320); setTimeout(res, 900); });
      }));
    }
    /* 일어나 어둠 속으로 물러가요 */
    skulk() { const o = this.beast; if (!o) return Promise.resolve(); const a = o.g.position.clone(), to = V3(o.far[0], a.y, o.far[1]), r0 = o.g.rotation.y, r1 = r0 + Math.atan2(Math.sin(Math.atan2(to.x - a.x, to.z - a.z) - r0), Math.cos(Math.atan2(to.x - a.x, to.z - a.z) - r0)); W.mood(o.g, 'walk', 0.35, 1.3); return new Promise(res => this.anim(1900, t => { if (this.beast !== o) return; o.g.rotation.y = r0 + (r1 - r0) * Math.min(1, t * 2.4); o.g.position.lerpVectors(a, to, Math.max(0, t - 0.25) * 0.62); o.g.userData.veil(Math.min(1, t * 1.15)); }, () => { if (this.beast === o) o.g.visible = false; res(); })); }
    /* 잡아먹히는 장면: 괴물이 덮치고 입이 화면을 가려요 */
    bite(slow) {
      const o = this.beast, h = this.hero; if (!o) return this.wait(300); o.busy = true; const a = o.g.position.clone(), to = h ? V3(h.userData.x, this.b.set === 'river' && !this.fell ? h.userData.y - 0.4 : this.floor + 0.1, h.position.z) : V3(0, this.floor, 1), dir = Math.atan2(to.x - a.x, to.z - a.z); to.x -= Math.sin(dir) * 2.6 * o.k; to.z -= Math.cos(dir) * 2.6 * o.k; o.g.rotation.y = dir; o.g.userData.veil(0); W.mood(o.g, slow ? 'walk' : 'run', slow ? 0.3 : 0.08, slow ? 1.6 : 1.4);
      return new Promise(res => this.anim(slow ? 1500 : 560, t => { o.g.position.lerpVectors(a, to, t); }, () => { if (this.beast !== o) return res(); W.mood(o.g, 'eat', slow ? 0.25 : 0.05, slow ? 0.7 : 1); this.eat = { t: performance.now(), d: slow ? 1500 : 560, k: slow ? 2.4 : 3.4, slow }; if (h) this.act('fear'); this.quake(700); setTimeout(res, slow ? 1450 : 540); }));
    }
    act(m, back) { if (!this.hero) return; this.mood = m; this.moodAt = performance.now(); this.moodBack = back ? [this.moodAt + back[0], back[1]] : null; W.mood(this.hero, m); }
    animHero(now, dt) {
      const g = this.hero; if (!g) return; if (this.moodBack && performance.now() > this.moodBack[0]) this.act(this.moodBack[1]);
      const u = g.userData; g.position.x = u.x; g.position.y = u.y; g.rotation.y = u.r; if (u.mx) { u.mx.update(dt); u.face(); }
    }
    onHero(x, y) { if (!this.hero || !this.hero.visible) return false; const q = this.project(this.hero.position.clone().add(V3(0, 0.8 * this.hero.scale.y, 0))); if (Math.hypot(q.x - x, q.y - y) > Math.max(34, this.h * 0.085)) return false; this.act('hop', [450, this.mood === 'hop' ? 'back' : this.mood]); return true; }
    ground(set) {
      this.floor = set === 'river' ? -1.1 : 0; this.water = set === 'river' ? -0.1 : null; if (!this.dark) return W.place(this.stage, set);
      const h = new T.Group(), wet = set === 'river', b = this.b; h.userData.still = true; this.stage.add(h); if (wet) W.water(h, 'river'); Walk.room(this.dark, wet).then(g => { if (g && this.b === b && h.parent) h.add(g); });
    }
    /* 어두운 방: 해와 하늘빛을 끄고 작업등 하나로 구조물만 비춰요 */
    gloom(on) {
      const s = this.scene, k = this.keepLight || (this.keepLight = { env: s.environment, fog: s.fog, bg: s.background, hemi: this.hemi.intensity }); if (!this.work) { const l = this.work = new T.SpotLight('#ffe3b8', 1.7, 46, 0.46, 0.9, 0.9); l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.bias = -0.0009; l.shadow.normalBias = 0.04; l.shadow.camera.near = 4; l.shadow.camera.far = 40; s.add(l, l.target); }
      this.work.visible = on; this.sun.visible = !on; this.air.visible = !on; s.environment = on ? null : k.env; this.hemi.intensity = on ? 0.42 : 0; this.rim.intensity = on ? 0.42 : 0.8; if (!on) { s.fog = k.fog; s.background = k.bg; return; }
      const th = Walk.theme(this.dark); s.fog = new T.FogExp2(lin(th.fog), 0.032); s.background = new T.Color(th.fog); W.sky.visible = !th.ceil; W.hue(th.sky); this.work.position.set(this.target.x - 6, 11, 11.5); this.work.target.position.set(this.target.x, this.target.y * 0.8, 0); this.work.target.updateMatrixWorld();
    }
    put(id, type, anim) {
      const s = C.slotOf(this.b, id), g = P.make(type, s.s), q = P.pose(s, type);
      g.position.set(...q.p); g.rotation.set(...q.r); g.scale.x = q.sx; g.userData.id = id; g.userData.home = g.position.clone(); g.userData.rot = g.rotation.clone();
      this.root.add(g); this.items[id] = g; this.placed[id] = type;
      if (anim) { const y = g.position.y, from = anim === 'fly' ? 5 : 0.28; this.anim(anim === 'fly' ? 520 : 150, t => { g.position.y = y + from * (1 - t * t); }, () => { g.position.y = y; this.puff(this.anchor(id), 5); this.on.land(type); }); }
      return g;
    }
    take(id) { const g = this.items[id]; if (g) this.root.remove(g); delete this.items[id]; delete this.placed[id]; }
    anchor(id) { const s = C.slotOf(this.b, id); return V3(...P.anchorOf(s, this.placed[id] || s.types[0])); }
    anim(ms, f, done) { this.anims.push({ s: performance.now(), ms: calm ? Math.min(ms, 80) : ms, f, done }); }
    wait(ms) { return new Promise(r => setTimeout(r, calm ? ms * 0.5 : ms)); }

    /* ───── 끌어서 쌓기 ───── 기둥과 보처럼 마음대로 놓는 부재는 손끝을 따라 0.1칸씩 움직여요 */
    openSlots(type) { return C.openFor(this.b, this.placed, type, 1); }
    ghost(type, s) { const g = P.make(type, s.s), q = P.pose(s, type); g.position.set(...q.p); g.rotation.set(...q.r); g.scale.x = q.sx; g.traverse(o => { if (o.isMesh) { o.material = View.ghostMat; o.castShadow = o.receiveShadow = false; o.renderOrder = 5; } }); g.userData.slot = s; return g; }
    showGhosts(type) {
      this.clearGhosts(); const free = C.railsOf(this.b, type).filter(q => !q.on);
      this.openSlots(type).filter(s => !s.rail || s.rail.on).slice(0, 14).forEach(s => { const g = this.ghost(type, s); this.fx.add(g); this.ghosts.push(g); });
      free.forEach(q => {   /* 놓을 수 있는 줄과 눈금 */
        const g = new T.Group(), one = P.make(type, (q.o || {}).s), bb = new T.Box3().setFromObject(one), w = Math.min(1.3, bb.max.x - bb.min.x) / 2, y = q.y + bb.min.y + 0.03, big = bb.max.x - bb.min.x > 4;
        q.span.forEach(([a, c]) => { const L = c - a + (big ? 9.6 : w * 2), o = new T.Mesh(new T.PlaneGeometry(L, 1.5), View.railMat); o.rotation.x = -Math.PI / 2; o.position.set((a + c) / 2, y, 0); o.renderOrder = 4; g.add(o);
          if (!big) for (let x = Math.ceil(a); x <= c; x++) { const k = new T.Mesh(new T.PlaneGeometry(0.05, x ? 0.5 : 1.1), View.tickMat); k.rotation.x = -Math.PI / 2; k.position.set(x, y + 0.01, 0.75); k.renderOrder = 5; g.add(k); } });
        this.fx.add(g); this.ghosts.push(g);
      });
      if (free.length) { const s = C.anySlot(this.b, type); this.slide = this.ghost(type, { ...s, id: '' }); this.slide.visible = false; this.slide.traverse(o => { if (o.isMesh) o.material = View.snapMat; }); this.fx.add(this.slide); this.ghosts.push(this.slide); }
    }
    clearGhosts() { this.ghosts.forEach(g => this.fx.remove(g)); this.ghosts = []; this.slide = null; }
    project(v) { const q = v.clone().project(this.cam); return { x: (q.x + 1) / 2 * this.w, y: (1 - q.y) / 2 * this.h }; }
    /* 좁은 화면에서 구조물이 되도록 크게 보이게 다가가요 */
    snug(top, bottom) {
      const b = this.b, L = []; b.slots.forEach(s => s.types.forEach(t => L.push(V3(...P.anchorOf(s, t))))); (b.rails || []).forEach(r => (r.span || []).forEach(q => q.forEach(x => L.push(V3(x, P.anchorOf({ p: [0, r.y, 0] }, r.types[0])[1], 0))))); if (!L.length) return; L.slice().forEach(v => { L.push(V3(v.x - 1, v.y, v.z + 0.6), V3(v.x + 1, v.y, v.z + 0.6), V3(v.x, v.y + 0.7, v.z)); }); let best = 0;
      for (let z = 1.24; z >= 0.62; z -= 0.04) { this.zoom = z; this.place(0); const m = this.w * 0.07; if (L.some(v => { const q = this.project(v); return q.x < m || q.x > this.w - m || q.y < top + 24 || q.y > bottom - 14; })) { if (best) break; continue; } best = z; } this.zoom = best || 1; this.place(0);
    }
    pick(type, x, y, reach) {
      let best = null, bd = reach || Math.max(64, this.h * 0.13);
      this.openSlots(type).forEach(s => { const q = this.project(V3(...P.anchorOf(s, type))), d = Math.hypot(q.x - x, q.y - y); if (d < bd) { bd = d; best = s; } }); return this.along(type, x, y, best, bd) || best;
    }
    /* 손끝에서 가장 가까운 자리를 0.1칸 간격으로 찾아요 */
    along(type, x, y, best, bd) {
      let hit = null; C.railsOf(this.b, type).filter(q => !q.on).forEach(q => {
        const h = P.anchorOf({ p: [0, q.y, 0] }, type)[1], reach = Math.max(120, this.h * 0.3), l = []; q.span.forEach(([a, c]) => { for (let u = Math.round(a * 10); u <= Math.round(c * 10); u++) { const v = this.project(V3(u / 10, h, 0)); l.push([Math.hypot(v.x - x, (v.y - y) * 0.55), u / 10]); } });
        l.sort((m, n) => m[0] - n[0]); if (!l.length || l[0][0] > reach) return; const s = l.find(([d, u]) => d < l[0][0] + 80 && C.canPlace(this.b, this.placed, q.k + u, type)); if (s && (!best || s[0] < bd)) hit = C.slotOf(this.b, q.k + s[1]);
      }); return hit;
    }
    /* 이 자리가 왜 안 되는지 가장 가까운 칸의 설명을 알려 줘요 */
    whyNot(type, x, y) { let best = null, bd = Math.max(80, this.h * 0.16); this.b.slots.filter(s => s.types.includes(type) && !this.placed[s.id]).forEach(s => { const q = this.project(V3(...P.anchorOf(s, type))), d = Math.hypot(q.x - x, q.y - y); if (d < bd) { bd = d; best = s; } }); if (best) return best.hint; const q = C.railsOf(this.b, type)[0], p = q && this.project(V3(0, q.y, 0)); return q && Math.abs(p.y - y) < this.h * 0.3 ? q.hint : null; }
    hold(type, touch) {
      this.drop(); const first = C.anySlot(this.b, type), g = P.make(type, first.s), q = P.pose(first, type); g.rotation.set(...(type[0] === 'b' && type.startsWith('bar') ? q.r : [0, 0, 0]));
      const bb = new T.Box3().setFromObject(g), c = bb.getCenter(V3()); g.children.forEach(o => { o.position.sub(c); }); if (['cable', 'stay', 'flying'].includes(type)) g.scale.setScalar(0.6);
      this.fx.add(g); g.visible = false; this.held = { type, g, touch, slot: null }; this.showGhosts(type);
    }
    moveHeld(x, y) {
      const h = this.held; if (!h) return; const py = y - (h.touch ? this.touchLift : 0); h.x = x; h.y = py;
      this.ray.setFromCamera({ x: x / this.w * 2 - 1, y: 1 - py / this.h * 2 }, this.cam);
      const n = this.cam.getWorldDirection(V3()), pl = new T.Plane().setFromNormalAndCoplanarPoint(n, this.target.clone().addScaledVector(n, -2.4)), p = this.ray.ray.intersectPlane(pl, V3());
      const s = this.pick(h.type, x, py); h.slot = s; h.g.visible = !s && !!p; if (p) h.g.position.copy(p);
      if (this.slide) { this.slide.visible = !!(s && s.rail && !s.rail.on); if (this.slide.visible) this.slide.position.set(...P.pose(s, h.type).p); }
      this.ghosts.forEach(g => { if (!g.userData.slot || g === this.slide) return; const on = s && g.userData.slot.id === s.id; g.traverse(o => { if (o.isMesh) o.material = on ? View.snapMat : View.ghostMat; }); });
    }
    release() {
      const h = this.held; if (!h) return null; const s = h.slot; let why = null;
      if (s) { this.put(s.id, h.type, 'drop'); this.on.place(s.id, h.type); } else if (h.x !== undefined) why = this.whyNot(h.type, h.x, h.y);
      this.drop(); if (!s) this.on.miss(why); return s;
    }
    drop() { if (this.held) { this.fx.remove(this.held.g); this.held = null; } this.clearGhosts(); }
    /* 가는 막대나 줄은 근처를 눌러도 잡아 줘요 */
    near(x, y) {
      const own = i => i && this.placed[i] ? i : null, c = own(this.hit(x, y)); if (c) return c;
      for (const r of [10, 20, 30]) for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, i = own(this.hit(x + r * Math.cos(a), y + r * Math.sin(a))); if (i) return i; }
      return null;
    }
    hit(x, y) {
      this.ray.setFromCamera({ x: x / this.w * 2 - 1, y: 1 - y / this.h * 2 }, this.cam);
      for (const h of this.ray.intersectObjects(this.root.children, true)) { let o = h.object; while (o && !('id' in (o.userData || {}))) o = o.parent; if (o && o.userData.id) return o.userData.id; if (o) return null; } return null;
    }
    bind() {
      const cv = this.cv, pt = new Map(); let mode = null, sx, sy, id, moved, pinch = 0; cv.style.touchAction = 'none';
      const xy = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
      cv.addEventListener('pointerdown', e => {
        const [x, y] = xy(e); pt.set(e.pointerId, [x, y]); try { cv.setPointerCapture(e.pointerId); } catch (_) {}
        if (pt.size === 2) { mode = 'pinch'; const [a, b] = [...pt.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); this.drop(); return; }
        clearTimeout(this.press); sx = x; sy = y; moved = 0; id = this.enabled ? (this.tapOnly ? null : this.near(x, y)) : null; mode = this.armed && this.enabled ? 'arm' : id && this.items[id] && this.enabled && !this.tapOnly ? 'lift' : 'turn'; if (mode === 'arm') this.held.touch = e.pointerType === 'touch';
        /* 손가락으로는 꾹 눌러야 놓은 부재를 집어요. 화면을 돌리다 잘못 집지 않게 */
        if (mode === 'lift' && e.pointerType === 'touch') { mode = 'turn'; const me = id; this.press = setTimeout(() => { if (mode !== 'turn' || moved > 8 || !pt.size || pt.size > 1 || !this.placed[me]) return; if (!C.canRemove(this.b, this.placed, me)) return this.wobble(me); if (navigator.vibrate) navigator.vibrate(18); const t = this.placed[me]; this.take(me); this.on.remove(me, t); this.hold(t, true); mode = 'drag'; this.moveHeld(sx, sy); }, 260); }
      });
      cv.addEventListener('pointermove', e => {
        const [x, y] = xy(e); if (!pt.has(e.pointerId)) { if (this.held && this.armed) this.moveHeld(x, y); return; }
        const [px, py] = pt.get(e.pointerId); pt.set(e.pointerId, [x, y]); moved = Math.max(moved, Math.hypot(x - sx, y - sy));
        if (mode === 'pinch' && pt.size === 2) { const [a, b] = [...pt.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); this.zoom = clamp(this.zoom * pinch / d, 0.45, 1.5); pinch = d; return; }
        if (mode === 'arm') { if (moved > 6) { this.moveHeld(x, y); } return; }
        if (mode === 'lift' && moved > 8) {
          if (C.canRemove(this.b, this.placed, id)) { const t = this.placed[id]; this.take(id); this.on.remove(id, t); this.hold(t, e.pointerType === 'touch'); mode = 'drag'; } else { this.wobble(id); mode = 'turn'; }
        }
        if (mode === 'drag') this.moveHeld(x, y);
        else if (mode === 'turn') { this.yaw = clamp(this.yaw - (x - px) * 0.006, -1.25, 1.25); this.pitch = clamp(this.pitch + (y - py) * 0.005, 0.03, 0.95); }
      });
      const up = e => {
        const [x, y] = xy(e), had = pt.delete(e.pointerId); if (!had) return;
        if (mode === 'drag') this.release();
        else if (mode === 'arm') { this.moveHeld(x, y); if (this.held && this.held.slot) { const t = this.held.type; this.release(); if (this.onArmed) this.onArmed(t); } else this.on.miss(this.whyNot(this.held.type, this.held.x, this.held.y)); }
        else if (mode !== 'pinch' && moved < 8) { if (this.onHero(x, y)) this.on.hero && this.on.hero(); else this.on.tap(this.near(x, y), x, y); }
        if (!pt.size) mode = null;
      };
      cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', e => { pt.delete(e.pointerId); if (mode === 'drag') { this.drop(); this.on.miss(null); } mode = null; });
      cv.addEventListener('wheel', e => { e.preventDefault(); this.zoom = clamp(this.zoom * (1 + Math.sign(e.deltaY) * 0.06), 0.6, 1.5); }, { passive: false });
    }
    arm(type) { this.armed = type; if (type) this.hold(type, false); else this.drop(); }
    wobble(id) { const g = this.items[id]; if (!g) return; const x = g.userData.home.x; this.anim(260, t => { g.position.x = x + Math.sin(t * 18) * 0.05 * (1 - t); }, () => { g.position.x = x; }); }

    /* ───── 표시 ───── */
    tint(ids, color, k) {
      Object.values({ ...this.items, ...this.env }).forEach(g => { const on = ids && ids.includes(g.userData.id) && g.userData.type !== 'roof'; if (!on && !g.userData.tint) return; g.userData.tint = on;
        g.traverse(o => { if (!o.isMesh) return; if (!o.userData.m0) o.userData.m0 = o.material; if (!on) { o.material = o.userData.m0; return; } if (o.material === o.userData.m0) o.material = o.userData.m0.clone(); const q = Math.min(0.85, (k === undefined ? 0.45 : k) * 1.7); o.material.color.copy(o.userData.m0.color).lerp(lin(color), Math.max(0, q)); }); });
    }
    showHint(id, type) { const s = C.slotOf(this.b, id), g = P.make(type, s.s), q = P.pose(s, type); g.position.set(...q.p); g.rotation.set(...q.r); g.scale.x = q.sx; g.traverse(o => { if (o.isMesh) { o.material = View.snapMat; o.castShadow = false; } }); this.fx.add(g); (this.hintG = this.hintG || []).push(g); }
    clearHint() { (this.hintG || []).forEach(g => this.fx.remove(g)); this.hintG = null; }
    showPaths(on) {
      if (this.paths) { this.fx.remove(this.paths); this.paths = null; } if (!on || !this.b.paths) return;
      const g = new T.Group(); g.userData.dots = []; const col = { push: lin('#1f7fd6'), pull: lin('#f07818') };
      this.b.paths(this.placed).forEach(p => {
        const pts = p.pts.map(q => V3(...q)), cv = pts.length > 2 ? new T.CatmullRomCurve3(pts, false, 'centripetal') : new T.LineCurve3(pts[0], pts[1]), w = 0.055 * (p.f ? clamp(p.f / 3.4, 0.7, 1.7) : 1);
        const line = new T.Mesh(new T.TubeGeometry(cv, 28, w, 7), new T.MeshBasicMaterial({ toneMapped: false, color: col[p.k], depthTest: false, transparent: true, opacity: 0.85 })); line.renderOrder = 20; g.add(line);
        const n = p.f ? 2 : Math.max(1, Math.round(cv.getLength() / 1.3)); for (let i = 0; i < n; i++) { const a = new T.Mesh(new T.ConeGeometry(w * 3, w * 6.5, 10), new T.MeshBasicMaterial({ toneMapped: false, color: col[p.k], depthTest: false, transparent: true })); a.renderOrder = 21; g.add(a); g.userData.dots.push({ a, cv, o: i / n, fix: p.f ? i : -1, k: p.k, len: cv.getLength() }); }
      }); this.paths = g; this.fx.add(g);
    }
    kinds() { return this.b.paths ? [...new Set(this.b.paths(this.placed).map(p => p.k))] : []; }

    /* ───── 재하 실험 ───── */
    startTest(info) { this.info = info; this.enabled = false; Object.entries(this.items).filter(([i]) => C.TEMP[this.placed[i]]).forEach(([, g]) => { const y = g.position.y; this.anim(700, t => { g.position.y = y - 4 * t * t; g.rotation.x = t * 0.5; }, () => { g.visible = false; }); }); Object.values(this.env).filter(g => g.userData.frame).forEach(g => { const y = g.position.y; this.anim(700, t => { g.position.y = y - 5 * t * t; }, () => { g.visible = false; }); }); }
    strip() { Object.entries(this.items).forEach(([i, g]) => { if (C.TEMP[this.placed[i]]) g.visible = false; }); Object.values(this.env).forEach(g => { if (g.userData.frame) g.visible = false; }); }
    /* r = 올린 무게 ÷ 한계. 클수록 크게 휘어요 */
    stress(r) { const a = this.stressR, b = Math.min(1, r); this.anim(260, t => { this.stressR = a + (b - a) * t; this.applyWarp(); }); this.tint(b >= 0.7 ? this.info.weak : null, '#ff2a10', (b - 0.6) * 0.55); this.shake = b >= 0.7 ? 1 : 0; }
    warp(p, isLoad, type) {
      const f = this.info, r = this.stressR * this.stressR, o = { dx: 0, dy: 0, rz: 0, rx: 0 }; if (!f) return o; const m = f.mode;
      const bump = (cx, w, a) => { const u = (p.x - cx) / w; return Math.abs(u) < 0.5 ? -a * Math.cos(Math.PI * u) ** 2 : 0; };
      if (m === 'sway') { const k = clamp((p.y - f.y0) / f.H, 0, 1.1); o.dx = r * 0.5 * k; o.rz = type === 'scol' && p.y > f.y0 ? -r * 0.11 : 0; }
      else if (m === 'bend') { if (isLoad || (type && type.startsWith('bar'))) o.dy = bump(f.cx, f.w, r * Math.min(0.6, f.w * 0.075)); }
      else if (m === 'snap') o.dy = isLoad || type === 'rib' || type === 'post' || (type && type.startsWith('bar')) ? bump(0, 10, r * 0.2) : 0;
      else if (m === 'drop') { const k = clamp((p.y - 2.6) / 1.4, 0, 1); o.dy = -r * 0.16 * k; o.dx = Math.sign(p.x) * r * 0.07 * (1 - Math.abs(k - 0.4)) * (Math.abs(p.x) > 0.3 ? 1 : 0); }
      else if (m === 'droop') { if (isLoad || type === 'roof') { o.rx = r * 0.13; const z = p.z; o.dy = -z * Math.sin(o.rx); } }
      else if (['lean', 'inward', 'tilt'].includes(m)) {
        const inw = m === 'inward' ? -1 : 1, sg = Math.sign(p.x) || 1, k = clamp((p.y - f.y0) / f.H, 0, 1.2);
        const act = m === 'tilt' ? type === 'tower' : Math.abs(p.x) >= f.x0 && (!f.side || sg === f.side), dir = m === 'tilt' ? f.side : sg * inw;
        if (act && type !== 'vault') { o.dx = dir * r * 0.34 * k * k; o.rz = -dir * r * 0.11 * k; } else if (m === 'lean' && (p.y > f.H - 0.2 || type === 'vault')) { o.dy = -r * 0.16; if (f.side) o.dx = f.side * r * 0.1; }
      } return o;
    }
    applyWarp() {
      if (!this.info || this.bodies) return;
      const each = (g, isLoad) => {
        const h = g.userData.home, ty = g.userData.type, w = this.warp(isLoad || ty === 'roof' ? h : g.userData.id && this.items[g.userData.id] ? this.anchor(g.userData.id) : h, isLoad, ty), R = g.userData.rot;
        if (g.userData.flex) { this.flex(g); return; } if (g.userData.fly) return;
        g.position.set(h.x + w.dx, h.y + (ty === 'roof' ? 0 : w.dy), h.z); g.rotation.set((R ? R.x : 0) + w.rx, R ? R.y : 0, (R ? R.z : 0) + w.rz);
      };
      Object.values(this.items).forEach(g => each(g)); Object.values(this.env).forEach(g => { if (g.userData.flex) this.flex(g); }); this.loads.forEach(g => each(g, true));
    }
    flex(g) { g.traverse(o => { if (!o.isMesh || !o.geometry.parameters || !o.geometry.parameters.widthSegments) return; const a = o.geometry.attributes.position; if (!o.userData.y0) o.userData.y0 = Float32Array.from({ length: a.count }, (_, i) => a.getY(i)); for (let i = 0; i < a.count; i++) a.setY(i, o.userData.y0[i] + this.warp(V3(g.position.x + a.getX(i), 0, 0), true).dy); a.needsUpdate = true; }); }

    /* ───── 무너짐 ───── */
    collapse() {
      const f = this.info, b = this.b; let seed = 97; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647, S = () => R() * 2 - 1; this.shake = 0; this.tint(null);
      const rest = { ...this.placed }; f.weak.forEach(i => delete rest[i]); let keep = (b.allFall ? [] : C.standing(b, rest)).filter(i => this.placed[i] !== 'roof' && !(f.mode === 'lean' && ['gable', 'channel'].includes(this.placed[i])));
      const bridge = b.set === 'river', deckEnv = this.env.deck; const list = []; const cx = clamp(f.cx || 0, -3.5, 3.5);
      const body = (g, v, w, d) => { const bb = new T.Box3().setFromObject(g), c = bb.getCenter(V3()); if (g.userData.type || g.children.length) { const piv = new T.Group(); piv.position.copy(c); this.root.add(piv); piv.attach(g); g = piv; } const q = g.quaternion.clone(); list.push({ g, v, w, d, q, e: this.half(g) }); };
      const breakDeck = (type, w, p) => [-1, 1].forEach(s => { const L = s < 0 ? cx + w / 2 : w / 2 - cx; if (L < 0.4) return; const h = P.make(type, { w: L - 0.08 }); h.position.set(p.x + cx + s * L / 2, p.y, p.z); this.root.add(h); body(h, V3(-s * 0.25, -0.6, 0), V3(0, 0, s * (0.75 + R() * 0.3)), 0); });
      for (const [id, g] of Object.entries(this.items)) {
        if (C.TEMP[this.placed[id]]) { g.visible = false; continue; } if (keep.includes(id) && !(bridge && id === 'deck')) continue; const x = this.anchor(id).x, sg = Math.sign(x) || (R() < 0.5 ? -1 : 1), weak = f.weak.includes(id), y = g.position.y;
        if (g.userData.flex) { this.root.remove(g); breakDeck(g.userData.type, (C.slotOf(b, id).s || {}).w || 9.6, g.position); continue; }
        let v, w; const m = f.mode;
        if (m === 'lean') { const out = f.side && sg !== f.side ? 0.15 : 1; v = V3(sg * out * (0.7 + y * 0.42), 0.2, S() * 0.4); w = V3(S() * 0.4, S() * 0.4, -sg * out * (0.7 + R() * 0.7)); if (Math.abs(x) < 1.4) { v.set(S() * 0.4, -0.4, S() * 0.5); w.set(S() * 0.5, 0, S() * 0.6); } }
        else if (m === 'sway') { v = V3(1.1 + y * 0.45, 0.1, S() * 0.4); w = V3(S() * 0.3, S() * 0.2, -0.8 - R() * 0.5); }
        else if (m === 'inward') { v = V3(-sg * (0.5 + y * 0.3), 0, S() * 0.3); w = V3(0, 0, sg * 0.8); }
        else if (m === 'tilt') { v = V3(f.side * (0.4 + y * 0.35), 0, S() * 0.2); w = V3(0, 0, -f.side * 0.7); }
        else if (m === 'droop') { v = V3(S() * 0.25, 0, 1.1 + y * 0.1); w = V3(1.0 + R() * 0.4, S() * 0.2, S() * 0.15); }
        else { v = V3(sg * (0.2 + Math.abs(x) * 0.45), weak ? -0.8 : 0.1, S() * 0.8); w = V3(S(), S() * 0.6, S() * 1.4); }
        body(g, v, w, weak ? 0 : 0.12 + R() * 0.16);
      }
      if (deckEnv) { const p = deckEnv.position.clone(), w = b.env.find(e => e.id === 'deck').s.w; this.root.remove(deckEnv); delete this.env.deck; breakDeck('sdeck', w, p); }
      this.loads.forEach(g => body(g, V3(S() * 1.6, 0.6 + R(), f.mode === 'droop' ? 1.8 + R() : S() * 1.8), V3(S() * 3, S() * 2, S() * 3), 0.05 + R() * 0.12));
      this.bodies = list; this.bt = 0; if (this.hero && !this.safe) { const g = this.hero, u = g.userData; this.fell = true; if (this.onDeck) { const y = u.y; this.act('fear'); this.anim(900, t => { u.y = y - (y - this.floor + 0.6) * t * t; }); } else this.act('down'); } this.quake(500); this.slowmo = calm ? 0 : 0.42; this.punch = -1.2; const c = this.target.clone(); for (let i = 0; i < 5; i++) this.puff(V3(c.x + S() * 3, this.floor + 0.4 + R() * 2, S()), 7);
      return this.wait(2700);
    }
    half(g) { const q = g.quaternion.clone(); g.quaternion.identity(); g.updateMatrixWorld(true); const s = new T.Box3().setFromObject(g).getSize(V3()).multiplyScalar(0.5); g.quaternion.copy(q); return s; }
    simulate(dt) {
      this.bt += dt; const ax = [V3(1, 0, 0), V3(0, 1, 0), V3(0, 0, 1)], up = V3(0, 1, 0);
      for (const o of this.bodies) {
        if (this.bt < o.d || o.still) continue; const inW = this.water !== null && o.g.position.y < this.water; o.v.y -= (inW ? 3.5 : 12) * dt; if (inW) o.v.multiplyScalar(1 - 2.6 * dt);
        o.g.position.addScaledVector(o.v, dt); const a = o.w.length(); if (a > 1e-4) o.g.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(o.w.clone().multiplyScalar(1 / a), a * dt));
        /* 바닥에 닿으면 가장 가까운 면으로 눕혀요 */
        const loc = ax.map(v => v.clone().applyQuaternion(o.g.quaternion)), ext = Math.abs(loc[0].y) * o.e.x + Math.abs(loc[1].y) * o.e.y + Math.abs(loc[2].y) * o.e.z, over = this.floor + ext - o.g.position.y;
        if (over > 0) {
          o.g.position.y += over; if (o.v.y < -2.4 && !o.hit) { o.hit = 1; this.puff(o.g.position.clone(), 3); if (this.on.thud) this.on.thud(); } o.v.y = Math.abs(o.v.y) * 0.18; o.v.x *= 1 - 5 * dt; o.v.z *= 1 - 5 * dt; o.w.multiplyScalar(1 - 7 * dt);
          let k = 0; loc.forEach((v, i) => { if (Math.abs(v.y) > Math.abs(loc[k].y)) k = i; }); const to = loc[k].clone().multiplyScalar(Math.sign(loc[k].y) || 1), fix = new T.Quaternion().setFromUnitVectors(to, up); o.g.quaternion.premultiply(new T.Quaternion().slerp(fix, Math.min(1, 7 * dt)));
          if (this.bt > 4) o.still = true;
        }
      }
    }
    puff(p, n) { if (calm) return; for (let i = 0; i < n; i++) { const s = new T.Sprite(View.dust.clone()); s.position.copy(p); const a = Math.random() * 6.3, v = 0.5 + Math.random(); s.scale.setScalar(0.2); this.fx.add(s); this.anim(520 + Math.random() * 300, t => { s.position.x += Math.cos(a) * v * 0.012; s.position.z += Math.sin(a) * v * 0.012; s.position.y += 0.006; s.scale.setScalar(0.2 + t * 0.8); s.material.opacity = 0.4 * (1 - t); }, () => this.fx.remove(s)); } }

    /* ───── 그리기 ───── */
    /* 느린 기기에서는 해상도, 그림자 순서로 낮춰 움직임을 지켜요 */
    tune(ms) {
      if (ms <= 0 || ms > 1000 || this.paused || this.level > 2) return; const q = this.slow || (this.slow = { n: 0, t: 0 }); q.n++; q.t += ms; if (q.n < 30) return;
      const avg = q.t / q.n; this.slow = null; if (avg < 34) return; this.level = (this.level || 0) + 1;
      if (this.level === 1) this.r.setPixelRatio(1); else if (this.level === 2) { this.sun.shadow.mapSize.set(1024, 1024); if (this.sun.shadow.map) { this.sun.shadow.map.dispose(); this.sun.shadow.map = null; } this.r.setPixelRatio(0.8); } else this.r.setPixelRatio(0.65);
      this.resize();
    }
    tick(now) {
      const raw = now - (this.last || now), dt = Math.min(0.033, raw / 1000); this.last = now; this.tune(raw); if (!this.cv.offsetParent) return; if (this.over) return this.over(now, Math.min(0.08, raw / 1000)); if (!this.b || this.paused) return;
      for (const a of this.anims.slice()) { if (!this.anims.includes(a)) continue; const t = Math.min(1, (performance.now() - a.s) / a.ms); a.f(t); if (t >= 1) { this.anims.splice(this.anims.indexOf(a), 1); if (a.done) a.done(); } }
      if (this.bodies) { const k = this.slowmo > 0 ? 0.28 : 1; this.slowmo -= dt; this.simulate(dt * k); } this.animHero(now, dt); this.prowl(dt); this.drift(now); if (this.frame) this.frame(); this.punch = (this.punch || 0) * (1 - Math.min(1, dt * 4));
      if (this.shake && !calm && !this.bodies) this.root.position.x = Math.sin(now * 0.05) * 0.012; else this.root.position.x = 0;
      if (this.paths) this.paths.userData.dots.forEach(d => { const beat = 0.05 * (1 + Math.sin(now * 0.004)) / 2, t = d.fix < 0 ? (d.o + now * 0.0009 / Math.max(1, d.len)) % 1 : d.k === 'push' ? (d.fix ? 0.68 - beat : 0.32 + beat) : (d.fix ? 0.68 + beat : 0.32 - beat); const tan = d.cv.getTangentAt(t); if (d.fix >= 0 && (d.fix === 1) === (d.k === 'push')) tan.negate(); d.a.position.copy(d.cv.getPointAt(t)); d.a.quaternion.setFromUnitVectors(V3(0, 1, 0), tan); });
      if (this.hintG) { View.snapMat.opacity = 0.35 + 0.2 * Math.sin(now * 0.005); } else View.snapMat.opacity = 0.55;
      if (this.auto) this.yaw = Math.sin(now * 0.00022) * 0.7;
      this.kick = performance.now() < (this.kickEnd || 0) ? 1 : (this.kick || 0) * 0.9; this.place(now); const sm = this.r.shadowMap; sm.autoUpdate = !this.level; if (this.level) sm.needsUpdate = !!(this.odd = !this.odd); this.r.render(this.scene, this.cam); if (this.eat && this.beast) W.front(this.r, this.scene, this.cam, this.beast.g);
    }
    place(now) {
      if (this.eat && this.beast) { const o = this.beast, h = V3(), t = clamp((performance.now() - this.eat.t) / this.eat.d, 0, 1), k = o.k * (4.4 - this.eat.k * t * t); o.g.updateMatrixWorld(true); o.g.userData.head.getWorldPosition(h); const r = o.g.rotation.y, j = this.eat.slow ? 0 : Math.sin(now * 0.05) * 0.03; h.y += 0.1 * o.k; this.cam.position.set(h.x + Math.sin(r) * k + j, h.y - 0.15 * o.k * t, h.z + Math.cos(r) * k); this.cam.lookAt(h.x, h.y, h.z); this.cam.updateMatrixWorld(); return; }
      const asp = this.w / this.h, fit = Math.max(asp < 1 ? 1.76 / asp : asp < 1.55 ? 1.55 / asp : 1, asp > 1 ? this.fit || 1 : 1), d = this.dist * this.zoom * Math.min(fit, 3.1) * (1 + (this.punch || 0) * 0.035), t = this.target, k = this.kick > 0.02 ? this.kick * 0.12 : 0;
      this.cam.position.set(t.x + d * Math.sin(this.yaw) * Math.cos(this.pitch), t.y + d * Math.sin(this.pitch) + 0.4 + Math.sin(now * 0.09) * k, t.z + d * Math.cos(this.yaw) * Math.cos(this.pitch));
      this.cam.lookAt(t.x, t.y - this.shift * d * 0.1, t.z); if (this.side && asp > 1.2) this.cam.translateX(-this.side * 0.61 * asp * d); if (asp < 1) this.cam.translateX(-0.045 * asp * d); this.cam.updateMatrixWorld();
    }
    /* 부재 상자에 쓸 작은 그림 */
    static thumbs(types) {
      const c = document.createElement('canvas'), n = 176, r = new T.WebGLRenderer({ canvas: c, antialias: true, alpha: true, preserveDrawingBuffer: true }), s = new T.Scene(), cam = new T.PerspectiveCamera(24, 1, 0.1, 100), out = {};
      r.setSize(n, n, false); r.outputEncoding = T.sRGBEncoding; s.add(new T.HemisphereLight('#f4f8ff', '#b39a78', 0.72)); const l = new T.DirectionalLight('#fff0d4', 1.0); l.position.set(-3, 6, 6); s.add(l);
      types.forEach(([t, b]) => {
        const sl = C.anySlot(b, t), g = P.make(t, t === 'cable' || t === 'stay' ? sl.s : sl.s); if (t.startsWith('bar')) g.rotation.set(0, 0, t === 'barV' ? Math.PI / 2 : t === 'barD' ? Math.PI / 4 : 0);
        s.add(g); const bb = new T.Box3().setFromObject(g), c0 = bb.getCenter(V3()), z = bb.getSize(V3()), R = Math.min(z.length() / 2, Math.max(z.x, z.y, z.z) * 0.62); const d = R / Math.sin(0.209); const yaw = ['armS', 'armL', 'wing'].includes(t) ? 1.0 : z.x > 5 ? 0.35 : 0.6;
        cam.position.set(c0.x + d * Math.sin(yaw) * 0.93, c0.y + d * 0.36, c0.z + d * Math.cos(yaw) * 0.93); cam.lookAt(c0); r.render(s, cam); out[t] = c.toDataURL('image/png'); s.remove(g);
      }); r.dispose(); r.forceContextLoss && r.forceContextLoss(); return out;
    }
    /* 부재 이름표를 붙일 자리 */
    static tagsOf(b, placed) { const ids = Object.keys(placed), used = new Set(); return (b.tags || []).map(([k, label, dx = 0, dy = 0, dz = 0]) => { if (k === 'e') return { id: null, label, v: V3(dx, dy, dz) }; const id = placed[k] && (dx || dy || dz || !used.has(k)) ? k : ids.find(i => i.startsWith(k) && !used.has(i)); if (!id) return null; used.add(id); const s = C.slotOf(b, id); return s && { id, label, v: V3(...P.anchorOf(s, placed[id])).add(V3(dx, dy, dz)) }; }).filter(Boolean); }
    /* 이름표가 겹치면 위아래로 벌려요 */
    /* 이름표를 그림 밖에 줄 세우고 선으로 부재를 가리켜요. 옆으로 긴 구조물은 위아래에, 높은 구조물은 양옆에 */
    static callout(l, q, lo, hi, W, gap) {
      const wide = q.x1 - q.x0 > (q.y1 - q.y0) * 1.5 && l.length > 1, line = (a, k, s, min, max) => { a.sort((u, v) => u[k] - v[k]); let p = min; a.forEach(o => { o[k + 'c'] = Math.max(o[k], p + o[s] / 2); p = o[k + 'c'] + o[s] / 2 + gap / 2; }); p = max; for (let i = a.length - 1; i >= 0; i--) { const o = a[i]; o[k + 'c'] = Math.min(o[k + 'c'], p - o[s] / 2); p = o[k + 'c'] - o[s] / 2 - gap / 2; } };
      const cut = [...l].sort((a, b) => wide ? a.y - b.y : a.x - b.x), n = Math.ceil(l.length / 2);
      [cut.slice(0, n), cut.slice(n)].forEach((a, k) => { const d = k ? 1 : -1; if (wide) { line(a, 'x', 'w', 4, W - 4); a.forEach(o => { o.yc = Math.min(hi - o.h / 2, Math.max(lo + o.h / 2, (k ? q.y1 : q.y0) + d * (gap + o.h / 2))); o.ex = o.xc; o.ey = o.yc - d * o.h / 2; }); } else { line(a, 'y', 'h', lo, hi); a.forEach(o => { o.xc = Math.min(W - 4 - o.w / 2, Math.max(4 + o.w / 2, (k ? q.x1 : q.x0) + d * (gap + o.w / 2))); o.ex = o.xc - d * o.w / 2; o.ey = o.yc; }); } });
      return l;
    }
    /* 구조물이 화면에서 차지하는 네모 */
    static area(bb, f) { const q = { x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 }; for (let i = 0; i < 8; i++) { const p = f(V3(i & 1 ? bb.max.x : bb.min.x, i & 2 ? bb.max.y : bb.min.y, i & 4 ? bb.max.z : bb.min.z)); q.x0 = Math.min(q.x0, p.x); q.x1 = Math.max(q.x1, p.x); q.y0 = Math.min(q.y0, p.y); q.y1 = Math.max(q.y1, p.y); } return q; }
    /* 둥근 기둥처럼 모서리가 없는 부재의 바깥 선: 앞을 보는 면과 뒤를 보는 면이 만나는 곳 */
    static rim(geo, eye) {
      const p = geo.attributes.position, ix = geo.index, n = ix ? ix.count : p.count, E = new Map(), out = [], K = i => Math.round(p.getX(i) * 500) + ',' + Math.round(p.getY(i) * 500) + ',' + Math.round(p.getZ(i) * 500), a = V3(), b = V3(), c = V3(), q = V3();
      for (let t = 0; t < n; t += 3) { const v = [0, 1, 2].map(k => ix ? ix.getX(t + k) : t + k), h = v.map(K); if (h[0] === h[1] || h[1] === h[2] || h[2] === h[0]) continue; a.fromBufferAttribute(p, v[0]); b.fromBufferAttribute(p, v[1]); c.fromBufferAttribute(p, v[2]); q.copy(eye).sub(a); const f = b.sub(a).cross(c.sub(a)).dot(q) > 0; for (let k = 0; k < 3; k++) { const m = (k + 1) % 3, id = h[k] < h[m] ? h[k] + '|' + h[m] : h[m] + '|' + h[k], o = E.get(id); if (o === undefined) E.set(id, f); else if (o !== f) { [v[k], v[m]].forEach(i => out.push(p.getX(i), p.getY(i), p.getZ(i))); E.set(id, f); } } }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(out, 3)); return g;
    }
    /* 파란 설계도: 완성된 모양을 선으로만 그려요 */
    static blue(b) {
      const W_ = 1120, H_ = 640, c = document.createElement('canvas'), r = new T.WebGLRenderer({ canvas: c, antialias: true, preserveDrawingBuffer: true }), s = new T.Scene(), asp = W_ / H_, cam = new T.PerspectiveCamera(22, asp, 0.1, 200), pl = Object.fromEntries(Object.entries(b.good || {}).filter(([, t]) => !C.TEMP[t])); r.setSize(W_, H_, false); r.outputEncoding = T.sRGBEncoding;
      s.background = new T.Color('#000000'); const fill = new T.MeshBasicMaterial({ color: lin('#000000'), polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }), ln = new T.LineBasicMaterial({ color: lin('#ffffff') }), g = new T.Group(), geos = bake(b, pl).parts.map(([geo]) => geo); geos.forEach(geo => g.add(new T.Mesh(geo, fill), new T.LineSegments(new T.EdgesGeometry(geo, 20), ln))); s.add(g);
      const bb = new T.Box3().setFromObject(g), z = bb.getSize(V3()), m = bb.getCenter(V3()), yaw = 0.42, w = z.x * Math.cos(yaw) + z.z * Math.sin(yaw), long = w > z.y * 1.5, d = Math.max(z.y * (long ? 1.75 : 1.16), w / asp * (long ? 1.12 : 1.95)) * 0.62 / Math.tan(11 * Math.PI / 180) + z.z / 2; cam.position.set(m.x + Math.sin(yaw) * d * 0.97, m.y + d * (Object.values(pl).includes('roof') ? -0.09 : 0.2), m.z + Math.cos(yaw) * d * 0.97); cam.lookAt(m); cam.setViewOffset(W_, H_, 0, -34, W_, H_); cam.updateMatrixWorld(); geos.forEach(geo => g.add(new T.LineSegments(View.rim(geo, cam.position), ln))); r.render(s, cam);
      const o = document.createElement('canvas'); o.width = W_; o.height = H_; const x = o.getContext('2d'); /* 손으로 그은 분필 선처럼 살짝 어긋나게 겹쳐 그리고, 밝기를 투명도로 바꿔 낡은 종이 위에 얹어요 */
      x.drawImage(c, 0, 0); x.globalCompositeOperation = 'lighten'; [[1, 0], [0, 1], [1, 1]].forEach(([i, j]) => x.drawImage(c, i, j)); x.globalAlpha = 0.42; x.setTransform(1.006, 0.004, -0.003, 1.004, -4, 1); x.drawImage(c, 0, 0); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; { const m = x.getImageData(0, 0, W_, H_), q = m.data; let sd = 5; for (let i = 0; i < q.length; i += 4) { const v = q[i]; sd = (sd * 16807) % 2147483647; q[i] = 206; q[i + 1] = 222; q[i + 2] = 226; q[i + 3] = v * (0.55 + 0.45 * sd / 2147483647); } x.putImageData(m, 0, 0); } x.strokeStyle = 'rgba(170,200,214,.10)'; x.beginPath(); for (let i = 0; i < W_; i += 40) { x.moveTo(i, 0); x.lineTo(i, H_); } for (let i = 0; i < H_; i += 40) { x.moveTo(0, i); x.lineTo(W_, i); } x.stroke(); const at2 = v => { const q = v.project(cam); return { x: (q.x + 1) / 2 * W_, y: (1 - q.y) / 2 * H_ }; }, tags = View.callout(View.tagsOf(b, pl).map(t => ({ label: t.label, w: t.label.length * 42 + 22, h: 60, ...at2(t.v.clone()) })), View.area(bb, at2), 92, H_ - 6, W_, 26).map(t => { x.strokeStyle = x.fillStyle = 'rgba(255,214,120,.95)'; x.lineWidth = 3; x.beginPath(); x.moveTo(t.ex, t.ey); x.lineTo(t.x, t.y); x.stroke(); x.beginPath(); x.arc(t.x, t.y, 7, 0, 7); x.fill(); return { label: t.label, x: t.xc / W_, y: t.yc / H_ }; }); r.dispose(); r.forceContextLoss && r.forceContextLoss(); return { url: o.toDataURL('image/webp', 0.86), tags };
    }
    shot(w, h) { const ow = this.w, oh = this.h; this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.w = w; this.h = h; this.place(0); this.r.render(this.scene, this.cam); const o = document.createElement('canvas'); o.width = w; o.height = h; o.getContext('2d').drawImage(this.cv, 0, 0, w, h); this.w = ow; this.h = oh; this.resize(); return o; }
  }
  View.ghostMat = new T.MeshBasicMaterial({ toneMapped: false, color: lin('#8fd0ff'), transparent: true, opacity: 0.15, depthWrite: false });
  View.railMat = new T.MeshBasicMaterial({ color: lin('#bfe2ff'), transparent: true, opacity: 0.26, depthWrite: false }); View.tickMat = new T.MeshBasicMaterial({ color: lin('#e4f4ff'), transparent: true, opacity: 0.85, depthWrite: false });
  View.snapMat = new T.MeshBasicMaterial({ toneMapped: false, color: lin('#ffb400'), transparent: true, opacity: 0.55, depthWrite: false });
  { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), q = g.createRadialGradient(32, 32, 2, 32, 32, 30); q.addColorStop(0, 'rgba(255,248,232,1)'); q.addColorStop(1, 'rgba(255,248,232,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); View.dust = new T.SpriteMaterial({ map: new T.CanvasTexture(c), transparent: true, opacity: 0.4, depthWrite: false }); }
  View.bake = bake; window.View = View;
})();
