// 가정관 · 주생활. 아파트 엘리베이터: 주민을 정답이 적힌 층에 내려 준다.
(function () {
  const DA = window.DA, K = DA.kit;
  const GOAL = 6, LIMIT = 90000, SPD = 2.4; // 층/초
  const UNITS = ['주생활'];
  const FY = [430, 300, 170], FH = 130; // 1층·2층·3층의 위쪽 y
  const game = {
    id: 'elevator', name: '아파트 엘리베이터', hall: '가정', hallName: '가정관', icon: '🛗', field: '주생활',
    desc: '주민을 정답이 적힌 층에 내려 주세요!',
    howto: ['층마다 현관문에 보기가 적혀 있어요. 왼쪽 키는 한 층 내려가기, 오른쪽 키는 한 층 올라가기.', '엘리베이터가 층에 딱 멈추면 가운데 키로 문 열기! 정답 층이면 주민이 "고마워요!" 하고 내려요.', `틀린 층이면 1.5초 동안 문이 안 닫혀요. 빨리 데려다줄수록 보너스! 주민 ${GOAL}명을 먼저 데려다주면 1등.`],
    eligible: K.eligible('가정', ['객관식', 'OX'], 10),
    play(ctx) {
      const P = ctx.players.length, L = K.strips(P), W = L.W;
      const qs = K.pickField(ctx, '가정', UNITS, ['객관식', 'OX'], 30);
      const CW = P === 3 ? 96 : 120, SX = 18;
      const PEOPLE = [...DA.CHARS, ...DA.HIDDEN];
      const t0 = DA.gameTime;
      let ended = false, finished = 0, qi = 0;
      const st = ctx.players.map((pl, i) => ({ i, pl, y: 0, to: 0, open: false, score: 0, got: 0, correct: 0, wrong: 0, misses: [], lock: 0, place: 0, face: 'idle' }));

      DA.setBgArt('game-apart', 'linear-gradient(180deg, #fff6e5 0%, #e7f6ef 100%)');
      DA.show(`<div class="game soft hall-${game.hall} kfield elfield">${DA.hud(game)}
        ${st.map((s) => K.stripHTML(s, L, 'elstrip', `<div class="kq" id="kq${s.i}"></div>
          <div class="elshaft" style="left:${SX}px;width:${CW + 12}px"></div>
          ${FY.map((y, f) => `<div class="elfloor" id="ef${s.i}_${f}" style="top:${y}px;height:${FH}px;left:${SX + CW + 16}px">
            <span class="elnum">${f + 1}층</span><div class="eldoor">${DA.hasArt('el-door') ? DA.art('el-door', 74) : '<i class="eldr"></i>'}</div><b class="elplate"></b></div>`).join('')}
          <div class="elcar" id="ec${s.i}" style="left:${SX + 6}px;width:${CW}px;height:${FH - 14}px">${DA.hasArt('el-car') ? DA.art('el-car', CW, '', 'elimg', FH - 14) : '<i class="elbox"></i>'}<div class="elrider" id="er${s.i}"></div><i class="eldl"></i><i class="eldr2"></i></div>
          ${K.keys(s, ['▼ 내려가기', '문 열기', '올라가기 ▲'])}`)).join('')}</div>`);

      const carTop = (y) => FY[0] - y * FH + 7;
      function board(s) {
        s.rider = PEOPLE[Math.floor(Math.random() * PEOPLE.length)];
        s.q = qs[qi++ % qs.length]; s.v = DA.view(s.q); s.askAt = DA.gameTime;
        DA.$('#er' + s.i).innerHTML = DA.avatar(s.rider, 'idle', P === 3 ? 60 : 72);
        K.qbox(s, s.q);
        FY.forEach((_, f) => {
          const e = DA.$(`#ef${s.i}_${f}`);
          e.classList.toggle('off', s.v.off[f]); e.classList.remove('bad', 'good');
          e.querySelector('.elplate').textContent = s.v.off[f] ? '빈 집' : s.v.labels[f];
        });
      }
      function setOpen(s, on) { s.open = on; DA.$('#ec' + s.i).classList.toggle('open', on); }
      function openDoor(s) {
        const f = s.to, fl = DA.$(`#ef${s.i}_${f}`), car = DA.$('#ec' + s.i);
        setOpen(s, true);
        if (s.v.off[f]) { DA.sfx('buzz'); DA.fx.float(fl, '아무도 안 사는 집이에요', '#fff', 24); s.lock = DA.gameTime + 600; DA.after(600, () => setOpen(s, false)); return; }
        if (f === s.v.correct) {
          const bonus = Math.max(0, Math.round(100 - (DA.gameTime - s.askAt) / 80));
          s.got++; s.correct++; s.score += 100 + bonus; s.face = 'happy';
          DA.sfx('ok'); fl.classList.add('good');
          DA.$('#er' + s.i).innerHTML = DA.avatar(s.rider, 'happy', P === 3 ? 60 : 72);
          DA.fx.float(car, `고마워요! +${100 + bonus}`, '#7bd389', 30); DA.fx.burst(fl, { emoji: ['🏠', '✨'], n: 8, spread: 70 });
          DA.sfx('ding'); DA.fx.chain(s.correct);
          const door = fl.querySelector('.eldoor');
          DA.fx.fly(car, door, DA.avatar(s.rider, 'happy', P === 3 ? 56 : 68), { arc: 40, end: 0.55 });
          DA.after(440, () => { if (!ended) { DA.fx.hit(door, '#7bd389', 2); DA.fx.burst(door, { emoji: ['💚', '💛'], n: 7, spread: 60, size: 10 }); } });
          if (s.got === GOAL - 1) DA.matchPoint(s.i, DA.$('#ks' + s.i));
          K.who(s, `🏠 ${s.got}/${GOAL}`);
          s.lock = DA.gameTime + 700;
          DA.after(700, () => {
            if (ended) return;
            setOpen(s, false);
            if (s.got >= GOAL) {
              s.place = ++finished; K.done(s, `${s.place}등! 🏠 모두 집에 도착`); DA.sfx('fanfare');
              if (finished >= P) end('ALL CLEAR!');
              return;
            }
            s.face = 'idle'; board(s); K.who(s, `🏠 ${s.got}/${GOAL}`);
          });
        } else {
          s.wrong++; s.misses.push(K.missOf(s.q, s.v)); s.face = 'oops'; s.lock = DA.gameTime + 1500;
          DA.sfx('bad'); fl.classList.add('bad');
          DA.$('#er' + s.i).innerHTML = DA.avatar(s.rider, 'oops', P === 3 ? 60 : 72);
          DA.fx.float(car, '여기 아니에요!', '#ff6b6b', 30); DA.fx.jolt(car); DA.fx.edge('#ff4d6d', 320); DA.fx.shake();
          K.who(s, `🏠 ${s.got}/${GOAL}`);
          DA.after(1500, () => {
            if (ended) return;
            setOpen(s, false); fl.classList.remove('bad'); s.face = 'idle';
            DA.$('#er' + s.i).innerHTML = DA.avatar(s.rider, 'idle', P === 3 ? 60 : 72); K.who(s, `🏠 ${s.got}/${GOAL}`);
          });
        }
      }
      DA.handler = (p, c) => {
        const s = st[p];
        if (!s || ended || s.place || DA.gameTime < s.lock) return;
        if (c === 1) { if (s.y === s.to) openDoor(s); else DA.sfx('buzz'); return; }
        const n = Math.max(0, Math.min(2, s.to + (c === 0 ? -1 : 1)));
        if (n !== s.to) { s.to = n; if (s.open) setOpen(s, false); DA.sfx('move'); }
      };
      DA.loopFn = (dt) => {
        if (ended) return;
        const now = DA.gameTime, left = Math.max(0, LIMIT - (now - t0));
        DA.setTime(left, LIMIT);
        st.forEach((s) => {
          if (s.y !== s.to) {
            const d = s.to - s.y, step = (SPD * Math.min(dt, 50)) / 1000;
            s.y = Math.abs(d) <= step ? s.to : s.y + Math.sign(d) * step;
            if (s.y === s.to) { DA.sfx('tick'); DA.fx.jolt(DA.$('#ec' + s.i)); }
          }
          DA.$('#ec' + s.i).style.top = carTop(s.y) + 'px';
          FY.forEach((_, f) => DA.$(`#ef${s.i}_${f}`).classList.toggle('here', s.y === f));
          if (s.place) return;
          const want = s.v.correct;
          K.bot(s, now < s.lock ? -1 : s.to !== want ? (want < s.to ? 0 : 2) : s.y === s.to ? 1 : -1);
        });
        if (left <= 0) end('TIME UP!');
      };
      function end(text) { if (ended) return; ended = true; K.endQuiz(ctx, st, '주민', GOAL, text); }
      st.forEach((s) => { board(s); K.who(s, `🏠 0/${GOAL}`); DA.$('#ec' + s.i).style.top = carTop(0) + 'px'; });
    },
  };
  DA.GAMES.push(game);
})();
