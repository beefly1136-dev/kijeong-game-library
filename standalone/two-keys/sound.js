/* 소리: 효과음은 파일 없이 WebAudio로 만든다. 게임 설명 더빙만 voice/의 녹음 파일을 쓴다. */
(function () {
  'use strict';
  let ctx = null, on = true;
  try { on = localStorage.getItem('tk.mute') !== '1'; } catch (_) {}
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
    beat: () => { noise(0, .9, .1, 420, 'lowpass', true); tone(92, 0, .5, .16, 'sine', 70); },
    ask: () => { bell(294, 0, .07); bell(277, .18, .06); },
    key: () => { noise(0, .04, .2, 3000, 'bandpass'); noise(.13, .04, .2, 2400, 'bandpass'); noise(.3, .12, .3, 900); tone(120, .3, .3, .22, 'triangle', 70); },
    good: () => { bell(392, 0, .1); bell(587, .12, .09); },
    bad: () => { tone(155, 0, .9, .16, 'sawtooth', 68); noise(0, .25, .22, 600); },
    ice: () => { for (let i = 0; i < 6; i++) noise(i * .05 + Math.random() * .04, .06, .16, 3600 + Math.random() * 2500, 'bandpass'); tone(70, 0, 1, .2, 'sine', 45); },
    door: () => { noise(0, 2.4, .42, 150, 'lowpass', true); tone(41, 0, 2.4, .3, 'triangle', 36); noise(.1, 1.8, .05, 1400, 'bandpass', true); },
    tick: () => { noise(0, .03, .16, 4200, 'bandpass'); },
    rank: () => { [0, .12, .24, .36, .48].forEach((t, i) => { noise(t, .05, .14, 1800, 'bandpass'); tone(110 + i * 14, t, .14, .1, 'triangle'); }); },
    win: () => { [196, 294, 392, 587].forEach((f, i) => bell(f, i * .16, .09)); noise(0, 2, .2, 200, 'lowpass', true); }
  };
  /* 더빙 한 줄. 효과음 뒤에 나오게 조금 늦추고, 다음 장면 것은 미리 받아 둔다 */
  const clips = {}, clip = v => clips[v] || (clips[v] = Object.assign(new Audio(`voice/${v}.mp3`), { preload: 'auto' }));
  let cur = null, wait = 0;
  const hush = () => { clearTimeout(wait); if (cur) { cur.pause(); cur = null; } };
  const say = (v, nx) => { hush(); if (!on) return; const a = cur = clip(v); if (nx) clip(nx); a.currentTime = 0; wait = setTimeout(() => { const p = a.play(); if (p) p.catch(() => {}); }, 450); };
  addEventListener('pointerdown', () => { if (on) ac(); }, { passive: true });
  window.Sound = { say, hush, now: () => cur, play(k) { if (on && FX[k]) try { FX[k](); } catch (_) {} }, isOn: () => on, toggle() { on = !on; try { localStorage.setItem('tk.mute', on ? '0' : '1'); } catch (_) {} if (on) ac(); else hush(); return on; } };
})();
