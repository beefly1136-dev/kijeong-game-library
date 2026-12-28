// 도토리 오락실 연출: 큰 글자, 점수 팝업, 파티클, 화면 흔들기, 효과음, 배경 음악
(function () {
  const DA = window.DA;
  DA.settings.music = DA.store.get('music', true);
  DA.settings.lowfx = DA.store.get('lowfx', false);
  const fxLayer = () => DA.$('#fx');
  const rnd = (a, b) => a + Math.random() * (b - a);
  const FX = (DA.fx = {});

  // 무대 좌표(1280×720) 기준 위치
  FX.pos = (t) => {
    if (!t) return { x: 640, y: 360, w: 0, h: 0 };
    if (typeof t === 'string') t = DA.$(t);
    if (!t) return { x: 640, y: 360, w: 0, h: 0 };
    if (t.x !== undefined) return t;
    const st = DA.$('#stage').getBoundingClientRect(), r = t.getBoundingClientRect(), s = st.width / 1280 || 1;
    return { x: (r.left - st.left + r.width / 2) / s, y: (r.top - st.top + r.height / 2) / s, w: r.width / s, h: r.height / s };
  };
  const add = (cls, html, x, y, ms, style = '') => {
    const d = document.createElement('div');
    d.className = cls; d.innerHTML = html;
    d.style.cssText = `left:${x}px;top:${y}px;${style}`;
    fxLayer().appendChild(d);
    setTimeout(() => d.remove(), ms);
    return d;
  };

  // 화면 한가운데에 쾅! 하고 찍히는 큰 글자
  FX.banner = (text, o = {}) => {
    const ms = o.ms || 1300;
    const d = add(`fx-banner ${o.cls || ''}`, `<div class="fb-in" style="--bc:${o.color || '#ffd23f'};animation-duration:${ms}ms">${text}${o.sub ? `<small>${o.sub}</small>` : ''}</div>`,
      o.x || 640, o.y || 330, ms);
    if (o.sfx !== false) DA.sfx(o.sfx || 'slam');
    if (!o.cls || !/small/.test(o.cls)) FX.punch();
    return d;
  };
  // 위로 떠오르는 점수 글자
  FX.float = (t, text, color = '#ffe14d', size = 34) => {
    const p = FX.pos(t);
    add('fx-float', text, p.x + rnd(-10, 10), p.y - 10, 1000, `color:${color};font-size:${size}px`);
  };
  // 도장처럼 찍히는 글자
  FX.stamp = (t, text, color = '#e63946', size = 54) => {
    const p = FX.pos(t);
    add('fx-stamp', text, p.x, p.y, 1100, `color:${color};border-color:${color};font-size:${size}px`);
  };
  // 사방으로 튀는 파티클 (색 조각, 별, 이모지, 코인 그림)
  FX.burst = (t, o = {}) => {
    const p = FX.pos(t);
    const n = DA.settings.lowfx ? Math.ceil((o.n || 16) / 3) : o.n || 16;
    const colors = o.colors || ['#ffd23f', '#ff6b6b', '#4ecdc4', '#a78bfa', '#ffffff'];
    for (let i = 0; i < n; i++) {
      const a = rnd(0, Math.PI * 2), dist = rnd(0.4, 1) * (o.spread || 130);
      const dx = Math.cos(a) * dist, dy = Math.sin(a) * dist - (o.up || 30);
      const sz = o.size || rnd(8, 16);
      let inner = '', st = '';
      if (o.img) inner = `<img src="assets/sp/${o.img}.webp" alt="" style="width:${sz * 2.4}px;height:${sz * 2.4}px">`;
      else if (o.emoji) inner = `<span style="font-size:${sz * 2}px">${o.emoji[i % o.emoji.length]}</span>`;
      else st = `width:${sz}px;height:${sz * (Math.random() < 0.5 ? 1 : 0.5)}px;background:${colors[i % colors.length]};border-radius:${Math.random() < 0.4 ? '50%' : '2px'};`;
      add('fx-p', inner, p.x, p.y, 900, `${st}--dx:${dx}px;--dy:${dy}px;--r:${rnd(-360, 360)}deg;animation-delay:${rnd(0, 60)}ms`);
    }
  };
  // 위에서 쏟아지는 꽃가루
  FX.confetti = (n = 70) => {
    if (DA.settings.lowfx) n = Math.ceil(n / 3);
    const colors = ['#ffd23f', '#ff6b6b', '#4ecdc4', '#a78bfa', '#7bd389', '#ff9f1c', '#ffffff'];
    for (let i = 0; i < n; i++) {
      const x = rnd(0, 1280), d = rnd(1600, 2800);
      add('fx-conf', '', x, -20, d + 400, `background:${colors[i % colors.length]};--dx:${rnd(-120, 120)}px;--r:${rnd(360, 1080)}deg;animation-duration:${d}ms;animation-delay:${rnd(0, 400)}ms;width:${rnd(8, 14)}px;height:${rnd(12, 20)}px`);
    }
  };
  // 반짝 번쩍
  FX.flash = (color = '#fff', ms = 280) => {
    if (DA.settings.lowfx) return;
    add('fx-flash', '', 0, 0, ms, `background:${color};animation-duration:${ms}ms`);
  };
  // 애니메이션 클래스 다시 걸기
  FX.bump = (el, cls = 'bump') => {
    if (typeof el === 'string') el = DA.$(el);
    if (!el) return;
    el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls);
  };
  FX.punch = () => { if (!DA.settings.lowfx) FX.bump(DA.$('#screen'), 'punch'); };
  // 정답 속도에 따라 크게 뜨는 칭찬
  FX.praise = (t, ms) => {
    const w = ms < 1800 ? ['PERFECT!!', '#ff4d6d'] : ms < 3500 ? ['GREAT!', '#ffd23f'] : ['GOOD', '#7bd389'];
    const p = FX.pos(t);
    add('fx-praise', w[0], p.x, p.y, 900, `color:${w[1]}`);
  };
  FX.shake = (big) => { if (!DA.settings.lowfx) FX.bump(DA.$('#shake'), big ? 'shake2' : 'shake1'); };

  // ---------- 타격감 ----------
  const low = () => DA.settings.lowfx;
  // 퍼져 나가는 충격파 고리
  FX.ring = (t, color = '#ffd23f', size = 180, ms = 450) => {
    const p = FX.pos(t);
    add('fx-ring', '', p.x, p.y, ms, `width:${size}px;height:${size}px;border-color:${color};animation-duration:${ms}ms`);
  };
  // 방사형 빛살
  FX.rays = (t, color = '#ffd23f', size = 260, ms = 600) => {
    if (low()) return;
    const p = FX.pos(t);
    add('fx-rays', '', p.x, p.y, ms, `width:${size}px;height:${size}px;--c:${color};animation-duration:${ms}ms`);
  };
  // 화면 가장자리가 번쩍 (정답·위험 알림)
  FX.edge = (color = '#ff4d6d', ms = 420) => {
    if (low()) return;
    add('fx-edge', '', 0, 0, ms, `--c:${color};animation-duration:${ms}ms`);
  };
  // 뭉게뭉게 연기·먼지
  FX.smoke = (t, o = {}) => {
    const p = FX.pos(t), n = low() ? 2 : o.n || 7;
    for (let i = 0; i < n; i++) {
      const sz = rnd(0.6, 1.2) * (o.size || 34);
      add('fx-smoke', '', p.x + rnd(-14, 14), p.y + rnd(-8, 8), 800,
        `width:${sz}px;height:${sz}px;background:${o.color || 'rgba(255,255,255,.85)'};--dx:${rnd(-1, 1) * (o.spread || 70)}px;--dy:${o.ground ? -rnd(4, 26) : -rnd(20, 80)}px`);
    }
  };
  // 물건이 포물선을 그리며 날아간다
  FX.fly = (from, to, html, o = {}) => {
    const a = FX.pos(from), b = FX.pos(to), ms = o.ms || 480;
    const d = add('fx-fly', html, a.x, a.y, ms);
    if (!d.animate) return;
    const dx = b.x - a.x, dy = b.y - a.y, arc = o.arc === undefined ? 110 : o.arc;
    d.animate([
      { transform: 'translate(-50%,-50%) scale(1) rotate(0deg)' },
      { transform: `translate(calc(-50% + ${dx * 0.5}px), calc(-50% + ${dy * 0.5 - arc}px)) scale(1.15) rotate(${(o.spin || 0) / 2}deg)` },
      { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(${o.end || 0.5}) rotate(${o.spin || 0}deg)` },
    ], { duration: ms, easing: 'cubic-bezier(.4,.1,.6,1)', fill: 'forwards' });
  };
  // 잔상: 지금 모습을 흐릿하게 남긴다
  FX.ghost = (el) => {
    if (low() || !el || !el.parentNode) return;
    const c = el.cloneNode(true);
    c.removeAttribute('id'); c.removeAttribute('data-bot'); c.querySelectorAll('[id]').forEach((x) => x.removeAttribute('id'));
    c.classList.add('ghosting');
    el.parentNode.insertBefore(c, el);
    setTimeout(() => c.remove(), 240);
  };
  // 성공 한 방: 고리 + 빛살 + 별
  FX.hit = (t, color = '#ffd23f', power = 1) => {
    const p = FX.pos(t);
    FX.ring(p, color, 120 + 70 * power);
    if (power > 1) FX.rays(p, color, 200 + 80 * power);
    FX.burst(p, { emoji: ['⭐', '✨'], n: 3 + 3 * power, spread: 60 + 30 * power, size: 11 });
  };
  // 조금 더 화려한 폭발
  FX.explode = (t, big) => {
    const p = FX.pos(t);
    FX.ring(p, '#fff6c0', big ? 420 : 220); FX.ring(p, '#ff7a3d', big ? 300 : 150, 560);
    FX.burst(p, { colors: ['#ff4d6d', '#ff9f1c', '#ffd23f', '#3a2b4f'], n: big ? 34 : 16, spread: big ? 280 : 130 });
    FX.smoke(p, { n: big ? 12 : 6, size: big ? 70 : 40, spread: big ? 160 : 80, color: 'rgba(70,55,80,.75)' });
  };
  // 잠깐 멈칫 (강한 충돌의 무게감)
  DA.hitStop = (ms) => { if (!low()) DA.freeze = Math.max(DA.freeze || 0, ms); };
  // 화면 전체 흔들림 없이 한 칸만 흔들기
  FX.jolt = (el) => FX.bump(el, 'jolt');

  // 연속 정답: 음이 점점 높아진다
  FX.chain = (n) => { if (n >= 2) DA.sfx('chain', Math.min(n, 14)); };

  // 목표까지 하나 남았을 때 (경주형)
  DA.matchPoint = (i, el) => {
    DA.fx.banner(`${i + 1}P 마지막 1개!`, { cls: 'small', color: DA.PCOLORS[i], ms: 900, sfx: 'fever' });
    if (el) el.classList.add('matchpoint');
  };

  // 3, 2, 1, GO!
  FX.countdown = (done) => {
    const seq = ['3', '2', '1'];
    let k = 0;
    const step = () => {
      if (k < seq.length) { FX.banner(seq[k], { cls: 'num', ms: 760, sfx: 'cnt', color: ['#4ecdc4', '#ffd23f', '#ff6b6b'][k] }); FX.flash(['#4ecdc4', '#ffd23f', '#ff6b6b'][k], 220); FX.ring({ x: 640, y: 330 }, ['#4ecdc4', '#ffd23f', '#ff6b6b'][k], 620, 600); k++; DA.after(780, step); }
      else { FX.banner('GO!', { cls: 'go', ms: 800, sfx: 'go', color: '#7bd389' }); FX.flash('#fff', 200); FX.ring({ x: 640, y: 330 }, '#7bd389', 900, 600); FX.confetti(24); DA.after(450, done); }
    };
    step();
  };

  // ---------- 게임 화면 위쪽 계기판 ----------
  DA.round = { round: 1, rounds: 1, double: false };
  DA.hud = (game, right) => {
    const r = DA.round;
    lastSec = -1;
    return `<div class="hud hud-${game.hall}">
      <div class="hud-l"><span class="hud-hall">${game.hallName}</span><span class="hud-name${game.name.length > 9 ? ' xlong' : game.name.length > 6 ? ' long' : ''}"><span class="hud-ico">${game.icon}</span> ${game.name}</span></div>
      <div class="hud-c">${right !== undefined ? `<span class="hud-q" id="hudq">${right}</span>` : `<div class="tbar"><i id="tfill"></i></div><b class="tnum" id="timer">--</b>`}</div>
      <div class="hud-r"><span class="hud-rt">${r.pick ? '<b>골라 하기</b>' : `ROUND <b>${r.round}</b>/${r.rounds}`}${r.double ? '<span class="x2">×2</span>' : ''}</span>${DA.homeBtn('hud')}${DA.volSlot()}</div></div>`;
  };
  // ---------- 음량 (어느 화면에서나 오른쪽 위 🔊 버튼) ----------
  // 효과음·음악을 0~10칸으로 따로 조절한다. 7칸이 기본 크기, 0칸은 끔. M 키는 전체 끄기/켜기.
  const VOL_DEF = 7, VOL_MAX = 10;
  const CH = { sfx: { on: 'sound', vol: 'sfxVol', label: '효과음' }, music: { on: 'music', vol: 'musicVol', label: '배경 음악' } };
  Object.values(CH).forEach((c) => { DA.settings[c.vol] = Math.min(VOL_MAX, Math.max(1, Number(DA.store.get(c.vol, VOL_DEF)) || VOL_DEF)); });
  DA.isMuted = () => !DA.settings.sound && !DA.settings.music;
  // 계기판·메뉴에서 음량 버튼이 들어갈 빈자리
  DA.volSlot = () => '<span class="volslot"></span>';
  DA.volLevel = (k) => (DA.settings[CH[k].on] ? DA.settings[CH[k].vol] : 0);
  let volBtn = null, volPanel = null, volPaused = false;
  function saveSound() { Object.values(CH).forEach((c) => { DA.store.set(c.on, DA.settings[c.on]); DA.store.set(c.vol, DA.settings[c.vol]); }); }
  // 설정·음량이 바뀐 뒤: 소리 크기 적용, 음악 켜고 끄기, 버튼 다시 그리기
  DA.soundChanged = (musicToggled) => {
    saveSound(); applyVolume();
    if (musicToggled) {
      // 일시정지(Esc) 중에는 음악을 틀지 않는다. 계속하기를 누르면 다시 나온다.
      if (!DA.settings.music || !DA.paused || volPaused) DA.bgmRefresh();
    }
    renderVol();
    if (DA.onSoundChange) DA.onSoundChange();
  };
  DA.stepVolume = (k, d) => {
    const c = CH[k], wasMusic = DA.settings.music;
    const v = Math.min(VOL_MAX, Math.max(0, DA.volLevel(k) + d));
    DA.settings[c.on] = v > 0;
    if (v > 0) DA.settings[c.vol] = v;
    DA.soundChanged(wasMusic !== DA.settings.music);
    if (k === 'sfx') DA.sfx('coin');
  };
  let beforeMute = null;
  DA.toggleMute = () => {
    const wasMusic = DA.settings.music;
    if (DA.isMuted()) { const b = beforeMute || { sound: true, music: true }; DA.settings.sound = b.sound || !b.music; DA.settings.music = b.music; if (!b.sound && !b.music) DA.settings.sound = DA.settings.music = true; }
    else { beforeMute = { sound: DA.settings.sound, music: DA.settings.music }; DA.settings.sound = false; DA.settings.music = false; }
    DA.soundChanged(wasMusic !== DA.settings.music);
    if (DA.settings.sound) DA.sfx('pick');
    DA.toast(DA.isMuted() ? '🔇 소리를 껐어요 (M 키로 다시 켜기)' : '🔊 소리를 켰어요');
  };
  function renderVol() {
    if (!volBtn) return;
    const quiet = !DA.volLevel('sfx') && !DA.volLevel('music');
    volBtn.classList.toggle('off', quiet);
    volBtn.innerHTML = `<i>${quiet ? '🔇' : '🔊'}</i><span>음량</span>`;
    if (volPanel.classList.contains('hidden')) return;
    const row = (k) => { const v = DA.volLevel(k); return `<div class="vrow"><b>${CH[k].label}</b>
      <button data-vk="${k}" data-d="-1" aria-label="${CH[k].label} 작게">−</button>
      <span class="vbar" data-v="${v}">${Array.from({ length: VOL_MAX }, (_, i) => `<i class="${i < v ? 'on' : ''}"></i>`).join('')}</span>
      <button data-vk="${k}" data-d="1" aria-label="${CH[k].label} 크게">+</button></div>`; };
    volPanel.innerHTML = `<div class="vhead">🔊 음량 조절${volPaused ? '<small>게임 잠깐 멈춤</small>' : ''}<button data-vclose aria-label="닫기">✕</button></div>
      ${row('music')}${row('sfx')}
      <button class="vmute" data-vmute>${DA.isMuted() ? '🔊 소리 다시 켜기' : '🔇 모두 끄기'} (M)</button>`;
  }
  DA.volumeOpen = () => !!volPanel && !volPanel.classList.contains('hidden');
  DA.openVolume = () => {
    if (!volPanel || DA.volumeOpen()) return;
    // 게임 중에 열면 닫을 때까지 게임만 멈춘다 (음악은 들으면서 맞출 수 있게 계속)
    volPaused = DA.inGame && !DA.paused;
    if (volPaused) DA.paused = true;
    volPanel.classList.remove('hidden'); renderVol();
  };
  // resume=false: 게임을 그만두고 나갈 때
  DA.closeVolume = (resume = true) => {
    if (!DA.volumeOpen()) return;
    volPanel.classList.add('hidden');
    if (volPaused && resume && !DA.asking) DA.paused = false;
    volPaused = false;
  };
  window.addEventListener('DOMContentLoaded', () => {
    const stage = DA.$('#stage');
    volBtn = document.createElement('button'); volBtn.id = 'volbtn'; volBtn.title = '음량 조절';
    volPanel = document.createElement('div'); volPanel.id = 'volpanel'; volPanel.className = 'hidden';
    stage.append(volBtn, volPanel);
    // 눌러도 키보드 초점을 가져가지 않아야 Enter·Space가 버튼을 다시 누르지 않는다
    [volBtn, volPanel].forEach((el) => el.addEventListener('mousedown', (e) => e.preventDefault()));
    volBtn.addEventListener('click', (e) => { e.stopPropagation(); DA.audioOn(); if (DA.volumeOpen()) DA.closeVolume(); else DA.openVolume(); });
    volPanel.addEventListener('click', (e) => {
      e.stopPropagation();
      const t = e.target.closest('button'); if (!t) return;
      if (t.dataset.vk) DA.stepVolume(t.dataset.vk, Number(t.dataset.d));
      else if ('vmute' in t.dataset) DA.toggleMute();
      else if ('vclose' in t.dataset) DA.closeVolume();
    });
    // 바깥을 누르면 닫힌다
    // (닫는 그 터치가 게임 입력으로 새지 않게 여기서 멈춘다)
    document.addEventListener('pointerdown', (e) => { if (DA.volumeOpen() && !e.target.closest('#volpanel, #volbtn')) { e.stopPropagation(); DA.closeVolume(); } }, true);
    renderVol();
  });
  document.addEventListener('keydown', (e) => { if (e.code === 'KeyM' && !e.repeat && !DA.onAny && !e.target.closest('input,textarea')) DA.toggleMute(); });
  let lastSec = -1;
  DA.setTime = (left, total) => {
    const sec = Math.ceil(left / 1000);
    const t = DA.$('#timer'), f = DA.$('#tfill');
    if (t && t.textContent !== String(sec)) {
      t.textContent = sec;
      const hud = t.closest('.hud');
      if (hud) hud.classList.toggle('hurry', sec <= 10);
      DA.$('#stage').classList.toggle('hurry', sec <= 10 && sec > 0);
      if (sec <= 5 && sec > 0 && sec !== lastSec) { DA.sfx('tick'); FX.bump(t, 'pulse'); }
      if (sec === 10 && lastSec !== 10) {
        if (DA.feverGame) {
          FX.banner('막판 점수 2배!', { cls: 'small warn', ms: 1300, color: '#ffd23f', sfx: 'fever' });
          DA.$('#stage').classList.add('fever2'); FX.confetti(30);
        } else FX.banner('10초 남았다!', { cls: 'small warn', ms: 1100, color: '#ff6b6b', sfx: 'warn' });
        DA.bgmTempo(1.25);
      }
      lastSec = sec;
    }
    if (f) f.style.width = Math.max(0, (100 * left) / total) + '%';
  };
  // 점수 배수 (막판 10초 2배를 쓰는 오락기에서)
  DA.mult = () => (DA.feverGame && lastSec > 0 && lastSec <= 10 ? 2 : 1);
  // 게임 끝: 큰 글자를 보여 준 뒤 결과로
  DA.finish = (text, cb, color) => {
    DA.handler = null;
    DA.$('#stage').classList.remove('hurry', 'fever2');
    DA.bgm(null);
    FX.banner(text, { ms: 1500, color: color || '#ffd23f', sfx: 'whistle' });
    FX.shake(true);
    FX.rays({ x: 640, y: 330 }, color || '#ffd23f', 1100, 1400);
    FX.ring({ x: 640, y: 330 }, '#fff', 800, 600);
    if (text !== 'TIME UP!') FX.confetti(70);
    DA.after(1500, cb);
  };

  // ---------- 효과음 ----------
  let actx = null, master = null, noiseBuf = null, sfxGain = null, musicGain = null;
  // 7칸(기본)이 원래 크기
  function applyVolume() {
    const s = DA.settings.sfxVol / VOL_DEF, m = DA.settings.musicVol / VOL_DEF;
    if (sfxGain) sfxGain.gain.value = s;
    if (musicGain) musicGain.gain.value = m;
    if (audioEl && !audioEl.viaGain) audioEl.volume = Math.min(1, 0.45 * m);
  }
  DA.audioOn = () => {
    if (!actx) {
      try {
        actx = new (window.AudioContext || window.webkitAudioContext)();
        master = actx.createGain(); master.gain.value = 0.9; master.connect(actx.destination);
        sfxGain = actx.createGain(); sfxGain.connect(master);
        musicGain = actx.createGain(); musicGain.connect(master);
        applyVolume();
        noiseBuf = actx.createBuffer(1, actx.sampleRate * 0.5, actx.sampleRate);
        const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        loadSfx();
      } catch (e) {}
    }
    if (actx && actx.state === 'suspended') actx.resume();
    if (wantBgm && !bgmOn) startBgm();
  };
  ['pointerdown', 'keydown'].forEach((ev) => window.addEventListener(ev, () => DA.audioOn(), { capture: true }));
  function tone(f, dur, o = {}) {
    if (!actx) return;
    const t = actx.currentTime + (o.at || 0);
    const osc = actx.createOscillator(), g = actx.createGain();
    osc.type = o.type || 'square';
    osc.frequency.setValueAtTime(f, t);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + dur);
    const v = o.vol || 0.06;
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    osc.connect(g).connect(o.dest || sfxGain); osc.start(t); osc.stop(t + dur + 0.02);
  }
  function noise(dur, o = {}) {
    if (!actx) return;
    const t = actx.currentTime + (o.at || 0);
    const s = actx.createBufferSource(), g = actx.createGain(), fl = actx.createBiquadFilter();
    s.buffer = noiseBuf; fl.type = o.ftype || 'highpass'; fl.frequency.value = o.freq || 3000;
    g.gain.setValueAtTime(o.vol || 0.05, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    s.connect(fl).connect(g).connect(o.dest || sfxGain); s.start(t); s.stop(t + dur + 0.02);
  }
  const SFX = {
    ok: () => { tone(784, 0.07); tone(1175, 0.14, { at: 0.07 }); },
    bad: () => { tone(330, 0.25, { type: 'sawtooth', to: 110, vol: 0.05 }); noise(0.12, { freq: 800, vol: 0.03 }); },
    coin: () => { tone(988, 0.07); tone(1319, 0.22, { at: 0.07 }); },
    buzz: () => { tone(196, 0.35, { type: 'sawtooth', vol: 0.07 }); tone(392, 0.35, { type: 'square', vol: 0.03 }); },
    tick: () => tone(1400, 0.04, { vol: 0.05 }),
    cnt: () => tone(660, 0.16, { vol: 0.07 }),
    go: () => { tone(880, 0.1); tone(1320, 0.3, { at: 0.08, vol: 0.07 }); },
    start: () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.1, { at: i * 0.06 })); },
    win: () => { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i === 4 ? 0.4 : 0.1, { at: i * 0.08 })); },
    pick: () => tone(900, 0.05, { vol: 0.05 }),
    move: () => tone(600, 0.04, { vol: 0.04, type: 'triangle' }),
    slam: () => { tone(160, 0.25, { type: 'sine', to: 45, vol: 0.2 }); noise(0.15, { freq: 1200, vol: 0.05 }); },
    whoosh: () => noise(0.3, { ftype: 'bandpass', freq: 1500, vol: 0.06 }),
    combo: () => { [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.08, { at: i * 0.04, vol: 0.05 })); },
    rtick: () => tone(1800, 0.02, { vol: 0.04, type: 'triangle' }),
    stamp: () => { tone(120, 0.18, { type: 'sine', to: 50, vol: 0.2 }); noise(0.08, { freq: 2000, vol: 0.05 }); },
    hit: () => { noise(0.1, { freq: 600, ftype: 'lowpass', vol: 0.15 }); tone(220, 0.12, { type: 'sine', to: 80, vol: 0.15 }); },
    pop: () => tone(500, 0.1, { type: 'sine', to: 1200, vol: 0.08 }),
    warn: () => { tone(880, 0.12, { vol: 0.05 }); tone(880, 0.12, { at: 0.18, vol: 0.05 }); },
    whistle: () => { tone(1568, 0.5, { type: 'triangle', vol: 0.08 }); tone(1600, 0.5, { type: 'triangle', vol: 0.05 }); },
    fanfare: () => { [[523, 0], [523, 0.12], [523, 0.24], [784, 0.36], [659, 0.6], [784, 0.72], [1047, 0.84]].forEach(([f, a], i) => tone(f, i === 6 ? 0.6 : 0.11, { at: a, vol: 0.07 })); },
    freeze: () => { tone(2000, 0.3, { type: 'triangle', to: 600, vol: 0.04 }); },
    chain: (n) => { const f = 523 * Math.pow(2, n / 12); tone(f, 0.09, { type: 'triangle', vol: 0.09 }); tone(f * 1.5, 0.12, { type: 'triangle', vol: 0.07, at: 0.06 }); },
    boom: () => { tone(130, 0.7, { type: 'sine', to: 28, vol: 0.32 }); noise(0.5, { ftype: 'lowpass', freq: 900, vol: 0.22 }); noise(0.15, { freq: 2500, vol: 0.08 }); },
    splash: () => { noise(0.35, { ftype: 'bandpass', freq: 900, vol: 0.14 }); noise(0.2, { at: 0.08, ftype: 'bandpass', freq: 2200, vol: 0.07 }); },
    ding: () => { tone(1568, 0.5, { type: 'sine', vol: 0.09 }); tone(2093, 0.6, { type: 'sine', vol: 0.06, at: 0.09 }); },
    shutter: () => { noise(0.04, { freq: 4000, vol: 0.14 }); noise(0.06, { at: 0.08, freq: 2500, vol: 0.12 }); },
    sparkle: () => { [1568, 2093, 2637].forEach((f, i) => tone(f, 0.1, { at: i * 0.045, type: 'sine', vol: 0.06 })); },
    fever: () => { [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, 0.09, { at: i * 0.05, vol: 0.06 })); },
    jump: () => tone(320, 0.14, { type: 'triangle', to: 720, vol: 0.07 }),
    land: () => { noise(0.07, { ftype: 'lowpass', freq: 500, vol: 0.09 }); },
    heart: () => { tone(90, 0.12, { type: 'sine', to: 55, vol: 0.22 }); tone(80, 0.12, { at: 0.17, type: 'sine', to: 50, vol: 0.18 }); },
    pump: () => { noise(0.12, { ftype: 'bandpass', freq: 700, vol: 0.08 }); },
    sizzle: () => { noise(0.28, { freq: 5000, vol: 0.05 }); },
    water: () => { tone(900, 0.07, { type: 'sine', to: 400, vol: 0.06 }); tone(1100, 0.07, { at: 0.08, type: 'sine', to: 500, vol: 0.05 }); },
  };
  // assets/sfx/list.json 에 적힌 효과음 파일이 있으면 그 소리를, 없으면 합성음을 쓴다
  const SBUF = {};
  function loadSfx() {
    try {
      fetch('assets/sfx/list.json').then((r) => (r.ok ? r.json() : [])).then((list) => (list || []).forEach((n) =>
        fetch(`assets/sfx/${n}.mp3`).then((r) => r.arrayBuffer()).then((b) => new Promise((ok, no) => actx.decodeAudioData(b, ok, no))).then((buf) => { SBUF[n] = buf; }).catch(() => {}))).catch(() => {});
    } catch (e) {}
  }
  function playBuf(buf) {
    const s = actx.createBufferSource(), g = actx.createGain();
    s.buffer = buf; g.gain.value = 0.7;
    s.connect(g).connect(sfxGain); s.start();
  }
  DA.sfx = (kind, arg) => {
    if (!DA.settings.sound || !actx) return;
    try { if (SBUF[kind]) playBuf(SBUF[kind]); else (SFX[kind] || SFX.pick)(arg); } catch (e) {}
  };

  // ---------- 배경 음악 (직접 만든 짧은 8비트 반복 곡) ----------
  const m2f = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const SONGS = {
    title: { bpm: 132, lead: [72, 0, 76, 79, 84, 0, 79, 76, 77, 0, 81, 84, 81, 0, 77, 74, 76, 0, 79, 83, 84, 83, 81, 79, 77, 76, 74, 72, 74, 0, 79, 0],
      bass: [48, 55, 48, 55, 53, 60, 53, 60, 52, 59, 52, 59, 55, 62, 55, 62], drum: true },
    game: { bpm: 156, lead: [69, 0, 72, 76, 74, 72, 69, 0, 67, 0, 71, 74, 72, 71, 67, 0, 65, 0, 69, 72, 71, 69, 65, 64, 64, 67, 71, 76, 74, 0, 71, 0],
      bass: [45, 57, 45, 57, 43, 55, 43, 55, 41, 53, 41, 53, 40, 52, 40, 52], drum: true },
    roulette: { bpm: 170, lead: [76, 79, 84, 79, 76, 79, 84, 79, 77, 81, 86, 81, 77, 81, 86, 81],
      bass: [48, 48, 53, 53, 48, 48, 55, 55], drum: true },
    result: { bpm: 112, lead: [79, 0, 84, 0, 83, 81, 79, 0, 77, 0, 81, 0, 79, 77, 76, 0, 74, 0, 77, 0, 76, 74, 72, 0, 74, 76, 77, 79, 84, 0, 0, 0],
      bass: [48, 52, 53, 55, 50, 53, 55, 43, 48, 52, 53, 55, 50, 55, 48, 48], drum: false },
  };
  let wantBgm = null, bgmOn = null, step = 0, nextAt = 0, timer = null, tempo = 1, bgmGain = null;
  // assets/music/<이름>.mp3 파일이 있으면 그 곡을, 없으면 직접 만든 8비트 곡을 튼다
  const FILES = {}; let audioEl = null;
  // assets/music/list.json 예: {"title": "title.mp3", "game": "game.mp3"}
  try { fetch('assets/music/list.json').then((r) => (r.ok ? r.json() : {})).then((m) => { Object.keys(m || {}).forEach((k) => { if (m[k]) FILES[k] = 'assets/music/' + m[k]; }); }).catch(() => {}); } catch (e) {}
  function startBgm() {
    stopBgm();
    if (!actx || !wantBgm || !DA.settings.music) return;
    if (FILES[wantBgm]) {
      bgmOn = wantBgm;
      audioEl = new Audio(FILES[wantBgm]); audioEl.loop = true; audioEl.volume = 0.45; audioEl.playbackRate = tempo;
      // 아이폰은 audio 볼륨을 못 바꾸므로 웹 오디오를 거친다 (파일로 직접 연 경우엔 소리가 안 나서 제외)
      if (/^https?:$/.test(location.protocol)) {
        try { const src = actx.createMediaElementSource(audioEl); src.connect(musicGain); audioEl.viaGain = src; } catch (e) {}
      }
      applyVolume();
      audioEl.play().catch(() => {});
      return;
    }
    bgmOn = wantBgm; step = 0; nextAt = actx.currentTime + 0.08;
    bgmGain = actx.createGain(); bgmGain.gain.value = 0.55; bgmGain.connect(musicGain);
    timer = setInterval(schedule, 40);
  }
  function stopBgm() {
    if (audioEl) { audioEl.pause(); if (audioEl.viaGain) audioEl.viaGain.disconnect(); audioEl = null; }
    if (timer) clearInterval(timer);
    timer = null; bgmOn = null;
    if (bgmGain) { const g = bgmGain; try { g.gain.setTargetAtTime(0, actx.currentTime, 0.05); } catch (e) {} setTimeout(() => g.disconnect(), 300); bgmGain = null; }
  }
  function schedule() {
    const s = SONGS[bgmOn]; if (!s || !actx) return;
    const dur = 60 / s.bpm / 2 / tempo;
    while (nextAt < actx.currentTime + 0.15) {
      const at = nextAt - actx.currentTime;
      const l = s.lead[step % s.lead.length];
      if (l) tone(m2f(l), dur * 0.9, { at, vol: 0.022, dest: bgmGain, type: 'square' });
      if (step % 2 === 0) { const b = s.bass[(step / 2) % s.bass.length]; if (b) tone(m2f(b), dur * 1.8, { at, vol: 0.06, dest: bgmGain, type: 'triangle' }); }
      if (s.drum) {
        if (step % 4 === 0) tone(140, 0.12, { at, type: 'sine', to: 50, vol: 0.12, dest: bgmGain });
        if (step % 4 === 2) noise(0.08, { at, freq: 1500, vol: 0.03, dest: bgmGain });
        noise(0.03, { at, freq: 7000, vol: 0.012, dest: bgmGain });
      }
      step++; nextAt += dur;
    }
  }
  DA.bgm = (name) => {
    tempo = 1;
    if (name === wantBgm && bgmOn === name) return;
    wantBgm = name;
    if (!name) { stopBgm(); return; }
    if (actx && actx.state === 'running') startBgm();
  };
  DA.bgmTempo = (t) => { tempo = t; if (audioEl) audioEl.playbackRate = t; };
  DA.bgmRefresh = () => { if (DA.settings.music) startBgm(); else stopBgm(); };
  DA.pauseBgm = (p) => { if (p) stopBgm(); else if (wantBgm) startBgm(); };
})();
