/* 진행 화면과 학생 화면이 함께 쓰는 것 */
(function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s), K = window.GAME.key + '5.';   /* 규칙이 바뀐 다섯 번째 판. 예전 기록과 섞이지 않게 한다 */
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])), sg = v => v < 0 ? '−' + -v : v ? '+' + v : '0';
  const store = (S, k0) => ({ get(k) { try { return JSON.parse(S().getItem(k0 + k)); } catch (_) { return null; } }, set(k, v) { try { S().setItem(k0 + k, JSON.stringify(v)); } catch (_) {} }, del(k) { try { S().removeItem(k0 + k); } catch (_) {} } });
  const LS = store(() => localStorage, K), SS = store(() => sessionStorage, window.GAME.key + '.');
  function toast(t) { const e = $('#toast'); e.textContent = t; e.className = 'on'; clearTimeout(toast.t); toast.t = setTimeout(() => { e.className = ''; }, 3200); }
  function sheet(h) { const e = $('#sheet'); e.hidden = !h; if (e._h !== h) { e._h = h; e.innerHTML = h ? `<div class="paper">${h}</div>` : ''; } }
  const acts = { close: () => sheet('') };
  document.addEventListener('click', e => {
    if (e.target.id === 'sheet') return sheet(''); const b = e.target.closest('[data-a]'); if (!b || b.disabled) return;
    const f = acts[b.dataset.a]; if (f) { if (b.dataset.a !== 'mute') Sound.play('tap'); f(b.dataset.v, b); if (b.closest('#bar')) b.blur(); }
  });
  /* 바뀐 때에만 다시 그린다 */
  function put(el, h) { if (typeof el === 'string') el = $(el); if (!el || el._h === h) return false; el._h = h; el.innerHTML = h; return true; }
  const rules = () => `<ol class="rules">${GAME.rules.map(r => `<li><b>${r[0]}</b><span>${r[1]}</span></li>`).join('')}</ol>`;
  /* 꾹 눌러야 보이는 것: data-h가 있는 요소를 누르는 동안 GAME.hold(켜짐, 요소)를 부른다 */
  let held = null; const up = () => { if (held) { const h = held; held = null; GAME.hold(false, h); } }, down = e => { up(); held = e; GAME.hold(true, e); };
  document.addEventListener('pointerdown', e => { const h = e.target.closest('[data-h]'); if (h) { e.preventDefault(); down(h); } }); ['pointerup', 'pointercancel', 'blur'].forEach(t => addEventListener(t, up));
  document.addEventListener('keydown', e => { if (!e.repeat && e.target.matches && e.target.matches('[data-h]') && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); down(e.target); } }); document.addEventListener('keyup', up);
  document.addEventListener('contextmenu', e => { if (e.target.closest('[data-h]')) e.preventDefault(); });
  window.App = { $, esc, sg, LS, SS, toast, sheet, acts, put, rules };
})();
