/* 진행 화면과 학생 화면이 함께 쓰는 것 */
(function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s), params = new URLSearchParams(location.search);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const store = S => ({ get(k) { try { return JSON.parse(S().getItem('fb.' + k)); } catch (_) { return null; } }, set(k, v) { try { S().setItem('fb.' + k, JSON.stringify(v)); } catch (_) {} }, del(k) { try { S().removeItem('fb.' + k); } catch (_) {} } });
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

  /* 건너기 장면의 시간표(ms). 진행 화면과 학생 기기가 같은 순간에 결과를 본다 */
  const WALK = 1500, HOLD = 1100, AFTER = 2900, END = 7000;
  const gap = n => Math.min(420, 2900 / Math.max(1, n));
  function sched(o) { let t = 0; const a = o.list.map(b => { const at = b.n ? 700 + (b.n - 1) * gap(b.n) + WALK + HOLD : 1700, r = Object.assign({}, b, { start: t, at: t + at }); t = r.stop = t + at + (b.n ? AFTER : 1500); return r; }); return { a, end: t, total: t + END }; }
  const RULES = b => [['버티는 인원', '넘치면 다리가 무너져 그 위의 모두가 0코인입니다'], ['걸린 코인', '버티면 건넌 사람끼리 똑같이 나눕니다'], ['약속', `다리가 하나도 무너지지 않으면, 약속을 지킨 사람 모두가 ${b}코인을 더 받습니다`]];
  window.App = { $, params, esc, LS, SS, toast, sheet, acts, put, sched, gap, WALK, rules: b => `<ol class="rules">${RULES(b).map(r => `<li><b>${r[0]}</b><span>${r[1]}</span></li>`).join('')}</ol>` };
})();
