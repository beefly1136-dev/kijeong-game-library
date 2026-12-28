// 가정관 · 가족 관계. 가족 사진관: 움직이는 뷰파인더로 정답 가족을 찰칵 찍는다.
(function () {
  const DA = window.DA, K = DA.kit;
  const GOAL = 6, LIMIT = 90000;
  const UNITS = ['가족 관계'];
  const FAM = ['ph-fam-a', 'ph-fam-b', 'ph-fam-c'];
  const TRIO = [[0, 1, 2], [3, 4, 5], [6, 7, 0]];
  const game = {
    id: 'studio', name: '가족 사진관', hall: '가정', hallName: '가정관', icon: '📸', field: '가족 관계',
    desc: '뷰파인더를 맞춰 정답 가족을 찰칵!',
    howto: ['가족 3팀이 보기 팻말을 들고 서 있어요. 뷰파인더(네모 틀)가 좌우로 계속 움직여요.', '왼쪽·오른쪽 키로 뷰파인더가 가는 방향을 바꾸고, 정답 가족이 틀 안에 들어오면 가운데 키로 찰칵!', `가운데에 딱 맞출수록 ⭐이 많아요. 사진 ${GOAL}장을 먼저 앨범에 붙이면 1등! 오답은 플래시 충전 2초.`],
    eligible: K.eligible('가정', ['객관식', 'OX'], 10),
    play(ctx) {
      const P = ctx.players.length, L = K.strips(P), W = L.W;
      const qs = K.pickField(ctx, '가정', UNITS, ['객관식', 'OX'], 30);
      const SX = [W / 6, W / 2, (W * 5) / 6], SY = 330, FW = Math.min(220, W / 3 - 12);
      const RANGE = (W / 6) * 0.6;
      const t0 = DA.gameTime;
      let ended = false, finished = 0, qi = 0;
      const st = ctx.players.map((pl, i) => ({ i, pl, x: W / 2, dir: 1, score: 0, got: 0, stars: 0, correct: 0, wrong: 0, misses: [], lock: 0, place: 0, face: 'idle' }));

      DA.setBgArt('game-studio', 'radial-gradient(circle at 50% 35%, #fff3dc 0%, #f3d9b8 60%, #d9b48f 100%)');
      DA.show(`<div class="game soft hall-${game.hall} kfield phfield">${DA.hud(game)}
        ${st.map((s) => K.stripHTML(s, L, 'phstrip', `<div class="kq" id="kq${s.i}"></div>
          ${SX.map((x, c) => `<div class="phscene" id="ps${s.i}_${c}" style="left:${x}px;top:${SY}px"><div class="phfam"></div><b class="phsign"></b></div>`).join('')}
          <div class="phframe" id="pf${s.i}" style="top:${SY}px;width:${FW}px"><i></i><i></i><i></i><i></i><span class="phdot"></span></div>
          <div class="phflash" id="pfl${s.i}"></div>
          <div class="phcam" id="pc${s.i}">${DA.hasArt('ph-camera') ? DA.art('ph-camera', 80) : '<span>📷</span>'}</div>
          <div class="phalbum" id="pa${s.i}">${Array.from({ length: GOAL }, (_, k) => `<i id="pp${s.i}_${k}"></i>`).join('')}</div>
          ${K.keys(s, ['◀ 왼쪽으로', '찰칵', '오른쪽으로 ▶'])}`)).join('')}</div>`);

      const speed = (s) => 0.14 + s.got * 0.025 + (DA.gameTime - t0) / 900000; // px/ms
      function ask(s) {
        s.q = qs[qi++ % qs.length]; s.v = DA.view(s.q);
        const order = DA.shuffle([0, 1, 2]);
        K.qbox(s, s.q);
        SX.forEach((_, c) => {
          const e = DA.$(`#ps${s.i}_${c}`), f = order[c];
          e.classList.toggle('off', s.v.off[c]); e.classList.remove('bad', 'good');
          e.querySelector('.phfam').innerHTML = s.v.off[c] ? '<span class="phempty">빈 의자</span>' : (DA.hasArt(FAM[f]) ? DA.art(FAM[f], 0, '', 'famimg', P === 3 ? 112 : 150).replace('width:0px;', 'width:auto;') : `<span class="phgroup">${TRIO[f].map((k, j) => DA.avatar(DA.CHARS[k % DA.CHARS.length], 'happy', (P === 3 ? 30 : 52) - (j === 2 ? (P === 3 ? 6 : 10) : 0))).join('')}</span>`);
          e.querySelector('.phsign').textContent = s.v.off[c] ? '' : s.v.labels[c];
        });
      }
      function snap(s) {
        const fr = DA.$('#pf' + s.i);
        DA.sfx('shutter');
        const fl = DA.$('#pfl' + s.i); fl.classList.remove('go'); void fl.offsetWidth; fl.classList.add('go');
        let c = -1, d = 1e9;
        SX.forEach((x, k) => { if (!s.v.off[k] && Math.abs(x - s.x) < d) { d = Math.abs(x - s.x); c = k; } });
        if (c < 0 || d > RANGE) { DA.fx.float(fr, '아무도 없어요', '#fff', 26); s.lock = DA.gameTime + 600; return; }
        const sc = DA.$(`#ps${s.i}_${c}`);
        if (c === s.v.correct) {
          const star = d < RANGE * 0.25 ? 3 : d < RANGE * 0.6 ? 2 : 1;
          s.got++; s.correct++; s.stars += star; s.score += 100 + star * 30; s.face = 'happy';
          DA.sfx(star === 3 ? 'combo' : 'ok'); sc.classList.add('good');
          DA.fx.float(sc, `${'⭐'.repeat(star)} +${100 + star * 30}`, '#ffd23f', 30);
          const slot = DA.$(`#pp${s.i}_${s.got - 1}`);
          if (slot) { slot.className = 'on'; slot.innerHTML = sc.querySelector('.phfam').innerHTML; DA.fx.bump(slot, 'bump'); }
          DA.fx.ring(sc, '#fff', 200); DA.fx.chain(s.correct);
          if (star === 3) { DA.fx.rays(sc, '#ffd23f', 380, 800); DA.fx.float(fr, '완벽해!', '#ff8fb1', 34); }
          if (slot) { DA.fx.fly(sc, slot, '<div class="flycard">📸</div>', { spin: 340, end: 0.35 }); DA.after(470, () => { if (!ended) DA.fx.hit(slot, '#ffd23f', 1); }); }
          if (s.got === GOAL - 1) DA.matchPoint(s.i, DA.$('#ks' + s.i));
          K.who(s, `📷 ${s.got}/${GOAL}`);
          s.lock = DA.gameTime + 650;
          DA.after(650, () => {
            if (ended) return;
            if (s.got >= GOAL) {
              s.place = ++finished; K.done(s, `${s.place}등! 📔 가족 앨범 완성`); DA.sfx('fanfare');
              if (finished >= P) end('ALL CLEAR!');
              return;
            }
            s.face = 'idle'; ask(s); K.who(s, `📷 ${s.got}/${GOAL}`);
          });
        } else {
          s.wrong++; s.misses.push(K.missOf(s.q, s.v)); s.face = 'oops'; s.lock = DA.gameTime + 2000;
          DA.sfx('bad'); sc.classList.add('bad'); fr.classList.add('blur');
          DA.fx.float(sc, '흐릿한 사진…', '#ff6b6b', 28); DA.fx.smoke(sc, { n: 8, color: 'rgba(200,190,205,.85)' }); DA.fx.edge('#ff4d6d', 320);
          K.who(s, '플래시 충전 중');
          DA.after(2000, () => { if (ended) return; fr.classList.remove('blur'); sc.classList.remove('bad'); s.face = 'idle'; K.who(s, `📷 ${s.got}/${GOAL}`); });
        }
      }
      DA.handler = (p, c) => {
        const s = st[p];
        if (!s || ended || s.place || DA.gameTime < s.lock) return;
        if (c === 1) snap(s);
        else { s.dir = c === 0 ? -1 : 1; DA.sfx('move'); }
      };
      DA.loopFn = (dt) => {
        if (ended) return;
        const now = DA.gameTime, left = Math.max(0, LIMIT - (now - t0));
        DA.setTime(left, LIMIT);
        st.forEach((s) => {
          const fr = DA.$('#pf' + s.i);
          if (!s.place) {
            s.x += s.dir * speed(s) * Math.min(dt, 50);
            const lo = FW / 2 - 10, hi = W - FW / 2 + 10;
            if (s.x < lo) { s.x = lo; s.dir = 1; } else if (s.x > hi) { s.x = hi; s.dir = -1; }
          }
          fr.style.left = s.x + 'px';
          fr.classList.toggle('lock', now < s.lock);
          const tx = SX[s.v.correct], dd = Math.abs(tx - s.x);
          fr.classList.toggle('near', !s.place && SX.some((x, k) => !s.v.off[k] && Math.abs(x - s.x) < RANGE * 0.25));
          if (s.place) return;
          // 봇: 정답 쪽으로 방향을 돌리고 가운데 근처에서 찰칵
          K.bot(s, now < s.lock ? -1 : dd < RANGE * 0.2 ? 1 : (tx < s.x) !== (s.dir < 0) ? (tx < s.x ? 0 : 2) : -1);
        });
        if (left <= 0) end('TIME UP!');
      };
      function end(text) { if (ended) return; ended = true; K.endQuiz(ctx, st, '사진', GOAL, text); }
      st.forEach((s) => { ask(s); K.who(s, `📷 0/${GOAL}`); });
    },
  };
  DA.GAMES.push(game);
})();
