// 가정관 1. 장보기 카트 달리기: 조건에 맞는 물건은 카트에 담고, 아닌 물건은 피한다.
(function () {
  DA.GAMES = DA.GAMES || [];
  const LIMIT = 55000, TOPY = 30, HITY = 0.86;
  const game = {
    id: 'cart', name: '장보기 카트', hall: '가정', hallName: '가정관', icon: '🛒',
    desc: '조건에 맞는 물건만 카트에 담아요.',
    howto: ['위에 “담을 것”이 나와요. 왼쪽·오른쪽 키로 카트를 한 칸씩 옮겨요.', '맞는 물건이 카트 앞 노란 선에 오면 가운데 키로 담기! +100', '틀린 물건은 -50, 잠깐 멈춰요. 담을 것은 중간에 바뀌고, 마지막 10초는 점수 2배!'],
    eligible: (area) => (area === '가정' || area === '섞기') && DA.count('가정', ['분류']) >= 2,
    play(ctx) {
      const P = ctx.players.length;
      const sets = DA.pick('가정', ['분류'], 6);
      const t0 = DA.gameTime;
      const W = P === 1 ? 880 : P === 2 ? 560 : 400, GAPX = P === 1 ? 0 : 24;
      const X0 = (1280 - (W * P + GAPX * (P - 1))) / 2;
      let ended = false, items = [], uid = 0, nextSpawn = 900, phase = -1, target = null, phaseLeft = 0;
      const st = ctx.players.map((pl, i) => ({ i, pl, col: 1, score: 0, correct: 0, wrong: 0, streak: 0, misses: [], lock: false }));

      DA.setBg('hall-home');
      DA.show(`<div class="game soft hall-${game.hall} acfield cartfield">${DA.hud(game, '')}
        ${st.map((s) => `<div class="acstrip ctstrip" id="as${s.i}" style="left:${X0 + s.i * (W + GAPX)}px;width:${W}px;--pc:${DA.PCOLORS[s.i]}">
          <div class="road"></div><div class="hitline"></div>
          <div class="acitems" id="ai${s.i}"></div>
          <div class="acbasket ctcart" id="ab${s.i}"></div>
          <div class="ackeys ctkeys">${(() => { const k = DA.keysOf(s.i); return `<span><b class="hk" style="--pc:${DA.PCOLORS[s.i]}">${k[0]}</b> ◀</span><span><b class="hk go" style="--pc:${DA.PCOLORS[s.i]}">${k[1]}</b> 담기</span><span>▶ <b class="hk" style="--pc:${DA.PCOLORS[s.i]}">${k[2]}</b></span>`; })()}</div>
          <div class="acwho" id="aw${s.i}"></div><div class="ctcond" id="ct${s.i}"></div></div>`).join('')}</div>`);

      function newPhase() {
        phase++;
        const set = sets[phase % sets.length];
        const cats = set.opts.filter(Boolean);
        const pairs = set.text.split('|').map((t, j) => ({ text: t.trim(), cat: parseInt(set.ans.split('|')[j], 10) - 1 }));
        const k = Math.floor(Math.random() * cats.length);
        target = { set, cats, pairs, k, name: cats[k], left: 9 };
        DA.$('#hudq').innerHTML = `🛒 담을 것: <b>${DA.esc(target.name)}</b>`;
        st.forEach((s) => { DA.$('#ct' + s.i).innerHTML = `<small>담을 것</small><b>${DA.esc(target.name)}</b>`; DA.fx.bump(DA.$('#ct' + s.i), 'bump'); });
        DA.fx.banner(`담을 것: ${target.name}`, { cls: 'small', color: '#ff9f1c', ms: 1300, sfx: 'warn' });
      }
      const colX = (c) => (W / 3) * (c + 0.5);
      function drawWho(s) { DA.$('#aw' + s.i).innerHTML = `${DA.avatar(s.pl.char, s.lock ? 'oops' : 'idle', 44)}<b>${s.i + 1}P</b><span class="pts">${s.score}</span>${s.streak >= 3 ? `<em>${s.streak}콤보</em>` : ''}`; }
      function drawCart(s) {
        const b = DA.$('#ab' + s.i);
        b.style.left = colX(s.col) + 'px';
        b.className = 'acbasket ctcart' + (s.lock ? ' stun' : '');
        b.innerHTML = `${DA.avatar(s.pl.char, s.lock ? 'oops' : 'happy', 46)}<span class="bk">🛒</span>`;
      }
      function spawn(el) {
        if (!target || target.left <= 0) newPhase();
        target.left--;
        const good = Math.random() < 0.55;
        const pool = target.pairs.filter((x) => (x.cat === target.k) === good);
        const pick = (pool.length ? pool : target.pairs)[Math.floor(Math.random() * (pool.length ? pool.length : target.pairs.length))];
        const it = { id: ++uid, col: Math.floor(Math.random() * 3), text: pick.text, good: pick.cat === target.k, catName: target.cats[pick.cat], tname: target.name, at: DA.gameTime,
          fall: Math.max(2600, 4200 - el * 0.03), done: st.map(() => false) };
        items.push(it);
        st.forEach((s) => {
          const d = document.createElement('div');
          d.className = 'ctit'; d.id = `it${s.i}_${it.id}`; d.textContent = it.text;
          d.style.left = colX(it.col) + 'px'; d.style.top = TOPY + '%';
          DA.$('#ai' + s.i).appendChild(d);
        });
      }
      const prog = (it) => (DA.gameTime - it.at) / it.fall;
      function hurt(s, pts, label) {
        s.score = Math.max(0, s.score - pts); s.streak = 0; s.lock = true;
        const b = DA.$('#ab' + s.i);
        DA.fx.float(b, label, '#ff4d6d', 34); DA.fx.bump(DA.$('#as' + s.i), 'hitbad'); DA.sfx('bad'); DA.sfx('slam');
        DA.fx.explode(b); DA.fx.burst(b, { emoji: ['💥', '💫'], n: 7, spread: 90 }); DA.fx.shake();
        drawCart(s); drawWho(s);
        DA.after(800, () => { s.lock = false; if (!ended) { drawCart(s); drawWho(s); } });
      }
      function take(s) {
        const it = items.find((x) => !x.done[s.i] && x.col === s.col && prog(x) >= HITY - 0.16 && prog(x) <= 1.02);
        const b = DA.$('#ab' + s.i);
        b.classList.remove('grab'); void b.offsetWidth; b.classList.add('grab');
        if (!it) { DA.sfx('pick'); return; }
        it.done[s.i] = true;
        const d = DA.$(`#it${s.i}_${it.id}`);
        if (it.good) {
          s.correct++; s.streak++;
          const pts = (100 + (s.streak >= 3 ? 20 : 0)) * DA.mult();
          s.score += pts;
          if (d) d.classList.add('into');
          DA.sfx(s.streak >= 3 ? 'combo' : 'ok'); DA.fx.float(b, '+' + pts, '#ffe14d', 36); DA.fx.burst(b, { n: 10, spread: 80 });
          if (d) DA.fx.fly(d, b, `<div class="flycard">${DA.esc(it.text)}</div>`, { arc: 50, end: 0.2, ms: 320 });
          DA.fx.chain(s.streak); DA.fx.ring(b, '#ffd23f', 160, 380); DA.fx.jolt(b);
          drawWho(s);
        } else {
          s.wrong++;
          s.misses.push({ text: `${it.text}${DA.josa(it.text)} ${it.tname}?`, answer: `아니요, ${it.catName}` });
          if (d) d.classList.add('bad');
          hurt(s, 50, `✖ ${it.catName}!`);
        }
      }
      DA.handler = (p, c) => {
        const s = st[p];
        if (!s || ended || s.lock) return;
        if (c === 1) return take(s);
        const n = Math.max(0, Math.min(2, s.col + (c === 0 ? -1 : 1)));
        if (n !== s.col) { s.col = n; DA.sfx('move'); drawCart(s); }
      };
      DA.loopFn = () => {
        if (ended) return;
        const el = DA.gameTime - t0, left = Math.max(0, LIMIT - el);
        DA.setTime(left, LIMIT);
        // 담을 것은 이전 물건이 모두 지나간 뒤에 바꾼다
        const waiting = target && target.left <= 0 && items.some((it) => it.done.some((d) => !d));
        if (el >= nextSpawn && left > 2500 && !waiting) { spawn(el); nextSpawn = el + Math.max(800, 1500 - el * 0.012); }
        items = items.filter((it) => {
          const k = prog(it);
          st.forEach((s) => {
            const d = DA.$(`#it${s.i}_${it.id}`);
            if (d && !it.done[s.i]) { d.style.top = `calc(${TOPY}% + ${k} * (${HITY * 100 - TOPY}% - 0px))`; d.classList.toggle('near', k >= HITY - 0.16 && k <= 1.02 && it.col === s.col); }
            if (k > 1.02 && !it.done[s.i]) {
              it.done[s.i] = true;
              if (it.col === s.col && !it.good && !s.lock) { if (d) d.classList.add('bad'); hurt(s, 50, '쿵! -50'); }
              else if (d) d.classList.add('pass');
            }
          });
          if (k > 1.3) { st.forEach((s) => { const d = DA.$(`#it${s.i}_${it.id}`); if (d) d.remove(); }); return false; }
          return true;
        });
        st.forEach((s) => {
          const live = items.filter((it) => !it.done[s.i]).sort((a, b) => a.at - b.at);
          const near = live.find((it) => it.good && it.col === s.col && prog(it) >= HITY - 0.12);
          const tgt = live.find((it) => it.good);
          const threat = live.find((it) => !it.good && it.col === s.col && prog(it) > 0.55);
          let bot = -1;
          if (near) bot = 1; else if (threat) bot = s.col === 0 ? 2 : 0; else if (tgt && tgt.col !== s.col) bot = tgt.col < s.col ? 0 : 2;
          const strip = DA.$('#as' + s.i); strip.dataset.bot = s.lock ? -1 : bot; strip.dataset.botp = s.i;
        });
        if (left <= 0) end();
      };
      function end() {
        if (ended) return;
        ended = true;
        DA.finish('TIME UP!', () => ctx.end(st.map((s) => ({ score: s.score, correct: s.correct, wrong: s.wrong, misses: s.misses, rank: s.score,
          note: `알맞게 담은 물건 ${s.correct}개` }))), '#ff6b6b');
      }
      DA.feverGame = true;
      st.forEach((s) => { drawCart(s); drawWho(s); });
    },
  };
  DA.GAMES.push(game);
})();
