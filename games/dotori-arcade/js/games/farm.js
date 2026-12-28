// 기술관 · 생명 기술. 스마트팜 새싹 키우기: 로봇팔로 정답 씨앗을 심어 작물을 키우고, 해충은 재빨리 잡는다.
(function () {
  const DA = window.DA, K = DA.kit;
  const GOAL = 3, LIMIT = 90000, BUGLIFE = 3500;
  const UNITS = ['생명 기술', '융합 기술'];
  const EMO = ['', '🌱', '🌿', '🍅'];
  const game = {
    id: 'farm', name: '스마트팜 새싹 키우기', hall: '기술', hallName: '기술관', icon: '🌱', field: '생명 기술',
    desc: '정답 씨앗을 심어 작물을 키우고, 해충을 잡아요!',
    howto: ['씨앗 봉투 3개에 보기가 하나씩 적혀 있어요. 왼쪽·오른쪽 키로 로봇팔을 한 칸씩 옮겨요.', '가운데 키로 정답 씨앗을 심으면 그 아래 작물이 한 단계 자라요. 🌱→🌿→🍅 세 번 자라면 수확!', `🐛 해충이 붙으면 그 칸으로 가서 가운데 키로 잡아요(3초 안에!). 작물 ${GOAL}포기를 먼저 수확하면 1등!`],
    eligible: K.eligible('기술', ['객관식', '용어', 'OX'], 10),
    play(ctx) {
      const P = ctx.players.length, L = K.strips(P), W = L.W;
      const qs = K.pickField(ctx, '기술', UNITS, ['객관식', '용어', 'OX'], 36);
      const CX = [W / 6, W / 2, (W * 5) / 6];
      const t0 = DA.gameTime;
      let ended = false, finished = 0, qi = 0;
      const st = ctx.players.map((pl, i) => ({ i, pl, col: 1, pots: [0, 0, 0], bug: null, nextBug: t0 + 7000 + Math.random() * 3000, score: 0, got: 0, correct: 0, wrong: 0, misses: [], lock: 0, place: 0, face: 'idle' }));

      DA.setBgArt('game-farm', 'linear-gradient(180deg, #dff4ff 0%, #c8ecd2 55%, #9fd39a 100%)');
      DA.show(`<div class="game soft hall-${game.hall} kfield sffield">${DA.hud(game)}
        ${st.map((s) => K.stripHTML(s, L, 'sfstrip', `<div class="kq" id="kq${s.i}"></div><div class="sfrail"></div>
          <div class="sfarm" id="sa${s.i}">${DA.hasArt('sf-arm') ? DA.art('sf-arm', 80) : '<i class="sfcable"></i><i class="sfclaw"></i>'}</div>
          ${CX.map((x, c) => `<div class="sfseed" id="sd${s.i}_${c}" style="left:${x}px">${DA.hasArt('sf-seed') ? DA.art('sf-seed', 84) : '<span class="sfpack"></span>'}<b></b></div>
            <div class="sfpot" id="sp${s.i}_${c}" style="left:${x}px"><span class="sfplant"></span><i class="sfcup"></i><em class="sfbug">${DA.art('sf-bug', 46, '🐛')}</em></div>`).join('')}
          ${K.keys(s, ['◀ 한 칸', '심기·잡기', '한 칸 ▶'])}`)).join('')}</div>`);

      function ask(s) {
        s.q = qs[qi++ % qs.length]; s.v = DA.view(s.q);
        K.qbox(s, s.q);
        CX.forEach((_, c) => { const e = DA.$(`#sd${s.i}_${c}`); e.classList.toggle('off', s.v.off[c]); e.classList.remove('bad'); e.querySelector('b').textContent = s.v.labels[c] || '—'; });
      }
      const plantHTML = (n) => (n = Math.min(3, n), n === 0 ? '' : DA.hasArt('sf-plant' + n) ? DA.art('sf-plant' + n, 96) : `<span class="emo">${EMO[n]}</span>`);
      function drawPots(s) {
        CX.forEach((_, c) => {
          const e = DA.$(`#sp${s.i}_${c}`);
          e.querySelector('.sfplant').innerHTML = plantHTML(s.pots[c]);
          e.classList.toggle('bugged', !!s.bug && s.bug.c === c); e.classList.toggle('empty', s.pots[c] === 0); e.classList.toggle('art', DA.hasArt('sf-plant1'));
        });
        K.who(s, `🍅 ${s.got}/${GOAL}`);
      }
      function drawArm(s) { DA.$('#sa' + s.i).style.left = CX[s.col] + 'px'; }
      function act(s) {
        const c = s.col, arm = DA.$('#sa' + s.i), pot = DA.$(`#sp${s.i}_${c}`);
        arm.classList.remove('drop'); void arm.offsetWidth; arm.classList.add('drop');
        if (s.bug && s.bug.c === c) {
          s.bug = null; s.score += 50; DA.sfx('hit');
          DA.fx.float(pot, '해충 잡았다! +50', '#7bd389', 28); DA.fx.burst(pot, { emoji: ['✨'], n: 6, spread: 60 }); DA.fx.explode(pot);
          drawPots(s); return;
        }
        if (s.v.off[c]) { DA.sfx('buzz'); return; }
        if (c === s.v.correct) {
          s.correct++; s.score += 100; s.face = 'happy'; s.pots[c] = Math.min(3, s.pots[c] + 1);
          DA.sfx('ok'); DA.sfx('water'); DA.fx.float(pot, '쑥쑥! +100', '#7bd389', 30);
          DA.fx.ring(pot, '#7bd389', 150); DA.fx.burst(pot, { emoji: ['💧', '🍃'], n: 9, spread: 80, size: 11 }); DA.fx.jolt(pot.querySelector('.sfplant'));
          if (s.pots[c] >= 3) {
            s.got++; s.score += 100; DA.sfx('coin');
            DA.fx.burst(pot, { emoji: ['🍅', '⭐'], n: 12, spread: 90 }); DA.fx.float(pot, '수확! +100', '#ffd23f', 36);
            DA.sfx('ding'); DA.fx.rays(pot, '#ffd23f', 300); DA.fx.fly(pot, DA.$('#kw' + s.i), '<span class="emo">🍅</span>', { spin: 360, end: 0.6 });
            if (s.got === GOAL - 1) DA.matchPoint(s.i, DA.$('#ks' + s.i));
            s.pots[c] = 0; if (s.bug && s.bug.c === c) s.bug = null;
            const tm = document.createElement('div'); tm.className = 'sfharvest'; tm.innerHTML = plantHTML(3); pot.appendChild(tm);
            DA.after(650, () => tm.remove());
            if (s.got >= GOAL) {
              s.place = ++finished; s.bug = null; K.done(s, `${s.place}등! 🍅 수확 완료`); DA.sfx('fanfare');
              if (finished >= P) end('ALL CLEAR!');
              return;
            }
          }
          drawPots(s); ask(s);
        } else {
          s.wrong++; s.misses.push(K.missOf(s.q, s.v)); s.face = 'oops'; s.lock = DA.gameTime + 800;
          DA.sfx('bad'); const e = DA.$(`#sd${s.i}_${c}`); e.classList.add('bad'); DA.fx.edge('#ff4d6d'); DA.fx.smoke(e, { n: 5, color: 'rgba(120,100,80,.7)' });
          DA.fx.float(e, '시들시들…', '#ff6b6b', 30);
          DA.after(800, () => { s.face = 'idle'; if (!ended) K.who(s, `🍅 ${s.got}/${GOAL}`); });
          K.who(s, `🍅 ${s.got}/${GOAL}`);
        }
      }
      DA.handler = (p, c) => {
        const s = st[p];
        if (!s || ended || s.place || DA.gameTime < s.lock) return;
        if (c === 1) { act(s); return; }
        const n = Math.max(0, Math.min(2, s.col + (c === 0 ? -1 : 1)));
        if (n !== s.col) { s.col = n; DA.sfx('move'); drawArm(s); }
      };
      DA.loopFn = () => {
        if (ended) return;
        const now = DA.gameTime, left = Math.max(0, LIMIT - (now - t0));
        DA.setTime(left, LIMIT);
        st.forEach((s) => {
          if (s.place) return;
          if (!s.bug && now >= s.nextBug) {
            const grown = [0, 1, 2].filter((c) => s.pots[c] > 0);
            s.nextBug = now + 6000 + Math.random() * 3500;
            if (grown.length) { s.bug = { c: grown[Math.floor(Math.random() * grown.length)], until: now + BUGLIFE }; DA.sfx('warn'); drawPots(s); }
          }
          if (s.bug && now >= s.bug.until) {
            const pot = DA.$(`#sp${s.i}_${s.bug.c}`);
            s.pots[s.bug.c] = Math.max(0, s.pots[s.bug.c] - 1); s.bug = null;
            DA.sfx('bad'); DA.fx.float(pot, '냠냠… 한 단계 줄었어요', '#ff6b6b', 24); drawPots(s);
          }
          const want = s.bug ? s.bug.c : s.v.correct;
          K.bot(s, now < s.lock ? -1 : s.col !== want ? (want < s.col ? 0 : 2) : 1);
        });
        if (left <= 0) end('TIME UP!');
      };
      function end(text) { if (ended) return; ended = true; K.endQuiz(ctx, st, '작물', GOAL, text); }
      st.forEach((s) => { ask(s); drawArm(s); drawPots(s); });
    },
  };
  DA.GAMES.push(game);
})();
