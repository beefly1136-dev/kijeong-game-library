/* 3D 무대: 끌어서 쌓기, 무게 올리기, 휘어짐, 무너짐, 힘의 길 */
(function () {
  'use strict';
  const T = THREE, C = CORE, P = PIECE;
  const V3 = (a, b, c) => new T.Vector3(a, b, c), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ease = t => 1 - Math.pow(1 - t, 3), clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  const lin = c => new T.Color(c).convertSRGBToLinear();
  class View {
    constructor(canvas, opt) {
      this.cv = canvas; this.on = Object.assign({ place() {}, remove() {}, tap() {}, miss() {}, land() {} }, opt || {});
      const r = this.r = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
      r.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); r.outputEncoding = T.sRGBEncoding; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.0;
      r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
      const s = this.scene = new T.Scene(); s.background = new T.Color('#d3e6ec');
      this.cam = new T.PerspectiveCamera(34, 1, 0.1, 120);
      s.add(new T.HemisphereLight('#eaf5fb', '#b89a74', 0.85));
      const d = this.sun = new T.DirectionalLight('#fff0d2', 1.55); d.position.set(-7, 13, 9); d.castShadow = true; d.shadow.mapSize.set(2048, 2048); d.shadow.bias = -0.0006; d.shadow.normalBias = 0.03;
      Object.assign(d.shadow.camera, { left: -12, right: 12, top: 12, bottom: -8, near: 1, far: 40 }); s.add(d);
      const f = new T.DirectionalLight('#cfe6ff', 0.35); f.position.set(8, 5, -6); s.add(f);
      this.stage = new T.Group(); this.root = new T.Group(); this.fx = new T.Group(); s.add(this.stage, this.root, this.fx);
      this.ray = new T.Raycaster(); this.items = {}; this.env = {}; this.loads = []; this.anims = []; this.bodies = null; this.ghosts = []; this.paths = null;
      this.yaw = 0.42; this.pitch = 0.22; this.zoom = 1; this.t0 = performance.now(); this.enabled = true; this.shift = 0;
      this.bind(); this.resize(); new ResizeObserver(() => this.resize()).observe(canvas.parentElement);
      const loop = n => { this.raf = requestAnimationFrame(loop); this.tick(n); }; this.raf = requestAnimationFrame(loop);
    }
    resize() { const e = this.cv.parentElement, w = e.clientWidth || 1, h = e.clientHeight || 1; this.w = w; this.h = h; this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); }

    /* ───── 판 불러오기 ───── */
    load(build, placed) {
      this.b = build; this.placed = {}; this.items = {}; this.env = {}; this.loads = []; this.anims = []; this.bodies = null; this.stressR = 0; this.info = null;
      [this.stage, this.root, this.fx].forEach(g => { while (g.children.length) g.remove(g.children[0]); }); this.ghosts = []; this.paths = null; this.hintG = null;
      this.ground(build.set);
      build.env.forEach((e, i) => { const g = P.make(e.t, e.s); g.position.set(...e.p); g.userData.id = e.id || null; g.userData.env = true; g.userData.home = g.position.clone(); this.root.add(g); this.env[e.id || 'env' + i] = g; g.userData.frame = !!e.frame; });
      const c = build.cam; this.yaw = c.yaw === undefined ? 0.42 : c.yaw; this.pitch = c.pitch === undefined ? 0.2 : c.pitch; this.zoom = 1; this.target = V3(...c.t); this.dist = c.d; this.spin = 0;
      Object.entries(placed || {}).forEach(([id, t]) => this.put(id, t));
    }
    ground(set) {
      const m = P.mats(), g = this.stage;
      const disc = (r, h, mt, y) => { const o = P.cyl(r, r * 1.02, h, mt, 72); o.position.y = y; o.castShadow = false; g.add(o); return o; };
      if (set === 'river') {
        disc(11.5, 0.5, m.wood, -2.05); disc(11.1, 0.7, m.soil, -1.55);
        const w = P.mesh(new T.CylinderGeometry(11.05, 11.05, 0.1, 72), m.water); w.position.y = -0.12; w.castShadow = false; g.add(w); this.floor = -1.1; this.water = -0.1;
      } else {
        this.floor = 0; this.water = null; disc(11.5, 0.5, m.wood, -0.62);
        if (set === 'han') { disc(11.1, 0.2, m.soil, -0.3); const p = P.box(12.4, 0.24, 6.4, m.grey, 0.05); p.position.y = -0.12; g.add(p); }
        else disc(11.1, 0.4, set === 'stone' ? m.grass : m.wood2, -0.2);
      }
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

    /* ───── 끌어서 쌓기 ───── */
    openSlots(type) { return this.b.slots.filter(s => C.canPlace(this.b, this.placed, s.id, type)); }
    showGhosts(type) {
      this.clearGhosts();
      this.openSlots(type).slice(0, 14).forEach(s => {
        const g = P.make(type, s.s), q = P.pose(s, type); g.position.set(...q.p); g.rotation.set(...q.r); g.scale.x = q.sx;
        g.traverse(o => { if (o.isMesh) { o.material = View.ghostMat; o.castShadow = o.receiveShadow = false; o.renderOrder = 5; } }); g.userData.slot = s; this.fx.add(g); this.ghosts.push(g);
      });
    }
    clearGhosts() { this.ghosts.forEach(g => this.fx.remove(g)); this.ghosts = []; }
    project(v) { const q = v.clone().project(this.cam); return { x: (q.x + 1) / 2 * this.w, y: (1 - q.y) / 2 * this.h }; }
    pick(type, x, y, reach) {
      let best = null, bd = reach || Math.max(64, this.h * 0.13);
      this.openSlots(type).forEach(s => { const q = this.project(V3(...P.anchorOf(s, type))), d = Math.hypot(q.x - x, q.y - y); if (d < bd) { bd = d; best = s; } }); return best;
    }
    /* 이 자리가 왜 안 되는지 가장 가까운 칸의 설명을 알려 줘요 */
    whyNot(type, x, y) { let best = null, bd = Math.max(80, this.h * 0.16); this.b.slots.filter(s => s.types.includes(type) && !this.placed[s.id]).forEach(s => { const q = this.project(V3(...P.anchorOf(s, type))), d = Math.hypot(q.x - x, q.y - y); if (d < bd) { bd = d; best = s; } }); return best && best.hint; }
    hold(type, touch) {
      this.drop(); const first = this.b.slots.find(s => s.types.includes(type)), g = P.make(type, first.s), q = P.pose(first, type); g.rotation.set(...(type[0] === 'b' && type.startsWith('bar') ? q.r : [0, 0, 0]));
      const bb = new T.Box3().setFromObject(g), c = bb.getCenter(V3()); g.children.forEach(o => { o.position.sub(c); }); if (['cable', 'stay', 'flying'].includes(type)) g.scale.setScalar(0.6);
      this.fx.add(g); g.visible = false; this.held = { type, g, touch, slot: null }; this.showGhosts(type);
    }
    moveHeld(x, y) {
      const h = this.held; if (!h) return; const py = y - (h.touch ? 46 : 0); h.x = x; h.y = py;
      this.ray.setFromCamera({ x: x / this.w * 2 - 1, y: 1 - py / this.h * 2 }, this.cam);
      const n = this.cam.getWorldDirection(V3()), pl = new T.Plane().setFromNormalAndCoplanarPoint(n, this.target.clone().addScaledVector(n, -2.4)), p = this.ray.ray.intersectPlane(pl, V3());
      const s = this.pick(h.type, x, py); h.slot = s; h.g.visible = !s && !!p; if (p) h.g.position.copy(p);
      this.ghosts.forEach(g => { const on = s && g.userData.slot.id === s.id; g.traverse(o => { if (o.isMesh) o.material = on ? View.snapMat : View.ghostMat; }); });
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
        sx = x; sy = y; moved = 0; id = this.enabled ? (this.tapOnly ? null : this.near(x, y)) : null; mode = this.armed && this.enabled ? 'arm' : id && this.items[id] && this.enabled && !this.tapOnly ? 'lift' : 'turn';
      });
      cv.addEventListener('pointermove', e => {
        const [x, y] = xy(e); if (!pt.has(e.pointerId)) { if (this.held && this.armed) this.moveHeld(x, y); return; }
        const [px, py] = pt.get(e.pointerId); pt.set(e.pointerId, [x, y]); moved = Math.max(moved, Math.hypot(x - sx, y - sy));
        if (mode === 'pinch' && pt.size === 2) { const [a, b] = [...pt.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); this.zoom = clamp(this.zoom * pinch / d, 0.6, 1.5); pinch = d; return; }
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
        else if (mode !== 'pinch' && moved < 8) this.on.tap(this.near(x, y), x, y);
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
    showHint(id, type) { this.clearHint(); const s = C.slotOf(this.b, id), g = P.make(type, s.s), q = P.pose(s, type); g.position.set(...q.p); g.rotation.set(...q.r); g.scale.x = q.sx; g.traverse(o => { if (o.isMesh) { o.material = View.snapMat; o.castShadow = false; } }); this.fx.add(g); (this.hintG = this.hintG || []).push(g); }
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
    startTest(info) { this.info = info; this.enabled = false; Object.values(this.env).filter(g => g.userData.frame).forEach(g => { const y = g.position.y; this.anim(700, t => { g.position.y = y - 5 * t * t; }, () => { g.visible = false; }); }); }
    addLoad(i) {
      const [x, y, z] = this.b.loadAt(i, this.placed), g = P.load(this.b.load, i); g.position.set(x, y + 3, z); g.userData.home = V3(x, y, z); g.userData.load = true; this.root.add(g); this.loads.push(g);
      return new Promise(res => this.anim(300, t => { g.position.y = y + 3 * (1 - t * t) + this.warp(V3(x, y, z), true).dy; g.userData.fly = t < 1; }, () => { g.userData.fly = false; this.puff(V3(x, y, z), 4); res(); }));
    }
    /* r = 올린 무게 ÷ 한계. 클수록 크게 휘어요 */
    stress(r) { const a = this.stressR, b = Math.min(1, r); this.anim(260, t => { this.stressR = a + (b - a) * t; this.applyWarp(); }); this.tint(b >= 0.7 ? this.info.weak : null, '#ff2a10', (b - 0.6) * 0.55); this.shake = b >= 0.7 ? 1 : 0; }
    warp(p, isLoad, type) {
      const f = this.info, r = this.stressR * this.stressR, o = { dx: 0, dy: 0, rz: 0, rx: 0 }; if (!f) return o; const m = f.mode;
      const bump = (cx, w, a) => { const u = (p.x - cx) / w; return Math.abs(u) < 0.5 ? -a * Math.cos(Math.PI * u) ** 2 : 0; };
      if (m === 'bend') { if (isLoad || (type && type.startsWith('bar'))) o.dy = bump(f.cx, f.w, r * Math.min(0.6, f.w * 0.075)); }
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
        if (keep.includes(id) && !(bridge && id === 'deck')) continue; const x = this.anchor(id).x, sg = Math.sign(x) || (R() < 0.5 ? -1 : 1), weak = f.weak.includes(id), y = g.position.y;
        if (g.userData.flex) { this.root.remove(g); breakDeck(g.userData.type, (C.slotOf(b, id).s || {}).w || 9.6, g.position); continue; }
        let v, w; const m = f.mode;
        if (m === 'lean') { const out = f.side && sg !== f.side ? 0.15 : 1; v = V3(sg * out * (0.7 + y * 0.42), 0.2, S() * 0.4); w = V3(S() * 0.4, S() * 0.4, -sg * out * (0.7 + R() * 0.7)); if (Math.abs(x) < 1.4) { v.set(S() * 0.4, -0.4, S() * 0.5); w.set(S() * 0.5, 0, S() * 0.6); } }
        else if (m === 'inward') { v = V3(-sg * (0.5 + y * 0.3), 0, S() * 0.3); w = V3(0, 0, sg * 0.8); }
        else if (m === 'tilt') { v = V3(f.side * (0.4 + y * 0.35), 0, S() * 0.2); w = V3(0, 0, -f.side * 0.7); }
        else if (m === 'droop') { v = V3(S() * 0.25, 0, 1.1 + y * 0.1); w = V3(1.0 + R() * 0.4, S() * 0.2, S() * 0.15); }
        else { v = V3(sg * (0.2 + Math.abs(x) * 0.45), weak ? -0.8 : 0.1, S() * 0.8); w = V3(S(), S() * 0.6, S() * 1.4); }
        body(g, v, w, weak ? 0 : 0.12 + R() * 0.16);
      }
      if (deckEnv) { const p = deckEnv.position.clone(), w = b.env.find(e => e.id === 'deck').s.w; this.root.remove(deckEnv); delete this.env.deck; breakDeck('sdeck', w, p); }
      this.loads.forEach(g => body(g, V3(S() * 1.6, 0.6 + R(), f.mode === 'droop' ? 1.8 + R() : S() * 1.8), V3(S() * 3, S() * 2, S() * 3), 0.05 + R() * 0.12));
      this.bodies = list; this.bt = 0; this.kick = calm ? 0 : 1; const c = this.target.clone(); for (let i = 0; i < 5; i++) this.puff(V3(c.x + S() * 3, this.floor + 0.4 + R() * 2, S()), 7);
      return this.wait(2100);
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
      const raw = now - (this.last || now), dt = Math.min(0.033, raw / 1000); this.last = now; this.tune(raw); if (!this.b || this.paused || !this.cv.offsetParent) return;
      for (const a of this.anims.slice()) { if (!this.anims.includes(a)) continue; const t = Math.min(1, (performance.now() - a.s) / a.ms); a.f(t); if (t >= 1) { this.anims.splice(this.anims.indexOf(a), 1); if (a.done) a.done(); } }
      if (this.bodies) this.simulate(dt);
      if (this.shake && !calm && !this.bodies) this.root.position.x = Math.sin(now * 0.05) * 0.012; else this.root.position.x = 0;
      if (this.paths) this.paths.userData.dots.forEach(d => { const beat = 0.05 * (1 + Math.sin(now * 0.004)) / 2, t = d.fix < 0 ? (d.o + now * 0.0009 / Math.max(1, d.len)) % 1 : d.k === 'push' ? (d.fix ? 0.68 - beat : 0.32 + beat) : (d.fix ? 0.68 + beat : 0.32 - beat); const tan = d.cv.getTangentAt(t); if (d.fix >= 0 && (d.fix === 1) === (d.k === 'push')) tan.negate(); d.a.position.copy(d.cv.getPointAt(t)); d.a.quaternion.setFromUnitVectors(V3(0, 1, 0), tan); });
      if (this.hintG) { View.snapMat.opacity = 0.35 + 0.2 * Math.sin(now * 0.005); } else View.snapMat.opacity = 0.55;
      if (this.auto) this.yaw = Math.sin(now * 0.00022) * 0.7;
      this.kick = (this.kick || 0) * 0.92; this.place(now); this.r.render(this.scene, this.cam);
    }
    place(now) {
      const asp = this.w / this.h, fit = asp < 1.55 ? 1.55 / asp : 1, d = this.dist * this.zoom * Math.min(fit, 2.6), t = this.target, k = this.kick > 0.02 ? this.kick * 0.12 : 0;
      this.cam.position.set(t.x + d * Math.sin(this.yaw) * Math.cos(this.pitch), t.y + d * Math.sin(this.pitch) + 0.4 + Math.sin(now * 0.09) * k, t.z + d * Math.cos(this.yaw) * Math.cos(this.pitch));
      this.cam.lookAt(t.x, t.y - this.shift * d * 0.1, t.z); if (this.side && asp > 1.2) this.cam.translateX(-this.side * 0.61 * asp * d); this.cam.updateMatrixWorld();
    }
    /* 부재 상자에 쓸 작은 그림 */
    static thumbs(types) {
      const c = document.createElement('canvas'), n = 176, r = new T.WebGLRenderer({ canvas: c, antialias: true, alpha: true, preserveDrawingBuffer: true }), s = new T.Scene(), cam = new T.PerspectiveCamera(24, 1, 0.1, 100), out = {};
      r.setSize(n, n, false); r.outputEncoding = T.sRGBEncoding; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.1; s.add(new T.HemisphereLight('#fff', '#cbb089', 1.1)); const l = new T.DirectionalLight('#fff3dc', 1.9); l.position.set(-3, 6, 6); s.add(l);
      types.forEach(([t, b]) => {
        const sl = b.slots.find(q => q.types.includes(t)), g = P.make(t, t === 'cable' || t === 'stay' ? sl.s : sl.s); if (t.startsWith('bar')) g.rotation.set(0, 0, t === 'barV' ? Math.PI / 2 : t === 'barD' ? Math.PI / 4 : 0);
        s.add(g); const bb = new T.Box3().setFromObject(g), c0 = bb.getCenter(V3()), z = bb.getSize(V3()), R = Math.min(z.length() / 2, Math.max(z.x, z.y, z.z) * 0.62); const d = R / Math.sin(0.209); const yaw = ['armS', 'armL', 'wing'].includes(t) ? 1.0 : z.x > 5 ? 0.35 : 0.6;
        cam.position.set(c0.x + d * Math.sin(yaw) * 0.93, c0.y + d * 0.36, c0.z + d * Math.cos(yaw) * 0.93); cam.lookAt(c0); r.render(s, cam); out[t] = c.toDataURL('image/png'); s.remove(g);
      }); r.dispose(); r.forceContextLoss && r.forceContextLoss(); return out;
    }
    shot(w, h) { const ow = this.w, oh = this.h; this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.w = w; this.h = h; this.place(0); this.r.render(this.scene, this.cam); const o = document.createElement('canvas'); o.width = w; o.height = h; o.getContext('2d').drawImage(this.cv, 0, 0, w, h); this.w = ow; this.h = oh; this.resize(); return o; }
  }
  View.ghostMat = new T.MeshBasicMaterial({ toneMapped: false, color: lin('#2b86d9'), transparent: true, opacity: 0.13, depthWrite: false });
  View.snapMat = new T.MeshBasicMaterial({ toneMapped: false, color: lin('#ffb400'), transparent: true, opacity: 0.55, depthWrite: false });
  { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), q = g.createRadialGradient(32, 32, 2, 32, 32, 30); q.addColorStop(0, 'rgba(255,248,232,1)'); q.addColorStop(1, 'rgba(255,248,232,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); View.dust = new T.SpriteMaterial({ map: new T.CanvasTexture(c), transparent: true, opacity: 0.4, depthWrite: false }); }
  window.View = View;
})();
