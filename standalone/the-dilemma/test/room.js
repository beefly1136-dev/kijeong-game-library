/* 방 하나로 세 게임을 이어서 진행한다. 실제 연결(WebRTC)로 학생 N명을 붙인다.
   SHOTS=폴더 NODE_PATH=peer가_설치된_node_modules:$NODE_PATH node room.js [학생 수] [게임,...] */
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path'),{PeerServer}=require('peer');
const root=process.env.SITE||path.join(__dirname,'..'),N=+process.argv[2]||8,ONLY=(process.argv[3]||'two-keys,lie-vault,falling-bridge').split(','),SEED=[...ONLY.join("")].reduce((a,c)=>a+c.charCodeAt(0),0)%900+N,PT=9200+SEED,HP=8200+SEED,out=process.env.SHOTS,mt={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.mp3':'audio/mpeg'};
http.createServer((q,r)=>{let p=path.join(root,q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';fs.readFile(p,(e,d)=>{r.writeHead(e?404:200,{'content-type':mt[path.extname(p)]||'x/x'});r.end(d)})}).listen(HP);PeerServer({port:PT,host:'127.0.0.1',path:'/'});
const nm='김하늘 이도윤 박서준 최지우 정예린 강민재 조수아 윤시우 장하윤 임도현 한지민 오유진 서건우 신채원 권태민 황나연 안지호 송은서 류현우 전소율 홍준서 고아린 문성민 양다은 손재윤 배수빈 백승현 허윤아 남기훈 심가은'.split(' ');
(async()=>{const b=await chromium.launch({args:['--disable-features=WebRtcHideLocalIpsWithMdns']}),errs=[],bad=[],U=`http://localhost:${HP}/`,far=process.env.FAR&&await require('./relay.js')(PT+3000),K=`peerhost=127.0.0.1:${PT}`+(far?`&relay=ws://127.0.0.1:${PT+3000}`:'');
const ok=(n,v,x)=>{console.log(v?'통과':'실패',n,x??'');if(!v)bad.push(n)};
const mk=async(w,h)=>{const x=await b.newContext({viewport:{width:w,height:h}}),p=await x.newPage();if(process.env.FAR)await p.addInitScript(()=>sessionStorage.setItem('mc.far','1'));p.setDefaultTimeout(9000);if(!out)await p.route(/fonts\.g/,r=>r.abort());p.on('pageerror',e=>errs.push(e.message));p.on('response',r=>r.status()>=400&&errs.push(r.url()));p.on('dialog',d=>d.accept().catch(()=>{}));return p};
const T=await mk(1280,720),w=x=>T.waitForTimeout(x),shot=(p,n)=>out&&p.screenshot({path:`${out}/${n.replace('/','-')}.png`}),until=async(n,f,ms=15000)=>{const e=Date.now()+ms;for(;;){let v=false;try{v=await f()}catch(_){}if(v)return ok(n,true);if(Date.now()>e)return ok(n,false);await w(120)}};
await T.goto(U+'?'+K);await w(500);await shot(T,'home');await T.click('[data-a=setup]');for(let i=0;i<40&&+(await T.innerText('.opts .st b')).replace('명','')>N;i++)await T.click('[data-a=cap][data-v="-1"]');for(let i=0;i<40&&+(await T.innerText('.opts .st b')).replace('명','')<N;i++)await T.click('[data-a=cap][data-v="1"]');await shot(T,'setup');
await T.click('[data-a=host]');await T.waitForSelector('.num');const room=await T.innerText('.num');await w(300);await shot(T,'empty');
const st=[],enter=async(i,n,qr)=>{const p=await mk(390,760);await p.goto(U+(qr?`?room=${room}&`:'?')+K);if(!qr)await p.fill('#fr',room);await p.fill('#fn',n);await p.click('#f .go');return p};
const t0=Date.now();st.push(...await Promise.all(nm.slice(0,N).map((n,i)=>enter(i,n,i%2))));await until(`QR과 방 번호로 ${N}명 입장`,async()=>(await T.innerText('.cnt b'))===String(N));console.log((Date.now()-t0)/1000,'초');
const ex=await enter(99,'넘치는이',true);await until('정원을 넘으면 입장할 수 없다',async()=>(await ex.innerText('.err')).includes('정원'));await ex.close();
const all=nm.slice(0,N).sort().join(),chips=p=>p.$$eval('.names span',x=>x.map(e=>e.textContent).sort().join());
await until('게임을 고르기 전에 선생님 화면에 모든 이름이 보인다',async()=>await chips(T)===all);await until('학생 대기실에도 모인 이름이 보인다',async()=>(await Promise.all(st.map(chips))).every(x=>x===all));
ok('이름과 게임 카드가 한 화면에 들어온다',await T.evaluate(()=>document.documentElement.scrollHeight<=innerHeight+1&&document.querySelector('.names').scrollHeight<=document.querySelector('.names').clientHeight+1));
const fs1=async(p,f,n)=>{const is=()=>p.evaluate(()=>!!document.fullscreenElement);await f.click('[data-a=full]');await until(n+': 전체 화면이 켜진다',is);return is};
let isT=await fs1(T,T,'선생님 대기실'),isS=await fs1(st[0],st[0],'학생 대기실');
await shot(T,'room');await shot(st[0],'stu-wait');
const inG=f=>/\/(games|dp|dpc)\//.test(f.url()),tabOf=g=>g.startsWith('dpc/')?'all':g.startsWith('dp/')?'old':'base';const G=()=>T.frames().find(inG),ev=f=>G().evaluate(f),sf=p=>p.frames().find(inG),next=()=>G().click('#bar [data-a=next]'),joined=()=>ev(()=>Object.values(Host.state().players).filter(p=>p.on&&!p.bot).length);
for(const g of ONLY){
 if(tabOf(g)==='all')await T.click('.tabs>div:first-child [data-a=tab][data-v=old]');await T.click(`[data-a=tab][data-v=${tabOf(g)}]`);await T.click(`[data-v="${g}"]`);await until(`${g}: 모두 저절로 들어간다`,async()=>await joined()===N);await w(400);if(g===ONLY[0])ok('게임으로 넘어가도 전체 화면이 그대로다',await isT()&&await isS());
 for(const [p,n] of [[T,'선생님'],[st[0],'학생']]){const f=p===T?G():sf(p);if(await p.evaluate(()=>!!document.fullscreenElement)){await f.click('[data-a=full]');await until(`${g} ${n}: 전체 화면 끄기`,async()=>!await p.evaluate(()=>!!document.fullscreenElement))}await fs1(p,f,`${g} ${n}`)}
 await w(500);await shot(T,g+'-lobby');await shot(st[0],g+'-stu-lobby');
 ok(`${g}: 시작 대기 화면에 들어온 닉네임이 모두 보인다`,await ev(()=>[...document.querySelectorAll('#who li')].map(e=>e.textContent).sort().join())===nm.slice(0,N).sort().join());
 const names=await ev(()=>Object.values(Host.state().players).map(p=>p.name).sort().join());ok(`${g}: 이름이 그대로다`,names===nm.slice(0,N).sort().join());ok(`${g}: 방 번호가 그대로다`,(await G().innerText('body')).includes(room));
 await next();await w(500);ok(`${g}: 설명이 시작된다`,await ev(()=>Host.state().phase)==='brief');await shot(T,g+'-brief');await next();await w(200);await G().click('[data-a=back]');ok(`${g}: 이전 설명`,await ev(()=>Host.state().beat)===0);await G().evaluate(()=>{Host.state().set.rounds=2});await G().click('[data-a=skip]');await w(200);ok(`${g}: 설명 건너뛰기를 누르면 연습이 시작된다`,await ev(()=>Host.state().practice&&Host.state().phase!=='brief'));await w(700);await G().click('[data-a=skip]');await w(200);ok(`${g}: 연습 건너뛰기를 누르면 1라운드가 시작된다`,await ev(()=>!Host.state().practice&&Host.state().round===1));if(g==='dpc/flags')await next();
 await until(`${g}: 학생 화면에 할 일이 나온다`,async()=>(await Promise.all(st.map(p=>sf(p).locator('#pm button,#pm input,#pm .omok').count()))).every(x=>x>0)||g==='dpc/flags'||g==='lie-vault'&&(await Promise.all(st.map(p=>sf(p).locator('#pm button,#pm input,#pm .omok').count()))).some(x=>x>0));await shot(T,g+'-play');await shot(st[0],g+'-stu');
 await G().click('[data-a=qr]');ok(`${g}: 게임 중에 QR과 방 번호를 연다`,await T.locator('#qrbox img').isVisible()&&(await T.innerText('#qrbox .num'))===room);await shot(T,g+'-qr');await T.click('#qrbox .go');ok(`${g}: QR 칸을 닫는다`,!await T.locator('#qrbox').isVisible());
 const sec=()=>G().innerText('#top time').then(t=>t.split(':').reduce((a,x)=>a*60+ +x,0)),s0=await sec();await G().click('[data-a=plus]');const s1=await sec();await G().click('[data-a=minus]');await G().click('[data-a=minus]');const s2=await sec();ok(`${g}: 시간 늘리기와 줄이기`,s1-s0>=8&&s1-s2>=18,[s0,s1,s2].join());
 // 학생 새로고침
 await st[1].reload();await until(`${g}: 학생이 새로고침해도 돌아온다`,async()=>await joined()===N&&await sf(st[1]).locator('#pm *').count()>0);
 // 게임을 멈추고 나갔다가 이어서
 if(g===ONLY[0]){const r=await ev(()=>Host.state().phase+Host.state().round);await G().click('[data-a=leave]');await w(400);await shot(T,g+'-leave');await G().click('[data-a=hubexit]');await until(`${g}: 학생도 대기 화면으로 돌아온다`,async()=>(await Promise.all(st.map(p=>p.locator('.stay').count()))).every(Boolean));
  await T.click(`[data-v="${g}"]`);await T.click('[data-a=again]');await until(`${g}: 이어서 하기`,async()=>await joined()===N&&await ev(()=>Host.state().phase+Host.state().round)===r);
  await T.reload();await until(`${g}: 선생님이 새로고침해도 게임이 이어진다`,async()=>await ev(()=>Host.state().phase+Host.state().round)===r&&await joined()===N,40000);await G().click('[data-a=pause]')}
 // 끝까지 진행: 학생은 누를 수 있는 것을 누른다
 let ph='',lim=Date.now()+45000;while((ph=await ev(()=>Host.state().phase))!=='final'&&Date.now()<lim){await Promise.all(st.map(p=>sf(p).evaluate(()=>{const h=document.querySelector('[data-h]');if(h){h.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));dispatchEvent(new PointerEvent('pointerup'))}const b=[...document.querySelectorAll('#sheet button:not([disabled]),#pm button:not([disabled])')];const x=b[Math.floor(Math.random()*b.length)];if(x)x.click()}).catch(()=>{})));await w(250);if(await ev(p=>Host.state().phase===p,ph).catch(()=>0)||true)await next().catch(()=>{});await w(250)}
 ok(`${g}: 최종 결과까지 간다`,ph==='final');await w(1200);await shot(T,g+'-final');await G().click('[data-a=leave]');await until(`${g}: 끝난 뒤 게임 고르기로 돌아온다`,async()=>await T.locator('.cards').isVisible()&&!G()&&(await Promise.all(st.map(p=>p.locator('.stay').count()))).every(Boolean));
}
await T.click('[data-a=people]');await T.click('.ros [data-a=kick]');await until('내보내기',async()=>(await T.innerText('.cnt b'))===String(N-1));await shot(T,'people');await T.click('.paper .go');
await T.click('[data-a=quit]');await T.click('[data-a=shut]');await until('방을 닫으면 학생도 첫 화면으로',async()=>(await Promise.all(st.map(p=>p.locator('#f').count()))).every(Boolean));
if(process.env.FAR)console.log('돌아서 오간 것',far());
console.log('문제',bad.length,bad,'오류',[...new Set(errs)]);await b.close();process.exit(bad.length||errs.length?1:0)})().catch(e=>{console.log('멈춤',e.message.slice(0,600));process.exit(1)});
