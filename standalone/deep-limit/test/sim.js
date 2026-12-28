/* 전략별 성적. 한 전략이 늘 이기면 규칙이 나쁜 것이다. node sim.js */
const E=require('../engine.js'),r=Math.random;
/* 이름: (G, 내 손, 남은 사람) => 내려갈까 */
const eq=k=>(G,h,safe,left)=>{const q=E.risk(G.depth,safe);return left>1&&(1-q)*(G.depth+1+G.set.pot*k)>G.depth+(left<5?G.set.pot/left*.5:0)};
const S={늘2:()=>false,늘3:G=>G.depth<3,늘4:G=>G.depth<4,늘5:G=>G.depth<5,늘7:G=>G.depth<7,끝까지:(G,h,s,l)=>l>1,조심:eq(0),보통:eq(.2),과감:eq(.4),
 '보통(단서 넷)':(G,h,s,l)=>eq(.2)(G,h,h.pool,l),'과감(단서 넷)':(G,h,s,l)=>eq(.4)(G,h,h.pool,l),'속은 사람':(G,h,s,l)=>eq(.2)(G,h,h.fake,l)};
const N=Object.keys(S);
for(const n of[6,12,24,30])for(const pot of(process.argv[2]||'8').split(',').map(Number)){const win={},cnt={},coin={};let steps=0,rounds=0,broke=0,exits={};N.forEach(k=>win[k]=cnt[k]=coin[k]=0);const M=24000/n|0;
 for(let g=0;g<M;g++){const G=E.create({pot});for(let i=0;i<n;i++)E.addPlayer(G,'가'+i,true).s=N[(i+g)%N.length];E.reset(G);E.startRound(G);
  while(G.phase!=='final'){if(G.phase==='talk')for(const i of E.inRound(G)){const h=G.hand[i],o=()=>G.hand[E.inRound(G)[r()*n|0]].clue;h.pool=[h.clue,o(),o(),o()];h.fake=[h.clue,E.invent(r),E.invent(r),E.invent(r)]}
   if(G.phase==='choose'){steps++;const a=E.aboard(G);for(const i of a)E.act(G,i,S[G.players[i].s](G,G.hand[i],[G.hand[i].clue],a.length)?'down':'up')}
   if(G.phase==='over'){rounds++;broke+=G.out.broke;E.inRound(G).forEach(i=>{const x=G.hand[i].out;exits[x]=(exits[x]||0)+1})}E.next(G,r)}
  const top=G.ranks.filter(x=>x.rank===1);top.forEach(t=>win[G.players[t.id].s]+=1/top.length);E.list(G).forEach(p=>{cnt[p.s]++;coin[p.s]+=p.coins})}
 console.log(`\n${n}명 보물${pot} | 라운드당 선택 ${(steps/rounds).toFixed(1)}번, 부서짐 ${(broke/rounds).toFixed(2)}`);console.log(N.map(k=>`${k} 우승${(win[k]/cnt[k]*n).toFixed(2)}배 평균${(coin[k]/cnt[k]).toFixed(0)}`).join(' | '))}
