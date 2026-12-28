/* 소리: 효과음은 파일 없이 WebAudio로 만든다. 게임 설명 더빙만 voice/의 녹음 파일을 쓴다. */
(function () {
  'use strict';
  let ctx = null, on = true;
  try { on = localStorage.getItem('dl.mute') !== '1'; } catch (_) {}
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
  const creak = t => { tone(210 + Math.random() * 90, t, .5, .035, 'sawtooth', 120 + Math.random() * 50); noise(t, .4, .06, 700, 'bandpass', true); };
  const FX = {
    tap: () => { noise(0, .03, .12, 2600, 'bandpass'); tone(420, 0, .05, .05, 'triangle'); },
    beat: () => { noise(0, .9, .1, 420, 'lowpass', true); tone(92, 0, .5, .16, 'sine', 70); },
    ask: () => { bell(294, 0, .07); bell(277, .18, .06); },
    sink: () => { noise(0, 2.8, .34, 130, 'lowpass', true); tone(58, 0, 2.8, .2, 'triangle', 38); creak(.7); creak(1.9); },
    pod: () => { for (let i = 0; i < 9; i++) tone(500 + Math.random() * 700, i * .07, .09, .035, 'sine', 1500 + Math.random() * 500); noise(0, 1.1, .12, 900, 'bandpass', true); },
    crush: () => { noise(0, 1.6, .75, 260); noise(0, .3, .5, 2200, 'bandpass'); tone(120, 0, 1.5, .4, 'sawtooth', 26); for (let i = 0; i < 12; i++) noise(.1 + Math.random() * .9, .07, .22, 1200 + Math.random() * 3000, 'bandpass'); },
    sonar: () => { tone(880, 0, 1.6, .09); tone(880, .02, .5, .05, 'triangle'); },
    good: () => { bell(392, 0, .1); bell(587, .12, .09); },
    bad: () => { tone(155, 0, .9, .16, 'sawtooth', 68); noise(0, .25, .22, 600); },
    tick: () => { noise(0, .03, .16, 4200, 'bandpass'); },
    rank: () => { [0, .12, .24, .36, .48].forEach((t, i) => { noise(t, .05, .14, 1800, 'bandpass'); tone(110 + i * 14, t, .14, .1, 'triangle'); }); },
    win: () => { [196, 294, 392, 587].forEach((f, i) => bell(f, i * .16, .09)); noise(0, 2, .2, 200, 'lowpass', true); }
  };
  /* 더빙 한 줄. 파일 앞에 0.45초의 빈 소리가 있어 효과음 뒤에 들린다. 아이패드에서 막히지 않게 누른 즉시 재생하고, 다음 장면 것은 미리 받아 둔다 */
  const clips = {}, clip = v => clips[v] || (clips[v] = Object.assign(new Audio(`voice/${v}.mp3`), { preload: 'auto' }));
  let cur = null;
  const hush = () => { if (cur) { cur.pause(); cur = null; } };
  const say = (v, nx) => { hush(); if (!on) return; const a = cur = clip(v); if (nx) clip(nx); a.currentTime = 0; const p = a.play(); if (p) p.catch(() => {}); };
  addEventListener('pointerdown', () => { if (on) ac(); }, { passive: true });
  window.Sound = { say, hush, now: () => cur, play(k) { if (on && FX[k]) try { FX[k](); } catch (_) {} }, isOn: () => on, toggle() { on = !on; try { localStorage.setItem('dl.mute', on ? '0' : '1'); } catch (_) {} if (on) ac(); else hush(); return on; } };
})();
