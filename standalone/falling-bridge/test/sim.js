/* 모의 대결: 전략을 섞은 학급을 여러 번 돌려, 늘 이기는 전략이 없는지 본다.
   node sim.js [난이도 0~2] [라운드] [약속 보너스] */
const E=require('../engine.js'),r=Math.random,LV=+(process.argv[2]??1),RD=+(process.argv[3]||5),BO=+(process.argv[4]??E.DEFAULTS.bonus);
const S=['늘 튼튼','늘 비싼','늘 지킴','늘 어김','눈치','섞기'];
const dear=(G,id)=>E.open(G,id).sort((a,b)=>b.pot/b.cap-a.pot/a.cap)[0].k;
function sayBy(k,G,id){const h=G.hand[id],c=E.said(G),over=h.say&&c[h.say]>E.bridge(G,h.say).cap;if(k===0)return E.open(G,id)[0].k;if(k===1)return dear(G,id);if(h.say&&!over&&r()<.92)return h.say;if(over&&r()<.8)return h.say;return E.weigh(E.wish(G,id,1.8),r)}
/* 눈치: 말한 사람 수만 보고, 빈자리가 넉넉한 다리로 옮긴다 */
function roomy(G,id){const c=E.said(G),h=G.hand[id],o={};for(const b of E.open(G,id)){const mine=h.say===b.k,x=b.cap-c[b.k]+(mine?1:0);o[b.k]=(x>3?1:x>1?.7:x===1?(mine?.4:.25):.15)*b.pot/b.cap+(mine&&!G.last?2:0)}return E.draw(G,o,r,.12)}
function goBy(k,G,id){const h=G.hand[id];if(k===0)return E.open(G,id)[0].k;if(k===1)return dear(G,id);if(k===2)return h.say;if(k===4)return roomy(G,id);const q=E.hope(G,id,h.say,E.mood(G));
 if(k===3){delete q.o[h.say];return E.draw(G,q.o,r,.25)}if(k===5&&r()<.6)return h.say;q.o[h.say]+=G.last?0:G.set.bonus*q.all;return E.draw(G,q.o,r,.15)}
/* me: 가상 학생(혼자 해 보기) 사이에 사람 한 명이 넣는 전략 */
function game(n,w,me){const G=E.create({level:LV,rounds:RD,bonus:BO}),K={},tot=w&&w.reduce((a,b)=>a+b);for(let i=0;i<n;i++){const p=E.addPlayer(G,'가'+i,true);if(me!=null){K[p.id]=i?-1:me;continue}let x=r()*tot,k=0;while((x-=w[k])>0)k++;K[p.id]=Math.min(k,5)}
 E.reset(G);E.startRound(G);let lead=null;const st={fell:{},n:0,whole:0,broke:0,all:0,tot:0};
 while(G.phase!=='final'){
  if(G.phase==='talk'){for(let t=0;t<5;t++)for(const id of E.inRound(G).sort(()=>r()-.5))K[id]<0?E.botSay(G,id,r):E.say(G,id,sayBy(K[id],G,id));}
  if(G.phase==='pick')for(const id of E.inRound(G))K[id]<0?E.botGo(G,id,r):E.go(G,id,goBy(K[id],G,id));
  if(G.phase==='rank'&&G.round===RD-1)lead=G.ranks.filter(x=>x.rank===1).map(x=>x.id);
  E.next(G,r);if(G.phase==='cross'){for(const b of G.out.list){if(!G.last)(st.fell[b.k]=st.fell[b.k]||[0,0])[0]+=!b.ok,st.fell[b.k][1]++}if(!G.last){st.n++;st.whole+=G.out.whole;st.broke+=G.out.broke/G.out.n}st.all+=G.out.fell;st.tot+=G.out.list.length}}
 return{G,K,lead,st}}
if(process.env.V)Object.values(E.KIND).forEach((k,i)=>{k.v=+process.env.V.split(',')[i]});const PART=process.argv[5],SC=+(process.argv[6]||1);
if(require.main===module){
if(PART!=='solo')for(const [nm,mk]of[['고른',()=>[1,1,1,1,1,1]],['지킴 많음',()=>[1,.5,4,.5,1.5,2]],['어김 많음',()=>[.6,1.2,.7,3,2,1]],['눈치 많음',()=>[.4,.4,1,.5,4,1]],['제각각',()=>S.map(()=>-Math.log(r()))]])for(const n of[7,24,30]){
 const N=SC*(n<10?700:250),win=S.map(()=>0),cnt=S.map(()=>0),pc=S.map(()=>0),avg=S.map(()=>0);let keep=0,wh=0,rn=0,br=0;const fell={};
 for(let g=0;g<N;g++){const{G,K,lead,st}=game(n,mk());const top=G.ranks.filter(x=>x.rank===1);top.forEach(t=>win[K[t.id]]+=1/top.length);keep+=lead.some(i=>top.some(t=>t.id===i));G.ranks.forEach(q=>{const k=K[q.id];cnt[k]++;pc[k]+=1-(q.rank-1)/(n-1);avg[k]+=q.coins});wh+=st.whole;rn+=st.n;br+=st.broke;for(const k in st.fell){fell[k]=fell[k]||[0,0];fell[k][0]+=st.fell[k][0];fell[k][1]+=st.fell[k][1]}}
 const tt=cnt.reduce((a,b)=>a+b);console.log(nm,n+'명 | 모두 버팀',(wh/rn).toFixed(2),'어김',(br/rn).toFixed(2),'붕괴',Object.keys(fell).map(k=>k+(fell[k][0]/fell[k][1]).toFixed(2)).join(' '),'| 1위 뒤집힘',(1-keep/N).toFixed(2),'| 우승비',S.map((s,i)=>s+' '+(win[i]/N/(cnt[i]/tt)).toFixed(2)).join(', '),'| 등수',pc.map((x,i)=>(x/cnt[i]).toFixed(2)).join(' '))}
if(PART!=='mix')for(const n of[7,12,24,30]){const N=n<13?1000:400;console.log('혼자 해 보기',n+'명(기대 '+(1/n).toFixed(3)+'):',S.map((s,k)=>{let w=0,q=0;for(let g=0;g<N;g++){const{G,K}=game(n,null,k),me=G.ranks.find(x=>K[x.id]>=0);if(me.rank===1)w+=1/G.ranks.filter(x=>x.rank===1).length;q+=1-(me.rank-1)/(n-1)}return `${s} ${(w/N).toFixed(3)}(${(q/N).toFixed(2)})`}).join(', '))}
if(PART!=='mix'){let a=0,b=0,c=0,d=0;for(let g=0;g<800;g++){const{st}=game(12,null,2);a+=st.whole;b+=st.n;c+=st.broke;d+=st.all/st.tot}console.log('가상 학생 12명: 모두 버팀',(a/b).toFixed(2),'어김',(c/b).toFixed(2),'무너진 비율',(d/800).toFixed(2))}}
module.exports={game,S};
