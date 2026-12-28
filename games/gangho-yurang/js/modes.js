'use strict';
// =====================================================================
//  강호유랑 — modes: 연습 · 콤보 과제 · 문파 이야기 · 대치 화면 · 승리 대사
//  main.js 의 G.Game 에 메서드로 붙는다 (main.js 가 마지막에 합친다)
// =====================================================================
(function (G) {
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // ------------------------------------------------------------- 승리 대사
  // 상대 문파별 대사가 있으면 그것을, 없으면 기본 대사 중 하나
  G.WIN_QUOTES = {
    hwasan: { any: ['매화는 지고 나서야 향이 남는 법이오.', '내 검은 빠르오. 생각보다 더.', '스물네 수 매화검, 아직 반도 안 보였소.'],
      binggung: '눈 속에 핀 매화가 제일 붉다 하지 않소.', jegal: '부채 바람에 꽃잎이 흩날려도, 꽃은 꽃이오.', emei: '달빛보다 꽃이 먼저 지는 줄 알았는데, 오늘은 아니었소.', jongnam: '종남의 구름도 매화 향은 가리지 못하는구려.', peng: '무거운 칼은 느린 법이오, 팽가 형.', shaolin: '대사의 손이 닿기 전에 꽃이 먼저 피었소.', tang: '독보다 빠른 것이 검이오.', hwasan: '같은 매화라도 피는 때가 다르지.' },
    jongnam: { any: ['검은 구름처럼, 마음은 물처럼.', '그대의 수는 이미 다 읽었소.', '서두른 자가 먼저 무너지는 법.'],
      binggung: '얼음은 단단하나, 산은 움직이지 않소.', jegal: '수를 읽는 것은 그대만이 아니오. 다만 내 검이 빨랐소.', emei: '아미의 달빛, 구름 뒤에서도 밝았소.', hwasan: '꽃은 화려하나 바람 한 번에 흩어지오.', peng: '힘만으로는 구름을 벨 수 없소.', shaolin: '부처님 앞에서 검을 뽑아 송구하오.', tang: '숨긴 칼날도 보이면 그만이오.', jongnam: '사형제끼리 겨루니 마음이 무겁구려.' },
    peng: { any: ['하하! 한 칼이면 충분하지!', '팽가의 도는 망설이지 않는다!', '배고프다. 고기나 먹으러 가세!'],
      binggung: '으으, 춥다 추워! 한 그릇 뜨끈하게 먹고 다시 붙자!', jegal: '부채 따위! 바람 한 번 시원하구나! 하하!', emei: '아가씨, 칼이 너무 가늘어! 밥 좀 더 먹어!', hwasan: '꽃잎이 아무리 날려도 바위는 안 움직인다!', jongnam: '구름 따위, 칼바람에 걷힌다!', shaolin: '스님, 그 주먹 제법 아프구려!', tang: '독침 따위 내 살가죽은 못 뚫어!', peng: '집안 싸움은 늘 시끄럽지! 하하!' },
    shaolin: { any: ['아미타불. 이만 거두시오.', '이긴 것도 진 것도 없소.', '분노를 내려놓으면 길이 보이오.'],
      binggung: '차가운 것은 손이지 마음이 아니었소, 시주.', jegal: '시주의 계산 속에는 자비가 빠져 있었소.', emei: '같은 부처님 제자끼리 손속을 두었소.', hwasan: '꽃이 지는 것도 수행이오.', jongnam: '그대의 고요함, 배울 것이 있었소.', peng: '그 힘을 사람 살리는 데 쓰시오.', tang: '독은 결국 자신을 먼저 해치오.', shaolin: '같은 절밥을 먹은 처지에 무례했소.' },
    tang: { any: ['독은 이미 퍼졌어요.', '당가의 손은 보이지 않는 법이죠.', '다음엔 숨도 조심해서 쉬세요.'],
      binggung: '독도 얼던데요? 다음엔 안 어는 걸로 준비할게요.', jegal: '진법 위에 독을 뿌리면 어떻게 될까요?', emei: '불진으로 독은 못 털어요, 언니.', hwasan: '꽃향기에 독을 조금 섞어 봤어요.', jongnam: '구름 속에도 비도는 날아들죠.', peng: '큰 칼은 큰 과녁이에요.', shaolin: '스님도 독에는 장사가 없군요.', tang: '집안 어른들께 이르지는 마세요.' },
  };
  G.WIN_QUOTES.emei = { any: ['달은 기울어도 다시 차오르는 법.', '검을 거둘 때를 아는 것이 아미의 법도입니다.', '불광이 그대를 비추기를.'],
    hwasan: '꽃잎은 아름다우나, 달빛은 베이지 않습니다.', jongnam: '구름이 걷히면 달이 보이지요.', peng: '힘은 흘려보내면 그만입니다.',
    shaolin: '대사님, 아미산의 차 한잔 대접하겠습니다.', binggung: '얼어붙은 호수에도 달은 뜹니다.', tang: '독도 빛 앞에서는 길을 잃습니다.', jegal: '진이 아무리 정교해도 달빛은 가두지 못합니다.', emei: '사매, 수련이 아직 부족하구나.' };
  G.WIN_QUOTES.jegal = { any: ['이 판은 열 수 전에 이미 끝나 있었소.', '져 주는 것도 한 수, 이기는 것도 한 수.', '부채를 접을 때가 되었구려.'],
    hwasan: '매화는 빠르나, 피는 자리는 늘 같지요.', jongnam: '수 읽기라면 제갈이 한 수 위요.', peng: '힘으로 밀면 진이 받아 주지.',
    shaolin: '대사, 바둑 한 판 더 두시겠소?', binggung: '빙판 위의 수는 미끄러운 법. 그래도 읽혔소.', tang: '독보다 무서운 것은 계산이오.', emei: '달이 지는 시각까지 계산해 두었소.', jegal: '같은 집안끼리 수를 다 보여 주면 곤란한데.' };
  G.winQuote = function (w, l) {
    const q = G.WIN_QUOTES[w.sect.key];
    if (!q) return w.sect.winLine || '';
    if (l && q[l.sect.key] && Math.random() < 0.7) return q[l.sect.key];
    return q.any[(Math.random() * q.any.length) | 0];
  };

  // ------------------------------------------------------------- 콤보 과제
  const HINT = { L1: 'Z', L2: 'Z', FIN: 'Z', FINU: '↑+Z', FIND: '↓+Z', LO: '↓+Z', HI: '↑+Z', S1: 'X', S2: '→+X', ULT: 'Z+X', A: '공중 Z' };
  const HINT_T = { L1: '공격', L2: '공격', FIN: '공격', FINU: '↑ 공격', FIND: '↓ 공격', LO: '↓ 공격', HI: '↑ 공격', S1: '초식', S2: '→ 초식', ULT: '필살', A: '공중 공격' };
  G.trialList = function (sect) {
    const M = sect.moves, hasHit = (k) => M[k] && (M[k].hits.length || (M[k].proj && !M[k].proj[0].trap));
    const S = hasHit('S2') ? 'S2' : 'S1', S0 = S === 'S2' && hasHit('S1') ? 'S1' : S;
    return [
      { name: '3연계', seq: ['L1', 'L2', 'FIN'] },
      { name: '띄워 올리기', seq: ['L1', 'L2', 'FINU'] },
      { name: '다리 걸어 넘기기', seq: ['L1', 'L2', 'FIND'] },
      { name: '하단에서 초식', seq: ['LO', S0] },
      { name: '연계 초식', seq: ['L1', 'L2', S] },
      { name: '올려베기 연계', seq: ['HI', 'L2', 'FIN'] },
      { name: '필살 잇기', seq: ['L1', 'L2', 'ULT'], qi: true },
    ];
  };
  G.moveHint = (k) => (G.touchUI ? HINT_T : HINT)[k] || k;

  // ------------------------------------------------------------- 문파 이야기
  // 각 문파 넷 판: 판 앞 대화 → 비무 → 마지막에 결말
  G.WIN_QUOTES.binggung = { any: ['뜨겁게 덤빌수록 빨리 식는 법이지.', '북해의 겨울은 이보다 길다.', '…끝났나. 손이 시리군.'],
    hwasan: '꽃은 얼려 두면 지지 않는다.', jongnam: '구름도 얼면 눈이 된다.', peng: '시끄럽다. 머리를 좀 식혀라.', shaolin: '자비로는 추위를 막지 못해.', tang: '독은 얼면 그저 돌조각이다.', emei: '달빛은 좋아한다. 차가우니까.', jegal: '계산이 많으면 발이 느려지지.', binggung: '같은 추위 속에서 자랐는데, 너는 아직 떨고 있구나.' };

  G.STORIES = {
    hwasan: {
      title: '매화가 지는 밤',
      fights: [
        { foe: 'tang', lv: 0, talk: [['me', '사부의 검을 찾으러 왔소. 혈월야에 사라진 매화검 말이오.'], ['foe', '그 검이라면 당가 비밀 시장에 한 번 나왔었죠. 이기면 알려 드릴게요.']] },
        { foe: 'peng', lv: 1, talk: [['foe', '하북에서 매화검을 들고 온 놈? 그놈 내가 쫓아냈지! 근데 너도 수상해!'], ['me', '말보다 칼이 빠른 분이구려. 그럼 칼로 이야기합시다.']] },
        { foe: 'shaolin', lv: 1, talk: [['foe', '시주, 검을 쫓다 마음을 잃을까 걱정이오.'], ['me', '검을 찾으면 마음도 찾을 것이오. 길을 비켜 주시오.']] },
        { foe: 'jongnam', lv: 2, talk: [['foe', '매화검은 종남이 맡아 두었소. 화산이 지킬 자격이 있는지 보겠소.'], ['me', '그 자격, 지금 보여 드리겠소.']] },
      ],
      ending: ['사부의 매화검을 되찾았다.', '칼집에 새겨진 글귀는 한 줄뿐이었다.', '「꽃은 지기에 다시 핀다.」', '화산으로 돌아가는 길, 산에는 매화가 한창이었다.'],
    },
    jongnam: {
      title: '구름 위의 약속',
      fights: [
        { foe: 'peng', lv: 0, talk: [['foe', '종남 놈들이 우리 객잔 술값을 떼먹었다지?'], ['me', '그럴 리 없소. 허나 오해라면 검으로 풀어 드리지.']] },
        { foe: 'tang', lv: 1, talk: [['foe', '사형께서 남긴 서신을 찾으시죠? 제 품에 있어요.'], ['me', '함부로 읽지 않았기를 바라오.'], ['foe', '이기시면 알려 드릴게요. 읽었는지 안 읽었는지.']] },
        { foe: 'hwasan', lv: 1, talk: [['foe', '종남과 화산, 오래 묵은 승부를 오늘 끝냅시다.'], ['me', '승부는 끝나지 않소. 다만 오늘은 내가 이기겠소.']] },
        { foe: 'shaolin', lv: 2, talk: [['foe', '사형의 마지막 부탁은 그대를 멈추게 하는 것이었소.'], ['me', '그렇다면 사형의 뜻을 꺾고서라도 가야겠소.']] },
      ],
      ending: ['사형의 서신에는 한 문장만 적혀 있었다.', '「구름은 흩어져도 하늘은 그대로다.」', '종남산 꼭대기, 그는 처음으로 검을 내려놓고', '오래도록 하늘을 바라보았다.'],
    },
    peng: {
      title: '하북 제일 칼',
      fights: [
        { foe: 'shaolin', lv: 0, talk: [['me', '스님! 소림 공양간 만두가 그렇게 맛있다며?'], ['foe', '시주, 만두는 이기는 자에게만 드리오.']] },
        { foe: 'hwasan', lv: 1, talk: [['foe', '팽가 도객이 천하제일을 자처한다던데.'], ['me', '자처가 아니라 사실이다! 증명해 주지!']] },
        { foe: 'tang', lv: 1, talk: [['foe', '팽가 어른이 우리 가문과 혼담을 넣었대요. 당신이랑.'], ['me', '뭐라고?! 그, 그건 내 의견이 아니다!'], ['foe', '그럼 이겨서 무르세요.']] },
        { foe: 'jongnam', lv: 2, talk: [['foe', '천하제일 도객이라… 마지막 상대는 나요.'], ['me', '좋다! 이기면 오늘 술은 전부 내가 산다!']] },
      ],
      ending: ['하북 제일 칼이라는 이름이 강호에 퍼졌다.', '혼담은 무사히 물렸지만,', '당가에서 보낸 독 든 축하 술 한 병이 도착했다.', '그는 웃으며 그 병을 다시 돌려보냈다.'],
    },
    shaolin: {
      title: '하산한 승려',
      fights: [
        { foe: 'peng', lv: 0, talk: [['foe', '중이 왜 산을 내려와? 시주 받으러?'], ['me', '잃어버린 경전을 찾으러 왔소. 길을 막지 마시오.']] },
        { foe: 'jongnam', lv: 1, talk: [['foe', '소림 경전이 종남 장경각에 있다는 소문을 들었소?'], ['me', '들었소. 거짓이길 바랐소.']] },
        { foe: 'tang', lv: 1, talk: [['foe', '경전은 제가 빌렸어요. 독경에 쓸 데가 있어서요.'], ['me', '독경이 아니라 독(毒)경이겠지. 돌려주시오.']] },
        { foe: 'hwasan', lv: 2, talk: [['foe', '마지막 장은 매화가 그려진 채로 내 손에 있소.'], ['me', '그 한 장까지 돌려받아야 수행이 끝나오.']] },
      ],
      ending: ['돌아온 경전의 마지막 장에는 매화 한 송이가 그려져 있었다.', '방장은 웃으며 그 그림을 지우지 말라 했다.', '「다른 문파의 꽃도 우리 뜰의 꽃이다.」', '그날 이후 소림 뒤뜰에는 매화나무가 한 그루 늘었다.'],
    },
    tang: {
      title: '당가의 막내',
      fights: [
        { foe: 'hwasan', lv: 0, talk: [['me', '가문 시험이에요. 다섯 문파 고수를 이기면 비급을 준대요.'], ['foe', '그럼 첫 번째 상대가 나로군. 사정은 봐주지 않겠소.']] },
        { foe: 'shaolin', lv: 1, talk: [['foe', '어린 시주가 독을 쓰다니, 안타깝소.'], ['me', '독도 쓰기 나름이에요. 해독약도 제가 만들거든요.']] },
        { foe: 'peng', lv: 1, talk: [['foe', '네가 그 혼담 상대냐?!'], ['me', '꿈도 꾸지 마세요.']] },
        { foe: 'jongnam', lv: 2, talk: [['foe', '마지막 시험관은 나요. 당가 어른의 부탁이오.'], ['me', '역시. 그럼 진짜 실력으로 갈게요.']] },
      ],
      ending: ['비급을 펼치자 첫 장에 할머니의 글씨가 있었다.', '「가장 무서운 독은 사람을 얕보는 마음이다.」', '막내는 비급을 덮고, 다음 날부터', '해독약 만드는 법을 먼저 익히기 시작했다.'],
    },
  };

  G.STORIES.emei = {
    title: '달이 기우는 산',
    fights: [
      { foe: 'tang', lv: 0, talk: [['me', '금정의 월광사리가 사라졌습니다. 당가에서 사들였다는 소문이 있더군요.'], ['foe', '소문은 공짜가 아니에요, 언니. 이기면 알려 줄게요.']] },
      { foe: 'shaolin', lv: 1, talk: [['foe', '사리를 찾아 하산했다 들었소. 소림도 같은 것을 찾고 있소.'], ['me', '그렇다면 먼저 찾는 쪽이 모시는 것으로 하지요.']] },
      { foe: 'hwasan', lv: 1, talk: [['foe', '혈월야에 매화림을 지나간 그림자가 사리를 품고 있었소.'], ['me', '그 그림자를 본 사람이 당신뿐이라면, 당신에게 물어야겠군요.']] },
      { foe: 'jongnam', lv: 2, talk: [['foe', '사리는 종남 장경각에 있소. 다만 그대 스승이 맡긴 것이오.'], ['me', '…스승께서? 그 말이 사실인지 검으로 확인하겠습니다.']] },
    ],
    ending: ['사리함 속에는 사리 대신 스승의 편지가 있었다.', '「산 위의 달만 보지 말고, 산 아래 사람들을 보아라.」', '설연은 편지를 품에 넣고', '아미산으로 돌아가는 대신, 강호로 걸음을 옮겼다.'],
  };

  G.STORIES.jegal = {
    title: '한 수 앞',
    fights: [
      { foe: 'peng', lv: 0, talk: [['me', '팽가 형, 무영루가 하북 상단을 사들이고 있소. 계산이 그렇게 나왔소.'], ['foe', '계산 말고 칼로 말해 보시오!']] },
      { foe: 'tang', lv: 1, talk: [['foe', '제갈가 책사가 사천까지 무슨 일이에요?'], ['me', '당가의 독이 무영루 손에 넘어가는 길을 막으러 왔소. 동맹을 맺읍시다.']] },
      { foe: 'emei', lv: 1, talk: [['foe', '바둑돌처럼 사람을 움직이는 분이라 들었습니다.'], ['me', '그러니 한 수 앞을 보여 드리지요. 지면 내 말을 들어 주시오.']] },
      { foe: 'jongnam', lv: 2, talk: [['foe', '그대가 짠 동맹, 마지막 판은 나와 두어야 할 것이오.'], ['me', '…역시. 무영루의 눈이 종남에 있었군.']] },
    ],
    ending: ['제갈운은 마지막 대국을 일부러 졌다.', '안심한 첩자가 무영루에 소식을 전하러 간 길 끝에서', '다섯 문파의 고수가 기다리고 있었다.', '「이긴 판보다 져 준 판이 더 많았지.」'],
  };

  G.STORIES.binggung = {
    title: '녹지 않는 것',
    fights: [
      { foe: 'peng', lv: 0, talk: [['foe', '한여름에 털옷이라니! 북쪽에서 온 손님인가?'], ['me', '빙궁의 옥을 훔친 자가 남쪽으로 갔다. 비켜라.']] },
      { foe: 'tang', lv: 1, talk: [['foe', '만년빙옥이요? 독을 천 년 보관할 수 있다던데, 탐나네요.'], ['me', '그 말로 네가 살 사람인지 팔 사람인지는 알겠군.']] },
      { foe: 'emei', lv: 1, talk: [['foe', '그 옥에는 울음소리가 갇혀 있다 들었습니다. 정말 되찾으실 건가요?'], ['me', '…내 언니의 목소리다. 되찾는다.']] },
      { foe: 'hwasan', lv: 2, talk: [['foe', '옥은 매화림에 묻었소. 그대 언니가 그리해 달라 했으니.'], ['me', '언니는 봄을 본 적이 없다. 거짓이면 이 숲을 얼리겠다.']] },
    ],
    ending: ['매화나무 아래에서 빙옥을 꺼내자, 옥은 손 안에서 천천히 녹았다.', '「설아야, 여기는 봄이 온단다.」', '그녀는 처음으로 손이 시리지 않았다.', '그해 북해에는, 매화 한 그루가 심겼다.'],
  };

  // ------------------------------------------------------------- 게임에 붙일 메서드
  G.Modes = {
    // ============ 연습
    startPractice(a, b) {
      this.story = null; this.trial = null;
      this.startMatch([a, b], { prac: true });
      this.prac = { dummy: 0, boxes: false, infQi: true, cur: { hits: 0, dmg: 0 }, last: null, best: 0, idleT: 0 };
      this.skipIntro();
    },
    skipIntro() { this.fstate = 'fight'; this.banner = null; for (const f of this.fighters) f.setState('idle'); },
    pracDummyNames: ['가만히', '서서 막기', '앉아 막기', '점프', '막고 반격', 'CPU'],
    pracInput() {
      const p = Object.assign({}, G.EMPTY_PAD), d = this.f2, z = this.prac || {}, mode = z.dummy | 0;
      if (this.trial) return p;
      if (d.state === 'down') { if (mode === 4) p.up = true; return p; }
      if (mode === 1 || mode === 4) p.guard = true;
      if (mode === 2) { p.guard = true; p.down = true; }
      if (mode === 3 && d.actionable && d.t > 20) p.upP = true;
      if (mode === 4 && d.state === 'block' && d.stun <= 2) p.aP = true;
      if (mode === 5) { if (!this.pracAI) this.pracAI = new G.AI(1); return this.pracAI.think(d, this.f1, this); }
      // 너무 멀어지면 다가온다 (가만히 · 막기)
      const dx = this.f1.x - d.x; if (mode !== 5 && Math.abs(dx) > 900 && d.actionable) { p.right = dx > 0; p.left = dx < 0; p.guard = false; }
      return p;
    },
    pracReset() {
      this.f1.reset(G.WORLD_W / 2 - 330, 1); this.f2.reset(G.WORLD_W / 2 + 330, -1); this.projs = []; this.cam.reset(); this.skipIntro();
      if (this.trial) this.trial.hits = [];
    },
    stepPractice() {
      const z = this.prac || this.trial, f1 = this.f1, f2 = this.f2;
      this.timer = 99 * 60;
      if (f1.actionable && f1.hp < f1.hpMax) f1.hp = f1.lagHp = f1.hpMax;
      if ((this.prac && this.prac.infQi) || (this.trial && this.trialCur().qi)) { if (!(f1.state === 'move' && f1.move.ult)) f1.qi = 100; }
      if (this.trial) { f1.qi = Math.max(f1.qi, G.SKILL_COST.ranged); f1.projCD = 0; } // 콤보 과제는 날리는 초식 제한 없이 연습
      if (f2.actionable) { if (++z.idleT > 40 && f2.hp < f2.hpMax) { f2.hp = f2.lagHp = f2.hpMax; } } else z.idleT = 0;
      if (this.prac) {
        const cur = this.prac.cur;
        if (this.combo[0] === 0 && cur.hits > 0) { this.prac.last = cur; this.prac.best = Math.max(this.prac.best, cur.dmg); this.prac.cur = { hits: 0, dmg: 0 }; }
      }
      if (this.trial) this.stepTrial();
    },
    pracHit(a, dmg) {
      if (a !== this.f1) return;
      if (this.prac) { const c = this.prac.cur; c.hits = this.combo[0]; c.dmg = Math.round((c.dmg + dmg) * 10) / 10; }
    },
    // 판정 상자 보기
    drawBoxes(c) {
      c.save(); c.lineWidth = 3;
      for (const f of this.fighters) {
        const B = this.hurt(f); c.strokeStyle = 'rgba(40,90,200,0.85)'; c.fillStyle = 'rgba(40,90,200,0.12)';
        c.fillRect(B[0], B[1], B[2] - B[0], B[3] - B[1]); c.strokeRect(B[0], B[1], B[2] - B[0], B[3] - B[1]);
        if (f.state === 'move') f.move.hits.forEach((h, i) => {
          if (f.mf < h.from || f.mf >= h.to) return;
          const A = this.boxW(f, h.box); c.strokeStyle = f.hitDone[i] ? 'rgba(120,120,120,0.8)' : 'rgba(210,30,20,0.95)'; c.fillStyle = 'rgba(210,30,20,0.18)';
          c.fillRect(A[0], A[1], A[2] - A[0], A[3] - A[1]); c.strokeRect(A[0], A[1], A[2] - A[0], A[3] - A[1]);
        });
      }
      for (const p of this.projs) { c.strokeStyle = 'rgba(210,30,20,0.8)'; c.strokeRect(p.x - p.w / 2, p.y - p.h / 2, p.w, p.h); }
      c.restore();
    },

    // ============ 콤보 과제
    startTrial(k) {
      this.story = null;
      const bro = Object.assign({}, G.SECTS.jongnam, { name: '사형', title: '과제 상대' });
      this.startMatch([k, bro], { prac: true });
      const rec = G.Records.get(), done = (rec.trials || {})[k] || 0;
      this.trial = { sect: k, list: G.trialList(G.SECTS[k]), i: Math.min(done, G.trialList(G.SECTS[k]).length - 1), hits: [], prog: 0, okT: 0, idleT: 0, finished: false, endT: 0 };
      this.skipIntro();
    },
    trialCur() { return this.trial.list[this.trial.i]; },
    trialHit(a, key) {
      const t = this.trial; if (!t || a !== this.f1 || t.finished) return;
      if (t.hits[t.hits.length - 1] !== key) t.hits.push(key);
    },
    stepTrial() {
      const t = this.trial, cur = this.trialCur();
      if (t.okT > 0) t.okT--;
      if (t.finished) { if (++t.endT > 200) this.toTitle(); return; }
      // 지금까지 맞힌 기술이 과제의 앞부분과 몇 개나 맞는지
      let n = 0; while (n < cur.seq.length && t.hits[n] === cur.seq[n]) n++;
      t.prog = n < t.hits.length ? 0 : n;
      if (n === cur.seq.length) {
        t.okT = 70; t.hits = []; t.prog = 0; G.audio.play('petal'); this.fx.text(this.f1.x, this.f1.y - 460, '성공!', '#a3241a', 90);
        const k = t.sect, idx = t.i + 1;
        G.Records.add((rc) => { rc.trials = rc.trials || {}; rc.trials[k] = Math.max(rc.trials[k] || 0, idx); });
        this.trialNext();
      } else if (this.combo[0] === 0 && t.hits.length && this.f2.actionable) t.hits = [];
    },
    trialNext() {
      const t = this.trial; t.hits = [];
      if (t.i + 1 >= t.list.length) { t.finished = true; t.endT = 0; this.setBanner('과제 완수', '모든 연계를 익혔다', 160, '#a3241a'); G.audio.play('gong'); }
      else t.i++;
    },

    // ============ 문파 이야기
    startStory(k) {
      const st = G.STORIES[k]; if (!st) return;
      this.story = { sect: k, data: st, i: 0, line: 0, screen: 'talk', t: 0, lost: false };
      this.stage = this.stages.ch1; this.go('story'); G.audio.startMusic('title');
    },
    storyFight() {
      const s = this.story, f = s.data.fights[s.i];
      this.level = f.lv; this.mode = 'solo';
      this.startMatch([s.sect, f.foe], {});
    },
    storyAfter(win) {
      const s = this.story; s.t = 0; s.line = 0;
      if (win) { s.i++; s.lost = false; if (s.i >= s.data.fights.length) { s.screen = 'ending'; G.Records.add((rc) => { rc.stories = rc.stories || {}; rc.stories[s.sect] = true; }); G.audio.play('gong'); } }
      else s.lost = true;
      this.go('story'); G.audio.startMusic('title');
    },
    stepStory() {
      const s = this.story, I = G.input, MK = G.MENU_KEYS;
      s.t++; this.stage.update();
      if (I.any(MK.back) && s.t > 10) { this.toTitle(); return; }
      if (s.t > 12 && I.any(MK.ok)) this.storyAdvance();
    },
    storyAdvance() {
      const s = this.story; if (!s) return;
      G.audio.play('move');
      if (s.screen === 'ending') { if (s.line < s.data.ending.length - 1) { s.line++; s.t = 12; } else this.toTitle(); return; }
      if (s.lost) { s.lost = false; this.storyFight(); return; }
      const talk = s.data.fights[s.i].talk;
      if (s.line < talk.length - 1) { s.line++; s.t = 12; } else this.storyFight();
    },
    drawStory(c) {
      const s = this.story, ui = this.ui, me = G.SECTS[s.sect];
      ui.paperOverlay(0.6);
      if (s.screen === 'ending') {
        const a = clamp(s.t / 40, 0, 1);
        ui.fullArt(me.img.full, 520, 60, 980, a);
        G.text(c, s.data.title, 1330, 200, 80, '#16120e');
        G.seal(c, 1680, 150, 90, '完', 0.06);
        s.data.ending.slice(0, s.line + 1).forEach((ln, i) => G.text(c, ln, 1330, 360 + i * 90, 42, '#16120e', { serif: true, weight: 600, alpha: i === s.line ? a : 1 }));
        G.text(c, G.touchUI ? '눌러서 계속' : 'Z 로 계속', 1330, 1000, 28, 'rgba(22,17,13,0.6)', { serif: true });
        ui.region(0, 0, G.W, G.H, () => this.storyAdvance());
        return;
      }
      const f = s.data.fights[s.i], foe = G.SECTS[f.foe], talk = f.talk, ln = s.lost ? ['me', '아직 끝나지 않았다. 다시 한 번!'] : talk[s.line];
      const speakMe = ln[0] === 'me';
      ui.fullArt(me.img.full, 380, 80, 900, speakMe ? 1 : 0.55);
      ui.fullArt(foe.img.full, G.W - 380, 80, 900, speakMe ? 0.55 : 1, true);
      G.text(c, `${s.data.title} · 제${s.i + 1}장`, G.W / 2, 90, 52, '#a3241a');
      G.text(c, `${me.name}  對  ${foe.name}`, G.W / 2, 160, 40, '#16120e');
      const bx = 260, by = 780, bw = G.W - 520, bh = 220;
      ui.inkPanel(bx, by, bw, bh, 0.95);
      const who = speakMe ? me : foe;
      G.text(c, `${who.name} ${who.title}`, speakMe ? bx + 40 : bx + bw - 40, by + 50, 36, '#a3241a', { align: speakMe ? 'left' : 'right' });
      G.text(c, ln[1], G.W / 2, by + 130, 42, '#16120e', { serif: true, weight: 600 });
      G.text(c, s.lost ? (G.touchUI ? '눌러서 다시 겨루기' : 'Z 다시 겨루기 · Esc 그만두기') : (G.touchUI ? '눌러서 계속' : 'Z 계속 · Esc 그만두기'), G.W / 2, by + bh + 36, 26, 'rgba(22,17,13,0.6)', { serif: true });
      ui.region(0, 0, G.W, G.H, () => this.storyAdvance());
    },

    // ============ 대치 화면 (첫 합 전)
    startVersus() { this.fstate = 'versus'; this.vsT = 0; this.banner = null; },
    stepVersus() {
      this.vsT++;
      if (this.vsT === 30) G.audio.play('swingH');
      const I = G.input;
      if ((this.vsT > 25 && (I.any(G.MENU_KEYS.ok) || this.vsSkip)) || this.vsT >= 150) { this.vsSkip = false; this.startRound(true); }
    },
    bakeVersus() {
      const mid = this.stage.mid, im = mid.c || G.img[mid.n], W = G.W / 2 + 60, H = G.H / 2 + 20, q = 0.5;
      const paint = (dark) => {
        const cv = G.makeCanvas(W, H), x = cv.getContext('2d'); x.scale(q, q); const w = W / q, h = H / q;
        const g = x.createLinearGradient(0, 0, 0, h);
        if (dark) { g.addColorStop(0, '#2b231d'); g.addColorStop(1, '#120d0b'); } else { g.addColorStop(0, '#efe5cd'); g.addColorStop(1, '#d9caa9'); }
        x.fillStyle = g; x.fillRect(0, 0, w, h);
        if (im) { x.globalAlpha = dark ? 0.2 : 0.26; if (dark) x.globalCompositeOperation = 'luminosity'; const s = h * 1.05 / im.height; x.drawImage(im, dark ? w - im.width * s * 0.86 : -im.width * s * 0.12, 0, im.width * s, h * 1.05); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; }
        if (G.img.tex_paper) { x.globalAlpha = dark ? 0.25 : 0.55; x.globalCompositeOperation = dark ? 'soft-light' : 'multiply'; x.drawImage(G.img.tex_paper, 0, 0, w, w); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; }
        const v = x.createRadialGradient(w / 2, h / 2, h * 0.35, w / 2, h / 2, h * 1.1); v.addColorStop(0, 'rgba(20,12,8,0)'); v.addColorStop(1, dark ? 'rgba(0,0,0,0.6)' : 'rgba(60,38,20,0.42)'); x.fillStyle = v; x.fillRect(0, 0, w, h);
        return cv;
      };
      const l = paint(false), r = paint(true), x = r.getContext('2d'); x.setTransform(q, 0, 0, q, 0, 0);
      // 붓으로 그은 비스듬한 경계: 결마다 끝이 다르게 갈라진다
      const h = H / q, w = W / q; x.globalCompositeOperation = 'destination-out'; x.fillStyle = '#000';
      const rnd = (n) => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };
      x.beginPath(); x.moveTo(-10, -10); x.lineTo(w / 2 + 110, -10); let px = w / 2 + 110;
      for (let y = 0; y <= h; y += 5) { const base = w / 2 + 120 - 240 * y / h; px = base + Math.sin(y * 0.013) * 14 + (rnd(y) - 0.5) * 12 + (rnd(y + 0.5) < 0.16 ? (rnd(y + 0.7) - 0.3) * 90 : 0); x.lineTo(px, y); }
      x.lineTo(-10, h + 10); x.closePath(); x.fill(); x.globalCompositeOperation = 'source-over';
      for (let n = 0; n < 60; n++) { const y = rnd(n + 9) * h, b = w / 2 + 120 - 240 * y / h, d = rnd(n + 77) * rnd(n + 7) * 190, s = 1.5 + rnd(n + 31) * 8 * (1 - d / 220); x.fillStyle = rnd(n + 5) < 0.2 ? 'rgba(150,28,18,0.85)' : 'rgba(22,16,13,0.88)'; x.beginPath(); x.ellipse(b - d, y, s * 1.5, s, -0.25, 0, 7); x.fill(); }
      return { key: this.stage.key, l, r };
    },
    drawVersus(c) {
      const t = this.vsT, ui = this.ui, a = this.f1, b = this.f2;
      const inT = G.ease.out(clamp(t / 22, 0, 1)), outT = t > 135 ? (t - 135) / 15 : 0;
      c.save(); c.globalAlpha = 1 - outT;
      if (!this.vsBg || this.vsBg.key !== this.stage.key) this.vsBg = this.bakeVersus();
      const slow = t * 0.28; // 천천히 밀려드는 움직임
      c.drawImage(this.vsBg.l, -60 - slow * 0.5, -20, G.W + 120, G.H + 40);
      const dx = (1 - inT) * 900; c.drawImage(this.vsBg.r, dx - 40 + slow * 0.5, -20, G.W + 120, G.H + 40);
      const lx = -500 + inT * 880 + slow, rx = G.W + 500 - inT * 880 - slow;
      // 인물 뒤 옅은 기운
      for (const [x, col] of [[lx, 'rgba(150,28,18,0.20)'], [rx, 'rgba(236,226,204,0.17)']]) { const g = c.createRadialGradient(x, 520, 40, x, 520, 560); g.addColorStop(0, col); g.addColorStop(1, 'rgba(150,28,18,0)'); c.fillStyle = g; c.fillRect(x - 560, 0, 1120, G.H); }
      ui.fullArt(a.sect.img.full, lx, 20, 1050, 1);
      ui.fullArt(b.sect.img.full, rx, 20, 1050, 1, true, b.dye);
      const nameA = this.fighters[0].name, nameB = this.fighters[1].name, nIn = G.ease.out(clamp((t - 8) / 20, 0, 1));
      for (const [nm, left] of [[nameA, 1], [nameB, 0]]) {
        const w = 760, x = left ? 40 - (1 - nIn) * 900 : G.W - 40 - w + (1 - nIn) * 900;
        G.brushBarPath(c, x, 936, w, 92, left ? 61 : 67); c.fillStyle = left ? 'rgba(22,17,13,0.9)' : 'rgba(236,226,204,0.93)'; c.fill();
        c.fillStyle = '#a3241a'; c.fillRect(left ? x + 22 : x + w - 32, 954, 10, 56);
        G.text(c, nm, left ? x + 54 : x + w - 54, 984, 62, left ? '#ece2c9' : '#16120e', { align: left ? 'left' : 'right' });
      }
      if (t > 18) { const s = 1 + Math.max(0, 1 - (t - 18) / 10) * 0.8; c.save(); c.translate(G.W / 2, G.H / 2 - 40); c.scale(s, s); G.seal(c, 0, 0, 230, '對', -0.06); c.restore(); }
      G.text(c, this.story ? `제${this.story.i + 1}장` : this.runFight ? '원수와 마주하다' : '비무', G.W / 2, 140, 48, '#a3241a', { stroke: 'rgba(236,226,201,0.9)', strokeW: 8 });
      c.restore();
      ui.region(0, 0, G.W, G.H, () => { this.vsSkip = true; });
    },
  };
})(window.G);
