// 레인 경주형 오락기 공통 틀 (전구 켜기, 냄비 끓이기, 로봇 조립, 도시락)
// 모두 같은 순서의 문제를 각자 자기 속도로 풀고, 목표에 먼저 닿으면 이긴다.
(function () {
  DA.GAMES = DA.GAMES || [];

  // 정답·오답 연출 (다른 게임에서도 같이 씀)
  DA.cheer = (laneEl, pts, streak, at, ms) => {
    DA.sfx(streak >= 3 ? 'combo' : 'ok');
    DA.fx.bump(laneEl, 'hitgood');
    const sc = laneEl && laneEl.querySelector('.sc');
    DA.fx.float(sc || laneEl, '+' + pts, '#ffe14d', 42);
    if (at) { DA.fx.burst(at, { n: 22, spread: 150 }); DA.fx.burst(at, { emoji: ['⭐', '✨', '💥'], n: 6, spread: 120, size: 12 }); }
    if (ms !== undefined) DA.fx.praise(laneEl.querySelector('.qa') || laneEl, ms);
    if (streak >= 3) DA.fx.float(laneEl.querySelector('.who') || laneEl, `${streak} COMBO!`, '#ff6b6b', 36);
  };
  DA.boo = (laneEl) => {
    DA.sfx('bad');
    DA.fx.bump(laneEl, 'hitbad');
    DA.fx.stamp(laneEl.querySelector('.qa') || laneEl, '✖ 땡!', '#e63946', 64);
    DA.fx.shake();
  };
  DA.whoHTML = (pl, i, expr, size, score, streak) =>
    `<div class="who"><div class="${expr === 'oops' ? 'wob' : expr === 'happy' ? 'jump' : ''}">${DA.avatar(pl.char, expr, size)}</div>
      <div class="pn">${i + 1}P ${pl.char.name}</div><div class="sc">${score}</div>${streak >= 3 ? `<span class="combo">${streak}콤보</span>` : ''}</div>`;

  DA.laneRace = function (ctx, game, cfg) {
    const P = ctx.players.length;
    const types = cfg.types || ['객관식', 'OX'];
    const area = cfg.area === '섞기' ? (ctx.area === '섞기' ? '섞기' : ctx.area) : cfg.area;
    const qs = DA.pick(area, types, 14);
    const LIMIT = cfg.timeLimit || 90000;
    const t0 = DA.gameTime;
    let finished = 0, ended = false;

    const st = ctx.players.map((pl, i) => ({
      i, pl, val: 0, qi: 0, lock: false, shownAt: 0, done: false, finishAt: 0, place: 0,
      score: 0, correct: 0, wrong: 0, misses: [], streak: 0, q: null, v: null, mark: null, gained: -1, face: 'idle',
    }));

    DA.setBg(cfg.bg);
    DA.show(`<div class="game soft hall-${game.hall}">${DA.hud(game)}
      <div class="lanes n${P}">${st.map((s) => `<div class="lane" id="lane${s.i}" style="--pc:${DA.PCOLORS[s.i]}"></div>`).join('')}</div></div>`);

    function setQ(s) {
      s.q = qs[s.qi % qs.length];
      s.v = DA.view(s.q);
      s.mark = null; s.lock = false;
      s.shownAt = DA.gameTime;
      draw(s);
    }
    function draw(s) {
      const el = DA.$('#lane' + s.i);
      const keys = DA.keysOf(s.i);
      let html = `${DA.whoHTML(s.pl, s.i, s.face, P === 3 ? 60 : 80, s.score, s.streak)}
        <div class="qa"><div class="qtext">${DA.esc(DA.qText(s.q))}</div>${DA.optsHTML(s.v, keys, s.mark)}</div>
        <div class="track">${cfg.track(s.val, s.done, s.gained)}</div>`;
      if (s.done) html += `<div class="donebox">${DA.avatar(s.pl.char, 'win', 80)} ${s.place}등 골인!</div>`;
      el.innerHTML = html;
      el.classList.toggle('stun', s.lock && !s.done);
      el.classList.toggle('fever', s.streak >= 5 && !s.done);
      s.gained = -1;
    }

    DA.handler = (p, c) => {
      const s = st[p];
      if (!s || s.done || s.lock || ended) return;
      if (s.v.off[c]) return;
      const ms = DA.gameTime - s.shownAt;
      const el = DA.$('#lane' + s.i);
      if (c === s.v.correct) {
        s.correct++; s.streak++;
        const fever = s.streak >= 5;
        const pts = (100 + Math.round(50 * Math.max(0, 1 - ms / 8000)) + (s.streak >= 3 ? 20 : 0)) * (fever ? 2 : 1);
        if (s.streak === 5) { DA.fx.banner(`${s.i + 1}P FEVER ×2!`, { cls: 'small fever', color: '#ff4d6d', ms: 1100, sfx: 'combo' }); DA.fx.flash(DA.PCOLORS[s.i], 250); }
        s.score += pts;
        s.gained = s.val;
        s.val = Math.min(cfg.max, s.val + cfg.gain(ms, s));
        s.face = 'happy';
        if (s.val >= cfg.max) {
          s.done = true; s.finishAt = DA.gameTime; s.place = ++finished;
          draw(s);
          DA.sfx('win');
          DA.fx.banner(`${s.i + 1}P ${s.place}등 골인!`, { cls: 'small', color: DA.PCOLORS[s.i], ms: 1200, sfx: false });
          DA.fx.burst(el, { n: 40, spread: 260 });
          if (s.place === 1) DA.fx.confetti(40);
          if (finished === 1) DA.after(900, () => end('FINISH!'));
        } else {
          s.qi++; setQ(s);
          DA.cheer(el, pts, s.streak, el.querySelector('.track'), ms);
        }
      } else {
        s.wrong++; s.streak = 0; s.face = 'oops';
        s.misses.push({ text: DA.qText(s.q), answer: s.v.answer });
        s.lock = true; s.mark = { good: s.v.correct, bad: c };
        draw(s); DA.boo(el);
        DA.after(1500, () => { if (!s.done && !ended) { s.face = 'idle'; s.qi++; setQ(s); } });
      }
    };

    DA.loopFn = () => {
      if (ended) return;
      const left = Math.max(0, LIMIT - (DA.gameTime - t0));
      DA.setTime(left, LIMIT);
      if (left <= 0) end('TIME UP!');
    };

    function end(text) {
      if (ended) return;
      ended = true;
      DA.finish(text, () => ctx.end(st.map((s) => ({
        score: s.score, correct: s.correct, wrong: s.wrong, misses: s.misses,
        rank: s.done ? 1e9 - s.finishAt : s.val * 1e5 + s.score,
        note: s.done ? `${s.place}등으로 ${cfg.doneText}` : `${cfg.progressText(s.val)}`,
      }))), text === 'TIME UP!' ? '#ff6b6b' : undefined);
    }

    st.forEach(setQ);
  };
})();
