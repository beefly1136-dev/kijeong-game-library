/* 물건이 내는 소리: 약실 톱니, 공이, 격발, 바위, 동전. 모두 셈으로 만든다. FXS.on()이 거짓이면 울리지 않는다. */
(function (root) {
  'use strict'; const X = root.FXS = { on: () => true }; if (typeof document === 'undefined') return; let c = null, nb = null, out = null;
  const ac = () => { if (!X.on()) return null; if (!c) { const C = root.AudioContext || root.webkitAudioContext; if (!C) return null; c = new C(); out = c.createDynamicsCompressor(); out.threshold.value = -10; out.connect(c.destination); nb = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const a = nb.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; } if (c.state === 'suspended') c.resume().catch(() => {}); return c.state === 'running' ? c : null; };
  const G = (t, v, a, d) => { const g = c.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); g.connect(out); return g; };
  const N = (t, v, d, f, ty, q, to, a) => { const s = c.createBufferSource(), b = c.createBiquadFilter(); s.buffer = nb; b.type = ty || 'lowpass'; b.Q.value = q || .8; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + d); s.connect(b).connect(G(t, v, a || .001, d)); s.start(t, Math.random()); s.stop(t + d + .1); };
  const O = (t, v, d, f, to, ty) => { const o = c.createOscillator(); o.type = ty || 'sine'; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d * .6); o.connect(G(t, v, .001, d)); o.start(t); o.stop(t + d + .1); };
  const clk = (t, v, k) => { N(t, v, .022, 4200 * k, 'bandpass', 2.5); O(t, v * .35, .05, 2350 * k, 0, 'triangle'); O(t, v * .2, .09, 3870 * k); N(t + .004, v * .6, .035, 900 * k, 'bandpass', 1.4); };
  const L = {
    /* 약실이 돌며 톱니를 넘는다: 빠르게 돌다 느려지고 마지막에 철컥 걸린다 */
    spin(t) { let x = 0; for (let i = 0; i < 17; i++) { x += .032 + i * i * .00052; clk(t + x, .16 + .1 * (i / 17), 1.05 + Math.random() * .12); } clk(t + x + .2, .5, .72); N(t + x + .2, .3, .1, 520); O(t + x + .2, .3, .12, 150, 80); },
    notch(t) { clk(t, .3, 1); clk(t + .09, .5, .74); N(t + .09, .25, .09, 480); },
    cock(t) { clk(t, .3, .9); clk(t + .12, .5, .7); O(t + .12, .2, .1, 170, 90); },
    dry(t) { clk(t, .55, .8); N(t, .3, .05, 1500, 'bandpass', 1.5); O(t, .3, .09, 210, 110, 'triangle'); O(t + .01, .05, .5, 1180); },
    shot(t) { N(t, 1, .09, 9000, 'lowpass', .5, 2600); N(t, .95, .5, 3200, 'lowpass', .6, 180); O(t, 1, .4, 150, 38); O(t, .5, .13, 320, 70, 'triangle'); for (const [d, v] of [[.12, .22], [.23, .15], [.37, .1], [.55, .06]]) N(t + d, v, .5, 1400, 'lowpass', .6, 220); N(t + .05, .16, 1.9, 700, 'lowpass', .7, 110); },
    ping(t) { O(t, .1, .7, 4300); O(t, .06, .5, 6500); O(t + .16, .06, .4, 4650); O(t + .27, .04, .3, 4500); },
    look(t) { clk(t, .22, .8); N(t + .02, .12, .3, 1300, 'bandpass', 1.2, 2600, .06); }, card(t) { N(t, .16, .16, 2400, 'bandpass', .8, 700, .03); O(t + .1, .2, .25, 92, 58); }, coin(t) { for (const [d, k] of [[0, 1], [.09, 1.06]]) { O(t + d, .09, .3, 3180 * k); O(t + d, .06, .2, 5230 * k); N(t + d, .12, .02, 6000, 'highpass'); } },
    /* 저금통 속으로 떨어지는 동전 */
    drop(t) { for (let i = 0; i < 3; i++) { const d = i * .15; O(t + d, .09, .22, 2750 + i * 210); O(t + d, .05, .16, 4410); N(t + d + .09, .2, .07, 760, 'bandpass', 3); O(t + d + .09, .1, .12, 410, 300); } }, slide(t) { N(t, .24, .5, 480, 'bandpass', 1, 260, .12); O(t + .46, .35, .16, 120, 70); },
    /* 바위 얹기와 무너짐 */
    thud(t) { O(t, .9, .35, 96, 40); N(t, .5, .16, 520, 'lowpass', .7, 150); for (let i = 0; i < 5; i++) N(t + .05 + Math.random() * .22, .1, .04, 1400 + Math.random() * 1800, 'bandpass', 3); },
    fall(t) { for (let i = 0; i < 8; i++) { const d = i * .13 + Math.random() * .07, v = .8 - i * .07; O(t + d, v, .28, 110 - i * 5, 42); N(t + d, v * .7, .15, 900, 'lowpass', .7, 200); } N(t, .4, 1.8, 300, 'lowpass', .8, 90, .1); for (let i = 0; i < 22; i++) N(t + .2 + Math.random() * 1.5, .1, .03, 1200 + Math.random() * 2600, 'bandpass', 4); },
    beat(t) { O(t, .55, .2, 70, 42); O(t + .22, .35, .2, 66, 40); }, gavel(t) { O(t, .5, .14, 420, 180, 'triangle'); N(t, .4, .06, 1500, 'bandpass', 1.2); O(t, .4, .2, 130, 70); }, buzz(t) { for (const f of [392, 494]) { O(t, .09, .45, f, 0, 'square'); } N(t, .25, .05, 1800, 'bandpass'); }
  };
  X.play = k => { if (L[k] && ac()) try { L[k](c.currentTime + .01); } catch (_) {} return !!L[k]; }; X.list = Object.keys(L);
  addEventListener('pointerdown', ac, { passive: true });
})(typeof window !== 'undefined' ? window : globalThis);
