/* 원작 규칙 게임을 화면에서 혼자 해 본다. 보이는 단추를 아무거나 눌러 끝까지 간다.
   SHOTS=폴더 node test/dpui.js <게임,...|all> [초] */
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..'), DP = require('../dp/core.js'); for (const f of fs.readdirSync(path.join(ROOT, 'dp/g'))) require('../dp/g/' + f);
const T = { html: 'text/html', js: 'text/javascript', css: 'text/css', webp: 'image/webp' }, srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': T[f.split('.').pop()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
const ids = process.argv[2] && process.argv[2] !== 'all' ? process.argv[2].split(',') : DP.order, S = process.env.SHOTS, MAX = (+process.argv[3] || 25) * 1000;
(async () => {
  await new Promise(r => srv.listen(0, r)); const b = await chromium.launch(), port = srv.address().port; let bad = 0;
  await Promise.all(ids.map(async id => {
    const c = await b.newContext({ viewport: { width: +process.env.W || 390, height: +process.env.H || 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true }), p = await c.newPage(), err = []; p.on('pageerror', e => err.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/Failed to load|net::/.test(m.text())) err.push(m.text()); }); if (!S) await p.route(/fonts\.g/, r => r.abort());
    await p.addInitScript(() => { const o = performance.now.bind(performance); let k = 0; window.__fast = 1; const s = o(); performance.now = () => s + (o() - s) * window.__fast + k; window.__jump = n => { k += n; }; });
    await p.goto(`http://localhost:${port}/dp/index.html?g=${id}`); if (S) await p.screenshot({ path: `${S}/${id}-0.png` }); await p.click('[data-a=play]'); const t0 = Date.now(), shot = new Set(); let n = 0, over = false, wide = 0;
    while (Date.now() - t0 < MAX && !over && !err.length) {
      const st = await p.evaluate(() => { const T = __dp(); if (!T) return null; const q = T.req, V = T.view(0), k = T.over ? 'over' : q.show ? 'show' : V.mine ? q.k : 'wait-' + q.k; const w = document.documentElement.scrollWidth - innerWidth; return { k, mine: V.mine && !T.over, over: !!T.over, w, show: q && q.show }; }); if (!st) break; wide = Math.max(wide, st.w); over = st.over;
      if (S && !shot.has(st.k)) { await p.waitForTimeout(120); if (st.mine) for (let z = 0; z < 5; z++) await poke(p); await p.screenshot({ path: `${S}/${id}-${shot.size + 1}-${st.k}.png`, fullPage: !process.env.W }); shot.add(st.k); }
      if (st.mine) { await poke(p); n++; if (n % 14 === 0) await p.evaluate(() => { const T = __dp(); if (T && T.req && T.req.k !== 'solve' && T.view(0).mine) { const a = T.req.bot ? T.req.bot(0) : T.req.auto && T.req.auto(0); if (a != null) T.act(0, a); } }); if (n > 60 && n % 60 === 0) await p.evaluate(() => { const T = __dp(); if (T && !T.over) T.skip(); }); } else await p.evaluate(() => __jump(2500)); await p.waitForTimeout(st.mine ? 20 : 60);
    }
    if (err.length || wide > 1) bad++; console.log(err.length || wide > 1 ? '실패' : '통과', id, over ? '끝까지' : '진행 중', n + '번 누름', wide > 1 ? `가로 넘침 ${wide}` : '', err.slice(0, 2).join(' / ')); await c.close();
  }));
  await b.close(); srv.close(); process.exitCode = bad ? 1 : 0;
  async function poke(p) { await p.evaluate(() => { const T = __dp(), e = [...document.querySelectorAll('#bd [data-do]:not(:disabled),#bd [data-ui]:not(:disabled),#bd [data-pt]')].filter(x => !['"quit"', '"no"', '"give"'].includes(x.dataset.do)), go = e.filter(x => x.classList.contains('go')); const ty = document.querySelector('#ty:not([hidden]) input'); if (ty) { ty.value = T.req.bot(0); if (ty.value !== 'stop') ty.form.requestSubmit(); return; } const x = go.length && Math.random() < .5 ? go[0] : e[Math.floor(Math.random() * e.length)]; if (!x) return; const r = x.getBoundingClientRect(); x.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: r.left + r.width * Math.random(), clientY: r.top + r.height * Math.random() })); }); }
})();
