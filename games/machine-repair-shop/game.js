{
const $ = s => document.querySelector(s), stage = $('#stage'), layer = $('#layer'), held = $('#held');
const img = (n, c = '') => `<img class="${c}" src="img/${n}.webp" alt="" draggable="false">`;
const won = n => n.toLocaleString('ko-KR') + '원', shuffle = a => a.map(v => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map(v => v[1]);
/* 배경 렌더링 카메라에서 계산한 자리 (render/shop.py 의 stage.json) */
const STANDS = [[212, 482, .9], [447, 482, .9], [159, 641, .93], [433, 641, .93]], TEST = [1074, 568], OIL = [694, 585];
const CELLS = { bolt: [170, 212], parallel: [381, 212], taper: [178, 322], split: [386, 322] }, TABS = [103, 211, 320, 428];
const FRAMES = { chain: [16, 1.3], crank: [20, 1.7], wheel: [8, .45], stool: [1, 1] };
const TOOL = { bolt: 'spanner', parallel: 'hammer', taper: 'hammer', split: 'pliers' };
const QUICK = 8, short = p => PARTS[p].name.replace('(볼트와 너트)', '');
let G, scale = 1, last = 0, shown = 0, P = [];

function fit() {
  scale = Math.min(innerWidth / 1280, innerHeight / 800);
  stage.style.transform = `translate(${(innerWidth - 1280 * scale) / 2}px,${(innerHeight - 800 * scale) / 2}px) scale(${scale})`;
}
addEventListener('resize', fit); fit();
function reset() { G = { on: false, t: 0, money: 0, next: 0, line: [], st: [null, null, null, null], hand: null, test: null, sharp: 0, served: 0, miss: {}, talk: null }; shown = 0; $('#window').innerHTML = ''; }

/* ── 고정된 것들 ── */
$('#shelf').innerHTML = ['결합용', '축용', '제어용', '전동용'].map((n, i) => `<div class="tab ${i ? 'off' : ''}" style="left:${TABS[i]}px;top:161px">${i ? img('ui_lock') : ''}${n}</div>`).join('')
  + Object.entries(CELLS).map(([k, [x, y]]) => `<button class="part" data-act="part" data-id="${k}" aria-label="선반의 부품 ${Object.keys(CELLS).indexOf(k) + 1}" style="left:${x}px;top:${y}px">${img('part_' + k)}</button>`).join('');
$('#bench').innerHTML = `<button id="test" data-act="test" style="left:${TEST[0]}px;top:${TEST[1]}px"><span>시운전대</span><div id="run"></div></button>
  <button id="oil" data-act="oil" aria-label="기름통" style="left:${OIL[0] - 125}px;top:${OIL[1] - 177}px">${img('item_oil_up')}</button>`
  + STANDS.map(([x, y], i) => `<button class="stand" data-act="stand" data-id="${i}" aria-label="작업대 ${i + 1}" style="left:${x}px;top:${y}px"></button>`).join('');
const stands = [...document.querySelectorAll('.stand')];

/* ── 상태를 화면에 맞추기 ── */
const LABEL = { rusty: '기름 필요', soak: '녹 푸는 중', ready: '부품 끼우기', done: '시운전대로!' };
function sync() {
  document.querySelectorAll('.part').forEach(b => b.classList.toggle('on', G.hand?.id === b.dataset.id));
  $('#oil').className = G.hand?.type === 'oil' ? 'off' : '';
  $('#test').className = G.hand?.type === 'done' ? 'hot' : ''; $('#test span').hidden = !!G.test;
  // 손님
  const seen = new Set();
  G.line.slice(0, 2).forEach((g, i) => {
    let e = document.getElementById('g' + g.id); seen.add('g' + g.id);
    if (!e) { e = document.createElement('button'); e.id = 'g' + g.id; e.className = 'guest'; e.dataset.act = 'guest'; e.setAttribute('aria-label', '손님'); e.innerHTML = img(`char_${g.face}_worry`) + '<em>!</em>'; $('#window').append(e); }
    e.dataset.id = i; e.style.left = (G.line.length > 1 ? [-22, 150][i] : 64) + 'px';
  });
  [...$('#window').children].forEach(e => seen.has(e.id) || e.remove());
  // 작업대
  stands.forEach((b, i) => {
    const s = G.st[i], [, , k] = STANDS[i]; if (!s) { b.innerHTML = ''; b.className = 'stand'; b.dataset.key = ''; return; }
    const p = ITEMS[s.item].part, key = [s.uid, s.state].join();
    if (b.dataset.key !== key) {
      b.dataset.key = key; const fixed = s.state === 'done';
      b.innerHTML = `<div class="it" style="transform:scale(${k})">${img(`item_${s.item}_${fixed ? 'fixed' : 'broken'}`)}${fixed ? '' : img(`item_${s.item}_rusty`, 'rust')}</div>`
        + (s.state === 'work' ? img('part_' + p, 'fit') + img('ui_' + TOOL[p], 'tool') : '') + `<span class="stat ${s.state}"><b>${short(p)}</b><span><i></i><em>${LABEL[s.state] || PARTS[p].work}</em></span></span>`;
    }
    const hot = (s.state === 'rusty' && G.hand?.type === 'oil') || (s.state === 'ready' && G.hand?.type === 'part');
    b.className = `stand ${s.state} ${hot ? 'hot' : ''} ${G.hand?.type === 'done' && G.hand.i === i ? 'lift' : ''}`;
    if (s.state === 'work') b.querySelector('.fit').style.transform = `translate(${(3 - s.taps) * 20}px,${(s.taps - 3) * 12}px)`;
  });
  // 손에 든 것
  const h = G.hand; held.style.display = h ? 'block' : 'none';
  if (h) { const [n, w] = h.type === 'oil' ? ['item_oil_pour', 250] : h.type === 'part' ? ['part_' + h.id, 200] : [`item_${G.st[h.i].item}_fixed`, 260]; if (!held.src.endsWith(n + '.webp')) held.src = `img/${n}.webp`; held.style.width = w + 'px'; }
  tip();
}
function live() {   // 매 프레임 바뀌는 것
  G.st.forEach((s, i) => {
    if (!s) return; const b = stands[i], age = G.t - s.at, bar = b.querySelector('.stat i'), r = b.querySelector('.rust');
    const v = s.state === 'soak' ? age / SOAK : s.state === 'ready' ? 1 - age / FRESH : s.state === 'work' ? s.taps / 3 : 1; if (bar) bar.style.transform = `scaleX(${Math.max(0, Math.min(1, v))})`;
    if (r) r.style.opacity = s.state === 'rusty' ? 1 : s.state === 'soak' ? 1 - age / SOAK : s.state === 'ready' ? Math.max(0, (age - FRESH * .6) / (FRESH * .4)) : 0;
  });
  if (G.test) { const [n, d] = FRAMES[G.test.item], f = Math.floor((G.t / d % 1) * n), c = Math.min(4, n), r = Math.ceil(n / c), e = $('#run'); e.style.backgroundPosition = `${c > 1 ? f % c / (c - 1) * 100 : 0}% ${r > 1 ? Math.floor(f / c) / (r - 1) * 100 : 0}%`; }
  const h = Math.min(600, G.t / DAY * 600), m = Math.floor(h / 10) * 10; $('#clock').textContent = `${String(9 + Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; $('#time').style.transform = `scaleX(${Math.max(0, 1 - G.t / DAY)})`;
  if (shown !== G.money) { const d = G.money - shown; shown = Math.abs(d) < 12 ? G.money : Math.round(shown + d * .14); } $('#money').textContent = won(shown);
  const q = $('#qbar'); if (q && G.talk) q.style.transform = `scaleX(${Math.max(0, 1 - (G.t - G.talk.at) / QUICK)})`;
}
function tip(msg) {
  if (msg) G.msg = [msg, performance.now() + 2600];
  const h = G.hand?.type, has = s => G.st.some(x => x?.state === s);
  $('#tip').textContent = G.msg && performance.now() < G.msg[1] ? G.msg[0] : h === 'oil' ? '녹슨 물건에 기름을 부어요' : h === 'part' ? '부품을 끼울 물건을 눌러요' : h === 'done' ? '시운전대를 눌러요'
    : has('work') ? '물건을 톡톡 눌러 작업해요' : has('done') ? '고친 물건을 시운전대로 옮겨요' : has('ready') ? '선반에서 알맞은 부품을 골라요' : has('rusty') ? '기름통을 들고 녹슨 물건에 부어요' : G.line.length ? '손님을 눌러 증상을 들어요' : '다음 손님을 기다려요';
}
function shout(x, y, txt, c = '#dc3f2a') { const e = document.createElement('div'); e.className = 'say-up'; e.textContent = txt; e.style.cssText = `left:${x}px;top:${y}px;--c:${c}`; stage.insertBefore(e, held); setTimeout(() => e.remove(), 1250); }

/* ── 입자: 불꽃, 김, 동전, 색종이 ── */
const cx = $('#fx').getContext('2d'), coin = new Image(); coin.src = 'img/ui_coin.webp';
const rnd = (a, b) => a + Math.random() * (b - a);
function burst(kind, x, y, n) {
  for (let i = 0; i < n; i++) { const a = rnd(0, 6.28), v = rnd(.4, 1);
    P.push(kind === 'spark' ? { kind, x, y, vx: Math.cos(a) * v * 460, vy: Math.sin(a) * v * 360 - 120, g: 900, life: rnd(.25, .5), r: rnd(2, 4) }
      : kind === 'steam' ? { kind, x: x + rnd(-60, 60), y: y + rnd(-10, 20), vx: rnd(-14, 14), vy: rnd(-95, -45), g: 0, life: rnd(.7, 1.3), r: rnd(12, 26) }
      : kind === 'oil' ? { kind, x: x + rnd(-6, 6), y, vx: rnd(-10, 10), vy: rnd(60, 160), g: 900, life: rnd(.25, .4), r: rnd(4, 7), wait: i * .035 }
      : kind === 'coin' ? { kind, x: x + rnd(-40, 40), y: y + rnd(-30, 10), tx: 1068, ty: 36, life: .85, r: 21, wait: i * .06, bx: rnd(-160, 160), by: rnd(-240, -80) }
      : { kind, x, y, vx: Math.cos(a) * v * 520, vy: Math.sin(a) * v * 420 - 260, g: 720, life: rnd(1, 1.8), r: rnd(6, 11), c: ['#ffc737', '#128a80', '#dc3f2a', '#fff5dc', '#4a8fd0'][i % 5], w: rnd(4, 12) }); }
}
function particles(dt) {
  cx.clearRect(0, 0, 1280, 800);
  P = P.filter(p => {
    if (p.wait > 0) { p.wait -= dt; return true; } p.age = (p.age || 0) + dt; const k = p.age / p.life; if (k >= 1) { if (p.kind === 'coin') { const c = $('.cash'); c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump'); } return false; }
    if (p.kind === 'coin') { const e = k * k * (3 - 2 * k), x = p.x + (p.tx - p.x) * e + p.bx * Math.sin(k * 3.14), y = p.y + (p.ty - p.y) * e + p.by * Math.sin(k * 3.14) * .5; cx.drawImage(coin, x - 26, y - 26, 52, 52); return true; }
    p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; cx.globalAlpha = p.kind === 'steam' ? .5 * (1 - k) : Math.min(1, (1 - k) * 3);
    if (p.kind === 'steam') { const r = p.r * (1 + k * 1.6), g = cx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r); g.addColorStop(0, 'rgba(255,252,240,.95)'); g.addColorStop(1, 'rgba(255,252,240,0)'); cx.fillStyle = g; cx.beginPath(); cx.arc(p.x, p.y, r, 0, 7); cx.fill(); }
    else if (p.kind === 'spark') { cx.strokeStyle = k < .4 ? '#fffbe0' : '#ffb52e'; cx.lineWidth = p.r; cx.lineCap = 'round'; cx.beginPath(); cx.moveTo(p.x, p.y); cx.lineTo(p.x - p.vx * .035, p.y - p.vy * .035); cx.stroke(); }
    else if (p.kind === 'oil') { cx.fillStyle = '#f0a81e'; cx.beginPath(); cx.ellipse(p.x, p.y, p.r * .7, p.r * 1.4, 0, 0, 7); cx.fill(); }
    else { cx.save(); cx.translate(p.x, p.y); cx.rotate(p.age * p.w); cx.scale(1, Math.cos(p.age * p.w * 1.3)); cx.fillStyle = p.c; cx.fillRect(-p.r / 2, -p.r / 2, p.r, p.r * .7); cx.restore(); }
    cx.globalAlpha = 1; return true;
  });
}

/* ── 고장 진단 ── */
function talk(i) {
  const g = G.line[i]; if (!g) return; G.hand = null; g.opts ||= shuffle(Object.keys(PARTS)); g.out ||= [];
  G.talk = { g, at: G.t, first: !g.seen, look: false, reply: '' }; g.seen = true; drawTalk(true); sync();
}
function drawTalk(open) {
  const k = G.talk, { g } = k, it = ITEMS[g.item], fast = k.first && !g.out.length && !k.look; layer.className = '';
  layer.innerHTML = `<section class="booth" ${open ? '' : 'style="animation:none"'} role="dialog" aria-label="고장 진단">${img('ui_awning', 'aw')}<h2>고장 진단</h2>
    <div class="view">${img(`char_${g.face}_${k.reply ? 'worry' : 'talk'}`, 'who')}<div class="sill">고장 난 물건: ${it.name}</div></div>
    <div class="ask"><div class="say">${k.look ? img('cut_' + g.item) + `<small>${it.look}</small>` : `<span>${g.say}</span>`}</div>
      <div class="mine"><div class="ava">${img('char_hero_talk')}</div><div class="reply">${k.reply || '이 고장에 필요한 부품은…'}</div>
        <div class="opts">${g.opts.map(p => `<button class="btn" data-act="diag" data-id="${p}" ${g.out.includes(p) ? 'disabled' : ''}>${PARTS[p].name}</button>`).join('')}</div></div>
      <div class="foot"><div class="quick">${fast ? '빨리 맞히면 명진단! 보너스 300원<div class="bar"><i id="qbar"></i></div>' : '손님의 말과 구멍 모양에서 단서를 찾아봐요'}</div><button class="btn sub" data-act="look">${k.look ? '다시 듣기' : '살펴보기'}</button><button class="btn" data-act="later">나중에</button></div></div></section>`;
  clearInterval(k.lip); if (!k.reply) { let n = 0; const e = layer.querySelector('.who'); k.lip = setInterval(() => { e.src = `img/char_${g.face}_${n++ % 2 ? 'talk' : 'worry'}.webp`; if (n > 11 || !e.isConnected) clearInterval(k.lip); }, 170); }
}
function diagnose(p) {
  const k = G.talk, { g } = k, it = ITEMS[g.item];
  if (p !== it.part) { g.out.push(p); G.miss[it.part] = (G.miss[it.part] || 0) + 1; g.hurt = true; k.reply = `<b>${PARTS[p].name}</b>${p === 'bolt' ? '는' : '은'} ${PARTS[p].say} 이 고장과는 안 맞네요.`; return drawTalk(); }
  const free = G.st.indexOf(null); if (free < 0) { close(); return tip('작업대가 꽉 찼어요. 먼저 고쳐 주세요'); }
  const sharp = k.first && !g.out.length && !k.look && G.t - k.at < QUICK, [x, y] = STANDS[free];
  G.st[free] = { uid: g.id, item: g.item, face: g.face, state: 'rusty', at: G.t, bonus: sharp ? 300 : 0, clean: !g.hurt, taps: 0 };
  G.line.splice(G.line.indexOf(g), 1); close();
  if (sharp) { G.sharp++; const c = $('#cut'); c.innerHTML = ''; void c.offsetWidth; c.innerHTML = img('char_hero_talk') + '<p>명진단!<small>보너스 300원</small></p>'; setTimeout(() => c.innerHTML = '', 1350); }
  else shout(x, y - 170, '접수!', '#128a80');
}
function close() { layer.innerHTML = ''; layer.className = ''; if (G.talk) clearInterval(G.talk.lip); G.talk = null; sync(); }
const card = (k, p, use) => `<div class="card"><div>${img('part_' + k)}</div><section><h3>${p.name}</h3><p>${p.look}${use ? '<br>' + p.use : ''}</p></section></div>`;
function book() {
  G.hand = null; sync(); layer.className = '';
  layer.innerHTML = `<section class="board" role="dialog" aria-label="부품 도감"><div class="sheet"><h2>부품 도감</h2><div class="tabs"><span class="on">결합용</span><span>축용: 2일차</span><span>제어용: 2일차</span><span>전동용: 4일차</span></div><div class="cards">${Object.entries(PARTS).map(([k, p]) => card(k, p, true)).join('')}</div><div class="mid"><button class="btn go" data-act="later">도감 덮기</button></div></div></section>`;
}
function wrong(s, p) {
  const r = ITEMS[s.item].part; G.miss[r] = (G.miss[r] || 0) + 1; s.clean = false; G.money = Math.max(0, G.money - 100); G.hand = null; sync(); layer.className = '';
  layer.innerHTML = `<section class="board" style="width:820px" role="dialog" aria-label="맞지 않는 부품"><div class="sheet"><h2>어라, 맞지 않아요!</h2><div class="oops">${img(`item_${s.item}_broken`, 'a')}<i></i>${img('part_' + p, 'b')}</div><p class="why">${ITEMS[s.item].wrong[p]}</p><p class="cost">부품값 100원이 나갔어요</p><div class="mid"><button class="btn go" data-act="later">다시 고르기</button></div></div></section>`;
}
function title() {
  layer.className = 'title'; stage.className = 'intro'; const st = (n, t, c = '') => `<div>${img(n, c)}<span>${t}</span></div>`;
  layer.innerHTML = `${img('char_hero_wave', 'me')}${img('ui_logo', 'logo')}<div class="steps">${st('char_girl_worry', '손님의 말을 듣고 필요한 부품 맞히기', 'top')}${st('item_oil_pour', '기름을 붓고 녹이 풀리기를 기다리기')}${st('part_taper', '생김새를 보고 부품을 골라 끼우기')}${st('item_wheel_fixed', '시운전대에서 움직여 보고 수리비 받기')}</div><button class="btn go" data-act="start">1일차 문 열기</button>`;
}
function finish() {
  G.on = false; G.hand = null; sync(); const bad = Object.entries(G.miss).sort((a, b) => b[1] - a[1]).map(([p]) => p); layer.className = '';
  layer.innerHTML = `<section class="board" role="dialog" aria-label="1일차 정산"><div class="sheet"><h2>1일차 영업 끝!</h2><div class="sum"><div class="pose">${img('char_hero_happy')}</div><div><div class="nums"><div>오늘 수입<strong>${won(G.money)}</strong></div><div>고친 물건<strong>${G.served}개</strong></div><div>명진단<strong>${G.sharp}번</strong></div></div>
    <p class="miss">${bad.length ? '노란 테두리 부품이 오늘 헷갈렸어요. 다시 볼까요?' : '오늘은 헷갈린 부품이 하나도 없어요!'}</p><div class="minis">${Object.entries(PARTS).map(([k, p]) => `<div class="${bad.includes(k) ? 'x' : ''}">${img('part_' + k)}<span>${short(k)}<br><small>${p.brief}</small></span></div>`).join('')}</div></div></div><div class="mid"><button class="btn go" data-act="start">다시 문 열기</button></div></div></section>`;
  burst('confetti', 640, 260, 90);
}

/* ── 조작: 집을 것을 누르고, 놓을 곳을 누른다 ── */
const acts = {
  start() { reset(); stage.className = ''; layer.innerHTML = ''; layer.className = ''; G.on = true; sync(); },
  guest: i => talk(+i), diag: diagnose, look() { G.talk.look = !G.talk.look; G.talk.reply = ''; drawTalk(); }, later: close, book,
  part(id) { G.hand = G.hand?.id === id ? null : { type: 'part', id }; sync(); },
  oil() { G.hand = G.hand?.type === 'oil' ? null : { type: 'oil' }; sync(); },
  stand(id) {
    const i = +id, s = G.st[i], h = G.hand, [x, y] = STANDS[i], b = stands[i]; if (!s) { G.hand = null; return sync(); }
    if (h?.type === 'oil') {
      G.hand = null; if (s.state !== 'rusty') { tip('여기는 기름이 필요 없어요'); return sync(); }
      s.state = 'soak'; s.at = G.t + .5; const e = document.createElement('img'); e.src = 'img/item_oil_pour.webp'; e.className = 'pour'; e.style.cssText = `left:${x - 16}px;top:${y - 262}px`; stage.insertBefore(e, $('#fx')); $('#oil').style.visibility = 'hidden'; setTimeout(() => { e.remove(); $('#oil').style.visibility = ''; }, 1000);
      setTimeout(() => burst('oil', x + 4, y - 142, 16), 200); setTimeout(() => { burst('steam', x, y - 60, 16); shout(x, y - 170, '치익!', '#128a80'); }, 520);
    } else if (h?.type === 'part') {
      if (s.state === 'rusty' || s.state === 'soak') tip('녹이 풀린 뒤에 끼울 수 있어요');
      else if (s.state === 'ready') { if (h.id !== ITEMS[s.item].part) return wrong(s, h.id); s.state = 'work'; s.taps = 0; G.hand = null; }
    } else if (s.state === 'work') {
      s.taps++; b.classList.remove('shake'); sync(); void b.offsetWidth; b.classList.add('shake'); const t = b.querySelector('.tool'); t.classList.remove('hit'); void t.offsetWidth; t.classList.add('hit'); burst('spark', x, y - 70, 14); shout(x + (s.taps - 2) * 30, y - 170, ['톡!', '톡톡!', '철컥!'][s.taps - 1]);
      if (s.taps >= 3) setTimeout(() => { s.state = 'done'; burst('spark', x, y - 70, 30); sync(); }, 190); return;
    } else if (s.state === 'done') G.hand = h?.i === i ? null : { type: 'done', i };
    else tip(s.state === 'rusty' ? '기름통을 먼저 집어요' : s.state === 'ready' ? '선반에서 부품을 먼저 집어요' : '녹이 풀릴 때까지 조금만 기다려요');
    sync();
  },
  test() {
    const h = G.hand; if (h?.type !== 'done') return tip('다 고친 물건을 집어 와요'); if (G.test) return tip('시운전이 끝나면 올려요');
    G.test = { ...G.st[h.i], end: G.t + 2.6 }; G.st[h.i] = null; G.hand = null; const [n] = FRAMES[G.test.item], c = Math.min(4, n), e = $('#run'); e.style.backgroundImage = `url(img/run_${G.test.item}.webp)`; e.style.backgroundSize = `${c * 100}% ${Math.ceil(n / c) * 100}%`; sync();
  },
};
stage.addEventListener('click', e => {
  move(e); const b = e.target.closest('[data-act]');
  if (!b) { if (G.hand) { G.hand = null; sync(); } return; }
  if (layer.innerHTML ? !layer.contains(b) : !G.on) return; acts[b.dataset.act](b.dataset.id);
});
function move(e) { const r = stage.getBoundingClientRect(); held.style.transform = `translate(${(e.clientX - r.left) / scale}px,${(e.clientY - r.top) / scale}px) translate(-50%,-62%)`; }
stage.addEventListener('pointermove', move);

/* ── 시간 ── */
function tick(now) {
  const dt = Math.min(.1, (now - last) / 1000); last = now; particles(dt);
  if (G.on) {
    G.t += dt; let dirty = false;
    while (G.next < GUESTS.length && GUESTS[G.next].at <= G.t) { G.line.push({ ...GUESTS[G.next], id: G.next++ }); dirty = true; }
    // 할 일이 없으면 다음 손님을 일찍 부른다
    if (!G.line.length && !G.test && G.st.every(s => !s) && G.next < GUESTS.length && GUESTS[G.next].at - G.t > 1.5) G.t = GUESTS[G.next].at - 1.5;
    G.st.forEach((s, i) => {
      if (!s) return; const age = G.t - s.at;
      if (s.state === 'soak' && age >= SOAK) { s.state = 'ready'; s.at = G.t; dirty = true; }
      else if (s.state === 'ready' && age >= FRESH) { s.state = 'rusty'; dirty = true; tip('기름이 말라 다시 녹슬었어요'); }
    });
    if (G.test && G.t >= G.test.end) { const pay = 1000 + G.test.bonus + (G.test.clean ? 200 : 0); G.money += pay; G.served++; G.test = null; $('#run').style.backgroundImage = ''; burst('coin', TEST[0], TEST[1] - 70, 9); shout(TEST[0], TEST[1] - 190, '+' + won(pay), '#128a80'); dirty = true; if (G.served >= GUESTS.length) G.end = G.t + 1.6; }
    if (dirty) sync(); live(); if (Math.floor(G.t * 2) !== Math.floor((G.t - dt) * 2)) tip();
    // 손님 눈 깜빡임
    if (Math.random() < dt * .5) { const g = document.querySelector('.guest img'), l = G.line[0]; if (g && l) { g.src = `img/char_${l.face}_blink.webp`; setTimeout(() => g.src = `img/char_${l.face}_worry.webp`, 130); } }
    if (G.t >= DAY || G.t >= G.end) finish();
  }
  requestAnimationFrame(tick);
}

/* ── 그림을 모두 불러온 뒤 시작 ── */
const files = ['shop', 'outdoor', 'ui_logo', 'ui_awning', 'ui_wood_bg', 'ui_coin', 'ui_book', 'ui_lock', 'ui_hammer', 'ui_spanner', 'ui_pliers', 'item_oil_up', 'item_oil_pour', 'char_hero_wave', 'char_hero_talk', 'char_hero_happy',
  ...Object.keys(PARTS).map(p => 'part_' + p), ...Object.keys(ITEMS).flatMap(k => [`item_${k}_rusty`, `item_${k}_broken`, `item_${k}_fixed`, 'run_' + k, 'cut_' + k]), ...['boy', 'girl', 'granny', 'uncle'].flatMap(f => ['worry', 'talk', 'blink'].map(m => `char_${f}_${m}`))];
let n = 0; const keep = window.__img = files.map(f => { const i = new Image(); i.src = `img/${f}.webp`; return i; });
reset(); sync(); title();
Promise.all([document.fonts.load('20px Jua'), ...keep.map(i => i.decode().catch(() => { }).then(() => { $('#load i').style.transform = `scaleX(${++n / files.length})`; }))]).then(() => { $('#load').style.opacity = 0; setTimeout(() => $('#load').remove(), 420); requestAnimationFrame(t => { last = t; tick(t); }); });
window.__game = () => G;
}
