// 기술관 3. 다리 쌓기: 떨어지는 단계 블록을 좌우로 옮겨 알맞은 순서 칸에 내려 다리를 잇는다.
(function () {
  DA.GAMES = DA.GAMES || [];
  const GOAL = 3, LIMIT = 110000, FALL = 3800, FAST = 260;
  const game = {
    id: 'bridge', name: '다리 쌓기', hall: '기술', hallName: '기술관', icon: '🌉',
    desc: '단계 블록을 순서 칸에 내려 다리를 이어요.',
    howto: ['위에서 단계 블록이 떨어져요. 왼쪽·오른쪽 키로 옮겨서 몇 번째 단계인지 맞는 칸 위에 맞춰요.', '가운데 키를 누르면 쿵! 바로 떨어져요. 1·2·3번째 칸이 다 차면 다리 완성!', '틀린 칸에 떨어지면 첨벙! 블록은 다시 와요. 다리 3개를 먼저 지으면 그 판은 바로 끝!'],
    eligible: (area) => (area === '기술' || area === '섞기') && DA.count('기술', ['순서']) >= 4,
    play(ctx) {
      const P = ctx.players.length;
      const qs = DA.pick('기술', ['순서'], 10);
      const t0 = DA.gameTime;
      let ended = false, finished = 0;
      const st = ctx.players.map((pl, i) => ({ i, pl, qi: i, q: null, queue: [], placed: [false, false, false], blk: null, built: 0, done: false, place: 0, finishAt: 0,
        score: 0, correct: 0, wrong: 0, streak: 0, misses: [], face: 'idle', busy: false, missedQ: false }));

      DA.setBg('game-bridge');
      DA.show(`<div class="game soft hall-${game.hall}">${DA.hud(game)}
        <div class="lanes n${P} brlanes">${st.map((s) => `<div class="lane brlane" id="lane${s.i}" style="--pc:${DA.PCOLORS[s.i]}">
          <div class="brwho" id="bw${s.i}"></div>
          <div class="brmain"><div class="qtext" id="bq${s.i}"></div>
            <div class="brfield" id="bf${s.i}"><div class="brblk" id="bb${s.i}"></div><div class="water"></div>
              <div class="slots" id="bs${s.i}"></div></div></div>
          <div class="brside"><div class="brkeys" id="bk${s.i}"></div><div class="brcount" id="bc${s.i}"></div></div></div>`).join('')}</div></div>`);

      function setQ(s) {
        s.q = qs[s.qi % qs.length]; s.placed = [false, false, false]; s.missedQ = false;
        s.queue = DA.shuffle([0, 1, 2]);
        DA.$('#bq' + s.i).textContent = '📐 ' + s.q.text;
        drawSlots(s); spawn(s); drawWho(s); drawSide(s);
      }
      function spawn(s) {
        const ord = s.queue.shift();
        s.blk = { ord, col: 1, at: DA.gameTime, fast: false, fastAt: 0, y0: 0 };
        const b = DA.$('#bb' + s.i); b.textContent = s.q.opts[ord]; b.className = 'brblk in';
      }
      function drawSlots(s) {
        DA.$('#bs' + s.i).innerHTML = [0, 1, 2].map((k) => `<div class="slot ${s.placed[k] ? 'on' : ''}">${s.placed[k] ? `<b>${DA.esc(s.q.opts[k])}</b>` : `<span>${k + 1}번째</span>`}</div>`).join('');
      }
      function drawWho(s) { DA.$('#bw' + s.i).innerHTML = DA.whoHTML(s.pl, s.i, s.face, P === 3 ? 56 : 72, s.score, s.streak); }
      function drawSide(s) {
        const k = DA.keysOf(s.i);
        DA.$('#bk' + s.i).innerHTML = `<span class="hk">${k[0]}</span><small>◀</small><span class="hk go">${k[1]}</span><small>쿵!</small><span class="hk">${k[2]}</span><small>▶</small>`;
        DA.$('#bc' + s.i).innerHTML = Array.from({ length: GOAL }, (_, j) => `<span class="${j < s.built ? 'on' : ''}">🌉</span>`).join('');
      }
      const prog = (s) => {
        const b = s.blk; if (!b) return 0;
        if (b.fast) return Math.min(1, b.y0 + (DA.gameTime - b.fastAt) / FAST);
        return Math.min(1, (DA.gameTime - b.at) / Math.max(2200, FALL - s.built * 500));
      };
      function land(s) {
        const b = s.blk, lane = DA.$('#lane' + s.i), el = DA.$('#bb' + s.i);
        s.blk = null;
        if (b.col === b.ord) {
          s.placed[b.ord] = true; s.correct++; s.streak++; s.face = 'happy';
          const pts = 100 + (s.streak >= 3 ? 20 : 0);
          s.score += pts; el.className = 'brblk gone'; drawSlots(s);
          DA.cheer(lane, pts, s.streak, DA.$('#bs' + s.i).children[b.ord]); DA.sfx('slam');
          { const slot = DA.fx.pos(DA.$('#bs' + s.i).children[b.ord]), foot = { x: slot.x, y: slot.y + slot.h / 2 };
            DA.fx.smoke(foot, { n: 9, ground: true, spread: 110, size: 28, color: 'rgba(214,190,150,.9)' }); DA.fx.jolt(DA.$('#bf' + s.i)); }
          if (s.placed.every(Boolean)) {
            s.built++; s.score += 150; drawSide(s);
            DA.$('#bf' + s.i).insertAdjacentHTML('beforeend', '<div class="brdeck"></div><div class="car"><img src="assets/sp/bridge-car.webp" alt=""></div>');
            DA.fx.float(DA.$('#bf' + s.i), '다리 완성! +150', '#7bd389', 40);
            DA.sfx('fever'); DA.fx.rays(DA.$('#bf' + s.i), '#ffd23f', 460, 900);
            [0, 260, 520].forEach((d, k) => DA.after(d, () => { const f = DA.$('#bf' + s.i); if (!f) return; const q = DA.fx.pos(f); DA.fx.hit({ x: q.x + (k - 1) * q.w * 0.3, y: q.y - q.h * 0.2 }, ['#ff6b6b', '#4ecdc4', '#ffd23f'][k], 2); }));
            if (s.built === GOAL - 1) DA.matchPoint(s.i, lane);
            if (s.built >= GOAL) {
              s.done = true; s.place = ++finished; s.finishAt = DA.gameTime; drawWho(s);
              lane.insertAdjacentHTML('beforeend', `<div class="donebox">${DA.avatar(s.pl.char, 'win', 80)} ${s.place}등 완성!</div>`);
              DA.sfx('win'); DA.fx.banner(`${s.i + 1}P 다리 3개 완성!`, { cls: 'small', color: DA.PCOLORS[s.i], ms: 1200, sfx: false }); DA.fx.confetti(30);
              if (finished === 1) DA.after(900, () => end('FINISH!'));
              return;
            }
            s.busy = true;
            DA.after(1300, () => { if (ended) return; s.busy = false; DA.$('#bf' + s.i).querySelectorAll('.car,.brdeck').forEach((x) => x.remove()); s.qi += P; setQ(s); });
            drawWho(s);
            return;
          }
        } else {
          s.wrong++; s.streak = 0; s.face = 'oops'; s.queue.push(b.ord);
          if (!s.missedQ) { s.missedQ = true; s.misses.push({ text: s.q.text, answer: s.q.opts.join(' → ') }); }
          el.className = 'brblk splash'; DA.boo(lane); DA.sfx('splash');
          DA.fx.ring(el, '#4ecdc4', 200); DA.fx.burst(el, { emoji: ['💧', '💦'], n: 14, spread: 150 });
          const sp = document.createElement('img'); sp.src = 'assets/sp/splash.webp'; sp.className = 'brsplash'; sp.style.left = `calc(${(b.col * 100) / 3}% + 16.66%)`;
          DA.$('#bf' + s.i).appendChild(sp); DA.after(700, () => sp.remove());
          DA.fx.float(DA.$('#bs' + s.i).children[b.col], '첨벙!', '#4ecdc4', 36);
        }
        drawWho(s);
        s.busy = true;
        DA.after(650, () => { if (ended) return; s.busy = false; s.face = 'idle'; drawWho(s); spawn(s); });
      }
      DA.handler = (p, c) => {
        const s = st[p];
        if (!s || ended || s.done || s.busy || !s.blk) return;
        if (c === 1) { if (!s.blk.fast) { s.blk.y0 = prog(s); s.blk.fast = true; s.blk.fastAt = DA.gameTime; DA.sfx('whoosh'); } return; }
        if (s.blk.fast) return;
        const n = Math.max(0, Math.min(2, s.blk.col + (c === 0 ? -1 : 1)));
        if (n !== s.blk.col) { s.blk.col = n; DA.sfx('move'); }
      };
      DA.loopFn = () => {
        if (ended) return;
        const left = Math.max(0, LIMIT - (DA.gameTime - t0));
        DA.setTime(left, LIMIT);
        st.forEach((s) => {
          const lane = DA.$('#lane' + s.i);
          if (!s.blk || s.done) { lane.dataset.bot = -1; return; }
          const k = prog(s), b = DA.$('#bb' + s.i);
          b.style.left = `calc(${(s.blk.col * 100) / 3}% + 6px)`;
          b.style.top = `calc(${k} * (100% - 74px))`;
          if (s.blk.fast && DA.gameTime - (s.ghostAt || 0) > 40) { s.ghostAt = DA.gameTime; DA.fx.ghost(b); }
          lane.dataset.bot = s.busy ? -1 : s.blk.col < s.blk.ord ? 2 : s.blk.col > s.blk.ord ? 0 : 1;
          if (k >= 1) land(s);
        });
        if (left <= 0) end('TIME UP!');
      };
      function end(text) {
        if (ended) return;
        ended = true;
        DA.finish(text, () => ctx.end(st.map((s) => ({ score: s.score, correct: s.correct, wrong: s.wrong, misses: s.misses,
          rank: s.done ? 1e9 - s.finishAt : (s.built * 3 + s.placed.filter(Boolean).length) * 1e5 + s.score, note: s.done ? `${s.place}등으로 다리 ${GOAL}개 완성` : `다리 ${s.built}/${GOAL}개` }))), text === 'TIME UP!' ? '#ff6b6b' : undefined);
      }
      st.forEach(setQ);
    },
  };
  DA.GAMES.push(game);
})();
