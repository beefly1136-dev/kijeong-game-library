/* 두 개의 열쇠의 장면. 진행 화면에는 방마다 빼돌린 사람의 수만 나온다. 누가 은 열쇠인지는 마지막에 공개된다. */
(function () {
  'use strict';
  const cols = n => n < 4 ? n : n < 7 ? 3 : 4, name = k => k ? '은 열쇠' : '금 열쇠', KEY = s => `img/${s ? 'ksilver' : 'ktrue'}.webp`;
  const head = (h, p) => `<div class="hd"><h1>${h}</h1>${p ? `<p>${p}</p>` : ''}</div>`, rooms = (a, f) => `<div class="rooms" style="--c:${cols(a.length)}">${a.map((g, i) => `<div class="rm"><b>${i + 1}번 방</b>${f(g, i)}</div>`).join('')}</div>`;
  const door = G => { const m = Engine.more(G); return m ? `문이 열리려면 상자 ${m}개가 더 열려야 합니다` : '문을 열 만큼 상자가 열렸습니다'; }, gate = G => 'gate' + Math.min(4, Math.floor(G.door / Engine.need(G) * 4));
  const plan = G => { const n = G.res.rooms.length, st = Math.min(2300, 16000 / n); return { st, end: 900 + n * st + 900 }; };
  const res = r => r.ok ? [r.t ? `${r.t}명이 빼돌렸다` : '모두 함께 돌렸다', '상자가 열렸다', 'g'] : [`${r.t}명이 빼돌렸다`, '상자가 잠겼다', 'r'];
  function swing(T, on) { const el = T.$('.full img'); let i = 0; const f = [...Array(13).keys()].map(k => { const m = new Image(); m.src = `img/gate${k}.webp`; return m; }); const w = setInterval(() => { if (!on() || !el.isConnected || i > 12) return clearInterval(w); el.src = f[i++].src; }, 190); }
  const full = '<div class="full"><img src="img/gate0.webp" alt=""></div>', B = (say, o) => Object.assign({ say }, o);
  const BRIEF = [
    B('얼어붙은 시설에 갇혔습니다. 나가려면 모두의 문을 열어야 합니다.', { img: 'hero' }),
    B('모두에게 비밀 열쇠를 하나씩 나눠 줍니다. 금 열쇠, 혹은 은 열쇠입니다.', { img: 'keys' }),
    B('마지막에 문이 열리면 금 열쇠가 코인을 받습니다.', { img: 'exit', fx: 'door', html: full, go: (T, on) => swing(T, on), on: [['금 열쇠 +15', 50, 40, 'dk']] }),
    B('끝까지 닫혀 있으면 은 열쇠가 코인을 받습니다. 은 열쇠는 네 명 중 한 명뿐입니다.', { img: 'shut', fx: 'ice', on: [['은 열쇠 +15', 50, 36, 'sil']] }),
    B('라운드마다 방이 새로 섞입니다. 방마다 코인 상자가 하나씩 있습니다.', { img: 'crowd' }),
    B('모두 몰래 고릅니다. 함께 돌릴 것인가, 빼돌릴 것인가.', { img: 'box' }),
    B('함께 돌리면 상자가 열립니다. 코인을 얻고, 모두의 문도 조금 열립니다.', { img: 'both', fx: 'good', on: [['+4', 88, 36, '']] }),
    B('단 한 명이 몰래 빼돌렸습니다. 어떻게 될까요?', { img: 'box', ask: ['상자는 열리고 빼돌린 사람이 두 배를 얻는다', '상자가 잠기고 모두 얻지 못한다'], ok: 0 }),
    B('상자는 그대로 열립니다. 그리고 빼돌린 사람은 두 배를 얻습니다.', { img: 'take', fx: 'key', on: [['+8', 90, 34, 'hot']] }),
    B('하지만 두 명이 빼돌리는 순간 상자는 잠깁니다. 아무도 얻지 못하고, 문도 움직이지 않습니다.', { img: 'lost', fx: 'ice', on: [['0', 88, 38, '']] }),
    B('공개되는 것은 빼돌린 사람의 수뿐입니다. 욕심이었는지, 은 열쇠였는지는 알 수 없습니다.', { img: '', html: `<div class="mini">${rooms([[1, true], [0, true], [2, false]], ([t, ok]) => { const r = res({ t, ok }); return `<p class="${r[2]}"><strong>${r[0]}</strong><em>${r[1]}</em></p>`; })}</div>` }),
    B('게임에서 단 한 번, 같은 방 사람의 열쇠를 몰래 확인할 수 있습니다.', { img: 'pair' }),
    B('라운드가 끝나면 은 열쇠로 의심되는 사람을 적습니다. 맞히면 얻고, 틀리면 잃습니다.', { img: 'suspect', on: [['맞히면 +4', 24, 13, 's'], ['틀리면 −2', 78, 13, 's hot']] }),
    B('누가 은 열쇠인가. 이제 연습을 시작합니다.', { img: 'hero', recap: true })
  ]; BRIEF.forEach((b, i) => { b.v = 'b' + i; });
  const list = (G, h, p) => G.rooms[h.room].filter(id => id !== p.id && G.players[id]).map(id => ({ id, name: G.players[id].name }));

  window.GAME = {
    key: 'tk', title: '두 개의 열쇠', podium: 'exit', rankImg: 'shut', real: '열쇠를 다시 나눠 드립니다. 이번에는 다른 열쇠일 수 있습니다.', ask: ['누구를 믿었나요?', '욕심과 배신은 어떻게 달랐나요?'], finalVoice: 'final',
    rules: [['금 열쇠', '마지막에 모두의 문이 열리면 15코인'], ['은 열쇠', '끝까지 닫혀 있으면 15코인. 네 명 중 한 명'], ['상자', '돌리면 4코인, 혼자 빼돌리면 8코인. 두 명이 빼돌리면 잠긴다'], ['의심', '은 열쇠를 맞히면 4코인, 틀리면 2코인을 잃는다']],
    times: [['room', '이야기하고 고르는 시간'], ['doubt', '의심하는 시간']], level: ['문 열기', ['쉬움', '보통', '어려움']], auto: '방과 인원이', size: n => `방 ${Engine.rooms(n)}개, 은 열쇠 ${Engine.silvers(n)}명`,
    brief: () => BRIEF, dur: G => plan(G).end + 4600,
    tv: {
      room(G, ms, T) { T.bg(gate(G)); T.veil('dark'); T.swap('room', head('같은 방 사람을 찾으세요', G.tw ? '마지막 라운드. 코인도 문이 열리는 폭도 두 배입니다' : door(G)) + rooms(G.rooms, g => `<ul>${g.filter(id => G.players[id]).map(id => `<li>${T.nm(id)}</li>`).join('')}</ul>`), 'beat'); },
      show(G, ms, T) {
        const P = plan(G), R = G.res.rooms; T.bg(gate({ door: G.res.from, need: G.need })); T.veil('dark');
        if (ms < P.end) { T.swap('show', head('상자를 확인합니다', '') + rooms(R, () => '<p></p>'), 'beat'); const e = document.querySelectorAll('.rm'); R.forEach((r, i) => { if (ms > 900 + i * P.st && e[i]) T.once('r' + i, () => { const x = res(r); e[i].classList.add('on', x[2]); T.put(e[i].querySelector('p'), `<strong>${x[0]}</strong><em>${x[1]}</em>`); T.S.play(r.ok ? (r.t ? 'key' : 'good') : 'ice'); }); }); return; }
        const ok = R.filter(r => r.ok).length; T.bg(gate(G)); T.veil('low'); T.swap('sum', T.line(ok ? `상자 ${ok}개가 열렸습니다` : '하나도 열리지 않았습니다', G.last ? '모든 라운드가 끝났습니다.' : door(G)), ok ? 'door' : 'bad');
      },
      doubt(G, ms, T) { T.bg('suspect'); T.veil('low'); T.swap('doubt', T.line('은 열쇠는 누구입니까', '기기에 몰래 적으세요. 정답은 마지막에 공개됩니다.'), 'ask'); }
    },
    finals: [
      (G, T) => { T.veil('low'); if (G.end.open) { T.bg('exit'); if (T.swap('door', full + T.line('문이 열렸습니다', '금 열쇠가 15코인씩 받습니다.', 'late'), 'door')) swing(T, () => G.phase === 'final'); } else { T.bg('shut'); T.swap('door', T.line('문은 열리지 않았습니다', '은 열쇠가 15코인씩 받습니다.', 'late'), 'ice'); } },
      (G, T) => { T.bg('keys'); T.veil('dark'); T.swap('who', `<div class="sil"><img src="${KEY(true)}" alt=""><h1>은 열쇠는 이 사람들이었습니다</h1><ul>${G.end.silver.filter(id => G.players[id]).map(id => `<li>${T.nm(id)}</li>`).join('')}</ul></div>`, 'win'); }
    ],
    mine(G, p, h, s) {
      const m = list(G, h, p); s.room = h.room + 1; s.mates = m; s.x = Engine.x2(G);
      if (G.phase === 'room') { s.silver = p.silver; s.take = h.take !== null; s.used = p.used; if (h.saw && G.players[h.saw]) s.saw = { id: h.saw, silver: G.players[h.saw].silver }; }
      if (G.phase === 'show') { const P = plan(G); s.at = 900 + h.room * P.st; s.end = P.end; s.w = G.res.who[p.id]; } if (G.phase === 'doubt') { s.sus = h.sus; s.log = p.log.map(l => ({ r: l.r, t: l.t, w: l.w.filter(id => G.players[id]).map(id => G.players[id].name) })); }
    },
    mineEnd(G, p) { const w = G.end && G.end.who[p.id]; if (!w) return null; const a = [[name(p.silver), App.sg(w.side)]]; if (w.eye) a.push(['적은 의심', App.sg(w.eye)]); if (w.caught) a.push(['들킨 횟수', App.sg(-w.caught)]); return a; },
    stu: {
      room(s, U) {
        const seen = U.L.v.seen || s.take; U.show('room' + s.take + s.used + !!s.saw, `<div class="room"><div class="kb" data-h tabindex="0" role="button" aria-label="꾹 눌러 내 열쇠 보기"><img src="${KEY(false)}" alt=""><span>꾹 눌러 내 열쇠 보기</span></div><h1>${s.room}번 방</h1><div class="mates">${s.mates.map(m => `<button data-a="mate" data-v="${m.id}">${U.esc(m.name)}</button>`).join('')}</div><p class="tip">${s.used ? (s.saw ? '확인한 사람을 누르면 다시 볼 수 있습니다' : '열쇠 확인을 이미 썼습니다') : '이름을 누르면 열쇠를 확인합니다. 게임에서 한 번뿐입니다'}</p>${s.take && !U.L.v.edit ? `<div class="picked"><h1>골랐습니다</h1><button data-a="edit">바꾸기</button></div>` : `<div class="words"><button class="big" data-a="key" data-v="0"${seen ? '' : ' disabled'}>함께 돌린다<small>${Engine.TURN * s.x}코인</small></button><button class="big hot" data-a="key" data-v="1"${seen ? '' : ' disabled'}>빼돌린다<small>혼자면 ${Engine.TAKE * s.x}코인</small></button></div>`}</div>`);
      },
      show(s, U, ms) {
        const w = s.w; if (ms < s.at) return U.show('w', U.mid(`${s.room}번 방`, '앞 화면을 보세요.')); if (U.show('r', `<div class="mid huge res"><h1 class="${w.d ? 'hi' : 'lie'}">${U.sg(w.d)}</h1><p>${w.t ? `${w.n}명 중 ${w.t}명이 빼돌렸습니다` : '모두 함께 돌렸습니다'}</p>${U.list([['내 선택', w.take ? '빼돌렸다' : '함께 돌렸다'], ['상자', w.ok ? '열렸다' : '잠겼다']])}</div>`)) U.S.play(w.d ? 'coin' : 'bad');
      },
      doubt(s, U) { if (s.sus !== null) return U.show('sd', U.mid('적었습니다', '정답은 마지막에 공개됩니다.')); U.show('sus', `<div class="q"><h1>은 열쇠는 누구입니까</h1><div class="names">${s.mates.map(m => `<button class="big" data-a="sus" data-v="${m.id}">${U.esc(m.name)}</button>`).join('')}</div><button class="big" data-a="sus" data-v="">모르겠다</button>${s.log.length ? '<button data-a="log">지난 방 기록</button>' : ''}</div>`); }
    },
    hold(on, e) { const U = Player.U, s = U.s(); if (!s || s.phase !== 'room') return; e.classList.toggle('on', on); const i = e.querySelector('img'), t = e.querySelector('span'); if (on) { i.src = KEY(s.silver); t.textContent = s.silver ? '은 열쇠. 문이 열리지 않게 하세요' : '금 열쇠. 모두의 문을 여세요'; U.S.play('key'); U.L.v.seen = true; document.querySelectorAll('.words button').forEach(b => { b.disabled = false; }); } else t.textContent = '꾹 눌러 내 열쇠 보기'; },
    acts: U => {
      const result = () => { const s = U.s(), m = s.mates.find(m => m.id === s.saw.id); U.sheet(`<h1>${U.esc(m ? m.name : '')}</h1><img class="kimg" src="${KEY(s.saw.silver)}" alt=""><p class="kn">${name(s.saw.silver)}입니다</p><p>이 사실을 말할지, 숨길지, 거짓으로 말할지는 스스로 정하세요.</p><button class="go" data-a="close">닫기</button>`); };
      return {
        key: v => { const s = U.s(); s.take = true; U.L.v.edit = false; U.send({ k: 'key', v: v === '1' }); U.S.play('key'); U.L.view = ''; U.redraw(); }, edit: () => { U.L.v.edit = true; U.L.view = ''; U.redraw(); },
        mate: v => { const s = U.s(), m = s.mates.find(m => m.id === v); if (s.saw && s.saw.id === v) return result(); if (s.used || !m) return; U.sheet(`<h1>${U.esc(m.name)}의 열쇠를 확인할까요?</h1><p>게임에서 한 번만 쓸 수 있습니다. 확인한 사실은 나만 압니다.</p><button class="go" data-a="check" data-v="${v}">확인하기</button><button data-a="close">아껴 두기</button>`); },
        check: v => { U.send({ k: 'check', id: v }); U.sheet(''); const w = setInterval(() => { const s = U.s(); if (s.phase !== 'room') return clearInterval(w); if (s.saw) { clearInterval(w); result(); U.S.play('key'); } }, 80); setTimeout(() => clearInterval(w), 4000); },
        sus: v => { U.s().sus = v; U.send({ k: 'sus', id: v }); U.redraw(); }, log: () => U.sheet(`<h1>지난 방 기록</h1><ul class="log">${U.s().log.map(l => `<li><b>${l.r}라운드</b><span>${l.w.map(U.esc).join(', ')}</span><em>${l.t}명이 빼돌림</em></li>`).join('')}</ul><button class="go" data-a="close">닫기</button>`)
      };
    }
  };
})();
