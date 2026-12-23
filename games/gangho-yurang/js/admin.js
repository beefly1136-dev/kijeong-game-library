'use strict';
// =====================================================================
//  강호유랑 — admin: 교사 모드 (Ctrl+Shift+A)
//  비밀번호 원문은 두지 않고 SHA-256 값만 둔다. 로그인은 창을 닫으면 풀리고,
//  해금 여부는 이 기기의 브라우저에 남는다 (다시 잠글 때까지).
// =====================================================================
(function (G) {
  const HASH = '71759b31391eedd67bb19505f04268c26fbb4a09a4df833b3ef8c0dc4b156193';
  const LOGIN = 'gangho_teacher', ALL = 'gangho_unlock_all';
  let login = false, all = false, box = null;
  try { login = sessionStorage.getItem(LOGIN) === '1'; } catch (e) { /* 저장 불가 */ }
  try { all = localStorage.getItem(ALL) === '1'; } catch (e) { /* 저장 불가 */ }

  const sha = async (t) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t))), (x) => x.toString(16).padStart(2, '0')).join('');
  const FONT = 'font-family:Noto Serif KR,serif;box-sizing:border-box;border-radius:3px;';
  const btn = (bg) => `${FONT}flex:1;min-width:130px;padding:12px;font-size:17px;font-weight:700;color:#ece2cc;background:${bg};border:0;cursor:pointer`;
  const names = () => G.BOSS_ORDER.map((k) => G.SECTS[k].name).join(' · ');

  G.Admin = {
    all: () => all,
    isOpen: () => !!box,
    setAll(on) {
      all = on;
      try { if (on) localStorage.setItem(ALL, '1'); else localStorage.removeItem(ALL); } catch (e) { /* 이번 판에만 적용 */ }
      const g = G.game;
      // 고르는 화면이면 바로 반영한다. 다시 잠글 때는 이미 고른 원수가 남지 않게 처음부터 고른다
      if (g && g.scene === 'select' && g.sel) { if (on) G.selectOrder(g.sel.mode); else g.toSelect(g.sel.mode); } else G.selectOrder('solo');
      if (g) g.toast = { text: on ? '모든 캐릭터 해금' : '해금을 원래대로 되돌림', t: 120 };
      G.audio.play('select');
    },
    open() {
      if (box) return;
      const g = G.game;
      if (g && !g.pz && g.canPause()) g.openPause(); // 싸우는 중이면 멈춰 둔다
      G.input.held.clear(); G.input.pressed.clear();
      box = document.createElement('div'); box.id = 'teacher-mode';
      box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', '교사 모드');
      box.style.cssText = 'position:fixed;inset:0;z-index:60;display:flex;align-items:center;justify-content:center;background:rgba(10,8,6,.72);touch-action:auto';
      box.addEventListener('click', (e) => { if (e.target === box) this.close(); });
      document.body.appendChild(box);
      this.draw();
    },
    close() { if (box) { box.remove(); box = null; G.input.held.clear(); G.input.pressed.clear(); } },
    draw() {
      const head = '<div style="font:400 42px/1 \'Nanum Brush Script\',cursive;margin-bottom:12px">교사 모드</div>';
      const card = (h) => `<form style="${FONT}margin:0;width:min(92vw,480px);max-height:92vh;overflow:auto;padding:24px;background:#ece2cc;color:#16120e;box-shadow:0 20px 60px rgba(0,0,0,.6);font-size:16px;line-height:1.6;text-align:left">${head}${h}</form>`;
      const row = 'display:flex;gap:10px;flex-wrap:wrap;margin-top:14px';
      if (!login) {
        box.innerHTML = card(`<label for="tm-pw" style="display:block;margin-bottom:6px">비밀번호를 입력하세요.</label>
          <input id="tm-pw" type="password" autocomplete="off" style="${FONT}width:100%;padding:11px 12px;font-size:18px;color:#16120e;background:#fffaf0;border:2px solid #16120e">
          <p id="tm-msg" aria-live="polite" style="margin:8px 0 0;min-height:1.6em;color:#a5241b;font-weight:700"></p>
          <div style="${row};margin-top:4px"><button type="submit" style="${btn('#a5241b')}">확인</button><button type="button" id="tm-close" style="${btn('#16120e')}">닫기</button></div>`);
        const pw = box.querySelector('#tm-pw'), msg = box.querySelector('#tm-msg');
        box.querySelector('form').onsubmit = async (e) => {
          e.preventDefault();
          let ok = false;
          try { ok = (await sha(pw.value.trim().toLowerCase())) === HASH; } catch (err) { msg.textContent = '이 브라우저에서는 비밀번호를 확인할 수 없습니다.'; return; }
          if (!box) return;
          if (!ok) { msg.textContent = '비밀번호가 맞지 않습니다.'; pw.value = ''; pw.focus(); G.audio.play('deny'); return; }
          login = true; try { sessionStorage.setItem(LOGIN, '1'); } catch (err) { /* 저장 불가 */ }
          this.draw();
        };
        pw.focus();
      } else {
        box.innerHTML = card(`<p style="margin:0 0 6px">캐릭터 해금: <b style="color:${all ? '#a5241b' : '#16120e'}">${all ? '모두 해금됨' : '기본 (엔딩을 보면 해금)'}</b></p>
          <p style="margin:0;font-size:15px">${names()}<br>빠른 비무, 둘이서 비무, 연습에서 고를 수 있습니다. 이 기기에만 적용되며, 다시 잠글 때까지 유지됩니다.</p>
          <div style="${row}"><button type="submit" style="${btn('#a5241b')}">${all ? '원래대로 잠그기' : '모든 캐릭터 해금'}</button><button type="button" id="tm-close" style="${btn('#16120e')}">닫기</button></div>
          <button type="button" id="tm-out" style="${FONT}margin-top:12px;padding:6px 0;font-size:15px;color:#16120e;background:none;border:0;text-decoration:underline;cursor:pointer">교사 모드 로그아웃</button>`);
        const f = box.querySelector('form');
        f.onsubmit = (e) => { e.preventDefault(); this.setAll(!all); this.draw(); };
        box.querySelector('#tm-out').onclick = () => { login = false; try { sessionStorage.removeItem(LOGIN); } catch (err) { /* 무시 */ } this.close(); };
        f.querySelector('button').focus();
      }
      box.querySelector('#tm-close').onclick = () => this.close();
    },
  };

  // 게임보다 먼저 받아서, 창이 떠 있는 동안에는 키가 게임으로 넘어가지 않게 한다
  addEventListener('keydown', (e) => {
    if (e.ctrlKey && e.shiftKey && !e.altKey && e.code === 'KeyA') {
      e.preventDefault(); e.stopImmediatePropagation();
      if (!e.repeat) { if (box) G.Admin.close(); else G.Admin.open(); }
      return;
    }
    if (!box) return;
    e.stopImmediatePropagation();
    if (e.code === 'Escape') { e.preventDefault(); G.Admin.close(); return; }
    if (e.code === 'Tab') { // 창 안에서만 돈다
      const it = [...box.querySelectorAll('input,button')], i = it.indexOf(document.activeElement);
      e.preventDefault(); it[(i + (e.shiftKey ? -1 : 1) + it.length) % it.length].focus();
    }
  }, true);
})(window.G);
