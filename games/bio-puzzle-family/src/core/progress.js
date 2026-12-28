/* 진행 규칙: 등급·보상(1회 반영)·인증·마을 단계·동물 성장·의뢰 */
(function () {
  'use strict';
  const BPF = window.BPF;
  const S = () => BPF.save.data;
  const GR = ['', 'C', 'B', 'A', 'S'];
  const P = BPF.progress = {};

  P.gradeOf = function (score) { return score >= 9200 ? 'S' : score >= 8200 ? 'A' : score >= 7000 ? 'B' : score >= 4000 ? 'C' : 'D'; };
  P.gradeRank = g => Math.max(0, GR.indexOf(g));
  P.gradeAtLeast = (g, need) => P.gradeRank(g) >= P.gradeRank(need) && g !== 'D' && g !== '';
  /* 명세 6장: 달성률 60% + 정확도 25% + 시간/콤보 15% → 0~10000 */
  P.normScore = function (achieve, accuracy, bonus) {
    return Math.round(10000 * (0.6 * BPF.clamp(achieve, 0, 1) + 0.25 * BPF.clamp(accuracy, 0, 1) + 0.15 * BPF.clamp(bonus, 0, 1)));
  };
  P.MAX_XP = BPF_DATA.growth[5].xp;
  P.TRY_OK = 3; // 등급이 모자라도 3번 클리어하면 인정(노력 인정 — 어려운 게임 하나 때문에 이야기가 막히지 않게)
  const GRADE_BP = { S: 120, A: 80, B: 50, C: 30, D: 0 };
  const GRADE_XP = { S: 110, A: 85, B: 65, C: 45, D: 10 };

  /* 결과 반영 — resultId 기준 1회만 */
  P.applyResult = function (r) {
    const d = S();
    if (d.rewardsGiven[r.resultId]) return d.rewardsGiven[r.resultId];
    const best = d.best[r.gameId];
    const firstClear = r.win && best.clears === 0;
    const out = { bp: 0, xp: 0, items: {}, newBest: false, firstClear, certs: [], lines: [] };
    best.plays++; d.stats.totalPlays++;
    if (r.score > best.score) { best.score = r.score; best.grade = r.grade; out.newBest = true; }
    if (r.points > best.points) best.points = r.points;
    if (r.win) {
      best.clears++;
      out.bp = 100 + GRADE_BP[r.grade];
      if (firstClear) out.bp += 100;
      // 게임별 보상 아이템
      const G = BPF_DATA.games.find(g => g.id === r.gameId);
      Object.keys(G.reward).forEach(k => out.items[k] = G.reward[k] + ((r.grade === 'S' || r.grade === 'A') ? 1 : 0));
    } else {
      out.bp = 20; // 미달 시에도 20BP
    }
    // 인증
    if (r.win && r.gameId === 'g04' && !d.certs.gmoBasic) { d.certs.gmoBasic = true; out.certs.push('GMO 기초 인증'); }
    if (r.win && r.gameId === 'g10' && !d.certs.gmoSafety) { d.certs.gmoSafety = true; out.certs.push('GMO 안전성 인증'); }
    // 반영
    d.res.bp += out.bp; d.stats.totalBP += out.bp;
    BPF.save.addRes(out.items);
    // 동반 생명체 XP (플레이어와 별개)
    const pet = BPF.save.pet;
    if (pet) {
      out.xp = r.win ? GRADE_XP[r.grade] : GRADE_XP.D;
      out.petId = d.companionId; out.shared = [];
      pet.xp = Math.min(P.MAX_XP, pet.xp + out.xp);
      // 농장의 다른 동물도 절반을 나눠 받는다(한 마리씩 처음부터 키우느라 같은 게임을 반복하지 않게)
      BPF.save.adoptedPets().forEach(id => { const q = d.pets[id]; if (id !== d.companionId && q.stage < 5) { const x = Math.round(out.xp * (pet.stage >= 5 ? 1 : 0.5)); q.xp = Math.min(P.MAX_XP, q.xp + x); out.shared.push([id, x]); } });
    }
    // 연속 실패 수(도움 모드) · 오답 노트
    best.fails = r.win ? 0 : (best.fails || 0) + 1;
    (r.notes || []).forEach(n => { d.notes = d.notes.filter(m => m.q !== n.q); d.notes.unshift({ g: r.gameId, q: n.q, a: n.a, why: n.why }); });
    if (d.notes.length > 60) d.notes.length = 60;
    if (r.extra && r.extra.alchemy) r.extra.alchemy.forEach(id => d.codex.alchemy[id] = true);
    d.codex.lessons[r.gameId] = true;
    d.rewardsGiven[r.resultId] = out;
    // 오래된 기록 정리
    const keys = Object.keys(d.rewardsGiven);
    if (keys.length > 120) keys.slice(0, keys.length - 120).forEach(k => delete d.rewardsGiven[k]);
    BPF.save.write('result');
    return out;
  };

  /* 조건 판정 */
  P.check = function (c) {
    const d = S();
    switch (c.type) {
      case 'plays': return d.stats.totalPlays >= c.n;
      case 'clears': return BPF.save.clearedCount() >= c.n;
      case 'clear': return d.best[c.game].clears > 0;
      case 'grade': return d.best[c.game].clears >= P.TRY_OK || (d.best[c.game].clears > 0 && P.gradeAtLeast(d.best[c.game].grade, c.grade));
      case 'cert': return !!d.certs[c.id];
      case 'petStage': return BPF.save.adoptedPets().filter(p => d.pets[p].stage >= c.stage).length >= c.n;
      case 'petStat': { const p = BPF.save.pet; return !!p && p.stats[c.stat] >= c.n; }
      case 'quest': return !!d.quests.done[c.id];
      case 'multi': return c.list.every(P.check);
    }
    return false;
  };
  P.condText = function (c) {
    const G = id => BPF_DATA.games.find(g => g.id === id).title;
    switch (c.type) {
      case 'plays': return `미니게임 ${c.n}회 플레이`;
      case 'clear': return `${G(c.game)} 클리어`;
      case 'grade': return `${G(c.game)} ${c.grade}등급 이상(또는 ${P.TRY_OK}번 클리어)`;
      case 'petStat': return `동반 동물 ${{ love: '애정', health: '건강', charm: '매력', know: '지식' }[c.stat]} ${c.n} 이상`;
      case 'multi': return c.list.map(P.condText).join(' + ');
    }
    return c.text || '';
  };

  /* 마을 단계 */
  P.villageReqs = function (stage) {
    const V = BPF_DATA.village[stage];
    if (!V || !V.req) return [];
    const d = S();
    return V.req.map(r => {
      const now = r.type === 'clears' ? BPF.save.clearedCount() : r.type === 'petStage' ? BPF.save.adoptedPets().filter(p => d.pets[p].stage >= r.stage).length : null;
      return { type: r.type, stage: r.stage, n: r.n, text: r.text + (now != null ? `  (${Math.min(now, r.n)}/${r.n})` : ''), done: P.check(r) };
    });
  };
  P.canUpgrade = function () {
    const d = S(); if (d.villageStage >= 5) return false;
    return P.villageReqs(d.villageStage + 1).every(r => r.done);
  };
  P.upgradeVillage = function () {
    const d = S(); if (!P.canUpgrade()) return false;
    d.villageStage++; P.lastUnlocked = BPF.save.ensureUnlocks(); BPF.save.write('village'); return true;
  };
  P.slots = () => BPF_DATA.village[S().villageStage].slots;
  P.availableQuests = function () {
    const d = S();
    return BPF_DATA.quests.filter(q => q.stage === d.villageStage); // 지금 단계 의뢰만
  };
  P.completeQuest = function (q) {
    const d = S();
    if (d.quests.done[q.id] || !P.check(q.cond)) return false;
    d.quests.done[q.id] = true; BPF.save.addRes(q.reward); BPF.save.write('quest'); return true;
  };
  P.pendingQuestCount = function () {
    const d = S();
    return P.availableQuests().filter(q => !d.quests.done[q.id] && P.check(q.cond)).length;
  };

  /* 동물 성장 */
  P.missionDone = function (petId, key) {
    const m = BPF_DATA.pets[petId][key]; const d = S();
    if (!m) return true;
    return d.best[m.game].clears >= P.TRY_OK || (d.best[m.game].clears > 0 && P.gradeAtLeast(d.best[m.game].grade, m.grade));
  };
  P.evolveCheck = function (petId) {
    const pet = S().pets[petId];
    if (!pet.adopted || pet.stage >= 5) return { ok: false, items: [] };
    const G = BPF_DATA.growth[pet.stage + 1];
    const items = [{ k: 'xp', text: `경험치 ${Math.min(pet.xp, G.xp)}/${G.xp}`, done: pet.xp >= G.xp }];
    const nm = { love: '애정', health: '건강', charm: '매력', know: '지식' };
    Object.keys(G.req).forEach(k => items.push({ k, text: `${nm[k]} ${Math.min(Math.round(pet.stats[k]), G.req[k])}/${G.req[k]}`, done: pet.stats[k] >= G.req[k] }));
    if (G.mission) items.push({ k: 'mission', game: BPF_DATA.pets[petId][G.mission].game, text: (G.mission === 'mission4' ? '전용 의뢰: ' : '엔딩 임무: ') + BPF_DATA.pets[petId][G.mission].text + ` (또는 ${P.TRY_OK}번 클리어)`, done: P.missionDone(petId, G.mission) });
    return { ok: items.every(i => i.done), items };
  };
  P.evolve = function (petId) {
    const pet = S().pets[petId];
    if (!P.evolveCheck(petId).ok) return false;
    pet.stage++;
    if (!pet.seenStages.includes(pet.stage)) pet.seenStages.push(pet.stage);
    if (pet.stage === 5) { pet.ended = true; S().endings[petId] = true; }
    BPF.save.write('evolve');
    return true;
  };

  /* 돌보기: 모든 성장 재료(먹이·연구키트·장식)는 미니게임 클리어로만 얻는다.
     쓰다듬기는 무료지만 애정 20까지만 오르므로 미니게임 없이 성장할 수 없다. */
  P.ACTIONS = {
    feed: { name: '먹이 주기', stat: 'health', amt: 12, extra: { love: 4 }, res: 'food', resName: '먹이', ga: '가', icon: '🍖' },
    study: { name: '연구 놀이', stat: 'know', amt: 12, xp: 25, res: 'research', resName: '연구키트', ga: '가', icon: '🔬' },
    decorate: { name: '꾸미기', stat: 'charm', amt: 12, extra: { love: 3 }, res: 'decor', resName: '장식', ga: '이', icon: '🎀' },
    pet: { name: '쓰다듬기', stat: 'love', amt: 1, cap: 20, res: null, icon: '💗' }
  };
  P.RES_FROM = function (res) {
    // 열린 게임을 먼저 알려 준다(잠긴 게임만 알려 주면 학생이 헤맨다)
    const all = BPF_DATA.games.filter(g => g.reward[res]);
    const open = all.filter(g => BPF.save.isUnlocked(g.id));
    return (open.length ? open : all).map(g => g.short);
  };
  P.interact = function (petId, act) {
    const d = S(), pet = d.pets[petId], A = P.ACTIONS[act];
    const nm = { love: '애정', health: '건강', charm: '매력', know: '지식' };
    const ga = { love: '이', health: '이', charm: '이', know: '이' };
    if (!A.res) {
      if (pet.stats.love >= A.cap) return { ok: true, soft: true, msg: `${josa(pet.name, '이', '가')} 좋아해요! (쓰다듬기로는 애정이 ${A.cap}까지만 올라요. 미니게임 재료로 돌봐 주세요)` };
      pet.stats.love = Math.min(A.cap, pet.stats.love + A.amt); BPF.save.write('care');
      return { ok: true, msg: `쓰다듬기! 애정 +${A.amt}` };
    }
    // 건강·매력이 가득 차도 애정이 모자라면 계속 돌볼 수 있다(애정을 올릴 방법이 사라져 성장이 막히던 문제)
    if (pet.stats[A.stat] >= 100 && !A.xp && !(A.extra && pet.stats.love < 100)) return { ok: false, msg: `${nm[A.stat]}${ga[A.stat]} 이미 가득 찼어요!` };
    if ((d.res[A.res] || 0) <= 0) return { ok: false, need: A.res, msg: `${A.resName}${A.ga} 없어요! 이 미니게임을 클리어하면 얻어요: ${P.RES_FROM(A.res).join(', ')}` };
    d.res[A.res]--;
    pet.stats[A.stat] = Math.min(100, pet.stats[A.stat] + A.amt);
    if (A.extra) Object.keys(A.extra).forEach(k => pet.stats[k] = Math.min(100, pet.stats[k] + A.extra[k]));
    if (A.xp) pet.xp = Math.min(P.MAX_XP, pet.xp + A.xp);
    BPF.save.write('care');
    return { ok: true, msg: `${A.name}! ${nm[A.stat]} +${A.amt}${A.extra ? ', 애정 +' + (A.extra.love || 0) : ''}${A.xp ? ', 경험치 +' + A.xp : ''} (${A.resName} 1개 사용)` };
  };

  /* 다음에 할 일 안내 — 무엇을 해야 할지 몰라 멈추지 않게, 항상 지금 할 수 있는 일 하나를 알려 준다
     반환: { text, go, params, building, game } */
  const title = id => BPF_DATA.games.find(g => g.id === id).title;
  const josa = (w, a, b) => { const c = w.charCodeAt(w.length - 1) - 0xAC00; return w + (c >= 0 && c < 11172 && c % 28 ? a : b); };
  P.josa = josa;
  const STAT_RES = { health: 'food', know: 'research', charm: 'decor', love: 'food' };
  P.nextGoal = function () {
    const d = S(), mine = BPF.save.adoptedPets();
    const play = (id, text) => ({ text, go: 'play', params: { id }, building: 'center', game: id });
    const open = BPF_DATA.games.filter(g => BPF.save.isUnlocked(g.id)).map(g => g.id);
    if (!mine.length) return { text: '함께할 동물을 입양해요', go: 'adopt', params: { back: 'village' }, building: 'farm' };
    if (P.pendingQuestCount()) return { text: '연구소에서 끝낸 의뢰를 보고해요', go: 'lab', params: {}, building: 'institute' };
    if (P.canUpgrade()) return { text: '연구소를 승급할 수 있어요!', go: 'lab', params: {}, building: 'institute' };
    if (d.villageStage >= 5) return d.endings.village ? { text: '바이오빌리지 완성! 최고 등급에 도전해요', go: 'gamecenter', params: {}, building: 'center', free: true } : { text: '축제 광장에서 축제를 열어요!', go: 'festival', params: {}, building: 'plaza' };
    const evo = mine.find(p => P.evolveCheck(p).ok);
    if (evo) return { text: `농장에서 ${josa(d.pets[evo].name, '이', '가')} 성장할 수 있어요!`, go: 'farm', params: { pet: evo }, building: 'farm' };
    if (mine.length < P.slots() && mine.length < 4) return { text: '새 동물을 입양할 수 있어요', go: 'adopt', params: { back: 'farm' }, building: 'farm' };
    const reqs = P.villageReqs(d.villageStage + 1).filter(r => !r.done);
    const fresh = open.filter(g => d.best[g].clears === 0);
    if (reqs.some(r => r.type === 'clears') && fresh.length) return play(fresh[0], `새 미니게임 도전: ${title(fresh[0])}`);
    const pr = reqs.find(r => r.type === 'petStage');
    if (pr) {
      // 목표 단계에 가장 가까운 동물부터
      const t = mine.filter(p => d.pets[p].stage < pr.stage).sort((a, b) => d.pets[b].stage - d.pets[a].stage || d.pets[b].xp - d.pets[a].xp)[0];
      if (t) {
        const nm = d.pets[t].name, miss = P.evolveCheck(t).items.filter(i => !i.done), names = { food: '먹이', research: '연구키트', decor: '장식' };
        const st = miss.filter(i => STAT_RES[i.k]);
        const can = st.find(i => d.res[STAT_RES[i.k]] > 0 || (i.k === 'love' && (d.res.decor > 0 || d.pets[t].stats.love < 20)));
        if (can) return { text: `농장에서 ${josa(nm, '을', '를')} 돌봐 주세요`, go: 'farm', params: { pet: t }, building: 'farm' };
        const m = miss.find(i => i.k === 'mission');
        if (m && open.includes(m.game)) return play(m.game, `${nm}의 임무: ${title(m.game)}`);
        if (st.length) { const res = STAT_RES[st[0].k], g = BPF.pickStable(open.filter(x => BPF_DATA.games.find(G => G.id === x).reward[res]), d.stats.totalPlays); if (g) return play(g, `${names[res]} 얻기: ${title(g)}`); }
        const g = BPF.pickStable(open, d.stats.totalPlays); return play(g, `${nm} 경험치 쌓기: ${title(g)}`);
      }
    }
    const q = P.availableQuests().find(q => !d.quests.done[q.id]);
    if (q) { const list = q.cond.list || [q.cond], c = list.find(c => !P.check(c)); if (c && c.game) return play(c.game, `의뢰 「${q.title}」: ${title(c.game)}`); }
    return { text: '미니게임으로 연구를 이어 가요', go: 'gamecenter', params: {}, building: 'center' };
  };
  BPF.pickStable = (arr, n) => arr.length ? arr[n % arr.length] : null;
})();
