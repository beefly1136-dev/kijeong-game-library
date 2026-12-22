// 게임 위에 뜨는 두 창: 활동 보고서와 교사 모드 비밀번호.
// 보고서에 쓴 글은 어디에도 보내거나 저장하지 않아요. 저장 단추를 눌렀을 때 이 기기에서 PNG 파일로만 만들어요.
const REPORT = (() => {
  // 교사 모드 비밀번호의 SHA-256 값이에요. 비밀번호 자체는 여기에 적지 않아요
  const KEY = '71759b31391eedd67bb19505f04268c26fbb4a09a4df833b3ef8c0dc4b156193';
  const css = `
  .rp{position:fixed;inset:0;z-index:9;display:flex;align-items:center;justify-content:center;background:#120e20cc;font:400 15px/1.55 Galmuri11,sans-serif;color:#fff;padding:12px;box-sizing:border-box}
  .rp form{background:#2a2140;border:2px solid #ffd23e;outline:2px solid #1b1220;width:min(680px,100%);max-height:100%;overflow:auto;padding:16px 18px;box-sizing:border-box;-webkit-overflow-scrolling:touch}
  .rp h2{margin:0 0 10px;font-size:18px;color:#ffe066}.rp label{display:block;margin:10px 0 4px;color:#ffe9b0}.rp .two{display:grid;grid-template-columns:1fr 1fr;gap:12px}
  .rp input,.rp textarea,.rp select{width:100%;box-sizing:border-box;font:inherit;font-size:16px;color:#fff;background:#171022;border:2px solid #6d5aa0;padding:7px 9px;border-radius:0}.rp textarea{resize:vertical;min-height:62px}
  .rp input:focus,.rp textarea:focus,.rp select:focus,.rp button:focus-visible{outline:2px solid #ffe066;outline-offset:1px}
  .rp .bt{display:flex;gap:10px;margin-top:14px;flex-wrap:wrap}.rp button,.rp a{font:inherit;color:#fff;background:#3a2f5c;border:2px solid #8a7ad8;padding:8px 16px;cursor:pointer;text-decoration:none}.rp .go{background:#c2542e;border-color:#ffe08a}
  .rp p{margin:8px 0 0;color:#ffc7a8;min-height:1.5em}.rp img{display:block;width:100%;max-width:420px;margin:12px auto 0;border:2px solid #6d5aa0}
  .rp [hidden]{display:none}
  .rp .pw{width:min(340px,100%)}`;
  let el = null; const esc = e => { if (e.key === 'Escape') { e.preventDefault(); close(); } };
  function show(html) { close(); if (!document.getElementById('rpcss')) { const s = document.createElement('style'); s.id = 'rpcss'; s.textContent = css; document.head.append(s); } el = document.createElement('div'); el.className = 'rp'; el.innerHTML = html; document.body.append(el); addEventListener('keydown', esc); const q = el.querySelector('input,textarea'); if (q) q.focus(); return el; }
  function close() { if (el) { el.remove(); el = null; removeEventListener('keydown', esc); const c = document.getElementById('c'); if (c) c.focus(); } }
  function pass(ok) {
    const d = show('<form class="pw" autocomplete="off"><h2>교사 모드</h2><label for="rp0">비밀번호</label><input id="rp0" type="password" autocomplete="off"><p role="status"></p><div class="bt"><button class="go">확인</button><button type="button" class="x">닫기</button></div></form>'), f = d.querySelector('form'), m = d.querySelector('p'), i = d.querySelector('input'); d.querySelector('.x').onclick = close;
    f.onsubmit = async e => { e.preventDefault(); if (!globalThis.crypto || !crypto.subtle) { m.textContent = '보안 연결(https)로 열어야 쓸 수 있어요'; return; } const h = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(i.value)))].map(v => v.toString(16).padStart(2, '0')).join(''); if (h === KEY) { close(); ok(); } else { m.textContent = '비밀번호가 달라요'; i.value = ''; i.focus(); } };
  }
  const JOB = ['mech', 'arch', 'pilot', 'sig', 'bio'];
  function open(D) {
    const T = LEARN.TECH, opts = JOB.map(j => `<option value="${j}"${D.main === j ? ' selected' : ''}>${T[j].n}</option>`).join('');
    const d = show(`<form autocomplete="off"><h2>테크스토리 활동 보고서</h2><div class="two"><div><label for="r1">학번</label><input id="r1" maxlength="12"></div><div><label for="r2">이름</label><input id="r2" maxlength="12"></div></div>
    <label for="r3">게임에서 가장 깊이 배운 기술을 고른 까닭</label><textarea id="r3" maxlength="160"></textarea>
    <div class="two"><div><label for="r4">우리 생활에서 찾은 기술</label><select id="r4">${opts}</select></div><div><label for="r5">어떤 물건이나 일인가요?</label><input id="r5" maxlength="40"></div></div>
    <label for="r6">그 기술은 어떤 문제를 해결하나요?</label><textarea id="r6" maxlength="160"></textarea><label for="r7">활동을 마치고 새로 알거나 느낀 점</label><textarea id="r7" maxlength="200"></textarea>
    <p role="status"></p><div class="bt"><button class="go">보고서 만들기</button><a hidden download="테크스토리_활동보고서.png">PNG 저장</a><button type="button" class="x">닫기</button></div><img alt="완성한 활동 보고서" hidden></form>`), $ = q => d.querySelector(q), f = $('form'), m = $('p'), v = i => $('#r' + i).value.trim(); $('.x').onclick = close;
    f.oninput = () => { $('a').hidden = true; $('img').hidden = true; m.textContent = ''; };
    f.onsubmit = async e => {
      e.preventDefault(); const miss = [1, 2, 3, 5, 6, 7].find(i => !v(i)); if (miss) { m.textContent = '비어 있는 칸을 채워요'; $('#r' + miss).focus(); return; }
      await Promise.all([document.fonts.load('24px Galmuri11', '가'), document.fonts.load('700 24px Galmuri11', '가')]).catch(() => { }); const c = paper(D, v), b = await new Promise(r => c.toBlob(r, 'image/png')), a = $('a'); a.href = $('img').src = URL.createObjectURL(b); a.download = `테크스토리_${v(1)}_${v(2)}.png`; a.hidden = false; $('img').hidden = false; m.textContent = '보고서를 완성했어요. PNG 저장을 눌러요'; a.focus(); a.scrollIntoView({ block: 'center' });
    };
  }
  function paper(D, v) {
    const c = document.createElement('canvas'), W = 1240, H = 1754, g = c.getContext('2d'); c.width = W; c.height = H; const F = (z, b) => g.font = `${b ? 700 : 400} ${z}px Galmuri11, sans-serif`, R = (x, y, w, h, k) => { g.fillStyle = k; g.fillRect(x, y, w, h); }, t = (s, x, y, z, k = '#2a2140', b = 0, a = 'left') => { F(z, b); g.textAlign = a; g.textBaseline = 'top'; g.fillStyle = k; g.fillText(s, x, y); };
    const wrap = (s, w, z) => { F(z); const o = []; for (const para of s.split('\n')) { let l = ''; for (const word of para.split(' ')) { let q = word; if (g.measureText(l ? l + ' ' + q : q).width <= w) { l = l ? l + ' ' + q : q; continue; } if (l) o.push(l); l = ''; while (g.measureText(q).width > w) { let n = q.length; while (g.measureText(q.slice(0, n)).width > w) n--; o.push(q.slice(0, n)); q = q.slice(n); } l = q; } o.push(l); } return o; };
    R(0, 0, W, H, '#fffaf0'); R(0, 0, W, 148, '#2a2140'); R(0, 148, W, 8, '#ffd23e'); t('테크스토리 활동 보고서', 70, 48, 48, '#ffe066', 1); t(`${v(1)}  ${v(2)}`, W - 70, 60, 32, '#ffffff', 1, 'right');
    let y = 196; const J = D.main || 'mech', head = s => { R(70, y, 10, 34, '#ff8a4a'); t(s, 94, y + 2, 30, '#5e2318', 1); y += 52; }, para = (s, n) => { const L = wrap(s, W - 200, 26).slice(0, n); R(70, y, W - 140, n * 38 + 28, '#f3e8d4'); L.forEach((l, i) => t(l, 98, y + 16 + i * 38, 26)); y += n * 38 + 56; };
    head('나의 기록'); const box = [['고른 길', STORY.rank[J] || LEARN.TECH[J].n], ['레벨', String(D.lv)], ['걸린 시간', `${D.time / 60 | 0}분`], ['잡은 몬스터', D.kills + '마리']]; box.forEach(([a, b], i) => { const w = (W - 140 - 48) / 4, x = 70 + i * (w + 16); R(x, y, w, 100, '#2a2140'); t(a, x + w / 2, y + 16, 22, '#c9bfe0', 0, 'center'); t(b, x + w / 2, y + 50, 28, '#ffe066', 1, 'center'); }); y += 136;
    head('알아낸 기술 원리'); const K = Object.entries(LEARN.BOOK); K.forEach(([k, [n, , col]], i) => { const w = (W - 140 - 48) / 4, x = 70 + (i % 4) * (w + 16), Y = y + (i >> 2) * 62, on = D.know[k]; R(x, Y, w, 50, on ? '#3a2f5c' : '#e4d9c6'); if (on) R(x, Y, 8, 50, col); t(on ? n : '아직', x + 22, Y + 13, 22, on ? '#ffffff' : '#a89880', on ? 1 : 0); if (on) t(on.miss ? '다시 풀어서' : '한 번에', x + w - 12, Y + 15, 18, on.miss ? '#c9bfe0' : '#a8f08a', 0, 'right'); }); y += Math.ceil(K.length / 4) * 62 + 24;
    head(`${LEARN.TECH[J].n}을 더 깊이 배우기로 한 까닭`); para(v(3), 4); head(`우리 생활에서 찾은 ${LEARN.TECH[v(4)].n}: ${v(5)}`.slice(0, 40)); para(v(6), 4); head('새로 알거나 느낀 점'); para(v(7), 5); t('기술가정 게임 테크스토리: 깨진 코어', W / 2, H - 46, 20, '#a89880', 0, 'center'); return c;
  }
  return { open, pass, close, paper, get on() { return !!el; } };
})();
