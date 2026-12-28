'use strict';
// =====================================================================
//  강호유랑 — main: 게임 루프 · 카메라 · 판정 · 라운드 흐름 · 장면 전환
// =====================================================================
(function (G) {
  const { lerp, clamp, rand } = G;
  const STEP = 1000 / 60, LW = 1400, LH = 1250, LFOOT = 1000;

  class Camera {
    constructor() { this.x = G.WORLD_W / 2; this.y = 0; this.z = 1; this.sx = 0; this.sy = 0; this.shakeA = 0; this.boost = 1; this.kx = 0; this.ky = 0; }
    reset() { this.x = G.WORLD_W / 2; this.y = 0; this.z = 1; this.shakeA = 0; this.boost = 1; this.kx = 0; this.ky = 0; }
    // 타격 방향으로 화면을 툭 민다 (멈춘 동안은 밀린 채로, 풀리면 되돌아온다)
    kick(dx, dy) { this.kx = dx; this.ky = dy; }
    tickShake(frozen) {
      this.shakeA *= 0.86;
      if (!frozen) { this.kx *= 0.72; this.ky *= 0.72; }
      this.sx = (Math.random() - 0.5) * 2 * this.shakeA + this.kx; this.sy = (Math.random() - 0.5) * 2 * this.shakeA + this.ky;
    }
    update(a, b, frozen) {
      const mid = (a.x + b.x) / 2, dist = Math.abs(a.x - b.x);
      const tz = clamp(1750 / (dist + 700), 0.84, 1.12) * this.boost;
      this.z = lerp(this.z, tz, 0.07);
      const half = G.W / 2 / this.z;
      this.x = lerp(this.x, clamp(mid, half, G.WORLD_W - half), 0.12);
      this.y = lerp(this.y, Math.min(0, Math.min(a.y, b.y) + 160) * 0.45, 0.08);
      this.tickShake(frozen);
    }
    apply(ctx, k, ox = 0, oy = 0) { const z = this.z; ctx.setTransform(k * z, 0, 0, k * z, k * (G.W / 2 - this.x * z + this.sx - ox), k * (G.SCREEN_GROUND - this.y * z + this.sy - oy)); }
    toScreen(wx, wy) { return [G.W / 2 + (wx - this.x) * this.z + this.sx, G.SCREEN_GROUND + (wy - this.y) * this.z + this.sy]; }
  }

  G.Game = class {
    constructor(canvas) {
      this.cv = canvas; this.ctx = canvas.getContext('2d');
      this.cam = new Camera(); this.fx = new G.FX(); this.ui = new G.UI(this);
      this.layers = [G.makeCanvas(10, 10), G.makeCanvas(10, 10)]; this.afterPool = []; this.afterIdx = 0;
      this.scene = 'loading'; this.loadP = 0; this.fade = 1;
      this.titleMenu = { sel: 0, items: [] }; this.runDiff = 1;
      this.resultMenu = { sel: 0, items: [{ label: '다시 겨루기' }, { label: '문파 다시 고르기' }, { label: '처음으로' }] };
      this.sel = null; this.mode = 'solo'; this.level = 1; this.wins = [0, 0]; this.round = 1;
      this.hitstop = 0; this.slow = 0; this.flash = 0; this.cutin = null; this.banner = null; this.projs = [];
      this.resize(); addEventListener('resize', () => this.resize());
      addEventListener('orientationchange', () => setTimeout(() => this.resize(), 250));
      // 다른 앱 · 탭으로 넘어가면 싸움을 멈추고 소리도 끈다
      document.addEventListener('visibilitychange', () => {
        const a = G.audio.ctx;
        if (document.hidden) { if (!this.pz && this.canPause()) this.openPause(); if (a && a.state === 'running') a.suspend(); }
        else { if (a && a.state === 'suspended') a.resume(); this.last = performance.now(); this.acc = 0; }
      });
      G.touch.init(canvas, this);
      this.last = performance.now(); this.acc = 0;
      requestAnimationFrame((t) => this.loop(t));
    }
    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, G.isTouch ? 1.5 : 2);
      // 아이폰 노치 · 홈 막대 자리(safe area)를 빼고 맞춘다
      const bs = getComputedStyle(document.body), pad = (k) => parseFloat(bs[k]) || 0;
      const aw = innerWidth - pad('paddingLeft') - pad('paddingRight'), ah = innerHeight - pad('paddingTop') - pad('paddingBottom');
      const s = Math.min(aw / G.W, ah / G.H), cw = Math.round(G.W * s), ch = Math.round(G.H * s);
      this.cv.style.width = cw + 'px'; this.cv.style.height = ch + 'px';
      const dp = Math.min(dpr, [1280, 1700, 2560][G.lv] / Math.max(1, cw)); // 4K 화면에서도 가로 2560 넘게 그리지 않는다
      this.cv.width = Math.max(1, Math.round(cw * dp)); this.cv.height = Math.max(1, Math.round(ch * dp));
      this.k = this.cv.width / G.W;
      this.lk = Math.min(this.k, G.isTouch ? 1 : 1.6);
      for (const l of this.layers) { l.width = Math.ceil(LW * this.lk); l.height = Math.ceil(LH * this.lk); }
      this.afterPool = [];
    }
    async boot() {
      G.buildTextures();
      await G.loadImages((p) => (this.loadP = p * 0.9));
      try { await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 2500))]); await Promise.race([Promise.all([document.fonts.load(`900 70px 'Noto Serif KR'`, '酒氷'), document.fonts.load(`70px 'Nanum Brush Script'`, Object.values(G.SECTS).map((s) => s.name + s.title + s.skills.map((k) => k.name).join('')).join(''))]), new Promise((r) => setTimeout(r, 2500))]); } catch (e) { /* 글꼴 없이 진행 */ }
      this.stages = { ch1: new G.Stage('ch1', '저잣거리') }; this.stage = this.stages.ch1; this.loadP = 1;
      this.run = new G.Run(this);
      this.toTitle();
    }
    getStage(key, name) { if (!this.stages[key]) this.stages[key] = new G.Stage(key, name); return this.stages[key]; }

    // =========================================================== 장면 전환
    go(scene) {
      this.scene = scene; this.fade = 1; G.touch.inFight = scene === 'fight';
      if (scene === 'records') G.need(Object.values(G.ENDINGS || {}).map((e) => e.img));
    }
    // 이번 판에 쓸 큰 그림(아틀라스 · 컷인 · 마무리 컷신 · 필살 이펙트 · 배경)을 받아 둔다
    fightAssets() {
      const L = [];
      for (const f of this.fighters) { const s = f.sect, sp = s.sprite || s.key; L.push('atl/' + sp, 'mf/' + sp, s.img && s.img.cutin, 'ko_' + sp, 'ko_boss_' + sp, s.ultFx); }
      return L.concat(this.stage.imgs || []).filter(Boolean);
    }
    prepareAssets() {
      const L = this.fightAssets(); G.trimAtlases(L);
      const warm = () => { for (const f of this.fighters) G.vfxart.need(f.sect); if (G.morph.ok) for (const f of this.fighters) G.morph.warm(f.sect.sprite || f.sect.key); };
      if (G.ready(L)) { this.assetWait = false; warm(); return; }
      const tok = this.assetTok = (this.assetTok || 0) + 1; this.assetWait = true;
      G.need(L).then(() => { G.trimAtlases(L); if (this.assetTok === tok) { this.assetWait = false; warm(); } });
    }
    // 고르는 중인 문파 그림을 미리 받아 둔다
    prefetchList(keys) { return keys.map((k) => { const s = G.SECTS[k]; return s ? ['atl/' + (s.sprite || s.key), 'mf/' + (s.sprite || s.key), s.img.cutin, 'ko_' + (s.sprite || s.key), s.ultFx] : []; }).flat(); }
    prefetch(keys) { G.need(this.prefetchList(keys)); if (keys.includes('binggung')) G.vfxart.need(G.SECTS.binggung); } // 얼음은 굽는 데 몇 초 걸려 고를 때부터 준비한다
    toTitle() {
      this.runFight = null; this.toast = null; this.tut = null; this.stage = this.stages.ch1; this.story = null; this.prac = null; this.trial = null; this.pracAI = null;
      const rec = G.Records.get();
      this.titleMenu.items = [
        { label: '복수행', act: 'run', note: '본편' },
        ...(G.Run.hasSave() ? [{ label: '이어하기', act: 'cont', note: G.Run.saveSummary() }] : []),
        ...(G.Run.hanTotal() > 0 || Object.keys(G.Meta.get()).length ? [{ label: '한의 사당', act: 'shrine', note: `쌓인 한 ${G.Run.hanTotal()}` }] : []),
        { label: '수련', act: 'tutorial', note: rec.tutorial ? '' : '처음이라면 여기부터' },
        { label: '문파 이야기', act: 'story', note: '문파마다 네 판' },
        { label: '빠른 비무', act: 'solo' },
        { label: '둘이서 비무', act: 'versus', disabled: G.touchUI, note: G.touchUI ? '노트북 전용' : '' },
        { label: '연습', act: 'practice', note: '허수아비 · 판정 보기' },
        { label: '콤보 과제', act: 'trial', note: '연계 익히기' },
        { label: '기록', act: 'records' },
        { label: '조작 안내', act: 'controls' },
      ];
      this.titleMenu.sel = G.Run.hasSave() ? 1 : rec.tutorial ? 0 : this.titleMenu.items.findIndex((it) => it.act === 'tutorial'); this.cam.reset(); this.go('title'); G.audio.startMusic('title');
    }
    toSelect(mode) { this.mode = mode; this.sel = { mode, order: G.selectOrder(mode), step: 0, cur: [0, 1], ready: [false, false], level: Math.min(2, this.level), diff: this.runDiff }; this.go('select'); G.audio.startMusic('title'); }
    menuPick(i) {
      G.audio.play('select');
      if (this.scene === 'title') {
        const it = this.titleMenu.items[i]; this.titleMenu.sel = i;
        if (it.disabled) { G.audio.play('deny'); return; }
        if (it.act === 'controls') this.go('controls');
        else if (it.act === 'records') this.go('records');
        else if (it.act === 'tutorial') this.startTutorial();
        else if (it.act === 'cont') this.run.continueRun();
        else if (it.act === 'shrine') this.run.openShrine();
        else this.toSelect(it.act);
        if (G.isTouch && document.documentElement.requestFullscreen && !document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => {});
      } else if (this.scene === 'fight' && this.fstate === 'result') {
        if (i === 0) this.startMatch(); else if (i === 1) this.toSelect(this.mode); else this.toTitle();
      }
    }
    back() {
      G.audio.play('move');
      if (this.scene === 'controls' || this.scene === 'records') this.toTitle();
      else if (this.scene === 'select') {
        const s = this.sel;
        if (s.mode !== 'versus' && s.step > 0) s.step--; else if (s.mode === 'versus' && (s.ready[0] || s.ready[1])) s.ready = [false, false]; else this.toTitle();
      }
    }
    selectTap(i) {
      const s = this.sel;
      if (s.mode !== 'versus') {
        if (s.step >= G.levelStep(s)) return;
        if (s.cur[s.step] === i) this.selectConfirm(s.step); else { s.cur[s.step] = i; G.audio.play('move'); }
      } else { const p = s.ready[0] ? 1 : 0; if (s.cur[p] === i) this.selectConfirm(p); else { s.cur[p] = i; G.audio.play('move'); } }
    }
    selectLevel(i) { if (this.sel.mode === 'run') { this.sel.diff = i; this.runDiff = i; } else { this.sel.level = i; this.level = i; } this.selectConfirm(); }
    selectConfirm(p = 0) {
      const s = this.sel;
      if (s.mode === 'run') {
        const k = s.order[s.cur[0]];
        if (G.SECTS[k].locked) { G.audio.play('deny'); return; }
        if (s.step === 0) { G.audio.play('select'); s.step = 1; return; }
        this.runDiff = s.diff; G.audio.play('select'); this.run.newRun(k, s.diff); return;
      }
      if (s.mode === 'trial' || s.mode === 'story') {
        const k = s.order[s.cur[0]];
        if (G.SECTS[k].locked) { G.audio.play('deny'); return; }
        G.audio.play('select'); if (s.mode === 'trial') this.startTrial(k); else this.startStory(k); return;
      }
      if (s.mode === 'practice' && s.step === 1) {
        const k = s.order[s.cur[1]];
        if (G.SECTS[k].locked) { G.audio.play('deny'); return; }
        G.audio.play('select'); this.mode = 'solo'; this.startPractice(s.order[s.cur[0]], k); return;
      }
      if (s.mode === 'solo' || s.mode === 'practice') {
        if (s.step === 2) { this.level = s.level; G.audio.play('select'); this.sel1 = [s.order[s.cur[0]], s.order[s.cur[1]]]; this.startMatch(); return; }
        const k = s.order[s.cur[s.step]];
        if (G.SECTS[k].locked) { G.audio.play('deny'); return; }
        G.audio.play('select'); s.step++;
      } else {
        const k = s.order[s.cur[p]];
        if (G.SECTS[k].locked) { G.audio.play('deny'); return; }
        s.ready[p] = true; G.audio.play('select');
        if (s.ready[0] && s.ready[1]) { this.sel1 = [s.order[s.cur[0]], s.order[s.cur[1]]]; this.startMatch(); }
      }
    }
    onTap(x, y, kind) {
      this.lastTapX = x;
      if (this.pz) { this.ui.tap(x, y); return; }
      if (kind === 'pause') { this.openPause(); return; }
      this.ui.tap(x, y);
    }

    // =========================================================== 멈춤 (전투 · 복수행 어디서나)
    canPause() { return (this.scene === 'fight' && this.fstate !== 'result' && this.fstate !== 'versus') || (this.scene === 'run' && this.run.screen !== 'ending' && !!this.run.r); }
    openPause() {
      if (!this.canPause() || this.pz) return;
      this.pz = { screen: 'menu', sel: 0 }; G.audio.play('select');
    }
    pauseItems() {
      const inRunFight = this.scene === 'fight' && this.runFight, inRun = this.scene === 'run';
      const items = [{ label: '계속하기', fn: () => this.closePause() }, { label: '소리 설정', fn: () => { this.pz = { screen: 'sound', sel: 0 }; } }, { label: '조작 안내', fn: () => { this.pz = { screen: 'controls', sel: 0 }; } }];
      if (this.tut && !this.tut.finished) items.splice(1, 0, { label: '이 단계 건너뛰기', fn: () => { this.pz = null; this.tutNext(true); } });
      if (this.trial && !this.trial.finished) items.splice(1, 0, { label: '이 과제 건너뛰기', fn: () => { this.pz = null; this.trialNext(); } }, { label: '위치 초기화', fn: () => { this.pz = null; this.pracReset(); } });
      if (this.prac) {
        const z = this.prac, N = this.pracDummyNames;
        items.splice(1, 0,
          { label: `허수아비: ${N[z.dummy]}`, note: '← → 로 바꾸기', fn: () => { z.dummy = (z.dummy + 1) % N.length; this.pracAI = null; }, adj: (d) => { z.dummy = (z.dummy + N.length + d) % N.length; this.pracAI = null; } },
          { label: `판정 보기: ${z.boxes ? '켬' : '끔'}`, fn: () => { z.boxes = !z.boxes; }, adj: () => { z.boxes = !z.boxes; } },
          { label: `내공 무한: ${z.infQi ? '켬' : '끔'}`, fn: () => { z.infQi = !z.infQi; }, adj: () => { z.infQi = !z.infQi; } },
          { label: '위치 초기화', fn: () => { this.pz = null; this.pracReset(); } });
      }
      if (G.fs.show()) items.push({ label: G.fs.on() ? '전체 화면 끄기' : '전체 화면', fn: () => { G.fs.toggle(); } });
      if (inRun) items.push({ label: '저장하고 처음으로', note: '지도에서 이어할 수 있다', fn: () => { this.pz = null; this.run.save(); this.toTitle(); } });
      else if (inRunFight) items.push({ label: '처음으로', note: '이 전투 직전부터 이어할 수 있다', fn: () => { this.pz = null; this.toTitle(); } });
      else items.push({ label: '처음으로', fn: () => { this.pz = null; this.toTitle(); } });
      return items;
    }
    closePause() { this.pz = null; G.audio.play('move'); }
    soundRows() {
      const A = G.audio;
      return [
        { label: '배경 음악', kind: 'mus', get: () => A.musVol },
        { label: '효과음', kind: 'sfx', get: () => A.sfxVol },
        { label: '소리', toggle: true, get: () => !A.muted },
        { label: '돌아가기', back: true },
      ];
    }
    soundAdjust(row, d) {
      const A = G.audio;
      if (row.kind) { A.setVol(row.kind, row.get() + d * 0.1); if (row.kind === 'sfx') A.play('hitL'); }
      else if (row.toggle) A.setMute(!A.muted);
    }
    stepPause() {
      const I = G.input, MK = G.MENU_KEYS, z = this.pz;
      if (z.screen === 'menu') {
        const it = this.pauseItems(), n = it.length;
        if (I.any(MK.up)) { z.sel = (z.sel + n - 1) % n; G.audio.play('move'); }
        if (I.any(MK.down)) { z.sel = (z.sel + 1) % n; G.audio.play('move'); }
        if (it[z.sel].adj && (I.any(MK.left) || I.any(MK.right))) { G.audio.play('move'); it[z.sel].adj(I.any(MK.left) ? -1 : 1); }
        if (I.any(MK.ok)) { G.audio.play('select'); it[z.sel].fn(); }
        else if (I.any(['Escape', 'KeyP', 'Backspace'])) this.closePause();
      } else if (z.screen === 'sound') {
        const rows = this.soundRows(), n = rows.length, row = rows[z.sel];
        if (I.any(MK.up)) { z.sel = (z.sel + n - 1) % n; G.audio.play('move'); }
        if (I.any(MK.down)) { z.sel = (z.sel + 1) % n; G.audio.play('move'); }
        if (I.any(MK.left)) this.soundAdjust(row, -1);
        if (I.any(MK.right)) this.soundAdjust(row, 1);
        if (I.any(MK.ok)) { if (row.back) this.pz = { screen: 'menu', sel: 1 }; else if (row.toggle) this.soundAdjust(row, 1); }
        if (I.any(['Escape', 'Backspace', 'KeyX'])) { this.pz = { screen: 'menu', sel: 1 }; G.audio.play('move'); }
      } else if (z.screen === 'controls') {
        if (I.any(MK.ok) || I.any(MK.back)) { this.pz = { screen: 'menu', sel: 2 }; G.audio.play('move'); }
      }
    }

    // =========================================================== 수련 (튜토리얼)
    tutSteps() {
      const T = G.touchUI;
      return [
        { title: '걷기', how: T ? '왼쪽 화면을 좌우로 끌어 걷는다' : '← → 로 걷는다', ok: (t) => t.dist > 420 },
        { title: '도약', how: T ? '왼쪽 화면을 위로 끌어 뛰어오른다' : '↑ 로 뛰어오른다', ok: (t) => t.air },
        { title: '3연계', how: T ? '사형 가까이에서 「공격」을 맞히며 연타한다' : '사형 가까이에서 Z 를 맞히며 연타한다', ok: (t) => t.moves.has('FIN') },
        { title: '띄우기 마무리', how: T ? '연타하면서 막대를 위로 끌고 있으면 마지막 한 방이 상대를 띄운다' : '연타하면서 ↑ 를 누르고 있으면 마지막 한 방이 상대를 띄운다', ok: (t) => t.moves.has('FINU') },
        { title: '쓰러뜨리기 마무리', how: T ? '연타하면서 막대를 아래로 끌고 있으면 마지막 한 방이 상대를 넘어뜨린다' : '연타하면서 ↓ 를 누르고 있으면 마지막 한 방이 상대를 넘어뜨린다', ok: (t) => t.moves.has('FIND') },
        { title: '초식', how: T ? '「초식」, 그리고 앞으로 끌며 「초식」 — 두 초식을 모두 써 본다' : 'X 는 첫째 초식, 앞(→) + X 는 둘째 초식 — 둘 다 써 본다', ok: (t) => t.moves.has('S1') && t.moves.has('S2') },
        { title: '서서 막기', how: T ? '사형이 올려 벤다. 「막기」를 누르고 서서 막는다 (3번)' : '사형이 올려 벤다. C 를 누르고 서서 막는다 (3번)', foe: 'high', ok: (t) => t.blocks.filter((l) => l === 'high').length >= 3, count: (t) => t.blocks.filter((l) => l === 'high').length },
        { title: '앉아 막기', how: T ? '사형이 발을 쓸어 벤다. 막대를 아래로 끌고 「막기」 (3번)' : '사형이 발을 쓸어 벤다. ↓ + C 로 앉아 막는다 (3번)', foe: 'low', ok: (t) => t.blocks.filter((l) => l === 'low').length >= 3, count: (t) => t.blocks.filter((l) => l === 'low').length },
        { title: '필살', how: T ? '내공이 가득 찼다. 빛나는 「필살」을 누른다' : '내공이 가득 찼다. Z + X 를 함께 누른다', qi: true, ok: (t) => t.moves.has('ULT') },
      ];
    }
    startTutorial() {
      const me = G.SECTS[G.SECT_ORDER[0]], bro = Object.assign({}, G.SECTS.jongnam, { name: '사형', title: '수련 상대' });
      this.runFight = null; this.mode = 'solo'; this.ai = null;
      this.f1 = new G.Fighter(me.key, 0); this.f2 = new G.Fighter(bro, 1); this.fighters = [this.f1, this.f2];
      this.pads = [new G.Pad('solo', true), null];
      this.stage = this.stages.ch1; this.wins = [0, 0]; this.round = 1; this.fx.clear(); this.prepareAssets();
      this.go('fight'); this.startRound(); G.audio.startMusic('fight');
      this.tut = { i: 0, t: 0, dist: 0, air: false, moves: new Set(), blocks: [], lastX: null, okT: 0, finished: false, endT: 0, foeT: 0 };
    }
    onMoveStart(f, key) { if (this.tut && f === this.f1) this.tut.moves.add(key); }
    tutNext(skip) {
      const t = this.tut, steps = this.tutSteps();
      t.i++; t.t = 0; t.dist = 0; t.air = false; t.moves = new Set(); t.blocks = []; t.okT = skip ? 0 : 60;
      if (t.i >= steps.length) {
        t.finished = true; t.endT = 0;
        G.Records.add((rc) => { rc.tutorial = true; });
        this.setBanner('수련 완료', '이제 복수행에 나설 때다', 160, '#a3241a', false); G.audio.play('gong');
      } else if (!skip) { G.audio.play('petal'); this.fx.text(this.f1.x, this.f1.y - 420, '좋다!', '#a3241a', 90); }
    }
    stepTutorial() {
      const t = this.tut, f1 = this.f1, f2 = this.f2, steps = this.tutSteps();
      this.timer = 60 * 60; f2.hp = f2.lagHp = f2.hpMax; if (f1.hp < f1.hpMax) f1.hp = f1.hpMax;
      if (t.okT > 0) t.okT--;
      if (t.finished) { if (++t.endT > 200) this.toTitle(); return; }
      if (this.fstate !== 'fight') return;
      t.t++;
      if (t.lastX != null) t.dist += Math.abs(f1.x - t.lastX); t.lastX = f1.x;
      if (f1.y < -100) t.air = true;
      const st = steps[t.i];
      if (st.qi && !t.moves.has('ULT')) f1.qi = 100;
      if (st.ok(t)) this.tutNext(false);
    }
    // 사형의 움직임: 막기 단계에서만 다가와 상단/하단으로 벤다
    tutInput() {
      const t = this.tut, st = !t.finished && this.tutSteps()[t.i], f1 = this.f1, f2 = this.f2;
      const p = Object.assign({}, G.EMPTY_PAD);
      if (!st || !st.foe) {
        // 너무 멀어지면 가운데로 돌아온다
        const d = f1.x - f2.x; if (Math.abs(d) > 700) { p.right = d > 0; p.left = d < 0; }
        return p;
      }
      const d = f1.x - f2.x;
      if (Math.abs(d) > 250) { p.right = d > 0; p.left = d < 0; return p; }
      t.foeT++;
      if (st.foe === 'low') p.down = true;
      const ph = t.foeT % 70;
      if (st.foe === 'high' && (ph >= 64 || ph <= 6)) p.up = true; // 위를 누른 채 베어야 상단이 나간다
      if (ph === 0) p.aP = true;
      return p;
    }

    // =========================================================== 대전
    // 본편 전투: 체력 이어짐 · 비급 보정 · 장 배경 · need 판 선승
    startRunFight(cfg) {
      this.runFight = cfg; this.mode = 'solo'; this.tut = null; cfg.stat = { lost: 0, frames: 0, maxCombo: 0, byUlt: false };
      this.f1 = new G.Fighter(cfg.player, 0); this.f2 = new G.Fighter(cfg.enemy, 1); this.fighters = [this.f1, this.f2];
      Object.assign(this.f1.mods, cfg.pmods || {}); Object.assign(this.f2.mods, cfg.emods || {});
      this.pads = [new G.Pad('solo', true), null]; this.ai = new G.AI(cfg.level);
      this.stage = this.getStage(cfg.stage, cfg.stageName);
      this.wins = [0, 0]; this.round = 1; this.fx.clear();
      this.prac = null; this.trial = null; this.story = null; this.prepareAssets();
      this.go('fight'); this.startRound(); G.audio.startMusic(cfg.music || 'fight');
      if (cfg.need >= 2) this.startVersus();
    }
    finishRunFight() {
      const rf = this.runFight, win = this.wins[0] >= rf.need, hp = this.f1.hp;
      this.runFight = null; this.stage = this.stages.ch1; this.run.afterFight(win, hp, rf.stat);
    }
    startMatch(pair, opt = {}) {
      this.runFight = null; this.tut = null; this.stage = this.stages.ch1; this.prac = null; this.trial = null; this.pracAI = null;
      if (pair && !opt.prac) this.lastPair = pair;
      const [a, b] = pair || (this.story ? this.lastPair : this.sel1);
      this.f1 = new G.Fighter(a, 0); this.f2 = new G.Fighter(b, 1); this.fighters = [this.f1, this.f2];
      // 같은 문파끼리면 2P 옷 색을 바꾼다
      this.f2.tint = this.f1.sect.key === this.f2.sect.key; this.f2.dye = this.f2.tint ? G.dyeOf(this.f2.sect) : null;
      if (this.f2.tint) this.f2.name = this.f2.sect.name + ' · ' + this.f2.sect.title + ' (' + this.f2.dye.name + ')';
      if (this.mode === 'solo' || opt.prac) { this.pads = [new G.Pad('solo', true), null]; this.ai = opt.prac ? null : new G.AI(this.level); }
      else { this.pads = [new G.Pad('p1'), new G.Pad('p2')]; this.ai = null; }
      this.wins = [0, 0]; this.round = 1; this.fx.clear(); this.prepareAssets();
      this.go('fight'); this.startRound(); G.audio.startMusic('fight');
      if (!opt.prac) this.startVersus();
    }
    startRound() {
      this.f1.reset(G.WORLD_W / 2 - 330, 1); this.f2.reset(G.WORLD_W / 2 + 330, -1);
      if (this.runFight) { const rf = this.runFight; this.f1.hpMax = rf.hpMax; this.f1.hp = this.f1.lagHp = rf.hp; }
      this.f1.qi = Math.min(100, this.f1.mods.startQi); this.f2.qi = Math.min(100, this.f2.mods.startQi);
      this.cam.reset(); this.fx.roundClear(); this.projs = [];
      this.timer = 60 * 60; this.fstate = 'intro'; this.introT = 0; this.hitstop = 0; this.cutin = null; this.koCut = null; this.combo = [0, 0];
      const HAN = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
      this.setBanner(`第${HAN[Math.min(9, this.round)]}合`, `제${this.round}합`, 80, '#16120e', true);
      G.audio.play('gong');
    }
    setBanner(main, sub, dur, col, serif) { this.banner = { main, sub, dur, col, serif, t: 0 }; }
    shake(a) { this.cam.shakeA = Math.max(this.cam.shakeA, a); }
    // 맞은 쪽만 멈춘 동안 좌우로 떤다
    jolt(d, amp) { this.joltF = d; this.joltA = amp; this.joltN = this.hitstop; }
    // 터치 기기 진동 (사람이 조작하는 쪽이 때리거나 맞았을 때만)
    buzz(d, ms, a) {
      if (!G.touchUI || !navigator.vibrate) return;
      const human = (f) => f === this.f1 || (f === this.f2 && !this.ai && !this.tut);
      if (human(d) || (a && human(a))) try { navigator.vibrate(ms); } catch (e) { /* 진동 없는 기기 */ }
    }
    opp(f) { return f === this.f1 ? this.f2 : this.f1; }
    afterimage(f) { f.wantAfter = true; }
    startUlt(f) { this.fx.ultStart(f); this.cutin = { f, t: 0, dur: 64 }; G.audio.play('ult', { j: 0 }); this.flash = 0.6; }
    lockVictim(v, frames) { v.setState('locked'); v.lock = frames; v.move = null; }
    damage(d, dmg) { if (this.runFight && d === this.f1 && this.fstate === 'fight') this.runFight.stat.lost += Math.min(d.hp, dmg); d.hp = Math.max(0, d.hp - dmg); d.lagT = 45; }
    ultSlash(me, v, dmg, last) {
      const hx = v.x, hy = v.y - 190;
      this.damage(v, dmg); if (v.hp <= 0) v.hp = 0.5; this.trialHit(me, 'ULT'); this.pracHit(me, dmg);
      this.fx.ultSlash(me, v, last); this.hitstop = 6; this.shake(9); G.audio.hit(me, v, { heavy: last, fin: last });
    }
    // 얼음산이 솟는 순간 (북해빙궁): 맞으면 갇힌다. 막으면 다른 하늘 필살과 똑같이 깎인다
    iceRise(me, v, dmg, hold) {
      const x = me.ultX; this.fx.ultLand(me, x); this.shake(20); this.flash = 0.7; G.audio.play('iceRise', { x, v: 1.5, r: 0.8 }); G.audio.play('ultHit');
      if (Math.abs(v.x - x) >= 200 || v.invuln > 0 || ['down', 'getup', 'ko'].includes(v.state)) return false;
      const dir = Math.sign(v.x - x) || -me.facing;
      if ((v.state === 'guard' || v.state === 'block') && v.y >= 0) {
        v.setState('block'); v.stun = 30; v.vx = dir * 14; this.damage(v, 9 * v.sect.chipMul + 3); this.fx.block(v, v.x, -200, dir); G.audio.guard(me, v, { heavy: true });
        if (v.hp <= 0) this.ko(me, v, dir, true); return false;
      }
      this.damage(v, dmg); if (v.hp <= 0) v.hp = 0.5; this.trialHit(me, 'ULT'); this.pracHit(me, dmg);
      this.lockVictim(v, hold); v.iceT = hold; v.vx = 0; this.hitstop = 9; this.fx.styleOf(me).encase(this.fx, me, v, hold); return true;
    }
    // 뒤늦게 터지는 칼금 하나 (무형검): 짧은 멈춤을 빠르게 이어 '촤좌좍' 으로 들리고 보이게
    ultTick(me, v, dmg, i, n) {
      this.damage(v, dmg); if (v.hp <= 0) v.hp = 0.5; this.trialHit(me, 'ULT'); this.pracHit(me, dmg);
      const S = this.fx.styleOf(me); this.fx.dimT = Math.max(this.fx.dimT, 50); S.slashOn(this.fx, me, v, i, n); v.vis.dx += (i % 2 ? -1 : 1) * 26; v.vis.rot += (i % 2 ? -1 : 1) * 7; v.flashT = 4;
      this.hitstop = 1; this.shake(7 + i); G.audio.hit(me, v, { heavy: i % 3 === 2 });
    }
    // ----- 투사체 · 장판 (권풍 · 비도 · 독안개)
    spawnProj(owner, s) {
      const dir = owner.facing;
      if (s.trap) for (const q of this.projs) if (q.owner === owner && q.trap) q.life = Math.min(q.life, 12); // 진은 하나만
      this.projs.push({
        owner, ex: owner.ex, cmd: owner.cmd, x: owner.x + dir * s.x, y: owner.y + s.y, vx: dir * (s.vx || 0), vy: s.vy || 0, drag: s.drag || 1, life: s.life || 40, max: s.life || 40,
        w: s.w || 120, h: s.h || 120, img: s.img, imgW: s.imgW || 200, rot: (s.rot || 0) * dir, vr: (s.vr || 0) * dir, flip: dir < 0,
        hit: s.hit, zone: !!s.zone, every: s.every || 15, zdmg: s.zdmg || 1, tick: 0, done: false, alpha: s.alpha ?? 1,
        boomer: !!s.boomer, hit2: s.hit2, back: false, cd: 0, trap: !!s.trap, arm: s.arm || 0, px: owner.x + dir * s.x, py: owner.y + s.y, pr: (s.rot || 0) * dir,
      });
    }
    updateProjs() {
      for (const p of this.projs) {
        this.fx.projTick(p); p.life--; p.x += p.vx; p.y += p.vy; p.vx *= p.drag; p.rot += p.vr; if (p.tick > 0) p.tick--; if (p.cd > 0) p.cd--; if (p.arm > 0) p.arm--;
        if (p.boomer) {
          // 선풍회류: 앞으로 날아가다 느려져 주인에게 되돌아온다
          const o = p.owner, tx = o.x, ty = o.y - 280, home = Math.sign(tx - p.x) || 1;
          if (!p.back) { p.vx -= Math.sign(p.vx) * 0.85; if (Math.abs(p.vx) < 1.6 || p.x < 80 || p.x > G.WORLD_W - 80) { p.back = true; p.cd = 0; } }
          else { p.vx = G.clamp(p.vx + home * 2.2, -30, 30); p.vy = (ty - p.y) * 0.08; p.flip = p.vx < 0;
            if (Math.abs(tx - p.x) < 70 || p.life < 2) { p.life = 0; if (o.state === 'idle' || o.state === 'walk') this.fx.sparks(p.x, p.y, o.facing); continue; } }
          p.age = (p.age || 0) + 1; p.life = p.age > 200 ? 0 : Math.max(p.life, 2); if (!p.life) continue;
        } else if (p.x < 60 || p.x > G.WORLD_W - 60) p.life = Math.min(p.life, 4);
        const d = this.opp(p.owner);
        if (this.fstate !== 'fight' || p.done || p.cd > 0 || p.arm > 0 || d.invuln > 0 || ['down', 'getup', 'ko', 'locked'].includes(d.state)) continue;
        if (p.trap && d.y < 0) continue; // 진은 땅을 밟아야 걸린다
        const A = [p.x - p.w / 2, p.y - p.h / 2, p.x + p.w / 2, p.y + p.h / 2], B = this.hurt(d);
        if (!(A[0] < B[2] && A[2] > B[0] && A[1] < B[3] && A[3] > B[1])) continue;
        if (p.boomer) {
          // 갈 때 한 번 · 올 때 한 번
          const h = p.back ? (p.hit2 || p.hit) : p.hit; p.cd = 999;
          if (p.back) { p.done = true; p.life = Math.min(p.life, 5); }
          this.resolve(p.owner, d, h, A, B, p); continue;
        }
        if (p.trap) {
          p.done = true; p.life = Math.min(p.life, 18);
          this.fx.text(d.x, d.y - 470, '팔진도', '#a3241a', 70); this.fx.ringAt(p.x, -6, 360, { c: G.fxPal(p.owner), flat: 0.26, life: 24 });
          this.resolve(p.owner, d, p.hit, A, B, p); if (d.state === 'hit') d.vx = 0; continue;
        }
        if (p.zone) {
          if (p.tick > 0) continue;
          p.tick = p.every; this.damage(d, p.zdmg); d.flashT = 5; d.lagT = 45;
          this.fx.mist(d.x, d.y - 200, 1, 50); if (d.hp <= 0) this.ko(p.owner, d, Math.sign(d.x - p.x) || 1);
        } else { p.done = true; p.life = Math.min(p.life, 5); this.resolve(p.owner, d, p.hit, A, B, p); }
      }
      this.projs = this.projs.filter((p) => p.life > 0);
    }
    ultFinish(me, v, dmg, kind) {
      if (kind === 'bloom') {
        if (!me.ultLink) return;
        this.fx.plumBloom(v.x, v.y - 180, me); G.audio.play('ultCast', { f: me });
        this.hitDirect(me, v, dmg, { launch: -15, kb: 8, red: true, ult: true });
      } else if (kind === 'msword') {
        const x = me.ultX;
        this.fx.ultLand(me, x);
        this.shake(22); this.flash = 0.8; G.audio.play('ultHit');
        if (Math.abs(v.x - x) < 200 && v.invuln <= 0 && v.state !== 'down' && v.state !== 'getup' && v.state !== 'ko') {
          const dir = Math.sign(v.x - x) || -me.facing;
          if ((v.state === 'guard' || v.state === 'block') && v.y >= 0) {
            v.setState('block'); v.stun = 30; v.vx = dir * 14; this.damage(v, 9 * v.sect.chipMul + 3); this.fx.block(v, v.x, -200, dir); G.audio.guard(me, v, { heavy: true });
            if (v.hp <= 0) this.ko(me, v, dir, true);
          } else this.hitDirect(me, v, dmg, { launch: -18, kb: dir * me.facing * 10, ult: true });
        }
      }
    }
    hitDirect(a, d, dmg, o) {
      const dir = Math.sign(d.x - a.x) || a.facing;
      this.damage(d, dmg); if (o.ult) { this.trialHit(a, 'ULT'); this.pracHit(a, dmg); }
      this.fx.ink(d.x, d.y - 180, dir, 20, { red: 0.5, big: true, power: 20 }); this.hitstop = 14; this.shake(18); this.flash = 1; G.audio.play('ultHit');
      a.qi = Math.min(100, a.qi);
      if (d.hp <= 0) { this.ko(a, d, dir, !!o.ult); return; }
      d.setState('air'); d.vy = o.launch || -12; d.y = Math.min(d.y, -1); d.vx = dir * Math.abs(o.kb || 8); d.knock = true; d.juggle = 9;
    }

    // ----- 판정
    boxW(f, b) { const s = f.sc; return f.facing > 0 ? [f.x + b[0] * s, f.y + b[1] * s, f.x + b[2] * s, f.y + b[3] * s] : [f.x - b[2] * s, f.y + b[1] * s, f.x - b[0] * s, f.y + b[3] * s]; }
    hurt(d) { const s = d.sc; if (d.state === 'air') return [d.x - 70 * s, d.y - 260 * s, d.x + 70 * s, d.y + 10]; const low = d.crouch && d.y >= 0 && (d.state === 'crouch' || d.state === 'guard' || d.state === 'block'); return [d.x - 40 * s, d.y - (low ? 240 : 318) * s, d.x + 40 * s, d.y]; } // 앉으면 몸이 낮아진다
    checkHits() {
      const pairs = [[this.f1, this.f2], [this.f2, this.f1]], hits = [];
      for (const [a, d] of pairs) {
        if (a.state !== 'move') continue;
        a.move.hits.forEach((h, i) => {
          if (a.hitDone[i] || a.mf < h.from || a.mf >= h.to) return;
          if (d.invuln > 0 || d.state === 'down' || d.state === 'getup' || d.state === 'ko' || d.state === 'locked') return;
          if (d.state === 'air' && d.juggle >= 4) return;
          const A = this.boxW(a, h.box), B = this.hurt(d);
          if (A[0] < B[2] && A[2] > B[0] && A[1] < B[3] && A[3] > B[1]) { a.hitDone[i] = true; hits.push([a, d, h, A, B]); }
        });
      }
      for (const x of hits) this.resolve(...x);
    }
    resolve(a, d, h, A, B, proj) {
      a.contact = true;
      // 날리는 초식을 멀리서(화면 반 이상) 맞히면 피해 · 밀려남이 절반
      if (proj && Math.abs(a.x - d.x) > G.PROJ_FAR) { h = { ...h, dmg: h.dmg * 0.5, kb: (h.kb || 0) * 0.5, chip: (h.chip || 0.5) * 0.5 }; if (proj.far !== true) { proj.far = true; this.fx.text(d.x, d.y - 430, '멀다', '#5e554c', 34); } }
      const dir = proj && proj.boomer ? (Math.sign(d.x - a.x) || a.facing) : proj ? (Math.sign(proj.vx) || Math.sign(d.x - proj.x) || 1) : (Math.sign(d.x - a.x) || a.facing);
      const hx = (Math.max(A[0], B[0]) + Math.min(A[2], B[2])) / 2, hy = (Math.max(A[1], B[1]) + Math.min(A[3], B[3])) / 2;
      // 간파 (종남일기) — 투사체는 간파하면 그냥 튕겨냄
      if (d.state === 'move' && d.move.counter && d.mf >= d.move.counter[0] && d.mf < d.move.counter[1] && !(a.move && a.move.ult)) {
        if (proj) { this.fx.sparks(hx, hy, -dir); G.audio.play('parry', { x: hx }); this.fx.text(d.x, d.y - 400, '간파', '#a3241a', 80); return; }
        a.setState('stagger'); a.stun = 30; a.vx = -dir * 7;
        d.qi = Math.min(100, d.qi + 10);
        this.fx.sparks(hx, hy, -dir); this.fx.mist(d.x, -150, 10, 70); this.fx.text(d.x, d.y - 400, '간파', '#a3241a', 90);
        G.audio.play('parry', { x: hx }); this.hitstop = 14; this.slow = 24; this.shake(6);
        d.startMove('RIP', a, this); return;
      }
      // 막기
      const lv = h.lv || 'mid';
      const guardPose = (d.state === 'guard' || d.state === 'block' || (d.actionable && d.holdBack)) && d.facing === -dir && d.y >= 0 && !h.unblockable;
      const levelOk = lv === 'mid' || (lv === 'low' ? d.crouch : !d.crouch);
      const guarding = guardPose && levelOk;
      if (guardPose && !levelOk) this.fx.text(hx, hy - 80, lv === 'low' ? '하단!' : '상단!', '#a3241a', 60);
      if (guarding) {
        d.setState('block'); d.stun = Math.max(8, h.stun - 5); d.vx = dir * h.kb * 0.85;
        this.damage(d, (h.chip || 0.5) * d.sect.chipMul); if (d.hp <= 0) d.hp = 0.5;
        if (!proj) a.vx = -dir * 3; d.qi = Math.min(100, d.qi + 3 + d.mods.qiOnBlock); a.qi = Math.min(100, a.qi + 2);
        this.hitstop = 5; this.shake(2); this.cam.kick(dir * 5, 0); this.jolt(d, 4); this.fx.block(d, hx, hy, dir); G.audio.guard(a, d, { heavy: h.lvl === 'H' }); this.buzz(d, 10);
        if (this.tut && d === this.f1) this.tut.blocks.push(lv);
        // 막기 한계: 계속 막기만 하면 자세가 무너진다
        { d.gb += Math.max(5, h.dmg * 2.3) * ((proj ? proj.ex : a.ex) ? 1.5 : 1); d.gbT = 70; }
        if (d.gb >= 100) {
          d.gb = 0; d.setState('stagger'); d.stun = 52; d.vx = dir * 6; d.hitHeavy = true;
          this.hitstop = 12; this.shake(10); this.flash = Math.max(this.flash, 0.4); this.cam.kick(dir * 20, 6);
          this.fx.impact(d.x, d.y - 220, 300, true); this.fx.text(d.x, d.y - 470, '막기 깨짐', '#a3241a', 80); G.audio.play('guardBreak', { f: d }); this.buzz(d, 60, a);
        }
        return;
      }
      // 적중
      a.connected = true;
      const counter = d.state === 'move' && d.mf < d.move.firstHit;
      let dmg = h.dmg * (counter ? 1.25 : 1) * d.comboScale;
      // 비급 · 살기/협기 효과
      const am = a.mods, dm = d.mods;
      dmg *= am.atk * dm.def;
      if (a.moveKey.startsWith('FIN')) dmg *= am.finMul;
      if (a.moveKey === 'RIP') dmg *= am.ripMul;
      if (am.berserk && a.hp < a.hpMax * 0.3) dmg *= 1.4;
      const src = proj || a;
      if (src.ex) dmg *= 1.3; // 강화 초식
      if (src.cmd) dmg *= 1.1; // 커맨드로 낸 초식
      const armored = d.state === 'move' && d.move.armor && d.mf >= d.move.armor[0] && d.mf < d.move.armor[1];
      if (armored) dmg *= dm.armorDef;
      d.comboScale = Math.max(0.45, d.comboScale * 0.88);
      this.damage(d, Math.round(dmg * 10) / 10);
      const ai0 = a === this.f1 ? 0 : 1; this.combo[ai0]++; if (this.runFight && !ai0) this.runFight.stat.maxCombo = Math.max(this.runFight.stat.maxCombo, this.combo[0]); this.pracHit(a, Math.round(dmg * 10) / 10); this.trialHit(a, a.moveKey);
      if (am.lifesteal) a.hp = Math.min(a.hpMax, a.hp + am.lifesteal);
      if (am.bleed) d.bleed = 180;
      if (h.chill) d.chillT = Math.max(d.chillT, h.chill);
      a.qi = Math.min(100, a.qi + (proj ? G.PROJ_QI : 7)); d.qi = Math.min(100, d.qi + 5); // 날리는 초식으로 맞히면 게이지가 덜 찬다
      const ai = ai0;
      const heavy = h.lvl === 'H';
      const ang = dir > 0 ? h.ang : Math.PI - h.ang;
      d.flashT = 8; d.whiteT = 3; this.fx.hit(a, d, hx, hy, dir, ang, heavy, counter);
      G.audio.hit(a, d, { heavy, counter, armored, as: h.hs, fin: !proj && a.moveKey.startsWith('FIN'), ex: src.ex, far: proj && proj.far, combo: this.combo[ai] });
      if (heavy) { this.cam.z *= 1.06; this.flash = Math.max(this.flash, 0.25); }
      this.hitstop = (heavy ? 13 : 7) + (counter ? 5 : 0); this.shake(heavy ? 7 : 3);
      // 타격감: 때린 방향으로 화면 밀기 · 맞은 쪽만 떨기 · 진동
      this.cam.kick(dir * (heavy ? 24 : 11), heavy ? 9 : 3); this.jolt(d, heavy ? 15 : 8); this.buzz(d, heavy ? 38 : 16, a);
      // 연타 마무리와 반격은 잠깐 느려지고, 반격은 화면이 먹빛으로 바랜다
      if (a.moveKey.startsWith('FIN')) this.slow = Math.max(this.slow, 7);
      if (counter) { this.inkT = 16; this.slow = Math.max(this.slow, 9); }
      if (counter) this.fx.text(hx, hy - 110, '반격', '#a3241a', 76);
      if (this.combo[ai] >= 2) this.fx.text(a.x + a.facing * 60, a.y - 430, `${this.combo[ai]}연격`, '#16120e', 58);
      if (d.hp <= 0) { this.ko(a, d, dir); return; }
      // 슈퍼아머: 기술 도중 맞아도 끊기지 않음 (필살 제외)
      if (d.state === 'move' && d.move.armor && d.mf >= d.move.armor[0] && d.mf < d.move.armor[1] && !(a.move && a.move.ult)) { this.fx.text(d.x, d.y - 470, '버팀', '#16120e', 56); this.hitstop = Math.min(this.hitstop, 6); return; }
      d.move = null;
      if (d.y < 0 || d.state === 'air' || h.kbY) {
        d.setState('air'); d.vy = h.kbY || Math.min(d.vy, -10); d.y = Math.min(d.y, -1); d.vx = dir * h.kb * 0.7; d.juggle++; d.knock = true;
      } else {
        d.setState('hit'); d.stun = h.stun + (counter ? 8 : 0); d.vx = dir * h.kb * 1.3; d.hitHeavy = heavy || counter;
        if (h.knock) { d.setState('air'); d.vy = -10; d.y = -1; d.knock = true; }
      }
    }
    ko(a, d, dir, byUlt) {
      if (this.tut || this.prac || this.trial) { d.hp = d.hpMax; return; } // 수련 · 연습에서는 쓰러지지 않는다
      if (byUlt && a === this.f1 && this.runFight) this.runFight.stat.byUlt = true;
      if (byUlt && this.fstate === 'fight') this.koCut = { f: a, v: d, t: 0, dur: 170 };
      if (byUlt && a === this.f1 && this.mode === 'solo') G.Records.add((rc) => { rc.ultKO++; });
      d.setState('ko'); d.vy = -13; d.y = Math.min(d.y, -1); d.vx = dir * 11; d.move = null;
      this.fx.ink(d.x, d.y - 200, dir, 40, { red: 0.5, big: true, power: 22 });
      this.fx.slash(d.x, d.y - 200, dir > 0 ? 0.5 : Math.PI - 0.5, 900, 50, { red: true, life: 34 }); this.fx.ringAt(d.x, d.y - 200, 520, { life: 30, th: 0.16, ray: 1, c: G.fxPal(a) });
      this.hitstop = 22; this.slow = 110; this.cam.boost = 1.3; this.flash = 1; this.shake(10); this.cam.kick(dir * 30, 10); this.jolt(d, 18); this.buzz(d, 90, a); G.audio.play(byUlt ? 'koUlt' : 'ko', { j: 0 }); // 마지막 일격: 길게 느려지며 다가간다
      this.endRound(a === this.f1 ? 0 : 1, 'ko');
    }
    endRound(w, reason) {
      if (this.fstate !== 'fight') return;
      this.fstate = 'roundEnd'; this.endT = 0; this.winner = w; this.reason = reason;
      if (w != null) this.wins[w]++;
      if (reason === 'ko') this.setBanner('勝負', '', 55, '#a3241a', true); else this.setBanner('시간 종료', '', 55, '#16120e');
    }
    separate() {
      const a = this.f1, b = this.f2, skip = (f) => f.ghost || f.state === 'ko' || f.state === 'down' || f.state === 'locked';
      if (!skip(a) && !skip(b)) {
        const dx = b.x - a.x, ov = 74 - Math.abs(dx);
        if (ov > 0 && Math.abs(a.y - b.y) < 170) {
          const s = dx === 0 ? a.facing : Math.sign(dx);
          a.x = clamp(a.x - s * ov / 2, 130, G.WORLD_W - 130); b.x = clamp(b.x + s * ov / 2, 130, G.WORLD_W - 130);
          const ov2 = 74 - Math.abs(b.x - a.x);
          if (ov2 > 0) { if (a.x <= 131 || a.x >= G.WORLD_W - 131) b.x = clamp(b.x + s * ov2, 130, G.WORLD_W - 130); else a.x = clamp(a.x - s * ov2, 130, G.WORLD_W - 130); }
        }
      }
      const d = b.x - a.x, maxSep = 1550;
      if (Math.abs(d) > maxSep) { const ex = (Math.abs(d) - maxSep) / 2 * Math.sign(d); a.x += ex; b.x -= ex; }
    }
    // 밀쳐내기: 막고 있는 쪽이 상대를 떼어 낸다
    pushblock(d, a) {
      const dir = Math.sign(a.x - d.x) || d.facing;
      a.vx = dir * 19; if (a.state === 'move' && !a.move.ult) { a.setState('stagger'); a.stun = 10; }
      d.stun = Math.min(d.stun, 4); d.vx = -dir * 3; d.gb = Math.max(0, d.gb - 30);
      this.fx.ring(d.x + dir * 80, -220, 40, 30, 18); this.fx.mist(d.x + dir * 120, -200, 8, 60, dir); this.fx.text(d.x, d.y - 470, '밀쳐내기', '#2b3a52', 66);
      G.audio.play('push', { f: d }); this.hitstop = 6; this.shake(5); this.cam.kick(dir * 14, 0);
    }
    bufferOnly(f, i) { const b = f.buf; if (i.aP) b.a = 7; if (i.sP) b.s = 7; if (i.upP) b.up = 5; if (i.ultP) b.ult = 6; }

    stepFight() {
      const fs = this.fstate, I = G.input, MK = G.MENU_KEYS;
      if (fs === 'result') {
        this.resultT++;
        const m = this.resultMenu, n = m.items.length;
        if (I.any(MK.up)) { m.sel = (m.sel + n - 1) % n; G.audio.play('move'); }
        if (I.any(MK.down)) { m.sel = (m.sel + 1) % n; G.audio.play('move'); }
        if (this.resultT > 30 && I.any(MK.ok)) this.menuPick(m.sel);
      }
      if (fs !== 'result' && I.any(['Escape', 'KeyP'])) { this.openPause(); return; }
      // 필살 일격 컷신: 끝날 때까지 세상이 멈춘다
      if (this.koCut) { this.koCut.t++; if (this.koCut.t === 18) G.audio.play('koCut'); this.fx.update(); this.stage.update(); if (this.koCut.t >= this.koCut.dur) this.koCut = null; return; }
      if (fs === 'versus') { this.stepVersus(); return; }
      if (this.banner) { this.banner.t++; if (this.banner.t > this.banner.dur) this.banner = null; }
      if (this.cutin) { this.cutin.t++; this.cam.boost = 1.12; if (this.cutin.t >= this.cutin.dur) { this.cutin = null; } this.stage.update(); return; }
      this.cam.boost = lerp(this.cam.boost, 1, 0.1);
      const live = this.fstate === 'fight';
      const i1 = live ? this.pads[0].read() : G.EMPTY_PAD;
      const i2 = live ? (this.tut ? this.tutInput() : (this.prac || this.trial) ? this.pracInput() : this.ai ? this.ai.think(this.f2, this.f1, this) : this.pads[1].read()) : G.EMPTY_PAD;
      if (this.hitstop > 0) {
        this.hitstop--; if (!this.hitstop) this.joltF = null; this.bufferOnly(this.f1, i1); this.bufferOnly(this.f2, i2); this.cam.tickShake(true);
        for (const f of this.fighters) if (f.whiteT > 0) f.whiteT--;
        if (this.inkT > 0) this.inkT--;
        this.fx.update(0.4); // 멈춘 순간에도 이펙트는 천천히 피어난다
        return;
      }
      if (this.inkT > 0) this.inkT--;
      for (const f of this.fighters) if (f.whiteT > 0) f.whiteT--;
      this.f1.update(i1, this.f2, this); this.f2.update(i2, this.f1, this);
      for (const f of this.fighters) { const full = f.qi >= 100; if (full && !f.qiFull && live && (f === this.f1 || !this.ai)) G.audio.play('ready', { f }); f.qiFull = full; } // 필살을 쓸 수 있게 됐다
      this.separate();
      if (live) this.checkHits();
      this.updateProjs();
      for (let i = 0; i < 2; i++) { const d = this.fighters[1 - i]; if (d.actionable || d.state === 'land') this.combo[i] = 0; }
      this.fx.update(); this.stage.update(); this.cam.update(this.f1, this.f2, this.hitstop > 0);
      this.flash *= 0.9;
      // 협기 80+ : 위기에서 한 번 은인이 나타남
      const rf = this.runFight;
      if (rf && live) rf.stat.frames++;
      if (rf && rf.benefactor && live && this.f1.hp > 0 && this.f1.hp < this.f1.hpMax * 0.25) {
        rf.benefactor = false; this.run.useBenefactor();
        const h = Math.round(this.f1.hpMax * 0.3); this.f1.hp = Math.min(this.f1.hpMax, this.f1.hp + h);
        this.setBanner('은인이 나타났다', `예전에 살려 보낸 자가 약을 던졌다 · 체력 +${h}`, 110, '#2b3a52'); G.audio.play('petal');
      }
      // 객잔에서 산 금창약
      if (rf && rf.potion && live && this.f1.hp > 0 && this.f1.hp < this.f1.hpMax * 0.25) {
        rf.potion = false; this.run.usePotion();
        const h = Math.round(this.f1.hpMax * 0.3); this.f1.hp = Math.min(this.f1.hpMax, this.f1.hp + h);
        this.setBanner('금창약', `품에 넣어 둔 약을 삼켰다 · 체력 +${h}`, 100, '#6b5a12'); G.audio.play('petal');
      }
      if (this.tut) { this.stepTutorial(); if (this.fstate === 'fight') return; }
      if (this.prac || this.trial) { this.stepPractice(); return; }

      if (this.fstate === 'intro') {
        this.introT++;
        if (this.introT === 78) this.setBanner('비무 시작', '', 46, '#a3241a');
        if (this.introT === 100) { for (const f of this.fighters) f.setState('idle'); }
        if (this.introT >= 112) this.fstate = 'fight';
      } else if (this.fstate === 'fight') {
        if (--this.timer <= 0) {
          this.timer = 0; const r1 = this.f1.hp / this.f1.hpMax, r2 = this.f2.hp / this.f2.hpMax;
          this.endRound(r1 > r2 ? 0 : r2 > r1 ? 1 : null, 'time');
        }
      } else if (this.fstate === 'roundEnd') {
        this.endT++;
        if (this.endT > 45 && this.winner != null) { const w = this.fighters[this.winner]; if (w.actionable) w.setState('win'); if (this.endT === 46) { this.fx.petals(w.x, w.y - 300, 18, 1.2); this.fx.mist(w.x, -60, 8, 90); } }
        if (this.endT === 70) {
          const w = this.winner;
          this.setBanner(w == null ? '무승부' : this.fighters[w].sect.name + ' 승', w == null ? '다시 겨룬다' : this.reason === 'ko' ? '일격에 승부가 갈렸다' : '남은 기력으로 판정', 120);
        }
        if (this.endT >= 210) {
          const need = this.runFight ? this.runFight.need : 2;
          if (this.wins[0] >= need || this.wins[1] >= need) {
            if (this.runFight) { this.banner = null; this.finishRunFight(); return; }
            if (this.story) { this.banner = null; this.storyAfter(this.wins[0] >= need); return; }
            const wi = this.wins[0] >= need ? 0 : 1; this.winLine = G.winQuote(this.fighters[wi], this.fighters[1 - wi]);
            this.fstate = 'result'; this.resultT = 0; this.resultMenu.sel = 0; this.banner = null; G.audio.play('win');
          }
          else { this.round++; this.startRound(); }
        }
      }
    }

    // =========================================================== 메뉴 입력
    stepMenus() {
      const I = G.input, MK = G.MENU_KEYS;
      this.stage.update();
      if (this.scene === 'title') {
        const m = this.titleMenu, n = m.items.length;
        if (I.any(MK.up)) { m.sel = (m.sel + n - 1) % n; G.audio.play('move'); }
        if (I.any(MK.down)) { m.sel = (m.sel + 1) % n; G.audio.play('move'); }
        if (I.any(MK.ok)) this.menuPick(m.sel);
      } else if (this.scene === 'controls' || this.scene === 'records') {
        if (I.any(MK.back) || I.any(MK.ok)) this.back();
      } else if (this.scene === 'select') {
        const s = this.sel, n = s.order.length;
        if (I.any(MK.back)) { this.back(); return; }
        if (s.mode !== 'versus') {
          if (s.step < G.levelStep(s)) {
            if (I.any(MK.left)) { s.cur[s.step] = (s.cur[s.step] + n - 1) % n; G.audio.play('move'); }
            if (I.any(MK.right)) { s.cur[s.step] = (s.cur[s.step] + 1) % n; G.audio.play('move'); }
          } else if (s.mode === 'run') {
            const m = G.RUN_DIFF.length;
            if (I.any(MK.left)) { s.diff = (s.diff + m - 1) % m; G.audio.play('move'); }
            if (I.any(MK.right)) { s.diff = (s.diff + 1) % m; G.audio.play('move'); }
          } else {
            if (I.any(MK.left)) { s.level = (s.level + 2) % 3; G.audio.play('move'); }
            if (I.any(MK.right)) { s.level = (s.level + 1) % 3; G.audio.play('move'); }
          }
          if (I.any(['Enter', 'KeyZ', 'KeyJ', 'KeyF'])) this.selectConfirm();
        } else {
          const ctl = [[['KeyA'], ['KeyD'], ['KeyF', 'KeyJ']], [['ArrowLeft'], ['ArrowRight'], ['Comma', 'Enter']]];
          ctl.forEach(([l, r, ok], p) => {
            if (s.ready[p]) return;
            if (I.any(l)) { s.cur[p] = (s.cur[p] + n - 1) % n; G.audio.play('move'); }
            if (I.any(r)) { s.cur[p] = (s.cur[p] + 1) % n; G.audio.play('move'); }
            if (I.any(ok)) this.selectConfirm(p);
          });
        }
      }
    }

    // 화면은 게임 계산(초당 60번)보다 자주 · 어긋난 박자로 그려질 수 있다.
    // 앞 계산과 지금 계산 사이를 이어 그려서 모니터 주사율이나 슬로 모션에서도 끊겨 보이지 않게 한다.
    snapPrev() {
      if (!this.fighters) return;
      for (const f of this.fighters) { const v = f.vis; f.pv = { x: f.x, y: f.y, koRot: f.koRot, rot: v.rot, dx: v.dx, dy: v.dy, sx: v.sx, sy: v.sy, lean: f.leanX }; f.mo.pt = f.mo.t; }
      const c = this.cam; c.pv = { x: c.x, y: c.y, z: c.z };
      for (const p of this.projs) { p.px = p.x; p.py = p.y; p.pr = p.rot; }
      this.fx.snap();
    }
    withLerp(fn) {
      const al = this.alpha == null ? 1 : this.alpha; if (al >= 1 || !this.fighters) { fn(); return; }
      const keep = [], c = this.cam, set = (o, k, v) => { keep.push([o, k, o[k]]); o[k] = v; }, L = (o, k, a, far) => { const b = o[k]; if (a != null && Math.abs(b - a) < far) set(o, k, a + (b - a) * al); };
      for (const f of this.fighters) if (f.pv) { L(f, 'x', f.pv.x, 160); L(f, 'y', f.pv.y, 200); L(f, 'koRot', f.pv.koRot, 3); L(f, 'leanX', f.pv.lean, 99); for (const k of ['rot', 'dx', 'dy', 'sx', 'sy']) L(f.vis, k, f.pv[k], 200); L(f.mo, 't', f.mo.pt, 2); }
      if (c.pv) { L(c, 'x', c.pv.x, 400); L(c, 'y', c.pv.y, 400); L(c, 'z', c.pv.z, 0.05); }
      for (const p of this.projs) { L(p, 'x', p.px, 200); L(p, 'y', p.py, 200); L(p, 'rot', p.pr, 3); }
      try { fn(); } finally { for (let i = keep.length - 1; i >= 0; i--) keep[i][0][keep[i][1]] = keep[i][2]; }
    }
    step() {
      if (this.scene === 'fight') this.snapPrev();
      G.touch.update();
      G.audio.duck(!!this.pz);
      if (this.pz) this.stepPause();
      else if (this.scene === 'fight') { if (this.assetWait) this.loadSpin = (this.loadSpin || 0) + 1; else this.stepFight(); }
      else if (this.scene === 'run') { this.stage.update(); this.run.step(); }
      else if (this.scene === 'story') this.stepStory();
      else if (this.scene !== 'loading') this.stepMenus();
      // 고르는 중인 문파 · 복수행 내 문파 그림을 미리 받아 둔다
      const pk = this.scene === 'select' && this.sel ? this.sel.cur.map((i) => this.sel.order[i]) : this.scene === 'run' && this.run.r ? [this.run.r.sect] : null;
      // 선택 화면에서는 커서가 0.4초 머문 뒤에만 받는다 (훑어 지나갈 때마다 큰 그림을 받으면 멈칫거린다)
      if (pk && pk.join() !== this.pfKey) {
        if (this.pfWant !== pk.join()) { this.pfWant = pk.join(); this.pfT = 0; }
        if (this.scene !== 'select' || ++this.pfT >= 24) { this.pfKey = pk.join(); this.prefetch(pk); G.trimAtlases(this.prefetchList(pk)); }
      }
      if (this.fade > 0) this.fade = Math.max(0, this.fade - 0.06);
      G.input.endFrame(); G.touch.endFrame();
    }
    // 싸움 중 화면이 느리면 품질을 한 단계씩 낮춘다. 낮춰도 그대로면 (30Hz 화면 · 절전) 되돌린다
    watchSpeed(dt) {
      const W = this.spd || (this.spd = { n: 0, sum: 0, was: 0, end: false });
      if (W.end || this.scene !== 'fight' || this.assetWait || this.pz || document.hidden || this.fstate === 'versus' || dt >= 400) { W.n = W.sum = 0; return; }
      W.sum += dt; if (++W.n < 60) return;
      const avg = W.sum / W.n; W.n = W.sum = 0;
      if (W.was && avg < 40 && avg > W.was * 0.92) { G.lv++; W.end = true; this.resize(); return; }
      if (avg < 21.5 || G.lv === 0) { W.was = 0; if (G.lv === 0) W.end = true; return; }
      W.was = avg; G.lv--; this.resize();
    }
    loop(now) {
      const raw = now - this.last, dt = Math.min(100, raw); this.last = now; this.watchSpeed(raw);
      this.acc += dt * (this.slow > 0 ? 0.3 : 1);
      if (this.slow > 0) this.slow -= dt / STEP;
      let n = 0; while (this.acc >= STEP && n < 4) { this.step(); this.acc -= STEP; n++; }
      if (n === 4) this.acc = 0;
      this.alpha = clamp(this.acc / STEP, 0, 1);
      this.render(); this.alpha = 1;
      requestAnimationFrame((t) => this.loop(t));
    }

    // =========================================================== 그리기
    renderFighter(f, li) {
      const c = this.ctx, k = this.k, lk = this.lk, L = this.layers[li], lc = L.getContext('2d');
      const [sx, sy] = this.cam.toScreen(f.x, f.y), ox = sx - LW / 2, oy = sy - LFOOT;
      lc.setTransform(1, 0, 0, 1, 0, 0); lc.clearRect(0, 0, L.width, L.height);
      this.cam.apply(lc, lk, ox, oy);
      f.drawBody(lc, lk * this.cam.z);
      lc.setTransform(1, 0, 0, 1, 0, 0);
      if (G.lv > 1) { lc.globalCompositeOperation = 'source-atop'; lc.globalAlpha = 0.14; lc.fillStyle = G.pattern(lc, G.tex.grain); lc.fillRect(0, 0, L.width, L.height); }
      lc.globalAlpha = 1; lc.globalCompositeOperation = 'source-over';
      if (f.whiteT > 0) { lc.globalCompositeOperation = 'source-atop'; lc.fillStyle = 'rgba(255,250,240,0.45)'; lc.fillRect(0, 0, L.width, L.height); lc.globalCompositeOperation = 'source-over'; } // 맞은 순간 하얗게
      else if (f.flashT > 0) { lc.globalCompositeOperation = "source-atop"; lc.fillStyle = `rgba(175,30,20,${0.55 * f.flashT / 8})`; lc.fillRect(0, 0, L.width, L.height); lc.globalCompositeOperation = "source-over"; }
      // 강화 초식 · 내공 가득: 붉은 기운. 흐림은 1/4 크기 캔버스에서 만들어 키운다 (매 프레임 큰 흐림은 무겁다)
      if (f.ex && f.state === 'move') { const gl = this.blurSil(L, 34 * lk, 'rgba(210,40,20,0.95)'); lc.globalCompositeOperation = 'destination-over'; lc.drawImage(gl, 0, 0, L.width, L.height); lc.drawImage(gl, 0, 0, L.width, L.height); lc.globalCompositeOperation = 'source-over'; }
      else if (f.qi >= 100 && f.state !== 'ko') { const gl = this.blurSil(L, 26 * lk * (0.8 + 0.2 * Math.sin(f.t * 0.2)), 'rgba(170,30,20,0.85)'); lc.globalCompositeOperation = 'destination-over'; lc.drawImage(gl, 0, 0, L.width, L.height); lc.globalCompositeOperation = 'source-over'; }
      c.setTransform(k, 0, 0, k, 0, 0);
      c.globalAlpha = f.alpha;
      const jx = this.hitstop > 0 && this.joltF === f ? (this.hitstop % 2 ? 1 : -1) * this.joltA * (0.4 + 0.6 * this.hitstop / Math.max(1, this.joltN)) : 0;
      if (!G.isTouch && G.lv > 0) c.drawImage(this.blurSil(L, 7 * lk, 'rgba(30,20,12,0.4)', 1), ox + jx, oy, LW, LH); // 몸 둘레 옅은 먹 번짐
      c.drawImage(L, ox + jx, oy, LW, LH);
      c.globalAlpha = 1;
      if (f.wantAfter) {
        f.wantAfter = false;
        let pc = this.afterPool[this.afterIdx]; if (!pc) { pc = this.afterPool[this.afterIdx] = G.makeCanvas(L.width, L.height); }
        this.afterIdx = (this.afterIdx + 1) % 12;
        const pctx = pc.getContext('2d'); pctx.clearRect(0, 0, pc.width, pc.height); pctx.drawImage(L, 0, 0);
        this.fx.afterimage(pc, ox, oy, LW, LH);
      }
    }
    // 몸 모양 흐림 그림자: 1/4 크기에서 그림자만 그려 둔다 (그림 자체는 화면 밖으로 밀어 그림자만 남김)
    blurSil(L, blur, color, slot = 0) {
      this.silCv = this.silCv || [];
      const w = Math.ceil(L.width / 4), h = Math.ceil(L.height / 4);
      let cv = this.silCv[slot]; if (!cv || cv.width !== w || cv.height !== h) cv = this.silCv[slot] = G.makeCanvas(w, h);
      const x = cv.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, w, h);
      x.shadowColor = color; x.shadowBlur = Math.max(1, blur / 4); x.shadowOffsetX = w + 40;
      x.drawImage(L, -w - 40, 0, w, h);
      x.shadowBlur = 0; x.shadowOffsetX = 0; x.shadowColor = 'transparent';
      return cv;
    }
    renderWorld(fighters) {
      const c = this.ctx, k = this.k;
      this.stage.drawBack(c, k, this.cam);
      this.fx.drawDim(c, k);
      this.cam.apply(c, k);
      this.fx.drawStains(c);
      for (const f of fighters) f.drawShadow(c);
      this.fx.layer(c, k, this.cam, 1);
      this.fx.drawAfter(c, k);
      const order = fighters.slice().sort((a, b) => (a.state === 'move') - (b.state === 'move'));
      order.forEach((f) => this.renderFighter(f, fighters.indexOf(f)));
      this.fx.layer(c, k, this.cam, 0, this.projs);
      this.cam.apply(c, k);
      this.fx.draw(c);
      if (this.prac && this.prac.boxes) this.drawBoxes(c);
      this.stage.drawFront(c, k, this.cam);
    }
    render() {
      const c = this.ctx, k = this.k;
      c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#16130f'; c.fillRect(0, 0, this.cv.width, this.cv.height);
      if (this.scene === 'loading') { this.ui.drawLoading(this.loadP); return; }
      if (G.isTouch && innerHeight > innerWidth) { this.ui.drawRotate(); return; }
      this.ui.begin();
      if (this.scene === 'fight' && this.assetWait) { c.setTransform(k, 0, 0, k, 0, 0); this.ui.drawAssetWait(this.loadSpin || 0, this.fighters); }
      else if (this.scene === 'fight') {
        this.withLerp(() => this.renderWorld(this.fighters));
        c.setTransform(k, 0, 0, k, 0, 0);
        if (this.inkT > 0) { const a = Math.min(1, this.inkT / 8); c.globalCompositeOperation = 'saturation'; c.fillStyle = `rgba(128,128,128,${0.9 * a})`; c.fillRect(0, 0, G.W, G.H); c.globalCompositeOperation = 'source-over'; c.fillStyle = `rgba(20,14,10,${0.16 * a})`; c.fillRect(0, 0, G.W, G.H); } // 반격: 먹빛으로 바램
        if (this.flash > 0.02) { c.fillStyle = `rgba(150,28,18,${this.flash * 0.2})`; c.fillRect(0, 0, G.W, G.H); }
        if (this.fstate === 'versus') { this.drawVersus(c); }
        else {
        this.ui.drawHUD();
        if (this.tut) this.ui.drawTutorial(this.tut, this.tutSteps());
        if (this.prac) this.ui.drawPractice(this.prac);
        if (this.trial) this.ui.drawTrial(this.trial);
        this.ui.drawBanner(this.banner);
        if (this.cutin) this.ui.drawCutin(this.cutin);
        G.touch.draw(c, this.f1.qi >= 100);
        if (this.koCut) this.ui.drawKoCut(this.koCut);
        if (this.fstate === 'result') { const w = this.fighters[this.wins[0] >= 2 ? 0 : 1]; this.ui.drawResult(this.resultMenu, w, Math.min(1, this.resultT / 25), this.winLine); }
        }
      } else if (this.scene === 'run') {
        c.setTransform(k, 0, 0, k, 0, 0); this.run.render(c);
      } else {
        this.cam.x = G.WORLD_W / 2; this.cam.z = 1; this.cam.y = 0; this.cam.sx = this.cam.sy = 0;
        this.stage.drawBack(c, k, this.cam);
        this.stage.drawFront(c, k, this.cam);
        c.setTransform(k, 0, 0, k, 0, 0);
        if (this.scene === 'story') this.drawStory(c);
        else if (this.scene === 'title') this.ui.drawTitle(this.titleMenu);
        else if (this.scene === 'select') this.ui.drawSelect(this.sel);
        else if (this.scene === 'controls') this.ui.drawControls();
        else if (this.scene === 'records') this.ui.drawRecords();
      }
      if (this.canPause() && !this.koCut && !this.cutin) { c.setTransform(k, 0, 0, k, 0, 0); this.ui.drawPauseButton(this.scene === 'fight'); }
      if (!this.koCut && !this.cutin) { c.setTransform(k, 0, 0, k, 0, 0); this.ui.drawMuteButton(); }
      if (this.pz) { c.setTransform(k, 0, 0, k, 0, 0); this.ui.drawPauseOverlay(this.pz); }
      if (this.fade > 0) { c.setTransform(k, 0, 0, k, 0, 0); c.fillStyle = `rgba(236,226,201,${this.fade})`; c.fillRect(0, 0, G.W, G.H); }
      if (this.toast && this.toast.t > 0) { this.toast.t--; c.setTransform(k, 0, 0, k, 0, 0); G.text(c, this.toast.text, G.W / 2, this.scene === 'fight' ? 330 : this.scene === 'run' ? 1010 : 250, 52, '#16120e', { stroke: 'rgba(236,226,204,0.9)', strokeW: 8, alpha: Math.min(1, this.toast.t / 20) }); }
    }
  };

  Object.assign(G.Game.prototype, G.Modes);

  const start = () => {
    const game = new G.Game(document.getElementById('game'));
    G.game = game;
    game.boot();
  };
  // 잠금 화면 뒤에 늦게 불러와도 시작되도록
  if (document.readyState === 'loading') window.addEventListener('DOMContentLoaded', start); else start();
})(window.G);
