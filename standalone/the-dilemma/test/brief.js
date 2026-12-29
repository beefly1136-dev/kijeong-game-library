/* 원작 규칙 게임의 규칙 설명: 장면마다 그림이 있고, 알맞은 더빙이 실제로 나오고, 이전 설명으로 돌아가는지 본다. node test/brief.js [게임,...] */
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..'), DP = require('../dp/core.js'); for (const f of fs.readdirSync(path.join(ROOT, 'dp/g'))) require('../dp/g/' + f);
const mt = { html: 'text/html', js: 'text/javascript', css: 'text/css', webp: 'image/webp', mp3: 'audio/mpeg' }, ids = process.argv[2] ? process.argv[2].split(',') : [...DP.order];
http.createServer((q, r) => { const f = path.join(ROOT, q.url.split('?')[0]); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': mt[f.split('.').pop()] || 'x/x' }); r.end(d); }); }).listen(0, async function () {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }), U = `http://localhost:${this.address().port}/dp/index.html?g=`; let bad = 0, beats = 0;
  await Promise.all([1, 2, 3].map(async () => { for (let id; id = ids.shift();) {
    const p = await b.newPage({ viewport: { width: 1280, height: 720 } }), er = []; await p.route(/fonts\.g/, r => r.abort()); p.on('pageerror', e => er.push(e.message)); p.on('response', r => r.status() >= 400 && er.push(r.url()));
    await p.addInitScript(() => { window.__snd = []; const o = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { window.__snd.push(this); return o.apply(this, arguments); }; });
    await p.goto(U + id); await p.click('[data-a=learn]'); const seen = []; let n = 0;
    for (;;) { await p.waitForTimeout(750); const r = await p.evaluate(() => { const a = window.__snd.filter(x => !x.paused), m = a[a.length - 1]; return { on: a.length, src: m && m.src.split('/').pop(), t: m && m.currentTime, text: document.querySelector('#brf').innerText.replace(/\s+/g, ' ').slice(0, 40), pic: document.querySelectorAll('#brf .frame *').length }; }); n++; if (r.on !== 1 || !(r.t > .1)) er.push(`${n}번째 장면 더빙 ${JSON.stringify(r)}`); if (r.pic < 3) er.push(n + '번째 장면 그림 없음'); if (seen.includes(r.src)) er.push('같은 더빙 ' + r.src); seen.push(r.src); const g = p.locator('#brf nav .go'); if (await g.textContent() !== '다음 설명') break; await g.click(); }
    if (seen.length > 1) { await p.locator('#brf nav button', { hasText: '이전 설명' }).click(); await p.waitForTimeout(500); const s = await p.evaluate(() => { const a = window.__snd.filter(x => !x.paused); return a.length === 1 && a[0].src.split('/').pop(); }); if (s !== seen[seen.length - 2]) er.push('이전 설명 더빙 ' + s); }
    beats += n; if (er.length) bad++; console.log(er.length ? '실패' : '통과', id, n + '장면', er.slice(0, 3).join(' / ')); await p.close();
  } }));
  console.log('장면', beats, '문제', bad); await b.close(); process.exit(bad ? 1 : 0);
});
