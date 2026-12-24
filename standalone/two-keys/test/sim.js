/* 모의 대결: 전략을 섞은 학급을 여러 번 돌려, 늘 이기는 전략이 없는지 본다.
   node sim.js [난이도 0~2] [라운드] */
const E=require('../engine.js'),r=Math.random,LV=+(process.argv[2]??1),RD=+(process.argv[3]||6),FX=+(process.argv[4]||2);
const S=['항상협력','항상배신','앙갚음','눈치','막판배신'];
function game(n,w){const G=E.create({level:LV,rounds:RD,final:FX}),K={},tr={};const tot=w.reduce((a,b)=>a+b);for(let i=0;i<n;i++){const p=E.addPlayer(G,'가'+i,true);let x=r()*tot,k=0;while((x-=w[k])>0)k++;K[p.id]=Math.min(k,4);tr[p.id]={}}
 E.reset(G);E.startRound(G);const T=(a,b)=>tr[a][b]??.5;let stake=[];
 while(G.phase!=='final'){
  if(G.phase==='pick'){const un=new Set(E.inRound(G)),see=(a,b)=>T(a,b)-(G.last?.22*G.players[b].steals:0);for(const a of [...un].sort(()=>r()-.5)){if(!un.has(a))continue;const c=E.choices(G,a).filter(x=>un.has(x)).sort((x,y)=>see(a,y)-see(a,x)+(r()-.5)*.25);for(const b of c.slice(0,4))if(see(b,a)>.3){E.pick(G,a,b);E.pick(G,b,a);un.delete(a);un.delete(b);break}}}
  if(G.phase==='choose'){const ids=E.inRound(G),n=ids.length,nd=G.last?E.need(G,n)/n:0,feel=G.rates.length?G.rates[G.rates.length-1]:.6;for(const i of ids){const k=K[i],p=G.players[i],m=E.mates(G,i),trust=Math.min(...m.map(x=>G.last&&G.players[x].steals>=3?.2:T(i,x))),big=E.group(G,i).share>=5*(G.last?FX:1);let take;
    if(k===0)take=0;else if(k===1)take=1;else if(k===2)take=trust<.45?1:0;else if(k===3)take=trust<.45||(G.last?(p.loot/(p.coins+1)<.5&&feel>nd+.05?1:0):(big&&r()<.7));else take=G.last?1:(trust<.35?1:0);
    if(r()<.06)take=!take;E.act(G,i,take?'take':'turn')}}
  E.next(G,r);
  if(G.phase==='reveal'){for(const i in G.res){const q=G.res[i];for(const o of E.mates(G,i)){const bad=G.res[o].act==='take';tr[i][o]=bad?.1:Math.min(.95,T(i,o)+.25);if(bad&&q.act==='turn')for(const z of E.inRound(G))if(z!==o&&r()<.12)tr[z][o]=Math.max(.05,T(z,o)-.3)}}}}
 return {G,K}}
if(require.main===module)for(const [nm,mk]of[['고른 학급',()=>[1,1,1,1,1]],['협력 많음',()=>[2,.5,3,1,1]],['배신 많음',()=>[.6,2.2,1,1.6,1]],['제각각',()=>S.map(()=>-Math.log(r()))]])for(const n of[7,24,30]){
 const N=n<10?1500:500;let ok=0,win=S.map(()=>0),cnt=S.map(()=>0),pc=S.map(()=>0),tie=0,coop=0,wo=S.map(()=>0),wc=S.map(()=>0),lead=0;
 for(let g=0;g<N;g++){const{G,K}=game(n,mk());ok+=G.out.ok;const top=G.ranks.filter(x=>x.rank===1);tie+=top.length>1;top.forEach(t=>{win[K[t.id]]+=1/top.length;(G.out.ok?wo:wc)[K[t.id]]+=1/top.length});G.ranks.forEach(q=>{cnt[K[q.id]]++;pc[K[q.id]]+=1-(q.rank-1)/(n-1)});coop+=G.rates.reduce((a,b)=>a+b,0)/G.rates.length;}
 const tt=cnt.reduce((a,b)=>a+b);console.log(nm,n+'명','문',(ok/N).toFixed(2),'협력',(coop/N).toFixed(2),'공동1위',(tie/N).toFixed(2),'| 우승(인원비 대비):',S.map((s,i)=>s+' '+(win[i]/N/(cnt[i]/tt)).toFixed(2)).join(', '),'| 평균 등수:',pc.map((x,i)=>(x/cnt[i]).toFixed(2)).join(' '))}
module.exports={game,S};
