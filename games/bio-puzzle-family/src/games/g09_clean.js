/* 09 생물 정화 대작전 — 오염의 종류를 보고 알맞은 정화 생물을 골라 배양한다
   · 정화 생물은 같은 오염으로 옆 칸까지 번식한다 → 오염이 모인 곳에 놓을수록 좋다
   · 분해되지 않는 쓰레기는 처리 카드(3×3), 중금속은 정화 식물이 흡수한 뒤 거두어들인다
   · 환경 4곳(해안·호수·토양·매립지)을 차례로 되살린다. 판 배치는 매번 다르지만 난이도는 같다 */
(function () {
  'use strict';
  const BPF = window.BPF, ui = BPF.ui, I = BPF.Input;
  const COLS = 9, ROWS = 5, CS = 86, BX = 119, BY = 142;
  const POL = {
    oil: { name: '기름', tool: 0, color: '#4a4058', why: '기름은 기름 분해 미생물이 먹어서 분해해요.' },
    algae: { name: '녹조', tool: 1, color: '#6fbf4a', why: '물속 영양분(질소·인)은 수생 식물·미세조류가 흡수해요.' },
    food: { name: '음식물 쓰레기', tool: 2, color: '#b5793c', why: '음식물 같은 유기물은 퇴비화 미생물이 분해해요.' },
    metal: { name: '중금속', tool: 3, color: '#8d97ad', why: '중금속은 분해되지 않아요. 정화 식물이 흡수하게 한 뒤 거두어 처리해요.' },
    trash: { name: '플라스틱', tool: 4, color: '#5aa9e6', why: '플라스틱·비닐은 생물이 분해하기 어려워 처리 카드로 수거해요.' }
  };
  const TOOLS = [
    { id: 'oil', name: '기름 분해 미생물', icon: 'dish_yellow', color: '#ffb648', eat: 0.9 },
    { id: 'algae', name: '수생 식물·미세조류', icon: 'dish_green', color: '#47c46b', eat: 0.9 },
    { id: 'food', name: '퇴비화 미생물', icon: 'dish_purple', color: '#b57bff', eat: 0.9 },
    { id: 'metal', name: '정화 식물', icon: 'sprout', color: '#7fc241', eat: 2.4 },
    { id: 'trash', name: '처리 카드', icon: 'recycle', color: '#3fa9f5', eat: 0 }
  ];
  const ENVS = [
    { id: 'coast', name: '기름이 유출된 해안', img: 'cl_env_coast', main: 'oil', sub: 'algae', tile: ['#bfe9f7', '#aee0f2'], clean: ['#8fe0ff', '#7fd6fa'], life: '🐟',
      tip: '기름 분해 미생물을 기름이 모인 곳에 놓으면 옆 칸 기름까지 번식하며 분해해요.' },
    { id: 'lake', name: '녹조가 생긴 호수', img: 'cl_env_lake', main: 'algae', sub: 'food', tile: ['#cfe8c8', '#c2dfba'], clean: ['#9fe6e0', '#8edbd6'], life: '🦆',
      tip: '녹조는 물에 영양분이 너무 많을 때 생겨요. 수생 식물·미세조류로 영양분을 흡수해요.' },
    { id: 'soil', name: '중금속으로 오염된 땅', img: 'cl_env_soil', main: 'metal', sub: 'oil', tile: ['#e6d3b1', '#dcc7a1'], clean: ['#cdeb9f', '#bfe18c'], life: '🌼',
      tip: '중금속은 분해되지 않아요. 정화 식물이 다 흡수하면(반짝임) 눌러서 거두어들여요.' },
    { id: 'fill', name: '쓰레기 매립지', img: 'cl_env_landfill', main: 'food', sub: 'metal', tile: ['#dccfc0', '#d1c2b0'], clean: ['#d6efae', '#c8e69a'], life: '🦋',
      tip: '음식물은 퇴비화 미생물이 분해하지만 비닐·플라스틱은 분해되지 않아요. 따로 수거해요.' }
  ];
  const HELP = [
    { name: '오염 살펴보기', tag: '무엇이 문제일까?', img: 'cl_env_coast', color: '#3fb6d6', desc: '칸마다 오염의 종류가 달라요. 기름·녹조·음식물 쓰레기·중금속·플라스틱을 구별해요.' },
    { name: '정화 생물 놓기', tag: '숫자 1~4 · 클릭', img: 'dish_green', color: '#47c46b', desc: '알맞은 생물을 고르고 오염 칸을 눌러요. 붙어 있는 같은 오염으로 번식하니, 많이 모인 곳에 놓아요!' },
    { name: '처리 카드', tag: '숫자 5 · 3×3 수거', img: 'recycle', color: '#3fa9f5', desc: '플라스틱은 생물이 분해하지 못해요. 처리 카드를 고르고 누르면 그 칸과 둘레 8칸의 플라스틱을 한 번에 수거해요.' },
    { name: '식물 거두기', tag: '반짝이면 클릭', img: 'sprout', color: '#7fc241', desc: '중금속은 없어지지 않고 식물에 모여요. 다 자라 반짝이는 정화 식물을 눌러 거두어야 땅이 깨끗해져요.' }
  ];
  const MAX_STOCK = 5, MAX_CARD = 3;
  const key = (x, y) => x + ',' + y;
  const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];

  BPF.defineGame('g09', {
    timeLimit: 120, bg: ['#d8fff0', '#b8e0ff'], bgKey: 'bg_farm',
    infoCard: { title: '정화 방법 알아보기', sub: '오염마다 알맞은 해결 방법이 달라요!', items: HELP },
    init(g) {
      g.order = ENVS.slice(0, 3); g.order = BPF.shuffle(g.order).concat([ENVS[3]]);
      g.goal = g.goalOf(4); // 도움 모드에서는 되살릴 곳이 줄어든다
      g.tool = 0; g.stock = MAX_STOCK; g.stockT = 0; g.cards = MAX_CARD; g.cardT = 0;
      g.zone = 0; g.cleared = 0; g.wrong = 0; g.maxChain = 0; g.total = 0; g.gone = 0; g.fx = [];
      g.cur = { x: 4, y: 2 }; g.hint = null; g.zoneT = 0;
      this.loadZone(g);
    },
    /* 오염 덩어리 만들기: 같은 종류가 모인 무리를 정해진 크기로 놓는다(운에 따른 난이도 차이를 줄임) */
    loadZone(g) {
      const e = g.env = g.order[g.zone], lv = g.zone;
      g.cell = []; for (let y = 0; y < ROWS; y++) { g.cell.push([]); for (let x = 0; x < COLS; x++) g.cell[y].push(null); }
      const free = (x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS && !g.cell[y][x];
      const blob = (k, n) => {
        let tries = 60, sx, sy; do { sx = BPF.randi(0, COLS - 1); sy = BPF.randi(0, ROWS - 1); } while (!free(sx, sy) && --tries);
        if (!free(sx, sy)) return 0;
        const got = [[sx, sy]]; g.cell[sy][sx] = { k };
        let guard = 80;
        while (got.length < n && guard--) { const [x, y] = BPF.pick(got), [dx, dy] = BPF.pick(N4); if (free(x + dx, y + dy)) { g.cell[y + dy][x + dx] = { k }; got.push([x + dx, y + dy]); } }
        return got.length;
      };
      const mainSizes = e.main === 'metal' ? [[2, 2], [2, 2], [3, 2], [3, 2]][lv] : [[5, 4], [5, 4, 3], [5, 5, 4], [6, 5, 4]][lv];
      mainSizes.forEach(n => blob(e.main, n));
      const subSizes = e.sub === 'metal' ? [[], [1], [2], [2]][lv] : [[2], [3, 2], [3, 3], [3, 3, 2]][lv];
      subSizes.forEach(n => blob(e.sub, n));
      // 플라스틱: 카드 한 장(3×3)으로 치울 수 있는 무리로만 놓는다
      const groups = [1, 1, 2, 2][lv];
      for (let i = 0; i < groups; i++) {
        let c = null, t = 80;
        while (t-- && !c) { const x = BPF.randi(1, COLS - 2), y = BPF.randi(1, ROWS - 2); let n = 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (free(x + a, y + b)) n++; if (n >= 3) c = [x, y]; }
        if (!c) continue;
        const sp = []; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (free(c[0] + a, c[1] + b)) sp.push([c[0] + a, c[1] + b]);
        BPF.shuffle(sp).slice(0, 2 + (lv > 1 ? 1 : 0)).forEach(([x, y]) => { g.cell[y][x] = { k: 'trash' }; });
      }
      g.zoneTotal = this.left(g); g.spreadT = 9; g.envPop = { t: 0 }; g.zoneT = 0; g.done = 0;
      g.msg = e.tip; g.stock = MAX_STOCK; g.cards = Math.max(g.cards, 2);
    },
    left(g) { let n = 0; for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (g.cell[y][x]) n++; return n; },
    acc(g) { return g.good / Math.max(1, g.good + g.wrong); },
    hud(g) { return `되살린 곳 ${g.cleared}/${g.goal} · 이번 구역 정화 ${Math.round((1 - this.left(g) / Math.max(1, g.zoneTotal)) * 100)}%`; },
    pos(x, y) { return { x: BX + (x + 0.5) * CS, y: BY + (y + 0.5) * CS }; },
    pickTool(g, i) { if (g.tool !== i) { g.tool = i; BPF.audio.sfx('move'); } g.hint = null; },
    use(g, x, y) {
      if (g.over || g.envPop || g.done) return;
      const c = g.cell[y][x], T = TOOLS[g.tool], p = this.pos(x, y);
      // 다 자란 정화 식물은 어떤 도구를 들고 있어도 눌러서 거둔다
      if (c && c.ripe) {
        g.cell[y][x] = null; g.gone++; g.success(80, p.x, p.y); ui.floatText(p.x, p.y - 34, '수확! 안전하게 처리', '#d6ff9a', 20);
        ui.bubbles(p.x, p.y, '#d9ffb0', 6); g.msg = '중금속을 흡수한 식물을 거두었어요. 이런 식물은 따로 모아 안전하게 처리해요.'; this.check(g); return;
      }
      if (g.tool === 4) return this.useCard(g, x, y);
      if (!c) { g.msg = '이 칸은 깨끗해요. 오염된 칸을 눌러요.'; BPF.audio.sfx('move'); return; }
      if (c.eat != null) { g.msg = '이미 정화하고 있어요!'; BPF.audio.sfx('move'); return; }
      if (g.stock < 1) { g.msg = '배양한 생물을 다 썼어요. 잠깐 기다리면 다시 자라요!'; BPF.audio.sfx('warn'); g.shakeStock = 0.4; return; }
      g.stock--; g.actions++; g.avatar.setState('acting');
      const P = POL[c.k];
      if (P.tool !== g.tool) {
        g.wrong++; g.mistake(p.x, p.y - 20, '효과 없음!');
        g.msg = `✖ ${P.name}에는 「${TOOLS[P.tool].name}」! ${P.why}`; g.hint = { tool: P.tool, t: 2.2 };
        c.no = 0.5; g.note(`${P.name} 오염은 무엇으로 정화할까?`, TOOLS[P.tool].name, P.why);
        return;
      }
      g.good++; g.msg = '◎ ' + P.why;
      this.start(g, x, y, 0, { n: 0 });
    },
    start(g, x, y, gen, chain) {
      const c = g.cell[y][x], p = this.pos(x, y);
      c.eat = 0; c.gen = gen; c.chain = chain; chain.n++;
      BPF.audio.sfx(gen ? 'grow' : 'splash', { n: gen }); ui.bubbles(p.x, p.y, TOOLS[POL[c.k].tool].color, 5);
    },
    useCard(g, x, y) {
      if (g.cards < 1) { g.msg = '처리 카드를 다 썼어요. 카드가 다시 채워질 때까지 다른 오염을 정화해요.'; BPF.audio.sfx('warn'); g.shakeStock = 0.4; return; }
      const hit = [];
      for (let b = y - 1; b <= y + 1; b++) for (let a = x - 1; a <= x + 1; a++) if (g.cell[b] && g.cell[b][a] && g.cell[b][a].k === 'trash') hit.push([a, b]);
      const p = this.pos(x, y);
      if (!hit.length) {
        const c = g.cell[y][x];
        if (c) { g.wrong++; g.actions++; g.mistake(p.x, p.y - 20, '플라스틱만 수거해요'); g.msg = `✖ ${POL[c.k].name}에는 「${TOOLS[POL[c.k].tool].name}」! ${POL[c.k].why}`; g.hint = { tool: POL[c.k].tool, t: 2.2 }; c.no = 0.5; }
        else { g.msg = '처리 카드는 플라스틱이 있는 곳에 써요.'; BPF.audio.sfx('move'); }
        return;
      }
      g.cards--; g.actions++; g.good++; g.avatar.setState('acting');
      hit.forEach(([a, b]) => { g.cell[b][a] = null; g.gone++; const q = this.pos(a, b); g.fx.push({ x: q.x, y: q.y, t: 0, icon: 'trash' }); ui.burst(q.x, q.y, '#9ad8ff', 8); });
      BPF.audio.sfx('dash'); g.flash = 0.12;
      g.success(60 * hit.length + (hit.length >= 3 ? 60 : 0), p.x, p.y); if (hit.length >= 2) ui.floatText(p.x, p.y - 40, `${hit.length}개 한 번에 수거!`, '#bfe9ff', 22);
      g.msg = '◎ 플라스틱은 생물이 분해하기 어려워서 사람이 직접 수거해야 해요.';
      this.check(g);
    },
    check(g) {
      if (g.over || g.done || this.left(g) > 0) return;
      g.done = 0.01; g.cleared++; BPF.audio.sfx('unlock'); ui.confetti(36, 120, 890);
      g.addPoints(300, 506, 330); g.msg = `${g.env.name}이(가) 되살아났어요!`;
    },
    nextZone(g) {
      if (g.cleared >= g.goal) { g.finish(true, { achieve: 1, accuracy: this.acc(g), bonus: 0.7 * Math.min(1, g.timeLeft / 75) + 0.3 * Math.min(1, g.maxChain / 5) }); return; }
      g.zone++;
      this.loadZone(g);
    },
    update(g, dt) {
      for (let i = g.fx.length - 1; i >= 0; i--) { g.fx[i].t += dt; if (g.fx[i].t > 0.5) g.fx.splice(i, 1); }
      if (g.hint) { g.hint.t -= dt; if (g.hint.t <= 0) g.hint = null; }
      g.shakeStock = Math.max(0, (g.shakeStock || 0) - dt);
      if (g.envPop) { // 환경 카드가 크게 나와 있는 동안은 시간이 흐르지 않는다
        g.envPop.t += dt; g.timeLeft += g.mode === 'real' ? dt : 0; g.time -= dt;
        if (g.envPop.t > 0.5 && (g.envPop.t > 6 || I.clicked || I.any('Space', 'Enter'))) { if (I.clicked) I.consume(); I.pressed = {}; g.envPop = null; BPF.audio.sfx('go'); }
        return;
      }
      if (g.done) { g.done += dt; g.timeLeft += g.mode === 'real' ? dt : 0; if (g.done > 1.8) { g.done = 0; this.nextZone(g); } return; }
      // 배양액·카드 다시 채우기
      if (g.stock < MAX_STOCK) { g.stockT += dt; if (g.stockT >= 1.5) { g.stockT = 0; g.stock++; } } else g.stockT = 0;
      if (g.cards < MAX_CARD) { g.cardT += dt; if (g.cardT >= 7) { g.cardT = 0; g.cards++; } } else g.cardT = 0;
      // 정화 진행 + 번식
      const born = [], gone = [];
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
        const c = g.cell[y][x]; if (!c) continue;
        if (c.no) c.no = Math.max(0, c.no - dt);
        if (c.eat == null || c.ripe) continue;
        const need = TOOLS[POL[c.k].tool].eat; c.eat += dt / need;
        if (c.eat >= 0.55 && !c.spread) { c.spread = 1; N4.forEach(([dx, dy]) => { const q = g.cell[y + dy] && g.cell[y + dy][x + dx]; if (q && q.k === c.k && q.eat == null && !q.mark) { q.mark = 1; born.push([x + dx, y + dy, c.gen + 1, c.chain]); } }); }
        if (c.eat >= 1) { if (c.k === 'metal') { c.ripe = true; c.eat = 1; const p = this.pos(x, y); ui.ring(p.x, p.y, '#e8ff9a', 44); BPF.audio.sfx('pop'); } else gone.push([x, y, c]); }
      }
      born.forEach(([x, y, gen, ch]) => { const c = g.cell[y][x]; if (c) { delete c.mark; this.start(g, x, y, gen, ch); } });
      gone.forEach(([x, y, c]) => {
        g.cell[y][x] = null; g.gone++; const p = this.pos(x, y); c.chain.done = (c.chain.done || 0) + 1; g.maxChain = Math.max(g.maxChain, c.chain.done);
        g.combo = c.chain.done; g.maxCombo = Math.max(g.maxCombo, g.combo);
        g.addPoints(40 + 15 * (c.chain.done - 1), p.x, p.y, '#eaffd0'); ui.burst(p.x, p.y, '#b9ff9a', 6);
        if (c.chain.done === 4) { ui.floatText(p.x, p.y - 34, '번식 성공! 넓게 정화', '#ffe27a', 24); g.avatar.setState('combo', { combo: 4 }); }
      });
      if (gone.length) this.check(g);
      // 그냥 두면 오염이 번진다 (분해되는 오염만)
      if (!g.done) {
        g.spreadT -= dt;
        if (g.spreadT <= 0) {
          g.spreadT = 7;
          const cand = [];
          for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) { const c = g.cell[y][x]; if (c && c.eat == null && c.k !== 'trash' && c.k !== 'metal') N4.forEach(([dx, dy]) => { if (g.cell[y + dy] && g.cell[y + dy][x + dx] === null) cand.push([x + dx, y + dy, c.k]); }); }
          if (cand.length && g.mode === 'real') { const [x, y, k] = BPF.pick(cand); g.cell[y][x] = { k, pop: 0.4 }; const p = this.pos(x, y); ui.floatText(p.x, p.y, '번졌어요!', '#ffb3b3', 18); BPF.audio.sfx('bubble'); }
        }
      }
      // 키보드: 숫자로 도구, 방향키로 칸, Space로 놓기
      for (let k = 0; k < 5; k++) if (I.key('Digit' + (k + 1)) || I.key('Numpad' + (k + 1))) this.pickTool(g, k);
      const mv = (dx, dy) => { g.cur.x = BPF.clamp(g.cur.x + dx, 0, COLS - 1); g.cur.y = BPF.clamp(g.cur.y + dy, 0, ROWS - 1); BPF.audio.sfx('move'); };
      if (I.any('ArrowLeft', 'KeyA')) mv(-1, 0); if (I.any('ArrowRight', 'KeyD')) mv(1, 0);
      if (I.any('ArrowUp', 'KeyW')) mv(0, -1); if (I.any('ArrowDown', 'KeyS')) mv(0, 1);
      if (I.key('Space')) this.use(g, g.cur.x, g.cur.y);
    },
    onTimeUp(g) { g.finish(false, { achieve: (g.cleared + (1 - this.left(g) / Math.max(1, g.zoneTotal))) / g.goal * 0.95, accuracy: this.acc(g) }, '시간 종료!'); },
    demoSetup(g) {
      g.order = ENVS.slice(); g.zone = 0; g.env = ENVS[0]; g.envPop = null;
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) g.cell[y][x] = null;
      [[1, 1], [2, 1], [3, 1], [2, 2], [2, 0]].forEach(([x, y]) => g.cell[y][x] = { k: 'oil' });
      [[6, 0], [7, 1], [7, 0]].forEach(([x, y]) => g.cell[y][x] = { k: 'trash' });
      g.cell[3][5] = { k: 'metal' }; g.cell[4][1] = { k: 'algae' };
      g.zoneTotal = this.left(g); g.spreadT = 999;
    },
    demo(g) {
      const P = (x, y) => this.pos(x, y), tb = i => ({ x: 24 + i * 194 + 92, y: 662 });
      return [
        { x: P(2, 1).x, y: P(2, 1).y, say: '검은 얼룩은 기름 오염이에요.', wait: 1.1 },
        { x: tb(0).x, y: tb(0).y, say: '기름에는 「기름 분해 미생물」!', act: () => this.pickTool(g, 0), wait: 0.6 },
        { x: P(2, 1).x, y: P(2, 1).y, say: '한가운데에 놓으면 옆 칸으로 번식하며 분해해요.', act: () => this.use(g, 2, 1), wait: 2.4 },
        { x: tb(4).x, y: tb(4).y, say: '플라스틱은 생물이 분해하지 못해요 → 「처리 카드」', act: () => this.pickTool(g, 4), wait: 0.7 },
        { x: P(6, 1).x, y: P(6, 1).y, say: '둘레 3×3 칸의 플라스틱을 한 번에 수거!', act: () => this.use(g, 6, 1), wait: 1.4 },
        { x: tb(3).x, y: tb(3).y, say: '중금속에는 「정화 식물」을 심어요.', act: () => this.pickTool(g, 3), wait: 0.4 },
        { x: P(5, 3).x, y: P(5, 3).y, act: () => this.use(g, 5, 3), wait: 2.7 },
        { x: P(5, 3).x, y: P(5, 3).y, say: '다 흡수해서 반짝이면 눌러서 거두어들여요!', act: () => this.use(g, 5, 3), wait: 1.6 }
      ];
    },

    /* ───── 그리기 ───── */
    drawPol(ctx, c, x, y, t) {
      // 오염은 한눈에 구별되게 단순한 모양 + 뚜렷한 색으로 그린다
      const s = CS * 0.6, k = c.k, wob = Math.sin(BPF.time * 2 + x * 0.05) * 1.5;
      let sc = c.eat != null && k !== 'metal' ? 1 - c.eat * 0.75 : 1; if (c.pop) { c.pop = Math.max(0, c.pop - BPF.dt); sc *= 1 - c.pop; }
      const dx = c.no ? Math.sin(c.no * 50) * 5 : 0;
      ctx.save(); ctx.translate(x + dx, y); ctx.scale(sc, sc); ctx.lineWidth = 3; ctx.strokeStyle = '#3a2a6b'; ctx.lineJoin = 'round';
      if (k === 'oil') {
        ctx.fillStyle = '#3d3350'; ctx.beginPath(); ctx.moveTo(-s * 0.72, 6); ctx.bezierCurveTo(-s * 0.8, -s * 0.55 - wob, -s * 0.1, -s * 0.72, s * 0.22, -s * 0.5); ctx.bezierCurveTo(s * 0.9, -s * 0.45, s * 0.85 + wob, s * 0.35, s * 0.4, s * 0.52); ctx.bezierCurveTo(0, s * 0.8, -s * 0.66, s * 0.62, -s * 0.72, 6); ctx.fill(); ctx.stroke();
        ctx.lineWidth = 4; [['#ff8fd0', 0.42], ['#ffd84d', 0.3], ['#7be0ff', 0.18]].forEach(([col, r]) => { ctx.strokeStyle = col; ctx.beginPath(); ctx.arc(-s * 0.1, -s * 0.02, s * r, Math.PI * 1.05, Math.PI * 1.65); ctx.stroke(); });
      } else if (k === 'algae') {
        ctx.fillStyle = '#5fae3a'; ctx.beginPath(); for (let i = 0; i <= 18; i++) { const a = i / 18 * Math.PI * 2, r = s * (0.62 + 0.09 * Math.sin(a * 6 + BPF.time)); ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r * 0.92); } ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#9be36a'; [[-0.25, -0.2, 0.17], [0.22, -0.12, 0.13], [0, 0.22, 0.18], [-0.32, 0.2, 0.08], [0.34, 0.26, 0.09]].forEach(([a, b, r]) => { ctx.beginPath(); ctx.arc(a * s, b * s, r * s, 0, 7); ctx.fill(); });
      } else if (k === 'food') {
        // 먹다 남은 사과 + 바나나 껍질
        ctx.fillStyle = '#ffd84d'; ctx.beginPath(); ctx.moveTo(-s * 0.68, s * 0.34); ctx.quadraticCurveTo(-s * 0.1, s * 0.92, s * 0.66, s * 0.2); ctx.quadraticCurveTo(s * 0.1, s * 0.44, -s * 0.68, s * 0.34); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fff1c9'; ctx.beginPath(); ctx.moveTo(-s * 0.2, -s * 0.5); ctx.quadraticCurveTo(-s * 0.02, -s * 0.12, -s * 0.24, s * 0.24); ctx.lineTo(s * 0.24, s * 0.24); ctx.quadraticCurveTo(s * 0.04, -s * 0.12, s * 0.22, -s * 0.5); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#e85a4f'; ctx.beginPath(); ctx.ellipse(0, -s * 0.5, s * 0.32, s * 0.13, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.ellipse(0, s * 0.24, s * 0.32, s * 0.12, 0, 0, 7); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, -s * 0.6); ctx.lineTo(s * 0.08, -s * 0.8); ctx.stroke();
      } else if (k === 'metal') {
        ctx.fillStyle = '#9aa5bd'; ctx.beginPath(); ctx.moveTo(-s * 0.66, s * 0.42); ctx.lineTo(-s * 0.4, -s * 0.34); ctx.lineTo(s * 0.4, -s * 0.34); ctx.lineTo(s * 0.66, s * 0.42); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#c9d3e6'; ctx.beginPath(); ctx.moveTo(-s * 0.4, -s * 0.34); ctx.lineTo(-s * 0.24, -s * 0.56); ctx.lineTo(s * 0.54, -s * 0.56); ctx.lineTo(s * 0.4, -s * 0.34); ctx.closePath(); ctx.fill(); ctx.stroke();
        ui.text(ctx, '중금속', 0, s * 0.1, { size: 15, color: '#fff', outline: '#4a5570', ow: 3 });
      } else {
        ctx.save(); ctx.rotate(-0.35);
        ctx.fillStyle = '#bfe6ff'; ui.path(ctx, -s * 0.26, -s * 0.3, s * 0.52, s * 0.98, 9); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#e6f6ff'; ctx.fillRect(-s * 0.13, -s * 0.52, s * 0.26, s * 0.24); ctx.strokeRect(-s * 0.13, -s * 0.52, s * 0.26, s * 0.24);
        ctx.fillStyle = '#3f8cff'; ctx.fillRect(-s * 0.17, -s * 0.68, s * 0.34, s * 0.18); ctx.strokeRect(-s * 0.17, -s * 0.68, s * 0.34, s * 0.18);
        ctx.fillStyle = '#ff7a9a'; ctx.fillRect(-s * 0.25, s * 0.02, s * 0.5, s * 0.26); ctx.restore();
        ctx.fillStyle = '#fff'; ctx.globalAlpha *= 0.95; ctx.beginPath(); ctx.moveTo(s * 0.12, s * 0.62); ctx.lineTo(s * 0.2, s * 0.12); ctx.lineTo(s * 0.3, s * 0.24); ctx.lineTo(s * 0.52, s * 0.24); ctx.lineTo(s * 0.62, s * 0.12); ctx.lineTo(s * 0.72, s * 0.62); ctx.closePath(); ctx.fill(); ctx.stroke();
      }
      ctx.restore();
      if (c.eat != null) {
        const T = TOOLS[POL[k].tool], isz = CS * 0.56, b = Math.sin(BPF.time * 9 + x) * 3;
        if (k === 'metal') {
          const h = 0.45 + 0.55 * c.eat, gl = c.ripe ? 0.5 + 0.5 * Math.sin(BPF.time * 7) : 0;
          if (c.ripe) { ctx.save(); ctx.globalAlpha = 0.35 + gl * 0.4; ctx.fillStyle = '#f3ff8a'; ctx.beginPath(); ctx.arc(x, y, CS * 0.47, 0, 7); ctx.fill(); ctx.restore(); }
          BPF.drawImg(ctx, 'sprout', x - CS * 0.42 * h, y + CS * 0.3 - CS * 0.84 * h, CS * 0.84 * h, CS * 0.84 * h, { noFallback: true });
          if (c.ripe) { ui.star(ctx, x + 24, y - 26, 8 + gl * 4, '#fff6a0'); ui.text(ctx, '거두기!', x, y + 30, { size: 17, color: '#fff', outline: '#3d7a1e', ow: 4 }); }
        } else BPF.drawImg(ctx, T.icon, x - isz / 2, y - isz / 2 + b, isz, isz, { noFallback: true });
        if (!c.ripe) { ctx.save(); ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(255,255,255,.65)'; ctx.beginPath(); ctx.arc(x, y, CS * 0.42, 0, 7); ctx.stroke(); ctx.strokeStyle = T.color; ctx.beginPath(); ctx.arc(x, y, CS * 0.42, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, c.eat)); ctx.stroke(); ctx.restore(); }
      }
    },
    draw(g, ctx) {
      const e = g.env, prog = 1 - this.left(g) / Math.max(1, g.zoneTotal);
      // 구역 진행 표시
      ui.round(ctx, 12, 76, 988, 52, 16, 'rgba(255,250,240,.95)', '#3a2a6b', 3);
      g.order.slice(0, g.goal).forEach((z, i) => {
        const x = 22 + i * 62, on = i === g.zone, ok = i < g.zone || (i === g.zone && g.done);
        ui.round(ctx, x, 82, 56, 40, 10, ok ? '#c9f5b4' : on ? '#fff3a8' : '#e4deef', on ? '#ff9a00' : '#3a2a6b', on ? 4 : 2);
        BPF.drawImg(ctx, z.img, x + 8, 84, 40, 36, { noFallback: true, alpha: on || ok ? 1 : 0.4 });
        if (ok) ui.text(ctx, '✔', x + 46, 92, { size: 18, color: '#2e8a3a', outline: '#fff' });
      });
      ui.text(ctx, e.name, 290, 103, { size: 23, align: 'left', color: '#2f6a4a' });
      ui.gauge(ctx, 600, 88, 390, 28, prog, 1, '#47c46b', `정화 ${Math.round(prog * 100)}%`);
      // 판
      BPF.boardFrame(ctx, BX, BY, COLS * CS, ROWS * CS, '#5d8f7a');
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
        const c = g.cell[y][x], a = (x + y) % 2, px = BX + x * CS, py = BY + y * CS;
        ctx.fillStyle = c ? e.tile[a] : e.clean[a]; ctx.fillRect(px, py, CS + 0.5, CS + 0.5);
        if (!c && ((x * 7 + y * 13 + g.zone * 5) % 9 === 0) && prog > 0.25) ui.text(ctx, e.life, px + CS / 2, py + CS / 2 + Math.sin(BPF.time * 2 + x) * 5, { size: 26, alpha: Math.min(0.9, prog) });
      }
      // 같은 오염끼리 이어진 곳은 바탕색으로 묶어 보여 준다
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
        const c = g.cell[y][x]; if (!c) continue;
        ctx.save(); ctx.globalAlpha = 0.34; ctx.fillStyle = POL[c.k].color; const px = BX + x * CS, py = BY + y * CS;
        const same = (dx, dy) => { const q = g.cell[y + dy] && g.cell[y + dy][x + dx]; return q && q.k === c.k; };
        const l = same(-1, 0) ? 0 : 7, r = same(1, 0) ? 0 : 7, t = same(0, -1) ? 0 : 7, b = same(0, 1) ? 0 : 7;
        ctx.fillRect(px + l, py + t, CS - l - r, CS - t - b); ctx.restore();
      }
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (g.cell[y][x]) { const p = this.pos(x, y); this.drawPol(ctx, g.cell[y][x], p.x, p.y); }
      g.fx.forEach(f => { const k = BPF.ease(f.t / 0.5); ctx.save(); ctx.globalAlpha = 1 - k; BPF.drawImg(ctx, 'recycle', f.x - 26, f.y - 26 - k * 50, 52, 52, { noFallback: true }); ctx.restore(); });
      // 입력·미리보기
      const board = { x: BX, y: BY, w: COLS * CS, h: ROWS * CS }, busy = g.envPop || g.done;
      const useKey = I.lastDevice === 'key';
      let hc = null;
      if (!busy && !useKey && BPF.inRect(I.mx, I.my, board)) hc = { x: Math.min(COLS - 1, Math.floor((I.mx - BX) / CS)), y: Math.min(ROWS - 1, Math.floor((I.my - BY) / CS)) };
      if (!busy && useKey) hc = g.cur;
      if (hc) {
        const px = BX + hc.x * CS, py = BY + hc.y * CS, T = TOOLS[g.tool];
        if (g.tool === 4) { const x0 = Math.max(0, hc.x - 1), y0 = Math.max(0, hc.y - 1), x1 = Math.min(COLS, hc.x + 2), y1 = Math.min(ROWS, hc.y + 2); ui.round(ctx, BX + x0 * CS + 2, BY + y0 * CS + 2, (x1 - x0) * CS - 4, (y1 - y0) * CS - 4, 14, 'rgba(120,200,255,.25)', '#3fa9f5', 5); }
        else ui.round(ctx, px + 2, py + 2, CS - 4, CS - 4, 12, 'rgba(255,255,255,.22)', T.color, 5);
        if (!useKey) { BPF.canvas.style.cursor = 'pointer'; BPF.drawImg(ctx, T.icon, I.mx + 8, I.my + 6, 34, 34, { noFallback: true, alpha: 0.85 }); }
      }
      if (!busy && ui.hit(board)) { const x = Math.min(COLS - 1, Math.floor((I.cx - BX) / CS)), y = Math.min(ROWS - 1, Math.floor((I.cy - BY) / CS)); I.consume(); g.cur = { x, y }; this.use(g, x, y); }
      // 안내 한 줄
      ui.round(ctx, 12, 584, 988, 38, 14, 'rgba(255,250,240,.96)', '#c9b8ff', 2);
      const bad = (g.msg || '')[0] === '✖';
      ui.text(ctx, g.msg || '', 506, 604, { size: 18, color: bad ? '#b03040' : (g.msg || '')[0] === '◎' ? '#2e6a2a' : '#3a2a6b', maxW: 960 });
      // 도구 5개
      TOOLS.forEach((T, i) => {
        const x = 24 + i * 194, y = 632, w = 184, h = 76, on = g.tool === i, hint = g.hint && g.hint.tool === i, isCard = i === 4;
        const n = isCard ? g.cards : g.stock, sh = g.shakeStock > 0 && on ? Math.sin(g.shakeStock * 50) * 5 : 0;
        const r = { x, y, w, h };
        ui.round(ctx, x + sh, y + 5, w, h, 16, ui.darken(T.color, 0.4), '#3a2a6b', 3);
        ui.round(ctx, x + sh, y - (on ? 6 : 0), w, h, 16, on ? '#fff8d6' : ui.lighten(T.color, 0.72), on ? '#ff7a00' : '#3a2a6b', on ? 5 : 3);
        if (hint) ui.round(ctx, x + sh - 5, y - 5 - (on ? 6 : 0), w + 10, h + 10, 20, null, `rgba(255,90,140,${0.5 + 0.5 * Math.sin(BPF.time * 12)})`, 6);
        const oy = y - (on ? 6 : 0);
        ui.round(ctx, x + sh + 6, oy + 6, 24, 22, 7, '#3a2a6b'); ui.text(ctx, String(i + 1), x + sh + 18, oy + 18, { size: 15, color: '#fff' });
        BPF.drawImg(ctx, T.icon, x + sh + 12, oy + 14, 54, 54, { noFallback: true });
        ui.fitWrap(ctx, T.name, x + sh + 122, oy + 8, 108, 38, { size: 16, lh: 18, align: 'center', display: true, valign: 'middle', color: '#3a2a6b' });
        const max = isCard ? MAX_CARD : MAX_STOCK;
        for (let k = 0; k < max; k++) { ctx.beginPath(); ctx.arc(x + sh + 122 - (max - 1) * 9 + k * 18, oy + 58, 6.5, 0, 7); ctx.fillStyle = k < n ? T.color : '#e0d8ea'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#3a2a6b'; ctx.stroke(); }
        if (ui.hit(r)) { I.consume(); this.pickTool(g, i); }
        if (ui.hover(r) && !ui.modal) BPF.canvas.style.cursor = 'pointer';
      });
      if (g.done) {
        const k = BPF.back(Math.min(1, g.done * 3)); ctx.save(); ctx.translate(506, 340); ctx.scale(k, k);
        ui.text(ctx, '되살리기 성공!', 0, 0, { size: 60, color: '#fff6c0', outline: '#2f9e6a', ow: 13 }); ctx.restore();
      }
      if (g.envPop) this.drawEnvPop(g, ctx);
    },
    drawEnvPop(g, ctx) {
      const e = g.env, k = Math.min(1, g.envPop.t * 3), sc = BPF.back(k);
      ctx.save(); ctx.fillStyle = `rgba(20,40,60,${0.6 * k})`; ctx.fillRect(0, 70, 1012, 650);
      ctx.translate(506, 392); ctx.scale(sc, sc);
      ui.round(ctx, -350, -226, 700, 470, 30, 'rgba(10,20,40,.35)');
      ui.round(ctx, -350, -236, 700, 470, 30, '#fffaf0', '#3a2a6b', 6);
      ui.pill(ctx, 0, -236, `환경 카드 ${g.zone + 1} / ${g.goal}`, '#2f9e6a', { size: 26, h: 52 });
      ui.round(ctx, -320, -180, 250, 230, 20, ui.lighten('#2f9e6a', 0.8), '#3a2a6b', 3);
      BPF.drawImg(ctx, e.img, -312, -172, 234, 214, { noFallback: true });
      ui.text(ctx, e.name, 130, -156, { size: 32, color: '#2f6a4a', maxW: 370 });
      const kinds = []; g.cell.forEach(row => row.forEach(c => { if (c && !kinds.includes(c.k)) kinds.push(c.k); })); kinds.sort((a, b) => (b === e.main) - (a === e.main));
      kinds.forEach((q, i) => {
        const P = POL[q], T = TOOLS[P.tool], y = -124 + i * 62;
        ui.round(ctx, -56, y, 384, 56, 14, ui.lighten(P.color, 0.7), '#3a2a6b', 2);
        ctx.save(); ctx.translate(-26, y + 28); ctx.scale(0.56, 0.56); this.drawPol(ctx, { k: q }, 0, 0); ctx.restore();
        ui.text(ctx, P.name, 52, y + 29, { size: 18, maxW: 110 }); ui.text(ctx, '→', 126, y + 29, { size: 22, color: '#ff7a00' });
        BPF.drawImg(ctx, T.icon, 142, y + 7, 42, 42, { noFallback: true }); ui.text(ctx, T.name, 256, y + 29, { size: 17, color: '#2e6a2a', maxW: 134 });
      });
      ui.fitWrap(ctx, e.tip, 0, 84, 620, 66, { size: 20, lh: 30, align: 'center', weight: 'bold', color: '#3a2a6b', valign: 'middle' });
      ui.pill(ctx, 0, 190, '화면을 누르면 시작!', '#ff5fa0', { size: 22, h: 50, min: 260 });
      ctx.restore();
    }
  });
})();
