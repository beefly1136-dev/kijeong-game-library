// 가정관 4. 리듬 키친: 프라이팬에서 튀어 오른 재료가 떨어지는 박자에 맞춰 팬을 친다. 조건에 맞는 재료만!
(function () {
  DA.GAMES = DA.GAMES || [];
  const LIMIT = 50000, BEAT = 500, AIR = 5, WIN = [80, 160, 260], PER = 8;
  const game = {
    id: 'rhythm', name: '리듬 키친', hall: '가정', hallName: '가정관', icon: '🍳',
    desc: '박자에 맞춰 팬을 쳐서 조건에 맞는 재료만 뒤집어요.',
    howto: ['프라이팬 3개에서 재료가 퐁! 튀어 올라요. 키 3개가 곧 팬 3개예요.', '위에 나온 조건에 맞는 재료만, 팬에 떨어지는 순간 그 팬의 키를 탁! PERFECT·GREAT·GOOD 판정!', '안 맞는 재료를 치면 타요(-50). 콤보를 이어 가세요. 마지막 10초는 점수 2배!'],
    eligible: (area) => (area === '가정' || area === '섞기') && DA.count(area === '섞기' ? '섞기' : '가정', ['분류']) >= 3,
    play(ctx) {
      const P = ctx.players.length;
      const area = ctx.area === '섞기' ? '섞기' : '가정';
      const sets = DA.pick(area, ['분류'], 6);
      const t0 = DA.gameTime;
      const W = P === 1 ? 940 : P === 2 ? 600 : 404, GAP = P === 1 ? 0 : 14;
      const X0 = (1280 - (W * P + GAP * (P - 1))) / 2;
      const PANY = 470, PEAK = P === 3 ? 250 : 290;
      const panX = (c) => (W / 6) * (1 + c * 2);
      let ended = false, items = [], uid = 0, nextBeat = 4, cond = null, condN = 0, setI = 0;
      const st = ctx.players.map((pl, i) => ({ i, pl, score: 0, combo: 0, best: 0, perfect: 0, great: 0, good: 0, miss: 0, burnt: 0, misses: [] }));

      DA.setBgArt('game-kitchen', 'radial-gradient(ellipse at 50% 20%, #ffe9c7, #f4b971 60%, #c97b3c)');
      DA.show(`<div class="game soft hall-${game.hall} rkfield">${DA.hud(game)}
        ${st.map((s) => `<div class="rkstrip" id="rs${s.i}" style="left:${X0 + s.i * (W + GAP)}px;width:${W}px;--pc:${DA.PCOLORS[s.i]}">
          <div class="rkwho" id="rw${s.i}"></div>
          <div class="rkcond" id="rc${s.i}"></div>
          <div class="rkitems" id="ri${s.i}"></div>
          ${[0, 1, 2].map((c) => `<div class="rkpan" id="rp${s.i}_${c}" style="left:${panX(c)}px;top:${PANY}px">
            <div class="rkring" id="rr${s.i}_${c}"></div>${DA.art('rk-pan', P === 3 ? 104 : 124, '<i class="rkpanfb"></i>')}
            <b class="hk" style="--pc:${DA.PCOLORS[s.i]}">${DA.keysOf(s.i)[c]}</b></div>`).join('')}
          <div class="rkjudge" id="rj${s.i}"></div>
          <div class="rkbot" data-botp="${s.i}" id="rb${s.i}"></div></div>`).join('')}</div>`);

      // 분류 묶음 → 조건(분류 하나)과 재료 목록
      function nextCond() {
        const q = sets[setI++ % sets.length];
        const cats = q.opts.filter(Boolean);
        const names = q.text.split('|').map((t) => t.trim());
        const ans = q.ans.split('|').map((a) => parseInt(a, 10) - 1);
        const k = Math.floor(Math.random() * cats.length);
        cond = { q, cat: cats[k], k, pool: names.map((n, j) => ({ n, ok: ans[j] === k, right: cats[ans[j]] })) };
        condN = 0;
        st.forEach((s) => { DA.$('#rc' + s.i).innerHTML = `<small>이것만 뒤집어요!</small><b>${DA.esc(cond.cat)}</b>`; DA.fx.bump(DA.$('#rc' + s.i), 'bump'); });
        DA.fx.banner(`🍳 ${cond.cat}만!`, { cls: 'small', color: '#ffd23f', ms: 900, sfx: 'warn' });
      }
      function spawn(beat) {
        if (!cond || condN >= PER) {
          if (items.some((it) => !it.gone)) return; // 이전 조건의 재료가 다 떨어진 뒤에 바꾼다
          nextCond();
        }
        condN++;
        const busy = items.filter((it) => !it.gone && Math.abs(it.land - (beat + AIR)) < 1.5).map((it) => it.c);
        const free = [0, 1, 2].filter((c) => !busy.includes(c));
        if (!free.length) return;
        const c = free[Math.floor(Math.random() * free.length)];
        const want = Math.random() < 0.55;
        const cand = cond.pool.filter((p) => p.ok === want);
        const p = (cand.length ? cand : cond.pool)[Math.floor(Math.random() * (cand.length ? cand.length : cond.pool.length))];
        const it = { id: ++uid, c, start: beat, land: beat + AIR, text: p.n, ok: p.ok, right: p.right, cat: cond.cat, res: st.map(() => null), gone: false };
        items.push(it);
        st.forEach((s) => {
          const d = document.createElement('div');
          d.className = 'rkit'; d.id = `ki${s.i}_${it.id}`;
          d.innerHTML = `${DA.art('rk-pancake', P === 3 ? 92 : 108, '<i class="rkcake"></i>')}<span>${DA.esc(it.text)}</span>`;
          d.style.left = panX(c) + 'px'; d.style.top = PANY + 'px';
          DA.$('#ri' + s.i).appendChild(d);
        });
        DA.sfx('pop');
      }
      const nowBeat = () => (DA.gameTime - t0) / BEAT;
      function judge(s, it, label, pts, color) {
        it.res[s.i] = label;
        const el = DA.$(`#ki${s.i}_${it.id}`), strip = DA.$('#rs' + s.i), j = DA.$('#rj' + s.i);
        j.textContent = label; j.style.color = color; j.style.left = Math.max(80, Math.min(W - 80, panX(it.c))) + 'px'; j.classList.remove('go'); void j.offsetWidth; j.classList.add('go');
        if (pts > 0) {
          s.combo++; s.best = Math.max(s.best, s.combo);
          const total = (pts + Math.min(10, s.combo) * 5) * DA.mult();
          s.score += total;
          if (el) { el.classList.add('flip'); DA.fx.burst(el, { emoji: label === 'PERFECT' ? ['✨', '⭐', '🔥'] : ['✨'], n: label === 'PERFECT' ? 14 : 7, spread: 100 }); }
          DA.sfx(s.combo % 10 === 0 ? 'combo' : 'ok'); DA.sfx('sizzle'); DA.fx.chain(s.combo);
          const pan = DA.$(`#rp${s.i}_${it.c}`);
          DA.fx.ring(pan, color, label === 'PERFECT' ? 230 : 140, 380);
          if (label === 'PERFECT') { DA.fx.rays(pan, '#ffd23f', 280, 500); DA.fx.jolt(strip); }
          DA.fx.smoke(pan, { n: 4, size: 24, spread: 50 });
          strip.classList.toggle('onfire', s.combo >= 8);
          if (s.combo === 8) { DA.sfx('fever'); DA.fx.float(strip.querySelector('.rkwho'), '🔥 불꽃 셰프!', '#ff9f1c', 34); }
          if (s.combo % 10 === 0) DA.fx.float(strip.querySelector('.rkwho'), `${s.combo} COMBO!`, '#ff6b6b', 34);
        } else {
          s.combo = 0; strip.classList.remove('onfire');
          if (pts < 0) { s.score = Math.max(0, s.score + pts); if (el) el.classList.add('burnt'); DA.sfx('bad'); DA.fx.bump(strip, 'hitbad'); DA.fx.shake();
            DA.fx.smoke(DA.$(`#rp${s.i}_${it.c}`), { n: 10, size: 40, color: 'rgba(50,40,45,.75)' }); DA.fx.edge('#ff4d6d', 300); }
        }
        drawWho(s);
      }
      DA.handler = (p, c) => {
        const s = st[p];
        if (!s || ended) return;
        const pan = DA.$(`#rp${s.i}_${c}`); pan.classList.remove('hit'); void pan.offsetWidth; pan.classList.add('hit');
        const nb = nowBeat();
        const it = items.filter((x) => x.c === c && !x.res[s.i] && Math.abs(x.land - nb) * BEAT <= WIN[2]).sort((a, b) => a.land - b.land)[0];
        if (!it) { DA.sfx('tick'); return; }
        const d = Math.abs(it.land - nb) * BEAT;
        if (!it.ok) { s.burnt++; s.misses.push({ text: `‘${it.text}’${DA.josa(it.text)} ${it.cat}?`, answer: `아니요, ${it.right}` }); judge(s, it, '탔다!', -50, '#333'); return; }
        if (d <= WIN[0]) { s.perfect++; judge(s, it, 'PERFECT', 150, '#ffd23f'); }
        else if (d <= WIN[1]) { s.great++; judge(s, it, 'GREAT', 100, '#7bd389'); }
        else { s.good++; judge(s, it, 'GOOD', 50, '#8ecae6'); }
      };
      function drawWho(s) {
        DA.$('#rw' + s.i).innerHTML = `${DA.avatar(s.pl.char, s.combo >= 5 ? 'happy' : 'idle', P === 3 ? 48 : 56)}<b>${s.i + 1}P ${s.pl.char.name}</b>
          <span class="sc">${s.score}</span>${s.combo >= 2 ? `<em>${s.combo} COMBO</em>` : ''}`;
      }
      DA.loopFn = () => {
        if (ended) return;
        const el = DA.gameTime - t0, left = Math.max(0, LIMIT - el);
        DA.setTime(left, LIMIT);
        const nb = el / BEAT;
        if (nb >= nextBeat && left > AIR * BEAT + 600) {
          spawn(nextBeat);
          const prog = el / LIMIT;
          nextBeat += prog < 0.5 ? 3 : 2.5;
        }
        items.forEach((it) => {
          if (it.gone) return;
          const u = (nb - it.start) / AIR;
          const y = PANY - (PANY - PEAK) * 4 * u * (1 - u);
          st.forEach((s) => {
            const d = DA.$(`#ki${s.i}_${it.id}`);
            if (!d) return;
            if (!it.res[s.i]) { d.style.top = Math.min(PANY, y) + 'px'; d.style.transform = `translate(-50%,-50%) rotate(${Math.sin(u * Math.PI * 3) * 18}deg)`; }
            const ring = DA.$(`#rr${s.i}_${it.c}`);
            if (u > 0.55 && u < 1.05 && !it.res[s.i]) { ring.style.opacity = 1; ring.style.transform = `translate(-50%,-50%) scale(${1 + Math.max(0, 1 - u) * 2.2})`; ring.classList.toggle('good', it.ok); }
          });
          if ((nb - it.land) * BEAT > WIN[2]) {
            st.forEach((s) => {
              if (!it.res[s.i]) {
                if (it.ok) { s.miss++; s.misses.push({ text: `‘${it.text}’${DA.josa(it.text)} ${it.cat}?`, answer: `네, ${it.cat}` }); judge(s, it, 'MISS', 0, '#ff6b6b'); }
                else { it.res[s.i] = 'PASS'; const d = DA.$(`#ki${s.i}_${it.id}`); if (d) d.classList.add('away'); }
              }
              DA.$(`#rr${s.i}_${it.c}`).style.opacity = 0;
            });
            it.gone = true;
            DA.after(500, () => st.forEach((s) => { const d = DA.$(`#ki${s.i}_${it.id}`); if (d) d.remove(); }));
          }
        });
        items = items.filter((it) => !it.gone || nb - it.land < 2);
        // 자동 시험용 표시
        st.forEach((s) => {
          const it = items.find((x) => x.ok && !x.res[s.i] && Math.abs(x.land - nb) * BEAT <= 110);
          DA.$('#rb' + s.i).dataset.bot = it ? it.c : -1;
        });
        if (left <= 0) end();
      };
      function end() {
        if (ended) return;
        ended = true;
        DA.finish('TIME UP!', () => ctx.end(st.map((s) => ({ score: s.score, correct: s.perfect + s.great + s.good, wrong: s.burnt + s.miss,
          misses: s.misses.slice(0, 6), rank: s.score, note: `PERFECT ${s.perfect} · 최고 ${s.best}콤보 · 탐 ${s.burnt}` }))));
      }
      DA.feverGame = true;
      st.forEach(drawWho);
    },
  };
  DA.GAMES.push(game);
})();
