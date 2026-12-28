// 기술관 5. OX 점프 런: 저절로 달리는 길에서 맞는 말이면 위 O 길, 틀린 말이면 아래 X 길로! 장애물은 점프.
(function () {
  DA.GAMES = DA.GAMES || [];
  const GATES = 8, GAPX = 1500, SPEED = 330, LIMIT = 80000, CX = 190, JUMP = 600;
  const game = {
    id: 'run', name: 'OX 점프 런', hall: '기술', hallName: '기술관', icon: '🏃',
    desc: '달리면서 O 길과 X 길을 골라요. 장애물은 점프!',
    howto: ['캐릭터는 저절로 달려요. 위에 나온 문장이 맞으면 왼쪽 키(⬆ O 길), 틀리면 오른쪽 키(⬇ X 길)!', '갈림길 문에 닿기 전까지 몇 번이든 바꿀 수 있어요. 틀린 길은 벽이라 쾅! 잠깐 멈춰요.', '🚧 장애물은 가운데 키로 점프! 맞는 길로 가면 부스터가 붙어요. 결승선에 먼저 닿으면 승리!'],
    eligible: (area) => (area === '기술' || area === '섞기') && DA.count(area === '섞기' ? '섞기' : '기술', ['OX']) >= 8,
    play(ctx) {
      const P = ctx.players.length;
      const area = ctx.area === '섞기' ? '섞기' : '기술';
      const qs = DA.pick(area, ['OX'], GATES * 3);
      const t0 = DA.gameTime;
      const H = P === 1 ? 560 : P === 2 ? 300 : 202, TOP = 86, GAPY = P === 1 ? 0 : 8;
      const AV = P === 1 ? 110 : P === 2 ? 78 : 58;
      // 코스: 문(질문)과 장애물. 모두 같은 코스를 달린다.
      const course = [];
      for (let g = 0; g < GATES; g++) {
        const gx = 900 + g * GAPX;
        course.push({ kind: 'gate', x: gx, g });
        if (g >= 1) course.push({ kind: 'hurdle', x: gx - GAPX * 0.6 });
        if (g >= 4) course.push({ kind: 'hurdle', x: gx - GAPX * 0.4 });
      }
      course.sort((a, b) => a.x - b.x);
      const FIN = 900 + (GATES - 1) * GAPX + 700;
      let ended = false, finished = 0;
      const st = ctx.players.map((pl, i) => ({ i, pl, x: 0, choice: 0, air: -1e9, stop: 0, boost: 0, next: 0, gi: 0,
        q: null, score: 0, correct: 0, wrong: 0, streak: 0, misses: [], done: false, place: 0, at: 0, crash: 0, last: 0 }));

      DA.setBgArt('game-run', 'linear-gradient(#bfe3ff, #e8f6ff 60%, #cdeccf)');
      DA.show(`<div class="game soft hall-${game.hall} rnfield">${DA.hud(game)}
        ${st.map((s) => `<div class="rnlane" id="rl${s.i}" style="top:${TOP + s.i * (H + GAPY)}px;height:${H}px;--pc:${DA.PCOLORS[s.i]};--h:${H}px">
          <div class="rnq" id="rq${s.i}"></div>
          <div class="rnground" id="rg${s.i}"></div>
          <div class="rnworld" id="rw${s.i}">${course.map((c, k) => c.kind === 'gate'
            ? `<div class="rngate" id="gt${s.i}_${c.g}" style="left:${c.x}px"><div class="go">${DA.art('run-gate-o', AV * 0.9, '⭕')}<b>O</b></div><div class="gx">${DA.art('run-gate-x', AV * 0.9, '❌')}<b>X</b></div></div>`
            : `<div class="rnhurdle" id="hd${s.i}_${k}" style="left:${c.x}px">${DA.art('run-hurdle', AV * 0.7, '🚧')}</div>`).join('')}
            <div class="rnflag" style="left:${FIN}px">${DA.art('run-flag', AV, '🏁')}</div></div>
          <div class="rnme" id="rm${s.i}" style="left:${CX}px"><div class="rnav">${DA.avatar(s.pl.char, 'happy', AV)}</div><span class="rnpick" id="rp${s.i}"></span></div>
          <div class="rnside"><b>${s.i + 1}P</b><span class="sc" id="rsc${s.i}">0</span><div class="rnbar"><i id="rbar${s.i}"></i></div></div>
          <div class="rnkeys" data-botp="${s.i}" id="rk${s.i}">${DA.keysOf(s.i).map((k, c) => `<span><b class="hk ${c === 1 ? 'go' : ''}">${k}</b>${['⬆O', '점프', '⬇X'][c]}</span>`).join('')}</div>
        </div>`).join('')}</div>`);

      if (DA.hasArt('run-ground')) document.querySelectorAll('.rnground').forEach((g) => { g.style.background = 'url("assets/sp/run-ground.webp") repeat-x 0 0 / auto 100%'; g.style.borderTop = '0'; });
      function nextGate(s) {
        const g = course.filter((c) => c.kind === 'gate' && c.x > s.x - 5)[0];
        return g;
      }
      function showQ(s) {
        const g = nextGate(s);
        if (!g) { DA.$('#rq' + s.i).innerHTML = '<b>🏁 결승선까지 달려!</b>'; return; }
        s.gi = g.g; s.q = qs[(g.g * P + s.i) % qs.length]; s.choice = 0; drawPick(s);
        DA.$('#rq' + s.i).innerHTML = `<span>${g.g + 1}/${GATES}</span>${DA.esc(s.q.text)}`;
      }
      function drawPick(s) {
        // 고른 길은 머리 위 표시로만 보여 주고, 문을 지날 때만 위·아래로 움직인다
        const pk = DA.$('#rp' + s.i);
        pk.textContent = s.choice === 1 ? '⬆O' : s.choice === 2 ? '⬇X' : '';
        pk.className = 'rnpick' + (s.choice === 1 ? ' o' : s.choice === 2 ? ' x' : '');
      }
      function passGate(s, c) {
        const lane = DA.$('#rl' + s.i), gate = DA.$(`#gt${s.i}_${c.g}`);
        const ans = s.q.ans === 'O' ? 1 : 2;
        if (s.choice === ans) {
          s.correct++; s.streak++;
          const pts = 100 + (s.streak >= 3 ? 30 : 0); s.score += pts;
          s.boost = DA.gameTime + 1300; gate.classList.add(ans === 1 ? 'okO' : 'okX');
          DA.cheer(lane, pts, s.streak, DA.$('#rm' + s.i)); DA.fx.float(DA.$('#rm' + s.i), '부스터!', '#ffd23f', 30); DA.sfx('whoosh');
        } else {
          s.wrong++; s.streak = 0; s.crash++;
          s.misses.push({ text: s.q.text, answer: s.q.ans + (s.q.exp ? ` (${s.q.exp})` : '') });
          s.stop = DA.gameTime + 1400; gate.classList.add(ans === 1 ? 'wallX' : 'wallO');
          DA.boo(lane); DA.fx.burst(DA.$('#rm' + s.i), { emoji: ['💥', '💫'], n: 8, spread: 80 }); DA.fx.explode(DA.$('#rm' + s.i)); DA.sfx('slam'); DA.fx.jolt(lane);
          DA.$('#rm' + s.i).classList.add('hurt'); DA.after(1400, () => { const m = DA.$('#rm' + s.i); if (m) m.classList.remove('hurt'); });
        }
        const me = DA.$('#rm' + s.i), dir = s.choice === 1 ? 'up' : s.choice === 2 ? 'down' : '';
        if (dir) { me.classList.add(dir); DA.after(450, () => { const m = DA.$('#rm' + s.i); if (m) m.classList.remove('up', 'down'); }); }
        s.choice = 0; drawPick(s);
        DA.$('#rsc' + s.i).textContent = s.score;
        DA.after(250, () => { if (!ended) showQ(s); });
      }
      function hitHurdle(s, k) {
        const el = DA.$(`#hd${s.i}_${k}`);
        if (DA.gameTime - s.air < JUMP) { s.score += 20; DA.$('#rsc' + s.i).textContent = s.score; DA.sfx('sparkle'); DA.fx.float(DA.$('#rm' + s.i), '휙! +20', '#8ee7ff', 26); return; }
        s.stop = DA.gameTime + 800; el.classList.add('down');
        DA.sfx('slam'); DA.fx.float(DA.$('#rm' + s.i), '꽈당!', '#ff6b6b', 28);
        DA.fx.smoke(el, { n: 9, ground: true, spread: 90, color: 'rgba(225,200,160,.95)' }); DA.fx.burst(el, { emoji: ['💫'], n: 5, spread: 60 }); DA.fx.shake();
        DA.$('#rm' + s.i).classList.add('hurt'); DA.after(800, () => { const m = DA.$('#rm' + s.i); if (m) m.classList.remove('hurt'); });
      }
      DA.handler = (p, c) => {
        const s = st[p];
        if (!s || ended || s.done) return;
        if (c === 1) {
          if (DA.gameTime - s.air < JUMP || DA.gameTime < s.stop) return;
          s.air = DA.gameTime; DA.sfx('jump'); DA.fx.smoke(DA.$('#rm' + s.i), { n: 4, ground: true, spread: 60, size: 20, color: 'rgba(225,200,160,.9)' });
          const av = DA.$('#rm' + s.i + ' .rnav'); av.classList.remove('jump'); void av.offsetWidth; av.classList.add('jump');
          return;
        }
        const n = c === 0 ? 1 : 2;
        if (s.choice !== n) { s.choice = n; DA.sfx('move'); drawPick(s); }
      };
      let last = DA.gameTime;
      DA.loopFn = () => {
        if (ended) return;
        const now = DA.gameTime, dt = Math.min(60, now - last) / 1000; last = now;
        const left = Math.max(0, LIMIT - (now - t0));
        DA.setTime(left, LIMIT);
        const arrived = [];
        st.forEach((s) => {
          if (!s.done) {
            const v = now < s.stop ? 0 : SPEED * (now < s.boost ? 1.7 : 1) * (1 + Math.min(0.25, (now - t0) / LIMIT * 0.3));
            const nx = s.x + v * dt;
            // 지난 장애물·문은 한 번만 처리 (멈춘 뒤 같은 장애물에 또 걸리지 않게)
            course.forEach((c, k) => {
              if (k >= s.next && c.x <= nx) { s.next = k + 1; if (c.kind === 'gate') passGate(s, c); else hitHurdle(s, k); }
            });
            s.x = nx;
            if (s.x >= FIN) arrived.push(s);
          }
          DA.$('#rw' + s.i).style.transform = `translateX(${CX - s.x}px)`;
          const boosting = !s.done && now < s.boost && now >= s.stop;
          DA.$('#rl' + s.i).classList.toggle('boost', boosting);
          if (boosting && now - (s.ghostAt || 0) > 70) { s.ghostAt = now; DA.fx.ghost(DA.$('#rm' + s.i)); }
          if (!s.done && now >= s.stop && now - s.air > JUMP && now - (s.dustAt || 0) > (boosting ? 90 : 220)) {
            s.dustAt = now; const q = DA.fx.pos(DA.$('#rm' + s.i));
            DA.fx.smoke({ x: q.x - q.w / 2, y: q.y + q.h / 2 - 8 }, { n: 1, ground: true, spread: 40, size: 18, color: 'rgba(235,215,180,.95)' });
          }
          DA.$('#rg' + s.i).style.backgroundPositionX = `${-s.x}px`;
          DA.$('#rbar' + s.i).style.width = Math.min(100, (100 * s.x) / FIN) + '%';
          // 자동 시험용: 장애물 앞이면 점프, 문 앞이면 정답 길
          let bot = -1;
          const ahead = course.find((c) => c.x > s.x && c.x - s.x < 900);
          if (!s.done && ahead) {
            if (ahead.kind === 'hurdle' && ahead.x - s.x < 110 && now - s.air > JUMP) bot = 1;
            else if (ahead.kind === 'gate' && s.q) { const a = s.q.ans === 'O' ? 1 : 2; if (s.choice !== a) bot = a === 1 ? 0 : 2; }
          }
          DA.$('#rk' + s.i).dataset.bot = bot;
        });
        // 같은 순간에 들어오면 점수가 높은 쪽이 앞선다
        arrived.sort((a, b) => b.score - a.score).forEach((s) => {
          s.done = true; s.place = ++finished;
          DA.$('#rl' + s.i).insertAdjacentHTML('beforeend', `<div class="donebox">${DA.avatar(s.pl.char, 'win', Math.min(90, H - 30))} ${s.place}등 골인!</div>`);
          DA.sfx('win'); DA.fx.confetti(30);
          if (s.place === 1) DA.after(900, () => end('FINISH!'));
        });
        if (left <= 0) end('TIME UP!');
      };
      function end(text) {
        if (ended) return;
        ended = true;
        DA.finish(text, () => ctx.end(st.map((s) => ({ score: s.score, correct: s.correct, wrong: s.wrong, misses: s.misses,
          rank: s.done ? 1e9 - s.place : s.x, note: s.done ? `${s.place}등 골인 · 벽 ${s.crash}번` : `${Math.round((100 * s.x) / FIN)}% 달림` }))), text === 'TIME UP!' ? '#ff6b6b' : undefined);
      }
      st.forEach(showQ);
    },
  };
  DA.GAMES.push(game);
})();
