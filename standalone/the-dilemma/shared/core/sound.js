/* 소리: 효과음은 파일 없이 WebAudio로 만든다. 더빙만 게임마다 voice/의 녹음 파일을 쓴다. */
(function () {
  'use strict';
  const K = window.GAME.key, MUTE = 'dilemma.mute'; let ctx = null, out = null, on = true, dub = true; try { on = localStorage.getItem(MUTE) !== '1'; dub = localStorage.getItem(K + '.nodub') !== '1'; } catch (_) {}   /* 소리는 세 게임이 함께 기억한다 */
  const ac = () => { if (!ctx) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; ctx = new C(); out = ctx.createGain(); out.connect(ctx.destination); } if (ctx.state === 'suspended') ctx.resume().catch(() => {}); return ctx; };
  function tone(f, t, d, v, type, to) {
    const c = ac(); if (!c || c.state !== 'running') return; const o = c.createOscillator(), g = c.createGain(), s = c.currentTime + t; o.type = type || 'sine'; o.frequency.setValueAtTime(f, s); if (to) o.frequency.exponentialRampToValueAtTime(to, s + d);
    g.gain.setValueAtTime(.0001, s); g.gain.exponentialRampToValueAtTime(v, s + .013); g.gain.exponentialRampToValueAtTime(.0001, s + d); o.connect(g).connect(out); o.start(s); o.stop(s + d + .05);
  }
  function noise(t, d, v, f, type, swell) {
    const c = ac(); if (!c || c.state !== 'running') return; const n = c.sampleRate * d | 0, b = c.createBuffer(1, n, c.sampleRate), a = b.getChannelData(0); for (let i = 0; i < n; i++) { const x = i / n; a[i] = (Math.random() * 2 - 1) * (swell ? Math.sin(Math.PI * x) : (1 - x) ** 2); }
    const s = c.createBufferSource(), q = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; q.type = type || 'lowpass'; q.frequency.value = f; g.gain.value = v; s.connect(q).connect(g).connect(out); s.start(c.currentTime + t);
  }
  const bell = (f, t, v) => { tone(f, t, 1.4, v); tone(f * 2.76, t, .7, v * .4); tone(f * 5.4, t, .3, v * .2); };
  const FX = {
    tap: () => { tone(190, 0, .07, .09, 'triangle'); noise(0, .04, .08, 1800); },
    beat: () => { tone(58, 0, .5, .3, 'sine', 40); noise(0, .12, .12, 500); },
    ask: () => { tone(110, 0, 1.2, .14); tone(116.5, 0, 1.2, .1); },
    open: () => { for (let i = 0; i < 4; i++) noise(i * .09, .03, .12, 3200); tone(74, .4, .8, .26, 'sine', 44); noise(.4, .5, .22, 700); },
    key: () => { noise(0, .04, .2, 3000, 'bandpass'); noise(.13, .04, .2, 2400, 'bandpass'); noise(.3, .12, .3, 900); tone(120, .3, .3, .22, 'triangle', 70); },
    good: () => { bell(392, 0, .1); bell(587, .12, .09); }, coin: () => { noise(0, .05, .14, 5200); tone(1480, 0, .12, .035, 'triangle'); tone(1975, .05, .16, .025, 'triangle'); },
    bad: () => { tone(98, 0, 1, .2, 'sawtooth', 62); noise(0, .3, .16, 420); }, tick: () => { noise(0, .03, .14, 2600); },
    ice: () => { for (let i = 0; i < 6; i++) noise(i * .05 + Math.random() * .04, .06, .16, 3600 + Math.random() * 2500, 'bandpass'); tone(70, 0, 1, .2, 'sine', 45); },
    door: () => { noise(0, 2.4, .42, 150, 'lowpass', true); tone(41, 0, 2.4, .3, 'triangle', 36); noise(.1, 1.8, .05, 1400, 'bandpass', true); },
    step: () => { noise(0, .05, .2, 300 + Math.random() * 160); tone(88 + Math.random() * 14, 0, .06, .1, 'triangle', 60); },
    creak: () => { for (let i = 0; i < 3; i++) tone(150 + i * 26 + Math.random() * 20, i * .2, .24, .05, 'sawtooth', 96); noise(0, .7, .08, 900, 'bandpass', true); },
    crash: () => { noise(0, .12, .5, 2200); noise(.05, 2.2, .5, 210); for (let i = 0; i < 9; i++) noise(.12 + i * .13 + Math.random() * .08, .1, .26 - i * .02, 500 + Math.random() * 1600, 'bandpass'); tone(64, 0, 1.6, .34, 'triangle', 28); },
    wind: () => { noise(0, 2.6, .16, 380, 'bandpass', true); noise(.6, 2, .07, 900, 'bandpass', true); },
    rank: () => { [0, .12, .24, .36, .48].forEach(t => { noise(t, .06, .12, 900); tone(82, t, .16, .14); }); },
    win: () => { tone(65, 0, 2.6, .24); [196, 294, 392].forEach((f, i) => tone(f, .1 + i * .2, 2.5, .08 - i * .01)); }
  };
  /* 더빙은 누른 즉시 재생한다(아이패드에서 막히지 않게). 앞의 짧은 침묵은 녹음 파일에 들어 있다. */
  let cur = null; const clips = {}, clip = v => clips[v] || (clips[v] = Object.assign(new Audio(`voice/${window.GAME.vp || ''}${v}.mp3`), { preload: 'auto' })), hush = () => { if (cur) { cur.pause(); cur = null; } };
  window.Dub = { isOn: () => dub, stop: hush, live: () => dub && on, ready: a => { if (dub && on) a.forEach(clip); }, say(v) { hush(); if (!v || !dub || !on) return; const a = cur = clip(v); try { a.currentTime = 0; } catch (_) {} const p = a.play(); if (p) p.catch(() => {}); }, set(v) { dub = v; try { localStorage.setItem(K + '.nodub', dub ? '0' : '1'); } catch (_) {} if (!dub) hush(); return dub; } };
  /* 끄면 울리고 있던 소리까지 바로 멎는다. 켜면 켜졌다는 소리를 들려준다. */
  function set(v) { on = v; try { localStorage.setItem(MUTE, on ? '0' : '1'); } catch (_) {} if (!on) { hush(); if (ctx) { out.disconnect(); out = ctx.createGain(); out.connect(ctx.destination); } } kids.forEach(f => { try { f(on); } catch (_) {} }); }
  /* 혼자 체험하기의 학생 화면은 진행 화면의 소리 단추를 따른다 */
  const kids = []; try { const P = parent !== window && !window.HUB && parent.Sound; if (P) { on = P.isOn(); P.link(set); } } catch (_) {}
  addEventListener('pointerdown', () => { if (on) ac(); }, { passive: true });
  window.Sound = { play(k) { if (on && FX[k]) try { FX[k](); } catch (_) {} }, isOn: () => on, link: f => { kids.push(f); }, toggle() { set(!on); if (on) { const c = ac(); if (c) c.resume().then(() => { if (on) FX.tap(); }).catch(() => {}); } return on; } };
})();
