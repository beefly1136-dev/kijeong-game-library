// 게임 썸네일 만들기: games/tech-card-quest 폴더에서 정적 서버를 띄운 뒤(python3 -m http.server 8765) node design/make-thumbnail.js
// design/thumbnail.html을 1920×1080으로 찍고, PIL로 thumbnail.webp(960×540)와 design/thumbnail-1920.webp(원본 크기)를 만들어요
const {chromium} = require('playwright');
const {execFileSync} = require('child_process');
const shot = require('path').join(require('os').tmpdir(), 'tca-thumbnail.png');
(async()=>{
  const b = await chromium.launch(); const p = await b.newPage({viewport:{width:1920,height:1080}});
  await p.goto('http://localhost:8765/design/thumbnail.html'); await p.evaluate(()=>document.fonts.ready); await p.waitForTimeout(800);
  await p.screenshot({path:shot}); await b.close();
  execFileSync('python3', ['-c', "import sys; from PIL import Image; im=Image.open(sys.argv[1]).convert('RGB'); im.save('design/thumbnail-1920.webp', quality=92); im.resize((960,540), Image.LANCZOS).save('thumbnail.webp', quality=90)", shot]);
})();
