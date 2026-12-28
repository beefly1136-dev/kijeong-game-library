// 기술관 · 통신 기술. 전파 안테나: 안테나를 정답 송신탑으로 돌리고, 전파가 닿는 순간 수신한다.
(function () {
  const DA = window.DA, K = DA.kit;
  const GOAL = 6, LIMIT = 90000, TR = 1300, OK = 230;
  const UNITS = ['정보 통신', '인공지능'];
  const game = {
    id: 'antenna', name: '전파 안테나', hall: '기술', hallName: '기술관', icon: '📡', field: '통신 기술',
    desc: '정답 송신탑으로 안테나를 돌리고 전파를 받아요!',
    howto: ['송신탑 3개에 보기가 하나씩 달려 있어요. 왼쪽·오른쪽 키로 안테나를 정답 탑 쪽으로 돌려요.', '탑에서 날아온 전파가 안테나에 닿는 순간(동그라미가 작아질 때) 가운데 키로 수신!', `정답 탑의 전파를 받으면 📩 메시지 1개. 메시지 ${GOAL}개를 먼저 받으면 1등! 오답 탑은 스팸 문자라 2초 지지직.`],
    eligible: K.eligible('기술', ['객관식', '용어', 'OX'], 10),
    play(ctx) {
      const P = ctx.players.length, L = K.strips(P), W = L.W;
      const qs = K.pickField(ctx, '기술', UNITS, ['객관식', '용어', 'OX'], 30);
      const TX = [W / 6, W / 2, (W * 5) / 6], TY = 190, DX = W / 2, DY = 470;
      const t0 = DA.gameTime;
      let ended = false, finished = 0, qi = 0;
      const st = ctx.players.map((pl, i) => ({ i, pl, aim: 1, score: 0, got: 0, correct: 0, wrong: 0, misses: [], lock: 0, place: 0, face: 'idle', streak: 0 }));

      DA.setBgArt('game-antenna', 'linear-gradient(180deg, #3b2a6b 0%, #8a4f9e 45%, #f39a6b 80%, #ffd29a 100%)');
      DA.show(`<div class="game soft hall-${game.hall} kfield anfield">${DA.hud(game)}
        ${st.map((s) => K.stripHTML(s, L, 'anstrip', `<div class="kq" id="kq${s.i}"></div>
          ${TX.map((x, c) => `<div class="antower" id="at${s.i}_${c}" style="left:${x}px;top:${TY}px">${DA.art('an-tower', 70, '🗼', '', 140)}<i class="anlamp"></i><b class="anflag"></b></div>`).join('')}
          <svg class="anbeam" id="ab${s.i}" width="${W}" height="620"><line id="al${s.i}" x1="${DX}" y1="${DY}" x2="${DX}" y2="${TY}"/></svg>
          <i class="anpulse" id="ap${s.i}"></i><i class="anring" id="ar${s.i}" style="left:${DX}px;top:${DY}px"></i>
          <div class="andish" id="ad${s.i}" style="left:${DX}px;top:${DY}px">${DA.art('an-dish', 110, '📡')}</div>
          <div class="anphone" id="aph${s.i}">${DA.hasArt('an-phone') ? DA.art('an-phone', 74) : '<span class="anph"></span>'}<div class="anmsgs"></div></div>
          ${K.keys(s, ['◀ 돌리기', '수신', '돌리기 ▶'])}`)).join('')}</div>`);

      function ask(s) {
        s.q = qs[qi++ % qs.length]; s.v = DA.view(s.q);
        const now = DA.gameTime;
        s.per = [0, 1, 2].map(() => 1500 + Math.random() * 700);
        s.base = [0, 1, 2].map(() => now + 700 + Math.random() * 900);
        K.qbox(s, s.q);
        TX.forEach((_, c) => {
          const t = DA.$(`#at${s.i}_${c}`);
          t.classList.toggle('off', s.v.off[c]);
          t.querySelector('.anflag').textContent = s.v.labels[c] || '—';
        });
      }
      // 탑 c의 전파가 안테나에 닿는 시각 중 now에 가장 가까운 것
      const arrivals = (s, c, now) => {
        const k = Math.floor((now - s.base[c]) / s.per[c]);
        return [s.base[c] + k * s.per[c], s.base[c] + (k + 1) * s.per[c]];
      };
      const nearest = (s, c, now) => arrivals(s, c, now).reduce((a, b) => (Math.abs(b - now) < Math.abs(a - now) ? b : a));
      const upcoming = (s, c, now) => arrivals(s, c, now).filter((a) => a >= now - 120)[0];
      function drawAim(s) {
        const ang = (Math.atan2(TX[s.aim] - DX, DY - TY) * 180) / Math.PI;
        DA.$('#ad' + s.i).style.transform = `translate(-50%,-60%) rotate(${ang}deg)`;
        const l = DA.$('#al' + s.i); l.setAttribute('x2', TX[s.aim]);
        TX.forEach((_, c) => DA.$(`#at${s.i}_${c}`).classList.toggle('aim', c === s.aim));
      }
      function drawPhone(s) {
        DA.$(`#aph${s.i} .anmsgs`).innerHTML = Array.from({ length: s.got }, () => '<i>💬</i>').join('');
        K.who(s, `📩 ${s.got}/${GOAL}`);
      }
      function receive(s) {
        const now = DA.gameTime, arr = nearest(s, s.aim, now), dish = DA.$('#ad' + s.i);
        if (s.v.off[s.aim]) { DA.sfx('buzz'); DA.fx.float(dish, '빈 탑이에요', '#fff', 26); return; }
        if (Math.abs(now - arr) > OK) {
          s.lock = now + 600; s.streak = 0; DA.sfx('buzz');
          DA.fx.float(dish, '지지직…', '#cfc6e0', 30); DA.$('#ks' + s.i).classList.add('static'); DA.fx.burst(dish, { emoji: ['⚡'], n: 5, spread: 60, size: 10 });
          DA.after(600, () => DA.$('#ks' + s.i) && DA.$('#ks' + s.i).classList.remove('static'));
          return;
        }
        const perfect = Math.abs(now - arr) <= 110;
        if (s.aim === s.v.correct) {
          const pts = 100 + (perfect ? 50 : 0) + Math.min(5, s.streak) * 10;
          s.got++; s.correct++; s.streak++; s.score += pts; s.face = 'happy';
          DA.sfx(s.streak >= 3 ? 'combo' : 'ok');
          DA.fx.float(dish, perfect ? `딱 맞아! +${pts}` : `수신 완료 +${pts}`, '#7bd389', 32);
          DA.fx.ring(dish, '#8ee7ff', 170); DA.after(110, () => DA.fx.ring(dish, '#8ee7ff', 250));
          if (perfect) DA.fx.rays(dish, '#ffd23f', 300);
          DA.fx.fly(dish, DA.$('#aph' + s.i), '<span class="emo">📩</span>', { end: 0.7, arc: 130 });
          DA.fx.chain(s.streak);
          DA.after(460, () => { const ph = DA.$('#aph' + s.i); if (ph && !ended) { DA.fx.burst(ph, { emoji: ['💬', '✨'], n: 8, spread: 70 }); DA.fx.jolt(ph); } });
          drawPhone(s);
          if (s.got === GOAL - 1) DA.matchPoint(s.i, DA.$('#ks' + s.i));
          if (s.got >= GOAL) {
            s.place = ++finished; K.done(s, `${s.place}등! 📱 메시지 완료`); DA.sfx('fanfare');
            if (finished >= P) end('ALL CLEAR!');
            return;
          }
          ask(s);
        } else {
          s.wrong++; s.streak = 0; s.misses.push(K.missOf(s.q, s.v)); s.face = 'oops'; s.lock = now + 2000;
          DA.sfx('bad'); DA.fx.stamp(DA.$('#ks' + s.i), '스팸 문자!', '#e63946', 46); DA.fx.edge('#ff4d6d'); DA.fx.shake();
          DA.$('#ks' + s.i).classList.add('static');
          DA.after(2000, () => { const e = DA.$('#ks' + s.i); if (e) e.classList.remove('static'); s.face = 'idle'; if (!ended) K.who(s, `📩 ${s.got}/${GOAL}`); });
          K.who(s, `📩 ${s.got}/${GOAL}`);
        }
      }
      DA.handler = (p, c) => {
        const s = st[p];
        if (!s || ended || s.place || DA.gameTime < s.lock) return;
        if (c === 1) { receive(s); return; }
        const n = Math.max(0, Math.min(2, s.aim + (c === 0 ? -1 : 1)));
        if (n !== s.aim) { s.aim = n; DA.sfx('move'); drawAim(s); }
      };
      DA.loopFn = () => {
        if (ended) return;
        const now = DA.gameTime, left = Math.max(0, LIMIT - (now - t0));
        DA.setTime(left, LIMIT);
        st.forEach((s) => {
          if (s.place) return;
          // 탑 불빛은 자기 박자에 맞춰 깜빡
          TX.forEach((_, c) => { const a = upcoming(s, c, now); DA.$(`#at${s.i}_${c}`).classList.toggle('blink', a - now > TR - 160 && a - now < TR); });
          const a = upcoming(s, s.aim, now), k = 1 - (a - now) / TR;
          const pu = DA.$('#ap' + s.i), ring = DA.$('#ar' + s.i);
          if (k >= 0 && k <= 1.05 && !s.v.off[s.aim]) {
            pu.style.opacity = 1;
            pu.style.left = TX[s.aim] + (DX - TX[s.aim]) * Math.min(1, k) + 'px';
            pu.style.top = TY + (DY - TY) * Math.min(1, k) + 'px';
            ring.style.opacity = 1; ring.style.transform = `translate(-50%,-50%) scale(${1 + 1.6 * Math.max(0, 1 - k)})`;
            ring.classList.toggle('hot', Math.abs(a - now) <= OK);
          } else { pu.style.opacity = 0; ring.style.opacity = 0.25; ring.style.transform = 'translate(-50%,-50%) scale(1)'; }
          // 테스트용 자동 플레이 힌트
          const want = s.v.correct;
          K.bot(s, now < s.lock ? -1 : s.aim !== want ? (want < s.aim ? 0 : 2) : Math.abs(a - now) < 70 ? 1 : -1);
        });
        if (left <= 0) end('TIME UP!');
      };
      function end(text) { if (ended) return; ended = true; K.endQuiz(ctx, st, '메시지', GOAL, text); }
      st.forEach((s) => { ask(s); drawAim(s); drawPhone(s); });
    },
  };
  DA.GAMES.push(game);
})();
