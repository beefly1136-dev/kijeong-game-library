// 기술관 1. 부품 컨베이어: 벨트 방향을 바꿔 정답 카드를 집게 밑으로 가져와 집는다.
(function () {
  DA.GAMES = DA.GAMES || [];
  const GOAL = 6, LIMIT = 100000, SP = 170, CW = 240, BW = 720;
  const PARTS = ['⚙️', '🔩', '🔋', '💡', '🔌', '🤖'];
  const game = {
    id: 'conveyor', name: '부품 컨베이어', hall: '기술', hallName: '기술관', icon: '🏭',
    desc: '벨트를 움직여 정답 부품 카드를 집게로 집어요.',
    howto: ['벨트 위로 보기 카드 3장이 계속 흘러가요. 왼쪽·오른쪽 키로 벨트 방향을 바꿔요.', '정답 카드가 가운데 집게 밑에 왔을 때 가운데 키로 집어요!', '틀린 카드를 집으면 1.2초 멈춤. 부품 6개를 먼저 모으면 그 판은 바로 끝!'],
    eligible: (area) => (area === '기술' || area === '섞기') && DA.count('기술', ['객관식', '용어']) >= 10,
    play(ctx) {
      const P = ctx.players.length;
      const qs = DA.pick('기술', ['객관식', '용어'], 20);
      const t0 = DA.gameTime;
      let ended = false, finished = 0;
      const st = ctx.players.map((pl, i) => ({ i, pl, qi: i, q: null, v: null, off: 0, dir: -1, lock: false, cool: 0, got: 0, done: false, place: 0, finishAt: 0,
        score: 0, correct: 0, wrong: 0, streak: 0, misses: [], shownAt: 0, face: 'idle', grab: null }));

      DA.setBg('game-factory');
      DA.show(`<div class="game soft hall-${game.hall}">${DA.hud(game)}
        <div class="lanes n${P} cvlanes">${st.map((s) => `<div class="lane cvlane" id="lane${s.i}" style="--pc:${DA.PCOLORS[s.i]}">
          <div class="cvwho" id="cw${s.i}"></div>
          <div class="cvmain"><div class="qtext" id="cq${s.i}"></div>
            <div class="belt" id="bt${s.i}"><div class="claw" id="cl${s.i}"><i></i><b></b></div><div class="cards" id="cc${s.i}"></div><div class="rollers"></div></div></div>
          <div class="cvside"><div class="cvkeys" id="ck${s.i}"></div><div class="tray" id="tr${s.i}"></div></div></div>`).join('')}</div></div>`);

      function setQ(s) {
        s.q = qs[s.qi % qs.length]; s.v = DA.view(s.q); s.off = Math.random() * BW; s.shownAt = DA.gameTime; s.lock = false;
        DA.$('#cq' + s.i).textContent = DA.qText(s.q);
        DA.$('#cc' + s.i).innerHTML = [0, 1, 2].map((k) => [0, 1].map((r) => `<div class="cvcard" data-k="${k}" data-r="${r}">${DA.esc(s.v.labels[k])}</div>`).join('')).join('');
        drawSide(s); drawWho(s);
      }
      function drawWho(s) { DA.$('#cw' + s.i).innerHTML = DA.whoHTML(s.pl, s.i, s.face, P === 3 ? 56 : 72, s.score, s.streak); }
      function drawSide(s) {
        const k = DA.keysOf(s.i);
        DA.$('#ck' + s.i).innerHTML = [[0, '◀ 벨트 왼쪽'], [1, '⬇ 집게 집기'], [2, '벨트 오른쪽 ▶']].map(([c, t]) => `<div class="cvk"><span class="hk ${c === 1 ? 'go' : ''}">${k[c]}</span><b>${t}</b></div>`).join('');
        // 맞힐 때마다 실제 로봇 부품이 아래에서부터 붙는다: 다리 → 몸통 → 왼팔 → 오른팔 → 머리 → 안테나
        const BOT = [['legs', 'robot-legs'], ['body', 'robot-body'], ['arml', 'robot-arms'], ['armr', 'robot-arms'], ['head', 'robot-head'], ['ant', '']];
        const tr = DA.$('#tr' + s.i);
        if (!tr.firstChild) tr.innerHTML = `<div class="cvbot">${BOT.map(([c, img]) => `<div class="bp ${c}">${img ? `<img src="assets/sp/${img}.webp" alt="">` : '<i></i>'}</div>`).join('')}</div><div class="cvcount"></div>`;
        tr.querySelectorAll('.bp').forEach((e, j) => { const was = e.classList.contains('on'); e.classList.toggle('on', j < s.got); if (!was && j < s.got) e.classList.add('drop'); });
        tr.querySelector('.cvbot').classList.toggle('alive', s.got >= GOAL);
        tr.querySelector('.cvcount').textContent = `${s.got}/${GOAL}`;
      }
      // 카드 k의 가운데 위치 (벨트 기준, 0~BW)
      const cx = (s, k) => ((((s.off + k * CW + CW / 2) % BW) + BW) % BW);
      function under(s) {
        for (let k = 0; k < 3; k++) { if (Math.abs(cx(s, k) - BW / 2) < 62) return k; }
        return -1;
      }
      function layout(s) {
        const box = DA.$('#cc' + s.i); if (!box) return;
        box.querySelectorAll('.cvcard').forEach((el) => {
          const k = +el.dataset.k, r = +el.dataset.r;
          const x = cx(s, k) - (r ? BW : 0) + (r && cx(s, k) < BW / 2 ? BW * 2 : 0);
          el.style.transform = `translateX(${x - CW / 2 + 10}px)`;
          el.classList.toggle('hot', k === under(s));
        });
        DA.$('#lane' + s.i).dataset.bot = !s.lock && !s.done && under(s) === s.v.correct ? 1 : -1;
      }
      function grab(s) {
        const k = under(s), lane = DA.$('#lane' + s.i), claw = DA.$('#cl' + s.i);
        claw.classList.remove('drop'); void claw.offsetWidth; claw.classList.add('drop');
        DA.sfx('whoosh');
        if (k < 0) { s.cool = DA.gameTime + 400; return; }
        const card = DA.$('#cc' + s.i).querySelectorAll(`.cvcard[data-k="${k}"]`);
        const ms = DA.gameTime - s.shownAt;
        if (k === s.v.correct) {
          s.correct++; s.streak++; s.got++; s.face = 'happy';
          const pts = 100 + Math.round(60 * Math.max(0, 1 - ms / 10000)) + (s.streak >= 3 ? 20 : 0);
          s.score += pts;
          card.forEach((c) => c.classList.add('lift'));
          DA.fx.ring(claw, '#fff', 130);
          DA.fx.fly(claw, DA.$('#tr' + s.i), `<div class="flycard">${DA.esc(s.v.labels[k])}</div>`, { spin: 200, end: 0.25 });
          DA.after(460, () => { const t = DA.$('#tr' + s.i); if (!t || ended) return; DA.sfx('ding'); DA.fx.hit(t, '#4ecdc4', 2); DA.fx.smoke(t, { n: 5, size: 26 }); DA.fx.jolt(t); });
          DA.cheer(lane, pts, s.streak, DA.$('#tr' + s.i), ms);
          s.lock = true;
          if (s.got >= GOAL) {
            s.done = true; s.place = ++finished; s.finishAt = DA.gameTime; drawSide(s); drawWho(s);
            lane.insertAdjacentHTML('beforeend', `<div class="donebox">${DA.avatar(s.pl.char, 'win', 80)} ${s.place}등 완성!</div>`);
            DA.sfx('win'); DA.fx.banner(`${s.i + 1}P 로봇 완성!`, { cls: 'small', color: DA.PCOLORS[s.i], ms: 1200, sfx: false }); DA.fx.confetti(30);
            if (finished === 1) DA.after(900, () => end('FINISH!'));
            return;
          }
          drawSide(s); drawWho(s);
          if (s.got === GOAL - 1) DA.matchPoint(s.i, lane);
          DA.after(650, () => { if (!ended) { s.qi += P; setQ(s); } });
        } else {
          s.wrong++; s.streak = 0; s.face = 'oops'; s.lock = true;
          s.misses.push({ text: DA.qText(s.q), answer: s.v.answer });
          card.forEach((c) => c.classList.add('bad'));
          drawWho(s); DA.boo(lane); DA.fx.smoke(claw, { n: 6, color: 'rgba(90,80,100,.7)' }); DA.fx.jolt(DA.$('#bt' + s.i));
          DA.after(1200, () => { if (ended) return; s.face = 'idle'; card.forEach((c) => c.classList.remove('bad')); s.lock = false; drawWho(s); });
        }
      }
      DA.handler = (p, c) => {
        const s = st[p];
        if (!s || ended || s.done || s.lock || DA.gameTime < s.cool) return;
        if (c === 0) { s.dir = -1; DA.sfx('move'); DA.$('#bt' + s.i).className = 'belt left'; }
        else if (c === 2) { s.dir = 1; DA.sfx('move'); DA.$('#bt' + s.i).className = 'belt right'; }
        else grab(s);
      };
      DA.loopFn = (dt) => {
        if (ended) return;
        const left = Math.max(0, LIMIT - (DA.gameTime - t0));
        DA.setTime(left, LIMIT);
        st.forEach((s) => { if (!s.lock && !s.done) s.off += s.dir * SP * dt / 1000; layout(s); });
        if (left <= 0) end('TIME UP!');
      };
      function end(text) {
        if (ended) return;
        ended = true;
        DA.finish(text, () => ctx.end(st.map((s) => ({ score: s.score, correct: s.correct, wrong: s.wrong, misses: s.misses,
          rank: s.done ? 1e9 - s.finishAt : s.got * 1e5 + s.score, note: s.done ? `${s.place}등으로 부품 6개 완성` : `부품 ${s.got}/6개` }))), text === 'TIME UP!' ? '#ff6b6b' : undefined);
      }
      st.forEach((s) => { setQ(s); DA.$('#bt' + s.i).className = 'belt left'; });
    },
  };
  DA.GAMES.push(game);
})();
