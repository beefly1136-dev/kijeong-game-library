/* 무너지는 다리의 장면. 고르는 동안에는 다리마다 말한 무게의 합만 나온다. 건넌 뒤에는 누가 어느 다리로 몇 개를 지고 갔는지 이름이 나온다. */
(function () {
  'use strict';
  const K = () => Engine.KIND, TW = { fog: ['안개', '말한 무게가 보이지 않습니다'], wind: ['거센 바람', '모든 다리가 평소보다 약합니다'], last: ['마지막 라운드', '모든 코인이 두 배입니다'] }, tw = G => G.tw ? TW[G.tw].join('. ') : '';
  const B = (say, o) => Object.assign({ say }, o), head = (h, p) => `<div class="hd"><h1>${h}</h1>${p ? `<p>${p}</p>` : ''}</div>`;
  /* 다리마다 왼쪽에 이름과 무게, 오른쪽에 버티는 무게와 값 */
  const rows = (bs, low, a, b) => { const y = Span.rows(bs.length, low); return bs.map((x, i) => `<div class="rw${x.gone ? ' gone' : ''}" style="top:${y[i] / 9}%"><div><b>${K()[x.k].name}</b><span data-k="${x.k}">${a(x)}</span>${x.own ? `<small>통행료 ${x.own}</small>` : ''}</div><div class="rt">${b(x)}</div></div>`).join(''); };
  const all = G => { const n = Object.keys(G.hand).length, ks = Engine.all(n), nm = id => App.esc(G.players[id].name), own = k => { const a = (G.own[k] || []).filter(id => G.players[id]); return a.length ? a.slice(0, 4).map(nm).join(', ') + (a.length > 4 ? ` 외 ${a.length - 4}명` : '') : ''; }, have = Object.fromEntries(G.bridges.map(b => [b.k, b])); return ks.filter(k => have[k] || G.gone.includes(k)).map(k => have[k] ? Object.assign({ own: own(k) }, have[k]) : { k, gone: true, cap: 0, v: 0 }); };
  const right = x => x.gone ? '<span>무너짐</span>' : `<strong>${x.cap}</strong><span>까지 버틴다</span><em>짐 하나 ${x.v}코인</em>`;
  const span = T => { T.bg('cv'); return Span.on(T.$('#cv')); };
  function board(G, T, key, h, p) {
    const bs = all(G), said = G.tw === 'fog' ? {} : Engine.said(G), txt = x => x.gone ? '' : G.tw === 'fog' ? '안개에 가려짐' : `말한 무게 ${said[x.k] || 0}`; T.veil('flat'); const first = T.swap(key, head(h, p) + rows(bs, false, txt, right), 'beat');
    span(T).board({ b: bs, said, gone: G.gone, fresh: first && key === 'talk' }); if (!first) bs.forEach(x => { const e = T.$(`[data-k="${x.k}"]`); if (e) { T.put(e, txt(x)); e.classList.toggle('hot', !x.gone && (said[x.k] || 0) > x.cap); } });
  }
  /* 다리마다 건너는 시간표 */
  const REST = 2800;
  function plan(G) {
    let t = 600; const a = G.res.b.filter(b => b.n).map(b => { const loads = Object.values(G.res.who).filter(w => w.go === b.k).map(w => w.load), at = 700 + (b.n - 1) * Span.gap(b.n) + Span.WALK + 500, o = Object.assign({}, b, { loads, t0: t, at }); t += at + REST; return o; }); return { a, end: t };
  }
  /* 누가 어디로 갔는지. 말과 다르게 움직인 사람은 붉게 보인다 */
  const people = (G, T, k) => Object.entries(G.res.who).filter(([id, w]) => w.go === k && G.players[id]).sort((a, b) => b[1].load - a[1].load).map(([id, w]) => { const h = G.hand[id]; return `<span${h.said && (h.say !== h.go || h.bag !== h.load) ? ' class="lie"' : ''}>${T.nm(id)}${w.load ? ` <b>${w.load}</b>` : ''}</span>`; }).join('');
  const sumup = (G, T, h, p) => { const R = G.res, o = Engine.ORDER, b = R.b.slice().sort((x, y) => o.indexOf(x.k) - o.indexOf(y.k)); return `<div class="tot${Object.keys(R.who).length > 36 ? ' lots' : ''}"><h1>${h}</h1><h2>${p}</h2><ul>${b.map(x => `<li class="${x.ok ? '' : 'bad'}"><strong>${K()[x.k].name}</strong><em>${x.w} / ${x.cap}</em><p>${people(G, T, x.k) || '<i>아무도 없었다</i>'}</p></li>`).join('')}${R.fix ? `<li><strong>남은 사람</strong><em></em><p>${people(G, T, 'stay')}</p></li>` : ''}</ul><small>붉은 이름은 말과 다르게 움직인 사람입니다</small></div>`; };
  const demo = [{ k: 'stone', cap: 16, v: 2 }, { k: 'iron', cap: 13, v: 3 }, { k: 'wood', cap: 11, v: 4 }, { k: 'rope', cap: 9, v: 5 }], dsaid = { stone: 9, iron: 12, wood: 7, rope: 11 }, wrows = (bs, f) => rows(bs, true, f || (() => ''), right);
  const dboard = o => (T, on) => { T.$('.stage').classList.add('flat'); span(T).board(Object.assign({ b: demo, low: true, fresh: true, cutAt: o.cut ? performance.now() + 900 : 0 }, o)); if (o.cut) setTimeout(() => { if (!on()) return; T.S.play('crash'); const r = T.$(`[data-k="${o.cut}"]`); if (r) { r.textContent = '사라짐'; r.closest('.rw').classList.add('gone'); } }, 900); };
  const dcross = c => (T, on) => { const t0 = performance.now(), at = 700 + (c.loads.length - 1) * Span.gap(c.loads.length) + Span.WALK + 400; span(T).cross(Object.assign({ n: c.loads.length, at: c.stay ? 1e9 : at }, c), () => c.stay ? 1e6 : performance.now() - t0); if (!c.stay) setTimeout(() => on() && T.S.play(c.ok ? 'good' : 'crash'), at); };
  const BRIEF = [
    B('깊은 협곡을 건너야 합니다. 마지막에 코인이 가장 많은 단 한 사람이 승리합니다.', { img: 'hero' }),
    B('짐은 한 개에서 세 개까지 질 수 있습니다. 많이 질수록 코인을 많이 얻습니다.', { img: 'load' }),
    B('다리마다 버틸 수 있는 무게와 짐 하나의 값이 다릅니다. 약한 다리일수록 짐 하나의 값이 비쌉니다.', { img: 'cv', veil: 'flat', rows: true, go: dboard({}) }),
    B('짐의 무게가 다리가 버티는 무게를 넘었습니다. 어떻게 될까요?', { img: 'cv', go: dcross({ k: 'wood', loads: [3, 2, 3, 3], cap: 10, stay: true }), html: '<div class="tg"><b>무게 11</b><b>10까지 버틴다</b></div>', ask: ['가장 무거운 사람만 떨어진다', '다리 위의 모두가 떨어진다'], ok: 1 }),
    B('다리가 무너집니다. 그 위의 모두가 아무것도 얻지 못합니다.', { img: 'cv', go: dcross({ k: 'wood', loads: [3, 2, 3, 3], cap: 10, ok: false }) }),
    B('무너진 다리는 사라집니다. 다음 라운드에는 남은 다리로만 건너야 합니다.', { img: 'cv', veil: 'flat', rows: true, go: dboard({ cut: 'wood' }) }),
    B('건너기 전에, 어느 다리로 몇 개를 지고 갈지 말합니다. 직접 만나 무게를 나누십시오.', { img: 'crowd' }),
    B('앞 화면에는 다리마다 말한 무게를 모두 더한 값만 나옵니다. 누가 말했는지는 나오지 않습니다.', { img: 'cv', veil: 'flat', rows: true, said: true, go: dboard({ said: dsaid }) }),
    B('그다음 실제로 건널 다리와 짐을 몰래 고릅니다. 말과 달라도 됩니다. 하지만 결과에는 이름이 모두 나옵니다.', { img: 'hero' }),
    B('말한 그대로 무사히 건너면, 약속을 지킨 대가로 코인을 더 받습니다.', { img: 'cv', fx: 'beat', go: dcross({ k: 'iron', loads: [2, 1, 3], cap: 13, ok: true }), html: '<div class="tg"><b>약속을 지키면 +3</b></div>' }),
    B('건너지 않고 남아서 다리를 고칠 수도 있습니다. 고친 사람은 3코인을 받고, 그 다리의 주인이 됩니다.', { img: 'fix', on: [['품삯 +3', 50, 13, 's']] }),
    B('다음 라운드에 사람들이 그 다리를 건널 때마다 주인은 통행료를 받습니다.', { img: 'toll', fx: 'coin', on: [['한 사람마다 +1', 50, 13, 's']] }),
    B('협곡의 날씨가 바뀝니다. 그리고 마지막 라운드는 모든 코인이 두 배입니다.', { img: 'far', fx: 'wind' }),
    B('욕심낼 것인가, 나눌 것인가. 이제 연습을 시작합니다.', { img: 'hero', recap: true })
  ]; let ready = false;
  const brief = () => { if (!ready) { ready = true; BRIEF.forEach((b, i) => { b.v = 'b' + i; if (b.rows) b.html = wrows(demo, b.said ? x => `말한 무게 ${dsaid[x.k]}` : null); }); } return BRIEF; };
  const cell = (s, U, act) => `<div class="tbl"><p class="th"><span></span><i>짐 1개</i><i>2개</i><i>3개</i></p>${s.b.map(b => `<div class="tr"><div><b>${b.name}</b><small>하나 ${b.v}코인</small><small class="sd" data-s="${b.k}"></small></div>${[1, 2, 3].map(n => `<button data-a="${act}" data-v="${b.k}|${n}" class="${(act === 'say' ? s.say === b.k && s.bag === n : s.go === b.k && s.load === n) ? 'on' : ''}${act === 'go' && s.say === b.k && s.bag === n ? ' pr' : ''}">${n * b.v}</button>`).join('')}</div>`).join('')}<button class="big${(act === 'say' ? s.say : s.go) === 'stay' ? ' on' : ''}" data-a="${act}" data-v="stay|0">${s.fixk ? `남아서 ${s.fixk}를 고친다` : '건너지 않는다'}<small>${s.wage}코인${s.fixk ? `. ${s.fix}명이 모이면 주인이 되어 통행료를 받는다` : ''}</small></button></div>`;
  const sums = (s, U) => s.b.forEach(b => { const e = U.$(`[data-s="${b.k}"]`); if (e) { const v = s.said ? s.said[b.k] || 0 : null; U.put(e, v == null ? `안개, ${b.cap}까지` : `말한 무게 ${v}/${b.cap}`); e.classList.toggle('lie', v > b.cap); } });

  window.GAME = {
    key: 'fb', title: '무너지는 다리', podium: 'far', real: '모두 0코인에서 다시 시작합니다.', ask: ['다리는 왜 무너졌을까요?', '욕심이었나요, 불신이었나요?'],
    rules: [['짐', '건널 다리와, 지고 갈 짐의 수를 고른다. 짐이 많을수록 코인을 많이 얻는다'], ['무게', '짐을 모두 더한 무게가 다리가 버티는 무게를 넘으면 다리가 무너진다. 그 다리 위의 모두가 0코인이다'], ['약속', '말한 다리와 짐 그대로 무사히 건너면 3코인을 더 얻는다'], ['고치기', '건너지 않고 다리를 고치면 3코인을 얻고 다리의 주인이 된다. 다음 라운드에 그 다리를 건너는 사람마다 1코인을 받는다']],
    times: [['talk', '말하고 나누는 시간'], ['pick', '몰래 고르는 시간']], level: ['다리 여유', ['넉넉함', '보통', '빠듯함']], auto: '다리마다 버티는 무게가', size: n => `다리 ${Engine.all(n).length}개, 고치는 데 ${Engine.fixers(n)}명`,
    brief, dur: G => plan(G).end + 10000,
    tv: {
      talk(G, ms, T) { board(G, T, 'talk', '어느 다리로 몇 개를 질까요?', tw(G) || '기기로 말하고, 직접 만나 무게를 나누세요'); }, pick(G, ms, T) { board(G, T, 'pick', '이제 몰래 고르세요', '말한 것과 달라도 됩니다'); },
      walk(G, ms, T) {
        const P = plan(G), a = P.a.find(x => ms < x.t0 + x.at + REST);
        if (a && ms < P.end) {
          const t = ms - a.t0, nm = K()[a.k].name, done = t >= a.at; T.veil('low'); if (T.swap('w' + a.k, `<div class="tg"><b>${nm}</b><b>${a.cap}까지 버틴다</b></div><div class="ppl"></div><div class="cap mo"><h1></h1><p></p></div>`, 'beat') || T.$('#cv').hidden) span(T).cross(Object.assign({}, a), () => T.passed() - a.t0);
          const on = Math.max(0, Math.min(a.n, Math.floor((t - 700) / Span.gap(a.n)) + 1)), w = a.loads.slice(0, t < 700 ? 0 : on).reduce((s, x) => s + x, 0); if (!done && w) T.once('s' + w, () => T.S.play(w > a.cap ? 'creak' : 'step')); if (done) T.once('done', () => T.S.play(a.ok ? 'good' : 'crash'));
          T.put('.cap h1', done ? (a.ok ? '버텼습니다' : '무너졌습니다') : `무게 ${w}`); T.$('.cap').classList.toggle('bad', done ? !a.ok : w > a.cap); T.put('.cap p', done ? (G.tw === 'fog' || a.w === a.said ? `실제 무게 ${a.w}` : `말한 무게는 ${a.said}, 실제 무게는 ${a.w}`) : '&nbsp;'); T.put('.ppl', done ? people(G, T, a.k) : ''); return;
        }
        const R = G.res, bad = R.b.filter(b => !b.ok).length; T.bg(R.back ? 'fix' : bad ? 'broken' : 'crowd'); T.veil('dark');
        T.swap('sum', G.last ? sumup(G, T, bad ? `다리 ${bad}개가 무너졌습니다` : '모든 다리가 버텼습니다', '모든 라운드가 끝났습니다.') : R.back ? sumup(G, T, `${K()[R.back].name}가 다시 놓입니다`, `고친 ${R.fix}명은 다음 라운드부터 통행료를 받습니다.${bad ? ` 다리 ${bad}개는 사라졌습니다.` : ''}`) : bad ? R.more ? sumup(G, T, `다리 ${bad}개가 무너졌습니다`, '건널 길이 없어 먼저 무너진 다리가 다시 놓입니다.') : sumup(G, T, `다리 ${bad}개가 사라졌습니다`, `다음 라운드에 ${R.need}명이 남으면 하나를 고쳐 주인이 됩니다.`) : sumup(G, T, '모든 다리가 버텼습니다', '다음 라운드도 같은 다리로 건넙니다.'), bad ? 'wind' : 'good');
      }
    },
    mine(G, p, h, s) {
      s.x = Engine.x2(G); if (G.phase === 'walk') { const P = plan(G), a = P.a.find(x => x.k === h.go), w = G.res.who[p.id]; s.at = a ? a.t0 + a.at : P.end; s.w = w; s.n = K()[w.go] ? K()[w.go].name : ''; s.back = G.res.back ? K()[G.res.back].name : ''; return; }
      s.b = G.bridges.map(b => ({ k: b.k, name: b.name, cap: b.cap, v: b.v })); s.say = h.say; s.bag = h.bag; s.gone = G.gone.length; s.fix = Engine.fixers(Object.keys(G.hand).length); s.wage = Engine.wage(G); s.fixk = G.gone.length && !G.last ? K()[G.gone[0]].name : ''; s.said = G.tw === 'fog' ? null : Engine.said(G); if (G.phase === 'pick') { s.go = h.go; s.load = h.load; }
    },
    stu: {
      talk(s, U) { U.show('t' + s.say + s.bag, `<div class="pk"><h1>${s.say ? (s.say === 'stay' ? '남겠다고 말했습니다' : `${s.b.find(b => b.k === s.say).name}, 짐 ${s.bag}개`) : '어떻게 갈지 말하세요'}</h1>${cell(s, U, 'say')}</div>`); sums(s, U); },
      pick(s, U) { U.show('p' + s.go + s.load, `<div class="pk"><h1>${s.go ? '골랐습니다' : '실제로 어떻게 할까요?'}</h1>${cell(s, U, 'go')}</div>`); sums(s, U); },
      walk(s, U, ms) {
        const w = s.w; if (ms < s.at) return U.show('w', w.go === 'stay' ? U.mid('남았습니다', '앞 화면을 보세요.') : U.mid(s.n, `짐 ${w.load}개를 지고 건넙니다.`)); const a = []; if (w.go === 'stay') a.push([s.back ? '품삯' : '남은 값', U.sg(w.d - w.toll)]); else { a.push([`${s.n}, 짐 ${w.load}개`, w.ok ? U.sg(w.d - w.plus - w.toll) : '떨어졌다']); if (w.plus) a.push(['지킨 약속', U.sg(w.plus)]); } if (w.toll) a.push(['통행료', U.sg(w.toll)]);
        if (U.show('r', `<div class="mid huge res"><h1 class="${w.d ? 'hi' : 'lie'}">${U.sg(w.d)}</h1>${w.go === 'stay' && s.back ? `<p>이제 ${s.back}의 주인입니다</p>` : ''}${U.list(a)}</div>`)) U.S.play(w.ok ? 'coin' : 'bad');
      }
    },
    hold() {},
    acts: U => ({ say: v => { const [b, n] = v.split('|'), s = U.s(); s.say = b; s.bag = +n; U.send({ k: 'say', b, n: +n }); U.redraw(); }, go: v => { const [b, n] = v.split('|'), s = U.s(); s.go = b; s.load = +n; U.send({ k: 'go', b, n: +n }); U.redraw(); } })
  };
})();
