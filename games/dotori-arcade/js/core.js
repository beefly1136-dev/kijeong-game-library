// 도토리 오락실 공통 기능: 캐릭터, 키 입력, 문제 은행, 소리, 게임 시간
(function () {
  const DA = (window.DA = {});

  DA.CHARS = [
    { id: 'raccoon', name: '뚝이', animal: '너구리', club: '목공반', color: '#F4A259', emoji: '🦝' },
    { id: 'penguin', name: '코코', animal: '펭귄', club: '로봇·코딩반', color: '#6FA8DC', emoji: '🐧' },
    { id: 'otter', name: '반짝', animal: '수달', club: '전기·발명반', color: '#F6D55C', emoji: '🦦' },
    { id: 'squirrel', name: '쌩쌩', animal: '다람쥐', club: '자전거·수송반', color: '#8BC34A', emoji: '🐿️' },
    { id: 'cat', name: '나리', animal: '고양이', club: '요리반', color: '#EF6F6C', emoji: '🐱' },
    { id: 'rabbit', name: '솔솔', animal: '토끼', club: '패션·바느질반', color: '#F7A1C4', emoji: '🐰' },
    { id: 'bear', name: '포근', animal: '곰', club: '주거·인테리어반', color: '#B08968', emoji: '🐻' },
    { id: 'fox', name: '모아', animal: '여우', club: '용돈·경제반', color: '#A68BD8', emoji: '🦊' },
  ];
  // 히든 캐릭터: 캐릭터 선택 화면에서 키보드 T를 누르면 나타난다 (다시 누르면 숨김)
  DA.HIDDEN = [
    { id: 'gijeong', name: '기정T', animal: '선생님', club: '히든 캐릭터', color: '#5B8DEF', emoji: '👨‍🏫', hidden: true },
    { id: 'susan', name: '수산T', animal: '선생님', club: '히든 캐릭터', color: '#3FB68B', emoji: '🧑‍🏫', hidden: true },
  ];
  DA.HOST = { id: 'turtle', name: '거북이 할아버지', emoji: '🐢', color: '#7BC47F' };

  // 플레이어별 키: 보기 1(왼쪽), 보기 2(가운데), 보기 3(오른쪽)
  DA.KEYMAPS = {
    1: [['ArrowLeft', 'ArrowUp', 'ArrowRight']],
    2: [['KeyA', 'KeyW', 'KeyD'], ['ArrowLeft', 'ArrowUp', 'ArrowRight']],
    3: [['KeyQ', 'KeyW', 'KeyE'], ['KeyC', 'KeyV', 'KeyB'], ['KeyI', 'KeyO', 'KeyP']],
  };
  DA.PCOLORS = ['#E76F51', '#2A9D8F', '#7B61FF'];
  DA.keyLabel = (code) => ({ ArrowLeft: '←', ArrowUp: '↑', ArrowRight: '→' }[code] || code.replace('Key', ''));
  DA.keysOf = (p) => DA.KEYMAPS[DA.nPlayers][p].map(DA.keyLabel);

  // ---------- 저장 ----------
  DA.store = {
    get(k, d) { try { const v = localStorage.getItem('dotori.' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('dotori.' + k, JSON.stringify(v)); } catch (e) {} },
    del(k) { try { localStorage.removeItem('dotori.' + k); } catch (e) {} },
  };
  DA.settings = { sound: DA.store.get('sound', true) };

  // ---------- 유틸 ----------
  DA.shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  DA.esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  DA.$ = (sel) => document.querySelector(sel);
  DA.show = (html, bg) => { DA.onTitle = false; const sc = DA.$('#screen'); sc.innerHTML = html; DA.$('#stage').classList.toggle('hudon', !!sc.querySelector('.hud')); if (bg) DA.setBg(bg); sc.classList.remove('scr-in'); void sc.offsetWidth; sc.classList.add('scr-in'); };
  DA.setBg = (name) => { DA.$('#stage').style.backgroundImage = `url("assets/bg/${name}.webp")`; };
  DA.HALL_BG = { 기술: 'hall-tech', 가정: 'hall-home', 흥미: 'hall-fun' };
  DA.sp = (name, size, cls = '') => `<img class="sp ${cls}" src="assets/sp/${name}.webp" alt="" style="width:${size}px;height:${size}px">`;
  DA.toast = (msg, ms = 2200) => {
    const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg;
    DA.$('#stage').appendChild(t); setTimeout(() => t.remove(), ms);
  };
  // 이미지가 있는 것만 <img>로 그림 (없는 파일을 반복 요청하지 않도록 시작할 때 한 번만 확인)
  DA.assetOK = new Set();
  DA.probeAssets = () => {
    const exprs = ['idle', 'happy', 'oops', 'win'];
    const jobs = [];
    [...DA.CHARS, ...DA.HIDDEN, DA.HOST].forEach(ch => exprs.forEach(ex => {
      const src = `assets/char-${ch.id}-${ex}.webp`;
      jobs.push(new Promise(res => { const im = new Image(); im.onload = () => { DA.assetOK.add(src); res(); }; im.onerror = res; im.src = src; }));
    }));
    return Promise.all(jobs);
  };
  DA.avatar = (ch, expr = 'idle', size = 96) => {
    let src = `assets/char-${ch.id}-${expr}.webp`;
    if (!DA.assetOK.has(src)) src = `assets/char-${ch.id}-idle.webp`;
    const img = DA.assetOK.has(src) ? `<img src="${src}" alt="">` : '';
    return `<div class="avatar${size <= 90 ? " sm" : ""}" style="--c:${ch.color};width:${size}px;height:${size}px"><span style="font-size:${Math.round(size * 0.62)}px">${ch.emoji}</span>${img}</div>`;
  };

  // 새 게임 그림: 파일이 있으면 그림, 아직 없으면 대신 그린 모양을 쓴다. (시작할 때 한 번만 확인)
  DA.ART = { bg: ['game-launch', 'game-kitchen', 'game-run', 'game-party', 'game-sumo'],
    sp: ['ln-launcher', 'ln-rocket', 'ln-target', 'rk-pan', 'rk-pancake', 'run-hurdle', 'run-gate-o', 'run-gate-x', 'run-ground', 'run-flag', 'bomb', 'bomb-boom', 'heart'] };
  // assets/art.json 에 적힌 그림만 쓴다 (없는 파일을 요청하지 않도록)
  DA.probeArt = () => fetch('assets/art.json').then((r) => (r.ok ? r.json() : [])).then((list) => (list || []).forEach((p) => DA.assetOK.add('assets/' + p + '.webp'))).catch(() => {});
  // 전신 그림 (테두리 없는 캐릭터 그림). 없으면 동그란 프로필로 대신
  DA.body = (ch, expr = 'idle', h = 140, cls = '') => {
    let src = `assets/char-${ch.id}-${expr}.webp`;
    if (!DA.assetOK.has(src)) src = `assets/char-${ch.id}-idle.webp`;
    return DA.assetOK.has(src) ? `<img class="body ${cls}" src="${src}" alt="" style="height:${h}px;width:auto">` : DA.avatar(ch, expr, Math.round(h * 0.7));
  };
  DA.hasArt = (name) => DA.assetOK.has(`assets/sp/${name}.webp`);
  // 그림 한 장 (없으면 이모지·글자로 대신)
  DA.art = (name, w, fallback, cls = '', h) => DA.hasArt(name)
    ? `<img class="art ${cls}" src="assets/sp/${name}.webp" alt="" style="width:${w}px;${h ? `height:${h}px` : 'height:auto'}">`
    : `<span class="art emo ${cls}" style="font-size:${Math.round(w * 0.8)}px;width:${w}px">${fallback}</span>`;
  // 배경: 그림이 없으면 대신 그라데이션
  DA.setBgArt = (name, css) => {
    const st = DA.$('#stage');
    st.style.backgroundImage = DA.assetOK.has(`assets/bg/${name}.webp`) ? `url("assets/bg/${name}.webp")` : css;
  };

  // ---------- 전체화면 ----------
  DA.fullscreen = () => {
    const d = document, el = d.documentElement;
    const on = d.fullscreenElement || d.webkitFullscreenElement;
    try {
      if (on) (d.exitFullscreen || d.webkitExitFullscreen).call(d);
      else {
        const req = el.requestFullscreen || el.webkitRequestFullscreen;
        if (!req || d.fullscreenEnabled === false) throw new Error('막힘');
        const r = req.call(el); if (r && r.catch) r.catch(() => DA.toast('이 창에서는 전체화면이 막혀 있어요. 브라우저에서 F11을 눌러 주세요.', 3500));
      }
    } catch (e) { DA.toast('이 창에서는 전체화면이 막혀 있어요. 브라우저에서 F11을 눌러 주세요.', 3500); }
  };
  ['fullscreenchange', 'webkitfullscreenchange'].forEach((ev) => document.addEventListener(ev, () => setTimeout(() => window.dispatchEvent(new Event('resize')), 50)));

  // ---------- 화면 크기 맞추기 (1280×720) ----------
  // 터치 기기에서는 화면 양옆에 터치 버튼 자리(DA.railW)를 남긴다
  DA.touchOn = false; DA.railW = 0;
  function fit() {
    const W = window.innerWidth, H = window.innerHeight;
    let R = 0;
    if (DA.touchOn) { const side = (W - (1280 * H) / 720) / 2; R = Math.round(Math.max(112, Math.min(170, side))); }
    const s = Math.min((W - 2 * R) / 1280, H / 720);
    DA.$('#stage').style.transform = `scale(${s})`;
    DA.railW = R;
    if (DA.onFit) DA.onFit(R, s);
  }
  DA.fit = fit;
  window.addEventListener('resize', fit);
  window.addEventListener('load', fit);

  // ---------- 키 입력 ----------
  DA.nPlayers = 2;
  DA.handler = null; // (플레이어 번호, 보기 번호 0~2)
  const BLOCK = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'PageUp', 'PageDown'];
  window.addEventListener('keydown', (e) => DA.key(e));
  // 키보드와 터치 버튼이 같이 쓰는 입력 처리 (e: 키 이벤트 또는 { code } 모양의 가짜 이벤트)
  DA.key = (e) => {
    if (!e.preventDefault) e.preventDefault = () => {};
    if (!e.target || !e.target.closest) e.target = document.body;
    if (DA.asking) { e.preventDefault(); if (e.code === 'Enter' || e.code === 'Space') DA.asking(true); else if (e.code === 'Escape') DA.asking(false); return; }
    if (e.code === 'Escape' && DA.volumeOpen && DA.volumeOpen()) { e.preventDefault(); DA.closeVolume(); return; }
    // "아무 키나" 화면(룰렛·판 결과): 단축키까지 어떤 키든 받는다. Ctrl·⌘ 조합과 F5 같은 브라우저 키는 그대로 둔다.
    if (DA.onAny && !DA.paused && !/^F\d+$/.test(e.code) && !((e.ctrlKey || e.metaKey) && !/^(Control|Meta)/.test(e.code))) {
      e.preventDefault(); if (!e.repeat) DA.onAny(e.code); return;
    }
    if (e.code === 'KeyH' && !e.repeat && !e.target.closest('input,textarea')) { e.preventDefault(); DA.askHome(); return; }
    if (e.code === 'KeyF' && !e.repeat) { e.preventDefault(); DA.fullscreen(); return; }
    if (e.code === 'Escape') { e.preventDefault(); if (DA.inGame) DA.togglePause(); else if (DA.onEsc) DA.onEsc(); return; }
    if (DA.onRaw && !DA.paused && !e.repeat && DA.onRaw(e.code)) { e.preventDefault(); return; }
    const map = DA.KEYMAPS[DA.nPlayers] || [];
    for (let p = 0; p < map.length; p++) {
      const c = map[p].indexOf(e.code);
      if (c >= 0) {
        e.preventDefault();
        if (e.repeat || DA.paused) return;
        if (DA.handler) { DA.handler(p, c); if (DA.inGame) DA.pressKey(DA.keyLabel(e.code)); }
        return;
      }
    }
    if (BLOCK.includes(e.code)) e.preventDefault();
    if ((e.code === 'Enter' || e.code === 'Space') && DA.onEnter && !DA.paused) DA.onEnter();
  };

  DA.pressKey = (label) => {
    document.querySelectorAll('.game .hk, .game .tkey').forEach((k) => {
      if (k.textContent !== label) return;
      k.classList.remove('pressed'); void k.offsetWidth; k.classList.add('pressed');
    });
  };

  // ---------- 게임 시간 (일시정지 가능) ----------
  DA.gameTime = 0; DA.loopFn = null; DA.paused = false; DA.inGame = false;
  let timers = []; let last = 0;
  DA.after = (ms, fn) => { const t = { at: DA.gameTime + ms, fn }; timers.push(t); return t; };
  DA.cancel = (t) => { timers = timers.filter((x) => x !== t); };
  DA.stopGame = () => { if (DA.closeVolume && DA.inGame) DA.closeVolume(false); const sg = DA.$('#stage'); if (sg) sg.classList.remove('hurry', 'fever2'); DA.feverGame = false; DA.freeze = 0; DA.loopFn = null; timers = []; DA.handler = null; DA.inGame = false; DA.paused = false; DA.onRaw = null; DA.onAny = null; };
  function frame(t) {
    const dt = Math.min(100, t - (last || t)); last = t;
    if (!DA.paused && DA.freeze > 0) DA.freeze -= dt;
    else if (!DA.paused) {
      DA.gameTime += dt;
      if (timers.length) {
        const due = timers.filter((x) => x.at <= DA.gameTime);
        if (due.length) { timers = timers.filter((x) => x.at > DA.gameTime); due.forEach((x) => x.fn()); }
      }
      if (DA.loopFn) DA.loopFn(dt, DA.gameTime);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // ---------- 어디서든 처음 화면으로 ----------
  DA.homeBtn = (cls = '') => `<button class="homebtn ${cls}" data-home title="처음 화면으로 (H)">🏠<span>처음으로</span></button>`;
  DA.asking = null;
  DA.askHome = () => {
    if (DA.asking || DA.onTitle) return;
    if (DA.closeVolume) DA.closeVolume();
    const wasPaused = DA.paused;
    if (!wasPaused) { DA.paused = true; DA.pauseBgm && DA.pauseBgm(true); }
    const box = document.createElement('div');
    box.className = 'homeask';
    box.innerHTML = `<div class="panel"><h2>🏠 처음 화면으로 갈까요?</h2><p>지금 하던 게임 기록은 사라져요.</p>
      <div class="prow"><button class="btn go" id="hyes">네, 처음으로 (Enter)</button><button class="btn" id="hno">아니요 (Esc)</button></div></div>`;
    DA.$('#stage').appendChild(box);
    DA.asking = (yes) => {
      box.remove(); DA.asking = null;
      if (yes) { DA.paused = false; DA.$('#overlay').classList.add('hidden'); DA.stopGame(); DA.goHome(); }
      else if (!wasPaused) { DA.paused = false; DA.pauseBgm && DA.pauseBgm(false); }
    };
    box.querySelector('#hyes').onclick = (e) => { e.stopPropagation(); DA.asking(true); };
    box.querySelector('#hno').onclick = (e) => { e.stopPropagation(); DA.asking(false); };
    DA.sfx && DA.sfx('pick');
  };
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-home]'); if (b) { e.stopPropagation(); e.preventDefault(); DA.askHome(); } }, true);

  DA.togglePause = () => {
    const ov = DA.$('#overlay');
    DA.paused = !DA.paused;
    DA.pauseBgm && DA.pauseBgm(DA.paused);
    if (DA.paused) {
      const draw = () => {
        ov.innerHTML = `<div class="panel pausebox"><h2>PAUSE</h2>
        <button class="btn go" id="resume">계속하기 (Esc)</button>
        <div class="prow"><button class="btn small ${DA.settings.sound ? 'on' : ''}" id="psnd">효과음 ${DA.settings.sound ? 'ON' : 'OFF'}</button>
        <button class="btn small ${DA.settings.music ? 'on' : ''}" id="pmus">음악 ${DA.settings.music ? 'ON' : 'OFF'}</button></div>
        <button class="btn" id="tohome">처음 화면으로</button>
        <div class="note">처음 화면으로 가면 이번 게임 기록은 사라집니다.</div></div>`;
        DA.$('#resume').onclick = () => DA.togglePause();
        DA.$('#psnd').onclick = () => { DA.settings.sound = !DA.settings.sound; DA.soundChanged(); };
        DA.$('#pmus').onclick = () => { DA.settings.music = !DA.settings.music; DA.soundChanged(true); };
        DA.$('#tohome').onclick = () => { DA.paused = false; ov.classList.add('hidden'); DA.stopGame(); DA.goHome(); };
      };
      draw();
      // 음량 버튼이나 M 키로 바꿔도 여기 ON/OFF 글자가 맞게
      DA.onSoundChange = () => { if (DA.paused && ov.querySelector('.pausebox')) draw(); };
      ov.classList.remove('hidden');
    } else ov.classList.add('hidden');
  };

  // ---------- 문제 은행 ----------
  DA.parseCSV = (text) => {
    text = String(text).replace(/^﻿/, '');
    const rows = []; let row = [], f = '', q = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (q) {
        if (ch === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += ch;
      } else if (ch === '"') q = true;
      else if (ch === ',') { row.push(f); f = ''; }
      else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(f); rows.push(row); row = []; f = ''; }
      else f += ch;
    }
    if (f !== '' || row.length) { row.push(f); rows.push(row); }
    return rows.filter((r) => r.some((x) => x.trim() !== ''));
  };
  DA.validQ = (q) => {
    if (!q.text || !['기술', '가정'].includes(q.area)) return false;
    if (q.type === '객관식' || q.type === '용어') return q.opts.every(Boolean) && ['1', '2', '3'].includes(q.ans);
    if (q.type === 'OX') return ['O', 'X'].includes(q.ans);
    if (q.type === '순서') return q.opts.every(Boolean);
    if (q.type === '분류') {
      const c = q.text.split('|'), a = q.ans.split('|');
      const n = q.opts[2] ? 3 : 2; // 보기3을 비우면 두 바구니로 분류
      return c.length >= 3 && c.length === a.length && q.opts[0] && q.opts[1] && a.every((x) => Number(x.trim()) >= 1 && Number(x.trim()) <= n);
    }
    return false;
  };
  DA.buildBank = (csvText) => {
    const rows = DA.parseCSV(csvText);
    if (!rows.length) throw new Error('파일이 비어 있습니다.');
    const h = rows[0].map((s) => s.trim());
    const need = ['영역', '단원', '유형', '문제', '보기1', '보기2', '보기3', '정답'];
    const miss = need.filter((k) => h.indexOf(k) < 0);
    if (miss.length) throw new Error('첫 줄에 이 제목이 없습니다: ' + miss.join(', '));
    const bank = [], bad = [];
    rows.slice(1).forEach((r, i) => {
      const g = (k) => (h.indexOf(k) >= 0 ? (r[h.indexOf(k)] || '').trim() : '');
      const q = { book: g('교재') || '사용자', area: g('영역'), unit: g('단원'), type: g('유형'), text: g('문제'), opts: [g('보기1'), g('보기2'), g('보기3')], ans: g('정답').toUpperCase(), exp: g('해설') };
      q.key = q.type + '|' + q.text;
      if (DA.validQ(q)) bank.push(q); else bad.push(i + 2);
    });
    return { bank, bad };
  };
  DA.loadBank = () => {
    const custom = DA.store.get('customCSV', null);
    if (custom) {
      try { const r = DA.buildBank(custom.text); if (r.bank.length) { DA.bank = r.bank; DA.bankName = custom.name; return; } } catch (e) {}
    }
    DA.bank = DA.buildBank(window.DOTORI_CSV || '').bank;
    DA.bankName = '기본 문제 (미래엔 기술·가정 ①권 Ⅲ·Ⅳ단원, ②권)';
  };
  // 문제 범위: 'all' 또는 교재 이름('①권', '②권'). 사용자 CSV는 범위와 상관없이 모두 씀
  DA.scope = 'all';
  const inScope = (q) => DA.scope === 'all' || q.book === '사용자' || q.book === DA.scope;
  DA.books = () => [...new Set(DA.bank.map((q) => q.book))].filter((b) => b !== '사용자').sort();
  DA.filter = (area, types) => DA.bank.filter((q) => types.includes(q.type) && (area === '섞기' || q.area === area) && inScope(q));
  DA.count = (area, types) => DA.filter(area, types).length;

  const used = new Set();
  DA.pick = (area, types, n) => {
    const list = DA.filter(area, types);
    let fresh = list.filter((q) => !used.has(q.key));
    if (fresh.length < n) { list.forEach((q) => used.delete(q.key)); fresh = list.slice(); }
    const out = DA.shuffle(fresh).slice(0, n);
    out.forEach((q) => used.add(q.key));
    return out;
  };

  DA.qText = (q) => (q.type === '용어' ? `‘${q.text}’의 뜻은?` : q.text);

  // 받침에 맞는 조사 (한글이 아니면 둘 다 적는다)
  DA.josa = (word, a = '은', b = '는') => {
    const c = String(word).replace(/[\s)\]’'"]+$/, '').slice(-1).charCodeAt(0) - 0xac00;
    return c >= 0 && c < 11172 ? (c % 28 ? a : b) : `${a}(${b})`;
  };
  // 문제의 해설 (다시 보기에서 쓴다)
  DA.explain = (text) => { const q = (DA.bank || []).find((x) => x.exp && DA.qText(x) === text); return q ? q.exp : ''; };

  // 화면에 보여 줄 보기 3개 (객관식은 순서를 섞고, OX는 왼쪽 O, 오른쪽 X)
  DA.view = (q) => {
    if (q.type === 'OX') {
      return { labels: ['O', '', 'X'], off: [false, true, false], correct: q.ans === 'O' ? 0 : 2, answer: q.ans };
    }
    const order = DA.shuffle([0, 1, 2]);
    const ci = parseInt(q.ans, 10) - 1;
    return { labels: order.map((i) => q.opts[i]), off: [false, false, false], correct: order.indexOf(ci), answer: q.opts[ci] };
  };
  DA.optsHTML = (v, keys, mark) =>
    `<div class="opts">${v.labels.map((l, i) => {
      const cls = v.off[i] ? 'off' : mark && mark.good === i ? 'good' : mark && mark.bad === i ? 'bad' : '';
      return `<div class="opt ${cls}"><span class="k">${keys[i]}</span><span>${DA.esc(l)}</span></div>`;
    }).join('')}</div>`;
})();
