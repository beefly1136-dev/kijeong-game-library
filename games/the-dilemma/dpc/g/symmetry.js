/* 대칭 퍼즐, 반 전체용. 라운드마다 도형 하나를 모두가 함께 푼다. */
(function (root) {
  'use strict';
  const base = D.puzzle({
    id: 'symmetry', sec: 120, max: 2, step: [0, 0, 1, 1, 1], head: '모두 붙여 대칭을 만드세요', sub: '돌릴 수는 있지만 뒤집을 수는 없습니다', make: (rnd, lv) => Sym.gen(lv, rnd), ok: (q, a) => Array.isArray(a) && Sym.check(q, a), give: (q, end) => end ? { p: q.p, at: q.at } : { p: q.p }, pick: a => a && a.a && a.a[0],
    view: s => ({ q: [{ p: s.q.p }], open: false, solved: false, dead: false, lock: 0, round: s.round }), ans: () => '이렇게 놓으면 대칭입니다',
    tv: (G, end) => end ? grid(G.q, G.q.at) : pieces(G.q.p)
  });
  if (!base) return; const svg = (a, i, z) => { const w = Math.max(...a.map(c => c[0])) + 1, h = Math.max(...a.map(c => c[1])) + 1; return `<svg class="pcv" viewBox="-.1 -.1 ${w + .2} ${h + .2}" style="width:${(w + .2) * z}px;height:${(h + .2) * z}px">${a.map(([x, y]) => `<rect class="p${i}" x="${x + .03}" y="${y + .03}" width=".94" height=".94" rx=".1"/>`).join('')}</svg>`; };
  const pieces = p => `<div class="pcs3">${p.map((a, i) => svg(a, i, p.length > 2 ? 62 : 78)).join('')}</div>`;
  /* 정답: 대칭축을 함께 긋는다. 만들 때 세로축으로 만들었으므로 x = 3이 축이다 */
  const grid = (q, at, ax) => { const c = Sym.cells(q, at), Y = c.map(k => k[1]), y0 = Math.min(...Y) - .6, y1 = Math.max(...Y) + 1.6, h = y1 - y0; return `<svg class="pcv ans3" viewBox="-.6 ${y0} 8.2 ${h}" style="width:${Math.min(620, 480 / h * 8.2)}px">${c.map(([x, y, i]) => `<rect class="p${i} in${i}" x="${x + .03}" y="${y + .03}" width=".94" height=".94" rx=".1"/>`).join('')}${ax === false ? '' : `<path class="axs" d="M3.500 ${y0 + .1}V${y1 - .1}"/>`}</svg>`; };
  const Q = { p: [[[0, 0], [1, 0], [0, 1], [0, 2]], [[0, 0], [1, 0], [1, 1], [1, 2]]], at: [{ x: 1, y: 1, r: 0 }, { x: 3, y: 1, r: 0 }] }, L = [[0, 0], [0, 1], [0, 2], [1, 2]], demo = h => ({ veil: 'none', html: D.tv(`<div class="tvc">${h}</div>`, 'brf') });
  /* 설명용 도형: 왼쪽 네 칸과 오른쪽 네 칸이 만나는 좌우 대칭 */
  const show = (cells, ax) => { const X = cells.map(c => c[0]), Y = cells.map(c => c[1]), x0 = Math.min(...X), x1 = Math.max(...X) + 1, y0 = Math.min(...Y), y1 = Math.max(...Y) + 1; return `<svg class="pcv ans3" viewBox="${x0 - .5} ${y0 - .5} ${x1 - x0 + 1} ${y1 - y0 + 1}" style="height:360px">${cells.map(([x, y, i]) => `<rect class="p${i} in${i}" x="${x + .03}" y="${y + .03}" width=".94" height=".94" rx=".1"/>`).join('')}${ax ? `<path class="axs" d="M${ax} ${y0 - .4}V${y1 + .4}"/>` : ''}</svg>`; };
  const A = [[1, 0, 0], [0, 1, 0], [1, 1, 0], [1, 2, 0], [2, 0, 1], [2, 1, 1], [3, 1, 1], [2, 2, 1]];
  root.GAME = Object.assign(base, {
    key: 'dc-symmetry', title: '대칭 퍼즐', podium: D.pic('table'), hero: D.pic('symmetry'), vp: 'symmetry-', ask: ['어떤 모양을 먼저 떠올렸나요?', '우리 주변에서 대칭으로 만든 물건을 찾아보세요.'], real: '연습 점수는 지웁니다.',
    rules: [['붙이기', '조각을 모두 써서 한 덩어리로 붙입니다. 조각끼리 겹치면 안 됩니다.'], ['대칭', '반으로 접었을 때 양쪽이 정확히 겹쳐야 합니다. 접는 방향은 자유입니다.'], ['돌리기만', '조각 둘레의 고리를 잡고 돌리면 돌아갑니다. 뒤집을 수는 없습니다.'], ['코인', '맞히면 10코인입니다. 빨리 맞힌 사람은 더 얻습니다. 틀리면 8초 동안 기다립니다.']],
    brief: () => [
      { say: '흩어진 조각으로 대칭 도형 하나를 만듭니다.', v: 'b0', img: D.pic('symmetry') },
      Object.assign(demo(show(A, 2)), { say: '조각을 모두 써서 한 덩어리로 붙입니다. 반으로 접었을 때 양쪽이 정확히 겹쳐야 합니다.', v: 'b1' }),
      Object.assign(demo(`<div class="turn4">${[0, 1, 2, 3].map(r => svg(Sym.rot(L, r), 0, 74)).join('')}</div>`), { say: '조각은 돌릴 수 있습니다. 하지만 뒤집을 수는 없습니다.', v: 'b2' }),
      Object.assign(demo('<div class="how"><div><b>1</b>판으로 끌어다 놓는다</div><div><b>2</b>고리를 잡고 돌린다</div><div><b>3</b>끌어서 옮긴다</div></div>'), { say: '조각을 판으로 끌어다 놓습니다. 둘레의 고리를 잡고 돌리면, 조각이 돌아갑니다.', v: 'b3' }),
      Object.assign(demo('<div class="hs3"><div class="plq2"><span>1등</span><b>15</b></div><div class="plq2"><span>2등</span><b>14</b></div><div class="plq2"><span>3등</span><b>13</b></div></div>'), { say: '맞히면 10코인. 빨리 맞힌 세 사람은 더 얻습니다. 틀리면 8초 동안 답을 낼 수 없습니다.', v: 'b4' }),
      Object.assign(demo(show([[0, 0, 0], [1, 0, 0], [1, 1, 0], [2, 1, 1], [2, 2, 1], [3, 2, 1]])), { say: '이 도형을 반으로 접으면 양쪽이 겹칠까요?', v: 'b5', ask: ['겹친다', '겹치지 않는다'], ok: 1 }),
      { say: '겹치지 않습니다. 반 바퀴 돌리면 같아지지만, 접으면 어긋납니다. 접어서 겹쳐야 대칭입니다.', v: 'b6', recap: true, img: D.pic('symmetry') }
    ]
  });
})(typeof window !== 'undefined' ? window : globalThis);
