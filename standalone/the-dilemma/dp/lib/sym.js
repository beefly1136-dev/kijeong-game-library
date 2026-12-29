/* 대칭 퍼즐: 선대칭 도형을 조각으로 나눈다. 조각은 돌릴 수만 있고 뒤집을 수 없다. 조각은 [[x,y],...]이다. */
(function (root, make) { if (typeof module === 'object' && module.exports) module.exports = make(); else root.Sym = make(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const norm = a => { const x = Math.min(...a.map(p => p[0])), y = Math.min(...a.map(p => p[1])); return a.map(p => [p[0] - x, p[1] - y]).sort((p, q) => p[1] - q[1] || p[0] - q[0]); }, key = a => norm(a).map(p => p.join()).join(' ');
  const rot = (a, r) => { for (let i = 0; i < ((r % 4) + 4) % 4; i++) a = a.map(([x, y]) => [-y, x]); return norm(a); }, flip = a => norm(a.map(([x, y]) => [-x, y])), rots = a => [0, 1, 2, 3].map(r => key(rot(a, r)));
  const conn = a => { const s = new Set(a.map(p => p.join())), q = [a[0]], v = new Set([a[0].join()]); while (q.length) { const [x, y] = q.pop(); for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = `${x + i},${y + j}`; if (s.has(k) && !v.has(k)) { v.add(k); q.push([x + i, y + j]); } } } return v.size === a.length; };
  /* 어느 축으로든 선대칭인가: 세로, 가로, 두 대각선 */
  const symm = a => { const k = key(a); return [([x, y]) => [-x, y], ([x, y]) => [x, -y], ([x, y]) => [y, x], ([x, y]) => [-y, -x]].some(f => key(a.map(f)) === k); };
  /* 돌리거나 뒤집어도 같은 도형은 같은 이름을 갖는다 */
  const free = a => rots(a).concat(rots(flip(a))).sort()[0];
  const memo = new Map(), name = a => { const k = key(a); let v = memo.get(k); if (v == null) { if (memo.size > 40000) memo.clear(); memo.set(k, v = symm(a) ? '' : free(a)); } return v; };   /* 조각의 이름. 그 자체로 선대칭인 조각은 빈 이름 */
  /* 접는 선: 0 세로, 1 내림 대각선, 2 오름 대각선 */
  const AX = [([x, y]) => [6 - x, y], ([x, y]) => [y, x], ([x, y]) => [6 - y, 6 - x]];
  /* seen: 이 게임에서 이미 나온 조각과 완성 도형의 이름. 거기 있는 것은 다시 내지 않고, 새로 낸 것을 적어 둔다 */
  function gen(lv, rnd, seen) {
    seen = seen || []; const I = k => Math.floor(rnd() * k), ax = rnd() < .5 ? 0 : 1 + I(2), old = new Set(seen), parts = lv ? 3 : 2, big = Math.min(2, seen.length / 14 | 0);   /* 많이 냈으면 조금 더 큰 조각도 쓴다 */
    for (let t = 0; t < 5000; t++) {
      if (t === 4000) old.clear(); const half = [6, 8, 10][lv] + I(3 + big), s0 = 1 + I(4), side = ([x, y]) => ax === 0 ? x <= 3 : ax === 1 ? x <= y : x + y <= 6, half0 = [ax === 0 ? [3, s0] : ax === 1 ? [s0, s0] : [6 - s0, s0]], has = (a, x, y) => a.some(p => p[0] === x && p[1] === y); while (half0.length < half) { const [x, y] = half0[I(half0.length)], [i, j] = [[1, 0], [-1, 0], [0, 1], [0, -1]][I(4)], X = x + i, Y = y + j; if (X < 0 || X > 6 || Y < 0 || Y > 6 || !side([X, Y]) || has(half0, X, Y)) continue; half0.push([X, Y]); }
      const all = half0.slice(); for (const c of half0) { const m = AX[ax](c); if (!has(all, m[0], m[1])) all.push(m); } if (all.length < parts * 3.5 || all.length > parts * (6.4 + big * .5) || !conn(all)) continue; const xs = all.map(p => p[0]); if (Math.max(...xs) - Math.min(...xs) < 3 || old.has('=' + free(all))) continue;
      for (let q = 0; q < 24; q++) {
        const own = new Map(), seeds = []; while (seeds.length < parts) { const c = all[I(all.length)]; if (!seeds.includes(c)) seeds.push(c); } const P = seeds.map(s => { own.set(s.join(), 1); return [s]; }); let left = all.length - parts, stuck = 0;
        while (left && stuck < 200) { const p = P.slice().sort((a, b) => a.length - b.length + (rnd() - .5) * 2)[0], [x, y] = p[I(p.length)], [i, j] = [[1, 0], [-1, 0], [0, 1], [0, -1]][I(4)], k = `${x + i},${y + j}`; if (has(all, x + i, y + j) && !own.has(k)) { own.set(k, 1); p.push([x + i, y + j]); left--; } else stuck++; }
        if (left || P.some(p => p.length < 3 || p.length > 7)) continue; const nm = P.map(name); if (nm.some((k, i) => !k || old.has(k) || nm.indexOf(k) < i)) continue;
        const r = P.map(() => I(4)); seen.push('=' + free(all), ...nm); return { ax, p: P.map((a, i) => rot(a, r[i])), sol: all, at: P.map((a, i) => ({ r: (4 - r[i]) % 4, x: Math.min(...a.map(c => c[0])), y: Math.min(...a.map(c => c[1])) })) };
      }
    }
    return gen(0, rnd, seen);
  }
  /* 놓은 자리: pos[i] = {x, y, r}. 겹치지 않고 하나로 이어지며 선대칭이면 정답이다 */
  const cells = (q, pos) => { const out = []; q.p.forEach((a, i) => { const o = pos[i]; if (o) rot(a, o.r).forEach(([x, y]) => out.push([x + o.x, y + o.y, i])); }); return out; };
  /* 아직 답이 될 수 없는 까닭: 조각이 겹쳤거나 떨어져 있다 */
  const flaw = (q, pos) => { const c = cells(q, pos), s = new Set(c.map(p => p[0] + ',' + p[1])); return s.size < c.length ? '조각이 겹쳐 있습니다' : conn(c.map(p => [p[0], p[1]])) ? '' : '조각이 떨어져 있습니다'; };
  /* 정답 그림에 긋는 접는 선 [x1, y1, x2, y2]. 정답은 7칸 판의 가운데를 지나는 선으로 만들었다 */
  const fold = (q, d) => { const c = cells(q, q.at), X = c.map(k => k[0]), Y = c.map(k => k[1]), x0 = Math.min(...X) - .5, x1 = Math.max(...X) + 1.5, y0 = Math.min(...Y) - .5, y1 = Math.max(...Y) + 1.5; return (q.ax === 1 ? [x0, x0, x1, x1] : q.ax === 2 ? [x0, 7 - x0, x1, 7 - x1] : [3.5, y0, 3.5, y1]).map(v => +(v + (d || 0)).toFixed(2)); };
  function check(q, pos) { if (!Array.isArray(pos) || pos.length !== q.p.length || pos.some(o => !o || ![o.x, o.y, o.r].every(Number.isInteger))) return false; const c = cells(q, pos), s = new Set(c.map(p => p[0] + ',' + p[1])); return s.size === c.length && conn(c.map(p => [p[0], p[1]])) && symm(c.map(p => [p[0], p[1]])); }
  return { gen, rot, cells, check, symm, flaw, fold };
});
