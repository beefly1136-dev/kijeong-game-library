/* 학생 N명을 실제 연결(WebRTC)로 접속시켜 진행, 이탈, 늦은 입장, 진행 화면 새로고침을 확인한다.
   SHOTS=폴더 NODE_PATH=peer가_설치된_node_modules:$NODE_PATH node rtc.js 30 */
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path'),{PeerServer}=require('peer');
const root=path.join(__dirname,'..'),N=+process.argv[2]||30,PT=9100+N,HP=8100+N,out=process.env.SHOTS||__dirname+'/shots',mt={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp'};
http.createServer((q,r)=>{let p=path.join(root,q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';fs.readFile(p,(e,d)=>{r.writeHead(e?404:200,{'content-type':mt[path.extname(p)]||'x/x'});r.end(d)})}).listen(HP);PeerServer({port:PT,host:'127.0.0.1',path:'/'});
const nm='김하늘 이도윤 박서준 최지우 정예린 강민재 조수아 윤시우 장하윤 임도현 한지민 오유진 서건우 신채원 권태민 황나연 안지호 송은서 류현우 전소율 홍준서 고아린 문성민 양다은 손재윤 배수빈 백승현 허윤아 남기훈 심가은'.split(' ');
(async()=>{const b=await chromium.launch({args:['--disable-features=WebRtcHideLocalIpsWithMdns']}),errs=[],U=`http://localhost:${HP}/`,K=`peerhost=127.0.0.1:${PT}`;
const mk=async(w,h)=>{const x=await b.newContext({viewport:{width:w,height:h}}),p=await x.newPage();await p.route(/fonts\.g/,r=>r.abort());p.on('pageerror',e=>errs.push(e.message));return p};
const T=await mk(1280,720);T.on('dialog',d=>d.accept());await T.goto(U+'?'+K);await T.click('[data-a=host]');await T.waitForSelector('.qr b',{timeout:15000});const room=await T.textContent('.qr b');
const st=[],join=async(i,n)=>{const p=await mk(i%3?390:360,i%3?844:640);await p.goto(U+`?room=${room}&`+K);await p.fill('#fn',n||nm[i]);await p.click('#f .go');await p.waitForSelector('#pm .mid',{timeout:20000});st[i]=p;return p};
let t=Date.now();for(let i=0;i<N;i+=6)await Promise.all(Array.from({length:Math.min(6,N-i)},(_,k)=>join(i+k)));console.log(N+'명 입장',(Date.now()-t)/1000+'초');
const w=x=>T.waitForTimeout(x),shot=(p,n)=>p.screenshot({path:`${out}/w${N}-${n}.png`}),next=()=>T.click('#bar [data-a=next]'),ph=()=>T.evaluate(()=>Host.state().phase),live=()=>st.filter(Boolean),all=f=>Promise.all(live().map(f)),until=async(x,ms=12000)=>{const e=Date.now()+ms;while(!x.includes(await ph())){if(Date.now()>e)throw Error('기다리던 단계 '+x+' 대신 '+await ph());await w(100)}};
const people=()=>T.evaluate(()=>Object.values(Host.state().players).map(p=>[p.name,p.coins,p.broke,p.on]));
let bad=0;const flag=m=>{bad++;console.log('문제:',m)};
await w(400);await shot(T,'lobby');await next();for(let i=0;i<3;i++){await w(80);await next()}await all(p=>p.click('.quiz button',{timeout:5000}));await w(300);await next();await w(400);console.log('설명 문답:',await T.innerText('.cap small'));for(let i=0;i<11;i++){await w(60);await next()}
const play=async(r,o={})=>{await until(['talk']);await all(p=>p.waitForSelector('.spans button'));
 // 대부분은 빈자리를 보고 말하고, 두 명은 끝까지 말하지 않는다
 const mute=o.leave?[]:live().slice(-2);for(let i=0;i<live().length;i+=6)await Promise.all(live().slice(i,i+6).map(async(p,k)=>{if(mute.includes(p))return;const b=p.locator('.spans button:not([disabled])');await b.nth((i+k)%await b.count()).click()}));await w(700);
 const said=await T.evaluate(()=>Engine.said(Host.state())),tv=await T.innerText('#scene');if(Object.values(said).reduce((a,b)=>a+b)!==live().length-mute.length)flag('말한 사람 수가 다름 '+JSON.stringify(said));
 const ph1=(await st[0].locator('.spans em').allInnerTexts()).join(),tv1=(await T.locator('.rw em').allInnerTexts()).join();if(ph1.split(',').some(x=>!tv1.split(',').includes(x)))flag(`TV ${tv1} 학생 ${ph1}`);
 if(r===1||r===9){await w(1500);await shot(T,'talk'+r);await shot(st[0],'p-talk'+r);await shot(st[3],'p-talk'+r+'b')}
 if(await ph()==='talk')await next();await until(['pick']);await w(300);if(r===1)await shot(st[0],'p-pick');const before=await T.locator('#scene').innerText();if(o.leave)await o.leave();
 await Promise.all(live().map(async p=>{const mine=p.locator('.spans button',{hasText:'내가 말한 다리'}),b=p.locator('.spans button:not([disabled])');if(Math.random()>(o.broke??.25)&&await mine.count())await mine.click();else await b.nth(Math.random()*await b.count()|0).click()}));await w(150);
 if(await ph()==='pick'&&!o.leave&&await T.locator('#scene').innerText()!==before)flag('공개 전에 TV 숫자가 움직임');
 await until(['cross']);const R=await T.evaluate(()=>{const G=Host.state(),o={};for(const i in G.res)o[G.players[i].name]=G.res[i];return{o,c:App.sched(G.out),g:G.out,cap:G.bridges}});for(const b of R.g.list)if(b.ok!==(b.n<=b.cap))flag('판정 오류');
 const skip=to=>T.evaluate(to=>{const G=Host.state(),n=G.span-(G.endAt-Date.now());if(to>n){G.endAt-=to-n;Host.push()}},to);
 await skip(R.c.a[0].at-1500);await w(500);const early=await Promise.all(live().map(p=>p.innerText('#pm')));if(early.some(x=>/버텼|무너졌/.test(x)))flag('결과가 먼저 보임');
 for(const[i,a]of R.c.a.entries()){await skip(a.at+900);await w(700);if(r===1&&i%2)await shot(T,'cross'+i)}await skip(R.c.end+1600);await w(900);if(r===1||r===9)await shot(T,'sum'+r);if(r===1)await shot(st[0],'p-cross');
 await Promise.all(live().map(async p=>{const n=(await p.innerText('#ph span')).replace(', 연습',''),q=R.o[n];if(!q)return;const x=await p.innerText('.fate h1').catch(()=>'없음');if(x!==(q.ok?`+${q.each}`:'0'))flag(`${n} 화면 ${x} 실제 ${q.each}`)}));
 const names=(await people()).map(p=>p[0]),t2=await T.innerText('#scene');if(names.some(n=>t2.includes(n)))flag('TV에 이름이 나옴');if(r===1)console.log('건넌 결과',R.g.list.map(b=>`${b.k} ${b.n}/${b.cap}`).join(', '),'약속과 다름',R.g.broke)};
t=Date.now();await play(0);await next();await until(['pdone']);if((await people()).some(p=>p[1]||p[2]))flag('연습 점수가 남음');await next();await play(1);await next();await until(['rank']);await w(700);await shot(T,'rank');await shot(st[0],'p-rank');
// 두 명이 나가고 한 명은 새로고침, 한 명은 약속하는 중에 새로 온다
await st[1].close();await st[2].close();st[1]=st[2]=null;await st[3].reload();await st[3].waitForSelector('#pm .mid');await w(500);await next();await until(['talk']);const late=await join(N,'늦은이');await late.waitForSelector('.spans');console.log('약속하는 중에 들어온 학생이 바로 참여',(await people()).slice(-1)[0].join(' '));
await T.evaluate(()=>{Host.state().set.all=true});let gone='';await play(2,{leave:async()=>{gone=nm[4];await st[4].close();st[4]=null}});console.log('고르는 중에 나간 학생:',gone);await next();await until(['rank']);await w(700);await shot(T,'rankall');
// 진행 화면 새로고침
const cut=async()=>JSON.stringify((await people()).map(p=>p.slice(0,3))),before=await cut();await T.reload();await T.waitForSelector('#bar',{timeout:20000});for(let i=0;i<50&&(await people()).filter(p=>p[3]).length<live().length;i++)await w(300);
console.log('새로고침 뒤 점수 유지',before===await cut(),'다시 연결',(await people()).filter(p=>p[3]).length+'/'+live().length,await ph());if(before!==await cut())flag('점수가 달라짐');
await T.evaluate(()=>{const G=Host.state();G.set.rounds=G.round+1});await next();await play(9,{broke:+(process.argv[3]||.5)});const o=await T.evaluate(()=>Host.state().out);if(o.whole)flag('마지막 라운드에 아무 다리도 무너지지 않음');console.log('마지막',JSON.stringify(o));await next();await until(['final']);await w(1500);await shot(T,'final');await shot(st[0],'p-final');await next();await w(1200);await shot(T,'award');
console.log('진행',(Date.now()-t)/1000+'초 | 문제',bad,'| 오류',[...new Set(errs)]);await b.close();process.exit()})().catch(e=>{console.error(String(e).slice(0,600));process.exit(1)});
