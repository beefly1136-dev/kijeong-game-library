/* 규칙 점검: 인원, 이탈, 늦은 입장을 무작위로 섞어 끝까지 돌린다 */
const E=require('../engine.js'),A=require('assert'),r=Math.random;let games=0,rep=0,rounds=0;
for(let g=0;g<400;g++){const G=E.create({rounds:2+g%6,level:g%3,box:1+g%3});const n=4+(r()*36|0);for(let i=0;i<n;i++)E.addPlayer(G,'가'+i,true);E.reset(G);A(E.startRound(G,g%3===0));let guard=0;
 while(G.phase!=='final'&&guard++<200){if(G.phase==='pdone'){for(const p of E.list(G))A(p.coins===0&&p.steals===0);A(E.startRound(G));continue}
  const ids=E.inRound(G),prev=JSON.parse(JSON.stringify(G.prev));
  if(G.phase==='pick'){for(const i of ids)for(const x of G.prev[i]||[]){A(!E.choices(G,i).includes(x));A(!E.pick(G,i,x))}ids.forEach(i=>r()<.9&&E.botPick(G,i,r));if(r()<.2&&E.active(G).length>6)G.players[ids[0]].on=G.players[ids[0]].bot=false}
  if(G.phase==='choose')ids.forEach(i=>r()<.9&&E.botAct(G,i,r));
  if(r()<.1&&E.active(G).length>6)E.removePlayer(G,G.order[r()*G.order.length|0]);if(r()<.1)E.joinRound(G,E.addPlayer(G,'새',true).id);
  const mu=G.phase==='pick'?E.inRound(G).filter(i=>E.mutual(G,i)&&E.active(G).includes(G.players[i])).map(i=>[i,G.hand[i].to]):[];
  const b={};E.list(G).forEach(p=>b[p.id]=[p.coins,p.loot]);const was=G.phase;A(E.next(G,r));
  if(was==='pick'){const all=G.groups.flatMap(x=>x.ids);A.equal(new Set(all).size,all.length);A.equal(all.length,E.inRound(G).length);const odd=G.groups.filter(x=>x.ids.length!==2);A(odd.length<=1&&odd.every(x=>x.ids.length===3));
   if(!odd.length)for(const[a,c]of mu)if(E.active(G).some(p=>p.id===c))A(E.mates(G,a).includes(c));if(!G.practice&&all.length>=8){rounds++;for(const x of G.groups)for(const a of x.ids)for(const c of x.ids)if(a<c&&(prev[a]||[]).includes(c))rep++}}
  if(G.phase==='reveal')for(const q of G.groups){const th=q.ids.filter(i=>G.res[i].act==='take');for(const i of q.ids){const e=q.ids.length===1||!th.length?q.share:th.length===1&&th[0]===i?q.box:0;A.equal(G.res[i].got,e);if(!G.practice&&!(G.last&&!G.out.ok)){const p=G.players[i],toll=G.last&&p.steals>=E.limit(G)?Math.ceil(p.loot/2):0;A.equal(p.coins,b[i][0]+e-toll);A.equal(p.lost,toll);A(p.coins>=0)}}}
  if(G.phase==='reveal'&&G.last&&!G.practice){A.equal(G.out.ok,G.out.turns>=G.out.need);A(G.out.need/G.out.n>.28);if(!G.out.ok)for(const p of E.list(G))A(p.coins>=0&&(!p.steals||p.lost>=p.loot))}}
 A(G.phase==='final');games++}
/* 마지막 라운드에 모두 빼돌리면 문은 절대 열리지 않는다 */
for(let n=4;n<=60;n++)for(let l=0;l<3;l++){const G=E.create({level:l});G.rates=[1,1,1,1];A(E.need(G,n)>=1);G.rates=[0,0,0,0];A(E.need(G,n)<=n)}
for(const[r,k]of[[2,2],[3,2],[4,2],[5,3],[6,3],[7,4],[8,4],[9,5],[10,5]])A.equal(E.limit({set:{rounds:r}}),k);
console.log('규칙 점검 통과',games,'판 | 8명 이상일 때 같은 짝이 이어진 경우',rep,'/',rounds,'라운드');
