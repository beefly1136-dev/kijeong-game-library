/* 3D 강당 — three.js r128 */
(function () {
  'use strict';
  const T = THREE;
  const FONT = "'Pretendard','Apple SD Gothic Neo','Malgun Gothic',sans-serif";

  /* ---------- 배치 상수 ---------- */
  const L = {
    floor: { x0: -16.5, x1: 16.5, z0: -16, z1: 23.5 },
    stage: { x0: -13, x1: 13, z0: -16.5, z1: -8, h: 1.2 },
    studentMinZ: -6.8,
    cheerZ: 14,
    teacher: { x: -7, z: -10.3 },
    tiers: [{ z0: 14.6, z1: 16.9, h: .35 }, { z0: 16.9, z1: 19.2, h: .7 }, { z0: 19.2, z1: 21.5, h: 1.05 }]
  };
  function seatPos(i, n) {
    const cols = n > 48 ? 10 : 8, sx = n > 48 ? 2.1 : 2.4;
    const r = Math.floor(i / cols), c = i % cols;
    return { x: (c - (cols - 1) / 2) * sx, z: -3.6 + r * 2.5 };
  }
  function cheerPos(i) {
    const per = 11, tier = Math.floor(i / per) % 3, c = i % per, lap = Math.floor(i / (per * 3));
    const t = L.tiers[tier];
    return { x: (c - (per - 1) / 2) * 2.4 + (lap % 2 ? 1.2 : 0), z: (t.z0 + t.z1) / 2 };
  }
  function groundY(x, z) {
    if (z < L.stage.z1 && x > L.stage.x0 && x < L.stage.x1) return L.stage.h;
    if (Math.abs(x) < 14.5) for (let i = L.tiers.length - 1; i >= 0; i--) { const t = L.tiers[i]; if (z >= t.z0 && z < t.z1) return t.h; }
    if (Math.abs(x) < 14.5 && z >= L.tiers[2].z1 && z < 22) return L.tiers[2].h;
    return 0;
  }

  /* ---------- 공용 도우미 ---------- */
  function canvasTex(w, h, draw) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const ctx = c.getContext('2d'); draw && draw(ctx, w, h);
    const t = new T.CanvasTexture(c); t.anisotropy = 4;
    t.userData = { c, ctx };
    return t;
  }
  function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  const lam = (c, o = {}) => new T.MeshLambertMaterial(Object.assign({ color: c }, o));
  const box = (w, h, d, m) => new T.Mesh(new T.BoxGeometry(w, h, d), m);

  function wrapText(c, text, maxW) {
    const out = []; let line = '';
    for (const ch of String(text)) {
      if (ch === '\n') { out.push(line); line = ''; continue; }
      const t = line + ch;
      if (c.measureText(t).width > maxW && line) {
        const sp = line.lastIndexOf(' ');
        if (sp > line.length * .5) { out.push(line.slice(0, sp)); line = line.slice(sp + 1) + ch; }
        else { out.push(line); line = ch; }
      } else line = t;
    }
    if (line) out.push(line);
    return out;
  }
  function fitText(c, text, maxW, maxH, sizes, weight = 900, lh = 1.25) {
    for (const s of sizes) {
      c.font = `${weight} ${s}px ${FONT}`;
      const lines = wrapText(c, text, maxW);
      if (lines.length * s * lh <= maxH) return { lines, s };
    }
    const s = sizes[sizes.length - 1]; c.font = `${weight} ${s}px ${FONT}`;
    const lines = wrapText(c, text, maxW), max = Math.max(1, Math.floor(maxH / (s * lh)));
    if (lines.length > max) { lines.length = max; lines[max - 1] = lines[max - 1].slice(0, -1) + '…'; }
    return { lines, s };
  }
  function drawLines(c, fit, cx, cy, lh = 1.25) {
    const h = fit.lines.length * fit.s * lh;
    fit.lines.forEach((l, i) => c.fillText(l, cx, cy - h / 2 + fit.s * lh * (i + .5)));
  }

  /* ---------- 장면 ---------- */
  let R, scene, cam, cv;
  const cam0 = { yaw: 0, pitch: .5, dist: 30, tx: 0, ty: 1, tz: 2 };
  const camS = Object.assign({}, cam0), camGoal = Object.assign({}, cam0);
  let sb = null, flash = 0, confetti = null, confT = 0, flags = null, ceilGrp = null, beams = [], footLights = [], stageLight = null;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const floorPlane = new T.Plane(new T.Vector3(0, 1, 0), 0);
  const ray = new T.Raycaster();

  function init(canvas) {
    cv = canvas;
    R = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    R.setPixelRatio(Math.min(devicePixelRatio || 1, matchMedia('(pointer:coarse)').matches ? 1.5 : 1.75));
    scene = new T.Scene();
    scene.background = new T.Color(0x141b38);
    cam = new T.PerspectiveCamera(50, 1, .1, 200);
    scene.add(new T.HemisphereLight(0xfff6e8, 0x6b5a44, .95));
    const d = new T.DirectionalLight(0xffffff, .55); d.position.set(6, 20, 12); scene.add(d);
    const sp = new T.PointLight(0xffe2a8, .7, 40); sp.position.set(0, 9, -9); scene.add(sp);
    buildHall();
    resize();
    addEventListener('resize', resize);
    bindInput();
  }
  function resize() {
    if (!R) return;
    const w = cv.clientWidth || innerWidth, h = cv.clientHeight || innerHeight;
    R.setSize(w, h, false); cam.aspect = w / h;
    cam.fov = w / h < 1 ? 62 : 50;
    cam.updateProjectionMatrix();
  }

  /* 움직이지 않는 물체를 재질별로 하나로 합쳐 그리기 횟수를 줄여요(휴대폰 성능) */
  function mergeMeshes(list, parent) {
    const by = new Map();
    for (const m of list) {
      if (!m.isMesh || m.isInstancedMesh || Array.isArray(m.material) || m.children.length) continue;
      const src = m.geometry;
      if (!src.attributes.uv || !src.attributes.normal) continue;
      m.updateMatrixWorld(true);
      const g = src.index ? src.toNonIndexed() : src.clone();
      g.applyMatrix4(m.matrixWorld);
      for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
      if (!by.has(m.material)) by.set(m.material, []);
      by.get(m.material).push(g);
      m.parent.remove(m);
    }
    for (const [mat, gs] of by) {
      const out = new T.BufferGeometry();
      for (const k of ['position', 'normal', 'uv']) {
        const size = gs[0].attributes[k].itemSize, arr = new Float32Array(gs.reduce((n, g) => n + g.attributes[k].array.length, 0));
        let o = 0; for (const g of gs) { arr.set(g.attributes[k].array, o); o += g.attributes[k].array.length; }
        out.setAttribute(k, new T.BufferAttribute(arr, size));
      }
      gs.forEach(g => g.dispose());
      out.computeBoundingSphere();
      parent.add(new T.Mesh(out, mat));
    }
  }
  function buildHall() {
    const F = L.floor, S = L.stage, H = 12;
    const add = (m, x, y, z) => { m.position.set(x, y, z); scene.add(m); return m; };
    const plane = (w, h, mat) => new T.Mesh(new T.PlaneGeometry(w, h), mat);
    const glow = (c, o = 1) => new T.MeshBasicMaterial({ color: c, transparent: o < 1, opacity: o });

    /* ---------- 바닥: 광택 나는 원목 마루 ---------- */
    const wood = canvasTex(1024, 1024, (c, w, h) => {
      const tones = ['#c99660', '#c08a53', '#d2a06a', '#b98450', '#c5925c', '#cf9b63'];
      const rowH = 64;
      for (let r = 0; r < h / rowH; r++) {
        let x = -((r * 211) % 380);
        while (x < w) {
          const len = 260 + ((r * 7 + x) % 5) * 60;
          const g = c.createLinearGradient(0, r * rowH, 0, r * rowH + rowH);
          const t = tones[(r * 3 + Math.floor(x / 97)) % tones.length];
          g.addColorStop(0, t); g.addColorStop(.5, t); g.addColorStop(1, 'rgba(120,70,30,1)');
          c.fillStyle = t; c.fillRect(x, r * rowH, len, rowH);
          c.globalAlpha = .16; c.fillStyle = g; c.fillRect(x, r * rowH, len, rowH); c.globalAlpha = 1;
          for (let k = 0; k < 7; k++) { c.strokeStyle = `rgba(95,55,20,${.05 + Math.random() * .08})`; c.lineWidth = 1 + Math.random() * 1.5; c.beginPath(); const yy = r * rowH + 6 + Math.random() * (rowH - 12); c.moveTo(x, yy); c.bezierCurveTo(x + len * .3, yy + rnd(-4, 4), x + len * .7, yy + rnd(-4, 4), x + len, yy + rnd(-3, 3)); c.stroke(); }
          c.fillStyle = 'rgba(70,38,12,.55)'; c.fillRect(x, r * rowH, 2, rowH);
          x += len;
        }
        c.fillStyle = 'rgba(70,38,12,.45)'; c.fillRect(0, r * rowH, w, 2);
      }
    });
    wood.wrapS = wood.wrapT = T.RepeatWrapping; wood.repeat.set(4, 5);
    const fl = plane(F.x1 - F.x0 + 1, F.z1 - F.z0 + 1, new T.MeshPhongMaterial({ map: wood, shininess: 55, specular: 0x4a3a28 }));
    fl.rotation.x = -Math.PI / 2; add(fl, 0, 0, (F.z0 + F.z1) / 2);
    // 창으로 들어오는 햇빛 자국
    const sunM = new T.MeshBasicMaterial({ color: 0xfff1c4, transparent: true, opacity: .16, depthWrite: false });
    for (const z of [-3, 5]) for (const s of [-1, 1]) { const m = plane(3.2, 5.5, sunM); m.rotation.x = -Math.PI / 2; m.rotation.z = s * .5; add(m, s * 13.6, .015, z + 1.5); }
    // 양옆 통로 레드 카펫
    const carpet = canvasTex(64, 256, (c, w, h) => { c.fillStyle = '#9f1d2f'; c.fillRect(0, 0, w, h); c.fillStyle = '#d4a017'; c.fillRect(0, 0, 5, h); c.fillRect(w - 5, 0, 5, h); c.fillStyle = 'rgba(0,0,0,.08)'; for (let y = 0; y < h; y += 8) c.fillRect(6, y, w - 12, 3); });
    carpet.wrapT = T.RepeatWrapping; carpet.repeat.set(1, 6);
    for (const s of [-1, 1]) { const m = plane(1.5, 21, lam(0xffffff, { map: carpet })); m.rotation.x = -Math.PI / 2; add(m, s * 11.1, .018, 4); }

    /* ---------- 벽 ---------- */
    const wallTex = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#efe4cf'; c.fillRect(0, 0, w, h); for (let i = 0; i < 2200; i++) { c.fillStyle = `rgba(${150 + Math.random() * 60},${120 + Math.random() * 50},90,${Math.random() * .05})`; c.fillRect(Math.random() * w, Math.random() * h, 2, 2); } });
    wallTex.wrapS = wallTex.wrapT = T.RepeatWrapping; wallTex.repeat.set(6, 2);
    const wallM = lam(0xffffff, { map: wallTex });
    const wall = (w, x, z, ry) => { const m = plane(w, H, wallM); m.rotation.y = ry; return add(m, x, H / 2, z); };
    const LZ = F.z1 - F.z0 + 1, MZ = (F.z0 + F.z1) / 2;
    wall(LZ, F.x0 - .5, MZ, Math.PI / 2); wall(LZ, F.x1 + .5, MZ, -Math.PI / 2);
    wall(F.x1 - F.x0 + 1, 0, F.z0 - .6, 0); wall(F.x1 - F.x0 + 1, 0, F.z1 + .5, Math.PI);
    // 아래쪽 나무 판넬(징두리)
    const wain = canvasTex(512, 128, (c, w, h) => {
      c.fillStyle = '#7a4a26'; c.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 128) { const g = c.createLinearGradient(x, 0, x + 128, h); g.addColorStop(0, '#9a6236'); g.addColorStop(1, '#7c4c27'); c.fillStyle = g; c.fillRect(x + 10, 18, 108, h - 30); c.strokeStyle = 'rgba(40,20,5,.5)'; c.lineWidth = 3; c.strokeRect(x + 10, 18, 108, h - 30); c.strokeStyle = 'rgba(255,220,170,.25)'; c.lineWidth = 2; c.strokeRect(x + 14, 22, 100, h - 38); }
      c.fillStyle = '#5a3418'; c.fillRect(0, 0, w, 10); c.fillStyle = '#c08a53'; c.fillRect(0, 10, w, 3);
    });
    wain.wrapS = T.RepeatWrapping;
    const wainP = (w, x, z, ry) => { const t = wain.clone(); t.needsUpdate = true; t.wrapS = T.RepeatWrapping; t.repeat.set(w / 4, 1); const m = plane(w, 2.2, lam(0xffffff, { map: t })); m.rotation.y = ry; return add(m, x, 1.1, z); };
    wainP(LZ, F.x0 - .44, MZ, Math.PI / 2); wainP(LZ, F.x1 + .44, MZ, -Math.PI / 2); wainP(F.x1 - F.x0 + 1, 0, F.z1 + .44, Math.PI);
    // 천장 몰딩
    const trimM = lam(0xd9c29a);
    for (const s of [-1, 1]) { add(box(.5, .5, LZ, trimM), s * (F.x1 + .3), H - .25, MZ); }
    // 기둥(벽 기둥)
    const pilM = lam(0xe2d2b4), capM = lam(0xc9b088);
    for (const z of [-7.5, 1, 9, 17, 23]) for (const s of [-1, 1]) {
      add(box(.45, H - .6, .9, pilM), s * (F.x1 + .28), (H - .6) / 2, z);
      add(box(.6, .35, 1.1, capM), s * (F.x1 + .22), H - .75, z);
      add(box(.6, .4, 1.1, lam(0x5a3418)), s * (F.x1 + .22), .2, z);
    }
    // 창문 (높은 아치 창 + 커튼 + 창턱)
    const winTex = canvasTex(256, 384, (c, w, h) => {
      const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#8fd0ff'); g.addColorStop(.7, '#d6efff'); g.addColorStop(1, '#f5fbff');
      c.fillStyle = '#6b4a2a'; c.fillRect(0, 0, w, h);
      c.save(); c.beginPath(); c.moveTo(12, h - 12); c.lineTo(12, 128); c.arc(w / 2, 128, w / 2 - 12, Math.PI, 0); c.lineTo(w - 12, h - 12); c.closePath(); c.clip();
      c.fillStyle = g; c.fillRect(0, 0, w, h);
      c.fillStyle = 'rgba(255,255,255,.85)'; for (const [x, y, r] of [[70, 200, 26], [100, 190, 34], [135, 205, 24], [175, 120, 18], [200, 112, 22]]) { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); }
      c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.moveTo(40, h); c.lineTo(110, 100); c.lineTo(140, 100); c.lineTo(70, h); c.fill();
      c.restore();
      c.strokeStyle = '#6b4a2a'; c.lineWidth = 9; c.beginPath(); c.moveTo(w / 2, 18); c.lineTo(w / 2, h); c.moveTo(12, 250); c.lineTo(w - 12, 250); c.moveTo(12, 128); c.lineTo(w - 12, 128); c.stroke();
    });
    const winM = new T.MeshBasicMaterial({ map: winTex });
    const drapeM = lam(0xb3263a), sillM = lam(0xf3ead8);
    for (const z of [-3, 5, 13, 20.2]) for (const s of [-1, 1]) {
      const x = s * (F.x1 + .44), ry = -s * Math.PI / 2;
      const m = plane(3, 4.5, winM); m.rotation.y = ry; add(m, x, 6.2, z);
      add(box(.3, .14, 3.4, sillM), x - s * .1, 3.9, z);
      for (const d of [-1, 1]) { const c = box(.12, 5, .55, drapeM); add(c, x - s * .12, 6.4, z + d * 1.75); }
      add(box(.14, .18, 4.4, lam(0xc9a227)), x - s * .14, 8.95, z);
    }
    // 뒷벽: 시계, 현수막, 비상구
    const clock = canvasTex(256, 256, (c, w) => {
      c.fillStyle = '#fff'; c.beginPath(); c.arc(128, 128, 120, 0, Math.PI * 2); c.fill(); c.lineWidth = 12; c.strokeStyle = '#334155'; c.stroke();
      c.fillStyle = '#1e293b'; c.font = `800 28px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
      for (let i = 1; i <= 12; i++) { const a = i / 12 * Math.PI * 2; c.fillText(i, 128 + Math.sin(a) * 92, 128 - Math.cos(a) * 92); }
      c.lineCap = 'round'; c.lineWidth = 9; c.beginPath(); c.moveTo(128, 128); c.lineTo(128 + 40, 128 - 28); c.stroke(); c.lineWidth = 6; c.beginPath(); c.moveTo(128, 128); c.lineTo(128 - 10, 128 - 76); c.stroke();
    });
    const ck = new T.Mesh(new T.CircleGeometry(.9, 32), new T.MeshBasicMaterial({ map: clock })); ck.rotation.y = Math.PI; add(ck, 0, 9.6, F.z1 + .42);
    const banner = canvasTex(1024, 160, (c, w, h) => {
      c.fillStyle = '#1d3a8a'; rr(c, 0, 0, w, h, 26); c.fill(); c.strokeStyle = '#f5b81c'; c.lineWidth = 10; rr(c, 8, 8, w - 16, h - 16, 20); c.stroke();
      c.fillStyle = '#fff'; c.font = `900 74px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('✨ 함께 배우고 함께 도전해요 ✨', w / 2, h / 2 + 4);
    });
    const bn = plane(11, 1.72, new T.MeshBasicMaterial({ map: banner, transparent: true })); bn.rotation.y = Math.PI; add(bn, 0, 7.4, F.z1 + .4);
    const exitT = canvasTex(256, 96, (c, w, h) => { c.fillStyle = '#16a34a'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.font = `900 50px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('🏃 비상구', w / 2, h / 2 + 3); });
    for (const s of [-1, 1]) { const e = plane(1.4, .52, new T.MeshBasicMaterial({ map: exitT })); e.rotation.y = Math.PI; add(e, s * 12.5, 4.2, F.z1 + .4); add(box(2.2, 3.6, .1, lam(0x8a5a32)), s * 12.5, 1.8, F.z1 + .45); }

    /* ---------- 천장: 들보, 조명, 만국기 ---------- */
    const ceil = plane(F.x1 - F.x0 + 1, LZ, lam(0xf6efe0)); ceil.rotation.x = Math.PI / 2; add(ceil, 0, H, MZ);
    ceilGrp = new T.Group(); scene.add(ceilGrp);
    const addC = (m, x, y, z) => { m.position.set(x, y, z); ceilGrp.add(m); return m; };
    const beamM = lam(0xcdb58c);
    for (let z = -6; z <= 22; z += 4) addC(box(F.x1 - F.x0 + 1, .5, .4, beamM), 0, H - .25, z);
    const fixM = lam(0xe5e7eb), lampM = glow(0xfffbe6);
    for (const x of [-9, -3, 3, 9]) for (const z of [-4, 4, 12, 20]) { addC(box(2.4, .16, .7, fixM), x, H - .6, z); const l = plane(2.2, .55, lampM); l.rotation.x = Math.PI / 2; addC(l, x, H - .69, z); }
    // 만국기(삼각 깃발 줄)
    const flagG = new T.BufferGeometry(); flagG.setAttribute('position', new T.Float32BufferAttribute([-.26, 0, 0, .26, 0, 0, 0, -.5, 0], 3)); flagG.computeVertexNormals();
    const pal = [0xef4444, 0xf59e0b, 0x22c55e, 0x3b82f6, 0xa855f7, 0xec4899, 0xffffff, 0xfacc15];
    const lines = [];
    for (const z of [7, 15]) lines.push([[F.x0 + .2, 9.8, z], [F.x1 - .2, 9.8, z], 1.6]);
    lines.push([[-14, 10.4, -7.6], [-2, 9.6, 21.5], 1.6], [[14, 10.4, -7.6], [2, 9.6, 21.5], 1.6]);
    let nFlags = 0; const flagPts = [];
    for (const [a, b, sag] of lines) {
      const len = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.floor(len / .8);
      for (let i = 0; i <= n; i++) { const t = i / n; flagPts.push({ x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * sag, z: a[2] + (b[2] - a[2]) * t, ry: Math.atan2(b[0] - a[0], b[2] - a[2]) - Math.PI / 2 }); nFlags++; }
      const pts = []; for (let i = 0; i <= 24; i++) { const t = i / 24; pts.push(new T.Vector3(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * sag + .01, a[2] + (b[2] - a[2]) * t)); }
      ceilGrp.add(new T.Line(new T.BufferGeometry().setFromPoints(pts), new T.LineBasicMaterial({ color: 0x555555 })));
    }
    flags = new T.InstancedMesh(flagG, new T.MeshBasicMaterial({ side: T.DoubleSide }), nFlags);
    flagPts.forEach((p, i) => { dummy.position.set(p.x, p.y, p.z); dummy.rotation.set(0, p.ry, 0); dummy.updateMatrix(); flags.setMatrixAt(i, dummy.matrix); flags.setColorAt(i, new T.Color(pal[i % pal.length])); });
    flags.userData.p = flagPts; ceilGrp.add(flags);

    /* ---------- 무대 ---------- */
    const SW = S.x1 - S.x0, SD = S.z1 - S.z0, SZ = (S.z0 + S.z1) / 2;
    const stageTop = canvasTex(512, 512, (c, w, h) => { for (let i = 0; i < 16; i++) { c.fillStyle = ['#8a5530', '#81502c', '#925b34', '#7b4a28'][i % 4]; c.fillRect(0, i * 32, w, 32); c.fillStyle = 'rgba(40,20,5,.5)'; c.fillRect(0, i * 32, w, 2); c.fillRect((i * 137) % w, i * 32, 2, 32); } });
    stageTop.wrapS = stageTop.wrapT = T.RepeatWrapping; stageTop.repeat.set(3, 2);
    const front = canvasTex(1024, 128, (c, w, h) => {
      c.fillStyle = '#4a2a14'; c.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 128) { c.fillStyle = '#5d371b'; c.fillRect(x + 8, 20, 112, h - 30); c.strokeStyle = 'rgba(255,210,150,.18)'; c.lineWidth = 3; c.strokeRect(x + 12, 24, 104, h - 38); }
      c.fillStyle = '#d4a017'; c.fillRect(0, 0, w, 10);
    });
    const stM = [lam(0x4a2a14), lam(0x4a2a14), lam(0xffffff, { map: stageTop }), lam(0x4a2a14), lam(0xffffff, { map: front }), lam(0x4a2a14)];
    add(new T.Mesh(new T.BoxGeometry(SW, S.h, SD), stM), 0, S.h / 2, SZ);
    add(box(SW + .1, .08, .14, lam(0xd4a017)), 0, S.h - .04, S.z1 + .03);
    // 풋라이트
    footLights = [];
    const footM = glow(0xfff2b3);
    for (let x = -11.5; x <= 11.5; x += 1.5) { const f = new T.Mesh(new T.SphereGeometry(.13, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), footM); add(f, x, S.h, S.z1 - .2); footLights.push(f); }
    // 계단 + 손잡이
    const stepM = lam(0x6b3f1f), stepTop = lam(0x9a6236);
    for (const sx of [-10.5, 10.5]) {
      for (let i = 0; i < 3; i++) { const hh = S.h * (3 - i) / 3; add(box(2.4, hh, .5, stepM), sx, hh / 2, S.z1 + .25 + i * .5); add(box(2.42, .05, .5, stepTop), sx, hh, S.z1 + .25 + i * .5); }
    }
    // 화분
    const potM = lam(0xc2683a), leafM = [lam(0x2f8f4e), lam(0x3aa35c), lam(0x267a42)];
    for (const x of [-8, 8]) {
      add(new T.Mesh(new T.CylinderGeometry(.45, .32, .7, 16), potM), x, .35, S.z1 + .7);
      for (let k = 0; k < 6; k++) add(new T.Mesh(new T.SphereGeometry(.38 + (k % 3) * .06, 12, 8), leafM[k % 3]), x + Math.cos(k) * .3, .95 + (k % 3) * .22, S.z1 + .7 + Math.sin(k) * .3);
      for (let k = 0; k < 5; k++) add(new T.Mesh(new T.SphereGeometry(.09, 8, 6), lam([0xfbbf24, 0xf472b6, 0xffffff][k % 3])), x + Math.cos(k * 1.3) * .42, 1.25 + (k % 2) * .25, S.z1 + .7 + Math.sin(k * 1.3) * .42);
    }
    // 스피커
    const spkFace = canvasTex(128, 256, (c, w, h) => { c.fillStyle = '#1f2937'; c.fillRect(0, 0, w, h); for (const [y, r] of [[60, 38], [170, 54]]) { c.fillStyle = '#111827'; c.beginPath(); c.arc(64, y, r, 0, Math.PI * 2); c.fill(); c.fillStyle = '#374151'; c.beginPath(); c.arc(64, y, r * .45, 0, Math.PI * 2); c.fill(); } });
    for (const s of [-1, 1]) { const sp = new T.Mesh(new T.BoxGeometry(1.3, 2.6, 1), [lam(0x1f2937), lam(0x1f2937), lam(0x1f2937), lam(0x1f2937), lam(0xffffff, { map: spkFace }), lam(0x1f2937)]); add(sp, s * 14.9, 1.3, S.z1 + 1); sp.rotation.y = -s * .25; }

    // 무대 뒤 커튼(남색 벨벳)과 반짝이
    const velvet = (base, dark) => canvasTex(256, 64, (c, w, h) => { const g = c.createLinearGradient(0, 0, w, 0); for (let i = 0; i <= 8; i++) { g.addColorStop(i / 8, i % 2 ? dark : base); } c.fillStyle = g; c.fillRect(0, 0, w, h); });
    const wavy = (w, h, amp, folds, mat) => { const gm = new T.PlaneGeometry(w, h, folds * 6, 1); const p = gm.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) / w * folds * Math.PI * 2) * amp); gm.computeVertexNormals(); return new T.Mesh(gm, mat); };
    const backT = velvet('#26306a', '#161d48'); backT.wrapS = T.RepeatWrapping; backT.repeat.set(4, 1);
    add(wavy(26, 11, .15, 16, lam(0xffffff, { map: backT })), 0, S.h + 5.5, S.z0 + .1);
    const starM = glow(0xfff6c8);
    for (let i = 0; i < 40; i++) { const st = new T.Mesh(new T.CircleGeometry(.05 + Math.random() * .05, 6), starM); add(st, rnd(-12, 12), rnd(2.2, 11), S.z0 + .35); }
    // 전광판
    const sbTex = canvasTex(1024, 512);
    add(box(14.8, 7.8, .5, lam(0x1f2430)), 0, 6.9, S.z0 + .45);
    const edge = new T.Mesh(new T.PlaneGeometry(14.5, 7.5), glow(0xf5b81c)); add(edge, 0, 6.9, S.z0 + .71);
    add(new T.Mesh(new T.PlaneGeometry(14, 7), new T.MeshBasicMaterial({ map: sbTex })), 0, 6.9, S.z0 + .73);
    sb = { tex: sbTex, c: sbTex.userData.c, ctx: sbTex.userData.ctx };
    // 프로시니엄(무대 액자)
    const prosM = lam(0x6e1424), goldM = new T.MeshPhongMaterial({ color: 0xe0b23a, specular: 0xfff2c0, shininess: 70, emissive: 0x2a1c00 });
    for (const s of [-1, 1]) { add(box(1.8, H, 1.2, prosM), s * 14.9, H / 2, S.z1 - .6); add(box(.14, H - .4, 1.24, goldM), s * 14.02, H / 2, S.z1 - .6); }
    // 커튼(주름진 붉은 벨벳)
    const redT = velvet('#c0182f', '#7c0a1c'); redT.wrapS = T.RepeatWrapping; redT.repeat.set(3, 1);
    const curM = lam(0xffffff, { map: redT, side: T.DoubleSide });
    for (const s of [-1, 1]) {
      add(wavy(3.4, 10.6, .22, 6, curM), s * 12.3, S.h + 5.1, S.z1 - 1.1);
      const tie = new T.Mesh(new T.TorusGeometry(.32, .07, 8, 16), goldM); tie.rotation.y = Math.PI / 2; add(tie, s * 11.1, S.h + 3.2, S.z1 - 1.05);
    }
    // 가림막(밸런스)과 제목
    const val = canvasTex(1024, 128, (c, w, h) => {
      const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#9e1027'); g.addColorStop(1, '#6d0918'); c.fillStyle = g; c.fillRect(0, 0, w, h - 26);
      for (let x = 0; x < w; x += 64) { c.beginPath(); c.arc(x + 32, h - 26, 32, 0, Math.PI); c.fill(); }
      c.fillStyle = '#e0b23a'; c.fillRect(0, h - 34, w, 4);
      c.font = `900 70px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#3b0710'; c.fillText('★ 도전! 골든벨 ★', w / 2 + 3, 50); c.fillStyle = '#ffd65a'; c.fillText('★ 도전! 골든벨 ★', w / 2, 47);
    });
    add(new T.Mesh(new T.PlaneGeometry(28, 2.1), new T.MeshLambertMaterial({ map: val, transparent: true })), 0, 11.05, S.z1 - .45);
    add(box(29.6, .9, 1.2, prosM), 0, H - .3, S.z1 - .6);
    add(box(29.6, .12, 1.24, goldM), 0, H - .8, S.z1 - .6);
    // 조명 트러스와 빛줄기
    add(box(24, .18, .18, lam(0x374151)), 0, 10.1, S.z1 - 2.2);
    beams = [];
    const coneG = new T.CylinderGeometry(.18, 2.4, 9, 24, 1, true); coneG.translate(0, -4.5, 0);
    const tgt = [[-7, -10.3], [-3, -12], [3, -12], [7, -11], [0, -9.5]];
    [-9, -4.5, 0, 4.5, 9].forEach((x, i) => {
      const can = new T.Mesh(new T.CylinderGeometry(.22, .3, .55, 12), lam(0x111827)); add(can, x, 9.8, S.z1 - 2.2);
      const cm = new T.MeshBasicMaterial({ color: [0xfff1c1, 0xffd6f0, 0xd6ecff, 0xfff1c1, 0xffe8b0][i], transparent: true, opacity: .07, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide });
      const c = new T.Mesh(coneG, cm); c.position.set(x, 9.7, S.z1 - 2.2);
      const [tx, tz] = tgt[i], dx = tx - x, dz = tz - (S.z1 - 2.2), dy = S.h - 9.7;
      c.lookAt(x + dx, 9.7 + dy, S.z1 - 2.2 + dz); c.rotateX(-Math.PI / 2);
      scene.add(c); beams.push(c);
    });
    // 바닥에 비친 무대 조명
    const poolT = canvasTex(128, 128, (c) => { const g = c.createRadialGradient(64, 64, 4, 64, 64, 64); g.addColorStop(0, 'rgba(255,240,200,.55)'); g.addColorStop(1, 'rgba(255,240,200,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); });
    for (const [x, z] of [[-7, -10.3], [0, -11.5], [6, -11]]) { const m = plane(5, 5, new T.MeshBasicMaterial({ map: poolT, transparent: true, depthWrite: false, blending: T.AdditiveBlending })); m.rotation.x = -Math.PI / 2; add(m, x, S.h + .02, z); }
    stageLight = new T.SpotLight(0xffe7b8, .9, 40, .6, .5); stageLight.position.set(0, 11, -4); stageLight.target.position.set(0, S.h, -12); scene.add(stageLight); scene.add(stageLight.target);

    // 교탁
    const podT = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#6d3f1c'; c.fillRect(0, 0, w, h); c.strokeStyle = '#e0b23a'; c.lineWidth = 8; c.strokeRect(14, 14, w - 28, h - 28); c.fillStyle = '#e0b23a'; c.beginPath(); c.arc(w / 2, h / 2, 56, 0, Math.PI * 2); c.fill(); c.fillStyle = '#6d3f1c'; c.font = `900 60px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('★', w / 2, h / 2 + 4); });
    const podM = lam(0x6d3f1c);
    add(new T.Mesh(new T.BoxGeometry(1.8, 1.25, .9), [podM, podM, podM, podM, lam(0xffffff, { map: podT }), podM]), L.teacher.x, S.h + .62, L.teacher.z + .95);
    add(box(2.05, .1, 1.1, lam(0x4a2a12)), L.teacher.x, S.h + 1.28, L.teacher.z + .95);
    const mic = new T.Mesh(new T.CylinderGeometry(.02, .02, .5, 6), lam(0x222222)); mic.rotation.x = .5; add(mic, L.teacher.x + .5, S.h + 1.5, L.teacher.z + .8);
    add(new T.Mesh(new T.SphereGeometry(.06, 8, 6), lam(0x333333)), L.teacher.x + .5, S.h + 1.73, L.teacher.z + .68);

    /* ---------- 응원석(계단식 관람석) ---------- */
    const tierM = [lam(0x3b5bab), lam(0x34509a), lam(0x2d4689)];
    L.tiers.forEach((t, i) => { add(box(29, t.h, 22 - t.z0, tierM[i]), 0, t.h / 2, (t.z0 + 22) / 2); add(box(29, .05, .12, lam(0xf5b81c)), 0, t.h + .01, t.z0 + .06); });
    const chairCols = [0xef4444, 0xf59e0b, 0x3b82f6];
    L.tiers.forEach((t, ti) => {
      const n = 22, seatG = new T.BoxGeometry(.8, .1, .5), backG = new T.BoxGeometry(.8, .55, .08);
      const sm = new T.InstancedMesh(seatG, lam(chairCols[ti]), n), bm = new T.InstancedMesh(backG, lam(chairCols[ti]), n);
      for (let i = 0; i < n; i++) {
        const x = (i - (n - 1) / 2) * 1.25;
        dummy.rotation.set(0, 0, 0); dummy.position.set(x, t.h + .42, t.z1 - .38); dummy.updateMatrix(); sm.setMatrixAt(i, dummy.matrix);
        dummy.position.set(x, t.h + .72, t.z1 - .12); dummy.updateMatrix(); bm.setMatrixAt(i, dummy.matrix);
      }
      scene.add(sm, bm);
    });
    // 앞 난간
    add(box(29, .08, .08, lam(0xd4a017)), 0, 1.25, L.tiers[0].z0 - .15);
    for (let x = -14; x <= 14; x += 2) add(box(.06, .9, .06, lam(0xd4a017)), x, .8, L.tiers[0].z0 - .15);
    const cheerSign = canvasTex(512, 96, (c, w, h) => { c.fillStyle = '#ec4899'; rr(c, 0, 0, w, h, 24); c.fill(); c.fillStyle = '#fff'; c.font = `900 56px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('📣 응원석', w / 2, h / 2 + 3); });
    const cs = plane(5, .94, new T.MeshBasicMaterial({ map: cheerSign, transparent: true })); cs.rotation.y = Math.PI; add(cs, 0, 3.6, 23.9);
    const cs2 = cs.clone(); cs2.rotation.y = 0; cs2.position.set(0, .6, L.tiers[0].z0 - .2); cs2.scale.set(.7, .7, .7); scene.add(cs2);

    mergeMeshes([...scene.children].filter(o => !beams.includes(o)), scene);
    mergeMeshes([...ceilGrp.children], ceilGrp);
    confetti = makeConfetti(); scene.add(confetti);
  }

  /* ---------- 캐릭터 ---------- */
  const COLORS = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#06b6d4', '#3b82f6', '#8b5cf6', '#ec4899', '#64748b', '#f5f5f4'];
  const HAIRS = ['짧은', '단발', '묶음', '삐죽', '모자'];
  const GLASSES = ['없음', '동그란', '선글'];
  const TIES = ['없음', '넥타이', '리본', '스카프'];
  const SKIN = 0xffdcbc;
  const geo = {
    leg: new T.BoxGeometry(.22, .5, .24), body: new T.CylinderGeometry(.36, .45, .8, 16), head: new T.SphereGeometry(.4, 20, 16),
    eye: new T.SphereGeometry(.055, 8, 6), arm: new T.BoxGeometry(.15, .55, .15), hand: new T.SphereGeometry(.1, 8, 6),
    cap: new T.SphereGeometry(.425, 20, 12, 0, Math.PI * 2, 0, Math.PI * .5), shadow: new T.CircleGeometry(.55, 20),
    board: new T.PlaneGeometry(1.2, .75), boardBack: new T.BoxGeometry(1.28, .83, .04)
  };
  const shadowM = new T.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: .22, depthWrite: false });
  const darkM = new T.MeshBasicMaterial({ color: 0x1f1a17 }), skinM = lam(SKIN), legM = lam(0x2a3147), cheekM = new T.MeshBasicMaterial({ color: 0xff9aa8, transparent: true, opacity: .7 });
  const hairM = lam(0x3b2516);

  function makeChar(look, opts = {}) {
    look = look || {};
    const g = new T.Group(), body = new T.Group(); g.add(body);
    const col = new T.Color(COLORS[look.c] || COLORS[5]);
    const bodyM = lam(col);
    const legs = [];
    for (const s of [-1, 1]) { const lp = new T.Group(); lp.position.set(s * .13, .5, 0); const l = new T.Mesh(geo.leg, legM); l.position.y = -.25; lp.add(l); body.add(lp); legs.push(lp); }
    const torso = new T.Mesh(geo.body, bodyM); torso.position.y = .9; body.add(torso);
    const head = new T.Group(); head.position.y = 1.65; body.add(head);
    head.add(new T.Mesh(geo.head, skinM));
    for (const s of [-1, 1]) {
      const e = new T.Mesh(geo.eye, darkM); e.position.set(s * .14, .04, .35); head.add(e);
      const ch = new T.Mesh(new T.CircleGeometry(.07, 12), cheekM); ch.position.set(s * .24, -.07, .325); ch.rotation.y = s * .55; head.add(ch);
    }
    const mouth = new T.Mesh(new T.TorusGeometry(.07, .018, 6, 12, Math.PI), darkM); mouth.position.set(0, -.1, .37); mouth.rotation.z = Math.PI; head.add(mouth);
    // 머리 모양
    const h = look.h | 0;
    const hm = h === 4 ? lam(col.clone().multiplyScalar(.75)) : hairM;
    const cap = new T.Mesh(geo.cap, hm); cap.position.y = .02; cap.rotation.x = -.18; head.add(cap);
    if (h === 1) { const b = new T.Mesh(new T.CylinderGeometry(.43, .45, .5, 16, 1, true, Math.PI * .3, Math.PI * 1.4), hm); b.material = hm.clone(); b.material.side = T.DoubleSide; b.position.y = -.12; head.add(b); }
    if (h === 2) { const p = new T.Mesh(new T.SphereGeometry(.17, 10, 8), hm); p.position.set(0, .08, -.46); head.add(p); const p2 = new T.Mesh(new T.SphereGeometry(.12, 10, 8), hm); p2.position.set(0, -.12, -.52); head.add(p2); }
    if (h === 3) for (let i = 0; i < 6; i++) { const cn = new T.Mesh(new T.ConeGeometry(.1, .3, 6), hm); const a = i / 6 * Math.PI * 2; cn.position.set(Math.cos(a) * .2, .42, Math.sin(a) * .2 - .05); cn.rotation.set(Math.sin(a) * .5, 0, -Math.cos(a) * .5); head.add(cn); }
    if (h === 4) { const br = new T.Mesh(new T.CylinderGeometry(.3, .3, .04, 16, 1, false, -Math.PI / 2, Math.PI), hm); br.position.set(0, .12, .32); br.scale.z = 1.3; head.add(br); }
    // 안경
    if (look.g === 1 || look.g === 2) {
      const gm = look.g === 2 ? darkM : new T.MeshBasicMaterial({ color: 0x222222 });
      for (const s of [-1, 1]) {
        const ring = look.g === 1 ? new T.Mesh(new T.TorusGeometry(.1, .018, 6, 16), gm) : new T.Mesh(new T.BoxGeometry(.2, .12, .02), gm);
        ring.position.set(s * .14, .04, .39); head.add(ring);
      }
      const br = new T.Mesh(new T.BoxGeometry(.1, .02, .02), gm); br.position.set(0, .06, .4); head.add(br);
    }
    // 목 장식
    if (look.t === 1) { const t = new T.Mesh(new T.ConeGeometry(.08, .42, 4), lam(0xc81e3a)); t.position.set(0, 1.05, .39); t.rotation.set(-.15, Math.PI / 4, Math.PI); body.add(t); }
    if (look.t === 2) { for (const s of [-1, 1]) { const r = new T.Mesh(new T.ConeGeometry(.1, .18, 4), lam(0xf43f5e)); r.position.set(s * .1, 1.24, .34); r.rotation.z = s * Math.PI / 2; body.add(r); } }
    if (look.t === 3) { const sc = new T.Mesh(new T.TorusGeometry(.3, .08, 8, 18), lam(0xfacc15)); sc.position.set(0, 1.28, 0); sc.rotation.x = Math.PI / 2; body.add(sc); }
    // 팔
    const arms = [];
    for (const s of [-1, 1]) {
      const piv = new T.Group(); piv.position.set(s * .44, 1.22, 0);
      const a = new T.Mesh(geo.arm, bodyM); a.position.y = -.26; piv.add(a);
      const hd = new T.Mesh(geo.hand, skinM); hd.position.y = -.56; piv.add(hd);
      body.add(piv); arms.push(piv);
    }
    // 보드
    const board = new T.Group();
    const faceTex = canvasTex(320, 200);
    const face = new T.Mesh(geo.board, new T.MeshBasicMaterial({ map: faceTex })); face.position.z = .025; board.add(face);
    const bk = new T.Mesh(geo.boardBack, lam(0x3a3f4b)); board.add(bk);
    board.visible = false; body.add(board);
    // 그림자, 이름표, 말풍선, 왕관
    const sh = new T.Mesh(geo.shadow, shadowM); sh.rotation.x = -Math.PI / 2; sh.position.y = .02; g.add(sh);
    const tagTex = canvasTex(320, 80);
    const tag = new T.Sprite(new T.SpriteMaterial({ map: tagTex, depthTest: false, transparent: true })); tag.scale.set(1.9, .475, 1); tag.position.y = 2.45; tag.renderOrder = 10; g.add(tag);
    const bubble = new T.Sprite(new T.SpriteMaterial({ transparent: true, depthTest: false })); bubble.scale.set(.8, .8, 1); bubble.position.y = 3; bubble.visible = false; bubble.renderOrder = 11; g.add(bubble);
    const crown = new T.Group();
    const cm = new T.MeshPhongMaterial({ color: 0xffc400, emissive: 0x553300, shininess: 80 });
    const cb = new T.Mesh(new T.CylinderGeometry(.26, .26, .14, 16, 1, true), cm); cb.material.side = T.DoubleSide; crown.add(cb);
    for (let i = 0; i < 5; i++) { const sp = new T.Mesh(new T.ConeGeometry(.07, .2, 5), cm); const a = i / 5 * Math.PI * 2; sp.position.set(Math.cos(a) * .24, .16, Math.sin(a) * .24); crown.add(sp); }
    crown.position.set(0, .47, 0); crown.visible = false; head.add(crown);
    if (opts.teacher) { const mic = new T.Mesh(new T.CylinderGeometry(.05, .03, .3, 8), darkM); mic.position.set(0, -.62, .1); arms[1].add(mic); }
    scene.add(g);
    return { g, body, head, arms, legs, board, faceTex, tag, tagTex, bubble, crown, tagKey: '', faceKey: '', bubbleKey: '', look: JSON.stringify(look), pos: null };
  }
  function removeChar(v) { scene.remove(v.g); v.g.traverse(o => { if (o === v.bubble) return; if (o.geometry && !Object.values(geo).includes(o.geometry)) o.geometry.dispose(); if (o.material && o.material.map) o.material.map.dispose(); }); }

  function setTag(v, name, kind) {
    const key = name + '|' + kind; if (v.tagKey === key) return; v.tagKey = key;
    const c = v.tagTex.userData.ctx, w = 320, h = 80;
    c.clearRect(0, 0, w, h);
    c.font = `900 34px ${FONT}`;
    const tw = Math.min(w - 8, c.measureText(name).width + 40);
    const bg = { me: '#f5b81c', on: '#1d2b53', out: '#6b7280', win: '#f59e0b', teacher: '#be123c', off: '#9ca3af' }[kind] || '#1d2b53';
    c.fillStyle = bg; rr(c, (w - tw) / 2, 10, tw, 58, 29); c.fill();
    c.fillStyle = kind === 'me' ? '#3b2a00' : '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(name, w / 2, 41, w - 30);
    v.tagTex.needsUpdate = true;
  }
  const bubbleCache = {};
  function setBubble(v, emoji) {
    if (v.bubbleKey === emoji) return; v.bubbleKey = emoji;
    if (!emoji) { v.bubble.visible = false; return; }
    if (!bubbleCache[emoji]) bubbleCache[emoji] = canvasTex(128, 128, (c, w, h) => {
      c.fillStyle = '#fff'; c.beginPath(); c.arc(64, 58, 52, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.moveTo(52, 104); c.lineTo(64, 126); c.lineTo(76, 104); c.fill();
      c.font = `64px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(emoji, 64, 62);
    });
    v.bubble.material.map = bubbleCache[emoji]; v.bubble.material.needsUpdate = true; v.bubble.visible = true;
  }
  /* 보드 앞면: img(데이터 URL) 또는 txt, mark('o'|'x'), cheer(응원 팻말) */
  const imgCache = new Map();
  function getImg(src, cb) {
    let e = imgCache.get(src);
    if (e && e.complete) return e;
    if (!e) { e = new Image(); e.onload = () => cb && cb(); e.src = src; imgCache.set(src, e); if (imgCache.size > 300) imgCache.delete(imgCache.keys().next().value); }
    return null;
  }
  function paintFace(v, d) {
    const key = [d.img ? d.img.length + d.img.slice(-24) : '', d.txt || '', d.mark || '', d.empty || '', d.cheer || ''].join('|');
    if (v.faceKey === key) return; v.faceKey = key;
    const c = v.faceTex.userData.ctx, w = 320, h = 200;
    c.fillStyle = d.cheer ? '#fff7fb' : '#fff'; c.fillRect(0, 0, w, h);
    if (d.img) {
      const im = getImg(d.img, () => { v.faceKey = ''; });
      if (im) c.drawImage(im, 0, 0, w, h);
    } else if (d.txt) {
      c.fillStyle = '#111'; c.textAlign = 'center'; c.textBaseline = 'middle';
      drawLines(c, fitText(c, d.txt, w - 30, h - 30, [72, 56, 44, 34, 26]), w / 2, h / 2);
    } else if (d.cheer) {
      c.fillStyle = '#ec4899'; c.textAlign = 'center'; c.textBaseline = 'middle';
      drawLines(c, fitText(c, d.cheer, w - 30, h - 30, [52, 40, 30]), w / 2, h / 2);
    } else {
      c.fillStyle = '#c4c8d2'; c.font = `900 40px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(d.empty || '?', w / 2, h / 2);
    }
    if (d.mark === 'o') { c.strokeStyle = 'rgba(22,163,74,.85)'; c.lineWidth = 20; c.beginPath(); c.arc(w / 2, h / 2, 76, 0, Math.PI * 2); c.stroke(); }
    if (d.mark === 'x') { c.strokeStyle = 'rgba(220,38,38,.85)'; c.lineWidth = 22; c.lineCap = 'round'; c.beginPath(); c.moveTo(90, 30); c.lineTo(230, 170); c.moveTo(230, 30); c.lineTo(90, 170); c.stroke(); }
    v.faceTex.needsUpdate = true;
  }

  /* 동작 애니메이션
     st: {walk(0~1), board:'none'|'lap'|'up', emote, emoteT(초), out} */
  function animChar(v, st, t) {
    const [aL, aR] = v.arms, b = v.body;
    let la = 0, ra = 0, lz = .08, rz = -.08, by = 0, broty = 0, bx = 0;
    v.sitK = (v.sitK || 0) + ((st.sit ? 1 : 0) - (v.sitK || 0)) * .15;
    const sk = v.sitK;
    if (st.walk > .05) { const s = Math.sin(t * 11) * .6 * st.walk; la = s; ra = -s; by = Math.abs(Math.sin(t * 11)) * .07 * st.walk; }
    if (st.board === 'lap') { la = ra = -1.1; lz = .25; rz = -.25; }
    if (st.board === 'up') { la = ra = -2.9; lz = .3; rz = -.3; }
    const e = st.emote, et = st.emoteT;
    if (e && et < 3.2) {
      if (e === 'wave') { ra = -2.6; rz = -.4 - Math.sin(et * 12) * .35; }
      if (e === 'jump') { by = Math.max(0, Math.sin(et * 7)) * .7; la = ra = -2.6; }
      if (e === 'clap') { la = ra = -1.3; lz = .5 + Math.sin(et * 22) * .35; rz = -lz; }
      if (e === 'dance') { broty = Math.sin(et * 6) * .6; by = Math.abs(Math.sin(et * 12)) * .18; la = -1.5 + Math.sin(et * 12) * .8; ra = -1.5 - Math.sin(et * 12) * .8; }
      if (e === 'cheer') { la = ra = -2.8; lz = .5 + Math.sin(et * 14) * .2; rz = -lz; by = Math.abs(Math.sin(et * 7)) * .25; }
      if (e === 'bow') { bx = Math.min(1, et * 3) * .6 * (et < 2 ? 1 : Math.max(0, 1 - (et - 2) * 2)); }
      if (e === 'heart') { la = ra = -2.4; lz = .9; rz = -.9; }
      if (e === 'think') { ra = -2.1; rz = .5; }
    }
    if (st.out && !e && st.board !== 'up') { la = ra = -2.7; lz = .5 + Math.sin(t * 8) * .25; rz = -lz; }
    const k = .25;
    aL.rotation.x += (la - aL.rotation.x) * k; aR.rotation.x += (ra - aR.rotation.x) * k;
    aL.rotation.z += (lz - aL.rotation.z) * k; aR.rotation.z += (rz - aR.rotation.z) * k;
    by -= .45 * sk;
    b.position.y += (by - b.position.y) * .4;
    v.legs.forEach((l, i) => { l.rotation.x = -1.5 * sk + (st.walk > .05 ? Math.sin(t * 11 + i * Math.PI) * .5 * st.walk * (1 - sk) : 0); l.rotation.z = (i ? -1 : 1) * -.3 * sk; }); b.rotation.y += (broty - b.rotation.y) * .3; b.rotation.x += (bx - b.rotation.x) * .3;
    // 보드 위치
    const bd = v.board;
    if (st.board === 'none') bd.visible = false;
    else {
      bd.visible = true;
      const ty = st.board === 'up' ? 2.55 : 1.05, tz = st.board === 'up' ? .3 : .5, rx = st.board === 'up' ? 0 : -1.9;
      bd.position.y += (ty - bd.position.y) * .25; bd.position.z += (tz - bd.position.z) * .25; bd.rotation.x += (rx - bd.rotation.x) * .25;
    }
    const tagY = (st.board === 'up' ? 3.15 : 2.45) - .45 * sk;
    v.tag.position.y += (tagY - v.tag.position.y) * .3;
    v.bubble.position.y = v.tag.position.y + .6;
  }

  /* ---------- 학생 자리(번호 방석) ---------- */
  let seatGrp = null, seatKey = '', myRing = null;
  const cushM = [lam(0xf4c56a), lam(0xf29e9e), lam(0x8fc3ef), lam(0xa8dc9a)];
  /* 방석: 둥근 모서리 쿠션 + 수놓은 번호 */
  const CUSH = ['#f87171', '#fbbf24', '#60a5fa', '#c084fc', '#f472b6', '#fb923c', '#a3e635', '#38bdf8', '#e879f9', '#facc15'];
  let cushGeo = null;
  function cushionGeo() {
    if (cushGeo) return cushGeo;
    const w = .42, r = .16, sh = new T.Shape();
    sh.moveTo(-w + r, -w); sh.lineTo(w - r, -w); sh.quadraticCurveTo(w, -w, w, -w + r); sh.lineTo(w, w - r); sh.quadraticCurveTo(w, w, w - r, w);
    sh.lineTo(-w + r, w); sh.quadraticCurveTo(-w, w, -w, w - r); sh.lineTo(-w, -w + r); sh.quadraticCurveTo(-w, -w, -w + r, -w);
    cushGeo = new T.ExtrudeGeometry(sh, { depth: .04, bevelEnabled: true, bevelThickness: .07, bevelSize: .09, bevelSegments: 4, curveSegments: 6 });
    cushGeo.rotateX(-Math.PI / 2); cushGeo.translate(0, .07, 0);
    return cushGeo;
  }
  function setSeats(count, mine) {
    const n = Math.max(24, Math.ceil(count / 8) * 8), key = n + '|' + (count > 48);
    if (key !== seatKey) {
      seatKey = key;
      if (seatGrp) { scene.remove(seatGrp); seatGrp.traverse(o => { if (o.material && o.material.map) o.material.map.dispose(); }); }
      seatGrp = new T.Group();
      const cols = count > 48 ? 10 : 8, shG = new T.PlaneGeometry(1.25, 1.25);
      const shT = canvasTex(64, 64, c => { const g = c.createRadialGradient(32, 32, 10, 32, 32, 32); g.addColorStop(0, 'rgba(0,0,0,.35)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); });
      const shM = new T.MeshBasicMaterial({ map: shT, transparent: true, depthWrite: false });
      // 번호판은 한 장의 큰 그림(아틀라스)에 모아 그려요
      const TS = 128, AN = 10, atlas = canvasTex(TS * AN, TS * AN, (x) => {
        for (let i = 0; i < AN * AN; i++) {
          const ox = (i % AN) * TS, oy = Math.floor(i / AN) * TS, col = CUSH[Math.floor(i / cols) % CUSH.length];
          x.save(); x.translate(ox, oy);
          const g = x.createRadialGradient(64, 60, 10, 64, 64, 90); g.addColorStop(0, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(0,0,0,.12)');
          x.fillStyle = col; x.fillRect(0, 0, TS, TS); x.fillStyle = g; x.fillRect(0, 0, TS, TS);
          x.setLineDash([7, 6]); x.strokeStyle = 'rgba(255,255,255,.85)'; x.lineWidth = 4; rr(x, 10, 10, TS - 20, TS - 20, 18); x.stroke(); x.setLineDash([]);
          x.fillStyle = 'rgba(255,255,255,.92)'; x.beginPath(); x.arc(64, 64, 34, 0, Math.PI * 2); x.fill();
          x.fillStyle = '#1d2b53'; x.font = `900 ${i < 9 ? 46 : 38}px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(i + 1), 64, 67);
          x.restore();
        }
      });
      const atlasM = new T.MeshLambertMaterial({ map: atlas });
      const cushMs = CUSH.map(c => lam(c)), parts = [];
      for (let i = 0; i < n; i++) {
        const p = seatPos(i, count);
        const sh = new T.Mesh(shG, shM); sh.rotation.x = -Math.PI / 2; sh.position.set(p.x, .012, p.z + .05); seatGrp.add(sh); parts.push(sh);
        const c = new T.Mesh(cushionGeo(), cushMs[Math.floor(i / cols) % CUSH.length]); c.position.set(p.x, 0, p.z); seatGrp.add(c); parts.push(c);
        const k = i % (AN * AN), u0 = (k % AN) / AN, v0 = 1 - (Math.floor(k / AN) + 1) / AN;
        const lg = new T.PlaneGeometry(.78, .78), uv = lg.attributes.uv;
        for (let j = 0; j < uv.count; j++) uv.setXY(j, u0 + uv.getX(j) / AN, v0 + uv.getY(j) / AN);
        const t = new T.Mesh(lg, atlasM); t.rotation.x = -Math.PI / 2; t.position.set(p.x, .222, p.z); seatGrp.add(t); parts.push(t);
      }
      mergeMeshes(parts, seatGrp);
      myRing = new T.Mesh(new T.RingGeometry(.72, .86, 4, 1, Math.PI / 4), new T.MeshBasicMaterial({ color: 0xffd400, transparent: true, opacity: .9 })); myRing.rotation.x = -Math.PI / 2; myRing.visible = false; seatGrp.add(myRing);
      scene.add(seatGrp);
    }
    if (mine != null && mine >= 0) { const p = seatPos(mine, count); myRing.position.set(p.x, .02, p.z); myRing.visible = true; } else myRing.visible = false;
  }

  /* ---------- 카메라 ---------- */
  let input = { drag: null, pinch: null, moved: false, onTap: null, onUser: null };
  function bindInput() {
    const pts = new Map();
    cv.addEventListener('pointerdown', e => {
      cv.setPointerCapture(e.pointerId);
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, b: e.button });
      input.moved = false;
      if (pts.size === 2) { const [a, b] = [...pts.values()]; input.pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), dist: camGoal.dist }; }
    });
    cv.addEventListener('pointermove', e => {
      const p = pts.get(e.pointerId); if (!p) return;
      const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
      if (Math.hypot(p.x - p.sx, p.y - p.sy) > 6) input.moved = true;
      if (pts.size === 2 && input.pinch) {
        const [a, b] = [...pts.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y);
        camGoal.dist = Math.max(4, Math.min(48, input.pinch.dist * input.pinch.d / Math.max(20, d))); input.onUser && input.onUser('zoom');
      } else if (pts.size === 1 && input.moved) {
        if (p.b === 2 || e.shiftKey) { pan(dx, dy); input.onUser && input.onUser('pan'); }
        else { camGoal.yaw -= dx * .006; camGoal.pitch = Math.max(.05, Math.min(1.45, camGoal.pitch + dy * .005)); input.onUser && input.onUser('rotate'); }
      }
    });
    const up = e => {
      const p = pts.get(e.pointerId); pts.delete(e.pointerId);
      if (pts.size < 2) input.pinch = null;
      if (p && !input.moved && pts.size === 0 && p.b === 0 && input.onTap) {
        const pt = pickFloor(e.clientX, e.clientY); if (pt) input.onTap(pt);
      }
    };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('contextmenu', e => e.preventDefault());
    cv.addEventListener('wheel', e => { e.preventDefault(); camGoal.dist = Math.max(4, Math.min(48, camGoal.dist * (1 + Math.sign(e.deltaY) * .1))); input.onUser && input.onUser('zoom'); }, { passive: false });
  }
  function pan(dx, dy) {
    const s = camGoal.dist * .0016, cy = Math.cos(camGoal.yaw), sy = Math.sin(camGoal.yaw);
    camGoal.tx -= (dx * cy) * s; camGoal.tz -= (-dx * sy) * s;
    camGoal.tx -= (dy * sy) * s; camGoal.tz -= (dy * cy) * s;
  }
  function pickFloor(x, y) {
    const r = cv.getBoundingClientRect();
    ray.setFromCamera(new T.Vector2((x - r.left) / r.width * 2 - 1, -(y - r.top) / r.height * 2 + 1), cam);
    const p = new T.Vector3(); return ray.ray.intersectPlane(floorPlane, p) ? p : null;
  }
  function aim(o, snap) { Object.assign(camGoal, o); if (snap) Object.assign(camS, camGoal); }
  function updateCam(dt) {
    const k = 1 - Math.pow(.0015, dt);
    for (const key of ['pitch', 'dist', 'tx', 'ty', 'tz']) camS[key] += (camGoal[key] - camS[key]) * k;
    let dy = camGoal.yaw - camS.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); camS.yaw += dy * k;
    const cp = Math.cos(camS.pitch);
    cam.position.set(camS.tx + Math.sin(camS.yaw) * cp * camS.dist, camS.ty + Math.sin(camS.pitch) * camS.dist, camS.tz + Math.cos(camS.yaw) * cp * camS.dist);
    cam.lookAt(camS.tx, camS.ty, camS.tz);
  }

  /* ---------- 종이 꽃가루 ---------- */
  const CONF_N = 260;
  function makeConfetti() {
    const m = new T.InstancedMesh(new T.PlaneGeometry(.18, .28), new T.MeshBasicMaterial({ side: T.DoubleSide }), CONF_N);
    m.userData.p = []; const pal = [0xf5b81c, 0xef4444, 0x3b82f6, 0x22c55e, 0xec4899, 0xffffff, 0x8b5cf6];
    for (let i = 0; i < CONF_N; i++) { m.setColorAt(i, new T.Color(pal[i % pal.length])); m.userData.p.push({}); }
    m.visible = false; m.frustumCulled = false; return m;
  }
  function startConfetti() {
    confT = 7; confetti.visible = true;
    for (const p of confetti.userData.p) Object.assign(p, { x: (Math.random() - .5) * 30, y: 10 + Math.random() * 8, z: -10 + Math.random() * 30, vy: -(1.5 + Math.random() * 2), r: Math.random() * 6, vr: (Math.random() - .5) * 8, sw: Math.random() * 6 });
  }
  const dummy = new T.Object3D();
  function updateConfetti(dt, t) {
    if (!confetti.visible) return;
    confT -= dt; if (confT <= 0) { confetti.visible = false; return; }
    confetti.userData.p.forEach((p, i) => {
      p.y += p.vy * dt; p.r += p.vr * dt; if (p.y < 0) p.y = 0.02;
      dummy.position.set(p.x + Math.sin(t * 2 + p.sw) * .6, p.y, p.z); dummy.rotation.set(p.r, p.r * .7, 0); dummy.updateMatrix(); confetti.setMatrixAt(i, dummy.matrix);
    });
    confetti.instanceMatrix.needsUpdate = true;
  }

  /* 문제 시작·우승 때 무대 조명이 번쩍 */
  function ringBell() { flash = 1; }
  function render(dt, t) {
    updateCam(dt);
    flash = Math.max(0, flash - dt * .6);
    beams.forEach((b, i) => { b.material.opacity = .055 + .025 * Math.sin(t * 1.3 + i * 1.7) + flash * .12; b.rotation.z += Math.sin(t * .7 + i) * .0006; });
    footLights.forEach((f, i) => f.material.color.setHSL(.13, 1, .78 + .1 * Math.sin(t * 3 + i * .6) * flash + .05 * flash));
    if (stageLight) stageLight.intensity = .9 + flash * 1.2;
    if (ceilGrp) ceilGrp.visible = cam.position.y < 11.3;
    const bv = cam.position.z > -7; beams.forEach(b => b.visible = bv);
    updateConfetti(dt, t);
    R.render(scene, cam);
  }

  /* ---------- 미리보기(첫 화면) ---------- */
  let pv = null;
  function preview(canvas, look) {
    if (!pv) {
      const r = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
      r.setPixelRatio(Math.min(2, devicePixelRatio || 1)); r.setSize(canvas.width, canvas.height, false);
      const s = new T.Scene(); s.add(new T.HemisphereLight(0xffffff, 0x887766, 1.1));
      const dl = new T.DirectionalLight(0xffffff, .4); dl.position.set(2, 4, 5); s.add(dl);
      const c = new T.PerspectiveCamera(32, canvas.width / canvas.height, .1, 50); c.position.set(0, 1.6, 5.4); c.lookAt(0, 1.15, 0);
      pv = { r, s, c, v: null, t0: performance.now() };
      const loop = () => {
        if (!canvas.isConnected || document.getElementById('title').hidden) { pv.raf = 0; return; }
        const t = (performance.now() - pv.t0) / 1000;
        if (pv.v) { pv.v.g.rotation.y = Math.sin(t * .8) * .5; animChar(pv.v, { walk: 0, board: 'none', emote: 'wave', emoteT: (t % 4) < 1.6 ? t % 4 : 9 }, t); }
        r.render(s, c); pv.raf = requestAnimationFrame(loop);
      };
      pv.loop = loop;
    }
    if (pv.v) pv.s.remove(pv.v.g);
    const keep = scene; scene = pv.s; pv.v = makeChar(look); scene = keep;
    pv.v.tag.visible = false;
    if (!pv.raf) pv.raf = requestAnimationFrame(pv.loop);
  }

  window.GBScene = {
    L, seatPos, cheerPos, setSeats, groundY, init, resize, makeChar, removeChar, setTag, setBubble, paintFace, animChar,
    camDist: p => cam ? cam.position.distanceTo(p) : 99,
    aim, camGoal, cam0, input, render, ringBell, startConfetti, preview, pickFloor,
    get sb() { return sb; }, fitText, drawLines, rr, FONT, COLORS, HAIRS, GLASSES, TIES,
    get scene() { return scene; }
  };
})();
