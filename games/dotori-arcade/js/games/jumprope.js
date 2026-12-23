// 흥미관. 도토리 줄넘기 (학습 요소 없음): 거북이 할아버지 둘이 돌리는 긴 줄을 다 같이 넘는다.
(function () {
  const DA = window.DA, K = DA.kit;
  const LIMIT = 60000, AIR = 520, TRICK = 180, HEARTS = 3;
  const GROUND = 604, TW = 176, TH = Math.round(TW * 512 / 381);
  const TL = 40, TR = 1280 - 40 - TW, TTOP = GROUND + 6 - TH; // 거북이 할아버지 발이 땅에 닿게
  const RX0 = TL + TW * (1 - 0.105), RX1 = TR + TW * 0.105, HY = Math.round(TTOP + TH * 0.44); // 줄 손잡이 위치
  const RTOP = 230, RBOT = GROUND + 10;
  const game = {
    id: 'jumprope', name: '도토리 줄넘기', hall: '흥미', hallName: '흥미관', icon: '🪢',
    desc: '돌아가는 긴 줄을 타이밍 맞춰 넘어요!',
    howto: ['거북이 할아버지 두 분이 긴 줄을 돌려요. 줄이 발밑에 닿기 직전에 가운데 키로 점프!', '공중에서 왼쪽·오른쪽 키를 누르면 묘기 +50점. 하지만 묘기 도중에 줄이 오면 걸려요!', '쌩쌩이(빠른 두 번)와 속임수(느린 한 번)를 조심! 하트 3개를 다 잃으면 탈락. 마지막까지 남으면 1등!'],
    eligible: () => true,
    play(ctx) {
      const P = ctx.players.length, solo = P === 1;
      const t0 = DA.gameTime;
      const best0 = DA.store.get('jrBest', 0);
      let ended = false, hits = 0, per = 1500, prev = t0 + 400, next = t0 + 400 + per * 1.4, mode = '', place = P;
      const PX = solo ? [640] : P === 2 ? [560, 720] : [500, 640, 780];
      const st = ctx.players.map((pl, i) => ({ i, pl, x: PX[i], hearts: HEARTS, jumps: 0, tricks: 0, score: 0, combo: 0, best: 0, jumpAt: -1e9, trickAt: -1e9, out: 0, face: 'idle' }));

      DA.setBgArt('game-yard', 'linear-gradient(180deg, #bfe8ff 0%, #e9f8ff 55%, #b9e39a 56%, #8fcf6e 100%)');
      const turner = (side) => `<div class="jrturner ${side}" style="left:${side === 'l' ? TL : TR}px;top:${TTOP}px">${DA.hasArt('jr-turner') ? DA.art('jr-turner', TW) : DA.body(DA.HOST, 'happy', TH)}</div>`;
      const BH = solo ? 170 : P === 2 ? 156 : 140;
      DA.show(`<div class="game soft hall-${game.hall} jrfield">${DA.hud(game)}<div class="jrground" style="top:${GROUND - 14}px"></div>
        <div class="jrboard">${st.map((s) => `<div class="jrcard" id="jc${s.i}" style="--pc:${DA.PCOLORS[s.i]}"></div>`).join('')}
          ${solo ? `<div class="jrcard best"><b>최고 기록</b><span>${best0}번</span></div>` : ''}</div>
        <div class="jrcall" id="jcall"></div>
        ${turner('l')}${turner('r')}
        <svg class="jrrope back" id="jrb" width="1280" height="720"><path/></svg>
        ${st.map((s) => `<div class="jrkid" id="jp${s.i}" style="left:${s.x}px;top:${GROUND}px;--pc:${DA.PCOLORS[s.i]}" data-bot="-1" data-botp="${s.i}">
          <div class="jrbody"><div class="jrsq">${DA.body(s.pl.char, 'idle', BH)}</div></div><i class="jrshadow"></i><b class="jrtag">${s.i + 1}P</b></div>`).join('')}
        <svg class="jrrope front" id="jrf" width="1280" height="720"><path/></svg>
        <div class="jrkeys">${st.map((s) => `<div style="--pc:${DA.PCOLORS[s.i]}">${DA.keysOf(s.i).map((k, c) => `<span><b class="hk ${c === 1 ? 'go' : ''}">${k}</b>${['묘기', '점프', '묘기'][c]}</span>`).join('')}</div>`).join('')}</div></div>`);

      // 줄넘기 전용 동작 그림(sp/jump-캐릭터, sp/ready-캐릭터, sp/trip-캐릭터)이 있으면 쓰고, 없으면 기본 표정 그림으로
      const FALL = { jump: 'happy', ready: 'idle', trip: 'oops', idle: 'idle' };
      function poseSrc(ch, pose) {
        if (pose !== 'idle' && DA.hasArt(`${pose}-${ch.id}`)) return `assets/sp/${pose}-${ch.id}.webp`;
        const src = `assets/char-${ch.id}-${FALL[pose]}.webp`;
        return DA.assetOK.has(src) ? src : '';
      }
      function card(s) {
        const el = DA.$('#jc' + s.i);
        el.classList.toggle('out', !!s.out);
        el.innerHTML = `${DA.avatar(s.pl.char, s.face, 46)}<b>${s.i + 1}P</b><span class="hearts">${'❤️'.repeat(s.hearts)}${'🤍'.repeat(HEARTS - s.hearts)}</span><span class="cnt">${s.jumps}번</span><span class="sc">${s.score}</span>`;
      }
      function call(text, color) {
        const el = DA.$('#jcall'); el.textContent = text; el.style.color = color || '#fff';
        el.classList.remove('go'); void el.offsetWidth; el.classList.add('go');
      }
      // 다음 줄 시각 정하기
      function schedule() {
        prev = next;
        if (hits && hits % 10 === 0) { per = Math.max(650, per * 0.93); call('점점 빨라져요!', '#ffd23f'); }
        const r = Math.random();
        if (mode !== 'fast2' && hits > 4 && r < 0.12) { mode = 'fast1'; next = prev + per * 0.55; call('쌩쌩이!', '#ff8a5c'); return; }
        if (mode === 'fast1') { mode = 'fast2'; next = prev + per * 0.55; return; }
        if (hits > 6 && r < 0.2) { mode = 'slow'; next = prev + per * 1.6; call('속임수…', '#b48cff'); return; }
        mode = ''; next = prev + per;
      }
      function hit(now) {
        hits++;
        DA.sfx('slam');
        st.forEach((s) => {
          if (s.out) return;
          const air = now - s.jumpAt < AIR, trick = now - s.trickAt < TRICK;
          const el = DA.$('#jp' + s.i);
          if (air && !trick) {
            s.jumps++; s.combo++; s.score += 100 + Math.min(10, s.combo) * 10; s.face = 'happy';
            DA.fx.ring({ x: s.x, y: GROUND - 6 }, DA.PCOLORS[s.i], 130, 320); DA.fx.chain(s.combo);
            // 줄이 오기 직전에 뛰면 보너스
            if (now - s.jumpAt < 130) { s.score += 30; DA.sfx('sparkle'); DA.fx.float(el, '아슬아슬! +30', '#8ee7ff', 30); DA.fx.hit({ x: s.x, y: GROUND - 60 }, '#8ee7ff', 2); }
            if (s.combo % 5 === 0) { DA.fx.rays({ x: s.x, y: GROUND - 90 }, '#ffd23f', 300, 600); }
            if (s.combo % 10 === 0) { DA.fx.float(el, `${s.combo}연속!`, '#ffd23f', 30); DA.sfx('combo'); }
          } else {
            s.hearts--; s.combo = 0; s.face = 'oops'; s.tripUntil = now + 700;
            DA.sfx('bad'); DA.fx.float(el, trick ? '묘기하다 걸렸어요!' : '걸렸다!', '#ff6b6b', 28); DA.fx.shake(); DA.fx.edge('#ff4d6d', 300); DA.fx.burst({ x: s.x, y: GROUND - 110 }, { emoji: ['💫', '⭐'], n: 8, spread: 80 });
            el.classList.remove('trip'); void el.offsetWidth; el.classList.add('trip');
            if (s.hearts <= 0) { s.out = place--; el.classList.add('out'); DA.fx.stamp(el, '탈락', '#ff6b6b', 34); }
          }
          card(s);
        });
        const alive = st.filter((s) => !s.out).length;
        if (alive === 0 || (!solo && alive <= 1)) return end(alive ? '최후의 1인!' : '모두 탈락!');
        schedule();
      }
      DA.handler = (p, c) => {
        const s = st[p], now = DA.gameTime;
        if (!s || ended || s.out) return;
        const air = now - s.jumpAt < AIR;
        if (c === 1) {
          if (air) return;
          s.jumpAt = now; DA.sfx('jump'); DA.fx.smoke({ x: s.x, y: GROUND - 4 }, { n: 5, ground: true, spread: 70, size: 22, color: 'rgba(225,200,160,.95)' });
        } else if (air && now - s.trickAt > 300) {
          s.trickAt = now; s.tricks++; s.score += 50;
          const el = DA.$('#jp' + s.i);
          el.classList.remove('spinl', 'spinr'); void el.offsetWidth; el.classList.add(c === 0 ? 'spinl' : 'spinr');
          DA.sfx('pop'); DA.fx.float(el, '+50', '#ffd23f', 22); card(s);
        }
      };
      DA.loopFn = () => {
        if (ended) return;
        const now = DA.gameTime, left = Math.max(0, LIMIT - (now - t0));
        DA.setTime(left, LIMIT);
        if (now >= next) hit(now);
        if (ended) return;
        // 줄 그리기: f=0이 발밑(앞), f=0.5가 머리 위(뒤)
        const f = Math.max(0, Math.min(1, (now - prev) / (next - prev)));
        const a = 2 * Math.PI * f, cy = (RTOP + RBOT) / 2 + ((RBOT - RTOP) / 2) * Math.cos(a), front = Math.cos(a) > 0;
        const ctrl = 2 * cy - HY; // 양 끝(손) 높이 HY에서 가운데가 cy를 지나도록
        const d = `M${RX0} ${HY} Q640 ${ctrl} ${RX1} ${HY}`;
        DA.$('#jrf path').setAttribute('d', front ? d : '');
        DA.$('#jrb path').setAttribute('d', front ? '' : d);
        DA.$('.jrfield').classList.toggle('ropefast', mode === 'fast1' || mode === 'fast2');
        DA.$('.jrfield').classList.toggle('ropeslow', mode === 'slow');
        st.forEach((s) => {
          const el = DA.$('#jp' + s.i), t = (now - s.jumpAt) / AIR;
          const h = t >= 0 && t < 1 ? Math.sin(Math.PI * t) * (solo ? 150 : 125) : 0;
          el.querySelector('.jrbody').style.transform = `translateY(${-h}px)`;
          // 발 구르기·착지 때 살짝 눌리고, 공중에서는 살짝 늘어나게
          const sq = t >= 0 && t < 1 ? (t < 0.12 ? 1 - t * 0.6 : t > 0.88 ? 1 - (1 - t) * 0.6 : 1.04) : t >= 1 && t < 1.25 ? 0.92 + (t - 1) * 0.32 : 1;
          el.querySelector('.jrsq').style.transform = `scale(${2 - sq}, ${sq})`;
          const face = s.out || now < (s.tripUntil || 0) ? 'trip' : t >= 0 && t < 0.1 ? 'ready' : t >= 0 && t < 1 ? 'jump' : t >= 1 && t < 1.15 ? 'ready' : 'idle';
          if (s.wasAir && t >= 1) { s.wasAir = false; DA.sfx('land'); DA.fx.smoke({ x: s.x, y: GROUND - 4 }, { n: 4, ground: true, spread: 80, size: 20, color: 'rgba(225,200,160,.9)' }); }
          if (t >= 0 && t < 1) s.wasAir = true;
          if (face !== s.drawn) { s.drawn = face; const im = el.querySelector('img.body'); const src = poseSrc(s.pl.char, face); if (im && src) im.src = src; }
          el.querySelector('.jrshadow').style.transform = `translateX(-50%) scale(${1 - h / 300})`;
          const dt = next - now;
          el.dataset.bot = !s.out && t >= 1 && dt > 80 && dt < 440 ? 1 : -1;
        });
        if (left <= 0) end('TIME UP!');
      };
      function end(text) {
        if (ended) return; ended = true;
        let msg = text;
        if (solo) { const s = st[0]; if (s.jumps > best0) { DA.store.set('jrBest', s.jumps); msg = `신기록 ${s.jumps}번!`; } }
        DA.finish(msg, () => ctx.end(st.map((s) => ({
          score: s.score, correct: 0, wrong: 0, misses: [],
          rank: (s.out ? (10 - s.out) * 1e6 : 1e8) + s.jumps * 1e3 + s.score / 100,
          coins1: solo ? Math.min(8, Math.floor(s.jumps / 6)) : undefined,
          note: `${s.jumps}번 넘기 · 묘기 ${s.tricks}번${s.out ? '' : ' · 끝까지 버팀'}`,
        }))), text === 'TIME UP!' ? '#ff6b6b' : undefined);
      }
      st.forEach(card);
      call('준비… 점프!', '#fff');
    },
  };
  DA.GAMES.push(game);
})();
