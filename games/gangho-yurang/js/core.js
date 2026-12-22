'use strict';
// =====================================================================
//  강호유랑 — core: 상수 · 유틸 · 입력 · 사운드
// =====================================================================
window.G = window.G || {};
(function (G) {
  G.W = 1920; G.H = 1080;          // 논리 화면 크기
  G.SCREEN_GROUND = 905;            // 화면상 지면 높이 (줌 1 기준)
  G.WORLD_W = 2800;                 // 무대 가로 길이 (월드 단위)

  G.lerp = (a, b, t) => a + (b - a) * t;
  G.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  G.rand = (a, b) => a + Math.random() * (b - a);
  G.pick = (arr) => arr[(Math.random() * arr.length) | 0];
  G.D2R = Math.PI / 180;
  G.ease = {
    lin: (t) => t,
    out: (t) => 1 - Math.pow(1 - t, 3),
    in: (t) => t * t * t,
    io: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
    snap: (t) => 1 - Math.pow(1 - t, 6),
  };
  G.seeded = function (seed) {
    let s = (seed >>> 0) || 1;
    return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  };
  G.makeCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, w | 0); c.height = Math.max(1, h | 0); return c; };

  // 터치 기기 여부 (터치스크린 노트북은 제외: 주 포인터가 coarse 일 때만)
  G.isTouch = (navigator.maxTouchPoints > 0 && matchMedia('(pointer: coarse)').matches);
  G.touchUI = G.isTouch;
  G.softGL = /[?&]gl=1/.test(location.search); // 시험용: 그래픽 장치가 없어도 WebGL 을 켠다
  // 그래픽 장치 없이 CPU 로 흉내 내는 WebGL 은 느리다 → 간단한 그림으로 대신한다
  G.slowGL = (gl) => { if (G.softGL) return false; try { const e = gl.getExtension('WEBGL_debug_renderer_info'); return /swiftshader|llvmpipe|softpipe|basic render|software/i.test(String(gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER))); } catch (e) { return false; } };
  G.lv = 2; // 화면 품질 (2 전부 · 1 줄임 · 0 최소). 느린 기기에서는 main.js 가 스스로 낮춘다

  // ------------------------------------------------------------- 전체 화면
  //  안드로이드 · PC · 아이패드: 브라우저 전체 화면
  //  아이폰: 웹 페이지 전체 화면이 막혀 있어서 「홈 화면에 추가」로 앱처럼 실행해야 한다 (주소창 없이 꽉 참)
  G.fs = {
    standalone: !!(navigator.standalone || matchMedia('(display-mode: fullscreen)').matches || matchMedia('(display-mode: standalone)').matches),
    iPhone: /iPhone|iPod/.test(navigator.userAgent),
    inFrame: (() => { try { return window.top !== window.self; } catch (e) { return true; } })(),
    api() { const d = document.documentElement; return d.requestFullscreen ? 'std' : d.webkitRequestFullscreen ? 'webkit' : null; },
    on() { return !!(document.fullscreenElement || document.webkitFullscreenElement) || this.standalone; },
    // 버튼을 보여 줄지 (이미 앱처럼 실행 중이면 숨긴다)
    show() { return !this.standalone; },
    toggle() {
      const d = document.documentElement;
      if (document.fullscreenElement || document.webkitFullscreenElement) { (document.exitFullscreen || document.webkitExitFullscreen).call(document); return; }
      const kind = this.api();
      if (kind && !this.iPhone) {
        const p = kind === 'std' ? d.requestFullscreen({ navigationUI: 'hide' }) : d.webkitRequestFullscreen();
        Promise.resolve(p).then(() => { try { screen.orientation.lock('landscape').catch(() => {}); } catch (e) { /* 회전 고정 불가 */ } }).catch(() => this.guide());
        return;
      }
      this.guide();
    },
    // 아이폰 안내 (글씨가 또렷하도록 캔버스가 아니라 화면 위 상자로 띄운다)
    guide() {
      if (document.getElementById('fs-guide')) return;
      const box = document.createElement('div'); box.id = 'fs-guide';
      box.style.cssText = 'position:fixed;inset:0;z-index:50;display:flex;align-items:center;justify-content:center;background:rgba(10,8,6,.72);touch-action:auto;font-family:"Noto Serif KR",serif';
      const framed = this.inFrame;
      box.innerHTML = '<div style="width:min(92vw,560px);max-height:92vh;overflow:auto;box-sizing:border-box;padding:22px 24px 18px;background:#ece2cc;color:#16120e;border-radius:6px;box-shadow:0 20px 60px rgba(0,0,0,.6);font-size:16px;line-height:1.55">'
        + '<div style="font:400 40px/1 \'Nanum Brush Script\',cursive;margin-bottom:10px">전체 화면으로 하기</div>'
        + (framed
          ? '<p style="margin:0 0 10px">아이폰은 놀이터 화면 안에서는 전체 화면이 되지 않습니다.<br>먼저 <b>게임만 따로 열기</b>를 누르세요.</p>'
          : '')
        + '<ol style="margin:0 0 12px;padding-left:22px"><li>Safari 아래(또는 위)의 <b>공유 버튼</b> <span style="display:inline-block;border:2px solid #16120e;border-radius:4px;padding:0 5px;font-size:13px">⬆</span> 을 누릅니다.</li>'
        + '<li><b>홈 화면에 추가</b>를 누르고 <b>추가</b>를 누릅니다.</li>'
        + '<li>홈 화면에 생긴 <b>강호유랑</b> 아이콘으로 실행하면 주소창 없이 화면 전체를 씁니다.</li>'
        + '<li>휴대폰을 <b>가로</b>로 돌려서 하세요.</li></ol>'
        + '<div style="display:flex;gap:10px;flex-wrap:wrap">'
        + (framed ? '<button id="fs-open" style="flex:1;min-width:150px;padding:12px;font:700 17px \'Noto Serif KR\',serif;color:#ece2cc;background:#a5241b;border:0;border-radius:3px">게임만 따로 열기</button>' : '')
        + '<button id="fs-close" style="flex:1;min-width:120px;padding:12px;font:700 17px \'Noto Serif KR\',serif;color:#ece2cc;background:#16120e;border:0;border-radius:3px">닫기</button></div>'
        + '<p id="fs-msg" style="margin:10px 0 0;color:#a5241b;font-weight:700;min-height:1em"></p></div>';
      document.body.appendChild(box);
      const close = () => box.remove();
      box.querySelector('#fs-close').onclick = close;
      box.addEventListener('click', (e) => { if (e.target === box) close(); });
      const op = box.querySelector('#fs-open');
      if (op) op.onclick = () => {
        const w = window.open(location.href, '_blank');
        if (!w) box.querySelector('#fs-msg').textContent = '새 창이 막혔습니다. 주소창에 이 게임 주소를 직접 열어 주세요.';
        else close();
      };
    },
  };

  // ------------------------------------------------------------- 입력
  const held = new Set(), pressed = new Set();
  const PREVENT = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Slash', 'Quote', 'Tab', 'Comma', 'Period', 'Semicolon', 'Backspace']);
  addEventListener('keydown', (e) => {
    if (PREVENT.has(e.code)) e.preventDefault();
    G.audio.unlock();
    if (e.repeat) return;
    if (e.code === 'KeyM') { const muted = G.audio.toggleMute(); if (G.game) G.game.toast = { text: muted ? '소리 끔 (M)' : '소리 켬 (M)', t: 90 }; }
    pressed.add(e.code); held.add(e.code);
  });
  addEventListener('keyup', (e) => held.delete(e.code));
  addEventListener('blur', () => held.clear());

  G.input = {
    held, pressed,
    any(codes) { return codes.some((c) => pressed.has(c)); },
    endFrame() { pressed.clear(); },
  };
  G.MENU_KEYS = {
    up: ['KeyW', 'ArrowUp'], down: ['KeyS', 'ArrowDown'], left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'],
    ok: ['Enter', 'KeyZ', 'KeyJ', 'KeyF', 'Comma'], back: ['Escape', 'Backspace', 'KeyX'],
  };

  // 조작 배치 — PC 대전 격투 표준: 방향키 + 버튼 2개 (공격 · 초식)
  //  뒤로 누르기 = 막기 / 공격 + 초식 = 필살 / 아래 + 공격 = 강공격 / 앞 + 초식 = 둘째 초식
  G.KEYMAPS = {
    solo: { left: ['ArrowLeft'], right: ['ArrowRight'], up: ['ArrowUp'], down: ['ArrowDown'], a: ['KeyZ'], s: ['KeyX'], g: ['KeyC'] },
    p1:   { left: ['KeyA'], right: ['KeyD'], up: ['KeyW'], down: ['KeyS'], a: ['KeyF'], s: ['KeyG'], g: ['KeyH'] },
    p2:   { left: ['ArrowLeft'], right: ['ArrowRight'], up: ['ArrowUp'], down: ['ArrowDown'], a: ['Comma'], s: ['Period'], g: ['Slash'] },
  };
  G.EMPTY_PAD = { left: false, right: false, up: false, down: false, upP: false, guard: false, aP: false, sP: false, dashDir: 0, ultP: false };

  // 한 플레이어의 입력을 매 프레임 읽어 오는 객체
  G.Pad = class {
    constructor(mapKey, useTouch) { this.map = G.KEYMAPS[mapKey]; this.useTouch = !!useTouch; this.f = 0; this.tap = { left: -99, right: -99 }; }
    read() {
      this.f++;
      const m = this.map, h = (c) => c.some((k) => held.has(k)), p = (c) => c.some((k) => pressed.has(k));
      const o = { left: h(m.left), right: h(m.right), up: h(m.up), down: h(m.down), upP: p(m.up), guard: h(m.g), aP: p(m.a), sP: p(m.s), dashDir: 0, ultP: false };
      for (const d of ['left', 'right']) {
        if (p(m[d])) { if (this.f - this.tap[d] < 14) o.dashDir = d === 'left' ? -1 : 1; this.tap[d] = this.f; }
      }
      if (this.useTouch && G.touch) {
        const t = G.touch.state;
        o.left = o.left || t.left; o.right = o.right || t.right; o.up = o.up || t.up; o.down = o.down || t.down;
        o.upP = o.upP || t.upP; o.guard = o.guard || t.guard; o.aP = o.aP || t.aP; o.sP = o.sP || t.sP; o.ultP = o.ultP || t.ultP;
        if (t.dashP) o.dashDir = t.left ? -1 : t.right ? 1 : 2; // 2 = 바라보는 방향
      }
      return o;
    }
  };

  // ------------------------------------------------------------- 사운드 (WebAudio 합성)
  G.audio = {
    ctx: null, out: null, nb: null, vol: 0.8,
    unlock() {
      if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AC();
        const comp = this.ctx.createDynamicsCompressor();
        comp.threshold.value = -14; comp.ratio.value = 4;
        this.out = this.ctx.createGain(); this.out.gain.value = this.muted ? 0 : this.vol;
        this.out.connect(comp).connect(this.ctx.destination);
        this.sfxBus = this.ctx.createGain(); this.sfxBus.gain.value = this.sfxVol; this.sfxBus.connect(this.out);
        this.musBus = this.ctx.createGain(); this.musBus.gain.value = this.musVol;
        this.musLP = this.ctx.createBiquadFilter(); this.musLP.type = 'lowpass'; this.musLP.frequency.value = 20000; this.musBus.connect(this.musLP).connect(this.out);
        // 필살용 울림 (짧은 잔향)
        const rv = this.ctx.createConvolver(), rl = this.ctx.sampleRate * 2.2, ir = this.ctx.createBuffer(2, rl, this.ctx.sampleRate);
        for (let ch = 0; ch < 2; ch++) { const d2 = ir.getChannelData(ch); for (let i = 0; i < rl; i++) d2[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / rl, 3.2); }
        rv.buffer = ir; this.verb = this.ctx.createGain(); this.verb.gain.value = 0.55; this.verb.connect(rv).connect(this.sfxBus);
        const len = this.ctx.sampleRate * 2;
        this.nb = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const d = this.nb.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
        if (this.pendingMusic) { const k = this.pendingMusic; this.pendingMusic = null; this.startMusic(k); }
        this.loadSamples();
      } catch (e) { this.ctx = null; }
    },
    noise(t, dur, type, f0, f1, vol, q = 1) {
      const c = this.ctx, s = c.createBufferSource(); s.buffer = this.nb;
      const fl = c.createBiquadFilter(); fl.type = type; fl.Q.value = q;
      fl.frequency.setValueAtTime(f0, t); fl.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
      const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(0.012, dur * 0.2));
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      s.connect(fl).connect(g).connect(this.dest || this.sfxBus); s.start(t, Math.random()); s.stop(t + dur + 0.05);
      return g;
    },
    tone(t, dur, type, f0, f1, vol, attack = 0.004) {
      const c = this.ctx, o = c.createOscillator(); o.type = type;
      o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
      const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + attack);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(this.dest || this.sfxBus); o.start(t); o.stop(t + dur + 0.05);
      return g;
    },
    // ------------------------------------------------------------- 배경 음악 (절차적 · 오음계 가야금/고쟁 느낌 + 북)
    music: { kind: null, gain: null, timer: null, next: 0, step: 0, drone: null },
    muted: false, musVol: 0.8, sfxVol: 0.9,
    toggleMute() { this.setMute(!this.muted); return this.muted; },
    setMute(v) {
      this.muted = v;
      if (this.out) this.out.gain.setTargetAtTime(this.muted ? 0 : this.vol, this.ctx.currentTime, 0.05);
      this.saveSettings();
    },
    // 음악 · 효과음 크기 (0 ~ 1), 브라우저에 기억
    setVol(kind, v) {
      v = G.clamp(Math.round(v * 10) / 10, 0, 1);
      if (kind === 'mus') { this.musVol = v; if (this.musBus) this.musBus.gain.setTargetAtTime(this.ducked ? v * 0.35 : v, this.ctx.currentTime, 0.05); }
      else { this.sfxVol = v; if (this.sfxBus) this.sfxBus.gain.setTargetAtTime(v, this.ctx.currentTime, 0.05); }
      this.saveSettings();
    },
    // 멈춤 중: 음악을 작고 먹먹하게
    duck(v) {
      if (this.ducked === v) return; this.ducked = v;
      if (!this.musBus) return; const t = this.ctx.currentTime;
      this.musBus.gain.setTargetAtTime(v ? this.musVol * 0.35 : this.musVol, t, 0.12);
      this.musLP.frequency.setTargetAtTime(v ? 700 : 20000, t, 0.12);
    },
    saveSettings() { try { localStorage.setItem('gangho_sound', JSON.stringify({ m: this.musVol, s: this.sfxVol, mute: this.muted })); } catch (e) { /* 저장 불가 */ } },
    loadSettings() {
      try { const o = JSON.parse(localStorage.getItem('gangho_sound')); if (o) { this.musVol = o.m ?? this.musVol; this.sfxVol = o.s ?? this.sfxVol; this.muted = !!o.mute; } } catch (e) { /* 무시 */ }
    },
    startMusic(kind) {
      if (!this.ctx) { this.pendingMusic = kind; return; }
      if (this.music.kind === kind) return;
      this.stopMusic();
      if (this.pickBuf('bgm_' + kind)) { this.playMusicFile(kind); return; }
      const c = this.ctx, m = this.music;
      m.kind = kind; m.step = 0; m.next = c.currentTime + 0.15;
      m.gain = c.createGain(); m.gain.gain.value = 0.0001;
      const delay = c.createDelay(1); delay.delayTime.value = kind === 'fight' ? 0.27 : 0.42;
      const fb = c.createGain(); fb.gain.value = 0.32; const wet = c.createGain(); wet.gain.value = 0.35;
      m.gain.connect(this.musBus); m.gain.connect(delay); delay.connect(fb).connect(delay); delay.connect(wet).connect(this.musBus);
      m.gain.gain.linearRampToValueAtTime(kind === 'fight' ? 0.34 : 0.3, c.currentTime + 1.5);
      if (kind === 'title') { // 낮게 깔리는 울림
        const o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.value = 73.4; g.gain.value = 0.05;
        o.connect(g).connect(m.gain); o.start(); m.drone = o;
      }
      m.rnd = G.seeded(kind === 'fight' ? 77 : 33);
      m.timer = setInterval(() => this.scheduleMusic(), 50);
    },
    stopMusic() {
      const m = this.music; if (!this.ctx) return;
      if (m.timer) clearInterval(m.timer);
      if (m.gain) { const g = m.gain, t = this.ctx.currentTime; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0.0001, t, 0.25); setTimeout(() => g.disconnect(), 1600); }
      if (m.drone) { try { m.drone.stop(this.ctx.currentTime + 1.2); } catch (e) { /* 이미 멈춤 */ } }
      if (m.src) { try { m.src.stop(this.ctx.currentTime + 1.5); } catch (e) { /* 이미 멈춤 */ } m.src = null; }
      m.kind = null; m.timer = null; m.gain = null; m.drone = null;
    },
    scheduleMusic() {
      const c = this.ctx, m = this.music; if (!m.gain) return;
      const dt = 60 / (m.kind === 'fight' ? 116 : 64) / 2;
      while (m.next < c.currentTime + 0.3) { this.musicStep(m.step, m.next, dt); m.next += dt; m.step++; }
    },
    pluck(t, f, vol, dur) {
      const c = this.ctx, m = this.music;
      for (const [mul, v, type] of [[1, 1, 'triangle'], [2, 0.28, 'sine'], [3, 0.08, 'sine']]) {
        const o = c.createOscillator(), g = c.createGain(); o.type = type;
        o.frequency.setValueAtTime(f * mul * 1.012, t); o.frequency.exponentialRampToValueAtTime(f * mul, t + 0.06);
        g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol * v, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        o.connect(g).connect(m.gain); o.start(t); o.stop(t + dur + 0.05);
      }
    },
    drum(t, f, vol, dur) {
      const c = this.ctx, m = this.music, o = c.createOscillator(), g = c.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(f * 1.8, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.08);
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(m.gain); o.start(t); o.stop(t + dur + 0.05);
    },
    musicStep(i, t, dt) {
      const m = this.music, R = m.rnd;
      const D = 146.83, scale = [0, 3, 5, 7, 10, 12, 15, 17, 19, 22]; // D 단조 오음계 두 옥타브
      const note = (deg, oct = 0) => D * Math.pow(2, (scale[deg % scale.length] + 12 * oct) / 12);
      // 4마디마다 같은 동기를 되풀이해서 노래처럼 들리게
      const bar = Math.floor(i / 16) % 4, pos = i % 16;
      if (!m.phrase || pos === 0 && bar === 0) m.phrase = Array.from({ length: 16 }, () => (R() < (m.kind === 'fight' ? 0.55 : 0.32) ? (R() * 8) | 0 : -1));
      const deg = m.phrase[pos];
      if (m.kind === 'fight') {
        if (pos % 4 === 0) this.drum(t, 62, 0.55, 0.35);
        if (pos === 6 || pos === 14) this.drum(t, 110, 0.35, 0.2);
        if (pos % 2 === 1) this.drum(t, 900, 0.03, 0.04);
        if (pos % 8 === 0) this.pluck(t, note(bar === 3 ? 3 : 0, -1), 0.22, 1.2);
        if (deg >= 0) this.pluck(t, note(deg + (bar === 2 ? 1 : 0)), 0.16, 0.7);
        if (deg >= 0 && pos % 4 === 2 && R() < 0.3) this.pluck(t + dt / 2, note(deg + 2), 0.1, 0.5);
      } else {
        if (pos === 0) this.pluck(t, note(0, -1), 0.2, 3);
        if (deg >= 0 && pos % 2 === 0) this.pluck(t, note(deg), 0.14, 2.2);
        if (pos === 8 && bar % 2 === 1) this.drum(t, 55, 0.25, 0.9);
      }
    },
    // ------------------------------------------------------------- 음원 파일 (assets/sound, 없으면 합성음으로 대체)
    // 게임 안 소리 이름 -> 파일 이름
    SFX: {
      swingL: 'sfx_swing_light', swingH: 'sfx_swing_heavy', spin: 'sfx_swing_spin', hitL: 'sfx_hit_light', hitH: 'sfx_hit_heavy', hitP: 'sfx_hit_punch',
      block: 'sfx_block', parry: 'sfx_parry', jump: 'sfx_jump', land: 'sfx_land', dash: 'sfx_dash', vanish: 'sfx_vanish', throw: 'sfx_throw',
      poison: 'sfx_poison', petal: 'sfx_petal', wind: 'sfx_wind', knock: 'sfx_knockdown', ko: 'sfx_ko', ult: 'sfx_ult_start', ultHit: 'sfx_ult_impact',
      gong: 'sfx_round_gong', select: 'sfx_ui_select', move: 'sfx_ui_move', deny: 'sfx_ui_deny',
    },
    FALLBACK: { hitP: 'hitL', throw: 'swingL', poison: 'wind' },
    bufs: {},
    loadSamples() {
      const files = G.SOUND_FILES || [];
      for (const f of files) {
        const base = f.replace(/\.[a-z0-9]+$/i, ''), key = base.replace(/_\d+$/, '');
        fetch('assets/sound/' + encodeURIComponent(f)).then((r) => (r.ok ? r.arrayBuffer() : null))
          .then((ab) => ab && this.ctx.decodeAudioData(ab))
          .then((b) => {
            if (!b) return;
            (this.bufs[key] = this.bufs[key] || []).push(b);
            // 음악 파일이 늦게 도착하면 지금 틀던 합성 음악을 바꿈
            if (key.startsWith('bgm_') && this.music.kind === key.slice(4) && !this.music.src) { const k = this.music.kind; this.music.kind = null; this.startMusic(k); }
          }).catch(() => {});
      }
    },
    pickBuf(name) { const a = this.bufs[name]; return a && a.length ? a[(Math.random() * a.length) | 0] : null; },
    playMusicFile(kind) {
      const c = this.ctx, m = this.music, b = this.pickBuf('bgm_' + kind);
      m.kind = kind; m.gain = c.createGain(); m.gain.gain.value = 0.0001; m.gain.connect(this.musBus);
      m.gain.gain.linearRampToValueAtTime(kind === 'title' ? 0.55 : 0.45, c.currentTime + 1.2);
      const s = c.createBufferSource(); s.buffer = b; s.loop = true; s.connect(m.gain); s.start(); m.src = s;
    },
    // 소리 파일 하나를 속도·크기를 바꿔 재생 (필살 효과음 겹치기용)
    sample(name, rate, vol, when = 0, dest) {
      const b = this.pickBuf(name); if (!b) return;
      const c = this.ctx, s = c.createBufferSource(), g = c.createGain();
      s.buffer = b; s.playbackRate.value = rate; g.gain.value = vol;
      s.connect(g).connect(dest || this.sfxBus); s.start(c.currentTime + when);
    },
    // 묵직한 북 (타고): 낮은 음이 빠르게 떨어지며 길게 울림
    taiko(t, f, vol, dur) {
      this.tone(t, dur, 'sine', f * 2.2, f, vol, 0.002);
      this.tone(t, dur * 0.6, 'triangle', f * 3.1, f * 1.4, vol * 0.35, 0.002);
      this.noise(t, 0.09, 'lowpass', 2400, 300, vol * 0.5);
    },
    // 칼이 우는 쇳소리 (비정수배 배음)
    blade(t, base, vol, dur) {
      for (const [m, v] of [[1, 1], [1.53, 0.7], [2.27, 0.5], [3.11, 0.32], [4.08, 0.2]]) this.tone(t, dur * (1.1 - m * 0.12), 'sine', base * m * 1.004, base * m, vol * v, 0.002);
    },
    // 필살 발동: 북 두 번 + 빨려드는 바람 + 칼 울림 + 잔향
    ultStart() {
      const t = this.ctx.currentTime;
      this.dest = this.sfxBus;
      this.taiko(t, 46, 1.0, 1.4); this.taiko(t + 0.16, 58, 0.75, 1.0);
      this.noise(t, 0.55, 'bandpass', 180, 2600, 0.42, 1.4);              // 빨려드는 바람
      this.dest = this.verb;
      this.blade(t + 0.05, 830, 0.11, 2.2); this.taiko(t, 46, 0.6, 1.6);
      this.tone(t + 0.1, 2.4, 'sawtooth', 98, 92, 0.05, 0.25);            // 낮게 깔리는 기운
      this.dest = null;
      this.sample('sfx_wind', 0.75, 0.9); this.sample('sfx_swing_heavy', 0.62, 0.9, 0.42);
    },
    // 필살 적중: 땅이 갈라지는 굉음 + 쇳소리 + 긴 꼬리
    ultImpact() {
      const t = this.ctx.currentTime;
      this.dest = this.sfxBus;
      this.tone(t, 1.6, 'sine', 70, 24, 1.0, 0.002);                     // 서브 베이스
      this.noise(t, 0.12, 'highpass', 2500, 9000, 0.55);                  // 베이는 날
      this.noise(t, 1.3, 'lowpass', 5200, 70, 0.95, 0.7);                 // 굉음
      this.taiko(t + 0.02, 40, 0.95, 1.5);
      this.dest = this.verb;
      this.blade(t, 1240, 0.09, 1.8); this.noise(t, 1.0, 'lowpass', 3000, 120, 0.5);
      this.dest = null;
      this.sample('sfx_swing_heavy', 0.55, 1.0); this.sample('sfx_land', 0.5, 1.0, 0.03);
    },
    coin() {
      if (!this.ctx || this.MUTED_SFX.has('coin')) return; const t = this.ctx.currentTime;
      for (const [i, f] of [[0, 2093], [1, 2637], [2, 3136]]) { this.tone(t + i * 0.07, 0.5, 'sine', f, f, 0.07, 0.002); this.tone(t + i * 0.07, 0.3, 'sine', f * 2.76, f * 2.76, 0.02, 0.002); }
      this.noise(t, 0.05, 'highpass', 5000, 9000, 0.08);
    },
    // 타격음 겹치기: 칼끝 쇳소리 + 베는 소리 (+ 묵직한 쿵), 높낮이를 매번 조금씩 바꾼다
    hitLayer(k) {
      const t = this.ctx.currentTime, r = 0.9 + Math.random() * 0.2;
      this.dest = this.sfxBus;
      if (k === 'hitP') { this.tone(t, 0.16, 'sine', 150 * r, 55, 0.45, 0.002); this.noise(t, 0.08, 'lowpass', 1800, 300, 0.3); }
      else {
        this.noise(t, 0.05, 'highpass', 4200 * r, 9000, k === 'hitH' ? 0.24 : 0.16);
        this.blade(t, (k === 'hitH' ? 640 : 980) * r, k === 'hitH' ? 0.035 : 0.022, k === 'hitH' ? 0.45 : 0.25);
        if (k === 'hitH') this.tone(t, 0.22, 'sine', 120 * r, 42, 0.5, 0.002);
      }
      this.dest = null;
    },
    // 띠링 같은 방울·전자음(메뉴 고르기·옮기기·꽃잎·은자·안 됨·징)은 게임 전체에서 내지 않는다
    MUTED_SFX: new Set(['select', 'move', 'petal', 'coin', 'deny', 'gong']),
    play(k) {
      if (!this.ctx || this.MUTED_SFX.has(k)) return;
      if (k === 'ult' && !this.pickBuf('sfx_ult_start')) { this.ultStart(); return; }
      if (k === 'ultHit' && !this.pickBuf('sfx_ult_impact')) { this.ultImpact(); return; }
      if (k === 'coin') { this.coin(); return; }
      const file = this.SFX[k], b = file && this.pickBuf(file);
      if (b) {
        const c = this.ctx, s = c.createBufferSource(), g = c.createGain();
        const isHit = k === 'hitL' || k === 'hitH' || k === 'hitP';
        s.buffer = b; s.playbackRate.value = isHit ? 0.86 + Math.random() * 0.26 : 0.94 + Math.random() * 0.12; g.gain.value = k.startsWith('hit') || k === 'ultHit' || k === 'ko' ? 1 : 0.8;
        s.connect(g).connect(this.sfxBus); s.start(); if (isHit) this.hitLayer(k); return;
      }
      if (k === 'hitL' || k === 'hitH' || k === 'hitP') this.hitLayer(k);
      if (this.FALLBACK[k]) k = this.FALLBACK[k];
      const t = this.ctx.currentTime;
      switch (k) {
        case 'swingL': this.noise(t, 0.12, 'bandpass', 1300, 4200, 0.22, 1.6); break;
        case 'swingH': this.noise(t, 0.26, 'bandpass', 500, 2600, 0.34, 1.3); this.tone(t, 0.2, 'sine', 140, 70, 0.08); break;
        case 'spin': this.noise(t, 0.32, 'bandpass', 900, 3800, 0.26, 2); this.noise(t + 0.1, 0.22, 'bandpass', 1200, 4200, 0.2, 2); break;
        case 'hitL': this.noise(t, 0.05, 'highpass', 3000, 6000, 0.25); this.noise(t, 0.12, 'lowpass', 3200, 400, 0.5); this.tone(t, 0.12, 'sine', 190, 70, 0.4); break;
        case 'hitH': this.noise(t, 0.07, 'highpass', 2500, 6000, 0.3); this.noise(t, 0.3, 'lowpass', 3500, 160, 0.75); this.tone(t, 0.3, 'sine', 130, 38, 0.75); break;
        case 'block':
          for (const [f, v] of [[1180, 0.08], [1770, 0.06], [2480, 0.05], [3130, 0.03]]) this.tone(t, 0.35, 'sine', f, f * 0.985, v, 0.002);
          this.noise(t, 0.06, 'highpass', 3500, 7000, 0.22); break;
        case 'parry':
          for (const [f, v] of [[1568, 0.1], [2349, 0.07], [3136, 0.05]]) this.tone(t, 0.7, 'sine', f, f, v, 0.002);
          this.noise(t, 0.08, 'highpass', 4000, 8000, 0.25); break;
        case 'jump': this.noise(t, 0.1, 'bandpass', 500, 1500, 0.09); break;
        case 'land': this.noise(t, 0.09, 'lowpass', 700, 150, 0.16); break;
        case 'dash': this.noise(t, 0.18, 'bandpass', 700, 3000, 0.22, 1.2); break;
        case 'vanish': this.noise(t, 0.2, 'highpass', 2000, 7000, 0.18); this.tone(t, 0.25, 'sine', 2093, 1568, 0.05); break;
        case 'petal': [1568, 2093, 2637, 3136].forEach((f, i) => this.tone(t + i * 0.05, 0.6, 'sine', f, f, 0.045)); break;
        case 'wind': this.noise(t, 0.7, 'bandpass', 250, 1100, 0.28, 0.8); break;
        case 'knock': this.noise(t, 0.18, 'lowpass', 900, 120, 0.4); this.tone(t, 0.2, 'sine', 90, 45, 0.4); break;
        case 'ult': this.tone(t, 0.9, 'sine', 72, 36, 0.9, 0.003); this.noise(t, 0.5, 'lowpass', 1800, 80, 0.6);
          this.tone(t + 0.12, 2.2, 'sine', 196, 192, 0.25); this.tone(t + 0.12, 2.2, 'sine', 294, 289, 0.12); break;
        case 'ultHit': this.noise(t, 0.6, 'lowpass', 4000, 90, 0.9); this.tone(t, 0.8, 'sine', 80, 30, 0.9); this.noise(t, 0.12, 'highpass', 3000, 8000, 0.4); break;
        case 'ko': this.tone(t, 1.3, 'sine', 85, 28, 0.9); this.noise(t, 0.9, 'lowpass', 1600, 80, 0.6); break;
        case 'gong': this.tone(t, 2.8, 'sine', 196, 191, 0.32, 0.01); this.tone(t, 2.8, 'sine', 293, 288, 0.15, 0.01); this.tone(t, 1.6, 'triangle', 392, 386, 0.05, 0.01); break;
        case 'select': this.tone(t, 0.22, 'triangle', 660, 440, 0.13); this.tone(t, 0.3, 'sine', 990, 980, 0.05); break;
        case 'move': this.tone(t, 0.07, 'triangle', 880, 760, 0.07); break;
        case 'deny': this.tone(t, 0.18, 'square', 180, 140, 0.05); break;
      }
    },
  };
  G.audio.loadSettings();
})(window.G);
