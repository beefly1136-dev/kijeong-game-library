/* 짧은 효과음은 바로 만들어 내고, 괴물 소리와 배경음악 세 곡은 audio/ 에서 틀어요. */
(function () {
  'use strict';
  let ac = null, bus = null, vol = 0.8, mus = 1; const KEY = 'structure-lab-volume';
  try { const o = JSON.parse(localStorage.getItem(KEY) || 'null'); if (o) { vol = Math.max(0, Math.min(1, +o.v || 0)); mus = o.m ? 1 : 0; } } catch (_) {}
  /* 모든 소리는 음량 조절 하나를 지나가요 */
  const loud = () => vol * vol * 1.5, keep = () => { try { localStorage.setItem(KEY, JSON.stringify({ v: vol, m: mus })); } catch (_) {} };
  const ctx = () => { if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (A) { ac = new A(); bus = ac.createGain(); bus.gain.value = loud(); const c = ac.createDynamicsCompressor(); c.threshold.value = -8; c.ratio.value = 8; bus.connect(c).connect(ac.destination); } } if (ac && ac.state === 'suspended' && !document.hidden) ac.resume(); return ac; };
  function tone(f, d, type, v, to, at) { const a = ctx(); if (!a || !vol) return; const t = a.currentTime + (at || 0), o = a.createOscillator(), g = a.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v || 0.2, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(bus); o.start(t); o.stop(t + d + 0.02); }
  function noise(d, f, v, q, at) { const a = ctx(); if (!a || !vol) return; const t = a.currentTime + (at || 0), n = Math.floor(a.sampleRate * d), b = a.createBuffer(1, n, a.sampleRate), c = b.getChannelData(0); for (let i = 0; i < n; i++) c[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2); const s = a.createBufferSource(), l = a.createBiquadFilter(), g = a.createGain(); s.buffer = b; l.type = 'bandpass'; l.frequency.value = f; l.Q.value = q || 0.8; g.gain.value = v; s.connect(l).connect(g).connect(bus); s.start(t); }
  /* 미리 만들어 둔 괴물 소리 */
  const FX = {}, sample = n => FX[n] || (FX[n] = fetch('audio/' + n + '.mp3').then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(b => new Promise((ok, no) => ctx().decodeAudioData(b, ok, no))).catch(() => { delete FX[n]; return null; }));
  async function clip(n, v, r, pan) { const a = ctx(); if (!a || !vol) return; const t = performance.now(), b = await sample(n); if (!b || performance.now() - t > 600 || !vol) return; const s = a.createBufferSource(), g = a.createGain(); s.buffer = b; s.playbackRate.value = r || 1; g.gain.value = v; s.connect(g); if (pan && a.createStereoPanner) { const p = a.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); g.connect(p).connect(bus); } else g.connect(bus); s.start(); }
  const scale = [392, 440, 494, 587, 659, 784, 880, 988, 1175, 1319, 1568, 1760];
  window.SFX = {
    unlock() { if (ctx() && !FX.roar) ['roar', 'growl', 'bite', 'rock', 'step', 'sting', 'whisper', 'metal', 'breath'].forEach(sample); MUS.wake(); },
    vol: () => vol, music: () => !!mus,
    setVol(v) { vol = Math.max(0, Math.min(1, v)); if (bus) bus.gain.setTargetAtTime(loud(), ac.currentTime, 0.03); keep(); if (vol) MUS.wake(); }, setMusic(on) { mus = on ? 1 : 0; keep(); MUS.apply(0.15); },
    pick() { tone(520, 0.07, 'triangle', 0.12); },
    put(n) { noise(0.09, 420, 0.7); tone(150, 0.12, 'sine', 0.3, 80); const f = scale[Math.min(scale.length - 1, n || 0)]; tone(f, 0.28, 'triangle', 0.14, 0, 0.03); tone(f * 2, 0.16, 'sine', 0.05, 0, 0.03); },
    no() { tone(210, 0.14, 'triangle', 0.14, 150); },
    drop() { tone(720, 0.26, 'sine', 0.1, 240); },
    roar(v, p) { clip('roar', 0.85 * (v || 1), 0.94 + Math.random() * 0.1, p); MUS.duck(0.4, 1.4); }, growl(v, p) { clip('growl', 0.6 * (v || 1), 0.9 + Math.random() * 0.16, p); }, bite() { clip('bite', 1); MUS.duck(0.05, 1.6); },
    sting(v) { clip('sting', 0.7 * (v || 1), 0.96 + Math.random() * 0.08); }, whisper(p) { clip('whisper', 0.8, 0.88 + Math.random() * 0.2, p); }, metal(p) { clip('metal', 0.55, 0.85 + Math.random() * 0.25, p); }, breath(v) { clip('breath', 0.42 * (v || 1), 0.95 + Math.random() * 0.12); },
    stomp(v, p) { clip('step', 0.95 * v, 0.88 + Math.random() * 0.1, p); }, walk(run) { noise(0.06, run ? 420 : 330, run ? 0.2 : 0.11, 1.1); noise(0.03, 2100, run ? 0.05 : 0.025, 0.8, 0.012); }, rub() { noise(0.16, 900, 0.10, 2.5); noise(0.1, 240, 0.25, 1.2, 0.03); }, buzz() { tone(118, 0.5, 'sawtooth', 0.035, 112); noise(0.05, 3200, 0.2, 1.4); noise(0.05, 2800, 0.16, 1.4, 0.13); }, latch() { noise(0.05, 1400, 0.4, 2); noise(0.12, 300, 0.6, 1, 0.07); }, door() { noise(1.0, 150, 0.9, 0.7); [0, 0.12, 0.24, 0.36, 0.48, 0.6].forEach(q => noise(0.07, 900, 0.22, 2, q)); noise(0.25, 120, 1.4, 0.6, 0.85); },
    rock() { clip('rock', 0.8, 0.9 + Math.random() * 0.2); tone(150, 0.12, 'triangle', 0.12, 70); }, step(v) { clip('step', 0.75 * (v || 1), 0.95 + Math.random() * 0.1); noise(0.05, 260, 0.12 * (v || 1)); }, foot() { noise(0.05, 520, 0.16, 1.2); }, page() { noise(0.16, 1800, 0.10, 0.5); tone(98, 0.7, 'sine', 0.10, 92); },
    perfect(c) { [0, 4, 7].forEach((s, i) => tone(660 * Math.pow(2, (s + Math.min(6, c || 0)) / 12), 0.2, 'triangle', 0.13, 0, i * 0.05)); },
    beat() { tone(62, 0.14, 'sine', 0.55, 44); tone(58, 0.16, 'sine', 0.4, 40, 0.2); },
    creak() { tone(170, 0.32, 'sawtooth', 0.05, 95); tone(260, 0.22, 'sawtooth', 0.03, 180, 0.08); },
    crash() { noise(1.1, 240, 1.4, 0.5); noise(0.5, 1200, 0.5, 0.7, 0.04); tone(80, 0.8, 'sine', 0.55, 30); MUS.duck(); },
    thud() { noise(0.12, 200, 0.5); },
    hop() { tone(420, 0.14, 'sine', 0.12, 840); }, sad() { [[110, 0], [116.5, 0.02], [82.4, 0.5], [77.8, 0.52]].forEach(([f, t]) => tone(f, 1.3, 'sawtooth', 0.07, 0, t)); },
    whoosh() { noise(0.32, 900, 0.22, 0.6); },
    tick() { tone(880, 0.06, 'square', 0.05); }, go() { tone(784, 0.4, 'square', 0.07); tone(1175, 0.5, 'triangle', 0.14, 0, 0.02); },
    drum() { for (let i = 0; i < 14; i++) noise(0.07, 320, 0.14 + i * 0.022, 1.2, i * 0.055); },
    good() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.16, 0, i * 0.09)); },
    win() { [[330, 0], [392, 0.16], [494, 0.32], [659, 0.5], [988, 0.7]].forEach(([f, t], i) => { const d = i > 2 ? 1.1 : 0.5; tone(f, d, 'triangle', 0.15, 0, t); tone(f / 2, d, 'sine', 0.08, 0, t); }); MUS.duck(0.3, 1.8); },
    star(i) { tone(784 * Math.pow(1.19, i), 0.3, 'triangle', 0.18); tone(1568 * Math.pow(1.19, i), 0.4, 'sine', 0.07, 0, 0.04); noise(0.08, 2600, 0.2, 1); },
    end() { [784, 659, 523].forEach((f, i) => tone(f, 0.25, 'triangle', 0.16, 0, i * 0.13)); }
  };

  /* 곡 앞뒤에 0.25초씩 같은 소리를 더 넣어 두어, 어디서 잘라도 이음매가 들리지 않아요 */
  const LEN = { main: 16 * 240 / 66, test: 24 * 240 / 156, battle: 24 * 240 / 96, amb: 26 }, bufs = {}; let want = 'main', now = null, level = 1, rate = 1, open = 1;
  const gainNow = () => mus ? 0.42 * level : 0;
  function load(n) { return bufs[n] || (bufs[n] = fetch('audio/' + n + '.mp3').then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(b => new Promise((ok, no) => ctx().decodeAudioData(b, ok, no))).catch(() => { delete bufs[n]; return null; })); }
  async function start() {
    const a = ac; if (!a || a.state !== 'running' || !mus || !level) return; const n = want; if (now && now.n === n) return; const b = await load(n); if (!b || n !== want || !mus || !level || (now && now.n === n)) return; stop(0.7);
    const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(); s.buffer = b; s.loop = true; s.loopStart = 0.1; s.loopEnd = 0.1 + LEN[n]; s.playbackRate.value = rate; f.type = 'lowpass'; f.frequency.value = cut(); g.gain.setValueAtTime(0, a.currentTime); g.gain.linearRampToValueAtTime(gainNow(), a.currentTime + 0.7); s.connect(f).connect(g).connect(bus); s.start(0, 0.1); now = { n, s, f, g };
  }
  function stop(d) { if (!now) return; const { s, g } = now, t = ac.currentTime; now = null; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, d / 4); s.stop(t + d + 0.1); }
  const cut = () => 700 * Math.pow(26, open);
  window.MUS = {
    wake() { if (ac && ac.state === 'running') start(); else if (ac) ac.resume().then(start).catch(() => {}); },
    play(n) { if (want !== n) open = n === 'test' ? 0.6 : 1; want = n; if (now) now.f.frequency.setTargetAtTime(cut(), ac.currentTime, 0.2); start(); },
    /* 위험할수록 소리가 또렷해져요 */
    tense(r) { open = 0.5 + 0.5 * Math.min(1, r); if (now) now.f.frequency.setTargetAtTime(cut(), ac.currentTime, 0.25); },
    level(v) { if (level === v) return; level = v; this.apply(0.4); }, fast(on) { const r = on ? 1.1 : 1; if (r === rate) return; rate = r; if (now) now.s.playbackRate.setTargetAtTime(r, ac.currentTime, 0.3); },
    apply(d) { if (!ac) return; if (!gainNow()) stop(d); else if (now) now.g.gain.setTargetAtTime(gainNow(), ac.currentTime, d); else start(); },
    duck(to, s) { if (!now) return; const t = ac.currentTime, g = now.g.gain; g.cancelScheduledValues(t); g.setTargetAtTime(gainNow() * (to || 0.12), t, 0.05); g.setTargetAtTime(gainNow(), t + (s || 1.8), 0.5); },
    state: () => ({ want, on: now && now.n, vol, mus, level, ctx: ac && ac.state })
  };
  ['pointerdown', 'pointerup', 'keydown'].forEach(t => addEventListener(t, () => SFX.unlock(), { passive: true }));
  document.addEventListener('visibilitychange', () => { if (!ac) return; if (document.hidden) ac.suspend(); else ac.resume().then(start).catch(() => {}); });
})();
