/* 두 개의 열쇠의 장면. 누가 빼돌렸는지는 방마다 공개되고, 누가 은 열쇠인지는 지목된 사람 말고는 마지막에 공개된다. */
(function () {
  'use strict';
  const cols = n => n < 4 ? n : n < 7 ? 3 : n < 9 ? 4 : 5, name = k => k ? '은 열쇠' : '금 열쇠', KEY = s => `img/${s ? 'ksilver' : 'ktrue'}.webp`;
  const head = (h, p) => `<div class="hd"><h1>${h}</h1>${p ? `<p>${p}</p>` : ''}</div>`, rooms = (a, f) => `<div class="rooms${a.length > 10 ? ' xs' : a.length > 6 ? ' sm' : ''}" style="--c:${cols(a.length)}">${a.map((g, i) => `<div class="rm"><b>${i + 1}번 방</b>${f(g, i)}</div>`).join('')}</div>`;
  const nmk = (G, T, id) => G.players[id].open ? `<span class="${G.players[id].silver ? 'sv' : 'gd'}">${T.nm(id)}</span>` : T.nm(id), left = G => { const a = E0(G), n = a.filter(p => p.silver).length; return `${a.length}명 중 은 열쇠 ${n}명`; }, E0 = G => Engine.active(G);
  const door = G => { const m = Engine.more(G); return m ? `문이 열리려면 상자 ${m}개가 더 열려야 합니다` : '문을 열 만큼 상자가 열렸습니다'; }, gate = G => 'gate' + Math.min(4, Math.floor(G.door / Engine.need(G) * 4));
  const plan = G => { const n = G.res.rooms.length, st = Math.min(2300, 16000 / n); return { st, end: 900 + n * st + 900 }; };
  const res = r => r.ok ? [r.t ? '한 명이 빼돌렸다' : '모두 함께 돌렸다', '상자가 열렸다', 'g'] : [`${r.t}명이 빼돌려 잠겼다`, '아무도 얻지 못했다', 'r'];
  const inroom = (G, T, g, hot) => `<ul>${g.filter(id => G.players[id]).map(id => `<li class="${hot && G.res.who[id] && G.res.who[id].take ? 'tk' : ''}">${nmk(G, T, id)}</li>`).join('')}</ul>`;
  /* 은 열쇠가 몇 명인지 보여 주는 그림: 사람 수만큼 열쇠를 늘어놓는다 */
  const crowd = G => { const n = Math.max(4, Engine.active(G).length), k = Engine.silvers(n, G.set); return `<div class="cw"><h1>${n}명 중 은 열쇠는 <b>${k}명</b></h1><p style="--c:${n > 36 ? 15 : n > 20 ? 10 : n > 12 ? 8 : 6}">${Array.from({ length: n }, (_, i) => `<img src="${KEY((i * 7 + 3) % n < k)}" alt="">`).join('')}</p></div>`; };
  function swing(T, on) { const el = T.$('.full img'); let i = 0; const f = [...Array(13).keys()].map(k => { const m = new Image(); m.src = `img/gate${k}.webp`; return m; }); const w = setInterval(() => { if (!on() || !el.isConnected || i > 12) return clearInterval(w); el.src = f[i++].src; }, 190); }
  const full = '<div class="full"><img src="img/gate0.webp" alt=""></div>', B = (say, o) => Object.assign({ say }, o);
  const BRIEF = [
    B('얼어붙은 시설에 갇혔습니다. 밖으로 나가는 문 하나를, 모두가 함께 열어야 합니다.', { img: 'hero' }),
    B('모두에게 비밀 열쇠를 하나씩 나눠 줍니다. 금 열쇠, 혹은 은 열쇠입니다.', { img: 'keys' }),
    B('마지막에 문이 열리면 금 열쇠가 코인을 받습니다.', { img: 'exit', fx: 'door', html: full, go: (T, on) => swing(T, on), on: [['금 열쇠 +15', 50, 40, 'dk']] }),
    B('끝까지 닫혀 있으면 은 열쇠가 코인을 받습니다.', { img: 'shut', fx: 'ice', on: [['은 열쇠 +15', 50, 36, 'sil']] }),
    B('은 열쇠를 가진 사람은 반 전체에서 몇 명뿐입니다. 누구인지는 본인만 압니다. 열쇠는 게임이 끝날 때까지 바뀌지 않습니다.', { img: '', crowd: true }),
    B('라운드마다 방이 새로 섞입니다. 방마다 코인 상자가 하나씩 있습니다.', { img: 'crowd' }),
    B('모두 몰래 하나를 고릅니다. 상자를 함께 돌리거나, 코인을 혼자 빼돌립니다.', { img: 'box' }),
    B('함께 돌리면 상자가 열립니다. 4코인을 얻고, 밖으로 나가는 문도 조금 열립니다.', { img: 'both', fx: 'good', on: [['+4', 88, 36, '']] }),
    B('단 한 명이 몰래 빼돌렸습니다. 어떻게 될까요?', { img: 'box', ask: ['상자는 열리고 빼돌린 사람이 두 배를 얻는다', '상자가 잠기고 모두 얻지 못한다'], ok: 0 }),
    B('상자는 그대로 열립니다. 그리고 빼돌린 사람은 두 배인 8코인을 얻습니다.', { img: 'take', fx: 'key', on: [['+8', 90, 34, 'hot']] }),
    B('한 방에서 두 명이 빼돌리면 상자는 잠깁니다. 그 방에서는 아무도 코인을 얻지 못하고, 문도 움직이지 않습니다.', { img: 'lost', fx: 'ice', on: [['0', 88, 38, '']] }),
    B('누가 빼돌렸는지는 모두에게 공개됩니다. 하지만 욕심을 낸 것인지, 은 열쇠라서 문을 막은 것인지는 알 수 없습니다.', { img: '', html: `<div class="mini">${rooms([[1, true, ['가온', '나래', '다온', '라온'], 1], [0, true, ['마루', '바다', '새벽', '아라'], 0], [2, false, ['자람', '찬솔', '하늘', '해솔'], 2]], ([t, ok, a, k]) => { const r = res({ t, ok }); return `<ul>${a.map((x, i) => `<li class="${i && i <= k ? 'tk' : ''}">${x}</li>`).join('')}</ul><p class="${r[2]}"><strong>${r[0]}</strong><em>${r[1]}</em></p>`; })}</div>` }),
    B('게임에서 단 한 번, 같은 방 사람의 열쇠를 몰래 확인할 수 있습니다.', { img: 'pair' }),
    B('게임 중간과 마지막에 모두가 한 사람을 지목합니다. 은 열쇠를 맞히면 코인을 얻습니다.', { img: 'suspect', on: [['맞히면 +4', 50, 13, 's']] }),
    B('가장 많이 지목된 사람은 열쇠를 공개합니다. 은 열쇠였다면 코인의 절반을 잃습니다.', { img: 'vote', fx: 'bad' }),
    B('누가 은 열쇠인가. 이제 연습을 시작합니다.', { img: 'hero', recap: true })
  ]; BRIEF.forEach((b, i) => { b.v = 'b' + i; });
  const list = (G, h, p) => G.rooms[h.room].filter(id => id !== p.id && G.players[id]).map(id => ({ id, name: G.players[id].name }));

  window.GAME = {
    key: 'tk', title: '두 개의 열쇠', podium: 'exit', rankImg: 'shut', real: '열쇠를 다시 나눠 드립니다. 이번에는 다른 열쇠일 수 있습니다.', ask: ['누구를 믿었나요?', '욕심과 배신은 어떻게 달랐나요?'], finalVoice: 'final',
    rules: [['금 열쇠', '마지막에 문이 열리면 15코인을 얻는다'], ['은 열쇠', '문이 끝까지 닫혀 있으면 15코인을 얻는다. 반에 몇 명뿐이다'], ['상자', '함께 돌리면 4코인, 혼자 빼돌리면 8코인을 얻는다. 한 방에서 두 명이 빼돌리면 상자가 잠겨 아무도 얻지 못한다'], ['지목', '은 열쇠를 가진 사람을 맞히면 4코인을 얻는다. 가장 많이 지목된 사람이 은 열쇠라면 코인의 절반을 잃는다']],
    times: [['room', '이야기하고 고르는 시간'], ['vote', '지목하는 시간']], level: ['문 열기', ['쉬움', '보통', '어려움']], auto: '방과 인원이', fine: '은 열쇠의 수는 연습과 1라운드를 시작할 때 정해집니다.', size: (n, s) => `방 ${Engine.rooms(n, s)}개, 은 열쇠 ${Engine.silvers(n, s)}명`,
    nums: [{ k: 'silver', t: '은 열쇠 수', v: (n, s) => s.silver ? Engine.silvers(Math.max(4, n), s) + '명' : `자동 ${Engine.silvers(Math.max(4, n))}명`, to: (n, s, d) => { n = Math.max(4, n); const v = Engine.silvers(n, s) + d, z = Math.max(1, Math.min(Engine.most(n), v)); return z === Engine.silvers(n) ? 0 : z; } }, { k: 'size', t: '한 방 인원', v: (n, s) => `${s.size}명 안팎`, to: (n, s, d) => Math.max(3, Math.min(8, s.size + d)) }],
    brief: G => { BRIEF.forEach(b => { if (b.crowd && G) b.html = crowd(G); }); return BRIEF; }, loud: ['vote', 'name'], dur: G => G.phase === 'name' ? 12500 : plan(G).end + 4600,
    tv: {
      room(G, ms, T) { T.bg(gate(G)); T.veil('dark'); T.swap('room', head('같은 방 사람을 찾으세요', G.tw ? '마지막 라운드. 코인도 문이 열리는 폭도 두 배입니다' : `${left(G)}. ${door(G)}`) + rooms(G.rooms, g => inroom(G, T, g)), 'beat'); },
      show(G, ms, T) {
        const P = plan(G), R = G.res.rooms; T.bg(gate({ door: G.res.from, need: G.need })); T.veil('dark');
        if (ms < P.end) { T.swap('show', head('상자를 확인합니다', '') + rooms(G.rooms, g => inroom(G, T, g) + '<p></p>'), 'beat'); const e = document.querySelectorAll('.rm'); R.forEach((r, i) => { if (ms > 900 + i * P.st && e[i]) T.once('r' + i, () => { const x = res(r); e[i].classList.add('on', x[2]); T.put(e[i].querySelector('ul'), inroom(G, T, G.rooms[i], true).slice(4, -5)); T.put(e[i].querySelector('p'), `<strong>${x[0]}</strong><em>${x[1]}</em>`); T.S.play(r.ok ? (r.t ? 'key' : 'good') : 'ice'); }); }); return; }
        const ok = R.filter(r => r.ok).length; T.bg(gate(G)); T.veil('low'); T.swap('sum', T.line(ok ? `상자 ${ok}개가 열렸습니다` : '하나도 열리지 않았습니다', G.last ? '모든 라운드가 끝났습니다.' : door(G)), ok ? 'door' : 'bad');
      },
      vote(G, ms, T) {
        const a = Engine.inRound(G).map(id => G.players[id]).filter(p => p.st.take && !p.open).sort((x, y) => y.st.take - x.st.take).slice(0, 18); T.bg('suspect'); T.veil(a.length ? 'dark' : 'low');
        T.swap('vote', a.length ? head('은 열쇠는 누구입니까', '한 사람을 지목하세요. 맞히면 마지막에 4코인을 받습니다') + `<div class="rec"><h2>지금까지 빼돌린 사람</h2><ul>${a.map(p => `<li>${T.esc(p.name)}<b>${p.st.take}번</b></li>`).join('')}</ul></div>` : T.line('은 열쇠는 누구입니까', '한 사람을 지목하세요. 가장 많이 지목된 사람은 열쇠를 공개합니다.'), 'ask');
      },
      name(G, ms, T) {
        const N = G.named; T.bg('vote'); T.veil('low'); if (!N || !G.players[N.id]) return T.swap('x', T.line('지목된 사람이 떠났습니다', '다음으로 넘어갑니다.')); if (ms < 2600) return T.swap('w', T.line('가장 많이 지목된 사람은', ''), 'beat');
        T.swap('n', `<div class="nmd"><div class="kf"><img src="${KEY(N.silver)}" alt=""></div><h1>${T.nm(N.id)}</h1><p>${N.by.length}명이 지목했습니다</p><small>${N.by.slice(0, 24).map(T.nm).join('  ')}${N.by.length > 24 ? ` 외 ${N.by.length - 24}명` : ''}</small></div>`, 'ask');
        if (ms > 6000) T.once('k', () => { T.$('.nmd').classList.add('on', N.silver ? 'sv' : 'gd'); T.put('.nmd p', N.silver ? `은 열쇠였습니다. ${-N.d}코인을 잃습니다` : `금 열쇠였습니다. 위로로 ${N.d}코인을 받습니다`); T.S.play(N.silver ? 'win' : 'bad'); });
      }
    },
    finals: [
      (G, T) => { T.veil('low'); if (G.end.open) { T.bg('exit'); if (T.swap('door', full + T.line('문이 열렸습니다', '금 열쇠가 15코인씩 받습니다.', 'late'), 'door')) swing(T, () => G.phase === 'final'); } else { T.bg('shut'); T.swap('door', T.line('문은 열리지 않았습니다', '은 열쇠가 15코인씩 받습니다.', 'late'), 'ice'); } },
      (G, T) => { T.bg('keys'); T.veil('dark'); T.swap('who', `<div class="sil"><img src="${KEY(true)}" alt=""><h1>은 열쇠는 이 사람들이었습니다</h1><ul class="${G.end.silver.length > 8 ? 'lots' : ''}">${G.end.silver.filter(id => G.players[id]).map(id => `<li>${T.nm(id)}<small>${(G.end.by[id] || []).length ? `맞힌 사람 ${[...new Set(G.end.by[id])].slice(0, 6).map(T.nm).join(', ')}${G.end.by[id].length > 6 ? ' 등' : ''}` : '아무도 지목하지 않았다'}</small></li>`).join('')}</ul></div>`, 'win'); }
    ],
    mine(G, p, h, s) {
      if (G.phase === 'name') { const N = G.named; s.n = N && { me: N.id === p.id, name: G.players[N.id] ? G.players[N.id].name : '', silver: N.silver, d: N.d, hit: h.sus === N.id }; return; }
      if (G.phase === 'vote') { s.sus = h.sus; s.all = Engine.can(G).filter(id => id !== p.id).map(id => ({ id, name: G.players[id].name, t: G.players[id].st.take, k: p.saw === id ? (G.players[id].silver ? 1 : 2) : 0 })); return; }
      const m = list(G, h, p); s.room = h.room + 1; s.mates = m; s.x = Engine.x2(G);
      if (G.phase === 'room') { s.silver = p.silver; s.take = h.take !== null; s.used = !!p.saw; if (G.players[p.saw]) s.saw = { id: p.saw, name: G.players[p.saw].name, silver: G.players[p.saw].silver }; }
      if (G.phase === 'show') { const P = plan(G); s.at = 900 + h.room * P.st; s.end = P.end; s.w = G.res.who[p.id]; }
    },
    mineEnd(G, p) { const w = G.end && G.end.who[p.id]; if (!w) return null; const a = [[name(p.silver), App.sg(w.side)]]; if (w.eye) a.push(['맞힌 지목', App.sg(w.eye)]); return a; },
    stu: {
      room(s, U) {
        const seen = U.L.v.seen || s.take; U.show('room' + s.take + s.used + !!s.saw, `<div class="room"><div class="kb" data-h tabindex="0" role="button" aria-label="꾹 눌러 내 열쇠 보기"><img src="${KEY(false)}" alt=""><span>꾹 눌러 내 열쇠 보기</span></div><h1>${s.room}번 방</h1><div class="mates">${s.mates.map(m => `<button data-a="mate" data-v="${m.id}">${U.esc(m.name)}</button>`).join('')}</div><p class="tip">${s.used ? (s.saw ? `확인한 사람: ${U.esc(s.saw.name)}, ${name(s.saw.silver)}` : '열쇠 확인을 이미 썼습니다') : '이름을 누르면 열쇠를 확인합니다. 게임에서 한 번뿐입니다'}</p>${s.take && !U.L.v.edit ? `<div class="picked"><h1>골랐습니다</h1><button data-a="edit">바꾸기</button></div>` : `<div class="words"><button class="big" data-a="key" data-v="0"${seen ? '' : ' disabled'}>함께 돌린다<small>${Engine.TURN * s.x}코인</small></button><button class="big hot" data-a="key" data-v="1"${seen ? '' : ' disabled'}>빼돌린다<small>혼자면 ${Engine.TAKE * s.x}코인</small></button></div>`}</div>`);
      },
      show(s, U, ms) {
        const w = s.w; if (ms < s.at) return U.show('w', U.mid(`${s.room}번 방`, '앞 화면을 보세요.')); if (U.show('r', `<div class="mid huge res"><h1 class="${w.d ? 'hi' : 'lie'}">${U.sg(w.d)}</h1><p>${w.t ? `${w.n}명 중 ${w.t}명이 빼돌렸습니다` : '모두 함께 돌렸습니다'}</p>${U.list([['내 선택', w.take ? '빼돌렸다' : '함께 돌렸다'], ['상자', w.ok ? '열렸다' : '잠겼다']])}</div>`)) U.S.play(w.d ? 'coin' : 'bad');
      },
      vote(s, U) { const t = s.all.find(x => x.id === s.sus), o = U.$('.pks'), y = o ? o.scrollTop : 0; if (U.show('sus' + s.sus + s.all.length, `<div class="vt"><h1>${t ? `지목: ${U.esc(t.name)}` : '은 열쇠는 누구입니까'}</h1><p>맞히면 마지막에 4코인을 받습니다</p><div class="pks">${s.all.map(m => `<button data-a="sus" data-v="${m.id}" class="${s.sus === m.id ? 'on' : ''}">${U.esc(m.name)}<small${m.k === 1 ? ' class="hi"' : ''}>${m.k ? `확인함, ${m.k === 1 ? '은' : '금'} 열쇠` : m.t ? `빼돌림 ${m.t}번` : ''}</small></button>`).join('')}</div></div>`)) U.$('.pks').scrollTop = y; },
      name(s, U, ms) {
        const n = s.n; if (ms < 6000 || !n) return U.show('w', U.mid('앞 화면을 보세요', '')); if (n.me) { if (U.show('m', `<div class="mid huge res"><h1 class="${n.d < 0 ? 'lie' : 'hi'}">${U.sg(n.d)}</h1><p>${n.silver ? '은 열쇠가 드러났습니다' : '억울하게 지목되었습니다'}</p></div>`)) U.S.play(n.d < 0 ? 'bad' : 'coin'); return; }
        U.show('r', n.hit ? U.mid(n.silver ? '맞혔습니다' : '빗나갔습니다', n.silver ? '게임이 끝날 때 4코인을 받습니다.' : `${U.esc(n.name)}의 열쇠는 금 열쇠였습니다.`) : U.mid(`${U.esc(n.name)}, ${name(n.silver)}`, n.silver ? '은 열쇠 하나가 드러났습니다.' : '은 열쇠는 아직 숨어 있습니다.'));
      }
    },
    hold(on, e) { const U = Player.U, s = U.s(); if (!s || s.phase !== 'room') return; e.classList.toggle('on', on); const i = e.querySelector('img'), t = e.querySelector('span'); if (on) { i.src = KEY(s.silver); t.textContent = s.silver ? '은 열쇠. 문이 열리지 않게 하세요' : '금 열쇠. 모두의 문을 여세요'; U.S.play('key'); U.L.v.seen = true; document.querySelectorAll('.words button').forEach(b => { b.disabled = false; }); } else t.textContent = '꾹 눌러 내 열쇠 보기'; },
    acts: U => {
      const result = () => { const s = U.s(); U.sheet(`<h1>${U.esc(s.saw.name)}</h1><img class="kimg" src="${KEY(s.saw.silver)}" alt=""><p class="kn">${name(s.saw.silver)}입니다</p><p>이 사실을 말할지, 숨길지, 거짓으로 말할지는 스스로 정하세요.</p><button class="go" data-a="close">닫기</button>`); };
      return {
        key: v => { const s = U.s(); s.take = true; U.L.v.edit = false; U.send({ k: 'key', v: v === '1' }); U.S.play('key'); U.L.view = ''; U.redraw(); }, edit: () => { U.L.v.edit = true; U.L.view = ''; U.redraw(); },
        mate: v => { const s = U.s(), m = s.mates.find(m => m.id === v); if (s.saw && s.saw.id === v) return result(); if (s.used || !m) return; U.sheet(`<h1>${U.esc(m.name)}의 열쇠를 확인할까요?</h1><p>게임에서 한 번만 쓸 수 있습니다. 확인한 사실은 나만 압니다.</p><button class="go" data-a="check" data-v="${v}">확인하기</button><button data-a="close">아껴 두기</button>`); },
        check: v => { U.send({ k: 'check', id: v }); U.sheet(''); const w = setInterval(() => { const s = U.s(); if (s.phase !== 'room') return clearInterval(w); if (s.saw) { clearInterval(w); result(); U.S.play('key'); } }, 80); setTimeout(() => clearInterval(w), 4000); },
        sus: v => { U.s().sus = v; U.send({ k: 'sus', id: v }); U.redraw(); }
      };
    }
  };
})();
