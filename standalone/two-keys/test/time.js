/* 남은 시간 조절 확인. SHOTS=폴더 node time.js */
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path'),root=path.join(__dirname,'..'),mt={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.mp3':'audio/mpeg'};
http.createServer((q,r)=>{let p=path.join(root,q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';fs.readFile(p,(e,d)=>{r.writeHead(e?404:200,{'content-type':mt[path.extname(p)]||'x/x'});r.end(d)})}).listen(0,async function(){
const b=await chromium.launch(),p=await b.newPage({viewport:{width:1440,height:810}}),bad=[];p.on('pageerror',e=>bad.push(e.message));
const ok=(c,m)=>{if(!c)bad.push(m)},w=t=>p.waitForTimeout(t),btn=a=>p.click(`#bar [data-a=${a}]`),left=()=>p.evaluate(()=>{const G=Host.state();return (G.paused?G.left:G.endAt-Date.now())/1000}),set=s=>p.evaluate(s=>{Host.state().endAt=Date.now()+s*1000},s),near=async(x,m)=>{const l=await left();ok(Math.abs(l-x)<1.2,`${m}: ${l} (바른 값 ${x})`)},ph=()=>p.evaluate(()=>Host.state().phase);
await p.goto(`http://localhost:${this.address().port}/`);await w(800);await p.click('[data-a=solo]');await w(1200);const f=p.frames().find(x=>x!==p.mainFrame());
ok(!await p.locator('#bar .tm').count(),'대기실에 시간 단추');await btn('skip');await w(500);
for(const P of['pick','talk','choose']){
 ok(await ph()===P,'단계 '+P);await set(40);await btn('more');await near(50,P+' 추가');await btn('less');await btn('less');await near(30,P+' 빼기');
 await w(300);const tv=await p.innerText('#top time'),br=await p.innerText('#bar time');ok(tv===br&&/^0:(29|30)$/.test(tv),`${P} 표시 ${tv} ${br}`);
 if(process.env.SHOTS)await p.screenshot({path:`${process.env.SHOTS}/time-${P}.png`});
 await p.keyboard.press('+');await near(39.5,P+' + 키');await p.keyboard.press('-');await near(29.4,P+' - 키');
 await btn('pause');const a=await left();await btn('more');await near(a+10,P+' 멈춘 채 추가');await btn('less');await near(a,P+' 멈춘 채 빼기');await btn('pause');await near(a,P+' 계속');
 await set(8);await btn('less');await near(5,P+' 아래 한계');await w(400);const c=await f.locator('#ph time').innerText();ok(+c>=4&&+c<=5,P+' 학생 기기 '+c);const l=await left();await btn('less');ok(await left()<=l,P+' 한계 아래에서 늘어남');
 await set(595);await btn('more');await near(600,P+' 위 한계');await set(60);
 if(P==='choose'){  /* 늘린 뒤에는 모두 골라도 저절로 끝나지 않는다 */
  await p.evaluate(()=>{const G=Host.state();for(const i of Engine.inRound(G))if(!G.hand[i].act)Engine.botAct(G,i,Math.random)});await w(3000);ok(await ph()==='choose','늘렸는데 저절로 마감');await set(1);await w(1600);ok(await ph()==='reveal','시간이 다 되면 공개');ok(!await p.locator('#bar .tm').count(),'공개 때 시간 단추')}
 else{await btn('next');await w(400)}}
/* 늘리지 않은 단계는 전처럼 모두 고르면 곧 마감 */
for(let i=0;i<12&&await ph()!=='choose';i++){await btn('next');await w(300)}
await p.evaluate(()=>{const G=Host.state();for(const i of Engine.inRound(G))if(!G.hand[i].act)Engine.botAct(G,i,Math.random)});await w(3000);ok(await ph()==='reveal','자동 마감이 안 됨');
console.log('문제',bad);await b.close();process.exit(bad.length?1:0)});
