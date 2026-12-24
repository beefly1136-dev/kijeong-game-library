/* 소리: 파일 없이 WebAudio로 만든다. 낮고 차가운 소리만 쓴다. */
(function () {
  'use strict';
  let ctx = null, on = true, bed = null;
  try { on = localStorage.getItem('lv.mute') !== '1'; } catch (_) {}
  const ac = () => { if (!ctx) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; ctx = new C(); } if (ctx.state === 'suspended') ctx.resume().catch(() => {}); return ctx; };
  function tone(f, t, d, v, type, to) {
    const c = ac(); if (!c || c.state !== 'running') return; const o = c.createOscillator(), g = c.createGain(), s = c.currentTime + t;
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, s); if (to) o.frequency.exponentialRampToValueAtTime(to, s + d);
    g.gain.setValueAtTime(.0001, s); g.gain.exponentialRampToValueAtTime(v, s + .015); g.gain.exponentialRampToValueAtTime(.0001, s + d); o.connect(g).connect(c.destination); o.start(s); o.stop(s + d + .05);
  }
  function noise(t, d, v, f) {
    const c = ac(); if (!c || c.state !== 'running') return; const n = c.sampleRate * d | 0, b = c.createBuffer(1, n, c.sampleRate), a = b.getChannelData(0); for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;
    const s = c.createBufferSource(), q = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; q.type = 'lowpass'; q.frequency.value = f; g.gain.value = v; s.connect(q).connect(g).connect(c.destination); s.start(c.currentTime + t);
  }
  const FX = {
    tap: () => { tone(190, 0, .07, .09, 'triangle'); noise(0, .04, .08, 1800); },
    beat: () => { tone(58, 0, .5, .3, 'sine', 40); noise(0, .12, .12, 500); },
    ask: () => { tone(110, 0, 1.2, .14); tone(116.5, 0, 1.2, .1); },
    open: () => { for (let i = 0; i < 4; i++) noise(i * .09, .03, .12, 3200); tone(74, .4, .8, .26, 'sine', 44); noise(.4, .5, .22, 700); },
    good: () => { tone(330, 0, .9, .09); tone(495, .08, 1, .08); tone(660, .16, 1.2, .05); },
    bad: () => { tone(98, 0, 1, .2, 'sawtooth', 62); noise(0, .3, .16, 420); },
    coin: () => { noise(0, .05, .14, 5200); tone(1480, 0, .12, .035, 'triangle'); tone(1975, .05, .16, .025, 'triangle'); },
    tick: () => { noise(0, .03, .14, 2600); },
    rank: () => { [0, .12, .24, .36, .48].forEach(t => { noise(t, .06, .12, 900); tone(82, t, .16, .14); }); },
    win: () => { tone(65, 0, 2.6, .24); tone(196, .1, 2.4, .08); tone(294, .3, 2.4, .07); tone(392, .5, 2.6, .06); }
  };
  /* 더빙: RECORDED가 true면 audio 폴더의 녹음 파일을 튼다. 아니면(또는 파일을 못 읽으면) 기기의 한국어 음성으로 읽는다. */
  const RECORDED = false;
  let dub = true, clip = null, timer = 0; try { dub = localStorage.getItem('lv.nodub') !== '1'; } catch (_) {}
  const cache = {}, load = id => cache[id] || (cache[id] = Object.assign(new Audio(`audio/${id}.mp3`), { preload: 'auto' }));
  function hush() { clearTimeout(timer); if (clip) { clip.pause(); clip = null; } try { speechSynthesis.cancel(); } catch (_) {} }
  function read(t) { try { const k = speechSynthesis.getVoices().filter(x => x.lang.startsWith('ko')), v = ['InJoon', 'Natural', 'Google'].map(n => k.find(x => x.name.includes(n))).find(Boolean) || k[0]; if (!v) return; const u = new SpeechSynthesisUtterance(t); u.lang = 'ko-KR'; u.voice = v; u.rate = .95; u.pitch = .85; speechSynthesis.speak(u); } catch (_) {} }
  try { speechSynthesis.getVoices(); } catch (_) {}              /* 브라우저가 음성 목록을 미리 준비하게 한다 */
  window.Dub = {
    isOn: () => dub, stop: hush, ready(ids) { if (dub && RECORDED) ids.forEach(load); },
    say(id, text, wait) { hush(); if (!dub || !on) return; timer = setTimeout(() => { if (!RECORDED) return read(text); const a = clip = load(id); a.currentTime = 0; if (a.error) return read(text); a.play().catch(e => { if (clip === a && e.name !== 'AbortError' && e.name !== 'NotAllowedError') read(text); }); }, wait || 350); },
    toggle() { dub = !dub; try { localStorage.setItem('lv.nodub', dub ? '0' : '1'); } catch (_) {} if (!dub) hush(); return dub; }
  };
  addEventListener('pointerdown', () => { if (on) ac(); }, { passive: true });
  window.Sound = { play(k) { if (on && FX[k]) try { FX[k](); } catch (_) {} }, isOn: () => on, toggle() { on = !on; try { localStorage.setItem('lv.mute', on ? '0' : '1'); } catch (_) {} if (on) ac(); else hush(); return on; } };
})();
