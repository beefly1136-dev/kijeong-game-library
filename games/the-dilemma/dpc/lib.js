/* 반 전체용 게임 아홉 개가 함께 쓰는 것. 규칙 계산에 쓰는 것과 화면에 쓰는 것이 있다.
   교실 화면은 1280×720 크기로 그린 뒤 화면에 맞춰 통째로 키운다(.tv). 그래서 학생 기기와 같은 카드와 판을 그대로 쓸 수 있다. */
(function (root) {
  'use strict';
  const range = (n, f) => Array.from({ length: n }, (_, i) => f ? f(i) : i), sum = a => a.reduce((x, y) => x + y, 0), sg = v => v < 0 ? '−' + -v : v ? '+' + v : '0', neg = v => v < 0 ? '−' + -v : v;
  /* 이기는 사람의 수: 위 3분의 1 */
  const third = n => Math.max(1, Math.round(n / 3));
  /* 값이 큰 순서로 세워 위 3분의 1에 드는 값. 같은 값은 함께 이긴다 */
  const cut = a => { const s = a.slice().sort((x, y) => y - x); return s.length ? s[third(s.length) - 1] : Infinity; };
  const refill = (G, ids, n) => { for (const id of ids) if (G.players[id].coins < n) G.players[id].coins = n; };
  const D = { range, sum, sg, neg, third, cut, refill };
  root.D = D; if (typeof document === 'undefined') return;

  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  { const [a, b] = (K.felt[window.DPC] || '#2A3A4C,#0A1017').split(','), r = document.documentElement.style; r.setProperty('--f1', a); r.setProperty('--f2', b); r.setProperty('--hero', `url(../dp/img/${window.DPC}.webp)`); }
  /* 교실 화면의 배율 */
  new MutationObserver((_, o) => { const s = document.querySelector('.stage'); if (!s) return; o.disconnect(); const f = () => s.style.setProperty('--z', s.clientWidth / 1280); new ResizeObserver(f).observe(s); f(); }).observe(document.documentElement, { childList: true, subtree: true });

  if (root.PK) PK.on = () => root.Sound && Sound.isOn(); if (root.FXS) FXS.on = () => root.Sound && Sound.isOn();
  /* ---------- 교실 화면 ---------- */
  const tv = (h, c) => `<div class="tv bd ${c || ''}">${h}</div>`, hd = (h, p) => `<div class="tvh"><h1>${h}</h1>${p ? `<p>${p}</p>` : ''}</div>`;
  /* 천을 깐 탁자 위에 장면을 연다 */
  const scene = (T, key, h, c, snd) => { T.bg(''); T.veil('none'); return T.swap(key, tv(h, c), snd); };
  /* 이름을 늘어놓는 벽. 사람 수에 따라 칸과 글자가 작아진다 */
  const cols = n => n <= 6 ? 3 : n <= 12 ? 4 : n <= 20 ? 5 : n <= 30 ? 6 : n <= 42 ? 7 : 8, wall = (a, c) => `<ul class="wall2 ${c || ''} ${a.length > 42 ? 'xs' : a.length > 20 ? 'sm' : a.length <= 12 ? 'lg' : ''}" style="--c:${cols(a.length)}">${a.map(x => `<li class="${x.c || ''}" data-k="${x.k}"${x.d ? ` style="animation-delay:${x.d}ms"` : ''}>${x.h}</li>`).join('')}</ul>`;
  /* 이번 라운드에 많이 얻은 사람 */
  const tops = (T, G, get, tx, ord) => { const a = T.E.inRound(G).map(id => [id, get(id)]).filter(x => x[1] > 0).sort((x, y) => y[1] - x[1] || (ord ? ord(x[0]) - ord(y[0]) : 0)).slice(0, 5); return a.length ? `<ol class="tops">${a.map(([id, v], i) => `<li style="animation-delay:${i * 130}ms"><b>${T.nm(id)}</b>${tx ? `<span>${tx(id)}</span>` : ''}<strong>${sg(v)}</strong></li>`).join('')}</ol>` : '<p class="none">이번에는 아무도 얻지 못했습니다</p>'; };
  /* ---------- 학생 화면 ---------- */
  const panel = (U, key, h, c) => { const fresh = U.show(key, `<div class="felt"><div class="bd ${c || ''}"></div></div>`), el = U.$('#pm .felt>.bd'); K.morph(el, h); return fresh; };
  const got = (U, key, d, t, p, x) => panel(U, key, `<div class="got ${d > 0 ? 'up' : d < 0 ? 'dn' : ''}"><strong>${sg(d)}</strong><h1>${t}</h1>${p ? `<p>${p}</p>` : ''}</div>${x || ''}`);
  const cd = (n, c) => K.cd(neg(n), 'num ' + (c || '')), back = '<i class="cd back"></i>', btn = (a, v, t, c, d) => `<button class="${c || ''}" data-a="${a}" data-v="${esc(v)}"${d ? ' disabled' : ''}>${t}</button>`, stake = (a, c, list, on) => `<div class="stk">${list.map(n => btn(a, n, `${K.chips(n)}<b>${n}</b>`, on === n ? 'on' : '', n > c)).join('')}</div>`;

  /* ---------- 원작 게임의 판을 빌려 쓰는 다리: 큐브 세기, 비밀코드, 대칭 퍼즐, 만국기 ---------- */
  let dp = null; const dpu = () => { const { U, s, v } = dp, L = U.L.v; L.ui = L.ui || {}; return { me: 0, n: 1, k: 'think', can: !s.paused && !dp.lock, wait: [], ui: L.ui, v, esc, nm: () => '' }; };
  D.board = (U, key, s, def, v, extra, lock) => { const L = U.L.v; dp = { U, s, v, def, key, extra, lock }; L.ui = L.ui || {}; if (def.keep || def.paint || L.dk !== key) L.dk = key; panel(U, key, DP.josa(def.draw(dpu()), []) + (extra || ''), 'dp-' + def.id); };
  const again = () => { if (dp) K.morph(dp.U.$('#pm .felt>.bd'), DP.josa(dp.def.draw(dpu()), []) + (dp.extra || '')); };
  K.tap = (k, v) => { if (!dp || !dp.def.tap || !document.querySelector('#pm [data-sym]')) return; const f = dp.def.tap[k]; if (f) { f(dpu(), String(v)); Sound.play('tap'); again(); } };
  document.addEventListener('click', e => { const b = e.target.closest('#pm [data-do],#pm [data-ui]'); if (!b || b.disabled || !dp) return; Sound.play('tap'); if (b.dataset.do) { if (!dp.lock) window.GAME.answer(JSON.parse(b.dataset.do), dp.U); return; } const f = dp.def.tap[b.dataset.ui]; if (f) { f(dpu(), b.dataset.v); again(); } });
  const loop = t => { requestAnimationFrame(loop); if (!dp || !dp.def.paint) return; for (const c of document.querySelectorAll('#pm canvas[data-cv]')) dp.def.paint[c.dataset.cv](c.getContext('2d'), c.width, c.height, dpu(), t); }; requestAnimationFrame(loop);

  Object.assign(D, { esc, tv, hd, scene, wall, tops, panel, got, cd, back, btn, stake, pic: id => '../../dp/img/' + id });
})(typeof window !== 'undefined' ? window : globalThis);
