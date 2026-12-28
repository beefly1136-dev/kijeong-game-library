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

  // ------------------------------------------------------------- 사운드 (WebAudio)
  // 소리 = [묶음 속 이름, 크기, 높낮이, 늦추기]. 효과음은 모두 직접 만든 것이다 (방울 · 전자음 없음)
  const MUS = { title: 0.58, fight: 0.5 };
  // 무기별 바탕: L 약 · H 강 (맞는 소리) / sL · sH · sp (휘두르는 소리) / bare 맨손
  const KIT = {
    sword: { L: [['cut', 1, 1]], H: [['cutH', 1, 1]], sL: ['swL', 1.25, 1], sH: ['swH', 1.2, 1.06] },
    saber: { L: [['cut', 1, 0.86], ['fist', 0.4, 0.85]], H: [['cutH', 1, 0.88], ['fistH', 0.35, 0.85]], sL: ['swH', 0.95, 1.12], sH: ['swH', 1.4, 0.82], sp: ['spin', 1.2, 0.84] },
    fist: { L: [['fist', 1, 1]], H: [['fistH', 1, 1]], sL: ['swP', 1.25, 1], sH: ['swPH', 1.25, 1], sp: ['swPH', 1, 1.1], bare: true },
    dagger: { L: [['cut', 0.9, 1.12], ['stab', 0.45, 1]], H: [['cutH', 1, 1.08], ['stab', 0.4, 0.9]], sL: ['swL', 1.2, 1.16], sH: ['swH', 1.15, 1.2] },
    fan: { L: [['fan', 1, 1]], H: [['fan', 1, 0.86], ['fistH', 0.75, 1.08]], sL: ['swF', 1.25, 1], sH: ['swF', 1.5, 0.8], sp: ['swF', 1.4, 0.9] },
    claw: { L: [['claw', 0.8, 1.1]], H: [['claw', 1.05, 0.9], ['cutH', 0.5, 0.95]], sL: ['swL', 1.25, 1.08], sH: ['swH', 1.25, 1.1] },
    dark: { L: [['cut', 0.95, 0.9], ['fist', 0.3, 0.8]], H: [['cutH', 0.95, 0.9], ['burst', 0.4, 0.8]], sL: ['swL', 1.25, 0.9], sH: ['swH', 1.3, 0.9] },
  };
  KIT.peng = KIT.paeng = KIT.hyeoldo = KIT.heukdo = KIT.nokrim = KIT.saber; KIT.shaolin = KIT.sorim = KIT.fist; KIT.tang = KIT.dang = KIT.salsu = KIT.dagger;
  KIT.ice = { L: [['cut', 0.8, 1.06], ['iceHit', 0.55, 1.1]], H: [['cutH', 0.85, 1], ['iceHit', 0.9, 0.95]], sL: ['swL', 1.2, 1.1], sH: ['swH', 1.15, 1.12] }; KIT.binggung = KIT.ice;
  KIT.jegal = KIT.fan; KIT.gwisu = KIT.claw; KIT.heukmak = KIT.rujoo = KIT.dark;
  const BASE_U = { hwasan: 'hwasan', jongnam: 'jongnam', peng: 'paeng', shaolin: 'sorim', tang: 'dang' };
  // 초식이 스스로 정한 맞는 소리 (판정의 hs)
  const HIT_AS = {
    ice: [['iceHit', 1.05, 0.95], ['fistH', 0.5, 1]],
    burst: [['burst', 1, 1], ['fistH', 0.4, 0.95]], stab: [['stab', 1, 1]], fan: [['fan', 1, 1], ['swF', 0.6, 1.1]], trap: [['burst', 0.9, 0.85], ['gbreak', 0.35, 0.8]],
    flame: [['burst', 0.9, 0.92], ['flame', 0.7, 1.15]], needle: [['stab', 1.1, 0.9], ['cutH', 0.55, 1.15]], roar: [['burst', 1, 0.8], ['fistH', 0.6, 0.85]],
  };
  const SFX = {
    hitL: [['cut', 1, 1]], hitH: [['cutH', 1, 1]], hitP: [['fist', 1, 1]], parry: [['parry', 1, 1]], push: [['push', 1, 1]], reflect: [['reflect', 1, 1], ['swF', 0.6, 1]],
    guardBreak: [['gbreak', 1.1, 1], ['fin', 0.6, 1.1]], knock: [['knock', 1, 1]], knockKO: [['knock', 1.3, 0.86], ['fin', 0.4, 1]], step: [['step', 1, 1]],
    swingL: [['swL', 1.1, 1]], swingH: [['swH', 1.1, 1]], spin: [['spin', 1, 1]], wind: [['qi', 0.6, 0.8]], roar: [['u_paeng', 0.6, 1.16]], bdash: [['dash', 0.8, 0.9]], roll: [['dash', 0.7, 0.82], ['land', 0.6, 0.9, 0.06]],
    ult: [['ult', 1.3, 1]], ultHit: [['ultHit', 1, 1]], koCut: [['cutH', 0.9, 0.8], ['ultHit', 0.75, 0.9]], ko: [['ko', 1, 1]], koUlt: [['ko', 0.6, 0.9]],
    gong: [['drum', 0.8, 1]], win: [['win', 0.9, 1]], select: [['uiOk', 0.8, 1]], move: [['uiMove', 1, 1]], deny: [['uiNo', 0.8, 1]],
  };
  const DIP = { parry: [0.4, 0.3], guardBreak: [0.4, 0.3], ult: [0.3, 1.1], ultHit: [0.25, 0.7], ko: [0.15, 1.4], koUlt: [0.15, 1.2], koCut: [0.15, 1.2], win: [0.5, 1.6] };
  G.audio = {
    ctx: null, out: null, vol: 0.8,
    unlock() {
      if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AC();
        // 음악과 효과음은 따로 모아 마지막에 한 번만 눌러 준다 (타격음이 음악에 묻히거나 찢어지지 않게)
        const lim = this.ctx.createDynamicsCompressor();
        lim.threshold.value = -4; lim.knee.value = 4; lim.ratio.value = 16; lim.attack.value = 0.002; lim.release.value = 0.12;
        this.out = this.ctx.createGain(); this.out.gain.value = this.muted ? 0 : this.vol;
        this.out.connect(lim).connect(this.ctx.destination);
        this.sfxBus = this.ctx.createGain(); this.sfxBus.gain.value = this.sfxVol; this.sfxBus.connect(this.out);
        this.musBus = this.ctx.createGain(); this.musBus.gain.value = this.musVol;
        this.musLP = this.ctx.createBiquadFilter(); this.musLP.type = 'lowpass'; this.musLP.frequency.value = 20000;
        this.musDip = this.ctx.createGain(); this.musBus.connect(this.musLP).connect(this.musDip).connect(this.out); // 큰 타격 때 음악을 잠깐 비켜 준다
        if (this.pendingMusic) { const k = this.pendingMusic; this.pendingMusic = null; this.startMusic(k); }
        this.loadSamples();
      } catch (e) { this.ctx = null; }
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
    // ------------------------------------------------------------- 음원 파일 (assets/sound)
    // 배경 음악은 낱개 파일, 효과음은 sfx.flac 한 파일에 모아 두고 G.SOUND_PACK 의 위치표로 꺼내 쓴다
    bufs: {}, pack: null,
    loadSamples() {
      const get = (f) => fetch('assets/sound/' + encodeURIComponent(f)).then((r) => { if (!r.ok) throw new Error(f); return r.arrayBuffer(); }).then((ab) => this.ctx.decodeAudioData(ab));
      const P = G.SOUND_PACK, sfx = () => get(P.file).then((b) => { this.pack = b; });
      if (P) sfx().catch(() => setTimeout(() => sfx().catch(() => {}), 3000));
      for (const f of G.SOUND_FILES || []) {
        const key = f.replace(/\.[a-z0-9]+$/i, '');
        get(f).then((b) => {
          this.bufs[key] = [b];
          // 음악 파일이 늦게 도착하면 지금 틀던 합성 음악을 바꿈
          if (key.startsWith('bgm_') && this.music.kind === key.slice(4) && !this.music.src) { const k = this.music.kind; this.music.kind = null; this.startMusic(k); }
        }).catch(() => {});
      }
    },
    pickBuf(name) { const a = this.bufs[name]; return a && a.length ? a[0] : null; },
    playMusicFile(kind) {
      const c = this.ctx, m = this.music, b = this.pickBuf('bgm_' + kind);
      m.kind = kind; m.gain = c.createGain(); m.gain.gain.value = 0.0001; m.gain.connect(this.musBus);
      m.gain.gain.linearRampToValueAtTime(kind === 'title' ? MUS.title : MUS.fight, c.currentTime + 1.2);
      const s = c.createBufferSource(); s.buffer = b; s.loop = true; s.connect(m.gain); s.start(); m.src = s;
    },
    // 큰 타격 순간 음악을 살짝 줄였다가 되돌린다
    dip(to, hold) {
      if (!this.musDip) return; const g = this.musDip.gain, t = this.now();
      if (t < (this.dipEnd || 0) && to >= this.dipTo) return; // 더 깊이 줄여 둔 중이면 그대로
      this.dipEnd = t + hold; this.dipTo = to;
      g.cancelScheduledValues(t); g.setTargetAtTime(to, t, 0.012); g.setTargetAtTime(1, t + hold, 0.16);
    },
    now() { return this.at != null ? this.at : this.ctx.currentTime; },
    last: {}, live: [],
    // 소리 하나: v 크기 · r 높낮이 · d 늦추기(초) · x 월드 위치 · tag 나중에 줄이기 위한 주인
    shot(name, o = {}) {
      const P = G.SOUND_PACK, a = P && P.at[name]; if (!a || !this.pack) return;
      const c = this.ctx, t = this.now() + (o.d || 0), L = this.last[name] || (this.last[name] = { t: -9, i: -1 });
      if (t >= L.t && t - L.t < (o.gap ?? 0.035)) return; // 같은 소리가 한순간에 겹치면 하나만
      let i = (Math.random() * a.length) | 0; if (i === L.i && a.length > 1) i = (i + 1 + ((Math.random() * (a.length - 1)) | 0)) % a.length; // 같은 소리를 잇달아 내지 않는다
      L.t = t; L.i = i;
      this.live = this.live.filter((q) => q.end > t);
      if (this.live.length > 26) { const q = this.live.shift(); q.g.gain.setTargetAtTime(0, t, 0.01); }
      const j = o.j ?? 0.05, r = (o.r || 1) * (1 + (Math.random() * 2 - 1) * j), s = c.createBufferSource(), g = c.createGain(), v = (o.v ?? 1) * (0.92 + Math.random() * 0.16);
      s.buffer = this.pack; s.playbackRate.value = r; g.gain.setValueAtTime(v, t);
      const cam = G.game && G.game.cam; let end = s.connect(g);
      if (o.x != null && cam && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = G.clamp((o.x - cam.x) / 1100, -1, 1) * 0.5; g.gain.setValueAtTime(v * 1.41, t); end = g.connect(p); } // 가운데에서 3dB 줄어드는 만큼 되돌린다
      end.connect(this.sfxBus); s.start(t, a[i][0], a[i][1]);
      this.live.push({ g, end: t + a[i][1] / r, tag: o.tag });
    },
    // 휘두른 바람 소리는 맞는 순간 비켜 준다 (타격음이 또렷해진다)
    hush(tag) { if (!this.ctx) return; const t = this.now(); for (const q of this.live) if (q.tag === tag) q.g.gain.setTargetAtTime(0.15, t, 0.018); },
    kit(f) { const S = (f && f.sect) || {}; return KIT[S.sprite] || KIT[S.key] || KIT[S.baseKey] || KIT.sword; },
    skin(f) { const S = f.sect, A = G.SOUND_PACK ? G.SOUND_PACK.at : {}; return [S.sprite, S.key, S.baseKey].find((k) => A['u_' + k]) || BASE_U[S.baseKey || S.key] || 'jongnam'; },
    // 때린 소리. 무기에 따라 바탕이 다르고, 강타 · 마무리 · 반격 · 연격 · 버팀에 따라 겹이 달라진다
    hit(a, d, o) {
      if (!this.ctx) return;
      const K = this.kit(a), x = d.x, v = o.far ? 0.62 : o.armored ? 0.6 : 1, r = 1 + Math.min(o.combo || 0, 7) * 0.012;
      this.hush(a);
      const as = o.as && HIT_AS[o.as];
      for (const [n, g, q] of as || (o.heavy ? K.H : K.L)) this.shot(n, { x, v: g * v * (as && !o.heavy ? 0.85 : 1), r: q * r });
      if (o.armored) { this.shot('armor', { x, v: 1 }); return; }
      if (o.counter) this.shot('crit', { x, v: 0.95 });
      if (o.fin) this.shot('fin', { x, v: 0.85, d: 0.012 });
      else if (o.ex && o.heavy) this.shot('fin', { x, v: 0.55, d: 0.012 });
      if (o.heavy || o.counter) this.dip(o.fin || o.counter ? 0.45 : 0.62, 0.13);
    },
    // 막은 소리: 쇠끼리는 짧은 쇳소리, 주먹이 끼면 둔탁한 소리. 강타는 낮고 무겁게
    guard(a, d, o) {
      if (!this.ctx) return;
      const soft = this.kit(a).bare || this.kit(d).bare, x = d.x; this.hush(a);
      this.shot(soft ? 'blockP' : 'block', { x, v: o.heavy ? 1.15 : 0.85, r: o.heavy ? 0.86 : 1.03 });
      if (o.heavy) this.shot('armor', { x, v: 0.6, r: 1.1 });
    },
    // 이름으로 부르는 소리 (초식의 sfx 목록 · 메뉴 등). o.f 를 주면 그 인물의 무기에 맞춘다
    play(k, o = {}) {
      if (!this.ctx || this.MUTED_SFX.has(k)) return;
      const f = o.f, x = f ? f.x : o.x;
      if (f && (k === 'swingL' || k === 'swingH' || k === 'spin')) {
        const K = this.kit(f), [n, g, r] = k === 'swingL' ? K.sL : k === 'swingH' ? K.sH : K.sp || ['spin', 1, 1];
        this.shot(n, { x, v: g, r, tag: f }); return;
      }
      if (k === 'ultCast') { const n = this.skin(f); this.shot('u_' + n, { x, j: 0, v: 1.05 }); this.dip(0.35, 1.3); return; }
      const S = SFX[k] || [[k, 1, 1]];
      for (const [n, g, r, d] of S) this.shot(n, { x, v: g * (o.v ?? 1), r: r * (o.r || 1), d, j: o.j });
      if (DIP[k]) this.dip(...DIP[k]);
    },
    // 여기 이름을 적으면 그 소리는 게임 전체에서 나지 않는다. 띠링 같은 방울 · 전자음은 아예 만들지 않았다
    MUTED_SFX: new Set([]),
  };
  G.audio.loadSettings();
})(window.G);
