// 흥미관 4. 도토리 씨름판 (학습 요소 없음): 빙글빙글 도는 방향을 보고 돌진해서 상대를 판 밖으로 밀어낸다.
(function () {
  DA.GAMES = DA.GAMES || [];
  let CX = 640, CY = 410, R0 = 270;
  const PR = 50, WINS = 2, BOUT = 25000, SPIN = 2.8, DASH = 760, CD = 650;
  const game = {
    id: 'sumo', name: '도토리 씨름판', hall: '흥미', hallName: '흥미관', icon: '🤼',
    desc: '방향을 보고 돌진! 상대를 판 밖으로 밀어내요.',
    howto: ['내 캐릭터 둘레의 화살표가 빙글빙글 돌아요. 왼쪽·오른쪽 키로 도는 방향을 바꿔요.', '가운데 키를 누르면 화살표 쪽으로 쾅! 돌진해요. 돌진 중에 부딪히면 상대가 멀리 날아가요.', `판 밖으로 떨어지면 탈락! 마지막까지 남으면 한 판 승리, ${WINS}판을 먼저 이기면 우승! 시간이 지나면 판이 좁아져요.`],
    eligible: () => true,
    play(ctx) {
      // 배경 그림의 그루터기 위치에 판을 맞춘다
      if (DA.assetOK.has('assets/bg/game-sumo.webp')) { CX = 636; CY = 374; R0 = 278; } else { CX = 640; CY = 410; R0 = 270; }
      const solo = ctx.players.length === 1;
      const ps = ctx.players.map((pl, i) => ({ i, pl, cpu: false }));
      if (solo) ps.push({ i: 1, pl: { char: DA.HOST }, cpu: true });
      const N = ps.length;
      let ended = false, bout = 0, boutT = 0, live = false, R = R0;
      ps.forEach((p) => Object.assign(p, { wins: 0, pushes: 0, falls: 0, x: 0, y: 0, vx: 0, vy: 0, a: 0, spin: 1, dashAt: -1e9, out: false, last: -1, color: p.cpu ? '#7BC47F' : DA.PCOLORS[p.i] }));

      DA.setBgArt('game-sumo', 'radial-gradient(circle at 50% 57%, #9ed36a 0 300px, #6fae45 300px, #4e8a32)');
      DA.show(`<div class="game soft hall-${game.hall} smfield">${DA.hud(game)}
        <div style="left:${CX}px;top:${CY}px" class="smring ${DA.assetOK.has('assets/bg/game-sumo.webp') ? 'art' : ''}" id="ring"></div>
        ${ps.map((p) => `<div class="smp" id="sp${p.i}" style="--pc:${p.color}"><div class="smarrow" id="sa${p.i}"><i></i></div>
          <div class="smbody">${DA.avatar(p.pl.char, 'idle', PR * 2)}</div><b>${p.cpu ? 'CPU' : `${p.i + 1}P`}</b></div>`).join('')}
        <div class="smboard" id="sb"></div>
        <div class="smkeys">${ps.filter((p) => !p.cpu).map((p) => `<div style="--pc:${p.color}" data-botp="${p.i}" id="sk${p.i}">${DA.keysOf(p.i).map((k, c) => `<span><b class="hk ${c === 1 ? 'go' : ''}">${k}</b>${['↺', '돌진', '↻'][c]}</span>`).join('')}</div>`).join('')}</div></div>`);

      function drawBoard() {
        DA.$('#sb').innerHTML = `<div class="smbout">${bout}판</div>` + ps.map((p) => `<div class="smrow" style="--pc:${p.color}">${DA.avatar(p.pl.char, 'idle', 40)}<b>${p.cpu ? 'CPU' : `${p.i + 1}P`}</b>
          <span>${Array.from({ length: WINS }, (_, k) => `<i class="${k < p.wins ? 'on' : ''}">🏆</i>`).join('')}</span></div>`).join('');
      }
      function startBout() {
        bout++; R = R0; live = false;
        ps.forEach((p, k) => {
          const ang = -Math.PI / 2 + (k * 2 * Math.PI) / N + (N === 2 ? Math.PI / 2 : 0);
          p.x = CX + Math.cos(ang) * R0 * 0.55; p.y = CY + Math.sin(ang) * R0 * 0.55;
          p.vx = p.vy = 0; p.out = false; p.last = -1; p.a = ang + Math.PI; p.spin = k % 2 ? -1 : 1;
          const el = DA.$('#sp' + p.i); el.classList.remove('fall'); el.style.opacity = 1;
        });
        drawBoard(); draw();
        DA.fx.banner(`${bout}판 시작!`, { cls: 'small', color: '#ffd23f', ms: 900, sfx: 'go' });
        DA.after(1000, () => { live = true; boutT = DA.gameTime; });
      }
      function draw() {
        ps.forEach((p) => {
          const el = DA.$('#sp' + p.i);
          el.style.left = p.x + 'px'; el.style.top = p.y + 'px';
          DA.$('#sa' + p.i).style.transform = `rotate(${p.a}rad)`;
          const dashing = DA.gameTime - p.dashAt < 260;
          el.classList.toggle('dash', dashing);
          el.classList.toggle('ready', live && !p.out && DA.gameTime - p.dashAt >= CD);
          if (dashing && !p.out && DA.gameTime - (p.ghostAt || 0) > 40) { p.ghostAt = DA.gameTime; DA.fx.ghost(el); }
        });
        const ring = DA.$('#ring'); ring.style.width = ring.style.height = R * 2 + 'px';
      }
      function dash(p) {
        if (!live || p.out || DA.gameTime - p.dashAt < CD) return;
        p.dashAt = DA.gameTime; p.vx += Math.cos(p.a) * DASH; p.vy += Math.sin(p.a) * DASH;
        DA.sfx('whoosh'); DA.fx.smoke(DA.$('#sp' + p.i), { n: 6, spread: 60, size: 26, color: 'rgba(235,215,170,.95)' });
      }
      DA.handler = (pi, c) => {
        const p = ps[pi];
        if (!p || p.cpu || ended || p.out) return;
        if (c === 1) dash(p);
        else { p.spin = c === 0 ? -1 : 1; p.a += p.spin * 0.25; DA.sfx('move'); }
      };
      function cpuThink(p, dt) {
        const foe = ps.find((q) => !q.cpu && !q.out);
        if (!foe) return;
        const d = Math.hypot(p.x - CX, p.y - CY);
        const target = d > R * 0.72 ? Math.atan2(CY - p.y, CX - p.x) : Math.atan2(foe.y - p.y, foe.x - p.x);
        let diff = Math.atan2(Math.sin(target - p.a), Math.cos(target - p.a));
        p.spin = diff > 0 ? 1 : -1;
        if (Math.abs(diff) < 0.24 && Math.random() < dt * 1.2) dash(p);
      }
      let lastT = DA.gameTime, warned = 0;
      DA.loopFn = () => {
        if (ended) return;
        const now = DA.gameTime, dt = Math.min(50, now - lastT) / 1000; lastT = now;
        const el = live ? now - boutT : 0;
        DA.setTime(Math.max(0, BOUT - el), BOUT);
        if (live) {
          if (el > 12000) {
            R = Math.max(R0 * 0.62, R0 - (el - 12000) * 0.009);
            if (warned !== bout) { warned = bout; DA.fx.banner('판이 좁아져요!', { cls: 'small', color: '#ff6b6b', ms: 800, sfx: 'warn' }); DA.fx.edge('#ff4d6d', 500); }
          }
          ps.forEach((p) => {
            if (p.out) return;
            if (p.cpu) cpuThink(p, dt);
            p.a += p.spin * SPIN * dt;
            const f = Math.exp(-2.4 * dt); p.vx *= f; p.vy *= f;
            p.x += p.vx * dt; p.y += p.vy * dt;
          });
          // 부딪힘
          for (let a = 0; a < N; a++) for (let b = a + 1; b < N; b++) {
            const p = ps[a], q = ps[b];
            if (p.out || q.out) continue;
            const dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || 1;
            if (d < PR * 2) {
              const nx = dx / d, ny = dy / d, ov = PR * 2 - d;
              p.x -= nx * ov / 2; p.y -= ny * ov / 2; q.x += nx * ov / 2; q.y += ny * ov / 2;
              const rv = (q.vx - p.vx) * nx + (q.vy - p.vy) * ny;
              if (rv < 0) {
                const pd = now - p.dashAt < 260, qd = now - q.dashAt < 260;
                const j = -rv * 1.15;
                const kp = qd && !pd ? 1.6 : pd && !qd ? 0.5 : 1, kq = pd && !qd ? 1.6 : qd && !pd ? 0.5 : 1;
                p.vx -= nx * j * kp; p.vy -= ny * j * kp; q.vx += nx * j * kq; q.vy += ny * j * kq;
                p.last = q.i; q.last = p.i;
                if (Math.abs(rv) > 250) {
                  DA.sfx('hit'); DA.fx.burst(DA.$('#sp' + (pd ? q.i : p.i)), { emoji: ['💥', '💨'], n: 6, spread: 70 });
                  const a1 = DA.fx.pos(DA.$('#sp' + p.i)), a2 = DA.fx.pos(DA.$('#sp' + q.i)), mid = { x: (a1.x + a2.x) / 2, y: (a1.y + a2.y) / 2 };
                  DA.fx.ring(mid, '#fff', 150, 320);
                  if (Math.abs(rv) > 600) { DA.fx.shake(true); DA.sfx('slam'); DA.fx.rays(mid, '#ffd23f', 300, 450); DA.fx.float(mid, '쾅!', '#ffd23f', 52); DA.hitStop(110); }
                }
              }
            }
          }
          ps.forEach((p) => {
            if (p.out) return;
            if (Math.hypot(p.x - CX, p.y - CY) > R + 8) {
              p.out = true; p.falls++;
              if (p.last >= 0) ps[p.last].pushes++;
              const e = DA.$('#sp' + p.i); e.classList.add('fall');
              DA.sfx('slam'); DA.fx.float(e, '으악!', '#ff6b6b', 34);
              DA.sfx('boom'); DA.fx.explode(e, true); DA.fx.shake(true); DA.fx.edge(p.color, 600); DA.hitStop(160);
              if (p.last >= 0) DA.fx.banner('KO!', { cls: 'small', color: ps[p.last].color, ms: 700, sfx: false });
            }
          });
          const alive = ps.filter((p) => !p.out);
          if (alive.length <= 1 || el >= BOUT) {
            live = false;
            const w = alive.length === 1 ? alive[0] : alive.length ? alive.sort((x, y) => Math.hypot(x.x - CX, x.y - CY) - Math.hypot(y.x - CX, y.y - CY))[0] : null;
            if (w) { w.wins++; DA.fx.banner(`${w.cpu ? 'CPU' : `${w.i + 1}P`} 한 판 승!`, { color: w.color, ms: 1100, sfx: 'coin' }); DA.fx.confetti(20); }
            drawBoard();
            DA.after(1500, () => {
              if (ended) return;
              if (ps.some((p) => p.wins >= WINS)) end(); else startBout();
            });
          }
        }
        // 자동 시험용: 상대 쪽을 보고 있으면 돌진
        ps.forEach((p) => {
          const k = DA.$('#sk' + p.i); if (!k) return;
          const foe = ps.filter((q) => q !== p && !q.out).sort((x, y) => Math.hypot(x.x - p.x, x.y - p.y) - Math.hypot(y.x - p.x, y.y - p.y))[0];
          let bot = -1;
          if (live && foe && !p.out) { const t = Math.atan2(foe.y - p.y, foe.x - p.x); if (Math.abs(Math.atan2(Math.sin(t - p.a), Math.cos(t - p.a))) < 0.35) bot = 1; }
          k.dataset.bot = bot;
        });
        draw();
      };
      function end() {
        if (ended) return;
        ended = true;
        const champ = ps.slice().sort((a, b) => b.wins - a.wins)[0];
        DA.finish(`${champ.cpu ? 'CPU' : `${champ.i + 1}P`} 우승!`, () => ctx.end(ctx.players.map((pl, i) => {
          const p = ps[i];
          return { score: p.wins * 300 + p.pushes * 100, correct: 0, wrong: 0, misses: [], rank: p.wins * 1e6 + p.pushes * 100 - p.falls,
            coins1: solo ? (p.wins >= WINS ? 5 : 2) : undefined, note: `${p.wins}판 승 · 밀어내기 ${p.pushes}번` };
        })), champ.color);
      }
      startBout();
    },
  };
  DA.GAMES.push(game);
})();
