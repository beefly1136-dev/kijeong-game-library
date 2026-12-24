/* 진행 화면과 학생 화면이 함께 쓰는 것 */
(function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s), params = new URLSearchParams(location.search);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const sg = v => v < 0 ? '−' + -v : '+' + v, room = n => String.fromCharCode(65 + n % 26) + (n > 25 ? Math.floor(n / 26) + 1 : '');
  const store = S => ({ get(k) { try { return JSON.parse(S().getItem('lv.' + k)); } catch (_) { return null; } }, set(k, v) { try { S().setItem('lv.' + k, JSON.stringify(v)); } catch (_) {} }, del(k) { try { S().removeItem('lv.' + k); } catch (_) {} } });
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

  /* 금고 문이 열리는 그림: 연속 렌더링 17장을 이어 보여 준다 */
  const N = 17, frames = []; let asked = false;
  function load() { if (asked) return; asked = true; for (let i = 0; i < N; i++) { const m = new Image(); m.src = `img/safe${i}.webp`; frames.push(m); } }
  function safe(el) {
    if (el._safe) return el._safe; load();
    el.innerHTML = '<canvas width="720" height="720"></canvas><b></b>'; const g = $('canvas', el).getContext('2d'), b = $('b', el); let at = 0, to = 0, t0 = 0, run = false;
    const draw = () => { const i = Math.round(at), m = frames[i]; if (m && m.complete && m.naturalWidth) g.drawImage(m, 0, 0, 720, 720); else if (m) m.onload = draw; b.style.opacity = Math.max(0, (at - 9) / 6); };
    const step = t => { if (!el.isConnected) { run = false; return; } const d = Math.min(300, t - t0); t0 = t; const v = (to > at ? 16 / 650 : 16 / 260) * d; at = to > at ? Math.min(to, at + v) : Math.max(to, at - v); draw(); if (at !== to) requestAnimationFrame(step); else run = false; };
    const go = x => { to = x ? N - 1 : 0; if (!run && at !== to) { run = true; t0 = performance.now(); requestAnimationFrame(step); } };
    draw(); return el._safe = { open(n) { b.textContent = n; go(true); }, close() { go(false); }, set(n) { b.textContent = n; at = to = N - 1; draw(); }, shut() { at = to = 0; draw(); } };
  }
  const RULES = [['말한다', '들키지 않으면 말한 수만큼 코인을 얻는다'], ['의심한다', '맞으면 건 코인만큼 빼앗는다'], ['틀리면', '건 코인만큼 빼앗긴다']];
  window.App = { $, params, esc, sg, room, LS, SS, toast, sheet, acts, put, safe, RULES, rules: () => `<ol class="rules">${RULES.map(r => `<li><b>${r[0]}</b><span>${r[1]}</span></li>`).join('')}</ol>` };
})();
