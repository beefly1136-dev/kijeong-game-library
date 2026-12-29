/* 진행 화면과 학생 화면이 함께 쓰는 것 */
(function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s), params = new URLSearchParams(location.search);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const store = S => ({ get(k) { try { return JSON.parse(S().getItem('dl.' + k)); } catch (_) { return null; } }, set(k, v) { try { S().setItem('dl.' + k, JSON.stringify(v)); } catch (_) {} }, del(k) { try { S().removeItem('dl.' + k); } catch (_) {} } });
  const LS = store(() => localStorage), SS = store(() => sessionStorage);
  function toast(t) { const e = $('#toast'); e.textContent = t; e.className = 'on'; clearTimeout(toast.t); toast.t = setTimeout(() => { e.className = ''; }, 3200); }
  function sheet(h) { const e = $('#sheet'); e.hidden = !h; if (e._h !== h) { e._h = h; e.innerHTML = h ? `<div class="paper">${h}</div>` : ''; } }
  const acts = { close: () => sheet('') };
  document.addEventListener('click', e => {
    if (e.target.id === 'sheet') return sheet(''); const b = e.target.closest('[data-a]'); if (!b || b.disabled) return;
    const f = acts[b.dataset.a]; if (f) { Sound.play('tap'); f(b.dataset.v, b); }
  });
  /* 바뀐 때에만 다시 그린다 */
  function put(el, h) { if (typeof el === 'string') el = $(el); if (!el || el._h === h) return false; el._h = h; el.innerHTML = h; return true; }

  const RULES = [['올라간다', '그 수심만큼 코인을 얻는다'], ['더 내려간다', '한계에 닿으면 부서지고, 안에 있던 사람은 0코인이다'], ['그대로 말하기', '들은 사람이 살아 돌아오면 1코인을 얻는다'], ['지어내기', '들은 사람이 부서지면 2코인을 얻는다'], ['보물', '가장 깊은 곳에서 살아 나온 사람이 나눠 갖는다']];
  const end = (n, a, b, l) => l.includes(n) ? a : b, iga = n => end(n, '이', '가', [3, 6, 7, 8, 10]), ro = n => end(n, '으로', '로', [3, 6, 10]);   /* 숫자 뒤의 조사 */
  window.App = { iga, ro, $, params, esc, LS, SS, toast, sheet, acts, put, rules: () => `<ol class="rules">${RULES.map(r => `<li><b>${r[0]}</b><span>${r[1]}</span></li>`).join('')}</ol>` };
})();
