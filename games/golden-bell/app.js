/* 도전! 골든벨 — 진행 로직 */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const TEACHER_PASSWORD = 'tech30';
  const SC = GBScene, SND = GBSound;
  const params = new URLSearchParams(location.search);
  const EMOTES = [
    { k: 'wave', e: '👋', n: '인사' }, { k: 'jump', e: '🦘', n: '점프' }, { k: 'clap', e: '👏', n: '박수' },
    { k: 'dance', e: '💃', n: '춤' }, { k: 'heart', e: '💖', n: '하트' }, { k: 'cheer', e: '🙌', n: '만세' }
  ];
  const EMO = Object.assign({ think: '🤔', bow: '🙇' }, Object.fromEntries(EMOTES.map(x => [x.k, x.e])));
  const TIMES = [20, 30, 45, 60, 90];
  const PHASE_KO = { lobby: '대기', question: '문제 풀이', judging: '마감', reveal: '채점 중', graded: '채점 완료', end: '게임 끝' };
  const LS = {
    get(k, d) { try { const v = localStorage.getItem('kjgb.' + k); return v == null ? d : JSON.parse(v); } catch (_) { return d; } },
    set(k, v) { try { localStorage.setItem('kjgb.' + k, JSON.stringify(v)); } catch (_) {} },
    del(k) { try { localStorage.removeItem('kjgb.' + k); } catch (_) {} }
  };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const rnd = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  const S = {
    role: null, id: null, name: '', look: { c: 5, h: 0, g: 0, t: 0 }, room: '',
    net: null, game: null, players: new Map(), boards: new Map(), cheers: new Map(), views: new Map(),
    offset: 0, camMode: 'follow', myBoard: null, connKey: new Map(),
    settings: Object.assign({ dur: 30, safe: true, last: true, cheerEvery: 3, cheerTop: 1 }, LS.get('settings', {})),
    known: new Set(), seen: new Map(), cheered: {},
    log: [], used: new Set(), keys: {}, tap: null, connected: false, gm: {}, lastSec: -1, dirty: true
  };
  const NOW = () => Date.now() + S.offset;
  const isHost = () => S.role === 'teacher';
  const students = () => [...S.players.values()].filter(p => !p.t);
  const online = () => students().filter(p => p.on);
  const isOut = (g, id) => g.mode === 'out' && !!g.out[id];
  const alive = () => online().filter(p => !isOut(S.game, p.id));
  const isStage = () => S.role === 'stage';
  const baseCam = () => S.role === 'student' ? 'follow' : 'overview';
  /* 학생·무대에 보내는 게임 상태: 채점이 끝나기 전에는 정답·해설을 빼요 */
  const pubG = g => Object.assign({}, g, { cheerEvery: S.settings.cheerEvery | 0 }, ['question', 'judging', 'reveal'].includes(g.phase) ? { ans: '', exp: '' } : {});
  function blankGame(mode) {
    return { mode, nextMode: mode, phase: 'lobby', round: 0, q: '', ans: '', exp: '', dur: 30, endAt: 0, out: {}, lastOut: {}, marks: {}, scores: {}, allSafe: false, part: [], winners: null, winnerIds: {}, rank: [], autoEndAt: 0, cp: {}, cpTick: 0, cmarks: {}, rev: null };
  }

  /* =========================================================
     첫 화면
     ========================================================= */
  const prof = LS.get('profile', {});
  if (prof.name) $('inName').value = prof.name;
  if (prof.num) $('inNum').value = prof.num;
  if (prof.look) S.look = Object.assign(S.look, prof.look);
  if (params.get('room')) $('inRoom').value = params.get('room').replace(/\D/g, '').slice(0, 4);
  else if (prof.room) $('inRoom').value = prof.room;

  function chipRow(el, list, key, swatch) {
    el.innerHTML = '';
    list.forEach((v, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      if (swatch) { b.className = 'sw'; b.style.background = v; b.title = '색 ' + (i + 1); } else b.textContent = v;
      if (S.look[key] === i) b.classList.add('on');
      b.onclick = () => { S.look[key] = i; chipRow(el, list, key, swatch); SC.preview($('pv'), S.look); SND.sfx('click'); };
      el.appendChild(b);
    });
  }
  function buildDress() {
    chipRow($('optColor'), SC.COLORS, 'c', true);
    chipRow($('optHair'), SC.HAIRS, 'h');
    chipRow($('optGlass'), SC.GLASSES, 'g');
    chipRow($('optTie'), SC.TIES, 't');
    SC.preview($('pv'), S.look);
  }
  buildDress();

  function setTab(t) {
    $('tabStu').classList.toggle('on', t === 'stu'); $('tabTch').classList.toggle('on', t === 'tch');
    $('formStu').hidden = t !== 'stu'; $('formTch').hidden = t !== 'tch';
    if (t === 'tch') {
      const sv = LS.get('host', null);
      const ok = sv && Date.now() - sv.savedAt < 3 * 3600e3 && sv.room;
      $('resumeBox').hidden = !ok;
      if (ok) $('resumeTxt').textContent = `방금 진행하던 방 ${sv.room} 이어서 열기 (학생 ${sv.players.filter(p => !p.t).length}명 · Q${sv.game.round})`;
      setTimeout(() => $('inPw').focus(), 50);
    }
  }
  $('tabStu').onclick = () => setTab('stu');
  $('tabTch').onclick = () => setTab('tch');
  if (params.has('teacher')) setTab('tch');
  $('inRoom').addEventListener('input', e => { e.target.value = e.target.value.replace(/\D/g, '').slice(0, 4); });
  $('inNum').addEventListener('input', e => { e.target.value = e.target.value.replace(/\D/g, '').slice(0, 2); });
  $('inName').addEventListener('keydown', e => { if (e.key === 'Enter') $('btnJoin').click(); });
  $('inRoom').addEventListener('keydown', e => { if (e.key === 'Enter') $('inName').focus(); });
  $('inPw').addEventListener('keydown', e => { if (e.key === 'Enter') $('btnTeacher').click(); });

  /* =========================================================
     학생 입장
     ========================================================= */
  $('btnJoin').onclick = async () => {
    const room = $('inRoom').value.trim(), name = $('inName').value.trim().replace(/\s+/g, ' ');
    $('errS').textContent = '';
    if (!/^\d{4}$/.test(room)) return $('errS').textContent = '방 코드 4자리를 입력해 주세요';
    if (!name) return $('errS').textContent = '이름을 입력해 주세요';
    if (!GBNet.available()) return $('errS').textContent = '연결 도구를 불러오지 못했어요. 새로고침해 주세요.';
    const num = parseInt($('inNum').value, 10) || 0;
    LS.set('profile', { name, look: S.look, room, num: num || '' });
    S.num = num;
    let sid = sessionStorage.getItem('kjgb.sid.' + room);
    if (!sid) { sid = 's' + Math.random().toString(36).slice(2, 10); sessionStorage.setItem('kjgb.sid.' + room, sid); }
    Object.assign(S, { role: 'student', id: sid, name, room });
    $('btnJoin').disabled = true; $('btnJoin').textContent = '연결하는 중…';
    const net = GBNet.client();
    S.net = net;
    net.onMessage(onClientMsg);
    net.onClose(onClientClosed);
    try {
      await net.connect(room);
      enterGame();
      sendHi();
    } catch (e) {
      S.role = null; S.net = null;
      $('errS').textContent = e === 'noroom' ? '방을 찾을 수 없어요. 방 코드를 확인해 주세요.' : e === 'timeout' ? '연결이 오래 걸려요. 인터넷(와이파이)을 확인하고 다시 눌러 주세요.' : '연결하지 못했어요 (' + e + '). 다시 눌러 주세요.';
    }
    $('btnJoin').disabled = false; $('btnJoin').textContent = '강당으로 입장! 🔔';
  };
  function sendHi() { S.net.send(isStage() ? { k: 'hi', viewer: 1, id: S.id } : { k: 'hi', id: S.id, n: S.name, l: S.look, num: S.num || 0 }); }

  let reconnTimer = 0, reconnStart = 0;
  function onClientClosed() {
    if ((S.role !== 'student' && !isStage()) || S.leaving) return;
    S.connected = false;
    showConn('📶 연결이 끊겼어요<br><small>다시 연결하는 중…</small>');
    reconnStart = reconnStart || Date.now();
    clearTimeout(reconnTimer);
    reconnTimer = setTimeout(tryReconnect, 1500);
  }
  async function tryReconnect() {
    if ((S.role !== 'student' && !isStage()) || S.leaving) return;
    if (S.role === 'student' && Date.now() - reconnStart > 120e3) { showConn('📶 선생님 방에 다시 연결하지 못했어요<br><button id="connBack" class="big gold">첫 화면으로</button>'); $('connBack').onclick = () => location.reload(); return; }
    try { await S.net.connect(S.room); S.net.reset && S.net.reset(); sendHi(); reconnStart = 0; }
    catch (e) { reconnTimer = setTimeout(tryReconnect, 2500); }
  }
  setInterval(() => { if (S.net && S.connected && (S.role === 'student' || isStage()) && !S.leaving) { try { S.net.send({ k: 'pi' }); } catch (_) {} } }, 4000);
  function showConn(html) { $('conn').innerHTML = html; $('conn').hidden = !html; }

  function onClientMsg(m) {
    if (!m || typeof m !== 'object') return;
    switch (m.k) {
      case 'welcome': {
        S.offset = m.now - Date.now();
        S.connected = true; showConn('');
        mergePlayers(m.players, true);
        S.cheers = new Map(Object.entries(m.cheers || {}));
        applyGame(m.g);
        for (const b of m.boards || []) if (b.r === S.game.round) S.boards.set(b.id, b);
        if (m.mine && m.mine.r === S.game.round && S.myBoard && S.myBoard.r === m.mine.r && !S.myBoard.strokes.length) {
          S.myBoard.img = m.mine.img; S.myBoard.txt = m.mine.txt || ''; S.myBoard.done = !!m.mine.done;
        }
        if (!S.welcomed) { S.welcomed = true; SND.sfx('join'); toast(isStage() ? '📺 무대 화면이 연결됐어요 · 화면을 한 번 누르면 소리가 나요' : `${S.name}, 강당에 온 걸 환영해요! 🔔`); }
        afterBoards();
        break;
      }
      case 'g': { const off = m.now - Date.now(); S.offset = Math.abs(off - S.offset) > 400 ? off : S.offset * .8 + off * .2; applyGame(m.g); break; }
      case 'pl': mergePlayers(m.p, false); break;
      case 'bd': if (S.game && m.r === S.game.round) { S.boards.set(m.id, m); afterBoards(); } break;
      case 'ch': if (m.id === '*') S.cheers.clear(); else if (m.d) S.cheers.set(m.id, m.d); else S.cheers.delete(m.id); break;
      case 'nt': showNotice(m.txt); break;
      case 'goseat': S.goSeat = true; break;
      case 'kick': closedScreen('🙇 선생님이 방에서 내보냈어요', '다시 들어오려면 선생님께 물어보세요.'); break;
      case 'close': closedScreen('👋 선생님이 방을 닫았어요', '오늘도 수고했어요! 잠시 후 첫 화면으로 돌아가요.'); break;
    }
  }
  function mergePlayers(list, first) {
    const seen = new Set();
    for (const d of list || []) {
      seen.add(d.id);
      const p = S.players.get(d.id);
      if (d.id === S.id && p && !first) { Object.assign(p, d, { x: p.x, z: p.z, ry: p.ry, e: p.e, et: p.et }); continue; }
      if (p) Object.assign(p, d); else S.players.set(d.id, Object.assign({}, d));
    }
    for (const id of [...S.players.keys()]) if (!seen.has(id)) S.players.delete(id);
    S.me = S.players.get(S.id) || S.me;
  }
  function closedScreen(title, txt) {
    S.leaving = true;
    $('closedTitle').textContent = title; $('closedTxt').textContent = txt; $('closed').hidden = false;
    try { S.net.dispose(); } catch (_) {}
    setTimeout(() => location.reload(), 4000);
  }

  /* =========================================================
     교사 입장 (이 브라우저가 방이 됩니다)
     ========================================================= */
  $('btnTeacher').onclick = async () => {
    $('errT').textContent = '';
    if ($('inPw').value !== TEACHER_PASSWORD) return $('errT').textContent = '비밀번호가 맞지 않아요';
    if (!GBNet.available()) return $('errT').textContent = '연결 도구를 불러오지 못했어요. 새로고침해 주세요.';
    const mode = document.querySelector('input[name=mode]:checked').value;
    const sv = LS.get('host', null);
    const resume = !$('resumeBox').hidden && $('inResume').checked && sv;
    $('btnTeacher').disabled = true; $('btnTeacher').textContent = '방을 여는 중…';
    S.role = 'teacher'; S.id = 'T';
    let room = resume ? sv.room : String(1000 + Math.floor(Math.random() * 9000));
    let lastErr = '';
    for (let tries = 0; tries < 6; tries++) {
      const net = GBNet.host();
      net.onMessage(onHostMsg); net.onLeave(onHostLeave);
      net.onStatus(s => { $('netChip').hidden = s === 'ok'; $('netChip').textContent = '⚠️ 연결 서버 재접속 중'; });
      try { await net.open(room); S.net = net; break; }
      catch (e) {
        lastErr = e;
        if (e !== 'unavailable-id') break;
        if (resume) await new Promise(r => setTimeout(r, 2500));
        else room = String(1000 + Math.floor(Math.random() * 9000));
      }
    }
    $('btnTeacher').disabled = false; $('btnTeacher').textContent = '교사로 입장 👩‍🏫';
    if (!S.net) {
      S.role = null;
      $('errT').textContent = lastErr === 'unavailable-id' ? '같은 방이 아직 열려 있어요. 다른 탭을 닫고 잠시 뒤 다시 시도하거나, “이어서 열기”를 끄고 들어오세요.'
        : '연결 서버에 접속하지 못했어요. 인터넷 연결을 확인해 주세요. (' + lastErr + ')';
      return;
    }
    S.room = room;
    if (resume) {
      S.game = sv.game;
      for (const p of sv.players) { if (p.t) S.players.set(p.id, Object.assign(p, { on: true })); else S.known.add(p.id); }
      S.cheers = new Map(Object.entries(sv.cheers || {}));
      S.log = sv.log || [];
      if (['question', 'judging', 'reveal'].includes(S.game.phase)) S.game = Object.assign({}, S.game, { phase: 'graded', marks: {}, lastOut: {}, allSafe: false, autoEndAt: 0 });
    } else {
      S.game = blankGame(mode);
      S.players.set('T', { id: 'T', n: '선생님', t: 1, l: { c: 8, h: 0, g: 1, t: 1 }, x: SC.L.teacher.x, z: SC.L.teacher.z, ry: 0, on: true, seat: -1 });
    }
    S.me = S.players.get('T');
    document.body.classList.add('teacher');
    enterGame();
    applyGame(S.game, true);
    renderLog();
    setupJoinPanel();
    openPanel('pJoin');
    setInterval(hostTick, 200);
    setInterval(saveHost, 2500);
    addEventListener('beforeunload', saveHost);
  };

  function saveHost() {
    if (!isHost() || S.closing) return;
    LS.set('host', { room: S.room, game: S.game, players: [...S.players.values()].filter(p => !p.bot).map(p => Object.assign({}, p)), cheers: Object.fromEntries(S.cheers), log: S.log.slice(-60), savedAt: Date.now() });
  }

  function hostSend(key, m) { S.net.send(key, m); }
  function bcast(m, except) { S.net.broadcast(m, except); }
  function setGame(g) {
    S.game = g;
    bcast({ k: 'g', g: pubG(g), now: Date.now() });
    applyGame(g);
  }
  function pubPlayers() {
    const subs = S.game.phase === 'question' || S.game.phase === 'judging';
    return [...S.players.values()].map(p => {
      const b = subs ? S.boards.get(p.id) : null;
      return { id: p.id, n: p.n, l: p.l, x: Math.round(p.x * 100) / 100, z: Math.round(p.z * 100) / 100, ry: Math.round((p.ry || 0) * 100) / 100, e: p.e || '', et: p.et || 0, seat: p.seat, num: p.num || 0, on: !!p.on, t: p.t ? 1 : 0, bot: p.bot ? 1 : 0, f: b && (b.img || b.txt) ? 1 : 0, d: b && b.done ? 1 : 0 };
    });
  }
  function boardList() { return [...S.boards.entries()].map(([id, b]) => ({ id, r: b.r, img: b.img, txt: b.txt })); }

  function freeSeat() {
    const used = new Set(students().map(p => p.seat));
    let i = 0; while (used.has(i)) i++; return i;
  }
  /* 출석 번호 자리: 번호-1 자리를 주고, 그 자리에 나간 학생이 있으면 그 학생을 빈자리로 옮겨요 */
  function claimSeat(id, num, cur) {
    if (num > 0) {
      const want = num - 1, holder = students().find(q => q.seat === want && q.id !== id);
      if (!holder) return want;
      if (!holder.on || holder.bot) { const me = S.players.get(id); if (me) me.seat = want; holder.seat = -1; holder.seat = freeSeat(); if (holder.on) holder.goSeat = 1; return want; }
    }
    if (cur >= 0) return cur;
    const p = S.players.get(id); if (p) p.seat = -1;
    return freeSeat();
  }
  function onHostMsg(key, m) {
    if (!m || typeof m !== 'object') return;
    S.seen.set(key, Date.now());
    if (m.k === 'pi') return;
    const g = S.game;
    if (m.k === 'hi' && m.viewer) {
      /* 📺 무대 화면: 캐릭터 없이 보기만 해요 */
      S.connKey.set(key, '@stage');
      const showBoards = ['reveal', 'graded', 'end'].includes(S.game.phase);
      hostSend(key, { k: 'welcome', g: pubG(S.game), now: Date.now(), players: pubPlayers(), cheers: Object.fromEntries(S.cheers), boards: showBoards ? boardList() : [], mine: null });
      addLog('📺 무대 화면 연결'); toast('📺 무대 화면이 연결됐어요 (소리가 겹치면 이 화면의 🔊를 꺼 주세요)');
      return;
    }
    if (m.k === 'hi') {
      const id = String(m.id || '').slice(0, 20), n = String(m.n || '').slice(0, 8).trim() || '학생';
      if (!id || id === 'T') return;
      for (const [k, v] of S.connKey) if (v === id && k !== key) { S.connKey.delete(k); S.net.drop(k); }
      S.connKey.set(key, id);
      let p = S.players.get(id);
      const look = sanitizeLook(m.l);
      const num = clamp(parseInt(m.num, 10) || 0, 0, 99);
      const back = !p && S.known.has(id); S.known.add(id);
      if (p) { Object.assign(p, { n, l: look, on: true }); if (num && num !== p.num) { p.num = num; p.seat = claimSeat(id, num, p.seat); } addLog(`🔁 ${esc(n)} 다시 연결`); }
      else {
        p = { id, n, l: look, num, ry: Math.PI, on: true, seat: -1 };
        S.players.set(id, p);
        p.seat = claimSeat(id, num, -1);
        addLog(back ? `🔁 ${esc(n)} 다시 입장` : `🙋 ${esc(n)} 입장`);
        toast(back ? `🔁 ${n} 다시 입장` : `🙋 ${n} 입장`);
        SND.sfx('join');
        if (back) { if (g.phase === 'question' && !isOut(g, id) && !g.part.includes(id)) setGame(Object.assign({}, g, { part: g.part.concat(id) })); }
        else if (g.phase !== 'lobby' && g.phase !== 'end') {
          const early = g.round === 1 && g.phase === 'question';
          if (g.mode === 'out' && !early) setGame(Object.assign({}, g, { out: Object.assign({}, g.out, { [id]: 1 }) }));
          else if (g.phase === 'question' && !g.part.includes(id)) setGame(Object.assign({}, g, { part: g.part.concat(id) }));
        }
      }
      if (!isOut(S.game, id) || S.game.phase === 'lobby' || S.game.phase === 'end') { const sp = SC.seatPos(p.seat, seatN()); p.x = sp.x; p.z = sp.z; p.ry = Math.PI; }
      else { const cp = SC.cheerPos(outIndex(id)); p.x = cp.x; p.z = cp.z; p.ry = Math.PI; }
      const showBoards = ['reveal', 'graded', 'end'].includes(S.game.phase);
      const mine = S.boards.get(id);
      hostSend(key, { k: 'welcome', g: pubG(S.game), now: Date.now(), players: pubPlayers(), cheers: Object.fromEntries(S.cheers), boards: showBoards ? boardList() : [], mine: mine ? { r: mine.r, img: mine.img, txt: mine.txt, done: mine.done } : null });
      S.dirty = true;
      return;
    }
    const id = S.connKey.get(key); if (!id || id === '@stage') return;
    const p = S.players.get(id); if (!p) return;
    switch (m.k) {
      case 'pos':
        if (Number.isFinite(m.x) && Number.isFinite(m.z)) { p.x = clamp(m.x, -17, 17); p.z = clamp(m.z, -8, 24); p.ry = Number.isFinite(m.ry) ? m.ry : p.ry; S.dirty = true; }
        break;
      case 'em': if (EMO[m.e]) { p.e = m.e; p.et = NOW(); S.dirty = true; markCheer(id); } break;
      case 'bd': {
        if (m.r !== g.round || !(g.phase === 'question' || g.phase === 'judging')) return;
        const cheerAns = isOut(g, id);
        const img = typeof m.img === 'string' && m.img.startsWith('data:image/') && m.img.length < 120000 ? m.img : null;
        S.boards.set(id, { r: m.r, img, txt: String(m.txt || '').slice(0, 30), done: !!m.done });
        if (!cheerAns && !g.part.includes(id)) setGame(Object.assign({}, g, { part: g.part.concat(id) }));
        S.dirty = true;
        if (!$('gal').hidden) renderGallery();
        break;
      }
      case 'ch': {
        const img = typeof m.img === 'string' && m.img.startsWith('data:image/') && m.img.length < 120000 ? m.img : null;
        const d = img || m.txt ? { img, txt: String(m.txt || '').slice(0, 30) } : null;
        if (d) { S.cheers.set(id, d); markCheer(id); } else S.cheers.delete(id);
        bcast({ k: 'ch', id, d });
        break;
      }
      case 'bye': onHostLeave(key); break;
    }
  }
  function onHostLeave(key) {
    const id = S.connKey.get(key); if (!id) return;
    S.connKey.delete(key); S.seen.delete(key);
    if (id === '@stage') { addLog('📺 무대 화면 연결 끊김'); return; }
    if ([...S.connKey.values()].includes(id)) return; // 다른 연결로 이미 다시 들어와 있음
    /* 연결이 끊기면 바로 명단·자리에서 지워요 (점수·탈락 기록만 남겨 두었다가 다시 들어오면 이어서) */
    const p = S.players.get(id);
    if (p) addLog(`👋 ${esc(p.n)} 나감`);
    S.players.delete(id); delete S.gm[id];
    if (S.cheers.delete(id)) bcast({ k: 'ch', id, d: null });
    if (!$('gal').hidden) renderGallery();
    renderRoster();
    S.dirty = true;
  }
  function sanitizeLook(l) {
    l = l || {};
    const n = (v, max) => clamp(v | 0, 0, max - 1);
    return { c: n(l.c, SC.COLORS.length), h: n(l.h, SC.HAIRS.length), g: n(l.g, SC.GLASSES.length), t: n(l.t, SC.TIES.length) };
  }

  /* ---------- 진행 ---------- */
  function normAns(s) { return String(s || '').toLowerCase().replace(/[\s.,!?·'"()\-~]/g, ''); }
  function matches(txt, ans) { const t = normAns(txt); return !!t && String(ans || '').split('/').some(a => normAns(a) === t); }

  function askQuestion(q, a, e, dur, kind) {
    kind = kind === 'draw' ? 'draw' : 'quiz';
    let g = S.game;
    q = String(q || '').trim(); if (!q) return false;
    if (g.phase === 'question' || g.phase === 'judging') { toast('지금 문제가 진행 중이에요'); return false; }
    if (g.phase === 'reveal' && !confirm('아직 채점하지 않았어요. 채점 없이 다음 문제로 넘어갈까요?')) return false;
    if (g.phase === 'end') {
      if (!confirm('게임이 끝났어요. 새 게임(모두 부활·점수 0)으로 시작할까요?')) return false;
      g = resetGame();
    }
    const part = online().filter(p => !isOut(g, p.id)).map(p => p.id);
    if (g.mode === 'out' && !part.length && online().length) { alert('남은 도전자가 없어요. 패자부활이나 새 게임을 먼저 해 주세요.'); return false; }
    S.boards.clear(); S.gm = {};
    dur = dur || (kind === 'draw' ? Math.max(60, S.settings.dur) : S.settings.dur);
    S.used.add(q);
    setGame(Object.assign({}, g, { phase: 'question', kind, round: g.round + 1, q, ans: String(a || '').trim(), exp: String(e || '').trim(), dur, endAt: NOW() + dur * 1000 + 800, marks: {}, lastOut: {}, allSafe: false, part, winners: null, winnerIds: {}, rank: [], autoEndAt: 0, spot: null, cmarks: {} }));
    addLog(`${kind === 'draw' ? '🎨' : '📝'} <b>Q${S.game.round}</b> ${esc(q)} <small>(${dur}초)</small>`);
    planBots();
    closePanel();
    return true;
  }
  function stopTimer() { const g = S.game; if (g.phase === 'question') setGame(Object.assign({}, g, { endAt: NOW() })); }
  function addTime(sec) { const g = S.game; if (g.phase === 'question') setGame(Object.assign({}, g, { endAt: g.endAt + sec * 1000, dur: g.dur + sec })); }
  function markCheer(id) { const g = S.game; if (isOut(g, id) && ['question', 'judging', 'reveal'].includes(g.phase)) S.cheered[id] = g.round; }
  function cheerIds(g) { return g.mode !== 'out' ? [] : [...S.boards.keys()].filter(id => isOut(g, id) && S.players.has(id)); }
  function partIds(g) { const s = new Set(g.part); for (const id of S.boards.keys()) if (!isOut(g, id)) s.add(id); return [...s].filter(id => S.players.has(id)); }
  function reveal() {
    const g = S.game; if (g.phase !== 'judging' && g.phase !== 'question') return;
    S.gm = {};
    for (const id of partIds(g)) {
      const b = S.boards.get(id);
      S.gm[id] = !b || (!b.img && !b.txt) ? 0 : g.kind === 'draw' ? 1 : (b.txt && g.ans && matches(b.txt, g.ans) ? 1 : null);
    }
    for (const id of cheerIds(g)) { const b = S.boards.get(id); S.gm[id] = !b.img && !b.txt ? 0 : g.kind === 'draw' ? 1 : (b.txt && g.ans && matches(b.txt, g.ans) ? 1 : null); }
    for (const b of boardList()) bcast(Object.assign({ k: 'bd' }, b));
    setGame(Object.assign({}, g, { phase: 'reveal', part: partIds(g) }));
    openGallery();
  }
  function confirmGrade() {
    const g = S.game; if (g.phase !== 'reveal') return;
    const ids = partIds(g);
    const un = ids.filter(id => S.gm[id] == null);
    if (un.length && !confirm(`표시하지 않은 ${un.length}명은 ❌ 로 처리할까요?`)) return;
    const marks = {}; ids.forEach(id => marks[id] = S.gm[id] === 1 ? 1 : 0);
    const wrong = ids.filter(id => !marks[id]);
    let out = Object.assign({}, g.out), lastOut = {}, allSafe = false;
    const scores = Object.assign({}, g.scores);
    ids.forEach(id => { scores[id] = (scores[id] || 0) + marks[id]; });
    if (g.mode === 'out' && g.kind !== 'draw') {
      if (ids.length && wrong.length === ids.length && S.settings.safe) allSafe = true;
      else wrong.forEach(id => { out[id] = 1; lastOut[id] = 1; });
    }
    const ng = Object.assign({}, g, { phase: 'graded', marks, out, lastOut, scores, allSafe, autoEndAt: 0 });
    const left = online().filter(p => !isOut(ng, p.id)).length;
    // 📣 응원단: 같이 푼 답이 맞으면 +2, 응원(팻말·동작)에 참여하면 +1
    if (g.mode === 'out') {
      const cp = Object.assign({}, g.cp || {}), cmarks = {};
      for (const cid of cheerIds(g)) { cmarks[cid] = S.gm[cid] === 1 ? 1 : 0; cp[cid] = (cp[cid] || 0) + cmarks[cid] * 2; }
      for (const p of online()) if (isOut(g, p.id) && S.cheered[p.id] === g.round) cp[p.id] = (cp[p.id] || 0) + 1;
      Object.assign(ng, { cp, cmarks, cpTick: (g.cpTick || 0) + 1 });
      const every = S.settings.cheerEvery | 0;
      if (every > 0 && ng.cpTick >= every && cheerRevive(ng)) ng.cpTick = 0;
    }
    const left2 = online().filter(p => !isOut(ng, p.id)).length;
    if (g.mode === 'out' && g.kind !== 'draw' && S.settings.last && left2 <= 1 && ids.length > 0) ng.autoEndAt = NOW() + 5000;
    const ok = ids.length - wrong.length;
    addLog(`✅ Q${g.round} 채점: ${g.kind === 'draw' ? '🎨 칭찬' : '정답'} ${ok}명 / ${ids.length}명` + (g.mode === 'out' && g.kind !== 'draw' ? (allSafe ? ' · 😅 전원 생존' : ` · 탈락 ${wrong.length}명 · 생존 ${left2}명`) : ''));
    closeGallery();
    setGame(ng);
  }
  /* 👑 응원왕 부활: 응원 점수가 가장 높은 응원단 학생을 되살려요 (ng를 직접 고쳐요) */
  function cheerRevive(ng) {
    const cand = online().filter(p => isOut(ng, p.id) && (ng.cp[p.id] || 0) > 0).sort((a, b) => ng.cp[b.id] - ng.cp[a.id] || a.n.localeCompare(b.n, 'ko'));
    if (!cand.length) return false;
    const top = cand.slice(0, Math.max(1, S.settings.cheerTop | 0));
    const out = Object.assign({}, ng.out), lastOut = Object.assign({}, ng.lastOut), cp = Object.assign({}, ng.cp);
    top.forEach(p => { delete out[p.id]; delete lastOut[p.id]; cp[p.id] = 0; });
    Object.assign(ng, { out, lastOut, cp, rev: { ids: top.map(p => p.id), names: top.map(p => p.n), at: Date.now() } });
    addLog(`👑 응원왕 부활: ${esc(top.map(p => p.n).join(', '))}`);
    return true;
  }
  function cheerReviveNow() {
    const ng = Object.assign({}, S.game);
    if (!cheerRevive(ng)) { toast('응원 점수가 있는 응원단이 없어요'); return; }
    ng.cpTick = 0; if (ng.phase === 'end') Object.assign(ng, { phase: 'lobby', winners: null, winnerIds: {}, rank: [] });
    ng.autoEndAt = 0;
    setGame(ng);
  }
  function rankOf(g) {
    return online().map(p => ({ id: p.id, n: p.n, s: g.scores[p.id] || 0 })).sort((a, b) => b.s - a.s || a.n.localeCompare(b.n));
  }
  function endGame() {
    const g = S.game;
    let winners, rank = [];
    if (g.mode === 'out') {
      winners = online().filter(p => !isOut(g, p.id));
      rank = winners.map(p => ({ id: p.id, n: p.n, s: g.scores[p.id] || 0 }));
    } else {
      rank = rankOf(g);
      const top = rank.length ? rank[0].s : 0;
      winners = rank.filter(r => r.s === top && top > 0);
    }
    setGame(Object.assign({}, g, { phase: 'end', winners: winners.map(p => p.n), winnerIds: Object.fromEntries(winners.map(p => [p.id, 1])), rank: rank.slice(0, 30), autoEndAt: 0 }));
    addLog(`🏆 게임 종료: ${winners.length ? esc(winners.map(p => p.n).join(', ')) : '우승자 없음'}`);
  }
  function resetGame() {
    const g = S.game;
    S.boards.clear(); S.cheers.clear(); bcast({ k: 'ch', id: '*', d: null });
    const ng = Object.assign(blankGame(g.nextMode || g.mode), { dur: S.settings.dur });
    setGame(ng);
    addLog(`🔄 새 게임 (${ng.mode === 'out' ? '탈락형' : '점수형'})`);
    return ng;
  }
  function revive() {
    const g = S.game;
    const n = Object.keys(g.out).length;
    if (!n) { toast('응원단이 없어요'); return; }
    const ng = Object.assign({}, g, { out: {}, lastOut: {}, autoEndAt: 0 });
    if (g.phase === 'end') Object.assign(ng, { phase: 'lobby', winners: null, winnerIds: {}, rank: [] });
    setGame(ng);
    addLog(`✨ 패자부활 ${n}명`);
  }
  function setMode(m) {
    const g = S.game;
    if (g.phase === 'lobby' && g.round === 0) setGame(Object.assign({}, g, { mode: m, nextMode: m }));
    else setGame(Object.assign({}, g, { nextMode: m }));
    renderRun();
  }
  function reseat(kind) {
    const list = online();
    if (kind === 'shuffle') list.sort(() => Math.random() - .5);
    else if (kind === 'num') list.sort((a, b) => (a.num || 999) - (b.num || 999) || a.n.localeCompare(b.n, 'ko'));
    else list.sort((a, b) => a.n.localeCompare(b.n, 'ko'));
    if (kind === 'num') { const used = new Set(); list.forEach(p => { if (p.num && !used.has(p.num - 1)) { p.seat = p.num - 1; used.add(p.seat); } else p.seat = -1; }); list.forEach(p => { if (p.seat < 0) { let i = 0; while (used.has(i)) i++; p.seat = i; used.add(i); } }); }
    else list.forEach((p, i) => p.seat = i);
    bcast({ k: 'goseat' });
    const taken = new Set(list.map(p => p.seat)); let i = 0;
    for (const p of students()) if (!p.on) { while (taken.has(i)) i++; p.seat = i; taken.add(i); }
    S.dirty = true; toast({ shuffle: '🔀 자리를 섞었어요', num: '🔢 번호순으로 앉았어요', name: '🔤 이름순으로 앉았어요' }[kind]);
  }
  function kick(id) {
    const p = S.players.get(id); if (!p || !confirm(`${p.n} 학생을 내보낼까요?`)) return;
    for (const [k, v] of S.connKey) if (v === id) { hostSend(k, { k: 'kick' }); S.connKey.delete(k); S.net.drop(k); }
    S.players.delete(id); S.boards.delete(id); S.dirty = true; renderRoster();
  }
  function closeRoom() {
    if (!confirm('방을 닫을까요? 모든 학생이 첫 화면으로 돌아가요.')) return;
    S.closing = true;
    bcast({ k: 'close' });
    LS.del('host');
    setTimeout(() => { try { S.net.close(); } catch (_) {} location.reload(); }, 700);
  }

  let lastPl = 0;
  function hostTick() {
    const g = S.game, now = NOW(), wall = Date.now();
    for (const [key, id] of [...S.connKey]) {
      if (!S.seen.has(key)) S.seen.set(key, wall);
      else if (wall - S.seen.get(key) > 15000) { try { S.net.drop(key); } catch (_) {} onHostLeave(key); if (id !== '@stage') toast('📶 연결이 끊긴 학생을 명단에서 뺐어요'); }
    }
    if (g.phase === 'question') {
      if (now >= g.endAt) { setGame(Object.assign({}, g, { phase: 'judging' })); SND.sfx('lock'); setTimeout(reveal, 1600); }
      else if (g.endAt - now > 3500) {
        const ids = g.part.filter(id => S.players.get(id)?.on);
        if (ids.length && ids.every(id => S.boards.get(id)?.done)) { setGame(Object.assign({}, g, { endAt: now + 3000 })); toast('모두 다 썼어요! 3초 뒤 마감 ⏱'); }
      }
    } else if (g.phase === 'graded' && g.autoEndAt && now >= g.autoEndAt) endGame();
    if (performance.now() - lastPl > 140 && (S.dirty || performance.now() - lastPl > 2000)) { lastPl = performance.now(); S.dirty = false; bcast({ k: 'pl', p: pubPlayers() }); }
  }

  /* ---------- 봇(연습용) ---------- */
  const BOT_NAMES = ['민준', '서연', '도윤', '하은', '시우', '지아', '주원', '서윤', '하준', '지우', '예준', '수아', '유찬', '채원', '은우', '다인', '건우', '소율', '이안', '나은'];
  function addBots(n) {
    for (let i = 0; i < n; i++) {
      const id = 'bot' + Math.random().toString(36).slice(2, 8);
      const taken = new Set(students().map(p => p.n));
      let nm = '', k = 0;
      do { nm = '🤖' + BOT_NAMES[Math.floor(Math.random() * BOT_NAMES.length)] + (k > 30 ? k : ''); k++; } while (taken.has(nm));
      const p = { id, n: nm, bot: 1, on: true, l: { c: Math.floor(Math.random() * 10), h: Math.floor(Math.random() * 5), g: Math.floor(Math.random() * 3), t: Math.floor(Math.random() * 4) }, x: rnd(-12, 12), z: rnd(9, 12), ry: Math.PI, seat: freeSeat() };
      S.players.set(id, p);
      if (S.game.mode === 'out' && S.game.phase !== 'lobby' && S.game.round > 0) S.game.out[id] = 1;
    }
    S.dirty = true; setGame(Object.assign({}, S.game)); toast(`🤖 봇 ${n}명 입장`);
  }
  function clearBots() {
    for (const p of students()) if (p.bot) { S.players.delete(p.id); S.boards.delete(p.id); S.cheers.delete(p.id); }
    S.dirty = true; toast('봇을 모두 내보냈어요');
  }
  function botImage(text) {
    const c = document.createElement('canvas'); c.width = 320; c.height = 200;
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 320, 200);
    x.fillStyle = ['#111', '#1d4ed8', '#b91c1c', '#15803d'][Math.floor(Math.random() * 4)];
    x.translate(160, 100); x.rotate(rnd(-.12, .12));
    const fit = SC.fitText(x, text, 280, 170, [64, 50, 40, 30, 24], 700); x.font = `700 ${fit.s}px ${SC.FONT}`;
    x.textAlign = 'center'; x.textBaseline = 'middle'; SC.drawLines(x, fit, 0, 0);
    if (Math.random() < .4) { x.strokeStyle = x.fillStyle; x.lineWidth = 4; x.beginPath(); x.moveTo(-120, 70); x.quadraticCurveTo(0, 90, 120, 66); x.stroke(); }
    return c.toDataURL('image/jpeg', .7);
  }
  function botDoodle() {
    const c = document.createElement('canvas'); c.width = 320; c.height = 200;
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 320, 200); x.lineWidth = 5; x.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      x.strokeStyle = ['#111', '#2563eb', '#dc2626', '#16a34a', '#f59e0b', '#db2777'][Math.floor(Math.random() * 6)];
      x.beginPath();
      const t = Math.random();
      if (t < .4) x.arc(rnd(60, 260), rnd(50, 150), rnd(15, 50), 0, Math.PI * 2);
      else if (t < .7) x.rect(rnd(30, 200), rnd(30, 120), rnd(30, 90), rnd(20, 60));
      else { x.moveTo(rnd(20, 300), rnd(20, 180)); for (let k = 0; k < 4; k++) x.quadraticCurveTo(rnd(20, 300), rnd(20, 180), rnd(20, 300), rnd(20, 180)); }
      x.stroke();
    }
    return c.toDataURL('image/jpeg', .7);
  }
  const WRONG = ['모르겠어요', '음…', '기술', '에너지', '로봇', '컴퓨터', '발명', '정답!', '?', '디자인', '모터'];
  function planBots() {
    const g = S.game;
    for (const p of students()) if (p.bot) p.plan = !isOut(g, p.id) || Math.random() < .6 ? { at: NOW() + rnd(2000, Math.max(3000, g.dur * 700)) } : null;
  }
  function botTick(dt) {
    const g = S.game, now = NOW();
    for (const p of students()) {
      if (!p.bot) continue;
      const out = isOut(g, p.id);
      // 이동
      if (seated(g, p.id)) walkToSeat(p, dt);
      else if (out && g.phase !== 'lobby' && g.phase !== 'end') walkToCheer(p, dt);
      else {
        if (p.goSeat || !p.wt) { walkToSeat(p, dt); if (p.goSeat && Math.random() < dt * .05) p.goSeat = 0; if (!p.goSeat && Math.random() < dt * .03) p.wt = { x: rnd(-12, 12), z: rnd(-5, 13) }; }
        else if (moveToward(p, p.wt.x, p.wt.z, 3, dt)) p.wt = null;
      }
      // 답 쓰기
      if (g.phase === 'question' && p.plan && now > p.plan.at && !S.boards.has(p.id)) {
        const ans = (g.ans || '').split('/')[0].trim();
        const right = ans && Math.random() < .65;
        const word = right ? ans : WRONG[Math.floor(Math.random() * WRONG.length)];
        const typed = g.kind !== 'draw' && Math.random() < .5;
        if (g.kind === 'draw') { S.boards.set(p.id, { r: g.round, img: botDoodle(), txt: '', done: true }); S.dirty = true; if (!$('gal').hidden) renderGallery(); continue; }
        S.boards.set(p.id, { r: g.round, img: typed ? null : botImage(word), txt: typed ? word : (Math.random() < .3 ? word : ''), done: true });
        S.dirty = true;
        if (!$('gal').hidden) renderGallery();
      }
      if (out && !S.cheers.has(p.id) && Math.random() < dt * .2) {
        const d = { img: botImage(['화이팅!', '할 수 있어!', '최고!', '힘내 💪', '응원해요'][Math.floor(Math.random() * 5)]), txt: '' };
        S.cheers.set(p.id, d); bcast({ k: 'ch', id: p.id, d });
      }
      if (out && g.phase === 'question' && Math.random() < dt * .1) markCheer(p.id);
      if (Math.random() < dt * (g.phase === 'graded' ? .25 : .05)) { p.e = EMOTES[Math.floor(Math.random() * EMOTES.length)].k; p.et = now; S.dirty = true; }
    }
  }

  /* =========================================================
     게임 상태 반영(학생·교사 공통)
     ========================================================= */
  function applyGame(g, first) {
    const prev = S.game && !first ? S.game : { phase: 'none', round: -1, out: {}, mode: g.mode };
    const firstApply = !S.applied; S.applied = true;
    const P = firstApply ? { phase: 'none', round: -1, out: {}, mode: g.mode } : (S._prev || prev);
    S.game = g; S._prev = g;
    const me = S.id;
    if (g.round !== P.round || (g.phase === 'lobby' && P.phase !== 'lobby')) { if (!isHost()) S.boards.clear(); }
    const newQ = g.phase === 'question' && (P.phase !== 'question' || P.round !== g.round);
    if (newQ) {
      if (!isHost()) S.myBoard = { r: g.round, img: null, txt: '', done: false, strokes: [] };
      if (P.phase !== 'none' || NOW() < g.endAt) { SND.sfx('start'); SC.ringBell(); }
      if (S.role === 'student' && NOW() < g.endAt - 500 && (!isOut(g, me) || g.mode === 'out')) openEditor('board');
      setCam(baseCam());
    }
    if (S.role === 'student') {
      if (P.phase === 'question' && g.phase !== 'question') finishWriting();
      if (g.phase === 'graded' && P.phase !== 'graded' && P.phase !== 'none' && g.cmarks && me in g.cmarks && isOut(g, me)) {
        if (g.cmarks[me]) { toast('📣 응원단 정답! 응원 점수 +2', 'good'); SND.sfx('good'); } else toast(`📣 다음 문제도 같이 풀어요! (응원 점수 ${(g.cp || {})[me] || 0}점)`);
      }
      if (P.out && P.out[me] && !g.out[me] && P.phase !== 'none' && !(g.rev && g.rev.ids.includes(me) && (!P.rev || P.rev.at !== g.rev.at))) { toast('✨ 패자부활! 다시 도전해요!', 'good'); SND.sfx('revive'); }
      if (g.phase === 'graded' && P.phase !== 'graded' && P.phase !== 'none' && (g.part || []).includes(me)) {
        if (false) {}
        else if (g.marks[me]) { toast(g.kind === 'draw' ? '🎨 미션 성공! 멋진 그림이에요' : '⭕ 정답! 🎉', 'good'); SND.sfx('good'); doEmote('jump', true); }
        else if (g.kind === 'draw') { toast('🎨 다음 그림 미션도 기대할게요!'); }
        else if (g.lastOut[me]) { toast('❌ 아쉽게 탈락… 응원단으로 가요 📣', 'bad'); SND.sfx('bad'); }
        else if (g.allSafe) { toast('😅 모두 틀려서 전원 생존!'); SND.sfx('revive'); }
        else { toast('❌ 아쉬워요! 다음 문제 화이팅', 'bad'); SND.sfx('bad'); }
      }
    } else if (g.phase === 'graded' && P.phase !== 'graded') SND.sfx('good');
    if (g.phase === 'reveal' && P.phase !== 'reveal') { SND.sfx('flip'); setCam('audience'); if (S.role === 'student' && !isOut(g, me) && (g.part || []).includes(me)) toast('🙌 보드를 번쩍! 선생님이 채점해요'); }
    if (g.phase === 'graded' && P.phase !== 'graded' && g.allSafe && isHost()) toast('😅 모두 틀려서 전원 생존!');
    if (g.phase === 'end' && P.phase !== 'end') {
      SC.startConfetti(); SC.ringBell(); SND.sfx('win'); showEnd(g);
      if (S.role === 'student' && g.winnerIds[me]) doEmote('cheer', true);
    }
    if (g.phase !== 'end') $('endOv').hidden = true;
    if (g.rev && (!P.rev || P.rev.at !== g.rev.at) && P.phase !== 'none') {
      const mine = S.role === 'student' && g.rev.ids.includes(me);
      banner(mine ? '👑 응원왕 부활! 다시 도전해요!' : `👑 응원왕 부활! ${g.rev.names.join(', ')}`);
      SND.sfx('revive'); SC.ringBell(); SC.startConfetti();
      if (mine) { S.goSeat = true; doEmote('cheer', true); }
    }
    if ((g.phase === 'lobby' && P.phase !== 'lobby') || (g.phase === 'question' && P.phase !== 'question')) { if (S.camMode === 'audience') setCam(baseCam()); }
    if (g.phase === 'lobby' && P.phase !== 'lobby' && P.phase !== 'none') { closeEditor(); if (S.role === 'student') toast('🔔 새 게임을 준비해요'); }
    SND.mood(g.phase === 'question' || g.phase === 'judging' ? 'tense' : g.phase === 'end' ? 'happy' : 'calm');
    $('modeChip').textContent = g.mode === 'out' ? '🔔 탈락형' : '💯 점수형';
    if (isHost()) { renderTbar(true); renderRun(); }
    if (!isHost()) {
      if (g.phase === 'question' || g.phase === 'lobby' || g.phase === 'judging') { closeGallery(); S.localSpot = null; }
      else if (!$('gal').hidden) renderGallery();
    }
    if (isStage() && (g.phase !== P.phase || newQ)) stageDirect(g, P);
    renderSpot();
    updateFloatBtns();
  }
  /* 📺 무대 화면 자동 연출 */
  let stageT = 0;
  function stageDirect(g) {
    clearTimeout(stageT);
    $('stLobby').hidden = g.phase !== 'lobby';
    $('notice').hidden = true;
    if (g.phase === 'lobby' || g.phase === 'end') setCam('overview');
    else if (g.phase === 'question' || g.phase === 'judging') setCam('stage');
    else if (g.phase === 'reveal') { setCam('audience'); const r = g.round; stageT = setTimeout(() => { if (S.game.round === r && ['reveal', 'graded'].includes(S.game.phase)) openGallery(); }, 3500); }
    else if (g.phase === 'graded') { setCam('audience'); if ((g.part || []).length) stageT = setTimeout(openGallery, $('gal').hidden ? 2500 : 0); }
  }

  /* =========================================================
     게임 화면 공통
     ========================================================= */
  let entered = false;
  function enterGame() {
    if (entered) return; entered = true;
    $('title').hidden = true; $('game').hidden = false;
    SC.init($('cv'));
    $('roomChip').textContent = '방 ' + S.room;
    $('netChip').hidden = !GBNet.DEMO; if (GBNet.DEMO) $('netChip').textContent = '🧪 데모 모드';
    if (isStage()) setupStage();
    SC.input.onTap = pt => { if (S.role === 'student' && canMove()) S.tap = { x: pt.x, z: pt.z }; };
    SC.input.onUser = () => { S.camUserAt = performance.now(); };
    setCam(baseCam(), true);
    buildEmotes();
    const pref = localStorage.getItem('kjgb.bgm');
    SND.setBgm(pref == null ? S.role !== 'student' : pref === '1');
    updateTopBtns();
    requestAnimationFrame(frame);
  }
  function buildEmotes() {
    const el = $('emotes'); el.innerHTML = '';
    EMOTES.forEach((x, i) => { const b = document.createElement('button'); b.textContent = x.e; b.title = `${x.n} (${i + 1})`; b.onclick = () => doEmote(x.k); el.appendChild(b); });
  }
  function doEmote(k, silent) {
    const me = S.players.get(S.id); if (!me) return;
    me.e = k; me.et = NOW();
    if (isHost()) S.dirty = true; else S.net.send({ k: 'em', e: k });
    if (!silent) SND.sfx('pop');
  }

  function setCam(mode, snap) {
    S.camMode = mode;
    const L = SC.L;
    if (mode === 'follow') { const me = S.players.get(S.id); SC.aim({ yaw: 0, pitch: .42, dist: 10, tx: me ? me.x : 0, ty: 1.4, tz: me ? me.z : 6 }, snap); }
    if (mode === 'overview') SC.aim({ yaw: 0, pitch: .4, dist: 25, tx: 0, ty: 2, tz: -1.5 }, snap);
    if (mode === 'audience') {
      const me = S.role === 'student' ? S.players.get(S.id) : null, narrow = innerWidth < innerHeight;
      const sp = me && narrow && !isOut(S.game || { mode: '', out: {} }, S.id) ? SC.seatPos(Math.max(0, me.seat | 0), seatN()) : null;
      SC.aim({ yaw: Math.PI, pitch: .36, dist: narrow ? 15 : 19, tx: sp ? clamp(sp.x, -9, 9) : 0, ty: 1.6, tz: sp ? sp.z + 4 : 4 }, snap);
    }
    if (mode === 'stage') SC.aim({ yaw: 0, pitch: .18, dist: 15, tx: 0, ty: 4.5, tz: L.stage.z1 - 2 }, snap);
  }
  $('bCam').onclick = () => {
    const order = S.role !== 'student' ? ['overview', 'audience', 'stage'] : ['follow', 'audience', 'overview', 'stage'];
    const i = order.indexOf(S.camMode);
    setCam(order[(i + 1) % order.length]);
    toast({ follow: '🎥 내 캐릭터 따라가기', overview: '🎥 강당 전체 보기', audience: '🎥 무대에서 보드 보기', stage: '🎥 무대·전광판 보기' }[S.camMode]);
  };
  function updateTopBtns() {
    $('bMute').textContent = SND.mute ? '🔇' : '🔊';
    $('bBgm').textContent = SND.bgm ? '🎵' : '🎵'; $('bBgm').classList.toggle('off', !SND.bgm);
  }
  $('bMute').onclick = () => { SND.setMute(!SND.mute); updateTopBtns(); };
  $('bBgm').onclick = () => { SND.unlock(); SND.setBgm(!SND.bgm); updateTopBtns(); toast(SND.bgm ? '🎵 배경 음악 켜짐' : '🎵 배경 음악 꺼짐'); };
  $('bExit').onclick = () => {
    if (isHost()) return closeRoom();
    if (isStage()) { if (confirm('무대 화면을 닫을까요?')) { S.leaving = true; try { S.net.dispose(); } catch (_) {} window.close(); setTimeout(() => location.href = location.pathname, 300); } return; }
    if (!confirm('강당에서 나갈까요?')) return;
    S.leaving = true;
    try { S.net.dispose(); } catch (_) {}
    location.reload();
  };
  $('bRoster').onclick = () => { $('roster').hidden = !$('roster').hidden; if (!$('roster').hidden) { $('panel').hidden = true; renderRoster(); } };
  $('rosterClose').onclick = () => $('roster').hidden = true;

  /* ---------- 이동 ---------- */
  function canMove() {
    const g = S.game; if (!g || S.role !== 'student') return false;
    if (!$('ed').hidden) return false;
    if (g.phase === 'lobby' || g.phase === 'end') return true;
    return isOut(g, S.id) && !seated(g, S.id);
  }
  function moveToward(p, tx, tz, speed, dt) {
    const dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz);
    if (d < .05) { p.x = tx; p.z = tz; return true; }
    const s = Math.min(d, speed * dt);
    p.x += dx / d * s; p.z += dz / d * s; p.ry = Math.atan2(dx, dz);
    return false;
  }
  function seated(g, id) {
    if (!['question', 'judging', 'reveal', 'graded'].includes(g.phase)) return false;
    return !isOut(g, id) || (g.phase === 'graded' && !!g.lastOut[id]);
  }
  function seatN() { return Math.max(1, ...students().map(p => (p.seat | 0) + 1)); }
  function walkToSeat(p, dt) {
    const sp = SC.seatPos(Math.max(0, p.seat | 0), seatN());
    if (moveToward(p, sp.x, sp.z, 6, dt)) p.ry = Math.PI;
  }
  function outIndex(id) { const outs = students().filter(p => isOut(S.game, p.id)).sort((a, b) => (a.seat | 0) - (b.seat | 0)); return Math.max(0, outs.findIndex(p => p.id === id)); }
  function walkToCheer(p, dt) {
    if (p.z >= SC.L.cheerZ + .6 && !p.cheerGo) return;
    if (!p.cheerGo) p.cheerGo = SC.cheerPos(outIndex(p.id));
    if (moveToward(p, p.cheerGo.x, p.cheerGo.z, 6, dt)) { p.ry = Math.PI; p.cheerGo = null; }
  }
  let lastSent = { x: 0, z: 0, ry: 0, t: 0 };
  function moveSelf(dt) {
    const me = S.players.get(S.id); if (!me || S.role !== 'student') return;
    const g = S.game;
    const out = isOut(g, S.id);
    if (seated(g, S.id)) { walkToSeat(me, dt); S.tap = null; S.goSeat = false; }
    else if (out && g.phase !== 'lobby' && g.phase !== 'end' && me.z < SC.L.cheerZ + .6) { walkToCheer(me, dt); S.tap = null; }
    else {
      me.cheerGo = null;
      let vx = 0, vz = 0; const k = S.keys;
      if (canMove()) {
        if (k.ArrowUp || k.KeyW) vz -= 1; if (k.ArrowDown || k.KeyS) vz += 1;
        if (k.ArrowLeft || k.KeyA) vx -= 1; if (k.ArrowRight || k.KeyD) vx += 1;
      }
      if (vx || vz) S.goSeat = false;
      if (S.goSeat && !(out && g.phase !== 'lobby' && g.phase !== 'end')) {
        const sp = SC.seatPos(Math.max(0, me.seat | 0), seatN());
        walkToSeat(me, dt); if (Math.hypot(me.x - sp.x, me.z - sp.z) < .05) S.goSeat = false;
      } else if (vx || vz) {
        S.tap = null;
        const yaw = SC.camGoal.yaw, c = Math.cos(yaw), s = Math.sin(yaw);
        const wx = vx * c + vz * s, wz = -vx * s + vz * c, l = Math.hypot(wx, wz);
        me.x += wx / l * 5 * dt; me.z += wz / l * 5 * dt; me.ry = Math.atan2(wx, wz);
      } else if (S.tap) { S.goSeat = false; if (moveToward(me, S.tap.x, S.tap.z, 5, dt)) S.tap = null; }
      const minZ = out && g.phase !== 'lobby' && g.phase !== 'end' ? SC.L.cheerZ + .6 : SC.L.studentMinZ;
      me.x = clamp(me.x, -15.8, 15.8); me.z = clamp(me.z, minZ, 22.6);
    }
    const now = performance.now();
    if ((Math.abs(me.x - lastSent.x) + Math.abs(me.z - lastSent.z) > .03 && now - lastSent.t > 90) || now - lastSent.t > 3000) {
      lastSent = { x: me.x, z: me.z, ry: me.ry, t: now };
      S.net.send({ k: 'pos', x: Math.round(me.x * 100) / 100, z: Math.round(me.z * 100) / 100, ry: Math.round(me.ry * 100) / 100 });
    }
  }
  addEventListener('keydown', e => {
    if (!S.role || /INPUT|TEXTAREA/.test(document.activeElement.tagName)) return;
    if (e.code.startsWith('Arrow') || /Key[WASD]/.test(e.code)) { S.keys[e.code] = true; if (e.code.startsWith('Arrow')) e.preventDefault(); }
    const n = parseInt(e.key, 10);
    if (n >= 1 && n <= EMOTES.length && $('ed').hidden) doEmote(EMOTES[n - 1].k);
    if (e.key === 'Escape') { closePanel(); $('roster').hidden = true; }
  });
  addEventListener('keyup', e => { S.keys[e.code] = false; });
  addEventListener('blur', () => { S.keys = {}; });

  /* ---------- 캐릭터 표시 ---------- */
  function faceFor(p, g) {
    const me = p.id === S.id && S.role === 'student';
    const out = isOut(g, p.id);
    const inRound = (g.part || []).includes(p.id);
    if (p.t) return { board: 'none' };
    if (g.phase === 'question' || g.phase === 'judging') {
      if (!out) return { board: 'lap', d: me && S.myBoard ? { img: S.myBoard.img, txt: S.myBoard.txt } : { empty: '' } };
    }
    if ((g.phase === 'reveal' || g.phase === 'graded') && inRound && (!out || g.lastOut[p.id])) {
      const b = me && S.myBoard && S.myBoard.r === g.round ? S.myBoard : S.boards.get(p.id);
      const mark = g.phase === 'graded' ? (g.marks[p.id] ? 'o' : 'x') : '';
      return { board: 'up', d: b && (b.img || b.txt) ? { img: b.img, txt: b.txt, mark } : { empty: '빈 보드', mark } };
    }
    if (out && g.phase !== 'lobby') {
      const c = S.cheers.get(p.id);
      if (c) return { board: 'up', d: { img: c.img, txt: c.img ? '' : '', cheer: c.img ? '' : (c.txt || '화이팅!') } };
    }
    return { board: 'none' };
  }
  function syncViews(dt, t) {
    const g = S.game, now = NOW();
    const keep = new Set(), nSeats = seatN();
    SC.setSeats(nSeats, S.role === 'student' && S.players.get(S.id) ? S.players.get(S.id).seat : null);
    for (const p of S.players.values()) {
      if (!p.on && !p.t) continue;
      keep.add(p.id);
      let v = S.views.get(p.id);
      const lk = JSON.stringify(p.l);
      if (v && v.look !== lk) { SC.removeChar(v); v = null; }
      if (!v) { v = SC.makeChar(p.l, { teacher: !!p.t }); v.pos = { x: p.x, z: p.z, ry: p.ry || 0 }; v.look = lk; S.views.set(p.id, v); }
      const self = p.id === S.id && S.role === 'student';
      const k = self || isHost() ? 1 : 1 - Math.pow(.0005, dt);
      const ox = v.pos.x, oz = v.pos.z;
      v.pos.x += (p.x - v.pos.x) * k; v.pos.z += (p.z - v.pos.z) * k;
      let dr = (p.ry || 0) - v.pos.ry; dr = Math.atan2(Math.sin(dr), Math.cos(dr)); v.pos.ry += dr * Math.min(1, dt * 12);
      const spd = Math.hypot(v.pos.x - ox, v.pos.z - oz) / Math.max(dt, 1e-3);
      v.walk = (v.walk || 0) + ((spd > .4 ? 1 : 0) - (v.walk || 0)) * Math.min(1, dt * 10);
      const gy = SC.groundY(v.pos.x, v.pos.z);
      v.y = v.y == null ? gy : v.y + (gy - v.y) * Math.min(1, dt * 14);
      v.g.position.set(v.pos.x, v.y, v.pos.z); v.g.rotation.y = v.pos.ry;
      const f = faceFor(p, g);
      if (f.d) SC.paintFace(v, f.d);
      const out = isOut(g, p.id);
      const win = g.phase === 'end' && g.winnerIds && g.winnerIds[p.id];
      const kind = p.t ? 'teacher' : win ? 'win' : self ? 'me' : out ? 'out' : 'on';
      const cpv = out && g.cp ? g.cp[p.id] || 0 : 0;
      const label = (win ? '👑 ' : out ? (cpv ? `📣${cpv} ` : '📣 ') : '') + p.n + (g.mode === 'score' && g.round > 0 && !p.t ? ` ${g.scores[p.id] || 0}점` : '');
      SC.setTag(v, label, kind);
      v.crown.visible = !!win;
      v.tag.visible = SC.camDist(v.g.position) > 5;
      const emoting = p.e && now - (p.et || 0) < 3000;
      SC.setBubble(v, emoting ? EMO[p.e] : (p.d && g.phase === 'question' ? '✅' : (p.f && g.phase === 'question' ? '✏️' : '')));
      const showDone = self && S.myBoard && g.phase === 'question' && S.myBoard.done;
      if (showDone && !emoting) SC.setBubble(v, '✅');
      const sp = !p.t && p.seat >= 0 ? SC.seatPos(p.seat, nSeats) : null;
      const sit = !!sp && v.walk < .2 && Math.hypot(v.pos.x - sp.x, v.pos.z - sp.z) < .3 && !(emoting && (p.e === 'jump' || p.e === 'dance'));
      SC.animChar(v, { sit, walk: v.walk, board: f.board, emote: emoting ? p.e : '', emoteT: (now - (p.et || 0)) / 1000, out: out && g.phase !== 'lobby' }, t);
    }
    for (const [id, v] of S.views) if (!keep.has(id)) { SC.removeChar(v); S.views.delete(id); }
  }

  /* ---------- 전광판 ---------- */
  let sbKey = '';
  function drawSB() {
    const sb = SC.sb; if (!sb) return;
    const g = S.game, c = sb.ctx, W = 1024, H = 512, now = NOW();
    const sec = Math.max(0, Math.ceil((g.endAt - now) / 1000));
    const subs = students().filter(p => p.on && (S.boards.get(p.id) || p.f)).length;
    const al = alive().length, on = online().length;
    const key = [g.phase, g.round, g.mode, g.phase === 'question' ? sec : '', subs, al, on, g.allSafe, (g.winners || []).join(), S.room].join('|');
    if (key === sbKey) return; sbKey = key;
    const F = SC.FONT;
    const gr = c.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#0b1433'); gr.addColorStop(1, '#16224e');
    c.fillStyle = gr; c.fillRect(0, 0, W, H);
    c.fillStyle = 'rgba(255,255,255,.04)'; for (let y = 0; y < H; y += 6) c.fillRect(0, y, W, 2);
    c.textAlign = 'center'; c.textBaseline = 'middle';
    const badge = (txt, x, y, bg, fg) => { c.font = `900 40px ${F}`; const w = c.measureText(txt).width + 36; c.fillStyle = bg; SC.rr(c, x, y, w, 60, 16); c.fill(); c.fillStyle = fg; c.fillText(txt, x + w / 2, y + 32); };
    if (g.phase === 'lobby') {
      c.fillStyle = '#ffd65a'; c.font = `900 120px ${F}`; c.fillText('✨ 도전! 골든벨', W / 2, 170);
      c.fillStyle = '#fff'; c.font = `800 46px ${F}`; c.fillText(`방 코드  ${S.room}`, W / 2, 300);
      c.fillStyle = '#9fb3ff'; c.font = `700 38px ${F}`; c.fillText(`${g.mode === 'out' ? '탈락형' : '점수형'} · 지금 ${on}명 입장`, W / 2, 380);
      if (g.round > 0) { c.fillStyle = '#cbd5ff'; c.font = `700 30px ${F}`; c.fillText(`다음 문제를 기다리는 중…`, W / 2, 445); }
    } else if (g.phase === 'question' || g.phase === 'judging') {
      badge(g.kind === 'draw' ? `Q${g.round} 🎨 그림 미션` : `Q${g.round}`, 36, 30, g.kind === 'draw' ? '#ec4899' : '#f5b81c', g.kind === 'draw' ? '#fff' : '#3b2a00');
      const hot = sec <= 5;
      c.fillStyle = hot ? '#ff6b6b' : '#ffd65a'; c.font = `900 84px ${F}`; c.textAlign = 'right';
      c.fillText(g.phase === 'judging' ? '✋' : String(sec), W - 40, 66); c.textAlign = 'center';
      c.fillStyle = '#fff';
      SC.drawLines(c, SC.fitText(c, g.q, W - 120, 300, [64, 56, 48, 42, 36, 30]), W / 2, 270);
      c.fillStyle = '#9fb3ff'; c.font = `700 34px ${F}`;
      c.fillText(g.phase === 'judging' ? '✋ 펜 내려놓기!' : `✏️ 답 쓰는 중 · 제출 ${Math.min(subs, (g.part || []).length)}/${(g.part || []).length}`, W / 2, 465);
    } else if (g.phase === 'reveal') {
      badge(`Q${g.round}`, 36, 30, '#f5b81c', '#3b2a00');
      c.fillStyle = '#ffd65a'; c.font = `900 72px ${F}`; c.fillText('🙌 보드를 들어 주세요!', W / 2, 190);
      c.fillStyle = '#cbd5ff'; SC.drawLines(c, SC.fitText(c, g.q, W - 160, 120, [36, 30, 26], 700), W / 2, 310);
      c.fillStyle = '#fff'; c.font = `800 38px ${F}`; c.fillText('선생님이 채점하는 중이에요…', W / 2, 440);
    } else if (g.phase === 'graded') {
      badge(g.kind === 'draw' ? `Q${g.round} 🎨 미션 완료` : `Q${g.round} 정답`, 36, 30, g.kind === 'draw' ? '#ec4899' : '#22c55e', '#fff');
      c.fillStyle = '#ffd65a';
      SC.drawLines(c, SC.fitText(c, g.kind === 'draw' ? '🎨 멋진 작품들!' : (g.ans || '(선생님 채점)'), W - 120, 170, [110, 90, 72, 56, 44]), W / 2, 190);
      if (g.exp) { c.fillStyle = '#e0e7ff'; SC.drawLines(c, SC.fitText(c, '💡 ' + g.exp, W - 120, 110, [36, 30, 26, 22], 700), W / 2, 345); }
      c.fillStyle = '#fff'; c.font = `800 38px ${F}`;
      const ok = Object.values(g.marks).filter(Boolean).length, n = Object.keys(g.marks).length;
      c.fillText(g.kind === 'draw' ? `🎨 칭찬 받은 그림 ${ok}개 · 그림 미션은 탈락 없어요` : g.mode === 'out' ? (g.allSafe ? '😅 모두 틀려서 전원 생존!' : `🙋 생존 ${al}명 · 📣 응원단 ${on - al}명`) : `⭕ 정답 ${ok}명 / ${n}명`, W / 2, 458);
    } else if (g.phase === 'end') {
      c.fillStyle = '#ffd65a'; c.font = `900 96px ${F}`; c.fillText('🏆 골든벨!', W / 2, 120);
      c.fillStyle = '#fff';
      const w = (g.winners || []);
      const txt = w.length ? w.join(' · ') : '이번엔 아무도 남지 않았어요';
      SC.drawLines(c, SC.fitText(c, txt, W - 120, 220, [80, 64, 52, 42, 34, 28]), W / 2, 300);
      c.fillStyle = '#9fb3ff'; c.font = `700 34px ${F}`; c.fillText(g.mode === 'out' ? '끝까지 살아남은 도전자' : '최고 점수', W / 2, 455);
    }
    sb.tex.needsUpdate = true;
  }

  /* ---------- 위쪽 문제 바, 카운트 ---------- */
  let qbKey = '';
  function updateHud() {
    const g = S.game, now = NOW();
    const sec = Math.max(0, Math.ceil((g.endAt - now) / 1000));
    let show = ['question', 'judging', 'reveal', 'graded'].includes(g.phase), num = '', text = '', time = '', cls = '';
    const tag = g.kind === 'draw' ? '<b style="color:#f9a8d4">🎨 그림 미션</b> ' : '';
    if (g.phase === 'question' || g.phase === 'judging') { num = `Q${g.round}`; text = tag + esc(g.q); time = g.phase === 'judging' || sec === 0 ? '✋' : String(sec); cls = sec <= 5 ? 'hot' : ''; }
    else if (g.phase === 'reveal') { num = `Q${g.round}`; text = esc(g.q); time = '🙌'; }
    if (isHost() && g.kind !== 'draw' && ['question', 'judging', 'reveal'].includes(g.phase)) text += ` <span class="ansKey" title="교사 화면에만 보여요">🔑 ${g.ans ? esc(g.ans) : '정답 미입력'}</span>`;
    else if (g.phase === 'graded') { num = `Q${g.round}`; text = (g.kind === 'draw' ? `🎨 그림 미션 끝! <b>멋진 작품 고마워요</b>` : `정답: <b>${esc(g.ans || '-')}</b>`) + (g.exp ? ` <small style="opacity:.8">💡 ${esc(g.exp)}</small>` : ''); time = '✅'; }
    const key = [show, num, text, time, cls].join('|');
    if (key !== qbKey) {
      qbKey = key; $('qbar').hidden = !show;
      $('qNum').textContent = num; $('qText').innerHTML = text; $('qTime').textContent = time; $('qTime').className = cls;
      $('qbar').classList.toggle('ans', g.phase === 'graded');
      if (g.phase === 'question' && sec <= 5 && sec > 0 && sec !== S.lastSec) SND.sfx('tick');
      S.lastSec = sec;
    }
    // 카운트
    const al = alive().length, on = online().length;
    if (g.mode === 'out') { $('cAlive').textContent = `🙋 생존 ${al}`; $('cCheer').textContent = S.role === 'student' && isOut(g, S.id) && g.phase !== 'lobby' ? `📣 내 응원 점수 ${(g.cp || {})[S.id] || 0}점` : `📣 응원단 ${on - al}`; $('cCheer').hidden = false; }
    else { $('cAlive').textContent = `👥 ${on}명`; $('cCheer').hidden = S.role !== 'student'; $('cCheer').textContent = `💯 내 점수 ${g.scores[S.id] || 0}점`; }
    $('hint').hidden = isStage() || !(S.role === 'student' ? canMove() : g.phase === 'lobby');
    if (isStage() && !$('stLobby').hidden) $('stCount').textContent = on;
    if (S.role === 'teacher') $('hint').textContent = '드래그: 시점 회전 · 휠: 확대 · 오른쪽 드래그: 시점 이동 · 🎥 버튼: 시점 바꾸기';
    // 편집기 시간
    if (!$('ed').hidden && ED.mode === 'board') {
      $('edTime').textContent = g.phase === 'question' ? (sec > 0 ? sec : '✋') : '';
      $('edTime').classList.toggle('hot', sec <= 5);
      if (g.phase === 'question' && now > g.endAt) finishWriting();
    }
  }
  /* 👑 응원왕 순위판 */
  let ctKey = '';
  function renderCheerTop() {
    const g = S.game;
    const outs = g.mode === 'out' && g.phase !== 'lobby' ? online().filter(p => isOut(g, p.id)) : [];
    const every = isHost() ? S.settings.cheerEvery | 0 : (g.cheerEvery | 0);
    const top = outs.map(p => ({ n: p.n, c: (g.cp || {})[p.id] || 0, me: p.id === S.id })).sort((a, b) => b.c - a.c || a.n.localeCompare(b.n, 'ko')).slice(0, 3);
    const left = every > 0 ? Math.max(1, every - (g.cpTick || 0)) : 0;
    const key = outs.length + '|' + JSON.stringify(top) + '|' + left;
    if (key === ctKey) return; ctKey = key;
    $('cheerTop').hidden = !outs.length;
    if (!outs.length) return;
    $('cheerTop').innerHTML = `<b>👑 응원왕 순위</b>` + top.map((t, i) => `<div class="${t.me ? 'me' : ''}"><span>${['🥇', '🥈', '🥉'][i]} ${esc(t.n)}</span><i>${t.c}점</i></div>`).join('') +
      `<small>${left ? `${left}문제 뒤 1등 부활!` : '선생님이 부활시켜 줄 수 있어요'}<br>맞히면 +2 · 응원하면 +1</small>`;
  }
  function updateFloatBtns() {
    if (S.role !== 'student' || !S.game) return;
    const g = S.game, out = isOut(g, S.id);
    $('edReopen').hidden = !($('ed').hidden && (!out || g.mode === 'out') && g.phase === 'question' && NOW() < g.endAt - 400);
    $('edReopen').textContent = out ? '📣 응원단 답 쓰기' : '✏️ 답 고치기';
    $('cheerBtn').hidden = !($('ed').hidden && out && g.phase !== 'lobby');
    const me = S.players.get(S.id), sp = me && me.seat >= 0 ? SC.seatPos(me.seat, seatN()) : null;
    $('goSeatBtn').hidden = !(sp && canMove() && !(out && g.phase !== 'lobby' && g.phase !== 'end') && !S.goSeat && Math.hypot(me.x - sp.x, me.z - sp.z) > 1);
    $('galBtn').hidden = !(['reveal', 'graded', 'end'].includes(g.phase) && (S.boards.size || (S.myBoard && S.myBoard.r === g.round && (S.myBoard.img || S.myBoard.txt))) && $('gal').hidden && $('ed').hidden);
    $('cheerBtn').textContent = S.cheers.has(S.id) ? '📣 응원 팻말 다시 그리기' : '📣 응원 팻말 그리기';
  }
  $('edReopen').onclick = () => openEditor('board');
  $('goSeatBtn').onclick = () => { S.goSeat = true; S.tap = null; };
  $('cheerBtn').onclick = () => openEditor('cheer');
  $('galBtn').onclick = () => { SND.sfx('click'); openGallery(); };

  /* =========================================================
     화이트보드 편집기
     ========================================================= */
  const ED = { mode: 'board', strokes: [], color: '#111111', size: 8, eraser: false, cur: null, dirtyAt: 0 };
  const PENS = ['#111111', '#2563eb', '#dc2626', '#16a34a', '#f59e0b', '#db2777'];
  const SIZES = [5, 9, 16];
  const edCv = $('edCv'), edc = edCv.getContext('2d');
  function buildTools() {
    const cs = $('edColors'); cs.innerHTML = '';
    PENS.forEach(col => { const b = document.createElement('button'); b.innerHTML = `<span class="dot" style="width:18px;height:18px;background:${col}"></span>`; b.title = '펜 색'; if (col === ED.color && !ED.eraser) b.classList.add('on'); b.onclick = () => { ED.color = col; ED.eraser = false; buildTools(); }; cs.appendChild(b); });
    const ss = $('edSizes'); ss.innerHTML = '';
    SIZES.forEach(sz => { const b = document.createElement('button'); b.innerHTML = `<span class="dot" style="width:${sz + 2}px;height:${sz + 2}px"></span>`; b.title = '굵기'; if (sz === ED.size) b.classList.add('on'); b.onclick = () => { ED.size = sz; buildTools(); }; ss.appendChild(b); });
    $('edEraser').classList.toggle('on', ED.eraser);
  }
  buildTools();
  $('edEraser').onclick = () => { ED.eraser = !ED.eraser; buildTools(); };
  $('edUndo').onclick = () => { ED.strokes.pop(); edDirty(); edDraw(); };
  $('edClear').onclick = () => { if (!ED.strokes.length) return; ED.strokes.length = 0; edDirty(); edDraw(); };
  $('edTxt').addEventListener('input', () => edDirty());
  $('edTxt').addEventListener('keydown', e => { if (e.key === 'Enter') $('edDone').click(); });
  function edDraw() {
    edc.fillStyle = '#fff'; edc.fillRect(0, 0, 800, 500);
    edc.lineCap = edc.lineJoin = 'round';
    for (const s of ED.strokes) {
      edc.strokeStyle = s.er ? '#fff' : s.c; edc.lineWidth = s.er ? s.w * 3 : s.w;
      edc.beginPath();
      s.p.forEach((q, i) => i ? edc.lineTo(q[0], q[1]) : edc.moveTo(q[0], q[1]));
      if (s.p.length === 1) edc.lineTo(s.p[0][0] + .1, s.p[0][1]);
      edc.stroke();
    }
    $('edEmpty').hidden = ED.strokes.length > 0 || !!$('edTxt').value.trim() || !!(ED.mode === 'board' && S.myBoard && S.myBoard.img && !ED.strokes.length && ED.bg);
    if (ED.bg && !ED.strokes.length) { /* 다시 연결된 경우 이전 그림 */ }
  }
  function edPoint(e) { const r = edCv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 800, (e.clientY - r.top) / r.height * 500]; }
  edCv.addEventListener('pointerdown', e => { edCv.setPointerCapture(e.pointerId); ED.cur = { c: ED.color, w: ED.size, er: ED.eraser, p: [edPoint(e)] }; ED.strokes.push(ED.cur); edDraw(); });
  edCv.addEventListener('pointermove', e => {
    if (!ED.cur) return;
    const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
    for (const ev of evs) ED.cur.p.push(edPoint(ev));
    edDraw();
  });
  const edUp = () => { if (ED.cur) { ED.cur = null; edDirty(); } };
  edCv.addEventListener('pointerup', edUp); edCv.addEventListener('pointercancel', edUp);
  function edDirty() { ED.dirtyAt = performance.now(); if (ED.mode === 'board' && S.myBoard) S.myBoard.strokes = ED.strokes; }
  function hasInk() { return ED.strokes.some(s => !s.er); }
  function edExport() {
    const c = document.createElement('canvas'); c.width = 320; c.height = 200;
    const x = c.getContext('2d'); x.drawImage(edCv, 0, 0, 320, 200);
    return c.toDataURL('image/jpeg', .72);
  }
  function openEditor(mode) {
    ED.mode = mode;
    const g = S.game;
    if (mode === 'board') {
      if (!S.myBoard || S.myBoard.r !== g.round) S.myBoard = { r: g.round, img: null, txt: '', done: false, strokes: [] };
      ED.strokes = S.myBoard.strokes;
      $('edTxt').value = S.myBoard.txt || '';
      $('edNum').textContent = `Q${g.round}`; $('edNum').hidden = false;
      $('edQ').textContent = g.q;
      const draw = g.kind === 'draw';
      if (draw) $('edQ').textContent = g.q.replace(/^🎨\s*/, '🎨 ');
      $('edTxt').placeholder = draw ? '🏷 작품 제목 (선택)' : '⌨️ 글자로도 답을 적을 수 있어요 (선택)';
      $('edDone').textContent = draw ? '✅ 다 그렸어요' : '✅ 다 썼어요';
      if (isOut(g, S.id)) {
        $('edQ').textContent = '📣 응원단 도전! ' + $('edQ').textContent;
        $('edDone').textContent = '📣 다 썼어요';
        $('edTip').textContent = draw ? '응원단도 그림 미션에 참여해요! 선생님이 ⭕를 주면 응원 점수 +2' : '응원단도 같이 풀어요! 맞히면 응원 점수 +2, 응원(팻말·동작)하면 +1. 응원 점수 1등은 응원왕으로 부활해요 👑';
      } else $('edTip').textContent = draw ? '그림 미션이에요! 보드에 그림을 그려요. 시간이 끝나면 지금 그림이 그대로 제출돼요.' : '시간이 끝나면 지금 쓴 답이 그대로 제출돼요. 글자로 쓴 답은 채점할 때 참고해요.';
      if (S.myBoard.img && !ED.strokes.length) { const im = new Image(); im.onload = () => { if (!ED.strokes.length) { edc.drawImage(im, 0, 0, 800, 500); $('edEmpty').hidden = true; } }; im.src = S.myBoard.img; }
    } else {
      const c = S.cheers.get(S.id);
      ED.strokes = ED.cheerStrokes || (ED.cheerStrokes = []);
      $('edTxt').value = c && c.txt || '';
      $('edNum').hidden = true;
      $('edQ').textContent = '📣 응원 팻말 — 남은 친구들을 응원해요!';
      $('edTime').textContent = '';
      $('edTxt').placeholder = '응원 문구 (그림 대신 글자로만 써도 돼요)';
      $('edDone').textContent = '📣 팻말 들기';
      $('edTip').textContent = '응원 팻말은 응원석에서 모두에게 보여요. 친구를 응원하는 말만 써 주세요 😊';
    }
    $('edClose').hidden = false;
    $('ed').hidden = false; ED.cur = null; edDraw(); updateFloatBtns();
  }
  function closeEditor() { $('ed').hidden = true; updateFloatBtns(); }
  function submitBoard(done) {
    const g = S.game; if (!S.myBoard || S.myBoard.r !== g.round) return;
    const ink = hasInk();
    S.myBoard.img = ink ? edExport() : (ED.strokes.length ? null : S.myBoard.img);
    S.myBoard.txt = $('edTxt').value.trim().slice(0, 30);
    S.myBoard.done = !!done || S.myBoard.done;
    S.net.send({ k: 'bd', r: g.round, img: S.myBoard.img, txt: S.myBoard.txt, done: S.myBoard.done });
    ED.dirtyAt = 0;
  }
  function finishWriting() {
    if (S.role !== 'student' || !S.myBoard) return;
    if (!$('ed').hidden && ED.mode === 'board') { submitBoard(true); closeEditor(); }
    else if (ED.dirtyAt) submitBoard(true);
  }
  $('edDone').onclick = () => {
    if (ED.mode === 'board') {
      if (S.game.phase !== 'question') return closeEditor();
      if (!hasInk() && !$('edTxt').value.trim() && !(S.myBoard && S.myBoard.img) && !confirm('아직 아무것도 안 썼어요. 빈 보드로 낼까요?')) return;
      submitBoard(true); closeEditor(); toast('✅ 제출했어요! 시간 안에는 다시 고칠 수 있어요'); SND.sfx('click');
    } else {
      const img = hasInk() ? edExport() : null, txt = $('edTxt').value.trim().slice(0, 30);
      S.net.send({ k: 'ch', img, txt });
      if (img || txt) S.cheers.set(S.id, { img, txt }); else S.cheers.delete(S.id);
      closeEditor(); toast('📣 응원 팻말을 들었어요!'); doEmote('cheer', true);
    }
  };
  $('edClose').onclick = () => { if (ED.mode === 'board' && S.game.phase === 'question' && ED.dirtyAt) submitBoard(false); closeEditor(); };
  setInterval(() => {
    if (S.role === 'student' && ED.mode === 'board' && !$('ed').hidden && S.game && S.game.phase === 'question' && ED.dirtyAt && performance.now() - ED.dirtyAt > 700) submitBoard(false);
  }, 400);

  /* =========================================================
     교사: 진행 바
     ========================================================= */
  let tbKey = '';
  function renderTbar(force) {
    if (!isHost()) return;
    const g = S.game;
    const ids = (g.part || []), subs = ids.filter(id => { const b = S.boards.get(id); return b && (b.img || b.txt); }).length;
    const out = Object.keys(g.out).filter(id => S.players.get(id)?.on).length;
    const key = [g.phase, g.round, subs, ids.length, out, online().length].join('|');
    if (!force && key === tbKey) return; tbKey = key;
    const B = (id, txt, cls = '') => `<button data-a="${id}" class="${cls}">${txt}</button>`;
    let h = '';
    if (g.phase === 'lobby') h = `<span class="info">${g.round ? '⏸ 다음 문제 대기' : '🔔 대기 중'} · ${online().length}명</span>` + B('ask', '✍️ 문제 내기', 'gold') + B('bank', '📚 문제 은행') + B('join', '📱 QR');
    else if (g.phase === 'question') h = `<span class="info">Q${g.round} · ✏️ 제출 ${subs}/${ids.length}</span>` + B('gal', '🖼 보드 보기') + B('more', '⏱ +10초') + B('stop', '⏹ 시간 끝내기', 'gold');
    else if (g.phase === 'judging') h = `<span class="info">✋ 펜 내려놓기… 곧 보드를 공개해요</span>`;
    else if (g.phase === 'reveal') h = `<span class="info">Q${g.round} · 보드 공개!</span>` + B('gal', '🖼 보드 모아 채점하기', 'gold');
    else if (g.phase === 'graded') h = `<span class="info">Q${g.round} 채점 완료${g.mode === 'out' ? ` · 생존 ${alive().length}` : ''}</span>` + B('ask', '✍️ 다음 문제', 'gold') + B('bank', '📚 문제 은행') + B('gal', '🖼 보드') + (g.mode === 'out' && out ? B('crev', '👑 응원왕 부활') + B('revive', '✨ 모두 부활') : '') + B('end', '🏆 게임 종료');
    else if (g.phase === 'end') h = `<span class="info">🏆 게임 끝!</span>` + B('new', '🔄 새 게임', 'gold') + (g.mode === 'out' && out ? B('revive', '✨ 패자부활 후 계속') : '') + B('bank', '📚 문제 은행') + (S.boards.size ? B('gal', '🖼 보드') : '');
    $('tbar').innerHTML = h;
  }
  $('tbar').addEventListener('click', e => {
    const a = e.target.closest('button')?.dataset.a; if (!a) return;
    SND.sfx('click');
    if (a === 'ask') openPanel('pAsk');
    if (a === 'bank') openPanel('pBank');
    if (a === 'join') openPanel('pJoin');
    if (a === 'gal') openGallery();
    if (a === 'more') addTime(10);
    if (a === 'stop') stopTimer();
    if (a === 'revive') revive();
    if (a === 'crev') cheerReviveNow();
    if (a === 'end') { if (confirm('게임을 끝내고 우승자를 발표할까요?')) endGame(); }
    if (a === 'new') resetGame();
  });

  /* ---------- 보드 갤러리 (교사: 채점 · 학생/무대: 친구들 보드 보기) ---------- */
  function openGallery() { $('gal').hidden = false; renderGallery(); updateFloatBtns(); }
  function closeGallery() { $('gal').hidden = true; updateFloatBtns(); }
  function boardOf(id) {
    const g = S.game;
    if (id === S.id && S.role === 'student' && S.myBoard && S.myBoard.r === g.round && (S.myBoard.img || S.myBoard.txt)) return S.myBoard;
    return S.boards.get(id);
  }
  function galIds(g) {
    if (isHost()) return partIds(g).concat(cheerIds(g));
    const s = new Set(g.part || []); for (const id of S.boards.keys()) s.add(id);
    return [...s].filter(id => S.players.has(id));
  }
  function afterBoards() { if (!$('gal').hidden) renderGallery(); renderSpot(); updateFloatBtns(); }
  function renderGallery() {
    const g = S.game, host = isHost(), grading = host && g.phase === 'reveal';
    const ord = id => (isOut(g, id) && !(g.lastOut || {})[id] ? 1000 : 0) + (S.players.get(id)?.seat | 0);
    const ids = galIds(g).sort((a, b) => ord(a) - ord(b));
    const draw = g.kind === 'draw', showSpot = host && ['reveal', 'graded', 'end'].includes(g.phase);
    const spotId = g.spot && g.spot.r === g.round ? g.spot.id : null;
    if (host) {
      $('galTitle').textContent = `Q${g.round} ${draw ? '🎨 그림 미션 ' : ''}${grading ? '채점' : g.phase === 'question' ? '보드 보기 (작성 중)' : '보드'}`;
      $('galAns').textContent = draw ? '그린 보드는 ⭕ 미리 표시 · ⭕ = 칭찬 +1점 · 탈락 없음' : g.ans ? '정답: ' + g.ans : '정답 미입력';
      const pids = partIds(g), o = pids.filter(id => S.gm[id] === 1).length, x = pids.filter(id => S.gm[id] === 0).length, nc = ids.length - pids.length;
      $('galCnt').textContent = grading ? `⭕ ${o} · ❌ ${x} · 미표시 ${pids.length - o - x}${nc ? ` · 📣 응원단 답 ${nc}개` : ''}` : `제출 ${ids.filter(id => S.boards.get(id)).length} / ${ids.length}`;
      $('galTip').textContent = (grading ? '보드를 누를 때마다 ⭕ → ❌ 로 바뀌어요. 글자로 쓴 답이 정답과 같으면 미리 ⭕ 표시돼요. ' : '') + (showSpot ? '📺 버튼을 누르면 그 보드를 모두의 화면(무대·학생)에 크게 보여 줘요.' : '');
    } else {
      $('galTitle').textContent = `Q${g.round} 🖼 ${draw ? '친구들의 작품' : '친구들 보드'}`;
      $('galAns').textContent = g.phase === 'reveal' ? '⏳ 선생님이 채점하는 중' : draw ? '🎨 ' + g.q : g.ans ? '정답: ' + g.ans : '';
      $('galCnt').textContent = `보드 ${ids.filter(id => { const b = boardOf(id); return b && (b.img || b.txt); }).length}개`;
      $('galTip').textContent = isStage() ? '' : '보드를 누르면 크게 볼 수 있어요. 친구의 그림에 따뜻한 박수를 보내요 👏';
    }
    ['galAllO', 'galAllX', 'galConfirm'].forEach(b => $(b).hidden = !grading);
    $('galGrid').innerHTML = ids.map(id => {
      let p = S.players.get(id), b = boardOf(id), m = grading ? S.gm[id] : g.phase === 'graded' || g.phase === 'end' ? (g.marks || {})[id] : null;
      const img = b && b.img ? `background-image:url(${b.img})` : '';
      const txtOnly = b && !b.img && b.txt, has = b && (b.img || b.txt);
      const sub = b && b.txt && b.img ? '⌨️ ' + esc(b.txt) : g.phase === 'question' ? (b ? (b.done ? '✅ 제출' : '✏️ 쓰는 중') : '…') : '';
      const cheer = g.mode === 'out' && isOut(g, id) && !(g.lastOut || {})[id];
      if (cheer && m == null && !grading) m = (g.cmarks || {})[id] == null ? null : g.cmarks[id];
      return `<div class="gc ${cheer ? 'cheer' : ''} ${m === 1 ? 'o' : m === 0 ? 'x' : ''} ${!has ? 'empty' : ''} ${spotId === id ? 'spot' : ''} ${id === S.id ? 'me' : ''}" data-id="${esc(id)}">
        <div class="img" style="${img}">${txtOnly ? `<div class="tOnlyTxt">${esc(b.txt)}</div>` : ''}</div>
        <div class="nm"><span>${cheer ? '📣 ' : ''}${id === S.id ? '⭐ ' : ''}${esc(p ? p.n : '?')}${p && !p.on ? ' (나감)' : ''}</span><i>${sub}</i></div>
        ${m === 1 ? '<span class="mk">⭕</span>' : m === 0 ? '<span class="mk">❌</span>' : ''}
        ${showSpot && has ? `<button class="spotB${spotId === id ? ' on' : ''}" data-spot="${esc(id)}" title="무대에 크게 보여주기">📺</button>` : ''}
      </div>`;
    }).join('') || '<p class="tip">보드가 없어요.</p>';
  }
  $('galGrid').addEventListener('click', e => {
    const sb = e.target.closest('.spotB');
    if (sb && isHost()) { e.stopPropagation(); toggleSpot(sb.dataset.spot); return; }
    const c = e.target.closest('.gc'); if (!c) return;
    const id = c.dataset.id;
    if (!isHost()) { const b = boardOf(id); if (b && (b.img || b.txt)) { S.localSpot = id; SND.sfx('pop'); renderSpot(); } return; }
    if (S.game.phase !== 'reveal') return;
    S.gm[id] = S.gm[id] === 1 ? 0 : 1; SND.sfx('click'); renderGallery();
  });
  $('galAllO').onclick = () => { partIds(S.game).concat(cheerIds(S.game)).forEach(id => { const b = S.boards.get(id); S.gm[id] = b && (b.img || b.txt) ? 1 : 0; }); renderGallery(); };
  $('galAllX').onclick = () => { partIds(S.game).concat(cheerIds(S.game)).forEach(id => S.gm[id] = 0); renderGallery(); };
  $('galConfirm').onclick = confirmGrade;
  $('galClose').onclick = closeGallery;

  /* ---------- 📺 크게 보기 (교사가 고른 보드는 모두에게, 학생이 누른 보드는 나에게만) ---------- */
  function toggleSpot(id) {
    const g = S.game, on = g.spot && g.spot.id === id && g.spot.r === g.round;
    setGame(Object.assign({}, g, { spot: on ? null : { id, r: g.round } }));
    const p = S.players.get(id);
    if (!on) { SND.sfx('pop'); toast(`📺 ${p ? p.n : ''} 보드를 무대에 크게 띄웠어요`); addLog(`📺 Q${g.round} ${esc(p ? p.n : '')} 보드 크게 보기`); }
    else toast('📺 크게 보기를 껐어요');
    renderGallery();
  }
  let spotKey = '';
  function renderSpot() {
    const g = S.game; let id = null, local = false;
    if (g && S.localSpot) { id = S.localSpot; local = true; }
    else if (g && !isHost() && g.spot && g.spot.r === g.round && ['reveal', 'graded', 'end'].includes(g.phase) && S.spotSeen !== g.spot.id + ':' + g.spot.r) id = g.spot.id;
    const b = id ? boardOf(id) : null;
    if (!b || !(b.img || b.txt)) { $('spot').hidden = true; spotKey = ''; return; }
    const p = S.players.get(id), m = g.phase === 'graded' || g.phase === 'end' ? (g.marks || {})[id] : null;
    const key = [id, local, b.img ? b.img.length : 0, b.txt, m, g.phase].join('|');
    if (key === spotKey && !$('spot').hidden) return;
    const fresh = $('spot').hidden || !spotKey.startsWith(id + '|');
    spotKey = key;
    $('spotTag').textContent = local ? (id === S.id ? '⭐ 내 보드' : '🖼 친구 보드') : '📺 선생님이 고른 보드';
    $('spotName').textContent = (p ? p.n : '?') + (m === 1 ? ' ⭕' : m === 0 && g.kind !== 'draw' ? ' ❌' : '');
    $('spotQ').textContent = `Q${g.round} ${g.q}`;
    $('spotImg').style.backgroundImage = b.img ? `url(${b.img})` : '';
    $('spotTxt').textContent = b.img ? (b.txt ? '⌨️ ' + b.txt : '') : '';
    $('spotBig').textContent = b.img ? '' : b.txt;
    $('spotClose').hidden = isStage();
    $('spot').hidden = false;
    if (fresh) { $('spot').classList.remove('pop'); void $('spot').offsetWidth; $('spot').classList.add('pop'); if (!local) SND.sfx('pop'); }
  }
  $('spotClose').onclick = () => {
    const g = S.game;
    if (S.localSpot) S.localSpot = null; else if (g && g.spot) S.spotSeen = g.spot.id + ':' + g.spot.r;
    renderSpot();
  };
  $('spot').addEventListener('click', e => { if (e.target.id === 'spot') $('spotClose').click(); });

  /* ---------- 📺 무대 화면 ---------- */
  function stageLink() {
    const u = new URL(studentLink());
    return u.toString().replace('?', '?stage&');
  }
  function openStage() {
    const link = stageLink();
    let w = null;
    try { w = window.open(link, 'kjgb-stage-' + S.room); } catch (_) {}
    if (w) toast('📺 무대 화면을 새 창으로 열었어요. TV·프로젝터 화면으로 옮겨 전체 화면(F11)으로 띄워요');
    else { $('stageLink').value = link; openPanel('pJoin'); $('stageLink').select(); toast('📺 새 창이 막혔어요. 아래 무대 화면 주소를 복사해서 TV 쪽 브라우저에 붙여 넣어요'); }
  }
  $('bStage').onclick = openStage;
  $('openStage').onclick = openStage;
  $('copyStage').onclick = async () => {
    const v = $('stageLink').value;
    try { await navigator.clipboard.writeText(v); toast('🔗 무대 화면 주소를 복사했어요'); } catch (_) { prompt('아래 주소를 복사하세요', v); }
  };
  function setupStage() {
    $('stCode').textContent = S.room;
    const link = studentLink();
    $('stLink').textContent = link.replace(/^https?:\/\//, '');
    try { const q = qrcode(0, 'M'); q.addData(link); q.make(); $('stQr').src = q.createDataURL(8, 8); } catch (e) { $('stQr').alt = 'QR을 만들지 못했어요'; }
  }
  async function startStage() {
    const room = (params.get('room') || '').replace(/\D/g, '').slice(0, 4);
    document.body.classList.add('stage');
    $('title').hidden = true; $('game').hidden = false;
    if (!/^\d{4}$/.test(room)) { showConn('📺 무대 화면 주소에 방 코드가 없어요<br><small>선생님 화면의 📺 버튼으로 다시 열어 주세요</small>'); return; }
    Object.assign(S, { role: 'stage', id: '@stage', name: '무대', room });
    if (!GBNet.available()) { showConn('연결 도구를 불러오지 못했어요. 새로고침해 주세요.'); return; }
    const net = GBNet.client(); S.net = net;
    net.onMessage(onClientMsg); net.onClose(onClientClosed);
    showConn(`📺 무대 화면 · 방 ${room}에 연결하는 중…`);
    for (let i = 0; ; i++) {
      try { await net.connect(room); break; }
      catch (e) { showConn(`📺 방 ${room}을 찾는 중…<br><small>선생님 화면(교사 입장)이 열려 있는지 확인해 주세요</small>`); await new Promise(r => setTimeout(r, 3000)); }
    }
    showConn('');
    enterGame();
    sendHi();
  }

  /* =========================================================
     교사 메뉴 패널
     ========================================================= */
  function openPanel(id) {
    $('panel').hidden = false; $('roster').hidden = true;
    document.querySelectorAll('.pBody>section').forEach(s => s.hidden = s.id !== id);
    document.querySelectorAll('#pNav button').forEach(b => b.classList.toggle('on', b.dataset.p === id));
    if (id === 'pBank') renderBank();
    if (id === 'pRun') renderRun();
    if (id === 'pAsk') { renderTimeSeg($('aT'), 'askDur'); setTimeout(() => $('aQ').focus(), 50); }
    if (id === 'pSet') renderSet();
    if (id === 'pJoin') $('joinCount').textContent = online().length;
  }
  function closePanel() { $('panel').hidden = true; }
  $('bMenu').onclick = () => $('panel').hidden ? openPanel(document.querySelector('#pNav button.on')?.dataset.p || 'pJoin') : closePanel();
  $('pClose').onclick = closePanel;
  document.querySelectorAll('#pNav button').forEach(b => b.onclick = () => openPanel(b.dataset.p));

  function studentLink() {
    const u = new URL(location.href); u.search = '';
    u.searchParams.set('room', S.room);
    if (GBNet.DEMO) u.searchParams.set('demo', '');
    if (params.get('peerhost')) u.searchParams.set('peerhost', params.get('peerhost'));
    return u.toString().replace('demo=&', 'demo&').replace(/demo=$/, 'demo');
  }
  function setupJoinPanel() {
    $('joinCode').textContent = S.room;
    const link = studentLink();
    $('joinLink').value = link;
    $('stageLink').value = stageLink();
    try { const q = qrcode(0, 'M'); q.addData(link); q.make(); $('qrImg').src = q.createDataURL(6, 8); } catch (e) { $('qrImg').alt = 'QR을 만들지 못했어요'; }
  }
  $('copyLink').onclick = async () => {
    const v = $('joinLink').value;
    try { await navigator.clipboard.writeText(v); toast('🔗 링크를 복사했어요'); }
    catch (_) { $('joinLink').select(); try { document.execCommand('copy'); toast('🔗 링크를 복사했어요'); } catch (e) { prompt('아래 링크를 복사하세요', v); } }
  };

  // 문제 내기
  let askDur = null;
  function renderTimeSeg(el, which) {
    const cur = which === 'askDur' ? (askDur || S.settings.dur) : S.settings.dur;
    el.innerHTML = TIMES.map(t => `<button data-t="${t}" class="${t === cur ? 'on' : ''}">${t}초</button>`).join('');
    el.onclick = e => {
      const t = +e.target.dataset.t; if (!t) return;
      if (which === 'askDur') askDur = t; else { S.settings.dur = t; LS.set('settings', S.settings); askDur = null; }
      renderTimeSeg(el, which);
    };
  }
  let askKind = 'quiz';
  $('aKind').onclick = e => {
    const b = e.target.closest('button'); if (!b) return; askKind = b.dataset.k;
    document.querySelectorAll('#aKind button').forEach(x => x.classList.toggle('on', x === b));
    $('aQ').placeholder = askKind === 'draw' ? '예) 미래의 교통수단을 그려 보세요!' : '예) 발명한 사람의 권리를 일정 기간 보호해 주는 제도는?';
    $('aA').placeholder = askKind === 'draw' ? '그림 미션은 정답을 비워 두어도 돼요' : '예) 특허 / 특허권';
    if (askKind === 'draw' && !askDur) { askDur = 60; renderTimeSeg($('aT'), 'askDur'); }
  };
  $('aGo').onclick = () => {
    $('aErr').textContent = '';
    const q = $('aQ').value.trim();
    if (!q) return $('aErr').textContent = '문제를 입력해 주세요';
    if (askQuestion(q, $('aA').value, $('aE').value, askDur || S.settings.dur, askKind)) { $('aQ').value = $('aA').value = $('aE').value = ''; askDur = null; }
  };

  // 문제 은행
  let bankTab = 'base', bankPage = 0;
  const PER = 8;
  const myQ = () => LS.get('myQ', []);
  const bankList = () => bankTab === 'mine' ? myQ() : (GB_BANKS[bankTab] || GB_BANKS.base);
  const isDraw = q => q[3] === 'draw';
  function askFrom(q) { return askQuestion(q[0], q[1], q[2], isDraw(q) ? Math.max(60, S.settings.dur) : S.settings.dur, isDraw(q) ? 'draw' : 'quiz'); }
  function renderBank() {
    const list = bankList();
    $('mineCnt').textContent = myQ().length;
    document.querySelectorAll('#bankTabs button').forEach(b => b.classList.toggle('on', b.dataset.b === bankTab));
    const pages = Math.max(1, Math.ceil(list.length / PER));
    bankPage = clamp(bankPage, 0, pages - 1);
    $('bPage').textContent = `${bankPage + 1} / ${pages}`;
    $('bPrev').disabled = bankPage === 0; $('bNext').disabled = bankPage >= pages - 1;
    $('bankList').innerHTML = list.slice(bankPage * PER, bankPage * PER + PER).map((q, k) => {
      const i = bankPage * PER + k;
      return `<div class="bq ${S.used.has(q[0]) ? 'used' : ''} ${isDraw(q) ? 'draw' : ''}"><span class="n">${i + 1}</span><div class="t">${esc(q[0])}<em>${isDraw(q) ? '🎨 그림 미션 (정답 없음)' : esc(q[1] || '(정답 없음)')}</em>${q[2] ? `<small>💡 ${esc(q[2])}</small>` : ''}</div>
        <button class="go" data-i="${i}">▶ 출제</button>${bankTab === 'mine' ? `<button data-del="${i}" title="삭제">🗑</button>` : ''}</div>`;
    }).join('') || `<p class="tip">${bankTab === 'mine' ? '아직 만든 문제가 없어요. ➕ 내 문제 에서 만들어 보세요.' : ''}</p>`;
  }
  $('bankTabs').onclick = e => { const b = e.target.closest('button'); if (!b) return; bankTab = b.dataset.b; bankPage = 0; renderBank(); };
  $('bPrev').onclick = () => { bankPage--; renderBank(); };
  $('bNext').onclick = () => { bankPage++; renderBank(); };
  $('bankRand').onclick = () => {
    const list = bankList(); if (!list.length) return toast('목록에 문제가 없어요');
    const left = list.filter(q => !S.used.has(q[0])), pool = left.length ? left : list;
    askFrom(pool[Math.floor(Math.random() * pool.length)]);
  };
  $('hideAns').onchange = e => $('pBank').classList.toggle('hideAns', e.target.checked);
  $('bankList').onclick = e => {
    const go = e.target.closest('[data-i]'), del = e.target.closest('[data-del]');
    const list = bankList();
    if (go) { const q = list[+go.dataset.i]; if (q) askFrom(q); }
    if (del) { const l = myQ(); const q = l[+del.dataset.del]; if (q && confirm(`이 문제를 지울까요?\n${q[0]}`)) { l.splice(+del.dataset.del, 1); LS.set('myQ', l); renderBank(); } }
  };

  // 내 문제 만들기
  function msg(t) { $('mMsg').textContent = t; clearTimeout(msg.t); msg.t = setTimeout(() => $('mMsg').textContent = '', 3000); }
  $('mSave').onclick = () => {
    const q = $('mQ').value.trim(); if (!q) return msg('문제를 입력해 주세요');
    const l = myQ(); l.push([q, $('mA').value.trim(), $('mE').value.trim(), $('mDraw').checked ? 'draw' : '']); LS.set('myQ', l);
    $('mQ').value = $('mA').value = $('mE').value = ''; $('mDraw').checked = false; msg(`저장했어요! (내 문제 ${l.length}개)`);
  };
  $('mBulkSave').onclick = () => {
    const rows = $('mBulk').value.split('\n').map(s => s.trim()).filter(Boolean).map(s => s.split('|').map(x => x.trim())).filter(r => r[0]);
    if (!rows.length) return msg('붙여넣은 문제가 없어요');
    const l = myQ(); rows.forEach(r => l.push([r[0], r[1] || '', r[2] || '', r[0].startsWith('🎨') ? 'draw' : ''])); LS.set('myQ', l);
    $('mBulk').value = ''; msg(`${rows.length}문제를 저장했어요! (내 문제 ${l.length}개)`);
  };
  $('mExport').onclick = () => {
    const blob = new Blob([JSON.stringify(myQ(), null, 1)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = '골든벨-내문제.json'; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };
  $('mImport').onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    const txt = await f.text(); let rows = [];
    try { const j = JSON.parse(txt); if (Array.isArray(j)) rows = j.filter(r => Array.isArray(r) && r[0]).map(r => [String(r[0]), String(r[1] || ''), String(r[2] || ''), r[3] === 'draw' ? 'draw' : '']); }
    catch (_) { rows = txt.split('\n').map(s => s.split('|').map(x => x.trim())).filter(r => r[0]); }
    const l = myQ(); rows.forEach(r => l.push([r[0], r[1] || '', r[2] || '', r[3] === 'draw' || String(r[0]).startsWith('🎨') ? 'draw' : ''])); LS.set('myQ', l);
    msg(`${rows.length}문제를 불러왔어요! (내 문제 ${l.length}개)`); e.target.value = '';
  };

  // 진행
  function renderRun() {
    if ($('panel').hidden || $('pRun').hidden) return;
    const g = S.game;
    document.querySelectorAll('#runMode button').forEach(b => b.classList.toggle('on', b.dataset.m === (g.nextMode || g.mode)));
    $('modeNote').textContent = (g.nextMode && g.nextMode !== g.mode) ? `지금은 ${g.mode === 'out' ? '탈락형' : '점수형'} · 새 게임을 시작할 때 ${g.nextMode === 'out' ? '탈락형' : '점수형'}으로 바뀌어요` : (g.round > 0 ? '새 게임을 시작할 때 바뀌어요' : '');
    $('sOn').textContent = online().length; $('sAlive').textContent = alive().length; $('sRound').textContent = g.round; $('sPhase').textContent = PHASE_KO[g.phase];
  }
  $('runMode').onclick = e => { const b = e.target.closest('button'); if (b) setMode(b.dataset.m); };
  $('seatShuffle').onclick = () => reseat('shuffle');
  $('seatName').onclick = () => reseat('name');
  $('seatNum').onclick = () => reseat('num');
  $('rNew').onclick = () => { if (confirm('새 게임을 시작할까요? (모두 부활 · 점수 0 · 1번부터)')) { resetGame(); closePanel(); } };
  $('rRevive').onclick = () => { revive(); };
  $('rEnd').onclick = () => { if (confirm('게임을 끝내고 우승자를 발표할까요?')) { endGame(); closePanel(); } };
  $('rClose').onclick = closeRoom;
  $('nGo').onclick = () => { const t = $('nTxt').value.trim(); if (!t) return; bcast({ k: 'nt', txt: t }); addLog(`📢 ${esc(t)}`); $('nTxt').value = ''; toast('📢 공지를 보냈어요'); };
  $('nTxt').addEventListener('keydown', e => { if (e.key === 'Enter') $('nGo').click(); });
  function addLog(html) {
    const d = new Date(); S.log.push(`<small>${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}</small> ${html}`);
    if (S.log.length > 200) S.log.shift();
    renderLog();
  }
  function renderLog() { if (!isHost()) return; $('log').innerHTML = S.log.length ? S.log.slice().reverse().map(l => `<p>${l}</p>`).join('') : '<p class="tip">아직 기록이 없어요</p>'; }

  // 설정
  function renderSet() {
    renderTimeSeg($('setT'), 'set');
    $('setCheerEvery').value = String(S.settings.cheerEvery | 0); $('setCheerTop').value = String(S.settings.cheerTop || 1);
    $('setSafe').checked = S.settings.safe; $('setLast').checked = S.settings.last;
  }
  $('setSafe').onchange = e => { S.settings.safe = e.target.checked; LS.set('settings', S.settings); };
  $('setLast').onchange = e => { S.settings.last = e.target.checked; LS.set('settings', S.settings); };
  $('setCheerEvery').onchange = e => { S.settings.cheerEvery = +e.target.value; LS.set('settings', S.settings); setGame(Object.assign({}, S.game, { cheerEvery: S.settings.cheerEvery })); };
  $('setCheerTop').onchange = e => { S.settings.cheerTop = +e.target.value; LS.set('settings', S.settings); };
  $('botAdd').onclick = () => addBots(10);
  $('botDel').onclick = clearBots;

  /* ---------- 명단 ---------- */
  function renderRoster() {
    if ($('roster').hidden) return;
    const g = S.game;
    const list = students().sort((a, b) => (b.on - a.on) || (a.seat - b.seat));
    $('rosterCnt').textContent = `접속 ${online().length}명`;
    $('rosterList').innerHTML = list.map(p => {
      const st = !p.on ? '나감' : g.mode === 'out' ? (isOut(g, p.id) ? '📣 응원단' : '🙋 생존') : '';
      const sc = g.round > 0 ? ` · ${g.scores[p.id] || 0}점` : '';
      return `<div class="rp ${p.on ? '' : 'off'}"><span class="dot" style="background:${SC.COLORS[p.l?.c | 0]}"></span><span class="nm"><small style="color:#6b7280">${(p.seat | 0) + 1}번 자리</small> ${esc(p.n)}${p.id === S.id ? ' (나)' : ''}</span><span class="st">${st}${sc}</span>${isHost() ? `<button data-kick="${esc(p.id)}">내보내기</button>` : ''}</div>`;
    }).join('') || '<p class="tip">아직 아무도 없어요</p>';
  }
  $('rosterList').onclick = e => { const b = e.target.closest('[data-kick]'); if (b) kick(b.dataset.kick); };

  /* ---------- 공지·끝 화면·토스트 ---------- */
  let ntT = 0;
  function showNotice(t) { $('noticeTxt').textContent = t; $('notice').hidden = false; SND.sfx('notice'); if (isStage()) { clearTimeout(ntT); ntT = setTimeout(() => $('notice').hidden = true, 10000); } }
  $('noticeOk').onclick = () => $('notice').hidden = true;
  function showEnd(g) {
    const w = g.winners || [];
    $('endTitle').textContent = w.length ? (g.mode === 'out' ? (w.length === 1 ? `${w[0]}, 골든벨을 울렸어요!` : `${w.length}명이 끝까지 살아남았어요!`) : `최고 점수: ${w.join(', ')}`) : '이번 게임 끝!';
    const medal = i => ['🥇', '🥈', '🥉'][i] || (i + 1);
    let rows = '';
    if (g.mode === 'score') {
      let last = null, place = 0;
      rows = (g.rank || []).slice(0, 10).map((r, i) => { if (r.s !== last) { place = i; last = r.s; } return `<div class="rk"><span class="m">${medal(place)}</span><span>${esc(r.n)}</span><span class="s">${r.s}점</span></div>`; }).join('');
    } else rows = w.map(n => `<div class="rk"><span class="m">👑</span><span>${esc(n)}</span><span class="s">생존</span></div>`).join('');
    $('endList').innerHTML = rows;
    $('endOv').hidden = false;
  }
  $('endClose').onclick = () => $('endOv').hidden = true;
  let bannerT = 0;
  function banner(m) { const b = $('banner'); b.textContent = m; b.hidden = false; b.classList.remove('go'); void b.offsetWidth; b.classList.add('go'); clearTimeout(bannerT); bannerT = setTimeout(() => b.hidden = true, 4200); }
  let toastT = 0;
  function toast(m, kind = '') { const t = $('toast'); t.textContent = m; t.className = 'show ' + kind; clearTimeout(toastT); toastT = setTimeout(() => t.className = '', 2600); }

  /* =========================================================
     매 프레임
     ========================================================= */
  let last = performance.now(), slow = 0;
  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    const t = now / 1000;
    if (S.game) {
      moveSelf(dt);
      if (isHost()) botTick(dt);
      syncViews(dt, t);
      if (S.camMode === 'follow') { const me = S.players.get(S.id); if (me) { const v = S.views.get(S.id); SC.camGoal.tx = v ? v.pos.x : me.x; SC.camGoal.tz = v ? v.pos.z : me.z; SC.camGoal.ty = 1.4 + (v ? v.y : 0); } }
      updateHud(); drawSB(); renderCheerTop();
      slow += dt;
      if (slow > .5) { slow = 0; updateFloatBtns(); if (isHost()) { renderTbar(); renderRun(); if (!$('gal').hidden && S.game.phase === 'question') renderGallery(); } renderRoster(); if (isHost() && !$('panel').hidden && !$('pJoin').hidden) $('joinCount').textContent = online().length; }
    }
    SC.render(dt, t);
    requestAnimationFrame(frame);
  }

  if (params.has('stage')) startStage();

  // 디버그·테스트용
  window.__gb = { S, askQuestion, reveal, confirmGrade, endGame, resetGame, revive, addBots };
})();
