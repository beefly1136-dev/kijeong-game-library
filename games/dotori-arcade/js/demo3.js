// HOW TO PLAY 예시 (12차 새 게임 6개): 전파 안테나, 스마트팜, 아파트 엘리베이터, 가족 사진관, 풍선 펌프, 도토리 줄넘기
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
  const keysRow = (labels) => { const k = DA.keysOf(0); return `<div class="dmkeys">${labels.map((t, c) => `<span class="k${c}">${key(k[c], c === 1 ? 'go' : '')}${t}</span>`).join('')}</div>`; };
  function sample(area, types, fb) {
    const list = DA.filter(area === '섞기' ? '섞기' : area, types).filter((q) => q.text.length <= 30 && q.opts.every((o) => o.length <= 10));
    return list.length ? list[Math.floor(Math.random() * list.length)] : fb;
  }
  const X = [17, 50, 83];

  // 보기 3개 + 움직이는 커서로 고르는 게임 공통 예시
  function pickDemo(box, o) {
    const k = DA.keysOf(0), q = sample(o.hall, ['객관식'], o.fb);
    const ci = parseInt(q.ans, 10) - 1, wrong = (ci + 1) % 3;
    box.innerHTML = `<div class="dm d3 ${o.cls}" style="--pc:${PC()}"><div class="dmq">${o.icon} ${esc(q.text)}</div>
      ${[0, 1, 2].map((c) => `<div class="d3s" style="left:${X[c]}%">${o.item(c)}<b>${esc(q.opts[c])}</b></div>`).join('')}
      <div class="d3c" style="left:50%">${o.cursor}</div>${keysRow(o.keys)}</div>`;
    const m = box.querySelector('.dm'), cur = m.querySelector('.d3c'), sl = m.querySelectorAll('.d3s');
    const go = (c) => { cur.style.left = X[c] + '%'; };
    const steps = [[900, () => { sl.forEach((e) => e.classList.remove('good', 'bad')); go(1); cur.classList.remove('act'); pop(box, o.say[0]); }]];
    let at = 1;
    const walk = (to) => { while (at !== to) { const d = to < at ? 0 : 2; at += d === 0 ? -1 : 1; const c = at; steps.push([650, () => { flash(m.querySelector('.k' + d)); go(c); }]); } };
    walk(wrong);
    steps.push([400, () => { flash(m.querySelector('.k1')); cur.classList.remove('act'); void cur.offsetWidth; cur.classList.add('act'); }]);
    steps.push([1300, () => { sl[wrong].classList.add('bad'); pop(box, o.say[2], '#ff6b6b'); }]);
    walk(ci);
    steps.push([500, () => { sl[wrong].classList.remove('bad'); pop(box, o.say[1]); }]);
    steps.push([400, () => { flash(m.querySelector('.k1')); cur.classList.remove('act'); void cur.offsetWidth; cur.classList.add('act'); }]);
    steps.push([1600, () => { sl[ci].classList.add('good'); pop(box, o.say[3], '#7bd389'); }]);
    loop(box, steps);
  }

  const antennaDemo = (box) => pickDemo(box, {
    hall: '기술', cls: 'd3an', icon: '📡', fb: { text: '인터넷 주소를 숫자로 나타낸 것은?', opts: ['IP 주소', '도메인', '라우터'], ans: '1' },
    item: () => '<span class="d3e">🗼</span>', cursor: '<span class="d3e">📡</span>', keys: ['◀', '수신', '▶'],
    say: ['왼쪽·오른쪽 키로 안테나를 돌려요', '정답 탑으로 돌리고…', '오답 탑이면 스팸 문자! 지지직', '전파가 닿는 순간 수신! 📩 +1'],
  });
  const farmDemo = (box) => pickDemo(box, {
    hall: '기술', cls: 'd3sf', icon: '🌱', fb: { text: '유전자 재조합 기술로 만든 생물은?', opts: ['GMO', '로봇', '센서'], ans: '1' },
    item: () => '<span class="d3e">🪴</span>', cursor: '<span class="d3e">🦾</span>', keys: ['◀', '심기', '▶'],
    say: ['로봇 팔을 정답 씨앗 위로 옮겨요', '정답 씨앗을 골라 심으면…', '오답 씨앗은 시들시들 1.5초 멈춤', '쑥쑥! 3번 자라면 🍅 수확 (해충🐛도 잡아요)'],
  });
  const studioDemo = (box) => pickDemo(box, {
    hall: '가정', cls: 'd3ph', icon: '📸', fb: { text: '가족이 함께 정한 약속을 무엇이라 할까?', opts: ['가족 규칙', '가족 신화', '가족 갈등'], ans: '1' },
    item: (c) => `<span class="d3fam">${[0, 1, 2].map((j) => DA.avatar(DA.CHARS[(c * 3 + j) % DA.CHARS.length], 'happy', 26)).join('')}</span>`,
    cursor: '<i class="d3frame"></i>', keys: ['◀ 방향', '찰칵', '방향 ▶'],
    say: ['뷰파인더가 좌우로 계속 움직여요', '정답 가족이 틀 가운데 오면…', '오답은 흐릿한 사진! 플래시 충전 2초', '찰칵! 가운데일수록 ⭐ 많이'],
  });

  // 엘리베이터: 층을 위아래로
  function elevatorDemo(box) {
    const q = sample('가정', ['객관식'], { text: '여러 가구가 한 건물에 사는 주택은?', opts: ['단독 주택', '공동 주택', '한옥'], ans: '2' });
    const ci = parseInt(q.ans, 10) - 1, wrong = (ci + 1) % 3, Y = [132, 92, 52];
    box.innerHTML = `<div class="dm d3 d3el" style="--pc:${PC()}"><div class="dmq">🛗 ${esc(q.text)}</div>
      ${[0, 1, 2].map((f) => `<div class="d3fl" style="top:${Y[f]}px"><i>${f + 1}층</i><b>${esc(q.opts[f])}</b></div>`).join('')}
      <div class="d3car" style="top:${Y[0]}px">${DA.avatar(DA.CHARS[3], 'idle', 30)}</div>${keysRow(['▼', '문 열기', '▲'])}</div>`;
    const m = box.querySelector('.dm'), car = m.querySelector('.d3car'), fl = m.querySelectorAll('.d3fl');
    let at = 0;
    const steps = [[900, () => { at = 0; car.style.top = Y[0] + 'px'; fl.forEach((e) => e.classList.remove('good', 'bad')); pop(box, '주민이 탔어요! 정답 층으로 데려다줘요'); }]];
    const walk = (to) => { while (at !== to) { const d = to < at ? 0 : 2; at += d === 0 ? -1 : 1; const f = at; steps.push([700, () => { flash(m.querySelector('.k' + d)); car.style.top = Y[f] + 'px'; }]); } };
    walk(wrong);
    steps.push([1300, () => { flash(m.querySelector('.k1')); fl[wrong].classList.add('bad'); pop(box, '여기 아니에요! 1.5초 멈춤', '#ff6b6b'); }]);
    walk(ci);
    steps.push([1600, () => { flash(m.querySelector('.k1')); fl[wrong].classList.remove('bad'); fl[ci].classList.add('good'); pop(box, '고마워요! 빨리 데려다줄수록 보너스', '#7bd389'); }]);
    loop(box, steps);
  }

  // 풍선 펌프
  function balloonDemo(box) {
    const k = DA.keysOf(0);
    box.innerHTML = `<div class="dm d3 d3bl" style="--pc:${PC()}"><div class="d3host">${DA.body(DA.HOST, 'happy', 110)}</div><div class="d3me">${DA.body(DA.CHARS[0], 'idle', 100)}</div><div class="d3ball"><span></span></div><i class="d3str"></i><div class="d3pump">${DA.art('bl-pump', 84, '')}</div>${keysRow(['왼발', '묶기', '오른발'])}</div>`;
    const m = box.querySelector('.dm'), b = m.querySelector('.d3ball');
    let air = 0;
    const set = (a, cls = '') => { air = a; b.className = 'd3ball ' + cls; b.style.setProperty('--s', 30 + a * 0.9 + 'px'); b.querySelector('span').textContent = a || ''; };
    const pump = (c, a) => [260, () => { flash(m.querySelector('.k' + c)); set(a, a > 70 ? 'warn' : ''); }];
    loop(box, [
      [700, () => { set(0); pop(box, `${k[0]} ${k[2]} 번갈아 누르면 펌프질!`); }],
      pump(0, 10), pump(2, 20), pump(0, 30), pump(2, 40), pump(0, 50), pump(2, 60),
      [900, () => { flash(m.querySelector('.k1')); b.className = 'd3ball fly'; pop(box, `${k[1]} 키로 묶어서 날리면 +60점`, '#7bd389'); }],
      [1200, () => { set(0); pop(box, '너무 크면…'); }],
      pump(0, 20), pump(2, 40), pump(0, 60), pump(2, 75), pump(0, 85),
      [1500, () => { b.className = 'd3ball boom'; pop(box, '빵! 떨리기 시작하면 바로 묶어요', '#ff6b6b'); }],
    ]);
  }

  // 도토리 줄넘기
  function jumpDemo(box) {
    const k = DA.keysOf(0);
    box.innerHTML = `<div class="dm d3 d3jr" style="--pc:${PC()}"><i class="d3gr"></i><span class="d3t l">${DA.hasArt('jr-turner') ? DA.art('jr-turner', 74) : DA.body(DA.HOST, 'happy', 100)}</span><span class="d3t r">${DA.hasArt('jr-turner') ? DA.art('jr-turner', 74) : DA.body(DA.HOST, 'happy', 100)}</span>
      <div class="d3rope"></div><div class="d3kid">${DA.body(DA.CHARS[0], 'idle', 84)}</div>${keysRow(['묘기', '점프', '묘기'])}</div>`;
    const m = box.querySelector('.dm'), kid = m.querySelector('.d3kid'), rope = m.querySelector('.d3rope');
    const face = (e) => { const im = kid.querySelector('img'); if (im) im.src = `assets/char-${DA.CHARS[0].id}-${e}.webp`; };
    const jump = (cls = '') => { kid.className = 'd3kid'; void kid.offsetWidth; kid.className = 'd3kid up ' + cls; face('happy'); DA.after(500, () => face('idle')); };
    loop(box, [
      [400, () => { rope.className = 'd3rope spin'; kid.className = 'd3kid'; face('idle'); pop(box, '줄이 발밑에 오기 직전에…'); }],
      [700, () => { flash(m.querySelector('.k1')); jump(); pop(box, `${k[1]} 키로 점프!`, '#7bd389'); }],
      [1100, () => { flash(m.querySelector('.k1')); jump(); }],
      [500, () => { flash(m.querySelector('.k0')); kid.classList.add('spin'); pop(box, '공중에서 왼쪽·오른쪽 키 = 묘기 +50', '#ffd23f'); }],
      [600, () => {}],
      [1600, () => { kid.className = 'd3kid trip'; face('oops'); pop(box, '땅에 있으면 걸려서 ❤️ 하나 잃어요', '#ff6b6b'); }],
    ]);
  }

  const NEW = { antenna: antennaDemo, farm: farmDemo, elevator: elevatorDemo, studio: studioDemo, balloon: balloonDemo, jumprope: jumpDemo };
  const old = DA.demo;
  DA.demo = (game, box, area) => { const f = NEW[game.id]; if (f) { box.innerHTML = ''; f(box, area); } else old(game, box, area); };
})();
