/* 히든워드의 숫자가 사람의 느낌과 맞는지 본다. 기준표(test/words.json)는 점수표와 따로 손으로 정한 것이다. 점수표와 AI의 내용에는 쓰지 않고 눈금을 맞추는 데만 썼다.
   node test/words.js [정답 ...]   정답을 적으면 그 정답의 가까운 낱말을 보여 준다 */
const fs=require('fs'),path=require('path'),L=path.join(__dirname,'../dp/lib/'),W=require(L+'words.js'),b=fs.readFileSync(L+'word-ai.bin'),M=require(L+'word-ai.js').build(b.buffer.slice(b.byteOffset,b.byteOffset+b.length)),H=JSON.parse(fs.readFileSync(path.join(__dirname,'words.json')));
const sim=(a,x)=>{for(const w of [a,x])if(!W.knows(w))W.learn(w,M.read(w));return W.sim(a,x)},ai=(a,x)=>{if(!W.knows(x))W.learn(x,M.read(x));if(!W.knows(a))W.learn(a,M.read(a));return W.raw(a,x)*100};
const rk=a=>{const s=[...a].sort((x,y)=>x-y);return a.map(x=>(s.indexOf(x)+s.lastIndexOf(x))/2)},cor=(a,b)=>{const m=x=>x.reduce((p,q)=>p+q)/x.length,p=m(a),q=m(b);let s=0,u=0,v=0;a.forEach((x,i)=>{s+=(x-p)*(b[i]-q);u+=(x-p)**2;v+=(b[i]-q)**2});return s/Math.sqrt(u*v)},bad=[],ok=(n,v,x)=>{console.log(v?'통과':'실패',n,x??'');if(!v)bad.push(n)};
const P=Object.entries(H).flatMap(([a,o])=>Object.entries(o).map(([x,y])=>[a,x,y])),y=P.map(p=>p[2]),s=P.map(p=>sim(p[0],p[1])),z=P.map(p=>ai(p[0],p[1])),err=a=>a.reduce((t,v,i)=>t+Math.abs(v-y[i]),0)/a.length,f=x=>x.toFixed(2);
const low=P.filter((p,i)=>p[2]>=70&&s[i]<45),high=P.filter((p,i)=>p[2]<=12&&s[i]>35);
ok('기준표와 순서가 맞는다',cor(rk(s),rk(y))>=.85,f(cor(rk(s),rk(y))));ok('기준표와 평균 차이가 작다',err(s)<=13,f(err(s)));ok('가까운 말이 낮게 나오지 않는다',low.length<=2,low.map(p=>p[0]+'-'+p[1]+' '+sim(p[0],p[1])).join(', '));ok('먼 말이 높게 나오지 않는다',high.length<=2,high.map(p=>p[0]+'-'+p[1]+' '+sim(p[0],p[1])).join(', '));
console.log('표를 쓴 짝',P.filter(p=>W.tie(p[0],p[1])!=null).length+'/'+P.length,'AI만 쓰면 순서',f(cor(rk(z),rk(y))),'차이',f(err(z)));
/* 모든 정답에 95 이상이 너무 많으면 한마디로 판이 끝난다 */
const D=require(L+'words-data.js'),w=D.w.split(' '),top=D.e.map(i=>w.slice(0,D.n).filter(x=>x!==w[i]&&W.sim(w[i],x)>=95).length),mid=D.e.map(i=>w.slice(0,D.n).filter(x=>W.sim(w[i],x)>=60).length).sort((a,b)=>a-b);ok('95 이상은 드물다',top.reduce((a,b)=>a+b)/top.length<=1.5,`정답마다 평균 ${f(top.reduce((a,b)=>a+b)/top.length)}개`);ok('모든 정답에 가까운 낱말이 있다',mid[0]>=3,`60 이상이 가장 적은 정답 ${mid[0]}개, 가운데 ${mid[mid.length>>1]}개`);
for(const a of process.argv.slice(2))console.log(a,W.near(a,24).map(x=>x+sim(a,x)).join(' '));
if(process.env.PAIR)for(const p of process.env.PAIR.split(' ')){const [a,...h]=p.split(':');console.log(a,h.flatMap(x=>x.split(',')).map(x=>x+' '+sim(a,x)+(W.tie(a,x)==null?'(AI)':'')).join(', '))}
console.log('문제',bad.length,bad);process.exit(bad.length?1:0);
