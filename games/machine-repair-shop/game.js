{
const $ = id => document.getElementById(id);
const stage = $('stage'), layer = $('layer'), held = $('held');
const svg = (inner, vb, cls = '') => `<svg class="${cls}" viewBox="${vb}" aria-hidden="true">${inner}</svg>`;
const won = n => n.toLocaleString('ko-KR');
const shuffle = a => a.map(v => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map(v => v[1]);
let G, scale = 1, last = 0;

/* ── 화면 맞춤 ── */
function fit() {
  scale = Math.min(innerWidth / 1000, innerHeight / 700);
  stage.style.transform = `translate(${(innerWidth - 1000 * scale) / 2}px,${(innerHeight - 700 * scale) / 2}px) scale(${scale})`;
}
addEventListener('resize', fit); fit();

function reset() {
  G = { on: false, t: 0, money: 0, next: 0, line: [], st: [null, null, null, null], hand: null, test: null, sharp: 0, served: 0, miss: {}, talk: null };
}

/* ── 그리기 ── */
$('bg').innerHTML = ART.shop();
function drawShelf() {
  const tabs = ['결합용', '축용', '제어용', '전동용'].map((n, i) => `<g transform="translate(${20 + i * 95} 72)"><path d="M0 34V12q0-10 10-10h72q10 0 10 10v22z" fill="${i ? '#d9cbb4' : '#ffd75a'}" ${S}/><text x="${i ? 36 : 46}" y="26" font-size="20" text-anchor="middle">${n}</text>${i ? `<g transform="translate(76 16)">${ART.lock}</g>` : ''}</g>`).join('');
  const cells = ['bolt', 'parallel', 'taper', 'split'].map((p, i) => {
    const x = 20 + (i % 2) * 188, y = 104 + (i > 1 ? 88 : 0), on = G.hand?.id === p;
    return `<g data-act="part" data-id="${p}" class="${on ? 'pick' : ''}"><rect x="${x}" y="${y}" width="188" height="88" fill="${on ? '#fff3a8' : '#ffb876'}" ${S}/><path d="M${x + 2} ${y + 74}h184v12h-184z" fill="#d9763d"/><g class="lift"><g transform="translate(${x + 94} ${y + 38}) scale(.98)">${ART[p]()}</g></g></g>`;
  }).join('');
  $('shelf').innerHTML = tabs + cells;
}
function drawHud() {
  const h = 9 + Math.min(10, G.t / DAY * 10), hh = Math.floor(h), mm = Math.floor((h - hh) * 6) * 10;
  $('hud').innerHTML = `
    <g transform="translate(410 68)"><rect width="286" height="88" rx="20" fill="#ff7461" ${S}/><rect x="9" y="9" width="268" height="70" rx="13" fill="#fff8e6" ${s2}/>
      <text x="143" y="42" font-size="29" text-anchor="middle" style="fill:#d2432f">철컥! 만물 수리점</text>
      <text x="22" y="68" font-size="18">1일차 ${hh}:${String(mm).padStart(2, '0')}</text>
      <rect x="126" y="54" width="138" height="15" rx="7.5" fill="#f0dfc0" ${s2}/><rect id="tbar" x="128" y="56" width="${Math.max(0, 134 * (1 - G.t / DAY))}" height="11" rx="5.5" fill="#22a699"/></g>
    <g transform="translate(712 68)"><rect width="274" height="88" rx="20" fill="#22a699" ${S}/><rect x="96" y="14" width="164" height="60" rx="10" fill="#3a2320" ${s2}/>
      <text x="248" y="56" font-size="34" text-anchor="end" style="fill:#ffd75a">${won(G.money)}원</text><g transform="translate(50 34)">${ART.nut(20, '#ffd75a')}</g><text x="50" y="76" font-size="18" text-anchor="middle" style="fill:#fff">오늘 수입</text></g>`;
}
function drawPeople() {
  $('people').innerHTML = G.line.slice(0, 2).map((g, i) => `<g data-act="guest" data-id="${i}"><g class="lift"><g transform="translate(${704 + i * 176} 238) scale(.86)">${ART.face(g.face, 'worry')}</g></g>
      <g transform="translate(${762 + i * 176} 190)"><path d="M-24-20h48q10 0 10 10v20q0 10-10 10H-8l-14 12 1-12h-3q-10 0-10-10v-20q0-10 10-10z" fill="#fff" ${S}/><path d="M0-12V3M0 11v.5" stroke="#d2432f" stroke-width="7" stroke-linecap="round"/></g></g>`).join('')
    + `<path d="M600 326h398v26h-398z" fill="#c9824a" ${S}/><path d="M612 333h374" stroke="#e8aa6e" stroke-width="5"/>` + (G.line.length || !G.on ? '' : `<text x="799" y="262" font-size="21" text-anchor="middle">다음 손님을 기다리는 중</text>`);
}
const stateText = s => ({ rusty: '기름이 필요해요', soak: '녹이 풀리는 중', ready: '부품을 끼워요', work: `${PARTS[ITEMS[s.item].part].work}: 톡톡!`, done: '시운전대로!' })[s.state];
function drawBench() {
  let o = G.st.map((s, i) => {
    const [x, y] = STANDS[i]; if (!s) return `<g data-act="stand" data-id="${i}"><ellipse cx="${x}" cy="${y}" rx="78" ry="26" fill="transparent"/></g>`;
    const lifted = G.hand?.type === 'done' && G.hand.i === i, hot = (s.state === 'rusty' && G.hand?.type === 'oil') || (s.state === 'ready' && G.hand?.type === 'part');
    const col = { rusty: '#ffb08f', soak: '#a9ecf0', ready: '#b9ec8f', work: '#ffe58a', done: '#ffd75a' }[s.state];
    return `<g data-act="stand" data-id="${i}" opacity="${lifted ? .25 : 1}"><rect x="${x - 104}" y="${y - 122}" width="208" height="164" fill="transparent"/>
      ${hot ? `<ellipse cx="${x}" cy="${y}" rx="80" ry="23" fill="none" stroke="#fff3a8" stroke-width="8"/>` : ''}
      <g class="${s.state === 'done' ? 'pick' : ''}"><g class="lift"><g transform="translate(${x} ${y - 54}) scale(.93)"><g class="${s.anim || ''}">${ART[s.item]({ fixed: s.state === 'work' || s.state === 'done' })}${s.state === 'rusty' || s.state === 'soak' ? ART.rust(s.item) : ''}</g></g></g></g>
      <g transform="translate(${x} ${y + 28})"><rect x="-76" y="-14" width="152" height="29" rx="14.5" fill="${col}" ${s2}/><rect data-bar="${i}" x="-73" y="-11" width="0" height="23" rx="11.5" fill="#fff" opacity=".65"/><text y="7" font-size="18.5" text-anchor="middle">${stateText(s)}</text></g>
      <g transform="translate(${x + 22} ${y - 107})"><rect x="-16" y="-15" width="${PARTS[ITEMS[s.item].part].name.startsWith('나사') ? 60 : 96}" height="30" rx="8" fill="#fff8e6" ${s2}/><text x="-6" y="7" font-size="19">${PARTS[ITEMS[s.item].part].name.replace('(볼트와 너트)', '')}</text></g></g>`;
  }).join('');
  const oilUp = G.hand?.type === 'oil';
  o += `<g data-act="oil" opacity="${oilUp ? .3 : 1}"><g class="lift"><g transform="translate(560 474) scale(1.02)">${ART.oil()}</g></g></g>`;
  const t = G.test;
  o += `<g data-act="test">${G.hand?.type === 'done' ? `<ellipse cx="868" cy="560" rx="112" ry="37" fill="none" stroke="#fff3a8" stroke-width="9"/>` : ''}<rect x="756" y="440" width="230" height="160" fill="transparent"/>
    ${t ? `<g transform="translate(868 506)">${ART[t.item]({ fixed: true, run: true })}</g>` : `<text x="868" y="565" font-size="26" text-anchor="middle">시운전대</text>`}</g>
    <g transform="translate(868 418)"><path d="M-104-22h208v40h-208z" fill="#fff3a8" ${s2} transform="rotate(-1.5)"/><text y="5" font-size="18.5" text-anchor="middle">고친 물건을 움직여 봐요</text></g>
    <g data-act="book"><g class="lift"><g transform="translate(108 660)"><path d="M-88-28h176v58h-176z" fill="#22a699" ${S}/><path d="M-88 18h176v12h-176z" fill="#fff8e6" ${s2}/><text x="0" y="8" font-size="27" text-anchor="middle" style="fill:#fff">부품 도감</text></g></g></g>
    <g transform="translate(858 660)"><path d="M-116-26h232v52h-232z" fill="#a9ecf0" ${s2} transform="rotate(1)"/><text y="7" font-size="20" text-anchor="middle">한 번에 맞히면 팁 200원</text></g>`;
  $('bench').innerHTML = o;
}
function drawHand() {
  const h = G.hand; held.style.display = h ? 'block' : 'none'; if (!h) return;
  held.innerHTML = h.type === 'oil' ? `<g transform="scale(.8) rotate(-18)">${ART.oil()}</g>` : h.type === 'part' ? ART[h.id]() : `<g transform="scale(.8)">${ART[G.st[h.i].item]({ fixed: true })}</g>`;
}
function draw() { drawShelf(); drawHud(); drawPeople(); drawBench(); drawHand(); tip(); }
function tip(msg) {
  if (msg) G.msg = [msg, performance.now() + 3200];
  const auto = () => G.hand?.type === 'oil' ? '녹슨 물건에 기름을 부어요' : G.hand?.type === 'part' ? '부품을 끼울 물건을 눌러요' : G.hand?.type === 'done' ? '시운전대를 눌러요'
    : G.st.some(s => s?.state === 'done') ? TIPS[3] : G.st.some(s => s?.state === 'ready') ? TIPS[2] : G.st.some(s => s?.state === 'rusty') ? TIPS[1] : TIPS[0];
  $('tip').textContent = G.msg && performance.now() < G.msg[1] ? G.msg[0] : auto();
}
function pop(x, y, txt, col = '#d2432f') {
  const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  g.innerHTML = `<text class="rise" x="${x}" y="${y}" font-size="32" text-anchor="middle" style="fill:${col};paint-order:stroke;stroke:#fff;stroke-width:7px">${txt}</text>`;
  $('fx').append(g); setTimeout(() => g.remove(), 1500);
}

/* ── 창 ── */
const roof = () => { let r = ''; for (let i = 0; i < 15; i++) r += `<path d="M${20 + i * 52} 24h52l${(i - 6.5) * 1.2} 66h-54z" fill="${i % 2 ? '#ff7461' : '#ffb3a4'}" ${s2}/>`; return svg(`<path d="M20 22h780l16 72H4z" fill="#ff7461" ${S}/>${r}<path d="M20 22h780l16 72H4z" fill="none" ${S}/><rect x="292" y="4" width="236" height="50" rx="14" fill="#ffd75a" ${S}/><text x="410" y="38" font-size="27" text-anchor="middle">고장 진단</text>`, '0 0 820 110', 'roof'); };
const portrait = (k, m) => svg(`<g transform="translate(0 4)">${ART.face(k, m)}</g>`, '-66 -76 132 143');
function talk(i) {
  const g = G.line[i]; if (!g) return; G.hand = null;
  G.talk ||= {}; if (G.talk.g !== g) G.talk = { g, at: G.t, out: g.out || [], opts: g.opts || shuffle(Object.keys(PARTS)), first: !g.seen, look: false, reply: '' };
  g.seen = true; g.opts = G.talk.opts; g.out = G.talk.out; drawTalk(); draw();
}
function drawTalk() {
  const k = G.talk, it = ITEMS[k.g.item]; layer.className = '';
  const said = k.look
    ? `<div class="say" style="padding:6px 14px">${svg(ART.look[k.g.item], '-130 -68 260 136').replace('<svg', '<svg style="height:92px"')}<span style="font-size:21px;text-align:center">${it.look}</span></div>`
    : `<div class="say">${k.g.say}</div>`;
  layer.innerHTML = `<div class="garage" role="dialog" aria-label="고장 진단">${roof()}<div class="room">
    <div class="row">${said}<div class="pic">${portrait(k.g.face, k.reply ? 'worry' : 'talk')}</div></div>
    <div class="row"><div class="pic me">${portrait('hero', 'talk')}</div><div class="say me">${k.reply || '이 고장에 필요한 부품은…'}
      <div class="opts">${k.opts.map(p => `<button data-act="diag" data-id="${p}" ${k.out.includes(p) ? 'disabled' : ''}>${PARTS[p].name}</button>`).join('')}</div></div></div>
    <div class="quick ${k.first && !k.out.length && !k.look ? '' : 'off'}"><i id="qbar"></i></div>
    <div class="foot"><span>${k.first && !k.out.length && !k.look ? '막대가 줄기 전에 맞히면 명진단! 보너스 300원' : '손님의 말과 구멍 모양에서 단서를 찾아봐요'}</span><button class="sub" data-act="look">${k.look ? '다시 듣기' : '살펴보기'}</button><button data-act="later">나중에</button></div></div></div>`;
}
function diagnose(p) {
  const k = G.talk, it = ITEMS[k.g.item];
  if (p !== it.part) { k.out.push(p); G.miss[it.part] = (G.miss[it.part] || 0) + 1; k.g.hurt = true; k.reply = `<span><b>${PARTS[p].name}</b>${p === 'bolt' ? '는' : '은'} ${PARTS[p].say} 이 고장과는 안 맞네요.</span>`; return drawTalk(); }
  const free = G.st.indexOf(null); if (free < 0) { close(); return tip('작업대가 꽉 찼어요'); }
  const sharp = k.first && !k.out.length && !k.look && G.t - k.at < 8;
  if (sharp) G.sharp++;
  G.st[free] = { item: k.g.item, face: k.g.face, state: 'rusty', at: G.t, bonus: sharp ? 300 : 0, clean: !k.g.hurt, taps: 0 };
  G.line.splice(G.line.indexOf(k.g), 1); close(); pop(STANDS[free][0], STANDS[free][1] - 110, sharp ? '명진단!' : '접수!', '#1c7f77');
}
function close() { layer.innerHTML = ''; G.talk = null; G.book = false; draw(); }
function book() {
  G.book = true; layer.className = '';
  layer.innerHTML = `<div class="board" role="dialog" aria-label="부품 도감"><h2>부품 도감</h2><div class="tabs"><span class="on">결합용</span><span>축용: 2일차</span><span>제어용: 2일차</span><span>전동용: 4일차</span></div>
    <div class="cards">${Object.entries(PARTS).map(([k, p]) => `<div class="card">${svg(ART[k](), '-78 -46 156 92')}<div><h3>${p.name}</h3><p>${p.look}<br>${p.use}</p></div></div>`).join('')}</div>
    <div class="center"><button class="go" data-act="later">도감 덮기</button></div></div>`;
}
function wrong(s, p) {
  G.miss[ITEMS[s.item].part] = (G.miss[ITEMS[s.item].part] || 0) + 1; s.clean = false; G.money = Math.max(0, G.money - 100); G.hand = null; layer.className = '';
  layer.innerHTML = `<div class="board" style="width:700px" role="dialog" aria-label="맞지 않는 부품"><h2>어라, 맞지 않아요!</h2><div class="row" style="justify-content:center;gap:30px">
    ${svg(`<g class="wob">${ART[s.item]({ fixed: false })}</g>`, '-125 -75 250 150').replace('<svg', '<svg width="250" height="150"')}${svg(ART[p](), '-80 -50 160 100').replace('<svg', '<svg width="190" height="120"')}</div>
    <p class="note" style="line-height:1.4;font-size:25px">${ITEMS[s.item].wrong[p]}</p><p class="note">부품값 100원이 나갔어요.</p><div class="center"><button class="go" data-act="later">다시 고르기</button></div></div>`; draw();
}
function title() {
  layer.className = 'clear';
  const step = (pic, vb, t) => `<div>${svg(pic, vb)}<span>${t}</span></div>`;
  layer.innerHTML = `<div class="title"><svg class="me" viewBox="-86 -84 172 202" aria-hidden="true">${ART.face('hero', 'happy')}</svg>
    <svg class="sign" viewBox="0 0 600 150" role="img" aria-label="철컥! 만물 수리점"><rect x="5" y="12" width="590" height="126" rx="40" fill="#ff7461" ${S}/><rect x="20" y="26" width="560" height="98" rx="30" fill="#fff8e6" ${S}/>
      <g transform="translate(72 74)">${ART.nut(30)}</g><g transform="translate(528 74)">${ART.nut(30)}</g><text x="300" y="94" font-size="56" text-anchor="middle" style="fill:#d2432f">철컥! 만물 수리점</text></svg>
    <div class="steps">${step(ART.face('girl', 'worry'), '-90 -80 180 140', '손님의 말을 듣고 필요한 부품을 알아맞혀요.')}${step(ART.oil(), '-110 -90 220 175', '기름을 붓고 녹이 풀리기를 기다려요. 그동안 다른 손님을 받아요.')}${step(ART.taper(), '-80 -56 160 112', '선반에서 생김새를 보고 부품을 골라 끼워요.')}${step(ART.wheel({ fixed: true }), '-90 -66 180 132', '시운전대에 올려 잘 움직이면 수리비를 받아요.')}</div>
    <button class="go" data-act="start">1일차 문 열기</button></div>`;
}
function finish() {
  G.on = false; G.hand = null; const bad = Object.entries(G.miss).sort((a, b) => b[1] - a[1]).map(([p]) => PARTS[p].name); layer.className = '';
  layer.innerHTML = `<div class="board" role="dialog" aria-label="1일차 정산"><h2>1일차 정산</h2><div class="sums"><div>오늘 수입<strong>${won(G.money)}원</strong></div><div>고친 물건<strong>${G.served}개</strong></div><div>명진단<strong>${G.sharp}번</strong></div></div>
    <p class="note">${bad.length ? `오늘 헷갈린 부품: ${bad.join(', ')}` : '오늘은 헷갈린 부품이 하나도 없어요!'}</p>
    <div class="cards" style="border-radius:18px;margin-top:10px">${Object.entries(PARTS).map(([k, p]) => `<div class="card">${svg(ART[k](), '-78 -46 156 92')}<div><h3>${p.name}</h3><p>${p.look}</p></div></div>`).join('')}</div>
    <div class="center"><button class="go" data-act="again">다시 문 열기</button></div></div>`; draw();
}

/* ── 조작: 집을 것을 누르고, 놓을 곳을 누른다 ── */
const acts = {
  start() { reset(); G.on = true; layer.innerHTML = ''; draw(); }, again() { acts.start(); },
  guest: id => talk(+id), diag: diagnose, look() { G.talk.look = !G.talk.look; drawTalk(); }, later: close, book,
  part(id) { G.hand = G.hand?.id === id ? null : { type: 'part', id }; draw(); },
  oil() { G.hand = G.hand?.type === 'oil' ? null : { type: 'oil' }; draw(); },
  stand(id) {
    const i = +id, s = G.st[i], h = G.hand, [x, y] = STANDS[i]; if (!s) { G.hand = null; return draw(); }
    if (h?.type === 'oil') { if (s.state !== 'rusty') tip('여기는 기름이 필요 없어요'); else { s.state = 'soak'; s.at = G.t; pop(x, y - 100, '치익!', '#1c7f77'); } G.hand = null; }
    else if (h?.type === 'part') {
      if (s.state === 'rusty' || s.state === 'soak') tip('녹이 풀린 뒤에 끼울 수 있어요');
      else if (s.state === 'ready') { if (h.id !== ITEMS[s.item].part) return wrong(s, h.id); s.state = 'work'; s.taps = 0; G.hand = null; }
    }
    else if (s.state === 'work') { s.taps++; s.anim = 'tapped'; pop(x, y - 90, ['톡!', '톡톡!', '철컥!'][s.taps - 1]); if (s.taps >= 3) s.state = 'done'; }
    else if (s.state === 'done') G.hand = h?.i === i ? null : { type: 'done', i };
    else tip(s.state === 'rusty' ? '기름통을 먼저 집어요' : s.state === 'ready' ? '선반에서 부품을 집어요' : '조금만 기다려요');
    draw(); s.anim = '';
  },
  test() {
    const h = G.hand; if (h?.type !== 'done') { return tip('다 고친 물건을 집어 와요'); } if (G.test) return tip('시운전이 끝나면 올려요');
    G.test = { ...G.st[h.i], end: G.t + 2.4 }; G.st[h.i] = null; G.hand = null; draw();
  },
};
stage.addEventListener('pointerdown', e => {
  move(e); const el = e.target.closest('[data-act]');
  if (!el) { if (G.hand && !layer.innerHTML) { G.hand = null; draw(); } return; }
  if (el.tagName === 'BUTTON' || (!G.on)) return; if (layer.innerHTML) return; acts[el.dataset.act](el.dataset.id);
});
stage.addEventListener('click', e => { const b = e.target.closest('button[data-act]'); if (b) acts[b.dataset.act](b.dataset.id); });
function move(e) { const r = stage.getBoundingClientRect(); held.style.transform = `translate(${(e.clientX - r.left) / scale - 60}px,${(e.clientY - r.top) / scale - 100}px)`; }
stage.addEventListener('pointermove', move);

/* ── 시간 ── */
function tick(now) {
  const dt = Math.min(.1, (now - last) / 1000); last = now;
  if (G.on) {
    G.t += dt; let dirty = false;
    while (G.next < GUESTS.length && GUESTS[G.next].at <= G.t) { G.line.push({ ...GUESTS[G.next++] }); dirty = true; }
    G.st.forEach((s, i) => {
      if (!s) return; const age = G.t - s.at;
      if (s.state === 'soak' && age >= SOAK) { s.state = 'ready'; s.at = G.t; dirty = true; }
      else if (s.state === 'ready' && age >= FRESH) { s.state = 'rusty'; dirty = true; tip('기름이 말라 다시 녹슬었어요'); }
      const b = document.querySelector(`[data-bar="${i}"]`); if (b) b.setAttribute('width', s.state === 'soak' ? 146 * Math.min(1, age / SOAK) : s.state === 'ready' ? 146 * Math.max(0, 1 - age / FRESH) : 0);
    });
    if (G.test && G.t >= G.test.end) { const pay = 1000 + G.test.bonus + (G.test.clean ? 200 : 0); G.money += pay; G.served++; G.test = null; pop(868, 470, `+${won(pay)}원`, '#1c7f77'); dirty = true; }
    const q = $('qbar'); if (q && G.talk) q.style.transform = `scaleX(${Math.max(0, 1 - (G.t - G.talk.at) / 8)})`;
    if (dirty) { drawPeople(); drawBench(); }
    if (Math.floor(G.t * 2) !== Math.floor((G.t - dt) * 2)) { drawHud(); tip(); }
    if (G.t >= DAY || (G.served >= GUESTS.length)) finish();
  }
  requestAnimationFrame(tick);
}
reset(); draw(); title(); requestAnimationFrame(t => { last = t; tick(t); });
window.__game = () => G;
}
