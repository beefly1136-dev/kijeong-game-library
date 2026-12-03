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
  let sb = null, bell = null, bellSwing = 0, confetti = null, confT = 0;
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

  function buildHall() {
    const F = L.floor;
    // 나무 바닥
    const wood = canvasTex(512, 512, (c, w, h) => {
      for (let i = 0; i < 8; i++) {
        const y = i * 64;
        c.fillStyle = ['#c8955b', '#c08b52', '#cf9c63', '#bd8850'][i % 4]; c.fillRect(0, y, w, 64);
        c.fillStyle = 'rgba(80,45,15,.35)'; c.fillRect(0, y, w, 2);
        const off = (i * 173) % w; c.fillRect(off, y, 2, 64); c.fillRect((off + 256) % w, y, 2, 64);
        for (let k = 0; k < 14; k++) { c.fillStyle = `rgba(90,50,20,${Math.random() * .08})`; c.fillRect(Math.random() * w, y + Math.random() * 60, 60 + Math.random() * 120, 1.5); }
      }
    });
    wood.wrapS = wood.wrapT = T.RepeatWrapping; wood.repeat.set(6, 7);
    const fl = new T.Mesh(new T.PlaneGeometry(F.x1 - F.x0 + 1, F.z1 - F.z0 + 1), lam(0xffffff, { map: wood }));
    fl.rotation.x = -Math.PI / 2; fl.position.set(0, 0, (F.z0 + F.z1) / 2); scene.add(fl);
    // 코트 라인
    const lineM = new T.MeshBasicMaterial({ color: 0xf8f1df, transparent: true, opacity: .75 });
    const ln = (w, d, x, z) => { const m = new T.Mesh(new T.PlaneGeometry(w, d), lineM); m.rotation.x = -Math.PI / 2; m.position.set(x, .012, z); scene.add(m); };
    ln(28, .12, 0, -5.5); ln(28, .12, 0, 12.5); ln(.12, 18, -14, 3.5); ln(.12, 18, 14, 3.5);
    const circ = new T.Mesh(new T.RingGeometry(3.2, 3.34, 48), lineM); circ.rotation.x = -Math.PI / 2; circ.position.set(0, .012, 3.5); scene.add(circ);

    // 벽 (안쪽만 보이게 → 밖에서 보면 투명)
    const wallM = lam(0xeadfca), panelM = lam(0x8a5a32);
    const wall = (w, h, x, y, z, ry) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), wallM); m.position.set(x, y, z); m.rotation.y = ry; scene.add(m); return m; };
    const H = 12;
    wall(F.z1 - F.z0 + 1, H, F.x0 - .5, H / 2, (F.z0 + F.z1) / 2, Math.PI / 2);
    wall(F.z1 - F.z0 + 1, H, F.x1 + .5, H / 2, (F.z0 + F.z1) / 2, -Math.PI / 2);
    wall(F.x1 - F.x0 + 1, H, 0, H / 2, F.z0 - .6, 0);
    wall(F.x1 - F.x0 + 1, H, 0, H / 2, F.z1 + .5, Math.PI);
    // 아래쪽 나무 판넬
    const wp = (w, x, z, ry) => { const m = new T.Mesh(new T.PlaneGeometry(w, 1.6), panelM); m.position.set(x, .8, z); m.rotation.y = ry; scene.add(m); };
    wp(F.z1 - F.z0 + 1, F.x0 - .45, (F.z0 + F.z1) / 2, Math.PI / 2);
    wp(F.z1 - F.z0 + 1, F.x1 + .45, (F.z0 + F.z1) / 2, -Math.PI / 2);
    wp(F.x1 - F.x0 + 1, 0, F.z1 + .45, Math.PI);
    // 창문
    const winTex = canvasTex(128, 128, (c, w, h) => {
      const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#bfe3ff'); g.addColorStop(1, '#eaf6ff');
      c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.globalAlpha = .5; c.fillRect(12, 10, 26, 108); c.globalAlpha = 1;
      c.fillStyle = '#7b5a3a'; c.fillRect(0, 0, w, 6); c.fillRect(0, h - 6, w, 6); c.fillRect(0, 0, 6, h); c.fillRect(w - 6, 0, 6, h); c.fillRect(w / 2 - 3, 0, 6, h); c.fillRect(0, h / 2 - 3, w, 6);
    });
    const winM = new T.MeshBasicMaterial({ map: winTex });
    for (const z of [-3, 5, 13, 20]) for (const s of [-1, 1]) {
      const m = new T.Mesh(new T.PlaneGeometry(3.6, 3.6), winM);
      m.position.set(s * (F.x1 + .45), 6, z); m.rotation.y = -s * Math.PI / 2; scene.add(m);
    }
    // 천장
    const ceil = new T.Mesh(new T.PlaneGeometry(F.x1 - F.x0 + 1, F.z1 - F.z0 + 1), lam(0xf3ecdc)); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, H, (F.z0 + F.z1) / 2); scene.add(ceil);
    const lampM = new T.MeshBasicMaterial({ color: 0xfffbea });
    for (const x of [-8, 0, 8]) for (const z of [-6, 2, 10, 18]) { const m = new T.Mesh(new T.PlaneGeometry(2.4, .5), lampM); m.rotation.x = Math.PI / 2; m.position.set(x, H - .02, z); scene.add(m); }

    // 무대
    const S = L.stage;
    const stageM = lam(0x9c6236), edgeM = lam(0x5a3518);
    const st = box(S.x1 - S.x0, S.h, S.z1 - S.z0, stageM); st.position.set(0, S.h / 2, (S.z0 + S.z1) / 2); scene.add(st);
    const lip = box(S.x1 - S.x0 + .1, .16, .2, edgeM); lip.position.set(0, S.h - .08, S.z1); scene.add(lip);
    for (const sx of [-10.5, 10.5]) for (let i = 0; i < 3; i++) {
      const s = box(2.4, S.h * (3 - i) / 4, .5, stageM); s.position.set(sx, S.h * (3 - i) / 8, S.z1 + .25 + i * .5); scene.add(s);
    }
    // 커튼
    const curM = lam(0xa3152c), curM2 = lam(0x8a0f23);
    for (const s of [-1, 1]) for (let i = 0; i < 7; i++) {
      const m = new T.Mesh(new T.CylinderGeometry(.34, .34, 10.5, 10), i % 2 ? curM : curM2);
      m.position.set(s * (13.6 - i * .42), S.h + 5.25, -9.2 - (i % 2) * .2); scene.add(m);
    }
    const val = box(29, 1.4, .5, curM); val.position.set(0, 11.2, -9.4); scene.add(val);
    const fringe = box(29, .16, .52, lam(0xf5b81c)); fringe.position.set(0, 10.5, -9.4); scene.add(fringe);
    // 무대 뒷벽 장식
    const back = new T.Mesh(new T.PlaneGeometry(26, 11), lam(0x2a376a)); back.position.set(0, S.h + 5.5, S.z0 + .05); scene.add(back);

    // 전광판
    const sbTex = canvasTex(1024, 512);
    const frame = box(14.6, 7.6, .5, lam(0x2b2b33)); frame.position.set(0, 6.9, S.z0 + .4); scene.add(frame);
    const scr = new T.Mesh(new T.PlaneGeometry(14, 7), new T.MeshBasicMaterial({ map: sbTex })); scr.position.set(0, 6.9, S.z0 + .66); scene.add(scr);
    sb = { tex: sbTex, c: sbTex.userData.c, ctx: sbTex.userData.ctx };

    // 교탁
    const pod = box(1.8, 1.25, .9, lam(0x6d3f1c)); pod.position.set(L.teacher.x, S.h + .62, L.teacher.z + .95); scene.add(pod);
    const podTop = box(2, .1, 1.05, lam(0x4a2a12)); podTop.position.set(L.teacher.x, S.h + 1.28, L.teacher.z + .95); scene.add(podTop);
    const podBadge = new T.Mesh(new T.CircleGeometry(.32, 24), new T.MeshBasicMaterial({ color: 0xf5b81c })); podBadge.position.set(L.teacher.x, S.h + .75, L.teacher.z + 1.41); scene.add(podBadge);

    // 골든벨
    bell = new T.Group();
    const bar = box(3.2, .16, .16, lam(0x6b4a2a)); bar.position.set(8.5, 9.3, -11); scene.add(bar);
    for (const s of [-1, 1]) { const p = box(.16, 8.1, .16, lam(0x6b4a2a)); p.position.set(8.5 + s * 1.5, S.h + 4.05, -11); scene.add(p); }
    bell.position.set(8.5, 9.2, -11);
    const rope = new T.Mesh(new T.CylinderGeometry(.03, .03, .6, 6), lam(0x8b0000)); rope.position.y = -.3; bell.add(rope);
    const prof = [];
    for (let i = 0; i <= 16; i++) { const t = i / 16; prof.push(new T.Vector2(.18 + Math.pow(t, 1.6) * 1.05 + (t > .9 ? (t - .9) * 1.4 : 0), -t * 1.7)); }
    const gold = new T.MeshPhongMaterial({ color: 0xf5b81c, specular: 0xfff0b0, shininess: 90, emissive: 0x3a2600, side: T.DoubleSide });
    const bm = new T.Mesh(new T.LatheGeometry(prof, 28), gold); bm.position.y = -.6; bell.add(bm);
    const top = new T.Mesh(new T.SphereGeometry(.2, 12, 8), gold); top.position.y = -.6; bell.add(top);
    const clap = new T.Mesh(new T.SphereGeometry(.18, 12, 8), gold); clap.position.y = -2.25; bell.add(clap);
    scene.add(bell);

    // 응원석(계단식)
    const tierM = [lam(0x3b5bab), lam(0x34509a), lam(0x2d4689)];
    L.tiers.forEach((t, i) => { const b = box(29, t.h, 22 - t.z0, tierM[i]); b.position.set(0, t.h / 2, (t.z0 + 22) / 2); scene.add(b); });
    const cheerSign = canvasTex(512, 96, (c, w, h) => { c.fillStyle = '#ec4899'; rr(c, 0, 0, w, h, 24); c.fill(); c.fillStyle = '#fff'; c.font = `900 56px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('📣 응원석', w / 2, h / 2 + 3); });
    const cs = new T.Mesh(new T.PlaneGeometry(5, .94), new T.MeshBasicMaterial({ map: cheerSign, transparent: true })); cs.position.set(0, 3.6, 23.9); cs.rotation.y = Math.PI; scene.add(cs);
    const cs2 = cs.clone(); cs2.rotation.y = 0; cs2.position.set(0, .5, L.tiers[0].z0 - .02); cs2.scale.set(.7, .7, .7); scene.add(cs2);

    // 학생 자리 매트
    const matM = new T.MeshLambertMaterial({ color: 0x2f7d6d });
    const mat = new T.Mesh(new T.PlaneGeometry(21, 16), matM); mat.rotation.x = -Math.PI / 2; mat.position.set(0, .01, 4.3); scene.add(mat);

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
  function setSeats(count, mine) {
    const n = Math.max(24, Math.ceil(count / 8) * 8), key = n + '|' + (count > 48);
    if (key !== seatKey) {
      seatKey = key;
      if (seatGrp) { scene.remove(seatGrp); seatGrp.traverse(o => { if (o.material && o.material.map) o.material.map.dispose(); }); }
      seatGrp = new T.Group();
      const cg = new T.CylinderGeometry(.52, .58, .12, 20), tg = new T.CircleGeometry(.4, 20);
      for (let i = 0; i < n; i++) {
        const p = seatPos(i, count);
        const c = new T.Mesh(cg, cushM[Math.floor(i / 8) % 4]); c.position.set(p.x, .06, p.z); seatGrp.add(c);
        const tex = canvasTex(128, 128, (x, w, h) => { x.fillStyle = 'rgba(255,255,255,.85)'; x.beginPath(); x.arc(64, 64, 60, 0, Math.PI * 2); x.fill(); x.fillStyle = '#1d2b53'; x.font = `900 ${i < 9 ? 76 : 62}px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(i + 1), 64, 70); });
        const t = new T.Mesh(tg, new T.MeshBasicMaterial({ map: tex, transparent: true })); t.rotation.x = -Math.PI / 2; t.position.set(p.x, .125, p.z); seatGrp.add(t);
      }
      myRing = new T.Mesh(new T.RingGeometry(.62, .78, 28), new T.MeshBasicMaterial({ color: 0xffd400 })); myRing.rotation.x = -Math.PI / 2; myRing.visible = false; seatGrp.add(myRing);
      scene.add(seatGrp);
    }
    if (mine != null && mine >= 0) { const p = seatPos(mine, count); myRing.position.set(p.x, .13, p.z); myRing.visible = true; } else myRing.visible = false;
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

  function ringBell() { bellSwing = 1; }
  function render(dt, t) {
    updateCam(dt);
    if (bell) { bellSwing = Math.max(0, bellSwing - dt * .28); bell.rotation.z = Math.sin(t * 9) * .45 * bellSwing; }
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
