/* 효과음: 파일 없이 WebAudio로 만든다 */
(function () {
  'use strict';
  let ctx = null, on = true;
  try { on = localStorage.getItem('kjlv.mute') !== '1'; } catch (_) {}
  const ac = () => { if (!ctx) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; ctx = new C(); } if (ctx.state === 'suspended') ctx.resume().catch(() => {}); return ctx; };
  function tone(f, t, d, type, v, to) {
    const c = ac(); if (!c || c.state !== 'running') return;
    const o = c.createOscillator(), g = c.createGain(), s = c.currentTime + t;
    o.type = type || 'triangle'; o.frequency.setValueAtTime(f, s); if (to) o.frequency.exponentialRampToValueAtTime(to, s + d);
    g.gain.setValueAtTime(0.0001, s); g.gain.exponentialRampToValueAtTime(v || .12, s + .012); g.gain.exponentialRampToValueAtTime(.0001, s + d);
    o.connect(g).connect(c.destination); o.start(s); o.stop(s + d + .02);
  }
  const FX = {
    click: () => tone(520, 0, .06, 'triangle', .07),
    coin: () => { tone(988, 0, .08, 'square', .035); tone(1319, .07, .18, 'square', .035); },
    tick: () => tone(880, 0, .05, 'square', .04),
    phase: () => { tone(392, 0, .16); tone(523, .12, .16); tone(659, .24, .3); },
    dial: () => { for (let i = 0; i < 5; i++) tone(1500 + i * 60, i * .07, .03, 'square', .025); },
    open: () => { tone(110, 0, .25, 'sawtooth', .07, 70); tone(660, .12, .2, 'triangle', .07); },
    rank: () => { [262, 330, 392, 523].forEach((f, i) => tone(f, i * .1, .2)); },
    win: () => { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, i * .14, .3, 'triangle', .13)); }
  };
  addEventListener('pointerdown', () => { if (on) ac(); }, { passive: true });
  window.LVSound = {
    play(k) { if (on && FX[k]) { try { FX[k](); } catch (_) {} } }, isOn: () => on,
    toggle() { on = !on; try { localStorage.setItem('kjlv.mute', on ? '0' : '1'); } catch (_) {} if (on) ac(); return on; }
  };
})();
