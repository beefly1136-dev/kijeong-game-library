/* 규칙 점검: 인원, 이탈, 늦은 입장을 무작위로 섞어 끝까지 돌린다 */
const E=require('../engine.js'),A=require('assert'),r=Math.random;let games=0,whole=0,rounds=0;
for(let g=0;g<600;g++){const G=E.create({rounds:2+g%6,level:g%3,bonus:g%4*5});const n=4+(r()*40|0);for(let i=0;i<n;i++)E.addPlayer(G,'가'+i,true);E.reset(G);A(E.startRound(G,g%3===0));let guard=0;
 while(G.phase!=='final'&&guard++<200){if(G.phase==='pdone'){for(const p of E.list(G))A(p.coins===0&&p.broke===0);A.deepEqual(G.prev,{});A(E.startRound(G));continue}
  const ids=E.inRound(G);
  if(G.phase==='talk'){const c=G.bridges.reduce((a,b)=>a+b.cap,0);A(G.last||c>ids.length,'자리가 모자람');A(E.seats(G)<ids.length||!G.last,'마지막에는 자리가 모자라야 한다');for(const b of G.bridges)A(b.cap>=1&&b.pot>=b.cap);
   for(const i of ids)for(const b of G.bridges)if(b.cut||G.prev[i]===b.k)A(!E.say(G,i,b.k));for(let k=0;k<3;k++)ids.forEach(i=>r()<.9&&E.botSay(G,i,r));if(r()<.2&&E.active(G).length>6)G.players[ids[0]].on=G.players[ids[0]].bot=false}
  if(G.phase==='pick')ids.forEach(i=>r()<.9&&E.botGo(G,i,r));
  if(r()<.1&&E.active(G).length>6)E.removePlayer(G,G.order[r()*G.order.length|0]);if(r()<.1){const p=E.addPlayer(G,'새',true);E.joinRound(G,p.id);if(G.phase==='talk')A(G.hand[p.id])}
  const b={};E.list(G).forEach(p=>b[p.id]=p.coins);const prev=Object.assign({},G.prev);A(E.next(G,r));
  if(G.phase==='cross'){const n={};for(const i of E.inRound(G)){const k=G.hand[i].go;A(k&&k!==prev[i]&&!G.bridges.find(x=>x.k===k).cut);n[k]=(n[k]||0)+1}let sum=0;
   for(const q of G.out.list){const pot=G.bridges.find(x=>x.k===q.k).pot;A.equal(q.n,n[q.k]||0);A.equal(q.ok,q.n<=q.cap);A(q.each*q.n<=pot);sum+=q.n}A.equal(sum,E.inRound(G).length);
   for(const i in G.res){const x=G.res[i],o=G.out.list.find(q=>q.k===x.k);A.equal(x.got,o.each+(G.out.whole&&x.kept?G.out.bonus:0));if(!G.practice)A.equal(G.players[i].coins,b[i]+x.got)}
   if(!G.practice){if(G.last)A(!G.out.whole||sum<=E.seats(G));else{rounds++;whole+=G.out.whole}}}}
 A(G.phase==='final');games++}
/* 참가자가 그대로면 마지막 라운드에는 반드시 한 다리가 무너진다 */
for(let n=4;n<=60;n++)for(let l=0;l<3;l++)for(let k=0;k<20;k++){const G=E.create({level:l});G.last=true;E.build(G,n,r);A(E.seats(G)<n,`${n}명 ${E.seats(G)}`);G.last=false;E.build(G,n,r);A.equal(E.seats(G),n+E.spare(G,n))}
console.log('규칙 점검 통과',games,'판, 모두 버틴 라운드',whole+'/'+rounds);
