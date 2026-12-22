// 1지역 톱니 초원의 지형과 몬스터 배치. 땅은 y=0, 광산 바닥은 y=190 이에요.
const STAGE = {
  world: 6260, lake: [4430, 5560], end: 6170, gap: [1700, 2000], mine: [2420, 3410, 190], gate: 4120,
  // [왼쪽, 오른쪽, 높이, 두께(없으면 바닥까지)]
  segs: [[0, 1700, 0], [2000, 2420, 0], [2420, 3410, 190], [2560, 2900, 0, 52], [3020, 3310, 0, 52], [3410, 4430, 0], [5560, 6260, 0]],
  plats: [[240, -66, 192], [590, -66, 144], [780, -122, 144], [1240, -66, 192], [2130, -66, 144], [2620, -66, 144], [2790, -126, 144], [3010, -170, 144], [3170, -90, 96], [3560, -66, 192], [3800, -122, 144], [5700, -66, 192], [5930, -122, 144]],
  // 움직이는 톱니 발판과 광산 승강기
  movers: [{ w: 86, at: t => [2448 + 26 * Math.sin(t * .9), -26] }, { w: 86, at: t => [2917 + 16 * Math.sin(t * 1.1 + 1), -12] }, { w: 84, lift: true, at: t => [3318, 95 + 95 * Math.max(-1, Math.min(1, Math.sin(t * .8) * 1.7))] },
    { w: 74, buoy: true, at: t => [4800, 8 + 2.5 * Math.sin(t * 1.6)] }, { w: 74, buoy: true, at: t => [5170, 8 + 2.5 * Math.sin(t * 1.6 + 2)] }],
  // 호수 위의 연료 고리
  rings: [[4590, -80], [4700, -110], [4960, -90], [5075, -120], [5330, -90], [5450, -110]],
  // 싸움터: x를 지나면 시작해요. lock 은 끝날 때까지 나갈 수 없는 범위, lv 는 끝나면 적어도 되는 레벨, waves 는 [종류, 재료] 묶음 중 하나씩 뽑아요
  fights: [
    { x: 360, y: 0, lock: [120, 760], lv: 2, waves: [[['mush'], ['mush'], ['mush'], ['snail']], [['snail'], ['snail'], ['mush'], ['mush']]] },
    { x: 820, y: 0, lock: [560, 1180], lv: 3, waves: [[['mush'], ['snail'], ['mush'], ['mush'], ['snail']]] },
    { x: 1260, y: 0, lock: [1040, 1640], lv: 4, waves: [[['snail', 'steel'], ['snail', 'steel']], [['snail', 'steel'], ['snail', 'steel'], ['snail', 'steel'], ['mush']]] },
    { x: 2120, y: 0, lock: [2014, 2408], lv: 5, waves: [[['mush'], ['mush'], ['boar'], ['mush']], [['boar', 'wood'], ['mush', 'wood'], ['mush', 'wood']]] },
    // 위쪽 길: 플라스틱 버섯과 황금 몬스터 (가두지 않아요)
    { route: 'up', x: 2590, y: 0, lv: 6, place: [['mush', 'plastic', 2690, 0], ['mush', 'plastic', 2780, 0], ['snail', 'plastic', 2850, 0], ['snail', 'gold', 2690, -66], ['mush', 'gold', 2860, -126], ['snail', 'gold', 3080, -170], ['mush', 'plastic', 3120, 0], ['snail', 'plastic', 3200, 0], ['mush', 'plastic', 3260, 0]] },
    // 아래쪽 길: 단단한 금속 무리와 나무 멧돼지
    { route: 'down', x: 2520, y: 190, lock: [2440, 2900], lv: 5, waves: [[['snail', 'steel'], ['snail', 'steel'], ['snail', 'steel'], ['snail', 'steel']]] },
    { route: 'down', x: 2960, y: 190, lock: [2820, 3300], lv: 6, waves: [[['boar', 'steel'], ['snail', 'steel'], ['snail', 'steel'], ['boar', 'wood']], [['boar', 'wood'], ['boar', 'wood'], ['snail', 'steel'], ['snail', 'steel']]] },
    { id: 'gate', x: 3620, y: 0, lock: [3430, 4030], lv: 7, waves: [[['snail', 'steel'], ['mush', 'plastic'], ['mush', 'plastic'], ['mush', 'wood'], ['snail', 'steel'], ['mush', 'wood']], [['boar', 'wood'], ['boar', 'steel'], ['mush', 'plastic'], ['snail', 'plastic'], ['mush'], ['mush'], ['mush', 'gold']]] },
    { x: 5740, y: 0, lock: [5580, 6230], lv: 8, waves: [[['mush'], ['mush'], ['mush'], ['mush', 'plastic'], ['boar']], [['boar', 'steel'], ['snail', 'steel'], ['mush', 'wood'], ['mush', 'plastic'], ['boar', 'wood'], ['mush', 'gold']]] },
  ],
};
