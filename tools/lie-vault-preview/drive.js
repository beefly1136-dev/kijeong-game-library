/* 미리보기 조작: 선생님 화면에서 원하는 장면으로 바로 보내고, 학생 화면은 자동으로 입장시킨다. */
{
  const A = LV.app, { H, E, acts } = A, P = LV.params;
  const tell = o => parent.postMessage(Object.assign({ lv: 'state' }, o), '*');
  if (P.has('teacher')) {
    document.querySelector('[data-a=host]').click();
    const setN = n => {
      const G = H.G, bots = E.list(G).filter(p => p.bot), want = Math.max(0, n - (E.list(G).length - bots.length));
      if (want > bots.length) acts.bot(want - bots.length);
      else bots.slice(want).forEach(p => E.removePlayer(G, p.id));
    };
    /* 건너뛰는 단계에서는 모두(내 학생 포함) 자동으로 고른다 */
    const forward = () => {
      const G = H.G;
      for (const id of E.inRound(G)) {
        const h = G.hand[id]; if (!h) continue;
        if (G.phase === 'claim' && !h.locked) E.botClaim(G, id, Math.random);
        if (G.phase === 'bet' && !h.done) E.botBets(G, id, Math.random);
      }
      E.next(G);
    };
    const jump = to => {
      const G = H.G; if (E.active(G).length < 3) setN(24);
      Object.assign(G, { phase: 'lobby', practice: false, tables: [], hand: {}, cfg: null, reseat: true, endAt: 0, left: 0, paused: false, quiz: {}, ready: {} });
      if (G.set.rounds < 3) G.set.rounds = E.DEFAULTS.rounds;
      E.resetScores(G); H.botAt = {}; H.tk++; A.push();
      if (to === 'lobby') return;
      if (to === 'tut') { acts.tut('full'); return; }
      const round = to === 'last' ? G.set.rounds : to === 'rank' ? 2 : 1, phase = to === 'last' ? 'seat' : to;
      E.startRound(G, false);
      for (let i = 0; i < 200 && G.phase !== 'final' && !(G.phase === phase && G.round >= round); i++) { if (G.phase === 'seat' && G.round === round) { H.tk++; A.push(); } forward(); }
      A.arm(); if (G.endAt) acts.pause(); else A.push();
    };
    const next = () => {
      const G = H.G;
      if (G.phase === 'lobby') { if (E.active(G).length < 3) setN(24); acts.tut('full'); }
      else if (G.phase === 'tut' && G.tut.i < G.tut.list.length - 1) acts.tnext();
      else if (G.phase === 'tut' || G.phase === 'pdone') acts.start();
      else if (G.phase === 'final') jump('lobby');
      else A.step();
    };
    LV.cmd = (c, v) => { if (!H.G) return; if (c === 'jump') jump(v); if (c === 'next') next(); if (c === 'pause') acts.pause(); if (c === 'n') { setN(+v); A.push(); } };
    acts.openStage = () => tell({ focus: 'tv' });
    acts.copy = () => A.toast('미리보기에서는 다른 기기로 들어올 수 없어요.');
    let old = '';
    setInterval(() => {
      const G = H.G; if (!G || !H.room) return; const pl = E.plan(G);
      const s = { room: H.room, phase: G.phase, round: G.round, rounds: G.set.rounds, n: pl.n, sizes: pl.sizes, M: pl.cfg.M, paused: !!G.paused, timed: !!(G.endAt || G.left) };
      const k = JSON.stringify(s); if (k !== old) { old = k; tell(s); }
    }, 200);
  } else if (P.has('who')) {
    const n = document.querySelector('#iN'); if (n) { n.value = P.get('who'); document.querySelector('#go').click(); }
  }
}
