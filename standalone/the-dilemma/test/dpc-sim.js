/* 반 전체용 게임의 규칙을 화면 없이 여러 번 돌려 본다: node test/dpc-sim.js <게임,...|all> [판 수] */
const vm=require('vm'),fs=require('fs'),path=require('path'),R=path.join(__dirname,'..');
const NEED={cube:['core','lib/cubes','lib/sym','lib/code','lib/flags','lib/fences','g/race'],word:['lib/words-data','lib/words']};NEED.code=NEED.symmetry=NEED.flags=NEED.cube;
const ids=(process.argv[2]||'all')==='all'?'roulette,word,gradation,omok,cube,code,symmetry,flags'.split(','):process.argv[2].split(','),M=+process.argv[3]||60;
for(const id of ids){
  const c={console,Math,Date,setTimeout,atob,Buffer};c.self=c;c.globalThis=c;vm.createContext(c);const run=f=>vm.runInContext(fs.readFileSync(path.join(R,f+'.js'),'utf8'),c,{filename:f});
  run('shared/base');(NEED[id]||[]).forEach(f=>run('dp/'+f));run('dpc/lib');if(NEED[id]===NEED.cube)run('dpc/puzzle');run('dpc/g/'+id);const E=c.Engine;let err=0;
  for(const n of [4,5,12,28,45,60]){let sp=[],top=[],low=[],neg=0,ties=0,t0=Date.now();const X=n>30?Math.ceil(M/4):M;
    for(let g=0;g<X;g++){const G=E.create();for(let i=0;i<n;i++)E.addPlayer(G,'p'+i,true);E.startRound(G,g%3===0);let k=0;
      while(G.phase!=='final'&&k++<400){if(E.timed(G)){for(const i of E.inRound(G))E.bot(G,i);const p=E.progress(G);if(p[0]!==p[1]){err++;console.log(id,G.phase,'끝내지 못한 가상 학생',p)}}
        if(G.phase==='pdone'){E.reset(G);E.startRound(G,false);continue}if(g%5===1&&k===6)E.addPlayer(G,'late',true);if(n>4&&g%5===2&&k===7)E.removePlayer(G,G.order[0]);E.next(G)}
      if(G.phase!=='final'){err++;console.log(id,'끝나지 않음',G.phase)}const a=G.ranks.map(r=>r.coins);if(id==='gradation'&&G.ranks.filter(r=>r.rank===1).length!==1){err++;console.log('최후의 승자가 한 명이 아님',G.ranks.slice(0,3))}if(G.tie)ties=Math.max(ties,G.tie);if(a.some(x=>!Number.isFinite(x)||x<0))neg++;sp.push(a[a.length>>1]);top.push(a[0]);low.push(a[a.length-1]);E.awards(G)}
    const av=x=>(x.reduce((a,b)=>a+b,0)/x.length).toFixed(1);console.log(id.padEnd(9),String(n).padStart(2)+'명','1위',av(top),'가운데',av(sp),'꼴찌',av(low),neg?'잘못된 점수 '+neg:'',ties?`재대결 최대 ${ties}번`:'',Date.now()-t0+'ms')}
  if(err)process.exitCode=1}
