// 흥미관 3. 도토리 받기 (학습 요소 없음): 떨어지는 도토리를 내 바구니로 받고 돌은 피한다.
(function () {
  DA.GAMES = DA.GAMES || [];
  const LIMIT = 40000, TOPY = 120, BOTY = 560;
  const game = {
    id: 'acorn', name: '도토리 받기', hall: '흥미', hallName: '흥미관', icon: '🌰',
    desc: '떨어지는 도토리를 받고 돌은 피해요.',
    howto: ['왼쪽·오른쪽 키를 누를 때마다 바구니가 한 칸씩 움직여요.', '도토리 +100, 반짝 황금 도토리 +300! 모두 같은 도토리가 떨어져요.', '🪨 돌을 받으면 -100점, 1초 멈춰요. 마지막 10초는 점수 2배!'],
    eligible: () => true,
    play(ctx) {
      const P = ctx.players.length;
      const t0 = DA.gameTime;
      const W = P === 1 ? 880 : P === 2 ? 560 : 400, GAPX = P === 1 ? 0 : 24;
      const X0 = (1280 - (W * P + GAPX * (P - 1))) / 2;
      let ended = false, items = [], nextSpawn = 600, uid = 0;
      const st = ctx.players.map((pl, i) => ({ i, pl, col: 1, score: 0, got: 0, rocks: 0, streak: 0, lock: false }));

      DA.setBg('game-chest');
      DA.show(`<div class="game soft hall-${game.hall} acfield">${DA.hud(game)}
        ${st.map((s) => `<div class="acstrip" id="as${s.i}" style="left:${X0 + s.i * (W + GAPX)}px;width:${W}px;--pc:${DA.PCOLORS[s.i]}">
          <div class="acitems" id="ai${s.i}"></div>
          <div class="acbasket" id="ab${s.i}"></div>
          <div class="ackeys">${[0, 2].map((c) => `<span><b class="hk" style="--pc:${DA.PCOLORS[s.i]}">${DA.keysOf(s.i)[c]}</b>${c === 0 ? '◀ 한 칸' : '한 칸 ▶'}</span>`).join('')}</div>
          <div class="acwho" id="aw${s.i}"></div></div>`).join('')}</div>`);

      const colX = (c) => (W / 3) * (c + 0.5);
      function drawWho(s) {
        DA.$('#aw' + s.i).innerHTML = `${DA.avatar(s.pl.char, s.lock ? 'oops' : 'idle', 44)}<b>${s.i + 1}P</b><span class="pts">${s.score}</span>${s.streak >= 3 ? `<em>${s.streak}콤보</em>` : ''}`;
      }
      function drawBasket(s) {
        const b = DA.$('#ab' + s.i);
        b.style.left = colX(s.col) + 'px';
        b.className = 'acbasket' + (s.lock ? ' stun' : '');
        b.innerHTML = `${DA.avatar(s.pl.char, s.lock ? 'oops' : 'happy', 52)}<span class="bk">🧺</span>`;
      }
      function spawn(el) {
        const r = Math.random();
        const type = r < 0.1 ? 'gold' : r < 0.36 ? 'rock' : 'acorn';
        const fall = Math.max(1250, 2500 - el * 0.032);
        const it = { id: ++uid, col: Math.floor(Math.random() * 3), type, at: DA.gameTime, fall, done: st.map(() => false) };
        items.push(it);
        st.forEach((s) => {
          const d = document.createElement('div');
          d.className = 'acit ' + type; d.id = `it${s.i}_${it.id}`;
          d.innerHTML = type === 'rock' ? '🪨' : DA.sp('acorn', type === 'gold' ? 84 : 64);
          d.style.left = colX(it.col) + 'px'; d.style.top = TOPY + 'px';
          DA.$('#ai' + s.i).appendChild(d);
        });
      }
      function resolve(s, it) {
        it.done[s.i] = true;
        const d = DA.$(`#it${s.i}_${it.id}`);
        if (s.col !== it.col) return;
        if (d) d.remove();
        const strip = DA.$('#as' + s.i), b = DA.$('#ab' + s.i);
        if (it.type === 'rock') {
          s.rocks++; s.streak = 0; s.score = Math.max(0, s.score - 100); s.lock = true;
          DA.sfx('slam'); DA.fx.bump(strip, 'hitbad'); DA.fx.float(b, '-100', '#ff4d6d', 40); DA.fx.burst(b, { emoji: ['💥', '🪨'], n: 9, spread: 110 }); DA.fx.explode(b); DA.fx.shake();
          DA.after(1000, () => { s.lock = false; if (!ended) { drawBasket(s); drawWho(s); } });
        } else {
          const pts = ((it.type === 'gold' ? 300 : 100) + (s.streak >= 5 ? 20 : 0)) * DA.mult();
          s.got++; s.streak++; s.score += pts;
          DA.sfx(it.type === 'gold' ? 'coin' : s.streak >= 3 ? 'combo' : 'ok');
          DA.fx.float(b, '+' + pts, it.type === 'gold' ? '#ffd23f' : '#fff', it.type === 'gold' ? 44 : 34);
          DA.fx.burst(b, { emoji: it.type === 'gold' ? ['⭐', '✨'] : ['✨'], n: it.type === 'gold' ? 12 : 5, spread: 90 });
          DA.fx.chain(s.streak); DA.fx.jolt(b);
          DA.fx.ring(b, it.type === 'gold' ? '#ffd23f' : '#fff', it.type === 'gold' ? 220 : 110, 350);
          if (it.type === 'gold') DA.fx.rays(b, '#ffd23f', 360, 700);
          if (s.streak % 10 === 0) { DA.fx.praise(strip, 0); DA.sfx('fever'); }
        }
        drawBasket(s); drawWho(s);
      }
      DA.handler = (p, c) => {
        const s = st[p];
        if (!s || ended || s.lock || c === 1) return;
        const n = Math.max(0, Math.min(2, s.col + (c === 0 ? -1 : 1)));
        if (n === s.col) return;
        s.col = n; DA.sfx('move'); drawBasket(s);
      };
      DA.loopFn = () => {
        if (ended) return;
        const el = DA.gameTime - t0, left = Math.max(0, LIMIT - el);
        DA.setTime(left, LIMIT);
        if (el >= nextSpawn && left > 1500) { spawn(el); nextSpawn = el + Math.max(430, 950 - el * 0.014); }
        items = items.filter((it) => {
          const k = (DA.gameTime - it.at) / it.fall;
          st.forEach((s) => {
            const d = DA.$(`#it${s.i}_${it.id}`);
            if (d) d.style.top = TOPY + k * (BOTY - TOPY) + 'px';
            if (k >= 1 && !it.done[s.i]) resolve(s, it);
          });
          if (k >= 1.25) { st.forEach((s) => { const d = DA.$(`#it${s.i}_${it.id}`); if (d) d.remove(); }); return false; }
          return true;
        });
        // 테스트용: 가장 가까운 좋은 도토리 자리
        st.forEach((s) => {
          const good = items.filter((it) => !it.done[s.i] && it.type !== 'rock').sort((a, b) => a.at - b.at)[0];
          DA.$('#as' + s.i).dataset.bot = good && good.col !== s.col ? (good.col < s.col ? 0 : 2) : -1; DA.$('#as' + s.i).dataset.botp = s.i;
        });
        if (left <= 0) end();
      };
      function end() {
        if (ended) return;
        ended = true;
        DA.finish('TIME UP!', () => ctx.end(st.map((s) => ({ score: s.score, correct: 0, wrong: 0, misses: [], rank: s.score, coins1: Math.min(8, Math.floor(s.score / 500)),
          note: `도토리 ${s.got}개 · 돌 ${s.rocks}번` }))), '#ff6b6b');
      }
      DA.feverGame = true;
      st.forEach((s) => { drawBasket(s); drawWho(s); });
    },
  };
  DA.GAMES.push(game);
})();
