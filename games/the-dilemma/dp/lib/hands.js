/* 카드 조합과 수식 계산 */
(function (root, make) { if (typeof module === 'object' && module.exports) module.exports = make(); else root.Hands = make(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const cmp = (a, b) => { for (let i = 0; i < Math.max(a.length, b.length); i++) { const d = (a[i] || 0) - (b[i] || 0); if (d) return d; } return 0; };
  const comb = (a, k) => k === 0 ? [[]] : a.length < k ? [] : comb(a.slice(1), k - 1).map(x => [a[0], ...x]).concat(comb(a.slice(1), k));
  const group = v => { const m = {}; v.forEach(x => { m[x] = (m[x] || 0) + 1; }); return Object.entries(m).map(([x, n]) => [n, +x]).sort((a, b) => b[0] - a[0] || b[1] - a[1]); };
  /* 트럼프 다섯 장. 카드는 [숫자 2~14, 무늬 0~3]. 돌려주는 값은 앞에서부터 견주면 되는 배열이다 */
  const PN = ['하이 카드', '원 페어', '투 페어', '트리플', '스트레이트', '플러시', '풀 하우스', '포카드', '스트레이트 플러시'];
  function poker(c) {
    const v = c.map(x => x[0]).sort((a, b) => b - a), g = group(v), fl = c.every(x => x[1] === c[0][1]), u = [...new Set(v)]; let st = 0; if (u.length === 5) { if (u[0] - u[4] === 4) st = u[0]; else if (u.join() === '14,5,4,3,2') st = 5; } const o = g.map(x => x[1]);
    if (st && fl) return [8, st]; if (g[0][0] === 4) return [7, ...o]; if (g[0][0] === 3 && g[1][0] === 2) return [6, ...o]; if (fl) return [5, ...v]; if (st) return [4, st]; if (g[0][0] === 3) return [3, ...o]; if (g[0][0] === 2 && g[1][0] === 2) return [2, ...o]; if (g[0][0] === 2) return [1, ...o]; return [0, ...v];
  }
  /* 저격 홀덤: 1~10만 있는 여섯 장에서 가장 높은 조합. [등급, 대표 숫자들] */
  const SN = ['하이 카드', '원 페어', '투 페어', '트리플', '스트레이트', '풀 하우스', '포카드'];
  function five(v) { const s = v.slice().sort((a, b) => b - a), g = group(s), u = [...new Set(s)], o = g.map(x => x[1]); if (g[0][0] === 4) return [6, o[0], o[1]]; if (g[0][0] === 3 && g[1][0] === 2) return [5, o[0], o[1]]; if (u.length === 5 && u[0] - u[4] === 4) return [4, u[0]]; if (g[0][0] === 3) return [3, ...o]; if (g[0][0] === 2 && g[1][0] === 2) return [2, ...o]; if (g[0][0] === 2) return [1, ...o]; return [0, ...s]; }
  const best = v => comb(v, 5).map(five).sort((a, b) => cmp(b, a))[0];
  /* 토큰 배열을 계산한다. 수는 숫자, 기호는 '+', '−', '×', '÷'. ^2와 √는 미리 수로 바꿔 넣는다. 잘못된 식은 null, 0으로 나누면 Infinity */
  function calc(t) {
    if (!t.length || t.length % 2 === 0) return null; for (let i = 0; i < t.length; i++) if ((i % 2 === 0) !== (typeof t[i] === 'number')) return null; const a = [t[0]], op = [];
    for (let i = 1; i < t.length; i += 2) { const o = t[i], b = t[i + 1]; if (o === '×') a[a.length - 1] *= b; else if (o === '÷') { if (Math.abs(b) < 1e-12) return Infinity; a[a.length - 1] /= b; } else { op.push(o); a.push(b); } } let s = a[0]; op.forEach((o, i) => { s = o === '+' ? s + a[i + 1] : s - a[i + 1]; }); return s;
  }
  return { cmp, comb, poker, PN, best, SN, calc, group };
});
