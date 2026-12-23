// HOW TO PLAY 예시: 게임 소개 화면에서 실제 진행 모습을 짧게 되풀이해서 보여 준다.
(function () {
  const DA = window.DA;
  const C = () => DA.PCOLORS;
  const esc = (s) => DA.esc(s);

  // 화면에 들어갈 만한 짧은 예시 문제
  function sample(area, types, fallback) {
    const a = area === '섞기' ? '섞기' : area;
    let list = DA.filter(a, types).filter((q) => q.text.length <= 34 && q.opts.every((o) => o.length <= 14));
    if (!list.length) list = DA.filter('섞기', types);
    return list.length ? list[Math.floor(Math.random() * list.length)] : fallback;
  }
  // 단계를 차례로 실행하고, 끝나면 처음부터 다시. 화면이 바뀌면 멈춘다.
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
  // 설명 글은 예시 아래 자막 줄에 띄워서 문제·보기를 가리지 않게 한다.
  const pop = (box, sel, text, color = '#ffd23f') => {
    let c = box.querySelector('.dcap');
    if (!c) { c = document.createElement('div'); c.className = 'dcap'; box.appendChild(c); }
    c.textContent = text; c.style.color = color;
    c.classList.remove('go'); void c.offsetWidth; c.classList.add('go');
  };
  const keyOpts = (labels, keys, cls = []) => `<div class="opts">${labels.map((l, i) =>
    `<div class="opt ${cls[i] || ''}" ${labels[i] === '' ? 'style="visibility:hidden"' : ''}><span class="k">${keys[i]}</span><span>${esc(l)}</span></div>`).join('')}</div>`;

  // ---------- 빨래 바구니 ----------
  function laundryDemo(box) {
    const keys = DA.keysOf(0);
    const set = sample('가정', ['분류'], null);
    let cards = [{ text: '면 티셔츠', b: 0 }, { text: '김치찌개', b: 1 }, { text: '거실 조명', b: 2 }], baskets = ['의생활', '식생활', '주생활'];
    if (set) { baskets = set.opts.filter(Boolean); cards = set.text.split('|').slice(0, 3).map((t, i) => ({ text: t.trim(), b: parseInt(set.ans.split('|')[i], 10) - 1 })); }
    let ci = 0;
    box.innerHTML = `<div class="dlane drop2" style="--pc:${C()[0]}"><div class="dwho">${DA.avatar(DA.CHARS[0], 'idle', 60)}<b>1P</b></div>
      <div class="dfield"><div class="dcard"></div><div class="dbaskets"></div></div></div>`;
    const draw = (hit) => {
      const SL = baskets.length === 2 ? [0, 2] : [0, 1, 2];
      box.querySelector('.dbaskets').innerHTML = baskets.map((b, k) => `<div class="basket ${hit === k ? 'good' : ''}"><span class="k">${keys[SL[k]]}</span>🧺 ${esc(b)}</div>`).join('');
    };
    const steps = [];
    cards.forEach((c, i) => {
      steps.push([1500, () => { const el = box.querySelector('.dcard'); el.textContent = c.text; el.className = 'dcard falling'; draw(); }]);
      steps.push([800, () => { box.querySelector('.dcard').className = 'dcard gone'; draw(c.b); const kk = keys[(baskets.length === 2 ? [0, 2] : [0, 1, 2])[c.b]]; pop(box, '.dbaskets', i === 0 ? `${kk} 키 → ${baskets[c.b]} 바구니! 제일 먼저면 +50` : `${kk} 키 → ${baskets[c.b]}!`); }]);
    });
    loop(box, steps);
  }


  const keyPill = (k, cls = '') => `<span class="hk ${cls}" style="--pc:${C()[0]}">${k}</span>`;
  const who1 = () => `<div class="dwho">${DA.avatar(DA.CHARS[0], 'idle', 56)}<b>1P</b></div>`;

  // ---------- 두더지 잡기 (흥미) ----------
  function moleDemo(box) {
    const keys = DA.keysOf(0);
    box.innerHTML = `<div class="dmole" style="--pc:${C()[0]}"><div class="dholes"></div></div>`;
    const draw = (hole, type, hit) => {
      box.querySelector('.dholes').innerHTML = [0, 1, 2].map((h) => `<div class="dhole">${h === hole ? `<div class="dm ${hit ? 'hit' : ''} ${type}">${DA.sp(hit && type !== 'bomb' ? 'mole-hit' : type === 'gold' ? 'mole-gold' : 'mole', 84)}${type === 'bomb' ? '<span class="tag bad">💣 폭탄!</span>' : type === 'gold' ? '<span class="tag gold">★ 황금 ★</span>' : ''}</div>${hit ? '<span class="hammer">🔨</span>' : ''}` : ''}<i></i><span class="hk">${keys[h]}</span></div>`).join('');
    };
    loop(box, [
      [800, () => draw(0, 'normal')],
      [1300, () => { draw(0, 'normal', true); pop(box, '', `${keys[0]} 키로 쾅! 빠를수록 점수 UP`); }],
      [900, () => draw(2, 'gold')],
      [1300, () => { draw(2, 'gold', true); pop(box, '', '황금 두더지는 3배!', '#ffd23f'); }],
      [1600, () => { draw(1, 'bomb'); pop(box, '', '💣 폭탄 두더지는 피해요!', '#ff4d6d'); }],
      [500, () => draw(-1)],
    ]);
  }

  // ---------- 영차영차 줄다리기 (흥미) ----------
  function tugDemo(box) {
    const keys = DA.keysOf(0), other = DA.nPlayers > 1 ? DA.keysOf(1) : null;
    let x = 50;
    box.innerHTML = `<div class="dtug"><div class="dtp" style="--pc:${C()[0]}">${DA.avatar(DA.CHARS[0], 'happy', 64)}<div>${keys.map((k) => keyPill(k)).join('')}</div></div>
      <div class="dropebar"><i class="dknot">🎀</i></div>
      <div class="dtp" style="--pc:${C()[1]}">${DA.avatar(other ? DA.CHARS[3] : DA.HOST, 'idle', 64)}<div>${other ? other.map((k) => `<span class="hk" style="--pc:${C()[1]}">${k}</span>`).join('') : '<span class="hk" style="--pc:#7BC47F">CPU</span>'}</div></div></div>`;
    const set = () => { box.querySelector('.dknot').style.left = x + '%'; };
    const mash = (n, d) => { let k = 0; const f = () => { if (!document.body.contains(box) || k++ >= n) return; x = Math.max(8, Math.min(92, x + d)); set(); setTimeout(f, 90); }; f(); };
    loop(box, [
      [600, () => { x = 50; set(); }],
      [1600, () => { mash(12, -2); pop(box, '', '내 키를 우다다 연타! 매듭이 내 쪽으로'); }],
      [1600, () => { box.querySelectorAll('.dtp')[0].querySelectorAll('.hk').forEach((e, i) => e.classList.toggle('big', i === 2)); pop(box, '', `⚡ 지정 키 타임: ${keys[2]} 키만 2배!`, '#ffd23f'); mash(8, -3); }],
      [1800, () => { box.querySelectorAll('.hk.big').forEach((e) => e.classList.remove('big')); x = 10; set(); pop(box, '', '깃발에 닿으면 승리!', '#7bd389'); }],
    ]);
  }

  // ---------- 도토리 받기 (흥미) ----------
  function acornDemo(box) {
    const keys = DA.keysOf(0);
    box.innerHTML = `<div class="dfall" style="--pc:${C()[0]}"><div class="dobj"></div><div class="dcatch">${DA.avatar(DA.CHARS[0], 'happy', 40)}<span>🧺</span></div>
      <div class="dkeys"><span>${keyPill(keys[0])} ◀</span><span></span><span>▶ ${keyPill(keys[2])}</span></div></div>`;
    const obj = box.querySelector('.dobj'), bk = box.querySelector('.dcatch');
    const drop = (col, html) => { obj.className = 'dobj'; obj.innerHTML = html; obj.style.left = (col * 33.3 + 16.6) + '%'; void obj.offsetWidth; obj.className = 'dobj go'; };
    const move = (col) => { bk.style.left = (col * 33.3 + 16.6) + '%'; };
    loop(box, [
      [300, () => move(1)],
      [700, () => drop(0, DA.sp('acorn', 48))],
      [900, () => { move(0); pop(box, '', `${keys[0]} 키 = 왼쪽으로 한 칸!`); }],
      [700, () => { obj.className = 'dobj'; pop(box, '', '도토리 +100', '#ffe14d'); }],
      [900, () => drop(2, '🪨')],
      [1300, () => { pop(box, '', '🪨 돌은 피해요! -100', '#ff4d6d'); }],
      [700, () => drop(2, `<span class="goldac">${DA.sp('acorn', 48)}</span>`)],
      [450, () => { move(1); pop(box, '', `${keys[2]} 키 = 오른쪽으로 한 칸씩`); }],
      [600, () => { move(2); pop(box, '', '황금 도토리 +300!', '#ffd23f'); }],
      [700, () => { obj.className = 'dobj'; }],
    ]);
  }

  // ---------- 부품 컨베이어 (기술) ----------
  function conveyorDemo(box, area) {
    const keys = DA.keysOf(0);
    const q = sample('기술', ['객관식', '용어'], { text: '전기 에너지를 회전 운동으로 바꾸는 부품은?', opts: ['전동기', '변압기', '발전기'], ans: '1', type: '객관식' });
    const v = DA.view(q);
    box.innerHTML = `<div class="dlane" style="--pc:${C()[0]}">${who1()}<div class="dqa"><div class="dq">${esc(DA.qText(q))}</div>
      <div class="dbelt"><div class="claw"><i></i><b></b></div><div class="dcards">${[0, 1, 2].map((k) => `<div class="cvcard">${esc(v.labels[k])}</div>`).join('')}</div><div class="rollers"></div></div>
      <div class="dkeys2">${keyPill(keys[0])}<small>◀ 벨트</small>${keyPill(keys[1], 'go')}<small>집기</small>${keyPill(keys[2])}<small>벨트 ▶</small></div></div></div>`;
    const row = box.querySelector('.dcards'), belt = box.querySelector('.dbelt');
    const at = (k) => { row.style.transform = `translateX(${(1 - k) * 33.3}%)`; row.querySelectorAll('.cvcard').forEach((e, i) => e.classList.toggle('hot', i === k)); };
    const wrong = [0, 1, 2].find((i) => i !== v.correct);
    loop(box, [
      [900, () => { row.querySelectorAll('.cvcard').forEach((e) => e.classList.remove('lift', 'bad')); at(wrong); belt.className = 'dbelt right'; pop(box, '', `${keys[0]}·${keys[2]} 키로 벨트 방향 바꾸기`); }],
      [1300, () => { row.querySelectorAll('.cvcard')[wrong].classList.add('bad'); box.querySelector('.claw').classList.add('drop'); pop(box, '', '틀린 카드를 집으면 1.2초 멈춤', '#ff4d6d'); }],
      [1200, () => { box.querySelector('.claw').classList.remove('drop'); row.querySelectorAll('.cvcard')[wrong].classList.remove('bad'); belt.className = 'dbelt left'; at(v.correct); }],
      [1600, () => { box.querySelector('.claw').classList.add('drop'); row.querySelectorAll('.cvcard')[v.correct].classList.add('lift'); pop(box, '', `정답이 집게 밑에 오면 ${keys[1]} 키로 집기!`, '#7bd389'); }],
      [400, () => box.querySelector('.claw').classList.remove('drop')],
    ]);
  }

  // ---------- 로봇 미로 (기술) ----------
  function mazeDemo(box) {
    const keys = DA.keysOf(0);
    const q = sample('기술', ['객관식', '용어'], { text: '로봇에서 사람의 두뇌에 해당하는 장치는?', opts: ['센서 장치', '전원 장치', '제어 장치'], ans: '3', type: '객관식' });
    const v = DA.view(q), wrong = [0, 1, 2].find((i) => i !== v.correct);
    box.innerHTML = `<div class="dlane" style="--pc:${C()[0]}">${who1()}<div class="dqa"><div class="dq">${esc(DA.qText(q))}</div><div class="mzroom dmz"><div class="doors"></div><div class="mzbot pos1">🤖</div></div></div></div>`;
    const draw = (dead, open) => { box.querySelector('.doors').innerHTML = [0, 1, 2].map((k) => `<div class="door ${dead === k ? 'dead' : ''} ${open === k ? 'open' : ''}"><div class="dlabel2">${esc(v.labels[k])}</div><span class="hk">${keys[k]}</span>${dead === k ? '<em>막다른 길</em>' : ''}</div>`).join(''); };
    const bot = (cls) => { box.querySelector('.mzbot').className = 'mzbot ' + cls; };
    loop(box, [
      [900, () => { draw(); bot('pos1'); pop(box, '', '문마다 보기가 붙어 있어요'); }],
      [700, () => bot(`pos${wrong} go`)],
      [1300, () => { draw(wrong); bot(`pos${wrong} bonk`); pop(box, '', '틀린 문은 막다른 길! 쿵!', '#ff4d6d'); }],
      [700, () => bot('pos1')],
      [700, () => bot(`pos${v.correct} go`)],
      [1600, () => { draw(wrong, v.correct); bot(`pos${v.correct} open`); pop(box, '', '정답 문이면 다음 방으로! 6개 방을 지나 🏁', '#7bd389'); }],
    ]);
  }

  // ---------- 다리 쌓기 (기술) ----------
  function bridgeDemo(box) {
    const keys = DA.keysOf(0);
    const q = sample('기술', ['순서'], { text: '건설 구조물의 생산 과정', opts: ['기획', '계획 및 설계', '시공'] });
    box.innerHTML = `<div class="dlane bp2" style="--pc:${C()[0]}">${who1()}<div class="dqa"><div class="dq">📐 ${esc(q.text)}</div>
      <div class="brfield dbr"><div class="brblk"></div><div class="water"></div><div class="slots"></div></div></div></div>`;
    const blk = box.querySelector('.brblk');
    let placed = [false, false, false];
    const slots = () => { box.querySelector('.slots').innerHTML = [0, 1, 2].map((k) => `<div class="slot ${placed[k] ? 'on' : ''}">${placed[k] ? `<b>${esc(q.opts[k])}</b>` : `<span>${k + 1}번째</span>`}</div>`).join(''); };
    const put = (text, col, top) => { blk.textContent = text; blk.className = 'brblk'; blk.style.left = `calc(${col * 33.33}% + 6px)`; blk.style.top = top; };
    loop(box, [
      [800, () => { placed = [false, false, false]; slots(); put(q.opts[1], 1, '0%'); }],
      [700, () => { put(q.opts[1], 0, '20%'); pop(box, '', `${keys[0]}·${keys[2]} 키로 옮겨요`); }],
      [900, () => { put(q.opts[1], 0, 'calc(100% - 74px)'); }],
      [1300, () => { blk.className = 'brblk splash'; const sp = document.createElement('img'); sp.src = 'assets/sp/splash.webp'; sp.className = 'brsplash'; sp.style.left = '16.66%'; box.querySelector('.brfield').appendChild(sp); setTimeout(() => sp.remove(), 700); pop(box, '', '틀린 칸이면 첨벙! 다시 와요', '#4ecdc4'); }],
      [700, () => put(q.opts[1], 0, '10%')],
      [700, () => put(q.opts[1], 1, '25%')],
      [600, () => { put(q.opts[1], 1, 'calc(100% - 74px)'); pop(box, '', `${keys[1]} 키 = 쿵! 바로 떨어뜨리기`); }],
      [1500, () => { blk.className = 'brblk gone'; placed[1] = true; slots(); pop(box, '', '맞는 칸! 3칸을 채우면 다리 완성', '#7bd389'); }],
    ]);
  }

  // ---------- 장보기 카트 (가정) ----------
  function cartDemo(box) {
    const keys = DA.keysOf(0);
    const set = sample('가정', ['분류'], null);
    let tname = '곡류', goodT = '쌀밥', badT = '우유';
    if (set) { const cats = set.opts.filter(Boolean), ps = set.text.split('|').map((t, j) => [t.trim(), parseInt(set.ans.split('|')[j], 10) - 1]); tname = cats[0]; goodT = (ps.find((x) => x[1] === 0) || ps[0])[0]; badT = (ps.find((x) => x[1] !== 0) || ps[1])[0]; }
    box.innerHTML = `<div class="dfall dcart" style="--pc:${C()[0]}"><div class="dtarget">🛒 담을 것: <b>${esc(tname)}</b></div><div class="hitline"></div><div class="dobj"></div>
      <div class="dcatch">${DA.avatar(DA.CHARS[0], 'happy', 38)}<span>🛒</span></div>
      <div class="dkeys"><span>${keyPill(keys[0])} ◀</span><span>${keyPill(keys[1], 'go')} 담기</span><span>▶ ${keyPill(keys[2])}</span></div></div>`;
    const obj = box.querySelector('.dobj'), ct = box.querySelector('.dcatch');
    const drop = (col, text) => { obj.className = 'dobj card'; obj.textContent = text; obj.style.left = (col * 33.3 + 16.6) + '%'; void obj.offsetWidth; obj.className = 'dobj card go2'; };
    const move = (col) => { ct.style.left = (col * 33.3 + 16.6) + '%'; };
    loop(box, [
      [400, () => move(1)],
      [900, () => { drop(0, goodT); pop(box, '', `${keys[0]} 키로 한 칸씩 옮겨요`); }],
      [600, () => move(0)],
      [1300, () => { obj.className = 'dobj card'; pop(box, '', `${goodT} → ${tname}! ${keys[1]} 키로 담기 +100`, '#7bd389'); }],
      [800, () => drop(0, badT)],
      [700, () => move(1)],
      [1500, () => { pop(box, '', `${badT}${DA.josa(badT)} 아니니까 피해요!`, '#ff4d6d'); }],
    ]);
  }

  // ---------- 옷장 짝 맞추기 (가정) ----------
  function closetDemo(box) {
    const keys = DA.keysOf(0);
    const q = sample('가정', ['용어', '객관식'], { text: '사람이 태어나서 가장 먼저 소속되는 집단은?', opts: ['동아리', '가족', '학교'], ans: '2', type: '객관식' });
    const a = q.type === '용어' ? q.text : q.text, b = q.opts[parseInt(q.ans, 10) - 1];
    box.innerHTML = `<div class="dcl" style="--pc:${C()[0]}"><div class="closet dcloset"></div></div>`;
    const cards = [{ t: a, k: q.type === '용어' ? '용어' : '문제', s: 'a' }, { t: '다른 카드', k: '뜻', s: 'b' }, { t: b, k: q.type === '용어' ? '뜻' : '답', s: 'b' }, { t: '???', k: '용어', s: 'a' }];
    const draw = (cur, open, done) => { box.querySelector('.closet').innerHTML = cards.map((c, k) => `<div class="cdoor ${open.includes(k) ? 'open ' + c.s : ''} ${done ? (k === 0 || k === 2 ? 'done' : '') : ''} ${k === cur ? 'cur' : ''}">${open.includes(k) ? `<small>${c.k}</small><span>${esc(c.t)}</span>` : '<i>🚪</i>'}</div>`).join(''); };
    loop(box, [
      [900, () => { draw(0, []); pop(box, '', `${keys[0]}·${keys[2]} 키로 문 고르기`); }],
      [1200, () => { draw(0, [0]); pop(box, '', `${keys[1]} 키로 열기!`); }],
      [600, () => draw(1, [0])],
      [900, () => draw(2, [0])],
      [1800, () => { draw(2, [0, 2], true); pop(box, '', '짝이 맞으면 +150, 한 번 더!', '#7bd389'); }],
    ]);
  }

  DA.demo = (game, box, area) => {
    ({ mole: moleDemo, tug: tugDemo, acorn: acornDemo, conveyor: conveyorDemo, maze: mazeDemo, bridge: bridgeDemo, laundry: laundryDemo, cart: cartDemo, closet: closetDemo }[game.id] || (() => {}))(box, area);
  };
})();
