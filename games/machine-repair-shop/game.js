{
const $ = s => document.querySelector(s), stage = $('#stage'), layer = $('#layer'), held = $('#held');
const img = (n, c = '') => `<img class="${c}" src="img/${n}.webp" alt="" draggable="false">`;
const won = n => n.toLocaleString('ko-KR') + '원', shuffle = a => a.map(v => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map(v => v[1]), later = (f, t) => { const d = G; setTimeout(() => d === G && f(), t); };
const short = p => PARTS[p].name.replace(/\(.*/, ''), tag = p => PARTS[p].tag || short(p), eun = p => (short(p).slice(-1).charCodeAt(0) - 44032) % 28 ? '은' : '는', of = cls => Object.keys(PARTS).filter(p => PARTS[p].cls === cls);
/* 배경 렌더링 카메라에서 계산한 자리 (render/shop.py 의 stage.json) */
const STANDS = [[212, 482, .9], [447, 482, .9], [159, 641, .93], [433, 641, .93]], TEST = [1074, 568], OIL = [694, 585];
const CELLS = [[170, 212], [381, 212], [178, 322], [386, 322]], SIX = [[136, 213], [276, 213], [414, 213], [145, 322], [283, 322], [420, 322]], TABS = [97, 205, 313, 424];
const FRAMES = { chain: [16, 1.3], crank: [20, 1.7], wheel: [8, .45], stool: [1, 1], mill: [8, .5], scooter: [12, .5], saddle: [12, .6], truck: [12, .6], bike: [16, 0], moto: [16, 0], cake: [8, .8], clock: [28, 2.6], fan: [8, .36], rear: [24, 1.6], puppet: [16, 1.1], wiper: [20, 1.3] }, TALL = ['bike', 'moto', 'clock', 'fan', 'rear', 'puppet', 'wiper'];   // 0: 달리다가 멈춘다 (brake)
const TOOL = { bolt: 'spanner', parallel: 'hammer', taper: 'hammer', split: 'pliers', shaft: 'hammer', bearing: 'hammer', coil: 'pliers', leaf: 'spanner', block: 'spanner', disc: 'pliers', friction: 'hammer', gear: 'spanner', belt: 'pliers', chain: 'pliers', cam: 'hammer', link: 'spanner' }, HIT = { ...TOOL, coil: 'spring' };
/* 시운전 t초의 그림 번호: 앞 여덟 장은 도는 바퀴, 뒤 여덟 장은 브레이크를 잡은 바퀴 */
const GRIP = 1.1, HALT = .8, brake = t => { const u = Math.min(HALT, Math.max(0, t - GRIP)); return (Math.floor((Math.min(t, GRIP) + u - u * u / HALT / 2) * 3.4 * 8 + .01) % 8) + (t < GRIP ? 0 : 8); };
const VOICE = { boy: 1, girl: 1.42, granny: 1.18, uncle: .72, hero: 1.12 }, THANKS = { boy: '고마워요!', girl: '정말 고마워요!', granny: '고맙구나!', uncle: '고맙습니다!' };
const KEY = 'machine-repair-shop:save';
let G, scale = 1, last = 0, shown = 0, save = { wallet: 0, up: {}, done: {} };
try { const s = JSON.parse(localStorage.getItem(KEY)); if (s) save = { wallet: s.wallet | 0, up: s.up || {}, done: s.done || {} }; } catch { }
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { } };
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, quake = (p = 6, t = 200) => calm || !stage.animate || stage.animate({ translate: ['0 0', `${p}px ${-p * .6}px`, `${-p * .8}px ${p * .5}px`, `${p * .4}px ${p * .3}px`, '0 0'] }, t);

function fit() {
  const { clientWidth: w, clientHeight: h } = document.body; scale = Math.min(w / 1280, h / 800);   // innerWidth 는 휴대전화에서 화면보다 크게 나올 수 있다
  stage.style.transform = `translate(${(w - 1280 * scale) / 2}px,${(h - 800 * scale) / 2}px) scale(${scale})`;
}
addEventListener('resize', fit); addEventListener('orientationchange', () => setTimeout(fit, 300)); fit(); stage.addEventListener('scroll', () => stage.scrollTo(0, 0));
const best = (mode, lv) => lv === '보통' ? mode : `${mode}:${lv}`;   // 최고 기록은 난이도마다 따로 남긴다
const ORDER = Object.keys(COURSE), full = c => c + ' 기계요소';
const shuffled = a => shuffle([...a]);
/* 스토리 모드의 손님을 새로 섞는다: 종류마다 시간대에 고르게 나누고, 같은 종류나 같은 얼굴이 잇달아 오거나 한 시간대에 같은 물건이 두 번 오지 않게 한다 */
function mixed() {
  const n = DAY.length, ok = l => l.every((g, i) => !i || (g.cls !== l[i - 1].cls && g.face !== l[i - 1].face)); let days;
  for (let t = 0; t < 300; t++) {
    days = DAY.map(() => []); ORDER.flatMap(c => shuffled(COURSE[c].guests).map(g => ({ ...g, cls: c }))).forEach((g, i) => days[n - 1 - i % n].push(g));
    if (days.some((l, i) => l.length !== DAY[i].at.length || new Set(l.map(g => g.item)).size < l.length)) continue;
    days = days.map(l => { for (let k = 0; k < 200 && !ok(l); k++) l = shuffled(l); return l; }); if (days.every(ok)) break;
  }
  const parts = days.map(() => []); shuffled(ORDER).flatMap(c => shuffled(of(c))).forEach((p, i) => parts[i % n].push(p));
  return DAY.map((d, i) => ({ ...d, sort: shuffled(parts[i]), guests: days[i].map((g, k) => ({ ...g, at: d.at[k] })) }));
}
function reset(mode = ORDER[0], level = '보통') {   // mode: 'story' 또는 기계요소 종류
  if (G) clearRun(); G = { mode, level, lv: LEVELS[level], story: mode === 'story', on: false, money: 0, streak: 0, sharp: 0, served: 0, left: 0, miss: {}, talk: null, soak: save.up.oil ? 3 : 5, fresh: LEVELS[level].fresh };
  G.run = G.story ? mixed() : [{ name: mode, ...COURSE[mode] }]; shown = 0; chapter(0);
}
function chapter(i) {   // 스토리 모드의 시간대 하나, 또는 수업 모드의 종류 하나를 새로 시작한다. 번 돈과 기록은 이어진다
  const C = G.run[i], c = C.name, v = G.lv, D = { ...C, len: Math.round(C.len * v.len), wait: v.wait === 1 ? C.wait : (C.wait || 48) * v.wait, guests: C.guests.map(g => ({ ...g, at: g.at * v.pace })) }; clearRun(); Object.assign(G, { D, key: c, cls: G.story ? ORDER[0] : c, step: i, open: G.story ? ORDER : ORDER.slice(0, ORDER.indexOf(c) + 1), t: 0, next: 0, line: [], st: [null, null, null, null], hand: null, test: null, late: false, end: 0, sec: 0, wait: D.wait && D.wait * (save.up.chair ? 1.4 : 1) });
  $('#window').innerHTML = ''; $('#dayname').textContent = c; $('#memo').textContent = D.wait ? '오래 기다리면 돌아가요' : '한 번에 맞히면 팁 200원'; $('.day').classList.remove('late'); shelf();
}
function clearRun() { $('#run').style.backgroundImage = ''; $('#shine').hidden = true; G.sound?.stop(); G.sound = null; }

/* ── 선반과 작업대 ── */
function shelf(slide) {
  const on = c => G.open.includes(c), L = of(G.cls), six = L.length > 4, at = six ? SIX : CELLS;
  $('#shelf').innerHTML = (six ? img('shelf3', 'three') : '') + Object.keys(CLASSES).map((c, i) => `<button class="tab ${c === G.cls ? 'now' : ''}" ${on(c) ? `data-act="drawer" data-id="${c}"` : 'disabled'} style="left:${TABS[i]}px;top:163px">${on(c) ? '' : img('ui_lock')}${c}</button>`).join('')
    + L.map((k, i) => `<button class="part ${six ? 'six' : ''} ${i >= at.length / 2 ? 'low' : ''} ${slide ? 'in' : ''}" data-act="part" data-id="${k}" aria-label="선반의 부품 ${i + 1}" style="left:${at[i][0]}px;top:${at[i][1]}px;animation-delay:${i * 50}ms">${img('part_' + k)}${G.lv.names ? `<span>${tag(k)}</span>` : ''}</button>`).join('');
}
$('#bench').innerHTML = `<button id="test" data-act="test" style="left:${TEST[0]}px;top:${TEST[1]}px"><i id="shine" hidden></i><span>시운전대</span><div id="run"></div></button>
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
    if (!e) { e = document.createElement('button'); e.id = 'g' + g.id; e.className = 'guest'; e.dataset.act = 'guest'; e.setAttribute('aria-label', '손님'); e.innerHTML = img(`char_${g.face}_worry`) + `<em class="${G.wait ? 'ring' : ''}"><b>!</b></em>`; $('#window').append(e); }
    e.dataset.id = i; e.style.left = (G.line.length > 1 ? [-22, 150][i] : 64) + 'px';
  });
  [...$('#window').children].forEach(e => seen.has(e.id) || e.classList.contains('bye') || e.remove());
  // 작업대
  stands.forEach((b, i) => {
    const s = G.st[i], [, , k] = STANDS[i]; if (!s) { b.innerHTML = ''; b.className = 'stand'; b.dataset.key = ''; return; }
    const p = ITEMS[s.item].part, key = [s.uid, s.state].join();
    if (b.dataset.key !== key) {
      const fixed = s.state === 'done', drop = !b.dataset.key; b.dataset.key = key;
      b.innerHTML = `<div class="it ${drop ? 'drop' : ''}" style="transform:scale(${TALL.includes(s.item) ? k * .82 : k})">${img(`item_${s.item}_${fixed ? 'fixed' : 'broken'}`)}${fixed ? '' : img(`item_${s.item}_rusty`, 'rust')}</div>`
        + (s.state === 'work' ? img('part_' + p, 'fit') + img('ui_' + TOOL[p], 'tool') : '') + `<span class="stat ${s.state}"><b>${G.lv.blind ? ITEMS[s.item].name : tag(p)}</b><span><i></i><em>${LABEL[s.state] || PARTS[p].work}</em></span></span>`;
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
function live(dt) {   // 매 프레임 바뀌는 것
  G.st.forEach((s, i) => {
    if (!s) return; const b = stands[i], age = G.t - s.at, bar = b.querySelector('.stat i'), r = b.querySelector('.rust');
    const v = s.state === 'soak' ? age / G.soak : s.state === 'ready' ? 1 - age / G.fresh : s.state === 'work' ? s.taps / 3 : 1; if (bar) bar.style.transform = `scaleX(${Math.max(0, Math.min(1, v))})`;
    if (r) r.style.opacity = s.state === 'rusty' ? 1 : s.state === 'soak' ? 1 - age / G.soak : s.state === 'ready' ? Math.max(0, (age - G.fresh * .6) / (G.fresh * .4)) : 0;
    b.classList.toggle('soon', s.state === 'ready' && age > G.fresh * .6);
    if (s.state === 'soak' && age > .3 && Math.random() < dt * 5) Fx.add('puff', STANDS[i][0], STANDS[i][1] - 60, 1, { r: 16 });
    if (s.state === 'done' && Math.random() < dt * 3) Fx.add('star', STANDS[i][0], STANDS[i][1] - 80, 1);
  });
  if (G.test) {
    const [n, d] = FRAMES[G.test.item], run = G.t - G.test.end + 2.6, f = d ? Math.floor((run / d % 1) * n) : brake(run), c = Math.min(4, n), r = Math.ceil(n / c), e = $('#run'); e.style.backgroundPosition = `${c > 1 ? f % c / (c - 1) * 100 : 0}% ${r > 1 ? Math.floor(f / c) / (r - 1) * 100 : 0}%`;
    const [x, y] = TEST, k = G.test.item; if (k === 'mill' && Math.random() < dt * 34) Fx.add('water', x, y - 38, 1); if (k === 'truck' && Math.random() < dt * 11) Fx.add('dust', x + 105, y + 4, 1, { vx: 70, vy: -16, r: 14 }); if (!d && run >= GRIP && !G.test.grip) { G.test.grip = true; shout(x - 60, y - 235, '끼익!'); quake(3, 200); } if (!d && run >= GRIP && run < GRIP + HALT && Math.random() < dt * 26) k === 'moto' ? Fx.add('spark', x - 40, y - 85, 1) : Fx.add('puff', x - 36, y - 128, 1, { r: 9, vy: -30 }); if (Math.random() < dt * 5) Fx.add('star', x, y - 100, 1);
  }
  G.line.slice(0, 2).forEach(g => { const e = document.getElementById('g' + g.id); if (!e || !G.wait) return; const v = Math.max(0, g.wait / G.wait); e.lastChild.style.setProperty('--v', v); e.lastChild.style.setProperty('--h', Math.round(v * 130)); const up = v < .38; if (up !== !!g.up) { g.up = up; e.classList.toggle('upset', up); e.firstChild.src = `img/char_${g.face}_${up ? 'upset' : 'worry'}.webp`; if (up) Snd.play('warn', { x: 1000 }); } });
  const h = Math.min(600, G.story ? (G.step + Math.min(1, G.t / G.D.len)) / G.run.length * 600 : G.t / G.D.len * 600), m = Math.floor(h / 10) * 10; $('#clock').textContent = `${String(9 + Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; $('#time').style.transform = `scaleX(${Math.max(0, 1 - G.t / G.D.len)})`;
  if (shown !== G.money) { const d = G.money - shown; shown = Math.abs(d) < 12 ? G.money : Math.round(shown + d * .14); } $('#money').textContent = won(shown);
}
function tip(msg) {
  if (msg) { G.msg = [msg, performance.now() + 2600]; const e = $('#tip'); e.classList.remove('nudge'); void e.offsetWidth; e.classList.add('nudge'); }
  const h = G.hand?.type, has = s => G.st.some(x => x?.state === s);
  $('#tip').textContent = G.msg && performance.now() < G.msg[1] ? G.msg[0] : h === 'oil' ? '녹슨 물건에 기름을 부어요' : h === 'part' ? '부품을 끼울 물건을 눌러요' : h === 'done' ? '시운전대를 눌러요'
    : has('work') ? '물건을 톡톡 눌러 작업해요' : has('done') ? '고친 물건을 시운전대로 옮겨요' : has('ready') ? (G.open.length > 1 ? '어느 서랍의 부품인지 떠올려요' : '선반에서 알맞은 부품을 골라요') : has('rusty') ? '기름통을 들고 녹슨 물건에 부어요' : G.line.length ? '손님을 눌러 증상을 들어요' : '다음 손님을 기다려요';
}
function no(msg) { Snd.play('put', { rate: .8 }); tip(msg); }
function shout(x, y, txt, c = '#dc3f2a') { const e = document.createElement('div'); e.className = 'say-up'; e.textContent = txt; e.style.cssText = `left:${x}px;top:${y}px;--c:${c}`; stage.insertBefore(e, held); setTimeout(() => e.remove(), 1250); }
Fx.onCoin = () => { const c = $('.cash'); c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump'); Snd.play(Math.random() < .5 ? 'coin1' : 'coin2', { v: .6, x: 1040, rate: .95 + Math.random() * .2 }); };

/* ── 고장 진단 ── */
function talk(i) {
  const g = G.line[i]; if (!g) return; if (!G.st.includes(null)) return no('작업대가 꽉 찼어요. 먼저 고쳐 주세요');
  G.hand = null; g.opts2 ||= shuffle([ITEMS[g.item].part, ...(g.opts || of(PARTS[ITEMS[g.item].part].cls).filter(p => p !== ITEMS[g.item].part))]); g.out ||= [];
  G.talk = { g, look: false, reply: '' }; Snd.play('pop'); Snd.play('whoosh', { v: .7 }); drawTalk(true); sync();
}
function drawTalk(open) {
  const k = G.talk, { g } = k, it = ITEMS[g.item]; layer.className = '';
  layer.innerHTML = `<section class="booth" ${open ? '' : 'style="animation:none"'} role="dialog" aria-label="고장 진단">${img('ui_awning', 'aw')}<h2>고장 진단</h2>
    <div class="view">${img(`char_${g.face}_${k.reply ? 'worry' : 'talk'}`, 'who')}<div class="sill">고장 난 물건: ${it.name}</div></div>
    <div class="ask"><div class="say">${k.look ? img('cut_' + g.item) + `<small>${it.look}</small>` : `<div class="tell"><em>고장</em><span>${g.say}</span></div><div class="tell need"><em>필요한 것</em><span>${g.need}</span></div>`}</div>
      <div class="mine"><div class="ava">${img('char_hero_talk')}</div><div class="reply">${k.reply || '이 고장에 필요한 부품은?'}</div>
        <div class="opts">${g.opts2.map(p => `<button class="btn" data-act="diag" data-id="${p}" ${g.out.includes(p) ? 'disabled' : ''}>${PARTS[p].name}</button>`).join('')}</div></div>
      <div class="foot"><div class="quick">${g.hurt ? '손님의 말과 물건의 빈 자리에서 단서를 찾아봐요' : G.streak ? `<b>연속 정답 ${G.streak}번!</b>${G.streak % 3 === 2 ? '이번에도 한 번에 맞히면 명진단, 보너스 300원' : `틀리지 않고 ${3 - G.streak % 3}명 더 맞히면 명진단!`}` : '틀리지 않고 세 명 연속으로 맞히면 명진단!'}</div><button class="btn sub" data-act="look">${k.look ? '다시 듣기' : '살펴보기'}</button><button class="btn" data-act="later">나중에</button></div></div></section>`;
  clearInterval(k.lip); if (!k.reply && !k.look) { let n = 0; const e = layer.querySelector('.who'); k.lip = setInterval(() => { if (n > 13 || !e.isConnected || G.talk !== k) return clearInterval(k.lip); e.src = `img/char_${g.face}_${n++ % 2 ? 'talk' : 'worry'}.webp`; if (n % 2 || Math.random() < .5) Snd.play('voice' + (1 + Math.random() * 5 | 0), { rate: VOICE[g.face] * (.92 + Math.random() * .2), v: .9 }); }, 125); }
}
function diagnose(p) {
  const k = G.talk, { g } = k, it = ITEMS[g.item];
  if (p !== it.part) {
    g.out.push(p); G.streak = 0; G.miss[it.part] = (G.miss[it.part] || 0) + 1; g.hurt = true; if (G.wait) g.wait = Math.max(6, g.wait - G.wait * .15); Snd.play('bad');
    k.reply = `<b>${PARTS[p].name}</b>${eun(p)} ${PARTS[p].say} 이 고장과는 안 맞네요.`; drawTalk(); layer.querySelector('.mine').classList.add('shake2'); return;
  }
  const free = G.st.indexOf(null), sharp = !g.hurt && ++G.streak % 3 === 0, [x, y] = STANDS[free];   // 명진단: 틀리지 않고 세 명 연속으로 맞힐 때마다
  G.st[free] = { uid: g.id, item: g.item, face: g.face, state: 'rusty', at: G.t, bonus: sharp ? 300 : 0, clean: !g.hurt, taps: 0 };
  G.line.splice(G.line.indexOf(g), 1); close();
  Snd.play('stamp', { x, wait: .16 }); later(() => { Fx.add('dust', x, y, 12); quake(3, 140); }, 190);
  if (sharp) { G.sharp++; Snd.play('sharp'); Snd.duck(1.3); const c = $('#cut'); c.innerHTML = ''; void c.offsetWidth; c.innerHTML = '<i></i>' + img('char_hero_talk') + `<p>명진단!<small>${G.streak}번 연속 정답, 보너스 300원</small></p>`; setTimeout(() => c.innerHTML = '', 1350); later(() => { quake(9, 260); Fx.add('star', 1000, 390, 16); }, 180); }
  else { Snd.play('good'); shout(x, y - 170, '접수!', '#128a80'); }
}
function close() { layer.innerHTML = ''; layer.className = ''; G.read = false; if (G.talk) clearInterval(G.talk.lip); G.talk = null; sync(); }
const card = (k, p, use) => `<div class="card"><div>${img('part_' + k)}</div><section><h3>${p.name}</h3><p>${p.look}${use ? '<br>' + p.use : ''}</p></section></div>`;
function book(c = G.cls) {
  G.hand = null; G.read = true; sync(); layer.className = '';
  layer.innerHTML = `<section class="board" ${G.book ? 'style="animation:none"' : ''} role="dialog" aria-label="부품 도감"><div class="sheet"><h2>부품 도감</h2><div class="tabs">${Object.keys(CLASSES).map(k => of(k).length ? `<button data-act="page" data-id="${k}" class="${k === c ? 'on' : ''}">${k}</button>` : `<span>${k}: 준비 중</span>`).join('')}<em>보는 동안 시간이 멈춰요</em></div><div class="cards ${of(c).length > 4 ? 'six' : ''}"><p>${CLASSES[c]}</p>${of(c).map(k => card(k, PARTS[k], true)).join('')}</div><div class="mid"><button class="btn go" data-act="later">도감 덮기</button></div></div></section>`; G.book = true;
}
function wrong(s, p, x) {
  const r = ITEMS[s.item].part, w = ITEMS[s.item].wrong; G.miss[r] = (G.miss[r] || 0) + 1; s.clean = false; const cost = Math.min(100, G.money); G.money -= cost; G.hand = null; G.read = true; sync(); layer.className = ''; Snd.play('wrong', { x }); Snd.duck(1, .4); quake(5, 220);
  layer.innerHTML = `<section class="board" style="width:820px" role="dialog" aria-label="맞지 않는 부품"><div class="sheet"><h2>어라, 맞지 않아요!</h2><div class="oops">${img(`item_${s.item}_broken`, 'a')}<i></i>${img('part_' + p, 'b')}</div><p class="why">${w[p] || w._}</p><p class="cost">${cost ? `부품값 ${cost}원이 나갔어요` : '다시 고르면 돼요'}</p><div class="mid"><button class="btn go" data-act="later">다시 고르기</button></div></div></section>`;
}

/* ── 첫 화면, 영업 준비, 정산, 가게 꾸미기 ── */
function title() {
  reset(); layer.className = 'title'; stage.className = 'intro home'; Snd.music('title'); const st = (n, t, c = '') => `<div>${img(n, c)}<span>${t}</span></div>`;
  layer.innerHTML = `${img('char_hero_wave', 'me')}${img('ui_logo', 'logo')}<div class="steps">${st('char_girl_worry', '손님의 말을 듣고 필요한 부품 맞히기', 'top')}${st('item_oil_pour', '기름을 붓고 녹이 풀리기를 기다리기')}${st('part_taper', '생김새를 보고 부품을 골라 끼우기')}${st('item_wheel_fixed', '시운전대에서 움직여 보고 수리비 받기')}</div><div class="days"><button class="btn go" data-act="levels">스토리 모드<small>네 종류가 뒤섞여 와요</small></button><button class="btn sub" data-act="pick">수업 모드<small>종류를 골라서 배우기</small></button></div>`;
}
function levels() {   // 스토리 모드: 난이도 고르기
  layer.className = ''; stage.className = 'intro home';
  layer.innerHTML = `<section class="board" role="dialog" aria-label="난이도"><div class="sheet"><h2>스토리 모드: 난이도를 골라요</h2><div class="lvs">${Object.entries(LEVELS).map(([k, v], i) => { const top = save.done[best('story', k)]; return `<button data-act="start" data-id="story" data-level="${k}" style="--c:${v.color[0]};--d:${v.color[1]}"><h3>${k}</h3><div>${img('ui_spanner').repeat(i + 1)}</div><ul>${v.text.map(t => `<li>${t}</li>`).join('')}</ul><small>${top ? `최고 ${won(top)}` : '아직 기록이 없어요'}</small></button>`; }).join('')}</div><div class="mid"><button class="btn" data-act="home">처음 화면</button></div></div></section>`;
}
function pick() {   // 수업 모드: 종류 고르기
  layer.className = ''; stage.className = 'intro home';
  layer.innerHTML = `<section class="board" role="dialog" aria-label="수업 모드"><div class="sheet"><h2>수업 모드: 어떤 기계요소를 배울까요?</h2><div class="kinds">${Object.entries(CLASSES).map(([c, d]) => { const D = COURSE[c]; return `<button data-act="start" data-id="${c}" ${D ? `style="--c:${D.color[0]};--d:${D.color[1]}"` : 'disabled'}><h3>${D ? '' : img('ui_lock')}${full(c)}</h3><p>${d}</p><div class="${of(c).length > 4 ? 'six' : ''}">${D ? of(c).map(k => `<figure>${img('part_' + k)}<figcaption>${tag(k)}</figcaption></figure>`).join('') : '<em>준비 중이에요</em>'}</div>${save.done[c] ? `<small>최고 ${won(save.done[c])}</small>` : ''}</button>`; }).join('')}</div><div class="mid"><button class="btn" data-act="home">처음 화면</button></div></div></section>`;
}
/* 지금 어떤 기계요소를 하는지 알려 주는 화면 전환 컷 */
const GEAR = (() => { let d = ''; const n = 12; for (let i = 0; i < n; i++) [[-.3, 78], [-.2, 98], [.2, 98], [.3, 78]].forEach(([o, r]) => { const a = (i + o) / n * 6.2832; d += `${d ? 'L' : 'M'}${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`; }); return `<svg viewBox="-100 -100 200 200"><path fill-rule="evenodd" d="${d}ZM34 0A34 34 0 1 0 -34 0A34 34 0 1 0 34 0Z"/></svg>`; })();
function scene() {
  const c = G.key, ps = G.story ? ORDER.map(k => G.D.sort.find(p => PARTS[p].cls === k) || of(k)[G.step % of(k).length]) : of(c), [a, b] = G.D.color, e = document.createElement('div'); e.id = 'scene'; e.style.cssText = `--c:${a};--d:${b}`; layer.innerHTML = ''; layer.className = ''; stage.className = 'intro'; sync(); live(0); $('#scene')?.remove();
  e.innerHTML = `<i class="dots"></i><i class="band"></i><div class="gear g1">${GEAR}</div><div class="gear g2">${GEAR}</div>${img(['char_hero_wave', 'char_hero_happy', 'char_hero_talk'][G.step % 3], 'me')}
    <div class="tx"><span>${G.story ? `스토리 모드 ${G.step + 1}/${G.run.length}` : '수업 모드'}</span>${G.story ? `<span style="background:${G.lv.color[1]}">${G.level}</span>` : ''}<h2>${G.story ? c + ' 영업' : full(c)}</h2><p>${G.story ? G.D.text : CLASSES[c]}</p></div><div class="ps ${ps.length < 3 ? 'few' : ps.length > 4 ? 'six' : ''}">${ps.map((k, i) => `<figure style="animation-delay:${.75 + i * .13}s">${img('part_' + k)}<figcaption>${G.story ? PARTS[k].cls : short(k)}</figcaption></figure>`).join('')}</div>
    ${G.story ? `<ol>${G.run.map((k, i) => `<li class="${i < G.step ? 'did' : i === G.step ? 'now' : ''}">${k.name}</li>`).join('')}</ol><small>화면을 누르면 바로 넘어가요</small>` : '<button class="btn go">시작하기</button>'}`;
  stage.insertBefore(e, $('#snd')); Snd.music(G.D.tune); Snd.duck(1.9, .25); Snd.play('whoosh'); Snd.play('combo', { wait: .4 }); ps.forEach((k, i) => Snd.play(i % 2 ? 'pick2' : 'pick1', { wait: .8 + i * .13 }));
  let gone = false; const me = G, go = () => { if (gone || !e.isConnected) return; gone = true; if (G !== me) return e.remove(); e.classList.add('out'); setTimeout(() => e.remove(), 520); Snd.play('whoosh', { rate: .85 }); if (G.D.sort) { G.stock = { list: shuffle(G.D.sort), i: 0 }; stock(); } else open(); };
  later(() => { e.onclick = go; }, 500); const auto = () => mix.hidden ? go() : later(auto, 800); if (G.story) later(auto, 4600);
}
function stock() {   // 새 부품을 분류에 맞는 서랍에 넣는다
  const s = G.stock, p = PARTS[s.list[s.i]]; layer.className = ''; stage.className = 'intro'; const done = !p;
  layer.innerHTML = `<section class="board stock" ${s.i || s.msg ? 'style="animation:none"' : ''} role="dialog" aria-label="영업 준비"><div class="sheet"><h2>${done ? '서랍 정리 끝!' : '영업 준비: 부품을 알맞은 서랍에 넣어요'}</h2>
    <div class="new">${done ? `<div class="all">${s.list.map(k => `<figure>${img('part_' + k)}<figcaption>${tag(k)}<small>${PARTS[k].cls}</small></figcaption></figure>`).join('')}</div>` : `<div class="pic">${img('part_' + s.list[s.i])}</div><section><h3>${p.name}</h3><p>${p.look}</p><p>${p.use}</p><p class="hint">${s.msg || `어느 서랍에 넣을까요? (${s.i + 1}/${s.list.length})`}</p></section>`}</div>
    ${done ? '' : `<div class="drawers">${Object.entries(CLASSES).map(([c, t]) => `<button data-act="sort" data-id="${c}" class="${s.bad === c ? 'bad' : ''}" ${G.open.includes(c) ? '' : 'disabled'}><b>${G.open.includes(c) ? '' : img('ui_lock')}${c}</b><span>${t}</span><i></i></button>`).join('')}</div>`}
    ${done ? '<div class="mid"><button class="btn go" data-act="open">문 열기</button></div>' : ''}</div></section>`;
}
function open() { stage.className = ''; layer.innerHTML = ''; layer.className = ''; sync(); live(0); later(() => { G.on = true; Snd.play('open'); }, 600); }
function begin() {
  const e = document.createElement('div'); e.id = 'shutter'; e.innerHTML = `<b>영업 시작!</b>`; stage.insertBefore(e, $('#load')); setTimeout(() => e.remove(), 1700); Snd.play('shutter');
  stage.className = ''; layer.innerHTML = ''; layer.className = ''; sync(); live(0); later(() => { G.on = true; Snd.play('open'); }, 950);
}
function stop() { G.on = false; G.hand = null; clearRun(); G.test = null; if (G.talk) clearInterval(G.talk.lip); G.talk = null; G.book = G.read = false; }
function over() {   // 스토리 모드면 다음 시간대로 넘어간다
  G.left += G.line.length + G.st.filter(Boolean).length; if (!G.run[G.step + 1]) return finish(); stop(); chapter(G.step + 1); scene();
}
function finish() {
  stop(); sync(); const what = G.story ? '스토리 모드' : full(G.key), bad = Object.entries(G.miss).sort((a, b) => b[1] - a[1]).map(([p]) => p); layer.className = '';
  save.wallet += G.money; const r = best(G.mode, G.level); save.done[r] = Math.max(save.done[r] || 0, G.money); keep(); Snd.play('end', { v: .5 }); Snd.duck(2.6, .15); Snd.music('title');
  const own = G.story ? ORDER.flatMap(of) : of(G.key), list = [...own, ...bad.filter(p => !own.includes(p))].slice(0, G.story ? 16 : 8);
  layer.innerHTML = `<section class="board" role="dialog" aria-label="정산"><div class="sheet"><h2>${what} 끝!${G.story ? `<small style="background:${G.lv.color[1]}">${G.level}</small>` : ''}</h2><div class="sum"><div class="pose">${img('char_hero_happy')}</div><div><div class="nums"><div>오늘 수입<strong>${won(G.money)}</strong></div><div>고친 물건<strong>${G.served}개</strong></div><div>명진단<strong>${G.sharp}번</strong></div></div>
    <p class="miss">${bad.length ? '노란 테두리 부품이 오늘 헷갈렸어요. 다시 볼까요?' : G.served ? '오늘은 헷갈린 부품이 하나도 없어요!' : '손님을 눌러 고장부터 들어 봐요'}${G.left ? `<br>고치지 못한 손님 ${G.left}명` : ''}</p><div class="minis ${list.length > 8 ? 'all' : list.length > 4 ? 'many' : ''}">${list.map(k => `<div class="${bad.includes(k) ? 'x' : ''}">${img('part_' + k)}<span>${list.length > 8 ? tag(k) : `${short(k)}<br><small>${PARTS[k].brief}</small>`}</span></div>`).join('')}</div></div></div><div class="mid"><button class="btn" data-act="${G.story ? 'levels' : 'start'}" data-id="${G.mode}">다시 하기</button><button class="btn go" data-act="shop">가게 꾸미기</button></div></div></section>`;
  Fx.add('bit', 420, 250, 70); Fx.add('bit', 860, 250, 70); later(() => Fx.add('bit', 640, 180, 60), 350);
}
function shop() {
  const n = ORDER[ORDER.indexOf(G.mode) + 1]; layer.className = '';
  layer.innerHTML = `<section class="board" style="width:900px" role="dialog" aria-label="가게 꾸미기"><div class="sheet"><h2>가게 꾸미기</h2><p class="purse">${img('ui_coin')}모은 돈 ${won(save.wallet)}</p><div class="goods">${Object.entries(GOODS).map(([k, g]) => `<div class="${save.up[k] ? 'got' : ''}"><div>${img(g.img)}</div><h3>${g.name}</h3><p>${g.text}</p><button class="btn ${save.up[k] ? '' : 'sub'}" data-act="buy" data-id="${k}" ${save.up[k] || save.wallet < g.cost ? 'disabled' : ''}>${save.up[k] ? '샀어요' : won(g.cost)}</button></div>`).join('')}</div>
    <div class="mid"><button class="btn" data-act="home">처음 화면</button>${G.story ? '<button class="btn go" data-act="pick">수업 모드로 복습하기</button>' : n ? `<button class="btn go" data-act="start" data-id="${n}">다음: ${full(n)}</button>` : '<button class="btn go" data-act="pick">다른 종류 고르기</button>'}</div></div></section>`;
}

/* ── 조작: 집을 것을 누르고 놓을 곳을 누른다. 끌어다 놓아도 된다 ── */
const acts = {
  start(m, b) { reset(m, b.dataset.level); scene(); }, levels() { Snd.play('click'); levels(); }, pick() { Snd.play('click'); pick(); }, open: begin, home() { Snd.play('click'); title(); }, shop() { Snd.play('click'); shop(); },
  buy(k) { const g = GOODS[k]; if (save.up[k] || save.wallet < g.cost) return; save.wallet -= g.cost; save.up[k] = 1; keep(); Snd.play('pay'); Snd.play('happy', { wait: .3 }); shop(); Fx.add('star', 640, 380, 26); },
  sort(c, b) {
    const s = G.stock, k = s.list[s.i]; if (!k || s.lock) return; if (PARTS[k].cls !== c) { s.bad = c; s.msg = `${short(k)}${eun(k)} ${PARTS[k].say}`; Snd.play('bad'); stock(); s.bad = ''; return; }
    s.lock = true; const e = layer.querySelector('.pic img'), a = e.getBoundingClientRect(), r = b.getBoundingClientRect(); Snd.play('drawer', { x: (r.x / innerWidth) * 1280 }); b.classList.add('open'); if (e.animate) e.animate([{}, { transform: `translate(${(r.x + r.width / 2 - a.x - a.width / 2) / scale}px,${(r.y - a.y - a.height / 2) / scale + 30}px) scale(.42)`, opacity: .9 }], { duration: 430, easing: 'cubic-bezier(.4,-.2,.7,1)', fill: 'forwards' });
    later(() => { const q = stage.getBoundingClientRect(), x = (r.x + r.width / 2 - q.x) / scale, y = (r.y - q.y) / scale + 30; Snd.play('sort', { x }); Fx.add('star', x, y, 10); Fx.add('ring', x, y); }, 420);
    later(() => { s.i++; s.msg = ''; s.lock = false; stock(); if (s.i >= s.list.length) { Snd.play('combo'); Fx.add('star', 640, 330, 24); } }, 820);
  },
  guest: i => talk(+i), diag: diagnose, look() { G.talk.look = !G.talk.look; G.talk.reply = ''; Snd.play('page'); drawTalk(); }, later() { Snd.play(G.book ? 'close' : 'click'); G.book = false; close(); }, book() { Snd.play('book'); book(); }, page(c) { Snd.play('page'); book(c); },
  drawer(c) { if (c === G.cls) return; G.cls = c; if (G.hand?.type === 'part') G.hand = null; Snd.play('drawer', { x: 280, rate: 1.1 }); shelf(true); sync(); },
  part(id) { const same = G.hand?.id === id; G.hand = same ? null : { type: 'part', id }; Snd.play(same ? 'put' : Math.random() < .5 ? 'pick1' : 'pick2', { x: 280 }); sync(); },
  oil() { const on = G.hand?.type === 'oil'; G.hand = on ? null : { type: 'oil' }; Snd.play(on ? 'put' : 'can', { x: 694 }); sync(); },
  stand(id) {
    const i = +id, s = G.st[i], h = G.hand, [x, y] = STANDS[i], b = stands[i]; if (!s) { if (h) Snd.play('put', { x }); G.hand = null; return sync(); }
    if (h?.type === 'oil') {
      if (s.state !== 'rusty') { G.hand = null; no('여기는 기름이 필요 없어요'); return sync(); } G.hand = null;
      s.state = 'soak'; G.msg = null; s.at = G.t + .5; const e = document.createElement('img'); e.src = 'img/item_oil_pour.webp'; e.className = 'pour'; e.style.cssText = `left:${x - 16}px;top:${y - 262}px`; stage.insertBefore(e, $('#fx')); $('#oil').style.visibility = 'hidden'; setTimeout(() => { e.remove(); $('#oil').style.visibility = ''; }, 1000);
      Snd.play('pour', { x, wait: .1 }); Snd.play('steam', { x, wait: .5 }); later(() => Fx.add('drop', x + 4, y - 142, 18), 180); later(() => { Fx.add('puff', x, y - 60, 16); shout(x, y - 170, '치익!', '#128a80'); }, 520);
    } else if (h?.type === 'part') {
      if (s.state === 'rusty' || s.state === 'soak') no('녹이 풀린 뒤에 끼울 수 있어요');
      else if (s.state === 'ready') { if (h.id !== ITEMS[s.item].part) return wrong(s, h.id, x); s.state = 'work'; hold[files.indexOf('run_' + s.item)].decode().catch(() => { }); G.msg = null; s.taps = 0; G.hand = null; Snd.play('sort', { x, v: .8 }); Fx.add('ring', x, y - 70, 1, { r: 80 }); }
    } else if (s.state === 'work') {
      if (s.taps >= 3) return; const p = ITEMS[s.item].part; s.taps++; b.classList.remove('shake'); sync(); void b.offsetWidth; b.classList.add('shake'); const t = b.querySelector('.tool'); t.classList.remove('hit'); void t.offsetWidth; t.classList.add('hit');
      Snd.play(HIT[p] + s.taps, { x, rate: .97 + Math.random() * .06 }); Fx.add('spark', x, y - 70, 16 + s.taps * 5); Fx.add('ring', x, y - 70, 1, { r: 52 + s.taps * 16 }); quake(2 + s.taps, 130); shout(x + (s.taps - 2) * 30, y - 170, ['톡!', '톡톡!', '철컥!'][s.taps - 1]);
      if (s.taps >= 3) later(() => { s.state = 'done'; Snd.play('fix', { x, v: 1.35 }); Fx.add('rays', x, y - 80); Fx.add('spark', x, y - 70, 26); Fx.add('star', x, y - 80, 16); quake(7, 220); sync(); b.classList.add('flash'); }, 190); return;
    } else if (s.state === 'done') { const on = h?.i === i; G.hand = on ? null : { type: 'done', i }; Snd.play(on ? 'put' : 'pick1', { x, rate: .85 }); }
    else no(s.state === 'rusty' ? '기름통을 먼저 집어요' : s.state === 'ready' ? '선반에서 부품을 먼저 집어요' : '녹이 풀릴 때까지 조금만 기다려요');
    sync();
  },
  test() {
    const h = G.hand; if (h?.type !== 'done') return no('다 고친 물건을 집어 와요'); if (G.test) return no('시운전이 끝나면 올려요');
    G.test = { ...G.st[h.i], end: G.t + 2.6 }; G.st[h.i] = null; G.hand = null; const [n] = FRAMES[G.test.item], c = Math.min(4, n), e = $('#run'); e.style.backgroundImage = `url(img/run_${G.test.item}.webp)`; e.style.backgroundSize = `${c * 100}% ${Math.ceil(n / c) * 100}%`; $('#shine').hidden = false; e.className = G.test.item === 'stool' ? 'thud' : '';
    Snd.play('put', { x: 1074, v: 1.2 }); G.sound = Snd.play('run_' + G.test.item, { x: 1074, wait: .1 }); Fx.add('dust', TEST[0], TEST[1] + 6, 14); quake(3, 140); sync();
  },
};
function paid() {
  const s = G.test, pay = G.lv.pay + s.bonus + (s.clean ? 200 : 0), [x, y] = TEST; G.money += pay; G.served++; G.test = null; clearRun(); Fx.add('ring', x, y - 90, 1, { r: 170 }); Fx.add('rays', x, y - 90, 1, { r: 190 }); Fx.add('coin', x, y - 70, 10); Fx.add('star', x, y - 100, 14); shout(x - 30, y - 22, '+' + won(pay), '#128a80'); Snd.play('pay', { x }); Snd.play('coins', { x, wait: .25, v: .8 }); Snd.play('happy', { wait: .15, x });
  const e = document.createElement('div'); e.className = 'thanks'; e.innerHTML = `<div>${img(`char_${s.face}_happy`)}</div><p>${THANKS[s.face]}</p>`; stage.insertBefore(e, $('#fx')); setTimeout(() => e.remove(), 2300); later(() => Fx.add('heart', 1172, 300, 7), 200); for (let i = 0; i < 3; i++) Snd.play('voice' + (1 + i * 2 % 5), { rate: VOICE[s.face] * 1.12, wait: .3 + i * .13, x });
}
/* ── 전체 화면: 지원하지 않는 기기(아이폰 사파리 등)에서는 단추를 숨긴다 ── */
const root = document.documentElement, askFull = root.requestFullscreen || root.webkitRequestFullscreen, isFull = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
$('#full').hidden = !askFull || !(document.fullscreenEnabled || document.webkitFullscreenEnabled);
async function screenFull() {
  Snd.play('click');
  try {
    if (isFull()) return await (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    await askFull.call(root); await screen.orientation?.lock?.('landscape').catch(() => { });   // 휴대전화는 가로로
  } catch { tip('이 기기에서는 전체 화면을 켤 수 없어요'); }
}
for (const e of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(e, () => { const on = isFull(); $('#full').classList.toggle('on', on); $('#full').setAttribute('aria-pressed', on); $('#full').setAttribute('aria-label', on ? '전체 화면 끄기' : '전체 화면'); fit(); setTimeout(fit, 300); });
/* ── 소리 크기: 열려 있는 동안 게임은 멈춘다 ── */
const mix = $('#mix'); let inMix = false;
function mixer(open) {
  if (open != null && open === mix.hidden) { mix.hidden = !open; $('#snd').setAttribute('aria-expanded', open); Snd.play('click'); }
  const v = Snd.vol; $('#snd').classList.toggle('off', Snd.muted); mix.classList.toggle('off', v.off); $('#mute').textContent = Snd.muted ? '소리 켜기' : '모두 끄기';
  mix.querySelectorAll('input').forEach(i => { const n = v[i.dataset.v]; i.value = n; i.style.setProperty('--n', n / 100); i.previousElementSibling.textContent = n || '끔'; });
}
mix.addEventListener('input', e => { Snd.set({ [e.target.dataset.v]: +e.target.value, off: false }); mixer(); });
mix.addEventListener('change', e => e.target.dataset.v === 'sfx' && Snd.play('sort'));   // 놓으면 바뀐 크기로 들려준다
$('#mute').addEventListener('click', () => { const v = Snd.vol; Snd.set(!Snd.muted ? { off: true } : v.music || v.sfx ? { off: false } : { off: false, music: 50, sfx: 60 }); mixer(); Snd.play('click'); });
$('#mixok').addEventListener('click', () => mixer(false));
$('#quit').addEventListener('click', () => { mixer(false); stop(); $('#scene')?.remove(); $('#shutter')?.remove(); title(); });
addEventListener('pointerdown', e => { inMix = mix.contains(e.target); }, true);
addEventListener('keydown', e => e.key === 'Escape' && !mix.hidden && mixer(false));
stage.addEventListener('click', e => {
  if (performance.now() - dropped < 80) return;
  if (e.clientX || e.clientY) move(e); const b = e.target.closest('[data-act]');
  if (!mix.hidden) { if (!mix.contains(e.target) && !inMix) mixer(false); inMix = false; return; }
  if (e.target.closest('#snd')) return mixer(true); if (e.target.closest('#full')) return screenFull();
  if (!b) { if (G.hand) { G.hand = null; Snd.play('put'); sync(); } return; }
  if (layer.innerHTML ? !layer.contains(b) : !G.on) return; acts[b.dataset.act](b.dataset.id, b);
});
/* 누른 채 끌어다 놓아도 된다 */
let drag = null, dropped = 0;
stage.addEventListener('pointerdown', e => { const b = e.target.closest('[data-act]'); drag = b && G.on && !layer.innerHTML && mix.hidden && !G.hand && (/^(part|oil)$/.test(b.dataset.act) || G.st[b.dataset.id]?.state === 'done' && b.dataset.act === 'stand') ? { b, x: e.clientX, y: e.clientY } : null; });
stage.addEventListener('pointermove', e => { if (!drag || drag.on || Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 14) return; drag.on = true; if (G.on && !layer.innerHTML) acts[drag.b.dataset.act](drag.b.dataset.id, drag.b); });
stage.addEventListener('pointerup', e => { const d = drag; drag = null; if (!d?.on) return; dropped = performance.now(); if (!G.on || layer.innerHTML || !G.hand) return; const t = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-act]'); if (t && t !== d.b && /^(stand|test)$/.test(t.dataset.act)) acts[t.dataset.act](t.dataset.id, t); else if (t !== d.b) { G.hand = null; Snd.play('put'); sync(); } });
stage.addEventListener('pointercancel', () => { drag = null; });
function move(e) { const r = stage.getBoundingClientRect(); held.style.transform = `translate(${(e.clientX - r.left) / scale}px,${(e.clientY - r.top) / scale}px) translate(-50%,-62%)`; }
stage.addEventListener('pointermove', move);

/* ── 시간 ── */
function tick(now) {
  const dt = Math.min(.1, Math.max(0, (now - last) / 1000)); last = now; Fx.step(dt);
  if (G.on && mix.hidden && !G.read) {   // 도감이나 틀린 까닭을 읽는 동안에는 시간이 멈춘다
    G.t += dt; let dirty = false; const D = G.D.guests;
    while (G.next < D.length && D[G.next].at <= G.t) { G.line.push({ ...D[G.next], id: G.next++, wait: G.wait }); dirty = true; Snd.play('bell', { x: 1000 }); }
    // 할 일이 없으면 다음 손님을 일찍 부른다
    if (!G.line.length && !G.test && G.st.every(s => !s) && G.next < D.length && D[G.next].at - G.t > 1.5) { const d = D[G.next].at - 1.5 - G.t; G.t += d; }
    if (G.wait) for (const g of [...G.line.slice(0, 2)]) if (G.talk?.g !== g && (g.wait -= dt) <= 0) {
      G.line.splice(G.line.indexOf(g), 1); G.left++; dirty = true; const e = document.getElementById('g' + g.id); if (e) { e.id = ''; e.classList.add('bye'); e.removeAttribute('data-act'); setTimeout(() => e.remove(), 700); } Snd.play('leave', { x: 1000 }); shout(1000, 330, '다음에 올게요', '#7a431f');
    }
    G.st.forEach((s, i) => {
      if (!s) return; const age = G.t - s.at;
      if (s.state === 'soak' && age >= G.soak) { s.state = 'ready'; s.at = G.t; dirty = true; Snd.play('ready', { x: STANDS[i][0] }); Fx.add('star', STANDS[i][0], STANDS[i][1] - 70, 9); }
      else if (s.state === 'ready' && age >= G.fresh) { s.state = 'rusty'; dirty = true; Snd.play('rust', { x: STANDS[i][0] }); tip('기름이 말라 다시 녹슬었어요'); }
    });
    if (G.test && G.t >= G.test.end) { paid(); dirty = true; }
    if (!G.end && G.next >= D.length && !G.line.length && !G.test && G.st.every(s => !s)) G.end = G.t + 2;
    const rest = G.D.len - G.t; if (rest < 25 && rest > 0 && !G.end) { if (!G.late) { G.late = true; $('.day').classList.add('late'); Snd.music(G.D.tune, 1.07); tip(G.run[G.step + 1] ? `곧 ${G.run[G.step + 1].name} 영업으로 넘어가요!` : '곧 문 닫을 시간이에요!'); } if (Math.ceil(rest) !== G.sec) { G.sec = Math.ceil(rest); Snd.play('tick', { v: rest < 10 ? 1 : .55, rate: G.sec % 2 ? 1 : .88 }); } }
    if (dirty) sync(); live(dt); if (Math.floor(G.t * 2) !== Math.floor((G.t - dt) * 2)) tip();
    // 손님 눈 깜빡임
    if (Math.random() < dt * .6) { const l = G.line[Math.random() * Math.min(2, G.line.length) | 0], g = l && !l.up && document.querySelector(`#g${l.id} img`); if (g) { g.src = `img/char_${l.face}_blink.webp`; setTimeout(() => { if (!l.up) g.src = `img/char_${l.face}_worry.webp`; }, 130); } }
    if ((G.t >= G.D.len && !G.test) || (G.end && G.t >= G.end)) over();
  }
  requestAnimationFrame(tick);
}

/* ── 그림을 모두 불러온 뒤 시작 ── */
const files = ['cover', 'shop', 'shelf3', 'outdoor', 'ui_logo', 'ui_awning', 'ui_wood_bg', 'ui_coin', 'ui_book', 'ui_lock', 'ui_hammer', 'ui_spanner', 'ui_pliers', 'item_oil_up', 'item_oil_pour', 'char_hero_wave', 'char_hero_talk', 'char_hero_happy',
  ...Object.keys(PARTS).map(p => 'part_' + p), ...Object.keys(ITEMS).flatMap(k => [`item_${k}_rusty`, `item_${k}_broken`, `item_${k}_fixed`, 'run_' + k, 'cut_' + k]), ...['boy', 'girl', 'granny', 'uncle'].flatMap(f => ['worry', 'talk', 'blink', 'happy', 'upset'].map(m => `char_${f}_${m}`))];
let n = 0; const hold = window.__img = files.map(f => { const i = new Image(); i.src = `img/${f}.webp`; return i; });
mixer(); title(); sync();
/* 표지: 맨 처음 한 번만 보이고, 누르면 첫 화면으로 넘어간다 */
{ const c = $('#cover'), go = e => { if ($('#load')) return; e.stopPropagation(); if (c.classList.contains('out')) return; c.classList.add('out'); title(); Snd.play('whoosh'); setTimeout(() => { c.remove(); removeEventListener('click', go, true); }, 600); }; addEventListener('click', go, true); }
Promise.all([document.fonts.load('20px Jua').catch(() => { }), ...hold.map((i, k) => (files[k].startsWith('run_') ? new Promise(ok => { i.complete ? ok() : i.onload = i.onerror = ok; }) : i.decode().catch(() => { })).then(() => { $('#load i').style.transform = `scaleX(${++n / files.length})`; }))]).then(() => { $('#load').style.opacity = 0; setTimeout(() => { $('#load').remove(); $('#cover')?.focus({ preventScroll: true }); }, 420); requestAnimationFrame(t => { last = t; tick(t); }); });
window.__game = () => G; window.__sync = sync;
}
