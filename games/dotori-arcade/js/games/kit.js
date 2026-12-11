// 추가 게임 6개(전파 안테나, 스마트팜, 아파트 엘리베이터, 가족 사진관, 풍선 펌프, 도토리 줄넘기)가 같이 쓰는 도구
(function () {
  const DA = window.DA;
  DA.GAMES = DA.GAMES || [];
  const K = (DA.kit = {});

  // 분야 문제 먼저, 모자라면 같은 관(또는 섞기)의 문제로 채운다
  K.pickField = (ctx, hall, units, types, n) => {
    const own = DA.shuffle(DA.filter(hall, types).filter((q) => units.includes(q.unit)));
    let out = own.slice(0, n);
    if (out.length < n) {
      const area = ctx.area === '섞기' ? '섞기' : hall;
      const have = new Set(out.map((q) => q.key));
      out = out.concat(DA.pick(area, types, n * 2).filter((q) => !have.has(q.key)).slice(0, n - out.length));
    }
    return DA.shuffle(out);
  };
  K.eligible = (hall, types, min) => (area) => (area === hall || area === '섞기') && DA.count(hall, types) >= min;

  // 플레이어별 세로 판 자리 (1인은 크게)
  K.strips = (P) => {
    const W = P === 1 ? 900 : P === 2 ? 600 : 404, GAP = P === 1 ? 0 : 14;
    const X0 = (1280 - (W * P + GAP * (P - 1))) / 2;
    return { W, x: (i) => X0 + i * (W + GAP) };
  };
  K.stripHTML = (s, L, cls, inner) =>
    `<div class="kstrip ${cls}" id="ks${s.i}" style="left:${L.x(s.i)}px;width:${L.W}px;--pc:${s.cpu ? '#7BC47F' : DA.PCOLORS[s.i]}">
      <div class="kwho" id="kw${s.i}"></div>${inner}</div>`;
  K.who = (s, right) => {
    const el = DA.$('#kw' + s.i); if (!el) return;
    const name = s.cpu ? '거북이 할아버지' : `${s.i + 1}P ${s.pl.char.name}`;
    el.innerHTML = `${DA.avatar(s.pl.char, s.face || 'idle', 46)}<b>${name}</b><span class="sc">${s.score}</span><span class="kr">${right || ''}</span>`;
  };
  // 키 안내 3개
  K.keys = (s, labels) => {
    const k = s.cpu ? ['', '', ''] : DA.keysOf(s.i);
    return `<div class="kkeys">${labels.map((t, c) => (t ? `<span><b class="hk ${c === 1 ? 'go' : ''}">${k[c]}</b>${t}</span>` : '<span></span>')).join('')}</div>`;
  };
  K.qbox = (s, q) => {
    const el = DA.$('#kq' + s.i); if (!el) return;
    el.innerHTML = q ? DA.esc(DA.qText(q)) : '';
    el.classList.toggle('long', !!q && DA.qText(q).length > 34);
    DA.fx.bump(el, 'bump');
  };
  K.done = (s, text) => {
    const box = document.createElement('div');
    box.className = 'donebox'; box.innerHTML = text;
    DA.$('#ks' + s.i).appendChild(box);
  };
  K.missOf = (q, v) => ({ text: DA.qText(q), answer: v.answer });
  // 결과 공통: 목표를 먼저 채운 순서 → 개수 → 점수
  K.endQuiz = (ctx, st, unit, goal, text) => {
    DA.finish(text, () => ctx.end(st.filter((s) => !s.cpu).map((s) => ({
      score: s.score, correct: s.correct, wrong: s.wrong, misses: s.misses,
      rank: s.place ? 1e9 - s.place : s.got * 1e5 + s.score,
      note: s.place ? `${s.place}등으로 ${unit} ${goal}개 완성` : `${unit} ${s.got}/${goal}개`,
    }))), text === 'TIME UP!' ? '#ff6b6b' : undefined);
  };
  K.bot = (s, c) => { const el = DA.$('#ks' + s.i); if (el) { el.dataset.bot = c; el.dataset.botp = s.cpu ? -1 : s.i; } };
})();
