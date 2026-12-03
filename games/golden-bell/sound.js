/* 효과음·배경음 — 모두 Web Audio로 직접 만들어요(파일 없음) */
(function () {
  'use strict';
  let AC = null, SFX = null, MUS = null;
  const st = { mute: localStorage.getItem('kjgb.mute') === '1', bgm: false, bgmTimer: 0, step: 0, next: 0, mode: 'calm' };

  function unlock() {
    if (!AC) {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return;
      AC = new C();
      SFX = AC.createGain(); SFX.gain.value = st.mute ? 0 : .9; SFX.connect(AC.destination);
      MUS = AC.createGain(); MUS.gain.value = 0; MUS.connect(AC.destination);
      applyBgm();
    }
    if (AC.state === 'suspended') AC.resume();
  }
  ['pointerdown', 'keydown', 'touchstart'].forEach(ev => addEventListener(ev, unlock, { passive: true }));

  function tone(dest, f, t, d, type = 'sine', v = .1, glide = 0) {
    const o = AC.createOscillator(), g = AC.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (glide) o.frequency.exponentialRampToValueAtTime(glide, t + d);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .01); g.gain.exponentialRampToValueAtTime(.0008, t + d);
    o.connect(g); g.connect(dest); o.start(t); o.stop(t + d + .05);
  }
  function noise(dest, t, d, v) {
    const b = AC.createBuffer(1, AC.sampleRate * d, AC.sampleRate), a = b.getChannelData(0);
    for (let i = 0; i < a.length; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / a.length);
    const s = AC.createBufferSource(), g = AC.createGain(), f = AC.createBiquadFilter();
    f.type = 'highpass'; f.frequency.value = 5000; g.gain.value = v;
    s.buffer = b; s.connect(f); f.connect(g); g.connect(dest); s.start(t);
  }
  function bell(t, v = .16) {
    [[880, 1.8], [1320, 1.2], [1760, .9], [2640, .6], [440, 2.2]].forEach(([f, d], i) => tone(SFX, f, t, d, 'sine', v / (i + 1) * (i === 4 ? 2 : 1)));
  }
  const N = n => 440 * Math.pow(2, (n - 69) / 12);

  function sfx(k) {
    if (!AC || st.mute) return;
    const t = AC.currentTime;
    switch (k) {
      case 'click': tone(SFX, 660, t, .06, 'triangle', .06); break;
      case 'join': tone(SFX, N(72), t, .12, 'triangle', .1); tone(SFX, N(79), t + .09, .2, 'triangle', .1); break;
      case 'start': [72, 76, 79, 84].forEach((n, i) => tone(SFX, N(n), t + i * .09, .25, 'square', .05)); bell(t + .36, .1); break;
      case 'tick': tone(SFX, 1200, t, .05, 'square', .04); break;
      case 'lock': tone(SFX, 520, t, .12, 'square', .07); tone(SFX, 390, t + .12, .25, 'square', .07); break;
      case 'flip': noise(SFX, t, .25, .25); tone(SFX, 300, t, .2, 'triangle', .08, 900); break;
      case 'good': [76, 80, 83, 88].forEach((n, i) => tone(SFX, N(n), t + i * .07, .3, 'triangle', .09)); break;
      case 'bad': tone(SFX, 330, t, .3, 'sawtooth', .06, 160); tone(SFX, 250, t + .25, .45, 'sawtooth', .06, 110); break;
      case 'bell': bell(t); bell(t + .5, .12); break;
      case 'win': [60, 64, 67, 72, 76, 79, 84].forEach((n, i) => tone(SFX, N(n), t + i * .1, .5, 'triangle', .09)); bell(t + .75); bell(t + 1.3, .12); break;
      case 'notice': tone(SFX, N(81), t, .15, 'sine', .12); tone(SFX, N(76), t + .15, .3, 'sine', .12); break;
      case 'revive': [67, 71, 74, 79, 83].forEach((n, i) => tone(SFX, N(n), t + i * .06, .3, 'sine', .1)); break;
      case 'pop': tone(SFX, 500, t, .08, 'sine', .1, 1100); break;
    }
  }

  /* 배경음: 단계별로 분위기가 바뀌는 짧은 반복 */
  const PAT = {
    calm: { bpm: 100, chords: [[60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62]], mel: [72, 0, 76, 0, 79, 0, 76, 0, 74, 0, 72, 0, 71, 0, 74, 0] },
    tense: { bpm: 132, chords: [[57, 60, 64], [57, 60, 64], [53, 57, 60], [52, 56, 59]], mel: [69, 0, 0, 69, 72, 0, 0, 72, 71, 0, 0, 71, 68, 0, 0, 0] },
    happy: { bpm: 120, chords: [[60, 64, 67], [65, 69, 72], [67, 71, 74], [60, 64, 67]], mel: [79, 0, 76, 79, 84, 0, 79, 0, 81, 0, 77, 81, 79, 0, 0, 0] }
  };
  function schedule() {
    if (!AC) return;
    const p = PAT[st.mode] || PAT.calm, sd = 60 / p.bpm / 2;
    while (st.next < AC.currentTime + .25) {
      const s = st.step % 16, bar = Math.floor(st.step / 16) % p.chords.length;
      if (s === 0) p.chords[bar].forEach(n => tone(MUS, N(n - 12), st.next, sd * 15, 'triangle', .025));
      if (s % 4 === 0) tone(MUS, N(p.chords[bar][0] - 24), st.next, sd * 2, 'sine', .06);
      if (s % 2 === 1 && st.mode === 'tense') tone(MUS, 2000, st.next, .03, 'square', .006);
      const m = p.mel[s]; if (m) tone(MUS, N(m), st.next, sd * 1.6, 'sine', .03);
      st.next += sd; st.step++;
    }
  }
  function applyBgm() {
    if (!AC) return;
    MUS.gain.setTargetAtTime(st.bgm && !st.mute ? .55 : 0, AC.currentTime, .2);
    if (st.bgm && !st.mute && !st.bgmTimer) { st.next = AC.currentTime + .05; st.bgmTimer = setInterval(schedule, 100); }
    if ((!st.bgm || st.mute) && st.bgmTimer) { clearInterval(st.bgmTimer); st.bgmTimer = 0; }
  }

  window.GBSound = {
    sfx, unlock,
    get mute() { return st.mute; },
    get bgm() { return st.bgm; },
    setMute(v) { st.mute = v; localStorage.setItem('kjgb.mute', v ? '1' : '0'); if (SFX) SFX.gain.value = v ? 0 : .9; applyBgm(); },
    setBgm(v) { st.bgm = v; localStorage.setItem('kjgb.bgm', v ? '1' : '0'); applyBgm(); },
    mood(m) { if (st.mode !== m) { st.mode = m; st.step = 0; } }
  };
})();
