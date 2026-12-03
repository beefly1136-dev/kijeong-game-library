// 흥미관 2. 영차영차 줄다리기 (학습 요소 없음): 자기 키를 연타해서 가운데 매듭을 내 쪽으로 끌어온다.
(function () {
  DA.GAMES = DA.GAMES || [];
  const LIMIT = 25000, WIN = 70;
  const game = {
    id: 'tug', name: '영차영차 줄다리기', hall: '흥미', hallName: '흥미관', icon: '🪢',
    desc: '키를 마구 연타해서 줄을 내 쪽으로 당겨요.',
    howto: ['내 키 3개 중 아무거나 우다다 연타! 누를 때마다 매듭이 내 쪽으로 와요.', '⚡ 지정 키 타임에는 화면에 나온 키만 2배로 당겨져요. 다른 키는 소용없어요!', '매듭이 내 깃발에 닿으면 바로 승리! 25초가 끝나면 매듭이 가장 가까운 사람이 이겨요.'],
    eligible: () => true,
    play(ctx) {
      const P = ctx.players.length;
      const solo = P === 1;
      const t0 = DA.gameTime;
      const AN = P === 3 ? [[200, 500], [1080, 500], [640, 200]] : [[200, 400], [1080, 400]];
      const KN = AN.reduce((a, b) => [a[0] + b[0] / AN.length, a[1] + b[1] / AN.length], [0, 0]);
      const START = Math.hypot(AN[0][0] - KN[0], AN[0][1] - KN[1]);
      const STEP = (START - WIN) / 30;
      let knot = KN.slice(), ended = false, special = -1, specialUntil = 0, nextSpecial = 5000, cpuAcc = 0;
      const pulls = ctx.players.map((pl, i) => ({ i, pl, n: 0 }));
      if (solo) pulls.push({ i: 1, pl: { char: DA.HOST }, n: 0, cpu: true });

      DA.setBg('game-buzzer');
      DA.show(`<div class="game soft hall-${game.hall} tugfield">${DA.hud(game)}
        <div class="tugarea">${pulls.map((u) => `<div class="rope" id="rope${u.i}" style="--pc:${u.cpu ? '#7BC47F' : DA.PCOLORS[u.i]}"></div>`).join('')}
        ${pulls.map((u) => `<div class="flagzone" style="left:${AN[u.i][0]}px;top:${AN[u.i][1]}px;--pc:${u.cpu ? '#7BC47F' : DA.PCOLORS[u.i]}"></div>`).join('')}
        <div class="knot" id="knot">🎀</div>
        ${pulls.map((u) => `<div class="tugger" id="tg${u.i}" style="left:${AN[u.i][0]}px;top:${AN[u.i][1]}px;--pc:${u.cpu ? '#7BC47F' : DA.PCOLORS[u.i]}"></div>`).join('')}
        <div class="tugmsg" id="tugmsg">우다다 연타!</div></div></div>`);

      function drawTugger(u, pull) {
        const el = DA.$('#tg' + u.i);
        const keys = u.cpu ? null : DA.keysOf(u.i);
        const keyHTML = u.cpu ? '<span class="tkey cpu">CPU</span>' : special >= 0
          ? `<span class="tkey big">${keys[special]}</span>` : keys.map((k) => `<span class="tkey">${k}</span>`).join('');
        el.innerHTML = `<div class="tav ${pull ? 'pull' : ''}">${DA.avatar(u.pl.char, pull ? 'happy' : 'idle', P === 3 ? 92 : 110)}</div>
          <b>${u.cpu ? '거북이 할아버지' : `${u.i + 1}P ${u.pl.char.name}`}</b><div class="tkeys" ${u.cpu ? '' : `data-bot="${special >= 0 ? special : 1}" data-botp="${u.i}"`}>${keyHTML}</div><span class="tn">${u.n}번</span>`;
      }
      function drawRopes() {
        const k = DA.$('#knot'); k.style.left = knot[0] + 'px'; k.style.top = knot[1] + 'px';
        pulls.forEach((u) => {
          const a = AN[u.i], dx = knot[0] - a[0], dy = knot[1] - a[1];
          const r = DA.$('#rope' + u.i);
          r.style.left = a[0] + 'px'; r.style.top = a[1] + 'px';
          r.style.width = Math.hypot(dx, dy) + 'px'; r.style.transform = `rotate(${Math.atan2(dy, dx)}rad)`;
        });
      }
      function pull(u, mult) {
        const a = AN[u.i], dx = a[0] - knot[0], dy = a[1] - knot[1], d = Math.hypot(dx, dy) || 1;
        const step = Math.min(d, STEP * mult);
        knot[0] += (dx / d) * step; knot[1] += (dy / d) * step;
        u.n++;
        drawRopes(); drawTugger(u, true);
        if (Math.hypot(a[0] - knot[0], a[1] - knot[1]) <= WIN) end(u);
      }
      DA.handler = (p, c) => {
        const u = pulls[p];
        if (!u || ended || u.cpu) return;
        if (special >= 0 && c !== special) { DA.fx.float(DA.$('#tg' + p), '✖', '#ff4d6d', 30); DA.sfx('tick'); return; }
        DA.sfx(special >= 0 ? 'coin' : 'tick');
        pull(u, special >= 0 ? 2 : 1);
        if (u.n % 10 === 0) DA.fx.float(DA.$('#tg' + p), `${u.n}!`, '#ffd23f', 30);
      };
      DA.loopFn = (dt) => {
        if (ended) return;
        const el = DA.gameTime - t0, left = Math.max(0, LIMIT - el);
        DA.setTime(left, LIMIT);
        if (special < 0 && el >= nextSpecial) {
          special = Math.floor(Math.random() * 3); specialUntil = el + 2600; nextSpecial = el + 6500;
          DA.fx.banner('⚡ 지정 키 타임!', { cls: 'small', color: '#ffd23f', ms: 900, sfx: 'warn' });
          DA.$('#tugmsg').textContent = '⚡ 표시된 키만 2배!'; DA.$('#tugmsg').classList.add('hot');
          pulls.forEach((u) => drawTugger(u));
        } else if (special >= 0 && el >= specialUntil) {
          special = -1; DA.$('#tugmsg').textContent = '우다다 연타!'; DA.$('#tugmsg').classList.remove('hot');
          pulls.forEach((u) => drawTugger(u));
        }
        if (solo) {
          const cpu = pulls[1];
          cpuAcc += (dt / 1000) * (4.2 + 3.2 * (el / LIMIT));
          while (cpuAcc >= 1 && !ended) { cpuAcc -= 1; pull(cpu, 1); }
        }
        if (left <= 0) end(null);
      };
      function end(winner) {
        if (ended) return;
        ended = true;
        if (!winner) { let best = null, bd = 1e9; pulls.forEach((u) => { const d = Math.hypot(AN[u.i][0] - knot[0], AN[u.i][1] - knot[1]); if (d < bd) { bd = d; best = u; } }); winner = best; }
        const youWin = !winner.cpu;
        DA.fx.confetti(30);
        DA.finish(winner.cpu ? 'CPU WIN…' : `${winner.i + 1}P WIN!`, () => ctx.end(ctx.players.map((pl, i) => {
          const u = pulls[i], d = Math.hypot(AN[i][0] - knot[0], AN[i][1] - knot[1]);
          const won = winner === u;
          return { score: u.n * 10 + (won ? 500 : 0), correct: 0, wrong: 0, misses: [], rank: won ? 1e9 : -d, coins1: solo ? (youWin ? 5 : 2) : undefined,
            note: solo ? (youWin ? `거북이 할아버지를 이겼어요! (연타 ${u.n}번)` : `아쉽게 졌어요 (연타 ${u.n}번)`) : `연타 ${u.n}번${won ? ' · 줄다리기 승리!' : ''}` };
        })), winner.cpu ? '#7BC47F' : DA.PCOLORS[winner.i]);
      }
      pulls.forEach((u) => drawTugger(u));
      drawRopes();
    },
  };
  DA.GAMES.push(game);
})();
