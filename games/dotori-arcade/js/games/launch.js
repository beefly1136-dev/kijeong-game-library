// 기술관 4. 물로켓 과녁 발사대: 흔들리는 조준선과 힘 조절로 정답 과녁을 맞힌다.
(function () {
  DA.GAMES = DA.GAMES || [];
  const GOAL = 5, LIMIT = 90000, FLY = 380, BASEY = 505, ROWY = [400, 305, 210];
  const game = {
    id: 'launch', name: '과녁 발사대', hall: '기술', hallName: '기술관', icon: '🚀',
    desc: '흔들리는 조준선을 보고 정답 과녁에 물로켓을 쏴요.',
    howto: ['조준선이 좌우로 계속 흔들려요. 가운데 키를 누르면 그 방향으로 물로켓 발사!', '왼쪽·오른쪽 키로 힘(1·2·3단)을 바꿔요. 힘이 셀수록 높은 줄의 과녁까지 날아가요.', `정답 과녁을 맞히면 +1! 오답 과녁을 맞히면 잠깐 장전이 멈춰요. ${GOAL}개를 먼저 맞히면 승리!`],
    eligible: (area) => (area === '기술' || area === '섞기') && DA.count(area === '섞기' ? '섞기' : '기술', ['객관식', '용어']) >= 10,
    play(ctx) {
      const P = ctx.players.length;
      const area = ctx.area === '섞기' ? '섞기' : '기술';
      const qs = DA.pick(area, ['객관식', '용어'], 24).filter((q) => q.opts.every((o) => o.length <= 22));
      const t0 = DA.gameTime;
      const W = P === 1 ? 880 : P === 2 ? 600 : 404, GAP = P === 1 ? 0 : 14;
      const X0 = (1280 - (W * P + GAP * (P - 1))) / 2;
      let ended = false, finished = 0;
      const st = ctx.players.map((pl, i) => ({ i, pl, qi: i, q: null, v: null, power: 1, lock: 0, flying: null, done: false, place: 0, at: 0,
        phase: Math.random() * 6, rows: [], score: 0, correct: 0, wrong: 0, streak: 0, misses: [], missedQ: false, hits: 0, shots: 0 }));

      DA.setBgArt('game-launch', 'linear-gradient(#8fd3ff 0 55%, #9be27a 55% 100%)');
      DA.show(`<div class="game soft hall-${game.hall} lnfield">${DA.hud(game)}
        ${st.map((s) => `<div class="lnstrip" id="ls${s.i}" style="left:${X0 + s.i * (W + GAP)}px;width:${W}px;--pc:${DA.PCOLORS[s.i]}">
          <div class="lnq" id="lq${s.i}"></div>
          ${[0, 1, 2].map((r) => `<div class="lnrow" style="top:${ROWY[r]}px"><span>${r + 1}단</span></div>`).join('')}
          <div class="lntargets" id="lt${s.i}"></div>
          <div class="lnaim" id="la${s.i}"><i></i></div>
          <div class="lnrocket" id="lr${s.i}">${DA.art('ln-rocket', 40, '<b class="lnrk"></b>')}</div>
          <div class="lnpad">${DA.art('ln-launcher', 110, '<i class="lnpadbase"></i>')}</div>
          <div class="lnpow" id="lp${s.i}"></div>
          <div class="lnwho" id="lw${s.i}"></div>
          <div class="lnkeys" data-botp="${s.i}" id="lk${s.i}"></div></div>`).join('')}</div>`);

      const aimDeg = (s) => 52 * Math.sin((DA.gameTime - t0) / (720 - Math.min(220, s.hits * 40)) + s.phase);
      const tgtX = (s, r, at) => { const o = s.rows[r]; return W / 2 + W * 0.36 * Math.sin((at - t0) / o.per + o.ph); };
      const hitX = (s, deg, r) => W / 2 + (BASEY - ROWY[r]) * Math.tan((deg * Math.PI) / 180);
      const HALF = P === 3 ? 58 : 72;

      function setQ(s) {
        s.q = qs[s.qi % qs.length]; s.v = DA.view(s.q); s.missedQ = false;
        DA.$('#lq' + s.i).textContent = '🎯 ' + DA.qText(s.q);
        const order = DA.shuffle([0, 1, 2]);
        s.rows = [0, 1, 2].map((r) => ({ opt: order[r], per: 900 + Math.random() * 700 - s.hits * 50, ph: Math.random() * 6 }));
        DA.$('#lt' + s.i).innerHTML = s.rows.map((o, r) => `<div class="lntgt" id="tg${s.i}_${r}" style="top:${ROWY[r] - 44}px">
          ${DA.art('ln-target', P === 3 ? 56 : 66, '🎈')}<b>${DA.esc(s.v.labels[o.opt])}</b></div>`).join('');
        drawPow(s);
      }
      function drawPow(s) {
        DA.$('#lp' + s.i).innerHTML = `<b>힘</b>${[0, 1, 2].map((k) => `<i class="${k <= s.power ? 'on' : ''}"></i>`).join('')}`;
        DA.$('#lk' + s.i).innerHTML = DA.keysOf(s.i).map((k, c) => `<span><b class="hk ${c === 1 ? 'go' : ''}">${k}</b><small>${['힘 −', '발사!', '힘 +'][c]}</small></span>`).join('');
      }
      function drawWho(s, expr) {
        DA.$('#lw' + s.i).innerHTML = `${DA.avatar(s.pl.char, expr || 'idle', P === 3 ? 48 : 58)}<div><b>${s.i + 1}P ${s.pl.char.name}</b>
          <span class="sc">${s.score}</span></div><div class="lnstars">${Array.from({ length: GOAL }, (_, k) => `<i class="${k < s.hits ? 'on' : ''}">★</i>`).join('')}</div>`;
      }
      function fire(s) {
        const deg = aimDeg(s), r = s.power;
        s.shots++; s.flying = { deg, r, at: DA.gameTime };
        const rk = DA.$('#lr' + s.i);
        rk.style.transition = 'none'; rk.style.left = W / 2 + 'px'; rk.style.top = BASEY + 'px'; rk.style.transform = `translate(-50%,-50%) rotate(${deg}deg)`; rk.classList.add('on');
        void rk.offsetWidth;
        rk.style.transition = `left ${FLY}ms linear, top ${FLY}ms linear`;
        rk.style.left = hitX(s, deg, r) + 'px'; rk.style.top = ROWY[r] + 'px';
        DA.sfx('whoosh'); DA.sfx('splash');
        const pad = DA.$('#ls' + s.i + ' .lnpad'); DA.fx.jolt(pad); DA.fx.smoke(pad, { n: 8, ground: true, spread: 90, color: 'rgba(170,225,255,.9)' });
      }
      function land(s) {
        const f = s.flying; s.flying = null;
        const rk = DA.$('#lr' + s.i); rk.classList.remove('on');
        const strip = DA.$('#ls' + s.i);
        const x = hitX(s, f.deg, f.r), tx = tgtX(s, f.r, DA.gameTime);
        if (Math.abs(x - tx) > HALF) { DA.fx.float(rk, '빗나감', '#fff', 26); DA.sfx('pop'); DA.fx.smoke(rk, { n: 5, color: 'rgba(170,225,255,.85)' }); return; }
        const el = DA.$(`#tg${s.i}_${f.r}`);
        if (s.rows[f.r].opt === s.v.correct) {
          s.hits++; s.correct++; s.streak++;
          const pts = 100 + (s.streak >= 3 ? 30 : 0);
          s.score += pts; el.classList.add('pop');
          DA.cheer(strip, pts, s.streak, el); DA.fx.burst(el, { emoji: ['💦', '✨'], n: 12, spread: 120 });
          DA.sfx('splash'); DA.fx.explode(el); DA.fx.jolt(strip);
          if (s.hits === GOAL - 1) DA.matchPoint(s.i, strip);
          drawWho(s, 'happy');
          if (s.hits >= GOAL) {
            s.done = true; s.place = ++finished; s.at = DA.gameTime;
            strip.insertAdjacentHTML('beforeend', `<div class="donebox">${DA.avatar(s.pl.char, 'win', 80)} ${s.place}등!</div>`);
            DA.sfx('win'); DA.fx.confetti(30);
            if (finished === 1) DA.after(900, () => end('FINISH!'));
            return;
          }
          s.lock = DA.gameTime + 700;
          DA.after(700, () => { if (!ended) { s.qi += P; setQ(s); } });
        } else {
          s.wrong++; s.streak = 0; el.classList.add('bad');
          if (!s.missedQ) { s.missedQ = true; s.misses.push({ text: DA.qText(s.q), answer: s.v.answer }); }
          DA.boo(strip); drawWho(s, 'oops');
          s.lock = DA.gameTime + 1100;
          DA.after(600, () => { if (el) el.classList.remove('bad'); });
        }
      }
      DA.handler = (p, c) => {
        const s = st[p];
        if (!s || ended || s.done || s.flying || DA.gameTime < s.lock) return;
        if (c === 1) { fire(s); return; }
        const n = Math.max(0, Math.min(2, s.power + (c === 0 ? -1 : 1)));
        if (n !== s.power) { s.power = n; DA.sfx('move'); drawPow(s); }
      };
      DA.loopFn = () => {
        if (ended) return;
        const left = Math.max(0, LIMIT - (DA.gameTime - t0));
        DA.setTime(left, LIMIT);
        st.forEach((s) => {
          if (s.done) { DA.$('#lk' + s.i).dataset.bot = -1; return; }
          const deg = aimDeg(s);
          DA.$('#la' + s.i).style.transform = `translateX(-50%) rotate(${deg}deg)`;
          s.rows.forEach((o, r) => { const e = DA.$(`#tg${s.i}_${r}`); if (e) e.style.left = tgtX(s, r, DA.gameTime) + 'px'; });
          if (s.flying && DA.gameTime - (s.trailAt || 0) > 45) { s.trailAt = DA.gameTime; DA.fx.smoke(DA.$('#lr' + s.i), { n: 1, size: 20, spread: 12, color: 'rgba(150,220,255,.95)' }); }
          if (s.flying && DA.gameTime - s.flying.at >= FLY) land(s);
          // 자동 시험용: 정답 줄과 조준이 맞으면 발사
          const cr = s.rows.findIndex((o) => o.opt === s.v.correct);
          let bot = -1;
          if (!s.flying && DA.gameTime >= s.lock && cr >= 0) {
            if (s.power !== cr) bot = s.power < cr ? 2 : 0;
            else if (Math.abs(hitX(s, deg, cr) - tgtX(s, cr, DA.gameTime + FLY)) < HALF * 0.6) bot = 1;
          }
          DA.$('#lk' + s.i).dataset.bot = bot;
        });
        if (left <= 0) end('TIME UP!');
      };
      function end(text) {
        if (ended) return;
        ended = true;
        DA.finish(text, () => ctx.end(st.map((s) => ({ score: s.score, correct: s.correct, wrong: s.wrong, misses: s.misses,
          rank: s.done ? 1e9 - s.at : s.hits * 1e5 + s.score, note: s.done ? `${s.place}등 · ${s.shots}발 만에 ${GOAL}개 명중` : `명중 ${s.hits}/${GOAL}` }))), text === 'TIME UP!' ? '#ff6b6b' : undefined);
      }
      st.forEach((s) => { setQ(s); drawWho(s); });
    },
  };
  DA.GAMES.push(game);
})();
