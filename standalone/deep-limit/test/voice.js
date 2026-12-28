/* 게임 설명 더빙과 이전 단추 확인. SHOTS=폴더 node voice.js */
const {chromium}=require('playwright');(async()=>{const port=await require('./serve.js')();
const b=await chromium.launch(),p=await b.newPage({viewport:{width:1440,height:810}}),bad=[];p.on('pageerror',e=>bad.push(e.message));p.on('response',r=>r.status()===404&&bad.push(r.url()));
const ok=(c,m)=>{if(!c)bad.push(m)},w=t=>p.waitForTimeout(t),st=()=>p.evaluate(()=>{const a=Sound.now(),G=Host.state(),v=briefing(G.set)[G.beat];return{phase:G.phase,beat:G.beat,want:v&&v.v,src:a&&decodeURI(a.src).split('/').pop(),t:a?a.currentTime:0,play:!!a&&!a.paused,dur:a?a.duration:0,shown:document.querySelector('#scene .cap p')?.textContent===v?.say}}),btn=a=>p.click(`#bar [data-a=${a}]`);
await p.goto(`http://localhost:${port}/`);await w(800);await p.click('[data-a=solo]');await w(1200);await btn('next');
const n=await p.evaluate(()=>briefing(Host.state().set).length),same=(s,m)=>{ok(s.play&&s.src===s.want+'.mp3'&&s.dur>1&&s.shown,m+' '+JSON.stringify(s))};
ok(await p.isDisabled('#bar [data-a=back]'),'첫 장면에서 이전이 눌림');
for(let i=0;i<n;i++){await w(1100);const s=await st();ok(s.beat===i,'장면 '+i);same(s,'더빙 '+i);if(i===6&&process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/voice-bar.png'});if(i<n-1)await btn('next')}
await btn('back');await w(1000);let s=await st();ok(s.beat===n-2,'이전 단추');same(s,'되돌린 더빙');ok(s.t<1,'처음부터 다시 '+s.t);
await p.keyboard.press('ArrowLeft');await w(900);s=await st();ok(s.beat===n-3,'왼쪽 방향키');same(s,'방향키 더빙');
await p.keyboard.press(' ');await w(900);s=await st();ok(s.beat===n-2,'이전을 누른 뒤 스페이스바는 다음');
await btn('voice');await w(700);ok(!(await st()).play,'더빙 끄기');await btn('next');await w(700);ok(!(await st()).play,'끈 상태 유지');await btn('voice');await w(700);same(await st(),'더빙 켜기');
await btn('mute');await w(700);ok(!(await st()).play,'소리 끄기');await btn('mute');await w(700);same(await st(),'소리 켜기');
await btn('next');await w(700);s=await st();ok(s.phase==='talk'&&!s.play,'연습에서는 더빙 없음');
console.log('장면',n,'문제',bad);await b.close();process.exit(bad.length?1:0)})();
