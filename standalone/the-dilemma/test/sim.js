/* 규칙의 균형을 가상 학급으로 본다: node test/sim.js 게임 [인원] [판 수]
   성향마다 우승 확률이 평균의 몇 배인지, 게임이 얼마나 팽팽한지 보여 준다. */
const [,,g,N0,T0]=process.argv,E=require(`../games/${g}/engine.js`),{cl}=require('../shared/base.js'),N=+N0||24,T=+T0||600;let s=+(process.env.SEED||7);const rnd=()=>(s=(s*16807)%2147483647)/2147483647,pk=a=>a[Math.floor(rnd()*a.length)];
const near=G=>E.inRound(G);
const S={
'lie-vault':{
 진실:{say:(G,h)=>G.safes[h.see].gem},거짓:{say:(G,h)=>!G.safes[h.see].gem},보석만:{say:()=>true},섞음:{},
 믿음:{say:(G,h)=>rnd()<.5?G.safes[h.see].gem:!G.safes[h.see].gem,trust:1},의심:{trust:-1},더보기:{peek:1},무작정:{blind:1},안걸기:{pass:1}},
'two-keys':{협력:{take:0},욕심:{take:.6},보통:{},보통2:{},관찰:{take:.1,sharp:1}},
'falling-bridge':{약속:{keep:1},셋:{n:3},하나:{n:1},비싼다리셋:{n:3,b:'v'},여유계산:{calc:1},고치기:{stay:1},보통:{}}}[g],K=Object.keys(S);
const act={
'lie-vault'(G,p,h,k){if(G.phase==='look')return E.act(G,p.id,{k:'say',v:k.say?k.say(G,h):rnd()<.6?!G.safes[h.see].gem:G.safes[h.see].gem});
 if(k.pass)return E.act(G,p.id,{k:'pass'});if(k.blind)return E.act(G,p.id,{k:'bet',on:Math.floor(rnd()*G.safes.length),v:Math.min(3,p.coins/E.pay2(G))>=3?3:1});
 const kn={[h.see]:G.safes[h.see].gem};if(k.peek&&!kn[h.see]){let i;do i=Math.floor(rnd()*G.safes.length);while(i===h.see);if(E.act(G,p.id,{k:'peek',on:i}))kn[i]=G.safes[i].gem}
 const t=k.trust==null?.3:k.trust,sy=E.says(G),sc=sy.map(([a,b],i)=>kn[i]===true?9:kn[i]===false?-9:(a-b)*t+rnd()*2),b=sc.indexOf(Math.max(...sc)),m=E.STAKES.filter(x=>x*E.pay2(G)<=p.coins);E.act(G,p.id,m.length?{k:'bet',on:b,v:kn[b]?m[m.length-1]:pk(m)}:{k:'pass'})},
'two-keys'(G,p,h,k){if(G.phase==='room'){if(!p.used&&rnd()<.3){const q=G.rooms[h.room].filter(x=>x!==p.id);E.act(G,p.id,{k:'check',id:pk(q)})}return E.act(G,p.id,{k:'key',v:rnd()<(p.silver?.85:k.take==null?.2:k.take)})}
 if(k.sharp||rnd()<.6)return E.bot(G,p.id,rnd);E.act(G,p.id,{k:'sus',id:rnd()<.5?pk(G.rooms[h.room].filter(x=>x!==p.id)):''})},
'falling-bridge'(G,p,h,k){if(!k.n&&!k.calc&&!k.stay&&!k.keep)return E.bot(G,p.id,rnd);if(G.phase==='talk')return E.bot(G,p.id,rnd);if(k.stay)return E.act(G,p.id,{k:'go',b:'stay',n:1});
 if(k.keep)return E.act(G,p.id,{k:'go',b:h.say,n:h.bag||1});const sd=E.said(G),bs=G.bridges;if(k.calc){let b=null,v=0,n=1;for(const x of bs)for(const m of[1,2,3])if((sd[x.k]||0)-(h.say===x.k?h.bag:0)+m<=x.cap*.8&&m*x.v>v){b=x.k;v=m*x.v;n=m}return E.act(G,p.id,b?{k:'go',b,n}:{k:'go',b:'stay',n:1})}
 const b=k.b==='v'?bs[bs.length-1].k:h.say!=='stay'?h.say:bs[0].k;E.act(G,p.id,{k:'go',b,n:k.n})}}[g];
const W={},A={},X={};K.forEach(k=>{W[k]=0;A[k]=[]});let cnt={};const add=(k,v)=>{(X[k]=X[k]||[]).push(v)};
for(let t=0;t<T;t++){const G=E.create({rounds:5});const ty={};for(let i=0;i<N;i++){const p=E.addPlayer(G,'s'+i,true);ty[p.id]=K[(i+t)%K.length];cnt[ty[p.id]]=(cnt[ty[p.id]]||0)+1}E.startRound(G,false,rnd);
 while(G.phase!=='final'){if(E.timed(G))for(const id of E.inRound(G).sort(()=>rnd()-.5))act(G,G.players[id],G.hand[id],S[ty[id]]);
  const ph=G.phase;E.next(G,rnd);
  if(g==='lie-vault'&&G.phase==='open'){const r=G.res.safes;add('금고당 인원',r.reduce((a,x)=>a+x.n,0)/r.length);add('못 연 보석 비율',r.filter(x=>x.gem&&!x.open).length/Math.max(1,r.filter(x=>x.gem).length));add('함정 손실 인원 비율',Object.values(G.res.who).filter(x=>x.got<0).length/N);add('보석 획득 인원 비율',Object.values(G.res.who).filter(x=>x.got>0).length/N)}
  if(g==='falling-bridge'&&G.phase==='walk'){add('무너진 비율 '+G.round+'R',G.res.b.filter(x=>!x.ok).length/G.res.b.length);add('다리 수 '+G.round+'R',G.res.b.length);add('다시 놓임',G.res.back?1:0);add('떨어진 사람',Object.values(G.res.who).filter(x=>!x.ok).length/N)}
  if(g==='two-keys'&&G.phase==='show')add('열린 상자 비율',G.res.rooms.filter(x=>x.ok).length/G.res.rooms.length)}
 if(g==='two-keys'){add('문 열림',G.end.open?1:0);const a=E.list(G);for(const[n,f]of[['금',p=>!p.silver],['은',p=>p.silver]]){const q=a.filter(f);add(n+' 평균 코인',q.reduce((s,p)=>s+p.coins,0)/q.length);add(n+' 우승 배율',a.filter(p=>p.rank===1&&f(p)).length/a.filter(p=>p.rank===1).length/(q.length/N))}}
 const a=E.list(G),w=a.filter(p=>p.rank===1);w.forEach(p=>W[ty[p.id]]+=1/w.length);a.forEach(p=>A[ty[p.id]].push(p.coins));add('1등 코인',w[0].coins);add('가운데 코인',a.map(p=>p.coins).sort((x,y)=>x-y)[N>>1]);add('1, 2등 차이',(b=>b[0]-b[1])(a.map(p=>p.coins).sort((x,y)=>y-x)))}
const av=a=>a.reduce((x,y)=>x+y,0)/a.length;console.log(g,N+'명',T+'판');console.log(K.map(k=>`${k} 우승 ${(W[k]/T/(cnt[k]/N/T)).toFixed(2)}배 평균 ${av(A[k]).toFixed(0)}`).join(' | '));console.log(Object.keys(X).map(k=>`${k} ${av(X[k]).toFixed(2)}`).join(', '));
