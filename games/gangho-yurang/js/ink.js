'use strict';
// =====================================================================
//  강호유랑 — ink: 이미지 로딩 · 절차적 먹 질감 · 붓 도형 함수
// =====================================================================
(function (G) {
  const { rand } = G;

  // ------------------------------------------------------------- 이미지
  G.img = {};
  G.IMAGES = [
    'hwasan_full', 'hwasan_portrait', 'hwasan_cutin',
    'jongnam_full', 'jongnam_portrait', 'jongnam_cutin',
    'peng_full', 'peng_portrait', 'shaolin_full', 'shaolin_portrait', 'tang_full', 'tang_portrait',
    'bg_title', 'tex_paper', 'tex_stroke_thick_01', 'tex_stroke_thick_02', 'tex_wash_blot',
    'bg_ch1_far', 'bg_ch1_mid', 'bg_ch1_near', 'bg_ch1_front',
    'fx_slash_01', 'fx_slash_02', 'fx_slash_03', 'fx_thrust_01', 'fx_impact_01', 'fx_impact_02',
    'fx_splatter_01', 'fx_splatter_02', 'fx_splatter_03', 'fx_splatter_04', 'fx_splatter_red_01', 'fx_splatter_red_02',
    'fx_drop_01', 'fx_drop_02', 'fx_mist_01', 'fx_mist_02', 'fx_dust_01', 'fx_petal_01', 'fx_petal_02', 'fx_petal_03', 'fx_petal_04',
    'fx_ult_hwasan', 'fx_ult_jongnam', 'fx_ult_paeng', 'fx_ult_sorim', 'fx_ult_dang', 'fx_poison_01', 'wpn_dang_knife',
    'peng_cutin', 'shaolin_cutin', 'tang_cutin', 'emei_full', 'emei_portrait', 'emei_cutin', 'fx_ult_emei', 'npc_master_emei', 'npc_master_jegal',
    'jegal_full', 'jegal_portrait', 'jegal_cutin', 'fx_ult_jegal', 'fx_jegal_bagua', 'wpn_jegal_fan',
    'bg_map', 'bg_hyeolwolya', 'bg_inn', 'bg_grave', 'ui_card_heritage', 'ui_card_encounter', 'ui_card_stolen',
    'ui_node_duel', 'ui_node_chase', 'ui_node_inn', 'ui_node_encounter', 'ui_node_grave', 'ui_node_boss',
    'npc_master_hwasan', 'npc_master_jongnam', 'npc_master_paeng', 'npc_master_sorim', 'npc_master_dang', 'npc_innkeeper', 'npc_hermit',
    'guisu_full', 'guisu_portrait', 'guisu_cutin', 'hyeoldo_full', 'hyeoldo_portrait', 'hyeoldo_cutin', 'fx_boss_gwisu', 'fx_boss_hyeoldo',
    'bg_ch2_far', 'bg_ch2_mid', 'bg_ch2_near', 'bg_ch2_front',
    'skill_hwasan_1', 'skill_hwasan_2', 'skill_hwasan_ult', 'skill_jongnam_1', 'skill_jongnam_2', 'skill_jongnam_ult',
  ];
  for (const k of ['hwasan', 'jongnam', 'paeng', 'sorim', 'dang', 'gwisu', 'hyeoldo', 'muhyeong', 'rujoo', 'heukmak', 'salsu', 'heukdo', 'nokrim', 'elite', 'emei', 'jegal', 'binggung']) {
    if ((G.SPRITE_META || {})[k]) G.IMAGES.push('atl/' + k); // 캐릭터 자세 그림은 한 장(아틀라스)에 모여 있다
  }
  G.IMAGES.push('enemy_salsu', 'enemy_heukdo', 'enemy_nokrim', 'enemy_elite');
  // 선택 그림 — 없으면 절차적으로 그린다 (은자 · 비급 두루마리 · 필살 마무리 컷신)
  G.IMAGES.push('bg_ch3_far', 'bg_ch3_mid', 'bg_ch3_near', 'bg_ch3_front', 'bg_ch4_far', 'bg_ch4_mid', 'bg_ch4_near', 'bg_ch4_front',
    'muhyeonggeom_full', 'muhyeonggeom_portrait', 'muhyeonggeom_cutin', 'ruju_full', 'ruju_portrait', 'ruju_cutin', 'fx_boss_muhyeong', 'fx_boss_rujoo',
    'end_hyeopgaek', 'end_bokgwi', 'end_nangin', 'end_true', 'bg_hidden_far', 'bg_hidden_mid', 'bg_hidden_near', 'bg_hidden_front', 'boss_heukmak_reveal', 'boss_heukmak_shadow');
  // 비급 두루마리 (비급마다)
  for (const id of ['cheolpo', 'ungi', 'seonsu', 'heup', 'yeonhwan', 'gyeonggong', 'geumgang', 'kwaegeom', 'hwasan_l', 'jongnam_l', 'peng_l', 'shaolin_l', 'tang_l', 'emei_l', 'jegal_l', 'gwisu_s', 'hyeoldo_s']) G.IMAGES.push('scroll_' + id);
  // 원수 전용 초식 · 흑막 (있으면 쓰고, 없으면 기존 그림으로 대신한다)
  G.IMAGES.push('binggung_full', 'binggung_portrait', 'binggung_cutin');
  G.OPTIONAL_IMAGES = ['npc_master_binggung', 'char_binggung_portrait_sal', 'skill_binggung_1', 'skill_binggung_2', 'skill_binggung_ult', 'ko_binggung', 'scroll_binggung_l', 'fx_muhyeong_needle', 'fx_muhyeong_slash', 'fx_rujoo_flame', 'fx_rujoo_slash', 'fx_heukmak_palm', 'fx_boss_heukmak', 'heukmak_full', 'heukmak_portrait', 'heukmak_cutin', 'scroll_muhyeong_s', 'scroll_rujoo_s', 'ko_boss_heukmak', 'ko_gwisu', 'ko_hyeoldo', 'ko_muhyeong', 'ko_rujoo', 'ko_heukmak'];
  G.IMAGES.push(...G.OPTIONAL_IMAGES);
  for (const pre of ['hwasan', 'jongnam', 'paeng', 'sorim', 'dang', 'emei', 'jegal']) {
    G.IMAGES.push('char_' + pre + '_portrait_sal');
    for (const n of ['1', '2', 'ult']) if (!G.IMAGES.includes('skill_' + pre + '_' + n)) G.IMAGES.push('skill_' + pre + '_' + n);
  }
  G.IMAGES.push('ui_silver', 'scroll_common', 'scroll_heritage', 'scroll_stolen', 'ko_hwasan', 'ko_jongnam', 'ko_paeng', 'ko_sorim', 'ko_dang', 'ko_emei', 'ko_jegal');
  // 이펙트(fx_ · wpn_)는 이제 그림이 아니라 셰이더(vfx.js)로 그린다
  G.IMAGES = G.IMAGES.filter((n) => !/^(fx_|wpn_)/.test(n));
  // 자세 사이 움직임 지도 (morph.js)
  for (const k in G.FLOW_META || {}) G.IMAGES.push('mf/' + k);
  // 큰 그림(캐릭터 아틀라스 · 필살 컷인 · 마무리 컷신 · 필살 이펙트 · 엔딩 · 뒤쪽 장 배경)은
  // 처음부터 모두 받지 않고, 쓰기 직전에 받아서 미리 풀어 둔다 (휴대폰 메모리 · 첫 로딩 시간)
  G.ALL_IMAGES = new Set(G.IMAGES);
  G.isLazy = (n) => /^atl\/|^mf\/|_cutin$|^ko_|^fx_ult_|^fx_boss_|^end_|^bg_(ch2|ch3|ch4|hidden)_|^boss_heukmak_/.test(n);
  G.hasImg = (n) => !!G.img[n] || (G.ALL_IMAGES.has(n) && !G.MISSING.has(n));
  G.MISSING = new Set();
  const pending = {};
  function loadOne(name) {
    if (G.img[name]) return Promise.resolve();
    if (pending[name]) return pending[name];
    return (pending[name] = new Promise((res) => {
      const im = new Image();
      const done = () => { delete pending[name]; res(); };
      im.onload = () => {
        // 미리 풀어 두면 처음 그릴 때 화면이 멈칫하지 않는다
        const keep = () => { G.img[name] = im; done(); };
        const meta = name.startsWith('atl/') && (G.SPRITE_META || {})[name.slice(4)];
        // 캐릭터 아틀라스는 4000px 넘게 길어서 그래픽카드가 한 장으로 못 다루면 매 프레임 느려진다.
        // 받자마자 자세별 작은 그림으로 잘라 두고 큰 원본은 버린다.
        // 화면이 작은 기기(휴대폰)에서는 화면에 그려질 크기로 줄여 둔다 (메모리 · 그리기 부담)
        const r = Math.min(1, ((G.game && G.game.k) || 1) * 1.2);
        const opt = (m) => r < 0.95 ? { resizeWidth: Math.max(1, Math.round(m.w * r)), resizeHeight: Math.max(1, Math.round(m.h * r)), resizeQuality: 'high' } : undefined;
        // <img> 에서 바로 자르면 자를 때마다 큰 그림 전체를 다시 풀어서(54번) 수십 초가 걸린다.
        // 한 번만 풀어 비트맵으로 만든 뒤 거기서 자른다.
        const split = () => createImageBitmap(im).then((whole) => Promise.all(meta.map((m) => m ? createImageBitmap(whole, m.ax, m.ay, m.w, m.h, opt(m)) : null))
          .then((fr) => { whole.close(); return fr; }, (e) => { whole.close(); throw e; }))
          .then((fr) => { G.img[name] = { frames: fr, width: im.width, height: im.height }; im.onload = im.onerror = null; im.src = ''; G.trimAtlasesOnly(); done(); }, keep);
        const go = meta && window.createImageBitmap ? split : keep;
        if (im.decode) im.decode().then(go, go); else go();
      };
      im.onerror = () => { G.MISSING.add(name); console.warn('이미지 없음:', name); done(); };
      im.src = 'assets/img/' + name + '.webp';
    }));
  }
  G.loadImages = function (onProgress) {
    const list = G.IMAGES.filter((n) => !G.isLazy(n));
    let done = 0; const n = list.length;
    return Promise.all(list.map((name) => loadOne(name).then(() => onProgress(++done / n))));
  };
  // 필요한 그림을 받아 둔다 (이미 있으면 바로 끝남)
  G.need = function (names) {
    const list = [...new Set(names)].filter((n) => n && G.ALL_IMAGES.has(n) && !G.img[n] && !G.MISSING.has(n));
    for (const n of list) if (n.startsWith('atl/')) G.atlUse[n] = ++G.atlClock;
    for (const n of list.slice()) if (n.startsWith('atl/') && G.ALL_IMAGES.has('mf/' + n.slice(4)) && !G.img['mf/' + n.slice(4)]) list.push('mf/' + n.slice(4));
    return Promise.all(list.map((n) => n.startsWith('atl/') ? loadAtlas(n) : loadOne(n)));
  };
  // 캐릭터 아틀라스는 한 번에 한 장씩만 받고 푼다. 차례가 왔을 때 이미 안 쓰게 된 것(선택 화면에서 지나친 문파)은 건너뛴다.
  let atlChain = Promise.resolve();
  const atlRank = (n) => Object.keys(G.atlUse).filter((o) => G.atlUse[o] > (G.atlUse[n] || 0)).length;
  const loadAtlas = (n) => (pending[n] || (atlChain = atlChain.then(() => (G.img[n] || atlRank(n) < G.ATL_KEEP) ? loadOne(n) : null)));
  // 받아 둔 아틀라스가 G.ATL_KEEP 장을 넘으면 가장 오래 안 쓴 것부터 버린다
  G.trimAtlasesOnly = function () {
    if (G.KEEP_ALL) return;
    const held = Object.keys(G.img).filter((n) => n.startsWith('atl/')).sort((a, b) => (G.atlUse[b] || 0) - (G.atlUse[a] || 0));
    for (const n of held.slice(G.ATL_KEEP)) { const im = G.img[n]; delete G.img[n]; const mf = G.img['mf/' + n.slice(4)]; if (mf) { delete G.img['mf/' + n.slice(4)]; mf.onload = mf.onerror = null; mf.src = ''; } if (im && im.frames) for (const b of im.frames) if (b) b.close(); }
  };
  G.ready = (names) => names.every((n) => !n || !G.ALL_IMAGES.has(n) || G.img[n] || G.MISSING.has(n));
  // 캐릭터 아틀라스는 최근에 쓴 것 몇 장만 남기고 버린다 (한 장이 풀면 30~45MB)
  G.atlUse = {}; G.atlClock = 0; G.ATL_KEEP = 3;
  G.trimAtlases = function (keep) {
    for (const n of keep) if (n && n.startsWith('atl/')) G.atlUse[n] = ++G.atlClock;
    if (G.KEEP_ALL) return;
    const drop = (n) => { const im = G.img[n]; delete G.img[n]; if (!im) return; if (im.frames) { for (const b of im.frames) if (b) b.close(); return; } im.onload = im.onerror = null; im.src = ''; };
    const held = Object.keys(G.img).filter((n) => n.startsWith('atl/')).sort((a, b) => (G.atlUse[b] || 0) - (G.atlUse[a] || 0));
    for (const n of held.slice(G.ATL_KEEP)) if (!keep.includes(n)) { drop(n); drop('mf/' + n.slice(4)); }
    // 컷인 · 마무리 컷신 · 필살 이펙트도 이번 판 것이 아니면 버린다 (다시 필요하면 또 받는다)
    for (const n of Object.keys(G.img)) if (/_cutin$|^ko_|^fx_ult_|^fx_boss_/.test(n) && !keep.includes(n) && !(G.keepFx || []).includes(n)) drop(n);
  };


  // ------------------------------------------------------------- 절차적 질감
  G.tex = {};
  G.buildTextures = function () {
    // 종이 결 (덧씌우기용: 어두운 점 + 밝은 점 + 섬유)
    let c = G.makeCanvas(256, 256), x = c.getContext('2d');
    for (let i = 0; i < 4200; i++) {
      x.fillStyle = Math.random() < 0.55 ? `rgba(0,0,0,${Math.random() * 0.16})` : `rgba(255,250,240,${Math.random() * 0.2})`;
      const s = Math.random() * 2 + 0.4; x.fillRect(Math.random() * 256, Math.random() * 256, s, s);
    }
    for (let i = 0; i < 140; i++) {
      x.strokeStyle = `rgba(0,0,0,${Math.random() * 0.07})`; x.lineWidth = Math.random() * 0.8 + 0.3;
      const a = Math.random() * 256, b = Math.random() * 256;
      x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + rand(-20, 20), b + rand(-20, 20), a + rand(-34, 34), b + rand(-34, 34)); x.stroke();
    }
    G.tex.grain = c;

    // 한지 (배경용, 이음매 없이 반복되도록 가장자리 넘김 처리)
    c = G.makeCanvas(512, 512); x = c.getContext('2d');
    x.fillStyle = '#ebe1c8'; x.fillRect(0, 0, 512, 512);
    const wrap = (fn) => { for (const ox of [-512, 0, 512]) for (const oy of [-512, 0, 512]) { x.save(); x.translate(ox, oy); fn(); x.restore(); } };
    for (let i = 0; i < 60; i++) {
      const px = Math.random() * 512, py = Math.random() * 512, r = rand(30, 120), dark = Math.random() < 0.5;
      wrap(() => { const g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, dark ? 'rgba(120,95,60,0.05)' : 'rgba(255,252,240,0.08)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2); });
    }
    for (let i = 0; i < 380; i++) {
      const a = Math.random() * 512, b = Math.random() * 512, dx = rand(-40, 40), dy = rand(-40, 40), al = Math.random() * 0.07;
      wrap(() => { x.strokeStyle = `rgba(90,70,40,${al})`; x.lineWidth = 0.6; x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + dx * 0.5 + rand(-8, 8), b + dy * 0.5, a + dx, b + dy); x.stroke(); });
    }
    for (let i = 0; i < 2600; i++) { x.fillStyle = `rgba(80,60,35,${Math.random() * 0.08})`; x.fillRect(Math.random() * 512, Math.random() * 512, 1.2, 1.2); }
    G.tex.paper = c;

    // 먹 채움 (머리카락 · 장화 · 바지 · 어두운 천)
    c = G.makeCanvas(256, 256); x = c.getContext('2d');
    x.fillStyle = '#17130f'; x.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 90; i++) {
      const a = Math.random() * 256, al = Math.random() * 0.12;
      for (const ox of [-256, 0, 256]) {
        x.strokeStyle = `rgba(110,100,90,${al})`; x.lineWidth = rand(0.5, 3);
        x.beginPath(); x.moveTo(a + ox, -10); x.bezierCurveTo(a + ox + rand(-20, 20), 80, a + ox + rand(-20, 20), 170, a + ox + rand(-10, 10), 266); x.stroke();
      }
    }
    for (let i = 0; i < 1500; i++) { x.fillStyle = `rgba(0,0,0,${Math.random() * 0.35})`; x.fillRect(Math.random() * 256, Math.random() * 256, 2, 2); }
    G.tex.ink = c;

    // 머리카락 (가는 결)
    c = G.makeCanvas(128, 256); x = c.getContext('2d');
    x.fillStyle = '#100d0b'; x.fillRect(0, 0, 128, 256);
    for (let i = 0; i < 70; i++) {
      const a = Math.random() * 128;
      x.strokeStyle = `rgba(150,140,130,${Math.random() * 0.16})`; x.lineWidth = rand(0.4, 1.2);
      x.beginPath(); x.moveTo(a, 0); x.bezierCurveTo(a + rand(-6, 6), 90, a + rand(-6, 6), 170, a, 256); x.stroke();
    }
    G.tex.hair = c;

    // 붉은 비단 (리본 · 술)
    c = G.makeCanvas(128, 128); x = c.getContext('2d');
    x.fillStyle = '#a71d16'; x.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 50; i++) { x.strokeStyle = `rgba(${Math.random() < 0.5 ? '60,5,5' : '230,80,60'},${Math.random() * 0.25})`; x.lineWidth = rand(0.5, 2); const a = Math.random() * 128; x.beginPath(); x.moveTo(a, 0); x.lineTo(a + rand(-10, 10), 128); x.stroke(); }
    G.tex.silk = c;
  };

  // 패턴 캐시 (컨텍스트별)
  G.patternCache = new WeakMap();
  G.pattern = function (ctx, src) {
    let m = G.patternCache.get(ctx); if (!m) { m = new Map(); G.patternCache.set(ctx, m); }
    let p = m.get(src); if (!p && src) { p = ctx.createPattern(src, 'repeat'); m.set(src, p); }
    return p;
  };

  // ------------------------------------------------------------- 붓 도형
  // 점들을 지나는 매끄러운 곡선 (이미 moveTo 된 상태에서 이어 그림)
  G.smoothThrough = function (ctx, pts, closeTo) {
    for (let i = 1; i < pts.length - 1; i++) {
      const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2;
      ctx.quadraticCurveTo(pts[i][0], pts[i][1], mx, my);
    }
    const l = pts[pts.length - 1]; ctx.lineTo(l[0], l[1]);
  };

  // 굵기가 변하는 붓획 (pts: 중심선, ws: 각 점의 굵기). 경로만 만듦.
  G.taperPath = function (ctx, pts, ws) {
    const n = pts.length; if (n < 2) return;
    const L = [], R = [];
    for (let i = 0; i < n; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
      let dx = b[0] - a[0], dy = b[1] - a[1]; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
      const w = ws[i] / 2;
      L.push([pts[i][0] - dy * w, pts[i][1] + dx * w]); R.push([pts[i][0] + dy * w, pts[i][1] - dx * w]);
    }
    const e = pts[n - 1], s = pts[0];
    const ed = [e[0] - pts[n - 2][0], e[1] - pts[n - 2][1]], el = Math.hypot(ed[0], ed[1]) || 1;
    const sd = [s[0] - pts[1][0], s[1] - pts[1][1]], sl = Math.hypot(sd[0], sd[1]) || 1;
    const we = ws[n - 1] * 0.6, wsx = ws[0] * 0.6;
    ctx.moveTo(L[0][0], L[0][1]);
    G.smoothThrough(ctx, L);
    ctx.quadraticCurveTo(e[0] + ed[0] / el * we, e[1] + ed[1] / el * we, R[n - 1][0], R[n - 1][1]);
    G.smoothThrough(ctx, R.slice().reverse());
    ctx.quadraticCurveTo(s[0] + sd[0] / sl * wsx, s[1] + sd[1] / sl * wsx, L[0][0], L[0][1]);
    ctx.closePath();
  };

  // 다각형 경로 (매끄럽게)
  G.blobPath = function (ctx, pts) {
    const n = pts.length;
    const mid = (i) => [(pts[i][0] + pts[(i + 1) % n][0]) / 2, (pts[i][1] + pts[(i + 1) % n][1]) / 2];
    const m0 = mid(n - 1); ctx.moveTo(m0[0], m0[1]);
    for (let i = 0; i < n; i++) { const m = mid(i); ctx.quadraticCurveTo(pts[i][0], pts[i][1], m[0], m[1]); }
    ctx.closePath();
  };

  // 양끝이 뾰족한 붓획 하나 (곡률 bend)
  G.brushStroke = function (ctx, x1, y1, x2, y2, w, bend = 0) {
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, dx = x2 - x1, dy = y2 - y1, l = Math.hypot(dx, dy) || 1;
    const nx = -dy / l, ny = dx / l, cx = mx + nx * bend, cy = my + ny * bend;
    ctx.beginPath(); ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo(cx + nx * w, cy + ny * w, x2, y2);
    ctx.quadraticCurveTo(cx - nx * w * 0.35, cy - ny * w * 0.35, x1, y1);
    ctx.fill();
  };

  // 불규칙한 먹 방울
  G.inkBlob = function (ctx, x, y, r, seed) {
    const rnd = G.seeded(seed || 7), n = 9, pts = [];
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, rr = r * (0.7 + rnd() * 0.5); pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]); }
    ctx.beginPath(); G.blobPath(ctx, pts); ctx.fill();
  };

  // 붓 글씨 텍스트
  G.FONT_BRUSH = "'Nanum Brush Script','Noto Serif KR',serif";
  G.FONT_SERIF = "'Noto Serif KR',serif";
  G.text = function (ctx, str, x, y, size, color, opt = {}) {
    ctx.save();
    if (G.touchUI && size < 27 && !opt.keep) size = size < 22 ? size + 5 : 27; // 휴대폰에서 작은 안내 글씨가 읽히도록
    ctx.font = `${opt.weight || ''} ${size}px ${opt.serif ? G.FONT_SERIF : G.FONT_BRUSH}`;
    ctx.textAlign = opt.align || 'center'; ctx.textBaseline = opt.base || 'middle';
    if (opt.alpha != null) ctx.globalAlpha *= opt.alpha;
    if (opt.stroke) { ctx.lineJoin = 'round'; ctx.lineWidth = opt.strokeW || 6; ctx.strokeStyle = opt.stroke; ctx.strokeText(str, x, y); }
    ctx.fillStyle = color; ctx.fillText(str, x, y);
    ctx.restore();
  };

  // 은자(말굽 은) 아이콘 — ui_silver 그림이 있으면 그것을 쓴다
  G.drawSilver = function (ctx, x, y, s, alpha = 1) {
    const im = G.img.ui_silver;
    ctx.save(); ctx.globalAlpha *= alpha;
    if (im) { const w = s * 1.35, h = w * im.height / im.width; ctx.drawImage(im, x - w / 2, y - h / 2, w, h); ctx.restore(); return; }
    ctx.translate(x, y); const k = s / 100;
    ctx.scale(k, k);
    const gr = ctx.createLinearGradient(0, -40, 0, 40);
    gr.addColorStop(0, '#f6f4ee'); gr.addColorStop(0.45, '#bfc3c6'); gr.addColorStop(1, '#6d7276');
    // 몸통 (배 모양)
    ctx.beginPath(); ctx.moveTo(-62, -14); ctx.quadraticCurveTo(-58, 34, 0, 36); ctx.quadraticCurveTo(58, 34, 62, -14);
    ctx.quadraticCurveTo(40, 2, 0, 4); ctx.quadraticCurveTo(-40, 2, -62, -14); ctx.closePath();
    ctx.fillStyle = gr; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = '#2a2622'; ctx.stroke();
    // 양 끝 날개
    ctx.beginPath(); ctx.moveTo(-62, -14); ctx.quadraticCurveTo(-74, -34, -50, -30); ctx.quadraticCurveTo(-36, -10, -30, -4); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(62, -14); ctx.quadraticCurveTo(74, -34, 50, -30); ctx.quadraticCurveTo(36, -10, 30, -4); ctx.closePath(); ctx.fill(); ctx.stroke();
    // 가운데 봉우리
    const g2 = ctx.createRadialGradient(-8, -22, 4, 0, -12, 34); g2.addColorStop(0, '#ffffff'); g2.addColorStop(1, '#9aa0a4');
    ctx.beginPath(); ctx.ellipse(0, -10, 30, 22, 0, Math.PI, 0); ctx.quadraticCurveTo(20, 4, 0, 4); ctx.quadraticCurveTo(-20, 4, -30, -10); ctx.closePath();
    ctx.fillStyle = g2; ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.beginPath(); ctx.ellipse(-12, -20, 7, 4, -0.4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  };

  // 비급서 두루마리 — scroll_<id> → scroll_<type> 그림, 없으면 절차적으로
  G.drawScroll = function (ctx, x, y, w, h, type, id, seal) {
    const im = G.img['scroll_' + id] || G.img['scroll_' + type];
    if (im) { const s = Math.min(w / im.width, h / im.height), iw = im.width * s, ih = im.height * s; ctx.drawImage(im, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih); return; }
    ctx.save();
    const rod = type === 'stolen' ? '#3a0f0b' : type === 'heritage' ? '#5a4114' : '#3b2a1a';
    const cloth = type === 'stolen' ? '#7a1a14' : type === 'heritage' ? '#8a6a24' : '#2f3e4f';
    const px = x + 26, pw = w - 52, ph = h - 24, py = y + 12;
    // 종이 + 그림자
    ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(px + 6, py + 8, pw, ph);
    const pg = ctx.createLinearGradient(0, py, 0, py + ph); pg.addColorStop(0, '#efe3c2'); pg.addColorStop(0.5, '#f6ecd2'); pg.addColorStop(1, '#e2d3ad');
    ctx.fillStyle = pg; ctx.fillRect(px, py, pw, ph);
    // 비단 테두리
    ctx.fillStyle = cloth; ctx.fillRect(px, py, 18, ph); ctx.fillRect(px + pw - 18, py, 18, ph);
    ctx.fillRect(px, py, pw, 8); ctx.fillRect(px, py + ph - 8, pw, 8);
    // 세로 글줄 (먹 흔적)
    const rnd = G.seeded((id || type).length * 31 + 7);
    ctx.fillStyle = 'rgba(22,17,13,0.55)';
    for (let i = 0; i < 6; i++) { const lx = px + pw - 46 - i * ((pw - 120) / 6); for (let j = 0; j < 4; j++) { const ly = py + 22 + j * ((ph - 44) / 4); ctx.fillRect(lx, ly, 6 + rnd() * 6, (ph - 44) / 4 - 8 - rnd() * 10); } }
    // 축
    for (const rx of [x + 4, x + w - 26]) {
      const rg = ctx.createLinearGradient(rx, 0, rx + 22, 0); rg.addColorStop(0, rod); rg.addColorStop(0.5, '#8a6a44'); rg.addColorStop(1, rod);
      ctx.fillStyle = rg; ctx.fillRect(rx, y, 22, h);
      ctx.fillStyle = '#1c140e'; ctx.fillRect(rx - 3, y - 6, 28, 12); ctx.fillRect(rx - 3, y + h - 6, 28, 12);
    }
    // 끈
    ctx.strokeStyle = type === 'stolen' ? '#b0281c' : '#a3241a'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x + 15, y + h * 0.5); ctx.quadraticCurveTo(x - 10, y + h * 0.7, x + 4, y + h + 10); ctx.stroke();
    G.seal(ctx, px + 60, py + ph - 40, 46, seal || (type === 'stolen' ? '奪' : type === 'heritage' ? '師' : '奇'), -0.08);
    ctx.restore();
  };

  // 붉은 낙관
  G.seal = function (ctx, x, y, s, txt, rot = -0.06, alpha = 1) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.globalAlpha *= alpha;
    ctx.fillStyle = 'rgba(168,32,24,0.93)';
    ctx.beginPath(); const rnd = G.seeded(txt.charCodeAt(0) * 13 + (s | 0));
    const h = s / 2, pts = [[-h, -h], [h, -h], [h, h], [-h, h]].map(([a, b]) => [a + (rnd() - 0.5) * s * 0.05, b + (rnd() - 0.5) * s * 0.05]);
    ctx.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) ctx.lineTo(p[0], p[1]); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#efe5cc'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (txt.length === 1) { ctx.font = `900 ${s * 0.64}px ${G.FONT_SERIF}`; ctx.fillText(txt, 0, s * 0.04); }
    else { ctx.font = `900 ${s * 0.37}px ${G.FONT_SERIF}`; ctx.fillText(txt[0], 0, -s * 0.2); ctx.fillText(txt[1], 0, s * 0.22); }
    ctx.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 26; i++) { ctx.fillStyle = `rgba(0,0,0,${rnd() * 0.5})`; ctx.fillRect((rnd() - 0.5) * s, (rnd() - 0.5) * s, rnd() * 3 + 1, rnd() * 3 + 1); }
    ctx.restore();
  };

  // 거친 붓 띠 (UI 막대 등) — 왼쪽(x)에서 오른쪽으로 길이 w, 높이 h
  G.brushBarPath = function (ctx, x, y, w, h, seed = 3) {
    if (w < 2) return false;
    const rnd = G.seeded(seed), top = [], bot = [], n = Math.max(4, (w / 40) | 0);
    for (let i = 0; i <= n; i++) {
      const px = x + (w * i) / n;
      top.push([px, y + (rnd() - 0.5) * h * 0.18]);
      bot.push([px, y + h + (rnd() - 0.5) * h * 0.22]);
    }
    ctx.beginPath(); ctx.moveTo(x + 2, y + h * 0.5);
    ctx.quadraticCurveTo(x - h * 0.15, y, top[0][0] + 4, top[0][1]);
    for (const p of top) ctx.lineTo(p[0], p[1]);
    ctx.quadraticCurveTo(x + w + h * 0.35, y + h * 0.45, bot[n][0] - 3, bot[n][1]);
    for (let i = n; i >= 0; i--) ctx.lineTo(bot[i][0], bot[i][1]);
    ctx.closePath();
    return true;
  };
})(window.G);
