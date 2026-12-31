/* 소리: 배경 음악과 효과음. Snd.play(이름, {v 크기, rate 빠르기, x 화면 위치, wait 초}), Snd.music(이름), Snd.set({music 0~100, sfx 0~100, off}) */
const Snd = (() => {
  const SFX = 'click pick1 pick2 put can pour steam rust ready spanner1 spanner2 spanner3 hammer1 hammer2 hammer3 pliers1 pliers2 pliers3 spring1 spring2 spring3 fix good bad sharp wrong book page close bell pop whoosh drawer stamp coins coin1 coin2 pay happy warn leave tick shutter open end sort combo run_chain run_crank run_wheel run_stool run_mill run_scooter run_saddle run_truck run_bike run_moto run_cake run_clock run_fan run_rear run_puppet run_wiper voice1 voice2 voice3 voice4 voice5 rub1 rub2 rub3 pull shine drip zoom ratchet slide squeeze snap miss roll perfect buy meow chime snack hint guard close_shop star2 star3 star4 star5 star6 star7 star8'.split(' ');
  const KEY = 'machine-repair-shop:sound', AC = window.AudioContext || window.webkitAudioContext, buf = {}, last = {};
  let vol = { music: 50, sfx: 60, off: false }, ctx, bus, mus, sfx, want = null, now = null, rate = 1, loops = {};
  try { const o = JSON.parse(localStorage.getItem(KEY)), n = v => Math.max(0, Math.min(100, +v || 0)); if (o === 1) vol.music = 0; else if (o === 2) vol.off = true; else if (o) vol = { music: n(o.music), sfx: n(o.sfx), off: !!o.off }; } catch { }
  // 막대 0~100을 귀에 고르게 들리는 세기로 바꾼다
  const M = () => vol.off ? 0 : .5 * (vol.music / 100) ** 1.6, S = () => vol.off ? 0 : (vol.sfx / 100) ** 1.6, silent = () => !M() && !S();
  const plain = location.protocol === 'file:' || !AC;   // 내려받은 파일로 열면 fetch가 막혀서 <audio>로 튼다
  const old = {}; let oldMus;
  if (!plain) {
    const dec = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(2, 1, 44100);
    const get = (n, f = n) => fetch(`snd/${f}.mp3`).then(r => r.ok ? r.arrayBuffer() : Promise.reject(r.status)).then(b => new Promise((ok, no) => dec.decodeAudioData(b, ok, no))).then(b => { buf[n] = b; if (want === n) start(); }).catch(() => { });
    addEventListener('load', async () => { try { loops = await (await fetch('snd/loops.json')).json(); } catch { } get('bgm_title').then(() => Promise.all(SFX.map(n => get(n)))).then(() => ['bgm_day1', 'bgm_day2'].forEach(n => get(n))); });
  }
  function wake() {
    if (plain && M() && oldMus?.paused) oldMus.play().catch(() => { });
    if (plain || silent()) return; if (!ctx) {
      ctx = new AC(); const c = ctx.createDynamicsCompressor(); c.threshold.value = -10; c.ratio.value = 5; c.attack.value = .004; c.release.value = .18; bus = ctx.createGain(); bus.connect(c); c.connect(ctx.destination);
      mus = ctx.createGain(); sfx = ctx.createGain(); mus.connect(bus); sfx.connect(bus); mus.gain.value = M(); sfx.gain.value = S(); start();
    } if (ctx.state !== 'running' && !document.hidden) ctx.resume();
  }
  ['pointerdown', 'pointerup', 'touchend', 'keydown', 'click'].forEach(e => addEventListener(e, wake, true));
  document.addEventListener('visibilitychange', () => { if (oldMus) document.hidden ? oldMus.pause() : M() && oldMus.play().catch(() => { }); if (ctx) document.hidden ? ctx.suspend() : silent() || ctx.resume(); });
  function start() {   // 지금 틀어야 할 곡으로 부드럽게 바꾼다
    if (!ctx || now?.name === want) return; const t = ctx.currentTime;
    if (now) { now.g.gain.cancelScheduledValues(t); now.g.gain.setTargetAtTime(0, t, .25); now.s.stop(t + 1.6); now = null; }
    if (!want || !buf[want]) return; const s = ctx.createBufferSource(), g = ctx.createGain(), [a, b] = loops[want] || [0, buf[want].duration]; s.buffer = buf[want]; s.loop = true; s.loopStart = a; s.loopEnd = b; s.playbackRate.value = rate; g.gain.value = 0; g.gain.setTargetAtTime(1, t + .05, .3); s.connect(g); g.connect(mus); s.start(t + .05); now = { name: want, s, g };
  }
  return {
    buf, get playing() { return now?.name; },
    get vol() { return { ...vol }; }, get muted() { return silent(); },
    set(o) { Object.assign(vol, o); try { localStorage.setItem(KEY, JSON.stringify(vol)); } catch { } if (oldMus) { oldMus.volume = M() * .9; M() ? oldMus.play().catch(() => { }) : oldMus.pause(); } wake(); if (!ctx) return; const t = ctx.currentTime; for (const [g, v] of [[mus, M()], [sfx, S()]]) { g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(v, t, .04); } silent() ? setTimeout(() => silent() && ctx.suspend(), 300) : ctx.resume(); },
    music(n, r = 1) {
      n = n && 'bgm_' + n; rate = r; if (plain) { if (oldMus?.n !== n) { oldMus?.pause(); oldMus = n ? new Audio(`snd/${n}.mp3`) : null; if (oldMus) { oldMus.n = n; oldMus.loop = true; oldMus.volume = M() * .9; M() && oldMus.play().catch(() => { }); } } return; }
      want = n; now?.name === n ? now.s.playbackRate.setTargetAtTime(r, ctx.currentTime, .4) : start();
    },
    play(n, { v = 1, rate = 1, x, wait = 0 } = {}) {
      if (!S() || document.hidden) return; const t0 = performance.now() + wait * 1000; if (t0 - (last[n] || -99) < 45 && t0 >= last[n]) return; last[n] = t0;
      if (plain) { const a = (old[n] ||= new Audio(`snd/${n}.mp3`)).cloneNode(); a.volume = Math.min(1, v * S()); a.playbackRate = rate; setTimeout(() => a.play().catch(() => { }), wait * 1000); return; }
      if (!ctx || !buf[n]) return; const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf[n]; s.playbackRate.value = rate; g.gain.value = v; s.connect(g); let o = g; if (x != null && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = Math.max(-.6, Math.min(.6, (x - 640) / 900)); g.connect(p); o = p; } o.connect(sfx); s.start(ctx.currentTime + wait); return { stop() { g.gain.setTargetAtTime(0, ctx.currentTime, .06); s.stop(ctx.currentTime + .4); } };
    },
    duck(sec = 1.2, to = .3) { if (!ctx || !M()) return; const t = ctx.currentTime; mus.gain.cancelScheduledValues(t); mus.gain.setTargetAtTime(M() * to, t, .04); mus.gain.setTargetAtTime(M(), t + sec, .35); },
  };
})();
