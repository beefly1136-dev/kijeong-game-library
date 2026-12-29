/* 비밀코드, 반 전체용. 버저 대신 모두가 동시에 풀고, 먼저 푼 순서대로 더 얻는다. */
(function (root) {
  'use strict';
  const conds = qs => `<ol class="conds">${qs.map(q => `<li>${q.s || q}</li>`).join('')}</ol>`, base = D.puzzle({
    id: 'code', sec: 150, max: 2, step: [0, 0, 1, 1, 1], head: '네 글자를 찾으세요', sub: '모든 조건에 맞는 코드는 하나뿐입니다', make: (rnd, lv) => Code.gen(lv, rnd), ok: (q, a) => a === q.ans, give: (q, end) => ({ C: q.C, qs: q.qs.map(x => x.s), ans: end ? q.ans : null }), pick: a => a,
    view: s => ({ C: s.q.C, qs: s.q.qs, ans: null, turn: null, out: false, ok: false }), ans: q => `정답은 ${[...q.ans].join(' ')}`,
    tv: (G, end) => brd(G.q.C, end ? G.q.ans : '') + conds(G.q.qs)
  });
  if (!base) return; const brd = (C, on) => Code.board(C).replace(/<div class="k (c\d)"><b>(\w)<\/b>/g, (_, c, l) => `<div class="k ${c}${on.includes(l) ? ' on' : ''}"><b>${l}</b>`);
  const C0 = D.range(26, i => [[0, 0], [1, 1], [2, 2], [3, 3], [4, 4], [0, 1], [1, 2], [2, 0], [3, 1], [0, 3], [4, 2], [1, 0], [2, 4]][i % 13]), slots = a => `<div class="slots">${D.range(4, i => `<b class="${a[i] ? 'f' : ''}">${a[i] || ''}</b>`).join('')}</div>`, demo = (h) => ({ veil: 'none', html: D.tv(`<div class="tvc cod">${h}</div>`, 'brf') });
  root.GAME = Object.assign(base, {
    key: 'dc-code', title: '비밀코드', podium: D.pic('table'), hero: D.pic('code'), vp: 'code-', ask: ['어떤 조건부터 살펴보았나요?', '경우를 가장 많이 줄여 준 조건이 무엇이었는지 이야기해 보세요.'], real: '연습 점수는 지웁니다.',
    rules: [['카드 26장', 'A는 1, B는 2, Z는 26입니다. 카드마다 색과 모양이 있습니다.'], ['코드', '알파벳 순서로 놓인 네 글자입니다. 모든 조건에 맞는 코드는 하나뿐입니다.'], ['오답', '틀리면 8초 동안 답을 낼 수 없습니다. 코인은 잃지 않습니다.'], ['코인', '맞히면 10코인입니다. 빨리 맞힌 사람은 더 얻습니다.']],
    brief: () => [
      { say: '금고를 여는 코드는 알파벳 네 글자입니다.', v: 'b0', img: D.pic('code') },
      Object.assign(demo(brd(C0, '')), { say: '카드는 스물여섯 장. A는 1, B는 2, Z는 26입니다. 카드마다 색과 모양이 있습니다.', v: 'b1' }),
      Object.assign(demo(slots('BEHK') + '<p class="big">2 + 5 + 8 + 11 = 26</p>'), { say: '네 글자는 알파벳 순서로 놓습니다. 글자가 B, E, H, K라면 네 숫자의 합은 26입니다.', v: 'b2' }),
      Object.assign(demo(conds(['네 숫자의 합 = 26', '첫째 + 둘째 = 7', '색은 모두 3가지'])), { say: '조건이 몇 개 나옵니다. 모든 조건에 맞는 코드는 하나뿐입니다.', v: 'b3' }),
      Object.assign(demo('<div class="hs3"><div class="plq2"><span>1등</span><b>15</b></div><div class="plq2"><span>2등</span><b>14</b></div><div class="plq2"><span>3등</span><b>13</b></div></div>'), { say: '맞히면 10코인. 빨리 맞힌 세 사람은 더 얻습니다. 틀리면 8초 동안 답을 낼 수 없습니다.', v: 'b4' }),
      Object.assign(demo(slots('') + '<p class="big">첫째 + 둘째 = 3</p>'), { say: '첫 번째 글자와 두 번째 글자의 숫자를 더하면 3입니다. 두 글자를 알 수 있을까요?', v: 'b5', ask: ['A와 B다', '알 수 없다'], ok: 0 }),
      { say: 'A와 B입니다. 더해서 3이 되는 두 수는 1과 2뿐입니다. 이렇게 하나씩 좁혀 가면 됩니다.', v: 'b6', recap: true, img: D.pic('code') }
    ]
  });
})(typeof window !== 'undefined' ? window : globalThis);
