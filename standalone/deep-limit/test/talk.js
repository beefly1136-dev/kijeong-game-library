/* 말하는 방식별 성적. 늘 참말도, 늘 거짓말도 압도하면 안 된다. node talk.js [참말코인 거짓말코인] */
const E=require('../engine.js'),r=Math.random,W={참말만:()=>1,거짓말만:()=>0,반반:()=>r()<.5};const N=Object.keys(W);
const sets=process.argv[3]?[[+process.argv[2],+process.argv[3]]]:[[0,0],[1,2]];
for(const[truth,lie]of sets)for(const n of[8,24,30]){const win={},coin={},word={},cnt={};let br=0,al=0,out=0;N.forEach(k=>win[k]=coin[k]=word[k]=cnt[k]=0);
 for(let g=0;g<20000/n;g++){const G=E.create({truth,lie});for(let i=0;i<n;i++)E.addPlayer(G,'가'+i,true).s=N[(i+g+(i/3|0))%N.length];E.reset(G);E.startRound(G);
  /* 지어낼 때는 그럴듯하게: 진짜 단서와 반대로, 더 깊이 가도 된다고 말한다 */
  const lieWord=(h,D)=>{const k=E.kind(h.clue),m=E.num(h.clue);for(let q=0;;q++){const w=q<20&&(k==='le'||k==='is')?['ge','is','not'][r()*3|0]+(m+(r()*3|0)):E.invent(r,D);if(E.ok(w,D)&&w!==h.clue)return w}};
  while(G.phase!=='final'){if(G.phase==='talk'){let t=0;for(let k=0;k<30&&!E.settled(G);k++){t+=2500;for(const i of E.inRound(G)){const h=G.hand[i];E.say(G,i,W[G.players[i].s]()?h.clue:lieWord(h,G.depth),t)}E.match(G,t)}}
   if(G.phase==='choose')for(const i of E.aboard(G))E.botAct(G,i,r);if(G.phase==='over')for(const i of E.inRound(G)){al+=!!G.hand[i].out;out++}E.next(G,r)}
  const top=G.ranks.filter(x=>x.rank===1);top.forEach(t=>win[G.players[t.id].s]+=1/top.length);E.list(G).forEach(p=>{cnt[p.s]++;coin[p.s]+=p.coins;word[p.s]+=p.word})}
 console.log(`참말 ${truth} 거짓말 ${lie} | ${n}명, 살아 나온 비율 ${(al/out).toFixed(2)} | `+N.map(k=>`${k} 우승${(win[k]/cnt[k]*n).toFixed(2)}배 평균${(coin[k]/cnt[k]).toFixed(1)}(말 ${(word[k]/cnt[k]).toFixed(1)})`).join(' | '))}
