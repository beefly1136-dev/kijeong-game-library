// HOW TO PLAY 예시 (8차 새 게임 5개): 과녁 발사대, 리듬 키친, OX 점프 런, 문제 폭탄 돌리기, 도토리 씨름판
(function () {
  const DA = window.DA;
  const esc = (s) => DA.esc(s);
  const PC = () => DA.PCOLORS[0];
  function loop(box, steps) {
    let k = 0;
    const run = () => {
      if (!document.body.contains(box)) return;
      const [ms, fn] = steps[k];
      try { fn(); } catch (e) {}
      k = (k + 1) % steps.length;
      setTimeout(run, ms);
    };
    run();
  }
  const pop = (box, text, color = '#ffd23f') => {
    let c = box.querySelector('.dcap');
    if (!c) { c = document.createElement('div'); c.className = 'dcap'; box.appendChild(c); }
    c.textContent = text; c.style.color = color;
    c.classList.remove('go'); void c.offsetWidth; c.classList.add('go');
  };
  const key = (k, cls = '') => `<span class="hk ${cls}" style="--pc:${PC()}">${k}</span>`;
  const flash = (el) => { el.classList.remove('press'); void el.offsetWidth; el.classList.add('press'); };
  function sample(area, types, fb) {
    const list = DA.filter(area === '섞기' ? '섞기' : area, types).filter((q) => q.text.length <= 30 && q.opts.every((o) => o.length <= 10));
    return list.length ? list[Math.floor(Math.random() * list.length)] : fb;
  }

  // ---------- 과녁 발사대 ----------
  function launchDemo(box, area) {
    const k = DA.keysOf(0);
    const q = sample('기술', ['객관식'], { text: '전기 에너지를 빛으로 바꾸는 것은?', opts: ['전구', '전동기', '스피커'], ans: '1' });
    const ci = parseInt(q.ans, 10) - 1, rows = [(ci + 1) % 3, ci, (ci + 2) % 3];
    box.innerHTML = `<div class="dm dmln" style="--pc:${PC()}"><div class="dmq">🎯 ${esc(q.text)}</div>
      ${rows.map((o, r) => `<div class="dmt" style="top:${[118, 78, 38][r]}px;left:${[54, 30, 66][r]}%"><span>🎈</span><b>${esc(q.opts[o])}</b></div>`).join('')}
      <div class="dmaim"></div><div class="dmrk"></div><div class="dmpad"></div>
      <div class="dmpow"><i class="on"></i><i></i><i></i></div>
      <div class="dmkeys"><span class="k0">${key(k[0])}힘−</span><span class="k1">${key(k[1], 'go')}발사</span><span class="k2">${key(k[2])}힘+</span></div></div>`;
    const m = box.querySelector('.dm'), aim = m.querySelector('.dmaim'), rk = m.querySelector('.dmrk'), pw = m.querySelectorAll('.dmpow i'), t = m.querySelectorAll('.dmt');
    const setPow = (n) => pw.forEach((e, i) => e.classList.toggle('on', i <= n));
    const shoot = (deg, top, left) => { aim.style.transform = `rotate(${deg}deg)`; rk.className = 'dmrk'; rk.style.cssText = ''; void rk.offsetWidth; rk.className = 'dmrk on'; rk.style.top = top + 'px'; rk.style.left = left + '%'; };
    loop(box, [
      [900, () => { t.forEach((e) => e.classList.remove('pop', 'bad')); setPow(0); aim.style.transform = 'rotate(-30deg)'; pop(box, '조준선이 좌우로 흔들려요'); }],
      [800, () => { aim.style.transform = 'rotate(25deg)'; }],
      [900, () => { setPow(1); flash(m.querySelector('.k2')); pop(box, `${k[2]} 키 = 힘 +1 (2단까지 날아가요)`); }],
      [900, () => { aim.style.transform = 'rotate(-24deg)'; }],
      [500, () => { flash(m.querySelector('.k1')); shoot(-24, 92, 30); pop(box, `${k[1]} 키 = 발사!`); }],
      [1300, () => { t[1].classList.add('pop'); pop(box, '정답 과녁 명중! ★ +1', '#7bd389'); }],
      [800, () => { setPow(0); aim.style.transform = 'rotate(14deg)'; }],
      [500, () => { shoot(14, 132, 54); }],
      [1400, () => { t[0].classList.add('bad'); pop(box, '오답 과녁이면 잠깐 장전 멈춤', '#ff6b6b'); }],
    ]);
  }

  // ---------- 리듬 키친 ----------
  function rhythmDemo(box, area) {
    const k = DA.keysOf(0);
    const set = sample('가정', ['분류'], null);
    let cat = '인적 자원', good = '재능', bad = '소파';
    if (set) { const cats = set.opts.filter(Boolean), ns = set.text.split('|'), as = set.ans.split('|').map((a) => parseInt(a, 10) - 1); cat = cats[0]; good = ns[as.indexOf(0)] || ns[0]; bad = ns[as.findIndex((a) => a !== 0)] || ns[1]; }
    box.innerHTML = `<div class="dm dmrk2" style="--pc:${PC()}"><div class="dmcond">이것만 뒤집어요! <b>${esc(cat)}</b></div>
      ${[0, 1, 2].map((c) => `<div class="dmpan p${c}" style="left:${16 + c * 34}%"><i></i>${key(k[c])}</div>`).join('')}
      <div class="dmcake"><span></span></div><div class="dmjudge"></div></div>`;
    const m = box.querySelector('.dm'), cake = m.querySelector('.dmcake'), j = m.querySelector('.dmjudge');
    const toss = (c, text) => { cake.querySelector('span').textContent = text; cake.className = 'dmcake'; cake.style.left = (16 + c * 34) + '%'; void cake.offsetWidth; cake.className = 'dmcake up'; };
    const judge = (t, col) => { j.textContent = t; j.style.color = col; j.classList.remove('go'); void j.offsetWidth; j.classList.add('go'); };
    loop(box, [
      [300, () => { toss(1, good); pop(box, `재료가 퐁! ‘${cat}’이면 쳐야 해요`); }],
      [1500, () => { flash(m.querySelector('.p1')); cake.className = 'dmcake flip'; judge('PERFECT', '#ffd23f'); pop(box, `떨어지는 순간 ${k[1]} 키! PERFECT`, '#ffd23f'); }],
      [1400, () => { toss(2, bad); pop(box, `‘${bad}’${DA.josa(bad)} 조건에 안 맞아요`); }],
      [1500, () => { cake.className = 'dmcake away'; judge('PASS', '#fff'); pop(box, '안 맞는 재료는 그냥 보내기', '#7bd389'); }],
      [1300, () => { toss(0, bad); }],
      [1500, () => { flash(m.querySelector('.p0')); cake.className = 'dmcake burnt'; judge('탔다!', '#333'); pop(box, '안 맞는 재료를 치면 -50', '#ff6b6b'); }],
      [1200, () => { cake.className = 'dmcake'; }],
    ]);
  }

  // ---------- OX 점프 런 ----------
  function runDemo(box, area) {
    const k = DA.keysOf(0);
    const q = sample('기술', ['OX'], { text: '로봇은 센서로 주변 정보를 받아들인다.', ans: 'O' });
    const up = q.ans === 'O';
    box.innerHTML = `<div class="dm dmrn" style="--pc:${PC()}"><div class="dmq">${esc(q.text)}</div><div class="dmground"></div>
      <div class="dmgate"><div class="o">O</div><div class="x">X</div></div><div class="dmhd">🚧</div>
      <div class="dmme">${DA.avatar(DA.CHARS[0], 'happy', 50)}</div>
      <div class="dmkeys"><span class="k0">${key(k[0])}⬆O</span><span class="k1">${key(k[1], 'go')}점프</span><span class="k2">${key(k[2])}⬇X</span></div></div>`;
    const m = box.querySelector('.dm'), gate = m.querySelector('.dmgate'), me = m.querySelector('.dmme'), hd = m.querySelector('.dmhd');
    loop(box, [
      [200, () => { gate.className = 'dmgate'; me.className = 'dmme'; hd.className = 'dmhd'; pop(box, '저절로 달려요. 문장을 읽고 길을 골라요'); }],
      [1300, () => { gate.className = 'dmgate near'; }],
      [700, () => { flash(m.querySelector(up ? '.k0' : '.k2')); me.className = 'dmme ' + (up ? 'up' : 'down'); pop(box, up ? `맞는 말! ${k[0]} 키 = 위 O 길` : `틀린 말! ${k[2]} 키 = 아래 X 길`); }],
      [1300, () => { gate.className = 'dmgate pass ' + (up ? 'okO' : 'okX'); pop(box, '정답 길 통과! 부스터!', '#7bd389'); }],
      [1000, () => { me.className = 'dmme'; hd.className = 'dmhd near'; pop(box, '🚧 장애물이 와요'); }],
      [800, () => { flash(m.querySelector('.k1')); me.className = 'dmme jump'; pop(box, `${k[1]} 키 = 점프!`); }],
      [1200, () => { hd.className = 'dmhd pass'; }],
    ]);
  }

  // ---------- 문제 폭탄 돌리기 ----------
  function bombDemo(box, area) {
    const k = DA.keysOf(0);
    const q = sample('가정', ['객관식'], { text: '식품 구성 자전거에서 앞바퀴는?', opts: ['물', '곡류', '과일류'], ans: '1' });
    const ci = parseInt(q.ans, 10) - 1;
    box.innerHTML = `<div class="dm dmbm" style="--pc:${PC()}">
      <div class="dmseat s0" style="--pc:${DA.PCOLORS[0]}">${DA.avatar(DA.CHARS[0], 'oops', 52)}<b>1P</b><span>❤️❤️❤️</span></div>
      <div class="dmseat s1" style="--pc:${DA.PCOLORS[1]}">${DA.avatar(DA.CHARS[1], 'idle', 52)}<b>2P</b><span>❤️❤️❤️</span></div>
      <div class="dmbomb">💣</div>
      <div class="dmbq"><div>${esc(q.text)}</div><div class="dmopts">${q.opts.map((o, i) => `<span class="${i === ci ? 'ok' : ''}">${key(k[i])}${esc(o)}</span>`).join('')}</div></div></div>`;
    const m = box.querySelector('.dm'), b = m.querySelector('.dmbomb'), bq = m.querySelector('.dmbq'), h2 = m.querySelector('.s1 span');
    loop(box, [
      [300, () => { b.className = 'dmbomb at0'; bq.className = 'dmbq'; h2.textContent = '❤️❤️❤️'; pop(box, '폭탄을 든 1P만 문제가 나와요'); }],
      [1600, () => { bq.className = 'dmbq show'; flash(bq.querySelector('.ok')); pop(box, `정답 키를 누르면 폭탄이 넘어가요!`, '#7bd389'); }],
      [900, () => { b.className = 'dmbomb at1'; bq.className = 'dmbq'; }],
      [1400, () => { b.className = 'dmbomb at1 hot'; pop(box, '째깍째깍… 언제 터질지 몰라요!', '#ff6b6b'); }],
      [1300, () => { b.className = 'dmbomb at1 boom'; b.textContent = '💥'; h2.textContent = '❤️❤️🤍'; pop(box, '터질 때 들고 있으면 ❤️ -1', '#ff6b6b'); }],
      [1300, () => { b.textContent = '💣'; }],
    ]);
  }

  // ---------- 도토리 씨름판 ----------
  function sumoDemo(box) {
    const k = DA.keysOf(0);
    box.innerHTML = `<div class="dm dmsm" style="--pc:${PC()}"><div class="dmring"></div>
      <div class="dmp me" style="--pc:${DA.PCOLORS[0]}"><i class="dmar"></i>${DA.avatar(DA.CHARS[0], 'happy', 54)}</div>
      <div class="dmp foe" style="--pc:${DA.PCOLORS[1]}">${DA.avatar(DA.CHARS[1], 'idle', 54)}</div>
      <div class="dmkeys"><span class="k0">${key(k[0])}↺</span><span class="k1">${key(k[1], 'go')}돌진</span><span class="k2">${key(k[2])}↻</span></div></div>`;
    const m = box.querySelector('.dm'), me = m.querySelector('.me'), foe = m.querySelector('.foe'), ar = m.querySelector('.dmar');
    loop(box, [
      [300, () => { me.className = 'dmp me'; foe.className = 'dmp foe'; ar.className = 'dmar spin'; pop(box, '화살표가 빙글빙글 돌아요'); }],
      [1500, () => { flash(m.querySelector('.k2')); pop(box, `${k[0]}·${k[2]} 키 = 도는 방향 바꾸기`); }],
      [1300, () => { ar.className = 'dmar aim'; pop(box, '상대를 가리킬 때…'); }],
      [700, () => { flash(m.querySelector('.k1')); me.className = 'dmp me dash'; pop(box, `${k[1]} 키 = 쾅! 돌진`); }],
      [450, () => { foe.className = 'dmp foe fly'; }],
      [1400, () => { pop(box, '판 밖으로 밀어내면 한 판 승!', '#7bd389'); }],
      [900, () => {}],
    ]);
  }

  const NEW = { launch: launchDemo, rhythm: rhythmDemo, run: runDemo, bomb: bombDemo, sumo: sumoDemo };
  const old = DA.demo;
  DA.demo = (game, box, area) => { const f = NEW[game.id]; if (f) { box.innerHTML = ''; f(box, area); } else old(game, box, area); };
})();
