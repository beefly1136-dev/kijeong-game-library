/* 소리: 파일 없이 WebAudio로 만든다. 바람과 발소리, 삐걱임, 무너지는 돌. */
(function () {
  'use strict';
  let ctx = null, on = true;
  try { on = localStorage.getItem('fb.mute') !== '1'; } catch (_) {}
  const ac = () => { if (!ctx) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; ctx = new C(); } if (ctx.state === 'suspended') ctx.resume().catch(() => {}); return ctx; };
  function tone(f, t, d, v, type, to) {
    const c = ac(); if (!c || c.state !== 'running') return; const o = c.createOscillator(), g = c.createGain(), s = c.currentTime + t;
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, s); if (to) o.frequency.exponentialRampToValueAtTime(to, s + d);
    g.gain.setValueAtTime(.0001, s); g.gain.exponentialRampToValueAtTime(v, s + .012); g.gain.exponentialRampToValueAtTime(.0001, s + d); o.connect(g).connect(c.destination); o.start(s); o.stop(s + d + .05);
  }
  function noise(t, d, v, f, type, swell) {
    const c = ac(); if (!c || c.state !== 'running') return; const n = c.sampleRate * d | 0, b = c.createBuffer(1, n, c.sampleRate), a = b.getChannelData(0); for (let i = 0; i < n; i++) { const x = i / n; a[i] = (Math.random() * 2 - 1) * (swell ? Math.sin(Math.PI * x) : (1 - x) ** 2); }
    const s = c.createBufferSource(), q = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; q.type = type || 'lowpass'; q.frequency.value = f; g.gain.value = v; s.connect(q).connect(g).connect(c.destination); s.start(c.currentTime + t);
  }
  const bell = (f, t, v) => { tone(f, t, 1.4, v); tone(f * 2.76, t, .7, v * .4); tone(f * 5.4, t, .3, v * .2); };
  const FX = {
    tap: () => { noise(0, .03, .12, 2600, 'bandpass'); tone(420, 0, .05, .05, 'triangle'); },
    beat: () => { noise(0, 1.3, .1, 520, 'bandpass', true); tone(110, 0, .5, .12, 'sine', 82); },
    ask: () => { bell(330, 0, .06); bell(247, .2, .06); },
    step: () => { noise(0, .05, .2, 300 + Math.random() * 160); tone(88 + Math.random() * 14, 0, .06, .1, 'triangle', 60); },
    creak: () => { for (let i = 0; i < 3; i++) tone(150 + i * 26 + Math.random() * 20, i * .2, .24, .05, 'sawtooth', 96); noise(0, .7, .08, 900, 'bandpass', true); },
    good: () => { bell(392, 0, .1); bell(587, .12, .09); },
    bad: () => { tone(155, 0, .9, .16, 'sawtooth', 68); noise(0, .25, .22, 600); },
    crash: () => { noise(0, .12, .5, 2200); noise(.05, 2.2, .5, 210, 'lowpass'); for (let i = 0; i < 9; i++) noise(.12 + i * .13 + Math.random() * .08, .1, .26 - i * .02, 500 + Math.random() * 1600, 'bandpass'); tone(64, 0, 1.6, .34, 'triangle', 28); },
    wind: () => { noise(0, 2.6, .16, 380, 'bandpass', true); noise(.6, 2, .07, 900, 'bandpass', true); },
    tick: () => { noise(0, .03, .16, 4200, 'bandpass'); },
    rank: () => { [0, .12, .24, .36, .48].forEach((t, i) => { noise(t, .05, .14, 1800, 'bandpass'); tone(110 + i * 14, t, .14, .1, 'triangle'); }); },
    win: () => { [196, 294, 392, 587].forEach((f, i) => bell(f, i * .16, .09)); noise(0, 2, .2, 200, 'lowpass', true); }
  };
  addEventListener('pointerdown', () => { if (on) ac(); }, { passive: true });
  window.Sound = { play(k) { if (on && FX[k]) try { FX[k](); } catch (_) {} }, isOn: () => on, toggle() { on = !on; try { localStorage.setItem('fb.mute', on ? '0' : '1'); } catch (_) {} if (on) ac(); return on; } };
})();
