'use strict';
// =====================================================================
//  강호유랑 — run: 본편 「복수행」 (지도 · 노드 · 비급 · 살기/협기 · 저장)
//  기획: RUN_PLAN.md (2026-11-30 사용자 승인: 결투 단판 · 원수전 3판 2선승 · 체력 이어짐 ·
//         주화입마 = 받는 피해 +20% · 원수/적 이미지 전까지 다른 문파 무인으로 임시 배치)
// =====================================================================
(function (G) {
  const { clamp, lerp } = G;
  const SAVE = 'gangho_run_v1', HAN = 'gangho_han_total';
  const LS = {
    get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* 저장 불가 환경 */ } },
    del(k) { try { localStorage.removeItem(k); } catch (e) { /* 무시 */ } },
  };
  const INK = '#16120e', RED = '#a3241a', PAPER = '#ece2c9';
  const MAX_CH = 4;

  // ------------------------------------------------------------- 난이도 (ai: CPU 실력 단계를 올리는 폭)
  G.RUN_DIFF = [
    { name: '입문', desc: '처음 해 보는 사람에게. CPU가 느리고 잘 막지 않는다.', ai: -1, hp: 0.8, atk: 0.75 },
    { name: '강호', desc: '기본 난이도. 원수는 제법 강하다.', ai: 0, hp: 1, atk: 1 },
    { name: '고수', desc: 'CPU가 공격을 읽고 막으며 빈틈을 노린다.', ai: 1, hp: 1.2, atk: 1.25 },
    { name: '절정', desc: '헛친 공격은 반드시 벌받는다. 원수는 거의 실수하지 않는다.', ai: 2, hp: 1.45, atk: 1.5 },
  ];
  G.levelStep = (s) => (s.mode === 'run' || s.mode === 'trial' || s.mode === 'story' ? 1 : 2);

  // ------------------------------------------------------------- 전투 보정값
  G.defaultMods = () => ({ atk: 1, def: 1, finMul: 1, ripMul: 1, armorDef: 1, lifesteal: 0, qiOnBlock: 0, startQi: 0, dashInv: false, bleed: false, berserk: false });

  // ------------------------------------------------------------- 비급 15종
  const SECRETS = {
    cheolpo:   { name: '철포삼', type: 'common', desc: '최대 체력 +15 (지금 체력도 +15)', gain(r) { r.hpMax += 15; r.hp += 15; } },
    ungi:      { name: '운기조식', type: 'common', desc: '막기에 성공하면 내공 +8', mod: { qiOnBlock: 8 } },
    seonsu:    { name: '선수필승', type: 'common', desc: '전투를 내공 40으로 시작한다', mod: { startQi: 40 } },
    heup:      { name: '흡혈공', type: 'common', desc: '적중할 때마다 체력 1 회복', mod: { lifesteal: 1 } },
    yeonhwan:  { name: '연환각', type: 'common', desc: '3연계 마무리 피해 +50%', mod: { finMul: 1.5 } },
    gyeonggong:{ name: '경공술', type: 'common', desc: '경공(앞·뒤 두 번) 중 무적 시간 2배', mod: { dashInv: true } },
    geumgang:  { name: '금강불괴', type: 'common', desc: '받는 피해 -10%', mul: { def: 0.9 } },
    kwaegeom:  { name: '쾌검술', type: 'common', desc: '주는 피해 +10%', mul: { atk: 1.1 } },
    hwasan_l:  { name: '매화이십사수', type: 'heritage', sect: 'hwasan', desc: '매화낙영이 3타로 늘어난다' },
    jongnam_l: { name: '천하삼분검', type: 'heritage', sect: 'jongnam', desc: '간파 반격 피해 +60%', mod: { ripMul: 1.6 } },
    peng_l:    { name: '혼원벽력도', type: 'heritage', sect: 'peng', desc: '버팀 중 받는 피해 -50%', mod: { armorDef: 0.5 } },
    shaolin_l: { name: '금종조', type: 'heritage', sect: 'shaolin', desc: '백보신권 권풍이 2발 나간다' },
    tang_l:    { name: '칠보추혼', type: 'heritage', sect: 'tang', desc: '독무의 피해 2배' },
    emei_l:    { name: '금정심법', type: 'heritage', sect: 'emei', desc: '막기에 성공하면 내공 +6 · 받는 피해 -8%', mod: { qiOnBlock: 6 }, mul: { def: 0.92 } },
    jegal_l:   { name: '팔진천기도', type: 'heritage', sect: 'jegal', desc: '주는 피해 +6% · 막기에 성공하면 내공 +4', mod: { qiOnBlock: 4 }, mul: { atk: 1.06 } },
    gwisu_s:   { name: '귀수의 조법', type: 'stolen', desc: '적중하면 출혈 (3초간 지속 피해)', mod: { bleed: true } },
    hyeoldo_s: { name: '혈도의 광기', type: 'stolen', desc: '체력 30% 이하일 때 주는 피해 +40%', mod: { berserk: true } },
    muhyeong_s:{ name: '무형검의 심법', type: 'stolen', desc: '주는 피해 +15% · 내공 30으로 시작', mod: { startQi: 30 }, mul: { atk: 1.15 } },
    rujoo_s:   { name: '루주의 흑염공', type: 'stolen', desc: '적중할 때 체력 1 회복 · 받는 피해 -15%', mod: { lifesteal: 1 }, mul: { def: 0.85 } },
  };
  // 일반 적 특성 — 장이 깊어질수록 자주 붙는다
  const TRAITS = [
    { k: '철갑', desc: '받는 피해 -25%', mods: { def: 0.75 } },
    { k: '독수', desc: '맞으면 출혈', mods: { bleed: true } },
    { k: '광폭', desc: '체력이 낮으면 크게 강해진다', mods: { berserk: true, atk: 1.1 } },
    { k: '흡혈', desc: '때릴 때마다 체력 회복', mods: { lifesteal: 2 } },
    { k: '쾌검', desc: '주는 피해 +20%', mods: { atk: 1.2 } },
  ];
  // 엔딩
  const ENDINGS = {
    hyeopgaek: { name: '협객', hanja: '俠客', img: 'end_hyeopgaek', how: '협기로 끝까지 간다', lines: ['무영루는 무너졌고, 나는 칼을 거두었다.', '살려 보낸 자들이 강호에 내 이름을 전한다.', '복수 대신 협(俠)을 남긴 길이었다.'] },
    bokgwi: { name: '복수귀', hanja: '復讐鬼', img: 'end_bokgwi', how: '살기로 끝까지 간다', lines: ['마지막 원수의 피가 빗물에 씻겨 간다.', '원수는 모두 베었으나, 내 안의 무언가도 함께 죽었다.', '강호는 나를 복수귀라 부른다.'] },
    nangin: { name: '낭인', hanja: '浪人', img: 'end_nangin', how: '어느 쪽에도 기울지 않는다', lines: ['복수는 끝났다. 돌아갈 문파도, 기다리는 이도 없다.', '객잔 구석에서 술잔을 기울이며', '바람 부는 대로 강호를 떠돈다.'] },
    true: { name: '진상', hanja: '眞相', img: 'end_true', how: '숨은 장의 흑막을 벤다', lines: ['무영루를 세운 손은 정파의 장로, 청허자였다.', '그의 검이 꺾이던 날, 혈월야의 원한도 함께 풀렸다.', '진상을 강호에 알리고, 나는 사부의 묘로 돌아간다.'] },
  };
  G.ENDINGS = ENDINGS;

  // ------------------------------------------------------------- 기록 (브라우저에 남는 누적 통계)
  G.Records = {
    KEY: 'gangho_records',
    get() { return Object.assign({ runs: 0, deaths: 0, clears: {}, bestCh: 0, endings: {}, sects: {}, kills: 0, bosses: 0, silver: 0, ultKO: 0, tutorial: false }, LS.get(this.KEY) || {}); },
    add(fn) { const d = this.get(); fn(d); LS.set(this.KEY, d); },
  };
  G.SECRETS = SECRETS;
  const TYPE_NAME = { common: '기연 신공', heritage: '사부의 유산', stolen: '탈취 무공' };
  const CARD_IMG = { common: 'ui_card_encounter', heritage: 'ui_card_heritage', stolen: 'ui_card_stolen' };

  // ------------------------------------------------------------- 장 · 원수
  const CHAPTERS = {
    1: { name: '저잣거리', stage: 'ch1', foes: ['흑도 패거리', '무영루 살수'], intro: '무영루의 첫 그림자, 귀수가 저잣거리에 숨어들었다는 소문이 돈다.' },
    2: { name: '녹림협곡', stage: 'ch2', foes: ['녹림도', '무영루 살수'], intro: '귀수가 남긴 말을 따라, 혈도가 산채를 차린 녹림의 협곡으로 들어선다.' },
    3: { name: '폐사찰', stage: 'ch3', foes: ['무영루 살수', '무영루 정예', '흑도 패거리'], intro: '혈도의 마지막 말을 좇아 버려진 산사로 향한다. 종소리 대신 칼바람이 분다.' },
    4: { name: '무영루', stage: 'ch4', foes: ['무영루 정예', '무영루 살수'], intro: '마침내 그림자 없는 자들의 본거지, 무영루의 문 앞에 섰다.' },
  };
  const BOSSES = {
    1: { base: 'tang', sprite: 'gwisu', name: '귀수', title: '무영루 일장주', hp: 150, level: 1, steal: 'gwisu_s', ultFx: 'fx_boss_gwisu', ultName: '귀조쇄혼',
      img: { full: 'guisu_full', portrait: 'guisu_portrait', cutin: 'guisu_cutin' }, face: { cx: 0.64, cy: 0.45, r: 0.24 },
      last: '크흐흐… 무영루의 칼은 하나가 아니다… 녹림의 혈도를 찾아라…' },
    2: { base: 'peng', sprite: 'hyeoldo', name: '혈도', title: '무영루 이장주', hp: 175, level: 2, steal: 'hyeoldo_s', ultFx: 'fx_boss_hyeoldo', ultName: '혈해만도',
      img: { full: 'hyeoldo_full', portrait: 'hyeoldo_portrait', cutin: 'hyeoldo_cutin' }, face: { cx: 0.54, cy: 0.36, r: 0.25 },
      last: '이 몸을 베어도… 폐사찰의 무형검이 네 목을 기다린다…' },
    3: { base: 'jongnam', sprite: 'muhyeong', name: '무형검', title: '무영루 삼장주', hp: 200, level: 2, steal: 'muhyeong_s', ultFx: 'fx_boss_muhyeong', ultName: '무형무적',
      img: { full: 'muhyeonggeom_full', portrait: 'muhyeonggeom_portrait', cutin: 'muhyeonggeom_cutin' }, face: { cx: 0.6, cy: 0.42, r: 0.24 },
      last: '보이지 않는 검도… 결국 베이는구나… 루주는 무영루 꼭대기에서 기다린다…' },
    4: { base: 'hwasan', sprite: 'rujoo', name: '루주', title: '무영루주', hp: 240, level: 3, steal: 'rujoo_s', ultFx: 'fx_boss_rujoo', ultName: '흑염무영',
      img: { full: 'ruju_full', portrait: 'ruju_portrait', cutin: 'ruju_cutin' }, face: { cx: 0.66, cy: 0.38, r: 0.22 },
      last: '나를 베어도… 무영루를 세운 손은 따로 있다… 정파의… 그…' },
  };
  // 숨은 장: 복수록 단서 5개 이상이면 루주 뒤에 나타난다
  const HIDDEN = { base: 'jongnam', sprite: 'heukmak', name: '청허자', title: '무영루를 세운 자', hp: 270, level: 3, ultName: '천마회귀', stage: 'hidden', stageName: '숨은 장',
    face: { cx: 0.27, cy: 0.32, r: 0.1 }, last: '정파니 사파니… 모두 내가 쥔 바둑돌이었다…' };
  const INTRO = {
    hwasan:  ['혈월이 뜬 밤, 화산의 매화림이 붉게 물들었다.', '사부는 마지막 숨으로 두 글자를 남겼다 — 無影.', '매화검 한 자루를 쥐고, 나는 산을 내려간다.'],
    jongnam: ['운해가 걷힌 새벽, 종남의 도관은 고요했다.', '스승의 가슴에는 그림자 없는 칼자국이 있었다.', '검은 바르게, 복수는 끝까지.'],
    peng:    ['하북의 범이 쓰러진 밤, 팽가의 대문이 불탔다.', '아버지의 도는 두 동강 나 있었다.', '오호의 이름으로, 무영루를 베어 넘긴다.'],
    shaolin: ['숭산의 종이 울리지 않은 밤이 있었다.', '방장 사부는 합장한 채 숨을 거두었다.', '살생을 금한 몸이나, 오늘만은 계율을 내려놓는다.'],
    emei:    ['아미산 금정에 달이 뜨지 않은 밤이었다.', '사태 스승은 불진을 쥔 채 앉은 자리에서 숨을 거두었다.', '자비는 거두지 않되, 검은 끝까지 겨눈다.'],
    jegal:   ['와룡 선조의 위패 앞에서 팔괘 등불이 하나씩 꺼졌다.', '숙부는 바둑판을 마주한 채 숨을 거두었다. 마지막 돌은 「無」 자 자리에 놓여 있었다.', '판을 짠 자가 있다면, 그보다 한 수 앞을 둔다.'],
    tang:    ['사천의 독이 듣지 않는 자들이 왔다.', '가주는 독침 하나 쏘지 못하고 쓰러졌다.', '당가의 빚은 반드시 갚는다.'],
  };
  const MASTER_IMG = { hwasan: 'npc_master_hwasan', jongnam: 'npc_master_jongnam', peng: 'npc_master_paeng', shaolin: 'npc_master_sorim', tang: 'npc_master_dang', emei: 'npc_master_emei', jegal: 'npc_master_jegal' };
  const NODE_NAME = { duel: '결투', chase: '추격', inn: '객잔', encounter: '기연', grave: '사부의 묘', boss: '원수' };
  const NODE_DESC = { duel: '무영루에 매수된 무인과 1:1', chase: '강한 정예 · 이기면 단서', inn: '회복 · 비급 구매 · 정보', encounter: '무슨 일이 생길지 모른다', grave: '사부의 유산 또는 회복', boss: '원수와의 결전 (3판 2선승)' };

  // ------------------------------------------------------------- 유틸
  const pickW = (rng, w) => { let t = 0; for (const k in w) t += w[k]; let x = rng() * t; for (const k in w) { x -= w[k]; if (x <= 0) return k; } return Object.keys(w)[0]; };
  const shuffle = (rng, a) => { for (let i = a.length - 1; i > 0; i--) { const j = (rng() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const wrapPx = (c, str, maxW) => { const out = []; let line = ''; for (const ch of str) { if (c.measureText(line + ch).width > maxW && line) { let cut = line.lastIndexOf(' '); if (cut > line.length * 0.5) { out.push(line.slice(0, cut)); line = line.slice(cut + 1) + ch; } else { out.push(line); line = ch.trim(); } } else line += ch; } if (line) out.push(line); return out; };
  const wrap = (str, n) => { const out = []; let line = ''; for (const w of str.split(' ')) { if ((line + ' ' + w).trim().length > n && line) { out.push(line); line = w; } else line = (line + ' ' + w).trim(); } if (line) out.push(line); return out; };
  function finalize(m) {
    m.total = m.frames.reduce((a, f) => a + f[0], 0); m.hits = m.hits || [];
    const f = m.hits.map((h) => h.from).concat((m.proj || []).map((p) => p.f));
    m.firstHit = f.length ? Math.min(...f) : (m.counter ? m.counter[0] : 999); return m;
  }

  function genMap(seed) {
    const rng = G.seeded(seed), cols = [];
    for (let c = 0; c < 7; c++) {
      const n = c === 3 || c === 6 ? 1 : c === 0 ? 2 : 2 + (rng() < 0.5 ? 1 : 0), col = [];
      for (let i = 0; i < n; i++) {
        let type = c === 6 ? 'boss' : c === 3 ? 'grave' : c === 0 ? 'duel' : pickW(rng, { duel: 45, chase: 15, inn: 15, encounter: 15 });
        if (c === 5 && type === 'chase' && rng() < 0.5) type = 'inn'; // 원수 직전엔 쉼터가 조금 더 자주
        const ys = n === 1 ? [560] : n === 2 ? [430, 700] : [360, 565, 770];
        col.push({ id: c * 10 + i, c, i, type, next: [], done: false, x: 250 + c * 236 + (rng() - 0.5) * 40, y: ys[i] + (rng() - 0.5) * 50 });
      }
      cols.push(col);
    }
    for (let c = 0; c < 6; c++) {
      const a = cols[c], b = cols[c + 1];
      a.forEach((nd, i) => {
        const j = a.length === 1 ? Math.round((b.length - 1) / 2) : Math.round(i * (b.length - 1) / (a.length - 1));
        nd.next.push(b[j].id);
        const k = j + (rng() < 0.5 ? -1 : 1);
        if (b.length > 1 && k >= 0 && k < b.length && rng() < 0.45) nd.next.push(b[k].id);
      });
      b.forEach((nd, j) => {
        if (!a.some((p) => p.next.includes(nd.id))) a[Math.round(j * (a.length - 1) / Math.max(1, b.length - 1))].next.push(nd.id);
      });
      if (b.length === 1) a.forEach((p) => { if (!p.next.includes(b[0].id)) p.next.push(b[0].id); });
    }
    return cols;
  }

  // =========================================================== 복수행
  G.Run = class {
    static hasSave() { const s = LS.get(SAVE); return !!(s && s.v === 1); }
    static hanTotal() { return LS.get(HAN) || 0; }
    constructor(game) { this.g = game; this.screen = 'map'; this.sel = 0; this.t = 0; }

    // ----- 시작 · 저장
    newRun(sect, diff = 1) {
      const base = G.SECTS[sect];
      this.r = { v: 1, sect, diff, ch: 1, seed: (Math.random() * 1e9) | 0, pos: null, hp: base.hp, hpMax: base.hp, silver: 30, clues: 0, karma: 0,
        secrets: [], han: 0, benefactorUsed: false, bossBuff: false, kills: 0 };
      this.r.map = genMap(this.r.seed + 1);
      G.Records.add((d) => { d.runs++; d.sects[sect] = (d.sects[sect] || 0) + 1; });
      this.toIntro(); this.g.go('run'); G.audio.startMusic('title');
    }
    continueRun() {
      const s = LS.get(SAVE); if (!s) return false; this.r = s; this.g.go('run'); G.audio.startMusic('title');
      const rs = s.resume;
      if (rs && typeof this[rs.fn] === 'function') { this.curNode = rs.node != null ? this.node(rs.node) : null; this.screen = 'map'; this[rs.fn](...(rs.args || [])); }
      else this.toMap();
      this.toast('지난 복수행을 이어 간다'); return true;
    }
    // 이어하기 미리보기 (제목 화면)
    static saveSummary() { const s = LS.get(SAVE); if (!s || s.v !== 1) return ''; return `${G.SECTS[s.sect].name} · ${s.hidden ? '숨은 장' : '제' + s.ch + '장'} · 체력 ${Math.ceil(s.hp)}/${s.hpMax}`; }
    // 전투에 이긴 뒤 보상 화면에서 꺼도 이어할 수 있게 저장
    saveResume(fn, args) { this.r.resume = { fn, args: args || [], node: this.curNode ? this.curNode.id : null }; this.save(); }
    save() { LS.set(SAVE, this.r); }
    node(id) { for (const col of this.r.map) for (const n of col) if (n.id === id) return n; return null; }
    reachable() { const r = this.r; if (r.pos == null) return r.map[0]; const cur = this.node(r.pos); return cur.next.map((id) => this.node(id)); }
    get karma() { return this.r.karma; }
    addKarma(d) { this.r.karma = G.clamp(this.r.karma + d, -100, 100); }

    // ----- 화면 전환
    toIntro() { this.screen = 'intro'; this.page = 0; this.t = 0; }
    toMap() { this.screen = 'map'; this.sel = 0; this.t = 0; if (this.r) this.r.resume = null; this.save(); }
    panel(p) { this.screen = 'panel'; this.p = p; this.sel = Math.max(0, p.options.findIndex((o) => !o.disabled)); this.t = 0; }
    cards(ids, title, onDone, skipText) { this.screen = 'cards'; this.cardIds = ids; this.cardTitle = title; this.cardDone = onDone; this.cardSkip = skipText || '넘긴다 (은자 +10)'; this.sel = 0; this.t = 0; }
    toast(text) { this.g.toast = { text, t: 160 }; }

    // ----- 노드
    enter(nd) {
      G.audio.play('select'); this.curNode = nd;
      if (nd.type === 'duel' || nd.type === 'chase' || nd.type === 'boss') { this.save(); this.fight(nd.type); }
      else if (nd.type === 'inn') this.inn();
      else if (nd.type === 'encounter') this.encounter();
      else if (nd.type === 'grave') this.grave();
    }
    complete() {
      const nd = this.curNode; if (nd) { nd.done = true; this.r.pos = nd.id; }
      this.curNode = null; this.toMap();
    }

    // ----- 전투
    playerSect() {
      const r = this.r, base = G.SECTS[r.sect], moves = Object.assign({}, base.moves);
      const has = (id) => r.secrets.includes(id);
      if (has('hwasan_l')) {
        const s1 = base.moves.S1, last = s1.frames[s1.frames.length - 1];
        moves.S1 = finalize(Object.assign({}, s1, { frames: s1.frames.slice(0, -1).concat([[4, 'spinC', 'lin'], [4, 'spinD', 'lin'], last]),
          hits: [s1.hits[0], Object.assign({}, s1.hits[1], { kb: 3 }), Object.assign({}, s1.hits[1], { from: 25, to: 30, dmg: 6, kb: 14, petals: 18, sw: { img: 'fx_slash_01', x: 140, y: -240, w: 700 } })],
          chain: Object.assign({}, s1.chain, { after: 34 }) }));
      }
      if (has('shaolin_l')) {
        const s2 = base.moves.S2, p0 = s2.proj[0];
        moves.S2 = finalize(Object.assign({}, s2, { frames: [[8, 'L1w', 'out'], [4, 'L1h', 'snap'], [4, 'L1w', 'out'], [4, 'L1h', 'snap'], [12, 'idle', 'io']],
          sfx: s2.sfx.concat([[16, 'swingH']]), proj: [p0, Object.assign({}, p0, { f: 16 })] }));
      }
      if (has('tang_l')) {
        const s2 = base.moves.S2;
        moves.S2 = finalize(Object.assign({}, s2, { proj: s2.proj.map((p) => Object.assign({}, p, { zdmg: p.zdmg * 2 })) }));
      }
      return Object.assign({}, base, { hp: r.hpMax, moves });
    }
    playerMods(isBoss) {
      const m = G.defaultMods(), r = this.r;
      for (const id of r.secrets) { const s = SECRETS[id]; if (s.mod) Object.assign(m, s.mod); if (s.mul) for (const k in s.mul) m[k] *= s.mul[k]; }
      if (r.karma >= 50) m.atk *= 1.15;   // 살기 50+
      if (r.karma >= 80) m.def *= 1.2;    // 주화입마: 받는 피해 +20%
      if (isBoss && r.bossBuff) m.atk *= 1.1;
      m.atk *= 1 + 0.08 * (r.forge || 0); // 대장간에서 벼린 칼
      return m;
    }
    enemySect(kind) {
      const r = this.r;
      if (kind === 'boss' || kind === 'hidden') {
        const b = kind === 'hidden' ? HIDDEN : BOSSES[r.ch], base = G.SECTS[b.base];
        const moves = Object.assign({}, base.moves, G.bossMoves(b.sprite), { ULT: Object.assign({}, base.moves.ULT, { name: b.ultName }) });
        let sprite = b.sprite, img = b.img, ultFx = b.ultFx, face = b.face;
        if (kind === 'hidden') {
          // 흑막 그림이 아직 없으면: 전투는 무형검 자세, 초상·전신은 드러난 모습 그림
          if (!(G.SPRITE_META || {}).heukmak) sprite = 'muhyeong';
          const has = (n) => G.hasImg(n);
          img = { full: has('heukmak_full') ? 'heukmak_full' : 'boss_heukmak_reveal', portrait: has('heukmak_portrait') ? 'heukmak_portrait' : 'boss_heukmak_reveal',
            cutin: has('heukmak_cutin') ? 'heukmak_cutin' : 'boss_heukmak_reveal' };
          if (has('heukmak_portrait')) face = { cx: 0.54, cy: 0.23, r: 0.14 };
          ultFx = has('fx_boss_heukmak') ? 'fx_boss_heukmak' : 'fx_ult_jongnam';
        }
        return Object.assign({}, base, { sprite, name: b.name, title: b.title, hp: b.hp, img, face, ultFx, moves });
      }
      const rng = Math.random, others = G.SECT_ORDER.filter((k) => k !== r.sect), base = G.SECTS[others[(rng() * others.length) | 0]];
      if (kind === 'trial') return Object.assign({}, base, { name: '은거 고수', title: '옛 ' + base.name + ' 장로', hp: Math.round(base.hp * 1.1),
        img: Object.assign({}, base.img, { portrait: 'npc_hermit' }), face: { cx: 0.53, cy: 0.27, r: 0.2 } });
      const foes = CHAPTERS[r.ch].foes, name = kind === 'chase' ? '무영루 정예' : foes[(rng() * foes.length) | 0];
      const hpMul = (kind === 'chase' ? 1.15 : 0.8) + 0.1 * (r.ch - 1);
      // 일반 적: 자기 그림 + 무기에 맞는 문파의 기술을 빌려 씀
      const FOE = {
        '흑도 패거리': { sprite: 'heukdo', base: 'peng', img: 'enemy_heukdo', title: '저잣거리 흑도', hp: 100, face: { cx: 0.45, cy: 0.17, r: 0.1 } },
        '무영루 살수': { sprite: 'salsu', base: 'tang', img: 'enemy_salsu', title: '그림자 없는 칼', hp: 90, face: { cx: 0.32, cy: 0.125, r: 0.09 } },
        '녹림도': { sprite: 'nokrim', base: 'peng', img: 'enemy_nokrim', title: '녹림 산적', hp: 110, face: { cx: 0.59, cy: 0.17, r: 0.1 } },
        '무영루 정예': { sprite: 'elite', base: 'jongnam', img: 'enemy_elite', title: '무영루 정예 검수', hp: 105, face: { cx: 0.52, cy: 0.235, r: 0.09 } },
      }[name];
      if (FOE) {
        const fb = G.SECTS[FOE.base], fm = Object.assign({}, fb.moves); delete fm.ULT; // 일반 적은 필살 없음 (원수만)
        return Object.assign({}, fb, { sprite: FOE.sprite, name, title: FOE.title, hp: Math.round(FOE.hp * hpMul), moves: fm,
          img: { full: FOE.img, portrait: FOE.img, cutin: fb.img.cutin }, face: FOE.face });
      }
      return Object.assign({}, base, { name, title: '매수된 ' + base.name + ' 무인', hp: Math.round(base.hp * hpMul) });
    }
    fight(kind) {
      const r = this.r; this.fightKind = kind;
      const D = G.RUN_DIFF[r.diff ?? 1];
      const base = kind === 'hidden' ? HIDDEN.level : kind === 'boss' ? BOSSES[r.ch].level : kind === 'trial' ? 2 : kind === 'chase' ? Math.min(2, r.ch) : Math.min(2, r.ch - 1);
      const level = G.clamp(base + D.ai, 0, G.AI_LEVELS.length - 1);
      const enemy = this.enemySect(kind); enemy.hp = Math.round(enemy.hp * D.hp);
      const emods = { atk: D.atk };
      const tChance = kind === 'chase' ? [0.3, 1, 1, 1][r.ch - 1] : kind === 'duel' ? [0.15, 0.35, 0.55, 0.75][r.ch - 1] : 0;
      if (Math.random() < tChance) {
        const t = TRAITS[(Math.random() * TRAITS.length) | 0];
        Object.assign(emods, t.mods, { atk: D.atk * (t.mods.atk || 1) });
        enemy.name = `${enemy.name} · ${t.k}`;
        setTimeout(() => this.toast(`적의 특성 「${t.k}」 — ${t.desc}`), 50);
      }
      this.g.startRunFight({
        player: this.playerSect(), enemy, level, need: kind === 'boss' || kind === 'hidden' ? 2 : 1,
        hp: r.hp, hpMax: r.hpMax, pmods: this.playerMods(kind === 'boss' || kind === 'hidden'), emods, potion: (r.potions || 0) > 0,
        stage: kind === 'hidden' ? HIDDEN.stage : CHAPTERS[r.ch].stage, stageName: kind === 'hidden' ? HIDDEN.stageName : CHAPTERS[r.ch].name, music: kind === 'boss' || kind === 'hidden' ? 'boss' : 'fight',
        benefactor: r.karma <= -80 && !r.benefactorUsed,
      });
    }
    useBenefactor() { this.r.benefactorUsed = true; }
    usePotion() { this.r.potions = Math.max(0, (this.r.potions || 0) - 1); }
    afterFight(win, hp) {
      const r = this.r, kind = this.fightKind; this.g.go('run'); G.audio.startMusic('title');
      if (!win) { this.death(); return; }
      r.hp = Math.max(1, Math.min(r.hpMax, Math.round(hp)));
      if (kind === 'trial') { this.saveResume('rewardCards', ['common', false, '은거 고수의 가르침']); this.rewardCards('common', false, '은거 고수의 가르침'); return; }
      if (kind === 'boss') { this.saveResume('bossDefeated'); this.bossDefeated(); return; }
      if (kind === 'hidden') { r.hiddenWon = true; G.Records.add((d) => { d.kills++; d.bosses++; }); this.finish(); return; }
      const silver = kind === 'chase' ? 25 : 15 + ((Math.random() * 11) | 0);
      r.silver += silver; r.han += kind === 'chase' ? 5 : 1; r.kills++;
      G.Records.add((d) => { d.kills++; });
      if (kind === 'chase') { r.clues++; this.toast(`단서를 얻었다 (복수록 ${r.clues})`); }
      this.saveResume('mercy', [silver]);
      this.mercy(silver);
    }
    mercy(silver) {
      this.panel({
        bg: 'bg_hyeolwolya', title: '쓰러진 적', lines: ['적이 무릎을 꿇고 목숨을 구걸한다.', `적의 전대에서 은자 ${silver}냥을 챙겼다.`],
        options: [
          { label: '벤다', note: '살기 +15 · 탈취 무공이 보상에 섞인다', fn: () => { this.addKarma(15); G.audio.play('hitH'); this.rewardCards('common', true); } },
          { label: '살려 보낸다', note: '협기 +15 · 은자나 단서를 줄 때가 있다', fn: () => {
            this.addKarma(-15); const r = this.r;
            if (Math.random() < (r.karma <= -50 ? 0.5 : 0.25)) { if (Math.random() < 0.5) { r.clues++; this.toast(`목숨을 건진 자가 단서를 알려 주었다 (복수록 ${r.clues})`); } else { r.silver += 10; this.toast('은혜를 갚겠다며 은자 10냥을 건넸다'); } }
            this.rewardCards('common', false); } },
        ],
      });
    }
    rewardCards(kind, killed, title) {
      const r = this.r, owned = (id) => r.secrets.includes(id);
      let pool = Object.keys(SECRETS).filter((id) => SECRETS[id].type === 'common' && !owned(id));
      shuffle(Math.random, pool);
      // 탈취 무공은 이미 만났거나 지금 장의 원수 것만 (무영루 졸개가 원수의 무공을 흉내 냄)
      const known = Object.keys(BOSSES).filter((ch) => +ch <= r.ch).map((ch) => BOSSES[ch].steal);
      const stolen = known.filter((id) => !owned(id));
      const ids = pool.slice(0, 3);
      if (killed && stolen.length && Math.random() < 0.6) ids[ids.length ? Math.min(2, ids.length - 1) : 0] = stolen[(Math.random() * stolen.length) | 0];
      if (!ids.length) { r.silver += 20; this.toast('더 배울 비급이 없다. 은자 +20'); this.complete(); return; }
      this.cards(ids, title || '비급을 하나 고르시오', (id) => { if (id) this.learn(id); this.complete(); });
    }
    learn(id) { const r = this.r, s = SECRETS[id]; if (r.secrets.includes(id)) return; r.secrets.push(id); if (s.gain) s.gain(r); this.toast(`「${s.name}」을 익혔다`); G.audio.play('petal'); }
    bossDefeated() {
      const r = this.r, b = BOSSES[r.ch];
      r.han += 30; r.clues++;
      G.Records.add((d) => { d.kills++; d.bosses++; });
      this.panel({
        bg: 'bg_hyeolwolya', portrait: b.img.portrait, title: `원수 ${b.name}`, lines: ['「' + b.last + '」', `(단서 +1 · 복수록 ${r.clues})`],
        options: [
          { label: '벤다', note: `살기 +15 · 탈취 무공 「${SECRETS[b.steal].name}」을 빼앗는다`, fn: () => { this.addKarma(15); this.learn(b.steal); this.nextChapter(); } },
          { label: '무공을 폐하고 살려 보낸다', note: '협기 +15 · 단서 +1', fn: () => { this.addKarma(-15); r.clues++; this.nextChapter(); } },
        ],
      });
    }
    nextChapter() {
      const r = this.r;
      if (this.curNode) { this.curNode.done = true; r.pos = this.curNode.id; this.curNode = null; }
      r.han += 10;
      if (r.ch >= MAX_CH) { if (r.clues >= 5) { this.saveResume('hiddenReveal'); this.hiddenReveal(); } else this.finish(); return; }
      r.ch++; r.map = genMap(r.seed + r.ch * 7); r.pos = null; r.bossBuff = false;
      const heal = Math.round(r.hpMax * 0.3); r.hp = Math.min(r.hpMax, r.hp + heal);
      this.panel({ bg: 'bg_map', title: `제${r.ch}장 · ${CHAPTERS[r.ch].name}`, lines: [CHAPTERS[r.ch].intro, `길을 떠나기 전 숨을 고른다. (체력 +${heal})`],
        options: [{ label: '길을 나선다', fn: () => this.toMap() }] });
    }
    hiddenReveal() {
      const r = this.r;
      this.panel({ bg: 'bg_hyeolwolya', portrait: 'boss_heukmak_shadow', title: '숨은 장 · 흑막',
        lines: ['루주가 숨을 거두며 한 사람의 이름을 흘렸다.', `모아 온 복수록 단서 ${r.clues}개가 한곳을 가리킨다 — 정파의 한가운데, 장로 청허자.`],
        options: [
          { label: '흑막을 찾아간다', note: '숨은 장의 결전 (3판 2선승) · 이기면 진상 엔딩', fn: () => { r.hidden = true; r.hp = Math.min(r.hpMax, r.hp + Math.round(r.hpMax * 0.5)); this.save(); this.fight('hidden'); } },
          { label: '여기서 칼을 거둔다', note: '진상을 덮어 두고 복수행을 끝낸다', fn: () => this.finish() },
        ] });
    }
    death() {
      const r = this.r; LS.set(HAN, G.Run.hanTotal() + r.han); LS.del(SAVE);
      G.Records.add((d) => { d.deaths++; d.bestCh = Math.max(d.bestCh, r.ch - 1); });
      this.panel({ bg: 'bg_hyeolwolya', title: '복수는 여기서 끊겼다', lines: [r.hidden ? '숨은 장에서 흑막 청허자의 손에 쓰러졌다.' : `제${r.ch}장 ${CHAPTERS[r.ch].name}에서 쓰러졌다.`, `얻은 한(恨) ${r.han} · 쌓인 한 ${G.Run.hanTotal()} · 익힌 비급 ${r.secrets.length}개`],
        options: [{ label: '처음으로', fn: () => this.g.toTitle() }] });
    }
    finish() {
      const r = this.r; LS.set(HAN, G.Run.hanTotal() + r.han); LS.del(SAVE);
      const key = r.hiddenWon ? 'true' : r.karma >= 50 ? 'bokgwi' : r.karma <= -50 ? 'hyeopgaek' : 'nangin';
      let first = false;
      G.Records.add((d) => { first = !d.endings[key]; d.endings[key] = true; d.clears[r.diff ?? 1] = true; d.bestCh = 4; });
      this.ending = { key, first, han: r.han, clues: r.clues, secrets: r.secrets.length }; this.screen = 'ending'; this.t = 0; G.need([ENDINGS[key].img]);
      G.audio.startMusic('title'); G.audio.play('gong');
    }

    // ----- 객잔 · 기연 · 사부의 묘
    inn() {
      const r = this.r, disc = r.karma <= -50 ? 0.7 : 1, cost = (v) => Math.round(v * disc), forge = r.forge || 0, pots = r.potions || 0;
      const c1 = cost(20), c2 = cost(40), c3 = cost(r.bossBuff ? 30 : 15), c4 = cost(30 + forge * 15), c5 = cost(25);
      this.panel({
        bg: 'bg_inn', portrait: 'npc_innkeeper', title: '객잔', lines: ['"어서 오시오, 손님. 무엇이 필요하시오?"', `가진 은자 ${r.silver}냥` + (disc < 1 ? ' · 협기 덕에 30% 할인' : '')],
        options: [
          { label: `쉬어 간다 (은자 ${c1})`, note: '체력 30% 회복', disabled: r.silver < c1 || r.hp >= r.hpMax, fn: () => { r.silver -= c1; const h = Math.round(r.hpMax * 0.3); r.hp = Math.min(r.hpMax, r.hp + h); this.toast(`체력 +${h}`); this.complete(); } },
          { label: `비급을 산다 (은자 ${c2})`, note: '비급 3권 중 1권', disabled: r.silver < c2, fn: () => { r.silver -= c2; this.rewardCards('common', false, '객잔 주인이 내놓은 비급'); } },
          { label: forge >= 3 ? '대장간 · 더 벼릴 수 없다' : `대장간에서 칼을 벼린다 (은자 ${c4})`, note: `주는 피해 +8% (지금 ${forge}/3번)`, disabled: forge >= 3 || r.silver < c4, fn: () => { r.silver -= c4; r.forge = forge + 1; G.audio.play('block'); this.toast(`칼날이 한층 날카로워졌다 (주는 피해 +${r.forge * 8}%)`); this.complete(); } },
          { label: `금창약을 산다 (은자 ${c5})`, note: `전투 중 체력 25% 아래에서 30% 회복 (지금 ${pots}/2개)`, disabled: pots >= 2 || r.silver < c5, fn: () => { r.silver -= c5; r.potions = pots + 1; this.toast('금창약을 품에 넣었다'); this.complete(); } },
          { label: `정보를 산다 (은자 ${c3})`, note: r.bossBuff ? '무영루의 행방 · 복수록 단서 +1' : `원수 ${BOSSES[r.ch].name}의 버릇 · 다음 원수전 주는 피해 +10%`, disabled: r.silver < c3, fn: () => { r.silver -= c3; if (r.bossBuff) { r.clues++; this.toast(`무영루의 행방을 들었다 (복수록 ${r.clues})`); } else { r.bossBuff = true; this.toast(`${BOSSES[r.ch].name}의 버릇을 알아냈다`); } this.complete(); } },
          { label: '그냥 떠난다', fn: () => this.complete() },
        ],
      });
    }
    encounter() {
      const r = this.r, ev = (Math.random() * 4) | 0;
      if (ev === 0) this.panel({ bg: 'bg_grave', title: '기연 · 동굴', lines: ['비를 피해 들어간 동굴 깊은 곳에 낡은 비급 한 권이 놓여 있다.'],
        options: [{ label: '펼쳐 본다', note: '비급 1권', fn: () => this.rewardCards('common', false, '동굴 속 비급') }, { label: '그냥 지나간다', fn: () => this.complete() }] });
      else if (ev === 1) this.panel({ bg: 'bg_map', title: '기연 · 함정', lines: ['길목에 무영루가 깔아 둔 독침 함정이 있다.'],
        options: [
          { label: '뚫고 지나간다', note: '체력 -12', fn: () => { r.hp = Math.max(1, r.hp - 12); G.audio.play('hitL'); this.toast('독침에 찔렸다 (체력 -12)'); this.complete(); } },
          { label: '멀리 돌아간다', note: '은자 -15 (뱃삯)', disabled: r.silver < 15, fn: () => { r.silver -= 15; this.complete(); } },
        ] });
      else if (ev === 2) this.panel({ bg: 'bg_grave', portrait: 'npc_hermit', title: '기연 · 은거 고수', lines: ['백발의 노인이 길을 막는다.', '"실력을 보여 주면 가르침을 주마."'],
        options: [{ label: '비무에 응한다', note: '이기면 비급 · 지면 복수행이 끝난다', fn: () => { this.save(); this.fight('trial'); } }, { label: '정중히 사양한다', fn: () => this.complete() }] });
      else this.panel({ bg: 'bg_inn', title: '기연 · 다친 행인', lines: ['무영루에게 당한 행인이 길가에 쓰러져 있다.'],
        options: [
          { label: '은자 10을 주고 돕는다', note: '협기 +10', disabled: r.silver < 10, fn: () => { r.silver -= 10; this.addKarma(-10); if (Math.random() < 0.4) { r.clues++; this.toast(`행인이 무영루의 행방을 알려 주었다 (복수록 ${r.clues})`); } this.complete(); } },
          { label: '가진 것을 빼앗는다', note: '살기 +10 · 은자 +15', fn: () => { this.addKarma(10); r.silver += 15; this.complete(); } },
          { label: '지나친다', fn: () => this.complete() },
        ] });
    }
    grave() {
      const r = this.r, her = r.sect + '_l', s = SECRETS[her];
      this.panel({ bg: 'bg_grave', portrait: MASTER_IMG[r.sect], title: '사부의 묘', lines: ['사부의 이름이 새겨진 비석 앞에서 향을 피운다.', '「맹세」하라. 무엇을 짊어지고 갈 것인가.'],
        options: [
          { label: `사부의 유산 「${s.name}」`, note: s.desc, disabled: r.secrets.includes(her), fn: () => { this.learn(her); this.complete(); } },
          { label: '사부의 품에서 쉰다', note: '체력 전부 회복', fn: () => { r.hp = r.hpMax; this.toast('체력이 모두 회복되었다'); this.complete(); } },
        ] });
    }

    // =========================================================== 입력
    // 은자 변화를 보고 획득 연출을 띄운다
    tickSilver() {
      const r = this.r; if (!r) return;
      if (this.silverSeen == null || this.silverRun !== r) { this.silverSeen = r.silver; this.silverRun = r; this.silverFx = []; return; }
      const d = r.silver - this.silverSeen;
      if (d > 0) { this.silverFx.push({ n: d, t: 0 }); G.audio.play('coin'); G.Records.add((rc) => { rc.silver += d; }); }
      else if (d < 0) this.silverFx.push({ n: d, t: 0 });
      this.silverSeen = r.silver;
      for (const f of this.silverFx) f.t++;
      this.silverFx = this.silverFx.filter((f) => f.t < 90);
    }
    step() {
      this.t++;
      this.tickSilver();
      const I = G.input, MK = G.MENU_KEYS;
      if (this.screen === 'ending') {
        if (this.t > 90 && I.any(MK.ok)) { G.audio.play('select'); this.g.toTitle(); }
        return;
      }
      if (this.screen === 'intro') {
        if (this.t > 20 && I.any(MK.ok)) { G.audio.play('move'); this.page++; this.t = 0; if (this.page >= 2) this.toMap(); }
      } else if (this.screen === 'map') {
        const opts = this.reachable().filter((n) => !n.done), n = opts.length;
        if (!n) return;
        this.sel = Math.min(this.sel, n - 1);
        if (I.any(MK.up) || I.any(MK.left)) { this.sel = (this.sel + n - 1) % n; G.audio.play('move'); }
        if (I.any(MK.down) || I.any(MK.right)) { this.sel = (this.sel + 1) % n; G.audio.play('move'); }
        if (this.t > 15 && I.any(MK.ok)) this.enter(opts[this.sel]);
        if (I.any(['Escape', 'KeyP'])) { this.g.openPause(); return; }
      } else if (this.screen === 'panel') {
        const o = this.p.options, n = o.length;
        if (I.any(MK.up)) { this.sel = (this.sel + n - 1) % n; G.audio.play('move'); }
        if (I.any(MK.down)) { this.sel = (this.sel + 1) % n; G.audio.play('move'); }
        if (this.t > 20 && I.any(MK.ok)) this.pickPanel(this.sel);
      } else if (this.screen === 'cards') {
        const n = this.cardIds.length;
        if (I.any(MK.left)) { this.sel = (this.sel + n - 1) % n; G.audio.play('move'); }
        if (I.any(MK.right)) { this.sel = (this.sel + 1) % n; G.audio.play('move'); }
        if (this.t > 20 && I.any(MK.ok)) this.pickCard(this.sel);
        if (this.t > 20 && I.any(['KeyX', 'Escape', 'Backspace'])) this.pickCard(-1);
      }
    }
    pickPanel(i) { const o = this.p.options[i]; if (!o) return; if (o.disabled) { G.audio.play('deny'); return; } G.audio.play('select'); o.fn(); }
    pickCard(i) {
      const cb = this.cardDone; this.cardDone = null; if (!cb) return;
      if (i < 0) { this.r.silver += 10; G.audio.play('move'); cb(null); } else cb(this.cardIds[i]);
    }

    // =========================================================== 그리기
    bgImage(c, key, dim) {
      const im = G.img[key];
      if (im) { const s = Math.max(G.W / im.width, G.H / im.height); c.drawImage(im, (G.W - im.width * s) / 2, (G.H - im.height * s) / 2, im.width * s, im.height * s); }
      else { c.fillStyle = PAPER; c.fillRect(0, 0, G.W, G.H); }
      if (dim) { c.fillStyle = `rgba(236,226,201,${dim})`; c.fillRect(0, 0, G.W, G.H); }
    }
    statusBar(c) {
      const r = this.r, ui = this.g.ui;
      c.fillStyle = 'rgba(236,228,206,0.88)'; c.fillRect(0, 0, G.W, 150);
      c.fillStyle = INK; G.brushBarPath(c, -10, 146, G.W + 20, 8, 4); c.fill();
      ui.portrait(G.SECTS[r.sect], 86, 76, 54);
      G.text(c, `제${r.ch}장 · ${CHAPTERS[r.ch].name}`, 170, 48, 46, INK, { align: 'left' });
      // 체력
      const len = 420, x = 170, y = 86;
      c.fillStyle = 'rgba(22,17,13,0.15)'; G.brushBarPath(c, x, y, len, 26, 7); c.fill();
      c.fillStyle = RED; if (G.brushBarPath(c, x, y, len * r.hp / r.hpMax, 26, 7)) c.fill();
      G.text(c, `체력 ${Math.ceil(r.hp)} / ${r.hpMax}`, x + len + 20, y + 14, 26, INK, { align: 'left', serif: true, weight: 700 });
      const fx = this.silverFx || [], gain = fx.find((f) => f.n > 0 && f.t < 30), pulse = gain ? 1 + Math.sin(gain.t / 30 * Math.PI) * 0.3 : 1;
      G.drawSilver(c, 905, 58, 46 * pulse);
      G.text(c, `${r.silver}냥`, 945, 60, 36 * (gain ? 1 + (pulse - 1) * 0.5 : 1), gain ? '#6b5a12' : INK, { align: 'left' });
      for (const f of fx) {
        const k = f.t / 90, a = f.t < 60 ? 1 : (90 - f.t) / 30;
        if (f.n > 0) {
          // 은괴가 화면 가운데서 날아와 꽂힌다
          for (let i = 0; i < Math.min(6, 1 + (f.n / 6 | 0)); i++) {
            const tt = clamp((f.t - i * 4) / 26, 0, 1); if (tt <= 0 || tt >= 1) continue;
            const e = G.ease.io(tt), sx = G.W / 2 + (i - 2.5) * 70, sy = G.H / 2;
            G.drawSilver(c, lerp(sx, 905, e), lerp(sy, 58, e) - Math.sin(tt * Math.PI) * 160, 70 - 30 * e);
          }
          G.text(c, `+${f.n}냥`, 1010, 112 - k * 40, 44, '#6b5a12', { alpha: a, stroke: 'rgba(236,228,206,0.95)', strokeW: 8 });
        } else G.text(c, `${f.n}냥`, 1010, 112 - k * 30, 38, RED, { alpha: a, stroke: 'rgba(236,228,206,0.95)', strokeW: 8 });
      }
      G.text(c, `단서 ${r.clues}`, 880, 112, 30, INK, { align: 'left' });
      // 살기/협기
      const kx = 1110, kw = 500, ky = 78;
      G.text(c, '협기', kx - 14, ky, 30, '#2b3a52', { align: 'right' }); G.text(c, '살기', kx + kw + 14, ky, 30, RED, { align: 'left' });
      c.fillStyle = 'rgba(22,17,13,0.15)'; c.fillRect(kx, ky - 9, kw, 18);
      const mid = kx + kw / 2, w = (r.karma / 100) * (kw / 2);
      c.fillStyle = r.karma >= 0 ? RED : '#2b3a52'; c.fillRect(Math.min(mid, mid + w), ky - 9, Math.abs(w), 18);
      c.fillStyle = INK; c.fillRect(mid - 2, ky - 16, 4, 32);
      for (const v of [-80, -50, 50, 80]) { c.fillStyle = 'rgba(22,17,13,0.5)'; c.fillRect(mid + v / 100 * kw / 2 - 1, ky - 12, 2, 24); }
      const eff = [];
      if (r.karma >= 50) eff.push('공격 +15%'); if (r.karma >= 80) eff.push('주화입마: 받는 피해 +20%');
      if (r.karma <= -50) eff.push('객잔 할인'); if (r.karma <= -80) eff.push(r.benefactorUsed ? '은인(사용함)' : '은인이 지켜본다');
      G.text(c, eff.join(' · ') || '기울지 않음', mid, ky + 40, 24, 'rgba(22,17,13,0.75)', { serif: true });
      G.text(c, `한 ${r.han}`, G.W - 40, 60, 30, INK, { align: 'right' });
      G.text(c, `난이도 ${G.RUN_DIFF[r.diff ?? 1].name}`, G.W - 40, 108, 26, (r.diff ?? 1) >= 3 ? RED : 'rgba(22,17,13,0.7)', { align: 'right', serif: true, weight: 700 });
    }
    secretsBar(c) {
      const r = this.r; if (!r.secrets.length) { G.text(c, '익힌 비급 없음', 40, 1040, 26, 'rgba(22,17,13,0.6)', { align: 'left', serif: true }); return; }
      let x = 40;
      G.text(c, '비급', x, 1040, 30, RED, { align: 'left' }); x += 70;
      for (const id of r.secrets) {
        const s = SECRETS[id], w = 30 + s.name.length * 28;
        c.fillStyle = s.type === 'stolen' ? 'rgba(120,20,15,0.85)' : s.type === 'heritage' ? 'rgba(80,60,20,0.85)' : 'rgba(22,17,13,0.82)';
        G.brushBarPath(c, x, 1018, w, 44, s.name.length); c.fill();
        G.text(c, s.name, x + w / 2, 1041, 30, PAPER); x += w + 14;
      }
    }
    render(c) {
      const g = this.g, ui = g.ui, r = this.r;
      if (this.screen === 'intro') {
        this.bgImage(c, 'bg_hyeolwolya', 0.25);
        const gr = c.createLinearGradient(0, G.H * 0.45, 0, G.H); gr.addColorStop(0, 'rgba(20,16,12,0)'); gr.addColorStop(1, 'rgba(20,16,12,0.85)');
        c.fillStyle = gr; c.fillRect(0, 0, G.W, G.H);
        if (this.page === 0) {
          G.text(c, '혈월야 血月夜', G.W / 2, 200, 130, PAPER, { stroke: 'rgba(20,16,12,0.85)', strokeW: 14 });
          c.fillStyle = 'rgba(16,12,9,0.62)'; c.fillRect(0, 640, G.W, 80 * INTRO[r.sect].length + 40);
          INTRO[r.sect].forEach((ln, i) => G.text(c, ln, G.W / 2, 700 + i * 80, 50, '#f4ead2', { serif: true, weight: 700, stroke: 'rgba(16,12,9,0.9)', strokeW: 8, alpha: clamp((this.t - i * 25) / 30, 0, 1) }));
        } else {
          ui.fullArt(MASTER_IMG[r.sect], 520, 120, 900, 1);
          c.fillStyle = 'rgba(16,12,9,0.78)'; c.fillRect(830, 290, 840, 400);
          c.fillStyle = RED; c.fillRect(830, 290, 8, 400);
          G.text(c, '사부의 유언', 1250, 380, 90, '#f4ead2', { stroke: 'rgba(16,12,9,0.9)', strokeW: 10 });
          G.text(c, '"무영루… 그림자 없는 자들을… 쫓아라."', 1250, 510, 40, '#f4ead2', { serif: true, weight: 700 });
          G.text(c, '원수: 귀수 · 혈도 · 무형검 · 루주', 1250, 610, 34, '#e0a090', { serif: true, weight: 600 });
        }
        if (this.t > 20) G.text(c, G.touchUI ? '화면을 눌러 넘기기' : 'Z · Enter 로 넘기기', G.W / 2, 1030, 30, '#f4ead2', { serif: true, stroke: 'rgba(16,12,9,0.9)', strokeW: 6 });
        ui.region(0, 0, G.W, G.H, () => { if (this.t > 20) { this.page++; this.t = 0; if (this.page >= 2) this.toMap(); } });
        return;
      }
      if (this.screen === 'ending') return this.renderEnding(c);
      if (this.screen === 'map') return this.renderMap(c);
      if (this.screen === 'panel') return this.renderPanel(c);
      if (this.screen === 'cards') return this.renderCards(c);
    }
    renderEnding(c) {
      const e = this.ending, E = ENDINGS[e.key], t = this.t, ui = this.g.ui, im = G.img[E.img];
      c.fillStyle = '#120e0b'; c.fillRect(0, 0, G.W, G.H);
      if (im) {
        const z = 1.08 - 0.08 * clamp(t / 600, 0, 1), s = Math.max(G.W / im.width, G.H / im.height) * z;
        c.save(); c.globalAlpha = clamp(t / 60, 0, 1); c.drawImage(im, (G.W - im.width * s) / 2, (G.H - im.height * s) / 2, im.width * s, im.height * s); c.restore();
      }
      const gr = c.createLinearGradient(0, G.H * 0.5, 0, G.H); gr.addColorStop(0, 'rgba(16,12,9,0)'); gr.addColorStop(0.45, 'rgba(16,12,9,0.8)'); gr.addColorStop(1, 'rgba(16,12,9,0.95)');
      c.fillStyle = gr; c.fillRect(0, 0, G.W, G.H);
      const tg = c.createLinearGradient(0, 0, 0, 330); tg.addColorStop(0, 'rgba(16,12,9,0.75)'); tg.addColorStop(1, 'rgba(16,12,9,0)'); c.fillStyle = tg; c.fillRect(0, 0, G.W, 330);
      const a = (d) => clamp((t - d) / 40, 0, 1);
      G.seal(c, 200, 160, 120, E.hanja.length > 2 ? E.hanja.slice(0, 2) : E.hanja, -0.08, a(40));
      G.text(c, `엔딩 · ${E.name}`, 300, 160, 96, '#f4ead2', { align: 'left', alpha: a(40), stroke: 'rgba(16,12,9,0.9)', strokeW: 10 });
      if (e.first) G.text(c, '새 엔딩!', 310, 240, 40, '#e0a090', { align: 'left', alpha: a(70), serif: true, weight: 700 });
      E.lines.forEach((ln, i) => G.text(c, ln, G.W / 2, 780 + i * 58, 42, '#f4ead2', { serif: true, weight: 600, alpha: a(70 + i * 40), stroke: 'rgba(16,12,9,0.9)', strokeW: 6 }));
      G.text(c, `얻은 한(恨) ${e.han} · 복수록 단서 ${e.clues} · 익힌 비급 ${e.secrets}`, G.W / 2, 980, 28, 'rgba(244,234,210,0.75)', { serif: true, alpha: a(200) });
      if (t > 90) G.text(c, G.touchUI ? '화면을 눌러 처음으로' : 'Z · Enter 로 처음으로', G.W / 2, 1040, 28, 'rgba(244,234,210,0.7)', { serif: true });
      ui.region(0, 0, G.W, G.H, () => { if (this.t > 90) this.g.toTitle(); });
    }
    renderMap(c) {
      const r = this.r, ui = this.g.ui;
      this.bgImage(c, 'bg_map', 0.35);
      this.statusBar(c);
      const opts = this.reachable().filter((n) => !n.done), selN = opts[this.sel];
      // 길
      for (const col of r.map) for (const nd of col) for (const id of nd.next) {
        const to = this.node(id), walked = nd.done && (to.done || to.id === (selN && selN.id));
        c.strokeStyle = walked ? 'rgba(163,36,26,0.85)' : 'rgba(22,17,13,0.35)'; c.lineWidth = walked ? 7 : 4; c.lineCap = 'round';
        c.setLineDash(walked ? [] : [14, 12]); c.beginPath(); c.moveTo(nd.x, nd.y);
        c.quadraticCurveTo((nd.x + to.x) / 2, (nd.y + to.y) / 2 - 20, to.x, to.y); c.stroke(); c.setLineDash([]);
      }
      // 노드
      for (const col of r.map) for (const nd of col) {
        const reach = opts.includes(nd), sel = nd === selN, im = G.img['ui_node_' + nd.type], s = nd.type === 'boss' ? 150 : 112;
        c.save(); c.globalAlpha = nd.done ? 0.4 : reach ? 1 : 0.7;
        if (sel) { const p = 1 + Math.sin(this.t * 0.15) * 0.06; c.translate(nd.x, nd.y); c.scale(p, p); c.translate(-nd.x, -nd.y); }
        c.fillStyle = 'rgba(236,228,206,0.9)'; c.beginPath(); c.arc(nd.x, nd.y, s * 0.55, 0, Math.PI * 2); c.fill();
        if (im) c.drawImage(im, nd.x - s / 2, nd.y - s / 2, s, s);
        if (sel) { c.strokeStyle = RED; c.lineWidth = 6; c.beginPath(); c.arc(nd.x, nd.y, s * 0.62, 0, Math.PI * 2); c.stroke(); }
        else if (reach) { c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.arc(nd.x, nd.y, s * 0.58, 0, Math.PI * 2); c.stroke(); }
        c.restore();
        G.text(c, NODE_NAME[nd.type], nd.x, nd.y + s * 0.62 + 24, 32, nd.done ? 'rgba(22,17,13,0.45)' : INK, { stroke: 'rgba(236,228,206,0.85)', strokeW: 6 });
        if (nd.done) G.seal(c, nd.x + 34, nd.y - 34, 34, '了', 0.1, 0.85);
        if (reach) ui.region(nd.x - s / 2, nd.y - s / 2, s, s, () => { const i = opts.indexOf(nd); if (this.sel === i) this.enter(nd); else { this.sel = i; G.audio.play('move'); } });
      }
      // 현재 위치
      const cur = r.pos != null ? this.node(r.pos) : null;
      if (cur) ui.portrait(G.SECTS[r.sect], cur.x, cur.y - 110, 34);
      if (selN) {
        G.text(c, `${NODE_NAME[selN.type]} — ${NODE_DESC[selN.type]}`, G.W / 2, 960, 40, INK, { stroke: 'rgba(236,228,206,0.9)', strokeW: 8 });
      }
      this.secretsBar(c);
      G.text(c, G.touchUI ? '노드를 눌러 고르고, 한 번 더 눌러 들어가기' : '방향키로 길 고르기 · Z 들어가기 · Esc 멈춤', G.W - 30, 1040, 24, 'rgba(22,17,13,0.6)', { align: 'right', serif: true });
    }
    renderPanel(c) {
      const p = this.p, ui = this.g.ui, hasBar = this.r && p.bg !== 'bg_title';
      this.bgImage(c, p.bg || 'bg_map', 0.2);
      if (hasBar) this.statusBar(c);
      const x = p.portrait ? 640 : 360, w = G.W - x - 160, top = hasBar ? 170 : 40, bottom = 1060;
      // 글줄은 실제 글자 폭으로 나눈다
      const TS = 34, LH = 50, PG = 16, maxW = w - 140;
      c.save(); c.font = `${TS}px ${G.FONT_SERIF}`;
      const paras = p.lines.map((ln) => wrapPx(c, ln, maxW));
      c.restore();
      const textH = paras.reduce((a, ls) => a + ls.length * LH, 0) + PG * (paras.length - 1);
      const many = p.options.length >= 5, GAP = many ? 10 : 16, optH = (o) => (o.note ? (many ? 86 : 104) : (many ? 66 : 84)), optsH = p.options.reduce((a, o) => a + optH(o) + GAP, 0);
      const h = Math.min(bottom - top, 140 + textH + 40 + optsH + 30), y = top + Math.max(0, (bottom - top - h) / 2);
      if (p.portrait) ui.fullArt(p.portrait, 330, Math.max(top, 190), Math.min(760, bottom - Math.max(top, 190)), 1);
      ui.inkPanel(x, y, w, h, 0.94);
      G.text(c, p.title, x + w / 2, y + 70, 76, INK);
      let ty = y + 150;
      paras.forEach((ls, i) => { ls.forEach((l2) => { G.text(c, l2, x + w / 2, ty, TS, i > 0 ? 'rgba(22,17,13,0.72)' : 'rgba(22,17,13,0.92)', { serif: true, weight: i > 0 ? 600 : 400 }); ty += LH; }); ty += PG; });
      let oy = ty + 24;
      c.save(); c.font = `600 24px ${G.FONT_SERIF}`;
      p.options.forEach((o, i) => {
        const oh = optH(o), cy = oy + oh / 2, sel = i === this.sel;
        if (sel) { c.fillStyle = 'rgba(22,17,13,0.9)'; G.brushBarPath(c, x + 50, oy, w - 100, oh, 11 + i); c.fill(); }
        else { c.fillStyle = 'rgba(22,17,13,0.06)'; c.fillRect(x + 60, oy + 4, w - 120, oh - 8); }
        const col = o.disabled ? 'rgba(120,110,100,0.7)' : sel ? PAPER : INK;
        G.text(c, o.label, x + w / 2, o.note ? cy - (many ? 15 : 18) : cy, many ? 40 : 44, col);
        if (o.note) {
          let note = o.note; while (c.measureText(note).width > w - 160 && note.length > 4) note = note.slice(0, -2);
          if (note !== o.note) note += '…';
          G.text(c, note, x + w / 2, cy + (many ? 22 : 26), many ? 22 : 24, o.disabled ? 'rgba(120,110,100,0.7)' : sel ? 'rgba(236,226,201,0.9)' : 'rgba(22,17,13,0.7)', { serif: true, weight: 600 });
        }
        ui.region(x + 50, oy, w - 100, oh, () => { if (this.sel === i) this.pickPanel(i); else { this.sel = i; G.audio.play('move'); } });
        oy += oh + GAP;
      });
      c.restore();
    }
    renderCards(c) {
      const ui = this.g.ui;
      this.bgImage(c, 'bg_map', 0.45);
      this.statusBar(c);
      G.text(c, this.cardTitle, G.W / 2, 220, 76, INK);
      const n = this.cardIds.length, cw = 380, ch = 560, gap = 60, x0 = G.W / 2 - (n * cw + (n - 1) * gap) / 2;
      this.cardIds.forEach((id, i) => {
        const s = SECRETS[id], x = x0 + i * (cw + gap), y = 290, sel = i === this.sel, im = G.img[CARD_IMG[s.type]];
        c.save();
        if (sel) { c.translate(x + cw / 2, y + ch / 2); c.scale(1.05, 1.05); c.translate(-(x + cw / 2), -(y + ch / 2)); }
        c.fillStyle = 'rgba(236,228,206,0.96)'; c.fillRect(x + 20, y + 20, cw - 40, ch - 40);
        if (im) c.drawImage(im, x, y, cw, ch);
        c.fillStyle = 'rgba(240,233,214,0.94)'; c.fillRect(x + 56, y + 70, cw - 112, ch - 140);
        G.drawScroll(c, x + 66, y + 84, cw - 132, 150, s.type, id, s.name[0]);
        G.text(c, s.name, x + cw / 2, y + 278, s.name.length > 5 ? 44 : 54, INK);
        c.save(); c.font = `600 26px ${G.FONT_SERIF}`; const dl = wrapPx(c, s.desc, cw - 140); c.restore();
        dl.forEach((ln, j) => G.text(c, ln, x + cw / 2, y + 336 + j * 38, 26, 'rgba(22,17,13,0.85)', { serif: true, weight: 600 }));
        const tag = TYPE_NAME[s.type] + (s.type === 'stolen' ? ' · 적을 벨 때만' : ''), tc = s.type === 'stolen' ? RED : s.type === 'heritage' ? '#6b4e12' : '#2f3e4f';
        c.fillStyle = tc; G.brushBarPath(c, x + 70, y + ch - 118, cw - 140, 40, 5 + i); c.fill();
        G.text(c, tag, x + cw / 2, y + ch - 97, tag.length > 8 ? 20 : 24, PAPER, { serif: true, weight: 700 });
        if (sel) { c.strokeStyle = RED; c.lineWidth = 7; c.strokeRect(x + 8, y + 8, cw - 16, ch - 16); }
        c.restore();
        ui.region(x, y, cw, ch, () => { if (this.sel === i) this.pickCard(i); else { this.sel = i; G.audio.play('move'); } });
      });
      G.text(c, G.touchUI ? '카드를 두 번 눌러 고르기' : `←·→ 고르기 · Z 익히기 · X ${this.cardSkip}`, G.W / 2, 930, 30, 'rgba(22,17,13,0.7)', { serif: true });
      if (G.touchUI) { c.fillStyle = 'rgba(22,17,13,0.6)'; G.brushBarPath(c, G.W / 2 - 160, 960, 320, 60, 3); c.fill(); G.text(c, this.cardSkip, G.W / 2, 992, 30, PAPER); ui.region(G.W / 2 - 160, 960, 320, 60, () => this.pickCard(-1)); }
    }
  };
})(window.G);
