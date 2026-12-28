/* 대칭 퍼즐: 선대칭 도형을 조각으로 나눈다. 조각은 돌릴 수만 있고 뒤집을 수 없다. 조각은 [[x,y],...]이다. */
(function (root, make) { if (typeof module === 'object' && module.exports) module.exports = make(); else root.Sym = make(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const norm = a => { const x = Math.min(...a.map(p => p[0])), y = Math.min(...a.map(p => p[1])); return a.map(p => [p[0] - x, p[1] - y]).sort((p, q) => p[1] - q[1] || p[0] - q[0]); }, key = a => norm(a).map(p => p.join()).join(' ');
  const rot = (a, r) => { for (let i = 0; i < ((r % 4) + 4) % 4; i++) a = a.map(([x, y]) => [-y, x]); return norm(a); }, flip = a => norm(a.map(([x, y]) => [-x, y])), rots = a => [0, 1, 2, 3].map(r => key(rot(a, r))), same = (a, b) => rots(a).includes(key(b));
  const conn = a => { const s = new Set(a.map(p => p.join())), q = [a[0]], v = new Set([a[0].join()]); while (q.length) { const [x, y] = q.pop(); for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = `${x + i},${y + j}`; if (s.has(k) && !v.has(k)) { v.add(k); q.push([x + i, y + j]); } } } return v.size === a.length; };
  /* 어느 축으로든 선대칭인가: 세로, 가로, 두 대각선 */
  const symm = a => { const k = key(a); return [([x, y]) => [-x, y], ([x, y]) => [x, -y], ([x, y]) => [y, x], ([x, y]) => [-y, -x]].some(f => key(a.map(f)) === k); };
  function gen(lv, rnd) {
    const I = k => Math.floor(rnd() * k), parts = lv ? 3 : 2, half = [6, 8, 10][lv];
    for (let t = 0; t < 5000; t++) {
      const W = 7, half0 = [[3, 1 + I(4)]], has = (a, x, y) => a.some(p => p[0] === x && p[1] === y); while (half0.length < half) { const [x, y] = half0[I(half0.length)], [i, j] = [[1, 0], [-1, 0], [0, 1], [0, -1]][I(4)], X = x + i, Y = y + j; if (X < 0 || X > 3 || Y < 0 || Y > 6 || has(half0, X, Y)) continue; half0.push([X, Y]); }
      const all = half0.slice(); for (const [x, y] of half0) if (x < 3) all.push([6 - x, y]); if (all.length < parts * 3.5 || all.length > parts * 6.4 || !conn(all)) continue; const xs = all.map(p => p[0]); if (Math.max(...xs) - Math.min(...xs) < 3) continue;
      for (let q = 0; q < 24; q++) {
        const own = new Map(), seeds = []; while (seeds.length < parts) { const c = all[I(all.length)]; if (!seeds.includes(c)) seeds.push(c); } const P = seeds.map(s => { own.set(s.join(), 1); return [s]; }); let left = all.length - parts, stuck = 0;
        while (left && stuck < 200) { const p = P.slice().sort((a, b) => a.length - b.length + (rnd() - .5) * 2)[0], [x, y] = p[I(p.length)], [i, j] = [[1, 0], [-1, 0], [0, 1], [0, -1]][I(4)], k = `${x + i},${y + j}`; if (has(all, x + i, y + j) && !own.has(k)) { own.set(k, 1); p.push([x + i, y + j]); left--; } else stuck++; }
        if (left || P.some(p => p.length < 3 || symm(p))) continue; if (P.some((a, i) => P.some((b, j) => i < j && (same(a, flip(b)) || same(a, b))))) continue;
        const r = P.map(() => I(4)); return { p: P.map((a, i) => rot(a, r[i])), sol: all, at: P.map((a, i) => ({ r: (4 - r[i]) % 4, x: Math.min(...a.map(c => c[0])), y: Math.min(...a.map(c => c[1])) })) };
      }
    }
    return gen(0, rnd);
  }
  /* 놓은 자리: pos[i] = {x, y, r}. 겹치지 않고 하나로 이어지며 선대칭이면 정답이다 */
  const cells = (q, pos) => { const out = []; q.p.forEach((a, i) => { const o = pos[i]; if (o) rot(a, o.r).forEach(([x, y]) => out.push([x + o.x, y + o.y, i])); }); return out; };
  function check(q, pos) { if (!Array.isArray(pos) || pos.length !== q.p.length || pos.some(o => !o || ![o.x, o.y, o.r].every(Number.isInteger))) return false; const c = cells(q, pos), s = new Set(c.map(p => p[0] + ',' + p[1])); return s.size === c.length && conn(c.map(p => [p[0], p[1]])) && symm(c.map(p => [p[0], p[1]])); }
  return { gen, rot, cells, check, symm };
});
