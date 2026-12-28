// 오락기들이 같이 쓰는 정답·오답 연출과 캐릭터 카드
(function () {
  DA.GAMES = DA.GAMES || [];

  // 정답·오답 연출 (다른 게임에서도 같이 씀)
  DA.cheer = (laneEl, pts, streak, at, ms) => {
    DA.sfx(streak >= 3 ? 'combo' : 'ok');
    DA.fx.bump(laneEl, 'hitgood');
    const sc = laneEl && laneEl.querySelector('.sc');
    const p = DA.fx.pos(at || sc || laneEl);
    DA.fx.float(p, '+' + pts, '#ffe14d', 42);
    if (at) { DA.fx.burst(p, { n: 14, spread: 130 }); DA.fx.hit(p, '#ffd23f', streak >= 3 ? 2 : 1); }
    DA.fx.chain(streak);
    if (ms !== undefined) DA.fx.praise(laneEl.querySelector('.qa') || laneEl, ms);
    // 콤보 수는 카드의 배지에 늘 보이므로, 큰 글자는 3콤보와 5의 배수에서만
    if (streak === 3 || (streak > 0 && streak % 5 === 0)) DA.fx.float({ x: p.x, y: p.y - 50 }, `${streak} COMBO!`, '#ff6b6b', 36);
  };
  DA.boo = (laneEl) => {
    DA.sfx('bad');
    DA.fx.bump(laneEl, 'hitbad');
    DA.fx.stamp(laneEl.querySelector('.qa') || laneEl, '✖ 땡!', '#e63946', 64);
    DA.fx.shake(); DA.fx.edge('#ff4d6d');
  };
  DA.whoHTML = (pl, i, expr, size, score, streak) =>
    `<div class="who"><div class="${expr === 'oops' ? 'wob' : expr === 'happy' ? 'jump' : ''}">${DA.avatar(pl.char, expr, size)}</div>
      <div class="pn">${i + 1}P ${pl.char.name}</div><div class="sc">${score}</div>${streak >= 3 ? `<span class="combo">${streak}콤보</span>` : ''}</div>`;
})();
