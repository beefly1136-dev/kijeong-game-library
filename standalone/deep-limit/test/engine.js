/* 규칙 점검: 인원, 이탈, 늦은 입장을 무작위로 섞어 끝까지 돌린다 */
const E=require('../engine.js'),A=require('assert'),r=Math.random;let mids=0,same=0,swaps=0,games=0,rounds=0,broke=0,lim={};
for(let g=0;g<600;g++){const G=E.create({rounds:2+g%6,pot:4+g%9*2,swaps:1+g%5,mid:[0,4,5,6][g%4]});const n=4+(r()*56|0);for(let i=0;i<n;i++)E.addPlayer(G,'가'+i,true);E.reset(G);A(E.startRound(G,g%3===0));let guard=0,prev={};
 while(G.phase!=='final'&&guard++<400){
  if(G.phase==='pdone'){for(const p of E.list(G))A(p.coins===0&&p.safe===0);A(E.startRound(G));continue}
  if(G.phase==='talk'){let t=0;const n0={};for(const i of E.inRound(G))n0[i]=G.hand[i].heard.length;A(E.inRound(G).every(i=>G.hand[i].left===G.set.swaps));A(!E.say(G,G.order[0],99,0));
   for(let k=0;k<60&&!E.settled(G);k++){t+=1500;for(const i of E.inRound(G))if(r()<.6)E.botSay(G,i,r,t);E.match(G,t)}A(E.settled(G),'교환이 끝나지 않음');
   for(const i of E.inRound(G)){const h=G.hand[i],x=h.heard.slice(n0[i]);A(x.length+h.left===G.set.swaps);A(x.every(y=>y.id!==i&&E.SPAN.includes(y.n)));if(n>12)same+=x.length-new Set(x.map(y=>y.id)).size;swaps+=x.length}
   A.equal(G.mid,G.depth!==E.START);if(G.mid){A.equal(G.depth,G.set.mid);mids++}}
  if(G.phase==='talk'&&!G.mid){A(G.limit>=E.LOW&&G.limit<=E.HIGH);const c=new Set(E.inRound(G).map(i=>G.hand[i].clue));A(!c.has(G.limit),'단서가 거짓');A.equal(E.SPAN.filter(d=>!G.deck.includes(d)).length,E.DARK);A(E.SPAN.filter(d=>!G.deck.includes(d)).includes(G.limit));if(E.inRound(G).length>=5&&!guard)A.equal(c.size,5);
   A(!E.act(G,G.order[0],'up'));prev={};E.list(G).forEach(p=>prev[p.id]=p.coins);if(!G.practice){rounds++;lim[G.limit]=(lim[G.limit]||0)+1}}
  if(G.phase==='choose'){const a=E.aboard(G);A(a.length>0);A(G.depth<G.limit);a.forEach(i=>r()<.9&&E.botAct(G,i,r));for(const i of E.inRound(G))if(G.hand[i].out)A(!E.act(G,i,'down'))}
  if(r()<.05&&E.active(G).length>6)E.removePlayer(G,G.order[r()*G.order.length|0]);
  if(r()<.05){const p=E.addPlayer(G,'새',true);prev[p.id]=p.coins;E.joinRound(G,p.id);A.equal(!!G.hand[p.id],G.phase==='talk'&&!G.mid)}
  if(r()<.05&&E.active(G).length>6){const p=E.active(G)[0];p.on=p.bot=false}
  A(E.next(G,r));
  if(G.phase==='over'){const o=G.out,k=E.times(G),ids=E.inRound(G),outs=ids.map(i=>G.hand[i].out);broke+=o.broke;A.equal(o.broke,o.lost.length>0||(o.broke&&!o.lost.length));if(o.broke)A.equal(o.depth,o.limit);
   A.equal(o.top,Math.max(0,...outs));A(o.top<o.limit);for(const i of ids){const h=G.hand[i],d=h.out&&h.out===o.top;A.equal(h.got,h.out*k);A.equal(h.gem,d?Math.max(1,Math.floor(E.pot(G)/o.deep.length)):0);if(!G.practice)A.equal(G.players[i].coins,prev[i]+h.got+h.gem);else A.equal(G.players[i].coins,prev[i])}}
  if(G.phase==='rank'||G.phase==='final'){for(let i=1;i<G.ranks.length;i++)A(G.ranks[i-1].coins>=G.ranks[i].coins)}}
 A(G.phase==='final','끝나지 않음 '+G.phase);A(E.awards(G).length);games++}
/* 고르지 않으면 올라간 것이 되고, 혼자 남아도 끝까지 간다 */
{const G=E.create();for(let i=0;i<4;i++)E.addPlayer(G,'나'+i);E.startRound(G);E.next(G);const id=G.order[0];E.act(G,id,'down');E.next(G);A.deepEqual(G.gone.ids.length,3);while(G.phase!=='over'){if(G.phase==='choose')E.act(G,id,'down');E.next(G)}A(G.out.broke&&G.out.top===2&&G.out.deep.length===3);A.equal(G.players[id].coins,0)}
console.log('규칙 점검 통과',games,'중간 교환',mids,'교환',swaps,'같은 상대와 다시',same,'판',rounds,'라운드, 부서짐',broke,'한계 분포',JSON.stringify(lim));
