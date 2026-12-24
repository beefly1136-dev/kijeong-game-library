/* 진행 화면과 학생 화면이 함께 쓰는 것 */
(function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s), params = new URLSearchParams(location.search);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const store = S => ({ get(k) { try { return JSON.parse(S().getItem('tk.' + k)); } catch (_) { return null; } }, set(k, v) { try { S().setItem('tk.' + k, JSON.stringify(v)); } catch (_) {} }, del(k) { try { S().removeItem('tk.' + k); } catch (_) {} } });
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

  /* 모두의 문: 문이 열리는 연속 렌더링 13장을 이어 보여 준다. 0은 닫힘, 1은 활짝 열림 */
  const N = 13, frames = []; let asked = false;
  function load() { if (asked) return; asked = true; for (let i = 0; i < N; i++) { const m = new Image(); m.src = `img/gate${i}.webp`; frames.push(m); } }
  function gate(el) {
    if (el._gate) return el._gate; load();
    el.innerHTML = '<canvas width="1280" height="720"></canvas>'; const g = $('canvas', el).getContext('2d'); let at = 0, to = 0, from = 0, t0 = 0, ms = 1, run = false;
    const ok = m => m && m.complete && m.naturalWidth;
    const draw = () => { const f = at * (N - 1), i = Math.floor(f), a = frames[i], b = frames[i + 1], k = f - i; g.globalAlpha = 1; if (ok(a)) g.drawImage(a, 0, 0, 1280, 720); else a.onload = draw; if (b && k > .02) { if (ok(b)) { g.globalAlpha = k; g.drawImage(b, 0, 0, 1280, 720); g.globalAlpha = 1; } else b.onload = draw; } };
    const step = t => { if (!el.isConnected) { run = false; return; } const x = Math.min(1, Math.max(0, t - t0) / ms), e = x * x * (3 - 2 * x); at = from + (to - from) * e; draw(); if (x < 1) requestAnimationFrame(step); else run = false; };
    draw(); return el._gate = { set(v) { at = to = from = v; draw(); }, go(v, d) { if (v === to) return; from = at; to = v; ms = d || 2600; t0 = performance.now(); if (!run) { run = true; requestAnimationFrame(step); } } };
  }
  const RULES = c => [['함께 돌린다', '둘 다 돌리면 코인을 똑같이 나눈다'], ['빼돌린다', '혼자면 전부 갖고, 둘 다면 코인이 사라진다'], ['모두의 문', '끝내 안 열리면 빼돌린 코인은 전부, 나머지는 절반을 잃는다'], ['문 앞의 대가', `${c} 이상 빼돌리면, 문이 열려도 빼돌린 코인의 절반을 잃는다`]];
  window.App = { $, params, esc, LS, SS, toast, sheet, acts, put, gate, loadGate: load, rules: c => `<ol class="rules">${RULES(c || '세 번').map(r => `<li><b>${r[0]}</b><span>${r[1]}</span></li>`).join('')}</ol>` };
})();
