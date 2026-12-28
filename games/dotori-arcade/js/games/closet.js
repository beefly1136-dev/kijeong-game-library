// 가정관 3. 옷장 짝 맞추기: 옷장 문을 두 개씩 열어 용어와 뜻(문제와 답) 짝을 찾는다.
(function () {
  DA.GAMES = DA.GAMES || [];
  const PAIRS = 6, TURN = 9000;
  function makePairs(n) {
    const terms = DA.filter('가정', ['용어']).map((q) => ({ a: q.text, b: q.opts[parseInt(q.ans, 10) - 1], ka: '용어', kb: '뜻' }));
    const mc = DA.filter('가정', ['객관식']).filter((q) => q.text.length <= 30 && !/아닌|않은|옳지/.test(q.text))
      .map((q) => ({ a: q.text, b: q.opts[parseInt(q.ans, 10) - 1], ka: '문제', kb: '답' })).filter((p) => p.b.length <= 16);
    const pool = DA.shuffle(terms).slice(0, 3).concat(DA.shuffle(mc));
    const out = [], seen = new Set();
    for (const p of pool) { if (out.length >= n) break; if (seen.has(p.b)) continue; seen.add(p.b); out.push(p); }
    return out;
  }
  const game = {
    id: 'closet', name: '옷장 짝 맞추기', hall: '가정', hallName: '가정관', icon: '🚪',
    desc: '옷장 문을 열어 용어와 뜻의 짝을 찾아요.',
    howto: ['옷장 문 12개 뒤에 용어(문제)와 뜻(답) 카드가 숨어 있어요. 내 차례에 문 2개를 열어요.', '왼쪽·오른쪽 키로 고르고 가운데 키로 열기! 짝이 맞으면 +150, 한 번 더!', '짝이 틀리면 문이 닫히고 다음 사람 차례예요. 어디 있었는지 잘 기억해요!'],
    eligible: (area) => (area === '가정' || area === '섞기') && makePairs(PAIRS).length >= PAIRS,
    play(ctx) {
      const P = ctx.players.length;
      const pairs = makePairs(PAIRS);
      const cards = DA.shuffle(pairs.flatMap((p, j) => [{ pair: j, side: 'a', text: p.a, kind: p.ka }, { pair: j, side: 'b', text: p.b, kind: p.kb }]));
      cards.forEach((c) => { c.open = false; c.owner = -1; });
      const LIMIT = P === 1 ? 75000 : 150000;
      const t0 = DA.gameTime;
      let ended = false, turn = 0, cursor = 0, first = -1, busy = false, turnAt = DA.gameTime, found = 0;
      const st = ctx.players.map((pl, i) => ({ i, pl, score: 0, correct: 0, wrong: 0, streak: 0, misses: [] }));

      DA.setBg('game-table');
      DA.show(`<div class="game soft hall-${game.hall} clfield">${DA.hud(game)}
        <div class="clturn" id="clt"></div><div class="closet" id="clb"></div><div class="clplayers n${P}" id="clp"></div></div>`);

      function drawBoard() {
        const pc = DA.PCOLORS[turn];
        DA.$('#clb').innerHTML = cards.map((c, k) => `<div class="cdoor ${c.open ? 'open ' + c.side : ''} ${c.owner >= 0 ? 'done' : ''} ${c.fresh ? 'fresh' : ''} ${k === cursor && !busy ? 'cur' : ''}" style="--pc:${c.owner >= 0 ? DA.PCOLORS[c.owner] : pc}">
          ${(c.fresh = false, '')}${c.open ? `<small>${c.kind}</small><span>${DA.esc(c.text)}</span>` : `<i>🚪</i><b>${k + 1}</b>`}</div>`).join('');
      }
      function botKey() {
        if (busy || ended) return -1;
        let target = -1;
        if (first >= 0) target = cards.findIndex((c, k) => k !== first && c.pair === cards[first].pair);
        else target = cards.findIndex((c) => !c.open && c.owner < 0);
        if (target < 0) return -1;
        if (target === cursor) return 1;
        const n = cards.length, fwd = (target - cursor + n) % n;
        return fwd <= n / 2 ? 2 : 0;
      }
      function drawTurn() {
        const s = st[turn], k = DA.keysOf(turn);
        DA.$('#clt').innerHTML = `<div class="turnbox" style="--pc:${DA.PCOLORS[turn]}">${DA.avatar(s.pl.char, 'happy', 46)}<div class="tt"><b>${P === 1 ? '짝을 모두 찾아요!' : `${turn + 1}P 차례!`}</b>
          <span><span class="hk">${k[0]}</span> <span class="hk">${k[2]}</span> 고르기 · <span class="hk go">${k[1]}</span> 열기</span></div><div class="tbar2"><i id="clbar"></i></div></div>
          <span class="clinfo">찾은 짝 ${found}/${PAIRS}</span>`;
        DA.$('#clt').dataset.bot = botKey(); DA.$('#clt').dataset.botp = turn;
      }
      function drawPlayers() {
        DA.$('#clp').innerHTML = st.map((s) => `<div class="lp ${s.i === turn ? 'on' : 'dim'}" style="--pc:${DA.PCOLORS[s.i]}">${DA.avatar(s.pl.char, s.i === turn ? 'happy' : 'idle', 44)}
          <div><b>${s.i + 1}P ${s.pl.char.name}</b><span class="pts">${s.score}</span></div><span class="lst">짝 ${s.correct}개</span></div>`).join('');
      }
      function drawAll() { drawBoard(); drawTurn(); drawPlayers(); }
      function nextTurn() { turn = (turn + 1) % P; turnAt = DA.gameTime; drawAll(); if (P > 1) DA.fx.banner(`${turn + 1}P 차례!`, { cls: 'small', color: DA.PCOLORS[turn], ms: 700, sfx: 'whoosh' }); }
      function flip(k) {
        const c = cards[k];
        if (c.open || c.owner >= 0) return;
        c.open = true; c.fresh = true; DA.sfx('pop');
        DA.after(0, () => { const d = DA.$('#clb') && DA.$('#clb').children[k]; if (d && !ended) DA.fx.ring(d, '#fff', 150, 350); });
        if (first < 0) { first = k; turnAt = DA.gameTime; drawAll(); return; }
        const a = cards[first], s = st[turn];
        busy = true; drawAll();
        if (a.pair === c.pair) {
          a.owner = c.owner = turn; s.correct++; s.streak++; found++;
          const pts = 150 + (s.streak >= 2 ? 50 : 0);
          s.score += pts;
          const el = DA.$('#clb').children[k];
          DA.sfx(s.streak >= 2 ? 'combo' : 'ok'); DA.fx.float(el, '+' + pts, '#ffe14d', 40); DA.fx.burst(el, { n: 18, spread: 120 });
          const el1 = DA.$('#clb').children[cards.indexOf(a)];
          DA.fx.fly(el1, el, '<span class="emo">✨</span>', { end: 1.2, spin: 360, arc: 90 });
          DA.fx.hit(el1, DA.PCOLORS[turn], 2); DA.after(420, () => { if (!ended) { DA.sfx('sparkle'); DA.fx.hit(DA.$('#clb').children[k], DA.PCOLORS[turn], 2); } });
          if (s.streak >= 2) DA.fx.banner(`${s.streak}연속 짝!`, { cls: 'small', color: '#ffd23f', ms: 800, sfx: false });
          DA.after(700, () => {
            if (ended) return;
            busy = false; first = -1; turnAt = DA.gameTime;
            if (found >= PAIRS) return end('ALL CLEAR!');
            drawAll();
          });
        } else {
          s.wrong++; s.streak = 0;
          const term = a.side === 'a' ? a : c.side === 'a' ? c : null;
          if (term && a.side !== c.side) s.misses.push({ text: term.text, answer: pairs[term.pair].b });
          DA.sfx('bad'); DA.fx.shake();
          DA.after(450, () => { if (ended) return; [cards.indexOf(a), k].forEach((n) => DA.fx.bump(DA.$('#clb').children[n], 'wob')); DA.fx.edge('#ff4d6d', 300); });
          DA.after(1400, () => {
            if (ended) return;
            a.open = false; c.open = false; first = -1; busy = false;
            if (P > 1) nextTurn(); else { turnAt = DA.gameTime; drawAll(); }
          });
        }
      }
      DA.handler = (p, c) => {
        if (ended || busy || p !== turn) return;
        const n = cards.length;
        if (c === 1) return flip(cursor);
        cursor = (cursor + (c === 0 ? n - 1 : 1)) % n;
        DA.sfx('move');
        // 손가락만 옮긴다 (판 전체를 다시 그리면 열린 문이 다시 뒤집혀 깜빡인다)
        DA.$('#clb').querySelectorAll('.cdoor').forEach((d, k) => d.classList.toggle('cur', k === cursor));
        DA.$('#clt').dataset.bot = botKey();
      };
      DA.loopFn = () => {
        if (ended) return;
        const left = Math.max(0, LIMIT - (DA.gameTime - t0));
        DA.setTime(left, LIMIT);
        const tl = Math.max(0, TURN - (DA.gameTime - turnAt));
        const bar = DA.$('#clbar'); if (bar) bar.style.width = (100 * tl) / TURN + '%';
        if (!busy && tl <= 0) {
          if (first >= 0) { cards[first].open = false; first = -1; }
          DA.sfx('warn');
          if (P > 1) nextTurn(); else { turnAt = DA.gameTime; drawAll(); }
        }
        if (left <= 0) end('TIME UP!');
      };
      function end(text) {
        if (ended) return;
        ended = true;
        cards.forEach((c) => { c.open = true; }); drawBoard();
        DA.finish(text, () => ctx.end(st.map((s) => ({ score: s.score, correct: s.correct, wrong: s.wrong, misses: s.misses, rank: s.score,
          note: `찾은 짝 ${s.correct}개` }))), text === 'TIME UP!' ? '#ff6b6b' : undefined);
      }
      drawAll();
    },
  };
  DA.GAMES.push(game);
})();
