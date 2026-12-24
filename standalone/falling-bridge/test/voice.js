/* 더빙 확인: 장면마다 맞는 파일이 한 번에 하나만 나오고, 넘기거나 끄거나 건너뛰면 멈추는지 본다. node voice.js */
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');const root=path.join(__dirname,'..'),mt={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.mp3':'audio/mpeg'};
http.createServer((q,r)=>{let p=path.join(root,q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';fs.readFile(p,(e,d)=>{r.writeHead(e?404:200,{'content-type':mt[path.extname(p)]||'x/x'});r.end(d)})}).listen(0,async function(){
const b=await chromium.launch(),p=await b.newPage({viewport:{width:1280,height:720}}),err=[];p.on('pageerror',e=>err.push(e.message));
await p.addInitScript(()=>{window.LOG=[];window.LIVE=new Set();const o=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(){LIVE.add(this);LOG.push(this.src.split('/').pop());return o.call(this)};const s=speechSynthesis.speak.bind(speechSynthesis);speechSynthesis.speak=u=>{LOG.push('읽기:'+u.text);s(u)}});
const w=t=>p.waitForTimeout(t),bad=[],ok=(n,v)=>{console.log(v?'통과':'실패',n);if(!v)bad.push(n)},live=()=>p.evaluate(()=>[...LIVE].filter(a=>!a.paused&&!a.ended).map(a=>a.src.split('/').pop())),log=()=>p.evaluate(()=>LOG.splice(0)),click=a=>p.click(`#bar [data-a=${a}]`);
await p.goto(`http://localhost:${this.address().port}/`);await w(800);await p.click('[data-a=solo]');await w(1500);await click('next');
const n=await p.evaluate(()=>briefing(Host.state().set).length),want=i=>String(i).padStart(2,'0')+'.mp3';
for(let i=0;i<n;i++){await w(1000);const l=await log(),v=await live();ok(`장면 ${i}: ${l}`,l.length===1&&l[0]===want(i)&&v.length===1&&v[0]===want(i));if(i<n-1)await click('next')}
await click('back');await w(900);ok('이전으로 가면 그 장면이 나온다',(await live())[0]===want(n-2));
await click('voice');await w(100);ok('더빙 끄기',!(await live()).length);await log();await click('back');await w(900);ok('끈 뒤에는 나오지 않는다',!(await log()).length);
await click('voice');await w(900);ok('더빙 켜기',(await live()).length===1);await click('mute');await w(100);ok('소리 끄기',!(await live()).length);await click('mute');await w(900);ok('소리 켜기',(await live()).length===1);
const at=()=>p.evaluate(()=>[Host.state().phase,Host.state().beat,Host.state().practice].join()),shot=x=>process.env.SHOTS&&p.screenshot({path:process.env.SHOTS+'/'+x+'.png'});
await click('next');await w(300);await click('next');await w(300);await shot('last');await click('next');await w(900);ok('연습이 시작되면 멈춘다',(await at()).startsWith('talk')&&!(await live()).length);await shot('practice');
await click('rebrief');await w(900);ok('연습 중에 설명으로 돌아간다',(await at())===`brief,${n-1},false`&&(await live())[0]===want(n-1));
for(let i=n-2;i>=0;i--)await click('back');await w(900);ok('첫 설명까지 돌아간다',(await at())==='brief,0,false'&&(await live())[0]===want(0)&&await p.isDisabled('#bar [data-a=back]'));await shot('first');
await click('skip');await w(900);ok('건너뛰면 멈춘다',!(await live()).length);
console.log('문제',bad.length,'오류',err);await b.close();process.exit(bad.length||err.length?1:0)});
