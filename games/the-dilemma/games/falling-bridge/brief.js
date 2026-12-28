/* 게임 설명: 한 번에 한 문장. 결과를 알려 주기 전에 먼저 묻는다.
   img: 배경, say: 문장, ask: 학생 기기에 나오는 두 답(ok가 정답)
   vo: 더빙 문장이 화면과 다를 때(설정에 따라 바뀌는 숫자를 뺀 문장). 문장을 고치면 voice/의 녹음도 다시 만든다
   board: 다리 전체 그림 { said: 다리마다 말한 사람 수, bar: 막힌 다리, cut: 끊어지는 다리 }, cross: 한 다리를 건너는 장면 */
(function () {
  'use strict';
  const demo = [{ k: 'stone', name: '돌다리', cap: 5, pot: 50 }, { k: 'iron', name: '쇠다리', cap: 4, pot: 48 }, { k: 'wood', name: '나무다리', cap: 3, pot: 45 }, { k: 'rope', name: '밧줄다리', cap: 2, pot: 36 }];
  const said = { stone: 3, iron: 4, wood: 2, rope: 3 }, wood = (n, stay) => ({ k: 'wood', name: '나무다리', cap: 4, n, ok: n <= 4, each: n <= 4 ? 60 / n : 0, stay });
  window.briefing = function (set) {
    return [
      { img: 'hero', say: '깊은 협곡 앞에 섰습니다. 같은 편은 없습니다.' },
      { img: 'far', say: '마지막에 코인이 가장 많은 한 사람이 이깁니다.' },
      { board: { b: demo }, say: '다리마다 버티는 인원과 걸린 코인이 다릅니다.' },
      { cross: wood(3, true), tag: ['4명까지', '60코인'], say: '세 명이 건너면 한 사람은 몇 코인을 얻을까요?', ask: ['20코인', '60코인'], ok: 0 },
      { cross: wood(3), say: '버티면 걸린 코인을 똑같이 나눕니다. 20코인씩입니다.' },
      { cross: wood(5, true), tag: ['4명까지', '60코인'], say: '다섯 명이 올라서면 어떻게 될까요?', ask: ['마지막에 온 한 명만 떨어진다', '다섯 명 모두 떨어진다'], ok: 1 },
      { cross: wood(5), say: '다리가 무너집니다. 그 위의 모두가 0코인입니다.' },
      { img: 'crowd', say: '건너기 전에, 어느 다리로 갈지 모두에게 말합니다. 직접 찾아가 자리를 나누세요.' },
      { board: { b: demo, said }, say: '앞 화면에는 몇 명이 말했는지만 나옵니다. 누가 말했는지는 나오지 않습니다.' },
      { img: 'hero', say: '그다음 실제로 건널 다리를 몰래 고릅니다. 약속을 지켜도, 어겨도 됩니다.' },
      { img: 'crowd', say: '다리가 하나도 무너지지 않으면, 누가 코인을 더 받을까요?', ask: ['약속을 지킨 사람 모두', '가장 비싼 다리를 건넌 사람'], ok: 0 },
      { board: { b: demo, said: { stone: 5, iron: 4, wood: 2, rope: 2 } }, say: `모두가 무사하면, 약속을 지킨 사람은 ${set.bonus}코인씩 더 받습니다.`, vo: '모두가 무사하면, 약속을 지킨 사람은 코인을 더 받습니다.', fx: 'good' },
      { board: { b: demo, bar: 'wood' }, say: '방금 건넌 다리는 바로 다음 라운드에 건널 수 없습니다.' },
      { board: { b: demo, cut: 'iron' }, say: '마지막 라운드에는 다리 하나가 끊어집니다. 자리는 모자라고, 코인은 세 배입니다.' },
      { recap: true, img: 'hero', say: '이제 점수 없는 연습 한 판을 해 봅니다.' }
    ];
  };
})();
