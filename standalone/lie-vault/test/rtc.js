const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path'),{PeerServer}=require('peer');
const root=path.join(__dirname,'..'),N=+process.argv[2]||30,PT=9100+N,HP=8100+N,out=process.env.SHOTS||__dirname+'/shots',mt={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp'};
http.createServer((q,r)=>{let p=path.join(root,q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';fs.readFile(p,(e,d)=>{r.writeHead(e?404:200,{'content-type':mt[path.extname(p)]||'x/x'});r.end(d)})}).listen(HP);PeerServer({port:PT,host:'127.0.0.1',path:'/'});
const nm='김하늘 이도윤 박서준 최지우 정예린 강민재 조수아 윤시우 장하윤 임도현 한지민 오유진 서건우 신채원 권태민 황나연 안지호 송은서 류현우 전소율 홍준서 고아린 문성민 양다은 손재윤 배수빈 백승현 허윤아 남기훈 심가은'.split(' ');
(async()=>{const b=await chromium.launch({args:['--disable-features=WebRtcHideLocalIpsWithMdns']}),errs=[],U=`http://localhost:${HP}/`,K=`peerhost=127.0.0.1:${PT}`;
const mk=async(w,h,c)=>{const x=c||await b.newContext({viewport:{width:w,height:h}}),p=await x.newPage();await p.route(/fonts\.g/,r=>r.abort());p.on('pageerror',e=>errs.push(e.message));return p};
const T=await mk(1280,720);await T.goto(U+'?'+K);await T.click('[data-a=host]');await T.waitForSelector('.qr b',{timeout:15000});const room=await T.textContent('.qr b');
const st=[],join=async(i,n)=>{const p=await mk(i%3?390:360,i%3?844:640);await p.goto(U+`?room=${room}&`+K);await p.fill('#fn',n||nm[i]);await p.click('#f .go');await p.waitForSelector('#pm .hero',{timeout:20000});st[i]=p;return p};
let t=Date.now();for(let i=0;i<N;i+=6)await Promise.all(Array.from({length:Math.min(6,N-i)},(_,k)=>join(i+k)));console.log(N+'명 입장',(Date.now()-t)/1000+'초');
const w=x=>T.waitForTimeout(x),shot=(p,n)=>p.screenshot({path:`${out}/w${N}-${n}.png`}),next=()=>T.click('#bar [data-a=next]'),ph=()=>T.evaluate(()=>Host.state().phase),all=f=>Promise.all(st.filter(Boolean).map(f)),until=async(x,ms=9000)=>{const e=Date.now()+ms;while(!x.includes(await ph())){if(Date.now()>e)throw Error('기다리던 단계 '+x+' 대신 '+await ph());await w(100)}};
await w(400);await shot(T,'lobby');await next();for(let i=0;i<13;i++){await w(120);if(i===5){await all(p=>p.click('.big',{timeout:4000}));await w(300);await next();await w(500);console.log('설명 문답:',(await T.innerText('.cap small')));continue}await next()}
await next();let bad=0;
const play=async r=>{if(await ph()==='seat'){await w(300);if(r===0){await shot(T,'seat');await shot(st[0],'p-seat')}await next()}await until(['claim']);await w(300);
 const leak=await T.evaluate(()=>/\d+개/.test(document.querySelector('#scene').innerText));if(leak)bad++;
 await all(async(p,i)=>{const h=p.locator('.hold');await h.dispatchEvent('pointerdown');if(i===0&&r===1){await p.waitForTimeout(900);await shot(p,'p-safe')}await p.evaluate(()=>dispatchEvent(new Event('pointerup')));await p.click('[data-a=pick]');const n=p.locator('.nums button'),c=await n.count();await n.nth(Math.floor(Math.random()*c)).click();if(i===0&&r===1)await shot(p,'p-pick');await p.click('[data-a=say]')});
 await until(['doubt']);await w(300);if(r===1){await shot(T,'doubt');await shot(st[0],'p-who')}
 await all(async(p,i)=>{if(Math.random()<.2)return p.click('[data-a=pass]');const o=p.locator('[data-a=pickWho]');await o.nth(Math.floor(Math.random()*await o.count())).click();if(i===0&&r===1){await w(400);await shot(p,'p-stake')}await p.locator('[data-a=bet]').nth(i%3).click()});
 await until(['reveal']);if(r===1){await w(2300);await shot(st[0],'p-open')}
 const same=await T.evaluate(()=>{const G=Host.state();return Object.values(G.res).every(x=>x.lie===(x.gem!==x.say))});if(!same)bad++;
 await next();await until(['rank','pdone','final']);await w(500)};
t=Date.now();await play(0);await next();await play(1);await w(700);await shot(T,'rank');await shot(st[0],'p-rank');
// 두 명이 나가고 한 명은 새로고침, 한 명은 새로 온다
await st[1].close();await st[2].close();st[1]=st[2]=null;await st[3].reload();await w(800);const late=await mk(390,844);await late.goto(U+`?room=${room}&`+K);await late.fill('#fn','늦은이');await late.click('#f .go');await w(900);console.log('늦게 온 학생:',(await late.innerText('#pm')).replace(/\s+/g,' '));st.push(late);
await next();await w(300);console.log('2라운드 방:',await T.evaluate(()=>{const G=Host.state();return JSON.stringify([G.tables.map(t=>t.ids.length),G.M,Object.values(G.players).filter(p=>p.on).length])}));await T.evaluate(()=>{Host.state().set.all=true});await play(2);await w(600);await shot(T,'rankall');
// 진행 화면 새로고침
T.on('dialog',d=>d.accept());const before=await T.evaluate(()=>JSON.stringify(Object.values(Host.state().players).map(p=>[p.name,p.coins])));await T.reload();await T.waitForSelector('#bar',{timeout:20000});for(let i=0;i<40&&await T.evaluate(()=>Object.values(Host.state().players).filter(p=>p.on).length)<N-1;i++)await w(300);
console.log('새로고침 뒤 점수 유지',before===await T.evaluate(()=>JSON.stringify(Object.values(Host.state().players).map(p=>[p.name,p.coins]))),'다시 연결',await T.evaluate(()=>Object.values(Host.state().players).filter(p=>p.on).length),await ph());
await T.evaluate(()=>{const G=Host.state();G.set.rounds=G.round+1});if(await T.locator('[data-a=pause]').innerText()==='계속')await T.click('[data-a=pause]');await next();await play(3);await until(['final']);await w(1500);await shot(T,'final');await shot(st[0],'p-final');await next();await w(1200);await shot(T,'award');
console.log('진행',(Date.now()-t)/1000+'초 | 문제',bad,'| 오류',[...new Set(errs)]);await b.close();process.exit()})().catch(e=>{console.error(String(e).slice(0,400));process.exit(1)});
