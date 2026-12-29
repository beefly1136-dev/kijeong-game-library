/* 비밀코드: 카드 26장(A=1 … Z=26)에 색과 모양을 정하고, 네 글자 코드가 하나만 남을 때까지 조건을 붙인다. */
(function (root, make) { if (typeof module === 'object' && module.exports) module.exports = make(); else root.Code = make(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const COL = ['빨강', '노랑', '초록', '파랑', '보라'], SHP = ['원', '세모', '네모', '별', '마름모'], ORD = ['첫째', '둘째', '셋째', '넷째'];
  const ALL = []; for (let a = 1; a <= 23; a++) for (let b = a + 1; b <= 24; b++) for (let c = b + 1; c <= 25; c++) for (let d = c + 1; d <= 26; d++) ALL.push([a, b, c, d]);
  const letter = n => String.fromCharCode(64 + n), sum = a => a[0] + a[1] + a[2] + a[3];
  function tally(C, k) { const n = [0, 0, 0, 0, 0]; C.forEach(c => n[c[k]]++); return n; }
  /* 조건 하나를 검사한다 */
  function test(C, q, a) {
    switch (q.t) { case 'sum': { const s = sum(a); return q.op === '=' ? s === q.v : q.op === '≤' ? s <= q.v : s >= q.v; } case 'kinds': return new Set(a.map(n => C[n - 1][q.k])).size === q.v; case 'two': { const x = a[q.i], y = a[q.j]; return (q.op === '+' ? x + y : q.op === '−' ? y - x : x * y) === q.v; } case 'freq': return C[a[q.i] - 1][q.k] === q.v; }
  }
  const text = q => q.t === 'sum' ? `네 숫자의 합 ${q.op} ${q.v}` : q.t === 'kinds' ? `${q.k ? '모양' : '색'}은 모두 ${q.v}가지` : q.t === 'two' ? (q.op === '−' ? `${ORD[q.j]} − ${ORD[q.i]} = ${q.v}` : `${ORD[q.i]} ${q.op} ${ORD[q.j]} = ${q.v}`) : `${ORD[q.i]} 카드의 ${q.k ? '모양' : '색'}은 26장 가운데 ${['가장 많다', '두 번째로 많다', '두 번째로 적다', '가장 적다'][q.r]}`;
  function gen(lv, rnd) {
    const I = k => Math.floor(rnd() * k);
    for (let t = 0; t < 300; t++) {
      const C = Array.from({ length: 26 }, () => [I(5), I(5)]), a = ALL[I(ALL.length)], rk = [0, 1].map(k => { const n = tally(C, k); return n.map((v, i) => { const more = n.filter(x => x > v).length, eq = n.filter(x => x === v).length; return eq === 1 ? (more === 0 ? 0 : more === 1 ? 1 : more === 3 ? 2 : more === 4 ? 3 : -1) : -1; }); });
      const make = kind => {
        if (kind === 'sum') { const s = sum(a), op = lv && rnd() < .45 ? (rnd() < .5 ? '≤' : '≥') : '='; return { t: 'sum', op, v: op === '=' ? s : op === '≤' ? s + I(4) : s - I(4) }; }
        if (kind === 'kinds') { const k = I(2); return { t: 'kinds', k, v: new Set(a.map(n => C[n - 1][k])).size }; }
        if (kind === 'two') { let i = I(4), j = I(4); if (i === j) return null; if (i > j) [i, j] = [j, i]; const op = ['+', '−', '×'][I(lv ? 3 : 2)]; return { t: 'two', op, i, j, v: op === '+' ? a[i] + a[j] : op === '−' ? a[j] - a[i] : a[i] * a[j] }; }
        const i = I(4), k = I(2), v = C[a[i] - 1][k], r = rk[k][v]; return r < 0 ? null : { t: 'freq', i, k, r, v };
      };
      const plan = [['two', 'two', 'sum', 'kinds', 'freq'], ['sum', 'two', 'freq', 'kinds', 'freq', 'two'], ['sum', 'freq', 'freq', 'kinds', 'two', 'kinds', 'freq', 'two']][lv], qs = []; let left = ALL;
      for (let u = 0; u < 60 && left.length > 1 && qs.length < 6; u++) { const q = make(u < plan.length ? plan[u] : ['two', 'freq', 'sum', 'kinds'][I(4)]); if (!q || qs.some(p => p.t === q.t && (q.t === 'sum' || (p.k === q.k && p.i === q.i && p.j === q.j)))) continue; const n = left.filter(x => test(C, q, x)); if (n.length === left.length) continue; qs.push(q); left = n; }
      if (left.length === 1 && qs.length >= 3 && qs.length <= (lv ? 6 : 5) && qs.some(q => q.t !== 'two')) return { C, qs: qs.map(q => Object.assign({ s: text(q) }, q, { v: q.t === 'freq' ? undefined : q.v })), ans: a.map(letter).join('') };
    }
    throw new Error('code');
  }
  const icon = (s, c) => `<svg class="ci c${c}" viewBox="0 0 24 24" aria-hidden="true">${['<circle cx="12" cy="12" r="9"/>', '<path d="M12 3l10 18H2z"/>', '<path d="M4 4h16v16H4z"/>', '<path d="M12 2l3 7 7.500.6-5.700 5 1.800 7.400L12 18l-6.600 4 1.800-7.400-5.700-5L9 9z"/>', '<path d="M12 1.500L22 12 12 22.500 2 12z"/>'][s]}</svg>`;
  const board = C => `<div class="deck26">${C.map((c, i) => `<div class="k c${c[0]}"><b>${letter(i + 1)}</b>${icon(c[1], c[0])}<i>${i + 1}</i></div>`).join('')}</div>`;
  return { gen, board, icon, letter, COL, SHP, ALL, test };
});
