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
    cheolpo:   { name: '철포삼', type: 'common', desc: '최대 체력 +15 (지금 체력도 +15)', gain(r) { r.hpMax += 15; r.hp += 15; }, up: { desc: '최대 체력 +15 더 (모두 +30)', gain(r) { r.hpMax += 15; r.hp += 15; } } },
    ungi:      { name: '운기조식', type: 'common', desc: '막기에 성공하면 내공 +8', mod: { qiOnBlock: 8 }, up: { desc: '막기에 성공하면 내공 +16', mod: { qiOnBlock: 16 } } },
    seonsu:    { name: '선수필승', type: 'common', desc: '전투를 내공 40으로 시작한다', mod: { startQi: 40 }, up: { desc: '전투를 내공 70으로 시작한다', mod: { startQi: 70 } } },
    heup:      { name: '흡혈공', type: 'common', desc: '적중할 때마다 체력 1 회복', mod: { lifesteal: 1 }, up: { desc: '적중할 때마다 체력 2 회복', mod: { lifesteal: 2 } } },
    yeonhwan:  { name: '연환각', type: 'common', desc: '3연계 마무리 피해 +50%', mod: { finMul: 1.5 }, up: { desc: '3연계 마무리 피해 +100%', mod: { finMul: 2 } } },
    gyeonggong:{ name: '경공술', type: 'common', desc: '경공(앞·뒤 두 번) 중 무적 시간 2배', mod: { dashInv: true }, up: { desc: '경공 무적 2배 · 받는 피해 -6%', mod: { dashInv: true }, mul: { def: 0.94 } } },
    geumgang:  { name: '금강불괴', type: 'common', desc: '받는 피해 -10%', mul: { def: 0.9 }, up: { desc: '받는 피해 -20%', mul: { def: 0.8 } } },
    kwaegeom:  { name: '쾌검술', type: 'common', desc: '주는 피해 +10%', mul: { atk: 1.1 }, up: { desc: '주는 피해 +22%', mul: { atk: 1.22 } } },
    hwasan_l:  { name: '매화이십사수', type: 'heritage', sect: 'hwasan', desc: '매화낙영이 3타로 늘어난다' },
    jongnam_l: { name: '천하삼분검', type: 'heritage', sect: 'jongnam', desc: '간파 반격 피해 +60%', mod: { ripMul: 1.6 }, up: { desc: '간파 반격 피해 +120%', mod: { ripMul: 2.2 } } },
    peng_l:    { name: '혼원벽력도', type: 'heritage', sect: 'peng', desc: '버팀 중 받는 피해 -50%', mod: { armorDef: 0.5 }, up: { desc: '버팀 중 받는 피해 -75%', mod: { armorDef: 0.25 } } },
    shaolin_l: { name: '금종조', type: 'heritage', sect: 'shaolin', desc: '백보신권 권풍이 2발 나간다' },
    tang_l:    { name: '칠보추혼', type: 'heritage', sect: 'tang', desc: '독무의 피해 2배' },
    binggung_l: { name: '빙백심법', type: 'heritage', sect: 'binggung', desc: '막기에 성공하면 내공 +4 · 받는 피해 -10%', mod: { qiOnBlock: 4 }, mul: { def: 0.9 }, up: { desc: '받는 피해 -15% · 막기 성공 내공 +10', mod: { qiOnBlock: 10 }, mul: { def: 0.85 } } },
    emei_l:    { name: '금정심법', type: 'heritage', sect: 'emei', desc: '막기에 성공하면 내공 +6 · 받는 피해 -8%', mod: { qiOnBlock: 6 }, mul: { def: 0.92 }, up: { desc: '막기 성공 내공 +12 · 받는 피해 -15%', mod: { qiOnBlock: 12 }, mul: { def: 0.85 } } },
    jegal_l:   { name: '팔진천기도', type: 'heritage', sect: 'jegal', desc: '주는 피해 +6% · 막기에 성공하면 내공 +4', mod: { qiOnBlock: 4 }, mul: { atk: 1.06 }, up: { desc: '주는 피해 +12% · 막기 성공 내공 +8', mod: { qiOnBlock: 8 }, mul: { atk: 1.12 } } },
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
  // 법보 — 들고 다니면 복수행의 규칙이 바뀐다 (그림이 없으면 낙관 글자로 그린다)
  const RELICS = {
    okpae:     { name: '매화 옥패', hanja: '玉', desc: '전투를 내공 +25 더 갖고 시작한다', mod: { startQi: 25 } },
    hyeolok:   { name: '혈옥 반지', hanja: '血', desc: '전투에 이길 때마다 체력 +8' },
    hosim:     { name: '호심경', hanja: '鏡', desc: '받는 피해 -12%', mul: { def: 0.88 } },
    gwimyeon:  { name: '귀면 탈', hanja: '鬼', desc: '주는 피해 +15% · 받는 피해 +8%', mul: { atk: 1.15, def: 1.08 } },
    geumseom:  { name: '금두꺼비', hanja: '金', desc: '전투에 이길 때마다 은자 +10' },
    horo:      { name: '술 호리병', hanja: '酒', desc: '전투에 들어가기 전 체력 +6' },
    yeomju:    { name: '낡은 염주', hanja: '念', desc: '적을 살려 보낼 때 체력 +10' },
    bujeok:    { name: '피 묻은 부적', hanja: '符', desc: '적을 벨 때 은자 +10' },
    bisu:      { name: '쌍비수', hanja: '匕', desc: '적중하면 출혈 (3초간 지속 피해)', mod: { bleed: true } },
    dongyeong: { name: '청동 거울', hanja: '銅', desc: '간파 반격 피해 +40%', mul: { ripMul: 1.4 } },
    yeouiju:   { name: '여의주', hanja: '珠', desc: '객잔과 상인 값 20% 할인' },
    sansam:    { name: '천년 산삼', hanja: '蔘', desc: '얻는 즉시 최대 체력 +12', gain(r) { r.hpMax += 12; r.hp += 12; } },
    pungdae:   { name: '바람 띠', hanja: '風', desc: '막기에 성공하면 내공 +5', mod: { qiOnBlock: 5 } },
    baduk:     { name: '사부의 바둑돌', hanja: '棋', desc: '원수전에서 주는 피해 +15%' },
    inju:      { name: '인주 함', hanja: '印', desc: '전투 목표 보상이 두 배' },
    heukhyang: { name: '검은 향', hanja: '香', desc: '장이 바뀔 때 체력을 30% 더 회복' },
    yaknang:   { name: '약낭', hanja: '藥', desc: '금창약을 3개까지 지닌다 · 얻을 때 금창약 1개', gain(r) { r.potions = Math.min(3, (r.potions || 0) + 1); } },
    hyunggeom: { name: '흉검', hanja: '凶', cursed: true, desc: '주는 피해 +25% · 전투에 들어갈 때마다 체력 -5', mul: { atk: 1.25 } },
  };
  G.RELICS = RELICS;
  // 전투 목표 — 지도에서 미리 보이고, 해내면 은자 · 한을 더 준다
  const OBJS = {
    nohit: { name: '무상', desc: '체력을 10 넘게 잃지 않고 이긴다', ok: (s) => s.lost <= 10, fail: (s) => s.lost > 10 },
    fast:  { name: '속전', desc: '25초 안에 이긴다', ok: (s) => s.frames <= 1500, fail: (s) => s.frames > 1500 },
    combo: { name: '연격', desc: '4연격 이상을 넣는다', ok: (s) => s.maxCombo >= 4, done: (s) => s.maxCombo >= 4 },
    ult:   { name: '필살', desc: '필살기로 끝낸다', ok: (s) => s.byUlt },
  };
  G.RUN_OBJS = OBJS;
  // 한(恨)의 사당 — 쓰러질 때마다 쌓인 한으로 다음 복수행을 준비한다
  const META = 'gangho_meta';
  G.Meta = { get() { return Object.assign({}, LS.get(META) || {}); }, set(m) { LS.set(META, m); } };
  const UNLOCKS = [
    { k: 'silver', icon: '銀', name: '노잣돈', max: 3, cost: [30, 60, 100], desc: (lv) => `시작 은자 +20씩 (지금 +${lv * 20})` },
    { k: 'body', icon: '鍊', name: '단련된 몸', max: 3, cost: [40, 80, 130], desc: (lv) => `시작 최대 체력 +8씩 (지금 +${lv * 8})` },
    { k: 'potion', icon: '藥', name: '상비약', max: 1, cost: [50], desc: () => '금창약 1개를 품고 시작한다' },
    { k: 'insight', icon: '聞', name: '풍문 듣기', max: 1, cost: [60], desc: () => '지도에서 풍문(?) 길의 정체가 보인다' },
    { k: 'regular', icon: '客', name: '객잔 단골', max: 1, cost: [70], desc: () => '객잔과 상인 값 10% 할인' },
    { k: 'relic', icon: '寶', name: '가보', max: 1, cost: [90], desc: () => '법보 하나를 들고 시작한다' },
    { k: 'secret', icon: '書', name: '첫 비급', max: 1, cost: [120], desc: () => '시작할 때 비급 3권 중 1권을 고른다' },
  ];
  const MYST = { ev: '기연이 기다린다', ambush: '매복이 숨어 있다', silver: '묻힌 은자가 있다', relic: '주인 잃은 법보가 있다' };
  // 새 그림 (없으면 기존 그림으로 대신)
  const FALLBACK = { bg_shrine: 'bg_grave', ev_gamble: 'bg_inn', ev_shrine: 'bg_grave', ev_spy: 'bg_hyeolwolya', ev_merchant: 'bg_inn', ev_cursed: 'bg_hyeolwolya', ev_ronin: 'bg_inn', ev_train: 'bg_grave' };
  const RUN_EXTRA = ['ui_node_treasure', 'ui_node_train', 'ui_node_mystery', 'ui_card_relic', 'npc_merchant', 'npc_spy', 'npc_ronin', ...Object.keys(FALLBACK), ...Object.keys(RELICS).map((k) => 'relic_' + k)];
  G.RUN_EXTRA = RUN_EXTRA;
  for (const n of RUN_EXTRA) G.ALL_IMAGES.add(n); // 처음엔 받지 않고 복수행에 들어갈 때 받는다
  const LEAVE = /떠난다|지나친다|지나간다|사양한다|거절한다|돌아간다|길을 나선다|처음으로/;
  const ICONS = [[/유산/, '師'], [/품에서|쉬어|좌선/, '休'], [/오의/, '極'], [/비급|가르침|펼쳐/, '書'], [/대장간|벼린다/, '鍛'], [/금창약/, '藥'], [/정보|이야기를 듣|캐묻/, '聞'],
    [/살려|풀어 준다|돕는다|향을|절하고|안부|받는다|관아|폐하고/, '仁'], [/벤다|빼앗|판을 엎|턴다/, '斬'], [/싸운다|비무|받아 준다|뚫고|흑막/, '戰'], [/건다/, '賭'], [/기도/, '祈'],
    [/뽑아/, '凶'], [/단련/, '鍊'], [/챙긴다/, '銀'], [/달아난다|돌아간다|멀리/, '走'], [/칼을 거둔다/, '止'], [/걷어/, '匕']];
  const ADD = { qiOnBlock: 1, startQi: 1, lifesteal: 1 };
  function applyMods(m, mod, mul) {
    if (mod) for (const k in mod) { const v = mod[k]; if (typeof v === 'boolean') m[k] = m[k] || v; else if (ADD[k]) m[k] += v; else m[k] *= v; }
    if (mul) for (const k in mul) m[k] *= mul[k];
  }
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
      img: { full: 'guisu_full', portrait: 'guisu_portrait', cutin: 'guisu_cutin' }, face: { cx: 0.79, cy: 0.445, r: 0.19 },
      last: '크흐흐… 무영루의 칼은 하나가 아니다… 녹림의 혈도를 찾아라…' },
    2: { base: 'peng', sprite: 'hyeoldo', name: '혈도', title: '무영루 이장주', hp: 175, level: 2, steal: 'hyeoldo_s', ultFx: 'fx_boss_hyeoldo', ultName: '혈해만도',
      img: { full: 'hyeoldo_full', portrait: 'hyeoldo_portrait', cutin: 'hyeoldo_cutin' }, face: { cx: 0.72, cy: 0.28, r: 0.18 },
      last: '이 몸을 베어도… 폐사찰의 무형검이 네 목을 기다린다…' },
    3: { base: 'jongnam', sprite: 'muhyeong', name: '무형검', title: '무영루 삼장주', hp: 200, level: 2, steal: 'muhyeong_s', ultFx: 'fx_boss_muhyeong', ultName: '무형무적',
      img: { full: 'muhyeonggeom_full', portrait: 'muhyeonggeom_portrait', cutin: 'muhyeonggeom_cutin' }, face: { cx: 0.728, cy: 0.36, r: 0.19 },
      last: '보이지 않는 검도… 결국 베이는구나… 루주는 무영루 꼭대기에서 기다린다…' },
    4: { base: 'hwasan', sprite: 'rujoo', name: '루주', title: '무영루주', hp: 240, level: 3, steal: 'rujoo_s', ultFx: 'fx_boss_rujoo', ultName: '흑염무영',
      img: { full: 'ruju_full', portrait: 'ruju_portrait', cutin: 'ruju_cutin' }, face: { cx: 0.7, cy: 0.345, r: 0.195 },
      last: '나를 베어도… 무영루를 세운 손은 따로 있다… 정파의… 그…' },
  };
  // 숨은 장: 복수록 단서 5개 이상이면 루주 뒤에 나타난다
  const HIDDEN = { base: 'jongnam', sprite: 'heukmak', name: '청허자', title: '무영루를 세운 자', hp: 270, level: 3, ultName: '천마회귀', stage: 'hidden', stageName: '숨은 장',
    face: { cx: 0.25, cy: 0.32, r: 0.1, l: 1 }, last: '정파니 사파니… 모두 내가 쥔 바둑돌이었다…' };
  // ----- 복수행을 끝낸 뒤 원수를 직접 고를 수 있다 (비무 · CPU 대전 · 연습)
  const PLAYABLE = [
    [BOSSES[1], '鬼', '복수행을 끝내면 풀린다', '낮게 엎드려 파고드는 쇠손톱 암살자. 당가처럼 빠르고 몸이 가볍다.'],
    [BOSSES[2], '血', '복수행을 끝내면 풀린다', '녹림을 피로 물들인 거한. 팽가의 대도를 쥐고 한 번에 크게 벤다.'],
    [BOSSES[3], '影', '복수행을 끝내면 풀린다', '눈을 가린 검객. 모습을 감추고 다가가 보이지 않는 검으로 벤다.'],
    [BOSSES[4], '樓', '복수행을 끝내면 풀린다', '무영루의 주인. 바닥을 기는 검은 불길과 분신술로 등 뒤를 노린다.'],
    [Object.assign({}, HIDDEN, { img: { full: 'heukmak_full', portrait: 'heukmak_portrait', cutin: 'heukmak_cutin' }, ultFx: 'fx_boss_heukmak', face: { cx: 0.553, cy: 0.18, r: 0.13 } }),
      '魔', '진상 엔딩을 보면 풀린다', '정파 원로로 숨어 지낸 흑막. 장력으로 크게 밀어내고 천마를 부린다.'],
  ];
  const WIN_LINE = { gwisu: '크흐흐… 목덜미가 비었더군.', hyeoldo: '칼이 무거우냐? 목숨은 더 무겁지!', muhyeong: '보이지 않았겠지. 그게 무형이다.',
    rujoo: '무영루의 그림자는 지지 않는다.', heukmak: '바둑돌이 판을 거스를 수는 없는 법.' };
  G.BOSS_ORDER = [];
  for (const [b, hanja, lockNote, desc] of PLAYABLE) {
    const base = G.SECTS[b.base], bm = G.bossMoves(b.sprite);
    const moves = Object.assign({}, base.moves, bm, { ULT: Object.assign({}, bm.ULT || base.moves.ULT, { name: b.ultName }) });
    const skills = base.skills.map((k) => Object.assign({}, k, { name: moves[k.key].name, img: null }));
    G.SECTS[b.sprite] = Object.assign({}, base, { key: b.sprite, baseKey: b.base, sprite: b.sprite, boss: true, name: b.name, title: b.title, hanja, seal: hanja,
      desc, img: b.img, face: b.face, ultFx: b.ultFx || base.ultFx, hp: base.hp, skills, moves, lockNote, needTrue: b === PLAYABLE[4][0], salFace: null, winLine: WIN_LINE[b.sprite] });
    G.BOSS_ORDER.push(b.sprite);
  }
  // 고를 수 있는 순서: 대전 모드에서만 원수를 붙이고, 풀리지 않은 원수는 잠가 둔다
  G.selectOrder = function (mode) {
    if (!['versus', 'solo', 'practice'].includes(mode)) return G.SECT_ORDER;
    const e = G.Records.get().endings || {}, cleared = Object.keys(e).length > 0;
    for (const k of G.BOSS_ORDER) { const s = G.SECTS[k]; s.locked = !(G.Admin && G.Admin.all()) && !(s.needTrue ? e.true : cleared); }
    return G.SECT_ORDER.concat(G.BOSS_ORDER);
  };
  const INTRO = {
    hwasan:  ['혈월이 뜬 밤, 화산의 매화림이 붉게 물들었다.', '사부는 마지막 숨으로 두 글자를 남겼다 — 無影.', '매화검 한 자루를 쥐고, 나는 산을 내려간다.'],
    jongnam: ['운해가 걷힌 새벽, 종남의 도관은 고요했다.', '스승의 가슴에는 그림자 없는 칼자국이 있었다.', '검은 바르게, 복수는 끝까지.'],
    peng:    ['하북의 범이 쓰러진 밤, 팽가의 대문이 불탔다.', '아버지의 도는 두 동강 나 있었다.', '오호의 이름으로, 무영루를 베어 넘긴다.'],
    shaolin: ['숭산의 종이 울리지 않은 밤이 있었다.', '방장 사부는 합장한 채 숨을 거두었다.', '살생을 금한 몸이나, 오늘만은 계율을 내려놓는다.'],
    emei:    ['아미산 금정에 달이 뜨지 않은 밤이었다.', '사태 스승은 불진을 쥔 채 앉은 자리에서 숨을 거두었다.', '자비는 거두지 않되, 검은 끝까지 겨눈다.'],
    jegal:   ['와룡 선조의 위패 앞에서 팔괘 등불이 하나씩 꺼졌다.', '숙부는 바둑판을 마주한 채 숨을 거두었다. 마지막 돌은 「無」 자 자리에 놓여 있었다.', '판을 짠 자가 있다면, 그보다 한 수 앞을 둔다.'],
    binggung: ['북해의 얼음은 천 년을 녹지 않는다고 했다. 그날 밤, 빙궁의 문이 안에서부터 갈라졌다.', '궁주는 얼음 옥좌에 앉은 채였다. 가슴의 상처에서는 피 한 방울 얼지 않고 흘러내렸다.', '울지 않는다. 눈물은 얼면 칼이 되지 못하니까.'],
    tang:    ['사천의 독이 듣지 않는 자들이 왔다.', '가주는 독침 하나 쏘지 못하고 쓰러졌다.', '당가의 빚은 반드시 갚는다.'],
  };
  const MASTER_IMG = { hwasan: 'npc_master_hwasan', jongnam: 'npc_master_jongnam', peng: 'npc_master_paeng', shaolin: 'npc_master_sorim', tang: 'npc_master_dang', emei: 'npc_master_emei', jegal: 'npc_master_jegal', binggung: 'npc_master_binggung' };
  const NODE_NAME = { duel: '결투', chase: '추격', inn: '객잔', encounter: '기연', grave: '사부의 묘', boss: '원수', treasure: '보물', train: '수련터', mystery: '풍문' };
  const NODE_DESC = { duel: '무영루에 매수된 무인과 1:1', chase: '강한 정예 · 이기면 단서 · 법보를 떨굴 때가 있다', inn: '회복 · 비급 · 법보 · 정보', encounter: '사람을 만난다 · 선택이 뒤에 돌아온다', grave: '사부의 유산 또는 회복', boss: '원수와의 결전 (3판 2선승) · 이기면 법보',
    treasure: '법보 3개 중 하나를 챙긴다', train: '비급을 오의로 끌어올리거나 몸을 단련한다', mystery: '기연 · 매복 · 은자 · 법보 중 무엇일지 모른다' };
  const NODE_HANJA = { treasure: '寶', train: '修', mystery: '謎', duel: '決', chase: '追', inn: '客', encounter: '奇', grave: '墓', boss: '仇' };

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

  function genMap(seed, ch = 1) {
    const rng = G.seeded(seed), cols = [];
    for (let c = 0; c < 7; c++) {
      const n = c === 3 || c === 6 ? 1 : c === 0 ? 2 : 2 + (rng() < 0.5 ? 1 : 0), col = [];
      for (let i = 0; i < n; i++) {
        let type = c === 6 ? 'boss' : c === 3 ? 'grave' : c === 0 ? 'duel'
          : pickW(rng, c <= 2 ? { duel: 40, chase: 10, inn: 9, encounter: 14, mystery: 15, treasure: 6, train: 6 } : { duel: 32, chase: 15, inn: 13, encounter: 12, mystery: 12, treasure: 7, train: 9 });
        if (c === 5 && type === 'chase' && rng() < 0.5) type = 'inn'; // 원수 직전엔 쉼터가 조금 더 자주
        const ys = n === 1 ? [530] : n === 2 ? [420, 650] : [345, 535, 725];
        const nd = { id: c * 10 + i, c, i, type, next: [], done: false, x: 250 + c * 236 + (rng() - 0.5) * 40, y: ys[i] + (rng() - 0.5) * 40 };
        // 싸움 길: 적 특성과 목표를 미리 정해 지도에 보여 준다
        if (type === 'duel' || type === 'chase') {
          const tc = type === 'chase' ? [0.3, 1, 1, 1][ch - 1] : [0.15, 0.35, 0.55, 0.75][ch - 1];
          nd.trait = rng() < tc ? (rng() * TRAITS.length) | 0 : -1;
          nd.obj = Object.keys(OBJS)[(rng() * 4) | 0];
        }
        if (type === 'mystery') nd.myst = pickW(rng, { ev: 48, ambush: 20, silver: 16, relic: 16 });
        col.push(nd);
      }
      cols.push(col);
    }
    // 장마다 보물이나 수련터가 적어도 하나는 있게
    if (!cols.flat().some((n) => n.type === 'treasure' || n.type === 'train')) { const col = cols[rng() < 0.5 ? 4 : 5], nd = col[(rng() * col.length) | 0]; delete nd.trait; delete nd.obj; nd.type = rng() < 0.5 ? 'treasure' : 'train'; }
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
      const M = G.Meta.get(), hp = base.hp + 8 * (M.body || 0);
      this.r = { v: 1, sect, diff, ch: 1, seed: (Math.random() * 1e9) | 0, pos: null, hp, hpMax: hp, silver: 30 + 20 * (M.silver || 0), clues: 0, karma: 0,
        secrets: [], han: 0, benefactorUsed: false, bossBuff: false, kills: 0, potions: M.potion ? 1 : 0, relics: [], up: [], flags: {}, startPick: !!M.secret };
      this.r.map = genMap(this.r.seed + 1, 1);
      if (M.relic) { const id = this.relicPool(1)[0]; if (id) this.gainRelic(id, true); }
      G.need(RUN_EXTRA);
      G.Records.add((d) => { d.runs++; d.sects[sect] = (d.sects[sect] || 0) + 1; });
      this.toIntro(); this.g.go('run'); G.audio.startMusic('title');
    }
    continueRun() {
      const s = LS.get(SAVE); if (!s) return false; this.r = s; this.g.go('run'); G.audio.startMusic('title'); G.need(RUN_EXTRA);
      s.relics = s.relics || []; s.up = s.up || []; s.flags = s.flags || {};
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
    introNext() {
      this.page++; this.t = 0; if (this.page < 2) return;
      if (this.r.startPick) { this.r.startPick = false; this.rewardCards('common', false, '사부가 남긴 첫 비급'); } else this.toMap();
    }
    toMap() { this.screen = 'map'; this.sel = 0; this.t = 0; if (this.r) this.r.resume = null; this.save(); }
    panel(p) { this.screen = 'panel'; this.p = p; this.t = 0; const { order } = this.panelLayout(); this.sel = order.find((i) => !p.options[i].disabled) ?? order[0]; }
    cards(ids, title, onDone, skipText, kind) { this.screen = 'cards'; this.cardIds = ids; this.cardTitle = title; this.cardDone = onDone; this.cardSkip = skipText || '넘긴다 (은자 +10)'; this.cardKind = kind || 'secret'; this.sel = 0; this.t = 0; }
    toast(text) { this.g.toast = { text, t: 160 }; }

    // ----- 노드
    enter(nd) {
      G.audio.play('select'); this.curNode = nd;
      if (nd.type === 'duel' || nd.type === 'chase' || nd.type === 'boss') { this.save(); this.fight(nd.type); }
      else if (nd.type === 'inn') this.inn();
      else if (nd.type === 'encounter') this.encounter();
      else if (nd.type === 'grave') this.grave();
      else if (nd.type === 'treasure') this.relicCards('보물 — 하나만 챙길 수 있다', () => this.complete());
      else if (nd.type === 'train') this.train();
      else if (nd.type === 'mystery') this.mystery(nd);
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
          sfx: s2.sfx.concat([[16, 'qi']]), proj: [p0, Object.assign({}, p0, { f: 16 })] }));
      }
      if (has('tang_l')) {
        const s2 = base.moves.S2;
        moves.S2 = finalize(Object.assign({}, s2, { proj: s2.proj.map((p) => Object.assign({}, p, { zdmg: p.zdmg * 2 })) }));
      }
      return Object.assign({}, base, { hp: r.hpMax, moves });
    }
    playerMods(isBoss) {
      const m = G.defaultMods(), r = this.r;
      for (const id of r.secrets) { const s = SECRETS[id], u = (r.up || []).includes(id) && s.up; applyMods(m, u ? u.mod : s.mod, u ? u.mul : s.mul); }
      for (const id of r.relics || []) applyMods(m, RELICS[id].mod, RELICS[id].mul);
      if (isBoss && this.hasRelic('baduk')) m.atk *= 1.15;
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
        const bm = G.bossMoves(b.sprite), moves = Object.assign({}, base.moves, bm, { ULT: Object.assign({}, bm.ULT || base.moves.ULT, { name: b.ultName }) });
        let sprite = b.sprite, img = b.img, ultFx = b.ultFx, face = b.face;
        if (kind === 'hidden') {
          // 흑막 그림이 아직 없으면: 전투는 무형검 자세, 초상·전신은 드러난 모습 그림
          if (!(G.SPRITE_META || {}).heukmak) sprite = 'muhyeong';
          const has = (n) => G.hasImg(n);
          img = { full: has('heukmak_full') ? 'heukmak_full' : 'boss_heukmak_reveal', portrait: has('heukmak_portrait') ? 'heukmak_portrait' : 'boss_heukmak_reveal',
            cutin: has('heukmak_cutin') ? 'heukmak_cutin' : 'boss_heukmak_reveal' };
          if (has('heukmak_portrait')) face = { cx: 0.553, cy: 0.18, r: 0.13 };
          ultFx = has('fx_boss_heukmak') ? 'fx_boss_heukmak' : 'fx_ult_jongnam';
        }
        return Object.assign({}, base, { sprite, name: b.name, title: b.title, hp: b.hp, img, face, ultFx, moves });
      }
      const rng = Math.random, others = G.SECT_ORDER.filter((k) => k !== r.sect), base = G.SECTS[others[(rng() * others.length) | 0]];
      if (kind === 'trial') return Object.assign({}, base, { name: '은거 고수', title: '옛 ' + base.name + ' 장로', hp: Math.round(base.hp * 1.1),
        img: Object.assign({}, base.img, { portrait: 'npc_hermit' }), face: { cx: 0.575, cy: 0.27, r: 0.2 } });
      const foes = CHAPTERS[r.ch].foes, name = kind === 'chase' ? '무영루 정예' : foes[(rng() * foes.length) | 0];
      const hpMul = (kind === 'chase' ? 1.15 : 0.8) + 0.1 * (r.ch - 1);
      // 일반 적: 자기 그림 + 무기에 맞는 문파의 기술을 빌려 씀
      const FOE = {
        '흑도 패거리': { sprite: 'heukdo', base: 'peng', img: 'enemy_heukdo', title: '저잣거리 흑도', hp: 100, face: { cx: 0.473, cy: 0.1, r: 0.1, l: 1 } },
        '무영루 살수': { sprite: 'salsu', base: 'tang', img: 'enemy_salsu', title: '그림자 없는 칼', hp: 90, face: { cx: 0.32, cy: 0.14, r: 0.095, l: 1 } },
        '녹림도': { sprite: 'nokrim', base: 'peng', img: 'enemy_nokrim', title: '녹림 산적', hp: 110, face: { cx: 0.556, cy: 0.186, r: 0.1, l: 1 } },
        '무영루 정예': { sprite: 'elite', base: 'jongnam', img: 'enemy_elite', title: '무영루 정예 검수', hp: 105, face: { cx: 0.466, cy: 0.242, r: 0.085, l: 1 } },
      }[name];
      if (FOE) {
        const fb = G.SECTS[FOE.base], fm = Object.assign({}, fb.moves); delete fm.ULT; // 일반 적은 필살 없음 (원수만)
        return Object.assign({}, fb, { sprite: FOE.sprite, name, title: FOE.title, hp: Math.round(FOE.hp * hpMul), moves: fm,
          img: { full: FOE.img, portrait: FOE.img, cutin: fb.img.cutin }, face: FOE.face });
      }
      return Object.assign({}, base, { name, title: '매수된 ' + base.name + ' 무인', hp: Math.round(base.hp * hpMul) });
    }
    hasRelic(id) { return (this.r.relics || []).includes(id); }
    fight(kind, opt = {}) {
      const r = this.r, nd = this.curNode; this.fightKind = kind; this.fightOpt = opt;
      if (this.hasRelic('horo')) r.hp = Math.min(r.hpMax, r.hp + 6);
      if (this.hasRelic('hyunggeom')) r.hp = Math.max(1, r.hp - 5);
      const D = G.RUN_DIFF[r.diff ?? 1];
      const base = kind === 'hidden' ? HIDDEN.level : kind === 'boss' ? BOSSES[r.ch].level : kind === 'trial' ? 2 : kind === 'chase' ? Math.min(2, r.ch) : Math.min(2, r.ch - 1);
      const level = G.clamp(base + D.ai, 0, G.AI_LEVELS.length - 1);
      const enemy = this.enemySect(kind); enemy.hp = Math.round(enemy.hp * D.hp);
      const emods = { atk: D.atk };
      const tChance = kind === 'chase' ? [0.3, 1, 1, 1][r.ch - 1] : kind === 'duel' ? [0.15, 0.35, 0.55, 0.75][r.ch - 1] : 0;
      let t = null;
      if (nd && nd.trait != null && kind === nd.type) t = nd.trait >= 0 ? TRAITS[nd.trait] : null; // 지도에서 미리 본 특성
      else if (opt.forceTrait || Math.random() < tChance) t = TRAITS[(Math.random() * TRAITS.length) | 0];
      const obj = kind === 'duel' || kind === 'chase' ? (nd && nd.obj && kind === nd.type ? nd.obj : Object.keys(OBJS)[(Math.random() * 4) | 0]) : null;
      this.fightObj = obj;
      const msg = [];
      if (t) {
        Object.assign(emods, t.mods, { atk: D.atk * (t.mods.atk || 1) });
        enemy.name = `${enemy.name} · ${t.k}`; msg.push(`적의 특성 「${t.k}」 ${t.desc}`);
      }
      if (obj) msg.push(`목표 「${OBJS[obj].name}」 ${OBJS[obj].desc}`);
      if (msg.length) setTimeout(() => this.toast(msg.join(' · ')), 50);
      this.g.startRunFight({
        player: this.playerSect(), enemy, level, need: kind === 'boss' || kind === 'hidden' ? 2 : 1,
        hp: r.hp, hpMax: r.hpMax, pmods: this.playerMods(kind === 'boss' || kind === 'hidden'), emods, potion: (r.potions || 0) > 0,
        stage: kind === 'hidden' ? HIDDEN.stage : CHAPTERS[r.ch].stage, stageName: kind === 'hidden' ? HIDDEN.stageName : CHAPTERS[r.ch].name, music: kind === 'boss' || kind === 'hidden' ? 'boss' : 'fight',
        benefactor: r.karma <= -80 && !r.benefactorUsed, obj,
      });
    }
    useBenefactor() { this.r.benefactorUsed = true; }
    usePotion() { this.r.potions = Math.max(0, (this.r.potions || 0) - 1); }
    afterFight(win, hp, st) {
      const r = this.r, kind = this.fightKind; this.g.go('run'); G.audio.startMusic('title');
      if (!win) { this.death(); return; }
      r.hp = Math.max(1, Math.min(r.hpMax, Math.round(hp)));
      const msg = [];
      if (this.hasRelic('hyeolok')) { r.hp = Math.min(r.hpMax, r.hp + 8); msg.push('혈옥 반지 · 체력 +8'); }
      if (this.hasRelic('geumseom')) { r.silver += 10; msg.push('금두꺼비 · 은자 +10'); }
      const show = () => { if (msg.length) this.toast(msg.join(' · ')); };
      show();
      if (kind === 'trial') { this.saveResume('rewardCards', ['common', false, '은거 고수의 가르침']); this.rewardCards('common', false, '은거 고수의 가르침'); return; }
      if (kind === 'boss') { this.saveResume('bossDefeated'); this.bossDefeated(); return; }
      if (kind === 'hidden') { r.hiddenWon = true; G.Records.add((d) => { d.kills++; d.bosses++; }); this.finish(); return; }
      let silver = kind === 'chase' ? 25 : 15 + ((Math.random() * 11) | 0);
      const o = this.fightObj && OBJS[this.fightObj];
      if (o && st && o.ok(st)) { const b = 15 * (this.hasRelic('inju') ? 2 : 1); silver += b; r.han += 2; msg.push(`목표 「${o.name}」 달성 · 은자 +${b} · 한 +2`); G.Records.add((d) => { d.objs = (d.objs || 0) + 1; }); }
      else if (o) msg.push(`목표 「${o.name}」 실패`);
      if (r.wager) { silver += r.wager; msg.push(`내기에 이겼다 · 은자 +${r.wager}`); r.wager = 0; }
      r.silver += silver; r.han += kind === 'chase' ? 5 : 1; r.kills++;
      G.Records.add((d) => { d.kills++; });
      if (kind === 'chase') { r.clues++; msg.push(`단서 +1 (복수록 ${r.clues})`); }
      const relicP = kind === 'chase' ? 0.35 : (this.fightOpt && this.fightOpt.relicChance) || 0;
      if (Math.random() < relicP) { const id = this.relicPool(1)[0]; if (id) { this.gainRelic(id, true); msg.push(`적이 떨군 법보 「${RELICS[id].name}」`); } }
      this.fightObj = null; this.fightOpt = null; show();
      this.saveResume('mercy', [silver]);
      this.mercy(silver);
    }
    mercy(silver) {
      this.panel({
        bg: 'bg_hyeolwolya', title: '쓰러진 적', lines: ['적이 무릎을 꿇고 목숨을 구걸한다.', `적의 전대에서 은자 ${silver}냥을 챙겼다.`],
        options: [
          { label: '벤다', note: '살기 +15 · 탈취 무공이 보상에 섞인다' + (this.hasRelic('bujeok') ? ' · 부적: 은자 +10' : ''), fn: () => { this.addKarma(15); if (this.hasRelic('bujeok')) this.r.silver += 10; G.audio.play('hitH'); this.rewardCards('common', true); } },
          { label: '살려 보낸다', note: '협기 +15 · 은자나 단서를 줄 때가 있다' + (this.hasRelic('yeomju') ? ' · 염주: 체력 +10' : ''), fn: () => {
            this.addKarma(-15); const r = this.r; if (this.hasRelic('yeomju')) r.hp = Math.min(r.hpMax, r.hp + 10);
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
          { label: '벤다', note: `살기 +15 · 탈취 무공 「${SECRETS[b.steal].name}」을 빼앗는다`, fn: () => { this.addKarma(15); this.learn(b.steal); this.bossRelic(); } },
          { label: '무공을 폐하고 살려 보낸다', note: '협기 +15 · 단서 +1', fn: () => { this.addKarma(-15); r.clues++; this.bossRelic(); } },
        ],
      });
    }
    bossRelic() { this.saveResume('bossRelic'); this.relicCards(`${BOSSES[this.r.ch].name}의 소지품 — 법보 하나를 챙긴다`, () => this.nextChapter()); }
    nextChapter() {
      const r = this.r;
      if (this.curNode) { this.curNode.done = true; r.pos = this.curNode.id; this.curNode = null; }
      r.han += 10;
      if (r.ch >= MAX_CH) { if (r.clues >= 5) { this.saveResume('hiddenReveal'); this.hiddenReveal(); } else this.finish(); return; }
      r.ch++; r.map = genMap(r.seed + r.ch * 7, r.ch); r.pos = null; r.bossBuff = false;
      const heal = Math.round(r.hpMax * (this.hasRelic('heukhyang') ? 0.6 : 0.3)); r.hp = Math.min(r.hpMax, r.hp + heal);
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
      this.panel({ bg: 'bg_hyeolwolya', title: '복수는 여기서 끊겼다', lines: [r.hidden ? '숨은 장에서 흑막 청허자의 손에 쓰러졌다.' : `제${r.ch}장 ${CHAPTERS[r.ch].name}에서 쓰러졌다.`, `얻은 한(恨) ${r.han} · 쌓인 한 ${G.Run.hanTotal()} · 익힌 비급 ${r.secrets.length}개 · 법보 ${(r.relics || []).length}개`, '쌓인 한은 제목 화면의 「한의 사당」에서 다음 복수행을 위해 쓸 수 있다.'],
        options: [{ label: '처음으로', fn: () => this.g.toTitle() }] });
    }
    finish() {
      const r = this.r; LS.set(HAN, G.Run.hanTotal() + r.han); LS.del(SAVE);
      const key = r.hiddenWon ? 'true' : r.karma >= 50 ? 'bokgwi' : r.karma <= -50 ? 'hyeopgaek' : 'nangin';
      let first = false;
      let unlock = '';
      G.Records.add((d) => { first = !d.endings[key]; if (!Object.keys(d.endings).length) unlock = '원수 넷을 비무에서 고를 수 있다'; if (key === 'true' && !d.endings.true) unlock = unlock ? '원수 다섯을 모두 비무에서 고를 수 있다' : '흑막 청허자를 비무에서 고를 수 있다';
        d.endings[key] = true; d.clears[r.diff ?? 1] = true; d.bestCh = 4; });
      this.ending = { key, first, unlock, han: r.han, clues: r.clues, secrets: r.secrets.length, relics: (r.relics || []).length }; this.screen = 'ending'; this.t = 0; G.need([ENDINGS[key].img]);
      G.audio.startMusic('title'); G.audio.play('gong');
    }

    // ----- 객잔 · 기연 · 사부의 묘
    // 값: 협기 30% · 여의주 20% · 객잔 단골 10% 할인
    priceMul() { const r = this.r; let m = r.karma <= -50 ? 0.7 : 1; if (this.hasRelic('yeouiju')) m *= 0.8; if (G.Meta.get().regular) m *= 0.9; return m; }
    potCap() { return this.hasRelic('yaknang') ? 3 : 2; }
    // 객잔은 들를 때마다 3가지만 내놓는다 (다쳤으면 쉬기는 꼭 포함)
    innPick(list) {
      const r = this.r, nd = this.curNode || {};
      if (!nd.innPick) {
        // 체력이 절반 아래일 때만 '쉬어 간다'를 반드시 넣고, 그 외에는 6가지 중 무작위 3개.
        const all = list.map((_, i) => i), rest = all.slice(1);
        nd.innPick = r.hp < r.hpMax * 0.5 ? [0, ...shuffle(Math.random, rest).slice(0, 2)] : shuffle(Math.random, all).slice(0, 3);
        nd.innPick.sort((a, b) => a - b);
      }
      return nd.innPick.map((i) => list[i]);
    }
    inn() {
      const r = this.r, disc = this.priceMul(), cost = (v) => Math.round(v * disc), forge = r.forge || 0, pots = r.potions || 0, cap = this.potCap();
      const c1 = cost(20), c2 = cost(40), c3 = cost(r.bossBuff ? 30 : 15), c4 = cost(30 + forge * 15), c5 = cost(25), c6 = cost(60);
      const rid = this.relicPool(1)[0], R = rid && RELICS[rid];
      this.panel({
        bg: 'bg_inn', portrait: 'npc_innkeeper', title: '객잔', lines: ['"어서 오시오, 손님. 무엇이 필요하시오?"', `가진 은자 ${r.silver}냥` + (disc < 1 ? ` · ${Math.round((1 - disc) * 100)}% 할인` : '')],
        options: this.innPick([
          { label: `쉬어 간다 (은자 ${c1})`, note: '체력 30% 회복', disabled: r.silver < c1 || r.hp >= r.hpMax, fn: () => { r.silver -= c1; const h = Math.round(r.hpMax * 0.3); r.hp = Math.min(r.hpMax, r.hp + h); this.toast(`체력 +${h}`); this.complete(); } },
          { label: `비급을 산다 (은자 ${c2})`, note: '비급 3권 중 1권', disabled: r.silver < c2, fn: () => { r.silver -= c2; this.rewardCards('common', false, '객잔 주인이 내놓은 비급'); } },
          { label: R ? `법보 「${R.name}」 (은자 ${c6})` : '법보 · 더 내놓을 물건이 없다', note: R ? R.desc : '', relic: rid, disabled: !R || r.silver < c6, fn: () => { r.silver -= c6; this.gainRelic(rid); this.complete(); } },
          { label: forge >= 3 ? '대장간 · 더 벼릴 수 없다' : `대장간에서 칼을 벼린다 (은자 ${c4})`, note: `주는 피해 +8% (지금 ${forge}/3번)`, disabled: forge >= 3 || r.silver < c4, fn: () => { r.silver -= c4; r.forge = forge + 1; G.audio.play('block'); this.toast(`칼날이 한층 날카로워졌다 (주는 피해 +${r.forge * 8}%)`); this.complete(); } },
          { label: `금창약을 산다 (은자 ${c5})`, note: `전투 중 체력 25% 아래에서 30% 회복 (지금 ${pots}/${cap}개)`, disabled: pots >= cap || r.silver < c5, fn: () => { r.silver -= c5; r.potions = pots + 1; this.toast('금창약을 품에 넣었다'); this.complete(); } },
          { label: `정보를 산다 (은자 ${c3})`, note: r.bossBuff ? '무영루의 행방 · 복수록 단서 +1' : `원수 ${BOSSES[r.ch].name}의 버릇 · 다음 원수전 주는 피해 +10%`, disabled: r.silver < c3, fn: () => { r.silver -= c3; if (r.bossBuff) { r.clues++; this.toast(`무영루의 행방을 들었다 (복수록 ${r.clues})`); } else { r.bossBuff = true; this.toast(`${BOSSES[r.ch].name}의 버릇을 알아냈다`); } this.complete(); } },
        ]).concat([{ label: '그냥 떠난다', fn: () => this.complete() }]),
      });
    }

    // ----- 법보
    relicPool(n) { const r = this.r; return shuffle(Math.random, Object.keys(RELICS).filter((k) => !RELICS[k].cursed && !(r.relics || []).includes(k))).slice(0, n); }
    gainRelic(id, quiet) {
      const r = this.r, R = RELICS[id]; r.relics = r.relics || []; if (r.relics.includes(id)) return;
      r.relics.push(id); if (R.gain) R.gain(r);
      if (!quiet) { this.toast(`법보 「${R.name}」 — ${R.desc}`); G.audio.play('gong'); }
      G.Records.add((d) => { d.relics = d.relics || {}; d.relics[id] = true; });
    }
    relicCards(title, onDone) {
      const ids = this.relicPool(3);
      if (!ids.length) { this.r.silver += 30; this.toast('챙길 법보가 없다. 은자 +30'); onDone(); return; }
      this.cards(ids, title, (id) => { if (id) this.gainRelic(id); onDone(); }, '넘긴다 (은자 +10)', 'relic');
    }

    // ----- 수련터 · 오의
    upgradable() { const r = this.r; return r.secrets.filter((id) => SECRETS[id].up && !(r.up || []).includes(id)); }
    upCards(title, onDone) {
      const ids = shuffle(Math.random, this.upgradable()).slice(0, 3);
      this.cards(ids, title, (id) => { if (id) this.upgrade(id); onDone(); }, '넘긴다 (은자 +10)', 'up');
    }
    upgrade(id) {
      const r = this.r, s = SECRETS[id]; r.up = r.up || []; if (r.up.includes(id)) return;
      r.up.push(id); if (s.up.gain) s.up.gain(r);
      this.toast(`「${s.name}」이 오의(奧義)에 이르렀다 — ${s.up.desc}`); G.audio.play('gong');
    }
    train() {
      const r = this.r, ups = this.upgradable();
      this.panel({ bg: 'ev_train', title: '수련터', lines: ['폭포 아래 너럭바위. 홀로 검을 갈고닦기 좋은 곳이다.', ups.length ? '익힌 비급 하나를 오의(奧義)까지 끌어올릴 수 있다.' : '오의까지 끌어올릴 비급이 아직 없다.'],
        options: [
          { label: '비급을 오의로 끌어올린다', note: ups.length ? `${ups.length}권 가운데 하나 · 효과가 한 단계 강해진다` : '끌어올릴 비급이 없다 (일반 비급 · 일부 유산만 가능)', disabled: !ups.length, fn: () => this.upCards('오의로 끌어올릴 비급', () => this.complete()) },
          { label: '몸을 단련한다', note: '최대 체력 +6 · 체력 +6', fn: () => { r.hpMax += 6; r.hp += 6; this.toast('몸이 단단해졌다 (최대 체력 +6)'); this.complete(); } },
          { label: '좌선하며 숨을 고른다', note: '체력 25% 회복 · 마음이 가라앉아 살기·협기가 15 줄어든다', fn: () => {
            r.hp = Math.min(r.hpMax, r.hp + Math.round(r.hpMax * 0.25)); r.karma = r.karma > 0 ? Math.max(0, r.karma - 15) : Math.min(0, r.karma + 15);
            this.toast('마음이 가라앉는다'); this.complete(); } },
        ] });
    }

    // ----- 풍문 (정체를 모르는 길)
    mystery(nd) {
      const r = this.r, k = (nd && nd.myst) || pickW(Math.random, { ev: 48, ambush: 20, silver: 16, relic: 16 });
      if (k === 'ev') this.encounter();
      else if (k === 'ambush') this.panel({ bg: 'bg_hyeolwolya', title: '풍문 · 매복', lines: ['풍문을 좇아 들어선 골목 — 무영루의 매복이었다.', '물러설 길은 이미 막혔다.'],
        options: [{ label: '맞서 싸운다', note: '특성이 붙은 적과 결투 · 이기면 법보를 얻을 때가 많다', fn: () => { this.save(); this.fight('duel', { forceTrait: true, relicChance: 0.6 }); } }] });
      else if (k === 'silver') { const n = 20 + ((Math.random() * 21) | 0);
        this.panel({ bg: 'bg_map', title: '풍문 · 묻힌 은자', lines: ['무너진 담 아래에서 누군가 묻어 둔 전대를 찾았다.'],
          options: [{ label: `챙긴다 (은자 +${n})`, fn: () => { r.silver += n; this.complete(); } }, { label: '관아에 맡긴다', note: '협기 +10', fn: () => { this.addKarma(-10); this.complete(); } }] }); }
      else this.relicCards('풍문 · 주인 잃은 법보', () => this.complete());
    }

    // ----- 기연 (이어지는 인연은 뒤에 다시 돌아온다)
    encounter() {
      const r = this.r, f = r.flags = r.flags || {};
      if (f.helped && !f.repaid && Math.random() < 0.5) return this.ev('repay');
      if (f.spyFreed && !f.spyBack && Math.random() < 0.45) return this.ev('spyBack');
      const ALL = ['cave', 'trap', 'hermit', 'wounded', 'gamble', 'shrine', 'spy', 'merchant', 'cursed', 'friend', 'ronin'];
      let left = ALL.filter((k) => !(f.seen || []).includes(k));
      if (!left.length) { f.seen = []; left = ALL; }
      const k = left[(Math.random() * left.length) | 0]; f.seen = (f.seen || []).concat(k);
      this.ev(k);
    }
    ev(k) {
      const r = this.r, f = r.flags, done = () => this.complete(), disc = this.priceMul(), cost = (v) => Math.round(v * disc);
      const P = (o) => this.panel(o);
      if (k === 'cave') P({ bg: 'bg_grave', title: '기연 · 동굴', lines: ['비를 피해 들어간 동굴 깊은 곳에 낡은 비급 한 권이 놓여 있다.'],
        options: [{ label: '펼쳐 본다', note: '비급 1권', fn: () => this.rewardCards('common', false, '동굴 속 비급') }, { label: '그냥 지나간다', fn: done }] });
      else if (k === 'trap') P({ bg: 'bg_map', title: '기연 · 함정', lines: ['길목에 무영루가 깔아 둔 독침 함정이 있다.'],
        options: [
          { label: '뚫고 지나간다', note: '체력 -12', fn: () => { r.hp = Math.max(1, r.hp - 12); G.audio.play('hitL'); this.toast('독침에 찔렸다 (체력 -12)'); done(); } },
          { label: '함정을 걷어 내 챙긴다', note: '체력 -20 · 법보 「쌍비수」', disabled: this.hasRelic('bisu') || r.hp <= 21, fn: () => { r.hp -= 20; G.audio.play('hitL'); this.gainRelic('bisu'); done(); } },
          { label: '멀리 돌아간다', note: '은자 -15 (뱃삯)', disabled: r.silver < 15, fn: () => { r.silver -= 15; done(); } },
        ] });
      else if (k === 'hermit') P({ bg: 'bg_grave', portrait: 'npc_hermit', title: '기연 · 은거 고수', lines: ['백발의 노인이 길을 막는다.', '"실력을 보여 주면 가르침을 주마."'],
        options: [{ label: '비무에 응한다', note: '이기면 비급 · 지면 복수행이 끝난다', fn: () => { this.save(); this.fight('trial'); } }, { label: '정중히 사양한다', fn: done }] });
      else if (k === 'wounded') P({ bg: 'bg_inn', title: '기연 · 다친 행인', lines: ['무영루에게 당한 행인이 길가에 쓰러져 있다.'],
        options: [
          { label: '은자 10을 주고 돕는다', note: '협기 +10 · 이 인연은 언젠가 돌아온다', disabled: r.silver < 10, fn: () => { r.silver -= 10; this.addKarma(-10); f.helped = true; if (Math.random() < 0.4) { r.clues++; this.toast(`행인이 무영루의 행방을 알려 주었다 (복수록 ${r.clues})`); } done(); } },
          { label: '가진 것을 빼앗는다', note: '살기 +10 · 은자 +15', fn: () => { this.addKarma(10); r.silver += 15; done(); } },
          { label: '지나친다', fn: done },
        ] });
      else if (k === 'repay') P({ bg: 'bg_inn', title: '인연 · 은혜 갚는 행인', lines: ['언젠가 길에서 도와준 행인이 너를 찾아왔다.', '"그날의 은혜를 잊지 않았소. 우리 집안의 가보요."'],
        options: [{ label: '고맙게 받는다', note: '법보 1개 · 협기 +5', fn: () => { f.repaid = true; this.addKarma(-5); const id = this.relicPool(1)[0]; if (id) this.gainRelic(id); else r.silver += 40; done(); } }] });
      else if (k === 'gamble') P({ bg: 'ev_gamble', title: '기연 · 노름판', lines: ['허름한 노름판에서 주사위 소리가 요란하다.', `가진 은자 ${r.silver}냥`],
        options: [
          { label: '은자 20을 건다', note: '반반 — 이기면 은자 +40', disabled: r.silver < 20, fn: () => { r.silver -= 20; if (Math.random() < 0.5) { r.silver += 40; this.toast('이겼다! 은자 +40'); G.audio.play('coin'); } else this.toast('주사위가 등을 돌렸다…'); done(); } },
          { label: '판을 엎는다', note: '살기 +10 · 은자 +25 · 몸싸움에 체력 -8', fn: () => { this.addKarma(10); r.silver += 25; r.hp = Math.max(1, r.hp - 8); G.audio.play('hitH'); done(); } },
          { label: '지나친다', fn: done },
        ] });
      else if (k === 'shrine') P({ bg: 'ev_shrine', title: '기연 · 무너진 사당', lines: ['이끼 낀 불상 앞에 오래된 공물이 놓여 있다.', '누군가 정성껏 모시던 물건 같다.'],
        options: [
          { label: '피를 바쳐 기도한다', note: '체력 -10 · 법보 1개', disabled: r.hp <= 11, fn: () => { r.hp -= 10; const id = this.relicPool(1)[0]; if (id) this.gainRelic(id); done(); } },
          { label: '시주함을 턴다', note: '살기 +10 · 은자 +20', fn: () => { this.addKarma(10); r.silver += 20; done(); } },
          { label: '향을 피우고 지나간다', note: '협기 +5 · 체력 +8', fn: () => { this.addKarma(-5); r.hp = Math.min(r.hpMax, r.hp + 8); done(); } },
        ] });
      else if (k === 'spy') P({ bg: 'ev_spy', portrait: G.img.npc_spy ? 'npc_spy' : null, title: '기연 · 무영루 첩자', lines: ['무영루의 첩자를 붙잡았다. 겁에 질려 떨고 있다.'],
        options: [
          { label: '캐묻는다', note: '살기 +10 · 단서 +1', fn: () => { this.addKarma(10); r.clues++; this.toast(`첩자가 입을 열었다 (복수록 ${r.clues})`); done(); } },
          { label: '풀어 준다', note: '협기 +10 · 이 인연은 언젠가 돌아온다', fn: () => { this.addKarma(-10); f.spyFreed = true; done(); } },
          { label: '벤다', note: '살기 +15 · 은자 +20', fn: () => { this.addKarma(15); r.silver += 20; G.audio.play('hitH'); done(); } },
        ] });
      else if (k === 'spyBack') {
        f.spyBack = true;
        if (Math.random() < 0.55) P({ bg: 'ev_spy', title: '인연 · 돌아온 첩자', lines: ['풀어 준 첩자가 무영루를 등지고 너를 찾아왔다.', '"목숨 값이오. 원수가 숨긴 약점을 알려 드리지."'],
          options: [{ label: '이야기를 듣는다', note: '단서 +2 · 다음 원수전 주는 피해 +10%', fn: () => { r.clues += 2; r.bossBuff = true; this.toast(`복수록 ${r.clues} · 원수의 약점을 알았다`); done(); } }] });
        else P({ bg: 'bg_hyeolwolya', title: '인연 · 배신', lines: ['풀어 준 첩자가 무영루 정예를 끌고 돌아왔다.', '"미안하게 됐소. 나도 살아야지."'],
          options: [{ label: '맞서 싸운다', note: '정예와 결투 · 이기면 단서', fn: () => { this.save(); this.fight('chase'); } },
            { label: '은자를 던지고 달아난다', note: '은자 -25', disabled: r.silver < 25, fn: () => { r.silver -= 25; done(); } }] });
      } else if (k === 'merchant') {
        const rid = this.relicPool(1)[0], R = rid && RELICS[rid], c1 = cost(45), c2 = cost(20), pots = r.potions || 0;
        P({ bg: 'ev_merchant', portrait: G.img.npc_merchant ? 'npc_merchant' : null, title: '기연 · 떠돌이 상인', lines: ['봇짐을 멘 상인이 수상한 물건들을 펼쳐 보인다.', `"싸게 드리리다." · 가진 은자 ${r.silver}냥`],
          options: [
            { label: R ? `법보 「${R.name}」 (은자 ${c1})` : '팔 물건이 없다', note: R ? R.desc : '', relic: rid, disabled: !R || r.silver < c1, fn: () => { r.silver -= c1; this.gainRelic(rid); done(); } },
            { label: `금창약 (은자 ${c2})`, note: `지금 ${pots}/${this.potCap()}개`, disabled: pots >= this.potCap() || r.silver < c2, fn: () => { r.silver -= c2; r.potions = pots + 1; this.toast('금창약을 품에 넣었다'); done(); } },
            { label: '짐을 빼앗는다', note: '살기 +15 · 은자 +20', fn: () => { this.addKarma(15); r.silver += 20; done(); } },
            { label: '지나친다', fn: done },
          ] });
      } else if (k === 'cursed') P({ bg: 'ev_cursed', title: '기연 · 흉검', lines: ['길가 무덤에 검 한 자루가 꽂혀 있다.', '칼날에서 아직 피 냄새가 난다.'],
        options: [
          { label: '뽑아 든다', note: `법보 「흉검」 · ${RELICS.hyunggeom.desc} · 살기 +10`, disabled: this.hasRelic('hyunggeom'), fn: () => { this.addKarma(10); this.gainRelic('hyunggeom'); done(); } },
          { label: '무덤에 절하고 지나간다', note: '협기 +5', fn: () => { this.addKarma(-5); done(); } },
        ] });
      else if (k === 'friend') { const ups = this.upgradable();
        P({ bg: 'bg_grave', portrait: 'npc_hermit', title: '기연 · 사부의 옛 벗', lines: ['사부의 옛 벗이라는 노인이 너를 알아본다.', '"그 아이의 제자로구나. 한 수 일러 주마."'],
          options: [
            { label: '가르침을 청한다', note: ups.length ? '비급 하나를 오의로 끌어올린다' : '비급 1권', fn: () => ups.length ? this.upCards('노인이 짚어 준 비급', done) : this.rewardCards('common', false, '노인의 가르침') },
            { label: '안부만 전한다', note: '체력 20% 회복', fn: () => { r.hp = Math.min(r.hpMax, r.hp + Math.round(r.hpMax * 0.2)); done(); } },
          ] }); }
      else if (k === 'ronin') P({ bg: 'ev_ronin', portrait: G.img.npc_ronin ? 'npc_ronin' : null, title: '기연 · 낭인의 내기', lines: ['술 취한 낭인이 은자 주머니를 던지며 칼을 뽑는다.', '"내기 한 판 하자. 이기면 이 은자 40냥은 네 것이다."'],
        options: [
          { label: '받아 준다', note: '결투 · 이기면 은자 +40 더', fn: () => { r.wager = 40; this.save(); this.fight('duel'); } },
          { label: '거절한다', fn: done },
        ] });
    }

    // ----- 한(恨)의 사당 (제목 화면에서)
    openShrine() { this.r = null; this.g.go('run'); G.audio.startMusic('title'); G.need(['bg_shrine']); this.shrinePanel(0); }
    shrinePanel(sel) {
      const M = G.Meta.get(), han = G.Run.hanTotal();
      // 아직 다 갖추지 않은 공덕 중 값이 싼 3가지만 보인다 (하나를 갖추면 다음 것이 나타난다)
      const left = UNLOCKS.filter((u) => (M[u.k] || 0) < u.max), avail = left.slice().sort((a, b) => a.cost[M[a.k] || 0] - b.cost[M[b.k] || 0]).slice(0, 3);
      this.panel({ bg: 'bg_shrine', title: '한(恨)의 사당', lines: [`쌓인 한 ${han} — 한을 바쳐 다음 복수행을 준비한다.`, left.length ? `하나를 갖추면 다음 공덕이 나타난다 (남은 공덕 ${left.length}가지)` : '모든 공덕을 갖췄다.'],
        options: avail.map((u) => {
          const lv = M[u.k] || 0, full = lv >= u.max, c = u.cost[lv];
          return { icon: u.icon, label: full ? `${u.name} · 다 갖춤` : `${u.name} (한 ${c})` + (u.max > 1 ? ` ${lv}/${u.max}` : ''), note: u.desc(lv), disabled: full || han < c,
            fn: () => { LS.set(HAN, han - c); M[u.k] = lv + 1; G.Meta.set(M); G.audio.play('gong'); this.toast(`「${u.name}」 — 다음 복수행부터`); this.shrinePanel(this.sel); } };
        }).concat([{ label: '돌아간다', fn: () => this.g.toTitle() }]) });
      if (sel != null && this.p.options[sel] && !this.p.options[sel].disabled) this.sel = sel;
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
        if (this.t > 20 && I.any(MK.ok)) { G.audio.play('move'); this.introNext(); }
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
        if (!this.r && this.t > 10 && I.any(['Escape', 'KeyX', 'Backspace'])) { G.audio.play('move'); this.g.toTitle(); return; }
        if (n > 1 && (I.any(MK.up) || I.any(MK.left))) this.panelMove(-1);
        if (n > 1 && (I.any(MK.down) || I.any(MK.right))) this.panelMove(1);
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
      const im = G.img[key] || G.img[FALLBACK[key]];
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
        const s = SECRETS[id], up = (r.up || []).includes(id), nm = s.name + (up ? '+' : ''), w = 30 + nm.length * 28;
        c.fillStyle = s.type === 'stolen' ? 'rgba(120,20,15,0.85)' : s.type === 'heritage' ? 'rgba(80,60,20,0.85)' : 'rgba(22,17,13,0.82)';
        G.brushBarPath(c, x, 1018, w, 44, s.name.length); c.fill();
        G.text(c, nm, x + w / 2, 1041, 30, up ? '#f0b8a8' : PAPER); x += w + 14;
      }
    }
    relicsBar(c, y) {
      const r = this.r, list = r.relics || []; if (!list.length) return;
      let x = 40; G.text(c, '법보', x, y, 30, RED, { align: 'left' }); x += 74;
      c.save(); c.font = `700 24px ${G.FONT_SERIF}`;
      for (const id of list) {
        const R = RELICS[id], w = 52 + c.measureText(R.name).width + 14;
        if (x + w > G.W - 40) { G.text(c, `외 ${list.length - list.indexOf(id)}개`, x + 10, y, 24, INK, { align: 'left', serif: true, weight: 700 }); break; }
        c.fillStyle = 'rgba(236,228,206,0.85)'; c.fillRect(x, y - 22, w, 44);
        this.relicIcon(c, id, x + 22, y, 38);
        G.text(c, R.name, x + 46, y + 1, 24, R.cursed ? RED : INK, { align: 'left', serif: true, weight: 700 }); x += w + 10;
      }
      c.restore();
    }
    relicIcon(c, id, x, y, s) {
      const im = G.img['relic_' + id];
      if (im) c.drawImage(im, x - s / 2, y - s / 2, s, s); else G.seal(c, x, y, s * 0.86, RELICS[id].hanja, -0.06);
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
        ui.region(0, 0, G.W, G.H, () => { if (this.t > 20) this.introNext(); });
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
      if (e.unlock) G.text(c, '해금 · ' + e.unlock, 310, 292, 36, '#f4ead2', { align: 'left', alpha: a(90), serif: true, weight: 700, stroke: 'rgba(16,12,9,0.95)', strokeW: 8 });
      E.lines.forEach((ln, i) => G.text(c, ln, G.W / 2, 780 + i * 58, 42, '#f4ead2', { serif: true, weight: 600, alpha: a(70 + i * 40), stroke: 'rgba(16,12,9,0.9)', strokeW: 6 }));
      G.text(c, `얻은 한(恨) ${e.han} · 복수록 단서 ${e.clues} · 익힌 비급 ${e.secrets} · 법보 ${e.relics || 0}`, G.W / 2, 980, 28, 'rgba(244,234,210,0.75)', { serif: true, alpha: a(200) });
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
        else { G.text(c, NODE_HANJA[nd.type] || '?', nd.x, nd.y + 4, s * 0.5, INK); if (nd.type === 'mystery') G.text(c, '?', nd.x + s * 0.3, nd.y - s * 0.28, s * 0.3, RED); }
        if (sel) { c.strokeStyle = RED; c.lineWidth = 6; c.beginPath(); c.arc(nd.x, nd.y, s * 0.62, 0, Math.PI * 2); c.stroke(); }
        else if (reach) { c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.arc(nd.x, nd.y, s * 0.58, 0, Math.PI * 2); c.stroke(); }
        c.restore();
        G.text(c, NODE_NAME[nd.type], nd.x, nd.y + s * 0.62 + 24, 32, nd.done ? 'rgba(22,17,13,0.45)' : INK, { stroke: 'rgba(236,228,206,0.85)', strokeW: 6 });
        if (nd.done) G.seal(c, nd.x + 34, nd.y - 34, 34, '了', 0.1, 0.85);
        else if (nd.trait >= 0) G.seal(c, nd.x - 40, nd.y - 40, 34, TRAITS[nd.trait].k[0], -0.1, 0.95);
        if (reach) ui.region(nd.x - s / 2, nd.y - s / 2, s, s, () => { const i = opts.indexOf(nd); if (this.sel === i) this.enter(nd); else { this.sel = i; G.audio.play('move'); } });
      }
      // 현재 위치
      const cur = r.pos != null ? this.node(r.pos) : null;
      if (cur) ui.portrait(G.SECTS[r.sect], cur.x, cur.y - 110, 34);
      if (selN) {
        G.text(c, `${NODE_NAME[selN.type]} — ${NODE_DESC[selN.type]}`, G.W / 2, 895, 38, INK, { stroke: 'rgba(236,228,206,0.9)', strokeW: 8 });
        const ex = [];
        if (selN.trait >= 0) ex.push(`적 특성 「${TRAITS[selN.trait].k}」 ${TRAITS[selN.trait].desc}`);
        if (selN.obj) ex.push(`목표 「${OBJS[selN.obj].name}」 ${OBJS[selN.obj].desc} → 은자 +${this.hasRelic('inju') ? 30 : 15}`);
        if (selN.type === 'mystery' && selN.myst && G.Meta.get().insight) ex.push(`풍문: ${MYST[selN.myst]}`);
        if (ex.length) G.text(c, ex.join('   ·   '), G.W / 2, 940, 28, RED, { serif: true, weight: 700, stroke: 'rgba(236,228,206,0.9)', strokeW: 6 });
      }
      if ((r.relics || []).length || r.secrets.length) { c.fillStyle = 'rgba(236,228,206,0.78)'; c.fillRect(0, (r.relics || []).length ? 962 : 1012, G.W, 120); }
      this.relicsBar(c, 988);
      this.secretsBar(c);
      G.text(c, G.touchUI ? '노드를 눌러 고르고, 한 번 더 눌러 들어가기' : '방향키로 길 고르기 · Z 들어가기 · Esc 멈춤', G.W - 30, 1040, 24, 'rgba(22,17,13,0.6)', { align: 'right', serif: true });
    }
    // ----- 고르는 화면: 선택지를 카드로 보여 준다 (떠나기 · 넘어가기는 아래 단추)
    panelLayout() {
      const p = this.p; if (p._lay) return p._lay;
      const n = p.options.length, cards = [], btns = [];
      p.options.forEach((o, i) => ((!o.note && (n === 1 || LEAVE.test(o.label))) ? btns : cards).push(i));
      return (p._lay = { cards, btns, order: cards.concat(btns) });
    }
    panelMove(d) {
      const { order } = this.panelLayout(), n = order.length, k = order.indexOf(this.sel);
      this.sel = order[((k < 0 ? 0 : k) + d + n) % n]; G.audio.play('move');
    }
    optInfo(o) {
      const m = o.label.match(/\s*\((은자|한) (\d+)\)/), cost = m ? { cur: m[1], n: +m[2] } : null;
      const title = m ? o.label.replace(m[0], '').trim() : o.label;
      let icon = o.icon; if (!icon && !o.relic) { const hit = ICONS.find(([re]) => re.test(o.label)); icon = hit ? hit[1] : '擇'; }
      let why = '';
      if (o.disabled) { const have = cost && (cost.cur === '은자' ? (this.r ? this.r.silver : 0) : G.Run.hanTotal()); why = cost && have < cost.n ? `${cost.cur}이 모자라다` : '지금은 고를 수 없다'; }
      return { cost, title, icon, why };
    }
    renderPanel(c) {
      const p = this.p, ui = this.g.ui, hasBar = this.r && p.bg !== 'bg_title', { cards, btns } = this.panelLayout();
      this.bgImage(c, p.bg || 'bg_map', 0.25);
      if (hasBar) this.statusBar(c);
      const top = hasBar ? 168 : 36, pic = p.portrait && G.img[p.portrait];
      // 머리글: 인물 · 제목 · 이야기
      const tw = pic ? 1080 : 1360, cx = pic ? 1170 : G.W / 2;
      c.save(); c.font = `600 32px ${G.FONT_SERIF}`; const paras = p.lines.map((ln) => wrapPx(c, ln, tw - 60)); c.restore();
      const nl = paras.reduce((a, l) => a + l.length, 0), headH = 100 + nl * 44;
      if (pic) ui.fullArt(p.portrait, 330, top - 6, Math.min(560, 1000 - top), 1);
      ui.inkPanel(cx - tw / 2, top, tw, headH, 0.92);
      G.text(c, p.title, cx, top + 54, 62, INK);
      let ty = top + 112;
      paras.forEach((ls, i) => ls.forEach((l2) => { G.text(c, l2, cx, ty, 32, i > 0 ? 'rgba(22,17,13,0.7)' : 'rgba(22,17,13,0.92)', { serif: true, weight: 600 }); ty += 44; }));
      // 카드
      const cTop = top + headH + 26, cBot = btns.length ? 948 : 1000, n = cards.length;
      if (n) {
        const rows = n > 6 ? 2 : 1, per = Math.ceil(n / rows), gap = 26;
        const cw = Math.min(360, (1800 - (per - 1) * gap) / per), ch = Math.min(480, (cBot - cTop - (rows - 1) * 22) / rows);
        cards.forEach((oi, k) => {
          const row = (k / per) | 0, col = k % per, inRow = Math.min(per, n - row * per);
          const x = G.W / 2 - (inRow * cw + (inRow - 1) * gap) / 2 + col * (cw + gap), y = cTop + row * (ch + 22);
          this.choiceCard(c, p.options[oi], oi, x, y, cw, ch);
        });
      }
      // 아래 단추 (떠난다 · 길을 나선다)
      if (btns.length) {
        const bw = 420, bh = 64, gap = 30, x0 = G.W / 2 - (btns.length * bw + (btns.length - 1) * gap) / 2, by = n ? 960 : Math.min(980, cTop + 40);
        btns.forEach((oi, k) => {
          const o = p.options[oi], x = x0 + k * (bw + gap), sel = this.sel === oi;
          c.fillStyle = sel ? 'rgba(22,17,13,0.92)' : 'rgba(236,228,206,0.92)'; G.brushBarPath(c, x, by, bw, bh, 7 + k); c.fill();
          if (!sel) { c.strokeStyle = 'rgba(22,17,13,0.5)'; c.lineWidth = 2; c.strokeRect(x + 8, by + 6, bw - 16, bh - 12); }
          G.text(c, o.label, x + bw / 2, by + bh / 2 + 2, 38, sel ? PAPER : INK);
          ui.region(x, by, bw, bh, () => { if (this.sel === oi) this.pickPanel(oi); else { this.sel = oi; G.audio.play('move'); } });
        });
      }
      G.text(c, G.touchUI ? '카드를 누르고, 한 번 더 누르면 결정' : '←·→ 고르기 · Z 결정', G.W / 2, 1052, 24, 'rgba(22,17,13,0.7)', { serif: true, stroke: 'rgba(236,228,206,0.8)', strokeW: 5 });
    }
    choiceCard(c, o, i, x, y, cw, ch) {
      const ui = this.g.ui, sel = this.sel === i, dis = o.disabled, info = this.optInfo(o), small = ch < 380;
      c.save();
      if (sel) { c.translate(x + cw / 2, y + ch / 2 - 8); c.scale(1.05, 1.05); c.translate(-(x + cw / 2), -(y + ch / 2)); }
      c.fillStyle = 'rgba(20,15,10,0.25)'; c.fillRect(x + 8, y + 10, cw, ch); // 그림자
      c.fillStyle = 'rgba(245,238,218,0.98)'; c.fillRect(x, y, cw, ch);
      c.strokeStyle = INK; c.lineWidth = 4; c.strokeRect(x + 7, y + 7, cw - 14, ch - 14); c.lineWidth = 1.5; c.strokeRect(x + 15, y + 15, cw - 30, ch - 30);
      // 표식
      const ic = small ? 64 : 92, iy = y + 24 + ic / 2 + 6;
      c.fillStyle = 'rgba(22,17,13,0.07)'; c.beginPath(); c.arc(x + cw / 2, iy, ic * 0.66, 0, Math.PI * 2); c.fill();
      if (o.relic) this.relicIcon(c, o.relic, x + cw / 2, iy, ic); else G.seal(c, x + cw / 2, iy, ic * 0.8, info.icon, -0.06);
      // 이름
      const ts = cw < 280 ? 38 : 44; let ty = iy + ic * 0.66 + 28;
      c.save(); c.font = `${ts}px ${G.FONT_BRUSH}`; const tl = wrapPx(c, info.title, cw - 44).slice(0, 2); c.restore();
      tl.forEach((l) => { G.text(c, l, x + cw / 2, ty, ts, INK); ty += ts + 6; });
      c.fillStyle = 'rgba(163,36,26,0.7)'; c.fillRect(x + cw / 2 - 30, ty - 6, 60, 3); ty += 22;
      // 효과 (· 로 나눠 한 줄씩)
      const ns = G.touchUI ? 27 : 24, segs = (o.note || '').split(' · ').filter(Boolean), limit = y + ch - (info.cost || dis ? 74 : 26);
      c.save(); c.font = `700 ${ns}px ${G.FONT_SERIF}`;
      outer: for (const sg of segs) {
        const col = /살기|체력 -|은자 -|-\d|받는 피해 \+|지면|저주/.test(sg) ? RED : /협기/.test(sg) ? '#2b3a52' : 'rgba(22,17,13,0.86)';
        for (const l of wrapPx(c, sg, cw - 48)) { if (ty + ns / 2 > limit) break outer; G.text(c, l, x + cw / 2, ty, ns, col, { serif: true, weight: 700 }); ty += ns + 8; }
        ty += 4;
      }
      c.restore();
      // 값
      if (info.cost && !dis) {
        c.fillStyle = INK; G.brushBarPath(c, x + 30, y + ch - 66, cw - 60, 44, 3 + i); c.fill();
        if (info.cost.cur === '은자') G.drawSilver(c, x + cw / 2 - 52, y + ch - 44, 30);
        G.text(c, `${info.cost.n}${info.cost.cur === '은자' ? '냥' : ' 한'}`, x + cw / 2 + (info.cost.cur === '은자' ? 16 : 0), y + ch - 43, 30, PAPER);
      }
      if (dis) {
        c.fillStyle = 'rgba(236,228,206,0.62)'; c.fillRect(x, y, cw, ch);
        c.fillStyle = 'rgba(120,110,100,0.85)'; G.brushBarPath(c, x + 30, y + ch - 66, cw - 60, 44, 3 + i); c.fill();
        G.text(c, info.why, x + cw / 2, y + ch - 43, 24, PAPER, { serif: true, weight: 700 });
      }
      if (sel) { c.strokeStyle = RED; c.lineWidth = 8; c.strokeRect(x - 2, y - 2, cw + 4, ch + 4); }
      c.restore();
      ui.region(x, y, cw, ch, () => { if (this.sel === i) this.pickPanel(i); else { this.sel = i; G.audio.play('move'); } });
    }
    renderCards(c) {
      const ui = this.g.ui;
      this.bgImage(c, 'bg_map', 0.45);
      this.statusBar(c);
      G.text(c, this.cardTitle, G.W / 2, 220, 76, INK);
      const n = this.cardIds.length, cw = 380, ch = 560, gap = 60, x0 = G.W / 2 - (n * cw + (n - 1) * gap) / 2;
      const kind = this.cardKind || 'secret';
      this.cardIds.forEach((id, i) => {
        if (kind === 'relic') return this.relicCard(c, id, i, x0 + i * (cw + gap), 290, cw, ch);
        const s0 = SECRETS[id], s = kind === 'up' ? Object.assign({}, s0, { name: s0.name + '+', desc: s0.up.desc }) : s0;
        const x = x0 + i * (cw + gap), y = 290, sel = i === this.sel, im = G.img[CARD_IMG[s.type]];
        c.save();
        if (sel) { c.translate(x + cw / 2, y + ch / 2); c.scale(1.05, 1.05); c.translate(-(x + cw / 2), -(y + ch / 2)); }
        c.fillStyle = 'rgba(236,228,206,0.96)'; c.fillRect(x + 20, y + 20, cw - 40, ch - 40);
        if (im) c.drawImage(im, x, y, cw, ch);
        c.fillStyle = 'rgba(240,233,214,0.94)'; c.fillRect(x + 56, y + 70, cw - 112, ch - 140);
        G.drawScroll(c, x + 66, y + 84, cw - 132, 150, s.type, id, kind === 'up' ? '極' : s.name[0]);
        G.text(c, s.name, x + cw / 2, y + 278, s.name.length > 5 ? 44 : 54, INK);
        c.save(); c.font = `600 26px ${G.FONT_SERIF}`; const dl = wrapPx(c, s.desc, cw - 140); c.restore();
        dl.forEach((ln, j) => G.text(c, ln, x + cw / 2, y + 336 + j * 38, 26, 'rgba(22,17,13,0.85)', { serif: true, weight: 600 }));
        const tag = kind === 'up' ? '오의 · 한 단계 위로' : TYPE_NAME[s.type] + (s.type === 'stolen' ? ' · 적을 벨 때만' : ''), tc = s.type === 'stolen' ? RED : s.type === 'heritage' ? '#6b4e12' : '#2f3e4f';
        c.fillStyle = tc; G.brushBarPath(c, x + 70, y + ch - 118, cw - 140, 40, 5 + i); c.fill();
        G.text(c, tag, x + cw / 2, y + ch - 97, tag.length > 8 ? 20 : 24, PAPER, { serif: true, weight: 700 });
        if (sel) { c.strokeStyle = RED; c.lineWidth = 7; c.strokeRect(x + 8, y + 8, cw - 16, ch - 16); }
        c.restore();
        ui.region(x, y, cw, ch, () => { if (this.sel === i) this.pickCard(i); else { this.sel = i; G.audio.play('move'); } });
      });
      G.text(c, G.touchUI ? '카드를 두 번 눌러 고르기' : `←·→ 고르기 · Z ${kind === 'relic' ? '챙기기' : kind === 'up' ? '끌어올리기' : '익히기'} · X ${this.cardSkip}`, G.W / 2, 930, 30, 'rgba(22,17,13,0.7)', { serif: true });
      if (G.touchUI) { c.fillStyle = 'rgba(22,17,13,0.6)'; G.brushBarPath(c, G.W / 2 - 160, 960, 320, 60, 3); c.fill(); G.text(c, this.cardSkip, G.W / 2, 992, 30, PAPER); ui.region(G.W / 2 - 160, 960, 320, 60, () => this.pickCard(-1)); }
    }
    relicCard(c, id, i, x, y, cw, ch) {
      const R = RELICS[id], sel = i === this.sel, fr = G.img.ui_card_relic;
      c.save();
      if (sel) { c.translate(x + cw / 2, y + ch / 2); c.scale(1.05, 1.05); c.translate(-(x + cw / 2), -(y + ch / 2)); }
      const cx = x + cw / 2;
      if (fr) {
        // 테두리 그림: 위쪽 둥근 자리에 한자 낙관, 아래 매듭 사이에 꼬리표
        c.fillStyle = 'rgba(236,228,206,0.97)'; c.fillRect(x + cw * 0.11, y + ch * 0.1, cw * 0.78, ch * 0.81);
        c.drawImage(fr, x, y, cw, ch);
        c.fillStyle = 'rgba(236,228,206,1)'; c.beginPath(); c.arc(cx, y + ch * 0.126, cw * 0.085, 0, Math.PI * 2); c.fill();
        G.seal(c, cx, y + ch * 0.126, cw * 0.12, R.hanja, -0.05);
      } else {
        c.fillStyle = 'rgba(236,228,206,0.96)'; c.fillRect(x + 20, y + 20, cw - 40, ch - 40);
        c.strokeStyle = INK; c.lineWidth = 5; c.strokeRect(x + 26, y + 26, cw - 52, ch - 52); c.lineWidth = 2; c.strokeRect(x + 40, y + 40, cw - 80, ch - 80);
      }
      // 법보 그림 (없으면 커다란 낙관)
      const im = G.img['relic_' + id], top = fr ? 118 : 60, isz = fr ? 180 : 230;
      if (im) c.drawImage(im, cx - isz / 2, y + top, isz, isz);
      else { c.fillStyle = 'rgba(22,17,13,0.06)'; c.beginPath(); c.arc(cx, y + top + isz / 2, 90, 0, Math.PI * 2); c.fill(); G.seal(c, cx, y + top + isz / 2, 120, R.hanja, -0.05); }
      const ny = y + top + isz + 34;
      G.text(c, R.name, cx, ny, R.name.length > 5 ? 40 : 48, INK);
      c.save(); c.font = `600 24px ${G.FONT_SERIF}`; const dl = wrapPx(c, R.desc, cw - 110); c.restore();
      dl.slice(0, 3).forEach((ln, j) => G.text(c, ln, cx, ny + 46 + j * 32, 24, 'rgba(22,17,13,0.85)', { serif: true, weight: 600 }));
      const tag = R.cursed ? (fr ? '흉물' : '흉물 · 대가가 따른다') : '법보', tc = R.cursed ? RED : '#3a3128';
      const tw = R.cursed && !fr ? cw - 150 : 120, ty = fr ? y + ch * 0.905 - 38 : y + ch - 100;
      c.fillStyle = tc; G.brushBarPath(c, cx - tw / 2, ty, tw, 36, 5 + i); c.fill();
      G.text(c, tag, cx, ty + 19, 22, PAPER, { serif: true, weight: 700 });
      if (sel) { c.strokeStyle = RED; c.lineWidth = 7; c.strokeRect(x + 8, y + 8, cw - 16, ch - 16); }
      c.restore();
      this.g.ui.region(x, y, cw, ch, () => { if (this.sel === i) this.pickCard(i); else { this.sel = i; G.audio.play('move'); } });
    }
  };
})(window.G);
