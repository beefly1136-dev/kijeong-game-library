// 흥미관. 풍선 펌프 (학습 요소 없음): 왼발·오른발 번갈아 펌프질, 터지기 직전에 묶어서 날린다.
(function () {
  const DA = window.DA, K = DA.kit;
  const LIMIT = 45000;
  const game = {
    id: 'balloon', name: '풍선 펌프', hall: '흥미', hallName: '흥미관', icon: '🎈',
    desc: '번갈아 펌프질! 터지기 직전에 묶어서 날려요.',
    howto: ['왼쪽·오른쪽 키를 번갈아 누르면 펌프질! 같은 키를 두 번 누르면 헛발질이에요.', '풍선이 클수록 점수가 커요. 가운데 키로 묶어서 하늘로 날려 보내요. 반짝 황금 풍선은 점수 2배!', '풍선이 떨리고 빨개지면 곧 터져요. 터지면 0점! 마지막 10초는 점수 2배!'],
    eligible: () => true,
    play(ctx) {
      const solo = ctx.players.length === 1;
      const st = ctx.players.map((pl, i) => ({ i, pl, cpu: false }));
      if (solo) st.push({ i: 1, pl: { char: DA.HOST }, cpu: true });
      const P = st.length, L = K.strips(P), W = L.W;
      const t0 = DA.gameTime;
      let ended = false;
      st.forEach((s) => Object.assign(s, { air: 0, last: -1, score: 0, tied: 0, pops: 0, best: 0, lock: 0, face: 'idle', cpuAt: 0 }));

      DA.setBgArt('game-sky', 'linear-gradient(180deg, #8fd3ff 0%, #c9ecff 60%, #eafff0 100%)');
      DA.show(`<div class="game soft hall-${game.hall} kfield blfield">${DA.hud(game)}
        ${st.map((s) => K.stripHTML(s, L, 'blstrip' + (s.cpu ? ' cpu' : ''), `
          <div class="blsky" id="bk${s.i}"></div>
          <div class="blball" id="bb${s.i}"><div class="blskin">${DA.hasArt('bl-balloon') ? DA.art('bl-balloon', 200, '', 'blimg') : ''}</div><b class="blair"></b>${DA.hasArt('bl-pop') ? `<i class="blpop">${DA.art('bl-pop', 200)}</i>` : ''}</div>
          ${DA.hasArt('bl-balloon') ? '' : `<i class="blstring" id="bs${s.i}"></i>`}
          <div class="blpump" id="bp${s.i}">${DA.hasArt('bl-pump') ? DA.art('bl-pump', P === 3 ? 170 : 200) : '<i class="blbody"></i><i class="blhandle"></i>'}</div>
          <div class="blme" id="bm${s.i}">${DA.body(s.pl.char, 'idle', P === 3 ? 150 : 190)}</div>
          ${s.cpu ? '<div class="kkeys"><span></span><span>CPU</span><span></span></div>' : K.keys(s, ['왼발 펌프', '묶어서 날리기', '오른발 펌프'])}`)).join('')}</div>`);

      function fresh(s) {
        s.air = 0; s.last = -1;
        s.limit = 60 + Math.random() * 40;
        s.gold = Math.random() < 0.18;
        draw(s);
      }
      function draw(s) {
        const b = DA.$('#bb' + s.i), r = s.air / s.limit, size = (P === 3 ? 70 : 90) + s.air * (P === 3 ? 1.5 : 1.7);
        b.style.setProperty('--sz', size + 'px');
        b.classList.toggle('gold', s.gold);
        const img = b.querySelector('.blimg'); if (img) { const want = `assets/sp/${s.gold && DA.hasArt('bl-gold') ? 'bl-gold' : 'bl-balloon'}.webp`; if (!img.src.endsWith(want)) img.src = want; }
        b.classList.toggle('warn', s.limit - s.air < 16);
        b.classList.toggle('danger', s.limit - s.air < 8);
        b.style.setProperty('--heat', Math.max(0, r - 0.55) / 0.45);
        b.querySelector('.blair').textContent = s.air ? Math.round(s.air * (s.gold ? 2 : 1)) : '';
        const me = DA.$('#bm' + s.i).querySelector('img.body');
        if (me) { const want = `assets/char-${s.pl.char.id}-${s.face}.webp`; if (DA.assetOK.has(want) && !me.src.endsWith(want)) me.src = want; }
        K.who(s, `🎈 ${s.tied}개`);
      }
      function pump(s, c) {
        if (c === s.last) { DA.sfx('buzz'); DA.fx.float(DA.$('#bp' + s.i), '헛발질!', '#ff6b6b', 22); s.last = -1; return; }
        s.last = c;
        s.air += 4 + Math.random() * 2;
        DA.sfx('tick'); DA.sfx('pump');
        DA.fx.smoke(DA.$('#bp' + s.i), { n: 2, size: 18, spread: 50, ground: true });
        const skin = DA.$('#bb' + s.i).querySelector('.blskin');
        if (skin.animate) skin.animate([{ scale: '1' }, { scale: '1.14 .9' }, { scale: '.95 1.07' }, { scale: '1' }], { duration: 200 });
        if (s.limit - s.air < 14) { DA.sfx('heart'); if (!s.cpu) DA.fx.jolt(DA.$('#ks' + s.i)); }
        const p = DA.$('#bp' + s.i); p.classList.remove('push'); void p.offsetWidth; p.classList.add('push');
        if (s.air >= s.limit) return pop(s);
        draw(s);
      }
      function pop(s) {
        s.pops++; s.face = 'oops'; s.lock = DA.gameTime + 1000;
        const b = DA.$('#bb' + s.i);
        DA.sfx('slam'); DA.sfx('boom');
        DA.fx.burst(b, { emoji: ['💥', '🎈'], n: 10, spread: 90 });
        DA.fx.explode(b); DA.fx.burst(b, { colors: s.gold ? ['#ffd23f', '#ffb020'] : ['#ff4d6d', '#e63946'], n: 22, spread: 190 }); DA.fx.shake(); DA.fx.edge('#ff4d6d', 300);
        DA.fx.float(b, '빵! 0점', '#ff6b6b', 34);
        b.classList.add('popped');
        DA.after(1000, () => { if (ended) return; b.classList.remove('popped'); s.face = 'idle'; fresh(s); });
        s.air = 0; draw(s);
      }
      function tie(s) {
        if (s.air < 8) { DA.sfx('buzz'); return; }
        const pts = Math.round(s.air * (s.gold ? 2 : 1)) * DA.mult();
        s.score += pts; s.tied++; s.best = Math.max(s.best, pts); s.face = 'happy';
        DA.sfx(s.gold ? 'coin' : 'whoosh');
        const b = DA.$('#bb' + s.i), fly = document.createElement('div');
        fly.className = 'blfly' + (s.gold ? ' gold' : '');
        fly.style.setProperty('--sz', b.style.getPropertyValue('--sz'));
        fly.innerHTML = b.querySelector('.blskin').innerHTML;
        DA.$('#bk' + s.i).appendChild(fly);
        DA.after(1600, () => fly.remove());
        DA.fx.float(b, `+${pts}`, s.gold ? '#ffd23f' : '#fff', pts >= 100 ? 52 : 34);
        DA.sfx('sparkle'); DA.fx.hit(b, s.gold ? '#ffd23f' : '#8ee7ff', s.gold || pts >= 70 ? 2 : 1);
        if (s.limit - s.air < 8) DA.fx.float(DA.$('#bm' + s.i), '아슬아슬!', '#ff9f1c', 30);
        s.lock = DA.gameTime + 350;
        DA.after(350, () => { if (ended) return; s.face = 'idle'; fresh(s); });
        s.air = 0; draw(s);
      }
      DA.handler = (p, c) => {
        const s = st[p];
        if (!s || s.cpu || ended || DA.gameTime < s.lock) return;
        if (c === 1) tie(s); else pump(s, c);
      };
      DA.loopFn = () => {
        if (ended) return;
        const now = DA.gameTime, left = Math.max(0, LIMIT - (now - t0));
        DA.setTime(left, LIMIT);
        st.forEach((s) => {
          if (now < s.lock) { if (!s.cpu) K.bot(s, -1); return; }
          const safe = s.limit - s.air;
          if (s.cpu) {
            if (now < s.cpuAt) return;
            s.cpuAt = now + 150 + Math.random() * 90;
            if (!s.cpuStop) s.cpuStop = 4 + Math.random() * 16;
            if (safe < s.cpuStop) { s.cpuStop = 0; tie(s); } else pump(s, s.last === 0 ? 2 : 0);
            return;
          }
          K.bot(s, safe < 9 ? 1 : s.last === 0 ? 2 : 0);
        });
        if (left <= 0) end();
      };
      function end() {
        if (ended) return; ended = true;
        const top = st.slice().sort((a, b) => b.score - a.score)[0];
        DA.finish(top.cpu ? '거북이 할아버지 승!' : 'TIME UP!', () => ctx.end(st.filter((s) => !s.cpu).map((s) => ({
          score: s.score, correct: 0, wrong: 0, misses: [], rank: s.score,
          coins1: solo ? Math.min(8, Math.floor(s.score / 150)) : undefined,
          note: `풍선 ${s.tied}개 날림 · 최고 ${s.best}점 · 터짐 ${s.pops}번`,
        }))), '#ff6b6b');
      }
      DA.feverGame = true;
      st.forEach(fresh);
    },
  };
  DA.GAMES.push(game);
})();
