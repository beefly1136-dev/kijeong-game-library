/* 효과음은 바로 만들어 내고, 배경음악은 audio/ 의 세 곡을 이어서 틀어요. */
(function () {
  'use strict';
  let ac = null, mode = 0; /* 0 모두 켬, 1 음악만 끔, 2 모두 끔 */
  try { mode = +(localStorage.getItem('structure-lab-sound') || (localStorage.getItem('structure-lab-mute') === '1' ? 2 : 0)) || 0; } catch (_) {}
  const ctx = () => { if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (A) ac = new A(); } if (ac && ac.state === 'suspended' && !document.hidden) ac.resume(); return ac; };
  function tone(f, d, type, v, to, at) { const a = ctx(); if (!a || mode === 2) return; const t = a.currentTime + (at || 0), o = a.createOscillator(), g = a.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v || 0.2, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(a.destination); o.start(t); o.stop(t + d + 0.02); }
  function noise(d, f, v, q, at) { const a = ctx(); if (!a || mode === 2) return; const t = a.currentTime + (at || 0), n = Math.floor(a.sampleRate * d), b = a.createBuffer(1, n, a.sampleRate), c = b.getChannelData(0); for (let i = 0; i < n; i++) c[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2); const s = a.createBufferSource(), l = a.createBiquadFilter(), g = a.createGain(); s.buffer = b; l.type = 'bandpass'; l.frequency.value = f; l.Q.value = q || 0.8; g.gain.value = v; s.connect(l).connect(g).connect(a.destination); s.start(t); }
  const scale = [392, 440, 494, 587, 659, 784, 880, 988, 1175, 1319, 1568, 1760];
  window.SFX = {
    unlock() { ctx(); MUS.wake(); }, mode: () => mode,
    toggle() { mode = (mode + 1) % 3; try { localStorage.setItem('structure-lab-sound', mode); } catch (_) {} MUS.apply(0.15); return mode; },
    pick() { tone(520, 0.07, 'triangle', 0.12); },
    put(n) { noise(0.09, 420, 0.7); tone(150, 0.12, 'sine', 0.3, 80); const f = scale[Math.min(scale.length - 1, n || 0)]; tone(f, 0.28, 'triangle', 0.14, 0, 0.03); tone(f * 2, 0.16, 'sine', 0.05, 0, 0.03); },
    no() { tone(210, 0.14, 'triangle', 0.14, 150); },
    drop() { tone(720, 0.26, 'sine', 0.1, 240); },
    load(k) { noise(0.1, 700, 0.6, 2); tone(120 + 6 * (k || 0), 0.2, 'sine', 0.42, 60); },
    perfect(c) { [0, 4, 7].forEach((s, i) => tone(660 * Math.pow(2, (s + Math.min(6, c || 0)) / 12), 0.2, 'triangle', 0.13, 0, i * 0.05)); },
    coin() { tone(988, 0.07, 'square', 0.05); tone(1319, 0.28, 'square', 0.05, 0, 0.07); },
    beat() { tone(62, 0.14, 'sine', 0.55, 44); tone(58, 0.16, 'sine', 0.4, 40, 0.2); },
    creak() { tone(170, 0.32, 'sawtooth', 0.05, 95); tone(260, 0.22, 'sawtooth', 0.03, 180, 0.08); },
    crash() { noise(1.1, 240, 1.4, 0.5); noise(0.5, 1200, 0.5, 0.7, 0.04); tone(80, 0.8, 'sine', 0.55, 30); MUS.duck(); },
    thud() { noise(0.12, 200, 0.5); },
    hop() { tone(420, 0.14, 'sine', 0.12, 840); }, sad() { [440, 415, 392, 330].forEach((f, i) => tone(f, i === 3 ? 0.5 : 0.2, 'triangle', 0.13, 0, i * 0.19)); },
    crane() { noise(0.25, 300, 0.5, 1); [392, 523, 659, 784].forEach((f, i) => tone(f, 0.2, 'triangle', 0.15, 0, 0.12 + i * 0.08)); },
    whoosh() { noise(0.32, 900, 0.22, 0.6); },
    tick() { tone(880, 0.06, 'square', 0.05); }, go() { tone(784, 0.4, 'square', 0.07); tone(1175, 0.5, 'triangle', 0.14, 0, 0.02); },
    drum() { for (let i = 0; i < 14; i++) noise(0.07, 320, 0.14 + i * 0.022, 1.2, i * 0.055); },
    good() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.16, 0, i * 0.09)); },
    win() { [[523, 0], [523, 0.12], [523, 0.24], [784, 0.36], [659, 0.6], [784, 0.74], [1047, 0.88]].forEach(([f, t], i) => { const d = i === 6 ? 0.7 : 0.18; tone(f, d, 'triangle', 0.17, 0, t); tone(f / 2, d, 'square', 0.035, 0, t); }); MUS.duck(0.35, 1.5); },
    star(i) { tone(784 * Math.pow(1.19, i), 0.3, 'triangle', 0.18); tone(1568 * Math.pow(1.19, i), 0.4, 'sine', 0.07, 0, 0.04); noise(0.08, 2600, 0.2, 1); },
    end() { [784, 659, 523].forEach((f, i) => tone(f, 0.25, 'triangle', 0.16, 0, i * 0.13)); }
  };

  /* 곡 앞뒤에 0.25초씩 같은 소리를 더 넣어 두어, 어디서 잘라도 이음매가 들리지 않아요 */
  const LEN = { main: 24 * 240 / 112, test: 16 * 240 / 112, battle: 24 * 240 / 136 }, bufs = {}; let want = 'main', now = null, level = 1, rate = 1, open = 1;
  const gainNow = () => mode === 0 ? 0.42 * level : 0;
  function load(n) { return bufs[n] || (bufs[n] = fetch('audio/' + n + '.mp3').then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(b => new Promise((ok, no) => ctx().decodeAudioData(b, ok, no))).catch(() => { delete bufs[n]; return null; })); }
  async function start() {
    const a = ac; if (!a || a.state !== 'running' || mode !== 0 || !level) return; const n = want; if (now && now.n === n) return; const b = await load(n); if (!b || n !== want || mode !== 0 || !level || (now && now.n === n)) return; stop(0.7);
    const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(); s.buffer = b; s.loop = true; s.loopStart = 0.1; s.loopEnd = 0.1 + LEN[n]; s.playbackRate.value = rate; f.type = 'lowpass'; f.frequency.value = cut(); g.gain.setValueAtTime(0, a.currentTime); g.gain.linearRampToValueAtTime(gainNow(), a.currentTime + 0.7); s.connect(f).connect(g).connect(a.destination); s.start(0, 0.1); now = { n, s, f, g };
  }
  function stop(d) { if (!now) return; const { s, g } = now, t = ac.currentTime; now = null; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, d / 4); s.stop(t + d + 0.1); }
  const cut = () => 700 * Math.pow(26, open);
  window.MUS = {
    wake() { if (ac && ac.state === 'running') start(); else if (ac) ac.resume().then(start).catch(() => {}); },
    play(n) { if (want !== n) open = n === 'test' ? 0.35 : 1; want = n; if (now) now.f.frequency.setTargetAtTime(cut(), ac.currentTime, 0.2); start(); },
    /* 위험할수록 소리가 또렷해져요 */
    tense(r) { open = 0.35 + 0.65 * Math.min(1, r); if (now) now.f.frequency.setTargetAtTime(cut(), ac.currentTime, 0.25); },
    level(v) { if (level === v) return; level = v; this.apply(0.4); }, fast(on) { const r = on ? 1.1 : 1; if (r === rate) return; rate = r; if (now) now.s.playbackRate.setTargetAtTime(r, ac.currentTime, 0.3); },
    apply(d) { if (!ac) return; if (!gainNow()) stop(d); else if (now) now.g.gain.setTargetAtTime(gainNow(), ac.currentTime, d); else start(); },
    duck(to, s) { if (!now) return; const t = ac.currentTime, g = now.g.gain; g.cancelScheduledValues(t); g.setTargetAtTime(gainNow() * (to || 0.12), t, 0.05); g.setTargetAtTime(gainNow(), t + (s || 1.8), 0.5); },
    state: () => ({ want, on: now && now.n, mode, level, ctx: ac && ac.state })
  };
  ['pointerdown', 'pointerup', 'keydown'].forEach(t => addEventListener(t, () => SFX.unlock(), { passive: true }));
  document.addEventListener('visibilitychange', () => { if (!ac) return; if (document.hidden) ac.suspend(); else ac.resume().then(start).catch(() => {}); });
})();
