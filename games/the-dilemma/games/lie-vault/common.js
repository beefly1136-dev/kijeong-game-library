/* 진행 화면과 학생 화면이 함께 쓰는 것 */
(function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s), params = new URLSearchParams(location.search);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const sg = v => v < 0 ? '−' + -v : v ? '+' + v : '0';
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

  /* 금고 문이 열리는 그림: 연속 렌더링 17장을 이어 보여 준다. 닫힌 모습은 보석과 함정이 똑같다. */
  const N = 17, frames = { gem: [], trap: [] };
  function load() { if (frames.gem.length) return; for (let i = 0; i < N; i++) { const a = new Image(), b = i ? new Image() : a; a.src = `img/safe${i}.webp`; if (i) b.src = `img/trap${i}.webp`; frames.gem.push(a); frames.trap.push(b); } }
  function safe(el) {
    if (el._safe) return el._safe; load(); el.innerHTML = '<canvas width="720" height="720"></canvas>'; const g = $('canvas', el).getContext('2d'); let kind = 'gem', at = 0, to = 0, t0 = 0, run = false;
    const draw = () => { const m = frames[kind][Math.round(at)]; if (m.complete && m.naturalWidth) g.drawImage(m, 0, 0, 720, 720); else m.onload = draw; };
    const step = t => { if (!el.isConnected) { run = false; return; } const d = Math.max(0, Math.min(300, t - t0)); t0 = t; const v = (to > at ? 16 / 650 : 16 / 260) * d; at = to > at ? Math.min(to, at + v) : Math.max(to, at - v); draw(); if (at !== to) requestAnimationFrame(step); else run = false; };
    const go = x => { to = x ? N - 1 : 0; if (!run && at !== to) { run = true; t0 = performance.now(); requestAnimationFrame(step); } };
    draw(); return el._safe = { open(k) { kind = k; go(true); }, close() { go(false); }, shut() { at = to = 0; draw(); } };
  }
  const RULES = [['보석', '상대가 열지 않으면 3코인을 얻는다'], ['함정', '상대가 열면 건 코인을 빼앗는다'], ['연다', '보석이면 건 만큼 얻고, 함정이면 빼앗긴다']], WORD = g => g ? '보석' : '함정';
  window.App = { $, params, esc, sg, LS, SS, toast, sheet, acts, put, safe, WORD, rules: () => `<ol class="rules">${RULES.map(r => `<li><b>${r[0]}</b><span>${r[1]}</span></li>`).join('')}</ol>` };
})();
