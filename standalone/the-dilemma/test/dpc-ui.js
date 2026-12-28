/* 반 전체용 게임을 혼자 해 보기로 열어 설명, 연습, 본 게임, 결과까지 눌러 본다: SHOTS=폴더 node test/dpc-ui.js <게임,...|all> [가상 학생 수] */
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..'),out=process.env.SHOTS,mt={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.mp3':'audio/mpeg'},ALL='roulette,hitstay,word,gradation,omok,cube,code,symmetry,flags'.split(',');
const ids=(process.argv[2]||'all')==='all'?ALL:process.argv[2].split(','),BOTS=+process.argv[3]||11,FAST=!!process.env.FAST;
http.createServer((q,r)=>{const u=new URL(q.url,'http://x');if(u.pathname==='/f'){r.writeHead(200,{'content-type':'text/html'});return r.end(`<body style="margin:0"><iframe name='${JSON.stringify({role:'solo',key:'dc-'+u.searchParams.get('g'),g:u.searchParams.get('g'),dub:0})}' src="/dpc/index.html" style="position:fixed;inset:0;width:100%;height:100%;border:0"></iframe>`)}
fs.readFile(path.join(root,u.pathname),(e,d)=>{r.writeHead(e?404:200,{'content-type':mt[path.extname(u.pathname)]||'x/x'});r.end(d)})}).listen(0,async function(){
const b=await chromium.launch(),url=`http://localhost:${this.address().port}/f?g=`;let bad=0;
await Promise.all(ids.map(async id=>{const p=await b.newPage({viewport:{width:1500,height:760}}),err=[];if(!out||process.env.NOFONT)await p.route(/fonts\.g/,r=>r.abort());p.on('pageerror',e=>err.push(e.stack.slice(0,300)));p.on('console',m=>m.type()==='error'&&!/ERR_FAILED|voice|404/.test(m.text())&&err.push(m.text().slice(0,200)));p.on('response',r=>r.status()>=400&&!/fonts|voice/.test(r.url())&&err.push(r.url()));
 const w=t=>p.waitForTimeout(t);await p.goto(url+id);await p.waitForFunction(()=>frames[0]&&frames[0].Host&&frames[0].Host.state(),0,{timeout:9000}).catch(()=>{});await w(500);const h=p.frames().find(f=>f.url().includes('dpc/index')),s=p.frames().find(f=>f.url().includes('dpc/student'));let k=0;const shot=async n=>out&&p.screenshot({path:`${out}/${id}-${String(k++).padStart(2,'0')}-${n}.png`});
 try{
  if(BOTS!==11)await h.evaluate(n=>{const G=Host.state(),B=Object.values(G.players).filter(p=>p.bot);if(n<11)B.slice(n).forEach(p=>Engine.removePlayer(G,p.id));else for(let i=11;i<n;i++)Engine.addPlayer(G,['김하늘','이도윤','박서준','최지우','정예린','강민재','조수아'][i%7]+(i>17?i:''),true)},BOTS);
  if(process.env.TIME)await h.evaluate(t=>{const x=Host.state().set.times;for(const k in x)x[k]=t},+process.env.TIME);await shot('lobby');const next=()=>h.click('#bar [data-a=next]');const st=()=>h.evaluate(()=>{const G=Host.state();return{p:G.phase,r:G.round,b:G.beat,pr:G.practice,t:Engine.timed(G),last:G.last}});
  if(!FAST){await next();let x=await st();while(x.p==='brief'){await w(1100);if(await s.locator('[data-a=quiz]').count())await s.locator('[data-a=quiz]').first().click();await w(250);await shot('brief'+x.b);await next();x=await st()}}else{await next();while(!await h.locator('[data-a=skip]').count())await h.click('#bar [data-a=next]');await h.click('[data-a=skip]')}
  let seen={},lim=Date.now()+(+process.env.LIM||150000),x,pk='';
  while((x=await st()).p!=='final'&&Date.now()<lim){const key=(x.pr?'P':'')+x.p+x.r;const want=x.r<=1||x.last;
   if(key!==pk){pk=key;await w(700);if(want)await shot(key+'-a')}
   if(x.t){for(let i=0;i<10;i++){const q=await s.evaluate(i=>{const f=document.querySelector('#pm form input');if(f&&!f.value){f.value=['바다','학교','사랑','음악','강아지','시간'][Math.random()*6|0];f.form.requestSubmit();return 1}const b=[...document.querySelectorAll('#pm button:not([disabled])')];if(!b.length)return 0;b[Math.random()*b.length|0].click();return b.length},i).catch(()=>0);await w(90);if(i===3&&want&&!seen[key]){seen[key]=1;await shot(key+'-b')}if(!q)break}await w(500);if(want)await shot(key+'-c');if((await st()).p===x.p&&process.env.HOLD){await w(Math.max(0,+process.env.TIME*700-1500));await shot(key+'-d');await next()}else if((await st()).p===x.p)await next()}
   else if(x.p==='rank'||x.p==='pdone'){await w(900);if(want)await shot(key);await next()}
   else{const end=Date.now()+30000;let j=0;while((await st()).p===x.p&&Date.now()<end){await w(1500);if(want&&j++%2===0)await shot(key+'-'+j)}}
  }
  x=await st();for(let i=0;i<4&&x.p==='final';i++){await w(900);await shot('final'+i);if(i<3)await next()}
  const over=await h.evaluate(()=>[...document.querySelectorAll('.tv *')].filter(e=>e.scrollWidth>e.clientWidth+2&&getComputedStyle(e).overflow!=='visible').length);
  if(x.p!=='final')err.push('끝나지 않음 '+x.p+x.r);
 }catch(e){err.push('멈춤 '+e.message.slice(0,300))}
 if(err.length)bad++;console.log(err.length?'실패':'통과',id,[...new Set(err)].slice(0,4).join(' | '));await p.close()}));
await b.close();process.exit(bad?1:0)});
