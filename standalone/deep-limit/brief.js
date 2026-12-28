/* 게임 설명: 한 번에 한 문장. 결과를 알려 주기 전에 먼저 묻는다.
   v: 더빙 파일(voice/이름.mp3, 문장을 고치면 art/voice.py로 다시 만든다), img: 배경, say: 문장, ask: 학생 기기에 나오는 두 답(ok가 정답),
   dive: 내려가는 화면 [처음 수심, 나중 수심], pods: 올라가는 캡슐 수, keys: 두 선택 그림, on: 그림 위에 얹는 글자 [글, x%, y%, 종류] */
(function () {
  'use strict';
  window.briefing = function (set) {
    return [
      { v: 'aboard', img: 'hero', note: '설명 음성은 AI로 만들었습니다', say: '모두 한 잠수정을 타고 깊은 바다로 내려갑니다.' },
      { v: 'winner', img: 'surface', say: '마지막에 코인이 가장 많은 한 사람이 이깁니다.' },
      { v: 'deeper', dive: [2, 5], pods: 1, on: [['+5', 34, 34, 'big']], say: '깊이 내려갈수록 코인이 커집니다. 수심 5에서 올라가면 5코인입니다.', fx: 'sink' },
      { v: 'limit', dive: [5, 6], crush: true, say: '하지만 잠수정에는 한계가 있습니다. 한계에 닿는 순간 부서집니다.', fx: 'sink' },
      { v: 'ask-broke', img: 'wreck', say: '부서질 때 안에 있던 사람은 이번 라운드에 몇 코인을 얻을까요?', ask: ['내려온 만큼 얻는다', '하나도 얻지 못한다'], ok: 1 },
      { v: 'broke', img: 'wreck', on: [['0', 24, 40, 'big hot']], say: '하나도 얻지 못합니다. 지난 라운드까지 모은 코인은 그대로입니다.', fx: 'bad' },
      { v: 'range', img: 'clue', say: '한계는 3부터 10 가운데 하나입니다. 라운드마다 바뀌고, 아무도 모릅니다.' },
      { v: 'clue', img: 'clue', on: [['한계는 7이 아니다', 50, 40, 'tag']], say: '대신 한 사람이 단서를 하나씩 받습니다. 단서는 언제나 참입니다.' },
      { v: 'ask-clue', img: 'clue', on: [['한계는 7이 아니다', 50, 40, 'tag']], say: '이 단서는 무슨 뜻일까요?', ask: ['7에 닿아서 부서지지는 않는다', '7까지는 안전하다'], ok: 0 },
      { v: 'means', img: 'clue', on: [['한계는 7이 아니다', 50, 40, 'tag']], say: '7이 한계는 아니라는 뜻입니다. 그보다 얕은 곳에서 부서질 수는 있습니다.' },
      { v: 'kinds', img: 'clue', on: [['7이 아니다', 32, 26, 'tag'], ['6 이상이다', 68, 26, 'tag'], ['9 이하이다', 32, 48, 'tag'], ['7이다', 68, 48, 'tag']], say: '단서는 네 가지입니다. 한계를 바로 알려 주는 단서는 아주 드뭅니다.' },
      { v: 'hold', img: 'clue', on: [['누르고 있는 동안만', 50, 40, 'tag']], say: '단서는 아래쪽 단추를 누르고 있는 동안만 보입니다. 손을 떼면 바로 사라집니다.' },
      { v: 'swap', img: 'inside', on: [[`${Engine.count(set.swaps)}까지`, 50, 28, 'tag']], say: '기기에서 할 말을 정하면, 다른 한 사람과 자동으로 말을 맞바꿉니다.' },
      { v: 'lie', img: 'inside', say: '받은 단서를 그대로 말해도 되고, 지어내서 말해도 됩니다.' },
      { v: 'truth', img: 'surface', on: [['+1', 13, 34, 'big']], say: '단서를 그대로 말하면, 들은 사람이 살아 돌아올 때 나도 1코인을 얻습니다.', fx: 'good' },
      { v: 'fake', img: 'wreck', on: [['+2', 24, 40, 'big hot']], say: '지어낸 말을 하면, 들은 사람이 부서질 때 내가 2코인을 얻습니다.', fx: 'bad' },
      { v: 'word-lost', img: 'wreck', say: '하지만 내가 부서지면, 말로 얻은 코인도 사라집니다.' },
      { v: 'reveal', img: 'inside', say: '라운드가 끝나면, 누가 내게 지어낸 말을 했는지 기기에 나옵니다.' },
      { v: 'choose', img: 'hero', keys: true, say: '그다음 수심마다 몰래 고릅니다. 올라갈까요, 더 내려갈까요?' },
      ...(set.mid ? [{ v: 'mid-' + set.mid, dive: [set.mid - 1, set.mid], say: `수심 ${set.mid}에서 멈춰 단서를 한 번 더 교환합니다. 먼저 올라온 사람도 참여합니다.`, fx: 'sink' }] : []),
      { v: 'gem', img: 'gem', on: [[`보물 ${set.pot}코인`, 50, 24, 'tag']], say: '가장 깊은 곳에서 살아 나온 사람은 보물을 더 얻습니다. 여럿이면 나눠 갖습니다.', fx: 'good' },
      { v: 'last', img: 'hero', say: '마지막 라운드에는 코인과 보물이 모두 두 배입니다.' },
      { v: 'practice', recap: true, img: 'hero', say: '이제 점수 없는 연습 한 판을 해 봅니다.' }
    ];
  };
})();
