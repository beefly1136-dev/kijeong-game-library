// 가정관 5. 문제 폭탄 돌리기: 폭탄을 든 사람이 문제를 맞혀야 다음 사람에게 넘길 수 있다. 터지면 목숨 -1.
(function () {
  DA.GAMES = DA.GAMES || [];
  const LIVES = 3, LIMIT = 100000;
  const game = {
    id: 'bomb', name: '문제 폭탄 돌리기', hall: '가정', hallName: '가정관', icon: '💣',
    desc: '폭탄을 든 사람은 문제를 맞혀야 넘길 수 있어요!',
    howto: ['째깍째깍 폭탄이 한 사람 앞에 놓여요. 폭탄을 든 사람만 문제가 나와요. 제한 시간 안에 못 넘기면 바로 펑!', '내 키 3개로 정답을 고르면 폭탄이 다음 사람에게 휙! 틀리면 1초 멈추고 다른 문제가 나와요.', `언제 터질지 아무도 몰라요! 터질 때 들고 있으면 ❤️ -1. 목숨 ${LIVES}개를 다 잃으면 탈락, 끝까지 남으면 승리!`],
    eligible: (area) => (area === '가정' || area === '섞기') && DA.count(area === '섞기' ? '섞기' : '가정', ['객관식']) >= 12,
    play(ctx) {
      const area = ctx.area === '섞기' ? '섞기' : '가정';
      const qs = DA.pick(area, ['객관식'], 40).filter((q) => q.text.length <= 60);
      const solo = ctx.players.length === 1;
      const seats = ctx.players.map((pl, i) => ({ i, pl, cpu: false }));
      if (solo) seats.push({ i: 1, pl: { char: DA.HOST }, cpu: true });
      const N = seats.length;
      const POS = N === 2 ? [[240, 400], [1040, 400]] : [[240, 520], [1040, 520], [640, 210]];
      const t0 = DA.gameTime;
      let ended = false, holder = Math.floor(Math.random() * N), qi = 0, q = null, v = null, lock = 0, fuseEnd = 0, fuseLen = 1, paused = true, cpuT = null, lastTick = 0, outN = 0, turnEnd = 0, turnLen = 7000;
      seats.forEach((s) => Object.assign(s, { lives: LIVES, out: false, outAt: 0, correct: 0, wrong: 0, passes: 0, booms: 0, misses: [] }));

      DA.setBgArt('game-party', 'radial-gradient(ellipse at 50% 60%, #ffe2b8, #f0a868 55%, #9b5a3c)');
      DA.show(`<div class="game soft hall-${game.hall} bmfield">${DA.hud(game)}
        <div class="bmtable"></div>
        ${seats.map((s) => `<div class="bmseat" id="bs${s.i}" style="left:${POS[s.i][0]}px;top:${POS[s.i][1]}px;--pc:${s.cpu ? '#7BC47F' : DA.PCOLORS[s.i]}"></div>`).join('')}
        <div class="bmbomb" id="bomb">${DA.art('bomb', 120, '💣')}<i class="bmspark"></i><div class="bmfuse"><b id="bfuse"></b></div></div>
        <div class="bmq" id="bmq"></div></div>`);

      function drawSeat(s, expr) {
        const hold = s.i === holder && !s.out;
        DA.$('#bs' + s.i).className = 'bmseat' + (hold ? ' hold' : '') + (s.out ? ' out' : '');
        DA.$('#bs' + s.i).innerHTML = `<div class="bmav">${DA.avatar(s.pl.char, s.out ? 'oops' : expr || (hold ? 'oops' : 'idle'), 104)}</div>
          <b>${s.cpu ? '거북이 할아버지' : `${s.i + 1}P ${s.pl.char.name}`}</b>
          <div class="bmhearts">${Array.from({ length: LIVES }, (_, k) => `<span class="${k < s.lives ? '' : 'lost'}">${DA.art('heart', 26, '❤️')}</span>`).join('')}</div>
          ${s.out ? '<em>탈락</em>' : ''}`;
      }
      const alive = () => seats.filter((s) => !s.out);
      function moveBomb(to, fly) {
        const b = DA.$('#bomb'), p = POS[to];
        const x = p[1] < 300 ? p[0] + 180 : p[0], y = p[1] < 300 ? p[1] : p[1] - 170;
        b.style.transition = fly ? 'left .45s cubic-bezier(.3,1.4,.6,1), top .45s cubic-bezier(.3,1.4,.6,1)' : 'none';
        b.style.left = x + 'px'; b.style.top = y + 'px';
      }
      function ask(fresh) {
        const s = seats[holder];
        if (fresh) { turnLen = Math.max(4500, 7000 - (DA.gameTime - t0) / 40); turnEnd = DA.gameTime + turnLen; }
        q = qs[qi++ % qs.length]; v = DA.view(q);
        const keys = s.cpu ? ['?', '?', '?'] : DA.keysOf(s.i);
        DA.$('#bmq').style.setProperty('--pc', s.cpu ? '#7BC47F' : DA.PCOLORS[s.i]);
        DA.$('#bmq').innerHTML = `<div class="bmwho">${s.cpu ? '🐢 거북이 할아버지 차례' : `${s.i + 1}P ${s.pl.char.name} 차례!`}</div>
          <div class="bmturnrow"><span>⏱ 넘기기 제한 시간</span><div class="bmturn"><i id="bturn"></i></div></div><div class="bmtext">${DA.esc(q.text)}</div><div ${s.cpu ? '' : `data-bot="${v.correct}" data-botp="${s.i}"`}>${DA.optsHTML(v, keys)}</div>`;
        DA.fx.bump(DA.$('#bmq'), 'bump');
        if (cpuT) DA.cancel(cpuT);
        if (s.cpu) cpuT = DA.after(1500 + Math.random() * 1800, () => { if (!ended && !paused && holder === s.i) answer(s, Math.random() < 0.7 ? v.correct : (v.correct + 1) % 3); });
      }
      function newFuse() {
        fuseLen = 9000 + Math.random() * 8000 - Math.min(3000, (DA.gameTime - t0) / 20);
        fuseEnd = DA.gameTime + fuseLen; paused = false;
        ask(true); seats.forEach((s) => drawSeat(s));
      }
      function answer(s, c) {
        if (c === v.correct) {
          s.correct++; s.passes++;
          DA.sfx('ok'); DA.fx.float(DA.$('#bs' + s.i), '정답! 넘겨!', '#7bd389', 34); DA.fx.hit(DA.$('#bs' + s.i), '#7bd389', 2); DA.fx.chain(s.passes);
          const list = seats.map((_, k) => (holder + 1 + k) % N).filter((k) => !seats[k].out && k !== holder);
          holder = list[0];
          DA.fx.ghost(DA.$('#bomb')); moveBomb(holder, true); DA.sfx('whoosh');
          seats.forEach((x) => drawSeat(x, x === s ? 'happy' : undefined));
          ask(true);
        } else {
          s.wrong++; s.misses.push({ text: q.text, answer: v.answer });
          DA.sfx('bad'); DA.fx.stamp(DA.$('#bmq'), '✖ 땡!', '#e63946', 56); DA.fx.shake(); DA.fx.edge('#ff4d6d');
          lock = DA.gameTime + 1000;
          DA.after(1000, () => { if (!ended && !paused && holder === s.i) ask(); });
        }
      }
      function boom() {
        paused = true;
        const s = seats[holder];
        s.lives--; s.booms++;
        DA.$('#bomb').classList.add('boom');
        DA.$('#bomb').insertAdjacentHTML('beforeend', `<div class="bmboom">${DA.art('bomb-boom', 260, '💥')}</div>`);
        DA.sfx('boom'); DA.fx.flash('#fff6c0', 300); DA.fx.shake(true);
        DA.fx.explode(DA.$('#bomb'), true); DA.fx.edge('#ff7a3d', 700); DA.hitStop(160);
        DA.fx.banner(`💥 펑! ${s.cpu ? '🐢' : `${s.i + 1}P`} -1`, { color: '#ff6b6b', ms: 1200, sfx: false });
        DA.$('#bmq').innerHTML = '';
        if (s.lives <= 0) { s.out = true; s.outAt = DA.gameTime; outN++; }
        drawSeat(s, 'oops');
        DA.after(1600, () => {
          if (ended) return;
          const b = DA.$('#bomb'); b.classList.remove('boom'); const bb = b.querySelector('.bmboom'); if (bb) bb.remove();
          if (alive().length <= 1) { end(); return; }
          if (s.out) holder = seats.map((_, k) => (holder + 1 + k) % N).find((k) => !seats[k].out);
          moveBomb(holder, true);
          newFuse();
        });
      }
      DA.handler = (p, c) => {
        const s = seats[p];
        if (!s || ended || paused || s.cpu || p !== holder || DA.gameTime < lock) return;
        answer(s, c);
      };
      DA.loopFn = () => {
        if (ended) return;
        const left = Math.max(0, LIMIT - (DA.gameTime - t0));
        DA.setTime(left, LIMIT);
        if (!paused) {
          const r = Math.max(0, (fuseEnd - DA.gameTime) / fuseLen);
          DA.$('#bfuse').style.width = (r * 100) + '%';
          const b = DA.$('#bomb');
          b.style.setProperty('--shake', (1 - r) * 8 + 'px');
          b.classList.toggle('hot', r < 0.35);
          const gap = 200 + r * 700;
          if (DA.gameTime - lastTick > gap) {
            lastTick = DA.gameTime; DA.sfx('tick');
            if (r < 0.3) { DA.sfx('heart'); DA.fx.edge('#ff4d6d', 260); DA.fx.burst(b, { colors: ['#ffd23f', '#ff9f1c', '#fff'], n: 5, spread: 45, size: 8 }); }
          }
          const tr = Math.max(0, (turnEnd - DA.gameTime) / turnLen), tb = DA.$('#bturn');
          if (tb) { tb.style.width = tr * 100 + '%'; tb.parentNode.classList.toggle('hot', tr < 0.35); }
          if (DA.gameTime >= fuseEnd) boom();
          else if (DA.gameTime >= turnEnd) { DA.fx.banner('⏰ 시간 초과!', { cls: 'small', color: '#ff6b6b', ms: 700, sfx: false }); boom(); }
        }
        if (left <= 0) end();
      };
      function end() {
        if (ended) return;
        ended = true;
        const win = alive().length === 1 ? alive()[0] : null;
        DA.finish(win ? `${win.cpu ? 'CPU' : `${win.i + 1}P`} 생존!` : 'TIME UP!', () => ctx.end(ctx.players.map((pl, i) => {
          const s = seats[i];
          return { score: s.correct * 100 + s.lives * 200, correct: s.correct, wrong: s.wrong, misses: s.misses,
            rank: s.out ? s.outAt : 1e9 + s.lives * 1e6 + s.correct, coins1: solo ? (s.out ? 1 : seats[1].out ? 5 : 3) : undefined,
            note: s.out ? `탈락 · 넘기기 ${s.passes}번` : `❤️ ${s.lives}개 남음 · 넘기기 ${s.passes}번` };
        })), win && !win.cpu ? DA.PCOLORS[win.i] : undefined);
      }
      seats.forEach((s) => drawSeat(s));
      moveBomb(holder, false);
      DA.fx.banner(`💣 ${seats[holder].cpu ? '거북이 할아버지' : `${holder + 1}P`}부터 시작!`, { cls: 'small', color: '#ffd23f', ms: 1000 });
      DA.after(1100, newFuse);
    },
  };
  DA.GAMES.push(game);
})();
