/* '데블스 플랜' 탭의 게임. 이름은 dp/g/의 정의와 같다.
   old: 원작 규칙 그대로 소수가 겨루는 게임(dp/). 반에서는 여러 판으로 나뉜다. all: 반 전체가 한 판에서 겨루게 고친 게임(dpc/) */
(function () {
  const old = [
    ['cube', '큐브 세기', '혼자부터 8명까지'],
    ['rect', '네모세기', '혼자부터 8명까지'],
    ['symmetry', '대칭 퍼즐', '혼자부터 8명까지'],
    ['fence', '울타리 치기', '혼자부터 8명까지'],
    ['code', '비밀코드', '혼자부터 4명까지'],
    ['flags', '만국기', '혼자부터 4명까지'],
    ['memory', '기억 포커', '2명부터 8명까지'],
    ['hitstay', 'HIT, STAY', '4명부터 6명까지'],
    ['sniper', '저격 홀덤', '4명부터 6명까지'],
    ['hilow', '수식 하이 로우', '4명부터 8명까지'],
    ['heavy', '무거운 13', '3명부터 8명까지'],
    ['gradation', '그라데이션', '2명부터 3명까지'],
    ['roulette', '러시안 룰렛', '4명부터 6명까지'],
    ['piggy', '돼지 저금통', '3명부터 4명까지'],
    ['word', '히든워드', '2명부터 6명까지'],
    ['light', '수식 신호등', '2명'],
    ['omok', '포인트 오목', '2명'],
    ['wall', '벽바둑 2', '2명부터 3명까지'],
    ['janggi', '카드 장기', '2명'],
    ['link', '컬러 링크', '2명'],
    ['tower', '수식의 탑', '혼자부터 6명까지']
  ], all = [
    ['roulette', '러시안 룰렛'],
    ['word', '히든워드'],
    ['gradation', '그라데이션'],
    ['omok', '포인트 오목'],
    ['cube', '큐브 세기'],
    ['code', '비밀코드'],
    ['symmetry', '대칭 퍼즐'],
    ['flags', '만국기']
  ];
  window.DEVIL = {
    old: old.map(([g, name, size]) => ({ id: 'dp/' + g, g, name, size, key: 'dp-' + g, src: 'dp/index.html', img: `dp/img/${g}.webp` })),
    all: all.map(([g, name]) => ({ id: 'dpc/' + g, g, name, size: '4명부터', key: 'dc-' + g, src: 'dpc/index.html', img: `dp/img/${g}.webp` }))
  };
})();
