/* 원작 규칙 게임을 가상 상대끼리 끝까지 돌려 본다. 멋대로 고른 엉뚱한 입력도 섞는다. node test/dp.js [게임,...] [횟수] */
const fs = require('fs'), path = require('path'), DP = require('../dp/core.js'); for (const f of fs.readdirSync(path.join(__dirname, '../dp/g'))) require('../dp/g/' + f);
const ids = (process.argv[2] && process.argv[2] !== 'all' ? process.argv[2].split(',') : DP.order), N = +process.argv[3] || 30; let bad = 0;
const junk = r => [null, 0, 1, 'buzz', 'x', [], {}, { a: 1 }, [1, 2], { k: 'x' }, -1, 99, { c: 0, v: 1 }, { k: 'bet', v: 999 }, { a: [[{}]] }][Math.floor(r() * 15)];
for (const id of ids) {
  const d = DP.G[id], t0 = Date.now(); let len = 0, max = 0, leak = 0, big = 0, err = null, ends = {};
  for (let g = 0; g < N && !err; g++) {
    const r = DP.seeded(g * 7919 + 13), n = d.min + Math.floor(r() * (d.max - d.min + 1)), o = {}; for (const x of d.opts || []) o[x.k] = x.v[Math.floor(r() * x.v.length)][0]; let now = 1e6, T;
    try {
      T = new DP.Table(id, Array.from({ length: n }, (_, i) => ({ name: '사람' + i, bot: true })), o, r, () => now); let k = 0;
      while (!T.over && k++ < 400000) { now += T.req && T.req.show ? Math.max(200, T.left()) : 700; T.beat(); if (r() < .04 && !T.over) T.act(Math.floor(r() * n), junk(r)); if (k % 40 === 0) { for (let i = -1; i < n; i++) { const s = JSON.stringify(T.view(i)); big = Math.max(big, s.length); if (/undefined|NaN/.test(s)) throw Error('보기 값 이상 ' + s.slice(0, 200)); } } }
      if (!T.over) throw Error('끝나지 않음 ' + T.req.k); const a = T.over.flat().sort((x, y) => x - y); if (a.join() !== DP.range(n).join()) throw Error('순위 이상 ' + JSON.stringify(T.over)); const m = (now - 1e6) / 60000; len += m; max = Math.max(max, m); ends[T.over.length] = (ends[T.over.length] || 0) + 1;
    } catch (e) { err = e; console.log(id, 'n', n, JSON.stringify(o), 'seed', g, e.stack.split('\n').slice(0, 5).join('\n')); bad++; }
  }
  if (!err) console.log('통과', d.name, `${N}판, 평균 ${(len / N).toFixed(1)}분, 최대 ${max.toFixed(0)}분, 보기 ${big}자, ${Date.now() - t0}ms`);
}
process.exit(bad ? 1 : 0);
