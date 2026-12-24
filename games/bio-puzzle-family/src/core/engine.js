/* 바이오 퍼즐 패밀리 — 공통 엔진: 캔버스, 스케일, 입력, 씬 관리, 루프 */
(function () {
  'use strict';
  const W = 1280, H = 720;
  const BPF = window.BPF = window.BPF || {};
  BPF.W = W; BPF.H = H;
  BPF.FONT = '"Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR",sans-serif';       // 설명 글
  BPF.FONT_D = '"BPFJua","Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR",sans-serif'; // 제목·버튼·숫자(주아체)
  if (document.fonts && document.fonts.load) document.fonts.load('24px BPFJua', '가').catch(() => { });
  BPF.dt = 1 / 60;
  BPF.time = 0;

  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  BPF.canvas = canvas; BPF.ctx = ctx;
  let scale = 1, dpr = 1;

  // 모바일(터치) 기기 판단 — 주소에 ?touch=1 을 붙이면 PC에서도 터치 버튼을 볼 수 있다
  BPF.isTouch = /[?&]touch=1/.test(location.search) || (window.matchMedia && matchMedia('(pointer: coarse)').matches) || ('ontouchstart' in window && navigator.maxTouchPoints > 0);
  function resize() {
    // 휴대폰에서 이름을 입력할 때 키보드가 올라오면 화면이 작아지므로, 그동안은 크기를 바꾸지 않는다
    const ae = document.activeElement;
    if (BPF.isTouch && ae && ae.id === 'nameInput' && canvas.width > 10) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const vv = window.visualViewport;
    const vw = vv ? vv.width : window.innerWidth, vh = vv ? vv.height : window.innerHeight;
    // 세로로 들고 있으면 '가로로 돌려 주세요' 안내
    const rot = document.getElementById('rotateHint');
    if (rot) rot.style.display = (BPF.isTouch && vh > vw * 1.05) ? 'flex' : 'none';
    scale = Math.min(vw / W, vh / H);
    const cw = Math.floor(W * scale), ch = Math.floor(H * scale);
    canvas.style.width = cw + 'px'; canvas.style.height = ch + 'px';
    canvas.width = Math.floor(cw * dpr); canvas.height = Math.floor(ch * dpr);
    BPF.viewScale = scale;
    if (BPF.ui && BPF.ui.layoutInput) BPF.ui.layoutInput();
  }
  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', () => setTimeout(resize, 200));
  if (window.visualViewport) window.visualViewport.addEventListener('resize', resize);
  resize();

  /* ---------- 입력 ---------- */
  const Input = BPF.Input = {
    down: {}, pressed: {}, mx: -1, my: -1, mdown: false,
    clicked: false, cx: 0, cy: 0,          // 클릭(눌렀다 뗀 위치)
    pressedMouse: false, px: 0, py: 0,     // 누른 순간
    released: false, rx: 0, ry: 0,
    wheel: 0, consumed: false, lastDevice: 'mouse',
    key(k) { return !!this.pressed[k]; },
    held(k) { return !!this.down[k]; },
    any(...ks) { return ks.some(k => this.pressed[k]); },
    anyHeld(...ks) { return ks.some(k => this.down[k]); },
    confirm() { return this.any('Space', 'KeyZ', 'Enter', 'NumpadEnter'); },
    consume() { this.clicked = false; this.pressedMouse = false; this.consumed = true; },
    // 화면 터치 버튼(가상 키): 매 프레임 그릴 때 등록 → 손가락으로 누르면 해당 키가 눌린 것으로 처리
    vkeys: [], vkeysLast: [], vptr: {},
    endFrame() {
      this.vkeysLast = this.vkeys; this.vkeys = [];
      this.pressed = {}; this.clicked = false; this.pressedMouse = false; this.released = false;
      this.wheel = 0; this.consumed = false;
      if (this.touchUp && !this.mdown) { this.touchUp = false; this.mx = -1; this.my = -1; }
    }
  };
  function toLogical(e) {
    const r = canvas.getBoundingClientRect();
    return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H];
  }
  const BLOCK = ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Backspace', 'Tab'];
  window.addEventListener('keydown', e => {
    if (document.activeElement && document.activeElement.tagName === 'INPUT') {
      if (e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Escape') Input.pressed[e.code] = true;
      return;
    }
    if (BLOCK.includes(e.code)) e.preventDefault();
    if (!Input.down[e.code]) Input.pressed[e.code] = true;
    Input.down[e.code] = true; Input.lastDevice = 'key';
    BPF.audio && BPF.audio.unlock();
  });
  window.addEventListener('keyup', e => { Input.down[e.code] = false; });
  window.addEventListener('blur', () => { Input.down = {}; Input.mdown = false; });
  canvas.addEventListener('pointermove', e => { [Input.mx, Input.my] = toLogical(e); Input.lastDevice = 'mouse'; });
  canvas.addEventListener('pointerdown', e => {
    canvas.focus();
    BPF.audio && BPF.audio.unlock();
    if (e.pointerType === 'touch') BPF.isTouch = true;
    // 가상 키를 눌렀으면 키보드처럼 처리하고 클릭으로는 쓰지 않는다 (여러 손가락 동시 가능)
    { const [lx, ly] = toLogical(e); const vk = Input.vkeysLast.find(k => lx >= k.x && lx <= k.x + k.w && ly >= k.y && ly <= k.y + k.h);
      if (vk) { Input.vptr[e.pointerId] = vk.code; if (!Input.down[vk.code]) Input.pressed[vk.code] = true; Input.down[vk.code] = true; Input.lastDevice = 'key'; e.preventDefault(); return; } }
    [Input.mx, Input.my] = toLogical(e);
    Input.mdown = true; Input.pressedMouse = true; Input.px = Input.mx; Input.py = Input.my;
    Input.lastDevice = 'mouse';
    try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
    BPF.audio && BPF.audio.unlock();
  });
  const vRelease = e => { const c = Input.vptr[e.pointerId]; if (c) { delete Input.vptr[e.pointerId]; if (!Object.values(Input.vptr).includes(c)) Input.down[c] = false; return true; } return false; };
  canvas.addEventListener('pointercancel', e => { vRelease(e); Input.mdown = false; });
  canvas.addEventListener('pointerup', e => {
    if (vRelease(e)) return;
    [Input.mx, Input.my] = toLogical(e);
    Input.mdown = false; Input.released = true; Input.rx = Input.mx; Input.ry = Input.my;
    Input.clicked = true; Input.cx = Input.mx; Input.cy = Input.my;
    if (e.pointerType === 'touch') Input.touchUp = true; // 손을 떼면 버튼이 눌린 채(강조)로 남지 않게
  });
  canvas.addEventListener('pointerleave', () => { if (!Input.mdown) { Input.mx = -1; Input.my = -1; } });
  // 첫 터치·키 입력 때 소리 잠금 해제(브라우저 자동 재생 정책)
  ['pointerdown', 'keydown', 'touchend'].forEach(t => window.addEventListener(t, () => { if (BPF.audio) BPF.audio.unlock(); }, true));
  // 모바일: 길게 눌러 생기는 메뉴·확대·스크롤 막기
  ['touchstart', 'touchmove'].forEach(t => canvas.addEventListener(t, e => e.preventDefault(), { passive: false }));
  document.addEventListener('gesturestart', e => e.preventDefault());
  canvas.addEventListener('wheel', e => { Input.wheel += Math.sign(e.deltaY); e.preventDefault(); }, { passive: false });
  canvas.addEventListener('contextmenu', e => e.preventDefault());

  /* ---------- 유틸 ---------- */
  BPF.rand = (a, b) => a + Math.random() * (b - a);
  BPF.randi = (a, b) => Math.floor(a + Math.random() * (b - a + 1));
  BPF.pick = arr => arr[Math.floor(Math.random() * arr.length)];
  BPF.shuffle = arr => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  BPF.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  BPF.lerp = (a, b, t) => a + (b - a) * t;
  BPF.inRect = (x, y, r) => x >= r.x && y >= r.y && x <= r.x + r.w && y <= r.y + r.h;
  BPF.ease = t => 1 - Math.pow(1 - t, 3);
  BPF.back = t => { const c = 1.70158; const u = t - 1; return 1 + (c + 1) * u * u * u + c * u * u; }; // 살짝 튀어나왔다 들어가는 움직임
  BPF.uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

  /* ---------- 씬 관리 ---------- */
  BPF.scenes = {};
  BPF.scene = null; BPF.sceneName = '';
  let fade = 0, fadeDir = 0, pending = null, irisX = 640, irisY = 360;
  BPF.go = function (name, params) {
    if (!BPF.scenes[name]) { console.error('scene 없음', name); return; }
    if (BPF.audio && BPF.audio.prepare) {
      const modes = { title:'main', playerSelect:'main', gamecenter:'main', village:'town', lab:'town', shop:'town', farm:'farm', adopt:'farm', album:'farm', codex:'codex', festival:'ending' };
      const mode = name === 'play' ? 'game:' + (params && params.id || '') : modes[name];
      if (mode) BPF.audio.prepare(mode);
    }
    pending = { name, params: params || {} };
    if (fadeDir !== 1) { irisX = Input.mx > 0 ? Input.mx : 640; irisY = Input.my > 0 ? Input.my : 360; if (BPF.audio && BPF.sceneName) BPF.audio.sfx('whoosh'); }
    fadeDir = 1;
    if (BPF.save && BPF.save.data && BPF.save.data.settings.reduceMotion) fade = 1;
  };
  // 다음에 쓸 그림을 미리 받아 둔다(화면이 뜬 뒤 그림이 하나씩 튀어나오지 않게)
  const GAME_ART = { g01: /^blk_|^thumb_g01/, g02: /^fm_|^jar_/, g03: /^dg_/, g04: /^gm_|^npc_/, g05: /^rc_/, g06: /^(fu_field|im_vaccine|rc_|gm_crop|fm_prod|cl_env_lake|dg_tool_pcr|jar_)/, g07: /^fu_/, g08: /^im_|^antibody/, g09: /^cl_env|^dish_|^sprout|^recycle|^thumb_g09/, g10: /^et_/ };
  function warm(name, params) {
    if (!BPF.assets || !BPF.assets.warm) return;
    const re = name === 'play' ? GAME_ART[params.id] : name === 'village' ? /^(bld_|npc_|tree|bush|flowers|fence|sign|deco_|hay|rock|bench|bg_ground)/ : name === 'farm' ? /^(room_|res_|pet_)/ : name === 'gamecenter' ? /^(thumb_|jar_kimchi|syringe|card_corn_gmo|dna_tile|fu_field_agri|alchemy_pot|antibody|scales)/ : null;
    if (re) BPF.assets.warm(re);
    if (BPF.save && BPF.save.data && BPF.save.data.selectedPlayerId) BPF.assets.warm(new RegExp('_' + BPF.save.data.selectedPlayerId + '(_|$)'));
  }
  function switchNow() {
    const { name, params } = pending; pending = null;
    if (BPF.scene && BPF.scene.exit) { try { BPF.scene.exit(); } catch (e) { console.error(e); } }
    if (BPF.ui) { BPF.ui.hideInput(); BPF.ui.modal = null; }
    BPF.scene = BPF.scenes[name]; BPF.sceneName = name;
    BPF.scene.t = 0;
    try { BPF.scene.enter && BPF.scene.enter(params); } catch (e) { console.error(e); BPF.toast('화면 오류: ' + e.message); }
    irisX = 640; irisY = 360; warm(name, params);
    fadeDir = pending ? 1 : -1; // enter 안에서 다른 화면으로 넘긴 경우 바로 이어서 전환
  }

  /* ---------- 토스트 ---------- */
  const toasts = [];
  BPF.toast = function (msg, color) {
    if (BPF.silent) return;
    const same = toasts.find(t => t.msg === msg); if (same) { same.t = Math.min(same.t, 0.3); return; } // 같은 알림은 쌓지 않는다
    toasts.push({ msg, t: 0, color: color || '#3a2a6b', life: Math.min(4.2, 2 + String(msg).length * 0.035) });
    while (toasts.length > 3) toasts.shift();
  };
  function drawToasts(dt) {
    for (let i = toasts.length - 1; i >= 0; i--) { toasts[i].t += dt; if (toasts[i].t > toasts[i].life) toasts.splice(i, 1); }
    let y = 78;
    const cx = BPF.sceneName === 'play' ? 506 : W / 2, maxW = BPF.sceneName === 'play' ? 900 : 1080;
    toasts.forEach(t => {
      const a = Math.min(1, (t.life - t.t) * 4, t.t * 8), k = BPF.back(Math.min(1, t.t * 4));
      const tw = Math.min(maxW, BPF.ui.measure(t.msg, 20) + 48);
      const lines = BPF.ui.measure(t.msg, 20) + 48 > maxW ? 2 : 1, h = lines === 2 ? 66 : 42;
      ctx.save(); ctx.globalAlpha = Math.max(0, a); ctx.translate(cx, y + h / 2); ctx.scale(0.85 + k * 0.15, 0.85 + k * 0.15);
      BPF.ui.round(ctx, -tw / 2, -h / 2 + 4, tw, h, 21, 'rgba(20,10,50,.28)');
      BPF.ui.round(ctx, -tw / 2, -h / 2, tw, h, 21, t.color, '#fff', 3);
      if (lines === 1) BPF.ui.text(ctx, t.msg, 0, 1, { size: 20, color: '#fff' });
      else BPF.ui.wrap(ctx, t.msg, 0, -h / 2 + 9, tw - 40, { size: 19, lh: 25, align: 'center', color: '#fff', display: true });
      ctx.restore(); y += h + 8;
    });
  }

  /* ---------- 루프 ---------- */
  let last = performance.now();
  BPF.errorCount = 0;
  function frame(now) {
    let dt = Math.min(0.05, (now - last) / 1000); last = now;
    BPF.time += dt; BPF.dt = dt;
    ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    canvas.style.cursor = 'default';
    try {
      if (BPF.scene) {
        BPF.scene.t = (BPF.scene.t || 0) + dt;
        if (!pending) BPF.scene.update && BPF.scene.update(dt);
        BPF.scene.draw && BPF.scene.draw(ctx);
      }
    } catch (e) {
      BPF.errorCount++;
      console.error(e);
      if (BPF.errorCount < 5) BPF.toast('오류가 발생했어요: ' + e.message, '#b03040');
    }
    // 화면 전환: 누른 곳으로 동그랗게 닫혔다가 가운데에서 열린다
    if (fadeDir !== 0) {
      fade += dt * 4 * fadeDir;
      if (fadeDir > 0 && fade >= 1) { fade = 1; if (pending) switchNow(); }
      if (fadeDir < 0 && fade <= 0) { fade = 0; fadeDir = 0; }
    }
    if (fade > 0) {
      if (BPF.save && BPF.save.data && BPF.save.data.settings.reduceMotion) { ctx.fillStyle = `rgba(43,31,92,${fade})`; ctx.fillRect(0, 0, W, H); }
      else {
        const r = Math.pow(1 - fade, 1.4) * 1300;
        ctx.save(); ctx.fillStyle = '#4a3a9b'; ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.arc(irisX, irisY, r, 0, Math.PI * 2, true); ctx.fill();
        if (r > 2) { ctx.lineWidth = 14; ctx.strokeStyle = '#ffd84d'; ctx.beginPath(); ctx.arc(irisX, irisY, r, 0, Math.PI * 2); ctx.stroke(); }
        ctx.restore();
      }
    }
    drawToasts(dt);
    Input.endFrame();
    requestAnimationFrame(frame);
  }
  // 다른 창으로 가면 플레이 중인 게임을 자동으로 일시정지
  document.addEventListener('visibilitychange', () => { if (document.hidden && BPF.scene && BPF.scene.autoPause) BPF.scene.autoPause(); });
  BPF.start = function (first) { BPF.go(first); fade = 1; requestAnimationFrame(frame); };
})();
