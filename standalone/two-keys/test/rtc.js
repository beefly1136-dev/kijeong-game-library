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
const people=()=>T.evaluate(()=>Object.values(Host.state().players).map(p=>[p.name,p.coins,p.steals,p.on]));
let bad=0;const flag=m=>{bad++;console.log('문제:',m)};
await w(400);await shot(T,'lobby');await next();for(let i=0;i<6;i++){await w(80);await next()}await all(p=>p.click('.quiz button',{timeout:5000}));await w(300);await next();await w(400);console.log('설명 문답:',await T.innerText('.cap small'));for(let n=await T.evaluate(()=>briefing(Host.state().set).length)-7;n>0;n--){await w(60);await next()}
const play=async(r,o={})=>{await until(['pick']);await all(p=>p.waitForSelector('.names button'));if(r===1){await shot(T,'pick');await shot(st[0],'p-pick')}if(r===9)await shot(st[0],'p-record');
 // 대부분은 서로 고르고, 몇 명은 고르지 않거나 누구든 좋다고 한다
 const names=(await people()).filter(p=>p[3]).map(p=>p[0]),pages={};for(const p of live())pages[(await p.innerText('#ph span')).replace(', 연습','')]=p;
 const list={};await Promise.all(names.map(async n=>{list[n]=(await pages[n].locator('.names button span').allInnerTexts())}));
 const free=new Set(names),pair=[];for(const n of names){if(!free.has(n))continue;const c=list[n].find(x=>free.has(x)&&x!==n);if(c){free.delete(n);free.delete(c);pair.push([n,c])}}
 const silent=pair.length>4?pair.splice(0,2):[];await Promise.all(pair.map(async([a,c],k)=>{if(k===0)return Promise.all([a,c].map(x=>pages[x].click('[data-a=any]')));await pages[a].locator('.names button',{has:pages[a].getByText(c,{exact:true})}).click();await pages[c].locator('.names button',{has:pages[c].getByText(a,{exact:true})}).click()}));
 await w(400);if(await ph()==='pick')await next();await until(['talk']);await w(300);
 const G=await T.evaluate(()=>{const G=Host.state(),n=i=>G.players[i].name;return G.groups.map(g=>g.ids.map(n))});for(const[a,c]of pair.slice(1))if(!G.some(g=>g.includes(a)&&g.includes(c)))flag(`서로 고른 ${a}, ${c}가 떨어짐`);
 const texts=await Promise.all(silent.flat().map(n=>pages[n].innerText('#pm p >> nth=0')));if(texts.some(x=>x!=='짝이 정해졌습니다'))flag('못 고른 사람 화면이 다름 '+texts);
 if(r===1){await shot(T,'talk');await shot(st[0],'p-talk')}
 await all(p=>p.click('[data-a=talk]'));await until(['choose']);if(r===1)await shot(st[0],'p-choose');if(o.leave)await o.leave();
 await all((p,i)=>p.click(`[data-a=act][data-v=${Math.random()<(o.take??.35)?'take':'turn'}]`));await w(150);
 if(await ph()==='choose'){const tv=await T.innerText('#app');if(/빼돌렸|빼돌린 사람/.test(tv))flag('공개 전에 TV에 선택이 보임')}
 await until(['reveal']);await w(4700);if(r===1)await shot(st[0],'p-reveal');
 const got=await T.evaluate(()=>{const G=Host.state(),o={};for(const i in G.res)o[G.players[i].name]=G.res[i].got;return o});for(const n in got){const p=pages[n];if(!p||p.isClosed())continue;const x=(await p.innerText('.open strong').catch(()=>'없음'));if(x!==(got[n]?`+${got[n]}코인`:'0코인'))flag(`${n} 화면 ${x} 실제 ${got[n]}`)}
 await T.evaluate(()=>{Host.state().endAt-=3000});await w(1800);const tv=await T.innerText('#scene');if(names.some(n=>tv.includes(n)))flag('TV에 이름이 나옴');if(r===1||r===9)await shot(T,'door'+r)};
t=Date.now();await play(0);await next();await until(['pdone']);if((await people()).some(p=>p[1]||p[2]))flag('연습 점수가 남음');await next();await play(1);await next();await until(['rank']);await w(700);await shot(T,'rank');await shot(st[0],'p-rank');
// 두 명이 나가고 한 명은 새로고침, 한 명은 짝을 찾는 중에 새로 온다
await st[1].close();await st[2].close();st[1]=st[2]=null;await st[3].reload();await st[3].waitForSelector('#pm .mid');await w(500);await next();await until(['pick']);const late=await join(N,'늦은이');await late.waitForSelector('.names');console.log('짝 찾는 중에 들어온 학생이 바로 참여',(await people()).slice(-1)[0].join(' '));
await T.evaluate(()=>{Host.state().set.all=true});let gone='';await play(2,{leave:async()=>{gone=nm[4];await st[4].close();st[4]=null}});console.log('고르는 중에 나간 학생:',gone);await next();await until(['rank']);await w(700);await shot(T,'rankall');
// 진행 화면 새로고침
const cut=async()=>JSON.stringify((await people()).map(p=>p.slice(0,3))),before=await cut();await T.reload();await T.waitForSelector('#bar',{timeout:20000});for(let i=0;i<50&&(await people()).filter(p=>p[3]).length<live().length;i++)await w(300);
console.log('새로고침 뒤 점수 유지',before===await cut(),'다시 연결',(await people()).filter(p=>p[3]).length+'/'+live().length,await ph());if(before!==await cut())flag('점수가 달라짐');
await T.evaluate(()=>{const G=Host.state();G.set.rounds=G.round+1});await next();await play(9,{take:+(process.argv[3]||.8)});await w(9500);await shot(T,'end');const o=await T.evaluate(()=>Host.state().out);console.log('마지막 문',JSON.stringify(o));await next();await until(['final']);await w(1500);await shot(T,'final');await shot(st[0],'p-final');await next();await w(1200);await shot(T,'award');
console.log('진행',(Date.now()-t)/1000+'초 | 문제',bad,'| 오류',[...new Set(errs)]);await b.close();process.exit()})().catch(e=>{console.error(String(e).slice(0,600));process.exit(1)});
