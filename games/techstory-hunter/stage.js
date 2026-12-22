// 1지역의 지형과 몬스터 배치. 땅은 y=0, 광산 바닥은 y=190 이에요.
// 왼쪽부터 풍차 언덕(0~1180), 이음마을(1180~2540), 톱니 초원(2560~)이 한 맵으로 이어져요. 초원의 x 좌표는 EAST 를 더해서 써요.
const EAST = 2560, CANYON = 8820, CITY = 12440, WOOD = 16400, TOWER = 21400, STAGE = (() => {
  const E = EAST, C = CANYON, Q = CITY, F = WOOD, T = TOWER, qq = a => a.map(([x, ...r]) => [x + Q, ...r]), ql = (a, b) => [a + Q, b + Q], wave = (t, k) => Math.max(-1, Math.min(1, Math.sin(t * k) * 1.7)), sh = a => a.map(([x, ...r]) => [x + E, ...r]), lk = a => a && a.map(x => x + E);
  const east = [
    { x: 360, y: 0, lock: [120, 760], lv: 5, waves: [[['mush'], ['mush'], ['snail'], ['snail', 'steel']], [['snail'], ['snail', 'steel'], ['mush'], ['mush']]] },
    { x: 820, y: 0, lock: [560, 1180], lv: 5, waves: [[['mush', 'wood'], ['snail'], ['mush'], ['mush', 'wood'], ['snail', 'steel']]] },
    { x: 1260, y: 0, lock: [1040, 1640], lv: 6, waves: [[['snail', 'steel'], ['mush', 'wood'], ['snail', 'steel']], [['snail', 'steel'], ['snail', 'steel'], ['mush', 'wood'], ['mush']]] },
    { x: 2120, y: 0, lock: [2014, 2408], lv: 7, waves: [[['mush'], ['mush'], ['boar'], ['mush']], [['boar', 'wood'], ['mush', 'wood'], ['mush', 'wood']]] },
    // 위쪽 길: 플라스틱 버섯과 황금 몬스터 (가두지 않아요)
    { route: 'up', x: 2590, y: 0, lv: 8, place: sh([[2690, 0, 'mush', 'plastic'], [2780, 0, 'mush', 'plastic'], [2850, 0, 'snail', 'plastic'], [2690, -66, 'snail', 'gold'], [2860, -126, 'mush', 'gold'], [3080, -170, 'snail', 'gold'], [3120, 0, 'mush', 'plastic'], [3200, 0, 'snail', 'plastic'], [3260, 0, 'mush', 'plastic']]) },
    // 아래쪽 길: 단단한 금속 무리와 나무 멧돼지
    { route: 'down', x: 2520, y: 190, lock: [2440, 2900], lv: 7, waves: [[['snail', 'steel'], ['snail', 'steel'], ['snail', 'steel'], ['snail', 'steel']]] },
    { route: 'down', x: 2960, y: 190, lock: [2820, 3300], lv: 8, waves: [[['boar', 'steel'], ['snail', 'steel'], ['snail', 'steel'], ['boar', 'wood']], [['boar', 'wood'], ['boar', 'wood'], ['snail', 'steel'], ['snail', 'steel']]] },
    { id: 'gate', x: 3620, y: 0, lock: [3430, 4030], lv: 9, waves: [[['snail', 'steel'], ['mush', 'plastic'], ['mush', 'plastic'], ['mush', 'wood'], ['snail', 'steel'], ['mush', 'wood']], [['boar', 'wood'], ['boar', 'steel'], ['mush', 'plastic'], ['snail', 'plastic'], ['mush'], ['mush'], ['mush', 'gold']]] },
    { id: 'island', x: 5740, y: 0, lock: [5580, 6230], lv: 10, waves: [[['mush'], ['mush'], ['mush'], ['mush', 'plastic'], ['boar']], [['boar', 'steel'], ['snail', 'steel'], ['mush', 'wood'], ['mush', 'plastic'], ['boar', 'wood'], ['mush', 'gold']], [['golem']]] },
  ].map(f => ({ ...f, x: f.x + E, lock: lk(f.lock) }));
  return {
    world: T + 1400, canyon: C, farm: [C + 980, C + 1720], gorge: [C + 2300, C + 2820], last: C + 3470,
    // 등대 도시: canal 전차가 건너는 물길, bar 등대가 켜져야 열리는 차단기, roof 옥상, lift2 옥상 승강기, posts 마지막 싸움터의 신호 기둥
    canal: ql(2050, 2600), bar: Q + 2030, roof: ql(1480, 1980), lift2: Q + 1430, posts: [3420, 3650, 3880].map(x => x + Q),
    city: [['nlamp', 90, 0], ['shopA', 250, 0], ['shopB', 420, 0], ['nlamp', 520, 0], ['shopC', 640, 0], ['vend', 748, 0], ['shopB', 850, 0], ['shopA', 1010, 0], ['nlamp', 1110, 0], ['shopC', 1230, 0], ['vend', 1335, 0], ['hq', 1732, 0], ['light', 1850, -250], ['stop', 1995, 0], ['stop', 2680, 0], ['shopA', 2830, 0], ['nlamp', 2930, 0], ['shopB', 3030, 0], ['depot', 3230, 0], ['nlamp', 3350, 0], ['post', 3420, 0], ['shopC', 3535, 0], ['post', 3650, 0], ['shopA', 3765, 0], ['post', 3880, 0]].map(([n, x, y]) => [n, x + Q, y]),
    // 유리 온실 숲: pond 기름에 덮인 연못, wood [이름, x, y], woodEnd 숲의 끝
    pond: [F + 2050, F + 2500], woodEnd: F + 4040, lab: F + 1250,
    wood: [['dome', 60], ['glowf', 250], ['shroomA', 430], ['glowf', 700], ['shroomB', 820], ['glowf', 1010], ['biolab', 1250], ['pod', 1450], ['glowf', 1540], ['shroomA', 1700], ['leak', 1845], ['pump', 1985], ['glowf', 2530], ['shroomB', 2700], ['shroomA', 2960], ['glowf', 3110], ['dome', 3170], ['glowf', 3830]].map(([n, x]) => [n, x + F]),
    // 코어 탑: 층마다 막힌 곳(gads)을 알맞은 기술로 풀어야 위층 입구(lids)가 열려요. 층 높이는 260, 마지막 층은 옥상이에요
    floors: [0, -260, -520, -780, -1040, -1480], roofTop: -1480, shaft: [900, -1150, -1270, -1390].map((v, i) => i ? v : v + T),
    lids: [[-260, T + 885, T + 1000, 'tLift'], [-520, T, T + 215, 'tPipe'], [-780, T + 780, T + 1000, 'tRelay'], [-1040, T, T + 240, 'tVine'], [-1480, T + 810, T + 1000, 'tShaft']],
    gads: [{ id: 'tLift', job: 'mech', x: T + 868, y: 0, f: 'f0' }, { id: 'tPipe', job: 'arch', x: T + 150, y: -260, f: 'f1' }, { id: 'tRelay', job: 'sig', x: T + 850, y: -520, f: 'f2' }, { id: 'tVine', job: 'bio', x: T + 140, y: -780, f: 'f3' }],
    // 구름 협곡의 구조물 [이름, x, y]
    camp: [['tent', C + 1800, 0], ['radio', C + 2060, -250], ['green', C + 1130, 190], ['tent', C + 3420, 0]], lake: [4430 + E, 5560 + E], end: 6170 + E, gap: [1700 + E, 2000 + E], mine: [2420 + E, 3410 + E, 190], gate: 4120 + E, wall: 2520, mill: 172,
    // [왼쪽, 오른쪽, 높이, 두께(없으면 바닥까지)]
    segs: [[0, 1700 + E, 0], ...sh([[2000, 2420, 0], [2420, 3410, 190], [2560, 2900, 0, 52], [3020, 3310, 0, 52], [3410, 4430, 0], [5560, 6260 + 980, 0]]).map(([a, b, ...r]) => [a, b + E, ...r]),
      [C + 980, C + 1720, 190], [C + 980, C + 1240, 0, 52], [C + 1390, C + 1720, 0, 52], [C + 1720, C + 2300, 0], [C + 1880, C + 2220, -250, 52], [C + 2820, C + 3620, 0],
      [Q, Q + 2050, 0], [Q + 1480, Q + 1980, -250, 52], [Q + 2600, Q + 3960, 0],
      [F, F + 2050, 0], [F + 2500, F + 4500, 0], [T - 400, T + 1400, 0], ...[-260, -520, -780, -1040, -1480].map(y => [T, T + 1000, y, 40, true])],
    plats: [[980, -66, 144], [800, -128, 144], [620, -190, 144], [560, -66, 144], [330, -66, 144], [420, -128, 96], ...sh([[240, -66, 192], [590, -66, 144], [780, -122, 144], [1240, -66, 192], [2130, -66, 144], [2620, -66, 144], [2790, -126, 144], [3010, -170, 144], [3170, -90, 96], [3560, -66, 192], [3800, -122, 144], [5700, -66, 192], [5930, -122, 144]]), ...[[380, -66, 144], [1770, -66, 96], [1880, -128, 96], [1770, -190, 96], [3020, -66, 144], [3240, -122, 144]].map(([x, ...r]) => [x + C, ...r]), ...qq([[330, -66, 144], [560, -122, 144], [760, -66, 144], [1060, -66, 144], [1210, -122, 96], [2760, -66, 144], [2960, -122, 144], [3480, -66, 96], [3740, -66, 96]]),
      ...[[330, -66, 144], [560, -122, 144], [900, -66, 96], [1600, -66, 144], [1770, -122, 96], [2640, -66, 144], [2850, -122, 144], [3260, -66, 96], [3620, -66, 96]].map(([x, ...q]) => [x + F, ...q]),
      // 탑의 계단. 마지막 값이 있으면 그 문제를 풀어야 나타나요
      ...[[20, -326, 96, 'tPipe'], [96, -388, 96, 'tPipe'], [20, -450, 96, 'tPipe'], [890, -586, 96, 'tRelay'], [806, -648, 96, 'tRelay'], [890, -710, 96, 'tRelay'], [40, -846, 96, 'tVine'], [128, -908, 96, 'tVine'], [40, -970, 96, 'tVine']].map(([x, ...q]) => [x + T, ...q])],
    // 움직이는 톱니 발판과 광산 승강기
    movers: [{ w: 86, at: t => [2448 + 26 * Math.sin(t * .9), -26] }, { w: 86, at: t => [2917 + 16 * Math.sin(t * 1.1 + 1), -12] }, { w: 84, lift: true, at: t => [3318, 95 + 95 * Math.max(-1, Math.min(1, Math.sin(t * .8) * 1.7))] },
      { w: 74, buoy: true, at: t => [4800, 8 + 2.5 * Math.sin(t * 1.6)] }, { w: 74, buoy: true, at: t => [5170, 8 + 2.5 * Math.sin(t * 1.6 + 2)] }].map(m => ({ ...m, at: t => { const [x, y] = m.at(t); return [x + E, y]; } })).concat({ w: 84, lift: true, at: t => [C + 1303, 95 + 95 * Math.max(-1, Math.min(1, Math.sin(t * .8) * 1.7))] })
      .concat({ w: 84, lift: true, top: true, at: t => [Q + 1388, -125 + 125 * wave(t, .7)] }, { w: 124, tram: true, at: (t, on) => [Q + 2263 - (on.light ? 209 * wave(t, .62) : -209), 0] },
        ...[2085, 2215, 2345].map((x, i) => ({ w: 74, lily: true, buoy: true, at: (t, on) => [F + x, on.clean ? 5 + 2 * Math.sin(t * 1.5 + i * 2) : 400] })), { w: 84, lift: true, iron: true, at: (t, on) => [T + 908, on.tLift ? -130 + 130 * wave(t, .6) : 0] }),
    rings: sh([[4590, -80], [4700, -110], [4960, -90], [5075, -120], [5330, -90], [5450, -110]]),   // 호수 위의 연료 고리
    // 풍차 언덕에 흩어진 쇳조각
    ores: [[905, -128], [690, -190], [468, -128]],
    // 이음마을의 건물 [이름, x]. 뒤에서 앞 순서예요
    town: [['windmill', 172], ['fence', 296], ['fence', 1120], ['houseC', 1318], ['smithy', 1540], ['houseA', 1722], ['tower', 1880], ['hall', 2070], ['houseB', 2262], ['houseC', 2392], ['lamp', 1412], ['well', 1800], ['lamp', 1960], ['lamp', 2186], ['stuff', 2466], ['arch', 1212], ['arch', 2520]],
    people: { seoyun: 1944, moru: 1496, daon: 1652 + E, narae: 4300 + E, keeper: 6100 + E, sig: C + 1970, bio: C + 1260, saebom: F + 1310, isol: F + 1360, pilot2: F + 3960, baekhan: T + 470 }, daon2: C + 2190,
    start: 1852,
    // 싸움터: x를 지나면 시작해요. west 는 왼쪽으로 가면서 만나는 곳, lock 은 끝날 때까지 나갈 수 없는 범위, lv 는 끝나면 적어도 되는 레벨, waves 는 [종류, 재료] 묶음
    fights: [
      { west: true, x: 1010, y: 0, lock: [600, 1160], lv: 2, waves: [[['mush'], ['mush'], ['snail']], [['snail'], ['snail'], ['mush'], ['mush']]] },
      { west: true, x: 640, y: 0, lock: [300, 860], lv: 3, waves: [[['mush'], ['snail'], ['mush'], ['snail']], [['mush'], ['mush'], ['mush'], ['snail'], ['snail']]] },
      { west: true, id: 'king', x: 380, y: 0, lock: [70, 600], lv: 4, waves: [[['king', 'steel']]] },
      ...east,
      { x: C + 200, y: 0, lock: [C + 60, C + 720], lv: 11, waves: [[['drone'], ['drone'], ['mush']], [['drone'], ['drone'], ['drone'], ['mush'], ['boar', 'wood']]] },
      { id: 'farm', flat: true, x: C + 1000, x1: C + 1720, y: 190, lock: [C + 980, C + 1720], lv: 12, waves: [[['vine'], ['vine'], ['mush']], [['vine'], ['vine'], ['vine'], ['drone']]] },
      { id: 'tower', flat: true, x: C + 1900, x1: C + 2210, y: -250, lock: [C + 1880, C + 2220], lv: 13, waves: [[['drone'], ['drone'], ['drone']], [['drone'], ['drone'], ['drone'], ['drone']]] },
      { id: 'cross', x: C + 2960, y: 0, lock: [C + 2840, C + 3400], lv: 14, waves: [[['vine'], ['drone'], ['vine'], ['drone']], [['vine'], ['boar', 'steel'], ['drone'], ['boar', 'wood'], ['drone', 'gold'], ['vine']], [['crane']]] },
      { x: Q + 330, y: 0, lock: ql(140, 900), lv: 15, waves: [[['slime'], ['slime'], ['spider']], [['spider'], ['slime'], ['drone'], ['spider'], ['slime']]] },
      { x: Q + 1080, y: 0, lock: ql(900, 1380), lv: 16, waves: [[['tv'], ['slime'], ['spider']], [['tv'], ['spider', 'steel'], ['tv'], ['slime', 'plastic']]] },
      { id: 'roof', flat: true, x: Q + 1500, x1: Q + 1980, y: -250, lock: ql(1480, 1980), lv: 17, waves: [[['drone'], ['spider'], ['drone']], [['tv'], ['drone'], ['slime'], ['tv'], ['drone']]] },
      { id: 'east', x: Q + 2800, y: 0, lock: ql(2630, 3150), lv: 18, waves: [[['spider'], ['tv'], ['slime'], ['spider']], [['tv', 'steel'], ['spider', 'plastic'], ['tv'], ['slime', 'gold'], ['drone'], ['spider']]] },
      { id: 'boss', need: 'goods', x: Q + 3560, y: 0, lock: ql(3380, 3930), lv: 20, waves: [[['boss']]] },
      { x: F + 330, y: 0, lock: [F + 120, F + 880], lv: 21, waves: [[['spore'], ['spore'], ['gel']], [['gel'], ['spore'], ['spore'], ['vine']]] },
      { id: 'lab', x: F + 1040, y: 0, lock: [F + 880, F + 1520], lv: 22, waves: [[['spore'], ['gel'], ['gel']], [['vine'], ['gel'], ['spore'], ['spider'], ['spore']]] },
      { id: 'pond', need: 'clone', x: F + 1680, y: 0, lock: [F + 1500, F + 2040], lv: 23, waves: [[['gel'], ['gel'], ['spore'], ['gel']], [['vine'], ['gel'], ['spider', 'gold'], ['spore'], ['gel']]] },
      { id: 'deep', x: F + 2660, y: 0, lock: [F + 2510, F + 3130], lv: 25, waves: [[['spore'], ['vine'], ['gel'], ['spore']], [['boar', 'wood'], ['spore'], ['vine'], ['gel'], ['boar', 'wood']]] },
      { id: 'tree', x: F + 3340, y: 0, lock: [F + 3190, F + 3800], lv: 26, waves: [[['tree']]] },
      { id: 'f0', need: 'rank', flat: true, x: T + 300, x1: T + 1000, y: 0, lock: [T + 190, T + 850], lv: 27, waves: [[['rock'], ['roller'], ['roller']], [['rock'], ['roller'], ['drill'], ['roller']]] },
      { id: 'f1', flat: true, x: T + 240, x1: T + 840, y: -260, lock: [T + 250, T + 890], lv: 27, waves: [[['drill'], ['drill'], ['roller']], [['drill'], ['rock'], ['drill'], ['turbo']]] },
      { id: 'f2', flat: true, x: T + 250, x1: T + 900, y: -520, lock: [T + 190, T + 830], lv: 28, waves: [[['turbo'], ['turbo'], ['roller']], [['turbo'], ['tv'], ['turbo'], ['roller'], ['turbo']]] },
      { id: 'f3', flat: true, x: T + 160, x1: T + 760, y: -780, lock: [T + 180, T + 820], lv: 28, waves: [[['vine'], ['rock'], ['vine']], [['drill'], ['vine'], ['rock'], ['turbo']]] },
      { id: 'f4', flat: true, x: T + 250, x1: T + 900, y: -1040, lock: [T + 190, T + 830], lv: 29, waves: [[['phoenix'], ['phoenix'], ['roller']], [['phoenix'], ['drill'], ['phoenix'], ['turbo'], ['phoenix']]] },
      { id: 'eater', need: 'face', flat: true, x: T + 14, x1: T + 990, y: -1480, lock: [T + 6, T + 994], lv: 30, waves: [[['eater']]] },
    ],
  };
})();
