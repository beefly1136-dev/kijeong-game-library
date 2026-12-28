/* 큐브 세기, 반 전체용. 모두가 같은 더미를 보고 센다. 자기 기기에서는 돌려 볼 수 있다. */
(function (root) {
  'use strict';
  const SZ = [3, 4, 5, 6], base = D.puzzle({
    id: 'cube', sec: 90, max: 3, step: [1, 1, 1, 2, 2], head: '큐브는 모두 몇 개일까요', sub: '보이지 않는 곳도 바닥까지 채워져 있습니다', make: (rnd, lv) => Cubes.gen(SZ[lv], rnd), ok: (q, a) => a === q.count, give: (q, end) => ({ n: q.n, h: q.h, c: end ? q.count : null }), pick: a => a && a.a,
    view: s => ({ q: { n: s.q.n, h: s.q.h }, count: null, open: false, round: s.round, solved: false, dead: false, lock: 0 }), ans: q => `모두 ${q.count}개`,
    tv: (G, end) => { const h = G.q.h, top = Math.max(...h.map(r => Math.max(...r))); return `<canvas id="cc" width="1100" height="960"></canvas>${end ? `<ul class="lay">${D.range(top, z => `<li data-z="${z}"><span>${z + 1}층</span><b>${h.reduce((s, r) => s + r.filter(x => x > z).length, 0)}</b></li>`).join('')}</ul>` : ''}`; },
    frame(G, ms, T, end) { const c = T.$('#cc'); if (!c) return; const top = Math.max(...G.q.h.map(r => Math.max(...r))), f = Math.floor(ms / 1300), cut = end ? (f < top ? f + 1 : null) : null; if (end) document.querySelectorAll('.lay li').forEach((li, i) => li.classList.toggle('on', i <= f)); spin(c, G.q, cut, end ? 0 : 1); }
  });
  /* 앞 화면의 더미는 천천히 돈다 */
  function spin(c, q, cut, move) { c._q = q; c._cut = cut; c._mv = move; if (c._run) return; c._run = true; let a = .7, t0 = 0; const f = t => { if (!c.isConnected) return; requestAnimationFrame(f); const dt = Math.min(60, t - t0); t0 = t; if (c._mv) a += dt * .00028; const k = a.toFixed(3) + c._cut + c._q.count; if (c._k === k) return; c._k = k; Cubes.paint(c.getContext('2d'), c.width, c.height, c._q, a, c._cut, false); }; requestAnimationFrame(f); }
  if (!base) return; const demo = (q, cut, r) => ({ veil: 'none', html: D.tv(`<div class="pz pz-cube"><div id="q"><canvas id="cc" width="1100" height="960"></canvas></div><div class="ort2">${r}</div></div>`, 'brf'), go(T, on) { const c = T.$('#cc'); spin(c, q, null, cut ? 0 : 1); if (cut) { let i = 0; const f = () => { if (!on() || !c.isConnected) return; c._cut = i % 4 < 3 ? i % 4 + 1 : null; T.S.play('step'); i++; setTimeout(f, 1300); }; f(); } } }), Q = { n: 3, h: [[3, 2, 1], [2, 2, 1], [1, 1, 1]], count: 14 };
  root.GAME = Object.assign(base, {
    key: 'dc-cube', title: '큐브 세기', podium: D.pic('table'), hero: D.pic('cube'), vp: 'cube-', ask: ['어떤 방법으로 셌나요?', '층으로 센 사람과 줄로 센 사람의 방법을 견주어 보세요.'], real: '연습 점수는 지웁니다.',
    rules: [['세기', '큐브가 모두 몇 개인지 셉니다. 기기에서는 도형을 돌려 볼 수 있습니다.'], ['숨은 큐브', '보이지 않는 곳도 바닥까지 채워져 있습니다. 속이 빈 곳은 없습니다.'], ['오답', '틀리면 8초 동안 답을 낼 수 없습니다. 코인은 잃지 않습니다.'], ['코인', '맞히면 10코인입니다. 빨리 맞힌 사람은 더 얻습니다.']],
    brief: () => [
      { say: '큐브가 쌓여 있습니다. 모두 몇 개인지 세면 됩니다.', v: 'b0', img: D.pic('cube') },
      Object.assign(demo(Q, false, '<h1>돌려 본다</h1><p>내 기기에서 두 방향으로 돌릴 수 있습니다</p>'), { say: '모두가 같은 더미를 봅니다. 내 기기에서는 도형을 돌려 볼 수 있습니다.', v: 'b1' }),
      Object.assign(demo(Q, true, '<h1>숨은 큐브</h1><p>1층 9개, 2층 4개, 3층 1개</p>'), { say: '보이지 않는 곳도 바닥까지 채워져 있습니다. 한 층씩 나누어 세면 쉽습니다.', v: 'b2' }),
      { say: '맞히면 10코인. 빨리 맞힌 세 사람은 더 얻습니다. 틀리면 8초 동안 답을 낼 수 없습니다.', v: 'b3', veil: 'none', html: D.tv('<div class="tvc"><div class="hs3"><div class="plq2"><span>1등</span><b>15</b></div><div class="plq2"><span>2등</span><b>14</b></div><div class="plq2"><span>3등</span><b>13</b></div></div></div>', 'brf') },
      Object.assign(demo({ n: 3, h: [[2, 2, 1], [2, 1, 1], [1, 1, 0]], count: 11 }, false, '<h1>몇 개일까요</h1>'), { say: '그럼 이 더미는 몇 개일까요?', v: 'b4', ask: ['8개', '11개'], ok: 1 }),
      { say: '11개입니다. 1층에 여덟 개, 2층에 세 개입니다. 서두르되, 숨은 것을 잊지 마세요.', v: 'b5', recap: true, img: D.pic('cube') }
    ]
  });
})(typeof window !== 'undefined' ? window : globalThis);
