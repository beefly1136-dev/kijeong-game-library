/* 게임 안내 8장면. TV와 학생 기기의 [규칙]에서 같은 그림을 쓴다. */
(function () {
  'use strict';
  const NAMES = ['목표 알기', '방 배정', '비밀 카드', '선언과 침묵', '단서와 대화', '코인 걸기', '공개와 정산', '이해 확인'];
  const COLORS = ['#E5484D', '#3E7BFA', '#17A673', '#F2A60D', '#9B5DE5', '#19B5C9', '#FF7F6B', '#5FAE3B', '#D98324', '#8893A7', '#4A4E69', '#2C6FBB', '#B23A48', '#7C8CF8', '#5DB7DE', '#4C956C'];
  const at = (x, y, d, cls, html, st) => `<div class="a ${cls || ''}" style="left:${x}%;top:${y}%;--d:${d}s;${st || ''}">${html || ''}</div>`;
  const vault = (o) => `<div class="v ${o.cls || ''}" style="--c:${o.c || '#17A673'};--d:${o.d || 0}s"><div class="vin">${o.n == null ? '' : o.n}</div><div class="vdoor"><i></i></div></div>`;
  const stack = (n, d) => `<div class="stk">${Array.from({ length: n }, (_, i) => `<b style="--d:${(d + i * .12).toFixed(2)}s"></b>`).join('')}</div>`;
  const who = (c) => `<div class="who" style="--c:${c}"><i></i><u></u></div>`;
  /* c: 점수 설정, x: {n, sizes, rounds, shuffle} */
  function scene(i, c, x) {
    const H = c.M - 1, L = Math.min(3, c.min - 1), cap = c.cap / (c.mul || 1); let art = '', cp = [];
    if (i === 0) {
      const h = [2, 4, 1, 3, 7, 2, 5, 3];
      art = h.map((k, j) => at(8 + j * 11, 62, .15 * j, 'pop', stack(k, 1.4 + j * .1) + vault({ c: COLORS[j] }))).join('') + at(52, 1, 3.2, 'drop', '<div class="crown"></div>');
      cp = ['팀은 없어요. 모두가 <b>자기 코인</b>을 모아요', `모두 <b>${c.start}코인</b>으로 시작해요`, `${x.rounds}라운드 뒤 <b>코인이 가장 많은 사람</b>이 우승`];
    } else if (i === 1) {
      const sz = x.sizes.length ? x.sizes : [5, 5, 5], cols = Math.min(4, Math.ceil(sz.length / Math.ceil(sz.length / 4))), rows = Math.ceil(sz.length / cols); let k = 0;
      sz.forEach((m, r) => {
        const cx = (r % cols + .5) * 100 / cols, cy = (Math.floor(r / cols) + .5) * 92 / rows, w = Math.min(21, 84 / cols), hh = 78 / rows;
        art += at(cx - w / 2, cy - hh / 2, 1.8 + r * .1, 'fade room', `<span>${LVEngine.ROOMS[r % 16]} 방</span>`, `width:${w}%;height:${hh}%;--c:${COLORS[r % 16]}`);
        for (let j = 0; j < m; j++, k++) { const px = cx + (j - (m - 1) / 2) * Math.min(3.8, w / m), py = cy + 3; art += at(px, py, .9 + k * .02, 'dot', '', `--c:${COLORS[r % 16]};--fx:${((k * 37) % 90 + 5 - px).toFixed(1)};--fy:${((k * 53) % 80 + 6 - py).toFixed(1)}`); }
      });
      const lo = Math.min(...sz), hi = Math.max(...sz);
      cp = [`오늘은 <b>${x.n || sz.reduce((a, b) => a + b)}명</b>, 방 <b>${sz.length}개</b> (한 방 ${lo === hi ? lo : lo + '~' + hi}명)`, x.shuffle ? '라운드마다 <b>새로운 친구들</b>과 같은 방이 돼요' : '처음 정한 방에서 <b>끝까지</b> 함께해요', '내 기기에 나온 <b>방 이름</b>을 찾아가요'];
    } else if (i === 2) {
      const m = c.M;
      for (let j = 1; j <= m; j++) art += at(6 + (j - 1) * 52 / m, 28 + Math.abs(j - (m + 1) / 2) * 1.2, j * .06, 'pop' + (j === 7 ? ' pick' : ''), `<div class="cd">${j}</div>`, `--r:${((j - (m + 1) / 2) * 3).toFixed(1)}deg`);
      art += at(76, 0, 1.4, 'pop', '<div class="ph"><div class="cd back"></div><div class="cd hot">7</div><i class="tap"></i></div>');
      cp = [`방마다 <b>1~${m}</b> 카드를 섞어 한 장씩. 같은 숫자는 <b>두 번 안 나와요</b>`, '숫자는 내 금고에 든 <b>보석 수</b>예요', '<b>꾹 누르는 동안만</b> 보여요. 옆 사람을 조심!'];
    } else if (i === 3) {
      art = at(8, 30, .1, 'pop', vault({ n: L, c: COLORS[3], cls: 'open big', d: .8 })) + at(31, 36, .5, 'pop', who(COLORS[3])) + at(41, 20, 1.6, 'pop say', `${H}개!`) +
        at(66, 36, 2.8, 'pop', who(COLORS[1])) + at(76, 20, 3.4, 'pop say hush', '침묵') + at(8, 80, 2.2, 'fade tag lie', `진짜는 ${L}개인데…`);
      cp = [`<b>${c.min}~${c.M}</b> 중 하나를 골라 "우리 금고엔 ○개"라고 선언해요`, '숫자를 <b>부풀려도</b> 돼요. 들키지만 않으면요', `자신 없으면 <b>침묵</b>. 조용히 +${c.silence}`];
    } else if (i === 4) {
      art = at(10, 34, .1, 'pop', who(COLORS[0])) + at(22, 8, .7, 'pop note', '<small>진짜 단서</small>민준의 카드는 짝수') + at(80, 34, .4, 'pop', who(COLORS[1])) +
        at(33, 48, 2, 'pop say left', '민준이 홀수래!') + at(25, 78, 3.4, 'fade pair', `<span>${H}개!</span><span>${H}개!</span><em>둘 중 하나는 거짓말</em>`);
      cp = ['같은 방 친구에 대한 <b>진짜 단서</b>를 하나씩 받아요', '그대로 알려 줘도, <b>바꿔 말해도</b> 돼요', '같은 숫자를 선언한 두 사람, <b>한 명은 거짓말쟁이</b>'];
    } else if (i === 5) {
      art = at(38, 2, .1, 'pop say solo', `"${H}개!"`) + at(14, 30, .5, 'pop tray t', `<span>진실</span>${stack(3, 1.6)}`) + at(56, 30, .7, 'pop tray f', `<span>거짓</span>${stack(6, 2.2)}`);
      cp = ['같은 방에서 <b>두 사람까지</b> 골라 진실·거짓에 걸어요', `한 라운드에 모두 합쳐 <b>${cap}코인</b>까지`, '맞히면 건 만큼 <b>얻고</b>, 틀리면 건 만큼 <b>잃어요</b>'];
    } else if (i === 6) {
      const P = LVEngine.payout, one = Object.assign({}, c, { mul: 1 }), S = v => v < 0 ? '−' + -v : '+' + v;
      [[H, H, 0, '진실 · 믿어 줌'], [H, H, 1, '진실 · 의심받음'], [L, H, 0, '거짓 · 안 들킴'], [L, H, 1, '거짓 · 들킴']].forEach((q, j) => {
        const v = P(one, q[0], q[1], q[2]);
        art += at(4 + j * 24, 6, .3 + j * 1.1, 'pop res', `<div class="sayn">${H}개!</div>${vault({ n: q[0], c: q[0] === H ? '#17A673' : '#E8503A', cls: 'open', d: .9 + j * 1.1 })}<span>${q[3]}</span><strong class="${v < 0 ? 'mn' : 'pl'}">${S(v)}</strong>`);
      });
      cp = ['거짓에 걸린 코인이 <b>더 많으면</b> 의심받은 거예요', '진실인데 의심받으면 <b>더 많이</b> 받아요. 일부러 수상하게!', `침묵은 언제나 <b>+${c.silence}</b> · 마지막 라운드는 모두 <b>2배</b>`];
    } else return '';
    return `<div class="sc s${i}"><div class="art">${art}</div><ol class="cap">${cp.map((t, j) => `<li style="--d:${(.4 + j * 1.5).toFixed(1)}s">${t}</li>`).join('')}</ol></div>`;
  }
  const quiz = c => [
    { q: `내 카드가 2인데 "${c.M - 1}개"라고 선언해도 된다.`, a: 1, why: '부풀려 말하기도 전략이에요.', at: 3 },
    { q: '진실을 말했는데 의심받으면 손해다.', a: 0, why: `오히려 ${c.bonus}코인을 더 받아요.`, at: 6 },
    { q: `같은 방에서 두 명이 "${c.M - 1}개"라면 적어도 한 명은 거짓말이다.`, a: 1, why: '한 방에 같은 숫자는 한 장뿐이에요.', at: 4 }
  ];
  window.LVScenes = { NAMES, COLORS, scene, quiz, vault, stack, FULL: [0, 1, 2, 3, 4, 5, 6, 7], FAST: [3, 5, 6] };
})();
