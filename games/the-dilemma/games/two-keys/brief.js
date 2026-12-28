/* 게임 설명: 한 번에 한 문장. 결과를 알려 주기 전에 먼저 묻는다.
   v: 더빙 파일(voice/이름.mp3, 문장을 고치면 art/voice.py로 다시 만든다), img: 배경, say: 문장, ask: 학생 기기에 나오는 두 답(ok가 정답), gate: 모두의 문 [처음, 나중], keys: 두 열쇠 그림, on: 그림 위에 얹는 글자 [글, x%, y%, 종류] */
(function () {
  'use strict';
  window.briefing = function (set) {
    const k = Engine.limit({ set }), c = Engine.count(k);      /* 대가를 치르는 횟수는 라운드 수에 따라 달라진다 */
    const a = [
      { v: 'trapped', img: 'hero', say: '얼어붙은 시설에 갇혔습니다. 같은 편은 없습니다.' },
      { v: 'winner', img: 'exit', say: '마지막에 코인이 가장 많은 한 사람이 이깁니다.' },
      { v: 'partner', img: 'crowd', say: '라운드마다 직접 짝을 찾습니다. 같은 사람과 연달아 짝이 될 수는 없습니다.' },
      { v: 'box', img: 'box', say: '짝마다 코인 상자를 하나 받습니다. 열쇠는 한 사람이 하나씩 가집니다.' },
      { v: 'promise', img: 'pair', say: '먼저 마주 보고 이야기합니다. 어떤 약속이든 할 수 있습니다.' },
      { v: 'choose', img: 'box', keys: true, say: '그다음 각자 몰래 고릅니다. 함께 돌릴까요, 빼돌릴까요?' },
      { v: 'ask-both', img: 'box', on: [['16코인', 52, 26, 'tag']], say: '16코인이 든 상자입니다. 둘 다 함께 돌리면 어떻게 될까요?', ask: ['8코인씩 나눈다', '먼저 돌린 사람이 다 갖는다'], ok: 0 },
      { v: 'both', img: 'both', on: [['+8', 17, 40, 'big'], ['+8', 87, 40, 'big']], say: '똑같이 8코인씩 나눕니다.', fx: 'good' },
      { v: 'ask-take', img: 'box', on: [['16코인', 52, 26, 'tag']], say: '한 명만 몰래 빼돌리면 어떻게 될까요?', ask: ['둘 다 아무것도 얻지 못한다', '빼돌린 사람이 다 갖는다'], ok: 1 },
      { v: 'take', img: 'take', on: [['0', 10, 40, 'big'], ['+16', 90, 38, 'big hot']], say: '빼돌린 사람이 16코인을 다 갖습니다. 함께 돌린 사람은 얻지 못합니다.', fx: 'bad' },
      { v: 'lost', img: 'lost', on: [['0', 12, 40, 'big'], ['0', 90, 40, 'big']], say: '둘 다 빼돌리면 코인은 그대로 사라집니다.', fx: 'ice' },
      { v: 'secret', img: 'pair', say: '누가 빼돌렸는지는 짝만 압니다. 말할지 숨길지는 스스로 정합니다.' },
      { v: 'door', gate: [0, .55], say: '함께 돌린 사람이 많을수록 모두의 문이 더 열립니다.', fx: 'door' },
      { v: 'ask-shut', img: 'shut', say: '끝내 문이 열리지 않으면, 누가 가장 많이 잃을까요?', ask: ['코인을 빼돌린 사람', '함께 돌린 사람'], ok: 0 },
      { v: 'shut', img: 'shut', say: '빼돌린 코인은 전부 사라집니다. 나머지 코인도 모두 절반이 됩니다.', fx: 'ice' },
      { v: 'toll-' + k, img: 'toll', say: `문이 열려도, ${c} 이상 빼돌린 사람은 빼돌린 코인의 절반을 두고 나갑니다.`, fx: 'bad' },
      { v: set.record ? 'last' : 'last-hidden', img: 'wall', say: set.record ? '마지막 라운드에는 상자가 두 배가 되고, 모두의 기록이 공개됩니다.' : '마지막 라운드에는 상자가 두 배가 됩니다.' },
      { v: 'practice', recap: true, img: 'hero', say: '이제 점수 없는 연습 한 판을 해 봅니다.' }
    ];
    return a;
  };
})();
