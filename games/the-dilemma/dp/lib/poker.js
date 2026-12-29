/* 포커 테이블. 기울어진 탁자 위에 자리, 카드, 칩을 놓는다. 새로 생긴 카드는 덱에서, 칩은 건 사람의 자리에서 날아온다.
   움직임은 모두 CSS가 맡는다(poker.css): 물건마다 놓일 자리(c, s, f)와 떠난 자리(c0, s0, f0)를 적어 두면 요소가 생길 때 저절로 날아온다. */
(function (root) {
  'use strict';
  const TAU = Math.PI * 2, r3 = x => Math.round(x * 1000) / 1000, hash = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ h >>> 15, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; }; };
  /* 타원 둘레를 같은 길이로 나눈 각도. 첫 자리가 아래 가운데이고 시계 방향으로 돈다. q는 가로와 세로의 비 */
  const memo = {}, spread = (n, q) => memo[n + '_' + q] || (memo[n + '_' + q] = (() => { const N = 720, L = [0]; for (let i = 1; i <= N; i++) { const a = TAU * (i - .5) / N; L.push(L[i - 1] + Math.hypot(q * Math.sin(a), Math.cos(a))); } const T = L[N], at = d => { let i = 0; while (L[i + 1] < d) i++; return TAU * (i + (d - L[i]) / (L[i + 1] - L[i])) / N; }, b = T / 4; return Array.from({ length: n }, (_, k) => { const a = at((b + T * k / n) % T); return [r3(Math.cos(a)), r3(Math.sin(a))]; }); })());
  const pos = (p, f, p0, f0) => `--c:${p[0]};--s:${p[1]};--f:${r3(f)}` + (p0 ? `;--c0:${p0[0]};--s0:${p0[1]};--f0:${r3(f0)}` : ''), DECK = ['var(--dc)', 'var(--ds)'];
  const den = n => { const o = []; for (const v of [25, 10, 5, 1]) while (n >= v) { o.push(v); n -= v; } return o; };
  /* 카드 한 장. up이면 앞면이 위로 온다 */
  const card = (k, p, f, x) => { const R = hash(k), t = (x.tag || 'i'); return `<${t} class="pc ${x.up ? 'up' : ''} ${x.c || ''}" data-k="${k}"${x.at || ''} style="${pos(p, f, DECK, 1)};--ox:${r3(x.ox || 0)};--oy:${r3(x.oy || 0)};--r:${r3((R() - .5) * (x.neat ? 3 : 9))}deg;--z:${r3(1 + (x.z || 0) * .6)}px;--d:${x.d || 0}ms;--sp:${Math.round(420 + R() * 260)}deg"><u class="sh"></u><b class="bk"><u class="fr${String(x.t).length > 1 ? ' lo' : ''}">${x.t == null ? '' : x.t}</u><u class="bb"></u></b></${t}>`; };
  /* 더미로 던져진 칩. 먼저 떨어진 칩과 겹치면 그 위에 얹힌다 */
  const pile = (L, o) => { const put = []; o = Object.assign({ w: 1, h: 1, y: 0, max: 90 }, o); return L.slice(-o.max).map(c => { const R = hash(c.k), a = R() * TAU, m = Math.sqrt(R()), x = Math.cos(a) * m * o.w, y = Math.sin(a) * m * o.h * .6; let z = 0; for (const q of put) if (Math.hypot(q[0] - x, q[1] - y) < .78 && q[2] >= z) z = q[2] + 1; put.push([x, y, z]); const T = c.to; return `<i class="ch v${c.v}${T ? ' won' : ''}" data-k="${c.k}" style="${T ? pos(T, .8, c.p, .86) : `--c:var(--pc);--s:var(--ps);--f:1;--c0:${c.p[0]};--s0:${c.p[1]};--f0:.86`};--ox:${r3(T ? x * .35 : x)};--oy:${r3(T ? y * .35 : y)};--z:${T ? 2 + z * 3 : 1 + z * 5}px;--r:${Math.round(R() * 360)}deg;--d:${c.d || 0}ms;--w:${Math.round(R() * 500)}ms;--h:${Math.round(70 + R() * 60)}px"><u class="sh"></u><b class="bk"></b></i>`; }).join(''); };
  /* 자리 앞에 세워 둔 칩 기둥 */
  const stacks = n => { const o = []; for (const v of [25, 10, 5, 1]) { let k = Math.floor(n / v); n -= k * v; if (v === 25 && k > 8) k = 8; if (k) o.push([v, k]); } return `<span class="sts">${o.map(([v, k]) => `<i class="v${v}" style="--n:${k}"></i>`).join('')}</span>`; };
  const seat = (k, p, f, x) => `<div class="st ${x.c || ''}" data-k="${k}" style="${pos(p, f)}"><i class="md">${x.i}</i><b>${x.n}</b>${x.t ? `<span>${x.t}</span>` : ''}${x.h || ''}</div>`;
  const stand = (k, p, f, n) => `<div class="sk" data-k="${k}" style="${pos(p, f)}">${stacks(n)}</div>`, puck = (p, f) => `<div class="puck" data-k="lead" style="${pos(p, f)}"><b>선</b></div>`;
  const table = (h, c, st) => `<div class="pk ${c || ''}" style="${st || ''}"><div class="ptop"><div class="leg"></div><div class="rail"></div><div class="wood"></div><div class="cloth"><i></i></div>${h}</div></div>`;
  const deck = '<div class="shoe" style="' + pos(DECK, 1) + '"><i></i><i></i><i></i></div>';
  const sign = n => `<div class="sign"><span>한계</span><b>${n == null ? '' : n}</b></div>`;
  root.PK = { DECK, spread, card, pile, den, stacks, stand, puck, seat, table, deck, sign, hash, on: () => true };

  /* ---------- 소리: 카드가 스치는 소리, 칩이 부딪는 소리 ---------- */
  if (typeof document === 'undefined') return; let ctx = null, last = 0, buf = null;
  const ac = () => { if (!root.PK.on()) return null; if (!ctx) { const C = root.AudioContext || root.webkitAudioContext; if (!C) return null; ctx = new C(); const n = ctx.sampleRate * .2 | 0; buf = ctx.createBuffer(1, n, ctx.sampleRate); const a = buf.getChannelData(0); for (let i = 0; i < n; i++) a[i] = Math.random() * 2 - 1; } if (ctx.state === 'suspended') ctx.resume().catch(() => {}); return ctx.state === 'running' ? ctx : null; };
  const hiss = (t, d, v, f, to, q) => { const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = buf; s.loop = true; b.type = 'bandpass'; b.Q.value = q || .8; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + d * .25); g.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(b).connect(g).connect(ctx.destination); s.start(t, Math.random() * .1); s.stop(t + d + .02); };
  const ping = (t, f, v, d) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + d); };
  const flick = () => { if (!ac()) return; const t = ctx.currentTime; hiss(t, .1, .16, 2200, 5200); hiss(t + .2, .05, .12, 900, 500, .6); }, clack = () => { if (!ac()) return; const t = ctx.currentTime, k = .92 + Math.random() * .2; for (const [d, v] of [[0, 1], [.045 + Math.random() * .03, .5], [.1 + Math.random() * .04, .25]]) { ping(t + d, 3150 * k, .05 * v, .035); ping(t + d, 4720 * k, .04 * v, .028); ping(t + d, 7300 * k, .02 * v, .02); hiss(t + d, .018, .12 * v, 5200, 3800); } };
  const live = e => e.target.closest('.pk') && !e.target.closest('[data-mute]'), gap = f => { const n = performance.now(); if (n - last < 34) return; last = n; f(); };
  document.addEventListener('animationstart', e => { if (e.animationName === 'pk-card' && live(e)) gap(flick); }); document.addEventListener('animationend', e => { if (e.animationName === 'pk-toss' && live(e)) gap(clack); });
  document.addEventListener('transitionrun', e => { if (e.propertyName === 'translate' && e.target.classList.contains('won') && live(e)) setTimeout(() => gap(clack), 700 + Math.random() * 500); });
  addEventListener('pointerdown', ac, { passive: true });
})(typeof window !== 'undefined' ? window : globalThis);
