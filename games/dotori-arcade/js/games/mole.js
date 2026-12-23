// 흥미관 1. 두더지 잡기 (학습 요소 없음): 튀어나온 두더지 구멍의 키를 재빨리 누른다.
(function () {
  DA.GAMES = DA.GAMES || [];
  const LIMIT = 40000;
  const game = {
    id: 'mole', name: '두더지 잡기', hall: '흥미', hallName: '흥미관', icon: '🔨',
    desc: '튀어나온 두더지를 재빨리 잡아요. 폭탄은 조심!',
    howto: ['내 줄의 구멍 3개(2인은 1P 윗줄 · 2P 아랫줄)에서 두더지가 튀어나와요. 그 구멍의 키를 재빨리 눌러요!', '갈수록 빨라지고 여러 마리가 한꺼번에 나와요. 황금 두더지는 3배!', '💣 폭탄 두더지를 치면 점수가 깎이고 1초 멈춰요. 마지막 10초는 점수 2배!'],
    eligible: () => true,
    play(ctx) {
      const P = ctx.players.length;
      const t0 = DA.gameTime;
      let ended = false, wave = 0, lastHole = -1, up = 1150;
      const st = ctx.players.map((pl, i) => ({ i, pl, score: 0, hits: 0, bombs: 0, streak: 0, lock: false, moles: [], face: 'idle' }));

      DA.setBg('game-mole');
      const ROWY = [182, 366, 552], rows = P === 1 ? [1] : P === 2 ? [0, 2] : [0, 1, 2];
      DA.show(`<div class="game hall-${game.hall} molefield fun">${DA.hud(game)}
        ${st.map((s) => `<div class="mrow" id="ml${s.i}" style="--pc:${DA.PCOLORS[s.i]};top:${ROWY[rows[s.i]] - 120}px"></div>`).join('')}
        ${P === 2 ? `<div class="mmid" style="top:${ROWY[1] - 74}px"><span style="--pc:${DA.PCOLORS[0]}">▲ 1P는 윗줄</span><span style="--pc:${DA.PCOLORS[1]}">2P는 아랫줄 ▼</span></div>` : ''}</div>`);

      // 뒤로 갈수록 빨라지고, 한 번에 여러 마리가 튀어나온다.
      function nextWave() {
        if (ended) return;
        const my = ++wave;
        const el = Math.min(1, (DA.gameTime - t0) / LIMIT), e2 = el * el;
        up = Math.max(360, 1000 - el * 450 - e2 * 200);
        const maxN = el < 0.2 ? 1 : el < 0.5 ? 2 : 3;
        let n = 1 + Math.floor(Math.random() * maxN);
        if (el >= 0.75 && Math.random() < 0.5) n = 3;
        let holes = DA.shuffle([0, 1, 2]).slice(0, n);
        if (n === 1 && holes[0] === lastHole) holes = [(lastHole + 1 + Math.floor(Math.random() * 2)) % 3];
        lastHole = holes[0];
        const types = holes.map(() => { const r = Math.random(); return r < 0.12 ? 'gold' : r < 0.12 + 0.18 + el * 0.12 ? 'bomb' : 'normal'; });
        if (types.every((t) => t === 'bomb')) types[0] = 'normal';
        st.forEach((s) => { s.moles = holes.map((h, k) => ({ hole: h, type: types[k], at: DA.gameTime, hit: false })); });
        if (n >= 2) DA.sfx('pop');
        drawAll();
        DA.after(up, () => {
          if (my !== wave || ended) return;
          st.forEach((s) => { if (s.moles.some((m) => !m.hit && m.type !== 'bomb')) s.streak = 0; s.moles = []; });
          drawAll();
          DA.after(Math.max(70, 360 - el * 290) + Math.random() * 120, nextWave);
        });
      }
      function drawLane(s) {
        const keys = DA.keysOf(s.i);
        const live = s.moles.find((m) => !m.hit && m.type !== 'bomb');
        const bot = live && !s.lock ? live.hole : -1;
        const holes = [0, 1, 2].map((h) => {
          const m = s.moles.find((x) => x.hole === h);
          let inner = '';
          if (m) {
            const sp = m.hit ? (m.type === 'gold' ? 'mole-gold' : 'mole-hit') : m.type === 'gold' ? 'mole-gold' : 'mole';
            const tag = m.type === 'bomb' ? '<div class="tag bad">💣 폭탄!</div>' : m.type === 'gold' ? '<div class="tag gold">★ 황금 ★</div>' : '';
            inner = `<div class="mole up ${m.type} ${m.hit && m.fresh ? 'hit' : ''}">${DA.sp(sp, 96)}${tag}</div>${m.hit && m.fresh ? '<span class="hammer">🔨</span>' : ''}`;
            m.fresh = false;
          }
          return `<div class="hole h${h}">${inner}<span class="hk">${keys[h]}</span></div>`;
        }).join('');
        const el = DA.$('#ml' + s.i);
        el.innerHTML = `<div class="mwho">${DA.whoHTML(s.pl, s.i, s.face, 64, s.score, s.streak)}</div><div class="holes" data-bot="${bot}">${holes}</div>`;
        el.classList.toggle('locked', s.lock);
      }
      function drawAll() { st.forEach(drawLane); }

      DA.handler = (p, c) => {
        const s = st[p];
        if (!s || ended || s.lock) return;
        const m = s.moles.find((x) => x.hole === c);
        if (!m || m.hit) return;
        m.hit = true; m.fresh = true;
        const lane = DA.$('#ml' + s.i);
        if (m.type === 'bomb') {
          s.bombs++; s.streak = 0; s.score = Math.max(0, s.score - 100); s.lock = true; s.face = 'oops';
          drawLane(s); DA.sfx('boom'); DA.fx.shake(true); DA.fx.flash('#ff4d6d', 200);
          const h = lane.querySelectorAll('.hole')[c];
          DA.fx.explode(h);
          DA.fx.burst(h, { emoji: ['💥', '🔥'], n: 10, spread: 120 }); DA.fx.float(h, '-100', '#ff4d6d', 44);
          DA.after(1000, () => { s.lock = false; s.face = 'idle'; if (!ended) drawLane(s); });
          return;
        }
        const ms = DA.gameTime - m.at;
        s.hits++; s.streak++; s.face = 'happy';
        const pts = Math.round((60 + 90 * Math.max(0, 1 - ms / up)) * (m.type === 'gold' ? 3 : 1) + (s.streak >= 5 ? 30 : 0)) * DA.mult();
        s.score += pts;
        drawLane(s); DA.sfx('hit');
        const h = lane.querySelectorAll('.hole')[c];
        DA.cheer(lane, pts, s.streak, h);
        DA.fx.smoke(h, { n: 6, ground: true, spread: 90, size: 24, color: 'rgba(160,115,75,.85)' }); DA.fx.jolt(h);
        if (ms < up * 0.3) DA.fx.float({ x: DA.fx.pos(h).x - 90, y: DA.fx.pos(h).y }, '번개!', '#8ee7ff', 30);
        if (m.type === 'gold') { DA.fx.rays(h, '#ffd23f', 340, 700); DA.sfx('sparkle'); }
        const hp = DA.fx.pos(h);
        if (m.type === 'gold') { DA.fx.float({ x: hp.x, y: hp.y + 46 }, 'GOLD ×3!', '#ffd23f', 40); DA.sfx('coin'); }
        if (s.moles.every((x) => x.hit || x.type === 'bomb') && s.moles.filter((x) => x.type !== 'bomb').length >= 2) DA.fx.float({ x: hp.x, y: hp.y - 96 }, '싹쓸이!', '#7bd389', 32);
      };
      let sped = 0;
      DA.loopFn = () => {
        if (ended) return;
        const el2 = DA.gameTime - t0;
        if (sped === 0 && el2 > LIMIT * 0.2) { sped = 1; DA.fx.banner('두 마리 등장!', { cls: 'small', color: '#ff9f1c', ms: 900, sfx: 'warn' }); }
        if (sped === 1 && el2 > LIMIT * 0.5) { sped = 2; DA.fx.banner('SPEED UP! 세 마리!', { cls: 'small', color: '#ff4d6d', ms: 900, sfx: 'warn' }); }
        const left = Math.max(0, LIMIT - (DA.gameTime - t0));
        DA.setTime(left, LIMIT);
        if (left <= 0) end();
      };
      function end() {
        if (ended) return;
        ended = true;
        DA.finish('TIME UP!', () => ctx.end(st.map((s) => ({ score: s.score, correct: 0, wrong: 0, misses: [], rank: s.score, coins1: Math.min(8, Math.floor(s.score / 400)),
          note: `두더지 ${s.hits}마리 · 폭탄 ${s.bombs}번` }))), '#ff6b6b');
      }
      DA.feverGame = true;
      drawAll();
      DA.after(500, nextWave);
    },
  };
  DA.GAMES.push(game);
})();
