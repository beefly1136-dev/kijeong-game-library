/* 효과음(Web Audio 합성 + 파일 3개) · 배경음(assets/audio의 mp3)
   - 배경음: 화면마다 정해진 곡. 바뀔 때 부드럽게 이어진다(크로스페이드).
   - 미니게임 성공·실패 음악(3초)이 나오는 동안은 배경음과 멜로디 효과음을 멈춘다. */
(function () {
  'use strict';
  const BPF = window.BPF;
  let ac = null, master = null, wet = null, noiseBuf = null;
  const st = () => (BPF.save && BPF.save.data && BPF.save.data.settings) || {};
  const muted = () => !!st().mute;
  const vol = (k, d) => { const v = st()[k]; return typeof v === 'number' ? BPF.clamp(v, 0, 1) : d; };
  const sfxVol = () => vol('sfxVol', 0.8), bgmVol = () => vol('bgmVol', 0.7);

  function ensure() {
    if (ac) return true;
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      const comp = ac.createDynamicsCompressor();
      comp.threshold.value = -16; comp.ratio.value = 5; comp.attack.value = 0.004; comp.release.value = 0.18;
      master = ac.createGain(); master.connect(comp); comp.connect(ac.destination);
      // 짧은 잔향: 소리가 메마르지 않게
      const len = Math.floor(ac.sampleRate * 0.7), ir = ac.createBuffer(2, len, ac.sampleRate);
      for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2); }
      const cv = ac.createConvolver(); cv.buffer = ir;
      wet = ac.createGain(); wet.gain.value = 0.16; wet.connect(cv); cv.connect(master);
      noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      const nd = noiseBuf.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
      return true;
    } catch (e) { return false; }
  }
  /* 음 하나. f 시작 주파수, o: { d 길이, v 크기, t 파형, at 시작 지연, to 끝 주파수, a 어택, lp 저역 통과, fm [비율, 깊이] } */
  function note(f, o) {
    o = o || {};
    const t = ac.currentTime + (o.at || 0), d = o.d || 0.12;
    const os = ac.createOscillator(), g = ac.createGain();
    os.type = o.t || 'sine'; os.frequency.setValueAtTime(f, t);
    if (o.to) os.frequency.exponentialRampToValueAtTime(Math.max(25, o.to), t + d);
    if (o.fm) { const m = ac.createOscillator(), mg = ac.createGain(); m.frequency.value = f * o.fm[0]; mg.gain.setValueAtTime(f * o.fm[1], t); mg.gain.exponentialRampToValueAtTime(1, t + d); m.connect(mg); mg.connect(os.frequency); m.start(t); m.stop(t + d + 0.05); }
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(o.v || 0.2, t + (o.a || 0.006));
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    let out = os;
    if (o.lp) { const fl = ac.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = o.lp; os.connect(fl); out = fl; }
    out.connect(g); g.connect(master); if (o.w !== 0) g.connect(wet);
    os.start(t); os.stop(t + d + 0.05);
  }
  /* 잡음(바람·물·펑). f 필터 중심, to 끝 중심 */
  function noise(f, o) {
    o = o || {};
    const t = ac.currentTime + (o.at || 0), d = o.d || 0.15;
    const s = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noiseBuf; s.loop = true; fl.type = o.type || 'bandpass'; fl.Q.value = o.q || 1;
    fl.frequency.setValueAtTime(f, t); if (o.to) fl.frequency.exponentialRampToValueAtTime(o.to, t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(o.v || 0.2, t + (o.a || 0.008)); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    s.connect(fl); fl.connect(g); g.connect(master); if (o.w !== 0) g.connect(wet);
    s.start(t, Math.random() * 0.5); s.stop(t + d + 0.05);
  }
  const mar = (f, at, v, d) => { note(f, { d: d || 0.28, v: v || 0.26, at }); note(f * 4, { d: 0.07, v: (v || 0.26) * 0.22, at }); }; // 마림바
  const bell = (f, at, v, d) => note(f, { d: d || 0.5, v: v || 0.16, at, fm: [2.76, 0.9] });
  const PENTA = [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568, 1760, 2093];
  const SFX = {
    click: () => { note(620, { d: 0.05, v: 0.2, to: 420, t: 'triangle', w: 0 }); noise(3200, { d: 0.025, v: 0.05, w: 0 }); },
    move: () => note(500, { d: 0.045, v: 0.1, to: 560, t: 'triangle', w: 0 }),
    ok: () => { mar(784, 0); mar(1175, 0.08); },
    combo: o => { const i = Math.min(PENTA.length - 3, Math.max(0, ((o && o.n) || 3) - 3)); mar(PENTA[i], 0, 0.24); mar(PENTA[i + 1], 0.06, 0.24); mar(PENTA[i + 2], 0.12, 0.26); bell(PENTA[i + 2] * 2, 0.14, 0.06); },
    bad: () => { note(260, { d: 0.22, v: 0.24, to: 150, t: 'triangle', lp: 900 }); note(247, { d: 0.26, v: 0.16, to: 130, t: 'sawtooth', lp: 600, at: 0.03 }); },
    hit: () => { note(170, { d: 0.22, v: 0.42, to: 50 }); noise(700, { d: 0.12, v: 0.22, to: 200 }); },
    coin: () => { bell(1319, 0, 0.16, 0.18); bell(1760, 0.07, 0.18, 0.45); },
    pop: () => { note(380, { d: 0.08, v: 0.3, to: 980 }); },
    drop: () => { note(240, { d: 0.09, v: 0.34, to: 110, t: 'triangle' }); noise(900, { d: 0.04, v: 0.1, w: 0 }); },
    win: () => { [523, 659, 784, 1047].forEach((f, i) => mar(f, i * 0.1, 0.24)); bell(1568, 0.42, 0.12, 0.8); },
    lose: () => { [392, 349, 311].forEach((f, i) => note(f, { d: 0.3, v: 0.2, at: i * 0.16, t: 'triangle' })); },
    evolve: () => { for (let i = 0; i < 9; i++) bell(PENTA[i], i * 0.07, 0.09, 0.4); },
    unlock: () => { mar(659, 0); mar(880, 0.09); bell(1319, 0.18, 0.16, 0.7); },
    dash: () => noise(500, { d: 0.22, v: 0.3, to: 2600, q: 1.4 }),
    whoosh: () => noise(900, { d: 0.26, v: 0.12, to: 300, q: 0.8 }),
    tick: () => note(1250, { d: 0.035, v: 0.12, t: 'triangle', w: 0 }),
    count: () => { mar(523, 0, 0.3, 0.2); }, go: () => { mar(1047, 0, 0.32, 0.5); bell(1568, 0.02, 0.12, 0.5); },
    warn: () => { note(740, { d: 0.12, v: 0.16, t: 'triangle' }); note(740, { d: 0.12, v: 0.16, t: 'triangle', at: 0.17 }); },
    splash: () => { noise(1400, { d: 0.22, v: 0.18, to: 500, q: 0.7 }); note(420, { d: 0.12, v: 0.16, to: 900 }); },
    grow: o => { const i = Math.min(8, (o && o.n) || 0); note(PENTA[i], { d: 0.14, v: 0.16, t: 'triangle' }); note(PENTA[i] * 1.5, { d: 0.18, v: 0.1, at: 0.05 }); },
    stamp: () => { note(150, { d: 0.14, v: 0.42, to: 60 }); noise(1800, { d: 0.05, v: 0.16, w: 0 }); },
    bubble: () => { for (let i = 0; i < 3; i++) note(300 + Math.random() * 300, { d: 0.07, v: 0.12, to: 900 + Math.random() * 400, at: i * 0.06 }); },
    open: () => { note(420, { d: 0.1, v: 0.14, to: 720, t: 'triangle' }); }, close: () => { note(620, { d: 0.09, v: 0.12, to: 380, t: 'triangle' }); },
    pet: () => { note(700, { d: 0.1, v: 0.16, to: 1000 }); note(900, { d: 0.12, v: 0.14, to: 1250, at: 0.09 }); }
  };
  const MELODIC = { win: 1, lose: 1, combo: 1, evolve: 1, unlock: 1, coin: 1 };

  // 배경음: 선생님이 준 음원
  //  main(아케이드 반짝임) — 기본 테마 / town(과학 마을의 아침) — 마을·연구소·NPC·상점
  //  각 미니게임·육성 농장·도서관(도감)·최종 엔딩은 전용 곡
  const TRACKS = { main: 'assets/audio/bgm_main.mp3', town: 'assets/audio/bgm_town.mp3',
    farm: 'assets/audio/bgm_farm.mp3', codex: 'assets/audio/bgm_codex.mp3', ending: 'assets/audio/bgm_ending.mp3' };
  ['g01', 'g02', 'g03', 'g04', 'g05', 'g07', 'g08', 'g09', 'g10'].forEach(id => { TRACKS[id] = 'assets/audio/bgm_' + id + '.mp3'; });
  const SFX_FILES = { mg_win: 'assets/audio/sfx_mg_win.mp3', mg_lose: 'assets/audio/sfx_mg_lose.mp3', pet_evo: 'assets/audio/sfx_pet_evo.mp3' };
  const url = p => window.BPF_URL ? window.BPF_URL(p) : p;
  const sfxEls = {};
  let holdUntil = 0;
  function playFile(name) {
    try {
      if (!sfxEls[name]) { sfxEls[name] = new Audio(url(SFX_FILES[name])); sfxEls[name].preload = 'auto'; }
      const a = sfxEls[name]; a.volume = sfxVol(); a.currentTime = 0;
      if (name === 'mg_win' || name === 'mg_lose' || name === 'pet_evo') {
        holdUntil = Date.now() + (name === 'pet_evo' ? 6500 : 3200); apply();
        a.onended = () => { holdUntil = 0; apply(); };
      }
      const p = a.play(); if (p && p.catch) p.catch(() => { holdUntil = 0; apply(); });
    } catch (e) { holdUntil = 0; }
  }
  const players = {}, level = {}; // level: 곡별 현재 페이드 값(0~1)
  const pendingPlay = new Map(), failures = new Set();
  let cur = null, want = null, unlocked = false, anticipateTimer;
  const BASE = 0.6;
  function track(mode) {
    const map = { village: 'town', town: 'town', main: 'main', game: 'main', farm: 'farm', codex: 'codex', ending: 'ending' };
    if (!mode) return want;
    if (mode.indexOf('game:') === 0) return TRACKS[mode.slice(5)] ? mode.slice(5) : 'main';
    return map[mode] || 'main';
  }
  function el(k) {
    if (!players[k]) {
      const a = new Audio();
      a.loop = true; a.preload = 'auto'; a.volume = 0; level[k] = 0;
      a.setAttribute('data-bpf-track', k); a.setAttribute('aria-hidden', 'true');
      a.addEventListener('canplay', () => { failures.delete(k); if (want === k) apply(); });
      a.addEventListener('error', () => {
        if (!failures.has(k)) { failures.add(k); console.warn('배경음 로드 실패', k, a.error && a.error.code); }
      });
      players[k] = a;
      a.src = url(TRACKS[k]);
      document.body.appendChild(a);
      a.load();
    }
    return players[k];
  }
  function allowed() { return Date.now() >= holdUntil && !document.hidden && !muted() && st().bgm !== false && bgmVol() > 0; }
  function prepare(mode) {
    if (!unlocked) return; // 첫 화면의 이미지와 코드를 음악 다운로드와 경쟁시키지 않는다
    if (muted() || st().bgm === false) return;
    const k = track(mode); if (k) el(k);
  }
  function apply() {
    if (!unlocked || !allowed()) return; // 줄이고 멈추는 일은 fader가 한다
    if (!want) return;
    const k = want, a = el(k);
    if (pendingPlay.has(k) || failures.has(k)) return;
    if (cur === k && !a.paused) return;
    try {
      const result = a.play();
      const started = () => { if (want === k) cur = k; };
      if (result && result.then) {
        pendingPlay.set(k, result);
        result.then(started).catch(error => {
          if (error.name !== 'NotAllowedError' && error.name !== 'AbortError') console.warn('배경음 재생 실패', k, error.name);
        }).finally(() => pendingPlay.delete(k));
      } else started();
    } catch (error) { console.warn('배경음 재생 실패', k, error.name); }
  }
  // 페이더: 지금 곡은 서서히 키우고 나머지는 줄인 뒤 멈춘다. (새 곡이 실제로 나올 때까지 이전 곡 유지)
  setInterval(() => {
    const ok = unlocked && allowed(), v = bgmVol() * BASE, hold = Date.now() < holdUntil;
    Object.keys(players).forEach(k => {
      const a = players[k], on = ok && (k === want || (k === cur && cur !== want && pendingPlay.has(want)));
      const step = on ? 0.07 : (hold || document.hidden) ? 0.5 : 0.1;
      level[k] = BPF.clamp(level[k] + (on ? step : -step), 0, 1);
      if (!a.paused) { try { a.volume = level[k] * v; } catch (e) { } if (level[k] <= 0 && !on) a.pause(); }
    });
  }, 50);
  setInterval(apply, 500); // 설정(음소거·배경음) 변경 즉시 반영
  document.addEventListener('visibilitychange', () => { if (!document.hidden) apply(); });

  const lastAt = {};
  BPF.audio = {
    state() { const a = want && players[want]; return { want, current: cur, playing: !!(a && !a.paused && a.readyState >= 2), loading: !!(a && a.readyState < 2), failed: want && failures.has(want) }; },
    holding: () => Date.now() < holdUntil,
    prepare,
    anticipate(mode) { clearTimeout(anticipateTimer); anticipateTimer = setTimeout(() => prepare(mode), 500); },
    unlock() {
      unlocked = true;
      if (ensure() && ac.state === 'suspended') ac.resume();
      // 시작 화면의 실제 포인터/키 이벤트에서 재생 권한을 확보한다
      if (!want && BPF.sceneName === 'boot' && BPF.scene && BPF.scene.done) want = 'main';
      apply();
    },
    sfx(name, opt) {
      if (muted() || sfxVol() <= 0 || BPF.silent) return;
      if (SFX_FILES[name]) { playFile(name); return; }
      if (MELODIC[name] && Date.now() < holdUntil) return; // 성공·실패 음악과 겹치지 않게
      const now = performance.now(); if (now - (lastAt[name] || -99) < 35) return; lastAt[name] = now;
      if (!ensure()) return;
      master.gain.value = sfxVol() * 0.75;
      try { SFX[name] && SFX[name](opt); } catch (e) { }
    },
    bgm(mode) {
      const k = track(mode);
      if (k === want) { apply(); return; }
      if (k && players[k] && cur !== k) { try { players[k].currentTime = 0; } catch (_) { } }
      want = k; apply();
    }
  };
})();
