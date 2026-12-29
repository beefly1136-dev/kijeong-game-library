/* 효과음. 소리 파일 없이 바로 만들어요. */
(function () {
  'use strict';
  let ac = null, mute = false; try { mute = localStorage.getItem('structure-lab-mute') === '1'; } catch (_) {}
  const ctx = () => { if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (A) ac = new A(); } if (ac && ac.state === 'suspended') ac.resume(); return ac; };
  function tone(f, d, type, v, to, at) { const a = ctx(); if (!a || mute) return; const t = a.currentTime + (at || 0), o = a.createOscillator(), g = a.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v || 0.2, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(a.destination); o.start(t); o.stop(t + d + 0.02); }
  function noise(d, f, v, q, at) { const a = ctx(); if (!a || mute) return; const t = a.currentTime + (at || 0), n = Math.floor(a.sampleRate * d), b = a.createBuffer(1, n, a.sampleRate), c = b.getChannelData(0); for (let i = 0; i < n; i++) c[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2); const s = a.createBufferSource(), l = a.createBiquadFilter(), g = a.createGain(); s.buffer = b; l.type = 'bandpass'; l.frequency.value = f; l.Q.value = q || 0.8; g.gain.value = v; s.connect(l).connect(g).connect(a.destination); s.start(t); }
  window.SFX = {
    unlock: ctx, muted: () => mute, toggle() { mute = !mute; try { localStorage.setItem('structure-lab-mute', mute ? '1' : '0'); } catch (_) {} return mute; },
    pick() { tone(520, 0.07, 'triangle', 0.12); },
    put() { noise(0.09, 420, 0.7); tone(150, 0.12, 'sine', 0.3, 80); },
    no() { tone(210, 0.14, 'triangle', 0.14, 150); },
    load(k) { noise(0.08, 900, 0.4, 2); tone(110 + 8 * (k || 0), 0.16, 'sine', 0.35, 70); },
    creak() { tone(170, 0.32, 'sawtooth', 0.05, 95); tone(260, 0.22, 'sawtooth', 0.03, 180, 0.08); },
    crash() { noise(0.9, 240, 1.3, 0.5); noise(0.5, 1200, 0.5, 0.7, 0.04); tone(80, 0.7, 'sine', 0.5, 34); },
    thud() { noise(0.12, 200, 0.5); },
    good() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.16, 0, i * 0.09)); },
    star(i) { tone(784 * Math.pow(1.19, i), 0.24, 'triangle', 0.16); },
    end() { [784, 659, 523].forEach((f, i) => tone(f, 0.25, 'triangle', 0.16, 0, i * 0.13)); }
  };
})();
