/* 규칙 점검: 무작위로 드나드는 반을 끝까지 돌려 점수 계산과 짝짓기를 확인한다 */
const E=require('../engine.js'),A=require('assert'),r=Math.random;let rounds=0;
for(let g=0;g<800;g++){const G=E.create({rounds:2+g%7});const n=2+(r()*36|0);for(let i=0;i<n;i++)E.addPlayer(G,'가'+i,true);E.reset(G);A(E.startRound(G,g%3===0));let guard=0;
 while(G.phase!=='final'&&guard++<200){
  if(G.phase==='pdone'){for(const p of E.list(G))A.equal(p.coins,20);E.startRound(G,false);continue}
  if(G.phase==='claim'){const all=G.pairs.flat();A.equal(new Set(all).size,all.length);if(!G.dirty)A.equal(all.length,E.active(G).length);A(G.pairs.filter(p=>p.length===3).length<=1&&G.pairs.every(p=>p.length===2||p.length===3));for(const id of all)if(G.hand[id]){const h=G.hand[id];A(h.of!==id&&h.by!==id);if(G.hand[h.of])A.equal(G.hand[h.of].by,id)}}
  const ids=E.inRound(G);if(G.phase==='claim')ids.forEach(i=>r()<.9&&E.botSay(G,i,r));if(G.phase==='doubt')ids.forEach(i=>r()<.9&&E.botJudge(G,i,r));
  if(r()<.12&&E.list(G).length>4){E.removePlayer(G,G.order[r()*G.order.length|0]);G.dirty=1}if(r()<.12){E.addPlayer(G,'새',true);G.dirty=1}
  const b={};E.list(G).forEach(p=>b[p.id]=p.coins);const was=G.phase;A(E.next(G,r));if(was==='rank')G.dirty=0;
  if(G.phase==='reveal'){rounds++;const m=G.last?2:1;for(const id in G.res){const x=G.res[id],o=G.res[x.of],w=G.res[x.by];A.equal(x.lie,x.say!==x.gem);let e=0;if(o&&x.stake)e+=(o.gem?1:-1)*x.stake*m;if(w)e+=x.gem?(w.stake?0:3*m):w.stake*m;A.equal(G.players[id].coins,Math.max(0,b[id]+e))}const d=E.digest(G);A(d.ok<=d.lies&&d.lies<=d.n)}}
 A(G.phase==='final')}
console.log('규칙 점검 통과: 라운드',rounds);
for(const n of[4,7,24,30]){let again=0,q=0,lead=0,K=300,top=0,mid=0,low=0,lies=0,ok=0;for(let k=0;k<K;k++){const G=E.create();for(let i=0;i<n;i++)E.addPlayer(G,'가'+i,true);E.reset(G);E.startRound(G,false);const met=new Set;let L;
 while(G.phase!=='final'){const ids=E.inRound(G);if(G.phase==='claim'){for(const p of G.pairs)for(let i=0;i<p.length;i++)for(let j=0;j<i;j++){const s=[p[i],p[j]].sort().join();q++;if(met.has(s))again++;met.add(s)}ids.forEach(i=>E.botSay(G,i,r))}if(G.phase==='doubt')ids.forEach(i=>E.botJudge(G,i,r));if(G.phase==='rank'&&G.round===6)L=G.ranks[0].id;E.next(G,r);if(G.phase==='reveal'){const d=E.digest(G);lies+=d.lies;ok+=d.ok}}
 lead+=(G.ranks[0].id===L)/K;top+=G.ranks[0].coins/K;mid+=G.ranks[n>>1].coins/K;low+=G.ranks[n-1].coins/K}
 console.log(`${n}명: 같은 상대를 다시 만남 ${(again/q*100).toFixed(1)}% | 마지막 직전 선두가 우승 ${(lead*100).toFixed(0)}% | 통한 거짓말 ${(ok/lies*100).toFixed(0)}% | 코인 1등 ${top.toFixed(0)} 가운데 ${mid.toFixed(0)} 꼴찌 ${low.toFixed(0)}`)}
