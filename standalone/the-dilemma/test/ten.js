/* 히든워드: 힌트 10개를 내도 95% 이상이 없으면 AI가 하나 공개하고 맞히기로 넘어가는지 본다. node test/ten.js */
const fs = require('fs'), path = require('path'), DP = require('../dp/core.js'), Words = require('../dp/lib/words.js'); for (const f of fs.readdirSync(path.join(__dirname, '../dp/g'))) require('../dp/g/' + f);
let bad = 0, words = 0, notNoun = 0;
for (let g = 0; g < 25; g++) {
  const r = DP.seeded(g + 1); let now = 1e6, last = '', by = 0, k = 0; const T = new DP.Table('word', Array.from({ length: 4 }, (_, i) => ({ name: '사람' + i, bot: true })), {}, r, () => now);
  while (!T.over && k++ < 9000) {
    const q = T.req, S = T.S; if (q.k === 'hint') {
      const p = q.who[0], w = S.word[S.who], key = S.round + '.' + S.who + '.' + w; if (key !== last) { last = key; by = 0; }
      if (T.act(p, '달리다')) { notNoun++; }
      const low = Words.near(w, 200).filter(x => Words.sim(w, x) < 80 && !S.hints.some(h => h[0] === x))[0]; now += 1000; if (low && T.act(p, low)) { by++; if (by === 10) { const b = T.req.k; let j = 0; while (T.req && T.req.k !== 'guess' && !T.over && j++ < 60) { now += 700; T.beat(); if (T.req.k === 'hint') break; } const h = S.hints[S.hints.length - 1]; words++; if (!(h[3] && h[1] >= 95 && T.req.k === 'guess')) { bad++; console.log('실패', w, h, b, T.req.k); } } else if (by > 10) { bad++; console.log('열 개를 넘김', by); } continue; }
    }
    now += 700; T.beat();
  }
}
console.log(bad || notNoun || !words ? '실패' : '통과', `힌트 10개 뒤 AI 공개와 맞히기 ${words}번, 명사가 아닌 힌트를 받은 횟수 ${notNoun}`); process.exit(bad || notNoun || !words ? 1 : 0);
