/* 남은 시간 조절 확인: 더하기, 빼기, 멈춘 상태, 학생 기기, 자동 마감. node time.js */
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');const root=path.join(__dirname,'..'),mt={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.mp3':'audio/mpeg'};
http.createServer((q,r)=>{let p=path.join(root,q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';fs.readFile(p,(e,d)=>{r.writeHead(e?404:200,{'content-type':mt[path.extname(p)]||'x/x'});r.end(d)})}).listen(0,async function(){
const b=await chromium.launch(),p=await b.newPage({viewport:{width:1280,height:720}}),err=[];p.on('pageerror',e=>err.push(e.message));
const w=t=>p.waitForTimeout(t),bad=[],ok=(n,v,x)=>{console.log(v?'통과':'실패',n,x??'');if(!v)bad.push(n)},shot=x=>process.env.SHOTS&&p.screenshot({path:process.env.SHOTS+'/'+x+'.png'});
const left=()=>p.evaluate(()=>{const G=Host.state();return(G.paused?G.left:G.endAt-Date.now())/1000}),ph=()=>p.evaluate(()=>Host.state().phase),btn=v=>p.click(`#top [data-v="${v}"]`),near=(a,x)=>Math.abs(a-x)<1.2;
await p.goto(`http://localhost:${this.address().port}/`);await w(800);await p.click('[data-a=solo]');await w(1500);ok('대기 화면에는 버튼이 없다',!(await p.locator('#top button').count()));
await p.click('[data-a=skip]');await w(600);let a=await left();await btn(10);let z=await left();ok('더하기 10초',near(z-a,10),z-a);await btn(-10);await btn(-10);ok('빼기 10초',near(await left()-a,-10));await shot('time');
const f=p.frames()[1],pt=()=>f.innerText('#ph time');for(let i=0;i<8;i++)await btn(-10);await p.evaluate(()=>{Host.state().endAt=Date.now()+8000;Host.push()});await w(400);ok('마지막 10초에 학생 기기 시간도 같다',Math.abs(+await pt()-await left())<=1.2&&+await pt()>0,await pt());
await btn(10);await w(400);ok('늘리면 학생 기기의 초읽기도 사라진다',await pt()==='');await btn(10);
await p.click('[data-a=pause]');a=await left();await btn(10);ok('멈춘 채로 더하기',(await left())-a===10);await btn(-10);ok('멈춘 채로 빼기',(await left())===a);await p.click('[data-a=pause]');
await p.keyboard.press('+');ok('+ 키',near(await left()-a,10));await p.keyboard.press('-');ok('- 키',near(await left()-a,0));
await p.evaluate(()=>{const G=Host.state();for(const h of Object.values(G.hand)){h.say=G.bridges[0].k;h.at=Date.now()-20000}});await w(700);ok('늘린 약속 시간은 자동으로 줄지 않는다',(await left())>20,await left());
for(let i=0;i<12;i++)await btn(-10);a=await left();ok('3초 밑으로는 줄지 않는다',a>1&&a<=3.1&&await ph()==='talk',a);await w(3600);ok('시간이 다 되면 넘어간다',await ph()==='pick');ok('다음 단계는 원래 시간',(await left())>20,await left());await btn(-10);await btn(10);await shot('time2');
await p.click('#bar [data-a=next]');await w(600);ok('건너는 장면에는 버튼이 없다',!(await p.locator('#top button').count()),await ph());
console.log('문제',bad.length,'오류',err);await b.close();process.exit(bad.length||err.length?1:0)});
