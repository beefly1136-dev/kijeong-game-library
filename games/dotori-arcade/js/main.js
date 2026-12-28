// 도토리 오락실 진행: 타이틀 → 캐릭터 선택 → 룰렛 → 게임 소개 → 게임 → 판 결과 → 시상식
(function () {
  const S = { n: DA.store.get('nPlayers', 2), area: DA.store.get('area', '섞기'), rounds: DA.store.get('rounds', 3), scope: DA.store.get('scope', 'all') };
  let match = null;
  const HALLCOLOR = { 기술: '#3d86d6', 가정: '#f07a3e', 흥미: '#8a5bd6' };
  const HALLCOLOR2 = { 기술: '#6fb0f0', 가정: '#ffa36b', 흥미: '#b18cf0' };
  const AREANAME = { 기술: '기술', 가정: '가정', 섞기: '기술+가정' };
  const BOOKNAME = { '①권': '①권 Ⅲ·Ⅳ단원', '②권': '②권 전체', all: '모든 교재' };
  // 끈 오락기만 저장해서, 새로 추가된 오락기는 처음부터 켜져 있게 한다
  const enabled = () => { const off = DA.store.get('disabledGames', []); return DA.GAMES.map((g) => g.id).filter((id) => !off.includes(id)); };
  const playable = () => DA.GAMES.filter((g) => enabled().includes(g.id) && g.eligible(S.area));
  const saveS = () => { DA.store.set('nPlayers', S.n); DA.store.set('area', S.area); DA.store.set('rounds', S.rounds); DA.store.set('scope', S.scope); };
  const gear = (id = 'gear') => `<div class="topbtns"><button class="gear" id="fsbtn" title="전체화면 (F)">⛶<span>전체화면</span></button><button class="gear" id="${id}" title="설정">⚙<span>설정</span></button>${DA.volSlot()}</div>`;
  const bindTop = () => { const f = DA.$('#fsbtn'); if (f) f.onclick = (e) => { e.stopPropagation(); DA.fullscreen(); }; };
  S.mode = 'random'; S.fixed = null;
  const R = () => (S.mode === 'pick' ? 1 : S.rounds);
  const big = (t) => [...t].map((ch, i) => `<span style="animation-delay:${i * 0.08}s">${ch}</span>`).join('');

  DA.goHome = () => title();

  // ---------- 타이틀 ----------
  function title() {
    DA.stopGame(); DA.onEnter = null; DA.onEsc = null;
    DA.$('#overlay').classList.add('hidden');
    DA.$('#screen').onclick = null;
    DA.bgm('title');
    DA.setBg('lobby');
    const books = DA.books();
    if (S.scope !== 'all' && !books.includes(S.scope)) S.scope = 'all';
    DA.scope = S.scope;
    DA.show(`<div class="title" id="title">
      ${gear()}
      <div class="tlogo">
        <span class="tacorn">${DA.sp('acorn', 130)}</span>
        <div class="tword"><div class="w1">${big('도토리')}</div><div class="w2">${big('오락실')}</div></div>
        <span class="tacorn r">${DA.sp('acorn', 100)}</span>
      </div>
      <div class="tsub">기술·가정 복습 퀴즈 대전!</div>
      <div class="tchars">${DA.CHARS.map((c, i) => `<div class="tc" style="animation-delay:${i * 0.12}s">${DA.avatar(c, 'idle', 84)}</div>`).join('')}</div>
      <div class="tmodes">
        ${[[1, '혼자 연습', '방향키로 조작'], [2, '2인 대전', '룰렛으로 랜덤 대결'], [3, '3인 대전', '룰렛으로 랜덤 대결'], [4, '골라 하기', '수업용 · 오락기 선택']].map(([n, t, s]) =>
          `<button class="mode ${n === 4 ? 'pickm' : S.n === n ? 'cur' : ''}" data-mode="${n}"><span class="mk">${n === 4 ? '🎯' : n}</span><b>${t}</b><small>${s}</small></button>`).join('')}
      </div>
      <div class="insert"><b>← →</b> 로 고르고 <b>↑</b>·<b>Enter</b> 로 시작 (숫자 키 1~4도 가능) · <b>F</b> 전체화면 · <b>M</b> 소리</div>
      <div class="tstat">${DA.sp('coin', 26)} ${AREANAME[S.area]} 문제 · ${BOOKNAME[S.scope] || S.scope} · ${S.rounds}판 · 오락기 ${playable().length}대</div>
    </div>`);
    document.querySelectorAll('[data-mode]').forEach((b) => (b.onclick = () => { const m = Number(b.dataset.mode); if (m === 4) gamePicker(); else startMode(m); }));
    DA.$('#gear').onclick = () => openSettings(title);
    bindTop();
    DA.onTitle = true;
    // 방향키로 모드 고르기: ← → 이동, ↑ 또는 Enter로 시작
    let cur = S.n || 2;
    const mark = () => document.querySelectorAll('[data-mode]').forEach((b) => b.classList.toggle('cur', Number(b.dataset.mode) === cur));
    const go = () => { if (cur === 4) gamePicker(); else startMode(cur); };
    mark();
    DA.onRaw = (code) => {
      const m = { Digit1: 1, Digit2: 2, Digit3: 3, Digit4: 4, Numpad1: 1, Numpad2: 2, Numpad3: 3, Numpad4: 4 }[code];
      if (m === 4) { gamePicker(); return true; }
      if (m) { startMode(m); return true; }
      if (code === 'ArrowLeft' || code === 'ArrowRight' || code === 'ArrowDown') { cur = ((cur - 1 + (code === 'ArrowLeft' ? 3 : 1)) % 4) + 1; DA.sfx('move'); mark(); return true; }
      if (code === 'ArrowUp') { go(); return true; }
      return false;
    };
    DA.onEnter = go;
  }
  function startMode(n) {
    if (!playable().length) { DA.toast('할 수 있는 오락기가 없어요. ⚙ 설정에서 오락기나 문제 영역을 바꿔 주세요.', 3500); openSettings(title); return; }
    S.n = n; S.mode = 'random'; S.fixed = null; saveS();
    DA.onRaw = null; DA.onEnter = null;
    DA.sfx('start'); DA.fx.flash('#fff', 250);
    select();
  }

  // ---------- 설정 (⚙ 버튼) ----------
  function openSettings(back) {
    const ov = DA.$('#overlay');
    const prevRaw = DA.onRaw, prevEnter = DA.onEnter;
    DA.onRaw = null; DA.onEnter = null;
    const close = () => { ov.classList.add('hidden'); DA.onEsc = null; DA.sfx('pick'); back(); if (!DA.onRaw) DA.onRaw = prevRaw; if (!DA.onEnter) DA.onEnter = prevEnter; };
    DA.onEsc = close;
    function draw() {
      const btns = (key, list) => list.map(([val, label]) =>
        `<button class="btn small ${S[key] === val ? 'on' : ''}" data-k="${key}" data-v="${val}">${label}</button>`).join('');
      const en = enabled();
      const books = DA.books();
      if (S.scope !== 'all' && !books.includes(S.scope)) S.scope = 'all';
      DA.scope = S.scope; saveS();
      const all = ['객관식', '용어', 'OX', '순서', '분류'];
      const tech = DA.count('기술', all), home = DA.count('가정', all);
      const tog = (id, on, label) => `<button class="btn small ${on ? 'on' : ''}" id="${id}">${label} ${on ? 'ON' : 'OFF'}</button>`;
      ov.innerHTML = `<div class="panel settings">
        <div class="shead"><h2>⚙ 오락실 설정</h2><button class="btn small" id="sclose">닫기 ✕</button></div>
        <div class="row"><span class="label">문제 영역</span>${btns('area', [['기술', '기술'], ['가정', '가정'], ['섞기', '기술+가정 섞기']])}</div>
        ${books.length > 1 ? `<div class="row"><span class="label">문제 범위</span>${btns('scope', [...books.map((b) => [b, BOOKNAME[b] || b]), ['all', '모두']])}</div>` : ''}
        <div class="row"><span class="label">판 수</span>${btns('rounds', [[3, '3판'], [5, '5판'], [7, '7판']])}
          <span class="note">대전에서 마지막 판은 꼴찌가 룰렛을 멈추는 역전 판 (코인 2배)</span></div>
        <div class="row games-toggle"><span class="label">오락기</span><div class="gwrap">${DA.GAMES.map((g) => {
          const ok = g.eligible(S.area);
          return `<button class="btn small ${en.includes(g.id) ? 'on' : ''} ${ok ? '' : 'na'}" data-g="${g.id}" title="${ok ? '' : '이 영역에서는 문제가 부족해요'}">${g.icon} ${g.name}</button>`;
        }).join('')}</div></div>
        <div class="row"><span class="label">문제</span><span class="note big">${DA.esc(DA.bankName)} · 기술 ${tech}개, 가정 ${home}개</span>
          <label class="btn small">CSV 불러오기<input type="file" accept=".csv,text/csv" id="csv" hidden></label>
          <button class="btn small" id="reset">기본 문제로</button></div>
        <div class="row"><span class="label">소리·화면</span>${tog('snd', DA.settings.sound, '효과음')} ${tog('mus', DA.settings.music, '음악')} ${tog('lowfx', !DA.settings.lowfx, '화면 효과')}
          <span class="note">게임 중 Esc = 잠깐 멈춤</span></div>
      </div>`;
      ov.querySelectorAll('[data-k]').forEach((b) => (b.onclick = () => {
        const v = b.dataset.v; S[b.dataset.k] = isNaN(v) ? v : Number(v); DA.sfx('pick'); draw();
      }));
      ov.querySelectorAll('[data-g]').forEach((b) => (b.onclick = () => {
        let off = DA.store.get('disabledGames', []); const id = b.dataset.g;
        off = off.includes(id) ? off.filter((x) => x !== id) : off.concat(id);
        DA.store.set('disabledGames', off); DA.sfx('pick'); draw();
      }));
      DA.$('#sclose').onclick = close;
      DA.$('#snd').onclick = () => { DA.settings.sound = !DA.settings.sound; DA.soundChanged(); draw(); };
      DA.$('#mus').onclick = () => { DA.settings.music = !DA.settings.music; DA.soundChanged(true); draw(); };
      DA.$('#lowfx').onclick = () => { DA.settings.lowfx = !DA.settings.lowfx; DA.store.set('lowfx', DA.settings.lowfx); draw(); };
      DA.$('#reset').onclick = () => { DA.store.del('customCSV'); DA.loadBank(); DA.toast('기본 문제로 되돌렸어요.'); draw(); };
      DA.$('#csv').onchange = (e) => {
        const f = e.target.files[0]; if (!f) return;
        const r = new FileReader();
        r.onload = () => {
          try {
            const res = DA.buildBank(r.result);
            if (!res.bank.length) throw new Error('쓸 수 있는 문제가 없습니다.');
            DA.store.set('customCSV', { name: f.name, text: r.result }); DA.loadBank();
            DA.toast(`${res.bank.length}문제를 불러왔어요.` + (res.bad.length ? ` 양식이 맞지 않는 ${res.bad.length}줄은 뺐어요 (${res.bad.slice(0, 5).join(', ')}번째 줄…)` : ''), 4000);
          } catch (err) { DA.toast('불러오지 못했어요: ' + err.message, 4000); }
          draw();
        };
        r.readAsText(f, 'utf-8');
      };
    }
    draw();
    // 음량 버튼이나 M 키로 바꿔도 여기 ON/OFF 글자가 맞게
    DA.onSoundChange = () => { if (!ov.classList.contains('hidden') && ov.querySelector('.settings')) draw(); };
    ov.classList.remove('hidden');
    DA.sfx('pop');
  }

  // ---------- 골라 하기 (수업 모드) ----------
  let keepChars = null;
  function gamePicker() {
    DA.stopGame(); DA.onEnter = null;
    DA.$('#screen').onclick = null;
    DA.setBg('lobby'); DA.bgm('title');
    S.mode = 'pick';
    const list = DA.GAMES;
    let cur = Math.max(0, list.findIndex((g) => g.id === (S.fixed && S.fixed.id)));
    const HALLS = [['기술', '기술관'], ['가정', '가정관'], ['흥미', '흥미관']];
    const ok = (g) => g.eligible(S.area);
    const bestText = (g) => { const v = S.n === 1 && DA.store.get('best', {})[g.id]; return v ? ` · 내 최고 ${v}점` : ''; };
    function draw() {
      if (keepChars && keepChars.length !== S.n) keepChars = null;
      DA.show(`<div class="gpick">${gear()}
        <div class="stitle">GAME SELECT<small>오늘 할 오락기를 골라요</small></div>
        <div class="gprow"><span class="gplabel">인원</span>${[1, 2, 3].map((n) => `<button class="btn small ${S.n === n ? 'on' : ''}" data-n="${n}">${n}인 (${n}키)</button>`).join('')}
          ${keepChars ? `<span class="keepc">${keepChars.map((c) => DA.avatar(c, 'idle', 40)).join('')} 같은 캐릭터로 계속 <button class="btn small" id="rechar">캐릭터 다시 고르기</button></span>` : ''}</div>
        <div class="gpcols">${HALLS.map(([h, hn]) => `<div class="gpcol" style="--hc:${HALLCOLOR[h]}"><div class="gphall">${hn}<small>${list.filter((g) => g.hall === h).length}개</small></div><div class="gplist" data-h="${h}">${list.map((g, i) => g.hall !== h ? '' :
          `<button class="gcard ${i === cur ? 'cur' : ''} ${ok(g) ? '' : 'na'}" data-i="${i}"><span class="gi">${g.icon}</span><span class="gt"><b>${g.name}</b></span></button>`).join('')}</div></div>`).join('')}</div>
        <div class="gpinfo" style="--hc:${HALLCOLOR[list[cur].hall]}"><span class="gi">${list[cur].icon}</span><b>${list[cur].name}</b><span>${ok(list[cur]) ? DA.esc(list[cur].desc) + bestText(list[cur]) : '이 문제 영역에서는 문제가 부족해요'}</span></div>
        <div class="shint">방향키로 고르고 Enter 또는 클릭! · 문제 영역: ${AREANAME[S.area]} (⚙에서 바꾸기) <button class="btn small" id="back">◀ 처음으로</button></div></div>`);
      document.querySelectorAll('[data-n]').forEach((b) => (b.onclick = () => { S.n = Number(b.dataset.n); saveS(); DA.sfx('pick'); draw(); }));
      document.querySelectorAll('[data-i]').forEach((b) => {
        b.onclick = () => choose(Number(b.dataset.i));
        b.onmouseenter = () => { cur = Number(b.dataset.i); document.querySelectorAll('.gcard').forEach((x) => x.classList.toggle('cur', x === b)); const g = list[cur], f = DA.$('.gpinfo'); f.style.setProperty('--hc', HALLCOLOR[g.hall]); f.innerHTML = `<span class="gi">${g.icon}</span><b>${g.name}</b><span>${ok(g) ? DA.esc(g.desc) + bestText(g) : '이 문제 영역에서는 문제가 부족해요'}</span>`; };
      });
      DA.$('#back').onclick = () => { S.mode = 'random'; keepChars = null; title(); };
      DA.$('#gear').onclick = () => openSettings(draw);
      const rc = DA.$('#rechar'); if (rc) rc.onclick = () => { keepChars = null; draw(); };
      bindTop();
    }
    function choose(i) {
      const g = list[i];
      if (!ok(g)) { DA.toast('이 문제 영역에서는 이 오락기를 할 수 없어요.'); DA.sfx('bad'); return; }
      S.fixed = g; DA.onRaw = null; DA.onEsc = null;
      DA.sfx('start'); DA.fx.flash('#fff', 250);
      if (keepChars && keepChars.length === S.n) { DA.nPlayers = S.n; startMatch(keepChars); } else select();
    }
    DA.onEsc = () => { S.mode = 'random'; keepChars = null; title(); };
    DA.onRaw = (code) => {
      const col = (i) => ['기술', '가정', '흥미'].indexOf(list[i].hall);
      const same = (i) => list.map((g, k) => k).filter((k) => list[k].hall === list[i].hall);
      // 관마다 2줄 격자: 위·아래는 두 칸씩, 왼쪽·오른쪽은 한 칸씩 (끝에서 옆 관으로)
      const s = same(cur), k = s.indexOf(cur), hallOf = (c) => list.map((g, j) => j).filter((j) => col(j) === c);
      if (code === 'ArrowDown') cur = s[k + 2 < s.length ? k + 2 : k % 2];
      else if (code === 'ArrowUp') { let t = k - 2; if (t < 0) { t = s.length - 1; if (t % 2 !== k % 2) t--; if (t < 0) t = 0; } cur = s[t]; }
      else if (code === 'ArrowRight' && k % 2 === 0 && k + 1 < s.length) cur = s[k + 1];
      else if (code === 'ArrowLeft' && k % 2 === 1) cur = s[k - 1];
      else if (code === 'ArrowLeft' || code === 'ArrowRight') {
        const t = hallOf((col(cur) + (code === 'ArrowRight' ? 1 : 2)) % 3), row = Math.floor(k / 2);
        cur = t[Math.min(row * 2 + (code === 'ArrowLeft' ? 1 : 0), t.length - 1)];
      } else if (code === 'Enter' || code === 'Space') { choose(cur); return true; }
      else if (['Digit1', 'Digit2', 'Digit3'].includes(code)) { S.n = Number(code.slice(-1)); saveS(); }
      else return false;
      DA.sfx('move'); draw(); return true;
    };
    draw();
  }

  // ---------- 캐릭터 선택 (자기 키로: 왼쪽·오른쪽 이동, 가운데 결정) ----------
  function select() {
    DA.stopGame();
    DA.setBg('lobby');
    DA.bgm('title');
    DA.nPlayers = S.n;
    // 히든 캐릭터는 이 화면에 들어올 때마다 숨어 있고, T를 눌러야 나온다
    let L = DA.CHARS;
    const ps = Array.from({ length: S.n }, (_, i) => ({ cur: (i * 3) % 8, ready: false }));
    const rosterHTML = () => L.map((c, k) => `<div class="rc${c.hidden ? ' hid' : ''}" id="rc${k}" style="--cc:${c.color}"><div class="rtags"></div>
        ${DA.avatar(c, 'idle', 98)}<b>${c.name}</b><small>${c.animal}</small></div>`).join('');
    const taken = (k, me) => ps.some((p, j) => j !== me && p.ready && p.cur === k);
    // 큰 캐릭터 카드 8장을 모두가 같이 보고, 자기 색 커서로 고른다.
    DA.show(`<div class="select select2"><div class="stitle">PLAYER SELECT<small>자기 키로 캐릭터를 골라요</small></div>
      <div class="roster${L.length > 8 ? ' n10' : ''}">${rosterHTML()}</div>
      <div class="spanels n${S.n}">${ps.map((_, i) => `<div class="pick" id="pk${i}" style="--pc:${DA.PCOLORS[i]}"></div>`).join('')}</div>
      <div class="shint">모두 결정하면 바로 시작! <button class="btn small" id="back">◀ 처음으로</button></div></div>`);
    const back = () => (S.mode === 'pick' ? gamePicker() : title());
    DA.$('#back').onclick = back;
    DA.onEsc = back;
    function roster() {
      L.forEach((c, k) => {
        const el = DA.$('#rc' + k); if (!el) return;
        const here = ps.map((p, i) => (p.cur === k ? i : -1)).filter((i) => i >= 0);
        const lock = ps.findIndex((p) => p.ready && p.cur === k);
        el.className = 'rc' + (c.hidden ? ' hid' : '') + (here.length ? ' on' : '') + (lock >= 0 ? ' lock' : '');
        el.style.setProperty('--pc', here.length ? DA.PCOLORS[here[0]] : 'transparent');
        el.style.boxShadow = here.length > 1 ? `0 6px 0 var(--ink), 0 0 0 6px ${DA.PCOLORS[here[0]]}, 0 0 0 12px ${DA.PCOLORS[here[1]]}` : '';
        el.querySelector('.rtags').innerHTML = here.map((i) => `<span style="background:${DA.PCOLORS[i]}">${i + 1}P${ps[i].ready ? ' ✔' : ''}</span>`).join('');
      });
    }
    function draw(i, anim) {
      const p = ps[i], c = L[p.cur], k = DA.keysOf(i);
      const el = DA.$('#pk' + i);
      el.className = 'pick' + (p.ready ? ' ready' : '');
      el.innerHTML = `<span class="ptag">${i + 1}P</span>
        <div class="spot ${anim || ''}">${DA.avatar(c, p.ready ? 'happy' : 'idle', 150)}</div>
        <div class="pinfo"><div class="cname">${c.name}</div><div class="cinfo">${c.animal} · ${c.club}</div>
        ${p.ready ? '<div class="readymark">READY!</div>' : `<div class="keys"><span class="kc">${k[0]}</span><span class="kc">${k[2]}</span> 바꾸기 <span class="kc go">${k[1]}</span> 결정</div>`}</div>`;
      roster();
    }
    ps.forEach((_, i) => draw(i));
    // 비밀 키 T: 히든 캐릭터(기정T·수산T) 보이기/숨기기
    DA.onRaw = (code) => {
      if (code !== 'KeyT') return false;
      const on = L.length <= 8;
      L = on ? [...DA.CHARS, ...DA.HIDDEN] : DA.CHARS;
      ps.forEach((p) => { if (p.cur >= L.length) { p.cur = 0; p.ready = false; } });
      const r = DA.$('.roster'); r.className = 'roster' + (on ? ' n10' : ''); r.innerHTML = rosterHTML();
      ps.forEach((_, i) => draw(i));
      if (on) { DA.sfx('combo'); DA.fx.banner('히든 캐릭터 등장!', { color: '#ffd23f' }); DA.fx.burst('#rc8', { n: 20 }); DA.fx.burst('#rc9', { n: 20 }); }
      else DA.sfx('pick');
      return true;
    };
    DA.handler = (p, c) => {
      const s = ps[p]; if (!s) return;
      if (s.ready) { if (c === 1) { s.ready = false; draw(p); ps.forEach((_, j) => j !== p && draw(j)); } return; }
      if (c === 1) {
        if (taken(s.cur, p)) return;
        s.ready = true; DA.sfx('coin');
        draw(p, 'jump'); ps.forEach((_, j) => j !== p && draw(j));
        DA.fx.burst('#pk' + p + ' .spot', { n: 18 }); DA.fx.burst('#rc' + s.cur, { n: 14 });
        if (ps.every((x) => x.ready)) {
          DA.handler = null; DA.onEsc = null;
          DA.fx.banner(S.n === 1 ? 'START!' : 'FIGHT!', { color: '#ff6b6b', ms: 760 });
          DA.after(750, () => startMatch(ps.map((x) => L[x.cur])));
        }
        return;
      }
      let k = s.cur;
      do { k = (k + (c === 0 ? L.length - 1 : 1)) % L.length; } while (taken(k, p));
      s.cur = k; DA.sfx('move'); draw(p, c === 0 ? 'inl' : 'inr');
    };
  }

  // ---------- 경기 ----------
  function startMatch(chars) {
    match = { players: chars.map((char, i) => ({ char, i, coins: 0, score: 0, correct: 0, wrong: 0 })), round: 0, last: null, played: [], misses: {} };
    nextRound();
  }
  function nextRound() {
    match.round++;
    if (S.mode === 'pick') {
      if (match.round > 1) { keepChars = match.players.map((p) => p.char); return gamePicker(); }
      return intro(S.fixed, false);
    }
    if (match.round > S.rounds) return final();
    const comeback = S.n > 1 && match.round === S.rounds && S.rounds >= 3;
    let list = playable();
    const fresh = list.filter((g) => !match.played.includes(g.id));
    if (fresh.length) list = fresh; else match.played = [];
    if (list.length > 1 && match.last) list = list.filter((g) => g.id !== match.last);
    let stopper = -1;
    if (comeback) {
      const low = Math.min(...match.players.map((p) => p.coins));
      stopper = match.players.filter((p) => p.coins === low)[0].i;
    }
    roulette(list, comeback, stopper);
  }

  // ---------- 룰렛 ----------
  function roulette(list, double, stopper) {
    DA.stopGame();
    DA.setBg('lobby');
    DA.bgm('roulette');
    // 오락기 화면 안에서 게임 목록이 슬롯처럼 돌다가 멈춘다.
    let segs = list.slice();
    while (segs.length < 8) segs = segs.concat(list);
    segs = DA.shuffle(segs);
    const N = segs.length, ROWH = 96;
    const sp = stopper >= 0 ? match.players[stopper] : null;
    const btnP = stopper >= 0 ? [stopper] : match.players.map((p) => p.i);
    DA.show(`<div class="roul cab ${double ? 'double' : ''}">
      <div class="rhead">${DA.homeBtn()}<span class="rround">ROUND ${match.round} / ${S.rounds}</span>${double ? '<span class="rx2">역전 판! 코인 ×2</span>' : ''}</div>
      <div class="cabinet">
        <div class="cmarq"><span class="bulbs">${'<i></i>'.repeat(14)}</span><b>도토리 오락실</b><small>GAME SELECT</small><span class="bulbs">${'<i></i>'.repeat(14)}</span></div>
        <div class="cbezel"><div class="cscreen" id="cscr">
          <div class="creel" id="reel"></div><div class="cwin"></div>
          <div class="cflash" id="cflash"></div></div></div>
        <div class="cpanel"><div class="stick" id="stick"><i></i></div>
          <div class="cbtns">${match.players.map((p) => `<span class="cbtn ${btnP.includes(p.i) ? '' : 'off'}" id="cb${p.i}" style="--pc:${DA.PCOLORS[p.i]}"><b>${p.i + 1}P</b></span>`).join('')}</div></div>
        <div class="cbase"><span class="coinslot"><i></i>INSERT COIN</span><span class="coinslot"><i></i>INSERT COIN</span></div>
      </div>
      <div class="cside l"><div class="rq">오늘의<br>오락기는?!</div>
        <div class="rmsg" id="rmsg">${sp ? `<b style="color:${DA.PCOLORS[sp.i]}">${sp.i + 1}P ${sp.char.name}</b>,<br>코인이 제일 적으니<br>내 키로 STOP!` : '아무 키나 눌러<br><b>STOP!</b>'}</div></div>
      <div class="cside r"><div class="rboard">${match.players.map((p) => `<div class="rp" style="--pc:${DA.PCOLORS[p.i]}">${DA.avatar(p.char, 'idle', 54)}<b>${p.i + 1}P</b><span>${DA.sp('coin', 26)} ${p.coins}</span></div>`).join('')}</div></div>
    </div>`);
    if (double) DA.after(200, () => { DA.fx.banner('역전 찬스!', { sub: '마지막 판은 코인 2배', color: '#ff4d6d' }); DA.fx.flash('#ff4d6d', 300); });
    const reel = DA.$('#reel'), stick = DA.$('#stick');
    const row = (g) => `<div class="crow" style="--hc:${HALLCOLOR[g.hall]}"><span class="ci">${g.icon}</span><span class="cn">${g.name}</span><span class="ch">${g.hallName}</span></div>`;
    let pos = Math.random() * N, speed = 0, phase = 'spin', t = 0, stopT = 0, from = 0, target = 0, D = 0, win = 0, lastRow = -1;
    const MAX = 16; // 초당 지나가는 줄 수
    const idx = (k) => ((k % N) + N) % N;
    const render = () => {
      const base = Math.floor(pos), frac = pos - base;
      if (base !== lastRow) {
        reel.innerHTML = [-2, -1, 0, 1, 2, 3].map((o) => row(segs[idx(base + o)])).join('');
        if (lastRow !== -1 && phase !== 'done') { DA.sfx('rtick'); }
        lastRow = base;
      }
      reel.style.transform = `translateY(${-(frac + 2) * ROWH + ROWH}px)`;
      reel.classList.toggle('blur', speed > 9 && phase === 'spin');
      const mi = frac > 0.5 ? 3 : 2; reel.querySelectorAll('.crow').forEach((r, i) => r.classList.toggle('mid', i === mi));
    };
    const stop = () => {
      if (phase !== 'spin') return;
      phase = 'slow'; stopT = t; from = pos; DA.onAny = null;
      win = Math.floor(Math.random() * N);
      let extra = idx(win - Math.floor(pos)) + N - (pos - Math.floor(pos));
      while (extra < 6) extra += N;
      // 멈추는 연출은 1.4~2.4초 안에 끝낸다 (너무 오래 돌면 답답함)
      target = pos + extra; D = Math.min(2400, Math.max(1400, (3 * extra / Math.max(speed, 1)) * 1000));
      DA.$('#rmsg').innerHTML = '<b class="stopword">STOP!</b>';
      DA.sfx('slam');
    };
    const press = (p) => { const b = DA.$('#cb' + p); if (b) { b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit'); } stick.className = 'stick ' + ['l', 'r'][Math.floor(Math.random() * 2)]; DA.after(160, () => { stick.className = 'stick'; }); };
    DA.handler = (p) => {
      if (stopper >= 0 && p !== stopper) return;
      press(p);
      if (t < 900) return;
      stop();
    };
    // '아무 키나'는 정말 아무 키나 (역전 판은 꼴찌의 키만)
    if (stopper < 0) DA.onAny = (code) => {
      press((DA.KEYMAPS[DA.nPlayers] || []).findIndex((m) => m.includes(code)));
      if (t >= 900) stop();
    };
    DA.loopFn = (dt) => {
      t += dt;
      if (phase === 'spin') {
        speed = Math.min(MAX, speed + dt * 0.02);
        pos += (speed * dt) / 1000;
        if (t > (stopper >= 0 ? 7000 : 3600)) stop();
      } else if (phase === 'slow') {
        const k = Math.min(1, (t - stopT) / D);
        pos = from + (target - from) * (1 - Math.pow(1 - k, 3));
        speed = (target - from) * 3 * Math.pow(1 - k, 2) / (D / 1000);
        if (k >= 1) { pos = target; phase = 'done'; render(); landed(); return; }
      }
      render();
    };
    function landed() {
      DA.loopFn = null; DA.handler = null;
      const g = segs[win];
      DA.bgm(null);
      reel.querySelectorAll('.crow')[2].classList.add('win');
      DA.sfx('fanfare'); DA.fx.flash(HALLCOLOR[g.hall], 300); DA.fx.shake();
      DA.after(700, () => {
        const f = DA.$('#cflash'); if (!f) return;
        f.innerHTML = `<span class="rhall" style="background:${HALLCOLOR[g.hall]}">${g.hallName}</span><div class="ricon">${g.icon}</div><div class="rname">${g.name}</div><div class="rdesc">${DA.esc(g.desc)}</div><div class="ready blink">READY?</div>`;
        f.className = 'cflash on';
        DA.fx.burst('#cscr', { n: 30, spread: 260 });
        DA.$('#rmsg').innerHTML = `<b class="stopword" style="font-size:40px">${g.icon} ${g.name}!</b>`;
      });
      DA.after(2700, () => intro(g, double));
    }
    render();
  }

  // ---------- 게임 소개 + 준비 ----------
  function intro(game, double) {
    DA.stopGame();
    DA.setBg(DA.HALL_BG[game.hall]);
    DA.bgm('title');
    match.last = game.id; match.double = double; match.played.push(game.id);
    DA.round = { round: match.round, rounds: R(), double, pick: S.mode === 'pick' };
    const ready = match.players.map(() => false);
    DA.show(`<div class="intro2" style="--hc:${HALLCOLOR[game.hall]}">
      <div class="icard">${DA.homeBtn('corner')}
        <span class="ihall">${game.hallName} · ${S.mode === 'pick' ? '골라 하기' : `ROUND ${match.round}/${S.rounds}`}${double ? ' · 코인 ×2' : ''}</span>
        <div class="iicon">${game.icon}</div><h1>${game.name}</h1>
      </div>
      <div class="ihow"><div class="ihow-t">HOW TO PLAY</div>${game.howto.map((h, i) => `<div class="hstep" style="animation-delay:${0.25 + i * 0.18}s"><b>${i + 1}</b><span>${h}</span></div>`).join('')}
        <div class="idemo"><span class="dlabel">▶ 이렇게 해요</span><div id="demo"></div></div></div>
      <div class="iready n${S.n}">${match.players.map((p) => `<div class="ir" id="ir${p.i}" style="--pc:${DA.PCOLORS[p.i]}"></div>`).join('')}</div>
      <div class="ibar"><i id="ibar"></i></div>
    </div>`);
    DA.sfx('whoosh');
    const draw = (i) => {
      const p = match.players[i], k = DA.keysOf(i);
      const el = DA.$('#ir' + i);
      el.className = 'ir' + (ready[i] ? ' on' : '');
      el.innerHTML = `${DA.avatar(p.char, ready[i] ? 'happy' : 'idle', 64)}<div><b>${i + 1}P ${p.char.name}</b>
        <div class="ikeys">${k.map((x, j) => `<span class="kc ${j === 1 && !ready[i] ? 'go' : ''}">${x}</span>`).join('')}</div></div>
        ${ready[i] ? '<span class="okmark">준비 완료!</span>' : `<span class="wait">${k[1]} 키 = 준비!</span>`}`;
    };
    match.players.forEach((p) => draw(p.i));
    DA.demo(game, DA.$('#demo'), S.area);
    const WAIT = 20000;
    let t = 0, going = false;
    const go = () => {
      if (going) return; going = true;
      DA.handler = null; DA.loopFn = null;
      DA.bgm(null);
      DA.fx.countdown(() => run(game));
    };
    DA.handler = (p, c) => {
      if (c !== 1 || ready[p]) return;
      ready[p] = true; DA.sfx('coin'); draw(p); DA.fx.bump('#ir' + p, 'jump'); DA.fx.burst('#ir' + p, { n: 12, spread: 90 });
      if (ready.every(Boolean)) DA.after(300, go);
    };
    DA.loopFn = (dt) => {
      t += dt;
      const b = DA.$('#ibar'); if (b) b.style.width = Math.max(0, 100 - (100 * t) / WAIT) + '%';
      if (t >= WAIT) go();
    };
  }
  function run(game) {
    DA.stopGame(); DA.inGame = true;
    DA.bgm('game');
    DA.$('#stage').classList.toggle('solo', match.players.length === 1);
    game.play({ players: match.players, area: S.area, end: (res) => { DA.stopGame(); roundResult(game, res); } });
  }

  // ---------- 판 결과 ----------
  // 답과 해설 (해설이 이미 답에 들어 있으면 다시 적지 않는다)
  const answerHTML = (m) => {
    const ex = DA.explain(m.text);
    return `<em>${DA.esc(m.answer)}</em>${ex && !String(m.answer).includes(ex) ? `<span class="ex">${DA.esc(ex)}</span>` : ''}`;
  };
  // 이번 판에서 틀린 문제 (여럿이 틀린 것부터 3개)
  function reviewHTML(order) {
    if (!order.some((r) => r.correct + r.wrong > 0)) return '';
    const map = new Map();
    order.forEach((r) => r.misses.forEach((m) => {
      const e = map.get(m.text) || { ...m, by: new Set() };
      e.by.add(r.i); map.set(m.text, e);
    }));
    const list = [...map.values()].sort((a, b) => b.by.size - a.by.size).slice(0, 3);
    if (!list.length) return '<div class="rrev ok"><b>👏 이번 판은 틀린 문제가 없어요!</b></div>';
    return `<div class="rrev"><b>📝 이번 판 다시 보기</b><ul>${list.map((m) => `<li>${[...m.by].sort().map((i) => `<i style="--pc:${DA.PCOLORS[i]}">${i + 1}P</i>`).join('')}<span class="q">${DA.esc(m.text)}</span> → ${answerHTML(m)}</li>`).join('')}</ul></div>`;
  }
  function countUp(el, from, to, ms) {
    if (!el) return;
    const t0 = performance.now();
    const f = (now) => {
      const k = Math.min(1, (now - t0) / ms);
      el.textContent = Math.round(from + (to - from) * k);
      if (k < 1 && document.body.contains(el)) requestAnimationFrame(f);
    };
    requestAnimationFrame(f);
  }
  function roundResult(game, res) {
    DA.setBg(DA.HALL_BG[game.hall]);
    DA.bgm('result');
    const order = res.map((r, i) => ({ ...r, i })).sort((a, b) => b.rank - a.rank);
    const table = S.n === 3 ? [3, 2, 1] : [2, 1];
    let place = 0;
    order.forEach((r, k) => {
      if (k === 0 || r.rank !== order[k - 1].rank) place = k;
      r.place = place + 1;
      r.coins = S.n === 1 ? (r.coins1 !== undefined ? r.coins1 : r.correct) : table[place] * (match.double ? 2 : 1);
      const p = match.players[r.i];
      r.before = p.coins;
      p.coins += r.coins; p.score += r.score; p.correct += r.correct; p.wrong += r.wrong;
      r.misses.forEach((m) => { const e = (match.misses[m.text] = match.misses[m.text] || { ...m, n: 0 }); e.n++; });
    });
    const PL = ['1ST', '2ND', '3RD'];
    let record = false;
    if (S.n === 1 && order[0].score > 0) {
      const best = DA.store.get('best', {});
      record = best[game.id] > 0 && order[0].score > best[game.id];
      if (!(best[game.id] >= order[0].score)) { best[game.id] = order[0].score; DA.store.set('best', best); }
    }
    const review = reviewHTML(order);
    DA.show(`<div class="rres">${DA.homeBtn('corner')}<div class="rrtitle">${S.mode === 'pick' ? 'GAME' : `ROUND ${match.round}`} CLEAR!<small>${game.icon} ${game.name}</small></div>
      <div class="rrows">${order.map((r, k) => { const p = match.players[r.i]; return `<div class="rrow p${r.place}" id="rr${r.i}" style="--pc:${DA.PCOLORS[r.i]};animation-delay:${0.3 + k * 0.25}s">
        <span class="rplace">${S.n === 1 ? '🌰' : PL[r.place - 1]}</span>
        <span class="ravatar ${r.place === 1 ? 'jumping' : ''}">${DA.avatar(p.char, r.place === 1 ? 'happy' : 'oops', 76)}</span>
        <span class="rwho"><b>${r.i + 1}P ${p.char.name}${record ? ' <span class="newrec">최고 기록!</span>' : ''}</b><small>${DA.esc(r.note)}</small></span>
        <span class="rscore"><b class="cu" data-to="${r.score}">0</b><small>점</small></span>
        <span class="rgain">+${r.coins}${DA.sp('coin', 34)}</span>
        <span class="rtotal">${DA.sp('coin', 30)}<b class="ct" data-from="${r.before}" data-to="${p.coins}">${r.before}</b></span>
      </div>`; }).join('')}</div>
      ${review}
      <div class="rcont" id="cont">&nbsp;</div></div>`);
    DA.after(150, () => DA.fx.banner(S.n === 1 ? 'CLEAR!' : `${order[0].i + 1}P WIN!`, { color: DA.PCOLORS[order[0].i], ms: 1200 }));
    order.forEach((r, k) => DA.after(500 + k * 250, () => {
      const row = DA.$('#rr' + r.i); if (!row) return;
      countUp(row.querySelector('.cu'), 0, r.score, 700);
    }));
    DA.after(1300 + order.length * 250, () => {
      order.forEach((r) => {
        const row = DA.$('#rr' + r.i); if (!row) return;
        DA.fx.burst(row.querySelector('.rgain'), { img: 'coin', n: Math.min(10, 3 + r.coins * 2), spread: 90, size: 10 });
        countUp(row.querySelector('.ct'), r.before, match.players[r.i].coins, 600);
      });
      DA.sfx('coin');
    });
    let ready = false;
    DA.after(review.includes('<li>') ? 3400 : 2300, () => { ready = true; DA.onAny = go; const c = DA.$('#cont'); if (c) c.innerHTML = `<span class="blink">${S.mode === 'pick' ? '아무 키나 누르면 오락기 고르기로!' : match.round >= S.rounds ? '아무 키나 누르면 최종 시상식!' : '아무 키나 누르면 다음 판 룰렛!'}</span>`; });
    const go = () => { if (!ready) return; DA.handler = null; DA.onAny = null; DA.onEnter = null; DA.$('#screen').onclick = null; DA.sfx('pick'); nextRound(); };
    DA.handler = go; DA.onEnter = go;
    DA.$('#screen').onclick = go;
  }

  // ---------- 최종 시상식 ----------
  function final() {
    DA.stopGame();
    DA.setBg('lobby');
    DA.bgm('result');
    DA.$('#screen').onclick = null;
    const order = match.players.slice().sort((a, b) => b.coins - a.coins || b.score - a.score);
    const missed = Object.values(match.misses).sort((a, b) => b.n - a.n).slice(0, 3);
    const acc = (p) => (p.correct + p.wrong ? Math.round((100 * p.correct) / (p.correct + p.wrong)) : null);
    const accText = (a) => (a === null ? '-' : a + '%');
    const quizzed = match.players.some((p) => acc(p) !== null);
    let stage;
    if (S.n === 1) {
      const p = order[0], prev = DA.store.get('best1p', 0);
      if (p.score > prev) DA.store.set('best1p', p.score);
      const a = acc(p), avg = p.coins / S.rounds;
      // 퀴즈가 한 번도 안 나온 경기는 판마다 모은 코인으로 별을 준다
      const stars = a === null ? (avg >= 5 ? 3 : avg >= 3 ? 2 : avg > 0 ? 1 : 0) : a >= 90 ? 3 : a >= 70 ? 2 : a >= 40 ? 1 : 0;
      stage = `<div class="solo"><div class="ravatar jumping">${DA.avatar(p.char, 'win', 190)}</div>
        <div class="solo-r"><div class="stars">${[0, 1, 2].map((k) => `<span class="${k < stars ? 'on' : ''}" style="animation-delay:${0.6 + k * 0.3}s">★</span>`).join('')}</div>
        <div class="sline">정답률 <b>${accText(a)}</b> · 점수 <b>${p.score}</b> · ${DA.sp('coin', 30)} <b>${p.coins}</b></div>
        <div class="sline small">내 최고 기록 ${Math.max(prev, p.score)}점${p.score > prev ? ' <b class="newrec">NEW RECORD!</b>' : ''}</div></div></div>`;
    } else {
      // 시상대: 2등 왼쪽, 1등 가운데, 3등 오른쪽
      const slots = S.n === 3 ? [1, 0, 2] : [1, 0];
      const H = [150, 105, 72];
      let place = 0;
      const places = order.map((p, k) => { if (k > 0 && (p.coins !== order[k - 1].coins || p.score !== order[k - 1].score)) place = k; return place; });
      stage = `<div class="podium">${slots.map((k) => {
        const p = order[k]; if (!p) return '';
        const pl = places[k];
        return `<div class="pcol" style="--pc:${DA.PCOLORS[p.i]};animation-delay:${0.4 + (2 - k) * 0.5}s">
          ${pl === 0 ? '<div class="crown">👑</div>' : ''}
          <div class="ravatar ${pl === 0 ? 'jumping' : ''}">${DA.avatar(p.char, pl === 0 ? 'win' : 'idle', pl === 0 ? 140 : 108)}</div>
          <div class="pname">${p.i + 1}P ${p.char.name}</div>
          <div class="pblock" style="height:${H[pl]}px"><span class="pnum">${pl + 1}</span><span class="pcoin">${DA.sp('coin', 30)} ${p.coins}</span><small>정답률 ${accText(acc(p))}</small></div>
        </div>`;
      }).join('')}</div>`;
    }
    DA.show(`<div class="final"><div class="ftitle">${S.n === 1 ? 'GAME CLEAR!' : 'CHAMPION!'}</div>${stage}
      <div class="fbottom"><div class="missed">${missed.length ? '<b>다시 보기! 많이 틀린 문제</b><br>' + missed.map((m) => `· ${DA.esc(m.text)} → ${answerHTML(m)} (${m.n}번)`).join('<br>') : `<b>${!quizzed ? '이번에는 퀴즈 문제가 없었어요. 다음에는 퀴즈 오락기에도 도전!' : S.n === 1 ? '틀린 문제가 없어요! 완벽해요.' : '틀린 문제가 없어요! 모두 대단해요.'}</b>`}</div>
      <div class="fbtns"><button class="btn go" id="again">한 판 더!</button><button class="btn" id="home">처음으로</button></div></div></div>`);
    DA.sfx('fanfare');
    const w = order[0];
    DA.after(300, () => DA.fx.banner(S.n === 1 ? 'GOOD JOB!' : `${w.i + 1}P ${w.char.name} 우승!`, { color: DA.PCOLORS[w.i], ms: 1800 }));
    let n = 0;
    const rain = () => { if (!DA.$('.final') || n++ > 6) return; DA.fx.confetti(50); DA.after(1500, rain); };
    DA.after(600, rain);
    DA.$('#again').onclick = () => { DA.stopGame(); startMatch(match.players.map((p) => p.char)); };
    DA.$('#home').onclick = title;
  }

  DA.loadBank();
  title();
  Promise.all([DA.probeAssets(), DA.probeArt()]).then(() => { if (DA.$('#title')) title(); });
})();
